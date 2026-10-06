const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));

const root = path.resolve(__dirname, '..');
const mini = path.join(root, 'miniprogram');
const source = fs.readFileSync(path.join(mini, 'pages/theory-notebook/index.js'), 'utf8');
const config = require(path.join(mini, 'config/customer-service'));
const template = fs.readFileSync(path.join(mini, 'pages/theory-notebook/index.wxml'), 'utf8')
  .replace(/<image\b([^>]*?)\/>/g, '<img$1>')
  .replace(/<(\/?)view\b/g, '<$1div')
  .replace(/<(\/?)text\b/g, '<$1span')
  .replace(/src="(\/assets\/[^"?]+)"/g, (_, relative) => {
    const image = fs.readFileSync(path.join(mini, relative));
    return `src="data:image/png;base64,${image.toString('base64')}"`;
  });
const css = [
  fs.readFileSync(path.join(mini, 'app.wxss'), 'utf8'),
  fs.readFileSync(path.join(mini, 'pages/theory-notebook/index.wxss'), 'utf8')
].join('\n').replace(/^page(?=\s*\{)/gm, 'body').replace(/\bview(?=\s*\{)/g, 'div');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true
  });
  const report = [];
  try {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.setContent(`<style>
        html, body { margin: 0; padding: 0; }
        button { display: block; box-sizing: border-box; border: 0; cursor: pointer; }
        img { object-fit: contain; }
        ${css.replace(/(-?\d*\.?\d+)rpx/g, (_, value) => `${Number(value) * width / 750}px`)}
      </style><main id="app"></main>`);
      await page.evaluate(({ source, config, template }) => {
        let definition;
        window.wxCalls = [];
        const wx = {
          setClipboardData(options) {
            window.wxCalls.push({ method: 'setClipboardData', data: options.data });
            options.success();
          },
          showToast(options) { window.wxCalls.push({ method: 'showToast', ...options }); }
        };
        new Function('require', 'Page', 'wx', source)(() => config, (page) => { definition = page; }, wx);
        const app = document.getElementById('app');
        const page = {
          ...definition,
          data: { ...definition.data },
          setData(next) { Object.assign(this.data, next); render(); }
        };
        const evaluate = (expression) => new Function(...Object.keys(page.data), `return (${expression});`)(...Object.values(page.data));
        function render() {
          app.innerHTML = template;
          for (const element of [...app.querySelectorAll('*')]) {
            if (!app.contains(element)) continue;
            const condition = element.getAttribute('wx:if');
            if (condition !== null && !evaluate(condition.slice(2, -2))) {
              element.remove();
              continue;
            }
            const disabled = element.getAttribute('disabled');
            if (disabled !== null) element.disabled = Boolean(evaluate(disabled.slice(2, -2)));
            for (const node of [...element.childNodes]) {
              if (node.nodeType === Node.TEXT_NODE) {
                node.textContent = node.textContent.replace(/{{(.*?)}}/g, (_, expression) => String(evaluate(expression)));
              }
            }
            const tap = element.getAttribute('bindtap');
            if (tap) element.addEventListener('click', () => page[tap]());
          }
        }
        render();
      }, { source, config, template });
      const metrics = { viewport: { width, height }, checks: {} };
      metrics.pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(metrics.pageOverflow <= 0, 'closed page has no horizontal overflow');
      const fab = page.locator('[bindtap="openContactPanel"]');
      metrics.fab = await fab.boundingBox();
      assert.ok(metrics.fab.width >= 44 && metrics.fab.height >= 44);
      assert.ok(metrics.fab.x > width / 2 && metrics.fab.y > height / 2);
      assert.ok(metrics.fab.x + metrics.fab.width <= width && metrics.fab.y + metrics.fab.height <= height);
      assert.equal(await page.evaluate(() => window.wxCalls.length), 0);
      if (width === 390) await page.screenshot({ path: path.join(__dirname, 'theory-notebook-contact-page-390.png') });
      await fab.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ state: 'visible' });
      metrics.dialog = await dialog.boundingBox();
      metrics.panelOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(metrics.panelOverflow <= 0, 'open panel has no horizontal overflow');
      const close = page.getByRole('button', { name: '关闭客服面板' });
      assert.equal(await close.isVisible(), true);
      metrics.close = await close.boundingBox();
      assert.ok(metrics.close.x >= 0 && metrics.close.y >= 0 && metrics.close.y + metrics.close.height <= height);
      const official = page.locator('[open-type="contact"]');
      const copy = page.getByRole('button', { name: '复制微信号' });
      assert.equal(await official.isDisabled(), true);
      assert.equal(await copy.isEnabled(), true);
      assert.equal(await dialog.getByText('微信号：YSY-0310849').isVisible(), true);
      assert.equal(await page.evaluate(() => window.wxCalls.length), 0);
      if (width === 390) await page.screenshot({ path: path.join(__dirname, 'theory-notebook-contact-panel-390.png') });
      await copy.click();
      metrics.wxCalls = await page.evaluate(() => window.wxCalls);
      assert.deepEqual(metrics.wxCalls, [
        { method: 'setClipboardData', data: 'YSY-0310849' },
        { method: 'showToast', title: '微信号已复制', icon: 'success' }
      ]);
      await close.click();
      assert.equal(await page.getByRole('dialog').count(), 0);
      metrics.checks = {
        noHorizontalOverflow: true,
        floatingButtonBottomRightAtLeast44px: true,
        closeVisible: true,
        officialDisabled: true,
        personalIdVisibleAndCopyEnabled: true,
        explicitCopyMatchesConfiguredId: true,
        closeRemovesPanel: true
      };
      report.push(metrics);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(__dirname, 'theory-notebook-contact-check.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})().catch((error) => { console.error(error); process.exitCode = 1; });
