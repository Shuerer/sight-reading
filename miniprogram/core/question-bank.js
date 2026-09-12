const { getChapters } = require('./chapters');

const TREBLE_SINGLE_NOTES = buildNotePool('treble', [
  { solfege: 'la', group: 'small', pitch: 'la' },
  { solfege: 'si', group: 'small', pitch: 'si' },
  { solfege: 'do', group: 'small-1', pitch: 'do¹' },
  { solfege: 're', group: 'small-1', pitch: 're¹' },
  { solfege: 'mi', group: 'small-1', pitch: 'mi¹' },
  { solfege: 'fa', group: 'small-1', pitch: 'fa¹' },
  { solfege: 'sol', group: 'small-1', pitch: 'sol¹' },
  { solfege: 'la', group: 'small-1', pitch: 'la¹' },
  { solfege: 'si', group: 'small-1', pitch: 'si¹' },
  { solfege: 'do', group: 'small-2', pitch: 'do²' },
  { solfege: 're', group: 'small-2', pitch: 're²' },
  { solfege: 'mi', group: 'small-2', pitch: 'mi²' },
  { solfege: 'fa', group: 'small-2', pitch: 'fa²' },
  { solfege: 'sol', group: 'small-2', pitch: 'sol²' },
  { solfege: 'la', group: 'small-2', pitch: 'la²' },
  { solfege: 'si', group: 'small-2', pitch: 'si²' },
  { solfege: 'do', group: 'small-3', pitch: 'do³' }
], -4);

const BASS_SINGLE_NOTES = buildNotePool('bass', [
  { solfege: 'do', group: 'great', pitch: 'Do' },
  { solfege: 're', group: 'great', pitch: 'Re' },
  { solfege: 'mi', group: 'great', pitch: 'Mi' },
  { solfege: 'fa', group: 'great', pitch: 'Fa' },
  { solfege: 'sol', group: 'great', pitch: 'Sol' },
  { solfege: 'la', group: 'great', pitch: 'La' },
  { solfege: 'si', group: 'great', pitch: 'Si' },
  { solfege: 'do', group: 'great-1', pitch: 'Do₁' },
  { solfege: 're', group: 'great-1', pitch: 'Re₁' },
  { solfege: 'mi', group: 'great-1', pitch: 'Mi₁' },
  { solfege: 'fa', group: 'great-1', pitch: 'Fa₁' },
  { solfege: 'sol', group: 'great-1', pitch: 'Sol₁' },
  { solfege: 'la', group: 'great-1', pitch: 'La₁' },
  { solfege: 'si', group: 'great-1', pitch: 'Si₁' },
  { solfege: 'do', group: 'small-1', pitch: 'do¹' }
], -4);

const chapterById = Object.fromEntries(
  getChapters().map((chapter) => [chapter.id, chapter])
);

const trebleSingleQuestions = createSingleQuestions('treble-single', TREBLE_SINGLE_NOTES);
const bassSingleQuestions = createSingleQuestions('bass-single', BASS_SINGLE_NOTES);
const mixedSingleQuestions = [
  ...cloneQuestionsForChapter(trebleSingleQuestions, 'mixed-single'),
  ...cloneQuestionsForChapter(bassSingleQuestions, 'mixed-single')
];
const trebleDoubleQuestions = createDoubleQuestions('treble-double', TREBLE_SINGLE_NOTES);
const bassDoubleQuestions = createDoubleQuestions('bass-double', BASS_SINGLE_NOTES);

const allQuestions = [
  ...trebleSingleQuestions,
  ...bassSingleQuestions,
  ...mixedSingleQuestions,
  ...trebleDoubleQuestions,
  ...bassDoubleQuestions
];

for (const chapter of Object.values(chapterById)) {
  const count = getQuestionsByChapterId(chapter.id).length;

  if (count !== chapter.uniqueQuestionCount) {
    throw new Error(`${chapter.id} expected ${chapter.uniqueQuestionCount} questions, got ${count}`);
  }
}

function buildNotePool(clef, entries, startStaffStep) {
  return entries.map((entry, index) => ({
    id: `${clef}-${index + 1}`,
    clef,
    solfege: entry.solfege,
    group: entry.group,
    pitch: entry.pitch,
    staffStep: startStaffStep + index,
    scaleIndex: index
  }));
}

function createSingleQuestions(chapterId, notePool) {
  const chapter = chapterById[chapterId];

  return notePool.slice(0, chapter.uniqueQuestionCount).map((note, index) => {
    const questionId = `${chapterId}-${note.clef}-${note.pitch}`;

    return {
      id: questionId,
      chapterId,
      clef: note.clef,
      notes: [cloneNote(note)],
      options: createSingleOptions(notePool, index, questionId)
    };
  });
}

function createSingleOptions(notePool, index, questionId) {
  const start = clamp(index - 1, 0, notePool.length - 4);

  return notePool.slice(start, start + 4).map((note, optionIndex) => ({
    id: `${questionId}-option-${optionIndex + 1}`,
    notes: [cloneNote(note)]
  }));
}

function createDoubleQuestions(chapterId, notePool) {
  const chapter = chapterById[chapterId];
  const pairs = createLegalPairs(notePool);

  return pairs.slice(0, chapter.uniqueQuestionCount).map((pair, index) => {
    const questionId = `${chapterId}-${pair[0].clef}-${pair[0].pitch}-${pair[1].pitch}`;

    return {
      id: questionId,
      chapterId,
      clef: pair[0].clef,
      notes: cloneNotes(pair),
      options: createDoubleOptions(pairs, index, questionId)
    };
  });
}

function createDoubleOptions(pairPool, index, questionId) {
  const start = clamp(index - 1, 0, pairPool.length - 4);

  return pairPool.slice(start, start + 4).map((pair, optionIndex) => ({
    id: `${questionId}-option-${optionIndex + 1}`,
    notes: cloneNotes(pair)
  }));
}

function createLegalPairs(notePool) {
  const pairs = [];

  for (let lowIndex = 0; lowIndex < notePool.length; lowIndex += 1) {
    for (let highIndex = lowIndex + 1; highIndex < notePool.length; highIndex += 1) {
      if (highIndex - lowIndex <= 7) {
        pairs.push([notePool[lowIndex], notePool[highIndex]]);
      }
    }
  }

  return pairs;
}

function cloneQuestionsForChapter(questions, chapterId) {
  return questions.map((question) => cloneQuestion(question, chapterId));
}

function cloneQuestion(question, chapterId) {
  const questionId = `${chapterId}-${question.clef}-${question.notes.map((note) => note.pitch).join('-')}`;

  return {
    id: questionId,
    chapterId,
    clef: question.clef,
    notes: cloneNotes(question.notes),
    options: question.options.map((option, index) => ({
      id: `${questionId}-option-${index + 1}`,
      notes: cloneNotes(option.notes)
    }))
  };
}

function cloneNote(note) {
  return {
    id: note.id,
    clef: note.clef,
    solfege: note.solfege,
    group: note.group,
    pitch: note.pitch,
    staffStep: note.staffStep,
    scaleIndex: note.scaleIndex
  };
}

function cloneNotes(notes) {
  return notes.map(cloneNote);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getQuestionsByChapterId(chapterId) {
  return allQuestions.filter((question) => question.chapterId === chapterId);
}

function getQuestionById(questionId) {
  return allQuestions.find((question) => question.id === questionId);
}

module.exports = {
  allQuestions,
  getQuestionById,
  getQuestionsByChapterId
};
