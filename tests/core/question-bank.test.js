const assert = require('node:assert/strict');
const test = require('node:test');

const { getChapters } = require('../../miniprogram/core/chapters');
const { getAnswerKey } = require('../../miniprogram/core/question-model');
const {
  allQuestions,
  getQuestionsByChapterId
} = require('../../miniprogram/core/question-bank');

const allowedDoubleSteps = new Set([1, 2, 3, 4, 5, 7]);
const solfegeNames = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];

function getOptionDisplayKey(option) {
  return option.notes.map((note) => note.solfege).join('|');
}

test('contains the frozen 228-question MVP bank', () => {
  assert.equal(allQuestions.length, 228);

  for (const chapter of getChapters()) {
    assert.equal(
      getQuestionsByChapterId(chapter.id).length,
      chapter.uniqueQuestionCount
    );
  }
});

test('uses unique question ids and notes arrays for every question', () => {
  assert.equal(
    new Set(allQuestions.map((question) => question.id)).size,
    allQuestions.length
  );

  for (const question of allQuestions) {
    const chapter = getChapters().find((item) => item.id === question.chapterId);

    assert.ok(chapter);
    assert.equal(question.notes.length, chapter.noteCount);

    for (const note of question.notes) {
      assert.equal(typeof note.id, 'string');
      assert.equal(typeof note.clef, 'string');
      assert.equal(typeof note.pitch, 'string');
      assert.ok(solfegeNames.includes(note.solfege));
      assert.equal(typeof note.staffStep, 'number');
      assert.equal(typeof note.scaleIndex, 'number');
    }
  }
});

test('single-note questions expose seven solfege options', () => {
  const singleQuestions = allQuestions.filter((question) => question.notes.length === 1);

  for (const question of singleQuestions) {
    assert.equal(question.options.length, 7);
    assert.deepEqual(
      question.options.map((option) => getAnswerKey(option.notes)),
      solfegeNames
    );
  }
});

test('double-note questions use allowed intervals and unique option text', () => {
  const doubleQuestions = allQuestions.filter((question) => question.notes.length === 2);

  assert.equal(doubleQuestions.length, 160);

  for (const question of doubleQuestions) {
    const [lowNote, highNote] = question.notes;
    assert.ok(allowedDoubleSteps.has(highNote.scaleIndex - lowNote.scaleIndex));
    assert.equal(question.options.length, 4);

    const optionKeys = question.options.map(getOptionDisplayKey);
    assert.equal(new Set(optionKeys).size, optionKeys.length);
    assert.ok(optionKeys.includes(getAnswerKey(question.notes)));
  }
});

test('treble range includes both ledger-line bounds', () => {
  const trebleQuestions = getQuestionsByChapterId('treble-single');
  const trebleDoubleQuestions = getQuestionsByChapterId('treble-double');

  assert.equal(trebleQuestions[0].notes[0].staffStep, -4);
  assert.equal(trebleQuestions[0].notes[0].pitch, 'la');
  assert.equal(trebleQuestions[trebleQuestions.length - 1].notes[0].staffStep, 12);
  assert.equal(trebleQuestions[trebleQuestions.length - 1].notes[0].pitch, 'do2');
  assert.ok(
    trebleDoubleQuestions.some((question) => {
      const [lowNote, highNote] = question.notes;

      return (
        lowNote.pitch === 'si2'
        && highNote.pitch === 'do2'
        && getAnswerKey(question.notes) === 'si|do'
      );
    })
  );
});

test('bass single notes start on the correct staff step', () => {
  const bassQuestions = getQuestionsByChapterId('bass-single');

  assert.equal(bassQuestions[0].notes[0].staffStep, -4);
  assert.equal(bassQuestions[0].notes[0].pitch, 'do');
  assert.equal(bassQuestions[bassQuestions.length - 1].notes[0].staffStep, 12);
  assert.equal(bassQuestions[bassQuestions.length - 1].notes[0].pitch, 'mi2');
});
