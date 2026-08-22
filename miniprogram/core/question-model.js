function getNoteCount(question) {
  return question.notes.length;
}

function getAnswerKey(notes) {
  return notes.map((note) => note.solfege).join('|');
}

function isCorrectAnswer(question, option) {
  return getAnswerKey(question.notes) === getAnswerKey(option.notes);
}

module.exports = {
  getNoteCount,
  getAnswerKey,
  isCorrectAnswer
};
