"""Generate public-only bilingual hexagram cards. Dev deps: Pillow, fonttools, brotli, Node.
Run from the project root: python scripts/generate-share-cards.py
Pass --font /path/to/decoded-wenkai.ttf if WOFF2 decoding is unavailable.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
import json, subprocess, tempfile, argparse, math
ROOT=Path(__file__).resolve().parents[1]
DATA=json.loads(subprocess.check_output(['node','--input-type=module','-e',
 "import{hexagrams}from'./public/data.js';import{english}from'./public/english.js';import{shareReading}from'./public/share-data.js';console.log(JSON.stringify({hexagrams,english,readings:hexagrams.map(h=>shareReading(h.number))}));"],cwd=ROOT))
OUT=ROOT/'public/assets/share';OUT.mkdir(parents=True,exist_ok=True)
parser=argparse.ArgumentParser();parser.add_argument('--font');args=parser.parse_args()
temp=tempfile.TemporaryDirectory();fontpath=Path(args.font) if args.font else Path(temp.name)/'wenkai.ttf'
if not args.font:
 font=TTFont(ROOT/'public/assets/wenkai.woff2');font.flavor=None;font.save(fontpath)
brush=ROOT/'public/assets/brush.ttf';brush_chars=TTFont(brush).getBestCmap();regular_chars=TTFont(fontpath).getBestCmap()
def f(size,calligraphy=False):return ImageFont.truetype(str(brush if calligraphy else fontpath),size)
def wrapped(draw,text,font,width,en=False):
 units=text.split(' ') if en else list(text);lines=[];line=''
 for u in units:
  trial=(line+' '+u if line and en else line+u)
  if line and draw.textlength(trial,font=font)>width:lines.append(line);line=u
  else:line=trial
 if line:lines.append(line)
 return lines

def block(draw,text,xy,size,width,fill,en=False,spacing=8):
 font=f(size);y=xy[1]
 for line in wrapped(draw,text,font,width,en):
  draw.text((xy[0],y),line,font=font,fill=fill,anchor='lt');y+=size+spacing
 return y

def centered(draw,text,y,size,width=300,calligraphy=False,fill='#f0e9d4'):
 usebrush=calligraphy and all(ord(c) in brush_chars for c in text)
 assert all(ord(c) in (brush_chars if usebrush else regular_chars) for c in text if not c.isspace()),text
 while draw.textlength(text,font=f(size,usebrush))>width:size-=1
 draw.text((188,y),text,font=f(size,usebrush),fill=fill,anchor='mt')

W,H=1200,630
bg=Image.new('RGB',(W,H));px=bg.load()
for y in range(H):
 for x in range(W):
  if x<376:
   glow=math.exp(-((x-210)**2/70000+(y-220)**2/90000));px[x,y]=(int(13+12*glow),int(32+15*glow),int(27+12*glow))
  else:
   shade=int(4*(y/H));px[x,y]=(18-shade,35-shade,29-shade)
d=ImageDraw.Draw(bg);d.line((375,0,375,H),fill='#bca778',width=2)
d.line((44,83,332,83),fill='#66735c');d.text((44,38),'我的卦象 / MY HEXAGRAM',font=f(19),fill='#d8c59b')
d.line((430,283,1140,283),fill='#655b40');d.text((430,49),'卦意 / THE SYMBOL',font=f(18),fill='#b49a65')
d.text((430,311),'一念简读 / A SMALL REFLECTION',font=f(18),fill='#b49a65')
d.line((430,566,1140,566),fill='#655b40');d.text((430,590),'借一卦，换一个看世界的角度。',font=f(16),fill='#a9b49c',anchor='lm');d.text((1140,590),'问易 / WENYI',font=f(18),fill='#cfb780',anchor='rm')

def drawlines(draw,values):
 for row,value in enumerate(reversed(values)):
  y=405+row*26
  for left,right in ([(99,277)] if value else [(99,175),(201,277)]):
   draw.rectangle((left,y,right,y+10),fill='#d8c59b')

for n in range(1,65):
 h=DATA['hexagrams'][n-1];e=DATA['english'][n-1];r=DATA['readings'][n-1]
 im=bg.copy();draw=ImageDraw.Draw(im)
 centered(draw,f'{n:02} / 64',109,24,fill='#c9b78e')
 centered(draw,h['name'],158,116,calligraphy=True)
 centered(draw,h['full_name'],293,26)
 centered(draw,e['name'],337,24,fill='#c9cfba')
 drawlines(draw,h['lines_bottom_to_top']);centered(draw,'六爻 / SIX LINES',583,16,fill='#9da992')
 y=block(draw,r['meaningZh'],(430,96),33,706,'#e5cd97',spacing=9)
 y=block(draw,r['meaningEn'],(430,y+15),23,706,'#abb9a1',True,7)
 assert y<274,(n,'meaning',y)
 size=29;en_size=23
 while True:
  zh_lines=wrapped(draw,r['reflectionZh'],f(size),706)
  en_lines=wrapped(draw,r['reflectionEn'],f(en_size),706,True)
  end=353+len(zh_lines)*(size+9)+12+len(en_lines)*(en_size+7)
  if end<=550:break
  size-=1;en_size-=1
  assert size>=24 and en_size>=18,(n,'too much text')
 y=block(draw,r['reflectionZh'],(430,353),size,706,'#d2d8be',spacing=9)
 y=block(draw,r['reflectionEn'],(430,y+12),en_size,706,'#abb9a1',True,7)
 assert y<=550,(n,'reflection',y)
 im.quantize(colors=192).save(OUT/f'hexagram-{n:02}.png',optimize=True)
# Generic card remains available for a direct /share link without a hexagram.
im=bg.copy();draw=ImageDraw.Draw(im);centered(draw,'问易',156,116,calligraphy=True);centered(draw,'一卦一念',293,26);centered(draw,'The Book of Changes',337,24);drawlines(draw,[1]*6)
block(draw,'转一念，见一卦。',(430,96),33,706,'#e5cd97');block(draw,'A small turn. A new perspective.',(430,153),23,706,'#abb9a1',True)
block(draw,'六条爻线，六十四种观察世界的方式。',(430,353),29,706,'#d2d8be');block(draw,'Six lines. Sixty-four ways of seeing the world.',(430,420),23,706,'#abb9a1',True)
im.quantize(colors=192).save(OUT/'wenyi.png',optimize=True)
print('Generated 65 public-only cards, 1200 x 630; all text fits.')
