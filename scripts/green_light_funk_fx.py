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
