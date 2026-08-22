Page({
  data: {
    stars: 1,
    accuracy: 0,
    wrong: 0,
    time: 0,
    line: '已经进状态了，再练一下。'
  },

  onLoad(query) {
    this.setData({
      stars: Number(query.stars || 1),
      accuracy: Number(query.accuracy || 0),
      wrong: Number(query.wrong || 0),
      time: Number(query.time || 0)
    });
  },

  goBack() {
    wx.navigateBack({
      delta: 1
    });
  },

  goHome() {
    wx.navigateBack({
      delta: 3
    });
  }
});
