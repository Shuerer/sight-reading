const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const dir = path.resolve(__dirname, '../output/theory-notebook-v4');
const selectedPages = process.argv.slice(2).map(Number);
if (selectedPages.some(n => !Number.isInteger(n) || n < 1)) throw new Error('Expected page numbers');
function writeOutput(file, bytes) {
  const temporary = `${file}.render-tmp`;
  fs.writeFileSync(temporary, bytes);
  fs.renameSync(temporary, file);
}
(async () => {
  const browser = await chromium.launch({ executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true });
  try {
  const page = await browser.newPage({viewport:{width:900,height:1440},deviceScaleFactor:1.5});
  const items = JSON.parse(fs.readFileSync(path.join(dir,'pages.json'),'utf8'));
  if (selectedPages.some(n => !items.some(item => item.page === n))) throw new Error('Unknown page number');
  const renderItems = selectedPages.length ? items.filter(item => selectedPages.includes(item.page)) : items;
  const overflow = selectedPages.length
    ? JSON.parse(fs.readFileSync(path.join(dir,'render-check.json'),'utf8')).overflow.filter(item => !selectedPages.includes(item.page))
    : [];
  for (const item of renderItems) {
    const n=String(item.page).padStart(2,'0');
    await page.goto(pathToFileURL(path.join(dir,`svg/${n}.svg`)).href);
    await page.evaluate(()=>document.fonts.ready);
    const outside=await page.evaluate(()=>[...document.querySelectorAll('text')].map(el=>({text:el.textContent,b:el.getBBox()})).filter(({b})=>b.x<0||b.x+b.width>900||b.y<0||b.y+b.height>1440).map(({text})=>text));
    if(outside.length)overflow.push({page:item.page,outside});
    writeOutput(path.join(dir,`png/${n}.png`), await page.screenshot());
  }
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href);
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  writeOutput(path.join(dir,'乐理手札-学霸笔记-阅读版.pdf'), await page.pdf({printBackground:true,preferCSSPageSize:true}));
  execFileSync('python',[path.join(__dirname,'notebook_rhythm_audio.py'),'--attach'],{stdio:'inherit'});
  fs.writeFileSync(path.join(dir,'render-check.json'),JSON.stringify({pages:items.length,overflow},null,2));
  console.log(JSON.stringify({pages:items.length,overflow}));
  } finally {
    await browser.close();
  }
})();
