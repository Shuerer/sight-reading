import concurrent.futures
import pathlib
import re
import urllib.parse
import urllib.request

dest = pathlib.Path(__file__).parent / 'font-comparison'
dest.mkdir(exist_ok=True)
text = '快速识谱错题本乐理手札纳音开发中敬请期待'

def download(name, url):
    data = urllib.request.urlopen(url, timeout=60).read()
    (dest / name).write_bytes(data)
    print(name, len(data), flush=True)

def wenkai():
    download('wenkai.ttf', 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.522/LXGWWenKai-Medium.ttf')

with concurrent.futures.ThreadPoolExecutor() as pool:
    tasks = [pool.submit(download, 'rounded.7z', 'https://github.com/CyanoHao/Resource-Han-Rounded/releases/download/v0.990/RHR-CN-0.990.7z'), pool.submit(wenkai)]
    for task in tasks:
        task.result()
