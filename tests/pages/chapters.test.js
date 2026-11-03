const assert = require('node:assert/strict');
const test = require('node:test');

test('chapter selection starts practice directly with the persisted shared count', () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const storage = new Map();
  const navigations = [];
  let definition;
  global.Page = (page) => { definition = page; };
  global.wx = {
    getEnterOptionsSync: () => ({ scene: 1001 }),
    showShareMenu() {},
    onCopyUrl() {},
    offCopyUrl() {},
    getStorageSync: (key) => storage.has(key) ? storage.get(key) : '',
    setStorageSync: (key, value) => storage.set(key, value),
    navigateTo: ({ url }) => navigations.push(url)
  };
  try {
    require('../../miniprogram/pages/chapters/chapters');
    const makePage = () => ({ ...definition, data: structuredClone(definition.data), setData(data) { Object.assign(this.data, data); } });
    const page = makePage();
    page.onLoad();
    page.onShow();
    assert.equal(page.data.selectedCount, 10);
    assert.deepEqual(page.data.countOptions, [5, 10, 15]);
    page.chooseCount({ currentTarget: { dataset: { count: '15' } } });

    const reopened = makePage();
    reopened.onLoad();
    reopened.onShow();
    assert.equal(reopened.data.selectedCount, 15);
    for (const chapter of reopened.data.chapters) {
      reopened.chooseChapter({ currentTarget: { dataset: { chapterId: chapter.id } } });
      assert.equal(navigations.at(-1), `/pages/practice/practice?chapterId=${chapter.id}&count=15`);
      assert.ok(chapter.uniqueQuestionCount >= 15);
    }
    assert.throws(() => reopened.chooseCount({ currentTarget: { dataset: { count: '99' } } }), /Invalid question count/);
  } finally {
    global.Page = originalPage;
    global.wx = originalWx;
  }
});
