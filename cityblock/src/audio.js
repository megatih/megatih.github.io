// Synthesised ambience (no samples): rain hiss, tyre swish per moving car, train rumble with
// flange squeal while braking, door chime, and the crosswalk locator tick.
export class CityAudio {
  constructor() { this.ctx = null; this.on = false; }
  start() {
    if (!this.ctx) this.init();
    this.ctx.resume();
    this.on = true;
    this.master.gain.setTargetAtTime(0.8, this.ctx.currentTime, 0.4);
  }
  stop() {
    if (!this.ctx) return;
    this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
  }
  init() {
    const A = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = A.createGain(); this.master.gain.value = 0; this.master.connect(A.destination);
    const noise = (kind) => {
      const len = A.sampleRate * 4, buf = A.createBuffer(1, len, A.sampleRate), d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      }
      const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s;
    };
    const chain = (src, type, f, q, g) => { const fl = A.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const ga = A.createGain(); ga.gain.value = g; src.connect(fl).connect(ga).connect(this.master); return { fl, ga }; };
    this.rain = chain(noise('pink'), 'highpass', 900, 0.5, 0.16);
    this.traffic = chain(noise('pink'), 'bandpass', 420, 0.7, 0);
    this.rumble = chain(noise('brown'), 'lowpass', 140, 0.7, 0);
    const sq = A.createOscillator(); sq.type = 'sawtooth'; sq.frequency.value = 2300; sq.start();
    this.squeal = chain(sq, 'bandpass', 2300, 18, 0);
  }
  chime() {
    if (!this.on) return;
    const A = this.ctx, t = A.currentTime;
    [[659.3, 0], [523.3, 0.42]].forEach(([f, d]) => {
      const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.2);
      o.connect(g).connect(this.master); o.start(t + d); o.stop(t + d + 1.3);
    });
  }
  tick(fast) {
    if (!this.on) return;
    const A = this.ctx, t = A.currentTime, o = A.createOscillator(), g = A.createGain();
    o.type = 'square'; o.frequency.value = fast ? 1400 : 880;
    g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.05);
  }
  update({ rain, carsMoving, trainSpeed, trainBrake }) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    this.rain.ga.gain.setTargetAtTime(rain ? 0.16 : 0.0, t, 0.5);
    this.traffic.ga.gain.setTargetAtTime(Math.min(0.2, carsMoving * 0.018), t, 0.3);
    this.rumble.ga.gain.setTargetAtTime(Math.min(0.55, trainSpeed * 0.04), t, 0.2);
    this.rumble.fl.frequency.setTargetAtTime(90 + trainSpeed * 9, t, 0.2);
    this.squeal.ga.gain.setTargetAtTime(trainBrake && trainSpeed > 0.4 && trainSpeed < 5 ? 0.012 : 0, t, 0.15);
  }
}
