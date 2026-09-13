const QUESTION_COUNT_OPTIONS = [5, 10, 15];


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
  getQuestionCountOptions,
  sortMistakesByRecentError
};
