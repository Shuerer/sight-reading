const { routes } = require('../../core/routes');
const { getPracticeResult } = require('../../core/practice-result');
const { withPracticeSharing } = require('../../core/page-sharing');

Page(withPracticeSharing({
  data: {
    rightCount: 0,
    clearedCount: 0,
    remainingCount: 0,
    time: 0,
    answerDetails: []
  },

  onLoad(query) {
    this.setData({
      answerDetails: getPracticeResult(),
      rightCount: Number(query.right),
      clearedCount: Number(query.cleared),
      remainingCount: Number(query.remaining),
      time: Number(query.time)
    });
  },

  continuePractice() {
    wx.redirectTo({ url: routes.mistakes });
  },

  goHome() {
    wx.reLaunch({
      url: routes.home
    });
  }
}));
