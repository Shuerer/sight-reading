// Keep only the current round in memory; results are not part of local history.
let completedAnswers = null;

function clearPracticeResult() {
  completedAnswers = null;
}

function savePracticeResult(answers) {
  completedAnswers = answers;
}

function getPracticeResult() {
  if (!completedAnswers) throw new Error('No completed practice result');
  return completedAnswers;
}

module.exports = { clearPracticeResult, savePracticeResult, getPracticeResult };
