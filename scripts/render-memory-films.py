#!/usr/bin/env python3
"""Rebuild the original animated shadow-theatre films. No third-party footage/audio.
Requires Pillow, NumPy, ffmpeg (libvpx/libopus), and Node with TS type stripping.
Projection uses screen-space cutout actors with jointed hands, foreground objects,
silhouettes, layered light, wind, water and original diegetic foley. Captions live
in films.ts, never burned in. Usage: python scripts/render-memory-films.py [film-id ...]
"""
import argparse, hashlib, json, math, random, subprocess, tempfile, wave
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'public/films'
W,H,FPS=864,486,24
SIN,COS,PI=math.sin,math.cos,math.pi
def ease(p):
    p=max(0,min(1,p));return p*p*(3-2*p)
def ramp(p,a,b):return ease((p-a)/(b-a))
def h(s):return int.from_bytes(hashlib.sha256(s.encode()).digest()[:4],'little')
def mix(a,b,p):return tuple(int(x+(y-x)*p) for x,y in zip(a,b))
def line(d,pts,c,w=1):d.line(pts,fill=c,width=max(1,int(w)),joint='curve')
def bez(a,b,c,e,n=24):
    return [((1-t)**3*a[0]+3*(1-t)**2*t*b[0]+3*(1-t)*t*t*c[0]+t**3*e[0],(1-t)**3*a[1]+3*(1-t)**2*t*b[1]+3*(1-t)*t*t*c[1]+t**3*e[1]) for t in (i/n for i in range(n+1))]
def poly(d,pts,col):d.polygon(pts,fill=col)
def oval(d,x,y,rx,ry,col):d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=col)
ink=(27,26,25);deep=(17,24,25);edge=(162,126,83);red=(116,45,37)
@lru_cache()
def font(n,serif=True,italic=False):
    base='/usr/share/fonts/truetype/dejavu/DejaVuSerif' if serif else '/usr/share/fonts/truetype/dejavu/DejaVuSans'
    suffix='-Italic' if serif and italic else ''
    try:return ImageFont.truetype(base+suffix+'.ttf',n)
    except OSError:return ImageFont.load_default()
# Each shot is blocked independently around its canonical action; 35 shot compositions.
BOARD={
'prologue':['will','letter','threshold'],
'chapter-0':['key','invitation','doorway'],
'chapter-1':['ceremony','bargain','forgery','departure'],
'chapter-2':['packing','handover','mirror','ticket','visitation'],
'chapter-3':['jetty','crossing','abandoned','death','receipt'],
'chapter-4':['bury','refusal','bell'],
'chapter-5':['chairs','compare','voice'],
'ending-liberate':['restore','release','dawn'],
'ending-leave':['leftbehind','shut','returncard'],
'ending-accept':['witness','chairdrag','thresholdloop']}
RIVER={'jetty','crossing','abandoned'}
EXT={'threshold','thresholdloop','doorway','shut','dawn','bury','bell'}
CLOSE={'letter','key','invitation','forgery','ticket','death','receipt','refusal','compare','restore','leftbehind','returncard','witness'}
@lru_cache(12)
def plate(k):
    outdoor=k in EXT|RIVER; cool=k in RIVER|{'mirror','visitation','threshold','thresholdloop','shut','bell','chairdrag'}
    dawn=k in {'dawn','release','returncard'}
    base=(25,42,46) if cool else (57,42,36); light=(155,172,152) if cool else (210,169,102)
    if dawn:base,light=(70,73,57),(213,197,147)
    if k=='visitation':light=(135,157,151)
    yy,xx=np.mgrid[0:H,0:W]; rng=np.random.default_rng(h(k))
    paper=rng.normal(0,1.6,(H,W)).astype('float32')
    cloud=np.array(Image.fromarray(rng.integers(30,225,(17,28),dtype='uint8')).resize((W,H),Image.Resampling.BICUBIC))/255-.5
    glow=np.clip(.30+.70*np.exp(-((xx-W*.60)/(W*.40))**2-((yy-H*.43)/(H*.62))**2)+.11*cloud-.24*((xx/W-.5)**2+(yy/H-.45)**2),0,1)
    im=Image.fromarray(np.clip(np.array(base)+(np.array(light)-base)*glow[:,:,None]+paper[:,:,None],0,255).astype('uint8'))
    d=ImageDraw.Draw(im);r=random.Random(h(k));mid=mix(base,light,.43);dim=mix(base,light,.22)
    if k in RIVER:
        # Three mangrove/riverbank silhouettes with atmospheric perspective.
        for layer in range(3):
            y=165+layer*23; c=mix(base,light,.68-layer*.16);pts=[(-5,330),(-5,y)]
            for x in range(0,890,8):pts.append((x,y+8*SIN(x/68)+r.randrange(-12,13)))
            pts.extend([(875,320),(-5,320)]);poly(d,pts,c)
            for _ in range(35):
                x=r.randrange(880); q=y+r.randrange(-17,10); line(d,[(x,q),(x+r.randrange(-6,7),q-12)],c,2)
        for i in range(350):
            x,y=r.randrange(W),r.randrange(230,H); wid=r.randrange(2,46);line(d,[(x,y),(x+wid,y+1)],mix(mid,light,r.uniform(.07,.38)),1)
        # Elevated dock and mooring pilings occupy a different visual plane to the boat.
        poly(d,[(0,310),(368,287),(432,305),(0,385)],dim)
        for i in range(17):
            x=i*22;line(d,[(x,310-x*.06),(x+30,378-x*.18)],mix(base,light,.34),2)
        for x in [61,265,373]:
            poly(d,[(x-5,296),(x+5,296),(x+8,398),(x-5,400)],dim)
        for x in (0,42,825):
            line(d,[(x,303),(x+9,95)],dim,5)
            for j in range(9):
                line(d,bez((x+9,99),(x+14,57),(x+(j-4)*23,54),(x+(j-4)*27,116+(j%2)*10)),dim,4)
    elif k not in CLOSE:
        if outdoor:
            # Weathered linh-style roof, curved ridgeline, shuttered facade, plank doors.
            poly(d,[(-52,177),(95,119),(223,67),(549,58),(822,112),(930,158),(870,190),(35,210)],dim)
            for i in range(52):
                x=-120+i*20;line(d,[(x+52,99),(x,183)],mix(dim,mid,.53),2)
            line(d,[(-30,187),(226,165),(570,150),(895,159)],mid,6)
            poly(d,[(58,190),(796,159),(797,354),(55,385)],mix(base,light,.39))
            for x in (110,164,240,611,683,747):
                poly(d,[(x,192),(x+42,189),(x+42,303),(x,306)],dim)
                for y in range(201,299,10):line(d,[(x+3,y),(x+38,y-2)],mid,2)
            for x in (49,285,570,804):
                poly(d,[(x,169),(x+15,169),(x+20,389),(x+1,391)],dim)
            d.rectangle((315,166,565,345),fill=deep)
            for i in range(23):line(d,[(0,364+i*6),(W,329+i*7)],mid,1)
        else:
            # Screened colonial window with an intricate, hand-built fretwork transom.
            d.rectangle((87,70,655,274),fill=mid); d.rectangle((96,79,646,265),fill=mix(base,light,.78))
            for x in range(97,648,44):
                line(d,[(x,80),(x,265)],dim,6)
                for y in range(86,145,22):
                    line(d,[(x,y+10),(x+10,y),(x+21,y+10),(x+10,y+20),(x,y+10)],mid,2)
            for y in (79,145,218,265):line(d,[(92,y),(652,y)],dim,6)
            for x in (41,673,825):d.rectangle((x,0,x+16,402),fill=dim);d.rectangle((x+15,0,x+20,398),fill=mid)
            for _ in range(110):
                x=r.randrange(W);y=r.choice([r.randrange(2,67),r.randrange(277,365)])
                line(d,[(x,y),(x+r.randrange(-2,5),y+r.randrange(2,12))],mix(base,light,.44),1)
            poly(d,[(0,371),(W,342),(W,H),(0,H)],dim)
            for x in range(-600,1700,96):line(d,[(420+(x-420)*.25,353),(x,H)],mid,1)
            for y in (366,390,430,477):line(d,[(0,y+6),(W,y-13)],mid,2)
            # Carved beam framing.
            poly(d,[(0,0),(W,0),(W,35),(0,56)],dim)
        # Bamboo sprays in foreground; starved leaf edges catch the lamplight.
        for side in [0,1]:
            x=-25 if side==0 else W+22;sgn=1 if side==0 else -1
            for j in range(3):
                y=172+j*28;y2=y-58; x2=x+sgn*(80+j*21)
                line(d,bez((x,y+45),(x+sgn*7,y),(x2,y2+15),(x2,y2)),dim,3)
                for n in range(7):
                    u=n/9;bx=x+(x2-x)*u;by=y+31-75*u
                    for q in [-1,1]:
                        poly(d,[(bx,by),(bx+sgn*10,by+q*8),(bx+sgn*(27+3*n),by+q*(19+n)),(bx+sgn*7,by+q*3)],dim)
    else:
        # Scuffed dresser fills closeups, from the same visual world as the puppet sets.
        for i in range(140):
            y=r.randrange(H);x=r.randrange(-70,W);w=r.randrange(5,180);c=mix(base,light,r.uniform(.23,.65))
            line(d,bez((x,y),(x+w*.25,y-3),(x+w*.65,y+4),(x+w,y-1),12),c,1)
        for y in (39,145,291,433):line(d,[(0,y),(W,y+4)],dim,4);line(d,[(0,y+4),(W,y+7)],mid,1)
    # Print the action onto textured, directional scenery. All paper, plaster
    # and timber maps come from this game's own CC0/original material library.
    key='old_planks_02/color.jpg' if k in CLOSE else 'stitch_materials/paper_old/color.jpg' if k in RIVER else 'worn_mossy_plasterwall/color.jpg'
    surf=Image.open(ROOT/'public/assets'/key).convert('L').resize((W,H),Image.Resampling.LANCZOS)
    grit=np.array(surf,dtype=float);grit=(grit-grit.mean())/(grit.std()+.001)
    a=np.array(im,dtype=float)
    # One low practical source and dark corners, like lit cut-paper in a cabinet.
    pool=np.exp(-((xx/W-.53)/.37)**2-((yy/H-.44)/.60)**2)
    gain=.76+.35*pool
    if not outdoor and k not in CLOSE:
        # Off-camera shutters carve soft bands into the lit projection.
        gain-=.10*(.5+.5*np.cos((xx+yy*.50)/39))**8
    texture=.10 if k in CLOSE else .052
    a*=((1+texture*grit)*gain)[:,:,None]
    return Image.fromarray(np.uint8(np.clip(a,0,255)))

def actor(d,x,floor,size,t,p,role,pose='idle',face=1):
    # Articulated paper puppet. Coordinates are centimetre-like units from the shoes.
    body={'lan':(65,70,62),'elder':(70,72,67),'mai':(96,56,47),'phuc':(64,61,57),'ghost':(160,165,142)}[role];skin=(164,134,100) if role!='ghost' else (166,169,151)
    hair=(34,33,30);shadow=mix(body,ink,.5);bright=mix(body,(202,177,127),.34)
    walk=pose=='walk'; stride=SIN(t*4.25) if walk else 0; breath=1.1*SIN(t*2.2)
    lean=(5 if role=='elder' else 0)+(8*ramp(p,.18,.6) if pose in ('sign','reach','pack','hide') else 0);bob=abs(stride)*2 if walk else breath*.26
    def pt(a):u,v=a;return (x+face*u*size,floor+(v+bob)*size)
    def shape(pts,col):poly(d,[pt(a) for a in pts],col)
    def ln(pts,col,w=1):line(d,[pt(a) for a in pts],col,w*size)
    def el(u,v,rx,ry,c):a,b=pt((u,v));oval(d,a,b,rx*size,ry*size,c)
    for sign in (-1,1):
        foot=sign*(9+stride*16); knee=sign*(5+stride*9)
        shape([(sign*8,-63),(sign*15,-61),(knee+6,-29),(foot+4,-4),(foot,-3),(foot-5,-6),(knee-4,-26)],shadow if sign<0 else ink)
        shape([(foot-5,-6),(foot+3,-5),(foot+10,-3),(foot+12,0),(foot-7,0)],hair)
    # Tailored side slit, high collar and a narrow diagonal row of buttons.
    shape([(-14+lean,-126+breath),(lean-3,-132+breath),(lean+11,-126+breath),(14+lean,-113),(9,-94),(11,-79),(22,-39),(7,-43),(1,-64),(-9,-42),(-23,-45),(-13,-83),(-16,-109)],body)
    ln([(-10+lean,-120+breath),(-10,-83),(-18,-47)],bright,1.6)
    ln([(6+lean,-129+breath),(1+lean,-122+breath),(12+lean,-116),(7,-91)],bright,1)
    for j in range(3):el(8+lean-j,-111+j*6,1.2,1.2,bright)
    # Profile with a proper forehead, projecting nose, mouth and jaw; swept bun/braid.
    hx=lean+3;hy=breath+(-1.5*SIN(t*.9) if pose=='wait' else 0)
    shape([(hx-7,hy-128),(hx-7,hy-140),(hx-11,hy-149),(hx-9,hy-157),(hx-3,hy-166),(hx+7,hy-166),(hx+13,hy-160),(hx+13,hy-153),(hx+18,hy-148),(hx+13,hy-146),(hx+14,hy-143),(hx+12,hy-139),(hx+8,hy-137),(hx+4,hy-137),(hx+4,hy-129)],skin)
    shape([(hx-8,hy-140),(hx-13,hy-150),(hx-12,hy-158),(hx-6,hy-167),(hx+2,hy-169),(hx+10,hy-167),(hx+15,hy-160),(hx+10,hy-159),(hx+5,hy-161),(hx+2,hy-154),(hx-3,hy-151)],hair)
    ln([(hx+8,hy-154),(hx+12,hy-154)],hair,1.5)
    if role=='phuc':
        shape([(hx-11,hy-157),(hx-12,hy-163),(hx-6,hy-171),(hx+8,hy-172),(hx+13,hy-164),(hx+13,hy-159)],ink)
        ln([(hx-11,hy-163),(hx+10,hy-165)],bright,1.4)
    elif role in ('mai','ghost'):
        shape([(hx-10,hy-157),(hx,hy-150),(hx-6,hy-134),(hx-7,hy-114),(hx-13+3*SIN(t*1.5),hy-98),(hx-15,hy-126),(hx-15,hy-144)],hair)
    else:
        el(hx-11,hy-149,7,7,hair);ln([(hx-15,hy-150),(hx-7,hy-153)],bright,1)
    if pose in ('sign','pack','reach','hide','pass'):
        a=ramp(p,.05,.5); hand=(24+a*15+(3*SIN(7*t) if pose=='sign' else 0),-80-a*12+3*COS(5*t) if pose=='sign' else -76-a*14)
        elbow=(15+lean+a*2,-93+breath)
    elif pose=='wait':hand=(10+7*SIN(t*.8),-82+2*SIN(t*1.1));elbow=(17,-100)
    elif pose=='startle':a=ramp(p,.2,.65);elbow=(12+22*a,-95-6*a);hand=(16+26*a,-80-36*a)
    else:hand=(10+stride*15,-74+abs(stride)*4);elbow=(11+stride*9,-91)
    ln([(5+lean,-119+breath),elbow,hand],body,12);ln([elbow,(hand[0]-2,hand[1]-2)],bright,2)
    el(*hand,4.1,3,skin);ln([hand,(hand[0]+6,hand[1]+1)],skin,3)
    if pose=='sign':ln([(hand[0]+1,hand[1]-8),(hand[0]+9,hand[1]+8)],hair,1.4)
    return pt(hand)

def lamp(d,x,y,s,t):
    # Suspended oil flame, warm glass and reservoir, not a flat light icon.
    sw=4*SIN(t*1.45);x+=sw*s
    line(d,[(x-sw*s,y-105*s),(x,y-39*s)],ink,2*s)
    def P(v,c):poly(d,[(x+a*s,y+b*s) for a,b in v],c)
    P([(-12,-28),(-9,-37),(9,-37),(13,-27),(9,-21),(-8,-21)],ink)
    P([(-7,-22),(8,-22),(12,1),(7,8),(-8,8),(-12,0)],(191,144,84))
    P([(-4,-18),(5,-20),(7,0),(2,5),(-5,3)],(235,188,111))
    P([(-2,4),(1+SIN(t*8),-9-SIN(t*5)*2),(4,3)],(255,227,155))
    P([(-12,7),(11,7),(14,13),(10,17),(-11,17),(-15,13)],ink)

def chair(d,x,y,s,c):
    def L(a,b,w):line(d,[(x+a[0]*s,y+a[1]*s),(x+b[0]*s,y+b[1]*s)],c,w*s)
    for dx in (-20,18):L((dx,-53),(dx+2,0),4)
    L((-24,-55),(23,-55),7);L((-20,-55),(-25,-99),5);L((-25,-99),(-6,-99),5);L((-23,-91),(-4,-91),3);L((-6,-99),(-3,-56),3)
def boat(d,x,y,s,t):
    def p(pts):return [(x+a*s,y+b*s) for a,b in pts]
    poly(d,p([(-74,-8),(-57,-4),(45,-4),(79,-16),(65,-2),(50,6),(-48,12),(-64,6)]),ink)
    line(d,p([(-67,-6),(-42,1),(48,-3),(73,-13)]),(161,145,110),2*s)
    poly(d,p([(-29,-8),(-21,-24),(10,-25),(28,-10)]),(70,71,59));line(d,p([(-29,-8),(-18,-20),(9,-21),(26,-10)]),(160,152,120),2*s)
    a=SIN(t*2.15);line(d,p([(36,-13),(44+5*a,-33),(61+16*a,13)]),ink,3*s);oval(d,x+38*s,y-26*s,3*s,4*s,ink)
def letter_image(title,theme='paper'):
    return _letter(title,theme).copy()
@lru_cache()
def _letter(title,theme):
    w,hh=366,218; im=Image.new('RGBA',(w,hh));d=ImageDraw.Draw(im)
    col={'paper':(190,162,112),'red':(123,48,39),'ticket':(147,161,143),'ledger':(181,155,111)}[theme];c=(69,47,38) if theme!='red' else (225,188,124)
    poly(d,[(2,8),(w-6,2),(w-2,hh-10),(5,hh-2) ],col)
    line(d,[(13,16),(w-13,10),(w-10,hh-19),(15,hh-11),(13,16)],c,1)
    r=random.Random(h(title))
    for _ in range(820):
        x,y=r.randrange(9,w-8),r.randrange(12,hh-12);d.point((x,y),fill=mix(col,c,r.uniform(.025,.18)))
    if theme=='red':
        # A double-happiness-inspired paired lattice emblem, rendered as cut-paper rather than missing font glyphs.
        for xx in (140,180):
            for yy in (32,40,65,75):d.rectangle((xx,yy,xx+29,yy+2),fill=c)
            line(d,[(xx+14,27),(xx+14,46)],c,3);d.rectangle((xx+4,46,xx+25,57),outline=c,width=3);d.rectangle((xx+5,80,xx+24,91),outline=c,width=2)
        d.text((w/2,120),title,font=font(23),fill=c,anchor='mm');d.text((w/2,157),'18 tháng Chạp · 1968',font=font(12),fill=c,anchor='mm')
    else:
        d.text((28,25),title,font=font(23),fill=c)
        d.text((28,61), 'BẾN BÀ DỪA  /  CHUYẾN 02' if theme=='ticket' else 'NHÀ HỌ TRẦN    •    NAM BỘ',font=font(10,False),fill=c)
        lines={
          'Thư ngoại Lan':['Về nhà cũ trong đêm giỗ chị Mai.','Đừng ký tên vào bất kỳ tờ giấy nào.','Ngoại Lan'],
          'Vé qua sông':['Người đi: Mai', 'Chuyến ngày 17 tháng Chạp','Cuống vé còn nguyên.'],
          'Sổ chứng lễ':['Ngày 18 tháng Chạp, 1968','Người ghi sổ: Phúc','Ô người chứng:'],
          'Giấy báo tử':['Người mất: Trần Thị Mai','Ngày 17 tháng Chạp, 1968','Nguyên nhân: chưa xác định.'],
          'Biên nhận xóa nợ':['Ngày 18 tháng Chạp, 1968','Khoản nợ được xóa sau lễ.','Người xác nhận: Phúc.'],
          'Lời từ chối':['Tôi, Trần Thị Mai, không đồng ý','việc phối hôn. Tôi muốn rời nhà.','16 tháng Chạp'],
          'Trang sổ thật':['Tôi không đồng ý việc phối hôn.','Tôi muốn rời nhà.','Trần Thị Mai, 16 tháng Chạp'],
          'Ô người chứng':['Ngày 18 tháng Chạp, 1968','Người chứng lễ:',''],
        }.get(title,[])
        for j in range(4):
            y=96+j*20; line(d,[(29,y+3),(w-34,y+1)],mix(c,col,.70),1)
            if j<len(lines):
                d.text((31,y-14),lines[j],font=font(13,True,True),fill=c)
            elif j<3:
                for seg in range(r.randint(3,6)):
                    x=30+seg*43; line(d,bez((x,y),(x+9,y-8),(x+18,y+3),(x+34,y-2),12),mix(c,col,.34),1)
        if theme=='ticket':
            for y in range(21,hh-14,8):line(d,[(w-55,y),(w-55,y+4)],c,1)
            d.text((w-42,110),'17',font=font(15),fill=c)
    rr=np.array(im);alpha=rr[:,:,3].copy()
    pulp=np.array(Image.open(ROOT/'public/assets/stitch_materials/paper_old/color.jpg').convert('L').resize((w,hh)),dtype=float)
    pulp=(pulp-pulp.mean())/(pulp.std()+.001)
    rr[:,:,:3]=np.uint8(np.clip(rr[:,:,:3].astype(float)*(1+.06*pulp[:,:,None]),0,255));rr[:,:,3]=alpha
    return Image.fromarray(rr)
def put(im,img,cx,cy,scale=1,rot=0):
    w=max(2,round(img.width*scale));hh=max(2,round(img.height*scale))
    if (w,hh)!=img.size:img=img.resize((w,hh),Image.Resampling.BILINEAR)
    if abs(rot)>.18:img=img.rotate(rot,resample=Image.Resampling.BILINEAR,expand=True)
    im.paste(img,(round(cx-img.width/2),round(cy-img.height/2)),img)
def closeup(im,d,k,t,p):
    titles={'letter':('Thư ngoại Lan','paper'),'invitation':('Mai  ·  Khải','red'),'forgery':('Sổ chứng lễ','ledger'),'ticket':('Vé qua sông','ticket'),'death':('Giấy báo tử','paper'),'receipt':('Biên nhận xóa nợ','ledger'),'refusal':('Lời từ chối','paper'),'compare':('Sổ chứng lễ','ledger'),'restore':('Trang sổ thật','paper'),'leftbehind':('Sổ chứng lễ','ledger'),'returncard':('Người chứng lễ','red'),'witness':('Ô người chứng','ledger')}
    if k=='key':
        # Small brass key lifted by a string above the dark wooden drawer.
        x=432+23*SIN(t*1.8);y=272-77*ramp(p,.08,.68);line(d,[(475,35),(x,y-15)],ink,2)
        oval(d,x+3,y+11,21,25,(79,58,39));oval(d,x,y,19,22,(171,133,71));oval(d,x,y,11,14,(70,56,39))
        poly(d,[(x-5,y+17),(x+6,y+16),(x+17,y+80),(x+32,y+77),(x+35,y+86),(x+23,y+90),(x+23,y+96),(x+11,y+98)],(174,137,80))
        return
    title,theme=titles[k];movement=ramp(p,.08,.57);ret=ramp(p,.67,.96)
    side=k in ('restore','compare')
    if side:
        put(im,_letter('Vé qua sông' if k=='restore' else 'Lời từ chối','ticket' if k=='restore' else 'paper'),557,211,.84,7)
    x=(358 if side else 423)+(-63 if k in ('letter','ticket','returncard') else 20)*(1-movement)
    y=217+29*(1-movement);angle=(-6 if k in ('invitation','refusal','letter') else 4)+3*movement
    put(im,_letter(title,theme),x,y,1.04,angle)
    if k in ('letter','ticket','refusal','returncard','invitation','restore'):
        # Thumb and four tapered fingers enter, slide/tuck the document and withdraw.
        tipx=x+141+9*COS(t*1.8)+135*(1-movement+ret);tipy=y+48+6*SIN(t*1.5)
        poly(d,[(W,205),(W,337),(tipx+49,tipy+36),(tipx+10,tipy+18),(tipx-6,tipy+4),(tipx-3,tipy-2),(tipx+22,tipy+8),(tipx+7,tipy-5),(tipx+9,tipy-10),(tipx+37,tipy-2),(tipx+71,tipy-16)],(88,63,49))
        line(d,[(tipx-2,tipy+4),(tipx+12,tipy+15),(tipx+29,tipy+18)],(175,128,90),2)
    elif k in ('forgery','witness','receipt','death'):
        # Ink physically appears behind the nib, not a scrolling text substitute.
        u=ramp(p,.12,.79);sx=x-83;sy=y+60;points=[(sx+i*2.1,sy-4*SIN(i*.42)-3*SIN(i*.91)-i*.06) for i in range(70)]
        count=max(1,round(69*u));line(d,points[:count+1],ink,2);tx,ty=points[count]
        line(d,[(tx,ty),(tx+46,ty-108)],ink,5);line(d,[(tx,ty),(tx+5,ty-13)],(170,144,101),2)
        poly(d,[(tx+15,ty-38),(tx+23,ty-65),(tx+72,ty-65),(W,18),(W,133),(tx+69,ty-32),(tx+33,ty-28),(tx+24,ty-35)],(79,58,49))
    else: lamp(d,712,149,.85,t)
def wide(d,k,t,p):
    if k in RIVER:
        u=ramp(p,0,1);bx=487+(182*u if k=='crossing' else 18*SIN(t*.45));by=277+2*SIN(t*2)
        if k!='abandoned':boat(d,bx,by,1.18-.26*u if k=='crossing' else 1.12,t);actor(d,240,291,.93,t,p,'lan','wait');lamp(d,127,219,.76,t)
        for j in range(18):
            x=(j*79+(9+j%3)*t)%900-20;y=262+(j*17)%112;line(d,[(x,y),(x+14+7*SIN(t+j),y)],(126,143,126),1)
        return
    if k in ('will','ceremony','bargain','packing','handover','departure','chairs','chairdrag','voice','release','mirror','visitation'):
        if k in ('will','ceremony','bargain','packing'):
            who={'will':'elder','ceremony':'phuc','bargain':'phuc','packing':'mai'}[k]
            actor(d,378+12*ramp(p,.06,.5),371,1.27,t,p,who,'sign' if k in ('will','bargain') else 'pack')
            poly(d,[(369,276),(655,265),(691,275),(369,292)],(103,81,58));poly(d,[(369,292),(691,275),(687,289),(369,306)],ink)
            for x in (394,647):poly(d,[(x,301),(x+10,297),(x+11,372),(x+4,374)],ink)
            if k=='packing':
                d.rectangle((443,238,521,269),fill=(91,67,46),outline=ink,width=2);line(d,[(444,246),(519,245)],edge,2)
            else:poly(d,[(418,271),(487,268),(514,273),(439,280)],(185,154,103))
            if k=='ceremony':chair(d,243,365,.92,ink);chair(d,543,361,.9,ink)
            lamp(d,586,211,1,t)
        elif k in ('handover','mirror','visitation'):
            if k=='handover':
                a=actor(d,337+22*ramp(p,.07,.6),374,1.19,t,p,'mai','pass')
                b=actor(d,542-54*ramp(p,.05,.62),374,1.12,t,p,'lan','pass',-1)
                u=ramp(p,.34,.75);cx=b[0]+(a[0]-b[0])*u;cy=b[1]+(a[1]-b[1])*u;poly(d,[(cx-9,cy-4),(cx+12,cy-6),(cx+13,cy+2),(cx-7,cy+6)],(203,188,143))
            else:
                d.ellipse((460,101,620,310),fill=(84,66,52),outline=ink,width=4);d.ellipse((469,111,611,301),fill=(131,148,134))
                actor(d,544,292,.79,t,p,'ghost' if k=='visitation' else 'mai','wait',-1)
                if k=='mirror':actor(d,350+37*ramp(p,.09,.69),383,1.34,t,p,'mai','reach')
                else:
                    z=ramp(p,.44,.67);actor(d,660-221*z,391+129*z,1.28+1.65*z,t,p,'ghost','startle',-1)
        elif k=='departure':
            actor(d,568-285*ramp(p,0,1),373,1.18,t,p,'phuc','walk',-1);lamp(d,611,191,.85,t)
        elif k in ('chairs','chairdrag'):
            chair(d,327,362,1.40,ink);chair(d,530-(50*ramp(p,.40,.75) if k=='chairdrag' else 0),354+11*ramp(p,.4,.75),1.34,ink);lamp(d,429,180,.9,t)
        else:
            actor(d,448+(132*ramp(p,.2,.97) if k=='release' else -15*ramp(p,.15,.74)),371,1.29-.15*ramp(p,.3,.97) if k=='release' else 1.25,t,p,'ghost','walk' if k=='release' else 'pass');lamp(d,285,206,.85,t)
        return
    if k=='bury':
        actor(d,430,370,1.23,t,p,'lan','hide');bx=490;by=270+28*ramp(p,.22,.80);d.rectangle((bx-19,by-10,bx+26,by+12),fill=(89,55,39),outline=ink,width=2);d.ellipse((424,297,604,329),fill=(84,82,65));d.ellipse((437,302,594,322),fill=ink);return
    if k=='bell':
        a=.35*SIN(t*3.1)*math.exp(-.35*t);x=433+56*SIN(a);y=223
        line(d,[(432,100),(x,y-30)],ink,3);poly(d,[(x-5,y-33),(x+7,y-35),(x+9,y-19),(x+28,y+12),(x+24,y+18),(x-26,y+18),(x-30,y+13),(x-10,y-18)],(139,111,68));oval(d,x+SIN(t*4)*13,y+17,4,7,ink);return
    # Two wooden door leaves swing independently; a distant domestic silhouette passes the lamp.
    if k=='dawn':actor(d,402+85*ramp(p,.04,.94),349,1.03,t,p,'lan','walk')
    openness=(1-ramp(p,.22,.82)) if k=='shut' else (1 if k=='dawn' else ramp(p,.14,.89))
    x0,x1=321,566;mid=(x0+x1)/2
    for direction in [-1,1]:
        hinge=x0 if direction<0 else x1;free=mid+(hinge-mid)* (.82*openness)
        pts=[(hinge,168),(free,171+16*openness),(free,345-6*openness),(hinge,345)]
        poly(d,pts,(56,49,40) if direction<0 else (65,55,42))
        for j in range(1,5):
            q=hinge+(free-hinge)*j/5;line(d,[(q,174),(q,341)],(83,73,56),1)
        for yy in [192,322]:line(d,[(hinge,yy),(free,yy+4*openness)],ink,3)
    if k in ('doorway','thresholdloop'):actor(d,652-83*ramp(p,.16,.89),353,1.01,t,p,'elder','walk',-1)
    lamp(d,482,244,.73,t)
def frame(k,t,p):
    im=plate(k).copy();d=ImageDraw.Draw(im)
    if k in CLOSE:closeup(im,d,k,t,p)
    else:wide(d,k,t,p)
    # Scene-local rain in front of the building, ripples and frame-edge dust. No strobes.
    if k in {'threshold','thresholdloop','shut','abandoned','bell'}:
        for i in range(74):
            x=(i*137+12*t)%920-24; y=(i*i*7+(154+i%13*7)*t)%497-8
            line(d,[(x,y),(x-2,y+7)],(123,143,132),1)
        for i in range(9):
            u=(t*.72+i*.157)%1;x=60+i*88;y=376+(i%3)*15
            if u<.55:d.arc((x-u*23,y-u*4,x+u*23,y+u*4),0,169,fill=(137,149,128),width=1)
    # Slow editorial camera move, always secondary to an independently moving subject.
    # Frame the hand, not the whole desk; camera position follows the transfer.
    base=.19 if k in CLOSE else .14 if k in ('will','handover','voice','packing','bargain','mirror') else .065
    z=base+.038*ease(p);dx=int(W*z*(.51+.20*SIN(p*PI)));dy=int(H*z*.49)
    im=im.crop((dx,dy,W-(int(W*z)-dx),H-(int(H*z)-dy))).resize((W,H),Image.Resampling.BILINEAR)
    return im
def foley(recipe,lens,rate=24000):
    # Original procedural rain, river wash, paper and hardwood transients, never music.
    total=round(sum(lens)*rate);out=np.zeros((total,2),dtype='float32');start=0
    for k,sec in zip(recipe,lens):
        n=min(total-start,round(sec*rate));t=np.arange(n)/rate; rng=np.random.default_rng(h(k))
        pair=[]
        for channel in range(2):
            noise=rng.normal(size=n); wind=np.convolve(noise,np.ones(55)/55,'same')
            dry=np.diff(noise,prepend=0);r=.036 if k in EXT|RIVER else .015
            bed=wind*(.13+.045*np.sin(t*.71+channel*.23)) + r*dry*.42
            if k in RIVER:bed+=np.convolve(noise,np.ones(110)/110,'same')*(.10+.065*np.sin(t*1.71))
            triggers=([(.24,.39,'paper'),(.69,.26,'paper')] if k in CLOSE else [(.27,.31,'wood'),(.65,.24,'wood')])
            if k=='crossing':triggers=[(.18,.44,'water'),(.44,.38,'water'),(.74,.40,'water')]
            if k=='visitation':triggers=[(.47,.82,'wood'),(.53,.53,'paper')]
            if k=='bell':triggers=[(.31,.37,'bell')]
            for when,amp,typ in triggers:
                off=int(sec*rate*when);nn=min(n-off,round(rate*(1.25 if typ=='bell' else .79)));u=np.arange(nn)/rate
                if nn<=0:continue
                local=noise[off:off+nn]; attack=1-np.exp(-u*130)
                if typ=='paper':env=attack*np.exp(-u*6)*(1+.5*np.sin(56*u))**2; s=local*.19
                elif typ=='bell':env=attack*np.exp(-u*3);s=.44*np.sin(2*PI*617*u)+.23*np.sin(2*PI*1590*u)
                elif typ=='water':env=attack*np.exp(-u*6);s=np.convolve(local,np.ones(8)/8,'same')*.85
                else:env=attack*np.exp(-u*10);s=np.sin(2*PI*(86*u+15*(1-np.exp(-u*8))*.08))*.58+np.convolve(local,np.ones(8)/8,'same')*.50
                bed[off:off+nn]+=amp*s*env*(1 if channel==0 else .90)
            fade=np.minimum(1,t*12)*np.minimum(1,(sec-t)*12);pair.append(bed*fade)
        out[start:start+n,:]=np.stack(pair,axis=1);start+=n
    return np.clip(out,-.88,.88)
def make(fid,shots):
    recipe=BOARD[fid];lens=[s['seconds'] for s in shots];assert len(lens)==len(recipe)
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        f=Path(tmp)/'foley.wav';rate=24000;sound=foley(recipe,lens,rate)
        with wave.open(str(f),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes((sound*32767).astype('<i2').tobytes())
        target=OUT/(fid+'.webm'); partial=OUT/(fid+'.part.webm')
        args=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','pipe:0','-i',str(f),'-c:v','libvpx','-deadline','realtime','-cpu-used','6','-threads','2','-crf','11','-b:v','740k','-g',str(FPS*2),'-pix_fmt','yuv420p','-c:a','libopus','-b:a','64k','-shortest',str(partial)]
        enc=subprocess.Popen(args,stdin=subprocess.PIPE)
        try:
            n=0;end=0
            for k,sec in zip(recipe,lens):
                end+=sec;nextn=round(end*FPS)
                for j in range(nextn-n):enc.stdin.write(frame(k,j/FPS,j/max(1,nextn-n-1)).tobytes())
                n=nextn
            enc.stdin.close()
            if enc.wait():raise RuntimeError('ffmpeg failed')
            partial.replace(target);print(f'{fid}: {n} frames, {target.stat().st_size} bytes',flush=True)
        finally:
            if enc.poll() is None:enc.kill()
def main():
    ap=argparse.ArgumentParser();ap.add_argument('ids',nargs='*');ap.add_argument('--contact',type=Path);a=ap.parse_args()
    if a.contact:
        keys=sum(BOARD.values(),[]);sheet=Image.new('RGB',(250*5,161*math.ceil(len(keys)/5)),(25,24,21));d=ImageDraw.Draw(sheet)
        for i,k in enumerate(keys):
            fr=frame(k,2.5,.5).resize((244,137),Image.Resampling.LANCZOS);x,y=(i%5)*250,(i//5)*161;sheet.paste(fr,(x,y));d.text((x+4,y+138),k,fill=(234,220,191),font=font(12))
        sheet.save(a.contact);return
    films=json.loads(subprocess.check_output(['node','--experimental-strip-types','--input-type=module','-e',"import {films,epilogues} from './src/films.ts';console.log(JSON.stringify([...films,...Object.values(epilogues)]))"],cwd=ROOT,text=True))
    for f in films:
        if not a.ids or f['id'] in a.ids:make(f['id'],f['shots'])
if __name__=='__main__':main()
