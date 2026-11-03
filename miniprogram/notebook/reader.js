const { pages } = require('./content');
const { withSharing, allowPageNavigation } = require('../core/page-sharing');

module.exports = function createReader(packageId) {
  const ownPages = pages.filter((page) => page.packageId === packageId);
  return withSharing({
    data: {
      currentPage: null,
      pageCount: pages.length,
      pageOptions: pages.map((page) => `${page.number} · ${page.title}`),
      pageIndex: 0,
      activeTrackId: '',
      audioState: 'idle',
      imageLoading: true,
      imageError: false
    },

    onLoad(options) {
      const number = options.page === undefined ? ownPages[0].number : Number(options.page);
      const page = ownPages.find((item) => item.number === number);
      if (!page) throw new Error(`Page ${number} is not in notebook package ${packageId}`);
      this.setData({ currentPage: page, pageIndex: number - 1 });
    },

    onHide() { this.stopAudio(); },
    onUnload() { this.stopAudio(); },

    imageLoaded() { this.setData({ imageLoading: false, imageError: false }); },
    imageFailed() { this.setData({ imageLoading: false, imageError: true }); },

    previewPage() {
      this.stopAudio();
      wx.getImageInfo({
        src: this.data.currentPage.image,
        success: ({ path }) => wx.previewImage({
          current: path, urls: [path],
          fail: () => wx.showToast({ title: '图片打开失败，请重试', icon: 'none' })
        }),
        fail: () => wx.showToast({ title: '图片打开失败，请重试', icon: 'none' })
      });
    },

    toggleAudio(event) {
      const track = this.data.currentPage.tracks.find((item) => item.id === event.currentTarget.dataset.id);
      if (!track) return;
      if (this.data.activeTrackId === track.id) {
        this.stopAudio();
        return;
      }
      this.stopAudio();
      const audio = wx.createInnerAudioContext();
      this._audio = audio;
      audio.autoplay = false;
      audio.loop = false;
      audio.obeyMuteSwitch = false;
      audio.volume = 1;
      this.setData({ activeTrackId: track.id, audioState: 'loading' });
      audio.onPlay(() => {
        if (this._audio === audio) this.setData({ audioState: 'playing' });
      });
      audio.onEnded(() => {
        if (this._audio === audio) this.stopAudio();
      });
      audio.onError(() => {
        if (this._audio !== audio) return;
        this.stopAudio();
        wx.showToast({ title: '播放失败，请点示范重试', icon: 'none' });
      });
      audio.src = track.src;
      audio.play();
    },

    stopAudio() {
      const audio = this._audio;
      this._audio = null;
      if (audio) {
        audio.stop();
        audio.destroy();
      }
      if (this.data.activeTrackId) this.setData({ activeTrackId: '', audioState: 'idle' });
    },

    previousPage() { this.goToPage(this.data.currentPage.number - 1); },
    nextPage() { this.goToPage(this.data.currentPage.number + 1); },
    choosePage(event) { this.goToPage(Number(event.detail.value) + 1); },

    goToPage(number) {
      const page = pages.find((item) => item.number === number);
      if (!page || page.number === this.data.currentPage.number) return;
      if (page.packageId !== packageId && !allowPageNavigation()) return;
      this.stopAudio();
      if (page.packageId !== packageId) {
        wx.redirectTo({ url: page.route,
          fail: () => wx.showToast({ title: '页面打开失败，请重试', icon: 'none' }) });
        return;
      }
      this.setData({ currentPage: page, pageIndex: number - 1, imageLoading: true, imageError: false });
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    },

    backToContents() {
      if (!allowPageNavigation()) return;
      this.stopAudio();
      const stack = getCurrentPages();
      if (stack.length > 1 && stack[stack.length - 2].route === 'pages/theory-notebook/index') {
        wx.navigateBack();
      } else {
        wx.redirectTo({ url: '/pages/theory-notebook/index' });
      }
    }
  }, function () {
    const page = this.data.currentPage;
    return { title: `乐理手札 · ${page.title}`, path: page.route, query: `page=${page.number}` };
  });
};
