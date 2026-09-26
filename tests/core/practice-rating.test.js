const assert = require('node:assert/strict');
const test = require('node:test');
const { getAccuracyRating, getSpeedRating } = require('../../miniprogram/core/practice-rating');

test('accuracy ratings cover every correct-answer count at each supported question count', () => {
  const expectations = [
    [5, ['加油', '加油', '加油', '及格', '良好', '优秀']],
    [10, ['加油', '加油', '加油', '加油', '加油', '加油', '及格', '及格', '良好', '优秀', '优秀']],
    [15, ['加油', '加油', '加油', '加油', '加油', '加油', '加油', '加油', '加油', '及格', '及格', '及格', '良好', '良好', '优秀', '优秀']]
  ];
  for (const [count, ratings] of expectations) {
    ratings.forEach((expected, correct) => {
      assert.equal(getAccuracyRating(correct, count), expected, `${correct}/${count}`);
    });
  }
  assert.equal(getAccuracyRating(26, 29), '良好', 'a rounded display of 90% must not earn excellent');
});

test('speed ratings include exact boundaries but exclude even one millisecond over them', () => {
  for (const [count, excellent, good, pass] of [[5, 5, 8, 10], [10, 10, 16, 20], [15, 15, 24, 30]]) {
    for (const [seconds, expected] of [
      [0, '优秀'],
      [excellent - 0.001, '优秀'], [excellent, '优秀'], [excellent + 0.001, '良好'],
      [good - 0.001, '良好'], [good, '良好'], [good + 0.001, '及格'],
      [pass - 0.001, '及格'], [pass, '及格'], [pass + 0.001, '加油'],
      [600, '加油']
    ]) {
      assert.equal(getSpeedRating(count, seconds), expected, `${count} questions in ${seconds}s`);
    }
  }
});
