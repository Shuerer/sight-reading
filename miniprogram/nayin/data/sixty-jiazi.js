const { TWELVE_LU } = require('./music-theory');
const { getNayinProfile } = require('./nayin-profiles');

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const MODE_BLOCKS = ['徵', '羽', '宫', '商', '角'];
const GONG_LU_STARTS = [5, 3, 0, 10, 8];

const SIXTY_JIAZI = Array.from({ length: 60 }, (_, index) => {
  const block = Math.floor(index / 12);
  const position = index % 12;
  const stemIndex = index % 10;
  const branchIndex = index % 12;

  return {
    sequence: index + 1,
    ganzhi: `${STEMS[stemIndex]}${BRANCHES[branchIndex]}`,
    stem: STEMS[stemIndex],
    stemIndex,
    branch: BRANCHES[branchIndex],
    branchIndex,
    polarity: index % 2 === 0 ? '阳' : '阴',
    mainLu: TWELVE_LU[position].name,
    gongLu: TWELVE_LU[(GONG_LU_STARTS[block] + position) % 12].name,
    mode: MODE_BLOCKS[block],
    nayin: getNayinProfile(Math.floor(index / 2))
  };
});

function getJiazi(ganzhi) {
  const item = SIXTY_JIAZI.find((entry) => entry.ganzhi === ganzhi);
  if (!item) {
    throw new Error(`Unknown ganzhi: ${ganzhi}`);
  }
  return item;
}

module.exports = {
  BRANCHES,
  SIXTY_JIAZI,
  STEMS,
  getJiazi
};
