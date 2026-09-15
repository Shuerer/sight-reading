const { routes } = require('../../core/routes');

Page({
  data: {
    accuracy: 0,
    wrong: 0,
    time: 0,
    chapterId: '',
    count: 0
  },

  onLoad(query) {
    this.setData({
      accuracy: Number(query.accuracy),
      wrong: Number(query.wrong),
      time: Number(query.time),
      chapterId: query.chapterId,
      count: Number(query.count)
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
});
