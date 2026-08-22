const { getChapters } = require('../../core/chapters');
const { routes } = require('../../core/routes');
const { getQuestionCountOptions } = require('../../core/rules');

Page({
  data: {
    chapters: []
  },

  onLoad() {
    const chapters = getChapters().map((chapter) => ({
      ...chapter,
      countOptions: getQuestionCountOptions(chapter.uniqueQuestionCount).join(' / '),
      bestStars: 0
    }));

    this.setData({ chapters });
  },

  chooseChapter(event) {
    const { chapterId } = event.currentTarget.dataset;

    wx.navigateTo({
      url: `${routes.practiceSetup}?chapterId=${chapterId}`
    });
  }
});
