const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const previewDir = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(previewDir, 'preview-home-responsive.cjs'), 'utf8');
const html = new Function('require', '__dirname', source.split('(async () => {')[0] + '\nreturn html;')(require, previewDir);
const variants = [
  ['wenkai', 'A · 霞鹜文楷', 'Regular'],
  ['yozai', 'B · 悠哉字体', 'Medium'],
  ['zhuque', 'C · 朱雀仿宋', 'Regular'],
];
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 756 }, deviceScaleFactor: 2 });
    const panels = [];
    for (const [id, name, weight] of variants) {
      const font = fs.readFileSync(path.join(__dirname, id + '.woff')).toString('base64');
      await page.setContent(html(34));
      await page.addStyleTag({ content: `@font-face{font-family:QuotePreview;src:url(data:font/woff;base64,${font}) format('woff');font-weight:400}.home-quote-line{font-family:QuotePreview!important;font-weight:400!important}` });
      await page.evaluate(async () => {
        await document.fonts.load('20px QuotePreview', '种一棵树最好的时间是10年前，其次是现在');
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode()));
      });
      if (!await page.evaluate(() => document.fonts.check('20px QuotePreview'))) throw new Error('Font failed to load: ' + id);
      await page.screenshot({ path: path.join(__dirname, `home-${id}.png`) });
      const bounds = await page.locator('.home-quote').boundingBox();
      const clip = { x: 0, y: Math.max(0, bounds.y - 6), width: 390, height: bounds.height + 12 };
      const image = await page.screenshot({ path: path.join(__dirname, `quote-${id}.png`), clip });
      panels.push(`<section><header><strong>${name}</strong><span>${weight}</span></header><img src="data:image/png;base64,${image.toString('base64')}"></section>`);
      console.log(`${id}: loaded real font; rendered quote and full homepage`);
    }
    const result = `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:18px 20px 20px;background:#f8f2e7;color:#583f2a;font-family:'Microsoft YaHei',sans-serif}section{margin-bottom:16px;border:1px solid #d9c9af;border-radius:12px;overflow:hidden;background:#fffaf1}section:last-child{margin-bottom:0}header{display:flex;align-items:center;justify-content:space-between;padding:12px 14px}strong{font-size:17px}span{font-size:12px;color:#806d58}img{display:block;width:100%;height:auto}</style></head><body>${panels.join('')}</body></html>`;
    fs.writeFileSync(path.join(__dirname, 'comparison.html'), result);
    await page.setViewportSize({ width: 430, height: 900 });
    await page.setContent(result);
    await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
    await page.screenshot({ path: path.join(__dirname, 'comparison.png'), fullPage: true });
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
