const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

test('mistakes page refreshes local records, selects a real count and stays empty after clearing', () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const storage = new Map();
  let page;
  let navigationUrl;
  global.Page = (definition) => { page = definition; };
  global.wx = {
    getEnterOptionsSync: () => ({ scene: 1001 }),
    showShareMenu() {},
    onCopyUrl() {},
    offCopyUrl() {},
    getStorageSync: (key) => storage.has(key) ? structuredClone(storage.get(key)) : '',
    setStorageSync: (key, value) => storage.set(key, structuredClone(value)),
    redirectTo({ url }) { navigationUrl = url; }
  };
  try {
    const { saveWrongAnswer, removeMistake } = require('../../miniprogram/core/mistake-store');
    require('../../miniprogram/pages/mistakes/mistakes');
    const context = { data: { ...page.data }, setData(data) { Object.assign(this.data, data); } };
    page.onShow.call(context);
    assert.deepEqual(context.data.mistakes, []);
    page.startMistakePractice.call(context);
    assert.equal(navigationUrl, undefined);

    saveWrongAnswer('treble', 100);
    saveWrongAnswer('bass', 200);
    page.onShow.call(context);
    assert.deepEqual(context.data.mistakes.map((entry) => entry.questionId), ['bass', 'treble']);
    assert.deepEqual(context.data.countOptions, [2]);
    page.chooseCount.call(context, { currentTarget: { dataset: { count: '2' } } });
    page.startMistakePractice.call(context);
    assert.equal(navigationUrl, '/pages/practice/practice?mode=mistakes&count=2');

    removeMistake('treble');
    removeMistake('bass');
    page.onShow.call(context);
    assert.deepEqual(context.data.mistakes, []);
    const wxml = fs.readFileSync(require.resolve('../../miniprogram/pages/mistakes/mistakes.wxml'), 'utf8');
    assert.match(wxml, /wx:if="{{mistakes.length}}"/);
    assert.match(wxml, /bindtap="chooseCount"/);
    assert.doesNotMatch(wxml, /wx:else|暂无|空空/);
  } finally {
    global.Page = originalPage;
    global.wx = originalWx;
  }
});
