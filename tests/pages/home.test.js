const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '../..');
const homeWxmlPath = path.join(root, 'miniprogram/pages/home/home.wxml');
const homeAssets = [
  'parchment-background.png',
  'practice-illustration.png',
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
    assert.ok(fs.existsSync(path.join(root, 'miniprogram/assets/home', asset)), asset);
  }
});
