"""Laptop and monitor showing the dashboard: python devices.py laptop,monitor <size> <samples> dark light"""
from kit import *
def text(s,size,m,parent,loc):
    c=bpy.data.curves.new('x','FONT'); c.body=s; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.materials.append(m)
    o=bpy.data.objects.new('x',c); bpy.context.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def laptop(theme,q=1,samples=96):
    reset(int(1300*q),int(1300*q),samples); studio(1.25)
    root=empty()
    body=box(3.2,2.24,.11,(0,0,0),.03,space(),root,vr=.16)
    kb=1.0
    box(2.78,1.06,.02,(0,.42,.052),.008,mat('well','#c10030',0,.5,emit=.3),root,vr=.05)
    key=mat('key','#141113',.1,.42); leg=mat('leg','#ffe7ec',0,.5,emit=.8)
    rows=[('esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⏻'.split(),[1]*14,.6),
          (list('`1234567890-=')+['⌫'],[1]*13+[1.45],1),(['tab']+list('QWERTYUIOP[]\\'),[1.45]+[1]*13,1),
          (['caps']+list("ASDFGHJKL;'")+['enter'],[1.75]+[1]*11+[1.72],1),(['shift']+list('ZXCVBNM,./')+['shift'],[2.25]+[1]*10+[2.25],1),
          (['fn','ctrl','alt','cmd','','cmd','alt','<','^','>'],[1,1,1,1.25,5.35,1.25,1,1,1,1],1)]
    W=2.72; gap=.026; y=.42+.5
    for names,ws,hk in rows:
        n=len(ws); H=.166*hk; u=(W-gap*(n-1))/sum(ws); x=-W/2; y-=H/2
        for nm,w in zip(names,ws):
            box(w*u,H,.034,(x+w*u/2,y,.075),.012,key,root,seg=3,vr=.016)
            if nm: text(nm,.062 if len(nm)==1 else .036,leg,root,(x+w*u/2,y,.0935))
            x+=w*u+gap
        y-=H/2+gap*.8
    box(1.14,.72,.012,(0,-.64,.053),.004,mat('pad','#5d575a',1,.28),root,vr=.05)
    hinge=empty((0,1.1,.06),(math.radians(-17),0,0),root)
    box(2.5,.09,.09,(0,0,0),.04,dark(),hinge)
    box(3.2,.055,2.1,(0,.02,1.08),.02,space(),hinge)
    box(3.14,.02,2.04,(0,-.012,1.08),.009,black(),hinge)
    plane(2.96,1.85,mat('scr','#ffffff',tex=f'{WORK}/{theme}.png'),hinge,(0,-.0235,1.1))
    # the port the cloud cable goes into, on the right side; pack.py prints where it ends up in the picture
    box(.012,.22,.05,(1.6,-.1,.0),.004,mat('port','#ff1f4d',0,.4,emit=5),root,vr=.004)
    camera((0,-8.0,8.1),(0,.36,.52),62)
    render(f'{WORK}/out/laptop-{theme}.png')
def monitor(theme,q=1,samples=96):
    reset(int(1500*q),int(1300*q),samples); studio(.8)
    root=empty()
    head=empty((0,0,2.0),(math.radians(-4),0,0),root)
    box(4.5,.12,2.62,(0,.03,.42),.05,dark(),head)
    box(4.5,.13,.52,(0,.028,-1.14),.05,steel(),head)
    box(4.44,.02,2.62,(0,-.034,.42),.008,black(),head)
    plane(4.06,2.42,mat('scr','#ffffff',tex=f'{WORK}/{theme}.png'),head,(0,-.0455,.43))
    lg=empty((0,-.04,-1.15),(math.radians(90),0,0),head); 
    # logo mark on the chin
    me=bpy.data.meshes.new('l'); P=[(9,1),(31,1),(31,23),(23,31),(1,31),(1,9)]; k=.0095
    me.from_pydata([((x-16)*k,(16-y)*k,.0) for x,y in P],[],[tuple(range(6))]); me.materials.append(red()); o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o); o.parent=lg; o.location=(0,0,.006)
    Q=[(5.5,19.5),(10.5,19.5),(13.5,10.5),(18.5,23.5),(21.7,15.5),(26.5,15.5)]; V=[Vector(((x-16)*k,(16-y)*k,.012)) for x,y in Q]
    tube([(v,v,v) for v in V],.0125,mat('white','#ffffff',0,.4,emit=.7),lg)
    box(1.05,.1,1.1,(0,.34,.42),.04,satin(),root)
    box(1.7,1.15,.055,(0,.2,-.1),.022,steel(),root,vr=.12)
    box(1.2,.02,.03,(0,-.385,-.1),.008,red(),root)
    camera((0,-12,4.6),(0,0,1.62),70)
    render(f'{WORK}/out/monitor-{theme}.png')
if __name__=='__main__':
    q=float(sys.argv[2]); s=int(sys.argv[3])
    for t in sys.argv[4:]:
        for f in sys.argv[1].split(','): globals()[f](t,q,s)
