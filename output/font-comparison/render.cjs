const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const fonts = [
  { id: 'rounded', letter: 'A', name: '资源圆体 · Medium', note: '圆润、饱满，优先保证辨认速度', url: 'https://github.com/CyanoHao/Resource-Han-Rounded' },
  { id: 'xiaolai', letter: 'B', name: '小赖字体', note: '轻松的手写感，带一点小俏皮', url: 'https://github.com/lxgw/kose-font' },
  { id: 'wenkai', letter: 'C', name: '霞鹜文楷 · Medium', note: '清楚舒展，更有书卷气', url: 'https://github.com/lxgw/LxgwWenKai' },
  { id: 'kuaile', letter: 'D', name: '站酷快乐体', note: '活泼有个性，可爱感最明显', url: 'https://github.com/googlefonts/zcool-kuaile' },
];
const fontCss = [...fonts, {id:'current'}].map(f => `@font-face{font-family:'${f.id}';src:url(data:font/woff;base64,${fs.readFileSync(path.join(__dirname, f.id+'.woff')).toString('base64')}) format('woff');font-weight:400;font-style:normal}`).join('\n');
const panels = fonts.map(f => `<section><div class="label"><b>${f.letter}</b><div><h2>${f.name}</h2><p>${f.note}</p></div></div><div class="sample" style="font-family:'${f.id}'"><div class="titles"><span>快速识谱</span><span>错题本</span><span>乐理手札</span><span>纳音开发中</span></div><div class="phone"><small>接近手机标题的大小 · 22px</small><div>快速识谱　错题本　乐理手札</div><div>纳音开发中　敬请期待</div></div></div><a href="home-${f.id}.png">查看这款字体的首页效果 →</a></section>`).join('');
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>首页字体对比</title><style>${fontCss}
*{box-sizing:border-box}body{margin:0;padding:34px;background:#f6f0e5;color:#533821;font-family:'Microsoft YaHei',sans-serif}h1{font-size:28px;margin:0 0 8px}header p{margin:0;color:#826e59;font-size:15px}main{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px}section{padding:24px;background:#fff9e9;border:1px solid #d8c3a0;border-radius:18px}.label{display:flex;gap:12px;align-items:center}.label b{font-size:23px;color:#95713f}h2{font-size:18px;margin:0 0 5px}.label p{font-size:13px;margin:0;color:#927b61}.titles{display:grid;grid-template-columns:1fr 1fr;row-gap:18px;margin:28px 0;font-size:34px;color:#5a2b16;line-height:1.35}.phone{border-top:1px solid #e6d7bb;padding-top:14px;font-size:22px;color:#5a2b16;line-height:1.65}.phone small{font-family:'Microsoft YaHei',sans-serif;display:block;font-size:12px;color:#98836a;margin-bottom:8px}a{display:inline-block;font-size:12px;color:#8c673d;margin-top:15px;text-decoration:none}.current{margin-top:22px;padding:18px 24px;border-top:1px solid #d8c3a0;display:flex;gap:28px;align-items:center}.current label{font-size:13px;color:#927b61}.current div{font:34px 'current';color:#5a2b16}footer{color:#927b61;font-size:12px;margin-top:15px}button{font:inherit}@media(max-width:700px){main{grid-template-columns:1fr}body{padding:18px}}
</style><header><h1>字形饱满一点，读起来轻松一点</h1><p>四款真实字体 · 同字号、同颜色对比 · 仅预览，尚未替换小程序字体</p></header><main>${panels}</main><div class="current"><label>现在使用的字体<br>站酷庆科黄油体</label><div>快速识谱　错题本　乐理手札</div></div><footer>上方大字均为 34px，手机字号样本均为 22px；无人工拉伸或模拟加粗。${fonts.map(f=>` <a href="${f.url}">${f.letter} 字体来源</a>`).join('')}</footer></html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
const readStyles = file => read(file).replace(/@import\s+['"]([^'"]+)['"];?/g, (_, relative) => readStyles(path.join(path.dirname(file), relative)));
const asset = url => `data:image/png;base64,${fs.readFileSync(path.join(root, 'miniprogram', url)).toString('base64')}`;
const homeCss = `${readStyles('miniprogram/app.wxss')}\n${readStyles('miniprogram/pages/home/home.wxss')}`.replace(/(^|\n)page\s*\{/g, '$1body {').replace(/(-?[\d.]+)rpx/g, (_, v) => `calc(100vw * ${Number(v)/750})`).replace(/env\(safe-area-inset-bottom\)/g, '34px');
const body = read('miniprogram/pages/home/home.wxml').replace(/<image\b([^>]*?)\s*\/>/g,'<img$1>').replace(/(<\/?)(view)\b/g,'$1div').replace(/src="(\/assets\/[^"]+)"/g,(_,url)=>`src="${asset(url)}"`);
(async()=>{
 const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try {
  const page = await browser.newPage({viewport:{width:1040,height:1000},deviceScaleFactor:1.5});
  await page.setContent(html);
  await page.evaluate(()=>document.fonts.ready);
  for(const f of [...fonts,{id:'current'}]) assert(await page.evaluate(id=>[...document.fonts].some(f=>f.family===id&&f.status==='loaded'),f.id),f.id);
  await page.screenshot({path:path.join(__dirname,'comparison.png'),fullPage:true});
  for(const f of fonts){
   await page.setViewportSize({width:390,height:756});
   await page.setContent(`<meta charset="utf-8"><style>body{margin:0}img[mode="aspectFit"]{object-fit:contain}${homeCss}${fontCss}.home-card-title{font-family:'${f.id}'}</style>${body}`);
   await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
   await page.evaluate(()=>document.fonts.ready);
   assert(await page.evaluate(()=>[...document.querySelectorAll('.home-card-title')].every(t=>{const a=t.getBoundingClientRect(),b=t.closest('.home-card').getBoundingClientRect();return a.left>=b.left&&a.right<=b.right})),f.id+' title overflow');
   await page.screenshot({path:path.join(__dirname,`home-${f.id}.png`)});
  }
  console.log('Rendered 4 real-font homepage previews and comparison.png; all title glyphs loaded and fit.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
