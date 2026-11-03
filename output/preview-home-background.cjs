const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const previous = file => execFileSync('git', ['show', `HEAD:${file}`], { cwd: root, encoding: 'utf8' });
const assetUrl = url => {
  const buffer = url === '/assets/home-release/parchment-background.png'
    ? execFileSync('git', ['show', `HEAD:miniprogram${url}`], { cwd: root })
    : fs.readFileSync(path.join(root, 'miniprogram', url));
  return `data:image/png;base64,${buffer.toString('base64')}`;
};
const homeFiles = ['wxml', 'wxss'].map(ext => `miniprogram/pages/home/home.${ext}`);
const before = homeFiles.map(previous);
const after = homeFiles.map(read);
assert.equal(after[0].slice(after[0].indexOf('<view class="home-quote">')), before[0].slice(before[0].indexOf('<view class="home-quote">')));
assert.equal(after[1].slice(after[1].indexOf('.home-quote {')), before[1].slice(before[1].indexOf('.home-quote {')));

function html([wxml, wxss]) {
  const css = `${read('miniprogram/app.wxss')}\n${wxss}`
    .replace(/(^|\n)page\s*\{/g, '$1body {')
    .replace(/(-?[\d.]+)rpx/g, (_, value) => `calc(100vw * ${Number(value) / 750})`)
    .replace(/url\(['"]?(\/assets\/[^'"\)]+)['"]?\)/g, (_, url) => `url('${assetUrl(url)}')`);
  const body = wxml.replace(/<image\b([^>]*?)\s*\/>/g, '<img$1>')
    .replace(/(<\/?)(view)\b/g, '$1div')
    .replace(/src="(\/assets\/[^"]+)"/g, (_, url) => `src="${assetUrl(url)}"`);
  return `<html><head><meta charset="utf-8"><style>body{margin:0}img[mode="aspectFit"]{object-fit:contain}${css}</style></head><body>${body}</body></html>`;
}

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const results = [];
  try {
    for (const width of [320, 390]) {
      const page = await browser.newPage({ viewport: { width, height: Math.round(width * 2.164) }, deviceScaleFactor: 2 });
      const layouts = [];
      for (const [version, files] of [['before', before], ['after', after]]) {
        await page.setContent(html(files));
        await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
        layouts.push(await page.locator('.home-card').evaluateAll(cards => cards.map(card => {
          const { x, y, width, height } = card.getBoundingClientRect();
          return { x, y, width, height, title: card.innerText.trim(), background: getComputedStyle(card).background, border: getComputedStyle(card).border, shadow: getComputedStyle(card).boxShadow };
        })));
        await page.screenshot({ path: path.join(__dirname, `home-background-${version}-${width}.png`), fullPage: true });
      }
      assert.deepEqual(layouts[1], layouts[0]);
      const state = await page.evaluate(() => ({
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
        imageCount: document.images.length,
        imagesLoaded: [...document.images].every(image => image.complete && image.naturalWidth > 0),
        cardReceivesPointer: [...document.querySelectorAll('.home-card')].every(card => {
          const rect = card.getBoundingClientRect();
          return card.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
        }),
        paperReceivesPointer: getComputedStyle(document.querySelector('.home-parchment')).pointerEvents
      }));
      assert.equal(state.horizontalOverflow, false);
      assert.equal(state.imagesLoaded, true);
      assert.equal(state.cardReceivesPointer, true);
      assert.equal(state.paperReceivesPointer, 'none');
      results.push({ width, cardStylesAndBoundsUnchanged: true, ...state });
      await page.close();
    }
    fs.writeFileSync(path.join(__dirname, 'home-background-preview-check.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
