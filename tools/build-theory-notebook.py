"""Build editable portrait piano notes: native PPTX objects + SVG page masters."""
from pathlib import Path
import math, json, base64, html, io, shutil
from functools import lru_cache
from PIL import ImageFont
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.xmlchemy import OxmlElement
from notebook_rhythm_audio import RHYTHMS, DOTTED_RHYTHMS, TIED_RHYTHM, TRIPLET_RHYTHM, build_audio

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'output/theory-notebook'
OUT = ROOT / 'output/theory-notebook-v4'
W, H = 900, 1440
INK, BLUE, MUTED = '#354A54', '#426D83', '#77776C'
PAPER, GOLD, LINE = '#FBF6EA', '#AC8038', '#DED8CA'
YELLOW, MINT, LAV, PINK = '#F5E8AC', '#DDEBE4', '#E5DFF0', '#F2DEDC'
COLORS = ['#E9DDE7','#E1E4F3','#DDE9F2','#DDEBE4',YELLOW,'#F5DFCF','#F0DEE8','#DDEDEE','#E8EACF']
GROUPS = ['大字二组','大字一组','大字组','小字组','小字一组','小字二组','小字三组','小字四组','小字五组']
FONT_PATH = ASSETS / 'fonts/Xiaolai-Regular.ttf'
FONT = 'Xiaolai'
pages = []

@lru_cache(maxsize=64)
def sized_font(size):
    return ImageFont.truetype(str(FONT_PATH), round(size))

def width(s, size):
    return sized_font(size).getlength(s)

class Page:
    def __init__(self, title, section, subtitle, title_max_width=744):
        self.title, self.elements = title, []
        pages.append(self)
        self.rect(0,0,W,H,PAPER)
        for y in range(30,H,30):
            for x in range(30,W,30):
                self.ellipse(x,y,1.5,1.5,'#E4DDCF')
        self.line(51,110,51,1325,'#E8C9BC',1.3)
        self.text(76,43,section,24,BLUE)
        title_size=min(57,int(57*title_max_width/max(title_max_width,width(title,57))))
        self.text(76,93,title,title_size)
        self.scribble(78,167,min(700,width(title,title_size)),YELLOW,13)
        self.text(78,190,subtitle,29,MUTED)
        self.line(76,1349,824,1349,LINE,1.4)
        self.text(78,1371,'有问题？欢迎问我！  18694059181',21,MUTED)
        self.text(736,1365,f'{len(pages):02}',32,GOLD)
        # Quiet credits in the header corner and footer whitespace, outside the lesson.
        self.text(644,43,'by 树尔耳',24,'#A1A69B',180,'right')
        self.text(546,1371,'by 树尔耳',21,'#A1A69B',155,'right')
    def rect(self,x,y,w,h,fill,stroke=None,sw=1):
        self.elements.append(dict(t='rect',x=x,y=y,w=w,h=h,fill=fill,stroke=stroke,sw=sw))
    def ellipse(self,x,y,w,h,fill,stroke=None,sw=1):
        self.elements.append(dict(t='ellipse',x=x,y=y,w=w,h=h,fill=fill,stroke=stroke,sw=sw))
    def line(self,x,y,x2,y2,color=INK,sw=2):
        self.elements.append(dict(t='line',x=x,y=y,x2=x2,y2=y2,stroke=color,sw=sw))
    def poly(self,pts,fill=None,stroke=INK,sw=2,close=False):
        self.elements.append(dict(t='poly',pts=pts,fill=fill,stroke=stroke,sw=sw,close=close))
    def text(self,x,y,s,size=32,color=INK,w=None,align='left'):
        self.elements.append(dict(t='text',x=x,y=y,s=s,size=size,color=color,w=w or width(s,size)+12,align=align))
    def para(self,x,y,s,size=32,maxw=730,color=INK,lh=None):
        yy=y
        for segment in s.split('\n'):
            line=''
            for c in segment:
                if line and width(line+c,size)>maxw:
                    self.text(x,yy,line,size,color); yy+=lh or size*1.48;line=''
                line+=c
            self.text(x,yy,line,size,color); yy+=lh or size*1.48
        return yy
    def scribble(self,x,y,w,color=YELLOW,sw=12):
        self.poly([(x,y),(x+w*.28,y-2),(x+w*.61,y+1),(x+w,y-2)],None,color,sw)
    def arrow(self,x,y,x2,y2,color=BLUE):
        self.line(x,y,x2,y2,color,2.4)
        a=math.atan2(y2-y,x2-x)
        for d in [-.5,.5]:self.line(x2,y2,x2-12*math.cos(a+d),y2-12*math.sin(a+d),color,2.4)
    def box(self,y,title,body,fill=MINT,h=145):
        self.rect(76,y,748,h,fill)
        self.text(96,y+16,title,34,BLUE)
        self.para(96,y+66,body,30,708)
    def heading(self,y,s):
        self.scribble(78,y+33,min(width(s,37)+10,720),MINT,15)
        self.text(78,y,s,37)
    def exercise(self,s,y=1245):
        self.line(78,y-13,824,y-13,GOLD,1.2)
        self.para(80,y,'上琴试试  '+s,29,735,BLUE)

class OutlinePen(BasePen):
    def __init__(self,glyphset):super().__init__(glyphset);self.contours=[];self.current=[]
    def _moveTo(self,p):self.current=[p]
    def _lineTo(self,p):self.current.append(p)
    def _curveToOne(self,p1,p2,p3):
        p0=self.current[-1]
        for i in range(1,13):
            t=i/12;u=1-t
            self.current.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
    def _qCurveToOne(self,p1,p2):
        p0=self.current[-1]
        for i in range(1,13):
            t=i/12;u=1-t;self.current.append((u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]))
    def _closePath(self):self.contours.append(self.current);self.current=[]
    def _endPath(self):self._closePath()

music=None
def symbol(p,code,x,baseline,space=18,color=INK):
    gs=music.getGlyphSet();pen=OutlinePen(gs);gs[music.getBestCmap()[code]].draw(pen)
    scale=space*4/music['head'].unitsPerEm
    contours=[[(x+a*scale,baseline-b*scale) for a,b in c] for c in pen.contours]
    p.elements.append(dict(t='glyph',contours=contours,fill=color))

def accidental_text(p,x,y,s,size,color=INK,w=None,align='left'):
    """Use the single double-flat music glyph, retaining the full source label."""
    if '♭♭' not in s:
        p.text(x,y,s,size,color,w,align)
        return
    gs=music.getGlyphSet()
    pen=BoundsPen(gs)
    gs[music.getBestCmap()[0xE264]].draw(pen)
    xmin,ymin,xmax,ymax=pen.bounds
    scale=size*.95/(ymax-ymin)
    advance=(xmax-xmin)*scale+size*.06
    parts=s.split('♭♭')
    total=sum(width(part,size) for part in parts)+(len(parts)-1)*advance
    xx=x+({'center':((w or total)-total)/2,'right':(w or total)-total}.get(align,0))
    first=len(p.elements)
    for i,part in enumerate(parts):
        if part:
            p.text(xx,y,part,size,color)
            xx+=width(part,size)
        if i<len(parts)-1:
            symbol(p,0xE264,xx-xmin*scale,y+size*.99+ymin*scale,
                   scale*music['head'].unitsPerEm/4,color)
            xx+=advance
    for e in p.elements[first:]:e['content_text']=''
    p.elements[first]['content_text']=s

def staff(p,x,y,w,clef='treble',space=18):
    for i in range(5):p.line(x,y+i*space,x+w,y+i*space,'#879291',1.2)
    symbol(p,0xE050 if clef=='treble' else 0xE062,x+8,y+(3 if clef=='treble' else 1)*space,space)

def grand_brace(p,x,y,w,h):
    symbol(p,0xE000,0,0,18)
    e=p.elements[-1]
    pts=[point for contour in e['contours'] for point in contour]
    left=min(a for a,b in pts);right=max(a for a,b in pts)
    top=min(b for a,b in pts);bottom=max(b for a,b in pts)
    e['contours']=[[(x+(a-left)*w/(right-left),y+(b-top)*h/(bottom-top)) for a,b in contour] for contour in e['contours']]

def note(p,x,y,kind='quarter',space=18):
    p.ellipse(x-11,y-7,22,14,INK if kind not in ['half','whole'] else PAPER,INK,2)
    if kind!='whole':p.line(x+10,y,x+10,y-51,INK,2.6)
    if kind in ['eighth','sixteenth']:
        p.poly([(x+10,y-51),(x+27,y-37),(x+28,y-24),(x+21,y-17)],None,INK,3)
    if kind=='sixteenth':p.poly([(x+10,y-38),(x+26,y-25),(x+26,y-13)],None,INK,3)

def pitch(p,x,midi,y,clef='treble',space=18,head_height=None,filled=True):
    # Diatonic C0=0. Bottom lines E4=30, G2=18.
    pcs={0:0,2:1,4:2,5:3,7:4,9:5,11:6}
    idx=(midi//12-1)*7+pcs[midi%12]
    bottom=30 if clef=='treble' else 18
    yy=y+space*4-(idx-bottom)*space/2
    head_w,head_h=(22,14) if head_height is None else (head_height*1.45,head_height)
    ledger_half=18 if head_height is None else head_w*.75
    if idx<bottom:
        for d in range(bottom-2,idx-1,-2):p.line(x-ledger_half,y+4*space-(d-bottom)*space/2,x+ledger_half,y+4*space-(d-bottom)*space/2,INK,1.6)
    if idx>bottom+8:
        for d in range(bottom+10,idx+1,2):p.line(x-ledger_half,y+4*space-(d-bottom)*space/2,x+ledger_half,y+4*space-(d-bottom)*space/2,INK,1.6)
    # stem direction follows middle line
    p.ellipse(x-head_w/2,yy-head_h/2,head_w,head_h,INK if filled else PAPER,None if filled else INK,2)
    down=idx>=bottom+4
    stem_x=x-head_w/2+1 if down else x+head_w/2-1
    stem_length=45 if head_height is None else head_height*2.5
    p.line(stem_x,yy,stem_x,yy+stem_length if down else yy-stem_length,INK,2)
    return yy

def tertian_chord(p,x,y,midis,space=15):
    """Draw a treble chord of natural notes in stacked thirds with one up-stem."""
    steps={0:0,2:1,4:2,5:3,7:4,9:5,11:6}
    indices=[(m//12-1)*7+steps[m%12] for m in midis]
    positions=[y+4*space-(idx-30)*space/2 for idx in indices]
    head_h=space*1.04;head_w=head_h*1.45
    ledgers=set()
    for idx in indices:
        if idx<30:ledgers.update(range(28,idx-1,-2))
        if idx>38:ledgers.update(range(40,idx+1,2))
    for idx in sorted(ledgers):
        yy=y+4*space-(idx-30)*space/2
        p.line(x-head_w*.8,yy,x+head_w*.8,yy,INK,1.4)
    for yy in positions:p.ellipse(x-head_w/2,yy-head_h/2,head_w,head_h,INK)
    p.line(x+head_w/2-1,max(positions),x+head_w/2-1,min(positions)-3.5*space,INK,2)


def audio_button(p,example,x,y):
    p.rect(x,y,205,46,MINT)
    p.text(x+35,y+10,f'听示范 · {example["bpm"]}',23,BLUE)
    p.elements[-1]['audio']=example['filename']
    p.elements[-1]['audio_name']=example['name']
    p.elements[-1]['attachment_position']=[x+6,y+11]
    p.elements[-1]['button_rect']=[x,y,205,46]

def pitch_name(midi):
    letter=['C','','D','','E','F','','G','','A','','B'][midi%12]
    octave=midi//12-1
    if octave<2:return letter+'₀₁₂'[2-octave]
    if octave==2:return letter
    return letter.lower()+('' if octave==3 else '⁰¹²³⁴⁵'[octave-3])


def piano(p,x,y,w,h,start=60,end=71,labels=True,group_colors=False,active=(),solfege=False,mark_middle=True):
    white=[m for m in range(start,end+1) if m%12 in [0,2,4,5,7,9,11]]
    kw=w/len(white);coords={}
    for i,m in enumerate(white):
        xx=x+i*kw;g=m//12-1
        fill=COLORS[g] if group_colors else '#FFFDF7'
        if m==60 and mark_middle:fill=YELLOW
        if m in active:fill=MINT
        p.rect(xx,y,kw,h,fill,'#727C79',1.3);coords[m]=xx+kw/2
        if m==60 and mark_middle:p.rect(xx+1,y+h-12,kw-2,11,GOLD)
        if labels:
            name=['do','','re','','mi','fa','','sol','','la','','si'][m%12] if solfege else pitch_name(m)
            p.text(xx,y+h*.64 if solfege else y+h-44,name,26,INK,kw,'center')
    for i,m in enumerate(white):
        if m%12 in [0,2,5,7,9] and m+1<=end:
            xx=x+(i+1)*kw-kw*.31;p.rect(xx,y,kw*.62,h*.59,'#425059')
    return coords

def table(p,y,headers,rows,widths,rowh=69,size=30,colors=None,header_size=29):
    x=78
    for h,w in zip(headers,widths):p.rect(x,y,w,55,MINT);p.text(x+12,y+10,h,header_size,BLUE);x+=w
    for i,row in enumerate(rows):
        x=78; yy=y+55+i*rowh
        if colors:p.rect(78,yy,sum(widths),rowh,colors[i])
        for j,(s,w) in enumerate(zip(row,widths)):
            lines=str(s).split('\n')
            top=yy+(rowh-size*1.12-(len(lines)-1)*size*1.3)/2
            for k,line in enumerate(lines):p.text(x+12,top+k*size*1.3,line,size)
            x+=w
        p.line(78,yy+rowh,78+sum(widths),yy+rowh,LINE,1)

def key_distance_example(p,x,y,start,end,pair,caption,label):
    """Draw real neighboring keys and mark the two compared pitches."""
    w,h=200,128
    key_width=w/3
    keyboard_width=key_width*sum(m%12 in [0,2,4,5,7,9,11] for m in range(start,end+1))
    coords=piano(p,x+(w-keyboard_width)/2,y,keyboard_width,h,start,end,False,mark_middle=False)
    points=[]
    for midi in pair:
        if midi in coords:
            points.append((coords[midi],y+h-25))
        else:
            points.append((coords[midi-1]+key_width/2,y+44))
    p.text(x-10,y-39,caption,23,BLUE,w+20,'center')
    for xx,yy in points:
        p.line(xx,yy,x+w/2,y+h+36,GOLD,2.2)
        p.ellipse(xx-5,yy-5,10,10,GOLD)
    p.text(x,y+h+45,label,29,BLUE,w,'center')

def group_panel(p,top,octave,clef='bass',shift=0):
    fill=COLORS[octave]
    p.rect(76,top,748,440,fill)
    p.text(96,top+14,GROUPS[octave],35,BLUE)
    p.text(500,top+18,pitch_name(12*(octave+1))+' — '+pitch_name(12*(octave+1)+11),30,BLUE)
    sy=top+95
    # An aligned grand staff, its vertical separation preserves the central-C bridge.
    staff(p,105,sy,687,'treble',16);staff(p,105,sy+96,687,'bass',16)
    p.line(101,sy,101,sy+160,INK,2)
    mids=[12*(octave+1)+n for n in [0,2,4,5,7,9,11]]
    coords=piano(p,195,top+340,588,88,mids[0],mids[-1],True,True,solfege=True)
    for m in mids:
        xx=coords[m];yy=pitch(p,xx,m,sy if clef=='treble' else sy+96,clef,16)
        p.line(xx,yy+15,xx,top+298,'#A8ADA1',1)
        p.text(xx-35,top+306,pitch_name(m),25,BLUE,70,'center')

def augmented_diminished_intervals():
    p=Page('拓展：增音程与减音程','03  /  音程的判断方法','度数看写法，性质看半音距离。',title_max_width=535)
    p.rect(650,55,174,210,YELLOW)
    p.para(664,69,'我知道你可能有点晕，但你先别晕，一个个弄清，重点掌握三度的大小增减！',21,146,BLUE,lh=26)
    p.heading(252,'① 判断方法：先数，再比')
    p.para(80,309,'1. 暂不看升降号，按唱名顺序数度数，起点和终点都算。\n2. 把升降号算进去，数两个音之间实际相隔几个半音。\n3. 对照前页：同度数的纯、大、小音程，差了几个半音？',24,744,lh=34)

    p.heading(440,'② 度数不变，看半音增减')
    for x,title,body,fill in [
        (78,'四、五、八度','纯 + 1 个半音 = 增\n纯 − 1 个半音 = 减',MINT),
        (462,'二、三、六、七度','大 + 1 个半音 = 增\n小 − 1 个半音 = 减',LAV)]:
        p.rect(x,498,360,149,fill)
        p.text(x+18,512,title,28,BLUE)
        p.para(x+18,559,body,27,324,lh=37)
    p.text(80,665,'记住：大 → 小 → 减，要缩小两次，才从“大”变成“减”。',24,BLUE)

    p.heading(716,'③ 跟着例子判断一次')
    table(p,771,['由低到高','先数度数','再比半音','结论'],[
        ['do → 升 fa','四度','6，比纯四度 5 多 1','增四度'],
        ['do → 降 sol','五度','6，比纯五度 7 少 1','减五度'],
        ['do → 升 re','二度','3，比大二度 2 多 1','增二度'],
        ['升 do → 降 mi','三度','2，比小三度 3 少 1','减三度']],
        [232,146,264,102],61,23)

    p.text(80,1099,'同样的琴键，也可能有不同名字',30,BLUE)
    x,y,w,h=98,1171,270,100
    coords=piano(p,x,y,w,h,60,71,False,active=(60,),mark_middle=False)
    kw=w/7
    shared=(coords[65]+coords[67])/2
    p.rect(shared-kw*.31,y,kw*.62,h*.59,GOLD)
    p.text(coords[60]-24,y+68,'do',23,BLUE,48,'center')
    p.text(shared-90,1139,'升 fa / 降 sol',22,GOLD,180,'center')
    p.line(shared,1163,shared,y+15,GOLD,1.7)
    p.para(406,1173,'do–升 fa：增四度，6 半音。\ndo–降 sol：减五度，6 半音。\n钢琴上按同一对键，名称仍不同。',24,418,lh=35)
    p.text(80,1306,'有升号不一定是增音程，有降号也不一定是减音程。',25,BLUE)


def key_signature_lesson():
    p=Page('调与调号：先认大调','05  /  拓展 · 认识调号','')
    p.text(80,207,'调：音乐围绕哪个主音、按什么调式组织。',26)
    p.text(80,250,'调号：谱号后的一组升降号，规定默认升降的音。',26)
    p.text(80,296,'同名音的各个八度都适用；遇临时记号，再按临时记号弹。',23,MUTED)

    p.heading(359,'① 升号调：看最后一个升号')
    p.text(80,420,'顺序：♯F  ♯C  ♯G  ♯D  ♯A  ♯E  ♯B',30,BLUE)
    p.text(80,463,'口诀：fa do sol re la mi si；有几个，就取前几个。',25)
    p.rect(78,514,744,116,YELLOW)
    p.text(98,535,'最后一个升号音，再升半音 = 大调主音。',29,BLUE)
    p.text(98,582,'例：♯F、♯C → 最后是 ♯C → 升半音到 D → D 大调。',24)

    p.heading(690,'② 降号调：看倒数第二个')
    p.text(80,751,'顺序：♭B  ♭E  ♭A  ♭D  ♭G  ♭C  ♭F',30,BLUE)
    p.text(80,794,'口诀：si mi la re sol do fa；顺序与升号相反。',25)
    p.rect(78,845,744,116,MINT)
    p.text(98,866,'倒数第二个降号音（带降号）= 大调主音。',28,BLUE)
    p.text(98,913,'例：♭B、♭E、♭A → 倒数第二个是 ♭E → 降 E 大调。',24)

    # Share the count row so the two rules have clearer breathing room.
    for y,label,values in [
        (1028,'升降号个数',['1','2','3','4','5','6','7']),
        (1072,'升号大调',['G','D','A','E','B','F♯','C♯']),
        (1116,'降号大调',['F','B♭','E♭','A♭','D♭','G♭','C♭'])]:
        p.text(80,y,label,24,BLUE)
        for i,value in enumerate(values):p.text(220+i*86,y,value,27,INK,86,'center')
    p.text(80,1190,'特例：无升降号是 C 大调；仅一个降号是 F 大调。',27,BLUE)
    p.para(80,1260,'以上口诀先找大调，相同调号也可能对应关系小调。\n如无升降号也可能是 A 小调，要结合旋律、和声判断。',23,744,MUTED,lh=34)


def lesson_score(p,y,midis,labels,sharps=0,accidentals=None,tie=None,flats=0,octave_dots=()):
    """Two complete 4/4 bars; pitches describe written natural-note positions."""
    space=18
    staff(p,98,y,726,'treble',space)
    # Standard treble key-signature positions: F5, C5, G5.
    for i,step in enumerate([0,1.5,-.5][:sharps]):
        symbol(p,0xE262,164+i*23,y+step*space,space,BLUE)
    # Standard treble flat-signature positions: B4, E5, A4.
    for i,step in enumerate([2,.5,2.5][:flats]):
        symbol(p,0xE260,164+i*23,y+step*space,space,BLUE)
    signature_count=sharps+flats
    meter_x=164+signature_count*23+(10 if signature_count else 0)
    symbol(p,0xE084,meter_x,y+space,space)
    symbol(p,0xE084,meter_x,y+3*space,space)
    left=280 if signature_count else 210
    beat_width=(824-left)/8
    xs=[left+(i+.5)*beat_width for i in range(8)]
    ys=[]
    for i,(x,midi,label) in enumerate(zip(xs,midis,labels)):
        yy=pitch(p,x,midi,y,space=space,head_height=17)
        ys.append(yy)
        if accidentals and i in accidentals:
            symbol(p,{'sharp':0xE262,'flat':0xE260,'natural':0xE261}[accidentals[i]],x-31,yy,space,BLUE)
        p.text(x-34,y+111,label,19,BLUE,68,'center')
        if i in octave_dots:
            p.ellipse(x-2.3,y+105,4.6,4.6,BLUE)
    for x in [left+beat_width*4,824]:p.line(x,y,x,y+4*space,INK,1.5)
    p.line(819,y,819,y+4*space,INK,1)
    if tie:
        a,b=tie
        x1,x2=xs[a]+5,xs[b]-5
        baseline=max(ys[a],ys[b])+15
        p.poly([(x1+(x2-x1)*t/20,baseline+12*math.sin(math.pi*t/20)) for t in range(21)],None,BLUE,2.4)


def accidental_practice():
    p=Page('调号与临时记号：位置与用法','05  /  从符号到真实谱面','同样是升降号，写在哪里，决定它怎样起作用。')
    p.heading(258,'① 在同一行谱上找一找')
    p.text(140,332,'调号',28,BLUE)
    p.text(321,332,'临时还原号',28,BLUE)
    p.rect(154,378,62,120,YELLOW)
    p.rect(346,439,35,65,LAV)
    lesson_score(p,406,[65,65,65,65,65,65,72,72],
                 ['升 fa','fa','fa','fa','升 fa','升 fa','升 do','升 do'],
                 sharps=2,accidentals={1:'natural'})
    p.arrow(181,370,185,397)
    p.arrow(370,370,360,440)
    p.text(80,566,'谱下写的是实际要弹的音；每个音符一拍，每小节四拍。',23,MUTED)

    for x,title,body,fill in [
        (78,'调号放在谱号后','开头：谱号 → 调号 → 拍号。\n这里的 fa、do 默认都升。',YELLOW),
        (462,'临时记号放在符头左侧','紧贴要改变的那个音，\n还原号让这里的升 fa 变回 fa。',LAV)]:
        p.rect(x,623,360,156,fill)
        p.text(x+16,639,title,27,BLUE)
        p.para(x+16,689,body,23,328,lh=32)

    p.heading(835,'② 先看调号，再看临时记号')
    p.para(80,900,'问：第一个 fa 前没有升号，为什么要升？\n答：调号已经规定 fa 要升，不必在每个 fa 前重写。',26,744,lh=38)
    p.para(80,1009,'问：第二个 fa 写了还原号，后面两个 fa 呢？\n答：同小节、同八度，后面也弹还原后的 fa。',26,744,lh=38)
    p.para(80,1118,'问：跨过小节线，fa 又怎么弹？\n答：临时还原号到小节线结束，重新按调号弹升 fa。',26,744,lh=38)
    p.rect(78,1238,744,87,MINT)
    p.para(98,1251,'调号跨小节有效，同名音的各个八度都适用；\n直到调号改变。临时记号的范围更小，下一页接着看。',24,704,lh=33)

    p=Page('临时记号：管到哪里？','05  /  同小节 · 同八度 · 延音线','以下谱例均无升降调号；谱下标出实际弹奏的音。')
    p.heading(249,'① 同小节延续，遇新记号就更新')
    lesson_score(p,342,[65]*8,['升 fa','升 fa','fa','fa','fa','fa','fa','fa'],
                 accidentals={0:'sharp',2:'natural'})
    p.para(80,505,'第一个升号管到后面的同八度 fa；第三个音遇还原号，\n从这里改弹 fa。过小节线，按调号重新判断。',25,744,lh=36)

    p.heading(613,'② 同名但不同八度，不跟着改变')
    lesson_score(p,707,[65,77,65,77,65,77,65,77],
                 ['升 fa','fa','升 fa','fa','fa','fa','fa','fa'],
                 accidentals={0:'sharp'},octave_dots=(1,3,5,7))
    p.para(80,870,'这一小节只有较低的 fa 被升高，高一个八度的 fa 不受影响。\n下一小节，较低的 fa 也恢复；调号的升降才跨八度通用。',25,744,lh=36)

    p.heading(978,'③ 跨小节延音，连住的音不变音高')
    lesson_score(p,1072,[65]*8,['fa','fa','fa','升 fa','保持','fa','fa','fa'],
                 accidentals={3:'sharp',5:'natural'},tie=(3,4))
    p.para(80,1240,'第四拍的升 fa 延续到下一小节第一拍，不重弹、不变音高。\n连线结束后，本例写还原号，明确后面的音弹 fa。',25,744,lh=36)


def key_signature_practice():
    p=Page('升号调：跟着谱例认大调','05  /  两个真实谱例 · D 大调与 A 大调','先按大调判断；这里的 do、re、mi 都用固定唱名。')
    for top,number,sharps,midis,labels,steps,summary in [
        (266,'一',2,[62,64,65,67,69,71,72,74],
         ['re','mi','升 fa','sol','la','si','升 do','re'],
         ['① 从左到右，两个升号：升 fa、升 do。',
          '② 最后是升 do；在琴键上向右升半音，来到 re。',
          '③ re 的音名是 D，所以这是 D 大调的调号。'],
         '实际弹谱：这一段的 fa、do 都要升，其他音照常弹。'),
        (796,'二',3,[69,71,72,74,76,77,79,81],
         ['la','si','升 do','re','mi','升 fa','升 sol','la'],
         ['① 从左到右，三个升号：升 fa、升 do、升 sol。',
          '② 最后是升 sol；在琴键上向右升半音，来到 la。',
          '③ la 的音名是 A，所以这是 A 大调的调号。'],
         '实际弹谱：这一段的 fa、do、sol 都要升。')]:
        p.heading(top,f'例{number}  问：这是什么大调的调号？')
        lesson_score(p,top+99,midis,labels,sharps=sharps)
        p.text(80,top+251,'答：按三个步骤来判断。',27,BLUE)
        for i,line in enumerate(steps):p.text(80,top+299+i*39,line,25)
        p.rect(78,top+432,744,54,YELLOW if sharps==2 else MINT)
        p.text(94,top+448,summary,23,BLUE)
    p.text(80,1315,'同一调号也可能用于关系小调；此页先练大调的判断方法。',21,MUTED)

    p=Page('降号调：跟着谱例认大调','05  /  两个真实谱例 · 降 B 大调与降 E 大调','先按大调判断；这里的 do、re、mi 都用固定唱名。')
    for top,number,flats,midis,labels,steps,summary in [
        (266,'一',2,[71,72,74,76,77,79,81,83],
         ['降 si','do','re','降 mi','fa','sol','la','降 si'],
         ['① 从左到右，两个降号：降 si、降 mi。',
          '② 倒数第二个是降 si，它就是大调的主音。',
          '③ 降 si 的音名是 B♭，所以这是降 B 大调的调号。'],
         '实际弹谱：这一段的 si、mi 都要降，其他音照常弹。'),
        (796,'二',3,[64,65,67,69,71,72,74,76],
         ['降 mi','fa','sol','降 la','降 si','do','re','降 mi'],
         ['① 从左到右，三个降号：降 si、降 mi、降 la。',
          '② 倒数第二个是降 mi，它就是大调的主音。',
          '③ 降 mi 的音名是 E♭，所以这是降 E 大调的调号。'],
         '实际弹谱：这一段的 si、mi、la 都要降。')]:
        p.heading(top,f'例{number}  问：这是什么大调的调号？')
        lesson_score(p,top+99,midis,labels,flats=flats)
        p.text(80,top+251,'答：按三个步骤来判断。',27,BLUE)
        for i,line in enumerate(steps):p.text(80,top+299+i*39,line,25)
        p.rect(78,top+432,744,54,YELLOW if flats==2 else MINT)
        p.text(94,top+448,summary,23,BLUE)
    p.text(80,1315,'仅一个降号时是 F 大调；同调号也可能用于关系小调。',21,MUTED)


def chord_roles_and_routes(p):
    p.text(80,262,'七个和弦的作用',32,BLUE)
    table(p,308,['和弦','级数','常见作用','色彩倾向','优先练习去向'],[
        ['C','I','主功能\n出发、落稳','明亮、安定','F、Dm、G\nAm、Em'],
        ['Dm','ii','下属／属前功能\n准备走向属','柔和、有推进感','G、Bdim'],
        ['Em','iii','主功能延伸\n连接其他和弦','含蓄、较暗','Am'],
        ['F','IV','下属功能\n展开，也可回主','舒展、开阔','G、Dm、C'],
        ['G','V','属功能\n引向主和弦','明亮、期待回应','C、Am'],
        ['Am','vi','主功能延伸\n承接属后继续展开','柔和、较暗','Dm、F、G'],
        ['Bdim','vii°','属功能\n引向主和弦','紧张、不稳定','C'],
    ],[76,76,204,174,214],68,21)
    p.scribble(80,939,width('常用走向',30)+10,MINT,10)
    p.text(80,908,'常用走向',30)
    p.text(80,959,'① 下属推向属',25,BLUE)
    p.text(80,995,'F → G；Dm → G',24)
    p.text(80,1027,'Dm → Bdim；F → Dm → G',23)
    p.text(474,959,'② 回归与延续',25,BLUE)
    p.text(474,995,'G → C；Bdim → C',24)
    p.text(474,1027,'F → C；G → Am',24)

    p.text(80,1072,'③ 从基本回归，到延长过程',25,BLUE)
    p.text(80,1110,'C → F → G → C；C → Dm → G → C',24)
    p.text(80,1144,'C → Am → F → G → C',24)
    p.text(80,1178,'C → Em → Am → Dm → G → C',24)
    p.text(80,1212,'连接链：Em → Am → Dm → G → C（3 → 6 → 2 → 5 → 1）',21,BLUE)
    p.text(80,1255,'④ 风格拓展：G → F（流行、摇滚中也常见）',23,BLUE)
    p.para(80,1295,'表中为优先练习接法，不是全部允许名单；色彩不等于功能。\n实际配歌时，结合旋律、低音及前后连接判断。',20,744,MUTED,lh=26)


def accompaniment_workshop():
    """Practical triad lessons distilled from the supplied reference screenshots."""
    p=Page('和弦分组与基础接法','04  /  即兴伴奏 · 分组与接法','')
    p.scribble(80,233,width('和弦分组',32)+10,MINT,9)
    p.text(80,200,'和弦分组',32,BLUE)
    key_x,key_y,key_w,key_h=205,253,70,128
    for i in range(7):
        p.rect(key_x+i*key_w,key_y,key_w,key_h,'#FFFDF6','#879291',1.2)
    for boundary in [1,2,4,5,6]:
        p.rect(key_x+boundary*key_w-19,key_y,38,68,INK)
    for i,(note_name,roman) in enumerate(zip(['C','D','E','F','G','A','B'],['I','II','III','IV','V','VI','VII'])):
        x=key_x+i*key_w
        p.text(x,325,note_name,24,INK,key_w,'center')
        p.text(x,354,roman,22,BLUE,key_w,'center')
        p.text(x,393,['一级','二级','三级','四级','五级','六级','七级'][i],22,BLUE,key_w,'center')

    # The user's three-group mnemonic, not a universal harmonic-function model.
    labels=['核心和弦','大臣一','大臣二']
    for label,y in zip(labels,[512,569,615]):
        p.text(94,y,label,22,BLUE)
    for i,(group,core,role,chords,fill) in enumerate([
        ('主功能组','C','一级主和弦',['Am（六级）','Em（三级）'],YELLOW),
        ('下属功能组','F','四级下属和弦',['Dm（二级）','Am（六级）'],MINT),
        ('属功能组','G','五级属和弦',['Em（三级）','Bdim（七级）'],LAV)]):
        x=206+i*207
        p.rect(x,445,194,34,fill)
        p.text(x,450,group,24,BLUE,194,'center')
        p.rect(x,489,194,64,fill)
        p.text(x,491,core,24,INK,194,'center')
        p.text(x,524,role,22,INK,194,'center')
        for y,ch in zip([561,607],chords):
            p.rect(x,y,194,38,fill)
            p.text(x,y+8,ch,22,INK,194,'center')

    p.text(80,670,'基础规则 · 本组练习的接法约定',30,BLUE)
    for y,title,body,fill,height in [
        (724,'规则一','主、下属、属和弦中，要么找平级，要么找大臣。',YELLOW,132),
        (880,'规则二','大臣之间，大臣二只能找大臣一，\n大臣一只能找大臣一。',MINT,158),
        (1060,'规则三','大臣中，只有大臣一能找三个核心和弦\n（主、下属、属和弦）。',LAV,158)]:
        p.box(y,title,body,fill,h=height)
    p.para(80,1240,'以上三条用于本组练习，不是所有和弦进行的通用限制。\n下一页的常用走向按实际和声用法理解。',23,744,MUTED,lh=34)

    p=Page('和弦作用与常用走向','04  /  即兴伴奏 · 从作用到连接','先看作用，再把和弦连起来试弹。')
    chord_roles_and_routes(p)

    p=Page('和弦进行、转位与低音连接','04  /  即兴伴奏 · 从背顺序到会连接','')
    p.text(80,193,'以下以 C 大调为例，数字表示和弦级数，不是单个音。',24,MUTED)
    p.text(80,231,'1＝C，2＝Dm，3＝Em，4＝F，5＝G，6＝Am，7＝Bdim。',24,BLUE)
    p.heading(288,'① 两条常用模板')
    p.text(80,349,'卡农式：15634145',42,BLUE)
    p.text(80,409,'流行曲：4536251',42,BLUE)
    p.heading(482,'② 让低音走得更顺')
    p.text(80,540,'第一类：根音原位',29,BLUE)
    p.para(80,580,'根音做最低音，最简单，听起来稳重。\n例：C 的低音弹 do，F 的低音弹 fa。',25,744,lh=33)
    p.text(80,661,'第二类：第一转位',29,BLUE)
    p.para(80,701,'让三音做最低音，换和弦时可减少低音跳跃，\n让走位更顺，提升左手连贯性。',25,744,lh=33)
    p.text(80,782,'第三类：连接低音',29,BLUE)
    p.para(80,822,'从一个和弦走向下一个和弦时，用短暂的连接音\n带出低音的方向，让衔接更顺畅、不干瘪。',25,744,lh=33)
    p.text(80,894,'例：C 接 F，低音用 do–re–mi 接到 fa。',24,BLUE)
    p.text(80,954,'C/E：C 表示 C 和弦，E 表示最低音 mi；斜线不是除号。',24,BLUE)
    table(p,1005,['整个和弦的最低音','和弦位置','写法','由低到高的例子'],[
        ['do：根音在最下面','原位','C','do–mi–sol'],
        ['mi：三音在最下面','第一转位','C/E','mi–sol–do'],
        ['sol：五音在最下面','第二转位','C/G','sol–do–mi']],
        [280,135,103,226],56,23,header_size=24)
    p.text(80,1250,'同理，C/G 是 C 和弦，以 sol（G）为最低音。',24,BLUE)
    p.para(80,1290,'表中只是排列例子，跨到下组同名音时向右找；双手合起来判断最低音。\n低音线只是候选，仍要与旋律一起试弹。',20,744,MUTED,lh=26)


def accompaniment_patterns():
    """Compare three textures using exactly the same voicing in each column."""
    p=Page('左手伴奏：三种常用弹法','04  /  先把左手练稳','高音谱号、4/4 拍；三行按相同小节上下对照。')
    voicings=[
        ('C · 原位',(60,64,67),YELLOW),
        ('C/G · 第二转位',(67,72,76),MINT),
        ('C（省略三音）',(60,67,72),LAV)]
    space=16
    left,right=212,824
    bar_width=(right-left)/3
    beat_width=bar_width/4

    def draw_event(x,sy,midis,duration):
        # Natural pitches, one shared stem; half notes are hollow, quarters solid.
        steps={0:0,2:1,4:2,5:3,7:4,9:5,11:6}
        indices=[(m//12-1)*7+steps[m%12] for m in midis]
        positions=[sy+4*space-(idx-30)*space/2 for idx in indices]
        head_h=space*.9
        head_w=head_h*1.45
        ledgers=set()
        for idx in indices:
            if idx<30:ledgers.update(range(28,idx-1,-2))
            if idx>38:ledgers.update(range(40,idx+1,2))
        for idx in sorted(ledgers):
            yy=sy+4*space-(idx-30)*space/2
            p.line(x-head_w*.8,yy,x+head_w*.8,yy,INK,1.4)
        for yy in positions:
            p.ellipse(x-head_w/2,yy-head_h/2,head_w,head_h,
                      PAPER if duration==2 else INK,INK if duration==2 else None,2)
        down=min(indices)+max(indices)>=68
        stem_x=x-head_w/2+1 if down else x+head_w/2-1
        start=min(positions) if down else max(positions)
        end=max(positions)+3.5*space if down else min(positions)-3.5*space
        p.line(stem_x,start,stem_x,end,INK,2)

    for row,(title,description) in enumerate([
        ('① 柱式：和弦音同时弹','二分音符：整组同时按下，保持两拍；每小节弹两次。'),
        ('② 半分解：最低音与其余音交替','四分音符：先弹最低音，再把上面两个音一起弹。'),
        ('③ 全分解：和弦音逐个弹','四分音符：按低音 → 中间音 → 高音 → 中间音的顺序弹。')]):
        top=240+row*320
        sy=top+159
        p.heading(top,title)
        p.text(80,top+54,description,24,BLUE)
        staff(p,90,sy,right-90,'treble',space)
        symbol(p,0xE084,160,sy+space,space)
        symbol(p,0xE084,160,sy+3*space,space)
        for bar,(label,midis,fill) in enumerate(voicings):
            x0=left+bar*bar_width
            p.rect(x0+4,top+87,bar_width-8,32,fill)
            p.text(x0,top+92,label,21,BLUE,bar_width,'center')
            low,middle,high=midis
            if row==0:
                events=[(0,2,midis),(2,2,midis)]
            elif row==1:
                events=[(0,1,(low,)),(1,1,(middle,high)),(2,1,(low,)),(3,1,(middle,high))]
            else:
                events=[(beat,1,(midi,)) for beat,midi in enumerate((low,middle,high,middle))]
            assert sum(duration for _,duration,_ in events)==4
            for beat,duration,notes in events:
                draw_event(x0+(beat+.5)*beat_width,sy,notes,duration)
            for beat in range(4):
                p.text(x0+beat*beat_width,sy+119,str(beat+1),20,BLUE,beat_width,'center')
            end=x0+bar_width
            p.line(end,sy,end,sy+4*space,INK,2.5 if bar==2 else 1.5)
        p.line(right-5,sy,right-5,sy+4*space,INK,1)

    p.text(80,1215,'上下看同一小节：只改变弹法，使用的音和音区不变。',24,MUTED)
    p.text(80,1251,'第三小节省略三音，并把根音重复高一个八度。',24,MUTED)
    p.exercise('每行三小节，先慢弹，再连续循环。',1300)


def make_pages():
    p=Page('钢琴小白的学霸笔记','VOL. 01  /  从识谱到伴奏','把音找对，把拍数稳，再给旋律配上颜色。')
    p.text(90,279,'先记住这条路线',43,BLUE)
    # a vertical branching map with warm highlighter nodes
    for i,(title,body,fill) in enumerate([
        ('01  找到音','键盘 ↔ 大谱表：同一个音，两种坐标',YELLOW),
        ('02  数准拍','节拍是格子，节奏是格子里的长短',MINT),
        ('03  叠成和弦','两个音看距离，三个音先学三和弦',LAV),
        ('04  配上伴奏','选和弦 → 选织体 → 接顺 → 弹稳',PINK)]):
        y=368+i*171
        p.rect(105,y,690,125,fill);p.text(127,y+12,title,39);p.text(127,y+70,body,29)
        if i<3:p.arrow(451,y+130,450,y+162)
    p.rect(76,1104,748,230,MINT)
    p.text(96,1120,'这本笔记怎么用？',34,BLUE)
    p.text(96,1170,'一次一页，读完就摸琴',30)
    for y,label,values in [(1214,'唱名：',['do','re','mi','fa','sol','la','si']),
                           (1254,'音名：',[pitch_name(m) for m in [60,62,64,65,67,69,71]])]:
        p.text(96,y,label,30)
        for i,value in enumerate(values):
            p.text(210+i*83,y,value,30,INK,76,'center')
    p.text(96,1296,'大脑底层代码植入中 loading...',26,w=708,align='right')

    p=Page('键盘地图：认识音组','01  /  键盘与音组','')
    p.para(78,224,'七个白键为一组\n每组黑键规律：2+3\n从两个黑键左边的白键，到三个黑键右边的白键',28)
    coords=piano(p,78,394,744,100,21,108,False,True)
    for octave in range(1,8):
        first,last,label=12*(octave+1),12*(octave+1)+11,GROUPS[octave]
        center=(coords[first]+coords[last])/2
        p.text(center-50,511,label,20,BLUE,100,'center')
    p.text(78,550,'A₂  最低',24,BLUE);p.text(679,550,'c⁵  最高',24,BLUE)
    cx=coords[60]
    p.arrow(cx,558,cx,499,GOLD)
    p.text(cx-150,573,'中央 c¹ · 弹 do',29,GOLD,300,'center')
    p.heading(653,'你可能会有疑问？')
    p.para(80,715,'组别为什么不能直接叫 1、2、3……组，\n非要分大小字组，麻烦死了！',30)
    p.para(80,837,'我猜可能是低音比较厚重所以用大字，\n高音比较轻盈所以用小字叭',29,735,lh=43)
    p.rect(76,967,748,140,MINT)
    p.para(95,990,'弹琴分清音区就行，名字了解即可，\n今天记住小字一组的中央 c¹ 就是 100 分！',29,708,lh=48)
    p.rect(76,1150,748,70,YELLOW)
    p.text(95,1169,'现在在真琴上找，按一下中央 c¹，弹 do',31,BLUE)
    p.para(80,1260,'字母有点绕也没关系～先分清一组一组的键，\n找到中央 c¹ 就很棒了，其他名称慢慢眼熟就好。',27,735,BLUE)

    p=Page('认识五线谱','01  /  从键盘走到五线谱','线和间，都从下往上数。')
    treble_y,bass_y,space=360,840,30
    staff(p,100,treble_y,612,'treble',space)
    staff(p,100,bass_y,612,'bass',space)
    # Both staves stand independently: no brace or joining vertical line.
    p.text(195,269,'高音谱号',30,BLUE)
    p.arrow(186,299,163,312,BLUE)
    p.text(82,745,'低音谱号',30,BLUE)
    p.arrow(135,795,129,826,BLUE)
    ordinals=['一','二','三','四','五']
    for i,ordinal in enumerate(ordinals):
        yy=treble_y+(4-i)*space
        p.arrow(746,yy,708,yy,BLUE)
        p.text(758,yy-12,'第'+ordinal+'线',24,BLUE)
    for i,ordinal in enumerate(ordinals[:4]):
        yy=bass_y+(3.5-i)*space
        p.arrow(746,yy,704,yy,BLUE)
        p.text(758,yy-12,'第'+ordinal+'间',24,BLUE)
    for n,ordinal in [(1,'一'),(2,'二')]:
        yy=treble_y-n*space
        p.line(632,yy,677,yy,INK,1.8)
        p.arrow(720,yy,692,yy,BLUE)
        p.text(731,yy-12,'上加'+ordinal+'线',24,BLUE)
        yy=bass_y+(4+n)*space
        p.line(632,yy,677,yy,INK,1.8)
        p.arrow(720,yy,692,yy,BLUE)
        p.text(731,yy-12,'下加'+ordinal+'线',24,BLUE)
    # One horizontal grid controls note positions and both label rows.
    note_step=68
    note_x=[219+i*note_step for i in range(7)]
    note_midi=[60,62,64,65,67,69,71]
    for x,m in zip(note_x,note_midi):
        pitch(p,x,m,treble_y,'treble',space,head_height=space)
        pitch(p,x,m-12,bass_y,'bass',space,head_height=space)
        if m!=60:p.line(x,542,x,582,'#C3C8BE',1)
        p.line(x,979,x,1034,'#C3C8BE',1)
    p.ellipse(note_x[0]-34,484,68,52,None,GOLD,2.5)
    p.text(note_x[0]-60,547,'中央 c¹',25,GOLD,120,'center')
    for table_y in [590,1042]:
        for row,(label,values) in enumerate([
            ('唱名',['do','re','mi','fa','sol','la','si']),
            ('音名',[pitch_name(m if table_y==590 else m-12) for m in note_midi])]):
            yy=table_y+row*48
            p.rect(78,yy,note_x[0]-note_step/2-78,48,MINT,LINE,1)
            p.text(88,yy+9,label,27,BLUE)
            for x,value in zip(note_x,values):
                fill=YELLOW if table_y==590 and x==note_x[0] else PAPER
                p.rect(x-note_step/2,yy,note_step,48,fill,LINE,1)
                p.text(x-note_step/2,yy+9,value,27,INK,note_step,'center')
    p.para(691,595,'问：这组音在哪\n答：小字一组\n去上一页找找叭！',20,190,BLUE,lh=30)
    p.para(691,1047,'问：这组音又在哪\n答：小字组\n去上一页找找叭！',20,190,BLUE,lh=30)
    p.text(286,765,'这一组在中央 c¹ 左边',28,BLUE)
    p.para(82,1170,'上面从中央 c¹ 起弹；下面从它左边相邻一组的 c 起弹。\n两组都唱 do re mi fa sol la si，下面一组听起来更低。',27,lh=39)
    p.exercise('遮住表格，沿音阶逐个弹；再核对每条线和每个间。',1270)

    p=Page('音组与五线谱（一）','01  /  常用音组对照  A','大字组 · 小字组',title_max_width=558)
    p.text(78,234,'沿竖线找琴键。颜色与整张键盘地图保持一致。',22,MUTED)
    p.para(660,89,'可以与第二页的\n对照颜色看位置',21,164,BLUE,lh=31)
    group_panel(p,272,2,'bass');group_panel(p,759,3,'bass')
    p.exercise('左手从 c 向左找一组 C，弹 C–D–E；再对照谱面。')

    p=Page('音组与五线谱（二）','01  /  常用音组对照  B','小字一组 · 小字二组')
    p.text(78,234,'每组白键都唱：do re mi fa sol la si。',22,MUTED)
    group_panel(p,272,4,'treble');group_panel(p,759,5,'treble')
    p.exercise('右手弹 c¹–e¹–g¹，每次隔一个白键；再在 c² 那组重复。')

    p=Page('认识升号、降号与还原号','01  /  从自然音到变化音','先找到原来的音，再看符号决定弹哪个琴键。')
    p.para(80,252,'黑白键都算：移到紧挨着的下一个琴键，就是半音。',27,744)
    for x,name,code,body,fill in [
        (78,'升号',0xE262,'升高半音\n向右移一个键',YELLOW),
        (332,'降号',0xE260,'降低半音\n向左移一个键',MINT),
        (586,'还原号',0xE261,'取消升降变化\n恢复本来的音高',LAV)]:
        p.rect(x,300,236,180,fill)
        p.text(x+16,307,name,28,BLUE)
        symbol(p,code,x+104,380,19)
        p.para(x+16,412,body,24,204,lh=29)
    p.heading(535,'在琴键上找：升 do')
    coords=piano(p,118,610,658,180,60,71,True,False,solfege=True,mark_middle=False)
    key_width=658/7
    black_center=(coords[60]+coords[62])/2
    p.rect(black_center-key_width*.31,610,key_width*.62,180*.59,GOLD)
    p.para(80,826,'do 向右移动一个半音，落在右边的黑键上。\n这个音叫升 do，图中用金色标出。',26,744,lh=36)
    p.heading(940,'在琴键上找：降 fa')
    piano(p,118,1010,658,180,60,71,True,False,(64,),solfege=True,mark_middle=False)
    p.para(80,1214,'fa 向左移动一个半音，落在绿色的 mi 白键上。\n降 fa = mi。升降号不一定对应黑键。',26,744,lh=36)

    p=Page('认识重升、重降号','01  /  从自然音到变化音','从原来的音出发，连续移动两个半音。')
    for x,name,code,body,fill in [
        (78,'重升号',0xE263,'升高两个半音\n向右连续移两个键',YELLOW),
        (462,'重降号',0xE264,'降低两个半音\n向左连续移两个键',MINT)]:
        p.rect(x,252,360,185,fill)
        p.text(x+18,262,name,28,BLUE)
        symbol(p,code,x+165,334,21)
        p.para(x+18,362,body,25,324,lh=31)
    p.heading(485,'在琴键上找：重升 do 与重降 sol')
    for x,start_note,end_note,path,result in [
        (78,60,62,'do → 升 do → re','重升 do = re'),
        (462,67,65,'sol → 降 sol → fa','重降 sol = fa')]:
        coords=piano(p,x,550,360,130,60,71,True,False,(end_note,),solfege=True,mark_middle=False)
        p.arrow(coords[start_note],704,coords[end_note],704,BLUE)
        p.text(x,718,path,21,BLUE,360,'center')
        p.text(x,754,result,24,INK,360,'center')
    p.heading(811,'同一个琴键，也可以有不同音名')
    p.text(80,865,'C、D、E、F、G、A、B 对应 do、re、mi、fa、sol、la、si。',22,BLUE)
    # Corrected enharmonic spellings from the reference, drawn as editable keys.
    white_names=[('♯B','C','♭♭D'),('×C','D','♭♭E'),('×D','E','♭F'),
                 ('♯E','F','♭♭G'),('×F','G','♭♭A'),('×G','A','♭♭B'),('×A','B','♭C')]
    black_names={0:('×B','♯C','♭D'),1:('♯D','♭E','♭♭F'),
                 3:('×E','♯F','♭G'),4:('♯G','♭A'),5:('♯A','♭B','♭♭C')}
    kw=744/7
    for i,names in enumerate(white_names):
        x=78+i*kw
        p.rect(x,908,kw,265,'#FFFDF7','#727C79',1.3)
        for j,name in enumerate(names):accidental_text(p,x,1051+j*36,name,27,INK,kw,'center')
    for i,names in black_names.items():
        x=78+(i+1)*kw-kw*.34
        p.rect(x,908,kw*.68,135,'#425059')
        for j,name in enumerate(names):accidental_text(p,x,917+j*38,name,26,PAPER,kw*.68,'center')
    p.text(80,1200,'♯ 升半音，♭ 降半音。',24)
    accidental_text(p,80,1233,'× 是重升，♭♭ 是重降：分别升高、降低两个半音。',24)
    p.para(80,1281,'跨 C 的写法要结合音组：如 ♯B 对应右边下一组的 C。',22,744,MUTED,lh=29)

    p=Page('音符与休止符：各占几拍？','02  /  按下 · 保持 · 松开','以四四拍为例。四分音符 = 一拍。')
    p.text(78,235,'打开节拍器，调到4/4拍，速度设为60',29,MUTED)
    table(p,300,['音符 / 休止','名称 / 时值','右手在 c² 上怎么做'],[
        ['', '全音符 / 4 拍','按一次，\n匀速数满 1 2 3 4'],['','二分音符 / 2 拍','按一次，\n匀速数满 1 2'],['','四分音符 / 1 拍','每次响声弹一下'],['','八分音符 / 半拍','每拍均匀弹两下'],['','十六分音符 / 1/4 拍','每拍均匀弹四下']], [166,262,316],107,27)
    for i,kind in enumerate(['whole','half','quarter','eighth','sixteenth']):
        sy=355+i*107+28
        for line in range(5):p.line(88,sy+line*14,234,sy+line*14,'#879291',1.1)
        # All notes are c²; the rest positions distinguish hanging from sitting.
        ny=sy+21
        p.ellipse(110,ny-7,22,14,PAPER if kind in ['whole','half'] else INK,INK,1.8)
        if kind!='whole':p.line(111,ny,111,ny+45,INK,2.4)
        if kind in ['eighth','sixteenth']:symbol(p,0xE241 if kind=='eighth' else 0xE243,111,ny+45,14)
        symbol(p,0xE4E3+i,199,sy+(14 if kind=='whole' else 28),14)
        if i<2:
            p.line(193,sy+(14 if i==0 else 28),221,sy+(14 if i==0 else 28),BLUE,1.8)
    p.text(80,896,'全休止符挂在第四线下，二分休止符坐在第三线上。',23,BLUE)
    p.text(80,920,'先找组别，再弹一弹，感受不同音符时值上的区别',25,BLUE)
    p.text(80,954,'记住每小节匀速数四拍哦！',25,BLUE)
    p.text(80,989,'小字二组：do = c²',23,GOLD)
    # Five 4/4 measures, split over two systems to keep the short notes readable.
    # c² (C5) is the third space from the bottom in treble clef.
    rhythm_systems=[
        (1050,[(1,200,360,1),(2,360,555,2),(3,555,824,4)]),
        (1220,[(4,200,420,8),(5,420,860,16)])]
    duration_labels=['全音符','二分音符','四分音符','八分音符','十六分音符']
    for sy,bars in rhythm_systems:
        staff(p,100,sy,bars[-1][2]-100,'treble',16)
        symbol(p,0xE084,159,sy+16,16)
        symbol(p,0xE084,159,sy+48,16)
        for number,left,right,count in bars:
            p.text(left+8,sy-27,str(number),19,BLUE)
            xs=[(left+right)/2] if count==1 else [left+22+i*(right-left-44)/(count-1) for i in range(count)]
            ny=sy+24
            stem_bottom=ny+51
            for x in xs:
                head_w=24 if count==1 else 19
                p.ellipse(x-head_w/2,ny-7.5,head_w,15,PAPER if count<=2 else INK,INK,1.8)
                if count>1:p.line(x-8.5,ny,x-8.5,stem_bottom,INK,2)
            if count>=8:
                group_size=count//4
                for start in range(0,count,group_size):
                    x1,x2=xs[start]-8.5,xs[start+group_size-1]-8.5
                    p.line(x1,stem_bottom,x2,stem_bottom,INK,4.5)
                    if count==16:p.line(x1,stem_bottom-8,x2,stem_bottom-8,INK,4.5)
            p.line(right,sy,right,sy+64,INK,1.5)
            p.text(left,sy+90,duration_labels[number-1],21,BLUE,right-left,'center')
        if bars[-1][0]==5:p.line(bars[-1][2]-5,sy,bars[-1][2]-5,sy+64,INK,1)

    p=Page('认识拍号：每小节怎么数？','02  /  拍号与强弱','都用右手弹 c²。每组开头稍突出，其他音轻一点。')
    p.rect(78,280,744,150,YELLOW)
    p.text(102,293,'4',48,BLUE);p.line(103,354,142,354,BLUE,2);p.text(102,358,'4',48,BLUE)
    p.text(180,296,'上面的 4：每小节四拍',30)
    p.text(180,365,'下面的 4：以四分音符为一拍',30)
    table(p,478,['拍号','含义','打拍子的强弱规律'],[
        ['','以四分音符为一拍，\n每小节两拍','强  弱'],
        ['','以四分音符为一拍，\n每小节三拍','强  弱  弱'],
        ['','以四分音符为一拍，\n每小节四拍','强  弱  次强  弱'],
        ['','以八分音符为一拍，\n每小节六拍','强 弱 弱 次强 弱 弱']], [113,335,296],137,27)
    for i,(numerator,denominator) in enumerate([(2,4),(3,4),(4,4),(6,8)]):
        yy=533+i*137
        p.text(106,yy+23,str(numerator),34,BLUE,42,'center')
        p.line(108,yy+65,146,yy+65,BLUE,1.6)
        p.text(106,yy+73,str(denominator),34,BLUE,42,'center')
    p.para(80,1165,'下一页：先找小字二组的 do（c²），\n再照着四种拍号，各弹三小节。',29,735,BLUE)

    p=Page('节拍强弱：四种拍号练习','02  /  看拍号 · 数拍子 · 弹一弹','都弹小字二组的 do（c²），先看拍号，再数拍。')
    p.text(78,235,'打开节拍器，带上强弱规律弹。',29,BLUE)
    meters=[('四二拍',2,4,['强','弱']),('四三拍',3,4,['强','弱','弱']),
            ('四四拍',4,4,['强','弱','次强','弱']),('八六拍',6,8,['强','弱','弱','次强','弱','弱'])]
    for i,(label,numerator,denominator,accents) in enumerate(meters):
        count=len(accents)
        top=270+i*240
        p.heading(top,label)
        duration='八分音符' if denominator==8 else '四分音符'
        p.text(425,top+7,f'每小节 {count} 个{duration}',26,BLUE)
        sy=top+75
        staff(p,100,sy,724,'treble',20)
        symbol(p,0xE080+numerator,166,sy+20,20)
        symbol(p,0xE080+denominator,166,sy+60,20)
        for measure in range(3):
            left,right=210+measure*204,414+measure*204
            xs=[left+(j+.5)*(right-left)/count for j in range(count)]
            for j in range(count):
                x=xs[j]
                pitch(p,x,72,sy,'treble',20,head_height=18)
                p.text(x-28,sy+103,str(j+1),22,BLUE,56,'center')
                p.text(x-28,sy+133,accents[j],20,BLUE,56,'center')
            if denominator==8:
                # Two groups of three eighth notes show the strong/secondary-strong grouping.
                stem_offset=18*1.45/2-1
                for start in [0,3]:
                    p.line(xs[start]-stem_offset,sy+75,xs[start+2]-stem_offset,sy+75,INK,4.5)
            p.line(right,sy,right,sy+80,INK,1.5)
        p.line(817,sy,817,sy+80,INK,1)

    p=Page('一拍里的三种节奏','02  /  前八后十六 · 前十六后八 · 小切分','四分音符为一拍，速度 45；都弹小字二组的 do（c²）。')
    p.para(80,236,'每拍分四小格，匀速数 1、2、3、4。\n手落占前两格，手抬占后两格；一落一抬是一拍。',25,735,BLUE,lh=33)
    for i,example in enumerate(RHYTHMS):
        top=325+i*300
        p.heading(top,example['name'])
        sy=top+67
        staff(p,100,sy,365,'treble',14)
        xs=[211+j*64 for j in range(4)]
        starts=[];slot=0
        for units in example['units']:
            x=xs[slot]
            pitch(p,x,72,sy,'treble',14,head_height=14)
            starts.append((slot,units,x-14*1.45/2+1))
            slot+=units
        beam_y=sy+56
        p.line(starts[0][2],beam_y,starts[-1][2],beam_y,INK,4)
        for j,(_,units,sx) in enumerate(starts):
            if units!=1:continue
            if j+1<len(starts) and starts[j+1][1]==1:
                p.line(sx,beam_y-8,starts[j+1][2],beam_y-8,INK,4)
            elif not (j>0 and starts[j-1][1]==1):
                p.line(sx,beam_y-8,sx+(12 if j==0 else -12),beam_y-8,INK,4)
        for j,x in enumerate(xs):
            p.rect(x-32,sy+92,64,39,MINT,LINE,1)
            p.text(x-32,sy+100,str(j+1),22,BLUE,64,'center')
            p.rect(x-32,sy+131,64,39,YELLOW if example['cells'][j]=='弹' else PAPER,LINE,1)
            p.text(x-32,sy+139,example['cells'][j],22,INK,64,'center')
        explanation_end=p.para(516,top+57,example['instruction'],23,308,lh=32)
        button_y=max(top+217,explanation_end+8)
        p.rect(516,button_y,300,48,MINT)
        p.text(561,button_y+11,f'听示范 {i+1:02}',25,BLUE)
        p.elements[-1]['audio']=example['filename']
        p.elements[-1]['audio_name']=example['name']
        p.elements[-1]['attachment_position']=[524,button_y+12]
        p.elements[-1]['button_rect']=[516,button_y,300,48]
    p.text(80,1296,'快来试试叭！',29,BLUE)

    p=Page('附点、延音线与三连音','02  /  附点 · 延音线 · 三连音','四分音符为一拍；谱例都弹小字二组 do（c²）。')
    p.heading(240,'① 附点：加上自己时值的一半')
    note(p,102,331,'quarter');p.ellipse(126,324,8,8,INK)
    p.text(154,303,'1 + 1/2 = 1.5 拍',28,BLUE)
    note(p,474,331,'eighth');p.ellipse(508,324,8,8,INK)
    p.text(530,303,'1/2 + 1/4 = 3/4 拍',28,BLUE)
    for i,example in enumerate(DOTTED_RHYTHMS):
        top=359+i*165
        p.text(80,top,example['name'],29,BLUE)
        p.text(223,top+4,f'{example["repetitions"]} 组 · 共四拍',24,MUTED)
        sy=top+60
        staff(p,96,sy,496,'treble',16)
        symbol(p,0xE084,153,sy+16,16)
        symbol(p,0xE084,153,sy+48,16)
        group_width=368/example['repetitions']
        for group in range(example['repetitions']):
            x=206+group*group_width
            next_x=x+group_width*.65
            yy=pitch(p,x,72,sy,'treble',16,head_height=16)
            pitch(p,next_x,72,sy,'treble',16,head_height=16)
            p.ellipse(x+18,yy-3.5,7,7,INK)
            first_stem,last_stem=x-10.6,next_x-10.6
            if example['units']==[6,2]:
                for stem_x in [first_stem,last_stem]:p.line(stem_x,sy+64,stem_x,sy+80,INK,2)
                symbol(p,0xE241,last_stem,sy+80,16)
            else:
                p.line(first_stem,sy+64,last_stem,sy+64,INK,4)
                p.line(last_stem-13,sy+56,last_stem,sy+56,INK,4)
            label='1.5 + 1/2 拍' if i==0 else '1 拍'
            p.text(x-18,sy+90,label,20,BLUE,group_width,'center')
        p.line(586,sy,586,sy+64,INK,1.4)
        p.line(592,sy,592,sy+64,INK,2)
        encouragement='先听再弹，\n慢慢来！' if i==0 else '稳住长音，\n你可以的！'
        p.para(615,top+24,encouragement,25,205,lh=34)
        audio_button(p,example,615,top+106)
    p.heading(711,'② 延音线：同音合并，只弹第一次')
    note(p,122,808,'half');note(p,299,808,'quarter')
    pts=[(122+i*177/24,824+14*math.sin(math.pi*i/24)) for i in range(25)]
    p.poly(pts,None,BLUE,2)
    p.text(355,771,'2 + 1 = 3 拍',34,BLUE)
    p.para(81,848,'数“1 2 3”：只在 1 按键，数完 3 才松开。\n同音延音线不重弹；不同音的连奏线要依次弹。',25,lh=31)
    sy=939
    staff(p,96,sy,496,'treble',16)
    symbol(p,0xE084,153,sy+16,16);symbol(p,0xE084,153,sy+48,16)
    xs=[218,402,494]
    for j,x in enumerate(xs):pitch(p,x,72,sy,'treble',16,head_height=16,filled=j!=0)
    p.poly([(xs[0]+7+i*(xs[1]-xs[0]-14)/24,sy+10-17*math.sin(math.pi*i/24)) for i in range(25)],None,BLUE,2)
    p.line(586,sy,586,sy+64,INK,1.4);p.line(592,sy,592,sy+64,INK,2)
    for beat in range(4):p.text(196+beat*92,sy+80,str(beat+1),21,BLUE,44,'center')
    p.para(615,sy-4,'第 1、4 拍落键\n跟着节拍器数！',24,205,lh=32)
    audio_button(p,TIED_RHYTHM,615,sy+68)

    p.heading(1071,'③ 三连音：把一拍平均分成三份')
    p.text(81,1124,'一组三连音均匀弹三下，三下总共只占一拍。',25,BLUE)
    sy=1186
    staff(p,96,sy,496,'treble',16)
    symbol(p,0xE084,153,sy+16,16);symbol(p,0xE084,153,sy+48,16)
    for beat in range(4):
        x=207+beat*96
        if beat in [0,2]:
            xs=[x+j*27 for j in range(3)]
            for xx in xs:pitch(p,xx,72,sy,'treble',16,head_height=14)
            p.line(xs[0]-9.15,sy+59,xs[-1]-9.15,sy+59,INK,4)
            p.text(x+12,sy+68,'3',22,BLUE,30,'center')
        else:pitch(p,x,72,sy,'treble',16,head_height=14)
        p.text(x-8,sy+106,f'第 {beat+1} 拍',20,BLUE,80,'center')
    p.line(586,sy,586,sy+64,INK,1.4);p.line(592,sy,592,sy+64,INK,2)
    p.para(615,sy-4,'三下、一整拍，\n交替弹一弹！',24,205,lh=32)
    audio_button(p,TRIPLET_RHYTHM,615,sy+68)
    p.text(80,1324,'上琴试试  跟着示范弹满四拍，下一拍的第一下仍对齐节拍。',20,BLUE)

    p=Page('全音与半音：琴键间的距离','03  /  先认识全音与半音','全音与半音（可以理解为一种单位）。')
    p.heading(249,'① 半音：相邻两个琴键')
    p.text(80,307,'包括黑键在内，两个音之间最短的距离叫做半音。',27)
    for x,start,end,pair,caption in [
        (104,60,64,(60,61),'白键 → 黑键'),
        (350,60,64,(61,62),'黑键 → 白键'),
        (596,64,65,(64,65),'白键 → 白键')]:
        key_distance_example(p,x,393,start,end,pair,caption,'半音')
    p.heading(631,'② 全音：1 个全音 = 2 个半音')
    p.para(80,688,'黑白键都算，中间恰好隔一个琴键，就是全音。\n从第一个音到第二个音，要连续走两次半音。',27,lh=36)
    for x,start,end,pair,caption in [
        (104,60,64,(60,62),'白键 → 白键'),
        (350,60,64,(61,63),'黑键 → 黑键'),
        (596,64,67,(64,66),'白键 → 黑键')]:
        key_distance_example(p,x,821,start,end,pair,caption,'全音')
    p.heading(1062,'③ 放回一组白键上看')
    coords=piano(p,118,1126,658,98,60,72,False)
    mids=[60,62,64,65,67,69,71,72]
    for m,name in zip(mids,['do','re','mi','fa','sol','la','si','do']):
        p.text(coords[m]-32,1188,name,25,INK,64,'center')
    for left,right,label in zip(mids,mids[1:],['全','全','半','全','全','全','半']):
        x=(coords[left]+coords[right])/2
        p.line(coords[left]+10,1238,coords[right]-10,1238,GOLD if label=='半' else BLUE,2)
        p.text(x-22,1246,label,23,GOLD if label=='半' else BLUE,44,'center')
    p.text(80,1286,'mi–fa、si–do 是半音；其余相邻白键是全音。',25)

    p=Page('认识音程：先数度数，再数半音','03  /  先数度数，再辨大小','')
    p.para(80,184,'这有什么用？会分辨大小度数才能在后面学习即兴的时候融会贯通',24,744,BLUE,lh=30)
    p.heading(253,'① 数一数“度数”：起点和终点都算')
    coords=piano(p,118,330,658,127,60,72,False,active=(60,64))
    for i,(m,name) in enumerate(zip(mids,['do','re','mi','fa','sol','la','si','do']),1):
        p.text(coords[m]-32,411,name,25,INK,64,'center')
        p.text(coords[m]-25,471,str(i),26,BLUE,50,'center')
    p.text(80,521,'do、re、mi：从 1 数到 3，所以 do–mi 是三度。',27)
    p.heading(583,'② 同样的度数，再比半音数')
    p.para(80,638,'do–mi 有 4 个半音，mi–sol 有 3 个半音。\n同为二、三、六、七度时，大音程比小音程多一个半音。',25,lh=33)
    table(p,724,['音程名称','例如（往右找）','半音数'],[
        ['纯一度','do → 同一个 do','0'],
        ['小二度','mi → fa','1'],
        ['大二度','do → re','2'],
        ['小三度','mi → sol','3'],
        ['大三度','do → mi','4'],
        ['纯四度','do → fa','5'],
        ['纯五度','do → sol','7'],
        ['小六度','mi → do','8'],
        ['大六度','do → la','9'],
        ['小七度','re → do','10'],
        ['大七度','do → si','11'],
        ['纯八度','do → 高一个八度的 do','12']], [220,334,190],40,25)
    p.para(80,1278,'为什么有的度数分大小，有的度数就只用“纯”来标记？\n去16页看看',24,744,BLUE,lh=29)

    augmented_diminished_intervals()

    p=Page('协和音程与不协和音程','03  /  音程的听觉感受与分类','')
    p.para(80,190,'根据音响效果和听觉感受，\n音程可分为协和音程与不协和音程。',29,lh=39)
    for x,title,body,fill in [
        (78,'协和音程','听起来较融合、悦耳，\n通常给人稳定的感觉。',MINT),
        (462,'不协和音程','听起来较紧张、有摩擦感，\n常有继续走向别处的倾向。',LAV)]:
        p.rect(x,311,360,145,fill)
        p.text(x+18,325,title,32,BLUE)
        p.para(x+18,377,body,25,328,lh=33)
    p.heading(498,'① 协和音程的三种分类')
    table(p,557,['分类','包括哪些音程'],[
        ['极完全协和音程','纯一度、纯八度'],
        ['完全协和音程','纯四度、纯五度'],
        ['不完全协和音程','大三度、小三度\n大六度、小六度']], [290,246],83,29)
    p.rect(634,612,190,249,YELLOW)
    p.para(647,627,'所以，一四五八度\n为什么用“纯”，\n而不分大小？\n这与传统的完全\n协和分类有关。\n三、六度也协和，\n但仍分大小。',20,164,BLUE,lh=27)
    p.heading(910,'② 不协和音程有哪些？')
    p.para(80,969,'大二度、小二度，大七度、小七度；\n增四度、减五度，以及其他增、减、倍增、倍减音程。',27,744,lh=38)
    p.para(80,1061,'即兴时，协和音程常带来安定感；\n不协和音程能制造张力，让音乐有起伏和方向。',27,744,BLUE,lh=38)
    p.para(80,1154,'这里采用基础乐理的常见分类。纯四度在传统和声中，若与最低声部构成，常按不协和处理。例如，同时弹：① 最低音 do ＋ 上方 fa：这组纯四度常需要解决。② 最低音 do ＋ 上方 sol、再上方 do：上面的 sol–do 也是纯四度，但它们与最低音分别形成纯五度、纯八度，整体较稳定，这个纯四度可作为协和音程。所以，还要看最低音是谁，以及整个和弦的组合。',22,742,MUTED,lh=29)

    p=Page('三和弦：认识根音、三音、五音','03  /  从音程走向和弦','')
    p.para(80,190,'在基础乐理中，和弦通常由三个或更多不同的音，\n按一定音程关系构成。可以同时弹，也可以分解弹。',28,744,lh=39)
    p.heading(320,'① 三和弦有哪些成员？')
    table(p,378,['例子','和弦性质','成员名称','长这个样'],[
        ['C','大三和弦','根音、三音、五音',''],
        ['F','大三和弦','根音、三音、五音','']], [128,176,246,194],93,23)
    for sy,active in [(450,(60,64,67)),(543,(65,69,72))]:
        staff(p,644,sy,162,'treble',11)
        tertian_chord(p,750,sy,active,11)
    p.para(80,667,'从根音起按唱名顺序数，根音算第 1 个：\n第三个叫三音，第五个叫五音。三和弦含这三个不同的音。',23,744,BLUE,lh=32)
    for x,title,active in [
        (78,'C：大三和弦',(60,64,67)),
        (462,'F：大三和弦',(65,69,72))]:
        p.text(x,752,title,30,BLUE)
        coords=piano(p,x,805,360,112,60,72,True,False,active,solfege=True,mark_middle=False)
        for midi,role in zip(active,['根音','三音','五音','七音']):
            p.line(coords[midi],918,coords[midi],928,GOLD,1.5)
            p.text(coords[midi]-25,932,role,21,BLUE,50,'center')
        staff(p,x+39,1006,282,'treble',15)
        tertian_chord(p,x+190,1006,active,15)
    p.heading(1152,'② 根音是给和弦命名的依据')
    p.para(80,1211,'C 与 F 的根音分别是 do 与 fa，性质都是大三和弦。\n根音决定字母名；音程结构决定大、小、增、减。',25,744,lh=34)

    p=Page('三和弦：大、小、增、减','03  /  用音程辨认和弦性质','',title_max_width=525)
    p.text(78,190,'先把三个音排成三度叠置，再看上下两个三度。',23,MUTED)
    p.rect(636,78,188,168,YELLOW)
    p.para(650,89,'音程是基础哟！如果不会判断大小增减，去补一补前面的音程知识~',21,160,BLUE,lh=27)
    p.para(80,256,'大三度 = 4 个半音；小三度 = 3 个半音。\n下面都以 do 为根音，从低到高排列。',28,744,lh=39)
    triads=[
        ('大三和弦','C',(60,64,67),('do','mi','sol')),
        ('小三和弦','Cm',(60,63,67),('do','降 mi','sol')),
        ('增三和弦','Caug',(60,64,68),('do','mi','升 sol')),
        ('减三和弦','Cdim',(60,63,66),('do','降 mi','降 sol'))]
    for i,(name,chord,notes,names) in enumerate(triads):
        y=350+i*150
        p.text(80,y+40,name,25)
        p.text(80,y+80,chord,27,BLUE)
        coords=piano(p,255,y+35,560,65,60,71,False,False,notes,mark_middle=False)
        kw=560/7
        for midi in notes:
            if midi not in coords:
                coords[midi]=(coords[midi-1]+coords[midi+1])/2
                p.rect(coords[midi]-kw*.31,y+35,kw*.62,65*.59,GOLD)
        for midi,label in zip(notes,names):
            p.text(coords[midi]-40,y+104,label,17,BLUE,80,'center')
        for lower,upper in zip(notes,notes[1:]):
            left,right=coords[lower],coords[upper]
            semitones=upper-lower
            label=('大三度' if semitones==4 else '小三度')+f'·{semitones}半音'
            p.text(left,y+1,label,17,BLUE,right-left,'center')
            p.line(left,y+29,right,y+29,BLUE,1.5)
            p.line(left,y+29,left,y+34,BLUE,1.5)
            p.line(right,y+29,right,y+34,BLUE,1.5)
    p.heading(952,'换个根音，缩写怎么写？')
    p.rect(78,1006,744,76,YELLOW)
    p.para(92,1016,'根音用大写音名，大三和弦只写根音。\n小三和弦加 m；增三和弦加 aug；减三和弦加 dim。',25,716,BLUE,lh=32)
    table(p,1101,['根音','大三和弦','小三和弦','增三和弦','减三和弦'],[
        ['re（D）','D','Dm','Daug','Ddim'],
        ['mi（E）','E','Em','Eaug','Edim'],
        ['sol（G）','G','Gm','Gaug','Gdim']], [144,150,150,150,150],55,28)

    p=Page('和弦色彩与 C 大调三和弦','03  /  和弦结构与色彩','')
    p.para(80,210,'根音、音区、力度相同，每次只改一个音，再比较听感。\n以 C 为例，先看音程怎样变，再听色彩怎样变。',26,744,lh=37)
    comparisons=[
        ('C → Cm：mi 降半音；根音到三音由大三度变小三度。',
         '明亮、开阔 → 较暗、内敛；五音保持不变。',MINT),
        ('C → Caug：sol 升半音；根音到五音由纯五度变增五度。',
         '较安稳 → 悬浮、奇异、有张力；三音保持不变。',LAV),
        ('Cm → Cdim：sol 降半音；根音到五音由纯五度变减五度。',
         '较暗、内敛 → 紧张、不安；三音保持不变。',PINK)]
    for i,(change,color,fill) in enumerate(comparisons):
        y=324+i*117
        p.rect(78,y,744,99,fill)
        p.text(94,y+16,change,24)
        p.text(94,y+54,color,25,BLUE)
    p.text(80,679,'色彩是听感倾向，实际情绪还要结合旋律、节奏和前后和弦。',23,MUTED)
    p.heading(742,'C 大调的七个自然三和弦')
    p.text(80,801,'每个音上隔一个白键取一个音，得到七个三和弦。',25)
    p.text(80,837,'参考上面，自己试着变变其它和弦，感受他们不同的色彩。',24,BLUE)
    table(p,885,['根音','和弦','组成唱名','性质'],[
        ['do','C','do–mi–sol','大三和弦'],
        ['re','Dm','re–fa–la','小三和弦'],
        ['mi','Em','mi–sol–si','小三和弦'],
        ['fa','F','fa–la–do','大三和弦'],
        ['sol','G','sol–si–re','大三和弦'],
        ['la','Am','la–do–mi','小三和弦'],
        ['si','Bdim','si–re–fa','减三和弦']], [116,132,292,204],55,26)

    accompaniment_workshop()

    accompaniment_patterns()

    key_signature_lesson()
    key_signature_practice()
    accidental_practice()


def svg_page(p,font64):
    s=[f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1440" viewBox="0 0 900 1440"><title>{html.escape(p.title)}</title><defs><style>@font-face{{font-family:Notebook;src:url(data:font/woff2;base64,{font64})}}text{{font-family:Notebook}}</style></defs>']
    def paint(e):return f'fill="{e.get("fill") or "none"}" stroke="{e.get("stroke") or "none"}" stroke-width="{e.get("sw",1)}"'
    for e in p.elements:
        t=e['t']
        if t=='text':
            x=e['x']+({'center':e['w']/2,'right':e['w']}.get(e['align'],0))
            anchor={'center':'middle','right':'end'}.get(e['align'],'start')
            s.append(f'<text x="{x}" y="{e["y"]+e["size"]*.89}" font-size="{e["size"]}" fill="{e["color"]}" text-anchor="{anchor}">{html.escape(e["s"])}</text>')
        elif t=='rect':s.append(f'<rect x="{e["x"]}" y="{e["y"]}" width="{e["w"]}" height="{e["h"]}" {paint(e)}/>')
        elif t=='ellipse':s.append(f'<ellipse cx="{e["x"]+e["w"]/2}" cy="{e["y"]+e["h"]/2}" rx="{e["w"]/2}" ry="{e["h"]/2}" {paint(e)}/>')
        elif t=='line':s.append(f'<line x1="{e["x"]}" y1="{e["y"]}" x2="{e["x2"]}" y2="{e["y2"]}" {paint(e)} stroke-linecap="round"/>')
        elif t=='poly':
            pts=' '.join(f'{x:.2f},{y:.2f}' for x,y in e['pts']);s.append(f'<{"polygon" if e["close"] else "polyline"} points="{pts}" {paint(e)} stroke-linecap="round" stroke-linejoin="round"/>')
        elif t=='glyph':
            d=' '.join('M '+' L '.join(f'{x:.3f} {y:.3f}' for x,y in c)+' Z' for c in e['contours'])
            s.append(f'<path d="{d}" fill="{e["fill"]}" fill-rule="nonzero"/>')
    return ''.join(s)+'</svg>'

def pptx_export():
    prs=Presentation();prs.slide_width=Inches(7.5);prs.slide_height=Inches(12)
    scale=914400/120
    def unit(v):return round(v*scale)
    def color(v):return RGBColor.from_string(v.strip('#'))
    for p in pages:
        sl=prs.slides.add_slide(prs.slide_layouts[6])
        # Paper grid is a low-information background; use lines rather than 1,000 dots.
        for e in p.elements:
            t=e['t']
            if t=='ellipse' and e['w']==1.5:continue
            if t=='text':
                sh=sl.shapes.add_textbox(unit(e['x']),unit(e['y']),unit(e['w']+2),unit(e['size']*1.5))
                tf=sh.text_frame;tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0;tf.word_wrap=False
                tf.vertical_anchor=MSO_ANCHOR.TOP
                para=tf.paragraphs[0];para.alignment={'center':PP_ALIGN.CENTER,'right':PP_ALIGN.RIGHT}.get(e['align'],PP_ALIGN.LEFT)
                para.space_before=para.space_after=Pt(0)
                r=para.add_run();r.text=e['s'];r.font.name=FONT;r.font.size=Pt(e['size']*.6);r.font.color.rgb=color(e['color'])
                if e.get('audio'):r.hyperlink.address='audio/'+e['audio']
                rp=r._r.get_or_add_rPr();ea=OxmlElement('a:ea');ea.set('typeface',FONT);rp.append(ea)
                continue
            elif t in ['rect','ellipse']:
                sh=sl.shapes.add_shape(MSO_SHAPE.RECTANGLE if t=='rect' else MSO_SHAPE.OVAL,unit(e['x']),unit(e['y']),unit(e['w']),unit(e['h']))
            elif t=='line':sh=sl.shapes.add_connector(MSO_CONNECTOR.STRAIGHT,unit(e['x']),unit(e['y']),unit(e['x2']),unit(e['y2']))
            elif t in ['poly','glyph']:
                contours=e['contours'] if t=='glyph' else [e['pts']]
                builder=sl.shapes.build_freeform(0,0,scale=scale)
                for contour in contours:
                    builder.move_to(*contour[0]);builder.add_line_segments(contour[1:],close=t=='glyph' or e.get('close',False))
                sh=builder.convert_to_shape()
            if t!='line':
                if e.get('fill'):sh.fill.solid();sh.fill.fore_color.rgb=color(e['fill'])
                else:sh.fill.background()
            if e.get('stroke'):sh.line.color.rgb=color(e['stroke']);sh.line.width=Pt(e.get('sw',1)*.6)
            else:sh.line.fill.background()
        for shape in sl.shapes:
            # Remove the default Office theme's shadow from vector shapes.
            for style in list(shape._element):
                if style.tag.endswith('}style'):shape._element.remove(style)
        sl.notes_slide.notes_text_frame.text='乐理手札｜'+p.title+'\n所有文字、键盘、谱线、音符、表格和标注均可分别编辑。具体音高采用传统音组记法：大字组 C、小字组 c、小字一组 c¹；更低音组用大写字母加下标，更高音组用小写字母加上标。和弦名称、调名使用其通行记法。'
    prs.save(OUT/'乐理手札-学霸笔记-可编辑.pptx')

def main():
    global music
    OUT.mkdir(parents=True,exist_ok=True)
    shutil.copytree(ASSETS/'fonts',OUT/'fonts',dirs_exist_ok=True)
    music=TTFont(OUT/'fonts/Bravura.otf')
    build_audio()
    make_pages()
    (OUT/'svg').mkdir(exist_ok=True);(OUT/'png').mkdir(exist_ok=True)
    text=''.join(e['s'] for p in pages for e in p.elements if e['t']=='text')
    font=TTFont(FONT_PATH);missing=set(map(ord,text))-set(font.getBestCmap())
    if missing:raise ValueError('Missing glyphs: '+repr(''.join(map(chr,missing))))
    opt=subset.Options();opt.flavor='woff2';sub=subset.Subsetter(options=opt);sub.populate(text=text);sub.subset(font);font.flavor='woff2';buf=io.BytesIO();font.save(buf)
    font64=base64.b64encode(buf.getvalue()).decode()
    for i,p in enumerate(pages,1):
        target=OUT/'svg'/f'{i:02}.svg'
        temporary=target.with_suffix('.svg.build-tmp')
        temporary.write_text(svg_page(p,font64),encoding='utf-8')
        temporary.replace(target)
    pptx_export()
    (OUT/'pages.json').write_text(json.dumps([dict(page=i,title=p.title,file=f'png/{i:02}.png',width=W,height=H) for i,p in enumerate(pages,1)],ensure_ascii=False,indent=2),encoding='utf-8')
    audio_links=[dict(page=i,filename=e['audio'],name=e['audio_name'],x=e['attachment_position'][0],y=e['attachment_position'][1],rect=e['button_rect'])
                 for i,p in enumerate(pages,1) for e in p.elements if e.get('audio')]
    (OUT/'audio-links.json').write_text(json.dumps(audio_links,ensure_ascii=False,indent=2),encoding='utf-8')
    (OUT/'content.md').write_text('\n\n'.join(f'## {i:02} {p.title}\n\n'+'\n\n'.join(s for e in p.elements if (s:=e.get('content_text',e.get('s','')))) for i,p in enumerate(pages,1)),encoding='utf-8')
    (OUT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>乐理手札 · 学霸笔记</title><style>body{margin:0;background:#e6e3dc}main{max-width:900px;margin:auto}img{display:block;width:100%;margin:0 0 24px} @media print{@page{size:7.5in 12in;margin:0}body{background:white}main{max-width:none}img{width:7.5in;height:12in;margin:0;break-after:page}}</style><main>'+''.join(f'<img src="svg/{i:02}.svg" alt="{html.escape(p.title)}">' for i,p in enumerate(pages,1))+'</main></html>',encoding='utf-8')
    # Text extents and exact keyboard coverage are checked independently of raster previews.
    bad=[]
    for i,p in enumerate(pages,1):
        for e in p.elements:
            if e['t']=='text' and (e['x']+e['w']>882 or e['y']+e['size']>1420):bad.append((i,e['s'],round(e['x']+e['w'])))
    print(json.dumps({'pages':len(pages),'text_outside_page':bad,'editable_pptx':str(OUT/'乐理手札-学霸笔记-可编辑.pptx')},ensure_ascii=False))

if __name__=='__main__':main()
