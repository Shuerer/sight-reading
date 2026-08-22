const { getChapterById } = require('../../core/chapters');
const { routes } = require('../../core/routes');
const { getQuestionCountOptions } = require('../../core/rules');

Page({
  data: {
    chapter: null,
    countOptions: [],
    selectedCount: 10
  },

  onLoad(query) {
    const chapter = getChapterById(query.chapterId);
    const countOptions = chapter ? getQuestionCountOptions(chapter.uniqueQuestionCount) : [];
    const selectedCount = countOptions.includes(10) ? 10 : countOptions[0];

    this.setData({
      chapter,
      countOptions,
      selectedCount
    });
  },

  chooseCount(event) {
    this.setData({
      selectedCount: Number(event.currentTarget.dataset.count)
    });
  },

  startPractice() {
    const { chapter, selectedCount } = this.data;

    if (!chapter || !selectedCount) {
      return;
    }

    wx.navigateTo({
      url: `${routes.practice}?chapterId=${chapter.id}&count=${selectedCount}`
    });
  }
});
