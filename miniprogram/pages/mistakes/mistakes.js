const { routes } = require('../../core/routes');
const { getMistakes } = require('../../core/mistake-store');
const { QUESTION_COUNT_OPTIONS } = require('../../core/rules');
const { getPreferredCount, setPreferredCount } = require('../../core/practice-preferences');
const { withPracticeSharing } = require('../../core/page-sharing');

Page(withPracticeSharing({
  data: {
    mistakes: [],
    countOptions: [],
    selectedCount: 10
  },

  onShow() {
    const mistakes = getMistakes();
    const countOptions = mistakes.length
      ? [...new Set(QUESTION_COUNT_OPTIONS.map((count) => Math.min(count, mistakes.length)))]
      : [];
    this.setData({ mistakes, countOptions, selectedCount: Math.min(getPreferredCount(), mistakes.length) });
  },

  chooseCount(event) {
    const selectedCount = Number(event.currentTarget.dataset.count);
    if (!this.data.countOptions.includes(selectedCount)) throw new Error('Invalid question count');
    if (QUESTION_COUNT_OPTIONS.includes(selectedCount)) setPreferredCount(selectedCount);
    this.setData({ selectedCount });
  },

  startMistakePractice() {
    if (!this.data.mistakes.length) {
      return;
    }

    wx.redirectTo({
      url: `${routes.practice}?mode=mistakes&count=${this.data.selectedCount}`
    });
  }
}));
