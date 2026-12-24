(function (global) {
  'use strict';

  class SoundEffects {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (this.ctx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freq, endFreq, duration, type = 'sine', volume = 0.08) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
        }
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch (_err) {
        // Ignore audio errors in restricted environments
      }
    }

    playJump() {
      this.tone(240, 420, 0.14, 'triangle', 0.07);
    }

    playReveal() {
      this.tone(520, 780, 0.22, 'sine', 0.08);
    }

    playSeal() {
      this.tone(440, 660, 0.2, 'triangle', 0.09);
      setTimeout(() => this.tone(660, 880, 0.22, 'sine', 0.07), 90);
    }

    playUnlock() {
      this.tone(392, 523.25, 0.22, 'triangle', 0.09);
      setTimeout(() => this.tone(523.25, 659.25, 0.25, 'sine', 0.09), 110);
      setTimeout(() => this.tone(659.25, 783.99, 0.35, 'sine', 0.09), 220);
    }

    playHit() {
      this.tone(180, 90, 0.22, 'sawtooth', 0.08);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f, 0.28, 'sine', 0.08), idx * 120);
      });
    }
  }

  global.ChronicleAudio = SoundEffects;
})(typeof window !== 'undefined' ? window : globalThis);
