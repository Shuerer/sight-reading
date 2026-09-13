const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const practiceWxmlPath = path.resolve(
  __dirname,
  '../../miniprogram/pages/practice/practice.wxml'
);
const practiceJsPath = path.resolve(
  __dirname,
  '../../miniprogram/pages/practice/practice.js'
);

function loadPracticePage({ now = 1000, randomValues = [] } = {}) {
  let page;
  let navigationUrl;
  let randomIndex = 0;
  const originalPage = global.Page;
  const originalWx = global.wx;
  const originalNow = Date.now;
  const originalRandom = Math.random;

  global.Page = (definition) => {
    page = definition;
  };
  global.wx = {
    navigateTo({ url }) {
      navigationUrl = url;
    }
  };
  Date.now = () => now;
  Math.random = () => randomValues[randomIndex++] ?? 0.5;
  delete require.cache[require.resolve(practiceJsPath)];
  require(practiceJsPath);

  return {
    page,
    getNavigationUrl: () => navigationUrl,
    restore() {
      global.Page = originalPage;
      global.wx = originalWx;
      Date.now = originalNow;
      Math.random = originalRandom;
      delete require.cache[require.resolve(practiceJsPath)];
    }
  };
}

function createPageContext(page) {
  return {
    data: { ...page.data },
    setData(nextData) {
      this.data = { ...this.data, ...nextData };
    }
  };
}

test('practice renders answer options from generic note arrays', () => {
  const practiceWxml = fs.readFileSync(practiceWxmlPath, 'utf8');

  assert.match(practiceWxml, /item\.notes/);
  assert.doesNotMatch(practiceWxml, /questionType|singleOptions|doubleOptions/);
});

test('loads the requested number of unique questions and current options', () => {
  const runtime = loadPracticePage({ randomValues: [0.1, 0.8, 0.3, 0.6] });

  try {
    const context = createPageContext(runtime.page);
    runtime.page.onLoad.call(context, { chapterId: 'treble-single', count: '5' });

    assert.equal(context.data.questions.length, 5);
    assert.equal(new Set(context.data.questions.map((question) => question.id)).size, 5);
    assert.deepEqual(context.data.answerOptions, context.data.currentQuestion.options);
  } finally {
    runtime.restore();
  }
});

test('judges each answer and navigates with final statistics', () => {
  const runtime = loadPracticePage({ now: 1000, randomValues: [0.1, 0.8, 0.3] });

  try {
    const context = createPageContext(runtime.page);
    runtime.page.onLoad.call(context, { chapterId: 'treble-single', count: '2' });

    const firstAnswer = context.data.currentQuestion.options.find((option) =>
      option.notes[0].pitch === context.data.currentQuestion.notes[0].pitch
    );
    runtime.page.chooseAnswer.call(context, {
      currentTarget: { dataset: { optionIndex: context.data.currentQuestion.options.indexOf(firstAnswer) } }
    });

    assert.equal(context.data.correctCount, 1);
    assert.equal(context.data.wrongCount, 0);
    assert.equal(context.data.currentIndex, 2);
    assert.deepEqual(context.data.answerOptions, context.data.currentQuestion.options);

    runtime.page.chooseAnswer.call(context, {
      currentTarget: { dataset: { optionIndex: 0 } }
    });

    assert.equal(runtime.getNavigationUrl(), '/pages/summary/summary?accuracy=50&wrong=1&time=1');
    assert.doesNotMatch(runtime.getNavigationUrl(), /stars/);
  } finally {
    runtime.restore();
  }
});

test('practice has no debug finish entry', () => {
  const practiceWxml = fs.readFileSync(practiceWxmlPath, 'utf8');

  assert.doesNotMatch(practiceWxml, /结束本轮|finishRound/);
});
