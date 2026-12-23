"""Anatomy: MakeHuman's CC0 base mesh, blended, stylised and posed. Output axes: x forward, y up, z to the character's right, metres."""
import json, os, numpy as np
D=os.environ.get('MAKEHUMAN','makehuman/makehuman/data')+'/'; C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cache/'); os.makedirs(C,exist_ok=True)
def _load():
    f=C+'base.npz'
    if not os.path.exists(f):
        V=[];F=[];G=[];g='';names=[]
        for l in open(D+'3dobjs/base.obj'):
            if l[:2]=='v ': V.append([float(x) for x in l.split()[1:4]])
            elif l[:2]=='g ': g=l.split()[1]; names.append(g) if g not in names else 0
            elif l[:2]=='f ': F.append([int(t.split('/')[0])-1 for t in l.split()[1:5]]); G.append(names.index(g))
        np.savez(f,V=np.array(V,np.float64),F=np.array(F),G=np.array(G),names=np.array(names))
    return np.load(f)
_b=_load(); BASE=_b['V']; FACES=_b['F']; FG=_b['G']; GN=list(_b['names']); NV=len(BASE)
SK=json.load(open(D+'rigs/default.mhskel')); BN=list(SK['bones']); PAR=[BN.index(SK['bones'][b]['parent']) if SK['bones'][b]['parent'] else -1 for b in BN]
def _w():
    f=C+'w.npy'
    if not os.path.exists(f):
        W=np.zeros((NV,len(BN)),np.float32)
        for b,l in json.load(open(D+'rigs/default_weights.mhw'))['weights'].items():
            for v,w in l: W[v,BN.index(b)]=w
        s=W.sum(1,keepdims=True); W=np.where(s>0,W/np.maximum(s,1e-9),0); np.save(f,W)
    return np.load(f)
W=_w(); IX={b:i for i,b in enumerate(BN)}
_t={}
def target(p):
    if p not in _t:
        f=C+p.replace('/','__')+'.npz'
        if not os.path.exists(f):
            a=np.loadtxt(D+'targets/'+p+'.target',comments=('#','"'),ndmin=2); a=a if a.size else np.zeros((0,4)); np.savez(f,i=a[:,0].astype(int),d=a[:,1:4])
        z=np.load(f); _t[p]=(z['i'],z['d'])
    return _t[p]
def morph(ts):
    V=BASE.copy()
    for p,w in ts:
        if abs(w)<1e-4: continue
        for q in ([p] if '@' not in p else [p.replace('@','l-'),p.replace('@','r-')]):
            i,d=target(q); V[i]+=d*w
    return V
def macro(sex,muscle,weight,ideal=.6,race=(.34,.33,.33),height=0):
    """muscle and weight 0..1 (0.5 average)"""
    def split(v,lo,mid,hi): return [(lo,max(0,1-2*v)),(mid,1-abs(2*v-1)),(hi,max(0,2*v-1))]
    out=[]
    for r,k in zip(('caucasian','african','asian'),race): out.append((f'macrodetails/{r}-{sex}-young',k))
    for m,a in split(muscle,'minmuscle','averagemuscle','maxmuscle'):
        for w,b in split(weight,'minweight','averageweight','maxweight'):
            out.append((f'macrodetails/universal-{sex}-young-{m}-{w}',a*b)); out.append((f'macrodetails/proportions/{sex}-young-{m}-{w}-idealproportions',a*b*ideal))
            if height: out.append((f'macrodetails/height/{sex}-young-{m}-{w}-{"max" if height>0 else "min"}height',a*b*abs(height)))
    return out
def joints(V):
    J=SK['joints']; f=lambda k:V[J[k]].mean(0); return np.array([f(SK['bones'][b]['head']) for b in BN]),np.array([f(SK['bones'][b]['tail']) for b in BN])
def rot(a,t):
    a=a/np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def pose(V,R={},S={}):
    """R: bone -> rotation matrix about its head. S: bone -> (across, along) scale. Returns new vertices and joint heads/tails."""
    H,T=joints(V); n=len(BN); NH=np.zeros((n,3)); RG=np.zeros((n,3,3)); M=np.zeros((n,3,3)); NT=np.zeros((n,3))
    for i in range(n):          # parents may come later in the list, so resolve recursively
        pass
    done=set()
    def go(i):
        if i in done: return
        p=PAR[i]
        if p>=0: go(p)
        d=T[i]-H[i]; L=np.linalg.norm(d); d=d/L if L>1e-9 else np.array([0,1,0]); s=S.get(BN[i],(1,1)); s=(s,s) if np.isscalar(s) else s
        Sm=np.eye(3)*s[0]+(s[1]-s[0])*np.outer(d,d); r=R.get(BN[i],np.eye(3))
        if p<0: RG[i]=r; NH[i]=H[i]
        else: RG[i]=RG[p]@r; NH[i]=NH[p]+M[p]@(H[i]-H[p])
        M[i]=RG[i]@Sm; NT[i]=NH[i]+M[i]@(T[i]-H[i]); done.add(i)
    for i in range(n): go(i)
    out=np.zeros_like(V); has=W.sum(1)>0
    for i in range(n):
        w=W[:,i]; k=np.nonzero(w)[0]
        if len(k): out[k]+=w[k,None]*((V[k]-H[i])@M[i].T+NH[i])
    out[~has]=V[~has]; return out,NH,NT,RG
def fist(V,curl=1.0):
    """Rotations that close both hands."""
    H,T=joints(V); R={}
    for s in 'LR':
        w=H[IX['wrist.'+s]]; a=H[IX['finger2-1.'+s]]; b=H[IX['finger5-1.'+s]]; n=np.cross(a-w,b-w); n/=np.linalg.norm(n)
        if n[1]>0: n=-n            # the palm side faces down in the base pose
        for f in range(2,6):
            for k,deg in ((1,78),(2,98),(3,62)):
                nm=f'finger{f}-{k}.{s}'; d=T[IX[nm]]-H[IX[nm]]; d/=np.linalg.norm(d); R[nm]=rot(np.cross(d,n),np.radians(deg*curl))
        across=(b-a)/np.linalg.norm(b-a); fwd=(a+b)/2-w; fwd/=np.linalg.norm(fwd)
        d=T[IX['finger1-1.'+s]]-H[IX['finger1-1.'+s]]; d/=np.linalg.norm(d)
        R['finger1-1.'+s]=rot(np.cross(d,n),np.radians(38*curl))@rot(np.cross(d,across),np.radians(8*curl)); 
        for k,deg in ((2,40),(3,55)):
            nm=f'finger1-{k}.{s}'; d=T[IX[nm]]-H[IX[nm]]; d/=np.linalg.norm(d); R[nm]=rot(np.cross(d,across+n*.35),np.radians(deg*curl))
    return R
AX=np.array([[0,0,.1],[0,.1,0],[-.1,0,0]])        # to game axes, in metres
def game(P): return P@AX.T
