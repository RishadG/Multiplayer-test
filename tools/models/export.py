"""Build a character and write it as a small file the game can read. python3 export.py [names] ; no names builds everyone."""
import sys, json, struct, os, time, forge, cast; from forge import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../games/last-bus/models/'); os.makedirs(OUT,exist_ok=True)
WHO=dict(p0='jo',p1='moose',p2='kiko',p3='vee',m0='skiver',m1='skid',m2='pitch',m3='lash',m4='hopper',m5='bouncer',m6='conductor',m7='pins',m8='stilts',m9='ringmaster')
def quat(R):
    from scipy.spatial.transform import Rotation as r; return r.from_matrix(R).as_quat().round(6).tolist()
def save(kind):
    n=WHO[kind]; forge.Q[0]=.8 if kind[0]=='p' else .55; t=time.time(); m,f=getattr(cast,n)(); m.tidy(2400); b=m.b
    V=np.vstack([p['V'] for p in m.parts]); N=np.vstack([p['N'] for p in m.parts]); W=np.vstack([p['W'] for p in m.parts]); bias=np.concatenate([p['bias'] for p in m.parts]); part=np.concatenate([np.full(len(p['V']),i) for i,p in enumerate(m.parts)]); o=0; F=[]
    for p in m.parts: F.append(p['F']+o); o+=len(p['V'])
    F=np.vstack(F); L=[]; key={}; mp=[]
    for p in m.parts: k=(int(p['col']),int(p['mat']),round(float(p['ink']),2)); mp.append(key.setdefault(k,len(key)))
    part=A(mp)[part]; q=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,q,1); w=w/w.sum(1,keepdims=True); wi=np.floor(w*255).astype(int); wi[:,0]+=255-wi.sum(1); lo,hi=V.min(0),V.max(0); fc=m.face; fl,fh=fc['V'].min(0),fc['V'].max(0)
    sh=dict(n=len(V),f=len(F),lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),mats=[list(k) for k in key],at=b.at.round(5).tolist(),rot=[quat(r) for r in b.rot],tall=float((b.neck[1]+b.headH*.74).round(4)),face=dict(n=len(fc['V']),f=len(fc['F'])),draw=f)
    u16=lambda P,a,z:np.round((P-a)/(z-a)*65535).astype('<u2'); i8=lambda P:np.round(np.clip(P,-1,1)*127).astype('i1'); parts=[u16(V,lo,hi),F.astype('<u2'),fc['V'].astype('<f4'),fc['F'].astype('<u2'),(fc['uv']).astype('<f4'),i8(N),i8(fc['N']),part.astype('u1'),i8(bias/1.5),q.astype('u1'),wi.astype('u1')]
    h=json.dumps(sh,separators=(',',':')).encode(); body=b''; 
    for a in parts:
        x=np.ascontiguousarray(a).tobytes(); body+=x+b'\0'*(-len(x)%4)
    h+=b' '*(-len(h)%4); open(OUT+kind+'.bin','wb').write(struct.pack('<I',len(h))+h+body); print(kind,n,'points',len(V),'triangles',len(F),'KB',(len(h)+len(body))//1024,round(time.time()-t),'s',flush=True); return m
if __name__=='__main__':
    for k in (sys.argv[1:] or WHO): save(k)
