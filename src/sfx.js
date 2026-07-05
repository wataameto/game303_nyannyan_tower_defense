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

    // ほのぼの散歩風のオリジナルチップチューン。
    // メロディ(矩形波)+ベース(三角波)+軽いハイハット(クリック)の3声ループ。
    const step = 0.21; // 8分音符(約143BPM)
    const N = {
      C3: 130.81, E3: 164.81, F3: 174.61, G3: 196.0, A2: 110.0,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, C6: 1046.5,
    };
    // 明るく上って、ゆったり降りて解決する2フレーズ(0は休符)
    const melody = [
      N.E5, N.G5, N.A5, N.G5, N.E5, N.G5, N.C6, N.A5,
      N.G5, N.E5, N.D5, N.E5, N.G5, 0, N.E5, 0,
      N.D5, N.F5, N.G5, N.F5, N.D5, N.F5, N.A5, N.G5,
      N.F5, N.D5, N.C5, N.D5, N.C5, 0, 0, 0,
    ];
    // 4ステップ(2拍)ごとのベースライン C-G-Am-Em / F-C-G-G
    const bass = [N.C3, N.G3, N.A2, N.E3, N.F3, N.C3, N.G3, N.G3];

    const scheduleLoop = () => {
      if (!this.themePlaying) return;
      melody.forEach((freq, i) => {
        const t = i * step;
        if (freq > 0) this.tone(freq, step * 0.9, 'square', t, 0.03);
        if (i % 4 === 0) this.tone(bass[i / 4], step * 3.6, 'triangle', t, 0.06);
        if (i % 2 === 0) this.click(t, 0.012);
      });
      const totalDuration = melody.length * step;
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
