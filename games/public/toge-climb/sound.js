// 効果音はすべてその場で合成する（音声ファイルなし）。
let audio, on = true;

export const enable = (value) => { on = value; };

/** ブラウザの制限で、最初のタップの中で呼ぶ必要がある。 */
export function unlock() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* 音なしで続行 */ }
}

function tone(from, to, length, volume, type = 'sine') {
  if (!on || !audio) return;
  const now = audio.currentTime;
  const wave = audio.createOscillator();
  const gain = audio.createGain();
  wave.type = type;
  wave.frequency.setValueAtTime(from, now);
  wave.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  wave.connect(gain).connect(audio.destination);
  wave.start(now);
  wave.stop(now + length);
}

export const bell = () => { unlock(); tone(1174, 1174, 0.25, 0.15); };   // 参考動画のボタン音と同じ高さ
export const jump = () => tone(420, 640, 0.09, 0.12);
export const bounce = () => tone(260, 200, 0.05, 0.1, 'triangle');
export const pick = () => { tone(660, 660, 0.08, 0.14); tone(990, 1320, 0.22, 0.12); };
export const jet = () => tone(180, 1400, 0.9, 0.12, 'sawtooth');
export const warn = () => tone(740, 370, 0.35, 0.16, 'square');
export const crash = () => tone(300, 50, 0.4, 0.2, 'square');
