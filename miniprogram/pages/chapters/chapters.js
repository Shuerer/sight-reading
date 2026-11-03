const { getChapters } = require('../../core/chapters');
const { routes } = require('../../core/routes');
const { getQuestionCountOptions } = require('../../core/rules');
const { getPreferredCount, setPreferredCount } = require('../../core/practice-preferences');
const { withSharing, allowPageNavigation } = require('../../core/page-sharing');

Page(withSharing({
  data: {
    chapters: [],
    countOptions: [],
    selectedCount: 10
  },

  onLoad() {
    const chapters = getChapters();
    const countOptions = getQuestionCountOptions(Math.min(...chapters.map((chapter) => chapter.uniqueQuestionCount)));
    this.setData({ chapters, countOptions });
  },

  onShow() {
    this.setData({ selectedCount: getPreferredCount() });
  },

  chooseCount(event) {
    const count = Number(event.currentTarget.dataset.count);
    if (!this.data.countOptions.includes(count)) throw new Error('Invalid question count');
    setPreferredCount(count);
    this.setData({ selectedCount: count });
  },

  chooseChapter(event) {
    if (!allowPageNavigation()) return;
    const { chapterId } = event.currentTarget.dataset;

    wx.navigateTo({
      url: `${routes.practice}?chapterId=${chapterId}&count=${this.data.selectedCount}`
    });
  }
}, () => ({ title: '无脑识谱 · 快速识谱', path: routes.chapters, query: '' })));
