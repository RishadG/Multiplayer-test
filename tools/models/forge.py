"""The workshop: bodies, clothes grown from the body, heads, hair and shoes. Everything ends up as parts with colour, material, line weight and bone weights."""
import numpy as np, igl, pyfqmr
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
import body as B
DBG=0; Q=[1.0]
A=np.asarray; norm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
CLOTH,SKIN,HAIR,SHINY,GLOW,LOCK=range(6)
HIPS,CHEST,HEAD,RU,RF,LU,LF,RT,RS,LT,LS,HAND,TAIL,RFT,LFT=range(15); NB=15
SIDE=(('R',1,RU,RF,RT,RS,RFT),('L',-1,LU,LF,LT,LS,LFT))
def ss(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def tris(Q): Q=A(Q); return Q if Q.shape[1]==3 else np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]])
def vnormals(V,F):
    n=np.zeros_like(V); a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; fn=np.cross(b-a,c-a)
    for k in range(3): np.add.at(n,F[:,k],fn)
    return norm(n)
def compact(V,F,*more):
    u=np.unique(F); m=np.full(len(V),-1); m[u]=np.arange(len(u)); return (V[u],m[F])+tuple(x[u] for x in more)
def simplify(V,F,n):
    if len(F)<=n: return V,F
    q=pyfqmr.Simplify(); q.setMesh(A(V,float),A(F,np.int32)); q.simplify_mesh(target_count=int(n),aggressiveness=3,preserve_border=False,max_iterations=400,verbose=0); v,f,_=q.getMesh(); DBG and print('   simp',len(F),n,len(f)); return A(v,float),A(f,np.int64)
class Grid:
    def __init__(s,lo,hi,h):
        s.lo=A(lo,float); s.h=h; s.n=np.ceil((A(hi)-s.lo)/h).astype(int)+1; ax=[(s.lo[i]+h*np.arange(s.n[i])).astype(np.float32) for i in range(3)]; s.X,s.Y,s.Z=np.meshgrid(*ax,indexing='ij'); s.P=None
    def at(s,f,p): return map_coordinates(f,((A(p)-s.lo)/s.h).T,order=1,mode='nearest')
    def normal(s,f,p,e=1.0):
        e*=s.h; return norm(np.stack([s.at(f,p+d)-s.at(f,p-d) for d in np.eye(3)*e],1))
    def blur(s,f,r): return gaussian_filter(f,r/s.h,mode='nearest')
    def seg(s,a,b):
        """distance to a line from a to b, and how far along it (0..1)"""
        a,b=A(a,np.float32),A(b,np.float32); d=b-a; px,py,pz=s.X-a[0],s.Y-a[1],s.Z-a[2]; t=np.clip((px*d[0]+py*d[1]+pz*d[2])/max(float(d@d),1e-9),0,1); return np.sqrt((px-t*d[0])**2+(py-t*d[1])**2+(pz-t*d[2])**2),t
    def cap(s,a,b,ra,rb=None): d,t=s.seg(a,b); return d-(ra+(((ra if rb is None else rb)-ra))*t)
    def egg(s,c,r,rot=None):
        x,y,z=s.X-c[0],s.Y-c[1],s.Z-c[2]
        if rot is not None: R=A(rot,np.float32).T; x,y,z=R[0,0]*x+R[0,1]*y+R[0,2]*z,R[1,0]*x+R[1,1]*y+R[1,2]*z,R[2,0]*x+R[2,1]*y+R[2,2]*z
        k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); return k0*(k0-1)/np.maximum(k1,1e-6)
    def plane(s,p,n): n=norm(A(n,np.float32)); return (s.X-p[0])*n[0]+(s.Y-p[1])*n[1]+(s.Z-p[2])*n[2]
    def iso(s,f,n=None,on=None,open_=None):
        f=f.copy(); 
        for a in range(3):
            q=[slice(None)]*3
            for e in (0,-1): q[a]=e; f[tuple(q)]=np.maximum(f[tuple(q)],s.h)
        if f.min()>=0: return np.zeros((0,3)),np.zeros((0,3),int)
        ii=np.nonzero(f<0); lo=[max(0,i.min()-2) for i in ii]; hi=[i.max()+3 for i in ii]; g=f[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]]
        V,F,_,_=marching_cubes(g,0,spacing=(s.h,)*3); V=V+s.lo+A(lo)*s.h; F=A(F,np.int64); a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]
        if np.einsum('ij,ij->i',a,np.cross(b,c)).sum()<0: F=F[:,[0,2,1]]
        if on is not None:           # sewn-on pieces don't need their hidden back
            k=s.at(on,V[F].mean(1))>-.0022; V,F=compact(V,F[k])
        if open_ is not None: V,F=compact(V,F[~((V[F][:,:,1].mean(1)<open_+.0045))])
        return simplify(V,F,max(24,n*Q[0])) if n else (V,F)
def rotm(x=0,y=0,z=0):
    c,s=np.cos,np.sin; return A([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]])@A([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]])@A([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]])
def aim(d,frm=(0,-1,0)):
    """smallest turn that takes frm to d"""
    a,b=norm(A(frm,float)),norm(A(d,float)); v=np.cross(a,b); c=a@b; K=A([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def bonemap():
    M=np.zeros((len(B.BN),NB)); 
    def up(i):
        while i>=0: yield B.BN[i]; i=B.PAR[i]
    for i,b in enumerate(B.BN):
        ch=list(up(i)); r=b.endswith('.R'); has=lambda p:any(q.startswith(p) for q in ch)
        if has('foot'): M[i,RFT if r else LFT]=1
        elif has('toe'): M[i,RFT if r else LFT]=1
        elif has('lowerleg'): M[i,RS if r else LS]=1
        elif has('upperleg'): M[i,RT if r else LT]=1
        elif has('lowerarm') or has('wrist'): M[i,RF if r else LF]=1
        elif has('upperarm'): M[i,RU if r else LU]=1
        elif has('shoulder01'): M[i,RU if r else LU]=.35; M[i,CHEST]=.65
        elif b=='head' or 'head' in ch: M[i,HEAD]=1
        elif has('neck'): k={'neck01':.15,'neck02':.45,'neck03':.8}[next(q for q in ch if q.startswith('neck'))]; M[i,HEAD]=k; M[i,CHEST]=1-k
        else: M[i,CHEST]=1           # split between hips and chest by height afterwards
    return M
BM=bonemap(); _head=B.W[:,[i for i,b in enumerate(B.BN) if BM[i,HEAD]==1]].sum(1)
class Body:
    def __init__(s,sex='male',muscle=.6,weight=.4,tall=1.8,race=(.34,.33,.33),shape=(),leg=1.07,arm=1.0,hand=1.25,foot=1.1,head=.33,curl=1,scale={},h=.008,neck=0,wide=1):
        V=B.morph(B.macro(sex,muscle,weight,race=race)+list(shape)); R=B.fist(V,curl); S={}
        for d in 'LR':
            for k in ('upperleg01','upperleg02','lowerleg01','lowerleg02'): S[f'{k}.{d}']=(1,leg)
            for k in ('upperarm01','upperarm02','lowerarm01','lowerarm02'): S[f'{k}.{d}']=(1,arm)
            S['wrist.'+d]=hand
            for b in B.BN:
                if b.endswith('.'+d) and (b.startswith('metacarpal') or b.startswith('finger')): S[b]=hand
                if b.endswith('.'+d) and (b.startswith('foot') or b.startswith('toe')): S[b]=foot
        for k,v in scale.items():
            for b in B.BN:
                if b.startswith(k): S[b]=v
        P,H,T,_=B.pose(V,R,S); P,H,T=B.game(P),B.game(H),B.game(T); bodyF=B.FACES[B.FG==B.GN.index('body')]; ix=B.IX
        y0=P[np.unique(bodyF),1].min(); hip0=(H[ix['upperleg01.R']]+H[ix['upperleg01.L']])/2; mv=A([hip0[0],y0,0]); P-=mv; H-=mv; T-=mv
        k=(tall-head*.80)/H[ix['head']][1]; k=tall/ (H[ix['head']][1]+ (head*.74+neck)) if 0 else (tall-head*.74-neck)/H[ix['head']][1]; P*=k; H*=k; T*=k; P[:,2]*=wide; H[:,2]*=wide; T[:,2]*=wide; s.k=k; s.headH=head
        J={n:H[ix[n]] for n in ('upperarm01.R','lowerarm01.R','wrist.R','upperleg01.R','lowerleg01.R','foot.R','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L')}; s.J=J
        hp=(J['upperleg01.R']+J['upperleg01.L'])/2; s.hip=hp*[1,1,0]+[0,.03,0]; s.neck=H[ix['head']]*[1,1,0]+[0,neck,0]; s.chest=s.hip+[0,.10,0]; s.neckbase=H[ix['neck01']]*[1,1,0]
        # weights
        W=B.W@BM; W/=np.maximum(W.sum(1,keepdims=True),1e-9); y=P[:,1]; t=ss(s.hip[1]+.0,s.hip[1]+.21,y); W[:,HIPS]=W[:,CHEST]*(1-t); W[:,CHEST]*=t
        s.V=P; s.W=W; F=tris(bodyF); hw=_head; s.F=F[hw[F].min(1)<.5]; s.F=s.F[P[s.F][:,:,1].max(1)<s.neck[1]+.05*k]
        # rest frames
        s.at=np.zeros((NB,3)); s.rot=np.tile(np.eye(3),(NB,1,1)); s.at[HIPS]=s.hip; s.at[CHEST]=s.chest; s.at[HEAD]=s.neck
        for d,z,u,f,t_,sh,ft in SIDE:
            a,e,w,l,n,q=[J[x+'.'+d] for x in ('upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot')]
            for b,p,o in ((u,a,e),(f,e,w),(t_,l,n),(sh,n,q)): s.at[b]=p; s.rot[b]=aim(o-p)
            s.at[ft]=q
        fi=(H[ix['finger3-1.R']]+H[ix['finger2-2.R']]+H[ix['finger4-2.R']]+H[ix['finger3-3.R']])/4; s.at[HAND]=fi; s.rot[HAND]=s.rot[RF]; s.at[TAIL]=s.neck; s.H=H; s.fistL=(H[ix['finger3-1.L']]+H[ix['finger2-2.L']]+H[ix['finger4-2.L']]+H[ix['finger3-3.L']])/4; s.fistR=fi
        # distance to the body on a grid
        vis=P[np.unique(s.F)]; lo=vis.min(0)-.10; hi=vis.max(0)+.10; lo[1]=-.02; hi[1]=s.neck[1]+.16; g=s.g=Grid(lo,hi,h); q=np.stack([g.X,g.Y,g.Z],-1).reshape(-1,3).astype(float); cv,cf=compact(P,s.F)
        s.cv,s.cf=cv,cf; s.cW=compact(P,s.F,W)[2]; d,I,C,_=igl.signed_distance(q,cv,cf,igl.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER) if hasattr(igl,'SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER') else igl.signed_distance(q,cv,cf,igl.pyigl_core.SignedDistanceType.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER)
        s.d=d.reshape(g.X.shape).astype(np.float32); s.d=smin(s.d,g.cap(s.neckbase,s.neck+[.0,.03,0],.05*k,.05*k),.02)
        fw=s.cW[cf].mean(1).astype(np.float32); gw=fw[I]; s.gw={n:g.blur(gw[:,b].sum(1).reshape(g.X.shape),.012) for n,b in dict(aR=[RU,RF],aL=[LU,LF],lR=[RT,RS,RFT],lL=[LT,LS,LFT]).items()}
        s.arm={}; s.legs={}
        for sd,z,*_ in SIDE:
            a,e,w=[J[x+'.'+sd] for x in ('upperarm01','lowerarm01','wrist')]; Lu=np.linalg.norm(e-a); p1=g.plane(a,e-a); p2=g.plane(e,w-e); s.arm[sd]=np.where(p2>0,Lu+p2,np.minimum(p1,Lu)); s.Lu=Lu; s.La=Lu+np.linalg.norm(w-e)
        s.soft={}
    def smooth(s,r):
        if r not in s.soft: s.soft[r]=s.g.blur(s.d,r) if r else s.d
        return s.soft[r]
    def weights(s,V,F=None,it=8):
        r=igl.signed_distance(A(V,float),s.cv,s.cf,igl.pyigl_core.SignedDistanceType.SIGNED_DISTANCE_TYPE_UNSIGNED); I,C=r[1],r[2]; t=s.cv[s.cf[I]]; a,b,c=t[:,0],t[:,1],t[:,2]; v0,v1,v2=b-a,c-a,C-a; d00=(v0*v0).sum(1);d01=(v0*v1).sum(1);d11=(v1*v1).sum(1);d20=(v2*v0).sum(1);d21=(v2*v1).sum(1); q=np.maximum(d00*d11-d01*d01,1e-12); v=np.clip((d11*d20-d01*d21)/q,0,1); w=np.clip((d00*d21-d01*d20)/q,0,1); u=np.clip(1-v-w,0,1); W=u[:,None]*s.cW[s.cf[I,0]]+v[:,None]*s.cW[s.cf[I,1]]+w[:,None]*s.cW[s.cf[I,2]]
        if F is not None and len(F):
            for _ in range(it):
                n=np.zeros_like(W); k=np.zeros(len(W)); 
                for i,j in ((0,1),(1,2),(2,0)): np.add.at(n,F[:,i],W[F[:,j]]); np.add.at(k,F[:,i],1)
                W=np.where(k[:,None]>0,.5*W+.5*n/np.maximum(k,1)[:,None],W)
        return W/W.sum(1,keepdims=True)
class Model:
    def __init__(s,b): s.b=b; s.parts=[]; s.cover=[]; s.face=None
    def put(s,V,F,col,N=None,bone=None,W=None,mat=CLOTH,bias=0,ink=1,name=''):
        if not len(F): print('  empty part',name); return
        V=A(V,float); N=vnormals(V,F) if N is None else N
        if bone is not None: W=np.zeros((len(V),NB)); W[:,bone]=1
        if W is None: W=s.b.weights(V,F)
        s.parts.append(dict(V=V,F=A(F),N=N,W=W,col=col,mat=mat,bias=np.broadcast_to(A(bias,float),(len(V),)).copy(),ink=ink,name=name))
    def field(s,f,col,n,g=None,open_=None,cover=True,soft=1.2,only=None,on=None,fold=None,**o):
        """a closed surface where the field f is zero"""
        g=g or s.b.g; V,F=g.iso(f,n,on,open_); 
        if not len(F): print('  empty field',o.get('name')); return
        N=g.normal(g.blur(f,soft*g.h),V,1.2)
        if cover and g is s.b.g: s.cover.append(f)
        if only is not None and o.get('bone') is None: W=s.b.weights(V,F); W=only(V,W); o['W']=W/W.sum(1,keepdims=True)
        if fold is not None: d=.007; o['bias']=o.get('bias',0)-np.clip((g.at(fold,V+[0,d,0])-g.at(fold,V-[0,d,0]))/(2*d)*2.6-.10,0,.85)+0
        s.put(V,F,col,N,**o); s.parts[-1]['own']=len(s.cover)-1 if cover and g is s.b.g else -2 if g is s.b.g else -1
    def tidy(s,skinN=4200,margin=.004):
        """drop skin and lower layers that the clothes hide"""
        g=s.b.g; b=s.b; V,F=b.V,b.F; hid=np.zeros(len(V),bool); u=np.unique(F)
        for f in s.cover: hid[u]|=g.at(f,V[u])<-margin
        deep=np.zeros(len(F),bool); mid=V[F].mean(1)
        for q in s.cover: deep|=g.at(q,mid)<-.012
        F=F[~(hid[F].all(1)|(deep&(hid[F].sum(1)>1)))]; 
        if len(F):
            v,f,w=compact(V,F,b.W); N=vnormals(v,f); sv,sf=simplify(v,f,skinN*Q[0]); from scipy.spatial import cKDTree as T; k=T(v).query(sv,3)[1]; w2=b.weights(sv,sf,2); s.put(sv,sf,s.skin,norm(N[k].mean(1)),W=w2,mat=SKIN,name='skin')
            if hasattr(s,'handcol'):           # gloves are the hands in another colour
                p=s.parts[-1]; far=np.maximum(*[np.where(w2[:,RF if d=='R' else LF]>.5,np.einsum('ij,j->i',sv-b.J['wrist.'+d],norm(b.J['wrist.'+d]-b.J['lowerarm01.'+d])),-9) for d in 'RL']); k=(far[sf]>-.004).all(1); s.parts.pop()
                for c,q,mt in ((s.skin,~k,SKIN),(s.handcol,k,CLOTH)):
                    if q.any(): V2,F2,N2,W2=compact(p['V'],p['F'][q],p['N'],p['W']); s.put(V2,F2,c,N2,W=W2,mat=mt,name='skin')
        for p in s.parts:
            if p.get('own',-1)==-1: continue
            h=np.zeros(len(p['V']),bool)
            for i,f in enumerate(s.cover):
                if i!=p['own']: h|=g.at(f,p['V'])<-.010
            k=~h[p['F']].all(1)
            if not k.all() and k.any(): p['V'],p['F'],p['N'],p['W'],p['bias']=compact(p['V'],p['F'][k],p['N'],p['W'],p['bias'])
    def count(s): return sum(len(p['F']) for p in s.parts)
