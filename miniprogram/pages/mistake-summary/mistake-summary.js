const { routes } = require('../../core/routes');

Page({
  data: {
    rightCount: 0,
    clearedCount: 0,
    remainingCount: 0,
    time: 0,
  },

  onLoad(query) {
    this.setData({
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
});
