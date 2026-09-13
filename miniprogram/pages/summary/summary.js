Page({
  data: {
    accuracy: 0,
    wrong: 0,
    time: 0,
  },

  onLoad(query) {
    this.setData({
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
