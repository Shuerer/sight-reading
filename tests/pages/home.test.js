const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const originalWx = global.wx;
test.beforeEach(() => { global.wx = { getEnterOptionsSync: () => ({ scene: 1001 }) }; });
test.afterEach(() => { global.wx = originalWx; });

const root = path.resolve(__dirname, '../..');
const homeWxmlPath = path.join(root, 'miniprogram/pages/home/home.wxml');
const homeAssets = [
  'parchment-fine-music.png',
  'practice-illustration-clean.png',
  'mistake-illustration.png',
  'journal-illustration.png',
  'nayin-illustration.png'
];

test('home uses structured cards with local visual assets', () => {
  const wxml = fs.readFileSync(homeWxmlPath, 'utf8');

  assert.doesNotMatch(wxml, /figma-home\.png/);
  assert.match(wxml, /class="home-grid"/);
  assert.equal((wxml.match(/class="home-card(?:\s|"|--)/g) || []).length, 4);
  assert.match(wxml, /bindtap="goToChapters"/);
  assert.match(wxml, /bindtap="goToMistakes"/);
  for (const asset of homeAssets) {
    assert.ok(fs.existsSync(path.join(root, 'miniprogram/assets/home-release', asset)), asset);
  }
});

test('home opens the registered notebook page without adding a customer service entry', () => {
  const homeJsPath = path.join(root, 'miniprogram/pages/home/home.js');
  const wxml = fs.readFileSync(homeWxmlPath, 'utf8');
  const { routes } = require('../../miniprogram/core/routes');
  const app = JSON.parse(fs.readFileSync(path.join(root, 'miniprogram/app.json'), 'utf8'));
  const navigations = [];
  let page;

  vm.runInNewContext(fs.readFileSync(homeJsPath, 'utf8'), {
    require: createRequire(homeJsPath),
    Page(definition) { page = definition; },
    wx: { navigateTo({ url }) { navigations.push(url); } }
  }, { filename: homeJsPath });

  assert.equal(routes.theoryNotebook, '/pages/theory-notebook/index');
  assert.match(wxml, /bindtap\s*=\s*["']goToTheoryNotebook["']/);
  assert.doesNotMatch(wxml, /open-type\s*=\s*["']contact["']|openContactPanel|联系人工客服/);

  for (const [handler, route] of [
    ['goToChapters', routes.chapters],
    ['goToMistakes', routes.mistakes],
    ['goToTheoryNotebook', routes.theoryNotebook]
  ]) {
    page[handler]();
    assert.equal(navigations.at(-1), route);
    assert.ok(app.pages.includes(route.slice(1)), `${route} is registered`);
    for (const extension of ['js', 'json', 'wxml', 'wxss']) {
      assert.ok(fs.existsSync(path.join(root, 'miniprogram', `${route.slice(1)}.${extension}`)));
    }
  }
  assert.equal(navigations.length, 3);
});
