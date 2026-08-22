const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '../..');
const homeWxmlPath = path.join(root, 'miniprogram/pages/home/home.wxml');
const homeAssetPath = path.join(root, 'miniprogram/assets/home/figma-home.png');

test('home uses the Figma visual asset with four entry hit areas', () => {
  const wxml = fs.readFileSync(homeWxmlPath, 'utf8');

  assert.match(wxml, /src="\/assets\/home\/figma-home\.png"/);
  assert.match(wxml, /bindtap="goToChapters"/);
  assert.match(wxml, /bindtap="goToMistakes"/);
  assert.equal((wxml.match(/<(button|view)\s+class="home-hotspot/g) || []).length, 4);
  assert.ok(fs.existsSync(homeAssetPath));
});
