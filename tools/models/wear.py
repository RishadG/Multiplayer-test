"""Clothes: each one is the body's surface moved outwards, cut at hems, with folds pushed into it."""
from sculpt import *
class Wear:
    def __init__(s,m): s.m=m; s.b=m.b; s.g=m.b.g; b=s.b; s.hipY=b.hip[1]; s.kneeY=b.J['lowerleg01.R'][1]; s.ankY=b.J['foot.R'][1]; s.crY=s.hipY-.115; s.nb=b.neckbase; s.Lu,s.La=b.Lu,b.La
    def ridge(s,p,q,amp,w,taper=.6):
        """a fold running from p to q, fading towards q"""
        d,t=s.g.seg(p,q); return amp*(1-taper*t)*np.exp(-(d/(w*(1-.4*t)))**2)
    def arms(s,ln,lo=.30,hi=.62):
        """cut both sleeves ln metres down from the shoulder"""
        out=-9.
        for d in 'RL': k=ss(lo,hi,s.b.gw['a'+d]); out=np.maximum(out,(1-k)*-.12+k*np.clip(s.b.arm[d]-ln,-.2,.2))
        return out
    noarms=property(lambda s:(np.maximum(s.b.gw['aR'],s.b.gw['aL'])-.4)*.25)
    def scoop(s,r=.085,x=.0,y=None):
        '''a round neck hole seen from above; negative outside it'''
        k=r-np.sqrt(((s.g.X-s.nb[0]-x)/1.12)**2+(s.g.Z/1.2)**2); back=ss(.02,-.05,s.g.X-s.nb[0]); return np.where(s.g.Y>s.nb[1]-.16,k,-.1)*(1-back)+back*np.minimum(k,s.g.Y-s.nb[1]-.005)
    def vee(s,y,k): return np.where(s.g.X>s.nb[0]-.01,(s.g.Y-y)*k-np.abs(s.g.Z),-9)*(1/np.sqrt(1+k*k))
    def neckcut(s,drop=.03,tilt=.55,x=0): return s.g.plane((s.nb[0]+x,s.nb[1]+.045-drop,0),(tilt,1,0))
    def ring(s,y,amp,w): return amp*np.exp(-((s.g.Y-y)/w)**2)
    def armring(s,at,amp,w,skew=0):
        out=0
        for d in 'RL': out=out+amp*np.exp(-((s.b.arm[d]+skew*(s.g.X-s.b.J['lowerarm01.'+d][0])-at)/w)**2)*ss(.3,.6,s.b.gw['a'+d])
        return out
    def leg(s,d):
        """sideways and forward distance from the middle of a leg"""
        z=1 if d=='R' else -1; J=s.b.J; ys=[J['foot.'+d][1],J['lowerleg01.'+d][1],J['upperleg01.'+d][1]]; Q=np.stack([J['foot.'+d],J['lowerleg01.'+d],J['upperleg01.'+d]]); return (s.g.Z-np.interp(s.g.Y,ys,Q[:,2]).astype(np.float32))*z,s.g.X-np.interp(s.g.Y,ys,Q[:,0]).astype(np.float32)
    def top(s,col,off=.012,hem=None,sleeve=.05,neck=(.03,.55),r=.010,n=2200,folds=1,puff=0,open=None,skirt=None,**o):
        g=s.g; b=s.b; hem=s.hipY-.03 if hem is None else hem; F=0.; sh=b.J['upperarm01.R']; wy=s.hipY+.13
        if folds:
            for z in (1,-1):
                a=A([sh[0]+.03,sh[1]-.085,z*(sh[2]-.035)]); F=F+s.ridge(a,(.11,sh[1]-.19,z*.045),.016*folds,.014)+s.ridge(a-[.0,.03,0],(.09,wy+.09,z*.045),.014*folds,.012)+s.ridge(a*[-1,1,1],(-.09,sh[1]-.16,z*.04),.010*folds,.016)
                F=F+s.ridge((-.02,wy+.05,z*.15),(.10,wy-.03,z*.02),.015*folds,.011)+s.ridge((-.02,wy-.0,z*.15),(-.09,wy+.06,z*.03),.015*folds,.012)
            if sleeve>s.Lu: F=F+s.armring(s.Lu-.035,.010*folds,.014,.5)-s.armring(s.Lu+.002,.005*folds,.012,.5)+s.armring(s.Lu+.038,.010*folds,.014,-.5)+s.armring(sleeve-.035,.012*folds,.016,.2)
            elif sleeve>.12: F=F+s.armring(sleeve*.55,.006*folds,.018,.8)
        if puff: F=F+s.ring(hem+.045,puff,.040)*(1-ss(.3,.6,np.maximum(b.gw['aR'],b.gw['aL'])))
        f=b.smooth(r)-off-F
        s.long=bool(skirt)
        if skirt: t=np.clip((s.hipY+.10-g.Y)/(s.hipY+.10-hem),0,1); rx,rz=skirt[0]+skirt[2]*t,skirt[1]+skirt[2]*t; k=(np.sqrt(((g.X-skirt[3])/rx)**2+(g.Z/rz)**2)-1)*np.minimum(rx,rz); f=np.where(g.Y<s.hipY+.10,smin(f,smax(k,g.Y-s.hipY-.09,.02),.02),smin(f,smax(k,g.Y-s.hipY-.09,.02),.02))
        f=smax(f,smax(hem-g.Y,s.arms(sleeve),.004),.006); f=smax(f,smax(s.scoop(*neck[1:]),s.neckcut(-.02,.2),.004) if neck[0]=='scoop' else np.maximum(s.neckcut(.012,.35),s.vee(*neck[1:])) if neck[0]=='vee' else s.neckcut(*neck),.005); legs=g.Y<s.crY; f=f if skirt else np.where(legs,np.maximum(f,.004-np.abs(g.Z)),f)
        if open: f=np.where(g.X>0,smax(f,open[0]+open[1]*np.clip(g.Y-hem,0,1)-np.abs(g.Z),.004),f)
        f=np.maximum(f.astype(np.float32),-9); s.m.field(f,col,n,only=s.coat if skirt else None,**o); return f
    def coat(s,V,W):
        t=ss(s.hipY+.02,s.crY-.10,V[:,1]); k=ss(-.10,.10,V[:,2]); Z=np.zeros_like(W); Z[:,HIPS]=.45; Z[:,RT]=.55*k; Z[:,LT]=.55*(1-k); return W*(1-t[:,None])+Z*t[:,None]
    def pants(s,col,off=.010,waist=None,hem=None,flare=0,r=.010,n=2200,folds=1,stack=0,wide=0,**o):
        g=s.g; b=s.b; s.long=False; waist=s.hipY+.06 if waist is None else waist; hem=s.ankY+.03 if hem is None else hem; F=0.
        if folds:
            for z in (1,-1):
                hp=b.J['upperleg01.R' if z>0 else 'upperleg01.L']; kn=b.J['lowerleg01.R' if z>0 else 'lowerleg01.L']
                F=F+s.ridge((.05,s.crY+.015,z*.012),(.10,s.crY+.075,z*.14),.017*folds,.012)+s.ridge((.05,s.crY-.02,z*.03),(.10,s.crY-.07,z*.15),.016*folds,.012)+s.ridge((hp[0],s.crY+.02,hp[2]*2.0),(hp[0]+.07,s.crY-.14,hp[2]*1.6),.014*folds,.012)+s.ridge((-.05,s.crY-.01,z*.03),(-.09,s.crY-.07,z*.13),.012*folds,.015)
                if hem<kn[1]-.05:
                    F=F+s.ridge((kn[0]-.05,kn[1]+.005,kn[2]-z*.05),(kn[0]+.05,kn[1]+.045,kn[2]+z*.05),.011*folds,.013)+s.ridge((kn[0]-.055,kn[1]-.03,kn[2]+z*.05),(kn[0]+.05,kn[1]-.05,kn[2]-z*.04),.011*folds,.013)+s.ridge((kn[0]-.06,kn[1]-.075,kn[2]-z*.04),(kn[0]+.02,kn[1]-.13,kn[2]+z*.05),.008*folds,.014)
        if stack: F=F+stack*(np.exp(-((g.Y+.25*g.X-hem-.035)/.016)**2)+.8*np.exp(-((g.Y-.2*g.X-hem-.085)/.018)**2)+.55*np.exp(-((g.Y+.15*g.X-hem-.140)/.020)**2))
        t=np.clip((s.hipY-g.Y)/(s.hipY-hem),0,1); f=b.smooth(r)-off-F-flare*t**1.5-wide*ss(0,.25,t)*1.0; f=smax(f,smax(g.Y-waist,hem-g.Y,.004),.005); f=np.maximum(f,s.noarms); f=np.where(g.Y<s.crY+.0,smax(f,.004-np.abs(g.Z),.004),f); s.m.field(f,col,n,open_=hem,only=s.eachleg,**o); return f
    def eachleg(s,V,W):
        """below the crotch each trouser leg follows its own thigh"""
        t=ss(s.crY+.015,s.crY-.06,V[:,1])[:,None]; r=V[:,2:3]>0; Q=W.copy(); o=W[:,RT]+W[:,LT]+W[:,HIPS]+W[:,CHEST]; Q[:,[HIPS,CHEST,RT,LT]]=0; k=np.where(r[:,0],W[:,LS]+W[:,LFT],W[:,RS]+W[:,RFT]); Q[r[:,0],LS]=0; Q[r[:,0],LFT]=0; Q[~r[:,0],RS]=0; Q[~r[:,0],RFT]=0; Q[r[:,0],RT]=(o+k)[r[:,0]]; Q[~r[:,0],LT]=(o+k)[~r[:,0]]; return W*(1-t)+Q*t
    def patch(s,f,col,where,up=.0035,n=300,k=.003,**o):
        """something sewn on: follows f, raised a little, only where `where` is negative"""
        q=smax(f-up,where,k); q=smax(q,-(f+.012),.002); o.setdefault('ink',.55); s.m.field(q,col,n,cover=False,on=f if not o.pop('back',0) else None,**o)
    def mark(s,f,col,pts,w=.010,both=1,**o):
        """a crease drawn as a clean wedge of shadow lying on the cloth"""
        g=s.g; q=g.blur(f,.008); P=spline(A(pts,float),np.linspace(0,1,7))
        for z in ((1,-1) if both else (1,)):
            p=P*[1,1,z]
            for _ in range(14): p=p-g.normal(q,p)*np.clip(g.at(f,p),-.03,.03)[:,None]*.8
            n=g.normal(q,p); T=norm(np.gradient(p,axis=0)); S=norm(np.cross(n,T)); t=np.linspace(0,1,7); r=w*np.sin(np.pi*np.clip(t,0,1)**.6)**.9; p=p+n*.0028; V=np.concatenate([p-S*r[:,None],p+S*r[:,None]*.55]); N=np.concatenate([n,n]); F=[]
            for i in range(6): F+=[(i,i+1,7+i),(7+i,i+1,8+i)]
            F=A(F); 
            if (np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])*N[F[:,0]]).sum()<0: F=F[:,[0,2,1]]
            s.m.put(V,F,col,N,bias=-1.05,ink=.01,name='crease',**o)
    def band(s,at,col,h=.02,off=.006,n=260,**o):
        '''a wristband on bare skin'''
        q=9.; f=s.b.smooth(.006)
        for d in 'RL': q=np.minimum(q,np.maximum(np.abs(s.b.arm[d]-at)-h,(.5-s.b.gw['a'+d])*.3))
        s.m.field(smax(f-off,q,.004),col,n,cover=False,on=f,**o)
    def stud(s,f,col,p,r=.014,both=1,n=None,mat=SHINY,**o):
        for z in ((1,-1) if both else (1,)):
            q=A([p],float)*[1,1,z]
            for _ in range(14): q=q-s.g.normal(f,q)*np.clip(s.g.at(f,q),-.03,.03)[:,None]*.8
            nn=s.g.normal(f,q)[0]; V,F=lathe([(0,0,0,r,r),(r*.45,0,0,r*.85,r*.85),(r*.65,0,0,r*.4,r*.4)],8); R=aim(nn,(0,1,0)); V=V@R.T+q[0]; F=F if (np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]])@(V[F[0]].mean(0)-V.mean(0)))>0 else F[:,[0,2,1]]; s.m.put(V,F,col,mat=mat,ink=.6,name='stud',**o)
    def hang(s,col,p,w=.018,th=.006,bone=HIPS,**o): V,F,N=strand(p,w,th,(0,p[0][1],0),nu=5,nv=5,blunt=1); s.m.put(V,F,col,N,**({'bone':bone} if bone is not None else {}),name='cord',**o)
    def belt(s,f,col,y,h=.02,up=.007,n=420,tilt=0,**o): s.patch(f,col,np.maximum(np.abs(s.g.Y-y-tilt*s.g.X)-h,s.noarms),up,n,**{'ink':.8,**({'only':s.coat} if getattr(s,'long',0) else {}),**o})
    def cuffs(s,f,col,at,h=.018,up=.006,n=360,**o):
        q=9.
        for d in 'RL': q=np.minimum(q,np.maximum(np.abs(s.b.arm[d]-at)-h,(.5-s.b.gw['a'+d])*.3))
        s.patch(f,col,q,up,n,**{'ink':.8,**o})
    def legcuffs(s,f,col,y,h=.02,up=.006,n=360,**o): s.patch(f,col,np.maximum(np.maximum(np.abs(s.g.Y-y)-h,s.noarms),.009-np.abs(s.g.Z)),up,n,open_=y-h,**{'ink':.8,'back':1,'only':s.eachleg,**o})
    def legstripe(s,f,col,w=.018,y0=None,y1=9,up=.0035,n=420,**o):
        q=9.
        for d in 'RL': a,x=s.leg(d); q=np.minimum(q,np.maximum(np.abs(x)-w,.02-a))
        q=np.maximum(q,s.noarms); q=np.maximum(q,g_ if (g_:=s.g.Y-y1) is not None else q); 
        if y0 is not None: q=np.maximum(q,y0-s.g.Y)
        s.patch(f,col,q,up,n,only=s.eachleg,**o)
    def armstripe(s,f,col,w=.013,s0=.0,s1=9,up=.0035,n=360,**o):
        q=9.
        for d,z,*_ in SIDE:
            J=s.b.J; a,e,w_=J['upperarm01.'+d],J['lowerarm01.'+d],J['wrist.'+d]; x=s.g.X-np.interp(s.b.arm[d],[0,s.Lu,s.La],[a[0],e[0],w_[0]]).astype(np.float32); mid=np.interp(s.b.arm[d],[0,s.Lu,s.La],[a[1],e[1],w_[1]]).astype(np.float32); q=np.minimum(q,np.maximum(np.maximum(np.abs(x)-w,mid-s.g.Y+.0),np.maximum(np.maximum(s0-s.b.arm[d],s.b.arm[d]-s1),(.35-s.b.gw['a'+d])*.3)))
        s.patch(f,col,q,up,n,**o)
    def front(s,z,w): return np.maximum(np.abs(s.g.Z-z)-w,.0-s.g.X)
    def hood(s,col,size=1.,n=700,**o):
        """a hood lying on the back"""
        g=s.g; c=s.nb+A([0,.02,0]); q=9.; P=[]
        for a in np.linspace(-2.5,2.5,11): back=.5+.5*np.cos(a); P.append((c+A([-np.cos(a)*(.075+.045*back),-.010+.02*back-.035*(1-back),np.sin(a)*(.098+.01*back)]),(.026+.022*back)*size))
        for (p,r),(p2,r2) in zip(P,P[1:]): q=smin(q,g.cap(p,p2,r,r2),.012)
        q=smin(q,g.egg(c+A([-.115,-.075,0])*size**.5,(.050*size,.085*size,.095*size),rotm(0,0,-.15)),.035); q=smax(q,-g.egg(c+A([-.03,.085,0]),(.085,.085,.080)),.012); s.m.field(q,col,n,cover=False,only=lambda V,W:onto(V,CHEST),**o); return q
    def collar(s,col,h=.05,r=.075,open=0,n=420,up=.012,lean=.35,**o):
        """a stand-up collar"""
        g=s.g; c=s.nb+A([.0,.012,0]); R=np.sqrt(((g.X-c[0]+.0+(g.Y-c[1])*-.25)/1.0)**2+(g.Z/1.12)**2); q=np.maximum(np.abs(R-(r+(g.Y-c[1])*.12))-.007,np.maximum(c[1]-.05-g.Y-g.X*lean,g.Y-(c[1]+h)+g.X*lean)); 
        if open: q=np.maximum(q,open-np.arctan2(np.abs(g.Z),g.X-c[0]))if 0 else np.maximum(q,-(np.abs(g.Z)-open*np.maximum(0,g.Y-c[1]+.05)-.0) *1.0 if 1 else q)*1.0 if False else np.where(g.X>c[0],np.maximum(q,open*np.maximum(.1,(g.Y-c[1]+.06)/.1)-np.abs(g.Z)),q)
        s.m.field(q.astype(np.float32),col,n,cover=False,only=lambda V,W:onto(V,CHEST),**o)
def onto(V,*b): W=np.zeros((len(V),NB)); W[:,list(b)]=1/len(b); return W
def handframe(b,d):
    H=b.H; ix=B.IX; w=H[ix['wrist.'+d]]; k=H[ix['finger3-1.'+d]]; al=norm(k-w); th=H[ix['finger2-1.'+d]]-H[ix['finger5-1.'+d]]; th=norm(th-al*(th@al)); pn=np.cross(al,th); c=b.fistR if d=='R' else b.fistL
    if pn@(c-(w+k)/2)<0: pn=-pn
    return w,al,th,pn          # wrist, along the hand, towards the thumb, towards the palm
def glove(m,col,cuff=0xffffff,size=1.,n=620):
    """boxing gloves"""
    g=Grid((-.09,-.12,-.10),(.20,.12,.11),.0055)      # x along the hand, y to the thumb, z to the palm
    f=smin(g.egg((.075,0,.000),(.088,.066,.055)),g.egg((.100,-.004,.030),(.062,.062,.050)),.03); f=smax(f,-g.cap((.055,-.05,.092),(.055,.05,.092),.018),.02); f=smin(f,g.cap((.0,0,0),(-.03,0,0),.047,.046),.03); th=smin(g.cap((.030,.050,.020),(.088,.058,.044),.026,.024),g.egg((.02,.03,.01),(.03,.03,.03)),.02); f=smin(f,th,.007); f=smax(f,-.028-g.X,.004)
    c=np.maximum(np.sqrt((g.Y/.056)**2+(g.Z/.053)**2)*.055-.055,np.abs(g.X+.052)-.028); c=smax(c,np.abs(g.X+.052)-.028,.008)
    for d,z,*_ in SIDE:
        w,al,th_,pn=handframe(m.b,d); R=np.stack([al,th_,pn],1); hand=np.linalg.det(R)>0
        for q,cl,k,mt in ((f,col,n,SHINY),(c,cuff,200,CLOTH)):
            V,F=g.iso(q,k); N=g.normal(g.blur(q,.004),V); F=F if hand else F[:,[0,2,1]]; m.put(V*size@R.T+w,F,cl,N@R.T,bone=RF if d=='R' else LF,mat=mt,name='glove')
    b=m.b; q=np.minimum(*[np.linalg.norm(b.V-b.J['wrist.'+d],axis=1)-.0 for d in 'RL']); k=np.maximum(b.W[:,RF],b.W[:,LF]); hidev=np.zeros(len(b.V),bool)
    for d in 'RL': w,al,_,_=handframe(b,d); hidev|=((b.V-w)@al>-.05)&(b.W[:,RF if d=='R' else LF]>.6)
    b.F=b.F[~hidev[b.F].all(1)]
def tail(m,pts,w,th,col,mat=HAIR,mid=(.05,-.4,0),n=(8,10),**o):
    """hangs from the swinging tail bone; points are measured from it"""
    p=A(pts,float); V,F,N=strand(p,w,th,mid,nu=n[0],nv=n[1],**{k:v for k,v in o.items() if k in('root','peak','tip','blunt','flat')}); m.put(V+m.b.at[TAIL],F,col,N,bone=TAIL,mat=mat,ink=o.get('ink',1),name='tail')
