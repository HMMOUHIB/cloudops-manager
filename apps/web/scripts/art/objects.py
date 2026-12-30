"""CloudOps objects and the cloud cable: python objects.py <pixels> <samples> uplink cloud server ..."""
from kit import *
from mathutils import Matrix, Euler
VIEW={'layers':(.42,0,0),'server':(.3,-.52,.04),'database':(.42,-.2,.1),'container':(.42,-.62,.05),'users':(.12,0,0),'user':(.12,-.2,0),'siren':(.22,-.2,0),'bell':(.22,-.35,-.2),'cloud':(.12,-.28,.03)}
C=Matrix.Rotation(math.pi/2,4,'X')
def obj(name,px,samples):
    reset(px,px,samples)
    mats={'steel':mat('steel','#efeaed',1,.2),'dark':dark(),'red':red(),'glow':glow()}
    bpy.ops.wm.obj_import(filepath=f'{WORK}/obj/{name}.obj',forward_axis='NEGATIVE_Z',up_axis='Y')
    o=list(bpy.context.selected_objects)
    R=C@Euler(VIEW.get(name,(.18,-.42,.05)),'ZYX').to_matrix().to_4x4()
    pts=[]
    for x in o:
        for s in x.material_slots: s.material=mats[s.material.name.split('.')[0]]
        x.matrix_world=R
        pts+= [R@v.co for v in x.data.vertices]
    lo=[min(p[i] for p in pts) for i in range(3)]; hi=[max(p[i] for p in pts) for i in range(3)]
    c=Vector([(a+b)/2 for a,b in zip(lo,hi)]); k=2.75/max(hi[0]-lo[0],hi[2]-lo[2])
    for x in o: x.matrix_world=Matrix.Scale(k,4)@Matrix.Translation(-c)@R
    area((0,-2,6),5,420,sizey=3); area((-5,-3,2),2.4,260,sizey=6); area((5,-3,1.5),1.6,260,sizey=6); area((0,-7,2),5,70,sizey=2.5); area((3.5,-1,-4),3,120,color='#ff0a32'); area((-3,5,4),4,220)
    camera((0,-8,0),(0,0,0),36/(2*math.tan(math.radians(12))))
    render(f'{WORK}/out/{name}.png')
def uplink(px,samples):
    # 1 unit = a tenth of the stage; origin = middle of the cloud; the picture spans x -1.6..2.0, z -4.6..0.4 (3.6 x 5)
    reset(int(px*.72),px,samples)
    V=lambda x,z,y=0:Vector((x,y,z))
    r=mat('cable',RED,.0,.38,coat=.6)
    tube([(V(.1,-.3),V(.1,0),V(.12,-1.1)),(V(1.0,-2.55),V(.95,-1.5),V(1.04,-3.35)),(V(.62,-3.72),V(1.0,-3.72),V(.5,-3.72)),(V(.3,-3.72),V(.4,-3.72),V(.2,-3.72))],.085,r)
    # strain relief, housing, tip: the axis is x, pointing left
    for i in range(6):
        o=box(.05,.25-.012*i,.25-.012*i,(.34+i*.075,0,-3.72),.02,dark())
    box(.62,.36,.36,(-.02,0,-3.72),.07,steel())
    box(.07,.372,.372,(.18,0,-3.72),.03,red())
    box(.05,.3,.3,(-.35,0,-3.72),.03,dark())
    box(.3,.24,.13,(-.5,0,-3.72),.05,satin())
    m=glow(); box(.1,.02,.05,(-.08,-.185,-3.72),.008,m)
    area((0,-2,4),5,260,target=(0,0,-2.5),sizey=3); area((-5,-3,0),2.4,240,target=(0,0,-2.5),sizey=6); area((5,-3,-1),1.6,240,target=(0,0,-2.5),sizey=6); area((0,-7,0),5,90,target=(0,0,-2.5)); area((-3,5,2),4,200,target=(0,0,-2.5))
    camera((.2,-10,-2.1),(.2,0,-2.1),ortho=5)
    render(f'{WORK}/out/uplink.png')
if __name__=='__main__':
    px=int(sys.argv[1]); s=int(sys.argv[2]); names=sys.argv[3:]
    for n in names:
        if n=='uplink': uplink(int(px*1.6),s)
        else: obj(n,px,s)
