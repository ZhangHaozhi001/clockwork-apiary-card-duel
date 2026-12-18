// Tiny WebAudio synth: card snaps, stings, mends. No audio files.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  deal()  { tone(520, 0.09, 'triangle', 0.06, 340); },
  play()  { tone(660, 0.12, 'triangle', 0.09, 440); tone(990, 0.08, 'sine', 0.05); },
  hit()   { tone(180, 0.18, 'sawtooth', 0.10, 70); },
  wax()   { tone(320, 0.16, 'sine', 0.08, 480); },
  mend()  { tone(523, 0.22, 'sine', 0.07); setTimeout(() => tone(784, 0.26, 'sine', 0.07), 90); },
  chain() { [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.08), i * 70)); },
  turn()  { tone(392, 0.14, 'triangle', 0.07, 294); },
  win()   { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.10), i * 130)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, 'sine', 0.10), i * 150)); },
};
