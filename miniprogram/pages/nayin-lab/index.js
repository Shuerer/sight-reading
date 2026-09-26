const { WebAudioPlayer } = require('../../nayin/audio/web-audio-player');
const { SIXTY_JIAZI } = require('../../nayin/data/sixty-jiazi');
const { generateMelody } = require('../../nayin/domain/melody-generator');
const { saveScore } = require('../../nayin/storage/score-store');

const DEFAULT_GANZHI = '壬子';

function formatSeconds(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rawRemainder = whole % 60;
  const remainder = rawRemainder < 10 ? `0${rawRemainder}` : String(rawRemainder);
  return `${minutes}:${remainder}`;
}

function toDisplayEvents(score) {
  return score.events.map((event, index) => ({
    key: `${event.type}-${index}`,
    kind: event.type === 'rest' ? '休' : event.pitch,
    detail: `${event.startBeat}拍 · ${event.durationBeats}拍`,
    isRest: event.type === 'rest'
  }));
}

Page({
  data: {
    ganzhiOptions: SIXTY_JIAZI.map((item) => `${item.ganzhi} · ${item.nayin.name}`),
    selectedIndex: SIXTY_JIAZI.findIndex((item) => item.ganzhi === DEFAULT_GANZHI),
    selectedLabel: '壬子 · 桑柘木',
    score: null,
    displayEvents: [],
    isPlaying: false,
    progressPercent: 0,
    elapsedLabel: '0:00',
    durationLabel: '0:00'
  },

  onLoad() {
    this.audioPlayer = new WebAudioPlayer();
    this.generate();
  },

  onHide() {
    this.stopPlayback();
  },

  onUnload() {
    this.stopPlayback();
  },

  onGanzhiChange(event) {
    this.stopPlayback();
    const selectedIndex = Number(event.detail.value);
    this.setData({
      selectedIndex,
      selectedLabel: this.data.ganzhiOptions[selectedIndex]
    });
  },

  generate() {
    this.stopPlayback();
    const selected = SIXTY_JIAZI[this.data.selectedIndex];
    const score = generateMelody(selected.ganzhi);
    saveScore(score);
    this.setData({
      score,
      displayEvents: toDisplayEvents(score),
      progressPercent: 0,
      elapsedLabel: '0:00',
      durationLabel: formatSeconds(score.durationSeconds)
    });
  },

  play() {
    const score = this.data.score;
    this.setData({ isPlaying: true, progressPercent: 0, elapsedLabel: '0:00' });
    this.audioPlayer.play(score, {
      onProgress: (elapsed, duration) => {
        this.setData({
          progressPercent: Number((elapsed / duration * 100).toFixed(1)),
          elapsedLabel: formatSeconds(elapsed)
        });
      },
      onEnded: () => {
        this.setData({
          isPlaying: false,
          progressPercent: 100,
          elapsedLabel: formatSeconds(score.durationSeconds)
        });
      }
    });
  },

  stopPlayback() {
    if (this.audioPlayer) {
      this.audioPlayer.stop();
    }
    if (this.data.isPlaying) {
      this.setData({ isPlaying: false, progressPercent: 0, elapsedLabel: '0:00' });
    }
  }
});
