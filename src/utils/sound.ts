// Minimal key click sound via WebAudio (no assets)
let audioContext: AudioContext | null = null;

const ensureContext = (): AudioContext | null => {
  if (audioContext) return audioContext;
  try {
    audioContext = new AudioContext();
  } catch {
    audioContext = null;
  }
  return audioContext;
};

export const playKeyClick = (volume = 0.03, durationMs = 15) => {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 600 + Math.random() * 200; // slight variation
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch {}
};

export const playEnter = (volume = 0.05, durationMs = 60) => {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 240;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch {}
};
