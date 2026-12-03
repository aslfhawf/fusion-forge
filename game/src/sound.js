// Tiny WebAudio synth: every sound is generated from oscillators, no audio files.
// The context is created or resumed on the first pointer/key gesture.
let audio = null;
let muted = false;

export function ensureAudio() {
  if (audio === null) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audio = new AudioCtx();
  }
  if (audio.state === 'suspended') audio.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function note(frequency, duration, { type = 'triangle', volume = 0.06, delay = 0, glideTo = 0 } = {}) {
  if (audio === null || muted) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (glideTo > 0) osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function playClick() {
  note(480 + Math.random() * 140, 0.06, { type: 'square', volume: 0.022 });
}

export function playCorrect() {
  note(659.25, 0.14, { volume: 0.06 });
  note(987.77, 0.3, { volume: 0.055, delay: 0.09 });
}

export function playWrong() {
  note(150, 0.3, { type: 'sawtooth', volume: 0.05, glideTo: 70 });
  note(90, 0.24, { type: 'square', volume: 0.022, delay: 0.04 });
}

export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
    note(frequency, 0.3, { volume: 0.05, delay: index * 0.13 });
  });
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency) => {
    note(frequency, 0.9, { volume: 0.02, delay: 0.58 });
  });
}
