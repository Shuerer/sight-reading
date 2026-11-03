const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { routes } = require('../../miniprogram/core/routes');
const { savePracticeResult } = require('../../miniprogram/core/practice-result');
const answerDetails = [{ questionId: 'test-question', number: 1, seconds: '1.250' }];

function withPage(name, check) {
  const originalPage = global.Page;
  const originalWx = global.wx;
  let page;
  const navigations = [];
  global.Page = (definition) => { page = definition; };
  global.wx = {
    redirectTo: ({ url }) => navigations.push({ method: 'redirectTo', url }),
    reLaunch: ({ url }) => navigations.push({ method: 'reLaunch', url })
  };
  try {
    savePracticeResult(answerDetails);
    delete require.cache[require.resolve(`../../miniprogram/pages/${name}/${name}`)];
    require(`../../miniprogram/pages/${name}/${name}`);
    const context = { ...page, data: { ...page.data }, setData(data) { Object.assign(this.data, data); } };
    const wxml = fs.readFileSync(require.resolve(`../../miniprogram/pages/${name}/${name}.wxml`), 'utf8');
    check(context, navigations, wxml);
  } finally {
    global.Page = originalPage;
    global.wx = originalWx;
  }
}

test('chapter summary retries with original parameters and routes every button', () => {
  withPage('summary', (page, navigations, wxml) => {
    page.onLoad({ accuracy: '67', wrong: '1', time: '3', chapterId: 'bass-double', count: '3' });
    assert.equal(page.data.accuracy, 67);
    assert.equal(page.data.wrong, 1);
    assert.equal(page.data.time, 3);
    assert.deepEqual(page.data.answerDetails, answerDetails);
    assert.match(wxml, /include src="..\/..\/templates\/practice-details.wxml"/);
    page.retryPractice();
    page.goToMistakes();
    page.goToChapters();
    assert.deepEqual(navigations, [
      { method: 'redirectTo', url: `${routes.practice}?chapterId=bass-double&count=3` },
      { method: 'redirectTo', url: routes.mistakes },
      { method: 'reLaunch', url: routes.chapters }
    ]);
    assert.match(wxml, /^<view class="page summary-page">/);
    assert.match(wxml, /bindtap="retryPractice"/);
    assert.match(wxml, /bindtap="goToMistakes"/);
    assert.match(wxml, /bindtap="goToChapters"/);
    assert.equal((wxml.match(/<view\b/g) || []).length, (wxml.match(/<\/view>/g) || []).length);
  });
});

test('chapter summary shows accuracy and speed independently in every chapter', () => {
  const { getChapters } = require('../../miniprogram/core/chapters');
  withPage('summary', (page, navigations, wxml) => {
    for (const chapter of getChapters()) {
      for (const [count, wrong, time, accuracyRating, speedRating] of [
        [10, 1, 13, '优秀', '良好'],
        [5, 3, 5, '加油', '优秀'],
        [5, 0, 5.001, '优秀', '良好'],
        [5, 0, 8.001, '优秀', '及格'],
        [5, 0, 10.001, '优秀', '加油'],
        [15, 3, 24, '良好', '良好'],
        [15, 6, 30, '及格', '及格']
      ]) {
        page.onLoad({
          accuracy: String(Math.round((count - wrong) / count * 100)),
          wrong: String(wrong), time: String(time), chapterId: chapter.id, count: String(count)
        });
        assert.equal(page.data.accuracyRating, accuracyRating);
        assert.equal(page.data.speedRating, speedRating);
        assert.equal(page.data.time, time);
      }
    }
    assert.match(wxml, /{{accuracyRating}}/);
    assert.match(wxml, /{{speedRating}}/);
    assert.deepEqual(navigations, []);
  });
});

test('mistake summary routes continued practice through the refreshed notebook and returns home', () => {
  withPage('mistake-summary', (page, navigations, wxml) => {
    page.onLoad({ right: '2', cleared: '2', remaining: '0', time: '8' });
    assert.deepEqual(page.data, { rightCount: 2, clearedCount: 2, remainingCount: 0, time: 8, answerDetails });
    assert.match(wxml, /include src="..\/..\/templates\/practice-details.wxml"/);
    page.continuePractice();
    page.goHome();
    assert.deepEqual(navigations, [
      { method: 'redirectTo', url: routes.mistakes },
      { method: 'reLaunch', url: routes.home }
    ]);
    assert.match(wxml, /bindtap="continuePractice"/);
    assert.match(wxml, /bindtap="goHome"/);
  });
});
