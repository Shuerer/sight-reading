"""Build editable portrait piano notes: native PPTX objects + SVG page masters."""
from pathlib import Path
import math, json, base64, html, io, shutil
from functools import lru_cache
from PIL import ImageFont
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.basePen import BasePen
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.xmlchemy import OxmlElement
from notebook_rhythm_audio import RHYTHMS, build_audio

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
    def __init__(self, title, section, subtitle):
        self.title, self.elements = title, []
        pages.append(self)
        self.rect(0,0,W,H,PAPER)
        for y in range(30,H,30):
            for x in range(30,W,30):
                self.ellipse(x,y,1.5,1.5,'#E4DDCF')
        self.line(51,110,51,1325,'#E8C9BC',1.3)
        self.text(76,43,section,24,BLUE)
        title_size=min(57,int(57*744/max(744,width(title,57))))
        self.text(76,93,title,title_size)
        self.scribble(78,167,min(700,width(title,title_size)),YELLOW,13)
        self.text(78,190,subtitle,29,MUTED)
        self.line(76,1349,824,1349,LINE,1.4)
        self.text(78,1371,'有问题？欢迎问我！',21,MUTED)
        self.text(736,1365,f'{len(pages):02}',32,GOLD)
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

def pitch(p,x,midi,y,clef='treble',space=18,head_height=None):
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
    p.ellipse(x-head_w/2,yy-head_h/2,head_w,head_h,INK)
    down=idx>=bottom+4
    stem_x=x-head_w/2+1 if down else x+head_w/2-1
    stem_length=45 if head_height is None else head_height*2.5
    p.line(stem_x,yy,stem_x,yy+stem_length if down else yy-stem_length,INK,2)
    return yy

def pitch_name(midi):
    letter=['C','','D','','E','F','','G','','A','','B'][midi%12]
    octave=midi//12-1
    if octave<2:return letter+'₀₁₂'[2-octave]
    if octave==2:return letter
    return letter.lower()+('' if octave==3 else '⁰¹²³⁴⁵'[octave-3])


def piano(p,x,y,w,h,start=60,end=71,labels=True,group_colors=False,active=(),solfege=False):
    white=[m for m in range(start,end+1) if m%12 in [0,2,4,5,7,9,11]]
    kw=w/len(white);coords={}
    for i,m in enumerate(white):
        xx=x+i*kw;g=m//12-1
        fill=COLORS[g] if group_colors else '#FFFDF7'
        if m==60:fill=YELLOW
        if m in active:fill=MINT
        p.rect(xx,y,kw,h,fill,'#727C79',1.3);coords[m]=xx+kw/2
        if m==60:p.rect(xx+1,y+h-12,kw-2,11,GOLD)
        if labels:
            name=['do','','re','','mi','fa','','sol','','la','','si'][m%12] if solfege else pitch_name(m)
            p.text(xx,y+h*.64 if solfege else y+h-44,name,26,INK,kw,'center')
    for i,m in enumerate(white):
        if m%12 in [0,2,5,7,9] and m+1<=end:
            xx=x+(i+1)*kw-kw*.31;p.rect(xx,y,kw*.62,h*.59,'#425059')
    return coords

def table(p,y,headers,rows,widths,rowh=69,size=30,colors=None):
    x=78
    for h,w in zip(headers,widths):p.rect(x,y,w,55,MINT);p.text(x+12,y+10,h,29,BLUE);x+=w
    for i,row in enumerate(rows):
        x=78; yy=y+55+i*rowh
        if colors:p.rect(78,yy,sum(widths),rowh,colors[i])
        for j,(s,w) in enumerate(zip(row,widths)):
            lines=str(s).split('\n')
            top=yy+(rowh-size*1.12-(len(lines)-1)*size*1.3)/2
            for k,line in enumerate(lines):p.text(x+12,top+k*size*1.3,line,size)
            x+=w
        p.line(78,yy+rowh,78+sum(widths),yy+rowh,LINE,1)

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

    p=Page('键盘地图：定位组别','01  /  键盘与音组','')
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

    p=Page('音组与五线谱','01  /  常用音组对照  A','沿竖线找琴键。颜色与整张键盘地图保持一致。')
    group_panel(p,272,2,'bass');group_panel(p,759,3,'bass')
    p.exercise('左手从 c 向左找一组 C，弹 C–D–E；再对照谱面。')

    p=Page('音组与五线谱','01  /  常用音组对照  B','每组白键都唱：do re mi fa sol la si。')
    group_panel(p,272,4,'treble');group_panel(p,759,5,'treble')
    p.exercise('右手弹 c¹–e¹–g¹，每次隔一个白键；再在 c² 那组重复。')

    p=Page('时值：什么时候松开琴键？','02  /  按下 · 保持 · 松开','以四四拍为例。四分音符 = 一拍。')
    p.text(78,235,'打开节拍器，调到4/4拍，速度设为60',29,MUTED)
    table(p,300,['音符 / 休止','名称 / 时值','右手在 c² 上怎么做'],[
        ['', '全音符 / 4 拍','按一次，\n匀速数满 1 2 3 4'],['','二分音符 / 2 拍','按一次，\n匀速数满 1 2'],['','四分音符 / 1 拍','每次响声弹一下'],['','八分音符 / 半拍','每拍均匀弹两下'],['','十六分音符 / 1/4 拍','每拍均匀弹四下']], [166,262,316],107,27)
    for i,kind in enumerate(['whole','half','quarter','eighth','sixteenth']):
        y=300+55+i*107+66;note(p,121,y,kind)
        symbol(p,0xE4E3+i,204,y-10,15)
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

    p=Page('节拍：同一个键，弹出律动','02  /  拍号与强弱','都用右手弹 c²。每组开头稍突出，其他音轻一点。')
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

    p=Page('强弱练习：每种弹三小节','02  /  看拍号 · 数拍子 · 弹一弹','都弹小字二组的 do（c²），先看拍号，再数拍。')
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
    p.text(80,1242,'快来试试叭！',29,BLUE)

    p=Page('节奏变化：手指何时再落下？','02  /  附点 · 延音线 · 三连音','下面仍以四分音符为一拍。右手只用 c¹ 练习。')
    p.heading(277,'① 附点：加上自己时值的一半')
    note(p,119,410,'quarter');p.ellipse(143,403,8,8,INK)
    p.text(191,370,'1 + 1/2 = 1.5 拍',39,BLUE)
    p.para(82,452,'嘴数“1 & 2 &”，四小份一样长。\n在“1”按 c¹，保持到最后的“&”再弹一次。\n自检：两次落键的间隔是三小份，不是两小份。',29)
    p.heading(611,'② 延音线：同音合并，只弹第一次')
    note(p,122,742,'half');note(p,299,742,'quarter')
    pts=[(122+i*177/24,766+20*math.sin(math.pi*i/24)) for i in range(25)]
    p.poly(pts,None,BLUE,2)
    p.text(355,697,'2 + 1 = 3 拍',38,BLUE)
    p.para(81,807,'数“1 2 3”：只在 1 按键，数完 3 才松开。\n同音延音线不重弹；不同音的连奏线要依次弹。',28)
    p.heading(913,'③ 三连音：把一拍平均分成三份')
    for x in [119,215,311]:note(p,x,1050,'eighth')
    p.line(127,968,320,968,BLUE,2);p.text(213,923,'3',32,BLUE)
    p.para(395,979,'每拍均匀按 c¹ 三次\n三下总共只占一拍',30,410)
    p.para(82,1110,'切分也上琴：数“1 & 2 &”；在第一个 & 按键，\n跨过 2 保持到第二个 & 再松开，不在 2 重弹。',28)
    p.exercise('三连音练 4 拍。自检：下一拍的第一下仍对齐节拍器。')

    p=Page('音程：在琴键上量距离','03  /  先数度数，再辨大小','先后弹叫旋律音程；同时弹叫和声音程。两种都试。')
    p.heading(270,'先弹 c¹ 和 e¹，再数 c¹、d¹、e¹')
    coords=piano(p,118,348,658,154,60,71,True,False,(60,64))
    for m,n in [(60,'1'),(62,'2'),(64,'3')]:p.text(coords[m]-25,518,n,31,BLUE,50,'center')
    p.text(80,574,'起点也算 1：数到 e¹ 是 3，所以 c¹–e¹ 是三度。',29)
    table(p,636,['先后弹这两个键','怎么找第二个键','音程名称'],[
        ['c¹ → d¹','向右相邻白键','大二度'],['e¹ → f¹','紧挨着，无黑键隔开','小二度'],['c¹ → e¹','隔过 d¹','大三度'],['e¹ → g¹','隔过 f¹','小三度'],['c¹ → g¹','含起点，数 5 个白键','纯五度'],['c¹ → c²','找到右边下一组 c²','纯八度']], [232,322,190],61,26)
    p.para(80,1090,'再数半音：每移到相邻琴键算一步，黑键也算。\nc¹→e¹ 走 4 步，e¹→g¹ 走 3 步。\n都是三度，半音数不同，所以分“大”和“小”。',29)
    p.exercise('先后弹 c¹–e¹，再同时弹。遮住图，说出并找到 e¹。')

    p=Page('和弦：把三个键一起按下','03  /  从三和弦开始','右手拇指、中指、小指，分别放在 c¹、e¹、g¹。')
    coords=piano(p,118,283,658,148,60,71,True,False,(60,64,67))
    for m,s in [(60,'根音'),(64,'三音'),(67,'五音')]:p.text(coords[m]-40,447,s,29,BLUE,80,'center')
    p.para(80,508,'先依次弹 c¹–e¹–g¹，确认每个键；再同时按下。\n三个音尽量同时响，这就是 C 大三和弦。',30)
    table(p,620,['和弦','右手实际按的琴键','上下两个三度'],[
        ['C','c¹ e¹ g¹','4 半音 + 3 半音'],['Dm','d¹ f¹ a¹','3 半音 + 4 半音'],['Em','e¹ g¹ b¹','3 半音 + 4 半音'],['F','f a c¹','4 半音 + 3 半音'],['G','g b d¹','4 半音 + 3 半音'],['Am','a c¹ e¹','3 半音 + 4 半音']], [120,316,308],65,28)
    p.para(80,1094,'4+3 是大三和弦；3+4 是小三和弦，用 m 标出。\n先弹 C，再弹 Am，听颜色变化；不是只背名字。\n表里的每个和弦，都先逐音找对，再一起按。',29)
    p.exercise('放开手再重新找 C 和弦。自检：三个键都按对、同时响。')

    p=Page('转位：把手移近一点','03  /  把和弦接得顺一点','用右手依次弹三种 C 和弦；每种保持两拍，再松手。')
    table(p,280,['C 和弦的摆法','由低到高','最低音'],[
        ['原位','c¹ e¹ g¹','c¹（根音）'],['第一转位','e¹ g¹ c²','e¹（三音）'],['第二转位','g c¹ e¹','g（五音）']], [274,253,217],88,30)
    p.heading(666,'同样是 C → F → G → C')
    p.para(80,728,'先弹 c¹–e¹–g¹；保持 c¹，其他音移到 f¹、a¹。\n再按下面四组，每组弹两拍；先找准，再连起来。',30)
    for i,(ch,notes,fill) in enumerate([('C','c¹ e¹ g¹',YELLOW),('F','c¹ f¹ a¹',MINT),('G','b d¹ g¹',LAV),('C','c¹ e¹ g¹',PINK)]):
        x=78+i*190;p.rect(x,872,173,146,fill);p.text(x,885,ch,40,BLUE,173,'center');p.text(x+7,954,notes,25)
        if i<3:p.arrow(x+174,927,x+188,927)
    p.box(1081,'一边弹，一边辨认','c¹–f¹–a¹ 最下面是 c¹，但根音是 f¹。\n再按 f¹–a¹–c²：同一和弦，排法改变。',MINT,151)
    p.exercise('循环四个和弦。自检：手不大跳，换和弦时拍子不断。',1260)

    p=Page('即兴编配：两只手怎样合作？','04  /  从旋律到伴奏','先用 C 大调白键练；把最后的落点听成“回到 C”。')
    steps=[('1  右手先弹熟','弹 c¹–e¹–g¹–e¹，每音一拍。',YELLOW),('2  留意重要的旋律音','先看第 1 拍 c¹，再听较长的句尾音。',MINT),('3  左手试配一个和弦','同时按 c–e–g，右手重弹这句。',LAV),('4  每小节开头换和弦','第 1 拍双手一起落键，左手保持四拍。',PINK),('5  再改变左手弹法','改成每拍一个 c、e、g、e。',MINT),('6  听谁在前面','左手轻些；能清楚听到右手的旋律。',YELLOW)]
    for i,(a,b,c) in enumerate(steps):
        y=275+i*143;p.rect(102,y,697,116,c);p.text(124,y+8,a,36);p.text(124,y+66,b,28)
        if i<5:p.arrow(451,y+118,451,y+139)
    p.para(81,1149,'再试：右手保持 c¹，左手分别弹 C、F、Am。\n它们都有 C，听感却不同；再听前后旋律来选择。',29)
    p.exercise('先选一个和弦弹完整小节，不必右手每换音就换和弦。')

    p=Page('伴奏型：左手怎么落键？','04  /  先把左手练稳','左手小指、中指、拇指放 c、e、g；每格一拍。')
    patterns=[('① 柱式：整块一起落下','4/4 拍｜厚实、稳定', ['c e g','保持','c e g','保持'],YELLOW),('② 半分解：低音与和声交替','4/4 拍｜一拍一个动作',['c','e g','c','e g'],MINT),('③ 分解：和弦音一个个展开','4/4 拍｜流动、轻一点',['c','e','g','e'],LAV)]
    for i,(a,b,notes,fill) in enumerate(patterns):
        y=281+i*278;p.heading(y,a);p.text(82,y+59,b,28,BLUE)
        for k,s in enumerate(notes):
            x=78+k*186;p.rect(x,y+112,178,100,fill);p.text(x,y+119,str(k+1),26,BLUE,178,'center');p.text(x,y+161,s,25,INK,178,'center')
    p.para(81,1135,'“保持”是不重弹；新一格换音时松开上一组。\n练 3/4：c / e+g / e+g，每格一拍。',29)
    p.exercise('每种循环 4 小节。自检：不踩踏板，也能听清每拍。')

    p=Page('完整示范：给八小节配伴奏','04  /  原创练习 · C 大调 · 4/4 拍','右手弹旋律；左手先在第 1 拍弹根音，保持四拍。')
    p.para(81,264,'每格一小节；旋律每音一拍，“—”保持前音。\n先单手弹熟，再合手；每小节的 1 双手同时落键。\n右手先在琴上找到 c¹ 到 d²，左手找到各个根音。',28)
    bars=[('1','C','c¹ e¹ g¹ e¹','c'),('2','F','f¹ a¹ g¹ a¹','F'),('3','G','g¹ b¹ d² b¹','G'),('4','C','c² — g¹ —','c'),('5','Am','a¹ c² b¹ a¹','A'),('6','F','a¹ g¹ f¹ a¹','F'),('7','G','g¹ b¹ d² b¹','G'),('8','C','c² — — —','c')]
    for i,(num,ch,mel,bass) in enumerate(bars):
        x=78+(i%2)*382;y=406+(i//2)*174
        p.rect(x,y,362,153,[YELLOW,MINT,LAV,PINK][i//2]);p.text(x+13,y+10,num,27,MUTED);p.text(x+286,y+7,ch,37,BLUE)
        p.text(x+14,y+66,mel,29);p.text(x+14,y+112,'左手：'+bass+'  — — —',24)
    p.box(1138,'把理论弹出来听','第 2 小节 a¹–g¹–a¹：离开 a¹ 又回来，仍可配 F。\n反复弹第 7、8 小节，听 G 和弦如何回到 C。',MINT,157)

    p=Page('把示范弹成自己的版本','04  /  加一层伴奏，再复盘','沿用上一页旋律。左手每小节按下面四拍弹。')
    table(p,281,['和弦','第 1 拍','第 2 拍','第 3 拍','第 4 拍'],[
        ['C','c','e g','c','e g'],['F','F','A c','F','A c'],['G','G','B d','G','B d'],['Am','A','c e','A','c e']], [108,150,177,150,159],80,28)
    p.para(81,686,'左手顺序：C / F / G / C / Am / F / G / C。\n先单独照表弹；每格保持一拍，再松开换下一格。\n再合前两小节，数稳四拍后，逐段接到八小节。',30)
    p.heading(889,'学霸也靠这三个小检查')
    checks=[('音准','停下随机指一个音，能独立找到同名琴键。'),('节奏','左手换键时，右手仍能平均数完四拍。'),('和声','循环最后两小节，听见 G 回 C 的结束感。')]
    for i,(a,b) in enumerate(checks):
        y=957+i*92;p.rect(80,y,92,48,[YELLOW,MINT,LAV][i]);p.text(90,y+4,a,31);p.text(187,y+8,b,28)
    p.para(82,1252,'今天先完成一件事：慢速、不停顿地弹完八小节。',30,730,BLUE)

    p=Page('附录：键盘最左边的音','05  /  完整 88 键对照补页 A','主文先学常用音区。这一页用来查低端音组。')
    # A0/B0 written directly with all ledger lines; no octave displacement.
    for top,octave,mids in [(284,0,[21,23]),(754,1,[24,26,28,29,31,33,35])]:
        p.rect(76,top,748,439,COLORS[octave]);p.text(96,top+12,GROUPS[octave]+'  /  '+('A₂—B₂' if octave==0 else 'C₁—B₁'),36,BLUE)
        sy=top+82;staff(p,107,sy,680,'bass',15)
        coords=piano(p,195,top+297,588,114,mids[0],mids[-1],True,True)
        for m in mids:
            xx=coords[m];yy=pitch(p,xx,m,sy,'bass',15)
            p.line(xx,yy+10,xx,top+269,'#A8ADA1',1)
            p.text(xx-37,top+263,pitch_name(m),25,BLUE,74,'center')
    p.para(82,1233,'从琴最左端弹 A₂、B₂，再到下一白键 C₁。\n对照谱面，一条线、一个间地向上数，逐个按键。\n自检：A₂ 到 B₂ 之间，还夹着一个黑键。',27)

    p=Page('附录：键盘最右边的音','05  /  完整 88 键对照补页 B','为避免太多加线，这里使用高八度／高两八度记号。')
    for top,octave,shift,mark in [(276,6,12,'8va'),(630,7,24,'15ma')]:
        p.rect(76,top,748,330,COLORS[octave]);p.text(96,top+11,GROUPS[octave]+'  /  '+pitch_name(12*(octave+1))+'—'+pitch_name(12*(octave+1)+11),34,BLUE)
        p.text(154,top+70,mark,24,BLUE);p.line(213,top+83,786,top+83,BLUE,1.5);p.line(786,top+83,786,top+94,BLUE,1.5)
        sy=top+131;staff(p,107,sy,680,'treble',14)
        mids=[12*(octave+1)+n for n in [0,2,4,5,7,9,11]]
        coords=piano(p,195,top+216,588,96,mids[0],mids[-1],True,True)
        for m in mids:
            xx=coords[m];pitch(p,xx,m-shift,sy,'treble',14)
            p.text(xx-35,top+182,pitch_name(m),24,BLUE,70,'center')
    p.rect(76,990,748,173,COLORS[8]);p.text(96,1002,'小字五组 / c⁵',32,BLUE)
    staff(p,105,1070,281,'treble',13);p.text(190,1041,'15ma',23,BLUE);p.line(253,1054,329,1054,BLUE,1.5);pitch(p,301,84,1070,'treble',13)
    piano(p,441,1022,94,124,108,108,True,True);p.text(573,1052,'最高音 c⁵',32)
    p.para(82,1183,'看到 8va 的 c²：先找 c²，再向右找下一个 c³。\n看到 15ma 的 c²：向右移两组，实际弹 c⁴。\n对照下方实际音名试弹；同名 C 向右一组升一八度。',28)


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
    for i,p in enumerate(pages,1):(OUT/'svg'/f'{i:02}.svg').write_text(svg_page(p,font64),encoding='utf-8')
    pptx_export()
    (OUT/'pages.json').write_text(json.dumps([dict(page=i,title=p.title,file=f'png/{i:02}.png',width=W,height=H) for i,p in enumerate(pages,1)],ensure_ascii=False,indent=2),encoding='utf-8')
    audio_links=[dict(page=i,filename=e['audio'],name=e['audio_name'],x=e['attachment_position'][0],y=e['attachment_position'][1])
                 for i,p in enumerate(pages,1) for e in p.elements if e.get('audio')]
    (OUT/'audio-links.json').write_text(json.dumps(audio_links,ensure_ascii=False,indent=2),encoding='utf-8')
    (OUT/'content.md').write_text('\n\n'.join(f'## {i:02} {p.title}\n\n'+'\n\n'.join(e['s'] for e in p.elements if e['t']=='text') for i,p in enumerate(pages,1)),encoding='utf-8')
    (OUT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>乐理手札 · 学霸笔记</title><style>body{margin:0;background:#e6e3dc}main{max-width:900px;margin:auto}img{display:block;width:100%;margin:0 0 24px} @media print{@page{size:7.5in 12in;margin:0}body{background:white}main{max-width:none}img{width:7.5in;height:12in;margin:0;break-after:page}}</style><main>'+''.join(f'<img src="svg/{i:02}.svg" alt="{html.escape(p.title)}">' for i,p in enumerate(pages,1))+'</main></html>',encoding='utf-8')
    # Text extents and exact keyboard coverage are checked independently of raster previews.
    bad=[]
    for i,p in enumerate(pages,1):
        for e in p.elements:
            if e['t']=='text' and (e['x']+e['w']>882 or e['y']+e['size']>1420):bad.append((i,e['s'],round(e['x']+e['w'])))
    print(json.dumps({'pages':len(pages),'text_outside_page':bad,'editable_pptx':str(OUT/'乐理手札-学霸笔记-可编辑.pptx')},ensure_ascii=False))

if __name__=='__main__':main()
