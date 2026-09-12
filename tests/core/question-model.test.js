const assert = require('node:assert/strict');
const test = require('node:test');

const {
  getNoteCount,
  getAnswerKey,
  isCorrectAnswer
} = require('../../miniprogram/core/question-model');
const { getChapters } = require('../../miniprogram/core/chapters');

function createNotes(count, clef = 'treble') {
  return Array.from({ length: count }, (_, index) => ({
    id: `${clef}-note-${index + 1}`,
    clef,
    pitch: ['do', 're', 'mi', 'fa'][index % 4]
  }));
}

test('counts notes without branching by note count', () => {
  for (const count of [1, 2, 3, 4]) {
    const question = {
      id: `question-${count}`,
      notes: createNotes(count)
    };

    assert.equal(getNoteCount(question), count);
  }
});

test('builds an answer key from complete pitch labels', () => {
  assert.equal(
    getAnswerKey(createNotes(3)),
    'treble|do|re|mi'
  );
  assert.equal(
    getAnswerKey([
      { clef: 'bass', pitch: 'Do₁' },
      { clef: 'bass', pitch: 'Mi₁' }
    ]),
    'bass|Do₁|Mi₁'
  );
});

test('judges answers by complete pitch identity', () => {
  const question = {
    id: 'question-2',
    notes: [
      { clef: 'treble', pitch: 'do¹' },
      { clef: 'treble', pitch: 'Mi₁' }
    ]
  };

  assert.equal(
    isCorrectAnswer(question, {
      notes: [
        { clef: 'treble', pitch: 'do¹' },
        { clef: 'treble', pitch: 'Mi₁' }
      ]
    }),
    true
  );
  assert.equal(
    isCorrectAnswer(question, {
      notes: [
        { clef: 'bass', pitch: 'do¹' },
        { clef: 'bass', pitch: 'Mi₁' }
      ]
    }),
    false
  );
  assert.equal(
    isCorrectAnswer(question, {
      notes: [
        { clef: 'treble', pitch: 'do²' },
        { clef: 'treble', pitch: 'Mi₁' }
      ]
    }),
    false
  );
});

test('chapters describe note counts instead of question types', () => {
  assert.deepEqual(
    getChapters().map((chapter) => chapter.noteCount),
    [1, 1, 1, 2, 2]
  );
  assert.equal(
    getChapters().some((chapter) => 'questionType' in chapter),
    false
  );
});

