"""Crops the renders to their content and writes public/art/*.webp."""
import sys, os
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
def save(im,name,width): 
    im=im.resize((width,round(im.height*width/im.width)),Image.LANCZOS) if im.width>width else im
    im.save(f'{dst}/{name}.webp',quality=88,method=6,alpha_quality=92)
for kind,width in (('laptop',1080),('monitor',1180)):
    a=[Image.open(f'{src}/{kind}-{t}.png') for t in ('dark','light')]
    box=a[1].getchannel('A').point(lambda v:255 if v>10 else 0).getbbox()
    print(kind,a[1].size,box,'ratio',(box[2]-box[0])/(box[3]-box[1]),'left/right margins',box[0]/a[1].width)
    if kind=='laptop':
        px,py=.74705*a[1].width,.60587*a[1].height; print('port',(px-box[0])/(box[2]-box[0]),(py-box[1])/(box[3]-box[1]))
    for t,im in zip(('dark','light'),a): save(im.resize(a[1].size).crop(box),f'{kind}-{t}',width)
save(Image.open(f'{src}/uplink.png'),'uplink',620)
for f in sorted(os.listdir(src)):
    n=f[:-4]
    if n.split('-')[0] in('laptop','monitor','uplink'): continue
    save(Image.open(f'{src}/{f}'),n,480)
