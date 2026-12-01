"""Render the complete Green Light Funk master. Requires ffmpeg, Pillow and NumPy."""
import argparse
import json
import math
from functools import lru_cache
from pathlib import Path
import re
import subprocess

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont

from green_light_funk_fx import HERO_WORDS, back_fx, chorus_speakers, color_splits, echo_cast, edge_fx, impact_fx, instrumental_fill, signal_sequence, start_signal
from green_light_funk_sets import COLORS, branch_conveyor, broadcast_deck, burst, control_reels, dispatch_console, foreground, groove_record, key_stage, move_runway, scenery, stage_synth, team_network, timed_details, tunnel_bridge

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'scripts/assets/green-light-funk'
PUBLIC = ROOT / 'public/assets/green-light-funk'
MASTER = SOURCE / 'master.mp3'
W, H, FPS = 960, 720, 30
BEAT = 60 / 128
FONT = Path('/System/Library/Fonts/Supplemental')
# Scene boundaries follow the vocal pickup, the verse, the bass break and reprise.
CUTS = [
    (0, 'ident', 'title', 'GREEN LIGHT FUNK'),
    (3.56, 'tape-deck', 'portrait', 'FRONT-LINE'),
    (7.5, 'tunnel', 'dance', 'BASS'),
    (12.68, 'vinyl', 'trio', 'FRONT-LINE'),
    (15.9, 'keyboard', 'dance', 'MOVE'),
    (20.06, 'signals', 'portrait', 'GREEN LIGHT'),
    (23.5, 'tunnel', 'trio', 'MOVE'),
    (27.82, 'shop', 'portrait', 'SHIP IT'),
    (31.7, 'disco', 'dance', 'GROOVE'),
    (34.16, 'keyboard', 'portrait', 'KEYS'),
    (37.72, 'tape-deck', 'portrait', 'LIVE'),
    (41.46, 'merge', 'trio', 'MERGE'),
    (45.43, 'server', 'portrait', 'ONE TEAM'),
    (49.98, 'signals', 'trio', 'GREEN LIGHT'),
    (52.7, 'vinyl', 'portrait', 'MOVE'),
    (57.58, 'shop', 'portrait', 'SHIP IT'),
    (60.7, 'disco', 'dance', 'BASS'),
    (64.18, 'signals', 'portrait', 'GO!'),
    (68.6, 'speaker', 'trio', 'BASS UP'),
    (72.14, 'merge', 'portrait', 'MOVE'),
    (76, 'server', 'portrait', 'SHIP IT'),
    (79.5, 'keyboard', 'dance', 'GROOVE'),
    (83.34, 'tape-deck', 'trio', 'FRONT-LINE'),
    (85.6, 'disco', 'dance', 'GROOVE'),
    (89.7, 'ident', 'title', 'GREEN LIGHT FUNK'),
]
phrases = json.loads((SOURCE / 'phrases.json').read_text())
for phrase in phrases:
    if len(phrase)>2 and phrase[0][0]=='Front' and phrase[1][0]=='line,':
        phrase[:2]=[['Frontline,',phrase[0][1],phrase[1][2]]]
words = [word for phrase in phrases for word in phrase]
HEY_CALLS = next(phrase for phrase in phrases if phrase[0][0]=='Hey')
FIRST_CHORUS = next(phrase for phrase in phrases if phrase[0][1]==20.06)
START_CALLS = FIRST_CHORUS[:3]
BASS_CALLS = FIRST_CHORUS[3:]
TEAM_VERSE = next(phrase for phrase in phrases if phrase[0][1]==45.61)
TEAM_PAIRS = tuple(zip(TEAM_VERSE[::2],TEAM_VERSE[1::2]))
DISPATCH_VERSES = dict(zip((7,15,20),(
    (tuple(zip(phrase[:i:2],phrase[1:i:2])),phrase[i:])
    for phrase in phrases if phrase[0][0]=='Code' and phrase[1][0]=='it,'
    for i,word in enumerate(phrase) if word[0]=='find'
),strict=True))
callouts = [(word.lower().strip('!.,'),start) for word,start,_ in words
            if word.lower().strip('!.,') in HERO_WORDS]
indexed_callouts = tuple(reversed(tuple(enumerate(callouts))))
FINAL_GO_GROUPS = tuple(
    tuple((start,end) for word,start,end in phrase if word.lower().rstrip(',!')=='go')
    for phrase in phrases if phrase[0][1] in (64.18,68.6)
)
INSTRUMENTAL_FILLS = ((86.89, 88.30, 2),)
# Isolated accompaniment shows the two snare attacks on the breakdown.
CLAP_BEATS = (62.93, 63.39)
DROP_BEAT = 61.08
MOVE_CUE = (26.27, 26.92, 'M', 'VE')
GROOVE_CUE = (30.91, 33.82, 'GR', 'VE')
GROOVE_ACCENTS = (32.50, 32.72, 32.96, 33.18, 33.53, 33.76)
# Mid-band attacks in the master, arranged as alternating left and right taps.
KEY_ACCENTS = ((34.45,35.04,35.49,35.95,36.40,37.10),(34.80,35.26,35.72,36.17,36.65,37.57))
TUNNEL_ACCENTS = (10.36, 10.82, 11.28, 11.74, 12.20, 12.66)
LIVE_AT, HEAT_AT = 39.06, 40.92
ROLL_CUE = (44.73, 45.39, 'R', 'LL')
CONTROL_CUE = (48.47, 49.92, 'CONTR', 'L')
# Hand-picked sustained vowels, based on the isolated voice. The shorter
# recurrences of these words use their regular karaoke timing.
SUSTAINS = (
    MOVE_CUE,
    GROOVE_CUE,
    ROLL_CUE,
    CONTROL_CUE,
    (78.86, 83.16, 'GR', 'VE'),
)

VOWELS = {
    'frontline':'ao', 'front':'a', 'line':'a', 'frontie':'ae', 'green':'e',
    'light':'a', 'go':'o', 'bass':'e', 'up':'a', 'whoa':'o', 'make':'e',
    'the':'a', 'whole':'o', 'room':'o', 'move':'o', 'code':'o', 'it':'e',
    'ship':'e', 'find':'a', 'groove':'o', 'on':'a', 'keys':'e', 'paws':'o',
    'beat':'e', 'goes':'o', 'live':'a', 'feel':'e', 'heat':'e', 'merge':'a',
    'that':'a', 'branch':'a', 'let':'e', 'roll':'o', 'one':'a', 'team':'e',
    'pulse':'a', 'control':'ao', 'drop':'a', 'clap':'a', 'two':'o', 'times':'a',
}

@lru_cache(maxsize=32)
def face(size, mono=False):
    return ImageFont.truetype(str(FONT / ('Courier New Bold.ttf' if mono else 'Impact.ttf')), size)

def text(draw, xy, label, size, color, outline=None, stroke=0, anchor='mm', mono=False):
    draw.text(xy, label, font=face(size, mono), fill=color, anchor=anchor,
              stroke_width=stroke, stroke_fill=outline)

@lru_cache(maxsize=12)
def scanlines():
    im=Image.new('RGBA',(W,H))
    d=ImageDraw.Draw(im)
    for y in range(0,H,4): d.line((0,y,W,y),fill=(14,4,36,26))
    d.rectangle((6,6,W-7,H-7),outline=(32,8,50,165),width=10)
    return im

def place(frame, asset, center, top, height, angle=0, shadow=False):
    width=round(asset.width*height/asset.height)
    sprite=asset.resize((width,height),Image.Resampling.BILINEAR)
    if angle:
        sprite=sprite.rotate(angle,resample=Image.Resampling.BILINEAR,expand=True)
    x=round(center-sprite.width/2); y=round(top-(sprite.height-height)/2)
    if shadow:
        offset=Image.new('RGBA',sprite.size,'#210c42')
        offset.putalpha(sprite.getchannel('A').point(lambda a: round(a*.72)))
        frame.alpha_composite(offset,(x+11,y+10))
    frame.alpha_composite(sprite,(x,y))

def mouth_cel(base, x, y, shape, scale=1):
    if shape=='closed':
        return base
    width,height={'a':(53,38),'e':(57,22),'o':(33,38),'small':(38,16)}[shape]
    width*=scale; height*=scale
    layer=Image.new('RGBA',base.size)
    d=ImageDraw.Draw(layer)
    d.ellipse((x-width/2-2,y-height/2-2,x+width/2+2,y+height/2+2),fill='#27172c')
    d.ellipse((x-width/2,y-height/2,x+width/2,y+height/2),fill='#100713')
    d.ellipse((x-width*.30,y+height*.14,x+width*.30,y+height*.42),fill='#ad4566')
    if shape!='o':
        d.rounded_rectangle((x-width*.32,y-height*.37,x+width*.32,y-height*.19),radius=3,fill='#e8caaf')
    return Image.alpha_composite(base,layer)


def load_lead():
    lead=Image.open(SOURCE/'lead.png').convert('RGBA')
    return {shape: mouth_cel(lead,546,615,shape) for shape in ('closed','a','e','o','small')}


class Dancer:
    def __init__(self, costume, mouth):
        source=Image.open(SOURCE/f'dancer-{costume}.png').convert('RGBA')
        joints=json.loads((SOURCE/f'{costume}-rig.json').read_text())
        self.layers={}
        self.costume=costume
        masks={}
        for name,(polygon,_) in joints.items():
            mask=Image.new('L',source.size)
            ImageDraw.Draw(mask).polygon([tuple(point) for point in polygon],fill=255)
            masks[name]=mask
        paw_mask=ImageChops.lighter(masks['left paw'],masks['right paw'])
        for name,(_,pivot) in joints.items():
            mask=masks[name]
            if name.endswith('leg'):
                mask=ImageChops.subtract(mask,paw_mask)
            art=source.copy()
            art.putalpha(ImageChops.multiply(source.getchannel('A'),mask))
            bounds=art.getbbox()
            variants={'closed':art}
            if name=='head':
                variants.update({p:mouth_cel(art,*mouth,p,scale=.65) for p in ('a','e','o','small')})
            self.layers[name]=(pivot,bounds,{k:v.crop(bounds) for k,v in variants.items()})
        self.cache={}

    def draw_part(self, frame, name, center, top, scale, angle, dx=0, dy=0, shape='closed'):
        pivot,bounds,variants=self.layers[name]
        angle=round(angle)
        key=(name,round(scale,4),angle,shape)
        if key not in self.cache:
            sprite=variants[shape]
            px,py=pivot[0]-bounds[0],pivot[1]-bounds[1]
            # Pad equally around the joint so rotation leaves the joint anchored.
            rx=max(px,sprite.width-px); ry=max(py,sprite.height-py)
            canvas=Image.new('RGBA',(rx*2,ry*2))
            canvas.paste(sprite,(rx-px,ry-py))
            canvas=canvas.resize((round(canvas.width*scale),round(canvas.height*scale)),Image.Resampling.BILINEAR)
            if angle:
                canvas=canvas.rotate(angle,resample=Image.Resampling.BILINEAR,expand=True)
            self.cache[key]=canvas
        canvas=self.cache[key]
        x=center+(pivot[0]-512)*scale+dx
        y=top+pivot[1]*scale+dy
        frame.alpha_composite(canvas,(round(x-canvas.width/2),round(y-canvas.height/2)))

    def perform(self,frame,x,floor,height,phase,shape='closed',step='bounce',accent=0,clap=0,drop=0,kick=0):
        scale=height/1536
        top=floor-height
        sway=math.sin(phase)
        back=math.cos(phase)
        chest=sway*(30 if step=='slide' else 17)*scale
        dip=((1-abs(sway))*(33 if step=='bounce' else 17)+112*drop)*scale
        hop=(max(0,math.sin(phase*2))*(28 if step=='jump' else 0)+100*kick)*scale
        top-=hop
        for side,sign in [('left',-1),('right',1)]:
            lift=max(0,sign*back)*(40 if step in ("slide","jump") else 24)*scale
            self.draw_part(frame,side+' shoe',x,top,scale,sign*4*back,dy=-lift)
            self.draw_part(frame,side+' leg',x,top,scale,sign*1.1*sway,dx=chest*.20,dy=-lift*.56)
        front_arms=clap>.08
        if front_arms:
            self.draw_part(frame,'torso',x,top,scale,-2*sway,dx=chest,dy=dip)
        for side,sign in [('left',-1),('right',1)]:
            if step=='jab':
                angle=sign*(6+28*max(0,sway*sign))+8*back
            elif step=='slide':
                angle=sign*5+19*sway
            elif step=='jump':
                angle=sign*(10+20*max(0,back))+sway*10
            else:
                angle=sway*10+sign*(9+19*back)
            angle+=sign*(5*accent+36*kick)
            if clap:
                angle=angle*(1-clap)-sign*56*clap
            joint=self.layers[side+' sleeve'][0]
            wrist=self.layers[side+' paw'][0]
            r=math.radians(angle)
            vx=wrist[0]-joint[0]; vy=wrist[1]-joint[1]
            dx=(math.cos(r)*vx+math.sin(r)*vy-vx)*scale
            dy=(-math.sin(r)*vx+math.cos(r)*vy-vy)*scale
            paw_angle=angle+sign*sway*12*(1-clap)
            if front_arms:
                self.draw_part(frame,side+' sleeve',x,top,scale,angle,dx=chest,dy=dip)
                self.draw_part(frame,side+' paw',x,top,scale,paw_angle,dx=chest+dx,dy=dip+dy)
            else:
                self.draw_part(frame,side+' paw',x,top,scale,paw_angle,dx=chest+dx,dy=dip+dy)
                self.draw_part(frame,side+' sleeve',x,top,scale,angle,dx=chest,dy=dip)
        if not front_arms:
            self.draw_part(frame,'torso',x,top,scale,-2*sway,dx=chest,dy=dip)
        self.draw_part(frame,'head',x,top,scale,6*sway,dx=chest*1.22,dy=dip,shape=shape)

    def play_keys(self,frame,t,shape):
        scale=.55
        x=480+8*math.sin(t*7)
        y=17
        strikes=[max(((1-(t-hit)/.19)**2 for hit in hand if hit<=t<hit+.19),default=0)
                 for hand in KEY_ACCENTS]
        wrists=[]
        for side,sign,strength in zip(('left','right'),(-1,1),strikes):
            angle=sign*(7-23*strength)
            sleeve=side+' sleeve'
            paw=side+' paw'
            shoulder=self.layers[sleeve][0]
            wrist=self.layers[paw][0]
            vx,vy=(wrist[i]-shoulder[i] for i in (0,1))
            angle=round(angle)
            r=math.radians(angle)
            dx=(math.cos(r)*vx+math.sin(r)*vy-vx)*scale
            dy=(-math.sin(r)*vx+math.cos(r)*vy-vy)*scale
            self.draw_part(frame,sleeve,x,y,scale,angle)
            wrists.append((paw,angle,dx,dy,x+(wrist[0]-512)*scale+dx,strength))
        self.draw_part(frame,'torso',x,y,scale,0)
        self.draw_part(frame,'head',x,y,scale,5*(strikes[1]-strikes[0]),shape=shape)
        stage_synth(frame,[(finger,strength) for _,_,_,_,finger,strength in wrists])
        for paw,angle,dx,dy,_,_ in wrists:
            self.draw_part(frame,paw,x,y,scale,angle,dx=dx,dy=dy)


def vocal_levels(path, frames):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','12000','-f','f32le','-'])
    samples=np.frombuffer(raw,dtype='<f4')
    levels=[]
    for frame in range(frames):
        start=max(0,400*frame-90); stop=400*frame+460
        levels.append(float(np.sqrt(np.mean(np.square(samples[start:stop])))))
    return levels

def lips(t, levels):
    active=next(((w,a,b) for w,a,b in words if a-.045<=t<b+.025),None)
    level=levels[min(len(levels)-1,round(t*FPS))]
    if level<.019: return 'closed'
    if any(start<=t<end for start,end,_,_ in SUSTAINS):
        return 'o' if level>=.037 else 'small'
    if active is None: return 'closed'
    w,a,b=active
    w=re.sub('[^a-z]','',w.lower())
    fraction=max(0,min(.999,(t-a)/max(.06,b-a)))
    # Labial attacks and closures read strongly even in a small cel.
    if (w.startswith(('b','m','p')) and fraction<.15) or (w.endswith(('m','p')) and fraction>.80):
        return 'closed'
    if level<.041: return 'small'
    shapes=VOWELS.get(w,'a')
    return shapes[int(fraction*len(shapes))]

LYRIC_ACCENTS = {
    'GO': '#cfff31', 'HEY': '#ff79c7', 'BASS': '#65eafa', 'DROP': '#ff54c8', 'CLAP': '#ffe878',
    'MERGE': '#aeff85', 'SHIP': '#ffc886', 'MOVE': '#7fffee', 'CODE': '#ff95e3',
    'FRONT-LINE': '#bfff4f', 'PULSE': '#76ecfc', 'LIVE': '#7effde', 'HEAT': '#ff915c',
    'GREEN': '#aefe4b', 'LIGHT': '#70fce9',
}


def lyric_overlay(frame, phrase, t, accent, ink, kind, attack, vocal, under_instrument=False):
    d=ImageDraw.Draw(frame)
    split=next((i for i in range(3,len(phrase)-2) if phrase[i-1][0].endswith(',')),len(phrase)//2)
    rows=[phrase] if len(phrase)<=5 else [phrase[:split],phrase[split:]]
    active_index=0
    for row_i,row in enumerate(rows):
        if not row or t<row[0][1]-.06:
            continue
        labels=[w.upper().replace('FRONTLINE','FRONT-LINE') for w,_,_ in row]
        single=len(phrase)==1
        size=140 if single else 76 if len(rows)==1 else 64
        if under_instrument:
            size=min(size,52)
        spacing=25 if len(row)<=4 else 20
        while sum(face(size).getlength(w)+spacing for w in labels)>W-116:
            size-=1
        widths=[face(size).getlength(w)+spacing for w in labels]
        x=(W-sum(widths))/2
        y=600 if single else 618 if len(rows)==1 else 551+row_i*74
        if under_instrument:
            y=613+row_i*63
        if kind in ('tape-deck','server'):
            d.polygon([(x-26,y-28),(W-x+28,y-36),(W-x+11,y+34),(x-34,y+33)],
                      fill='#101626',outline='#e2dce8',width=2)
        revealed=[]
        for (_,start,stop),label,width in zip(row,labels,widths):
            if t>=start-.06:
                key=label.rstrip('!,.')
                revealed.append((x+width/2,label,key,start,stop,active_index,width))
            x+=width
            active_index+=1
        live=next((word for word in reversed(revealed) if t < word[4]+.06),None)
        for word in revealed:
            if word is live:
                continue
            center,label,*_=word
            text(d,(center+4,y+6),label,size,ink,'#190928',6)
            text(d,(center,y),label,size,'#f5e8d4','#190928',4)
        if live is None:
            continue
        x,label,key,start,stop,word_index,width=live
        age=max(0,t-start)
        power=max(0,1-age/.26)**2
        lift=(1-min(1,age/.14))*17 if t>=start else min(39,(start-t)*630)
        if row_i>0:
            lift=min(10,lift)
        emphasis=1 if key in LYRIC_ACCENTS else .48
        y-=lift+emphasis*4*attack
        bounce=emphasis*(14*power+8*attack+5*vocal)
        punch_size=round(size+bounce)
        color=LYRIC_ACCENTS.get(key,('#c8ff23','#ff74d2','#75fcff','#fff680')[word_index%4])
        cap_y=y+size*.47
        if emphasis==1:
            edge=min(width*.46,205)
            d.polygon([(x-edge,cap_y-6),(x+edge+11,cap_y-12),
                       (x+edge-3,cap_y+4),(x-edge+12,cap_y+12)],fill=color)
            for sign in (-1,1):
                reach=(8+22*power+12*attack)*sign
                d.line((x+sign*edge,y-12,x+sign*edge+reach,y-25),
                       fill=color,width=3)
        else:
            d.line((x-width*.34,cap_y,x+width*.34,cap_y-4),fill=accent,width=4)
        depth=3+round(8*power+attack*4)
        text(d,(x+depth,y+depth),label,punch_size,'#4e2265','#190928',8)
        text(d,(x,y),label,punch_size,color,'#190928',5)


def dispatch_lyric(frame, t, pairs, attack):
    active=next(((i,pair) for i,pair in reversed(tuple(enumerate(pairs)))
                 if pair[0][1]<=t<pair[1][2]+.16),None)
    if not active:
        return
    index,((word,onset,_),(_,confirm,_))=active
    d=ImageDraw.Draw(frame)
    is_code=word.lower()=='code'
    tone='#79ffc8' if is_code else '#ffb452'
    contrast='#d8ff47' if is_code else '#ff84d6'
    direction=1 if index%2==0 else -1
    snap=max(0,1-(t-onset)/.17)**2
    sealed=t>=confirm
    slam=max(0,1-(t-confirm)/.18)**2 if sealed else 0
    x=480-direction*102*snap
    y=594-24*snap+13*slam
    panel=[(x-313,y-53),(x+270,y-67),(x+319,y+49),(x-287,y+59)]
    d.polygon([(px+11,py+12) for px,py in panel],fill='#251034')
    d.polygon(panel,fill='#49345d',outline=tone,width=6)
    for i in range(3):
        size=12+26*max(snap,slam)
        cx=x+direction*(341+i*33)
        cy=y-31+i*30
        d.polygon([(cx-size,cy+13),(cx,cy-13),(cx+size,cy-13),(cx,cy+13)],fill=contrast)
    text(d,(x-77,y-3),word.upper(),round(103+16*snap+7*attack),tone,'#221435',5)
    if sealed:
        d.polygon([(x+78,y-50),(x+248,y-45),(x+236,y+44),(x+67,y+38)],fill=contrast,outline='#231232',width=4)
        text(d,(x+157,y-3),'IT',round(77+22*slam),'#342144','#f8eaca',2)


def stretched_lyric(frame, span, t, bass, attack, accent):
    start,end,head,tail=span
    age=t-start
    progress=age/(end-start)
    d=ImageDraw.Draw(frame)
    y=599+round(8*math.sin(age*12)-9*attack)
    size=round(89+10*bass+6*attack)
    letter=face(size).getlength('O')*.89
    head_width=face(size).getlength(head)
    tail_width=face(size).getlength(tail)
    # Reveal more O's until they run off the edge, then keep the ribbon moving.
    width=letter*(2+progress*max(9,(end-start)*16))
    left=max(33,(W-head_width-width-tail_width)/2)
    finish=left+head_width+width
    d.polygon([(left-17,y-49),(min(W+40,finish+tail_width+15),y-44),
               (min(W+38,finish+tail_width+27),y+46),(left-21,y+53)],fill='#231132')
    d.line((left,y+51,min(W,finish+tail_width+12),y+51),fill=accent,width=4)
    text(d,(left,y),head,size,'#fff0c8','#231132',4,'lm')
    first_o=left+head_width
    last_visible=min(W+24,finish)
    scroll=max(0,finish-W)*.56
    offset=scroll%letter
    first_hidden=int(scroll/letter)
    palette=('#aefe42','#71f4ec','#ff81d0','#ffe678')
    for i in range(math.ceil((last_visible-first_o)/letter)+2):
        x=first_o+i*letter-offset
        if i==0:
            x=first_o
        if x+letter*.8>finish or (i==1 and x-first_o<letter*.57):
            continue
        bounce=round(math.sin(age*18-i*.57)*7)
        text(d,(x,y+bounce),'O',size,palette[(i+first_hidden)%4],'#27133b',4,'lm')
    if finish+tail_width*.3<W:
        text(d,(finish,y),tail,size,'#fff0c8','#231132',4,'lm')


def move_lyric(frame, progress, attack):
    d=ImageDraw.Draw(frame)
    ink='#230f42'
    colors=('#bfff39','#ff8adc','#82fbf9','#ffdd79')
    y=591
    d.polygon([(43,y-26),(914,y-74),(877,y+60),(66,y+71)],fill=ink,outline='#82fbf9',width=5)
    d.polygon([(61,y+37),(902,y+11),(881,y+46),(64,y+65)],fill='#593074')
    text(d,(109,y+12),'M',111,'#fff0c8',ink,6)
    stream=progress*1210
    spacing=79
    ending=progress>.79
    for i in range(int(stream//spacing)+1):
        x=187+stream-i*spacing
        if x>(760 if ending else 876):
            continue
        lift=math.sin((x-180)/91-progress*9)
        height=round(89+20*lift+11*attack)
        yy=y-11-34*lift
        shade=colors[i%4]
        d.line((x-28,yy+40,x+6,yy+19),fill=shade,width=5)
        text(d,(x-8,yy+8),'O',height,'#593074',ink,6)
        text(d,(x,yy),'O',height,shade,ink,4)
    if ending:
        pop=1-(progress-.79)/.21
        yy=y-11-39*pop
        burst(d,837,yy,74+24*pop,'#ffbaff',ink,pop*.8)
        text(d,(839,yy),'VE',round(72+21*pop),ink,'#fff5b4',3)


def vinyl_lyric(frame, progress, strike):
    d=ImageDraw.Draw(frame)
    ink='#281636'
    colors=('#5cfceb','#ff68c8','#fbe574','#c9fc46')
    d.arc((-45,435,1005,784),183,354,fill='#503766',width=37)
    d.arc((-45,454,1005,797),181,354,fill=colors[0],width=5)
    d.arc((-45,469,1005,810),181,353,fill=colors[1],width=4)
    d.arc((-45,487,1005,836),181,353,fill=colors[2],width=4)
    text(d,(107,609),'GR',105,'#fff0c8',ink,7)
    stream=progress*2880
    spacing=65
    ending=progress>.88
    limit=816 if ending else 916
    for i in range(math.floor(stream/spacing)+1):
        travel=stream-i*spacing
        x=223+travel
        if x>limit:
            continue
        angle=(x-495)/420
        y=556+56*angle**2+14*math.sin(progress*22-angle*4)
        size=round(89-21*abs(angle)+18*strike)
        color=colors[i%4]
        d.line((x,y+size*.34,x-24,y+size*.63),fill=color,width=3)
        text(d,(x+6,y+7),'O',size,'#6a336e',ink,7)
        text(d,(x,y),'O',size,color,ink,5)
    if ending:
        y=596-18*strike
        d.polygon([(823,y-47),(927,y-63),(945,y+31),(819,y+38)],fill=colors[2],outline=ink,width=5)
        text(d,(883,y-4),'VE',round(78+18*strike),ink,'#fff0c8',3)


def hey_callouts(frame, t):
    d=ImageDraw.Draw(frame)
    colors=('#fa78d2','#81efff','#fce57b','#cbff5c')
    ink='#281636'
    for i,(_,onset,end) in enumerate(HEY_CALLS):
        if t<onset:
            break
        age=t-onset
        pop=max(0,1-age/.26)**2
        x=145+i*222
        y=600-22*(i%2)-38*pop
        size=69+44*pop
        tone=colors[i]
        if i%2:
            d.polygon([(x-size-20,y-43),(x+size-4,y-56),(x+size+20,y+38),
                       (x-size+4,y+50)],fill=tone,outline=ink,width=5)
        else:
            burst(d,x,y,size+23,tone,ink,pop*.8)
        if age<.30:
            for ray in range(5):
                a=ray*math.tau/5+.3*i
                dx,dy=math.cos(a),math.sin(a)
                reach=93+age*164
                d.line((x+dx*reach,y+dy*reach,x+dx*(reach+14),y+dy*(reach+14)),fill=tone,width=4)
        text(d,(x,y),'HEY',round(69+27*pop),ink,'#fff3c5' if t<end else tone,3)


def bass_chorus_lyric(frame, t, bass, attack):
    d=ImageDraw.Draw(frame)
    ink='#261539'
    (_,bass_at,_),(_,up_at,_),(_,whoa_at,_)=BASS_CALLS
    if t>=whoa_at:
        launch=max(0,1-(t-whoa_at)/.35)
        y=603-31*launch
        d.polygon([(76,y-36),(845,y-89),(892,y+44),(96,y+58)],fill='#fd8aca',outline=ink,width=7)
        for i in range(5):
            x=124+i*169
            d.line((x,y+53,x-36,y+73),fill='#ffd864',width=5)
        text(d,(482,y+6),'WHOA!',round(123+33*launch),ink,'#fff5b7',5)
        return
    slam=max(0,1-(t-bass_at)/.24)**2
    y=600-13*bass-21*slam
    d.polygon([(110,y-50),(685,y-86),(711,y+54),(132,y+64)],fill='#251b46',outline='#72fde8',width=6)
    size=round(132+20*bass+18*max(attack,slam))
    text(d,(395+9*bass,y+10),'BASS',size,'#a5549e',ink,9)
    text(d,(395,y),'BASS',size,'#83fff4',ink,6)
    if t>=up_at:
        lift=min(1,(t-up_at)/.27)
        x=765
        y=636-153*(1-(1-lift)**2)
        d.polygon([(x-73,y-16),(x,y-114),(x+73,y-16),(x+51,y-16),
                   (x+51,y+59),(x-51,y+59),(x-51,y-16)],fill='#e8fd54',outline=ink,width=6)
        text(d,(x,y+7),'UP!',83,ink,'#fff6b8',3)


def rolling_lyric(frame, progress, bass):
    d=ImageDraw.Draw(frame)
    ink='#281338'
    colors=('#ccff4b','#8cf9f1','#ff79bb','#fff0a0')
    rail=[(40,558),(895,577),(922,669),(28,647)]
    d.polygon([(x+7,y+9) for x,y in rail],fill='#1a1933')
    d.polygon(rail,fill='#332143',outline=colors[0],width=5)
    for i in range(-1,15):
        x=45+i*66+(progress*972)%66
        if 52<x<891:
            y=643+(x-40)*.025
            d.line((x,y,x+18,y-12),fill='#91708f',width=4)
    text(d,(101,599),'R',103,'#fff0cb',ink,5)
    spacing=72
    stream=progress*1190
    final=progress>.86
    for i in range(int(stream//spacing)+1):
        travel=stream-i*spacing
        x=153+travel
        if x>(783 if final else 878):
            continue
        y=600+travel*.025+math.sin(travel/45)*7
        r=min(32,22+10*travel/spacing)+3*bass
        tint=colors[i%4]
        d.ellipse((x-r-3,y-r,x+r+3,y+r+8),fill=ink,outline=tint,width=3)
        phase=travel/32
        for marker in range(6):
            angle=phase+marker*math.tau/6
            dx,dy=math.cos(angle),math.sin(angle)
            d.line((x+dx*(r-5),y+dy*(r-5),x+dx*(r+2),y+dy*(r+2)),fill=tint,width=3)
        text(d,(x,y),'O',round(r*2.08),tint,ink,2)
    if final:
        text(d,(851,621),'LL',89,'#fff0cb',ink,4)


def team_lyric(frame, t, phase):
    d=ImageDraw.Draw(frame)
    ink='#241637'
    tone=('#c6ff5e','#81fef3','#ffa4da')[phase]
    (_,onset,_),(word,answer,_)=TEAM_PAIRS[phase]
    age=t-onset
    push=max(0,1-age/.22)**2
    x=249+41*push
    y=594-23*push
    d.polygon([(x-158,y-50),(x+535,y-67),(x+570,y+52),(x-136,y+66)],fill='#3a2951',outline=tone,width=5)
    for i in range(5):
        sx=x-135+i*31
        d.line((sx,y+40,sx+16,y+57),fill=tone,width=4)
    d.rounded_rectangle((x-126,y-51,x+85,y+47),radius=18,fill=tone,outline=ink,width=6)
    text(d,(x-21,y-2),'ONE',round(78+18*push),ink,'#fff5cd',2)
    if t<answer:
        return
    impact=max(0,1-(t-answer)/.28)**2
    x+=317
    for side in (-1,1):
        edge=x+side*(170+42*impact)
        d.polygon([(edge,y-8),(edge+side*(27+21*impact),y-23),
                   (edge+side*22,y+3)],fill=tone)
    text(d,(x+8,y+8),word.rstrip(',').upper(),round(88+19*impact),'#593061',ink,8)
    text(d,(x,y),word.rstrip(',').upper(),round(88+19*impact),tone,ink,5)


def control_lyric(frame, progress, vocal):
    d=ImageDraw.Draw(frame)
    ink='#201533'
    colors=('#5cfbe4','#f675d7','#d1fb45','#ffe18e')
    release=max(0,(progress-.86)/.14)
    amplitude=(13+23*progress+9*vocal)*(1-release)

    def cable_y(x):
        u=(x-38)/884
        return 602+math.sin(math.pi*u)*math.sin(u*math.tau*1.6-progress*22)*amplitude

    path=[(x,cable_y(x)) for x in range(38,923,8)]
    d.line([(x,y+8) for x,y in path],fill='#151229',width=32,joint='curve')
    d.line(path,fill=ink,width=45,joint='curve')
    d.line(path,fill=colors[0],width=9,joint='curve')
    d.line([(x,y-8) for x,y in path],fill=colors[1],width=4,joint='curve')
    for x in (38,922):
        d.rounded_rectangle((x-14,572,x+14,632),radius=6,fill='#a38dc3',outline=ink,width=4)
        d.rectangle((x-8,585,x+8,616),fill=colors[2])
    text(d,(197,cable_y(197)-3),'CONTR',90,'#fff0cc',ink,6)
    spacing=59
    stream=progress*1290
    limit=848 if release else 894
    for i in range(math.floor(stream/spacing)+1):
        travel=stream-i*spacing
        x=358+travel
        if x>limit:
            continue
        y=cable_y(x)
        shade=colors[i%4]
        size=round(76+10*math.sin(travel/63)+7*vocal)
        text(d,(x+4,y+6),'O',size,'#60325e',ink,6)
        text(d,(x,y),'O',size,shade,ink,4)
    if release:
        x=878
        text(d,(x,602-18*math.sin(release*math.pi)),'L',92,'#fff0cc',ink,6)
        for i in range(5):
            angle=i*math.tau/5
            reach=45+38*release
            dx,dy=math.cos(angle),math.sin(angle)
            d.line((x+dx*reach,602+dy*reach,x+dx*(reach+14),602+dy*(reach+14)),
                   fill=colors[i%4],width=4)


def bass_levels(path, frames):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-af',
                                 'highpass=f=35,lowpass=f=135','-ac','1','-ar','3000','-f','f32le','-'])
    samples=np.frombuffer(raw,dtype='<f4')
    rms=np.array([np.sqrt(np.mean(np.square(samples[max(0,i*100-40):i*100+100])))
                  for i in range(frames)])
    floor,peak=np.percentile(rms,[25,95])
    bass = np.clip((rms-floor)/max(peak-floor,.01),0,1)
    # The first chorus has a quieter low end than the later drop.
    start,end=round(BASS_CALLS[0][1]*FPS),round(BASS_CALLS[-1][2]*FPS)
    chorus_floor,chorus_peak=np.percentile(rms[start:end],[10,95])
    chorus_bass=np.clip((rms-chorus_floor)/max(chorus_peak-chorus_floor,.001),0,1)
    # Detect the rising edge against the preceding 100 ms of bass.
    padded = np.pad(rms,(3,0),mode='edge')
    past = np.minimum.reduce([padded[i:i+frames] for i in range(3)])
    rise = np.maximum(0,rms-past)
    reference = max(.01,float(np.percentile(rise,90)))
    peaks = np.clip((rise/reference-.32)/.96,0,1)
    attack = np.zeros(frames)
    for i,power in enumerate(peaks):
        if i and power < peaks[i-1]:
            continue
        attack[i:i+6] = np.maximum(attack[i:i+6],power*np.array([1,.72,.48,.30,.15,.06])[:frames-i])
    return np.column_stack((bass,attack,chorus_bass))


def beat_color(set_art, index, rhythm, bass, attack):
    bar_beat=int(rhythm)
    phase=rhythm-bar_beat
    emphasis=(1-phase)**1.35
    red,green,blue=set_art.split()
    hues=((green,blue,red),(blue,red,green),(red,blue,green),(blue,green,red))
    recolored=Image.merge('RGB',hues[(bar_beat//2+index)%len(hues)])
    finale=index in (13,16,17,18,19,21,22)
    amount=(.54 if finale else .38)*emphasis+(.26 if finale else .18)*bass
    return Image.blend(set_art,recolored,min(.82,amount+.28*attack))


IDENT_PERIOD = 8 * BEAT
# Filtered kick and percussion attacks on the two sides of the title sequence.
IDENT_IN = (.33, .68, 1.14, 1.60, 2.28, 2.74, 3.20)
IDENT_OUT = (89.71, 89.94, 90.28, 90.51, 90.76)


def loop_ident(t, poses, dancers, hits=IDENT_IN):
    # Evaluate the same motion on both sides of the wrap, including the frame at zero.
    turn = math.tau * (t % IDENT_PERIOD) / IDENT_PERIOD
    swing = math.sin(turn)
    music_phase = 8 * turn
    pulse = (1 + math.cos(music_phase)) / 2
    impacts = [(i, t-hit) for i, hit in enumerate(hits) if 0 <= t-hit < .24]
    strike = max(((1-age/.24)**2 for _, age in impacts), default=0)
    set_art = Image.new('RGB',(W,H),'#e62788')
    d = ImageDraw.Draw(set_art)
    for i in range(-4,10):
        x=i*150+44*swing
        d.polygon([(x,0),(x+57,0),(x+441,H),(x+365,H)],fill='#4b1265')
    colors = ('#fdf299', '#caff35', '#88fcff', '#fc9ace')
    for i in range(6):
        x = (W * i / 6 + W * turn / math.tau) % W
        y = 93 + 35 * math.sin(turn * 2 + i)
        for offset in (-W, 0, W):
            burst(d, x + offset, y, 35 + 17 * pulse, colors[i % 4], '#331649', turn + i)
    for i in range(9):
        x = 70 + 102 * i
        height = 28 + 40 * abs(math.sin(turn * 4 + i * .79))
        d.rectangle((x, 686-height, x+67, 686), fill=colors[i % 4], outline='#331649', width=4)
    for side in (-1, 1):
        for i in range(7):
            y = 172 + i*47 + 13*math.sin(turn*2-i*.6)
            x = W/2 + side*(448 - 12*math.cos(turn+i*.3))
            reach = 33 + 85*strike
            profile = [(x+side*55,y-24), (x,y-24), (x-side*reach,y),
                       (x,y+24), (x+side*55,y+24)]
            d.polygon(profile, fill=colors[(i+int(strike*3)) % 4], outline='#331649', width=4)
            d.line((x-side*6,y-16,x-side*(reach-12),y),fill='#fff5ca',width=3)
    for index, age in impacts:
        side = -1 if index % 2 else 1
        travel = age/.24
        for i in range(4):
            x = W/2 + side*(142 + travel*350 + i*43)
            y = 126 + i*86 + math.sin(turn+i)*26
            burst(d,x,y,23+(1-travel)*42,colors[(index+i)%4],'#331649',turn+i)
    layer = Image.new('RGBA',(W,H))
    dancers[0].perform(layer,175+31*swing,629,412+round(27*strike),turn*4,'closed','jab',pulse)
    dancers[1].perform(layer,790-30*swing,608,390+round(22*strike),turn*4+math.pi,'closed','slide',pulse)
    place(layer,poses['closed'],480+32*swing,40-27*pulse-28*strike,745+round(49*strike),-4*swing,True)
    d = ImageDraw.Draw(layer)
    title_y = 572 + 35 * math.sin(turn+.8) - pulse*13 - 21*strike
    color = (round(218+31*swing),round(210+40*pulse),round(147+37*math.cos(turn*2)))
    size = 86 + round(14*strike)
    if impacts:
        tint = colors[impacts[-1][0]%4]
        text(d,(480-41*swing+4*strike,title_y+13),'GREEN LIGHT FUNK',size,tint,'#36103c',3)
    text(d,(480-41*swing,title_y+7),'GREEN LIGHT FUNK',size,'#36103c','#36103c',8)
    text(d,(480-41*swing,title_y),'GREEN LIGHT FUNK',size,color,'#36103c',5)
    text(d,(480-28*swing,title_y+62),'F R O N T - L I N E',23,'#fff2c7','#331649',3,mono=True)
    set_art.paste(layer,(0,0),layer)
    set_art.paste(scanlines(),(0,0),scanlines())
    return set_art


def breakdown_pose(t):
    drop_age=t-DROP_BEAT
    drop=max(0,1-abs(drop_age)/(.12 if drop_age<0 else .30))**1.5
    ages=[t-hit for hit in CLAP_BEATS]
    clap=max(max(0,1-abs(age)/(.16 if age<0 else .19))**1.6 for age in ages)
    sparks=[age/.26 for age in ages if 0<=age<.26]
    return drop,clap,sparks


def clap_sparks(frame, centers, sparks):
    d=ImageDraw.Draw(frame)
    for x,y in centers:
        for progress in sparks:
            radius=12+progress*101
            color=('#fff1aa','#95ffe0','#f723ae')[min(2,int(progress*3))]
            d.ellipse((x-radius,y-radius,x+radius,y+radius),outline=color,
                      width=max(1,round(10*(1-progress))))
            for ray in range(7):
                angle=ray*math.tau/7+.22
                start=radius+7
                end=start+27*(1-progress)
                d.line((x+start*math.cos(angle),y+start*math.sin(angle),
                        x+end*math.cos(angle),y+end*math.sin(angle)),
                       fill=color,width=max(1,round(5*(1-progress))))


def frame_at(t, poses, dancers, levels, beats, duration):
    index=next(i for i in range(len(CUTS)-1,-1,-1) if CUTS[i][0]<=t)
    started,kind,mode,label=CUTS[index]
    if mode=='title':
        if index==0:
            return loop_ident(t,poses,dancers)
        return loop_ident(t-duration,poses,dancers,tuple(hit-duration for hit in IDENT_OUT))
    rhythm=t/BEAT
    swing=math.sin(math.pi*rhythm)
    pulse=(1+math.cos(math.tau*rhythm))/2
    release_dance=index==17 and sum(t>=onset for onset,_ in FINAL_GO_GROUPS[0])>=2
    frame_index=min(len(beats)-1,round(t*FPS))
    bass,attack,chorus_bass=(float(value) for value in beats[frame_index])
    vocal=min(1,levels[min(len(levels)-1,frame_index)]/.14)
    set_art=scenery(kind,rhythm,bass,text)
    timed_details(set_art,index,t-started,rhythm,bass,text,release_dance)
    set_art=beat_color(set_art,index,rhythm,bass,attack)
    back_fx(set_art,kind,rhythm,bass)
    tunnel_live=index==2 and t>=TUNNEL_ACCENTS[0]
    tunnel_strike=0
    if tunnel_live:
        step=sum(hit<=t for hit in TUNNEL_ACCENTS)-1
        elapsed=t-TUNNEL_ACCENTS[step]
        tunnel_strike=max(0,1-elapsed/.24)**2
        tunnel_bridge(set_art,t-TUNNEL_ACCENTS[0],step,tunnel_strike)
    bass_chorus=index==5 and t>=BASS_CALLS[0][1]
    if index==5:
        if bass_chorus:
            chorus_speakers(set_art,t-BASS_CALLS[0][1],chorus_bass,attack)
        else:
            start_signal(set_art,t,START_CALLS)
    if index==10:
        run=max(0,t-LIVE_AT)
        heat=min(1,max(0,(t-HEAT_AT)/.15))
        if heat:
            set_art=Image.blend(set_art,Image.new('RGB',(W,H),'#e94857'),heat*.36)
        broadcast_deck(set_art,run*(5+run*3),min(1,run*4),heat,vocal)
    move=min(1,max(0,(t-MOVE_CUE[0])/(MOVE_CUE[1]-MOVE_CUE[0]))) if index==6 else 0
    groove=(t-GROOVE_CUE[0])/(GROOVE_CUE[1]-GROOVE_CUE[0])
    groove_live=0<=groove<1
    groove_strike=0
    if groove_live:
        groove_strike=max(((1-(t-hit)/.17)**2 for hit in GROOVE_ACCENTS if hit<=t<hit+.17),default=0)
        groove_record(set_art,groove,groove_strike)
    roll=min(1,max(0,(t-ROLL_CUE[0])/(ROLL_CUE[1]-ROLL_CUE[0]))) if index==11 else 0
    control=min(1,max(0,(t-CONTROL_CUE[0])/(CONTROL_CUE[1]-CONTROL_CUE[0]))) if index==12 else 0
    team_phase=None
    team_hit=0
    if index==12 and TEAM_PAIRS[0][0][1]<=t<CONTROL_CUE[0]:
        team_phase=sum(t>=call[0][1] for call in TEAM_PAIRS)-1
        team_hit=max((max(0,1-(t-onset)/.25)**2 for _,onset,_ in TEAM_PAIRS[team_phase] if t>=onset),default=0)
        team_network(set_art,rhythm,team_phase,team_hit)
    moving=math.sin(math.pi*move)
    if index==6:
        move_runway(set_art,rhythm,moving)
    if index==11:
        branch_conveyor(set_art,t,rhythm,roll)
    if index==12 and t>=CONTROL_CUE[0]:
        control_reels(set_art,rhythm,control,vocal)
    if index in (17,18):
        calls=FINAL_GO_GROUPS[index-17]
        # Keep the new signalling hardware behind the performers and lyrics.
        if index==17:
            panels=(((91,224),(205,224),(91,344),(205,344)),)
        else:
            panels=(((83,84),(190,84)),((770,84),(877,84)))
        signal_sequence(set_art,t,calls,panels)
    color_splits(set_art,kind,rhythm,bass)
    dispatch=DISPATCH_VERSES.get(index)
    if dispatch:
        dispatch_console(set_art,kind,t,dispatch[0],text)
    frame=Image.new('RGBA',(W,H))
    _,dark,accent,ink=COLORS[kind]
    shape=lips(t,levels)
    mouth=poses[shape]
    d=ImageDraw.Draw(frame)
    sparks=[]
    centers=[]
    steps=[]
    if index==9:
        dancers[0].play_keys(frame,t,shape)
    elif mode=='portrait':
        side=-1 if index in (1,9,10,14,19) else 1
        center=480+side*(135 if kind=='shop' else 97)
        local=t-started
        go_shot=-1
        go_kick=0
        if index==17:
            go_calls=FINAL_GO_GROUPS[0]
            go_shot=sum(t>=onset for onset,_ in go_calls)-1
            if go_shot>=0:
                onset=go_calls[min(go_shot,len(go_calls)-1)][0]
                go_kick=max(0,1-(t-onset)/.24)**2
        wide_go=index==17 and go_shot>=1
        if wide_go:
            steps_by_call=(('jab','slide'),('jump','jump'),('slide','jump'),('jump','jab'))
            for i,dancer in enumerate(dancers):
                dancer_side=2*i-1
                x=480+dancer_side*304-dancer_side*round(go_kick*(32+go_shot%2*20))
                dancer.perform(frame,x,696,604,math.pi*rhythm+math.pi*i+started+go_kick*.65,
                               'closed',steps_by_call[min(go_shot,len(steps_by_call)-1)][i],
                               min(1,bass+go_kick),kick=go_kick)
        # A quick studio push on the first beat and a second framing on the late refrain.
        close=1 if index in (5,10,17,20) else 0
        height=round(844+close*122+39*bass+18*pulse+48*attack)
        tilt=(3.1 if index%2 else -3.1)*swing
        if index in (17,18):
            # Give each repeated GO its own deliberate camera cut, landing on
            # the signal panel that lights for that word.
            go_calls=FINAL_GO_GROUPS[index-17]
            go_shot=sum(t>=onset for onset,_ in go_calls)-1
            if go_shot>=0:
                offsets=(-48,54,-34,42)
                zoom=(28,58,38,66)
                angles=(-2.4,2.8,-1.8,3.2)
                center+=offsets[min(go_shot,len(offsets)-1)]
                height+=zoom[min(go_shot,len(zoom)-1)]
                tilt+=angles[min(go_shot,len(angles)-1)]
        if wide_go:
            center=480
            close=0
            height=640
        punch=control*(.5+.5*math.sin(control*math.tau*2))+team_hit*.70
        punch=max(punch,go_kick)
        if bass_chorus:
            punch=.39*chorus_bass+.60*attack
        if dispatch:
            punch=max(((1-(t-confirm)/.21)**2 for _,(_,confirm,_) in dispatch[0]
                       if confirm<=t<confirm+.21),default=0)
        top=94-14*pulse if wide_go else 18-10*pulse+close*-23-17*punch
        place(frame,mouth,center+22*swing-32*punch,top,
              height+round(43*punch),tilt+5*punch,True)
        if kind=='signals' and index not in (5,17):
            d=ImageDraw.Draw(frame)
            x=120 if side>0 else 820
            y=433+21*math.sin(local*5)
            burst(d,x,y,99,accent,ink,.2*rhythm)
            text(d,(x,y),label if label=='GO!' else 'GO!',61,dark,ink,2)
    elif mode=='trio':
        go_shot=-1
        go_kick=0
        go_steps=(('jab','slide'),('jump','jump'),('slide','jump'),('jump','jab'))
        if index==18:
            go_calls=FINAL_GO_GROUPS[1]
            go_shot=sum(t>=onset for onset,_ in go_calls)-1
            if go_shot>=0:
                onset=go_calls[min(go_shot,len(go_calls)-1)][0]
                go_kick=max(0,1-(t-onset)/.24)**2
        wide_go=index==18 and go_shot>=1
        for i,dancer in enumerate(dancers):
            side=2*i-1
            choreography=('jab','slide','jump')[(index+i)%3]
            if index==18 and go_shot>=0:
                choreography=go_steps[min(go_shot,len(go_steps)-1)][i]
            turn=side*roll**2*4.4
            x=480+side*(304+24*math.sin(rhythm*.87+i+turn))
            if index==18 and go_kick:
                x-=side*round(go_kick*(32+go_shot%2*20))
            floor=696
            if index==6:
                choreography=('slide','jump')[i]
                x+=moving*(87 if i==0 else -53)
                floor-=round(55*moving**2*i)
                turn+=moving*side*1.7
                d.ellipse((x-92,685,x+92,705),fill='#241243')
            dancer_height=604 if wide_go else 579
            dancer.perform(frame,x,floor,dancer_height,math.pi*rhythm+side*1.5+turn+go_kick*.65,
                           shape if index in (11,18) else 'closed',choreography,
                           min(1,bass+roll*.48+go_kick),kick=go_kick)
        tilt=3.7*swing+roll*math.sin(roll*math.tau)*7
        hero_height=640 if wide_go else 810
        hero_top=94-14*pulse if wide_go else 31-24*pulse-16*roll
        place(frame,mouth,480-29*swing,hero_top,
              hero_height+round(29*bass+45*attack+31*roll),tilt,True)
    else:
        choreography={'disco':'jump','keyboard':'slide','tunnel':'jab'}.get(kind,'bounce')
        drop,clap,sparks=breakdown_pose(t) if index==16 else (0,0,[])
        for i,dancer in enumerate(dancers):
            phase=math.pi*rhythm+math.pi*i+started
            x=480+(2*i-1)*205+52*math.sin(phase/2)
            floor=681 if i==0 else 647
            height=576 if i==0 else 535
            hop=0
            if tunnel_live:
                choreography=('slide','jump')[i]
                x+=(2*i-1)*31*tunnel_strike
                phase+=(1-2*i)*tunnel_strike
                hop=round(49*tunnel_strike*i)
            if index==8:
                choreography=('slide','jump')[i]
                x+=(1-2*i)*37*groove_strike
                hop=round(45*groove_strike*i)
            if index==21:
                weight=math.cos(phase)
                height+=round(18*attack)
                planted=x+math.copysign(57,weight)
                steps.append((planted,floor,.30+.47*attack+.23*abs(weight)))
                choreography='jump' if math.floor(rhythm)%4 in (2,3) else 'slide'
            d.ellipse((x-110,floor-8,x+110,floor+10),fill='#231136')
            dancer.perform(frame,x,floor-hop,height,phase,shape,choreography,max(bass,groove_strike,tunnel_strike),clap,drop)
            centers.append((x,floor-height*.465))
    if steps:
        key_stage(set_art,rhythm,bass,attack,steps,text)
    echo_cast(set_art,frame,kind,attack,bass)
    if index!=9:
        foreground(frame,kind,rhythm,bass,text)
    hit=next(((word,(t-start)/.41,i%2) for i,(word,start) in indexed_callouts
              if start<=t<start+.41),None)
    if hit and ((index in (5,17,18) and hit[0]=='go') or (index==4 and hit[0]=='hey')
                or (bass_chorus and hit[0]=='bass') or (dispatch and hit[0]=='ship')):
        hit=None
    edge_fx(frame,kind,rhythm,bass,hit,text)
    impact_fx(frame,rhythm,attack)
    if sparks:
        clap_sparks(frame,centers,sparks)
    # Keep the transition wipe on top of the action, but let the karaoke
    # layer stay readable as the new phrase enters.
    if t-started<.12:
        d=ImageDraw.Draw(frame)
        x=round((t-started)*11200)-140
        if index%3==0:
            d.rectangle((x,0,x+40,H),fill=accent)
            d.rectangle((x-56,0,x-45,H),fill=ink)
        elif index%3==1:
            d.polygon([(x,0),(x+75,0),(x-122,H),(x-197,H)],fill=accent)
    active=next((phrase for phrase in reversed(phrases) if phrase[0][1]-.1<=t<=phrase[-1][2]+.16
                 and (index not in (5,6,10,12,13) or phrase[0][1]>=started)),None)
    sustain=next((span for span in SUSTAINS if span[0]<=t<span[1]),None)
    if HEY_CALLS[0][1]<=t<HEY_CALLS[-1][2]:
        hey_callouts(frame,t)
    elif bass_chorus:
        bass_chorus_lyric(frame,t,chorus_bass,attack)
    elif move and t<27.12:
        move_lyric(frame,move,attack)
    elif groove_live:
        vinyl_lyric(frame,groove,groove_strike)
    elif roll:
        rolling_lyric(frame,roll,bass)
    elif control:
        control_lyric(frame,control,vocal)
    elif team_phase is not None:
        team_lyric(frame,t,team_phase)
    elif sustain:
        stretched_lyric(frame,sustain,t,bass,attack,accent)
    elif dispatch and t<dispatch[1][0][1]-.06:
        dispatch_lyric(frame,t,dispatch[0],attack)
    elif dispatch and active:
        lyric_overlay(frame,dispatch[1],t,accent,ink,kind,attack,vocal)
    elif index==10 and active:
        clause=active[:3] if t<active[3][1]-.06 else active[3:]
        lyric_overlay(frame,clause,t,accent,ink,kind,attack,vocal)
    elif active:
        lyric_overlay(frame,active,t,accent,ink,kind,attack,vocal,under_instrument=index==9)
    if index==1 and 3.66<=t<3.96:
        lead_in=(t-3.66)/.30
        d=ImageDraw.Draw(frame)
        for side in (-1,1):
            for lane,color in enumerate(('#caff35','#88fcff','#fc9ace')):
                x=W/2+side*(371+lead_in*152+lane*16)
                y=538+lane*34
                d.polygon([(x,y),(x+side*47,y-15),(x+side*67,y+1),(x+side*19,y+16)],
                          fill=color,outline='#331649',width=4)
    set_art.paste(frame,(0,0),frame)
    if active is None and sustain is None:
        for start,end,variant in INSTRUMENTAL_FILLS:
            if start<=t<end:
                instrumental_fill(set_art,(t-start)/(end-start),attack,variant)
                break
    set_art.paste(scanlines(),(0,0),scanlines())
    return set_art

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--vocals',type=Path,help='Recompute the vocal envelope from an aligned stem')
    parser.add_argument('--preview',type=Path)
    parser.add_argument('--standby',action='store_true')
    args=parser.parse_args()
    poses=load_lead()
    dancers=[Dancer('lime',(509,375)),Dancer('pink',(515,384))]
    if args.standby:
        output=PUBLIC/'standby.mp4'
        with subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24',
                               '-s',f'{W}x{H}','-r','24','-i','-','-vf','scale=640:480',
                               '-c:v','libx264','-preset','veryfast','-crf','24','-pix_fmt','yuv420p',
                               '-movflags','+faststart',str(output)],stdin=subprocess.PIPE) as encoder:
            for i in range(round(IDENT_PERIOD*24)):
                encoder.stdin.write(loop_ident(i/24,poses,dancers).tobytes())
            encoder.stdin.close()
            if encoder.wait(): raise SystemExit('Standby animation encoding failed')
        return
    duration=float(subprocess.check_output([
        'ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(MASTER),
    ]))
    frames=math.ceil(duration*FPS)
    video_duration=frames/FPS
    levels=(vocal_levels(args.vocals,frames) if args.vocals else
            json.loads((SOURCE/'vocal-levels.json').read_text()))
    beats=bass_levels(MASTER,frames)
    if args.preview:
        args.preview.mkdir(parents=True,exist_ok=True)
        for t in (0,.34,1,2.30,3.73,4,6,9,10.8,13,18.95,20.55,24,26.6,28.33,28.63,29,29.52,31.9,32.95,33,36,43,44.76,44.95,45.1,45.38,45.47,47,49.12,51,55,55.98,59,61.08,61.2,61.4,62,62.93,63.39,65.83,66.8,67.78,68.2,69.32,69.42,71.18,71.28,71.74,71.84,72.10,72.20,73.64,77,77.24,77.47,77.93,78.37,79.8,80.3,81,81.7,82.8,84,87,87.6,90.53,91.9,(frames-1)/FPS):
            frame_at(t,poses,dancers,levels,beats,video_duration).save(args.preview/f'frame-{t:05.2f}.jpg')
        return
    output=PUBLIC/'green-light-funk.mp4'
    staging=output.with_suffix('.rendering.mp4')
    command=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}',
             '-r',str(FPS),'-i','-','-i',str(MASTER),'-map','0:v','-map','1:a','-c:v','libx264',
             '-preset','slow','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k',
             '-movflags','+faststart',str(staging)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as encoder:
        for frame in range(frames):
            encoder.stdin.write(frame_at(frame/FPS,poses,dancers,levels,beats,video_duration).tobytes())
        encoder.stdin.close()
        if encoder.wait(): raise SystemExit('Video encoding failed')
    staging.replace(output)

if __name__=='__main__':
    main()
