"""Turns real recorded movement into game moves. python3 convert.py p2 [KI3 ...] rebuilds one fighter (p0 Jo, p2 Kiko, p3 Vee), or only the moves named.

The recordings are the Carnegie Mellon library, free for any use. Get them with:
  GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --filter=blob:none --no-checkout https://github.com/una-dinosauria/cmu-mocap.git
and set CMU to that folder. Needs numpy and scipy, and node. Which stretch of which clip each move uses is in moves.py."""
import sys, os, json, subprocess, numpy as np; from multiprocessing import Pool; from scipy.optimize import least_squares
HERE=os.path.dirname(os.path.abspath(__file__)); LIB=os.environ.get('CMU','cmu-mocap'); sys.path.insert(0,HERE); from moves import SPECS
def load(id):
    s,n=id.split('_'); p=subprocess.run(f"git -C {LIB} ls-tree -r --name-only HEAD | grep -E '/{id}\\.bvh$'",shell=True,capture_output=True,text=True).stdout.split()[0]
    t=subprocess.run(['git','-C',LIB,'show','HEAD:'+p],capture_output=True,text=True).stdout
    h,m=t.split('MOTION'); J=[];st=[];cur=None;c=0
    for l in h.splitlines():
        w=l.split()
        if not w: continue
        if w[0] in('ROOT','JOINT','End'): J.append(dict(n=w[1] if w[0]!='End' else J[cur]['n']+'_end',p=st[-1] if st else -1,ch=[],i=c)); cur=len(J)-1
        elif w[0]=='{': st.append(cur)
        elif w[0]=='}': st.pop(); cur=st[-1] if st else None
        elif w[0]=='OFFSET': J[cur]['o']=np.array(list(map(float,w[1:4])))
        elif w[0]=='CHANNELS': J[cur]['ch']=w[2:]; J[cur]['i']=c; c+=int(w[1])
    rows=m.strip().splitlines()[2:]; D=np.array([list(map(float,r.split())) for r in rows if r.strip()])[1:]; F=len(D); P=np.zeros((F,len(J),3)); R=np.zeros((F,len(J),3,3))
    def rot(a,x):
        a=np.radians(a); C,S=np.cos(a),np.sin(a); M=np.tile(np.eye(3),(len(a),1,1)); i,j=[(1,2),(2,0),(0,1)][x]; M[:,i,i]=C;M[:,j,j]=C;M[:,i,j]=-S;M[:,j,i]=S; return M
    for k,b in enumerate(J):
        L=np.tile(np.eye(3),(F,1,1)); T=np.tile(b['o'],(F,1))
        for q,ch in enumerate(b['ch']):
            v=D[:,b['i']+q]; x='XYZ'.index(ch[0])
            if 'pos' in ch: T[:,x]=v
            else: L=L@rot(v,x)
        if b['p']<0: P[:,k]=T;R[:,k]=L
        else: P[:,k]=P[:,b['p']]+np.einsum('fij,fj->fi',R[:,b['p']],T); R[:,k]=R[:,b['p']]@L
    return J,P
MIR=lambda n:n.replace('Left','#').replace('Right','Left').replace('#','Right')
def clip(id,q,tip,mirror=False,cache={}):
    if id not in cache: J,P=load(id); cache[id]=(J,P)
    J,P=cache[id]; ix={b['n']:i for i,b in enumerate(J)}; hgt=np.ptp(P[60,:,1]); t=MIR(tip) if mirror else tip
    Q=P.copy()
    if mirror: Q=P[:,[ix.get(MIR(b['n']),i) for i,b in enumerate(J)]].copy(); Q[...,2]*=-1
    d=Q[q,ix[t]]-Q[q,0]; a=np.arctan2(d[2],d[0]); C,S=np.cos(a),np.sin(a); x=Q[...,0]*C+Q[...,2]*S; z=-Q[...,0]*S+Q[...,2]*C; Q=np.stack([x,Q[...,1],z],-1)/hgt; Q[...,1]-=Q[max(0,q-200):q+200,:,1].min(); return J,ix,Q
def Rx(a):C,S=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,C,-S],[0,S,C]])
def Ry(a):C,S=np.cos(a),np.sin(a);return np.array([[C,0,S],[0,1,0],[-S,0,C]])
def Rz(a):C,S=np.cos(a),np.sin(a);return np.array([[C,-S,0],[S,C,0],[0,0,1]])
D=np.array([0,-1.,0]); U=-D; Z=np.array([0,0,1.]); XX=np.array([1.,0,0]); Y0=Ry(-.58); nz=lambda a:a/np.linalg.norm(a)
# v: r2,r3,w,t0,t1, R3, L3, p3, q3, fr, fl
def fk(v):
    H=Y0@Ry(v[1])@Rx(v[2])@Rz(-v[0]); C=H@Ry(v[4])@Rz(-v[3]); o={'hipline':H@Z,'chestline':C@Z,'spine':C@U,'pel':H@U}
    for k,n,B,s,g in ((5,'R',C,1,0),(8,'L',C,-1,0),(11,'p',H,1,17),(14,'q',H,-1,18)):
        A=B@Rz(v[k])@Rx(-s*v[k+1]); o[n+'1']=A@D; E=A@Rz(v[k+2] if k<11 else -v[k+2]); o[n+'2']=E@D
        if g: o[n+'3']=E@Rz(v[g])@XX
    return o
def target(ix,p):
    g=lambda s:p[ix[s]]; hip=(g('RightUpLeg')+g('LeftUpLeg'))/2; sh=(g('RightArm')+g('LeftArm'))/2; t={'hipline':nz(g('RightUpLeg')-g('LeftUpLeg')),'chestline':nz(g('RightArm')-g('LeftArm')),'spine':nz(sh-hip),'pel':nz(g('Spine')-hip) if 'Spine' in ix else nz(sh-hip)}
    for k,s in (('R','Right'),('L','Left')): t[k+'1']=nz(g(s+'ForeArm')-g(s+'Arm')); t[k+'2']=nz(g(s+'Hand')-g(s+'ForeArm'))
    for k,s in (('p','Right'),('q','Left')): t[k+'1']=nz(g(s+'Leg')-g(s+'UpLeg')); t[k+'2']=nz(g(s+'Foot')-g(s+'Leg')); toe=nz(g(s+'ToeBase')-g(s+'Foot')); t[k+'3']=nz(toe+.0)
    return t
Wt=dict(hipline=.9,chestline=.8,spine=1.1,pel=.25,R1=.8,R2=1.,L1=.8,L2=1.,p1=1.3,p2=1.3,q1=1.3,q2=1.3,p3=.35,q3=.35)
lo=np.array([-9,-30,-1.45,-.9,-1.5]+[-1.6,-.6,0]*2+[-1.8,-.35,0]*2+[-1.1,-1.1]); hi=np.array([9,30,1.45,1.0,1.5]+[3.4,1.8,2.5]*2+[2.8,1.8,2.6]*2+[.9,.9])
x0=np.array([.05,0,0,.05,0, .6,.2,1.8, .9,.2,1.6, -.2,.15,.6, .6,.15,.6, .2,.2])
rng=np.random.default_rng(2)
def fit(ix,p,prev=None):
    t=target(ix,p); best=None; ref=x0 if prev is None else prev; reg=.03 if prev is None else .07
    S=[ref] if prev is not None else [x0]+[x0+rng.normal(0,.5,19) for _ in range(6)]+[x0+np.eye(19)[1]*a for a in (-2,2,3)]
    for s in S:
        s=np.clip(s,lo+1e-3,hi-1e-3); f=lambda v:np.concatenate([(fk(v)[k]-t[k])*Wt[k] for k in Wt]+[reg*(v-ref),[.10*v[2],.06*v[3]]]); r=least_squares(f,s,bounds=(lo,hi),max_nfev=60)
        if best is None or r.cost<best.cost: best=r
    v=best.x; o=fk(v); e=[np.degrees(np.arccos(np.clip(o[k]@t[k],-1,1))) for k in Wt if k not in('p3','q3','pel')]; return v,float(np.mean(e)),float(np.max(e))
GO=json.loads(subprocess.run(['node','--input-type=module','-e',"import * as R from '"+HERE+"/../../games/last-bus/rules.js';const o={};for(const[k,m]of Object.entries(R.MOVES))if(m.hits)o[k]={n:m.hits.length,go:m.go?(m.go[1]-m.go[0])*m.go[2]:0};console.log(JSON.stringify(o))"],capture_output=True,text=True).stdout)
def rotq(Q,a): C,S=np.cos(a),np.sin(a); R=Q.copy(); R[...,0]=Q[...,0]*C+Q[...,2]*S; R[...,2]=-Q[...,0]*S+Q[...,2]*C; return R
def prep(id,q,tip,mi,yaw=0):
    if isinstance(tip,tuple):      # face the way they travel between two frames
        J,ix,Q=clip(id,q,'RightFoot',mi); d=Q[tip[1],0]-Q[tip[0],0]; return J,ix,rotq(Q,np.arctan2(d[2],d[0])+yaw)
    J,ix,Q=clip(id,q,tip,mi); return J,ix,rotq(Q,yaw)
def lowest(ix,p): return min(p[ix[n],1]-o for n,o in (('LeftToeBase',0),('RightToeBase',0),('LeftFoot',.03),('RightFoot',.03),('LeftHand',.075),('RightHand',.075),('Head',.10),('LeftLeg',.03),('RightLeg',.03)))
def flatfoot(ix,Q):
    a=[]
    for n in('Left','Right'):
        f,t=Q[:,ix[n+'Foot']],Q[:,ix[n+'ToeBase']]; low=f[:,1]<np.percentile(f[:,1],25); a+=list(np.arcsin(np.clip((f[low,1]-t[low,1])/np.linalg.norm(f[low]-t[low],axis=1),-1,1)))
    return float(np.median(a))      # how far ankle to toe slopes down when the foot is flat
def build(move,spec):
    """spec: clip pieces [(id,q,tip,mirror,yaw,[(frame offset, anchor)...])]; anchors run 0 start, 1 end of build-up, 2.. hits, then let go, pulled back"""
    keys=[]; prev=None; info=[]; adj=spec.get('adj'); step=spec.get('step',5); x_=0
    for id,q,tip,mi,yaw,an in spec['clips']:
        J,ix,Q=prep(id,q,tip,mi,yaw); flat=flatfoot(ix,Q); fr=[a[0] for a in an]; an_=[a[1] for a in an]; seq=[]
        for (a,ua),(b_,ub) in zip(an,an[1:]): n_=max(1,int(round(abs(b_-a)/step))); seq+=[(int(round(a+(b_-a)*i/n_)),ua+(ub-ua)*i/n_) for i in range(n_)]
        seq.append(an[-1])
        rest=np.percentile([lowest(ix,Q[i]) for i in range(max(0,q+min(fr)-40),min(len(Q),q+max(fr)+60))],5)
        for f,u in seq:
            p=Q[q+f]; v,m,w=fit(ix,p,prev); prev=v; u=float(u); info.append((f,round(u,2),round(m),round(w))); cl=max(0,(lowest(ix,p)-rest)*1.85-.05)
            n=GO[move]['n'] if move in GO else 1; prog=np.clip(u/2,0,1); dx=(p[0,0]-Q[q+fr[0],0,0])*1.6-GO.get(move,dict(go=0))['go']*prog*.35; dx=.26*np.tanh(dx/.26)*spec.get('slide',1); dx*=np.clip((n+3.4-u)/1.2,0,1)
            r2,r3,ww,t0,t1=v[:5]; h=float(np.clip(-(np.arctan2(np.sin(r2),np.cos(r2))*(abs(np.arctan2(np.sin(r2),np.cos(r2)))<1)+.5*t0)*.8,-.5,.45)); keys.append([round(u,3)]+[round(float(x),3) for x in (dx,cl,r2,r3,t0,t1,h,*v[5:8],*v[8:11],*v[11:14],*v[14:17],ww,min(.95,v[17]+flat),min(.95,v[18]+flat))])
    for k in keys:
        if adj: adj(k)
    return keys,info
def one(a): k,m=a; ks,inf=build(m,SPECS[k][m]); return k,m,ks,inf
if __name__=='__main__':
    want=sys.argv[1]; only=sys.argv[2:] ; F=os.path.join(HERE,'mocap.json'); D_=json.load(open(F)) if os.path.exists(F) else {}
    with Pool(2) as P:
        for k,m,ks,inf in P.imap(one,[(want,m) for m in (only or SPECS[want])]): D_.setdefault(k,{})[m]=ks; print(k,m,len(ks),'frames, average limb error',round(np.mean([i[2] for i in inf])),'worst',max(i[3] for i in inf),flush=True)
    json.dump(D_,open(F,'w'))
    n=lambda x:(lambda t:'0' if t in('-0','') else t.replace('-0.','-.') if t[:3]=='-0.' else t[1:] if t[:2]=='0.' else t)(('%.2f'%x).rstrip('0').rstrip('.'))
    js="// Moves taken from motion capture: the Carnegie Mellon library, mocap.cs.cmu.edu, created with funding from NSF EIA-0196217. Free for any use.\n// Each line is one frame: how far through the move, forward, height off the floor, then the pose (ORDER in fighters.js). Made by tools/mocap; see NOTES.md.\nexport const MOCAP = {\n"+''.join(f"{k}: {{\n"+''.join(f"{m}: [{','.join('['+','.join(n(x) for x in f)+']' for f in ks)}],\n" for m,ks in M.items())+"},\n" for k,M in D_.items())+"};\n"
    open(os.path.join(HERE,'../../games/last-bus/mocap.js'),'w').write(js); print(len(js)//1024,'KB')
