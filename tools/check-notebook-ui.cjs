// Browser layout/audio-file verification; does not replace WeChat device testing.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));
const root = path.resolve(__dirname, '..');
const mini = path.join(root, 'miniprogram');
const content = require(path.join(mini, 'notebook/content'));
const contact = require(path.join(mini, 'config/customer-service'));
const output = path.join(root, 'output/notebook-ui');
fs.mkdirSync(output, { recursive: true });
const read = (file) => fs.readFileSync(path.join(mini, file), 'utf8');

(async () => {
  const server = http.createServer((req, res) => {
    const relative = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '');
    const file = path.resolve(mini, relative);
    if (!file.startsWith(mini + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end(); return;
    }
    res.setHeader('Content-Type', file.endsWith('.png') ? 'image/png' : file.endsWith('.wav') ? 'audio/wav' : 'text/plain');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  const report = [];
  try {
    browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    for (const width of [320, 390]) {
      for (const number of [0, 11, 12, 20, 23, content.pages.length]) {
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        await page.goto(baseUrl + '/notebook/content.js');
        const file = number ? 'notebook/reader' : 'pages/theory-notebook/index';
        const template = read(file + '.wxml').replace(/<image\b([^>]*?)\/>/g, '<img$1>')
          .replace(/<(\/?)view\b/g, '<$1div').replace(/<(\/?)text\b/g, '<$1span');
        const css = (read('app.wxss') + '\n' + read(file + '.wxss'))
          .replace(/^page(?=\s*\{)/gm, 'body')
          .replace(/\bview(?=\s*\{|::)/g, 'div')
          .replace(/(-?\d*\.?\d+)rpx/g, (_, value) => `${Number(value) * width / 750}px`);
        await page.setContent(`<style>html,body{margin:0;padding:0}button{display:block;box-sizing:border-box;border:0;cursor:pointer}img{object-fit:contain}picker{display:block}${css}</style><main id="app"></main>`);
        await page.evaluate(({ template, source, sharingSource, routes, content, contact, number }) => {
          const module = { exports: {} };
          let definition;
          window.wxCalls = [];
          window.playingSounds = [];
          const wx = Object.fromEntries(['navigateTo', 'redirectTo', 'navigateBack', 'showToast', 'getImageInfo', 'previewImage', 'setClipboardData']
            .map((name) => [name, (options) => window.wxCalls.push({ name, ...options })]));
          wx.getEnterOptionsSync = () => ({ scene: 1001 });
          wx.pageScrollTo = () => scrollTo(0, 0);
          wx.createInnerAudioContext = () => {
            const audio = new Audio();
            window.playingSounds.push(audio);
            return {
              set src(value) { audio.src = value; },
              onPlay(callback) { audio.addEventListener('play', callback); },
              onEnded(callback) { audio.addEventListener('ended', callback); },
              onError(callback) { audio.addEventListener('error', callback); },
              play() { audio.play(); }, stop() { audio.pause(); },
              destroy() { audio.pause(); audio.removeAttribute('src'); audio.load(); }
            };
          };
          const sharing = { exports: {} };
          new Function('module', 'require', 'wx', sharingSource)(sharing, () => routes, wx);
          const requirePageModule = (name) => {
            if (name.endsWith('customer-service')) return contact;
            if (name.endsWith('/content')) return content;
            if (name.endsWith('/routes')) return routes;
            if (name.endsWith('/page-sharing')) return sharing.exports;
            throw new Error(`Unknown page dependency: ${name}`);
          };
          new Function('module', 'require', 'Page', 'wx', 'getCurrentPages', source)(
            module, requirePageModule,
            (value) => { definition = value; }, wx, () => [{ route: 'pages/theory-notebook/index' }, {}]
          );
          if (number) definition = module.exports(content.pages[number - 1].packageId);
          const page = { ...definition, data: structuredClone(definition.data),
            setData(values) { Object.assign(this.data, values); render(); } };
          window.notebookPage = page;
          const evaluate = (expression, scope) => new Function('scope', `with(scope){return (${expression})}`)(scope);
          const bind = (text, scope) => text.replace(/{{(.*?)}}/gs, (_, expression) => String(evaluate(expression, scope)));
          function renderNode(node, scope) {
            if (node.nodeType === Node.TEXT_NODE) { node.textContent = bind(node.textContent, scope); return; }
            if (node.nodeType !== Node.ELEMENT_NODE) return;
            const loop = node.getAttribute('wx:for');
            if (loop) {
              const values = evaluate(loop.slice(2, -2), scope);
              values.forEach((value, index) => {
                const copy = node.cloneNode(true);
                copy.removeAttribute('wx:for');
                node.before(copy);
                renderNode(copy, { ...scope, [node.getAttribute('wx:for-item') || 'item']: value, index });
              });
              node.remove(); return;
            }
            const condition = node.getAttribute('wx:if');
            if (condition && !evaluate(condition.slice(2, -2), scope)) { node.remove(); return; }
            for (const attribute of [...node.attributes]) {
              if (attribute.name.startsWith('wx:')) continue;
              if (attribute.name === 'disabled') node.disabled = Boolean(evaluate(attribute.value.slice(2, -2), scope));
              else node.setAttribute(attribute.name, bind(attribute.value, scope));
            }
            const tap = node.getAttribute('bindtap') || node.getAttribute('catchtap');
            if (tap) node.addEventListener('click', (event) => { event.stopPropagation(); page[tap]({ currentTarget: { dataset: { ...node.dataset } } }); });
            for (const child of [...node.childNodes]) renderNode(child, scope);
          }
          function render() {
            const app = document.getElementById('app'); app.innerHTML = template;
            for (const node of [...app.childNodes]) renderNode(node, page.data);
          }
          if (number) { page.onLoad({ page: String(number) }); page.imageLoaded(); } else render();
        }, { template, source: read(file + '.js'), sharingSource: read('core/page-sharing.js'),
          routes: require(path.join(mini, 'core/routes')), content, contact, number });
        await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (number) {
          const toolbar = await page.locator('.reader-toolbar').boundingBox();
          assert.ok(toolbar.y + toolbar.height <= 845);
          for (const button of await page.locator('.score-audio').all()) {
            const box = await button.boundingBox();
            assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
          }
          if (number === 11) {
            await page.locator('.score-audio').first().click();
            await page.waitForFunction(() => window.notebookPage.data.audioState === 'playing');
            await page.locator('.score-audio').nth(1).click();
            await page.waitForFunction(() => window.notebookPage.data.activeTrackId === '02-back-eighth');
            assert.equal(await page.evaluate(() => window.playingSounds.filter((sound) => !sound.paused).length), 1);
            await page.evaluate(() => window.notebookPage.onHide());
            assert.equal(await page.evaluate(() => window.playingSounds.every((sound) => sound.paused)), true);
            await page.evaluate(() => scrollTo(0, 0));
          }
        } else {
          assert.equal(await page.locator('.notebook-page-link').count(), content.pages.length);
          await page.locator('.notebook-page-link[data-page="11"]').click();
          assert.equal(await page.evaluate(() => window.wxCalls[0].url), '/notebook-rhythm/index?page=11');
          await page.evaluate(() => scrollTo(0, 0));
        }
        fs.writeFileSync(path.join(output, `${number || 'contents'}-${width}.png`), await page.screenshot({ fullPage: true }));
        report.push({ width, page: number || 'contents', overflow: false, passed: true });
        if (number === 12 && width === 390) {
          const durations = await page.evaluate(async (tracks) => {
            const context = new AudioContext();
            try {
              return await Promise.all(tracks.map(async (track) => {
                const bytes = await (await fetch(track.src)).arrayBuffer();
                const audio = await context.decodeAudioData(bytes);
                return { name: track.name, expected: track.duration, duration: audio.duration };
              }));
            } finally { await context.close(); }
          }, content.pages.flatMap((item) => item.tracks));
          for (const audio of durations) assert.ok(Math.abs(audio.expected - audio.duration) < 0.001);
          report.push({ audioFilesDecoded: durations });
        }
        await page.close();
      }
    }
    fs.writeFileSync(path.join(output, 'check.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
