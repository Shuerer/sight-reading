const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const readStyles = file => read(file).replace(/@import\s+['"]([^'"]+)['"];?/g, (_, relative) => readStyles(path.join(path.dirname(file), relative)));
const assetUrl = url => `data:image/png;base64,${fs.readFileSync(path.join(root, 'miniprogram', url)).toString('base64')}`;
const viewports = [
  { width: 320, height: 480, safeBottom: 0 },
  { width: 320, height: 480, safeBottom: 34 },
  { width: 375, height: 579, safeBottom: 0 },
  { width: 390, height: 579, safeBottom: 34 },
  { width: 390, height: 756, safeBottom: 34 },
  { width: 430, height: 844, safeBottom: 34 },
];

function html(safeBottom) {
  const css = `${readStyles('miniprogram/app.wxss')}\n${readStyles('miniprogram/pages/home/home.wxss')}`
    .replace(/(^|\n)page\s*\{/g, '$1body {')
    .replace(/(-?[\d.]+)rpx/g, (_, value) => `calc(100vw * ${Number(value) / 750})`)
    .replace(/env\(safe-area-inset-bottom\)/g, `${safeBottom}px`)
    .replace(/url\(['"]?(\/assets\/[^'"\)]+)['"]?\)/g, (_, url) => `url('${assetUrl(url)}')`);
  const body = read('miniprogram/pages/home/home.wxml')
    .replace(/<image\b([^>]*?)\s*\/>/g, '<img$1>')
    .replace(/(<\/?)(view)\b/g, '$1div')
    .replace(/src="(\/assets\/[^"]+)"/g, (_, url) => `src="${assetUrl(url)}"`);
  return `<html><head><meta charset="utf-8"><style>body{margin:0}img[mode="aspectFit"]{object-fit:contain}${css}</style></head><body>${body}</body></html>`;
}

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const results = [];
  try {
    for (const { width, height, safeBottom } of viewports) {
      // These dimensions represent the webview below the native navigation bar.
      await page.setViewportSize({ width, height });
      await page.setContent(html(safeBottom));
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
      await page.evaluate(() => document.fonts.ready);
      const state = await page.evaluate(({ safeBottom }) => {
        const rect = element => {
          const { x, y, width, height, right, bottom } = element.getBoundingClientRect();
          return { x, y, width, height, right, bottom };
        };
        const inside = (child, parent) => child.x >= parent.x - 1 && child.y >= parent.y - 1 && child.right <= parent.right + 1 && child.bottom <= parent.bottom + 1;
        const cards = [...document.querySelectorAll('.home-card')].map(card => {
          const bounds = rect(card);
          const title = rect(card.querySelector('.home-card-title'));
          const artElement = card.querySelector('img');
          const art = rect(artElement);
          const scale = Math.min(art.width / artElement.naturalWidth, art.height / artElement.naturalHeight);
          const renderedArt = {
            x: art.x + (art.width - artElement.naturalWidth * scale) / 2,
            y: art.y + (art.height - artElement.naturalHeight * scale) / 2,
            width: artElement.naturalWidth * scale,
            height: artElement.naturalHeight * scale,
          };
          // The practice staff intentionally flows past the card edges; its notes and book must fit.
          const sourceBounds = artElement.classList.contains('home-card-art--practice')
            ? { x: 160, y: 18, right: 540, bottom: 417 }
            : { x: 0, y: 0, right: artElement.naturalWidth, bottom: artElement.naturalHeight };
          const subject = {
            x: renderedArt.x + sourceBounds.x * scale,
            y: renderedArt.y + sourceBounds.y * scale,
            right: renderedArt.x + sourceBounds.right * scale,
            bottom: renderedArt.y + sourceBounds.bottom * scale,
          };
          const practiceFrame = card.querySelector('.home-practice-art-frame');
          const staffVisibleLeft = practiceFrame
            ? Math.max(0, rect(practiceFrame).x, renderedArt.x + 24 * scale)
            : null;
          const overlaps = title.y < art.bottom - 2 && title.bottom > art.y + 2;
          return {
            title: card.innerText.trim(), bounds,
            titleFits: inside(title, bounds),
            artHeight: art.height,
            renderedArt,
            subjectFits: inside(subject, bounds),
            staffCrossesLeft: practiceFrame ? staffVisibleLeft < bounds.x - 2 : null,
            staffStopsAtRightEdge: practiceFrame ? rect(practiceFrame).right <= bounds.right : null,
            artFitsVertically: art.y >= bounds.y && art.bottom <= bounds.bottom,
            titleOverlapsArt: overlaps,
            titleFontSize: Number.parseFloat(getComputedStyle(card.querySelector('.home-card-title')).fontSize),
            hitTest: card.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)),
            clearsSafeArea: bounds.bottom <= innerHeight - safeBottom,
          };
        });
        const quote = document.querySelector('.home-quote');
        const quoteBounds = rect(quote);
        const image = quote.querySelector('img');
        const scale = Math.min(quoteBounds.width / image.naturalWidth, quoteBounds.height / image.naturalHeight);
        const frame = {
          x: quoteBounds.x + (quoteBounds.width - image.naturalWidth * scale) / 2,
          y: quoteBounds.y + (quoteBounds.height - image.naturalHeight * scale) / 2,
          width: image.naturalWidth * scale,
          height: image.naturalHeight * scale,
        };
        const safeQuote = {
          x: frame.x + frame.width * 0.08, y: frame.y + frame.height * 0.17,
          right: frame.x + frame.width * 0.92, bottom: frame.y + frame.height * 0.83,
        };
        const quoteLinesInsideFrame = [...quote.querySelectorAll('.home-quote-line')].every(line => inside(rect(line), safeQuote));
        window.clicks = [];
        document.querySelectorAll('[bindtap]').forEach(card => card.addEventListener('click', () => window.clicks.push(card.getAttribute('bindtap'))));
        return {
          documentWidth: document.documentElement.scrollWidth,
          documentHeight: document.documentElement.scrollHeight,
          horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
          verticalOverflow: document.documentElement.scrollHeight > innerHeight,
          imagesLoaded: [...document.images].every(item => item.complete && item.naturalWidth > 0),
          paperReceivesPointer: getComputedStyle(document.querySelector('.home-parchment')).pointerEvents,
          quoteLinesInsideFrame,
          quoteBounds,
          cards,
        };
      }, { safeBottom });
      assert.equal(state.horizontalOverflow, false);
      assert.equal(state.verticalOverflow, false);
      assert.equal(state.imagesLoaded, true);
      assert.equal(state.paperReceivesPointer, 'none');
      assert.equal(state.quoteLinesInsideFrame, true, `quote clipped at ${width}x${height}`);
      assert.equal(state.cards.length, 4);
      assert.equal(state.cards[0].staffCrossesLeft, true, 'practice staff does not cross the left border');
      assert.equal(state.cards[0].staffStopsAtRightEdge, true, 'practice staff spills toward the next card');
      for (const card of state.cards) {
        assert.equal(card.titleFits, true, `title clipped: ${card.title}`);
        assert.equal(card.artFitsVertically, true, `art clipped: ${card.title}`);
        assert.equal(card.subjectFits, true, `illustration subject clipped: ${card.title}`);
        assert.equal(card.titleOverlapsArt, false, `art covers title: ${card.title}`);
        assert.ok(card.artHeight > 40, `art too short: ${card.title}`);
        assert.ok(card.titleFontSize >= 14);
        assert.equal(card.hitTest, true);
        assert.equal(card.clearsSafeArea, true);
      }
      for (const card of state.cards.slice(0, 3)) {
        await page.mouse.click(card.bounds.x + card.bounds.width / 2, card.bounds.y + card.bounds.height / 2);
      }
      assert.deepEqual(await page.evaluate(() => window.clicks), ['goToChapters', 'goToMistakes', 'goToTheoryNotebook']);
      await page.mouse.move(0, 0);
      const screenshot = `home-responsive-${width}x${height}-safe${safeBottom}.png`;
      await page.screenshot({ path: path.join(__dirname, screenshot), fullPage: true });
      results.push({ width, height, safeBottom, screenshot, ...state });
    }
    fs.writeFileSync(path.join(__dirname, 'home-responsive-check.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results.map(({ width, height, safeBottom, verticalOverflow, quoteLinesInsideFrame, cards }) => ({
      width, height, safeBottom, verticalOverflow, quoteLinesInsideFrame,
      cardHeights: cards.map(card => Math.round(card.bounds.height)),
      minimumArtHeight: Math.round(Math.min(...cards.map(card => card.artHeight))),
      titlesAndArtFit: cards.every(card => card.titleFits && card.artFitsVertically && !card.titleOverlapsArt),
      allCardsClickable: cards.every(card => card.hitTest),
    })), null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
