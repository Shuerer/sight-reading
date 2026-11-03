const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const mini = path.resolve(__dirname, '../../miniprogram');
const app = require(path.join(mini, 'app.json'));
const { pages: notebookPages } = require(path.join(mini, 'notebook/content'));
const { routes } = require(path.join(mini, 'core/routes'));
const registeredRoutes = [
  ...app.pages.map((route) => `/${route}`),
  ...app.subPackages.flatMap((pack) => pack.pages.map((page) => `/${pack.root}/${page}`))
];
const privateRoutes = [routes.practice, routes.summary, routes.mistakes, routes.mistakeSummary];
const entrances = [routes.home, routes.chapters, routes.theoryNotebook];

// Modules share one WeChat environment, while every runtime has fresh in-memory state.
function createRuntime() {
  const calls = [];
  const modules = new Map();
  const definitions = new Map();
  const storage = new Map();
  let definition;
  let copyListener = null;
  let scene = 1001;
  const wx = {
    getEnterOptionsSync: () => ({ scene }),
    getStorageSync: (key) => storage.has(key) ? storage.get(key) : '',
    setStorageSync: (key, value) => storage.set(key, value),
    arrayBufferToBase64: (buffer) => Buffer.from(buffer).toString('base64'),
    onCopyUrl(callback) { calls.push({ method: 'onCopyUrl' }); copyListener = callback; },
    offCopyUrl() { calls.push({ method: 'offCopyUrl' }); copyListener = null; }
  };
  for (const method of ['showShareMenu', 'redirectTo', 'navigateTo', 'pageScrollTo', 'showToast']) {
    wx[method] = (options) => calls.push({ method, options });
  }
  const context = vm.createContext({
    wx,
    Page(value) { definition = value; },
    setInterval() { calls.push({ method: 'setInterval' }); return 1; },
    clearInterval() {},
    getCurrentPages: () => []
  });
  function load(file) {
    if (modules.has(file)) return modules.get(file).exports;
    const module = { exports: {} };
    modules.set(file, module);
    const source = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.json')) module.exports = JSON.parse(source);
    else {
      const resolve = createRequire(file).resolve;
      const execute = new vm.Script(`(function(require, module, exports) {\n${source}\n})`, { filename: file }).runInContext(context);
      execute((specifier) => load(resolve(specifier)), module, module.exports);
    }
    return module.exports;
  }
  function createPage(route) {
    if (!definitions.has(route)) {
      load(path.join(mini, `${route}.js`));
      definitions.set(route, definition);
    }
    const source = definitions.get(route);
    return { ...source, data: structuredClone(source.data || {}),
      setData(values) { Object.assign(this.data, values); } };
  }
  function open(url) {
    const [route, query = ''] = url.split('?');
    const page = createPage(route);
    if (page.onLoad) page.onLoad(Object.fromEntries(new URLSearchParams(query)));
    page.onShow();
    return page;
  }
  return { wx, calls, createPage, open, load,
    copy: () => copyListener && copyListener(),
    setScene(value) { scene = value; } };
}

test('every registered page shares a public route that opens with no previous session', () => {
  for (const route of registeredRoutes) {
    const runtime = createRuntime();
    const page = runtime.createPage(route);
    if (route.startsWith('/notebook-')) page.onLoad({});
    const share = page.onShareAppMessage();
    const destination = share.path.split('?')[0];
    assert.equal(destination, privateRoutes.includes(route) ? routes.chapters : route);
    assert.ok(registeredRoutes.includes(destination));
    assert.ok(share.title.trim());
    const cold = createRuntime();
    const opened = cold.open(share.path);
    assert.equal(cold.calls.some((call) => call.method === 'redirectTo'), false);
    if (route.startsWith('/notebook-')) {
      assert.equal(opened.data.currentPage.number, page.data.currentPage.number);
    }
  }
});

test('public entrances expose friend, Moments, favorites and native copy metadata', () => {
  for (const route of entrances) {
    const runtime = createRuntime();
    const page = runtime.open(route);
    const friend = page.onShareAppMessage();
    assert.equal(friend.path, route);
    for (const hook of ['onShareTimeline', 'onAddToFavorites']) {
      assert.deepEqual({ ...page[hook]() }, { title: friend.title, query: '' });
    }
    assert.deepEqual({ ...runtime.copy() }, { query: '' });
    const menu = runtime.calls.find((call) => call.method === 'showShareMenu');
    assert.deepEqual(Array.from(menu.options.menus), ['shareAppMessage', 'shareTimeline']);
  }
});

test('all notebook links follow the displayed page after in-package and cross-package navigation', () => {
  for (const pack of app.subPackages) {
    const ownPages = notebookPages.filter((page) => page.route.startsWith(`/${pack.root}/`));
    const runtime = createRuntime();
    const reader = runtime.open(ownPages[0].route);
    for (const content of ownPages) {
      reader.goToPage(content.number);
      const friend = reader.onShareAppMessage();
      assert.equal(friend.path, content.route);
      assert.ok(friend.title.includes(content.title));
      for (const hook of ['onShareTimeline', 'onAddToFavorites']) {
        assert.deepEqual({ ...reader[hook]() }, { title: friend.title, query: `page=${content.number}` });
      }
      assert.deepEqual({ ...runtime.copy() }, { query: `page=${content.number}` });
      const copiedUrl = `/${pack.root}/index?${runtime.copy().query}`;
      assert.equal(createRuntime().open(copiedUrl).data.currentPage.number, content.number);
    }
    const next = notebookPages[ownPages.at(-1).number];
    if (next) {
      reader.nextPage();
      const navigation = runtime.calls.findLast((call) => call.method === 'redirectTo');
      assert.equal(navigation.options.url, next.route);
      assert.equal(createRuntime().open(navigation.options.url).onShareAppMessage().path, next.route);
    }
  }
});

test('copied and favorite practice links reopen the chapters without local results or mistakes', () => {
  for (const route of privateRoutes) {
    const runtime = createRuntime();
    const chapter = runtime.load(path.join(mini, 'core/chapters.js')).getChapters()[0];
    runtime.load(path.join(mini, 'core/practice-result.js')).savePracticeResult([]);
    const query = `chapterId=${chapter.id}&count=5&wrong=1&time=10&accuracy=80&right=4&cleared=1&remaining=0`;
    const page = runtime.open(`${route}?${query}`);
    assert.equal(page.onShareAppMessage().path, routes.chapters);
    assert.equal(page.onShareTimeline, undefined);
    const menu = runtime.calls.find((call) => call.method === 'showShareMenu');
    assert.deepEqual(Array.from(menu.options.menus), ['shareAppMessage']);
    const favorite = page.onAddToFavorites();
    assert.equal(favorite.query, 'entry=share');
    assert.equal(runtime.copy().query, favorite.query);

    const cold = createRuntime();
    cold.wx.getStorageSync = () => { throw new Error('Shared entry must not read private records'); };
    const opened = cold.open(`${route}?${favorite.query}`);
    assert.deepEqual(cold.calls.filter((call) => call.method === 'redirectTo').map((call) => call.options.url), [routes.chapters]);
    assert.equal(cold.calls.some((call) => call.method === 'setInterval'), false);
    opened.onHide();
    opened.onUnload();
    page.onUnload();
  }
});

test('copy ownership follows visibility and late unloading cannot remove a newer page listener', () => {
  const runtime = createRuntime();
  const reader = runtime.open(notebookPages[0].route);
  reader.nextPage();
  assert.equal(runtime.copy().query, 'page=2');
  reader.onHide();
  assert.equal(runtime.copy(), null);
  reader.onShow();
  assert.equal(runtime.copy().query, 'page=2');
  const home = runtime.open(routes.home);
  reader.onUnload();
  assert.deepEqual({ ...runtime.copy() }, { query: '' });
  home.onUnload();
  assert.equal(runtime.copy(), null);
  const reopened = runtime.open(notebookPages[1].route);
  reopened.onUnload();
  assert.equal(runtime.copy(), null);
});

test('the current Moments entry scene initializes public content without menu or copy APIs', () => {
  const runtime = createRuntime();
  const first = runtime.open(routes.home);
  first.onHide();
  runtime.setScene(1154);
  runtime.calls.length = 0;
  for (const route of entrances) {
    const page = runtime.open(route);
    if (route === routes.chapters) assert.equal(page.data.chapters.length, 5);
    if (route === routes.theoryNotebook) assert.equal(page.data.pageCount, notebookPages.length);
    page.onHide();
    page.onUnload();
  }
  const reader = runtime.open(notebookPages[10].route);
  assert.equal(reader.data.currentPage.number, 11);
  assert.equal(reader.onShareTimeline().query, 'page=11');
  reader.onHide();
  reader.onUnload();
  assert.deepEqual(runtime.calls, []);
});

test('Moments notebook previews keep same-package reading and explain unavailable navigation', () => {
  const runtime = createRuntime();
  runtime.setScene(1154);
  const reader = runtime.open('/notebook-rhythm/index?page=10');
  reader.nextPage();
  assert.equal(reader.data.currentPage.number, 11);
  assert.equal(runtime.calls.at(-1).method, 'pageScrollTo');
  runtime.calls.length = 0;

  reader.nextPage();
  reader.choosePage({ detail: { value: '0' } });
  reader.backToContents();
  assert.equal(reader.data.currentPage.number, 11);
  assert.equal(reader.data.pageIndex, 10);
  assert.equal(runtime.calls.length, 3);
  for (const call of runtime.calls) {
    assert.equal(call.method, 'showToast');
    assert.equal(call.options.title, '请点微信“前往小程序”后继续');
    assert.equal(call.options.icon, 'none');
  }

  reader.previousPage();
  assert.equal(reader.data.currentPage.number, 10);
  reader.choosePage({ detail: { value: '7' } });
  assert.equal(reader.data.currentPage.number, 8, 'same-package selection stays available');
  reader.previousPage();
  assert.equal(reader.data.currentPage.number, 8, 'previous page cannot cross a package in preview');
  assert.equal(runtime.calls.at(-1).method, 'showToast');

  runtime.setScene(1001);
  reader.previousPage();
  assert.equal(runtime.calls.at(-1).method, 'redirectTo');
  assert.equal(runtime.calls.at(-1).options.url, '/notebook-notation/index?page=7');
  reader.backToContents();
  assert.equal(runtime.calls.at(-1).options.url, routes.theoryNotebook);
});

test('Moments entrance controls explain navigation limits and work after entering the mini program', () => {
  const runtime = createRuntime();
  runtime.setScene(1154);
  const home = runtime.open(routes.home);
  const chapters = runtime.open(routes.chapters);
  const contents = runtime.open(routes.theoryNotebook);
  const actions = [
    [() => home.goToChapters(), routes.chapters],
    [() => home.goToMistakes(), routes.mistakes],
    [() => home.goToTheoryNotebook(), routes.theoryNotebook],
    [() => chapters.chooseChapter({ currentTarget: { dataset: { chapterId: 'treble-single' } } }),
      `${routes.practice}?chapterId=treble-single&count=10`],
    [() => contents.openPage({ currentTarget: { dataset: { page: '11' } } }),
      '/notebook-rhythm/index?page=11']
  ];
  for (const [action] of actions) action();
  assert.equal(runtime.calls.length, actions.length);
  assert.ok(runtime.calls.every((call) => call.method === 'showToast' && call.options.title === '请点微信“前往小程序”后继续'));

  runtime.setScene(1001);
  for (const [action, expectedUrl] of actions) {
    action();
    assert.equal(runtime.calls.at(-1).method, 'navigateTo');
    assert.equal(runtime.calls.at(-1).options.url, expectedUrl);
  }
});
