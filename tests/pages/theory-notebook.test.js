const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const originalWx = global.wx;
test.beforeEach(() => { global.wx = { getEnterOptionsSync: () => ({ scene: 1001 }) }; });
test.afterEach(() => { global.wx = originalWx; });

const pagePath = path.resolve(__dirname, '../../miniprogram/pages/theory-notebook/index.js');
const configPath = path.resolve(__dirname, '../../miniprogram/config/customer-service.js');

function loadPage(config = { customerServiceReady: false, personalWechatId: '' }) {
  const calls = [];
  const pageRequire = createRequire(pagePath);
  let definition;
  vm.runInNewContext(fs.readFileSync(pagePath, 'utf8'), {
    require(specifier) {
      return pageRequire.resolve(specifier) === configPath ? { ...config } : pageRequire(specifier);
    },
    Page(page) { definition = page; },
    wx: {
      setClipboardData(options) { calls.push({ method: 'setClipboardData', options }); },
      showToast(options) { calls.push({ method: 'showToast', options }); },
      openCustomerServiceChat(options) { calls.push({ method: 'openCustomerServiceChat', options }); },
      navigateTo(options) { calls.push({ method: 'navigateTo', options }); }
    }
  }, { filename: pagePath });
  const page = {
    ...definition,
    data: structuredClone(definition.data),
    setData(data) { Object.assign(this.data, data); }
  };
  return { page, calls };
}

function readButtons() {
  const wxml = fs.readFileSync(pagePath.replace(/\.js$/, '.wxml'), 'utf8');
  return [...wxml.matchAll(/<button\b(?:"[^"]*"|'[^']*'|[^'">])*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)]
      .map(([, name, , value]) => [name, value]))
  );
}

function evaluateBinding(binding, data) {
  assert.match(binding, /^{{[\s\S]*}}$/);
  return vm.runInNewContext(binding.slice(2, -2), { ...data });
}

test('opening and closing contact choices does not start a conversation or copy data', () => {
  const { page, calls } = loadPage({ customerServiceReady: true, personalWechatId: 'music_author_123' });

  assert.equal(page.data.contactPanelOpen, false);
  page.openContactPanel();
  assert.equal(page.data.contactPanelOpen, true);
  page.closeContactPanel();
  assert.equal(page.data.contactPanelOpen, false);
  page.openContactPanel();
  assert.equal(page.data.contactPanelOpen, true);
  assert.deepEqual(calls, []);
});

test('contents opens the selected reading page without requiring contact', () => {
  const { page, calls } = loadPage();
  assert.equal(page.data.pageCount, 28);
  assert.equal(page.data.sections.length, 5);
  page.openPage({ currentTarget: { dataset: { page: 11 } } });
  assert.equal(calls[0].method, 'navigateTo');
  assert.equal(calls[0].options.url, '/notebook-rhythm/index?page=11');
  assert.equal(page.data.contactPanelOpen, false);
});

test('an unconfigured personal contact cannot write a placeholder to the clipboard', () => {
  const { page, calls } = loadPage();

  assert.equal(page.data.customerServiceReady, false);
  assert.equal(page.data.personalWechatId, '');
  assert.throws(() => page.copyWechatId(), (error) => error.name === 'Error');
  assert.deepEqual(calls, []);
});

test('an explicit copy action writes the configured ID and reports success only after completion', () => {
  const wechatId = 'music_author_123';
  const { page, calls } = loadPage({ customerServiceReady: false, personalWechatId: wechatId });

  page.openContactPanel();
  assert.deepEqual(calls, []);
  page.copyWechatId();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'setClipboardData');
  assert.equal(calls[0].options.data, wechatId);
  calls[0].options.success();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].method, 'showToast');
  assert.equal(calls[1].options.title, '微信号已复制');
});

test('clipboard failure offers a retry without reporting a successful copy', () => {
  const { page, calls } = loadPage({ customerServiceReady: true, personalWechatId: 'music_author_123' });

  page.copyWechatId();
  calls[0].options.fail({ errMsg: 'setClipboardData:fail' });
  const toasts = calls.filter(({ method }) => method === 'showToast');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].options.title, '复制失败，请重试');
  assert.equal(calls.filter(({ method }) => method === 'setClipboardData').length, 1);
});

test('native customer service and personal contact are independently disabled until configured', () => {
  const buttons = readButtons();
  const official = buttons.filter((button) => button['open-type'] === 'contact');
  const personal = buttons.find((button) => button.bindtap === 'copyWechatId');
  const entry = buttons.find((button) => button.bindtap === 'openContactPanel');

  assert.equal(official.length, 1, 'customer service uses the native contact button');
  assert.ok(personal, 'personal contact has a separate explicit copy action');
  assert.ok(entry, 'contact choices are opened deliberately by the user');
  assert.equal(entry['open-type'], undefined, 'opening the choices must not launch customer service');
  for (const customerServiceReady of [false, true]) {
    for (const personalWechatId of ['', 'music_author_123']) {
      const data = { customerServiceReady, personalWechatId };
      assert.equal(Boolean(evaluateBinding(official[0].disabled, data)), !customerServiceReady);
      assert.equal(Boolean(evaluateBinding(personal.disabled, data)), personalWechatId === '');
    }
  }
});
