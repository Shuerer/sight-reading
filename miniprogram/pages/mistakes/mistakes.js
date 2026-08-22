const { routes } = require('../../core/routes');

Page({
  data: {
    mistakes: []
  },

  startMistakePractice() {
    if (!this.data.mistakes.length) {
      return;
    }

    wx.navigateTo({
      url: routes.practice
    });
  }
});
