const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const dir = path.resolve(__dirname, '../output/theory-notebook-v4');
(async () => {
  const browser = await chromium.launch({ executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true });
  const page = await browser.newPage({viewport:{width:900,height:1440},deviceScaleFactor:1.5});
  const items = JSON.parse(fs.readFileSync(path.join(dir,'pages.json'),'utf8'));
  const overflow=[];
  for (const item of items) {
    const n=String(item.page).padStart(2,'0');
    await page.goto(pathToFileURL(path.join(dir,`svg/${n}.svg`)).href);
    await page.evaluate(()=>document.fonts.ready);
    const outside=await page.evaluate(()=>[...document.querySelectorAll('text')].map(el=>({text:el.textContent,b:el.getBBox()})).filter(({b})=>b.x<0||b.x+b.width>900||b.y<0||b.y+b.height>1440).map(({text})=>text));
    if(outside.length)overflow.push({page:item.page,outside});
    await page.screenshot({path:path.join(dir,`png/${n}.png`)});
  }
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href);
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  await page.pdf({path:path.join(dir,'乐理手札-学霸笔记-阅读版.pdf'),printBackground:true,preferCSSPageSize:true});
  await browser.close();
  execFileSync('python',[path.join(__dirname,'notebook_rhythm_audio.py'),'--attach'],{stdio:'inherit'});
  fs.writeFileSync(path.join(dir,'render-check.json'),JSON.stringify({pages:items.length,overflow},null,2));
  console.log(JSON.stringify({pages:items.length,overflow}));
})();
