const chapters = [
  {
    id: 'treble-single',
    title: '高音谱号单音',
    noteCount: 1,
    clef: 'treble',
    uniqueQuestionCount: 14
  },
  {
    id: 'bass-single',
    title: '低音谱号单音',
    noteCount: 1,
    clef: 'bass',
    uniqueQuestionCount: 13
  },
  {
    id: 'mixed-single',
    title: '高低音混合单音',
    noteCount: 1,
    clef: 'mixed',
    uniqueQuestionCount: 27
  },
  {
    id: 'treble-double',
    title: '高音谱号双音',
    noteCount: 2,
    clef: 'treble',
    uniqueQuestionCount: 62
  },
  {
    id: 'bass-double',
    title: '低音谱号双音',
    noteCount: 2,
    clef: 'bass',
    uniqueQuestionCount: 56
  }
];

function getChapters() {
  return chapters;
}

function getChapterById(chapterId) {
  return chapters.find((chapter) => chapter.id === chapterId);
}

module.exports = {
  chapters,
  getChapters,
  getChapterById
};
