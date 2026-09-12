function getNoteCount(question) {
  return question.notes.length;
}

function getAnswerKey(notes) {
  if (!notes.length) {
    throw new Error('question notes are required');
  }

  return [notes[0].clef, ...notes.map((note) => note.pitch)].join('|');
}

function isCorrectAnswer(question, option) {
  return getAnswerKey(question.notes) === getAnswerKey(option.notes);
}

module.exports = {
  getNoteCount,
  getAnswerKey,
  isCorrectAnswer
};
