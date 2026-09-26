function getAccuracyRating(correctCount, questionCount) {
  const accuracy = correctCount / questionCount;
  if (accuracy >= 0.9) return '优秀';
  if (accuracy >= 0.8) return '良好';
  if (accuracy >= 0.6) return '及格';
  return '加油';
}

function getSpeedThresholds(questionCount) {
  return { excellent: questionCount, good: questionCount * 1.6, pass: questionCount * 2 };
}

function getSpeedRating(questionCount, seconds) {
  const thresholds = getSpeedThresholds(questionCount);
  if (seconds <= thresholds.excellent) return '优秀';
  if (seconds <= thresholds.good) return '良好';
  if (seconds <= thresholds.pass) return '及格';
  return '加油';
}

module.exports = { getAccuracyRating, getSpeedRating, getSpeedThresholds };
