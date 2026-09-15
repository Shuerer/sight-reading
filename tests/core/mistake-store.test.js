const assert = require('node:assert/strict');
const test = require('node:test');
const { getMistakes, saveWrongAnswer, removeMistake } = require('../../miniprogram/core/mistake-store');

test('persists only ids and timestamps, updates duplicates, sorts and removes mistakes', () => {
  const originalWx = global.wx;
  const storage = new Map();
  global.wx = {
    getStorageSync: (key) => storage.has(key) ? structuredClone(storage.get(key)) : '',
    setStorageSync: (key, value) => storage.set(key, structuredClone(value))
  };
  try {
    assert.deepEqual(getMistakes(), []);
    saveWrongAnswer('treble-question', 100);
    saveWrongAnswer('bass-question', 200);
    saveWrongAnswer('treble-question', 300);
    assert.deepEqual(getMistakes(), [
      { questionId: 'treble-question', lastWrongAt: 300 },
      { questionId: 'bass-question', lastWrongAt: 200 }
    ]);
    assert.equal(storage.size, 1);
    assert.equal(removeMistake('treble-question'), true);
    assert.equal(removeMistake('treble-question'), false);
    assert.deepEqual(getMistakes(), [{ questionId: 'bass-question', lastWrongAt: 200 }]);
    removeMistake('bass-question');
    assert.deepEqual(getMistakes(), []);
  } finally {
    global.wx = originalWx;
  }
});

test('does not hide storage failures or replace malformed stored data', () => {
  const originalWx = global.wx;
  try {
    global.wx = { getStorageSync() { throw new Error('storage failure'); } };
    assert.throws(getMistakes, /storage failure/);
    global.wx = { getStorageSync: () => ({ invalid: true }) };
    assert.throws(getMistakes);
    global.wx = { getStorageSync: () => [], setStorageSync() { throw new Error('write failure'); } };
    assert.throws(() => saveWrongAnswer('question', 1), /write failure/);
  } finally {
    global.wx = originalWx;
  }
});
