// Web Audio APIで生成するコミカルな効果音。外部音声ファイル不要。
export class SFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration, type, startTime, gainValue) {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + startTime;
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration);
  }

  slide(freqFrom, freqTo, duration, type, startTime, gainValue) {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + startTime;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(freqTo, t + duration);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration);
  }

  deploy() {
    this.slide(200, 700, 0.12, 'square', 0, 0.15);
  }

  hit() {
    this.tone(180, 0.05, 'square', 0, 0.08);
  }

  death() {
    this.slide(320, 80, 0.3, 'sawtooth', 0, 0.15);
  }

  bossAppear() {
    this.slide(200, 60, 0.5, 'sawtooth', 0, 0.25);
    this.slide(150, 45, 0.5, 'sawtooth', 0.45, 0.25);
    this.tone(55, 0.7, 'square', 0.9, 0.3);
  }

  gameOver() {
    const notes = [392, 370, 349, 330, 294];
    notes.forEach((f, i) => this.tone(f, 0.35, 'sawtooth', i * 0.3, 0.2));
  }

  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.tone(f, 0.25, 'square', i * 0.15, 0.18));
  }

  click(startTime, gainValue) {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 1800;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + startTime;
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.start(t);
    osc.stop(t + 0.03);
  }

  playTheme() {
    if (this.themePlaying) return;
    this.themePlaying = true;

    // 呼び込みくん風: 短く弾むフレーズをひたすら繰り返すコミカルテーマ(ゆったり低め)
    const noteDuration = 0.22;
    const gap = 0.02;
    const step = noteDuration + gap;
    // "いらっしゃい いらっしゃい らっしゃい らっしゃい" のような跳ねるリズム
    const melody = [
      98.0, 98.0, 82.41, 98.0, 0,
      98.0, 98.0, 82.41, 98.0, 0,
      110.0, 98.0, 82.41, 73.42, 65.41, 0, 0,
    ];
    const clickBeats = [0, 1, 5, 6, 10];

    const scheduleLoop = () => {
      if (!this.themePlaying) return;
      let t = 0;
      melody.forEach((freq, i) => {
        if (freq > 0) this.tone(freq, noteDuration, 'square', t, 0.035);
        if (clickBeats.includes(i)) this.click(t, 0.02);
        t += step;
      });
      const totalDuration = t;
      this.themeTimeout = setTimeout(scheduleLoop, totalDuration * 1000);
    };
    scheduleLoop();
  }

  stopTheme() {
    this.themePlaying = false;
    if (this.themeTimeout) {
      clearTimeout(this.themeTimeout);
      this.themeTimeout = null;
    }
  }
}
