const SCORE_STORAGE_KEY = 'nayinLab.latestScore.v1';

function saveScore(score) {
  wx.setStorageSync(SCORE_STORAGE_KEY, JSON.stringify(score));
}

function loadScore() {
  const serialized = wx.getStorageSync(SCORE_STORAGE_KEY);
  return serialized ? JSON.parse(serialized) : null;
}

module.exports = {
  SCORE_STORAGE_KEY,
  loadScore,
  saveScore
};
