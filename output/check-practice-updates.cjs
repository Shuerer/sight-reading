// Local browser layout verification using the actual WXML, styles, and page data.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const root = path.resolve(__dirname, '..');
const mini = path.join(root, 'miniprogram');
const out = path.join(__dirname, 'practice-updates');
fs.mkdirSync(out, { recursive: true });
const read = file => fs.readFileSync(file, 'utf8');
function expand(file, pattern) {
  return read(file).replace(pattern, (_, relative) => expand(path.resolve(path.dirname(file), relative), pattern));
}
function template(name) {
  return expand(path.join(mini, `pages/${name}/${name}.wxml`), /<include src="([^"]+)"\s*\/>/g)
    .replace(/<image\b([^>]*?)\/>/g, '<img$1>')
    .replace(/<(\/?)view\b/g, '<$1div').replace(/<(\/?)text\b/g, '<$1span')
    .replace(/<(\/?)scroll-view\b/g, '<$1section');
}
function styles(name, width) {
  return (read(path.join(mini, 'app.wxss')) + expand(path.join(mini, `pages/${name}/${name}.wxss`), /@import\s+['"]([^'"]+)['"];?/g))
    .replace(/^page(?=\s*\{)/gm, 'body').replace(/\bview(?=\s*\{|::)/g, 'div')
    .replace(/(-?\d*\.?\d+)rpx/g, (_, value) => `${Number(value) * width / 750}px`);
}
const storage = new Map();
let now = 1000;
let definition;
let url;
global.Page = value => { definition = value; };
global.wx = {
  arrayBufferToBase64: buffer => Buffer.from(buffer).toString('base64'),
  getStorageSync: key => storage.get(key) || '',
  setStorageSync: (key, value) => storage.set(key, value),
  redirectTo: options => { url = options.url; }
};
const originalNow = Date.now;
Date.now = () => now;
function load(name) {
  const file = path.join(mini, `pages/${name}/${name}.js`);
  delete require.cache[require.resolve(file)];
  require(file);
  return { ...definition, data: structuredClone(definition.data), setData(values) { Object.assign(this.data, values); } };
}
const { isCorrectAnswer } = require(path.join(mini, 'core/question-model'));
const samples = [];
for (const [chapterId, count] of [['treble-single', 10], ['bass-double', 15]]) {
  const practice = load('practice');
  practice.onLoad({ chapterId, count: String(count) });
  now += 1250;
  practice.updateTimer();
  samples.push({ name: 'practice', tag: chapterId, data: structuredClone(practice.data) });
  for (let i = 0; i < count; i++) {
    now += 701 + i * 113;
    const optionIndex = practice.data.answerOptions.findIndex(option => isCorrectAnswer(practice.data.currentQuestion, option) === (i % 3 !== 1));
    practice.chooseAnswer({ currentTarget: { dataset: { questionId: practice.data.currentQuestion.id, optionIndex } } });
  }
  const summary = load('summary');
  summary.onLoad(Object.fromEntries(new URL(url, 'https://local.test').searchParams));
  samples.push({ name: 'summary', tag: chapterId, data: structuredClone(summary.data) });
}
const mixed = load('practice');
mixed.onLoad({ chapterId: 'mixed-single', count: '10' });
samples.push({ name: 'practice', tag: 'mixed-single', data: structuredClone(mixed.data) });
const practice = load('practice');
practice.onLoad({ mode: 'mistakes', count: '15' });
while (practice.answers.length < practice.data.questionCount) {
  now += 1639;
  practice.chooseAnswer({ currentTarget: { dataset: { questionId: practice.data.currentQuestion.id, optionIndex: 0 } } });
}
const mistake = load('mistake-summary');
mistake.onLoad(Object.fromEntries(new URL(url, 'https://local.test').searchParams));
samples.push({ name: 'mistake-summary', tag: 'mixed', data: mistake.data });
Date.now = originalNow;

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const report = { layouts: [], watermarks: [] };
  try {
    const page = await browser.newPage();
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: width === 320 ? 480 : 844 });
      for (const sample of samples) {
        await page.setContent(`<style>html,body{margin:0;padding:0}button{display:block;box-sizing:border-box;border:0}button:not([size=mini]){width:184px;margin:0 auto;padding:8px 24px}img{object-fit:contain}section[scroll-x]{display:block;overflow-x:auto}${styles(sample.name, width)}</style><main id="app"></main>`);
        await page.evaluate(({ markup, data }) => {
          const evaluate = (expression, scope) => new Function('scope', `with(scope){return (${expression})}`)(scope);
          const bind = (text, scope) => text.replace(/{{(.*?)}}/gs, (_, expression) => String(evaluate(expression, scope)));
          function render(node, scope) {
            if (node.nodeType === Node.TEXT_NODE) { node.textContent = bind(node.textContent, scope); return; }
            if (node.nodeType !== Node.ELEMENT_NODE) return;
            const loop = node.getAttribute('wx:for');
            if (loop) {
              evaluate(loop.slice(2, -2), scope).forEach((item, index) => {
                const copy = node.cloneNode(true); copy.removeAttribute('wx:for'); node.before(copy);
                render(copy, { ...scope, [node.getAttribute('wx:for-item') || 'item']: item, index });
              });
              node.remove(); return;
            }
            const condition = node.getAttribute('wx:if');
            if (condition && !evaluate(condition.slice(2, -2), scope)) { node.remove(); return; }
            for (const attr of [...node.attributes]) {
              if (!attr.name.startsWith('wx:')) node.setAttribute(attr.name, bind(attr.value, scope));
            }
            [...node.childNodes].forEach(child => render(child, scope));
          }
          const app = document.getElementById('app'); app.innerHTML = markup;
          [...app.childNodes].forEach(node => render(node, data));
        }, { markup: template(sample.name), data: sample.data });
        await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${sample.name} overflow at ${width}`);
        if (sample.name === 'practice') {
          const buttons = await page.locator('.answer-button').all();
          const bounds = await Promise.all(buttons.map(button => button.boundingBox()));
          assert.equal(bounds.length, 4);
          const gap = bounds[1].x - (bounds[0].x + bounds[0].width);
          assert.ok(gap >= 32 * width / 750 - 1, `option gap ${gap}`);
          assert.ok(bounds[2].y > bounds[0].y + bounds[0].height);
          const layout = await page.evaluate(() => {
            const title = document.querySelector('.chapter-title');
            const range = document.createRange(); range.selectNodeContents(title);
            const text = range.getBoundingClientRect();
            const alarm = document.querySelector('.alarm-clock');
            const clock = alarm.getBoundingClientRect();
            const targets = [...document.querySelectorAll('.chapter-title,.potion-track,.question-area,.option-area')];
            const before = targets.map(el => el.getBoundingClientRect().y);
            alarm.style.display = 'none';
            const after = targets.map(el => el.getBoundingClientRect().y);
            alarm.style.display = '';
            return { center: (text.left + text.right) / 2, overlap: text.right > clock.left, before, after };
          });
          assert.ok(Math.abs(layout.center - width / 2) < 1, 'chapter title stays centered');
          assert.equal(layout.overlap, false, 'clock stays outside title text');
          assert.deepEqual(layout.before, layout.after, 'clock takes no space in page flow');
          report.layouts.push({ width, ...sample, data: undefined, gap });
        } else {
          assert.equal(await page.locator('.details-row').count(), sample.data.answerDetails.length + 1);
          assert.ok(await page.locator('.details-table').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          const cells = await page.locator('.details-cell').all();
          for (const cell of cells) {
            const box = await cell.boundingBox();
            assert.ok(box.x >= 0 && box.x + box.width <= width, 'every table column is visible');
            assert.ok(await cell.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'cell content fits');
          }
          const table = await page.locator('.practice-details').boundingBox();
          if (sample.data.answerDetails.length === 10 && width >= 390) assert.ok(table.height < 650 * width / 390, 'ten questions fit a normal phone screen');
          await page.locator('.practice-details').screenshot({ path: path.join(out, `table-${sample.tag}-${width}.png`) });
          report.layouts.push({ width, name: sample.name, rows: sample.data.answerDetails.length, tableHeight: table.height });
        }
        await page.screenshot({ path: path.join(out, `${sample.name}-${sample.tag}-${width}.png`), fullPage: true });
      }
    }
    await page.setViewportSize({ width: 900, height: 1440 });
    for (let number = 1; number <= require(path.join(mini, 'notebook/content')).pages.length; number++) {
      await page.goto(pathToFileURL(path.join(root, 'output/theory-notebook-v4/svg', `${String(number).padStart(2, '0')}.svg`)).href);
      await page.evaluate(() => document.fonts.ready);
      const overlaps = await page.evaluate(() => {
        const text = [...document.querySelectorAll('text')];
        const marks = text.filter(el => el.textContent === 'by 树尔耳');
        if (marks.length !== 2) throw new Error('Expected two watermarks');
        return marks.flatMap(mark => {
          const a = mark.getBBox();
          return text.filter(el => el !== mark).filter(el => {
            const b = el.getBBox();
            return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
          }).map(el => el.textContent);
        });
      });
      assert.deepEqual(overlaps, [], `watermark overlaps on page ${number}`);
      report.watermarks.push({ page: number, overlaps });
    }
    fs.writeFileSync(path.join(out, 'check.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ layouts: report.layouts.length, pages: report.watermarks.length, status: 'passed' }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
