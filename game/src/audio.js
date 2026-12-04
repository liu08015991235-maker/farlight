// All sound is synthesised with WebAudio oscillators and filtered noise —
// there are no audio files. The context is created lazily on the first
// user gesture (browsers refuse one before that) and every call is a no-op
// until then, so screenshot staging and silent autoplay never touch it. A
// low engine hum runs while the ship thrusts, its pitch following speed.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.thrustOsc = null;
    this.thrustGain = null;
    this.thrustFilter = null;
  }

  /** Call from a click or key handler; safe to call again and again. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.context = new Ctor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.3;
    this.master.connect(this.context.destination);
    // The thrust hum: a sawtooth through a low-pass, pitched by speed.
    this.thrustOsc = this.context.createOscillator();
    this.thrustOsc.type = 'sawtooth';
    this.thrustOsc.frequency.value = 48;
    this.thrustFilter = this.context.createBiquadFilter();
    this.thrustFilter.type = 'lowpass';
    this.thrustFilter.frequency.value = 320;
    this.thrustGain = this.context.createGain();
    this.thrustGain.gain.value = 0;
    this.thrustOsc.connect(this.thrustFilter).connect(this.thrustGain).connect(this.master);
    this.thrustOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.3;
    return this.muted;
  }

  /** The hum follows the ship: on while thrusting, pitch rising with speed. */
  setThrust(on, speedRatio) {
    if (!this.context || !this.thrustGain) return;
    const t = this.context.currentTime;
    this.thrustGain.gain.setTargetAtTime(on ? 0.05 : 0, t, 0.08);
    this.thrustOsc.frequency.setTargetAtTime(48 + speedRatio * 60, t, 0.1);
  }

  /** A short tone: frequency, seconds, wave type, volume. */
  blip(freq, seconds, type = 'sine', volume = 0.16) {
    if (!this.context) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  /** A burst of filtered noise, for impacts and landings. */
  thud(volume = 0.25, lowpass = 300) {
    if (!this.context) return;
    const t = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * 0.18);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  scan() { this.blip(880, 0.12); setTimeout(() => this.blip(1318, 0.18), 90); }
  pickup() { this.blip(1046, 0.1, 'square', 0.1); }
  crystal() { this.blip(1568, 0.14, 'sine', 0.14); setTimeout(() => this.blip(2093, 0.2), 80); }
  discover() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 'triangle', 0.16), i * 110));
  }
  damage() { this.thud(0.3, 220); }
  land() { this.thud(0.2, 400); }
  win() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.blip(f, 0.4, 'triangle', 0.15), i * 130));
  }
  lose() {
    [330, 262, 196].forEach((f, i) => setTimeout(() => this.blip(f, 0.35, 'sawtooth', 0.1), i * 160));
  }
  click() { this.blip(660, 0.06, 'square', 0.08); }
  buy() { this.blip(784, 0.1, 'triangle', 0.14); setTimeout(() => this.blip(1175, 0.16), 90); }
}
