// Procedural Web Audio sound effects — zero external files required.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.12, delay = 0 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSwap() {
    this.playTone({ freq: 340, endFreq: 480, duration: 0.08, type: 'triangle', gain: 0.09 });
  }

  playInvalid() {
    this.playTone({ freq: 210, endFreq: 145, duration: 0.14, type: 'sawtooth', gain: 0.06 });
  }

  playPop(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.playTone({ freq: base, endFreq: base * 1.18, duration: 0.13, type: 'triangle', gain: 0.13 });
    this.playTone({ freq: base * 1.5, duration: 0.1, type: 'sine', gain: 0.06, delay: 0.03 });
  }

  playSpecial(kind) {
    if (kind === 'rainbow') {
      [523, 659, 784, 1046, 1318].forEach((f, idx) => {
        this.playTone({ freq: f, duration: 0.16, type: 'triangle', gain: 0.1, delay: idx * 0.045 });
      });
    } else if (kind === 'bomb') {
      this.playTone({ freq: 220, endFreq: 60, duration: 0.24, type: 'square', gain: 0.11 });
      this.playTone({ freq: 440, endFreq: 880, duration: 0.16, type: 'triangle', gain: 0.08, delay: 0.04 });
    } else {
      this.playTone({ freq: 380, endFreq: 960, duration: 0.2, type: 'triangle', gain: 0.11 });
    }
  }

  playCoin() {
    this.playTone({ freq: 987.77, duration: 0.08, type: 'sine', gain: 0.09 });
    this.playTone({ freq: 1318.51, duration: 0.14, type: 'sine', gain: 0.09, delay: 0.055 });
  }

  playJump() {
    this.playTone({ freq: 290, endFreq: 680, duration: 0.18, type: 'sine', gain: 0.11 });
  }

  playShield() {
    this.playTone({ freq: 440, duration: 0.15, type: 'sine', gain: 0.08 });
    this.playTone({ freq: 554.37, duration: 0.18, type: 'sine', gain: 0.08, delay: 0.05 });
    this.playTone({ freq: 659.25, duration: 0.22, type: 'triangle', gain: 0.08, delay: 0.1 });
  }

  playNitro() {
    this.playTone({ freq: 320, endFreq: 760, duration: 0.22, type: 'sawtooth', gain: 0.06 });
  }

  playBump() {
    this.playTone({ freq: 165, endFreq: 75, duration: 0.19, type: 'triangle', gain: 0.15 });
  }

  playTick() {
    this.playTone({ freq: 740, endFreq: 520, duration: 0.055, type: 'triangle', gain: 0.07 });
  }

  playSplat() {
    this.playTone({ freq: 170, endFreq: 55, duration: 0.22, type: 'triangle', gain: 0.11 });
  }

  playGameOver() {
    [392, 330, 262, 196].forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 0.82,
        duration: 0.2,
        type: 'triangle',
        gain: 0.09,
        delay: idx * 0.11,
      });
    });
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, duration: 0.22, type: 'triangle', gain: 0.12, delay: idx * 0.09 });
    });
  }
}

export const soundEngine = new SoundEngine();
