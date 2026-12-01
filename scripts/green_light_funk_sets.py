"""Animated sets, props and TV graphics for the Green Light Funk master."""
import math

from PIL import Image, ImageDraw

W, H = 960, 720
TAU = math.tau
COLORS = {
    'ident': ('#ff087b', '#4b1265', '#ffed91', '#211031'),
    'tape-deck': ('#212461', '#0d1234', '#61ffe6', '#15182d'),
    'tunnel': ('#093cc4', '#1d1062', '#8affcb', '#10123f'),
    'vinyl': ('#dd204c', '#741245', '#ffe84d', '#35113b'),
    'keyboard': ('#ff8745', '#8e2857', '#fff2b0', '#241333'),
    'signals': ('#1b582a', '#102f34', '#caff27', '#181828'),
    'shop': ('#5c248f', '#240d61', '#fdf9a6', '#1e1231'),
    'disco': ('#c83874', '#3c094f', '#ffe79e', '#2f1237'),
    'merge': ('#00695f', '#11343c', '#b5ff16', '#16183c'),
    'server': ('#111c42', '#211834', '#68fdda', '#0a101a'),
    'speaker': ('#d941f2', '#521886', '#faff48', '#200e36'),
}


def box(draw, bounds, fill, border, radius=8, width=3):
    draw.rounded_rectangle(bounds, radius, fill=fill, outline=border, width=width)


def burst(draw, x, y, radius, outer, inner, rotation=0):
    points = []
    for tooth in range(24):
        angle = TAU * tooth / 24 + rotation
        r = radius * (1 if tooth % 2 == 0 else .70)
        points.append((x + math.cos(angle)*r, y + math.sin(angle)*r))
    draw.polygon(points, fill=outer, outline=inner, width=4)


def equalizer(draw,x,y,w,h,t,count,accent,base):
    for i in range(count):
        energy=.18+.80*abs(math.sin(i*1.52+t*(3+i%3)*1.5))
        n=round(energy*10)
        for j in range(10):
            x0=x+i*w/count
            y0=y+h-(j+1)*h/10
            draw.rectangle((x0,y0,x0+w/count-4,y0+h/10-3),
                           fill=(accent if j<n else base))


def scenery(kind, beat, bass, text):
    base,dark,accent,ink=COLORS[kind]
    frame=Image.new('RGB',(W,H),base)
    d=ImageDraw.Draw(frame)
    if kind in ('ident','shop'):
        for i in range(-5,12):
            x=(i*132+round(beat*13)%132)
            d.polygon([(x,0),(x+50,0),(x+450,H),(x+362,H)],fill=dark)
        for row in range(4):
            for col in range(8):
                x=col*149+(row%2)*62-(beat*16)%149
                y=row*200+60
                d.ellipse((x-8,y-8,x+8,y+8),fill=accent)
                d.line((x-23,y,x+23,y),fill=accent,width=2)
                d.line((x,y-23,x,y+23),fill=accent,width=2)
        if kind=='shop':
            box(d,(32,66,330,475),'#3b135d','#e590f1',16,7)
            text(d,(180,100),'FRONT-LINE TV',30,'#fdf2d1',mono=True)
            y=360+6*math.sin(beat*2)
            burst(d,178,y,100,'#fcf34b',ink,beat*.10)
            text(d,(178,y-7),'100%',57,'#ff1757',ink,3)
            text(d,(178,y+37),'FUNK',29,ink)
    elif kind=='server':
        d.rectangle((0,35,W,567),fill='#1d2341')
        for s in range(8):
            x=s*129-17
            box(d,(x,58,x+108,560),'#202334','#6b7292',8,3)
            d.rectangle((x+5,73,x+102,535),fill='#0a1120')
            for j in range(12):
                y=87+j*36
                box(d,(x+11,y,x+96,y+25),'#343a51','#5a6277',3,1)
                for k in range(4):
                    lit=(j*3+k+s+int(beat*4))%7
                    d.ellipse((x+18+k*8,y+8,x+23+k*8,y+13),
                              fill=('#78f9a2' if lit<4 else '#fc642f' if lit==5 else '#30313a'))
                for k in range(5):
                    d.line((x+60+k*5,y+7,x+60+k*5,y+19),fill='#141e31',width=2)
            text(d,(x+53,546),f'RACK {s+1:02}',12,accent,mono=True)
        for i in range(6):
            y=563+i*26
            d.line((0,y,W,y),fill='#444361',width=2)
        for i in range(8):
            x=96*i+120
            d.line((W/2+(x-W/2)*.7,561,x,H),fill='#444361',width=2)
        for i in range(3):
            y=52+9*i+3*math.sin(beat+i)
            d.arc((-124,y-76,1070,y+48),0,180,fill=('#ff5967','#ffe465','#56f2ed')[i],width=3)
    elif kind=='keyboard':
        for row in range(6):
            for col in range(10):
                x=col*108-55+(row%2)*53+14*math.sin(beat*.8+row)
                y=row*127+32
                live=(col+row*2-int(beat*2))%9 in (0,1)
                box(d,(x,y,x+88,y+80),'#ecbb72' if live else '#a64963','#381a49',9,4)
                box(d,(x+4,y-8,x+84,y+63),accent if live else '#ffd6aa','#66294c',9,3)
                text(d,(x+44,y+22),('F1','ESC','GO','TAB','ALT','DEL')[(col+row)%6],20,'#4b2144',mono=True)
        d.polygon([(0,522),(960,478),(960,720),(0,720)],fill='#502450')
        for i in range(18):
            x=i*68-60
            d.polygon([(x,536),(x+47,535),(x+93,720),(x+9,720)],
                      fill=accent if (i-int(beat*2))%8==0 else '#f7d8af',outline=ink,width=2)
    elif kind=='tape-deck':
        for row in range(3):
            y=72+row*225
            d.line((0,y+110,W,y+110),fill='#493679',width=7)
            for col in range(5):
                x=col*228-122+(beat*19+row*71)%228
                tape(d,x+70,y,beat*2+col,text)
                equalizer(d,x+1,y+63,138,33,beat+row+col,11,accent,dark)
    elif kind=='vinyl':
        for col in range(5):
            for row in range(3):
                x=col*242-7+40*math.sin(beat*.41+row)
                y=row*261+70
                r=98+11*math.sin(beat*.9+col+row)
                d.ellipse((x-r,y-r,x+r,y+r),fill='#2b123e',outline='#e4487b',width=5)
                for groove in range(4):
                    g=r-12-groove*13
                    d.ellipse((x-g,y-g,x+g,y+g),outline='#a84783',width=2)
                d.ellipse((x-29,y-29,x+29,y+29),fill=accent,outline=ink,width=3)
                angle=beat*.8+col
                d.arc((x-r+6,y-r+6,x+r-6,y+r-6),angle*24,angle*24+75,fill='#ffb6bc',width=5)
                d.ellipse((x-5,y-5,x+5,y+5),fill=ink)
    elif kind=='signals':
        for col in range(5):
            x=col*218+39
            y=126+24*math.sin(beat*.95+col)
            d.rectangle((x+42,y+198,x+53,H),fill='#111d25')
            box(d,(x,y,x+95,y+222),'#1e2d38','#5f815c',15,4)
            for i, lamp in enumerate(('#ff4855','#ffbd5b','#ccff21')):
                cy=y+44+i*66
                live=(i==2 or int(beat+col)%5==0)
                color=lamp if live else '#283635'
                d.ellipse((x+18,cy-29,x+77,cy+29),fill='#0e1e25',outline='#4d6353',width=3)
                d.ellipse((x+23,cy-24,x+72,cy+24),fill=color)
                d.arc((x+30,cy-18,x+64,cy+15),185,300,fill='#d8f6a0' if live else '#526a5c',width=2)
            x0=x+49
            d.polygon([(x0-18,y+286),(x0+18,y+286),(x0+18,y+326),(x0+38,y+326),
                       (x0,y+368),(x0-38,y+326),(x0-18,y+326)],fill=accent)
        for i in range(5):
            y=610+i*22
            d.line((0,y,W,y),fill='#77ad56',width=2)
    elif kind in ('tunnel','merge'):
        x=480+90*math.sin(beat*.29)
        y=330+55*math.sin(beat*.34)
        for i in range(15,0,-1):
            r=((i-(beat*.54)%1)*62)
            if kind=='tunnel':
                d.ellipse((x-r*1.45,y-r,x+r*1.45,y+r),
                          outline=('#7b48fa' if i%2 else '#4be9e6'),width=4+round(i*.30))
            else:
                d.rounded_rectangle((x-r*1.4,y-r,x+r*1.4,y+r),radius=10+i*4,
                                    outline=('#16bda3' if i%2 else '#aff630'),width=3)
        if kind=='merge':
            for index in range(5):
                y=166+index*81
                x=440+(beat*130+index*137)%540-280
                d.line((15,y,310,y,470,356,960,356),fill='#3ac6a6',width=5)
                d.ellipse((x-10,y-10,x+10,y+10),fill=accent,outline=ink,width=2)
    elif kind=='speaker':
        for col in (0, 695):
            box(d,(col+20,91,col+247,620),'#261d41','#eee071',18,7)
            for index,r in enumerate((61,83,98)):
                x=col+132; y=181+index*159
                d.ellipse((x-r,y-r,x+r,y+r),fill='#140f2a',outline='#8074a7',width=5)
                cone=r*(.66+bass*.18)
                d.ellipse((x-cone,y-cone,x+cone,y+cone),fill='#493772',outline='#a886ae',width=4)
                d.ellipse((x-16,y-16,x+16,y+16),fill=accent)
        equalizer(d,301,228,358,300,beat,22,'#fff167','#6f348b')
    else:
        d.rectangle((0,366,W,H),fill='#251343')
        for i in range(-7,8):
            x=480+i*45
            d.line((x,366,480+i*172,H),fill='#fba079',width=3)
        for i in range(9):
            y=366+((i+(beat*.5)%1)/9)**2*400
            d.line((0,y,W,y),fill='#fba079',width=3)
        for i in range(7):
            x=140*i+10
            tip=480+400*math.sin(beat*.26+i*.83)
            d.polygon([(x-12,32),(x+12,32),(tip+80,565),(tip-80,565)],
                      fill=('#e76293','#8d3888','#e29294')[i%3])
        for row in range(11):
            for col in range(11):
                x=480+(col-5)*12; y=112+(row-5)*12
                if math.hypot(x-480,y-112)<65:
                    phase=(row*3+col+int(beat*2))%6
                    d.rectangle((x-5,y-5,x+5,y+5), fill=('#ffffcb','#e499d2','#eeeaab','#62356f','#b971b4','#fff4ba')[phase])
    return frame


def foreground(frame, kind, beat, bass, text):
    d=ImageDraw.Draw(frame)
    base,dark,accent,ink=COLORS[kind]
    if kind in ('shop','server'):
        box(d,(28,46,195,79),'#e6eccb','#251535',3,2)
        tag={'shop':'AS SEEN ON TV','server':'PRODUCTION'}[kind]
        text(d,(111,63),tag,15,'#2d2446',mono=True)
    if kind in ('disco','tunnel','speaker','signals'):
        for i in range(14):
            angle=i*2.39+beat*.1
            r=(i*47+beat*60)%470
            x=480+math.cos(angle)*r
            y=320+math.sin(angle)*r*.74
            if (i+int(beat))%3!=0 or (242<x<702 and 80<y<500):
                continue
            size=5+14*bass
            d.polygon([(x-size,y),(x-2,y-2),(x,y-size),(x+2,y-2),(x+size,y),
                       (x+2,y+2),(x,y+size),(x-2,y+2)],fill=accent)
    if kind in ('keyboard','merge','server','shop'):
        box(d,(24,492,190,523),dark,accent,4,2)
        text(d,(106,507),{'keyboard':'INPUT FOUND','merge':'MERGE OK','server':'BUILD PASS','shop':'CALL NOW'}[kind],16,accent,mono=True)


def packet(draw,x,y,angle,text):
    vertices=[(-37,-24),(35,-24),(35,24),(-37,24)]
    c,s=math.cos(angle),math.sin(angle)
    points=[(x+u*c-v*s,y+u*s+v*c) for u,v in vertices]
    draw.polygon([(u+5,v+6) for u,v in points],fill='#261238')
    draw.polygon(points,fill='#ffcb6a',outline='#58365c',width=3)
    draw.line((points[0],(x,y+8),points[1]),fill='#9d4972',width=2)
    text(draw,(x,y+7),'PR',18,'#642152',mono=True)


def branch_conveyor(frame, t, beat, roll):
    d=ImageDraw.Draw(frame)
    dark='#1a1933'
    for side,color,onset in ((-1,'#c7ff53',41.93),(1,'#7cfae1',42.95)):
        # Two feeds bend inward to the belt under the lyrics.
        def point(u):
            return (480+side*(440-376*u),147+410*(.68*u+.32*u*u))

        route=[point(i/24) for i in range(25)]
        d.line(route,fill=dark,width=46)
        d.line(route,fill='#525077',width=37)
        d.line(route,fill='#231b3d',width=28)
        for i in range(13):
            x,y=point(i/12)
            d.line((x-11,y-8,x+11,y+8),fill='#75628f',width=3)
        if t<onset:
            continue
        speed=2.1+2*roll
        for i in range(5):
            u=((t-onset)*speed-i*.19)%1
            x,y=point(u)
            r=9+11*roll
            d.ellipse((x-r-3,y-r-3,x+r+3,y+r+3),fill=dark,outline=color,width=3)
            a=beat*3-i*.44
            d.line((x-r*math.cos(a),y-r*math.sin(a),x+r*math.cos(a),y+r*math.sin(a)),fill=color,width=4)
            if roll>.05:
                x0,y0=point(max(0,u-.10-roll*.06))
                d.line((x0,y0,x,y),fill=color,width=2+round(4*roll))


def control_reels(frame, beat, tension, vocal):
    d=ImageDraw.Draw(frame)
    colors=('#5cfbe4','#f675d7','#d1fb45')
    for side in (-1,1):
        x=480+side*337
        y=271 if side<0 else 226
        radius=71+round(16*tension)
        box(d,(x-99,y-103,x+99,y+123),'#2d294b','#9387af',15,4)
        for dx in (-84,84):
            for dy in (-87,105):
                d.ellipse((x+dx-4,y+dy-4,x+dx+4,y+dy+4),fill='#e8caac',outline='#423254',width=2)
        d.ellipse((x-radius,y-radius,x+radius,y+radius),fill='#171631',outline=colors[0],width=5)
        for ring in range(3):
            r=radius-13-ring*14
            d.ellipse((x-r,y-r,x+r,y+r),outline='#595078',width=3)
        for spoke in range(6):
            a=side*(beat*.7+tension*11)+spoke*TAU/6
            dx,dy=math.cos(a),math.sin(a)
            d.line((x+dx*17,y+dy*17,x+dx*(radius-10),y+dy*(radius-10)),
                   fill=colors[spoke%3],width=4+round(4*vocal))
        d.ellipse((x-18,y-18,x+18,y+18),fill=colors[2],outline='#2b2144',width=4)
        for i in range(6):
            lx=x-52+i*20
            tint=colors[min(i//2,2)] if i<round(tension*6) else '#514369'
            box(d,(lx,y+radius+7,lx+12,y+radius+17),tint,'#20162e',3,2)
        lead=x+side*(42-18*tension)
        path=[(lead,y+radius),(lead,y+radius+46),(x+side*88,489),(x+side*108,554)]
        d.line(path,fill='#1d1838',width=17,joint='curve')
        d.line(path,fill=colors[side>0],width=5+round(4*tension),joint='curve')


def team_network(frame, beat, phase, hit):
    d=ImageDraw.Draw(frame)
    ink='#242044'
    colors=('#c6ff5e','#81fef3','#ffa4da')
    tone=colors[phase]
    for i in range(3):
        y=155+i*97
        x=101+39*(i%2)
        route=[(x,y),(x+80,y),(x+122,306),(344,306)]
        d.line(route,fill=ink,width=21,joint='curve')
        d.line(route,fill=tone if i<=phase else '#67658d',width=5,joint='curve')
        r=20+round(13*hit) if i==phase else 17
        d.ellipse((x-r-5,y-r-5,x+r+5,y+r+5),fill='#2d2546',outline='#9290a5',width=3)
        d.ellipse((x-r,y-r,x+r,y+r),fill=colors[i] if i<=phase else '#54476b',outline=ink,width=3)
        if i<=phase:
            u=(beat*.64+i*.16)%1
            offset=80*u
            d.ellipse((x+offset-6,y-6,x+offset+6,y+6),fill='#ffedb9',outline=ink,width=2)
    box(d,(322,273,392,338),'#4f4568',tone,9,4)
    d.ellipse((340,289,372,321),fill=tone,outline=ink,width=3)
    if phase>=1:
        for i in range(4):
            u=(beat*.88+i*.25)%1
            d.arc((357-u*330,306-u*108,357+u*330,306+u*108),-56,56,fill=colors[(i+phase)%3],
                  width=2+round(6*(1-u)*hit))


def move_runway(frame, beat, wave):
    d=ImageDraw.Draw(frame)
    colors=('#51f9ff','#eb6bc8','#cfff39')
    d.polygon([(359,449),(601,449),(1027,720),(-67,720)],fill='#171956',outline='#9173f6',width=4)
    for column in range(6):
        x=column*48+360
        d.line((x,449,480+(x-480)*4.5,720),fill='#5b5ed3',width=3)
    for row in range(8):
        depth=((row+(beat*.9)%1)/8)**1.95
        y=449+depth*271
        half=121+452*depth
        lit=wave>0 and abs(wave-depth)<.22
        d.line((480-half,y,480+half,y),fill=colors[row%3] if lit else '#514baf',width=3+8*lit)
    for side in (-1,1):
        for i in range(5):
            u=(beat*.41+i*.19)%1
            width=18+70*u+27*wave
            x=480+side*(236+168*u)
            y=370-277*u
            d.polygon([(x-side*32,y-20),(x+side*width,y),(x-side*32,y+20),
                       (x-side*10,y)],fill=colors[(i+int(wave*3))%3],outline='#221743',width=4)


def tunnel_bridge(frame, travel, step, strike):
    d=ImageDraw.Draw(frame)
    palette=('#94fff2','#f279c9','#fadb73','#d4fc5e')
    trim=palette[step%4]
    violet='#29194b'
    horizon=392
    center=480+27*math.sin(travel*4)
    d.polygon([(center-81,horizon),(center+81,horizon),(W,720),(0,720)],
              fill='#201745',outline='#6957a0',width=3)
    for column in range(-4,5):
        near=480+column*141
        far=center+column*18
        d.line((far,horizon,near,720),fill='#605195',width=3)
    for i in range(10):
        depth=((i+(travel*1.6)%1)/10)**2
        y=horizon+depth*(720-horizon)
        span=81+depth*540
        d.line((center-span,y,center+span,y),fill=trim if i%3==step%3 else '#7856a0',width=3+round(5*depth))
    for i in range(8):
        depth=((i+(travel*.92)%1)/8)**1.75
        width=76+depth*(560+60*strike)
        height=47+depth*365
        base=horizon+depth*171
        arch=[(center-width,base),(center-width,base-height*.62),(center-width*.64,base-height),
              (center+width*.64,base-height),(center+width,base-height*.62),(center+width,base)]
        d.line(arch,fill=violet,width=8+round(31*depth),joint='curve')
        d.line(arch,fill=palette[(i+step)%4],width=3+round(depth*(6+9*strike)),joint='curve')
        for side in (-1,1):
            x=center+side*width
            y=base-height*.61
            r=5+depth*22
            d.polygon([(x,y-r),(x+side*r,y),(x,y+r),(x-side*r,y)],fill=trim,outline=violet,width=3)


def groove_record(frame, progress, strike):
    d=ImageDraw.Draw(frame)
    colors=('#5cfceb','#ff68c8','#fbe574','#c9fc46')
    ink='#281636'
    x=480+28*math.sin(progress*TAU)
    y=324+48*progress
    radius=262+68*progress+32*strike
    d.ellipse((x-radius+9,y-radius+14,x+radius+9,y+radius+14),fill=ink)
    d.ellipse((x-radius,y-radius,x+radius,y+radius),fill='#332658',outline='#ed95c2',width=5)
    for i in range(12):
        r=radius-13-i*17
        a=progress*630+i*47
        box=(x-r,y-r,x+r,y+r)
        d.ellipse(box,outline='#624677',width=2)
        d.arc(box,a,a+52+strike*29,fill=colors[i%4],width=3+round(strike*5))
        d.arc(box,a+151,a+190,fill=colors[(i+1)%4],width=2)
    for side in (-1,1):
        p=894 if side>0 else 66
        y0=87 if side>0 else 151
        px=480+side*(299-134*progress-26*strike)
        py=179+side*49+86*progress
        d.ellipse((p-24,y0-24,p+24,y0+24),fill='#654474',outline=colors[2],width=4)
        d.line((p,y0,p-side*24,y0+106,px,py),fill=ink,width=25,joint='curve')
        d.line((p,y0,p-side*24,y0+106,px,py),fill='#f2bfb7',width=13,joint='curve')
        d.polygon([(px-side*18,py+5),(px+side*14,py-16),(px+side*26,py+1),
                   (px-side*8,py+21)],fill=colors[1],outline=ink,width=4)
        if strike>.1:
            burst(d,px-side*14,py+22,16+42*strike,colors[2],ink,progress*7)


def stage_synth(frame, notes):
    d=ImageDraw.Draw(frame)
    ink='#271536'
    lights=('#d6ff4f','#f97bd9','#84fcff')
    case=[(180,447),(778,447),(837,567),(124,567)]
    d.polygon([(x+7,y+14) for x,y in case],fill='#261f38')
    d.polygon(case,fill='#49335e',outline='#fff2ae',width=4)
    d.polygon([(193,456),(767,456),(781,483),(178,483)],fill='#241838',outline='#bd94b5',width=2)
    for i in range(13):
        x=199+44*i
        tint=lights[i%3] if any(abs(x-finger)<25 and force>.26 for finger,force in notes) else '#655370'
        box(d,(x-10,461,x+12,475),tint,ink,3,2)
    for i in range(17):
        rear=190+34*i
        front=151+39*i
        force=max((strength for x,strength in notes if front<=x<front+39),default=0)
        shade=lights[i%3] if force>.20 else '#fff0d4'
        top=486+round(5*force)
        d.polygon([(rear,top),(rear+32,top),(front+38,553),(front,553)],fill=shade,outline=ink,width=2)
    for i in range(16):
        if i%7 in (2,6):
            continue
        rear=190+34*i
        front=151+39*i
        d.polygon([(rear+22,486),(rear+42,486),(front+47,522),(front+25,522)],fill='#2b2041',outline='#664d71',width=2)


def broadcast_deck(frame, spin, live, heat, vocal):
    d=ImageDraw.Draw(frame)
    x,y=743,248
    ink='#25163b'
    mint='#7effde'
    orange='#ffab54'
    box(d,(x-170,y-101,x+180,y+151),'#201831',ink,18,4)
    box(d,(x-180,y-112,x+169,y+137),'#725172','#f6a4de',18,5)
    box(d,(x-151,y-89,x+140,y+62),'#35223f',ink,9,4)
    for sign in (-1,1):
        axle=x+sign*75
        r=52-sign*round(live*9)
        d.ellipse((axle-r,y-r,axle+r,y+r),fill='#17132c',outline=orange if heat else mint,width=4)
        d.ellipse((axle-27,y-27,axle+27,y+27),outline='#a57f9d',width=2)
        for spoke in range(6):
            a=spin*(1 if sign<0 else 1.22)+spoke*TAU/6
            dx,dy=math.cos(a),math.sin(a)
            d.line((axle+dx*18,y+dy*18,axle+dx*(r-8),y+dy*(r-8)),fill='#d49b9f',width=4)
        d.ellipse((axle-11,y-11,axle+11,y+11),fill='#fff0c8',outline=ink,width=3)
    d.line((x-77,y+52,x-37,y+80,x+47,y+80,x+81,y+48),fill='#211831',width=14,joint='curve')
    d.line((x-77,y+52,x-37,y+80,x+47,y+80,x+81,y+48),fill=orange if heat else mint,
           width=5,joint='curve')
    for i in range(12):
        lamp=x-136+i*22
        tint=('#ff7259' if i>7 else orange) if heat else mint
        strength=.87*heat+.65*vocal*live
        box(d,(lamp,y+97,lamp+15,y+116),tint if i<round(strength*12) else '#514359',ink,4,2)
    for i in range(6):
        if heat:
            wave=[]
            for j in range(18):
                yy=543-j*27
                xx=682+i*56+22*heat*math.sin(spin+j*.34+i)
                wave.append((xx,yy))
            d.line(wave,fill=('#ffb15e','#f46099','#ffe685')[i%3],width=2+round(4*heat))


def dispatch_console(frame, kind, t, pairs, text):
    """Animate the word attack, then send the cassette on the sung 'it'."""
    d=ImageDraw.Draw(frame)
    x=76 if kind=='shop' else 43
    y=145 if kind=='shop' else 208
    shell,metal=('#d7afa0','#83456e') if kind=='shop' else ('#87b6bd','#32536f')
    code,ship='#72ffbe','#ffad60'
    dark='#241735'
    box(d,(x+7,y+9,x+218,y+132),dark,dark,13)
    box(d,(x,y,x+211,y+124),shell,dark,12,4)
    box(d,(x+12,y+13,x+198,y+78),'#22213f',metal,5,4)
    box(d,(x+12,y+88,x+198,y+111),metal,dark,4,2)
    for i,((word,onset,_),(_,confirm,end)) in enumerate(pairs):
        is_code=word.lower()=='code'
        lamp=code if is_code else ship
        active=onset<=t<end
        left=x+19+i*44
        pressed=confirm<=t<confirm+.12
        d.rectangle((left,y+92+3*pressed,left+33,y+104),fill=lamp if active else '#3f3453',outline=dark,width=2)
        if is_code and onset<=t:
            for block in range(6):
                threshold=onset+block*(confirm-onset)/6
                if t<threshold:
                    continue
                bx=x+25+i*80+block%3*21
                by=y+22+block//3*18
                d.rectangle((bx,by,bx+15,by+9),fill=code if t<end else '#49726d')
        if not is_code and onset<=t<confirm+.46:
            progress=max(0,(t-confirm)/.46)
            px=x+157-290*progress**1.25
            py=y+55-58*math.sin(math.pi*progress*.88)
            if t>=confirm:
                for streak in range(3):
                    length=(27+streak*14)*(1-progress)
                    d.line((px+32,py+streak*9-8,px+32+length,py+streak*9-8),fill=ship,width=4)
            packet(d,px,py,-.20-progress*.65,text)


def tape(draw,x,y,phase,text):
    box(draw,(x-78,y-45,x+78,y+45),'#302c48','#f6a0d4',9,4)
    d=draw
    d.rectangle((x-63,y-25,x+63,y+3),fill='#df86ae')
    text(d,(x,y-12),'FUNK / SP',18,'#362050',mono=True)
    for dx in (-39,39):
        xx=x+dx
        d.ellipse((xx-14,y+11,xx+14,y+39),fill='#472a57',outline='#c09abc',width=2)
        for j in range(3):
            a=phase+j*TAU/3
            d.line((xx,y+25,xx+11*math.cos(a),y+25+11*math.sin(a)),fill='#fff0c7',width=2)


def sticker(frame, label, center, size, paper, ink, angle, text, width=220):
    piece=Image.new('RGBA',(width,85))
    d=ImageDraw.Draw(piece)
    d.polygon([(4,21),(width-6,9),(width-3,67),(8,76)],fill=ink)
    d.polygon([(3,12),(width-12,5),(width-14,62),(4,70)],fill=paper,
              outline='#faefcd',width=3)
    text(d,(width/2-5,37),label,size,ink)
    im=piece.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
    frame.paste(im,(round(center[0]-im.width/2),round(center[1]-im.height/2)),im)


def timed_details(frame, index, local, rhythm, bass, text, release_dance=False):
    d=ImageDraw.Draw(frame)
    if index in (1,10,22):
        for j in range(2):
            x=(local*(214-j*37)+j*665)%(W+204)-102
            tape(d,x,112+j*340+33*math.sin(local*3),rhythm*3,text)
    elif index in (7,15):
        label='MERGE & DANCE' if index==7 else 'NO ASSEMBLY REQUIRED'
        sticker(frame,label,(230,431+7*math.sin(rhythm)),32 if index==7 else 20,
                '#e9ff3a','#50205c',7*math.sin(rhythm*.5)-8,text,width=265)
        for i in range(3):
            y=(local*(48+i*17)+i*91)%420+105
            x=721+i*82+28*math.sin(local*3+i)
            burst(d,x,y,15+i*4,'#fffa8a','#71354f',rhythm*.4)
    elif index in (11,19):
        for j in range(5):
            travel=(local*.50+j/5)%1
            x=40+travel*890
            y=(132+j*100)*(1-travel)+355*travel+26*math.sin(travel*TAU)
            packet(d,x,y,(travel*2-1)*.36,text)
        if index==11 and local>1.3:
            sticker(frame,'MERGED',(785,122),41,'#c7ff38','#153740',
                    -12+7*math.sin(local*3),text,width=191)
    elif index in (5,13,17):
        for j in range(4):
            progress=(local*.78+j/4)%1
            x=(85 if j%2==0 else 850)+30*math.sin(progress*TAU+j)
            y=630-570*progress
            r=13+progress*21
            d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill='#e8ff40',
                      outline='#26494b',width=3)
        if index==17 and local>1.1 and not release_dance:
            sticker(frame,'RELEASE CLEARED',(184,150),30,'#dcff32','#184b37',
                    8+6*math.sin(rhythm),text,width=249)
    elif index in (12,20):
        for j in range(8):
            x=62+j*122
            y=86+(local*181+j*83)%397
            glyph=('+','#','0','1')[(j+int(rhythm))%4]
            text(d,(x,y),glyph,20,'#fff380','#121d3c',2,mono=True)
    elif index==18:
        for i in range(6):
            x=78+i*162
            y=87+42*math.sin(rhythm*.95+i)
            r=22+25*bass
            d.arc((x-r,y-r,x+r,y+r),185,347,fill='#fffc5a',width=4)
            d.arc((x-r-9,y-r-9,x+r+9,y+r+9),185,347,fill='#eb9ffc',width=3)
    elif index in (8,16):
        for i in range(22):
            angle=i*2.399
            progress=(local*(.44+i%3*.08)+i*.069)%1
            x=480+math.cos(angle)*progress*598
            y=356+math.sin(angle)*progress*430
            r=4+13*progress
            d.polygon([(x-r,y),(x-2,y-2),(x,y-r),(x+2,y-2),(x+r,y),
                       (x+2,y+2),(x,y+r),(x-2,y+2)],fill=('#ff9bb5','#fbefa1','#b8ecfc')[i%3])


def key_stage(frame, beat, bass, attack, steps, text):
    """Paint the finale keyboard in perspective and light the lanes under each dancer."""
    d = ImageDraw.Draw(frame)
    colors = ('#d4ff4e', '#f991e5', '#71edff', '#ffd570')
    horizon = 466
    ground = 720
    rows = (520, 579, 646, ground)
    for lane in range(13):
        left = lane*92-108
        right = left+92
        near_l = 480+(left-480)*1.5
        near_r = 480+(right-480)*1.5
        impact = 0
        for x,y,force in steps:
            depth = (y-horizon)/(ground-horizon)
            center = (left+right)/2
            center = 480+(center-480)*(1+.5*depth)
            impact = max(impact,max(0,1-abs(x-center)/105)*force)
        shade = '#f2cdbd' if lane%2 else '#f7e7c1'
        if impact>.21:
            shade = colors[lane%4]
        points = [(left,horizon),(right,horizon),(near_r,ground),(near_l,ground)]
        d.polygon(points,fill=shade,outline='#29132e',width=3)
        if impact>.24:
            across = (beat*.74+lane*.084)%1
            y = horizon+(ground-horizon)*across
            a = (y-horizon)/(ground-horizon)
            x0 = left+(near_l-left)*a
            x1 = right+(near_r-right)*a
            d.line((x0+2,y,x1-2,y),fill='white',width=3+round(5*impact))
        for y in rows:
            a = (y-horizon)/(ground-horizon)
            x0 = left+(near_l-left)*a
            x1 = right+(near_r-right)*a
            d.line((x0,y,x1,y),fill='#522d5b',width=1)
    for key in (0,1,3,4,5,7,8,10,11,12):
        left = key*92-83
        tip = 480+(left+42-480)*1.23
        d.polygon([(left,horizon),(left+42,horizon),(tip,horizon+115),
                   (tip-52,horizon+115)],fill='#281738',outline='#51265c',width=3)
    level = round((.24 + .42*bass + .34*attack)*11)
    for side in (-1,1):
        x=480+side*409
        box(d,(x-38,57,x+38,343),'#201735','#765e9d',8,3)
        text(d,(x,77),'LEVEL',15,'#fce5cd',mono=True)
        for bar in range(11):
            y=313-bar*20
            shade=colors[min(bar//3,3)] if bar<level else '#4c3258'
            d.rounded_rectangle((x-23,y,x+23,y+12),radius=3,fill=shade)
