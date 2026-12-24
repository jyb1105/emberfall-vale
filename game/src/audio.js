// Tiny WebAudio synth: every sound is generated, nothing is downloaded.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  coin() { tone(1320, 0.09, 'triangle', 0.06); tone(1760, 0.14, 'triangle', 0.05, 0.06); },
  step() { tone(140 + Math.random() * 40, 0.05, 'sine', 0.018, 0, 90); },
  hoof() { tone(220, 0.05, 'square', 0.014, 0, 150); tone(190, 0.05, 'square', 0.012, 0.09, 130); },
  lantern() { tone(880, 0.25, 'sine', 0.07, 0, 1174); },
  herb() { tone(1046, 0.16, 'triangle', 0.06); tone(1568, 0.2, 'triangle', 0.045, 0.08); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, i * 0.11)); },
  talk() { tone(660, 0.08, 'sine', 0.04); },
  mount() { tone(392, 0.14, 'triangle', 0.06); tone(587, 0.18, 'triangle', 0.05, 0.1); },
  bird() {
    const base = 2200 + Math.random() * 900;
    tone(base, 0.09, 'sine', 0.016, 0, base * 1.25);
    tone(base * 1.1, 0.08, 'sine', 0.013, 0.13, base * 0.9);
  },
  rainTick() { tone(3000 + Math.random() * 2000, 0.03, 'sine', 0.004); },
};
