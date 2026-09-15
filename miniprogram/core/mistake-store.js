const { sortMistakesByRecentError } = require('./rules');

const STORAGE_KEY = 'mistakes';

function getMistakes() {
  const records = wx.getStorageSync(STORAGE_KEY);
  // An absent key is the initial empty notebook. Storage errors are not intercepted.
  if (records === '') return [];
  if (!Array.isArray(records)) throw new Error('Invalid stored mistakes');
  return sortMistakesByRecentError(records);
}

function saveWrongAnswer(questionId, lastWrongAt) {
  const records = getMistakes().filter((record) => record.questionId !== questionId);
  records.push({ questionId, lastWrongAt });
  wx.setStorageSync(STORAGE_KEY, records);
}

function removeMistake(questionId) {
  const records = getMistakes();
  const remaining = records.filter((record) => record.questionId !== questionId);
  if (remaining.length === records.length) return false;
  wx.setStorageSync(STORAGE_KEY, remaining);
  return true;
}

module.exports = { getMistakes, saveWrongAnswer, removeMistake };
