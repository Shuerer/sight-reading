const { routes } = require('../../core/routes');
const { withSharing, allowPageNavigation } = require('../../core/page-sharing');

Page(withSharing({
  goToChapters() {
    if (!allowPageNavigation()) return;
    wx.navigateTo({
      url: routes.chapters
    });
  },

  goToMistakes() {
    if (!allowPageNavigation()) return;
    wx.navigateTo({
      url: routes.mistakes
    });
  },

  goToTheoryNotebook() {
    if (!allowPageNavigation()) return;
    wx.navigateTo({
      url: routes.theoryNotebook
    });
  }
}, () => ({ title: '无脑识谱 · 轻松练习五线谱', path: routes.home, query: '' })));
