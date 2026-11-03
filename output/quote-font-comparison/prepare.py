from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import urllib.request
import zipfile
from fontTools.ttLib import TTFont
from fontTools import subset

out = Path(__file__).resolve().parent
sources = {
    'wenkai': 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.522/LXGWWenKai-Regular.ttf',
    'yozai': 'https://github.com/lxgw/yozai-font/releases/download/v0.868/Yozai-Medium.ttf',
    'zhuque': 'https://github.com/TrionesType/zhuque/releases/download/v0.212/ZhuqueFangsong-v0.212.zip',
}
quote = '种一棵树最好的时间是10年前，其次是现在'

def prepare(item):
    key, url = item
    target = out / (key + ('.zip' if url.endswith('.zip') else '.ttf'))
    if not target.exists():
        urllib.request.urlretrieve(url, target)
    if key == 'zhuque':
        with zipfile.ZipFile(target) as archive:
            name = next(n for n in archive.namelist() if n.lower().endswith(('.ttf', '.otf')))
            target = out / Path(name).name
            target.write_bytes(archive.read(name))
    font = TTFont(target)
    assert all(ord(c) in font.getBestCmap() for c in quote), key
    family = font['name'].getDebugName(1)
    weight = font['OS/2'].usWeightClass
    selection = subset.Subsetter()
    selection.populate(text=quote)
    selection.subset(font)
    font.flavor = 'woff'
    font.save(out / (key + '.woff'))
    return f'{key}: {family}, weight={weight}, quote glyphs verified'

for result in ThreadPoolExecutor(max_workers=3).map(prepare, sources.items()):
    print(result)
