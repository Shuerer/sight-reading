const assert = require('node:assert/strict');
const test = require('node:test');

const { SIXTY_JIAZI, getJiazi } = require('../../miniprogram/nayin/data/sixty-jiazi');
const { generateMelody } = require('../../miniprogram/nayin/domain/melody-generator');

function noteEvents(score) {
  return score.events.filter((event) => event.type === 'note');
}

function pitchToMidi(pitch) {
  const semitones = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
  const match = /^([A-G](?:#|b)?)(-?\d+)$/.exec(pitch);
  return (Number(match[2]) + 1) * 12 + semitones[match[1]];
}

test('sixty-jiazi data keeps sound coordinates separate from nayin imagery', () => {
  assert.equal(SIXTY_JIAZI.length, 60);
  assert.equal(new Set(SIXTY_JIAZI.map((item) => item.ganzhi)).size, 60);

  const jiazi = getJiazi('甲子');
  assert.equal(jiazi.mainLu, '黄钟');
  assert.equal(jiazi.gongLu, '仲吕');
  assert.equal(jiazi.mode, '徵');
  assert.equal(jiazi.nayin.name, '海中金');
});

test('壬子 produces the specified deterministic four-measure melody', () => {
  const first = generateMelody('壬子');
  const second = generateMelody('壬子');
  const notes = noteEvents(first);
  const allowedPitchClasses = new Set(['C', 'Eb', 'F', 'Ab', 'Bb']);

  assert.equal(first.source.mainLu, '黄钟');
  assert.equal(first.source.gongLu, '夷则');
  assert.equal(first.source.mode, '角');
  assert.equal(first.source.nayin, '桑柘木');
  assert.equal(first.source.element, '木');
  assert.equal(first.meter, '4/4');
  assert.equal(first.bpm, 84);
  assert.equal(first.measureCount, 4);
  assert.equal(first.totalBeats, 16);
  assert.equal(notes[notes.length - 1].pitch, 'C4');
  assert.ok(notes.every((note) => allowedPitchClasses.has(note.pitchClass)));
  assert.ok(first.events.some((event) => event.type === 'rest'));
  assert.deepEqual(first, second);
});

test('all generated melodies stay in scale, end on the tonic and span four measures', () => {
  SIXTY_JIAZI.forEach((item) => {
    const score = generateMelody(item.ganzhi);
    const notes = noteEvents(score);
    const allowed = new Set(score.tuning.scalePitchClasses);

    assert.equal(score.measureCount, 4, item.ganzhi);
    assert.equal(score.totalBeats, score.beatsPerMeasure * 4, item.ganzhi);
    assert.ok(score.durationSeconds >= 11 && score.durationSeconds <= 20, item.ganzhi);
    assert.ok(notes.every((note) => allowed.has(note.pitchClass)), item.ganzhi);
    assert.equal(notes[notes.length - 1].pitchClass, score.tuning.mainPitch.replace(/-?\d+$/, ''), item.ganzhi);
    assert.deepEqual(score, generateMelody(item.ganzhi), item.ganzhi);

    for (let index = 1; index < notes.length; index += 1) {
      const leap = Math.abs(pitchToMidi(notes[index].pitch) - pitchToMidi(notes[index - 1].pitch));
      assert.ok(leap <= 7, `${item.ganzhi} leap ${leap}`);
    }
  });
});
