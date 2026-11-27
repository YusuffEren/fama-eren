// Subtle procedural Web Audio engine for cozy library atmosphere & book interaction feedback
class LibraryAudio {
  constructor() {
    this.ctx = null;
    this.ambientGain = null;
    this.enabled = false;
    this.nodes = [];
    this.currentMood = 'candlelight';
  }

  ensureContext() {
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

  setEnabled(enabled, mood = this.currentMood) {
    this.enabled = enabled;
    this.currentMood = mood;
    if (enabled) {
      this.startAmbience(mood);
    } else {
      this.stopAmbience();
    }
  }

  setMood(mood) {
    this.currentMood = mood;
    if (this.enabled) {
      this.stopAmbience();
      this.startAmbience(mood);
    }
  }

  startAmbience(mood) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopAmbience();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(mood === 'rain' ? 0.08 : 0.045, ctx.currentTime + 1.4);
    master.connect(ctx.destination);
    this.ambientGain = master;

    // Create warm brown/pink noise buffer for fireplace / soft rain / quiet hall air
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
        data[i] *= 2.8;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (mood === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 850;
      filter.Q.value = 0.5;
    } else if (mood === 'morning') {
      filter.type = 'lowpass';
      filter.frequency.value = 260;
    } else {
      // Cozy hearth rumble
      filter.type = 'lowpass';
      filter.frequency.value = 340;
    }

    src.connect(filter);
    filter.connect(master);
    src.start();
    this.nodes.push(src, filter, master);
  }

  stopAmbience() {
    if (this.ambientGain && this.ctx) {
      try {
        this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      } catch {
        // ignore
      }
    }
    const oldNodes = this.nodes;
    this.nodes = [];
    setTimeout(() => {
      for (const n of oldNodes) {
        try {
          if (typeof n.stop === 'function') n.stop();
          n.disconnect();
        } catch {
          // ignore
        }
      }
    }, 300);
  }

  // Soft wooden book slide / page rustle click when selecting or hovering
  playBookTouch(type = 'select') {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'place') {
      // Warm brass chime + wood thud
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.35);
    } else if (type === 'hover') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.045);
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    } else {
      // Select book: tactile warm wood + paper pull
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.11);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }
}

export const libraryAudio = new LibraryAudio();
