/**
 * Procedural Web Audio synthesizer for typewriter clacks, paper tear, and zipper ticks.
 * Lazily initializes AudioContext only when sound is enabled by user interaction.
 */
export function createAudioEngine() {
  let audioCtx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let enabled = false;
  let volume = 0.35;

  try {
    const saved = Number(window.localStorage.getItem('technovation:volume'));
    if (Number.isFinite(saved)) volume = Math.min(1, Math.max(0, saved / 100));
  } catch {
    // Storage can be unavailable in privacy modes.
  }

  function ensureContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audioCtx = new Ctx();
      const sampleRate = audioCtx.sampleRate;
      const len = Math.floor(sampleRate * 0.045);
      noiseBuffer = audioCtx.createBuffer(1, len, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }

  function isReady() {
    return enabled && audioCtx && audioCtx.state === 'running';
  }

  return {
    isEnabled: () => enabled,
    setVolume(next) {
      volume = Math.min(1, Math.max(0, Number(next) || 0));
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.015);
      }
    },
    setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) ensureContext();
      return enabled;
    },
    wake() {
      if (enabled) ensureContext();
    },
    playClack(isReturn = false) {
      if (!isReady()) return;
      const now = audioCtx.currentTime;

      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isReturn ? 1250 : 1850 + Math.random() * 550, now);
      filter.Q.setValueAtTime(1.8, now);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      noise.start(now);

      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isReturn ? 210 : 150 + Math.random() * 35, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.035);
      oscGain.gain.setValueAtTime(0.15, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(oscGain);
      oscGain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.04);

      if (isReturn) {
        const bell = audioCtx.createOscillator();
        const bellGain = audioCtx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(2240, now);
        bellGain.gain.setValueAtTime(0.06, now);
        bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
        bell.connect(bellGain);
        bellGain.connect(masterGain);
        bell.start(now);
        bell.stop(now + 0.29);
      }
    },
    playPaperRip() {
      if (!isReady()) return;
      const now = audioCtx.currentTime;
      const len = Math.floor(audioCtx.sampleRate * 0.24);
      const ripBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = ripBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        const grain = i % 120 < 40 ? 1.0 : 0.45;
        data[i] = (Math.random() * 2 - 1) * env * grain;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = ripBuf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(950, now + 0.24);
      filter.Q.setValueAtTime(1.1, now);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
    },
    playZipperTick() {
      if (!isReady()) return;
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3000 + Math.random() * 500, now);
      filter.Q.setValueAtTime(3.2, now);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
    },
  };
}
