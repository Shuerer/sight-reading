const {
  MODE_INTERVALS,
  MODERN_TUNING_NOTICE,
  PITCH_CLASS_NAMES,
  TWELVE_LU
} = require('../data/music-theory');
const { getJiazi } = require('../data/sixty-jiazi');

const RULE_VERSION = 'nayin-lab-v1';
const MEASURE_COUNT = 4;
const DENSITY_LABELS = { sparse: '疏', medium: '中', dense: '密' };

const STEM_DENSITY = {
  甲: 'medium',
  乙: 'sparse',
  丙: 'dense',
  丁: 'medium',
  戊: 'sparse',
  己: 'medium',
  庚: 'dense',
  辛: 'medium',
  壬: 'medium',
  癸: 'sparse'
};

const RHYTHM_PATTERNS = {
  '4/4': {
    sparse: [
      [[0, 1], [1.75, 0.75], [3, 1]],
      [[0, 0.75], [1.5, 1], [3.25, 0.75]],
      [[0.5, 1], [2, 0.75], [3.25, 0.75]],
      [[0, 1.25], [2, 0.75], [3, 1]]
    ],
    medium: [
      [[0, 0.75], [1, 0.5], [1.75, 0.75], [2.75, 0.5], [3.5, 0.5]],
      [[0, 0.5], [0.75, 0.75], [1.75, 1], [3, 0.5], [3.75, 0.25]],
      [[0.25, 0.5], [1, 0.75], [2, 0.5], [2.75, 0.75], [3.75, 0.25]],
      [[0, 1], [1.25, 0.5], [2, 0.75], [3, 0.5], [3.75, 0.25]]
    ],
    dense: [
      [[0, 0.5], [0.5, 0.5], [1.25, 0.5], [2, 0.5], [2.5, 0.5], [3.25, 0.75]],
      [[0, 0.5], [0.75, 0.25], [1.25, 0.5], [1.75, 0.5], [2.5, 0.5], [3, 0.5], [3.75, 0.25]],
      [[0.25, 0.25], [0.75, 0.5], [1.5, 0.5], [2, 0.5], [2.75, 0.5], [3.25, 0.75]],
      [[0, 0.5], [0.5, 0.5], [1.25, 0.75], [2.25, 0.5], [3, 0.5], [3.5, 0.5]]
    ]
  },
  '6/8': {
    sparse: [
      [[0, 2], [3, 1], [5, 1]],
      [[0, 1], [2, 2], [5, 1]],
      [[1, 1], [3, 2], [5, 1]],
      [[0, 2], [3, 2], [5, 1]]
    ],
    medium: [
      [[0, 1], [1.5, 1], [3, 1], [4.5, 1.5]],
      [[0, 1], [1, 1], [2.5, 1], [4, 1], [5, 1]],
      [[0.5, 1], [2, 1], [3, 1.5], [5, 1]],
      [[0, 1.5], [2, 1], [3.5, 1], [5, 1]]
    ],
    dense: [
      [[0, 1], [1, 0.5], [2, 1], [3, 1], [4, 0.5], [5, 1]],
      [[0, 0.5], [1, 1], [2, 0.5], [3, 1], [4, 1], [5, 1]],
      [[0.5, 0.5], [1.5, 0.5], [2.5, 1], [3.5, 0.5], [4.5, 0.5], [5, 1]],
      [[0, 1], [1, 1], [2, 1], [3.5, 0.5], [4.5, 0.5], [5, 1]]
    ]
  }
};

function hashSeed(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed) {
  let state = seed || 0x6d2b79f5;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function midiToPitch(midi) {
  const pitchClass = PITCH_CLASS_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${pitchClass}${octave}`;
}

function pitchClassOf(pitch) {
  return pitch.replace(/-?\d+$/, '');
}

function makeNoteEvents(source, meter, beatsPerMeasure, random) {
  const density = STEM_DENSITY[source.stem];
  const patterns = RHYTHM_PATTERNS[meter][density];
  const scale = MODE_INTERVALS[source.mode];
  const mainLu = TWELVE_LU.find((lu) => lu.name === source.mainLu);
  const baseMidi = 60 + mainLu.semitone;
  const events = [];
  let degree = 0;

  for (let measure = 0; measure < MEASURE_COUNT; measure += 1) {
    const patternIndex = (measure + source.branchIndex) % patterns.length;
    const pattern = patterns[patternIndex];
    for (let patternNoteIndex = 0; patternNoteIndex < pattern.length; patternNoteIndex += 1) {
      const [offset, duration] = pattern[patternNoteIndex];
      const finalPatternNote = pattern[pattern.length - 1];
      const isFinalNote = measure === MEASURE_COUNT - 1 && offset === finalPatternNote[0];
      if (isFinalNote) {
        degree = 0;
      } else {
        const steps = source.polarity === '阳' ? [-2, -1, 0, 1, 2] : [2, 1, 0, -1, -2];
        const delta = steps[Math.floor(random() * steps.length)];
        degree = Math.max(0, Math.min(6, degree + delta));
        if (measure === MEASURE_COUNT - 1) {
          const remainingNotes = pattern.length - patternNoteIndex - 1;
          degree = Math.min(degree, remainingNotes * 2);
        }
      }
      const octave = Math.floor(degree / scale.length);
      const interval = scale[degree % scale.length] + octave * 12;
      events.push({
        type: 'note',
        instrument: source.nayin.instrument,
        pitch: midiToPitch(baseMidi + interval),
        pitchClass: PITCH_CLASS_NAMES[(mainLu.semitone + interval) % 12],
        startBeat: measure * beatsPerMeasure + offset,
        durationBeats: duration,
        velocity: Number((0.62 + random() * 0.18).toFixed(2)),
        envelope: source.nayin.envelope
      });
    }
  }

  const last = events[events.length - 1];
  last.pitch = midiToPitch(baseMidi);
  last.pitchClass = PITCH_CLASS_NAMES[mainLu.semitone];
  return events;
}

function insertRests(noteEvents, totalBeats) {
  const events = [];
  let cursor = 0;
  noteEvents.forEach((note) => {
    if (note.startBeat > cursor) {
      events.push({
        type: 'rest',
        startBeat: cursor,
        durationBeats: Number((note.startBeat - cursor).toFixed(2))
      });
    }
    events.push(note);
    cursor = note.startBeat + note.durationBeats;
  });
  if (cursor < totalBeats) {
    events.push({ type: 'rest', startBeat: cursor, durationBeats: totalBeats - cursor });
  }
  return events;
}

function generateMelody(ganzhi) {
  const source = getJiazi(ganzhi);
  const meter = source.polarity === '阳' ? '4/4' : '6/8';
  const beatUnit = meter === '4/4' ? 4 : 8;
  const beatsPerMeasure = meter === '4/4' ? 4 : 6;
  const bpm = source.nayin.baseTempo[meter] + source.nayin.tempoBias;
  const totalBeats = beatsPerMeasure * MEASURE_COUNT;
  const density = STEM_DENSITY[source.stem];
  const random = createRandom(hashSeed(`${RULE_VERSION}:${source.sequence}:${ganzhi}`));
  const noteEvents = makeNoteEvents(source, meter, beatsPerMeasure, random);
  const scalePitchClasses = MODE_INTERVALS[source.mode].map((interval) => {
    const mainLu = TWELVE_LU.find((lu) => lu.name === source.mainLu);
    return PITCH_CLASS_NAMES[(mainLu.semitone + interval) % 12];
  });

  return {
    ruleVersion: RULE_VERSION,
    id: `${RULE_VERSION}:${ganzhi}`,
    source: {
      sequence: source.sequence,
      ganzhi: source.ganzhi,
      polarity: source.polarity,
      mainLu: source.mainLu,
      gongLu: source.gongLu,
      mode: source.mode,
      nayin: source.nayin.name,
      element: source.nayin.element
    },
    tuning: {
      system: '12-TET approximation',
      mainPitch: noteEvents[noteEvents.length - 1].pitch,
      scalePitchClasses,
      scaleLabel: scalePitchClasses.join(' · '),
      notice: MODERN_TUNING_NOTICE
    },
    meter,
    beatUnit,
    bpm,
    measureCount: MEASURE_COUNT,
    beatsPerMeasure,
    totalBeats,
    durationSeconds: Number((totalBeats * 60 / bpm).toFixed(3)),
    rhythm: {
      density,
      rotation: source.branchIndex % 4,
      densitySource: `${source.stem}决定${DENSITY_LABELS[density]}密度`,
      rotationSource: `${source.branch}将节奏型循环位移${source.branchIndex % 4}位`
    },
    sound: {
      instrument: source.nayin.instrument,
      description: source.nayin.soundDescription,
      envelope: source.nayin.envelope
    },
    events: insertRests(noteEvents, totalBeats)
  };
}

module.exports = {
  MEASURE_COUNT,
  RULE_VERSION,
  generateMelody,
  pitchClassOf
};
