const TWELVE_LU = [
  { name: '黄钟', pitchClass: 'C', semitone: 0 },
  { name: '大吕', pitchClass: 'C#', semitone: 1 },
  { name: '太簇', pitchClass: 'D', semitone: 2 },
  { name: '夹钟', pitchClass: 'Eb', semitone: 3 },
  { name: '姑洗', pitchClass: 'E', semitone: 4 },
  { name: '仲吕', pitchClass: 'F', semitone: 5 },
  { name: '蕤宾', pitchClass: 'F#', semitone: 6 },
  { name: '林钟', pitchClass: 'G', semitone: 7 },
  { name: '夷则', pitchClass: 'Ab', semitone: 8 },
  { name: '南吕', pitchClass: 'A', semitone: 9 },
  { name: '无射', pitchClass: 'Bb', semitone: 10 },
  { name: '应钟', pitchClass: 'B', semitone: 11 }
];

const MODE_INTERVALS = {
  宫: [0, 2, 4, 7, 9],
  商: [0, 2, 5, 7, 10],
  角: [0, 3, 5, 8, 10],
  徵: [0, 2, 5, 7, 9],
  羽: [0, 3, 5, 7, 10]
};

const PITCH_CLASS_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const MODERN_TUNING_NOTICE = '现代十二平均律试听近似，不是对古代三分损益律绝对音高的复原。';

module.exports = {
  MODE_INTERVALS,
  MODERN_TUNING_NOTICE,
  PITCH_CLASS_NAMES,
  TWELVE_LU
};
