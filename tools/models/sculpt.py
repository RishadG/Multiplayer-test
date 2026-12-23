"""Heads, hair and shoes."""
from forge import *
import forge as _f
HG=lambda h=.004:Grid((-.23,-.06,-.21),(.21,.40,.21),h)
def head_field(g,o):
    """chin at y=0, crown at .33, facing +x"""
    m=o.get('male',.5); jw=o.get('jaw',.5); w=o.get('wide',1.0); f=g.egg((-.018,.203,0),(.150,.127,.124*w)); f=smin(f,g.egg((.030,.128,0),(.103,.110,.098*w)),.05)
    jy=.075-.012*m; jz=(.064+.028*jw)*w
    for z in (1,-1):
        f=smin(f,g.cap((-.012,jy+.018,z*jz),(.085,.032,z*(.011+.016*jw)),.028,.021+.004*jw),.045); f=smin(f,g.egg((.070,.098,z*.052*w),(.036,.030,.034)),.035)
    f=smin(f,g.egg((.091+o.get('chin',0),.027,0),(.026,.022,.022+.014*jw)),.03); f=smin(f,g.cap((-.02,.10,0),(.055,.055,0),.05),.04)
    br=o.get('brow',.5*m)
    for z in (1,-1): f=smin(f,g.cap((.124,.170,z*.012),(.098,.176,z*.075*w),.010+.008*br,.010),.03); f=smax(f,-g.egg((.150,.142,z*.049*w),(.036,.026+.004*br,.036)),.028)
    f=smin(f,g.egg((.075,.215,0),(.062,.062,.085*w)),.05)
    nz=o.get('nose',1.); nw=o.get('nosew',1.); f=smin(f,g.cap((.118,.152,0),(.142+.012*nz,.104,0),.0055,.0095+.002*nz),.018)
    for z in (1,-1): f=smin(f,g.egg((.136,.099,z*.011*nw),(.012,.0085,.0085*nw)),.010)
    lp=o.get('lips',.6); 
    f=smin(f,g.cap((.121,.0665,-.013),(.121,.0665,.013),.0052+.004*lp),.012); f=smin(f,g.cap((.118,.0535,-.010),(.118,.0535,.010),.0055+.005*lp),.012); f=smax(f,-g.cap((.132,.0605,-.013),(.132,.0605,.013),.0030),.008)
    if o.get('ears',1):
        for z in (1,-1):
            R=rotm(.12*z,.50*z,.14); c=A((-.026,.126,z*(.121*w+.007))); e=g.egg(c,(.031,.045,.014),R); e=smax(e,-g.egg(c+A((.007,.004,z*.014)),(.018,.030,.013),R),.003); e=smin(e,g.cap(c+A((.004,.004,z*.004)),c+A((.010,-.018,z*.006)),.006),.004); f=smin(f,e,.004)
    return f
class Head:
    def __init__(s,m,col,n=2000,**o):
        b=m.b; s.g=g=HG(); s.o=o; s.m=m; s.k=b.headH/.33; f=head_field(g,o); s.f=f; s.off=b.neck-A((-.028,.088,0))*s.k; V,F=g.iso(f,n); 
        # shading comes mostly from a simpler, rounder head, so the face stays clean
        k=(np.abs(V[:,2])>.108)&(np.abs(V[:,1]-.126)<.05)&(V[:,0]<.02); N=norm(g.normal(g.blur(f,.005),V)*np.where(k,1.6,.55)[:,None]+g.normal(g.blur(f,.020),V)*.75); s.col=col
        m.put(s.out(V),F,col,N,bone=HEAD,mat=SKIN,name='head',bias=np.where((V[:,1]<.03)&(V[:,0]<.07),-.25,0)-s.earhole(V)*.9); s.patch(); s.smoothf=g.blur(f,.010)
    def earhole(s,V):
        w=s.o.get('wide',1.); q=0
        for z in (1,-1): d=(V-A((-.022,.130,z*(.121*w+.012))))/A((.014,.026,.014)); q=q+np.clip(1.25-(d**2).sum(1),0,1)
        return np.minimum(q*1.5,1)
    def out(s,V): return A(V)*s.k+s.off
    def patch(s,nu=22,nv=18,a=1.12,y0=.012,y1=.232):
        """the area the drawn face goes on, with a flat unwrap"""
        g=s.g; f=s.f; U,Vv=np.meshgrid(np.linspace(-1,1,nu+1),np.linspace(0,1,nv+1)); az=U.ravel()*a; y=y0+(y1-y0)*Vv.ravel(); D=np.stack([np.cos(az),0*az,np.sin(az)],1); O=np.stack([0*az+.0,y,0*az],1); lo=np.zeros(len(az)); hi=np.full(len(az),.21)
        for i in range(60):               # walk inwards from outside until we meet the skin
            v=g.at(f,O+D*hi[:,None]); hi=np.where(v>0,hi-np.maximum(v*.8,.0004),hi)
        P=O+D*(hi+.0012+.0055*np.exp(-((y-.058)/.022)**2-(hi*np.sin(az)/.034)**2))[:,None]; N=g.normal(g.blur(f,.024),P); idx=[]
        for j in range(nv):
            for i in range(nu): q=j*(nu+1)+i; idx+=[(q,q+nu+1,q+1),(q+1,q+nu+1,q+nu+2)]
        F=A(idx); c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); 
        if (c*N[F[:,0]]).sum()<0: F=F[:,[0,2,1]]
        s.m.face=dict(V=s.out(P)-s.m.b.neck,N=N,uv=np.stack([(U.ravel()+1)/2,Vv.ravel()],1),F=F)
    def on(s,az,el,out=0):
        """a point on the head: az around from the face, el up from the ears' level, out metres off the skin"""
        az,el,out=np.broadcast_arrays(A(az,float),A(el,float),A(out,float)); D=np.stack([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)],-1).reshape(-1,3); c=A((-.012,.185,0)); t=np.full(len(D),.24)
        for i in range(40): v=s.g.at(s.smoothf,np.clip(c+D*t[:,None],s.g.lo+.004,None)); t=np.where(v>0,t-np.maximum(v*.9,.0003),t)
        return (c+D*(t+out.ravel())[:,None]).reshape(az.shape+(3,))
    def shell(s,col,cut,off=.012,n=900,mat=HAIR,lump=0,bone=HEAD,base=None,**o):
        """something that covers part of the head: cut(g) is negative where it exists"""
        g=s.g; f=(s.smoothf if base is None else base)-off-lump; f=smax(f,cut,.006); V,F=g.iso(f,n,s.f-.004); N=g.normal(g.blur(f,.004),V); s.m.put(s.out(V),F,col,N,bone=bone,mat=mat,**o); return f
    def line(s,front=.235,side=.165,back=.075,g=None):
        '''a hairline: height at the forehead, by the ears and at the nape. Negative above it'''
        g=g or s.g; a=np.arctan2(np.abs(g.Z),g.X+.01); return (front+(side-front)*ss(.75,1.25,a)+(back-side)*ss(1.75,2.3,a)-g.Y).astype(np.float32)
    def put(s,f,col,n,g=None,mat=CLOTH,on=None,bone=HEAD,**o):
        g=g or s.g; V,F=g.iso(f,n,on); N=g.normal(g.blur(f,g.h),V); s.m.put(s.out(V),F,col,N,bone=bone,mat=mat,**o)
    def balls(s,L,col,round=.35,bone=HEAD,mat=LOCK,**o):
        '''curls and pompoms: (x, y, z, r)'''
        nu,nv=(8,6) if Q[0]>=.75 else (7,5); out=[]
        for x,y,z,r in L:
            u=np.linspace(0,2*np.pi,nu,endpoint=False); P=[];F=[]
            for j in range(1,nv): t=np.pi*j/nv; P+=[(np.sin(t)*np.cos(a+j*.4),np.cos(t),np.sin(t)*np.sin(a+j*.4)) for a in u]
            P+=[(0,1,0),(0,-1,0)]; k=len(P)
            for i in range(nu):
                F+=[(k-2,(i+1)%nu,i),(k-1,(nv-2)*nu+i,(nv-2)*nu+(i+1)%nu)]
                for j in range(nv-2): p,q=j*nu+i,j*nu+(i+1)%nu; F+=[(p,q,p+nu),(q,q+nu,p+nu)]
            N=A(P,float); F=A(F); c=np.cross(N[F[:,1]]-N[F[:,0]],N[F[:,2]]-N[F[:,0]]); F=F[:,[0,2,1]] if (c*N[F[:,0]]).sum()<0 else F; out.append((N*r*[1,.94,1]+[x,y,z],F,N))
        V,F,N=join(out); N=norm(N+norm(V-A((-.012,.185,0)))*round); s.m.put(s.out(V),F,col,N,bone=bone,mat=mat,**o)
def spline(P,t):
    P=A(P,float); n=len(P)-1; x=np.clip(t,0,1)*n; i=np.minimum(x.astype(int),n-1); f=(x-i)[:,None]; g=lambda k:P[np.clip(k,0,n)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def strand(pts,w,th,mid,nu=7,nv=7,root=.55,peak=.30,tip=1.0,blunt=0,flat=.35,twist=0):
    if _f.Q[0]<.75: nu,nv=min(nu,6),max(4,min(nv,6 if nv<=8 else 8))
    """a clump of hair: a swept shape, full in the middle, pointed at the tip, flatter on the inside. Returns V, F, N"""
    v=np.linspace(0,1,nv+1)**.92; C=spline(pts,v); e=.02; T=norm(spline(pts,v+e)-spline(pts,v-e)); O=norm(C-A(mid)); S=norm(np.cross(T,O)); Q=norm(np.cross(S,T)); r=np.where(v<peak,root+(1-root)*np.sin(np.clip(v/peak,0,1)*np.pi/2),np.maximum(0,1-(np.maximum(v-peak,0)/(1-peak))**(1.7*tip))**.9)
    if blunt: r=np.where(v<.9,np.maximum(r,1-blunt*.1),np.sqrt(np.maximum(0,1-((v-.9)/.1)**2)))
    a=np.linspace(0,2*np.pi,nu,endpoint=False); ca,sa=np.cos(a),np.sin(a); sb=np.where(sa<0,sa*flat,sa); tw=twist*v
    P=C[:,None]+w*r[:,None,None]*(ca[None,:,None]*S[:,None])+th*r[:,None,None]*(sb[None,:,None]*Q[:,None]); N=norm(ca[None,:,None]*S[:,None]*th+sa[None,:,None]*Q[:,None]*w)
    # tips point along the strand
    N=norm(N+T[:,None]*(ss(.8,1,v)*.5)[:,None,None]); V=P.reshape(-1,3); N=N.reshape(-1,3); F=[]
    for j in range(nv):
        for i in range(nu): p,q=j*nu+i,j*nu+(i+1)%nu; F+=[(p,q,p+nu),(q,q+nu,p+nu)]
    F=A(F); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (c*N[F[:,0]]).sum()<0: F=F[:,[0,2,1]]
    return V,F,N
def join(L): 
    o=0; V=[];F=[];N=[]
    for v,f,n in L: V.append(v); F.append(f+o); N.append(n); o+=len(v)
    return np.vstack(V),np.vstack(F),np.vstack(N)
class Hair:
    def __init__(s,h,col): s.h=h; s.col=col; s.L=[]
    def add(s,path,w,th=None,nv=7,nu=7,**o):
        """path: (az, el, out) points over the head"""
        P=s.h.on(*zip(*path)); s.L.append(strand(P,w,th or w*.55,(-.02,.17,0),nu=nu,nv=nv,**o))
    def free(s,pts,w,th=None,mid=(-.02,.17,0),**o): s.L.append(strand(pts,w,th or w*.55,mid,**o))
    def both(s,path,w,th=None,**o):
        s.add(path,w,th,**o); s.add([(-a,e,q) for a,e,q in path],w,th,**o)
    def done(s,bone=HEAD,round=.45,mat=LOCK,at=None,**o):
        V,F,N=join(s.L); c=A((-.012,.185,0)); 
        if round: N=norm(N+norm(V-c)*round)
        s.h.m.put(s.h.out(V) if at is None else V,F,s.col,N,bone=bone,mat=mat,**o); s.L=[]
def lathe(rings,nu=16,e=1.):
    """rings of (y, x, z, rx, rz), smooth"""
    R=A(rings,float); V=[];F=[]; a=np.linspace(0,2*np.pi,nu,endpoint=False); p=lambda v:np.sign(v)*np.abs(v)**e
    for y,x,z,rx,rz in R: V.append(np.stack([x+rx*p(np.cos(a)),0*a+y,z+rz*p(np.sin(a))],1))
    n=len(R)
    for j in range(n-1):
        for i in range(nu): q,r=j*nu+i,j*nu+(i+1)%nu; F+=[(q,q+nu,r),(r,q+nu,r+nu)]
    V=np.vstack(V+[A([[R[0,1],R[0,0],R[0,2]],[R[-1,1],R[-1,0],R[-1,2]]])]); t=n*nu
    for i in range(nu): F+=[(t,i,(i+1)%nu),(t+1,(n-1)*nu+(i+1)%nu,(n-1)*nu+i)]
    return V,A(F)
# ---- shoes, built around the ankle with the ground at y=0
def shoe(m,style='sneaker',col=0xffffff,sole=0xffffff,toe=None,accent=None,lace=None,size=1.,top=.13,n=(560,240),wide=1.,tongue=1,lift=.0):
    b=m.b; g=Grid((-.13,-.01,-.085),(.27,max(top+.05,.19),.085),.005)
    x,z=g.X,g.Z; heel,mid,ball=(-.040,.050),(.045,.045),(.128,.056)
    c2=lambda c,r,dz=0:np.sqrt((x-c)**2+(z-dz)**2)-r
    foot=smin(smin(c2(-.040,.050*wide),c2(.045,.044*wide),.05),smin(c2(.128,.056*wide,.0),c2(.165,.043*wide,-.004),.04),.06); spring=.020*ss(.11,.23,x)**1.5; Y=g.Y-spring
    up=smin(g.egg((.118,.050,0),(.098,.050,.055*wide)),g.egg((.045,.066,0),(.095,.056,.048*wide)),.04); up=smin(up,g.egg((-.036,.062,0),(.056,.066,.047*wide)),.04); up=smin(up,g.cap((-.022,.085,0),(-.018,top,0),.050*wide,.049*wide),.045)
    boxy=style in('boot','work'); 
    if boxy: up=smin(up,g.egg((.135,.055,0),(.085,.052,.060*wide)),.02)
    body=smax(up,.022-Y,.006); body=smax(body,g.plane((-.02,top,0),(-.12 if not boxy else 0,1,0)),.008)
    th=.036 if style=='sneaker' else .030 if boxy else .020; so=smax(smax(foot-.004,Y-th,.008),-Y,.006)
    if boxy: so=smax(so,-smax(c2(.045,.03),Y-.014,.006),.006)
    parts=[(body,col,n[0],1.,CLOTH),(so,sole,n[1],1.,CLOTH)]
    if toe is not None: parts.append((smax(up-.0035,smax(.150-x+ (Y-.03)*.35,.024-Y,.004),.004),toe,130,.7,CLOTH,up))
    if accent is not None: parts.append((smax(up-.004,smax(np.abs((x-.030)+(Y-.075)*.55)-.016,smax(.030-Y,.030-np.abs(z),.004),.004),.004),accent,120,.5,CLOTH,up))
    if tongue and top<.18 and style not in('slip','wrestle'): parts.append((g.egg((.028,top-.004,0),(.013,.036,.027),rotm(0,0,.42)),col,110,.8,CLOTH))
    if lace is not None:
        q=np.full(x.shape,9.,np.float32)
        for i in range(3): c=.047+i*.026; yy=.121-i*.0155; q=np.minimum(q,g.cap((c,yy-.003,-.026),(c,yy,.0),.0062)); q=np.minimum(q,g.cap((c,yy,0),(c,yy-.003,.026),.0062))
        parts.append((q,lace,150,.35,CLOTH))
    for d,zs,_,_,_,sh,ft in SIDE:
        an=b.J['foot.'+d]; tn=b.H[B.IX['toe2-1.'+d]] if 'toe2-1.'+d in B.IX else an+A([.1,0,0]); yaw=np.clip(np.arctan2((tn-an)[2],(tn-an)[0]),-.35,.35); c,s_=np.cos(yaw),np.sin(yaw); R=A([[c,0,-s_],[0,1,0],[s_,0,c]])
        for f,cl,k,ink,mt,*on in parts:
            V,F=g.iso(f,k,*on)
            if not len(F): print('  empty shoe part'); continue
            N=g.normal(g.blur(f,.004),V); V=V.copy(); 
            if zs<0: V[:,2]*=-1; N[:,2]*=-1; F=F[:,[0,2,1]]
            Vw=(V*size)@R.T+A([an[0]+.004,lift,an[2]]); W=np.zeros((len(V),NB)); t=ss(an[1]+.015,an[1]+.055,Vw[:,1]); W[:,sh]=t; W[:,ft]=1-t; m.put(Vw,F,cl,N@R.T,W=W,ink=ink,mat=mt,name='shoe')
    s=m.b; g2=s.g; near=np.minimum(*[np.sqrt((g2.X-s.J['foot.'+d][0]-.04)**2*.35+(g2.Z-s.J['foot.'+d][2])**2) for d in 'RL']); m.cover.append(np.maximum(g2.Y-(top-(.05 if top>.18 else .014))*size,near-.16).astype(np.float32))
