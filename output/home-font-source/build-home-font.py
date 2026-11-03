"""Build the embedded homepage font from the locally archived Google Fonts subset."""
import base64
import hashlib
import io
import json
from pathlib import Path

from fontTools.ttLib import TTFont


source = Path(__file__).resolve().parent
destination = source.parents[1] / 'miniprogram/assets/fonts'
destination.mkdir(parents=True, exist_ok=True)
text = '快速识谱错题本乐理手札纳音开发中敬请期待'
original_bytes = (source / 'home-only.ttf').read_bytes()
font = TTFont(io.BytesIO(original_bytes))
assert all(ord(character) in font.getBestCmap() for character in text)

# The derivative's internal family agrees with the local CSS family.
names = {1: 'HomeRounded', 2: 'Regular', 3: '1.000;HomeRounded-Regular',
         4: 'HomeRounded Regular', 6: 'HomeRounded-Regular'}
for record in font['name'].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())

font.flavor = 'woff'
buffer = io.BytesIO()
font.save(buffer)
woff_bytes = buffer.getvalue()
(source / 'home-rounded.woff').write_bytes(woff_bytes)
encoded = base64.b64encode(woff_bytes).decode('ascii')
stylesheet = """/* ZCOOL KuaiLe homepage subset, renamed HomeRounded. SIL OFL 1.1; see OFL.txt. */
@font-face {
  font-family: 'HomeRounded';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff;base64,%s') format('woff');
}
""" % encoded
(destination / 'home-rounded.wxss').write_bytes(stylesheet.encode('utf-8'))

provenance = {
    'family': 'HomeRounded',
    'upstream_family': 'ZCOOL KuaiLe',
    'upstream_version': '1.000',
    'upstream_repository': 'https://github.com/googlefonts/zcool-kuaile',
    'official_license_source': 'https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolkuaile/OFL.txt',
    'license': 'SIL Open Font License 1.1',
    'copyright': 'Copyright 2018 The ZCOOL KuaiLe Project Authors (https://github.com/googlefonts/zcool-kuaile)',
    'official_subset_css': (source / 'home-only.css').read_text(encoding='utf-8'),
    'glyphs': text,
    'source_sha256': hashlib.sha256(original_bytes).hexdigest(),
    'woff_sha256': hashlib.sha256(woff_bytes).hexdigest(),
    'woff_bytes': len(woff_bytes),
    'wxss_bytes': len(stylesheet.encode('utf-8')),
    'changes': 'Google Fonts text subset; internal family renamed HomeRounded; WOFF encoding; Base64 embedded in WXSS.',
    'runtime': 'The complete font subset is embedded in WXSS; no network font request.',
    'wxss_reference': 'https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/icon/README.md',
}
(destination / 'home-rounded-source.json').write_text(
    json.dumps(provenance, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'woff_bytes': len(woff_bytes), 'wxss_bytes': len(stylesheet.encode('utf-8'))}))
