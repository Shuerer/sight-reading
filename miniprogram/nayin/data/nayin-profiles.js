const ELEMENT_PROFILES = {
  金: {
    instrument: 'metal',
    description: '清晰、钟声式衰减',
    baseTempo: { '4/4': 78, '6/8': 108 },
    envelope: { attackSeconds: 0.008, releaseSeconds: 0.95, brightness: 0.86 }
  },
  木: {
    instrument: 'wood',
    description: '柔和的三角波与正弦波复合音色',
    baseTempo: { '4/4': 80, '6/8': 104 },
    envelope: { attackSeconds: 0.035, releaseSeconds: 0.42, brightness: 0.48 }
  },
  水: {
    instrument: 'water',
    description: '连贯、较长包络',
    baseTempo: { '4/4': 74, '6/8': 100 },
    envelope: { attackSeconds: 0.08, releaseSeconds: 1.1, brightness: 0.34 }
  },
  火: {
    instrument: 'fire',
    description: '明亮、较短起音',
    baseTempo: { '4/4': 80, '6/8': 116 },
    envelope: { attackSeconds: 0.004, releaseSeconds: 0.2, brightness: 0.94 }
  },
  土: {
    instrument: 'earth',
    description: '低沉、稳定、持续',
    baseTempo: { '4/4': 70, '6/8': 96 },
    envelope: { attackSeconds: 0.055, releaseSeconds: 0.68, brightness: 0.22 }
  }
};

const NAYIN_PAIRS = [
  { name: '海中金', element: '金', tempoBias: -2, envelopeBias: 0.18 },
  { name: '炉中火', element: '火', tempoBias: 2, envelopeBias: -0.08 },
  { name: '大林木', element: '木', tempoBias: -2, envelopeBias: 0.14 },
  { name: '路旁土', element: '土', tempoBias: 2, envelopeBias: -0.04 },
  { name: '剑锋金', element: '金', tempoBias: 4, envelopeBias: -0.16 },
  { name: '山头火', element: '火', tempoBias: 0, envelopeBias: -0.04 },
  { name: '涧下水', element: '水', tempoBias: 4, envelopeBias: -0.12 },
  { name: '城头土', element: '土', tempoBias: -2, envelopeBias: 0.16 },
  { name: '白蜡金', element: '金', tempoBias: -4, envelopeBias: 0.08 },
  { name: '杨柳木', element: '木', tempoBias: 2, envelopeBias: -0.08 },
  { name: '泉中水', element: '水', tempoBias: 2, envelopeBias: 0.02 },
  { name: '屋上土', element: '土', tempoBias: 0, envelopeBias: 0.12 },
  { name: '霹雳火', element: '火', tempoBias: 4, envelopeBias: -0.18 },
  { name: '松柏木', element: '木', tempoBias: -4, envelopeBias: 0.2 },
  { name: '长流水', element: '水', tempoBias: 0, envelopeBias: 0.2 },
  { name: '沙中金', element: '金', tempoBias: 0, envelopeBias: 0.04 },
  { name: '山下火', element: '火', tempoBias: -2, envelopeBias: 0.02 },
  { name: '平地木', element: '木', tempoBias: 0, envelopeBias: 0.08 },
  { name: '壁上土', element: '土', tempoBias: -4, envelopeBias: 0.2 },
  { name: '金箔金', element: '金', tempoBias: 2, envelopeBias: -0.06 },
  { name: '覆灯火', element: '火', tempoBias: -4, envelopeBias: 0.1 },
  { name: '天河水', element: '水', tempoBias: -2, envelopeBias: 0.24 },
  { name: '大驿土', element: '土', tempoBias: 4, envelopeBias: -0.1 },
  { name: '钗钏金', element: '金', tempoBias: -2, envelopeBias: 0.12 },
  { name: '桑柘木', element: '木', tempoBias: 4, envelopeBias: 0.04 },
  { name: '大溪水', element: '水', tempoBias: 4, envelopeBias: 0.08 },
  { name: '沙中土', element: '土', tempoBias: 2, envelopeBias: -0.02 },
  { name: '天上火', element: '火', tempoBias: 2, envelopeBias: 0.04 },
  { name: '石榴木', element: '木', tempoBias: 2, envelopeBias: -0.02 },
  { name: '大海水', element: '水', tempoBias: -4, envelopeBias: 0.3 }
];

function getNayinProfile(pairIndex) {
  const nayin = NAYIN_PAIRS[pairIndex];
  const elementProfile = ELEMENT_PROFILES[nayin.element];
  const releaseScale = 1 + nayin.envelopeBias;

  return {
    ...nayin,
    instrument: elementProfile.instrument,
    soundDescription: elementProfile.description,
    baseTempo: elementProfile.baseTempo,
    envelope: {
      attackSeconds: elementProfile.envelope.attackSeconds,
      releaseSeconds: Number((elementProfile.envelope.releaseSeconds * releaseScale).toFixed(3)),
      brightness: elementProfile.envelope.brightness
    }
  };
}

module.exports = {
  ELEMENT_PROFILES,
  NAYIN_PAIRS,
  getNayinProfile
};
