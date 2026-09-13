Page({
  data: {
    rightCount: 0,
    clearedCount: 0,
    remainingCount: 0,
    time: 0,
  },

  onLoad(query) {
    this.setData({
      rightCount: Number(query.right || 0),
      clearedCount: Number(query.cleared || 0),
      remainingCount: Number(query.remaining || 0),
      time: Number(query.time || 0)
    });
  },

  goHome() {
    wx.navigateBack({
      delta: 10
    });
  }
});
