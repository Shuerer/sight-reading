const assert = require('node:assert/strict');
const test = require('node:test');

const {
  calculateStarLevel,
  getQuestionCountOptions,
  sortMistakesByRecentError
} = require('../../miniprogram/core/rules');

test('calculates chapter star level from completed round accuracy', () => {
  assert.equal(calculateStarLevel(1, 10), 1);
  assert.equal(calculateStarLevel(6, 10), 2);
  assert.equal(calculateStarLevel(9, 10), 3);
});

test('shows only question counts supported by unique question count', () => {
  assert.deepEqual(getQuestionCountOptions(13), [5, 10]);
  assert.deepEqual(getQuestionCountOptions(14), [5, 10]);
  assert.deepEqual(getQuestionCountOptions(15), [5, 10, 15]);
  assert.deepEqual(getQuestionCountOptions(56), [5, 10, 15]);
});

test('orders mistakes by newest error time first', () => {
  const mistakes = [
    { questionId: 'old', lastWrongAt: 100 },
    { questionId: 'new', lastWrongAt: 300 },
    { questionId: 'mid', lastWrongAt: 200 }
  ];

  assert.deepEqual(
    sortMistakesByRecentError(mistakes).map((mistake) => mistake.questionId),
    ['new', 'mid', 'old']
  );
});
