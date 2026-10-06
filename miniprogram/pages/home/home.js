const { routes } = require('../../core/routes');

Page({
  goToChapters() {
    wx.navigateTo({
      url: routes.chapters
    });
  },

  goToMistakes() {
    wx.navigateTo({
      url: routes.mistakes
    });
  },

  goToTheoryNotebook() {
    wx.navigateTo({
      url: routes.theoryNotebook
    });
  }
});
