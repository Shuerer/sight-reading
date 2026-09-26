const assert = require('node:assert/strict');
const test = require('node:test');

test('nayin lab opens on 壬子 and regenerates the same local score', () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const storage = new Map();
  let definition;
  global.Page = (page) => { definition = page; };
  global.wx = {
    getStorageSync: (key) => storage.get(key) || '',
    setStorageSync: (key, value) => storage.set(key, value)
  };

  try {
    require('../../miniprogram/pages/nayin-lab/index');
    const page = {
      ...definition,
      data: structuredClone(definition.data),
      setData(data) { Object.assign(this.data, data); }
    };
    page.onLoad();
    const firstScore = structuredClone(page.data.score);

    assert.equal(page.data.selectedLabel, '壬子 · 桑柘木');
    assert.equal(page.data.score.source.ganzhi, '壬子');
    assert.equal(page.data.score.bpm, 84);
    assert.equal(page.data.score.tuning.mainPitch, 'C4');
    assert.equal(typeof storage.values().next().value, 'string');

    page.generate();
    assert.deepEqual(page.data.score, firstScore);
  } finally {
    global.Page = originalPage;
    global.wx = originalWx;
  }
});
