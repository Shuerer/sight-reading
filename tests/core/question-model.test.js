const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  getNoteCount,
  getAnswerKey,
  isCorrectAnswer
} = require('../../miniprogram/core/question-model');
const { getChapters } = require('../../miniprogram/core/chapters');

function createNotes(count, prefix = 'note') {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index + 1}`,
    solfege: ['do', 're', 'mi', 'fa'][index % 4]
  }));
}

test('represents one to four notes without a question type branch', () => {
  for (const count of [1, 2, 3, 4]) {
    const question = {
      id: `question-${count}`,
      notes: createNotes(count)
    };

    assert.equal(getNoteCount(question), count);
  }
});

test('builds an answer key from ordered solfege names', () => {
  assert.equal(
    getAnswerKey(createNotes(3)),
    'do|re|mi'
  );
});

test('judges answers with any number of notes', () => {
  const question = {
    id: 'question-4',
    notes: createNotes(4)
  };

  assert.equal(
    isCorrectAnswer(question, {
      notes: createNotes(4, 'same-answer-different-note')
    }),
    true
  );
  assert.equal(
    isCorrectAnswer(question, { notes: createNotes(3) }),
    false
  );
  assert.equal(
    isCorrectAnswer(question, {
      notes: [
        { solfege: 'do' },
        { solfege: 're' },
        { solfege: 'mi' },
        { solfege: 'sol' }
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

test('practice renders answer options from generic note arrays', () => {
  const practiceWxml = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/practice/practice.wxml'),
    'utf8'
  );

  assert.match(practiceWxml, /item\.notes/);
  assert.doesNotMatch(practiceWxml, /questionType|singleOptions|doubleOptions/);
});
