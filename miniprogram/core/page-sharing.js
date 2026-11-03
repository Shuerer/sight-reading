const { routes } = require('./routes');

let copyUrlOwner = null;

function allowPageNavigation() {
  if (wx.getEnterOptionsSync().scene !== 1154) return true;
  wx.showToast({ title: '请点微信“前往小程序”后继续', icon: 'none' });
  return false;
}

function releaseCopyUrl(page) {
  if (copyUrlOwner !== page) return;
  wx.offCopyUrl();
  copyUrlOwner = null;
}

// Each page defines its public path and the query used by current-page links.
function withSharing(page, getContent, timeline = true) {
  function getCurrentPageContent() {
    const { title, query } = getContent.call(this);
    return { title, query };
  }

  return {
    ...page,
    onShow(...args) {
      if (page.onShow) page.onShow.apply(this, args);
      // Moments single-page previews do not support share menu APIs.
      if (wx.getEnterOptionsSync().scene === 1154) return;
      wx.showShareMenu({ menus: timeline ? ['shareAppMessage', 'shareTimeline'] : ['shareAppMessage'] });
      wx.offCopyUrl();
      wx.onCopyUrl(() => ({ query: getCurrentPageContent.call(this).query }));
      copyUrlOwner = this;
    },
    onHide(...args) {
      releaseCopyUrl(this);
      if (page.onHide) page.onHide.apply(this, args);
    },
    onUnload(...args) {
      releaseCopyUrl(this);
      if (page.onUnload) page.onUnload.apply(this, args);
    },
    onShareAppMessage() {
      const { title, path } = getContent.call(this);
      return { title, path };
    },
    ...(timeline ? { onShareTimeline: getCurrentPageContent } : {}),
    onAddToFavorites: getCurrentPageContent
  };
}

// Local records and results are not public content. External links open the entrance.
function withPracticeSharing(page) {
  return withSharing({
    ...page,
    onLoad(query) {
      this.openedFromShare = query.entry === 'share';
      if (this.openedFromShare) {
        wx.redirectTo({ url: routes.chapters });
        return;
      }
      if (page.onLoad) page.onLoad.call(this, query);
    },
    onShow(...args) {
      if (!this.openedFromShare && page.onShow) page.onShow.apply(this, args);
    }
  }, () => ({
    title: '无脑识谱 · 一起来练五线谱',
    path: routes.chapters,
    query: 'entry=share'
  }), false);
}

module.exports = { withSharing, withPracticeSharing, allowPageNavigation };
