const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const test = require('node:test');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const originalWx = global.wx;
test.beforeEach(() => { global.wx = { getEnterOptionsSync: () => ({ scene: 1001 }) }; });
test.afterEach(() => { global.wx = originalWx; });

const mini = path.resolve(__dirname, '../../miniprogram');
const sourceDir = path.resolve(__dirname, '../../output/theory-notebook-v4');
const readerFile = path.join(mini, 'notebook/reader.js');
const { pages } = require(path.join(mini, 'notebook/content'));
const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function loadReader(packageId = 'rhythm', number = 11) {
  const calls = [];
  const sounds = [];
  const context = {
    module: { exports: {} }, require: createRequire(readerFile),
    getCurrentPages: () => [{ route: 'pages/theory-notebook/index' }, { route: `notebook-${packageId}/index` }],
    wx: Object.fromEntries(['redirectTo', 'navigateBack', 'pageScrollTo', 'showToast', 'getImageInfo', 'previewImage']
      .map((method) => [method, (options) => calls.push({ method, options })]))
  };
  context.wx.createInnerAudioContext = () => {
    const sound = { events: {}, plays: 0, stops: 0, destroys: 0,
      play() { this.plays++; }, stop() { this.stops++; }, destroy() { this.destroys++; } };
    for (const event of ['Play', 'Ended', 'Error']) sound[`on${event}`] = (callback) => { sound.events[event] = callback; };
    sounds.push(sound);
    return sound;
  };
  vm.runInNewContext(fs.readFileSync(readerFile, 'utf8'), context, { filename: readerFile });
  const page = context.module.exports(packageId);
  page.setData = (values) => Object.assign(page.data, values);
  page.onLoad({ page: String(number) });
  const tap = (index) => page.toggleAudio({ currentTarget: { dataset: { id: page.data.currentPage.tracks[index].id } } });
  return { page, calls, sounds, tap };
}

test('all reading pages and seven sound examples match the reviewed v4 assets exactly', () => {
  const sourcePages = JSON.parse(fs.readFileSync(path.join(sourceDir, 'pages.json'), 'utf8'));
  assert.equal(pages.length, sourcePages.length);
  assert.equal(pages.flatMap((page) => page.tracks).length, 7);
  const app = require(path.join(mini, 'app.json'));
  for (const [index, page] of pages.entries()) {
    assert.equal(page.number, index + 1);
    assert.equal(page.title, sourcePages[index].title);
    const pack = app.subPackages.find((item) => page.route.startsWith(`/${item.root}/`));
    assert.ok(pack, `page ${page.number} has a registered package`);
    assert.ok(fs.existsSync(path.join(mini, pack.root, 'index.js')));
    assert.equal(hash(path.join(mini, page.image)), hash(path.join(sourceDir, 'png', `${String(page.number).padStart(2, '0')}.png`)));
    for (const track of page.tracks) {
      assert.ok(track.src.startsWith(`/${pack.root}/`), 'audio lives in the page package');
      assert.equal(hash(path.join(mini, track.src)), hash(path.join(sourceDir, 'audio', path.basename(track.src))));
    }
  }
});

test('main and all reading packages fit the per-package budget', () => {
  const app = require(path.join(mini, 'app.json'));
  const project = require(path.resolve(mini, '../project.config.json'));
  const ignored = project.packOptions.ignore.filter((entry) => entry.type === 'folder').map((entry) => `${entry.value}/`);
  const sizes = { main: 0, ...Object.fromEntries(app.subPackages.map((pack) => [pack.root, 0])) };
  for (const relative of fs.readdirSync(mini, { recursive: true })) {
    const file = path.join(mini, relative);
    if (!fs.statSync(file).isFile()) continue;
    const normalized = relative.replaceAll('\\', '/');
    if (ignored.some((folder) => normalized.startsWith(folder))) continue;
    const pack = app.subPackages.find((item) => normalized.startsWith(`${item.root}/`));
    sizes[pack ? pack.root : 'main'] += fs.statSync(file).size;
  }
  for (const [name, bytes] of Object.entries(sizes)) assert.ok(bytes < 2 * 1024 * 1024, `${name}: ${bytes} bytes`);
});

test('audio plays only after a tap, uses the selected source and can be stopped', () => {
  const { page, sounds, tap } = loadReader();
  assert.equal(sounds.length, 0);
  tap(0);
  assert.equal(sounds[0].src, page.data.currentPage.tracks[0].src);
  assert.equal(sounds[0].plays, 1);
  assert.equal(sounds[0].obeyMuteSwitch, false);
  assert.equal(sounds[0].loop, false);
  assert.equal(page.data.audioState, 'loading');
  sounds[0].events.Play();
  assert.equal(page.data.audioState, 'playing');
  tap(0);
  assert.equal(sounds[0].stops, 1);
  assert.equal(sounds[0].destroys, 1);
  assert.equal(page.data.activeTrackId, '');
});

test('switching examples stops the old sound and ignores its late callbacks', () => {
  const { page, sounds, tap, calls } = loadReader();
  tap(0);
  tap(1);
  assert.equal(sounds[0].destroys, 1);
  sounds[1].events.Play();
  sounds[0].events.Error();
  sounds[0].events.Ended();
  sounds[0].events.Play();
  assert.equal(page.data.activeTrackId, page.data.currentPage.tracks[1].id);
  assert.equal(page.data.audioState, 'playing');
  assert.equal(sounds[1].destroys, 0);
  assert.equal(calls.length, 0);
});

test('completion permits replay, hiding and unloading release sound once', () => {
  const { page, sounds, tap } = loadReader();
  tap(0);
  sounds[0].events.Ended();
  assert.equal(page.data.activeTrackId, '');
  tap(0);
  assert.equal(sounds.length, 2);
  page.onHide();
  page.onUnload();
  assert.equal(sounds[1].destroys, 1);
  assert.equal(page.data.audioState, 'idle');
});

test('playback error clears loading state and allows an explicit retry', () => {
  const { page, sounds, calls, tap } = loadReader();
  tap(0);
  sounds[0].events.Error();
  assert.equal(page.data.audioState, 'idle');
  assert.equal(calls[0].method, 'showToast');
  tap(0);
  assert.equal(sounds.length, 2);
});

test('in-package page changes stop audio; crossing a package replaces the reading route', () => {
  const { page, sounds, calls, tap } = loadReader();
  tap(0);
  page.previousPage();
  assert.equal(sounds[0].destroys, 1);
  assert.equal(page.data.currentPage.number, 10);
  assert.equal(calls[0].method, 'pageScrollTo');
  page.choosePage({ detail: { value: '11' } });
  assert.equal(calls[1].method, 'redirectTo');
  assert.equal(calls[1].options.url, pages[11].route);
  calls[1].options.fail();
  assert.equal(page.data.currentPage.number, 10, 'failed navigation keeps the current page');
});

test('first and last pages cannot navigate outside the book', () => {
  const first = loadReader('notation', 1);
  first.page.previousPage();
  assert.equal(first.calls.length, 0);
  const last = loadReader(pages[pages.length - 1].packageId, pages.length);
  last.page.nextPage();
  assert.equal(last.calls.length, 0);
});

test('enlargement resolves a packaged image path and contents returns to the existing catalogue', () => {
  const { page, calls, sounds, tap } = loadReader();
  tap(0);
  page.previewPage();
  assert.equal(sounds[0].destroys, 1);
  assert.equal(calls[0].method, 'getImageInfo');
  calls[0].options.success({ path: 'wxfile://image.png' });
  assert.equal(calls[1].options.current, 'wxfile://image.png');
  page.backToContents();
  assert.equal(calls[2].method, 'navigateBack');
});
