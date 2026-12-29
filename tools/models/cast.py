from wear import *
def jo():
    b=Body('male',1.0,.50,1.80,race=(.15,.65,.2),head=.325,hand=1.2,scale={'lowerarm':(1.16,1),'upperarm':(1.14,1),'lowerleg':(1.05,1.07)}); m=Model(b); m.skin=S=0xc07a4c; w=Wear(m); g=b.g; R,NV,Y,WH=0xe5322f,0x26335f,0xffb91f,0xfff4dc
    b.at[TAIL]=0; h=Head(m,S,male=.75,jaw=.5,nose=1.0,lips=.75)
    # satin trunks with a wide waistband, high boots
    tr=w.pants(0x2c3c80,off=.018,waist=w.hipY+.085,hem=w.kneeY+.105,flare=.040,wide=.014,n=1500,folds=.8); w.legstripe(tr,Y,w=.034,y1=w.hipY+.02,n=320); w.legcuffs(tr,Y,w.kneeY+.119,.012,n=420,ink=.4); w.belt(tr,WH,w.hipY+.062,.036,up=.009,n=460); w.belt(tr,R,w.hipY+.062,.010,up=.0125,n=300,ink=.3)
    shoe(m,style='wrestle',col=0xf4efe6,sole=R,toe=None,accent=R,lace=None,top=.29,size=.98)
    # ring jacket: sleeveless red satin, hooded, worn open, gold edges and a gold star on the back
    hm=w.hipY+.075; o0,o1=.052,.30; tp=w.top(R,off=.021,hem=hm,sleeve=.012,neck=(.0,.5),r=.012,n=2000,puff=.004,folds=.8,open=(o0,o1)); w.hood(0xd02a2a,n=650); sy=b.J['upperarm01.R'][1]; hy=w.hipY
    edge=o0+o1*np.clip(g.Y-hm,0,1); w.patch(tp,Y,np.maximum(np.abs(np.abs(g.Z)-edge-.013)-.015,.0-g.X),.0075,n=520,ink=.7); w.belt(tp,Y,hm+.016,.015,up=.0065,n=420,ink=.7)
    a=np.arctan2(g.Z,g.Y-(sy-.13)); rr=np.sqrt(g.Z**2+(g.Y-(sy-.13))**2); k=np.abs(((a/(2*np.pi/5))+.5)%1-.5)*2; w.patch(tp,Y,np.maximum(rr-(.082-.050*k),g.X+.02),.007,n=420,ink=.6)
    for p,r in (([(-.05,sy-.20,.15),(-.09,sy-.25,.10),(-.10,sy-.31,.05)],.011),([(-.02,hy+.19,.15),(-.08,hy+.155,.11),(-.10,hy+.135,.06)],.010)): w.mark(tp,R,p,r)
    cy=w.crY; ky=w.kneeY+.135
    for p,r in (([(.10,cy+.02,.03),(.10,cy+.055,.07),(.08,cy+.09,.12)],.010),([(.10,cy-.03,.05),(.11,cy-.03,.09),(.09,cy-.01,.13)],.008),([(-.09,cy+.0,.03),(-.10,cy+.01,.08),(-.08,cy+.04,.13)],.011),([(.13,ky,.10),(.13,ky+.05,.10),(.12,ky+.12,.10)],.010),([(-.10,ky,.10),(-.10,ky+.05,.10),(-.10,ky+.13,.10)],.012)): w.mark(tr,0x2c3c80,p,r)
    glove(m,Y,WH,1.05)
    # hair: short, thick and swept up out of the headband
    H=0x35202c; gh=h.g; h.shell(H,np.maximum(.170-gh.Y+ss(-.02,.05,gh.X)*.045-ss(.02,.12,-gh.X)*.075,-9),.012,900); q=Hair(h,H)
    for a,e,l,r in ((0,.66,.075,.050),(.42,.62,.075,.048),(.84,.58,.07,.046)):
        for z in ((1,-1) if a else (1,)): q.add([(a*z,e,.0),(a*z*1.02,e+.18,l*.8),(a*z*1.10,e+.46,l*1.15),(a*z*1.25,e+.80,l*1.05)],r,.032,tip=1.2)
    for a,e in ((.0,1.15),(.9,1.0),(-.9,1.0),(1.7,.85),(-1.7,.85),(2.5,.85),(-2.5,.85)): q.add([(a,e,.0),(a*1.05,e-.05,.045),(a*1.12,e-.18,.075),(a*1.15,e-.34,.105)],.052,.030)
    for a in (1.5,2.0,2.55,3.1,-1.5,-2.0,-2.55): q.add([(a,.62,.004),(a*1.01,.38,.034),(a*1.03,.12,.046),(a*1.05,-.10,.062)],.050,.026)
    for a in (1.75,2.3,2.85,-1.75,-2.3,-2.85): q.add([(a,.22,.004),(a,-.02,.022),(a*1.02,-.30,.026)],.040,.020,nv=7)
    for a,t in ((.16,.34),(-.18,-.36),(-.50,-.74)): q.add([(a,.80,.015),(a*.6+t*.4,.60,.044),(t,.26,.030)],.030,.018)
    q.done()
    bd=h.shell(Y,np.abs(h.g.Y-(.222+.06*h.g.X))-.017,.015,420,mat=CLOTH)
    for z in (1,-1): tail(m,[(.02,-.01,.012*z),(-.07,-.03-.02*z,.03*z),(-.16,-.10-.02*z,.045*z),(-.22,-.20-.02*z,.05*z)],.028,.007,Y,mat=CLOTH,blunt=1)
    b.at[TAIL]=h.out([(-.150,.215,0)])[0]
    for p in m.parts:
        if p['name']=='tail': p['V']+=b.at[TAIL]
    return m,dict(iris=0x8a4a1c,brow=0x24141c,browW=13,mean=.34,smile=.6)

def moose():
    b=Body('male',1.0,.82,1.92,race=(1,0,0),head=.33,hand=1.42,foot=1.2,wide=1.10,leg=1.02,scale={'upperarm':(1.28,.98),'lowerarm':(1.38,.96),'lowerleg':(1.12,1)}); m=Model(b); m.skin=S=0xf0b58c; w=Wear(m); g=b.g; H=0xc2561f; hy=w.hipY; sy=b.J['upperarm01.R'][1]
    h=Head(m,S,male=1,jaw=1.0,nose=1.35,nosew=1.25,wide=1.07,lips=.4); b.at[TAIL]=h.out([(-.12,.25,0)])[0]
    # karate gi: heavy off-white jacket crossed left over right, sleeves rolled above the elbow, black belt, cropped trousers, bare feet
    C,E,K=0xf4ecd8,0x2f7d52,0x23202e; cy=w.crY; ky=w.kneeY; hem=ky-.245
    pt=w.pants(C,off=.024,waist=hy+.09,hem=hem,flare=.020,wide=.010,r=.014,n=1900,folds=.8); w.legcuffs(pt,E,hem+.022,.013,n=360,ink=.5)
    vy,vk=w.nb[1]-.235,.50; sl=w.Lu+.005; jk=w.top(C,off=.020,hem=cy-.035,sleeve=sl,neck=('vee',vy,vk),r=.011,n=2600,folds=.8,skirt=(.190,.232,.050,-.005)); nc=w.vee(vy,vk)
    w.patch(jk,E,np.maximum(np.maximum(np.abs(nc+.021)-.021,-.02-g.X),vy-.03-g.Y),.010,n=560,ink=.8)
    w.patch(jk,E,np.maximum(np.maximum(np.abs(g.Z*.88+(g.Y-vy)*.46)-.019,.0-g.X),np.maximum(g.Y-vy-.006,hy+.09-g.Y)),.009,n=320,ink=.7)
    w.patch(jk,E,np.maximum(np.maximum(np.abs(g.Z*.88+(hy+.06-vy)*.46+(g.Y-hy-.06)*.25)-.017,.0-g.X),np.maximum(g.Y-hy-.06,cy-.03-g.Y)),.008,n=200,ink=.7,only=w.coat)
    w.cuffs(jk,C,sl-.020,.026,.012,n=420)
    bh=hy+.078; w.belt(jk,K,bh,.027,up=.013,n=520)
    xs=np.linspace(0,.33,90); x0=xs[np.argmax(g.at(jk,np.stack([xs,np.full(90,bh),np.zeros(90)],1))>0)]
    V,F=lathe([(-.032,0,0,.013,.020),(-.017,0,0,.027,.037),(.017,0,0,.027,.037),(.032,0,0,.013,.020)],9); m.put(V+[x0+.016,bh,0],F[:,[0,1,2]],K,bone=HIPS,name='cord')
    for z,l in ((1,.0),(-1,.035)): w.hang(K,[(x0+.024,bh-.008,.014*z),(x0+.058,bh-.10,.058*z),(x0+.062,bh-.215-l,.082*z)],.025,.008); w.hang(E,[(x0+.0625,bh-.187-l,.0775*z),(x0+.0635,bh-.200-l,.080*z),(x0+.064,bh-.213-l,.082*z)],.027,.010)
    # antlers on his back
    top,G=sy-.005,1.45; q=9.
    for z in (1,-1):
        for a,b_,r in (((-1,top-.135,0),(-1,top-.105,.030*z),.012),((-1,top-.105,.030*z),(-1,top-.085,.085*z),.013),((-1,top-.085,.085*z),(-1,top-.035,.112*z),.011),((-1,top-.090,.058*z),(-1,top-.040,.066*z),.010),((-1,top-.102,.034*z),(-1,top-.060,.026*z),.009)):
            A0,B0=[np.array([top+(u[1]-top)*G,u[2]*G]) for u in (a,b_)]; D0=B0-A0; t=np.clip(((g.Y-A0[0])*D0[0]+(g.Z-A0[1])*D0[1])/(D0@D0),0,1); q=np.minimum(q,np.sqrt((g.Y-A0[0]-t*D0[0])**2+(g.Z-A0[1]-t*D0[1])**2)-r*1.2)
    w.patch(jk,E,np.maximum(q,g.X+.02),.007,n=900,ink=.5)
    for p,r in (([(.12,cy-.09,.05),(.14,cy-.11,.11),(.10,cy-.09,.17)],.012),([(-.12,cy-.09,.04),(-.13,cy-.12,.09),(-.10,cy-.10,.15)],.012)): w.mark(pt,C,p,r)
    J=b.J['lowerleg01.R']
    for p,r in (([(J[0]-.05,ky+.02,J[2]+.10),(J[0]+.05,ky+.04,J[2]+.09),(J[0]+.10,ky+.06,J[2])],.011),([(J[0]-.06,ky-.04,J[2]+.10),(J[0]+.03,ky-.06,J[2]+.10),(J[0]+.08,ky-.05,J[2]+.02)],.011)): w.mark(pt,C,p,r)
    for p,r in (([(-.10,sy-.17,.19),(-.14,sy-.24,.15),(-.15,sy-.30,.09)],.013),([(.13,hy+.20,.17),(.17,hy+.17,.12),(.18,hy+.15,.07)],.011)): w.mark(jk,C,p,r)
    w.band(b.La-.045,0xd8322a,.030,.007,n=420)
    h.shell(H,h.line(.250,.150,.070),.012,800); q=Hair(h,H)
    for a,e,l,r in ((0,.66,.060,.052),(.42,.62,.058,.050),(.84,.55,.05,.046)):
        for z in ((1,-1) if a else (1,)): q.add([(a*z,e,.0),(a*z*1.05,e+.22,l),(a*z*1.15,e+.52,l*1.1),(a*z*1.3,e+.85,l*.7)],r,.030)
    for a in (1.45,1.95,2.5,3.1,-1.45,-1.95,-2.5): q.add([(a,.70,.002),(a*1.02,.42,.026),(a*1.03,.12,.030),(a*1.04,-.18,.030)],.052,.022)
    for a in (2.0,2.6,3.12,-2.0,-2.6): q.add([(a,.15,.002),(a,-.12,.020),(a,-.42,.022)],.044,.018)
    q.done()
    a=np.arctan2(np.abs(h.g.Z),h.g.X+.01); h.shell(H,smax(h.g.Y-(.047+(.175-.047)*ss(.55,1.25,a)),(-.030-h.g.X),.004),.020,700); q=Hair(h,H)
    for z,l,r in ((0,.115,.034),(.034,.100,.032),(-.034,.100,.032),(.066,.075,.030),(-.066,.075,.030),(.092,.05,.026),(-.092,.05,.026)): x=.098-abs(z)*.75; q.free([(x,.050+abs(z)*.35,z),(x+.022,.050-l*.4,z*1.06),(x+.010,.045-l,z*.80)],r,.026,mid=(0,.02,0))
    q.done(round=.2); q=Hair(h,0xa94617)
    for z in (1,-1): q.free([(.139,.086,.002*z),(.136,.078,.030*z),(.112,.060,.058*z),(.098,.045,.072*z)],.017,.014,mid=(.05,.07,0),root=.8,peak=.4)
    q.done(round=.0)
    return m,dict(iris=0x2f6a8a,brow=0xa4481c,browW=18,mean=.30,noMouth=1,eh=20,ew=24,lid=.12)

def kiko():
    b=Body('female',.72,.42,1.72,race=(.1,0,.9),head=.315,hand=1.16,foot=1.02,leg=1.10,scale={'lowerarm':(1.06,1)}); m=Model(b); m.skin=S=0xf6c69c; w=Wear(m); g=b.g; T,W,K,P,H=0x14b8a6,0xffffff,0x1d1c2c,0xff4f87,0x272b58; hy=w.hipY; sy=b.J['upperarm01.R'][1]; ky=w.kneeY; cy=w.crY
    h=Head(m,S,male=0,jaw=.12,nose=.55,nosew=.8,lips=.9,brow=0,wide=.98); b.at[TAIL]=h.out([(-.135,.275,0)])[0]
    # taekwondo uniform: white V-neck top with a black collar, teal chest protector, black belt, long trousers, bare feet
    vy,vk=w.nb[1]-.115,.62; jk=w.top(W,off=.013,hem=cy-.015,sleeve=b.La*.74,neck=('vee',vy,vk),r=.008,n=2100,folds=.6,skirt=(.138,.172,.045,-.005)); nc=w.vee(vy,vk)
    w.patch(jk,K,np.maximum(np.maximum(np.abs(nc+.015)-.018,-.05-g.X),vy-.03-g.Y),.009,n=460,ink=.6); w.cuffs(jk,K,b.La*.74-.012,.010,.005,n=300,ink=.5)
    pr=w.top(T,off=.031,hem=hy+.118,sleeve=-.018,neck=('scoop',.112,.030),r=.016,n=1500,folds=0); w.belt(pr,W,hy+.134,.010,up=.005,n=340,ink=.5)
    mid=sy-.150; w.patch(pr,P,np.maximum(np.sqrt((g.Z)**2+(g.Y-mid)**2)-.058,-g.X),.006,n=260,ink=.6); w.patch(pr,W,np.maximum(np.abs(np.sqrt((g.Z)**2+(g.Y-mid)**2)-.066)-.008,-g.X),.007,n=300,ink=.4)
    for z in (1,-1): w.patch(pr,0x0f8f80,np.maximum(np.maximum(np.abs(np.abs(g.Z)-.118)-.005,.0-g.X),np.maximum(hy+.15-g.Y,g.Y-sy+.03)),.004,n=160,ink=.3)
    w.patch(pr,W,np.maximum(np.minimum(np.abs(g.Z-(g.Y-mid)*.8)-.010,np.abs(g.Z+(g.Y-mid)*.8)-.010),np.maximum(g.X+.02,np.abs(g.Y-mid)-.10)),.007,n=320,ink=.5)
    w.belt(jk,K,hy+.088,.021,up=.013,n=440); xs=np.linspace(0,.27,60); x0=xs[np.argmax(g.at(jk,np.stack([xs,np.full(60,hy+.088),np.zeros(60)],1))>0)]
    V,F=lathe([(-.022,0,0,.010,.016),(-.012,0,0,.020,.028),(.012,0,0,.020,.028),(.022,0,0,.010,.016)],8); m.put(V+[x0+.014,hy+.088,0],F[:,[0,1,2]],K,bone=HIPS,name='cord')
    for z in (1,-1): w.hang(K,[(x0+.020,hy+.083,.010*z),(x0+.044,hy+.0,.040*z),(x0+.050,hy-.115,.062*z)],.018,.006)
    pt=w.pants(W,off=.015,waist=hy+.04,hem=w.ankY+.060,flare=.026,wide=.008,r=.010,n=1700,folds=.6,stack=.003); w.legstripe(pt,K,w=.010,y1=cy-.0,n=360)
    J=b.J['lowerleg01.R']
    for p,r in (([(J[0]-.04,ky+.02,J[2]+.08),(J[0]+.05,ky+.05,J[2]+.06),(J[0]+.08,ky+.06,J[2]-.02)],.008),([(J[0]-.05,ky-.03,J[2]+.08),(J[0]+.03,ky-.05,J[2]+.08),(J[0]+.08,ky-.05,J[2]+.0)],.009),([(J[0]-.07,w.ankY+.07,J[2]),(J[0]-.07,w.ankY+.14,J[2]),(J[0]-.06,w.ankY+.24,J[2])],.010)): w.mark(pt,W,p,r)
    w.band(b.La-.050,P,.026,.007,n=360)
    # a high ponytail with a side-swept fringe
    h.shell(H,h.line(.252,.150,.085),.011,900,mat=HAIR); q=Hair(h,H)
    for a,t,e2,l in ((.18,-.05,.10,.034),(-.05,-.34,.04,.036),(-.25,-.66,.06,.036),(.38,.40,.12,.034),(.60,.74,.06,.034),(-.55,-.98,.02,.032)): q.add([(a,1.02,.006),(a*.7+t*.3,.72,l),(a*.2+t*.8,.40,l+.004),(t,e2,l-.012)],.036,.018,nv=8,tip=1.1)
    for z in (1,-1): q.add([(1.02*z,.62,.010),(1.10*z,.20,.022),(1.12*z,-.25,.022),(1.06*z,-.72,.020),(1.0*z,-.98,.012)],.021,.013,nv=9)
    for a in (1.45,1.95,2.45,2.95,-1.45,-1.95,-2.45,-2.95): q.add([(a,-.12 if abs(a)>1.6 else .15,.004),(a,.22,.018),(a*1.0,.55,.022),(a*1.02,.80,.026)],.046,.014,root=.5,peak=.5)
    q.done()
    h.balls([(-.150,.290,.018,.020),(-.150,.290,-.018,.020),(-.140,.300,0,.021),(-.155,.272,0,.020)],P,mat=CLOTH)
    for z,l,wd,d in ((0,.60,.056,0),(.030,.52,.042,.03),(-.030,.52,.042,.03),(.012,.42,.040,-.06),(-.015,.46,.040,.07)): tail(m,[(-.005,0,z*.5),(-.090,.040-d*.3,z),(-.165,-.05,z*1.5),(-.175+d*.5,-l*.55,z*1.7),(-.120+d,-l,z*1.1)],wd,wd*.62,H,mat=LOCK,mid=(.1,-.35,0),n=(8,11),tip=.9)
    return m,dict(iris=0x1f9f92,brow=0x20224a,browW=8,mean=.26,lash=1,mw=14,smile=.6,eh=26,ew=27,big=.78,lips=0xe0707a)
def vee():
    b=Body('female',.86,.46,1.74,race=(0,1,0),head=.32,hand=1.18,foot=1.04,leg=1.09,scale={'lowerarm':(1.08,1)}); m=Model(b); m.skin=S=0x7c4527; w=Wear(m); g=b.g; T,W,Y,H=0x7a3fd6,0xf5f1e6,0xffb01f,0x3f1d30; hy=w.hipY; sy=b.J['upperarm01.R'][1]; ky=w.kneeY; cy=w.crY
    h=Head(m,S,male=.05,jaw=.22,nose=.65,nosew=1.25,lips=1.3,brow=.05); b.at[TAIL]=h.out([(-.12,.25,0)])[0]
    tp=w.top(T,off=.009,hem=hy+.175,sleeve=.012,neck=('scoop',.092,.034),r=.008,n=1300,folds=.4); w.belt(tp,Y,hy+.188,.014,up=.005,n=340); w.patch(tp,Y,np.abs(w.scoop(.092,.034)+.004)-.009,.004,n=300,ink=.5)
    w.patch(tp,Y,np.maximum(np.maximum(np.abs(np.abs(g.Z)*.8-(g.Y-(sy-.150))-.0)-.009,.02-g.X),np.maximum(np.abs(g.Z)-.075,g.Y-sy+.05)),.0035,n=200,ink=.3)
    # breakdancer's kit: cropped track jacket worn open, striped sleeves, knee pads and gloves for the floor
    DK=0x33263c; hm=hy+.150; o0,o1=.060,.26; tk=w.top(T,off=.023,hem=hm,sleeve=b.La*.80,neck=(.005,.45),r=.011,n=2300,folds=.8,puff=.008,open=(o0,o1)); w.belt(tk,Y,hm+.014,.013,up=.006,n=380); w.cuffs(tk,Y,b.La*.80-.014,.013,.006,n=320)
    edge=o0+o1*np.clip(g.Y-hm,0,1); w.patch(tk,W,np.maximum(np.abs(np.abs(g.Z)-edge-.009)-.010,.0-g.X),.006,n=420,ink=.5)
    w.armstripe(tk,Y,w=.016,s0=.0,s1=b.La*.80-.03,n=420); w.patch(tk,W,np.maximum(np.maximum(np.abs(g.Y-(sy-.135)-.18*np.abs(g.Z))-.016,g.X+.02),np.abs(g.Z)-.13),.005,n=300,ink=.4); w.patch(tk,Y,np.maximum(np.maximum(np.abs(g.Y-(sy-.175)-.18*np.abs(g.Z))-.012,g.X+.02),np.abs(g.Z)-.13),.005,n=260,ink=.4)
    m.handcol=DK
    pt=w.pants(W,off=.019,waist=hy+.055,hem=w.ankY+.09,flare=.036,wide=.014,r=.012,n=1900,folds=.7,stack=.006); w.belt(pt,Y,hy+.040,.012,up=.006,n=340); w.legstripe(pt,T,w=.016,y1=cy-.02,n=380); w.legcuffs(pt,Y,w.ankY+.103,.010,n=340,ink=.5)
    q=9.; q2=9.
    for d in 'RL': la,lx=w.leg(d); e=np.sqrt((la/.074)**2+((g.Y-ky-.005)/.078)**2)*.07-.07; q=np.minimum(q,np.maximum(e,.015-lx)); q2=np.minimum(q2,np.maximum(e+.024,.015-lx))
    w.patch(pt,DK,q,.017,n=460,ink=.8,only=w.eachleg); w.patch(pt,Y,q2,.023,n=240,ink=.5,only=w.eachleg)
    x=np.linspace(0,.25,60); x0=x[np.argmax(g.at(pt,np.stack([x,np.full(60,hy+.03),np.full(60,.09)],1))>0)]
    for d,l in ((0,.17),(.028,.13)): w.hang(Y,[(x0+.010,hy+.036,.080+d),(x0+.032,hy-.03,.090+d),(x0+.036,hy-l,.100+d*1.3)],.008,.008)
    J=b.J['lowerleg01.R']; ay=w.ankY
    for p,r in (([(.09,cy+.02,.03),(.10,cy+.055,.07),(.08,cy+.09,.12)],.009),([(.09,cy-.03,.05),(.10,cy-.04,.09),(.08,cy-.03,.13)],.008),([(-.09,cy+.0,.03),(-.10,cy+.0,.08),(-.08,cy+.03,.13)],.010),([(J[0]-.05,ky+.02,J[2]+.08),(J[0]+.05,ky+.05,J[2]+.06),(J[0]+.09,ky+.06,J[2]-.02)],.010),([(J[0]-.06,ky-.04,J[2]+.08),(J[0]+.03,ky-.07,J[2]+.08),(J[0]+.09,ky-.06,J[2]+.0)],.010),([(J[0]+.06,ay+.12,J[2]+.02),(J[0]+.06,ay+.18,J[2]+.02),(J[0]+.06,ay+.27,J[2]+.02)],.011),([(J[0]-.08,ay+.12,J[2]),(J[0]-.08,ay+.19,J[2]),(J[0]-.07,ay+.29,J[2])],.012)): w.mark(pt,W,p,r)
    for p,r in (([(.04,sy-.15,.13),(.08,sy-.185,.10),(.10,sy-.21,.07)],.008),([(-.05,sy-.13,.13),(-.08,sy-.19,.09),(-.09,sy-.24,.04)],.010)): w.mark(tp,T,p,r)
    shoe(m,style='sneaker',col=Y,sole=W,toe=W,accent=T,lace=W,top=.155,size=.95)
    # big loose curls
    h.shell(H,h.line(.248,.150,.075),.022,500); L=[]; rnd=np.random.RandomState(4)
    for e,n,r,o in ((1.45,1,.078,.050),(1.02,7,.066,.056),(.62,10,.062,.060),(.24,8,.060,.058),(-.10,7,.056,.052),(-.42,6,.050,.040)):
        for i in range(n):
            a=(i+.5)/n*2*np.pi if e>.55 else (-1 if i%2 else 1)*(1.38 if e>.1 else 1.60)+(-1 if i%2 else 1)*(i//2)/(max(1,n//2-1))*(1.70 if e>.1 else 1.45); a+=rnd.uniform(-.06,.06); p=h.on(a,e+rnd.uniform(-.05,.05),o+rnd.uniform(-.008,.010)); L.append((*p,r*rnd.uniform(.9,1.12)))
    for a,e,r,o in ((.0,.70,.040,.020),(.36,.62,.040,.018),(-.38,.66,.042,.018),(.74,.50,.040,.018),(-.76,.52,.042,.018),(1.08,.28,.036,.020),(-1.08,.28,.036,.020)): L.append((*h.on(a,e,o),r))
    h.balls(L,H,round=.25)
    # headphones
    G2=Grid((-.12,.04,-.27),(.12,.49,.27),.006); q=9.; R=[(.205*np.cos(t),.17+.285*np.sin(t)) for t in np.linspace(0,np.pi,13)]
    for (z,y),(z2,y2) in zip(R,R[1:]): q=np.minimum(q,G2.cap((-.012,y,z),(-.012,y2,z2),.011))
    h.put(q,Y,420,g=G2)
    for z in (1,-1): h.put(smax(np.sqrt((G2.X+.018)**2+(G2.Y-.135)**2)-.062,np.abs(G2.Z-.195*z)-.032,.012),Y,240,g=G2); h.put(smax(np.sqrt((G2.X+.018)**2+(G2.Y-.135)**2)-.040,np.abs(G2.Z-.226*z)-.010,.006),0x35283e,120,g=G2,mat=SHINY)
    return m,dict(iris=0xc77a1c,brow=0x1f0f16,browW=9,mean=.24,lash=1,mw=18,smile=1,eh=25,ew=27,big=.76,lips=0xb04a52)

def jeans(w,pt,col,r=.010,x=.09,z=.08):
    """the usual creases on a pair of trousers"""
    J=w.b.J['lowerleg01.R']; ky,cy,ay=w.kneeY,w.crY,w.ankY
    for p,q in (([(x+.01,cy+.02,.03),(x+.02,cy+.055,.07),(x,cy+.09,.12)],1),([(x,cy-.03,.05),(x+.01,cy-.04,.10),(x-.01,cy-.03,.14)],.85),([(-x,cy,.03),(-x-.01,cy,.08),(-x+.01,cy+.03,.13)],1.05),([(J[0]-.05,ky+.02,J[2]+z),(J[0]+.05,ky+.05,J[2]+z*.8),(J[0]+.09,ky+.06,J[2]-.02)],1),([(J[0]-.06,ky-.04,J[2]+z),(J[0]+.03,ky-.06,J[2]+z),(J[0]+.09,ky-.055,J[2])],1),([(J[0]-.07,ky-.10,J[2]+z),(J[0]-.0,ky-.15,J[2]+z)],1)): w.mark(pt,col,p,r*q)
def creases(w,tp,col,r=.010,sl=0):
    """the usual creases on a top; sl adds them at the elbows"""
    b=w.b; sy=b.J['upperarm01.R'][1]; hy=w.hipY
    for p,q in (([(.04,sy-.14,.15),(.09,sy-.18,.11),(.11,sy-.23,.06)],1),([(-.03,hy+.13,.15),(.04,hy+.10,.15),(.08,hy+.09,.12)],1),([(-.06,sy-.14,.15),(-.09,sy-.21,.10),(-.10,sy-.28,.05)],1.1),([(-.02,hy+.17,.15),(-.08,hy+.14,.11),(-.10,hy+.12,.06)],1)): w.mark(tp,col,p,r*q)
    if sl:
        e=b.J['lowerarm01.R']; a=norm(e-b.J['upperarm01.R']); f=norm(b.J['wrist.R']-e)
        for p,q in (([e-a*.05+[.0,.03,.03],e-a*.035+[.05,.02,.0],e-a*.02+[.05,-.03,-.02]],.9),([e+f*.04+[-.03,.03,.03],e+f*.025+[.03,.045,.02],e+f*.02+[.05,.0,-.02]],.9),([e-a*.12+[.05,.02,.0],e-a*.10+[.05,-.02,-.02],e-a*.09+[.03,-.05,-.03]],.8)): w.mark(tp,col,p,r*q)
def skiver():
    b=Body('male',.55,.45,1.76,head=.33,hand=1.22,foot=1.1); m=Model(b); m.skin=S=0xe8b184; w=Wear(m); g=b.g; T,D,L,O,OD,H=0x5f8f3a,0x47702a,0x4a4160,0xf08a24,0xc96a14,0x5a3420; hy=w.hipY
    h=Head(m,S,male=.7,jaw=.35,nose=1.4,wide=.97); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    tp=w.top(T,off=.024,hem=hy-.035,sleeve=b.La-.015,neck=(.02,.5),r=.016,n=2300,folds=.8,puff=.014); w.belt(tp,D,hy-.017,.018,up=.003,n=360); w.cuffs(tp,D,b.La-.032,.017,.003,n=300); w.hood(D,1.05,n=600)
    w.patch(tp,D,np.maximum(np.maximum(np.abs(g.Y-(hy+.085))-.050,np.abs(g.Z)+(g.Y-hy-.085)*.45-.100),-g.X),.007,n=200)
    for z in (1,-1): w.hang(0xf4efe2,[(.118,w.nb[1]-.035,.036*z),(.145,w.nb[1]-.10,.042*z),(.150,w.nb[1]-.18,.042*z)],.007,.007,bone=CHEST)
    creases(w,tp,T,.011,1); pt=w.pants(L,off=.022,waist=hy+.02,hem=w.ankY+.02,wide=.010,r=.014,n=1700,folds=.8,stack=.013); jeans(w,pt,L,.011)
    shoe(m,col=0x2c2740,sole=0xe8e2d4,accent=O,lace=0xe8e2d4,top=.12,size=1.0)
    h.shell(H,h.line(.215,.130,.060),.010,500); q=Hair(h,H)
    for a,t,e in ((.25,.42,.10),(-.05,-.12,.06),(-.40,-.60,.10),(.70,.86,.02),(-.76,-.92,-.02)): q.add([(a,.30,.004),(a*.6+t*.4,.20,.020),(t,e-.02,.020)],.032,.014,root=.8)
    for a in (1.75,2.3,2.9,-1.75,-2.3,-2.9): q.add([(a,.20,.004),(a,-.04,.028),(a*1.02,-.32,.036)],.044,.020)
    q.done(); sl=h.smoothf-.026; sl=smin(sl,G.egg((-.095,.300,0),(.085,.060,.080)),.05); bm=smax(sl,.225-.10*(G.X<-9)-G.Y+.10*G.X,.006); h.put(bm,O,700); h.put(smax(smax(h.smoothf-.036,np.abs(G.Y-(.236+.10*G.X))-.027,.010),-(h.smoothf-.004),.004),OD,520)
    return m,dict(iris=0x5a7a2a,brow=0x4a2a18,browW=12,mean=.42,mw=22,smile=-.5,eh=20,ew=24,lid=.22)
def skid():
    b=Body('male',.68,.38,1.72,race=(.2,.5,.3),head=.32,hand=1.2,foot=1.12,leg=1.09); m=Model(b); m.skin=S=0xc58457; w=Wear(m); g=b.g; T,U,R,W,K=0xffc928,0x24508a,0xe8382f,0xffffff,0x20222e; hy=w.hipY
    h=Head(m,S,male=.6,jaw=.4,nose=1.1); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    tp=w.top(T,off=.015,hem=hy-.02,sleeve=b.La-.01,neck=(.02,.4),r=.010,n=2100,folds=.6,puff=.010); w.collar(T,h=.055,r=.078,open=.018); w.belt(tp,U,hy-.004,.016,up=.003,n=340); w.cuffs(tp,U,b.La-.026,.015,.003,n=280); w.armstripe(tp,U,w=.016,s1=b.La-.045,n=420); w.patch(tp,U,np.maximum(np.maximum(np.abs(g.Z)-.006,-g.X),hy+.01-g.Y),.0035,n=150,ink=.2); w.patch(tp,R,np.maximum(np.maximum(np.abs(g.Y-(w.nb[1]-.165))-.022,w.noarms*1),-9),.003,n=360,ink=.4)
    creases(w,tp,T,.009,1); pt=w.pants(U,off=.012,waist=hy+.02,hem=w.ankY+.05,r=.009,n=1600,folds=.6,stack=.005); w.legstripe(pt,T,w=.016,n=360); jeans(w,pt,U,.009)
    J=b.J['lowerleg01.R']; k=9.
    for d,z,*_ in SIDE: p=b.J['lowerleg01.'+d]; k=np.minimum(k,smin(g.egg((p[0]+.052,p[1]+.005,p[2]),(.030,.070,.058)),g.egg((p[0]+.060,p[1],p[2]),(.034,.034,.034)),.02))
    m.field(k.astype(np.float32),R,360,cover=False,only=lambda V,W:b.weights(V),mat=SHINY); w.legcuffs(pt,K,w.kneeY,.012,.006,n=240)
    shoe(m,style='boot',col=R,sole=W,toe=W,accent=W,lace=W,top=.17,size=1.0,lift=.022); 
    for d,z,*_ in SIDE:          # skates
        a=b.J['foot.'+d]
        for x in (-.03,.045,.12): V,F=lathe([(-.014,0,0,.018,.018),(-.010,0,0,.026,.026),(.010,0,0,.026,.026),(.014,0,0,.018,.018)],8); V=V@rotm(x=np.pi/2).T; m.put(V+[a[0]+x,.020,a[2]],F,K,bone=RFT if z>0 else LFT,name='shoe')
    q=Hair(h,K)
    for a in (2.0,2.6,3.12,-2.0,-2.6): q.add([(a,-.35,.002),(a,-.55,.022),(a*1.0,-.85,.030)],.042,.016)
    q.done(); hm=smax(h.smoothf-.030,h.line(.232,.135,.105),.008); h.put(hm,R,760,mat=SHINY); h.put(smax(hm-.005,np.maximum(np.abs(G.Z)-.020,.236-G.Y),.003),W,220,on=hm,ink=.5); h.put(smax(hm-.006,np.maximum(np.abs(h.line(.232,.135,.105)+.010)-.010,-9),.003),K,300,on=hm,ink=.5)
    ring=np.maximum(np.maximum(np.abs(G.Y-(.150))-.038-.010*np.clip(G.X/.1,0,1),-(G.X+.02)),-9); gg=smax(h.smoothf-.020,ring,.010); h.put(smax(gg,-(h.smoothf-.002),.003),K,420); h.put(smax(h.smoothf-.028,np.maximum(np.maximum(np.abs(G.Y-.150)-.030,.035-G.X),-.0+np.where(np.abs(G.Z)<.012,.004,-9)),.010),0x54d8ff,320,on=h.smoothf-.012,mat=SHINY,ink=.6)
    for z in (1,-1): V,F,N=strand(h.on([1.5*z,1.25*z,.8*z,.25*z],[-.25,-.65,-1.0,-1.25],[.006]*4),.010,.005,(-.02,.12,0),nu=5,nv=6,blunt=1); m.put(h.out(V),F,K,N,bone=HEAD,name='strap')
    return m,dict(iris=0x3a2a1a,brow=K,mean=.4,mw=22,smile=1,eh=20)
def pitch():
    b=Body('male',.50,.50,1.75,race=(1,0,0),head=.33,hand=1.22,foot=1.08); m=Model(b); m.skin=S=0xf4cda2; w=Wear(m); g=b.g; T,W,L,H=0x3f8fc6,0xf6f1e6,0xa58a5c,0xe8b84a; hy=w.hipY
    h=Head(m,S,male=.4,jaw=.35,nose=1.2,wide=1.0); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    tp=w.top(T,off=.020,hem=hy-.045,sleeve=.150,neck=('scoop',.080,.01),r=.012,n=1500,folds=.6)
    for y in (.0,.085,.170,.255,.340): w.belt(tp,W,hy+y,.017,up=.0022,n=300,ink=.2)
    w.cuffs(tp,W,.142,.008,.003,n=200); creases(w,tp,T,.010); pt=w.pants(L,off=.020,waist=hy+.02,hem=w.kneeY-.10,wide=.018,r=.012,n=1200,folds=.7); w.legcuffs(pt,0x8c7448,w.kneeY-.088,.012,n=280); jeans(w,pt,L,.010)
    for z in (1,-1):
        w.patch(pt,0x937b50,np.maximum(np.maximum(np.abs(g.Y-(w.crY-.10))-.045,np.abs(g.X-.0)-.040),.12-g.Z*z),.010,n=130)
        w.patch(tp,0x7a4524,np.maximum(np.abs(g.Z-z*.105)-.016,hy+.14-g.Y),.007,n=260,ink=.8)
    sk=b.smooth(0); m.field(smax(sk-.006,np.maximum(np.abs(g.Y-(w.ankY+.085))-.055,w.noarms),.004),W,420,only=None,ink=.9)
    shoe(m,col=0x4a3540,sole=W,toe=W,lace=W,top=.12,size=1.0)
    # crate of bottles on the back
    G3=Grid((-.36,.0,-.20),(.02,.52,.20),.007); y0=.10; box=smax(smax(np.abs(G3.X+.19)-.085,np.abs(G3.Z)-.150,.010),np.abs(G3.Y-y0-.12)-.120,.010); base=A([-.01,hy+.06,0]); C=0x9b5a30
    def bk(f,col,n,mat=CLOTH,**o): V,F=G3.iso(f,n); m.put(V+base,F,col,G3.normal(G3.blur(f,.004),V),bone=CHEST,mat=mat,name='crate',**o)
    bk(box,C,160); 
    for y in (.03,.12,.21): bk(smax(box-.006,np.abs(G3.Y-y0-y)-.022,.004),0xb87340,170,ink=.7)
    for x,z in ((-.225,.09),(-.225,.0),(-.225,-.09),(-.155,.05),(-.155,-.05)): V,F=lathe([(.20,x,z,.034,.034),(.29,x,z,.034,.034),(.33,x,z,.014,.014),(.375,x,z,.013,.013),(.378,x,z,.016,.016),(.392,x,z,.016,.016)],8); m.put(V+base+[0,y0-.05,0],F,0x4fbf72,bone=CHEST,mat=SHINY,name='bottle')
    h.shell(H,h.line(.215,.130,.060),.010,420); q=Hair(h,H)
    for a,t,e in ((.30,.52,.02),(-.05,-.08,.04),(-.45,-.64,.02),(.80,.98,-.12),(-.85,-1.0,-.12)): q.add([(a,.28,.004),(a*.6+t*.4,.17,.020),(t,e-.05,.020)],.034,.014,root=.8)
    for a in (1.45,1.95,2.5,3.1,-1.45,-1.95,-2.5): q.add([(a,.20,.004),(a,-.08,.034),(a*1.02,-.42,.044)],.046,.020)
    q.done(); V=np.zeros((0,3)); R=[(.232,-.018,0,.158,.140),(.300,-.020,0,.142,.128),(.352,-.022,0,.120,.108),(.366,-.022,0,.095,.085)]; V,F=lathe(R,18); h.m.put(h.out(V),F,W,bone=HEAD,name='hat')
    V,F=lathe([(.262,-.018,0,.150,.133),(.232,-.016,0,.168,.150),(.196,-.012,0,.240,.216),(.190,-.012,0,.238,.214),(.222,-.016,0,.160,.142)][::-1],20); V[:,1]+=.35*np.clip(np.abs(V[:,2])-.10,0,1)*.5; N=vnormals(V,F); 
    if (N[:20,1]).mean()>0 and 0: F=F[:,[0,2,1]]
    F=F[np.arange(len(F))<4*20*2]; F2=np.vstack([F,F[:,[0,2,1]]+len(V)]); h.m.put(h.out(np.vstack([V+[0,.002,0],V])),F2,W,bone=HEAD,name='hat')
    V,F=lathe([(.236,-.018,0,.161,.143),(.262,-.019,0,.154,.137)],18); h.m.put(h.out(V),F[:36],T,bone=HEAD,name='hat',ink=.6)
    return m,dict(iris=0x3a6a9a,brow=0xc08a2a,browW=11,mean=.28,mw=20,smile=1,eh=22)
def lash():
    b=Body('female',.60,.40,1.73,race=(1,0,0),head=.315,hand=1.14,foot=1.0,leg=1.11); m=Model(b); m.skin=S=0xf7c9ae; w=Wear(m); g=b.g; K,L,W,H,M=0x2b2740,0xa02e66,0xf6f1e6,0xff5fa6,0xd9d7e6; hy=w.hipY; sy=b.J['upperarm01.R'][1]
    h=Head(m,S,male=0,jaw=.16,nose=.6,nosew=.8,lips=1.0,brow=0); b.at[TAIL]=h.out([(-.045,.285,0)])[0]
    w.top(W,off=.006,hem=hy+.07,sleeve=.0,neck=('scoop',.088,.012),r=.006,n=800,folds=0)
    jk=w.top(K,off=.021,hem=hy+.125,sleeve=b.La-.012,neck=(.012,.30),r=.010,n=2100,folds=.6,open=(.045,.10)); w.belt(jk,0x3d3858,hy+.142,.016,up=.004,n=320); w.cuffs(jk,M,b.La-.045,.007,.004,n=200)
    e=np.where(g.X>0,np.abs(np.abs(g.Z)-(.045+.10*np.clip(g.Y-hy-.125,0,1)))-.006,9); w.patch(jk,M,np.maximum(e,hy+.13-g.Y),.004,n=260,ink=.3); w.collar(0x3d3858,h=.050,r=.082,open=.045)
    for x,y,z in ((.0,sy+.02,.165),(.03,sy+.0,.175),(-.03,sy+.0,.175)): w.stud(jk,M,(x,y+.03,z),r=.010)
    creases(w,jk,K,.009,1); pt=w.pants(L,off=.006,waist=hy+.075,hem=w.ankY+.02,r=.007,n=1400,folds=.4); w.belt(pt,M,hy+.055,.014,up=.007,n=300); V,F=lathe([(-.018,0,0,.010,.022),(.018,0,0,.010,.022)],8); x=np.linspace(0,.25,60); x0=x[np.argmax(g.at(pt,np.stack([x,np.full(60,hy+.055),0*x],1))>0)]; m.put(V+[x0+.008,hy+.055,0],F,0xffcf4a,bone=HIPS,mat=SHINY,name='cord'); jeans(w,pt,L,.008,x=.08,z=.06)
    shoe(m,style='boot',col=K,sole=0x17142a,toe=0x3d3858,lace=M,top=.215,size=.95)
    h.shell(H,h.line(.250,.150,.080),.011,800,mat=HAIR); q=Hair(h,H)
    for a,t,e2,l in ((.22,.02,.02,.036),(-.02,-.32,.02,.038),(-.26,-.66,.04,.036),(.46,.42,.08,.034),(.66,.80,.0,.034),(-.58,-.98,-.02,.032)): q.add([(a,1.02,.006),(a*.7+t*.3,.72,l),(a*.2+t*.8,.40,l+.004),(t,e2,l-.012)],.038,.018,nv=8,tip=1.1)
    for z in (1,-1): q.add([(1.02*z,.62,.010),(1.10*z,.20,.022),(1.12*z,-.25,.022),(1.04*z,-.75,.018)],.022,.013,nv=8)
    for a in (1.45,1.95,2.45,2.95,-1.45,-1.95,-2.45,-2.95): q.add([(a,-.12 if abs(a)>1.6 else .15,.004),(a,.22,.018),(a*.98,.55,.022),(a*.95,.85,.020)],.046,.014,root=.5,peak=.5)
    q.done()
    for z in (1,-1):
        h.balls([(-.045,.300,.112*z,.028)],K,mat=SHINY); o=A([0,0,.125*z])
        for l,wd,d,dz in ((.56,.056,0,0),(.46,.042,.05,.03),(.42,.040,-.06,-.01)): tail(m,[o+[0,.012,0],o+[-.03,.050,(.075+dz)*z],o+[-.06-d*.4,-.04,(.125+dz)*z],o+[-.05-d,-l*.6,(.13+dz)*z],o+[-.01-d*.6,-l,(.085+dz)*z]],wd,wd*.62,H,mat=LOCK,mid=(0,-.3,.12*z),n=(8,10),tip=.9)
    return m,dict(iris=0xb0306a,brow=0x9a2a62,browW=8,mean=.40,lash=1,mw=15,smile=.8,eh=25,ew=27,big=.76,lips=0xd0406a)
def hopper():
    b=Body('male',.80,.34,1.74,race=(.2,.6,.2),head=.32,hand=1.22,foot=1.08,leg=1.10,scale={'lowerarm':(1.08,1)}); m=Model(b); m.skin=S=0xb8764a; w=Wear(m); g=b.g; T,N,Y,H,W=0xe8602a,0x35316a,0xffd23f,0x4fe06a,0xf6f1e6; hy=w.hipY
    h=Head(m,S,male=.65,jaw=.4,nose=1.0); b.at[TAIL]=h.out([(-.12,.15,0)])[0]; G=h.g
    tp=w.top(T,off=.016,hem=hy+.0,sleeve=.002,neck=(.012,.35),r=.012,n=1400,folds=.6,open=(.038,.10)); w.cuffs(tp,Y,.0,.010,.004,n=1); e=np.where(g.X>0,np.abs(np.abs(g.Z)-(.040+.10*np.clip(g.Y-hy,0,1)))-.009,9); w.patch(tp,Y,np.maximum(e,hy+.004-g.Y),.004,n=280,ink=.4); w.belt(tp,Y,hy+.012,.010,up=.004,n=300); creases(w,tp,T,.010)
    pt=w.pants(N,off=.022,waist=hy+.035,hem=w.ankY+.075,wide=.022,flare=-.018,r=.014,n=1500,folds=.8,stack=.008); w.belt(pt,Y,hy+.024,.020,up=.007,n=320); jeans(w,pt,N,.012,x=.11,z=.10); w.legcuffs(pt,Y,w.ankY+.09,.012,n=260)
    w.band(b.La-.075,N,.060,.005,n=380); w.band(b.La-.013,Y,.007,.008,n=180); w.band(b.La-.135,Y,.007,.008,n=180)
    shoe(m,col=W,sole=T,toe=T,accent=T,lace=N,top=.165,size=1.0)
    h.shell(0x7a4a2c,h.line(.240,.155,.070),.003,500,mat=SKIN,bias=-.1,ink=.4); q=Hair(h,H)
    for i,(a,e,l,r) in enumerate(((0,.72,.120,.058),(0,1.02,.150,.062),(0,1.38,.160,.064),(3.14,1.32,.155,.064),(3.14,.98,.145,.062),(3.14,.62,.130,.058),(3.14,.26,.110,.052),(3.14,-.08,.085,.044))):
        for s in (1,-1): p=h.on(a,e,0); n=norm(p-A((-.012,.185,0))); t=A([-n[1],n[0],0]); q.free([p-n*.01+[0,0,.010*s],p+n*l*.55+t*.010+[0,0,.016*s],p+n*l+t*.055+[0,0,.022*s]],r,.024,mid=p+[0,0,5*-s],root=.8,peak=.3)
    q.done(round=.1)
    ym=.098; mk=smax(h.smoothf-.011,G.Y-(ym+.045*ss(.10,-.06,G.X)),.005); mk=smax(mk,-.095-G.X,.004); h.put(mk,N,700,on=h.f-.003)
    q=9.
    for y,z in ((.080,.085),(.050,.080)): q=np.minimum(q,G.cap((.05,y,z*1.05),(.115,y-.012,.030),.004)); q=np.minimum(q,G.cap((.05,y,-z*1.05),(.115,y-.012,-.030),.004))
    for z in (1,-1): tail(m,[(-.0,-.0,.015*z),(-.06,-.03,.035*z),(-.12,-.10,.05*z),(-.14,-.18,.055*z)],.026,.007,N,mat=CLOTH,blunt=1)
    return m,dict(iris=0x3aa84a,brow=0x2c8a3a,browW=11,mean=.5,noMouth=1,nose=0,eh=22,ew=26)
def bouncer():
    b=Body('male',1.0,.92,1.98,race=(.5,.3,.2),head=.315,hand=1.45,foot=1.2,wide=1.18,leg=.98,scale={'upperarm':(1.36,.98),'lowerarm':(1.42,.96),'lowerleg':(1.12,1),'neck':(1.3,1)}); m=Model(b); m.skin=S=0xd09468; w=Wear(m); g=b.g; T,L,K,Y,H=0x3b3763,0x6a6796,0x15132a,0xffcf4a,0x3a2418; hy=w.hipY; sy=b.J['upperarm01.R'][1]
    h=Head(m,S,male=1.1,jaw=1.15,nose=1.5,nosew=1.35,wide=1.10,brow=1.1,lips=.5); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    tp=w.top(T,off=.007,hem=hy+.01,sleeve=.115,neck=('scoop',.100,.036),r=.008,n=2000,folds=.6); creases(w,tp,T,.013); w.cuffs(tp,0x2c2950,.106,.010,.003,n=260)
    pt=w.pants(L,off=.018,waist=hy+.05,hem=w.ankY+.02,wide=.004,r=.013,n=1700,folds=.7,stack=.010); jeans(w,pt,L,.013,x=.12,z=.10); w.belt(pt,K,hy+.034,.022,up=.008,n=360); x=np.linspace(0,.4,90); x0=x[np.argmax(g.at(pt,np.stack([x,np.full(90,hy+.034),0*x],1))>0)]; V,F=lathe([(-.026,0,0,.010,.034),(.026,0,0,.010,.034)],10); m.put(V+[x0+.010,hy+.034,0],F,Y,bone=HIPS,mat=SHINY,name='cord')
    w.band(b.La-.035,Y,.016,.010,n=320,mat=SHINY); shoe(m,style='boot',col=0x2a2744,sole=0x3a3652,toe=K,lace=L,top=.17,size=1.15,wide=1.05)
    # chain
    P=[]; t=np.linspace(-np.pi,np.pi,25)
    for a in t:
        p=A([[w.nb[0]+.03+.125*np.cos(a),w.nb[1]+.01-.115*max(0,np.cos(a)),.145*np.sin(a)]]); f=np.minimum(tp,b.d)
        for _ in range(10): p=p+g.normal(b.smooth(.010),p)*np.clip(.013-g.at(f,p),-.02,.02)[:,None]*.7
        P.append(p[0])
    ch=9.
    for p,q in zip(P,P[1:]): ch=np.minimum(ch,g.cap(p,q,.0095))
    m.field(ch.astype(np.float32),Y,420,cover=False,mat=SHINY,ink=.7,only=lambda V,W:onto(V,CHEST)); p=P[12]; V,F=lathe([(-.010,0,0,.022,.022),(-.006,0,0,.032,.032),(.006,0,0,.032,.032),(.010,0,0,.022,.022)],10); m.put(V@rotm(z=np.pi/2).T+p+[.006,-.030,0],F,Y,bone=CHEST,mat=SHINY,name='chain')
    a=np.arctan2(np.abs(G.Z),G.X+.01); h.shell(H,np.maximum(G.Y-.046,np.maximum(a-.46,-9)),.014,240); 
    gl=smax(smax(h.smoothf-.017,np.maximum(np.abs(G.Y-.148)-.026,.020-G.X),.008),-(h.smoothf-.003),.003); h.put(gl,K,360,mat=SHINY); q=9.
    for z in (1,-1): V,F,N=strand(h.on([1.05*z,1.35*z,1.75*z],[-.20,-.20,-.24],[.010]*3),.009,.005,(-.02,.15,0),nu=5,nv=4,blunt=1); m.put(h.out(V),F,K,N,bone=HEAD,name='strap')
    return m,dict(mean=.6,brow=H,browW=17,eh=14,mw=24,smile=-1,iris=0x2a1a10,by=-9)
def conductor():
    b=Body('male',.85,1.0,2.05,race=(1,0,0),head=.33,hand=1.42,foot=1.18,wide=1.16,leg=.97,scale={'upperarm':(1.12,.98),'lowerarm':(1.14,.97),'neck':(1.2,1),'spine03':1.05}); m=Model(b); m.skin=S=0xf0b890; w=Wear(m); g=b.g; T,D,Y,R,K,L,H,W=0x2f62c4,0x234d9e,0xffc53d,0xd8322a,0x17142a,0x31427e,0xa3a5b8,0xf6f1e6; hy=w.hipY; sy=b.J['upperarm01.R'][1]; cy=w.crY
    h=Head(m,S,male=1,jaw=1.1,nose=1.7,nosew=1.4,wide=1.10,brow=.9); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    hem=cy-.17; tp=w.top(T,off=.020,hem=hem,sleeve=b.La-.030,neck=(.012,.30),r=.016,n=2600,folds=.5,skirt=(.200,.225,.060,.030)); w.belt(tp,Y,hem+.010,.010,up=.004,n=360,ink=.4); w.collar(R,h=.058,r=.098,open=.020,n=420); w.cuffs(tp,Y,b.La-.052,.020,.005,n=300); w.belt(tp,K,hy+.075,.026,up=.009,n=400)
    x=np.linspace(0,.5,120); at=lambda y,z=0:x[np.argmax(g.at(tp,np.stack([x,np.full(120,y),np.full(120,z)],1))>0)]
    V,F=lathe([(-.034,0,0,.012,.044),(.034,0,0,.012,.044)],10); m.put(V+[at(hy+.075)+.010,hy+.075,0],F,Y,bone=HIPS,mat=SHINY,name='cord')
    w.patch(tp,D,np.maximum(np.maximum(np.abs(g.Z)-.005,-g.X),-9),.003,n=200,ink=.2)
    for y in (hy+.165,hy+.255,hy+.345): w.stud(tp,Y,(.35,y,.055),r=.019)
    q=9.
    for d,z,*_ in SIDE: p=b.J['upperarm01.'+d]; q=np.minimum(q,g.egg((p[0],p[1]+.088,p[2]+.004*z),(.095,.034,.082),rotm(x=.35*z)))
    m.field(q.astype(np.float32),Y,360,cover=False,mat=SHINY,only=lambda V,W:b.weights(V))
    # shoulder strap and money bag
    n=norm(A([0,.80,.62],np.float32)); pl=(g.Y-(hy+.27))*n[1]+(g.Z)*n[2]; w.patch(tp,0x7a4a2b,np.maximum(np.maximum(np.abs(pl)-.022,w.noarms),hy+.03-g.Y),.008,n=420,ink=.9)
    G3=Grid((-.13,-.15,-.09),(.13,.15,.09),.006); bg=smax(smax(np.abs(G3.X)-.095,np.abs(G3.Y)-.085,.03),np.abs(G3.Z)-.045,.03); zz=np.linspace(0,.5,120); z0=zz[np.argmax(g.at(tp,np.stack([0*zz+.02,0*zz+hy-.03,zz],1))>0)]; 
    for f,cl,k,mt in ((bg,0x9b5a30,300,CLOTH),(smax(bg-.008,-.0-G3.Y,.006),0x7a4a2b,200,CLOTH)): V,F=G3.iso(f,k); m.put(V*[1,1,1]+[.03,hy-.05,z0+.045],F,cl,G3.normal(G3.blur(f,.004),V),bone=HIPS,mat=mt,name='bag')
    V,F=lathe([(-.006,0,0,.012,.012),(.006,0,0,.012,.012)],8); m.put(V@rotm(x=np.pi/2).T+[.03,hy-.06,z0+.045+.056],F,Y,bone=HIPS,mat=SHINY,name='bag')
    creases(w,tp,T,.012,1)
    for p,r in (([(.18,hem+.03,.12),(.18,hem+.10,.12),(.16,cy+.06,.11)],.013),([(-.18,hem+.03,.13),(-.18,hem+.11,.12),(-.16,cy+.07,.11)],.015),([(.05,hem+.03,.28),(.05,hem+.10,.27),(.04,cy+.03,.24)],.013)): w.mark(tp,T,p,r)
    pt=w.pants(L,off=.012,waist=hy+.0,hem=w.ankY+.03,r=.012,n=1100,folds=.5,stack=.008); w.legstripe(pt,R,w=.013,y1=cy-.10,n=260); shoe(m,style='boot',col=0x262244,sole=0x2b2740,toe=K,top=.15,size=1.14,wide=1.05)
    # white gloves: recolour the hands
    gl=9.
    for d in 'RL': gl=np.minimum(gl,np.maximum(np.abs(b.arm[d]-(b.La-.005))-.022,(.5-b.gw['a'+d])*.3))
    m.field(smax(b.smooth(.004)-.009,gl,.004),W,220,cover=False); m.handcol=W
    # grey hair, whiskers and a huge moustache
    h.shell(H,h.line(.245,.140,.070),.012,420); q=Hair(h,H)
    for a in (1.45,1.95,2.5,3.1,-1.45,-1.95,-2.5): q.add([(a,.20,.004),(a,-.08,.030),(a*1.02,-.42,.030)],.046,.018)
    a=np.arctan2(np.abs(G.Z),G.X+.01); q.done(); h.shell(H,np.maximum(np.maximum(np.abs(a-1.22)-.20,.055-G.Y),G.Y-.17),.016,220)
    q=Hair(h,H)
    for z in (1,-1): q.free([(.148,.090,.002*z),(.152,.074,.045*z),(.128,.062,.098*z),(.110,.078,.150*z),(.100,.118,.176*z)],.034,.026,mid=(.05,.09,0),root=.75,peak=.35,nv=8); q.free([(.142,.082,.004*z),(.142,.056,.038*z),(.118,.040,.080*z),(.106,.046,.112*z)],.026,.020,mid=(.05,.09,0),root=.75,peak=.35)
    q.done(round=0)
    # peaked cap
    V,F=lathe([(.232,-.016,0,.166,.156),(.290,-.016,0,.170,.160)],18); m.put(h.out(V),F,R,bone=HEAD,name='hat'); V,F=lathe([(.284,-.016,0,.172,.162),(.300,-.014,0,.196,.186),(.330,-.012,0,.222,.212),(.350,-.014,0,.214,.204),(.362,-.018,0,.160,.150),(.366,-.02,0,.06,.06)],20); V[:,1]+=np.clip(V[:,1]-.284,0,1)/.08*(V[:,0]+.02)*.22; m.put(h.out(V),F,T,bone=HEAD,name='hat')
    V,F=lathe([(.226,-.016,0,.171,.161),(.240,-.016,0,.171,.161)],18); m.put(h.out(V),F,Y,bone=HEAD,name='hat',ink=.7)
    G4=Grid((.05,.10,-.19),(.32,.30,.19),.006); rr=np.sqrt((G4.X+.016)**2+(G4.Z*1.05)**2); vis=smax(np.sqrt((G4.X-.055)**2*.62+G4.Z**2)-.150,-(rr-.150),.004); vis=smax(vis,np.abs(G4.Y-(.236-(rr-.16)*.62-G4.Z**2*1.2))-.008,.004); h.put(vis,K,300,g=G4,mat=SHINY)
    V,F=lathe([(-.008,0,0,.020,.026),(.0,0,0,.024,.032),(.008,0,0,.016,.022)],10); m.put(h.out(V@rotm(z=-np.pi/2).T+[.160,.288,0]),F,Y,bone=HEAD,mat=SHINY,name='hat')
    return m,dict(iris=0x3a5a9a,brow=0x9698ac,browW=22,mean=.52,noMouth=1,eh=18,ew=24,lid=.15)
def pins():
    """a juggler from the closed funfair"""
    b=Body('male',.50,.36,1.76,race=(.7,.1,.2),head=.33,hand=1.24,foot=1.12,leg=1.06); m=Model(b); m.skin=S=0xfbe3cf; w=Wear(m); g=b.g; T,P,W,L,Y,H,K=0x22b8c9,0xf0467e,0xfff6e6,0x5a2f8f,0xffcf3a,0xff7a1f,0x1d1a30; hy=w.hipY; sy=b.J['upperarm01.R'][1]; cy=w.crY
    h=Head(m,S,male=.5,jaw=.2,nose=.7,lips=.8,wide=1.0); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    # a two-tone top: turquoise on one side, pink on the other, with diamonds down the front
    tp=w.top(T,off=.018,hem=hy-.03,sleeve=b.La-.02,neck=(.015,.35),r=.012,n=1900,folds=.6,puff=.008); w.patch(tp,P,g.Z,.0045,n=1300,ink=.5); w.belt(tp,Y,hy-.012,.016,up=.009,n=300); w.cuffs(tp,W,b.La-.036,.020,.012,n=320)
    for i,y in enumerate((hy+.10,hy+.22,hy+.34)): w.patch(tp,Y,np.maximum(np.abs(g.Z)*1.5+np.abs(g.Y-y)-.052,-g.X),.0085,n=110,ink=.7)
    creases(w,tp,T,.009,1)
    # ruff
    c=w.nb+A([.0,.028,0]); a=np.arctan2(g.Z,g.X-c[0]); R=np.sqrt((g.X-c[0])**2+(g.Z/1.05)**2); ru=np.maximum(np.abs(g.Y-c[1]-.016*np.sin(a*9)+.12*(R-.10))-.017,R-(.165+.010*np.cos(a*9))); m.field(ru.astype(np.float32),W,620,cover=False,only=lambda V,Q:onto(V,CHEST))
    pt=w.pants(L,off=.026,waist=hy+.02,hem=w.ankY+.10,wide=.026,flare=-.024,r=.014,n=1500,folds=.8,stack=.006); w.legstripe(pt,Y,w=.016,n=340); w.legcuffs(pt,Y,w.ankY+.115,.012,n=240); jeans(w,pt,L,.012,x=.11,z=.10)
    m.field(smax(b.smooth(0)-.006,np.maximum(np.abs(g.Y-(w.ankY+.10))-.06,w.noarms),.004),W,300,ink=.8)
    shoe(m,col=P,sole=W,toe=Y,lace=W,top=.115,size=1.12,wide=1.08)
    # hair in two orange clouds, a small bowler hat and a red nose
    h.shell(H,h.line(.250,.165,.085),.010,360); L_=[]; rnd=np.random.RandomState(7)
    for z in (1,-1):
        for a0,e,r,o in ((1.35,.12,.060,.034),(1.75,.30,.066,.040),(2.15,.05,.066,.040),(1.55,-.18,.050,.030),(2.55,.25,.062,.036),(2.45,-.22,.054,.032),(1.25,.40,.046,.022)): L_.append((*h.on(a0*z,e,o),r*rnd.uniform(.94,1.08)))
    h.balls(L_,H,round=.25); h.balls([(.166,.106,0,.021)],0xe8303a,mat=SHINY,round=0)
    V,F=lathe([(.292,.012,.02,.150,.140),(.286,.012,.02,.152,.142),(.300,.012,.02,.112,.104),(.318,.012,.02,.100,.092),(.375,.012,.02,.094,.086),(.404,.012,.02,.070,.064),(.414,.012,.02,.03,.028)],16); m.put(h.out(V@rotm(x=.16).T),F,K,bone=HEAD,name='hat'); V,F=lathe([(.312,.012,.02,.105,.097),(.334,.012,.02,.102,.094)],16); m.put(h.out(V@rotm(x=.16).T),F,Y,bone=HEAD,name='hat',ink=.6)
    return m,dict(iris=0x2f8f5a,brow=0xc94f0c,browW=9,mean=.42,mw=26,smile=1.2,eh=23,ew=25,lips=0xd83a4a,star=1)
def stilts():
    """long trousers hide the stilts, so he is all leg"""
    b=Body('male',.62,.30,2.66,race=(.6,.2,.2),head=.33,hand=1.24,foot=.95,leg=2.15,arm=1.06); m=Model(b); m.skin=S=0xe2a878; w=Wear(m); g=b.g; W,R,G,K,Y,H=0xfff3df,0xd8322a,0x1f9a5b,0x1d1a30,0xffcf3a,0x3a2015; hy=w.hipY; sy=b.J['upperarm01.R'][1]; cy=w.crY; ky=w.kneeY; J=b.J['lowerleg01.R']
    h=Head(m,S,male=.8,jaw=.45,nose=1.7,nosew=.9,wide=.93); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G_=h.g
    tp=w.top(W,off=.010,hem=hy+.03,sleeve=b.La*.52,neck=(.012,.35),r=.008,n=1500,folds=.6)
    for y in np.arange(hy+.10,sy+.02,.075): w.belt(tp,R,y,.015,up=.0028,n=200,ink=.2)
    w.cuffs(tp,R,b.La*.52-.014,.012,.004,n=220); creases(w,tp,W,.008); w.collar(W,h=.036,r=.070,open=.012,n=260)
    for z in (1,-1): V,F,N=strand([(.105,w.nb[1]-.028,.004*z),(.112,w.nb[1]-.020,.040*z),(.104,w.nb[1]-.022,.074*z)],.026,.012,(0,w.nb[1]-.03,0),nu=6,nv=5,root=.3,peak=.6,tip=.5); m.put(V,F,K,N,bone=CHEST,name='bow')
    pt=w.pants(G,off=.016,waist=hy+.06,hem=.115,flare=.026,wide=.008,r=.012,n=2300,folds=.5)
    w.legstripe(pt,W,w=.020,y0=.15,y1=cy-.01,n=420)
    w.belt(pt,K,hy+.045,.018,up=.006,n=260); w.legcuffs(pt,Y,.135,.018,n=300)
    base=smin(tp,pt,.02)
    for z in (1,-1): w.patch(base,K,np.maximum(np.abs(g.Z-z*.080)-.013,hy+.05-g.Y),.008,n=260,ink=.8)
    for p,r in (([(.09,cy+.02,.03),(.10,cy+.05,.07),(.08,cy+.08,.11)],.010),([(J[0]-.06,ky+.04,J[2]+.08),(J[0]+.05,ky+.09,J[2]+.06),(J[0]+.09,ky+.10,J[2]-.02)],.012),([(J[0]-.06,ky-.05,J[2]+.08),(J[0]+.03,ky-.09,J[2]+.08),(J[0]+.09,ky-.08,J[2])],.012),([(J[0]+.07,.18,J[2]),(J[0]+.07,.32,J[2]),(J[0]+.06,.52,J[2])],.012),([(J[0]-.08,.18,J[2]),(J[0]-.08,.34,J[2]),(J[0]-.07,.56,J[2])],.012)): w.mark(pt,G,p,r)
    shoe(m,style='boot',col=0x7a4524,sole=0x3a2015,top=.10,size=.86)
    h.shell(H,h.line(.240,.150,.080),.010,420); q=Hair(h,H)
    for a in (1.5,2.0,2.6,3.12,-1.5,-2.0,-2.6): q.add([(a,.30,.004),(a,.02,.022),(a*1.01,-.28,.024)],.044,.018)
    for z in (1,-1): q.add([(1.25*z,.10,.004),(1.18*z,-.18,.016),(1.10*z,-.44,.012)],.030,.014)
    q.done()
    for ys,col in (([(.262,.158,.146),(.270,.158,.146),(.340,.152,.140),(.350,.130,.120)],0xf2dfae),([(.272,.162,.150),(.300,.160,.148)],R)): V,F=lathe([(y,-.014,0,a,c) for y,a,c in ys],18); m.put(h.out(V),F,col,bone=HEAD,name='hat')
    V,F=lathe([(.258,-.014,0,.215,.205),(.262,-.014,0,.225,.215),(.270,-.014,0,.225,.215),(.274,-.014,0,.215,.205)],20); m.put(h.out(V),F,0xf2dfae,bone=HEAD,name='hat')
    return m,dict(iris=0x6a4a2a,brow=H,browW=12,mean=.48,mw=22,smile=1,eh=19,ew=24,lid=.1)
def ringmaster():
    b=Body('male',.72,.36,1.98,race=(1,0,0),head=.325,hand=1.26,foot=1.08,leg=1.10,wide=1.05,scale={'upperarm':(1.06,1)}); m=Model(b); m.skin=S=0xf2c39c; w=Wear(m); g=b.g; R,D,Y,W,K,V_,H=0xd3202c,0x8f1420,0xffc53d,0xfff6e6,0x17142a,0x5b2f9a,0x1c1526; hy=w.hipY; sy=b.J['upperarm01.R'][1]; cy=w.crY; ky=w.kneeY
    h=Head(m,S,male=.95,jaw=.55,nose=1.6,nosew=.95,wide=.96,brow=.7,chin=.008); b.at[TAIL]=h.out([(-.12,.25,0)])[0]; G=h.g
    # waistcoat and shirt front
    vt=w.top(V_,off=.010,hem=hy+.0,sleeve=-.01,neck=('vee',w.nb[1]-.15,.45),r=.008,n=900,folds=0); w.top(W,off=.004,hem=hy+.12,sleeve=.0,neck=(.0,.3),r=.006,n=500,folds=0)
    for y in (hy+.055,hy+.125,hy+.195): w.stud(vt,Y,(.3,y,.0),r=.013,both=0)
    for z in (1,-1): V,F,N=strand([(.108,w.nb[1]-.034,.004*z),(.118,w.nb[1]-.022,.048*z),(.106,w.nb[1]-.028,.088*z)],.032,.014,(0,w.nb[1]-.03,0),nu=6,nv=5,root=.3,peak=.6,tip=.5); m.put(V,F,R,N,bone=CHEST,name='bow')
    # tailcoat: cut away at the front, long behind
    hem=cy-.30; ct=w.top(R,off=.024,hem=hem,sleeve=b.La-.035,neck=(.010,.28),r=.012,n=2600,folds=.5,skirt=(.150,.180,.060,-.015),open=(.42,-.50)); e=np.where(g.X>0,np.abs(np.abs(g.Z)-(.42-.50*np.clip(g.Y-hem,0,1)))-.010,9); w.patch(ct,Y,np.maximum(e,hem-g.Y),.005,n=420,ink=.4,only=w.coat)
    w.belt(ct,Y,hem+.012,.010,up=.004,n=300,ink=.4); w.cuffs(ct,K,b.La-.066,.030,.006,n=280); w.cuffs(ct,Y,b.La-.100,.007,.007,n=200)
    for z in (1,-1): w.patch(ct,K,np.maximum(np.maximum(np.abs(np.abs(g.Z)-(.050+.25*np.clip(g.Y-(sy-.20),0,1)))-.030,-.02-g.X),np.maximum(sy-.20-g.Y,g.Y-w.nb[1]-.02)),.006,n=200) if z>0 else None
    w.collar(D,h=.050,r=.082,open=.050,n=300); q=9.
    for d,z,*_ in SIDE: p=b.J['upperarm01.'+d]; q=np.minimum(q,g.egg((p[0],p[1]+.072,p[2]+.004*z),(.078,.028,.070),rotm(x=.35*z)))
    m.field(q.astype(np.float32),Y,300,cover=False,mat=SHINY,only=lambda V,Q:b.weights(V)); creases(w,ct,R,.010,1)
    for p,r in (([(-.17,hem+.03,.09),(-.17,hem+.14,.09),(-.14,cy+.05,.08)],.014),([(-.02,hem+.03,.24),(-.02,hem+.14,.23),(-.03,cy+.05,.20)],.013)): w.mark(ct,R,p,r)
    pt=w.pants(W,off=.007,waist=hy+.02,hem=ky-.068,r=.006,n=1000,folds=.4); w.legstripe(pt,Y,w=.012,y1=cy,n=220); jeans(w,pt,W,.008,x=.09,z=.07)
    # riding boots with gold tops
    shoe(m,style='boot',col=K,sole=0x0e0c1c,top=.20,size=1.0); bf=w.pants(K,off=.016,waist=ky-.055,hem=.14,r=.010,n=700,folds=0,mat=SHINY); w.legcuffs(bf,Y,ky-.070,.016,n=260)
    gl=9.
    for d in 'RL': gl=np.minimum(gl,np.maximum(np.abs(b.arm[d]-(b.La-.008))-.022,(.5-b.gw['a'+d])*.3))
    m.field(smax(b.smooth(.004)-.008,gl,.004),W,200,cover=False); m.handcol=W
    # slick hair, curled moustache, pointed beard and the hat
    h.shell(H,h.line(.250,.150,.075),.010,460); q=Hair(h,H)
    for a in (1.55,2.05,2.6,3.12,-1.55,-2.05,-2.6): q.add([(a,.20,.004),(a,-.06,.024),(a*1.02,-.36,.030)],.044,.018)
    for z in (1,-1): q.add([(1.22*z,.12,.004),(1.16*z,-.20,.014),(1.08*z,-.50,.010)],.024,.012)
    q.done(); q=Hair(h,H)
    for z in (1,-1): q.free([(.146,.084,.002*z),(.146,.076,.036*z),(.124,.082,.078*z),(.112,.118,.104*z),(.116,.140,.088*z)],.016,.013,mid=(.05,.09,0),root=.9,peak=.3,nv=8)
    q.free([(.112,.036,0),(.122,.004,0),(.118,-.048,0)],.026,.020,mid=(0,.02,0),root=.9,peak=.2); q.done(round=0)
    V,F=lathe([(.262,-.012,0,.225,.205),(.258,-.012,0,.228,.208),(.268,-.012,0,.228,.208),(.276,-.012,0,.165,.152),(.300,-.012,0,.152,.140),(.430,-.012,0,.150,.138),(.500,-.012,0,.168,.155),(.512,-.012,0,.164,.151),(.514,-.012,0,.05,.05)],20); tilt=rotm(x=-.10,z=-.05); m.put(h.out(V@tilt.T),F,K,bone=HEAD,name='hat',mat=SHINY); V,F=lathe([(.284,-.012,0,.164,.152),(.326,-.012,0,.156,.144)],20); m.put(h.out(V@tilt.T),F,R,bone=HEAD,name='hat',ink=.7)
    return m,dict(iris=0xb02a3a,brow=H,browW=12,mean=.55,mw=22,smile=1.2,eh=20,ew=25,lid=.12)
