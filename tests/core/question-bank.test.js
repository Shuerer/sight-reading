const assert = require('node:assert/strict');
const test = require('node:test');

const { getChapters } = require('../../miniprogram/core/chapters');
const { getAnswerKey } = require('../../miniprogram/core/question-model');
const {
  allQuestions,
  getQuestionsByChapterId
} = require('../../miniprogram/core/question-bank');

const allowedDoubleSteps = new Set([1, 2, 3, 4, 5, 6, 7]);

function getOptionDisplayKey(option) {
  return getAnswerKey(option.notes);
}

test('contains the frozen 232-question MVP bank', () => {
  assert.equal(allQuestions.length, 232);

  for (const chapter of getChapters()) {
    assert.equal(
      getQuestionsByChapterId(chapter.id).length,
      chapter.uniqueQuestionCount
    );
  }
});

test('uses unique question ids and complete note data for every question', () => {
  assert.equal(
    new Set(allQuestions.map((question) => question.id)).size,
    allQuestions.length
  );

  for (const question of allQuestions) {
    const chapter = getChapters().find((item) => item.id === question.chapterId);

    assert.ok(chapter);
    assert.equal(question.notes.length, chapter.noteCount);
    assert.equal(question.clef, question.notes[0].clef);

    for (const note of question.notes) {
      assert.equal(typeof note.id, 'string');
      assert.equal(typeof note.clef, 'string');
      assert.equal(typeof note.solfege, 'string');
      assert.equal(typeof note.group, 'string');
      assert.equal(typeof note.pitch, 'string');
      assert.equal(typeof note.staffStep, 'number');
      assert.equal(typeof note.scaleIndex, 'number');
    }
  }
});

test('single-note questions expose four ordered pitch options', () => {
  const singleQuestions = allQuestions.filter((question) => question.notes.length === 1);

  for (const question of singleQuestions) {
    assert.equal(question.options.length, 4);
    assert.deepEqual(
      question.options.map(getOptionDisplayKey),
      [...new Set(question.options.map(getOptionDisplayKey))]
    );
    assert.ok(question.options.some((option) => getAnswerKey(option.notes) === getAnswerKey(question.notes)));
  }
});

test('double-note questions use allowed intervals and unique ordered options', () => {
  const trebleOrder = new Map(
    getQuestionsByChapterId('treble-single')
      .map((question, index) => [question.notes[0].pitch, index])
  );
  const bassOrder = new Map(
    getQuestionsByChapterId('bass-single')
      .map((question, index) => [question.notes[0].pitch, index])
  );
  const doubleQuestions = allQuestions.filter((question) => question.notes.length === 2);

  assert.equal(doubleQuestions.length, 168);

  for (const question of doubleQuestions) {
    const [lowNote, highNote] = question.notes;
    const orderMap = question.chapterId.startsWith('treble') ? trebleOrder : bassOrder;
    assert.ok(allowedDoubleSteps.has(orderMap.get(highNote.pitch) - orderMap.get(lowNote.pitch)));
    assert.equal(question.options.length, 4);

    const optionKeys = question.options.map(getOptionDisplayKey);
    assert.equal(new Set(optionKeys).size, optionKeys.length);
    assert.ok(optionKeys.includes(getAnswerKey(question.notes)));
  }
});

test('treble range includes both ledger-line bounds and octave boundary', () => {
  const trebleQuestions = getQuestionsByChapterId('treble-single');
  const trebleDoubleQuestions = getQuestionsByChapterId('treble-double');

  assert.equal(trebleQuestions[0].notes[0].staffStep, -4);
  assert.equal(trebleQuestions[0].notes[0].pitch, 'la');
  assert.equal(trebleQuestions[trebleQuestions.length - 1].notes[0].staffStep, 12);
  assert.equal(trebleQuestions[trebleQuestions.length - 1].notes[0].pitch, 'do³');
  assert.ok(
    trebleDoubleQuestions.some((question) => {
      const [lowNote, highNote] = question.notes;

      return (
        lowNote.pitch === 'si²'
        && highNote.pitch === 'do³'
        && getAnswerKey(question.notes) === 'treble|si²|do³'
      );
    })
  );
});

test('bass single notes start and end at the correct pitch labels', () => {
  const bassQuestions = getQuestionsByChapterId('bass-single');

  assert.equal(bassQuestions[0].notes[0].staffStep, -4);
  assert.equal(bassQuestions[0].notes[0].pitch, 'Do');
  assert.equal(bassQuestions[bassQuestions.length - 1].notes[0].staffStep, 10);
  assert.equal(bassQuestions[bassQuestions.length - 1].notes[0].pitch, 'do¹');
  assert.deepEqual(
    bassQuestions.map((question) => question.notes[0].pitch),
    ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do¹']
  );
});
