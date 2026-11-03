const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { getChapters } = require('../../miniprogram/core/chapters');
const { getQuestionsByChapterId } = require('../../miniprogram/core/question-bank');
const { isCorrectAnswer } = require('../../miniprogram/core/question-model');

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
  let navigationCount = 0;
  let randomIndex = 0;
  const storage = new Map();
  const originalPage = global.Page;
  const originalWx = global.wx;
  const originalNow = Date.now;
  const originalRandom = Math.random;

  global.Page = (definition) => {
    page = definition;
  };
  global.wx = {
    getEnterOptionsSync: () => ({ scene: 1001 }),
    showShareMenu() {},
    onCopyUrl() {},
    offCopyUrl() {},
    getStorageSync: (key) => storage.has(key) ? structuredClone(storage.get(key)) : '',
    setStorageSync: (key, value) => storage.set(key, structuredClone(value)),
    arrayBufferToBase64(buffer) {
      return Buffer.from(buffer).toString('base64');
    },
    redirectTo({ url }) {
      navigationUrl = url;
      navigationCount += 1;
    }
  };
  Date.now = () => now;
  Math.random = () => randomValues[randomIndex++] ?? 0.5;
  delete require.cache[require.resolve(practiceJsPath)];
  require(practiceJsPath);

  return {
    page,
    getNavigationUrl: () => navigationUrl,
    getNavigationCount: () => navigationCount,
    advanceTime(milliseconds) {
      now += milliseconds;
    },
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
    ...page,
    data: { ...page.data },
    setData(nextData) {
      this.data = { ...this.data, ...nextData };
    }
  };
}

test('practice renders answer options from generic note arrays', () => {
  const practiceWxml = fs.readFileSync(practiceWxmlPath, 'utf8');

  assert.match(practiceWxml, /item\.notes/);
  assert.match(practiceWxml, /wx:for="{{answerOptions}}"/);
  assert.match(practiceWxml, /data-option-index="{{index}}"/);
  assert.match(practiceWxml, /data-question-id="{{currentQuestion\.id}}"/);
  assert.match(practiceWxml, /bindtap="chooseAnswer"/);
  assert.match(practiceWxml, /{{note\.pitch}}/);
  assert.doesNotMatch(practiceWxml, /{{note\.solfege}}/);
  assert.doesNotMatch(practiceWxml, /questionType|singleOptions|doubleOptions/);
  assert.doesNotMatch(practiceWxml, /五线谱题目区|staff-placeholder/);
  assert.match(practiceWxml, /<image[^>]*src="{{staffImage}}"/);
});

test('loads the requested number of unique questions and current options', () => {
  const runtime = loadPracticePage({ randomValues: [0.1, 0.8, 0.3, 0.6] });

  try {
    for (const chapter of getChapters()) {
      const bank = getQuestionsByChapterId(chapter.id);
      const originalBank = JSON.parse(JSON.stringify(bank));

      for (const count of [5, 10, 15, bank.length]) {
        const context = createPageContext(runtime.page);
        runtime.page.onLoad.call(context, { chapterId: chapter.id, count: String(count) });

        assert.equal(context.data.chapter.id, chapter.id);
        assert.equal(context.data.questionCount, count);
        const expectedThresholds = {
          5: { excellent: 5, good: 8, pass: 10 },
          10: { excellent: 10, good: 16, pass: 20 },
          15: { excellent: 15, good: 24, pass: 30 }
        };
        if (expectedThresholds[count]) {
          assert.deepEqual(context.data.speedThresholds, expectedThresholds[count]);
        }
        assert.equal(context.data.questions.length, count);
        assert.equal(new Set(context.data.questions.map((question) => question.id)).size, count);
        for (const question of context.data.questions) {
          assert.deepEqual(question, originalBank.find((entry) => entry.id === question.id));
        }
        assert.deepEqual(context.data.currentQuestion, context.data.questions[0]);
        assert.deepEqual([...context.data.answerOptions].sort((a, b) => a.id.localeCompare(b.id)), [...context.data.currentQuestion.options].sort((a, b) => a.id.localeCompare(b.id)));
        const { renderStaffSvg } = require('../../miniprogram/core/staff-renderer');
        assert.equal(
          context.data.staffImage,
          `data:image/svg+xml;base64,${Buffer.from(renderStaffSvg(context.data.currentQuestion)).toString('base64')}`
        );
      }

      assert.deepEqual(getQuestionsByChapterId(chapter.id), originalBank);
    }
  } finally {
    runtime.restore();
  }
});

test('samples from the whole chapter using randomness', () => {
  const runtime = loadPracticePage({ randomValues: [0, 0, 0, 0, 0.999] });

  try {
    const bank = getQuestionsByChapterId('treble-single');
    const first = createPageContext(runtime.page);
    const second = createPageContext(runtime.page);
    runtime.page.onLoad.call(first, { chapterId: 'treble-single', count: '1' });
    runtime.page.onLoad.call(second, { chapterId: 'treble-single', count: '1' });

    assert.equal(first.data.currentQuestion.id, bank[0].id);
    assert.equal(second.data.currentQuestion.id, bank[bank.length - 1].id);
  } finally {
    runtime.restore();
  }
});

test('all four answer positions are equally reachable and shuffled clicks are judged correctly in every chapter', () => {
  const runtime = loadPracticePage();
  try {
    for (const chapter of getChapters()) {
      const bank = getQuestionsByChapterId(chapter.id);
      const originalBank = structuredClone(bank);
      const positions = [0, 0, 0, 0];
      const permutations = new Set();
      for (let fourth = 0; fourth < 4; fourth += 1) {
        for (let third = 0; third < 3; third += 1) {
          for (let second = 0; second < 2; second += 1) {
            const randomValues = [0.5, (fourth + 0.5) / 4, (third + 0.5) / 3, (second + 0.5) / 2];
            Math.random = () => {
              assert.ok(randomValues.length > 0);
              return randomValues.shift();
            };
            const context = createPageContext(runtime.page);
            runtime.page.onLoad.call(context, { chapterId: chapter.id, count: '1' });
            const { currentQuestion, answerOptions } = context.data;
            permutations.add(answerOptions.map((option) => option.id).join('|'));
            const optionIndex = answerOptions.findIndex((option) => isCorrectAnswer(currentQuestion, option));
            assert.ok(optionIndex >= 0);
            positions[optionIndex] += 1;
            assert.deepEqual(new Set(answerOptions), new Set(currentQuestion.options));
            runtime.page.chooseAnswer.call(context, { currentTarget: { dataset: { questionId: currentQuestion.id, optionIndex } } });
            assert.equal(context.data.correctCount, 1);
            assert.equal(context.data.wrongCount, 0);
          }
        }
      }
      assert.equal(permutations.size, 24);
      assert.deepEqual(positions, [6, 6, 6, 6]);
      assert.deepEqual(bank, originalBank, 'shuffling does not mutate the bank or its low-to-high notes');
    }
  } finally {
    runtime.restore();
  }
});

for (const chapter of getChapters()) {
  test(`judges ${chapter.id} answers and navigates once with final statistics`, () => {
    const runtime = loadPracticePage({ now: 1000, randomValues: [0.1, 0.8, 0.3] });

    try {
      const context = createPageContext(runtime.page);
      runtime.page.onLoad.call(context, { chapterId: chapter.id, count: '3' });
      const expectedAnswers = [];

      for (const [index, correct] of [true, false, true].entries()) {
        const question = context.data.currentQuestion;
        const optionIndex = context.data.answerOptions.findIndex((option) =>
          isCorrectAnswer(question, option) === correct
        );
        assert.ok(optionIndex >= 0);
        const elapsedMs = [1250, 503, 1997][index];
        expectedAnswers.push({
          questionId: question.id, number: index + 1,
          staffImage: context.data.staffImage,
          selectedNotes: context.data.answerOptions[optionIndex].notes,
          correctNotes: question.notes, correct, elapsedMs,
          seconds: (elapsedMs / 1000).toFixed(3)
        });
        runtime.advanceTime(elapsedMs);
        runtime.page.chooseAnswer.call(context, {
          currentTarget: { dataset: { questionId: question.id, optionIndex } }
        });

        assert.equal(context.data.correctCount, index === 2 ? 2 : 1);
        assert.equal(context.data.wrongCount, index === 0 ? 0 : 1);
        if (index < 2) {
          assert.equal(context.data.currentIndex, index + 2);
          assert.deepEqual(context.data.currentQuestion, context.data.questions[index + 1]);
          assert.deepEqual(new Set(context.data.answerOptions), new Set(context.data.currentQuestion.options));
          assert.equal(runtime.getNavigationUrl(), undefined);
        }
      }

      assert.equal(runtime.getNavigationUrl(), `/pages/summary/summary?accuracy=67&wrong=1&time=3.75&chapterId=${chapter.id}&count=3`);
      assert.doesNotMatch(runtime.getNavigationUrl(), /stars/);
      const { getPracticeResult } = require('../../miniprogram/core/practice-result');
      assert.deepEqual(getPracticeResult(), expectedAnswers);
      assert.equal(getPracticeResult().reduce((sum, answer) => sum + answer.elapsedMs, 0), 3750);

      runtime.page.chooseAnswer.call(context, {
        currentTarget: { dataset: { questionId: context.data.currentQuestion.id, optionIndex: 0 } }
      });

      assert.equal(runtime.getNavigationCount(), 1);
      assert.equal(context.data.correctCount, 2);
      assert.equal(context.data.wrongCount, 1);
      assert.equal(getPracticeResult().length, 3, 'a repeated final tap adds no record');
    } finally {
      runtime.restore();
    }
  });
}

test('chapter completion preserves milliseconds across navigation for speed rating', () => {
  const runtime = loadPracticePage();
  try {
    const { getSpeedRating } = require('../../miniprogram/core/practice-rating');
    const context = createPageContext(runtime.page);
    runtime.page.onLoad.call(context, { chapterId: 'treble-single', count: '5' });
    for (let index = 0; index < 5; index += 1) {
      runtime.advanceTime(index === 4 ? 1001 : 1000);
      const optionIndex = context.data.answerOptions.findIndex((option) =>
        isCorrectAnswer(context.data.currentQuestion, option)
      );
      runtime.page.chooseAnswer.call(context, { currentTarget: { dataset: { questionId: context.data.currentQuestion.id, optionIndex } } });
    }
    const params = new URL(runtime.getNavigationUrl(), 'https://test.local').searchParams;
    assert.equal(params.get('time'), '5.001');
    assert.equal(getSpeedRating(Number(params.get('count')), Number(params.get('time'))), '良好');
  } finally {
    runtime.restore();
  }
});

test('rejects invalid chapter or count without substituting questions', () => {
  const runtime = loadPracticePage();

  try {
    const context = createPageContext(runtime.page);
    assert.throws(() => runtime.page.onLoad.call(context, { chapterId: 'unknown', count: '5' }), /Invalid chapterId/);
    for (const count of [undefined, '', '0', '-1', '1.5', 'abc', '18']) {
      assert.throws(() => runtime.page.onLoad.call(context, { chapterId: 'treble-single', count }), /Invalid question count/);
    }
    assert.deepEqual(context.data.questions, []);
    assert.equal(runtime.getNavigationUrl(), undefined);
  } finally {
    runtime.restore();
  }
});

test('practice has no debug finish entry', () => {
  const practiceWxml = fs.readFileSync(practiceWxmlPath, 'utf8');

  assert.doesNotMatch(practiceWxml, /结束本轮|finishRound/);
});

test('saves a wrong chapter answer immediately and removes it when answered correctly', () => {
  const runtime = loadPracticePage({ randomValues: Array(12).fill(0) });
  try {
    const { getMistakes } = require('../../miniprogram/core/mistake-store');
    const context = createPageContext(runtime.page);
    const query = { chapterId: 'treble-double', count: '2' };
    runtime.page.onLoad.call(context, query);
    const question = context.data.currentQuestion;
    const wrongIndex = context.data.answerOptions.findIndex((option) => !isCorrectAnswer(question, option));
    runtime.page.chooseAnswer.call(context, { currentTarget: { dataset: { questionId: question.id, optionIndex: wrongIndex } } });
    assert.deepEqual(getMistakes(), [{ questionId: question.id, lastWrongAt: 1000 }]);
    assert.equal(runtime.getNavigationUrl(), undefined);

    const retry = createPageContext(runtime.page);
    runtime.page.onLoad.call(retry, query);
    assert.equal(retry.data.currentQuestion.id, question.id);
    const rightIndex = retry.data.answerOptions.findIndex((option) => isCorrectAnswer(question, option));
    runtime.page.chooseAnswer.call(retry, { currentTarget: { dataset: { questionId: question.id, optionIndex: rightIndex } } });
    assert.deepEqual(getMistakes(), []);
  } finally {
    runtime.restore();
  }
});

for (const mode of ['chapter', 'mistakes']) {
  test(`${mode} practice ignores a repeated old-question tap and still accepts the next question`, () => {
    const runtime = loadPracticePage({ randomValues: Array(20).fill(0) });
    try {
      const { getMistakes, saveWrongAnswer } = require('../../miniprogram/core/mistake-store');
      getQuestionsByChapterId('treble-single').slice(0, 3).forEach((question, index) => {
        saveWrongAnswer(question.id, 100 + index);
      });
      const context = createPageContext(runtime.page);
      context.onLoad(mode === 'mistakes'
        ? { mode: 'mistakes', count: '3' }
        : { chapterId: 'treble-single', count: '3' });
      const firstQuestion = context.data.currentQuestion;
      const optionIndex = context.data.answerOptions.findIndex((option) => !isCorrectAnswer(firstQuestion, option));
      const oldEvent = { currentTarget: { dataset: { questionId: firstQuestion.id, optionIndex } } };
      runtime.advanceTime(1250);
      context.chooseAnswer(oldEvent);
      const answers = structuredClone(context.answers);
      const mistakes = structuredClone(getMistakes());
      const display = structuredClone(context.data);
      const nextStartedAt = context.questionStartedAt;

      runtime.advanceTime(1);
      context.chooseAnswer(oldEvent);
      assert.deepEqual(context.answers, answers, 'a queued old tap records no extra answer');
      assert.deepEqual(getMistakes(), mistakes, 'a queued old tap cannot add or remove mistakes');
      assert.deepEqual(context.data, display, 'a queued old tap cannot advance or alter scores');
      assert.equal(context.questionStartedAt, nextStartedAt);
      assert.equal(runtime.getNavigationCount(), 0);

      const nextQuestion = context.data.currentQuestion;
      const rightIndex = context.data.answerOptions.findIndex((option) => isCorrectAnswer(nextQuestion, option));
      runtime.advanceTime(749);
      context.chooseAnswer({ currentTarget: { dataset: { questionId: nextQuestion.id, optionIndex: rightIndex } } });
      assert.equal(context.answers.length, 2);
      assert.equal(context.answers[1].questionId, nextQuestion.id);
      assert.equal(context.answers[1].correct, true);
      assert.equal(context.answers[1].elapsedMs, 750, 'ignored taps do not restart question timing');
      assert.equal(context.data.currentIndex, 3);
      assert.equal(context.data.correctCount, 1);
      assert.equal(context.data.wrongCount, 1);
      assert.equal(getMistakes().some((record) => record.questionId === nextQuestion.id), false);
    } finally {
      runtime.restore();
    }
  });
}

test('mistake practice uses recent order across chapters, updates storage and reports actual results', () => {
  const runtime = loadPracticePage();
  try {
    const { getMistakes, saveWrongAnswer } = require('../../miniprogram/core/mistake-store');
    const older = getQuestionsByChapterId('treble-single')[0];
    const newer = getQuestionsByChapterId('bass-double')[0];
    saveWrongAnswer(older.id, 100);
    saveWrongAnswer(newer.id, 200);
    let randomCalls = 0;
    Math.random = () => { randomCalls += 1; return 0; };
    const context = createPageContext(runtime.page);
    runtime.page.onLoad.call(context, { mode: 'mistakes', count: '5' });
    assert.equal(context.data.questionCount, 2);
    assert.equal(context.data.speedThresholds, null);
    assert.deepEqual(context.data.questions, [newer, older]);
    const { renderStaffSvg } = require('../../miniprogram/core/staff-renderer');
    for (const correct of [true, false]) {
      const question = context.data.currentQuestion;
      assert.equal(context.data.staffImage, `data:image/svg+xml;base64,${Buffer.from(renderStaffSvg(question)).toString('base64')}`);
      runtime.advanceTime(1501);
      const optionIndex = context.data.answerOptions.findIndex((option) => isCorrectAnswer(question, option) === correct);
      runtime.page.chooseAnswer.call(context, { currentTarget: { dataset: { questionId: question.id, optionIndex } } });
    }
    assert.deepEqual(getMistakes(), [{ questionId: older.id, lastWrongAt: 4002 }]);
    assert.equal(randomCalls, 6, 'only each question’s four answer positions are shuffled');
    assert.equal(runtime.getNavigationUrl(), '/pages/mistake-summary/mistake-summary?right=1&cleared=1&remaining=1&time=3.002');
    const rows = require('../../miniprogram/core/practice-result').getPracticeResult();
    assert.deepEqual(rows.map((row) => [row.questionId, row.seconds, row.correct]), [
      [newer.id, '1.501', true], [older.id, '1.501', false]
    ]);
  } finally {
    runtime.restore();
  }
});

test('empty mistake practice cannot create a substitute question', () => {
  const runtime = loadPracticePage();
  try {
    const context = createPageContext(runtime.page);
    assert.throws(() => runtime.page.onLoad.call(context, { mode: 'mistakes', count: '5' }), /No mistakes/);
    assert.equal(runtime.getNavigationUrl(), undefined);
  } finally {
    runtime.restore();
  }
});

test('clock uses wall time, releases ticks on hide/unload/completion, and a new round clears results', () => {
  const runtime = loadPracticePage();
  const originalSetInterval = global.setInterval;
  const originalClearInterval = global.clearInterval;
  const timers = new Set();
  global.setInterval = (callback) => { timers.add(callback); return callback; };
  global.clearInterval = (timer) => timers.delete(timer);
  const { getPracticeResult } = require('../../miniprogram/core/practice-result');
  try {
    const context = createPageContext(runtime.page);
    context.onLoad({ chapterId: 'treble-double', count: '1' });
    context.onShow();
    context.onShow();
    assert.equal(timers.size, 1);
    runtime.advanceTime(1250);
    [...timers][0]();
    assert.equal(context.data.elapsedSeconds, '1.3');
    context.onHide();
    assert.equal(timers.size, 0);
    runtime.advanceTime(201);
    context.onShow();
    assert.equal(context.data.elapsedSeconds, '1.5');
    context.chooseAnswer({ currentTarget: { dataset: { questionId: context.data.currentQuestion.id, optionIndex: 0 } } });
    assert.equal(timers.size, 0);
    assert.equal(getPracticeResult()[0].elapsedMs, 1451);
    context.onShow();
    assert.equal(timers.size, 0, 'completed round cannot restart the clock');
    context.onUnload();
    const next = createPageContext(runtime.page);
    next.onLoad({ chapterId: 'bass-single', count: '2' });
    assert.throws(getPracticeResult, /No completed practice result/);
    assert.equal(next.data.elapsedSeconds, '0.0');
    next.onShow();
    next.onUnload();
    assert.equal(timers.size, 0);
    assert.throws(getPracticeResult, /No completed practice result/, 'abandoned round has no summary');
  } finally {
    global.setInterval = originalSetInterval;
    global.clearInterval = originalClearInterval;
    runtime.restore();
  }
});
