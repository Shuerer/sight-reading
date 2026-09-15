const { QUESTION_COUNT_OPTIONS } = require('./rules');

const STORAGE_KEY = 'practiceQuestionCount';

function getPreferredCount() {
  const count = wx.getStorageSync(STORAGE_KEY);
  if (count === '') return 10;
  if (!QUESTION_COUNT_OPTIONS.includes(count)) throw new Error('Invalid stored question count');
  return count;
}

function setPreferredCount(count) {
  if (!QUESTION_COUNT_OPTIONS.includes(count)) throw new Error('Invalid question count');
  wx.setStorageSync(STORAGE_KEY, count);
}

module.exports = { getPreferredCount, setPreferredCount };
