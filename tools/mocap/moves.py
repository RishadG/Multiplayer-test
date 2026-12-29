"""Which stretch of which recording each move is made from: S(clip, main frame, hitting limb, mirrored, frames for: start, end of build-up, hit, let go, pulled back)."""
import numpy as np
R,L,r,l='RightHand','LeftHand','RightFoot','LeftFoot'
S=lambda id,q,t,m,fr,yaw=0,**k: dict(clips=[(id,q,t,m,yaw,[(f,i) for i,f in enumerate(fr)])],**k)
def wide(k):      # swing the haymaker from further out
    w=max(0,1-abs(k[0]-.7)/1.1); k[8]-=.75*w; k[9]+=.75*w; k[10]-=.7*w; k[6]-=.45*w
def higher(k):      # the same front kick, driven up through the chin
    w=max(0,1-abs(k[0]-2.4)/1.2); k[14]+=.42*w; k[3]-=.10*w; k[5]-=.12*w; k[16]*=1-.7*w
def onbox(k):      # her hands are on the boombox, not on the floor
    k[2]=.27*float(np.interp(k[0],[.35,1,4,4.5],[0,1,1,0]))
def floor(k): k[2]=0.      # always touching the ground
def lunge(d,*hits):      # step into each blow by d metres
    def f(k): k[1]+=d*max(max(0,1-abs(k[0]-h)/1.3) for h in (hits or (2,)))
    return f
def rise(at,high):      # an uppercut that carries on: the fist goes straight up overhead and he leaves the ground
    def f(k):
        u=k[0]-at; a=float(np.interp(u,[-.12,.45,1.7,2.6],[0,1,1,0])); 
        for i,v in ((8,2.95),(9,.1),(10,.06),(11,.35),(12,.35),(13,2.1)): k[i]+=(v-k[i])*a
        k[3]-=.10*a; k[5]+=(-.14-k[5])*a; k[7]-=.12*a
        h=float(np.interp(u,[-.35,2.35],[0,1])); air=np.sin(np.pi*h) if 0<h<1 else 0.
        for i,v in ((14,-.38),(15,.12),(16,1.05),(17,.22),(18,.1),(19,.3),(21,-.35),(22,-.5)): k[i]+=(v-k[i])*min(1,air*1.3)
        k[2]=max(k[2],high*air)
    return f
def both(*fs):
    def f(k):
        for g in fs: g(k)
    return f
def spin(k):      # turn half a circle between hits, so a foot comes round to the front each time
    k[2]=0.; k[4]+=float(np.interp(k[0],[2,5,6.7],[0,3*np.pi,4*np.pi])); w=float(np.interp(k[0],[1.7,2.3,5,5.7],[0,1,1,0]));
    for i,v in ((14,-1.5),(15,.1),(16,.08),(17,1.62),(18,.1),(19,.05),(21,-.45),(22,-.45)): k[i]+=(v-k[i])*w      # legs in a full split
    k[3]+=(np.pi*np.round(k[3]/np.pi)-k[3])*w; k[5]+=(.05-k[5])*w; k[20]*=1-w      # body straight up and down
    lunge(.12,2,3,4,5)(k)
SPECS=dict(
 p0=dict(J1=S('14_01',1879,R,1,(-30,-16,1,6,18),adj=lunge(.14)),J2=S('13_17',2611,R,0,(-28,-12,8,14,26),adj=lunge(.16)),J3=S('13_17',2447,L,0,(-35,-12,6,10,24),adj=lunge(.30)),FIN=S('13_17',229,R,0,(-34,-16,6,12,28),adj=lunge(.22)),
  JO0=S('13_17',4640,R,0,(-34,-15,5,12,30),-.25,adj=both(wide,lunge(.34))),JO1=S('14_03',3257,L,0,(-20,-9,6,13,26),adj=lunge(.2)),JO2=S('14_01',4479,R,0,(-30,-14,5,8,16),-.5,adj=both(lunge(.26),rise(2,.46))),
  JO3=dict(clips=[('14_03',3238,R,0,0,[(-14,0),(-6,1),(6,2),(25,3),(46,4)]),('17_10',2159,R,0,-.55,[(-26,4.4),(-10,4.78),(4,5),(9,6),(15,7)])],adj=both(lunge(.27,2,3,4,5),rise(5,.26)))),
 p2=dict(J1=S('135_04',812,r,0,(-26,-14,0,3,16),adj=lunge(.1)),J2=S('135_07',442,l,0,(-28,-14,0,3,16),adj=lunge(.1)),J3=S('135_07',119,r,0,(-32,-15,0,4,18)),FIN=S('90_05',301,l,0,(-90,-24,0,5,32)),
  KI0=S('135_11',347,r,1,(-44,-16,0,4,18)),KI2=S('135_04',375,r,0,(-42,-15,0,5,18),adj=higher),
  KI3=dict(clips=[('88_06',70,(30,90),0,0,[(-44,0),(-18,1),(7,2),(24,3),(30,4),(48,5),(62,5.7)])])),
 p3=dict(J1=S('85_03',2547,r,1,(-46,-26,-6,2,30),adj=lunge(.42)),J2=S('85_04',582,l,1,(-18,-8,0,3,14),adj=lunge(.14)),J3=S('85_06',682,r,0,(-48,-24,0,5,22),adj=lunge(.1)),
  FIN=dict(clips=[('85_05',505,l,0,0,[(-85,0),(-58,1),(-4,2),(8,3),(-45,4),(-88,4.8)])],adj=both(onbox,lunge(.3))),
  VE0=dict(clips=[('87_01',245,(187,300),0,0,[(-65,0),(-14,1),(19,2),(50,3),(66,4),(90,4.8)])],adj=lunge(.12)),VE1=dict(clips=[('85_08',800,r,0,0,[(-62,0),(-34,1),(7,2),(16,3),(45,4)])],adj=both(floor,lunge(.12))),
  VE2=dict(clips=[('49_06',245,(180,350),0,0,[(-68,0),(-20,1),(36,2),(56,3),(76,4),(108,4.8)])],adj=floor),
  VE3=dict(clips=[('85_05',560,l,0,0,[(-128,0),(-96,1),(-58,2),(-46,3),(-36,4),(-26,5),(-32,6)]),('85_05',560,l,0,0,[(-52,6.3),(-140,7.7)])],step=3,adj=spin)),
)
