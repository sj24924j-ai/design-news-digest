// 音はすべてその場で合成する（音声ファイルなし）。
let audio, out, on = true, tune;

export const enable = (value) => { on = value; if (out) out.gain.value = on ? 1 : 0; };

/** ブラウザの制限で、最初のタップの中で呼ぶ必要がある。 */
export function unlock() {
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      out = audio.createGain();
      out.gain.value = on ? 1 : 0;
      out.connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* 音なしで続行 */ }
}

function tone(from, to, length, volume, { type = 'sine', after = 0, pan = 0 } = {}) {
  if (!audio || volume < 0.002) return;
  const at = audio.currentTime + after, wave = audio.createOscillator(), gain = audio.createGain(), side = audio.createStereoPanner?.();
  wave.type = type;
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  wave.connect(gain);
  if (side) { side.pan.value = Math.max(-1, Math.min(1, pan)); gain.connect(side).connect(out); } else gain.connect(out);
  wave.start(at); wave.stop(at + length);
}

/** 人の動きの音。v: 近さによる音量、pan: 左右。 */
export const ACTS = {
  ring: (v, pan) => { for (let i = 0; i < 26; i++) tone(i % 2 ? 1980 : 1560, i % 2 ? 1980 : 1560, 0.08, 0.16 * v, { type: 'square', after: i * 0.09, pan }); },
  doll: (v, pan) => { for (let i = 0; i < 12; i++) tone(620 + Math.random() * 520, 420 + Math.random() * 500, 0.12, 0.2 * v, { type: 'sawtooth', after: i * 0.14, pan }); },
  crab: (v, pan) => { for (let i = 0; i < 20; i++) tone(2600 + Math.random() * 900, 900, 0.03, 0.2 * v, { type: 'square', after: i * 0.09 + Math.random() * 0.04, pan }); },
  phone: (v, pan) => { for (let i = 0; i < 12; i++) tone(i % 2 ? 1100 : 880, i % 2 ? 1100 : 880, 0.07, 0.09 * v, { type: 'triangle', after: (i % 6) * 0.08 + Math.floor(i / 6) * 1.2, pan }); },
  sneeze: (v, pan) => { tone(500, 700, 0.3, 0.09 * v, { type: 'triangle', after: 0.35, pan }); tone(900, 160, 0.22, 0.2 * v, { type: 'sawtooth', after: 0.7, pan }); },
  bow: (v, pan) => { for (let i = 0; i < 4; i++) tone(320 - i * 30, 180, 0.35, 0.16 * v, { type: 'triangle', after: i * 0.5, pan }); },
  shout: (v, pan) => { tone(420, 760, 0.16, 0.2 * v, { type: 'square', pan }); tone(760, 520, 0.24, 0.2 * v, { type: 'square', after: 0.17, pan }); },
  caught: (v, pan) => { tone(500, 90, 0.8, 0.2 * v, { type: 'triangle', pan }); },
};

export const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 0.07, { after: i * 0.18 }));
export const take = () => { tone(300, 720, 0.12, 0.14); tone(900, 1200, 0.1, 0.1, { after: 0.1 }); };
export const cash = () => [1320, 1760, 2110, 2640].forEach((f, i) => tone(f, f, 0.22, 0.12, { after: i * 0.07, type: 'triangle' }));
export const bad = () => { tone(220, 200, 0.25, 0.2, { type: 'square' }); tone(170, 150, 0.5, 0.2, { type: 'square', after: 0.22 }); };
export const warn = () => { tone(880, 880, 0.07, 0.16, { type: 'square' }); tone(880, 880, 0.07, 0.16, { type: 'square', after: 0.12 }); };
export const tick = () => tone(660, 660, 0.08, 0.13, { type: 'square' });
export const click = () => tone(1500, 900, 0.04, 0.08, { type: 'square' });

// 店内のBGM（自作の8小節）。0 は休み、数字は半音
const LEAD = [7, 0, 12, 11, 12, 0, 9, 0, 7, 0, 9, 7, 5, 0, 4, 0, 5, 0, 9, 7, 9, 0, 12, 0, 11, 0, 9, 7, 14, 0, 0, 0, 7, 0, 12, 11, 12, 0, 16, 0, 14, 0, 12, 9, 7, 0, 4, 0, 5, 7, 9, 0, 11, 0, 14, 0, 12, 0, 7, 0, 12, 0, 0, 0];
const BASS = [0, 0, 5, 7, 0, 9, 5, 0];
export function music(play, fast = false) {
  clearInterval(tune);
  if (!play || !audio) return;
  let n = 0;
  tune = setInterval(() => {
    if (document.hidden) return;
    const note = LEAD[n % 64], f = 261.6 * 2 ** (note / 12);
    if (note) tone(f, f, 0.16, 0.022, { type: 'square', pan: 0.2 });
    if (n % 4 === 0) { const b = 130.8 * 2 ** ((BASS[(n >> 3) % 8] + (n % 8 ? 7 : 0)) / 12); tone(b, b, 0.2, 0.04, { type: 'triangle', pan: -0.2 }); }
    n++;
  }, fast ? 112 : 165);
}
