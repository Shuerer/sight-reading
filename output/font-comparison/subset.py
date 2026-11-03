from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import json
root = Path(__file__).resolve().parents[2]
out = Path(__file__).parent
text = '快速识谱错题本乐理手札纳音开发中敬请期待'
sources = {
    'rounded': out / 'ResourceHanRoundedCN-Medium.ttf',
    'xiaolai': root / 'output/theory-notebook-v4/fonts/Xiaolai-Regular.ttf',
    'wenkai': out / 'wenkai.ttf',
    'kuaile': root / 'output/home-font-source/home-only.ttf',
    'current': root / 'output/home-font-source/qingke-only.ttf',
}
report = {}
for key, path in sources.items():
    font = TTFont(path)
    assert all(ord(c) in font.getBestCmap() for c in text), key
    report[key] = {'family': font['name'].getDebugName(1), 'all_title_glyphs_present': True}
    sub = subset.Subsetter()
    sub.populate(text=text)
    sub.subset(font)
    font.flavor = 'woff'
    font.save(out / (key + '.woff'))
(out / 'glyph-check.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print('All five fonts contain every homepage title glyph.')
