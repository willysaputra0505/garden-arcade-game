// Sprout Siege — all sound, synthesised live with WebAudio. One file,
// one job: short bleeps and chimes, no audio files, no network.
// The context is created on the first player gesture so the browser
// never blocks it.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(520, 0.09, 'sine', 0.16, 0, 760); },
  water() { noiseBurst(0.22, 0.22, 1400); tone(300, 0.12, 'sine', 0.08, 0, 180); },
  refill() { tone(420, 0.08, 'sine', 0.14); tone(640, 0.1, 'sine', 0.14, 0.07); },
  harvest() { tone(660, 0.09, 'triangle', 0.18); tone(880, 0.09, 'triangle', 0.18, 0.07); tone(1320, 0.14, 'triangle', 0.16, 0.14); },
  squash() { tone(220, 0.1, 'square', 0.14, 0, 60); noiseBurst(0.08, 0.12, 900); },
  pestEat() { tone(140, 0.35, 'sawtooth', 0.16, 0, 70); },
  dayEnd() { tone(523, 0.12, 'triangle', 0.16); tone(784, 0.18, 'triangle', 0.16, 0.1); },
  season() { tone(523, 0.1, 'triangle', 0.15); tone(659, 0.1, 'triangle', 0.15, 0.09); tone(784, 0.16, 'triangle', 0.15, 0.18); },
  click() { tone(700, 0.05, 'sine', 0.1); },
  denied() { tone(180, 0.14, 'square', 0.1, 0, 120); },
  gameOver() { tone(392, 0.2, 'triangle', 0.18); tone(330, 0.2, 'triangle', 0.18, 0.18); tone(262, 0.34, 'triangle', 0.18, 0.36); },
  start() { tone(523, 0.1, 'triangle', 0.16); tone(659, 0.1, 'triangle', 0.16, 0.08); tone(784, 0.16, 'triangle', 0.16, 0.16); },
};
