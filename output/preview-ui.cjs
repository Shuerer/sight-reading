// Local browser verification of the real WXML, WXSS, and page handlers.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const root = path.resolve(__dirname, '..');
const storage = new Map();
let navigation;
global.wx = {
  getStorageSync: key => storage.has(key) ? structuredClone(storage.get(key)) : '',
  setStorageSync: (key, value) => storage.set(key, structuredClone(value)),
  arrayBufferToBase64: buffer => Buffer.from(buffer).toString('base64'),
  navigateTo: ({ url }) => { navigation = url; },
  redirectTo: ({ url }) => { navigation = url; },
  reLaunch: ({ url }) => { navigation = url; }
};
function loadPage(name, query = {}) {
  const filename = path.join(root, `miniprogram/pages/${name}/${name}.js`);
  let definition;
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    require: createRequire(filename), Page: value => { definition = value; }, wx: global.wx,
    Uint8Array, Date, Math
  });
  const page = { ...definition, data: structuredClone(definition.data), setData(value) { Object.assign(this.data, value); } };
  page.onLoad?.(query);
  page.onShow?.();
  return page;
}

async function main() {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const browserPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  let appPage;
  await browserPage.exposeFunction('callPageHandler', (name, dataset) => {
    appPage[name]({ currentTarget: { dataset } });
    return appPage.data;
  });
  async function show(name, query = {}, width = 390, height = 844) {
    appPage = loadPage(name, query);
    await browserPage.setViewportSize({ width, height });
    const navTitle = JSON.parse(fs.readFileSync(path.join(root, `miniprogram/pages/${name}/${name}.json`), 'utf8')).navigationBarTitleText;
    await browserPage.setContent(`<html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#f3d699;color:#583015;font-family:'Microsoft YaHei',sans-serif}.status{height:40px;display:flex;align-items:center;justify-content:space-between;padding:0 25px;font-size:13px;font-weight:600}.nav{height:48px;position:relative;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600}.back{position:absolute;left:21px;font-size:29px;font-weight:400}.capsule{position:absolute;right:10px;border:1px solid #98714344;border-radius:20px;padding:2px 12px;font-size:17px;letter-spacing:3px;background:#ffffff70}iframe{width:100%;height:calc(100vh - 88px);border:0;display:block}</style></head><body><div class="status"><span>9:41</span><span>▂▄▆ ▰</span></div><div class="nav"><span class="back">‹</span>${navTitle}<span class="capsule">··· ⊙</span></div><iframe title="小程序页面"></iframe></body></html>`);
    const frame = browserPage.frames()[1];
    const css = ['miniprogram/app.wxss', `miniprogram/pages/${name}/${name}.wxss`]
      .map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n')
      .replace(/(^|\n)page\s*\{/g, '$1body {').replace(/(-?[\d.]+)rpx/g, (_, value) => `calc(100vw * ${Number(value) / 750})`);
    const wxml = fs.readFileSync(path.join(root, `miniprogram/pages/${name}/${name}.wxml`), 'utf8');
    await frame.setContent(`<html><head><meta charset="utf-8"><style>body{margin:0}button{cursor:pointer;box-sizing:border-box;font-family:inherit}img{height:auto} ${css}</style></head><body><main id="app"></main></body></html>`);
    await frame.evaluate(({ wxml, data }) => {
      const source = document.createElement('template');
      source.innerHTML = wxml.replace(/<image\b([^>]*?)\s*\/>/g, '<img$1>');
      const evaluate = (expression, scope) => Function(...Object.keys(scope), `return (${expression});`)(...Object.values(scope));
      const interpolate = (value, scope) => value.replace(/{{([\s\S]*?)}}/g, (_, expression) => evaluate(expression, scope));
      function renderNode(node, scope, looped = false) {
        if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(interpolate(node.textContent, scope));
        if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();
        const loop = node.getAttribute('wx:for');
        if (loop && !looped) {
          const fragment = document.createDocumentFragment();
          evaluate(loop.slice(2, -2), scope).forEach((item, index) => fragment.append(renderNode(node, {
            ...scope, [node.getAttribute('wx:for-item') || 'item']: item,
            [node.getAttribute('wx:for-index') || 'index']: index
          }, true)));
          return fragment;
        }
        const condition = node.getAttribute('wx:if');
        if (condition && !evaluate(condition.slice(2, -2), scope)) return document.createDocumentFragment();
        const tag = { view: 'div', block: 'div', text: 'span' }[node.localName] || node.localName;
        const element = document.createElement(tag);
        for (const attribute of node.attributes) {
          if (attribute.name.startsWith('wx:') || attribute.name === 'bindtap' || attribute.name === 'hover-class') continue;
          element.setAttribute(attribute.name, interpolate(attribute.value, scope));
        }
        const handler = node.getAttribute('bindtap');
        if (handler) element.addEventListener('click', async () => {
          const updated = await window.callPageHandler(handler, { ...element.dataset });
          window.renderData(updated);
        });
        for (const child of node.childNodes) element.append(renderNode(child, scope));
        return element;
      }
      window.renderData = state => {
        const app = document.getElementById('app');
        app.replaceChildren(...Array.from(source.content.childNodes, node => renderNode(node, state)));
      };
      window.renderData(data);
    }, { wxml, data: appPage.data });
    await frame.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    return frame;
  }
  let frame = await show('chapters');
  assert.equal(await frame.locator('.chapter-card').count(), 5);
  await browserPage.screenshot({ path: path.join(__dirname, 'chapters-preview.png') });
  await frame.locator('[data-count="15"]').click();
  await frame.waitForFunction(() => document.querySelector('[data-count="15"]').classList.contains('count-button--active'));
  await frame.locator('[data-chapter-id="bass-double"]').click();
  await browserPage.waitForTimeout(100);
  assert.equal(navigation, '/pages/practice/practice?chapterId=bass-double&count=15');
  frame = await show('chapters', {}, 320, 568);
  assert.equal(await frame.locator('.count-button--active').innerText(), '15题');
  await frame.locator('.chapter-card').last().scrollIntoViewIfNeeded();
  const layout = await frame.evaluate(() => ({
    card: document.querySelector('.chapter-card:last-child').getBoundingClientRect().bottom,
    footer: document.querySelector('.chapter-footer').getBoundingClientRect().top,
    overflow: document.documentElement.scrollWidth > innerWidth
  }));
  assert.equal(layout.overflow, false);
  assert.ok(layout.card <= layout.footer, JSON.stringify(layout));
  await browserPage.screenshot({ path: path.join(__dirname, 'chapters-small-preview.png') });
  for (const [width, height] of [[280, 640], [320, 568], [375, 667], [430, 932]]) {
    frame = await show('chapters', {}, width, height);
    // Include the native v2 button selector specificity that a plain HTML preview lacks.
    await frame.addStyleTag({ content: 'button:not([size="mini"]) { width: 184px; margin-left: auto; margin-right: auto; }' });
    const chapterLayout = await frame.evaluate(() => {
      const list = document.querySelector('.chapter-list').getBoundingClientRect();
      return Array.from(document.querySelectorAll('.chapter-card'), card => {
        const rect = card.getBoundingClientRect();
        const title = card.querySelector('.chapter-title');
        const titleRect = title.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        return {
          fillsList: Math.abs(rect.width - list.width) < 1,
          insideScreen: rect.left >= 0 && rect.right <= innerWidth,
          singleLine: range.getClientRects().length === 1,
          textFits: title.scrollWidth <= title.clientWidth,
          arrowClear: titleRect.right <= card.querySelector('.chapter-arrow').getBoundingClientRect().left
        };
      });
    });
    assert.ok(chapterLayout.every(card => Object.values(card).every(Boolean)), `${width}px: ${JSON.stringify(chapterLayout)}`);
    await browserPage.screenshot({ path: path.join(__dirname, `chapters-width-${width}.png`) });
  }
  frame = await show('practice', { chapterId: 'treble-double', count: '10' });
  assert.equal(await frame.locator('.answer-button').count(), 4);
  assert.equal(await frame.locator('.answer-note').count(), 8);
  await browserPage.screenshot({ path: path.join(__dirname, 'practice-preview.png') });
  const doubleBank = require('../miniprogram/core/question-bank').getQuestionsByChapterId('treble-double');
  const faSolIndex = doubleBank.findIndex(question => question.notes.map(note => note.pitch).join('|') === 'fa¹|sol¹');
  assert.ok(faSolIndex >= 0);
  const originalRandom = Math.random;
  const answerRandomValues = [(faSolIndex + 0.5) / doubleBank.length, 0, 0, 0];
  try {
    Math.random = () => answerRandomValues.shift();
    frame = await show('practice', { chapterId: 'treble-double', count: '1' });
  } finally {
    Math.random = originalRandom;
  }
  const correctIndex = appPage.data.answerOptions.findIndex(option => require('../miniprogram/core/question-model').isCorrectAnswer(appPage.data.currentQuestion, option));
  assert.equal(correctIndex, 0, 'the correct answer has moved away from its bank position');
  const displayedNotes = await frame.locator('.answer-button').nth(correctIndex).locator('.answer-note').evaluateAll(notes =>
    notes.map(note => ({ text: note.textContent.trim(), y: note.getBoundingClientRect().y })).sort((a, b) => a.y - b.y).map(note => note.text)
  );
  assert.deepEqual(displayedNotes, ['sol', 'fa']);
  await browserPage.screenshot({ path: path.join(__dirname, 'answer-order-preview.png') });
  await frame.locator('.answer-button').nth(correctIndex).click();
  await frame.waitForFunction(() => document.querySelector('.answer-button') !== null);
  assert.match(navigation, /summary\?accuracy=100&wrong=0/);
  frame = await show('summary', { accuracy: '80', wrong: '2', time: '42', chapterId: 'treble-double', count: '10' });
  await browserPage.screenshot({ path: path.join(__dirname, 'summary-preview.png') });
  const { getQuestionsByChapterId } = require('../miniprogram/core/question-bank');
  storage.set('mistakes', getQuestionsByChapterId('treble-single').slice(0, 8).map((question, index) => ({ questionId: question.id, lastWrongAt: index })));
  frame = await show('mistakes');
  await browserPage.screenshot({ path: path.join(__dirname, 'mistakes-preview.png') });
  frame = await show('mistake-summary', { right: '6', cleared: '6', remaining: '2', time: '35' });
  await browserPage.screenshot({ path: path.join(__dirname, 'mistake-summary-preview.png') });
  await browser.close();
  console.log('Browser checks passed: shared selection, direct navigation, persistence, small-screen scrolling, double-note layout, sol above fa, shuffled answer click accuracy.');
}
main().catch(error => { console.error(error); process.exit(1); });
