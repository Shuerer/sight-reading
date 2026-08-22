const { getChapterById } = require('../../core/chapters');
const { routes } = require('../../core/routes');

Page({
  data: {
    chapter: null,
    questionCount: 10,
    currentIndex: 1,
    currentQuestion: null,
    answerOptions: []
  },

  onLoad(query) {
    const chapter = getChapterById(query.chapterId);
    const questionCount = Number(query.count || 10);

    this.setData({
      chapter,
      questionCount
    });
  },

  finishRound() {
    wx.navigateTo({
      url: `${routes.summary}?stars=1&accuracy=0&wrong=0&time=0`
    });
  }
});
