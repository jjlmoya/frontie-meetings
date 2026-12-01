"""Beat-driven optical effects and callouts for the Funk video."""
import math

from PIL import Image, ImageChops, ImageDraw

from green_light_funk_sets import H, W, burst

TAU = math.tau
NEON = ('#d9ff37', '#ff56bd', '#65eafa', '#ffd665')
HERO_WORDS = {
    'go': ('GO!', '#cfff31'), 'hey': ('HEY!', '#ff79c7'),
    'bass': ('BASS', '#65eafa'), 'clap': ('CLAP!', '#ffe878'),
    'merge': ('MERGE', '#aeff85'), 'ship': ('SHIP!', '#ffc886'),
}


def back_fx(frame, kind, beat, bass):
    d = ImageDraw.Draw(frame)
    strike = max(0, 1 - (beat % 1) * 2.4)
    power = .40 * bass + .60 * strike
    tone = NEON[int(beat / 2) % len(NEON)]
    if kind in ('signals','speaker','disco','tunnel'):
        center = (480 + 87*math.sin(beat*.27), 338 + 34*math.cos(beat*.39))
        for ring in range(3):
            travel = (beat*.86 + ring/3) % 1
            r = 65 + travel*590
            x, y = center
            d.ellipse((x-r*1.35, y-r*.77, x+r*1.35, y+r*.77),
                      outline=tone, width=max(1, round(7*power*(1-travel)+1)))
        for spoke in range(16):
            angle = spoke*TAU/16 + beat*.055
            outside = 650
            inside = 220 + 77*math.sin(beat*.64 + spoke)
            reach = inside + 45 + 109*power
            d.line((center[0]+inside*math.cos(angle),center[1]+inside*math.sin(angle),
                    center[0]+min(reach,outside)*math.cos(angle),center[1]+min(reach,outside)*math.sin(angle)),
                   fill=NEON[(spoke+int(beat))%4],width=2+round(power*4))
    elif kind in ('server','keyboard','merge'):
        for i in range(8):
            x = i*139-11 + (beat*23)%45
            y = -50 + (beat*99 + i*163)%(H+140)
            trail = 26 + 44*power
            d.line((x,y-trail,x,y,x+38,y+34),fill='#252442',width=9)
            d.line((x,y-trail,x,y,x+38,y+34),fill=NEON[i%4],width=3)
            d.rectangle((x+33,y+29,x+43,y+39), fill=NEON[i%4], outline='#282241', width=2)
    else:
        for i in range(5):
            travel=(beat*.47+i/5)%1
            x=W+70-travel*(W+140)
            y=92+i*119+27*math.sin(beat*.54+i)
            d.polygon([(x-65,y),(x+34,y-12),(x+96,y+9),(x+15,y+22)],
                      fill=NEON[(i+int(beat/2))%4],outline='#322041',width=3)


def echo_cast(back, cast, kind, attack, bass):
    """Put the coloured matte behind the singing layer."""
    kick = attack
    if kind not in ('tunnel','vinyl','speaker','signals','disco') or kick < .1:
        return
    gap = round(12 + kick*29 + bass*17)
    alpha = cast.getchannel('A')
    thick = alpha.point(lambda value: value * (.48+.28*kick))
    for direction,color in ((-1,'#59f9e4'),(1,'#ff458e')):
        rim = Image.new('RGBA',cast.size,color)
        rim.putalpha(thick)
        back.paste(rim,(direction*gap,7),rim)


def edge_fx(frame, kind, beat, bass, hit, text):
    d = ImageDraw.Draw(frame)
    big = kind in ('speaker','disco','signals','tunnel')
    density = 22 if big else 12
    for i in range(density):
        side = -1 if i%2 else 1
        travel = (beat*(.21+.047*(i%4)) + i*.325)%1
        x = W/2 + side*(290 + 195*travel + 24*math.sin(i+beat*1.8))
        y = 33 + (i*61 + beat*29)%(H-84)
        size = 4 + 8*bass + (1-travel)*8
        shade = NEON[(i+int(beat/2))%4]
        if i%3==0:
            burst(d,x,y,size,shade,'#281748',beat*.83+i)
        elif i%3==1:
            d.polygon([(x-size,y+size),(x+size*.6,y),(x+size,y-8),(x-size*.3,y-3)],
                      fill=shade,outline='#342344')
        else:
            d.line((x-size,y+size,x+size*2,y-size*.5),fill=shade,width=2)
    if hit is None:
        return
    word,age,reverse = hit
    label,color = HERO_WORDS[word]
    side = -1 if reverse else 1
    x = W/2 + side*(327 + 46*age)
    y = 151 - 74*age
    size = 73 + 35*math.sin(math.pi*age)
    for i in range(7):
        a = i*TAU/7 + .25*side
        r = 52 + 126*age
        d.line((x+r*math.cos(a),y+r*math.sin(a),
                x+(r+17)*math.cos(a),y+(r+17)*math.sin(a)),fill=color,width=3)
    burst(d,x,y,size,color,'#251637',age*side)
    text(d,(x,y+3),label,round(38+12*math.sin(math.pi*age)),
         '#29153c','#fff0bc',2)


def color_splits(frame, kind, beat, bass):
    """Brief local tracking errors, keeping the performer and lyrics intact."""
    if kind not in ('tape-deck','vinyl','speaker','merge'):
        return
    pulse = beat % 4
    if pulse > .28:
        return
    strength = 1 - pulse/.28
    pixels = round(15 + (19+26*bass)*strength)
    for y,h,sign in ((24,9,1),(107,15,-1),(483,11,1)):
        patch = frame.crop((0,y,W,y+h))
        red,green,blue=patch.split()
        color=Image.merge('RGB',(ImageChops.offset(red,pixels,0),green,
                                  ImageChops.offset(blue,-pixels,0)))
        frame.paste(ImageChops.offset(color,sign*pixels,0),(0,y))


def signal_sequence(frame, t, calls, panels):
    """Four signal cells on each side, indexed by the actual vocal attacks."""
    d = ImageDraw.Draw(frame)
    for panel in panels:
        xs,ys=zip(*panel)
        x0,y0,x1,y1=min(xs)-49,min(ys)-49,max(xs)+49,max(ys)+49
        d.rounded_rectangle((x0+7,y0+9,x1+7,y1+9),radius=15,fill='#1d1833')
        d.rounded_rectangle((x0,y0,x1,y1),radius=15,fill='#25374a',outline='#799791',width=4)
        for x,y in ((x0+13,y0+12),(x1-13,y0+12),(x0+13,y1-12),(x1-13,y1-12)):
            d.ellipse((x-3,y-3,x+3,y+3),fill='#c5b794')
            d.line((x-2,y+2,x+2,y-2),fill='#433b46',width=1)
    centers = (center for panel in panels for center in panel)
    for (start, end),(x,y) in zip(calls,centers):
        age = t - start
        reaction = max(0, 1 - age/.34) if age>=0 else 0
        live = start <= t < end+.08
        old = age >= 0 and not live
        r = 29 + 11*reaction
        if reaction:
            reach = r+14+35*(1-reaction)
            for ray in range(8):
                angle=ray*TAU/8
                dx,dy=math.cos(angle),math.sin(angle)
                d.line((x+dx*(r+7),y+dy*(r+7),x+dx*reach,y+dy*reach),
                       fill='#eaff65',width=2+round(3*reaction))
        d.ellipse((x-r-8,y-r-8,x+r+8,y+r+8),
                  fill='#17213a',outline='#75eea5' if old else '#739383',width=3)
        shade = '#d4ff39' if live else '#5d9767' if old else '#243d42'
        d.ellipse((x-r,y-r,x+r,y+r),fill=shade,outline='#14232f',width=3)
        d.arc((x-r+6,y-r+6,x+r-6,y+r-6),187,288,
              fill='#f8ffc2' if live else '#82966c',width=3)


def start_signal(frame, t, calls):
    d=ImageDraw.Draw(frame)
    x=158
    ink='#172c33'
    lights=('#aefe4b','#70fce9','#e4ff62')
    d.rounded_rectangle((76,108,253,493),radius=23,fill='#18213c')
    d.rounded_rectangle((66,98,243,481),radius=23,fill='#41564c',outline='#e3f085',width=5)
    for i,(_,onset,end) in enumerate(calls):
        y=177+i*111
        live=onset<=t<end
        elapsed=t-onset
        hit=(1-elapsed/.24)**2 if 0<=elapsed<.24 else 0
        tone=lights[i]
        if hit:
            reach=66+85*(1-hit)
            for ray in range(8):
                a=ray*TAU/8
                dx,dy=math.cos(a),math.sin(a)
                d.line((x+dx*57,y+dy*57,x+dx*reach,y+dy*reach),fill=tone,width=3+round(5*hit))
        d.ellipse((x-55,y-55,x+55,y+55),fill=ink,outline='#8cae81',width=5)
        d.ellipse((x-42,y-42,x+42,y+42),fill=tone if live else '#365d55' if elapsed>=0 else '#243d42')
        d.arc((x-32,y-32,x+32,y+32),184,294,fill='#f8ffc6' if live else '#739283',width=4)
        if i==2 and elapsed>=0:
            travel=(elapsed*3.1)%1
            for lane in range(3):
                px=267+travel*640+lane*48
                yy=y+lane*37-49
                d.polygon([(px-70,yy-13),(px+24,yy-13),(px+56,yy),
                           (px+24,yy+13),(px-70,yy+13)],fill=lights[lane],outline=ink,width=3)


def chorus_speakers(frame, local, bass, attack):
    d=ImageDraw.Draw(frame)
    ink='#231637'
    d.rounded_rectangle((51,92,336,525),radius=27,fill='#14373c')
    d.rounded_rectangle((38,83,322,512),radius=27,fill='#384e64',outline='#9affea',width=6)
    for y,r,tone in ((184,71,'#f8a3d8'),(359,111,'#77f9ee')):
        x=180
        cone=r*(.54+.43*bass)+9*attack
        d.ellipse((x-r,y-r,x+r,y+r),fill=ink,outline='#8584af',width=5)
        d.ellipse((x-cone,y-cone,x+cone,y+cone),fill='#5b5685',outline=tone,width=5)
        cap=18+12*bass+13*attack
        d.ellipse((x-cap,y-cap,x+cap,y+cap),fill=tone,outline='#252341',width=4)
        for i in range(3):
            u=(local*2.7+i/3)%1
            width=r+46+u*345
            height=r*.47+48*u
            d.arc((x-width,y-height,x+width,y+height),-52,52,
                  fill=NEON[i],width=2+round(9*(1-u)*max(bass,attack)))
    for i in range(9):
        x=76+i*24
        fill=NEON[min(i//3,2)] if i<round(max(attack,bass)*9) else '#51486c'
        d.rectangle((x,483,x+15,494),fill=fill,outline=ink,width=2)


def impact_fx(frame, beat, attack):
    """Accent the measured kick with short, expanding marks at the picture edges."""
    if attack < .23:
        return
    d = ImageDraw.Draw(frame)
    color = NEON[int(beat) % len(NEON)]
    length = 28 + 153 * attack
    for i in range(12):
        angle = TAU*i/12 + .07*math.floor(beat)
        dx,dy = math.cos(angle),math.sin(angle)
        x,y = 480+dx*520,365+dy*395
        d.line((x,y,x-dx*length,y-dy*length),fill='#2b1544',width=9)
        d.line((x,y,x-dx*length,y-dy*length),fill=color,width=round(2+4*attack))
    d.rectangle((4,4,W-5,H-5),outline=color,width=round(2+8*attack))


def instrumental_fill(frame, progress, attack, variant):
    """Sweep graphic accents in from the edges during a short instrumental break."""
    d = ImageDraw.Draw(frame)
    strength = math.sin(math.pi * progress) * (.44 + attack * .56)
    center_y = 358 + 70 * math.sin(progress * math.tau)
    for i in range(12):
        side = -1 if i%2 else 1
        color = NEON[(i+variant)%len(NEON)]
        length = (72+i%4*29) * strength
        x = 480 + side*(456 - (108+31*(i//2))*strength)
        y = center_y + (i//2-2.5)*93
        d.polygon([(x,y-9),(x+side*length,y-42),
                   (x+side*length,y+3),(x,y+21)],fill=color,outline='#26113c',width=2)
