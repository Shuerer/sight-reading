const { routes } = require('../../core/routes');
const { getAccuracyRating, getSpeedRating } = require('../../core/practice-rating');
const { getPracticeResult } = require('../../core/practice-result');
const { withPracticeSharing } = require('../../core/page-sharing');

Page(withPracticeSharing({
  data: {
    accuracy: 0,
    wrong: 0,
    time: 0,
    accuracyRating: '',
    speedRating: '',
    chapterId: '',
    count: 0,
    answerDetails: []
  },

  onLoad(query) {
    const count = Number(query.count);
    const wrong = Number(query.wrong);
    const time = Number(query.time);
    this.setData({
      answerDetails: getPracticeResult(),
      accuracy: Number(query.accuracy),
      wrong,
      time,
      accuracyRating: getAccuracyRating(count - wrong, count),
      speedRating: getSpeedRating(count, time),
      chapterId: query.chapterId,
      count
    });
  },

  retryPractice() {
    wx.redirectTo({
      url: `${routes.practice}?chapterId=${this.data.chapterId}&count=${this.data.count}`
    });
  },

  goToMistakes() {
    wx.redirectTo({ url: routes.mistakes });
  },

  goToChapters() {
    wx.reLaunch({
      url: routes.chapters
    });
  }
}));
