const INSTRUMENTS = {
  metal: {
    oscillators: [
      { type: 'sine', ratio: 1, gain: 0.72 },
      { type: 'sine', ratio: 2.01, gain: 0.2 },
      { type: 'sine', ratio: 3.98, gain: 0.08 }
    ],
    decaySeconds: 0.16,
    sustain: 0.045
  },
  wood: {
    oscillators: [
      { type: 'triangle', ratio: 1, gain: 0.72 },
      { type: 'sine', ratio: 2, gain: 0.28 }
    ],
    decaySeconds: 0.2,
    sustain: 0.48
  },
  water: {
    oscillators: [
      { type: 'sine', ratio: 1, gain: 0.78 },
      { type: 'triangle', ratio: 2, gain: 0.22 }
    ],
    decaySeconds: 0.28,
    sustain: 0.68
  },
  fire: {
    oscillators: [
      { type: 'triangle', ratio: 1, gain: 0.68 },
      { type: 'square', ratio: 2, gain: 0.12 },
      { type: 'sine', ratio: 3, gain: 0.2 }
    ],
    decaySeconds: 0.09,
    sustain: 0.2
  },
  earth: {
    oscillators: [
      { type: 'sine', ratio: 0.5, gain: 0.38 },
      { type: 'triangle', ratio: 1, gain: 0.62 }
    ],
    decaySeconds: 0.24,
    sustain: 0.74
  }
};

const SEMITONES = {
  C: 0,
  'C#': 1,
  D: 2,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  G: 7,
  Ab: 8,
  A: 9,
  Bb: 10,
  B: 11
};

function pitchToFrequency(pitch) {
  const match = /^([A-G](?:#|b)?)(-?\d+)$/.exec(pitch);
  if (!match || SEMITONES[match[1]] === undefined) {
    throw new Error(`Invalid pitch: ${pitch}`);
  }
  const midi = (Number(match[2]) + 1) * 12 + SEMITONES[match[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getSecondsPerBeat(score) {
  return 60 / score.bpm;
}

class WebAudioPlayer {
  constructor() {
    this.context = null;
    this.sources = [];
    this.progressTimer = null;
    this.endedTimer = null;
  }

  play(score, callbacks = {}) {
    this.stop();
    const context = wx.createWebAudioContext();
    const master = context.createGain();
    const secondsPerBeat = getSecondsPerBeat(score);
    const startAt = context.currentTime + 0.06;
    const noteEvents = score.events.filter((event) => event.type === 'note');
    const maxRelease = Math.max(...noteEvents.map((event) => event.envelope.releaseSeconds));

    master.gain.setValueAtTime(0.58, startAt);
    master.connect(context.destination);
    this.context = context;
    this.master = master;

    noteEvents.forEach((event) => {
      this.scheduleNote(event, startAt, secondsPerBeat, context, master);
    });

    const startedAtMs = Date.now() + 60;
    this.progressTimer = setInterval(() => {
      const elapsed = Math.max(0, (Date.now() - startedAtMs) / 1000);
      if (callbacks.onProgress) {
        callbacks.onProgress(Math.min(elapsed, score.durationSeconds), score.durationSeconds);
      }
    }, 100);

    this.endedTimer = setTimeout(() => {
      this.finish(callbacks.onEnded);
    }, (score.durationSeconds + maxRelease + 0.1) * 1000);
  }

  scheduleNote(event, startAt, secondsPerBeat, context, master) {
    const instrument = INSTRUMENTS[event.instrument];
    if (!instrument) {
      throw new Error(`Unknown instrument: ${event.instrument}`);
    }

    const start = startAt + event.startBeat * secondsPerBeat;
    const noteEnd = start + event.durationBeats * secondsPerBeat;
    const attackEnd = start + event.envelope.attackSeconds;
    const decayEnd = attackEnd + instrument.decaySeconds;
    const releaseEnd = noteEnd + event.envelope.releaseSeconds;
    const noteGain = context.createGain();
    const peak = Math.max(0.0001, event.velocity * 0.22);

    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.linearRampToValueAtTime(peak, attackEnd);
    noteGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * instrument.sustain), decayEnd);
    noteGain.gain.setValueAtTime(Math.max(0.0001, peak * instrument.sustain), noteEnd);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);
    noteGain.connect(master);

    const frequency = pitchToFrequency(event.pitch);
    instrument.oscillators.forEach((component) => {
      const oscillator = context.createOscillator();
      const componentGain = context.createGain();
      oscillator.type = component.type;
      oscillator.frequency.setValueAtTime(frequency * component.ratio, start);
      componentGain.gain.setValueAtTime(component.gain, start);
      oscillator.connect(componentGain);
      componentGain.connect(noteGain);
      oscillator.start(start);
      oscillator.stop(releaseEnd + 0.02);
      this.sources.push(oscillator);
    });
  }

  stop() {
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.endedTimer) {
      clearTimeout(this.endedTimer);
      this.endedTimer = null;
    }
    this.sources.forEach((source) => {
      try {
        source.stop();
      } catch (error) {
        // A source that has already ended needs no further cleanup.
      }
    });
    this.sources = [];
    if (this.context) {
      this.context.close();
      this.context = null;
    }
  }

  finish(onEnded) {
    this.stop();
    if (onEnded) {
      onEnded();
    }
  }
}

module.exports = {
  WebAudioPlayer,
  pitchToFrequency
};
