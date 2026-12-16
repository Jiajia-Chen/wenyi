"""Portrait share slips: 1080 x 2160. Dev deps: Pillow/fonttools/brotli/Node.
python scripts/generate-portrait-cards.py [--font decoded-wenkai.ttf] [--logo 易]
All words come from public hexagram data; no personal AI readings are consumed.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
import json,subprocess,tempfile,argparse,math,random
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--font');p.add_argument('--logo',default='易');args=p.parse_args()
DATA=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import{hexagrams}from'./public/data.js';import{english}from'./public/english.js';import{shareReading}from'./public/share-data.js';console.log(JSON.stringify({hexagrams,english,readings:hexagrams.map(h=>shareReading(h.number))}));"],cwd=ROOT))
tmp=tempfile.TemporaryDirectory();regular=Path(args.font) if args.font else Path(tmp.name)/'wenkai.ttf'
if not args.font:
 font=TTFont(ROOT/'public/assets/wenkai.woff2');font.flavor=None;font.save(regular)
brush=ROOT/'public/assets/brush.ttf';cmap=TTFont(brush).getBestCmap();regular_cmap=TTFont(regular).getBestCmap()
def font(size,calligraphy=False):return ImageFont.truetype(str(brush if calligraphy else regular),size)
def wrap(draw,text,f,width,en=False):
 out=[];line=''
 for word in (text.split() if en else list(text)):
  attempt=(line+' '+word) if en and line else line+word
  if line and draw.textlength(attempt,font=f)>width:out.append(line);line=word
  else:line=attempt
 if line:out.append(line)
 return out

def center(draw,text,y,size,width=870,color='#e5cf98',calligraphy=False,en=False,gap=12):
 lines=wrap(draw,text,font(size,calligraphy),width,en)
 for line in lines:
  draw.text((540,y),line,font=font(size,calligraphy),fill=color,anchor='mt');y+=size+gap
 return y

W,H=1080,2160
bg=Image.new('RGB',(W,H));pix=bg.load()
for y in range(H):
 for x in range(W):
  glow=math.exp(-((x-540)**2/270000+(y-540)**2/600000));grain=math.sin(x/70+y/110)*.7
  pix[x,y]=(int(25+22*glow+grain),int(25+21*glow+grain),int(25+19*glow+grain))
bg=bg.convert('RGBA')
# Genuine Small Seal glyphs, centered at their native proportions.
watermark_font=ROOT/'scripts/fonts/chongxi_seal.otf'
watermark_cmap=TTFont(watermark_font).getBestCmap()
assert all(ord(char) in watermark_cmap for char in '易經'), 'Missing Small Seal glyph'
watermark=Image.new('RGBA',(W,H));wd=ImageDraw.Draw(watermark)
small_seal=ImageFont.truetype(str(watermark_font),650)
for char,y in [('易',420),('經',1080)]:
 bbox=wd.textbbox((0,0),char,font=small_seal)
 wd.text((540-(bbox[0]+bbox[2])/2,y-bbox[1]),char,font=small_seal,fill=(206,201,188,18))
bg=Image.alpha_composite(bg,watermark)
clouds=Image.open(ROOT/'public/assets/ritual/xiangyun-frame-v1.png').convert('RGBA').resize((W,H),Image.Resampling.LANCZOS)
bg.alpha_composite(clouds)

# The website's existing bronze bi is the centerpiece, not a replacement icon.
plate=Image.open(ROOT/'public/assets/ritual/bronze-disc-v1.png').convert('RGBA').resize((430,430),Image.Resampling.LANCZOS)
# Open the center through the artwork and shadow, exposing the card background.
alpha=plate.getchannel('A');ad=ImageDraw.Draw(alpha);ad.ellipse((116,116,314,314),fill=0);plate.putalpha(alpha.filter(ImageFilter.GaussianBlur(.65)))
shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow)
sd.ellipse((325,228,755,658),fill=(0,0,0,175));sd.ellipse((431,334,649,552),fill=(0,0,0,0))
bg=Image.alpha_composite(bg,shadow.filter(ImageFilter.GaussianBlur(15)))
bg.alpha_composite(plate,(325,208))
# A softly worn silk field holds the six lines as one small gua painting.
silk=Image.new('RGBA',(540,366));sp=silk.load();rng=random.Random(164)
for sy in range(366):
 for sx in range(540):
  edge=min(sx,539-sx,sy,365-sy)
  fade=min(1,max(0,(edge+rng.uniform(-5,5))/30))
  fiber=math.sin(sy*3.1)*3+math.sin(sx*2.2)*2+rng.uniform(-6,6)
  sp[sx,sy]=(int(108+fiber),int(99+fiber),int(79+fiber),int(46*fade))
bg.alpha_composite(silk,(270,970))
# Independent sections keep the bronze emblem and hexagram from colliding.
d=ImageDraw.Draw(bg)
center(d,'一卦一念 / A MOMENT OF REFLECTION',1935,19,color='#aaa887')
center(d,'Chongxi Seal · Wang Hsin-Yi · Academia Sinica',1974,14,color='#8d897f')
center(d,'CC BY-ND 3.0 TW · xiaoxue.iis.sinica.edu.tw/chongxi',1996,12,color='#8d897f')
def chinese_number(n):
 digits='零一二三四五六七八九'
 return digits[n] if n<10 else ('十' if n<20 else digits[n//10]+'十')+(digits[n%10] if n%10 else '')

OUT=ROOT/'public/assets/share/portrait';OUT.mkdir(parents=True,exist_ok=True)
for n in range(1,65):
 h=DATA['hexagrams'][n-1];e=DATA['english'][n-1];r=DATA['readings'][n-1]
 im=bg.copy();draw=ImageDraw.Draw(im)
 for row,value in enumerate(reversed(h['lines_bottom_to_top'])):
  y=1020+row*44
  for a,b in ([(346,734)] if value else [(346,512),(568,734)]):
   # Warm gold brushwork: uneven edges and tapered terminals, always six readable bars.
   ink_rng=random.Random(n*1000+row*20+a)
   top=[(a+3,y+2)]+[(x,y+math.sin((x-a)/(b-a)*9)*.8+ink_rng.uniform(-.45,.45)) for x in range(a+7,b-8,4)]+[(b-3,y+1),(b,y+15)]
   bottom=[(b-6,y+20)]+[(x,y+20+math.sin((x-a)/(b-a)*7)*.7+ink_rng.uniform(-.4,.4)) for x in range(b-10,a+6,-4)]+[(a,y+18)]
   draw.polygon(top+bottom,fill='#c9ae75')
   for _ in range((b-a)//5):
    x=ink_rng.randint(a+9,b-9);yy=ink_rng.randint(y+4,y+15)
    draw.point((x,yy),fill=ink_rng.choice(['#bda16b','#d2b980','#c1a773']))
 # Native Small Seal Chinese numerals, engraved vertically in the bi opening.
 numeral=chinese_number(n)
 assert all(ord(c) in watermark_cmap for c in numeral), n
 size,step={1:(145,0),2:(103,80),3:(81,61)}[len(numeral)]
 for index,char in enumerate(numeral):
  glyph_size=size
  number_font=ImageFont.truetype(str(watermark_font),glyph_size)
  bbox=draw.textbbox((0,0),char,font=number_font)
  cx,cy=540,423+(index-(len(numeral)-1)/2)*step
  # Keep each glyph within the circular opening without stretching it.
  while (len(numeral)>1 and bbox[3]-bbox[1]>step-12) or any((x-cx)**2+(y-423)**2>96**2 for x in [cx-(bbox[2]-bbox[0])/2,cx+(bbox[2]-bbox[0])/2] for y in [cy-(bbox[3]-bbox[1])/2,cy+(bbox[3]-bbox[1])/2]):
   glyph_size-=1;assert glyph_size>35,(n,char)
   number_font=ImageFont.truetype(str(watermark_font),glyph_size);bbox=draw.textbbox((0,0),char,font=number_font)
  draw.text((cx-(bbox[0]+bbox[2])/2,cy-(bbox[1]+bbox[3])/2),char,font=number_font,fill='#e5cc91')
 use_brush=all(ord(c) in cmap for c in h['name']+'卦'+h['full_name']+r['meaningZh'])
 assert all(ord(c) in (cmap if use_brush else regular_cmap) for c in h['name']+'卦'+h['full_name']+r['meaningZh']),n
 center(draw,'易经六十四卦 · 第'+chinese_number(n)+'卦',664,36,color='#c5b48f')
 center(draw,f'I CHING · HEXAGRAM {n} OF 64',714,22,color='#aaa69c')
 center(draw,h['name']+'卦',757,112,calligraphy=use_brush)
 center(draw,h['full_name'],892,39,calligraphy=use_brush)
 center(draw,e['name'],944,25,color='#b8bea0',en=True)
 center(draw,'卦义 / THE SYMBOL',1330,18,color='#ad9160')
 y=center(draw,r['meaningZh'],1380,44,width=880,calligraphy=use_brush,gap=7)
 y=center(draw,r['meaningEn'],y+9,22,width=870,color='#bdc2a7',en=True,gap=7)
 assert y<=1580,(n,'meaning too long',y)
 center(draw,'一念简读 / A SMALL REFLECTION',1660,19,color='#ad9160')
 zhsize,ensize=30,22
 while True:
  end=1720+len(wrap(draw,r['reflectionZh'],font(zhsize),860))*(zhsize+8)+8+len(wrap(draw,r['reflectionEn'],font(ensize),860,True))*(ensize+6)
  if end<=1950:break
  zhsize-=1;ensize-=1
  assert zhsize>=27 and ensize>=19,(n,'reflection too long')
 y=center(draw,r['reflectionZh'],1720,zhsize,width=860,gap=8,color='#e0dac0')
 center(draw,r['reflectionEn'],y+8,ensize,width=860,color='#b7bea2',en=True,gap=6)
 im.convert('RGB').quantize(colors=224).save(OUT/f'hexagram-{n:02}.png',optimize=True)
im=bg.copy();draw=ImageDraw.Draw(im);center(draw,'易',371,100,calligraphy=True);center(draw,'易经',700,136,calligraphy=True);center(draw,'一卦一念',855,39,calligraphy=True);center(draw,'The Book of Changes',908,25,en=True)
center(draw,'转一念，见一卦。',1380,44,calligraphy=True);center(draw,'A small turn. A new perspective.',1460,22,en=True)
center(draw,'六十四卦，六十四种观察世界的方式。',1720,30);center(draw,'Sixty-four ways to see the world.',1810,22,en=True)
im.convert('RGB').quantize(colors=224).save(OUT/'wenyi.png',optimize=True)
print('65 bronze-bi portrait cards generated; seal-script ornaments, calligraphy, six lines and public reading checked.')
