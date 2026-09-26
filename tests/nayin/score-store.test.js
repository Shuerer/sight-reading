const assert = require('node:assert/strict');
const test = require('node:test');

const { generateMelody } = require('../../miniprogram/nayin/domain/melody-generator');
const {
  SCORE_STORAGE_KEY,
  loadScore,
  saveScore
} = require('../../miniprogram/nayin/storage/score-store');

test('score storage persists deterministic score JSON locally', () => {
  const originalWx = global.wx;
  const storage = new Map();
  global.wx = {
    getStorageSync: (key) => storage.get(key) || '',
    setStorageSync: (key, value) => storage.set(key, value)
  };

  try {
    const score = generateMelody('壬子');
    saveScore(score);
    assert.equal(typeof storage.get(SCORE_STORAGE_KEY), 'string');
    assert.deepEqual(loadScore(), score);
  } finally {
    global.wx = originalWx;
  }
});
