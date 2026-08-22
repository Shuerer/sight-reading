const { getChapters } = require('./chapters');

const SOLFEGE_NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
const DOUBLE_INTERVAL_STEPS = [1, 2, 3, 4, 5, 7];

const trebleNotes = createScaleNotes({
  clef: 'treble',
  octaveMarks: ['', '1', '2'],
  startScaleIndex: -2,
  startStaffStep: -4,
  solfegeCount: 17
});

const bassNotes = createScaleNotes({
  clef: 'bass',
  octaveMarks: ['', '1', '2'],
  startScaleIndex: -7,
  startStaffStep: -4,
  solfegeCount: 17
});

const chapterById = Object.fromEntries(
  getChapters().map((chapter) => [chapter.id, chapter])
);

const singleOptionTemplates = SOLFEGE_NAMES.map((solfege) => ({
  id: `single-option-${solfege}`,
  notes: [{ solfege }]
}));

const allQuestions = [
  ...createSingleQuestions('treble-single', trebleNotes),
  ...createSingleQuestions('bass-single', bassNotes),
  ...createSingleQuestions('mixed-single', [...trebleNotes, ...bassNotes]),
  ...createDoubleQuestions('treble-double', trebleNotes),
  ...createDoubleQuestions('bass-double', bassNotes)
];

function createScaleNotes({ clef, octaveMarks, startScaleIndex, startStaffStep, solfegeCount }) {
  return Array.from({ length: solfegeCount }, (_, index) => {
    const scaleIndex = startScaleIndex + index;
    const solfegeIndex = ((scaleIndex % SOLFEGE_NAMES.length) + SOLFEGE_NAMES.length) % SOLFEGE_NAMES.length;
    const solfege = SOLFEGE_NAMES[solfegeIndex];
    const octave = octaveMarks[Math.floor(index / SOLFEGE_NAMES.length)];

    return {
      id: `${clef}-${solfege}${octave}`,
      clef,
      pitch: `${solfege}${octave}`,
      solfege,
      staffStep: startStaffStep + index,
      scaleIndex
    };
  });
}

function createSingleQuestions(chapterId, notes) {
  return notes.map((note) => ({
    id: `${chapterId}-${note.id}`,
    chapterId,
    notes: [note],
    options: singleOptionTemplates
  }));
}

function createDoubleQuestions(chapterId, notes) {
  const pairs = [];

  for (let lowIndex = 0; lowIndex < notes.length; lowIndex += 1) {
    for (const intervalStep of DOUBLE_INTERVAL_STEPS) {
      const highIndex = lowIndex + intervalStep;

      if (highIndex < notes.length) {
        pairs.push([notes[lowIndex], notes[highIndex]]);
      }
    }
  }

  return pairs.map((pair, index) => ({
    id: `${chapterId}-${index + 1}`,
    chapterId,
    notes: pair,
    options: createDoubleOptions(pair, notes, index)
  }));
}

function createDoubleOptions(correctPair, notes, offset) {
  const options = [createOption(correctPair, 'correct')];
  const used = new Set([createSolfegeKey(correctPair)]);
  let cursor = offset + 1;

  while (options.length < 4) {
    const lowNote = notes[cursor % notes.length];
    const intervalStep = DOUBLE_INTERVAL_STEPS[cursor % DOUBLE_INTERVAL_STEPS.length];
    const highNote = notes[(cursor + intervalStep) % notes.length];
    const pair = orderNotes([lowNote, highNote]);
    const key = createSolfegeKey(pair);

    if (!used.has(key)) {
      used.add(key);
      options.push(createOption(pair, `distractor-${options.length}`));
    }

    cursor += 1;
  }

  return options;
}

function orderNotes(notes) {
  return [...notes].sort((a, b) => a.scaleIndex - b.scaleIndex);
}

function createOption(notes, suffix) {
  return {
    id: `${notes.map((note) => note.id).join('-')}-${suffix}`,
    notes
  };
}

function createSolfegeKey(notes) {
  return notes.map((note) => note.solfege).join('|');
}

function getQuestionsByChapterId(chapterId) {
  return allQuestions.filter((question) => question.chapterId === chapterId);
}

function getQuestionById(questionId) {
  return allQuestions.find((question) => question.id === questionId);
}

for (const chapter of Object.values(chapterById)) {
  const count = getQuestionsByChapterId(chapter.id).length;

  if (count !== chapter.uniqueQuestionCount) {
    throw new Error(`${chapter.id} expected ${chapter.uniqueQuestionCount} questions, got ${count}`);
  }
}

module.exports = {
  allQuestions,
  getQuestionById,
  getQuestionsByChapterId
};
