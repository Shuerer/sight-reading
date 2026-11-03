from pathlib import Path
import concurrent.futures
import urllib.request
import shutil
out = Path(__file__).parent
urls = {
 'rounded-OFL.txt': 'https://raw.githubusercontent.com/CyanoHao/Resource-Han-Rounded/master/OFL-License.txt',
 'wenkai-OFL.txt': 'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/OFL.txt',
 'kuaile-OFL.txt': 'https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolkuaile/OFL.txt',
}
def get(item):
 name, url = item
 (out/name).write_bytes(urllib.request.urlopen(url, timeout=25).read())
 return name
with concurrent.futures.ThreadPoolExecutor() as pool:
 for name in pool.map(get, urls.items()):
  print(name, flush=True)
shutil.copyfile(out.parent/'theory-notebook-v4/fonts/Xiaolai-OFL.txt', out/'xiaolai-OFL.txt')
shutil.copyfile(out.parents[1]/'miniprogram/assets/fonts/OFL.txt', out/'current-OFL.txt')
