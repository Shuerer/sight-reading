const QUESTION_COUNT_OPTIONS = [5, 10, 15];

function calculateStarLevel(correctCount, totalCount) {
  const accuracy = totalCount > 0 ? correctCount / totalCount : 0;

  if (accuracy >= 0.9) {
    return 3;
  }

  if (accuracy >= 0.6) {
    return 2;
  }

  return 1;
}

function getQuestionCountOptions(uniqueQuestionCount) {
  return QUESTION_COUNT_OPTIONS.filter((count) => count <= uniqueQuestionCount);
}

function sortMistakesByRecentError(mistakes) {
  return [...mistakes].sort((a, b) => {
    if (b.lastWrongAt !== a.lastWrongAt) {
      return b.lastWrongAt - a.lastWrongAt;
    }

    return String(a.questionId).localeCompare(String(b.questionId));
  });
}

module.exports = {
  QUESTION_COUNT_OPTIONS,
  calculateStarLevel,
  getQuestionCountOptions,
  sortMistakesByRecentError
};
