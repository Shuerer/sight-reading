"""Embed a Xiaolai subset for the text in the homepage WXML."""
import base64
import io
import re
import shutil
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


root = Path(__file__).resolve().parents[1]
source = root / 'output/theory-notebook-v4/fonts'
destination = root / 'miniprogram/assets/fonts'
wxml = (root / 'miniprogram/pages/home/home.wxml').read_text(encoding='utf-8')
text = ''.join(part.strip() for part in re.findall(r'>([^<>]+)<', wxml))
font = TTFont(source / 'Xiaolai-Regular.ttf', recalcTimestamp=False)
missing = set(map(ord, text)) - set(font.getBestCmap())
if missing:
    raise ValueError(f'Missing homepage glyphs: {sorted(missing)}')

options = subset.Options()
options.name_IDs = ['*']
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
names = {1: 'HomeXiaolai', 2: 'Regular', 3: 'HomeXiaolai-Regular',
         4: 'HomeXiaolai Regular', 6: 'HomeXiaolai-Regular',
         16: 'HomeXiaolai', 17: 'Regular'}
for record in font['name'].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())

font.flavor = 'woff'
buffer = io.BytesIO()
font.save(buffer)
encoded = base64.b64encode(buffer.getvalue()).decode('ascii')
stylesheet = """/* Xiaolai homepage subset. SIL OFL 1.1; see Xiaolai-OFL.txt.
   Rebuild with: python tools/build-home-font.py */
@font-face {
  font-family: 'HomeXiaolai';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff;base64,%s') format('woff');
}
""" % encoded
destination.mkdir(parents=True, exist_ok=True)
(destination / 'home-xiaolai.wxss').write_text(stylesheet, encoding='utf-8')
shutil.copyfile(source / 'Xiaolai-OFL.txt', destination / 'Xiaolai-OFL.txt')
print(f'HomeXiaolai: {len(set(text))} characters, {len(buffer.getvalue())} font bytes')
