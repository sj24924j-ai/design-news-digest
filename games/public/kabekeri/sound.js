// 効果音とおはやしは、すべてその場で合成する（音声ファイルなし）。
let audio, out, noise, on = true;

export function enable(value) {
  on = value;
  if (out) out.gain.value = on ? 1 : 0;
}

/** ブラウザの制限で、最初のタップの中で呼ぶ必要がある。 */
export function unlock() {
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      out = audio.createGain();
      out.gain.value = on ? 1 : 0;
      out.connect(audio.createDynamicsCompressor()).connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* 音なしで続行 */ }
}

function tone(from, to, length, volume, type = 'sine', at = audio?.currentTime) {
  if (!on || !audio) return;
  const [wave, gain] = [audio.createOscillator(), audio.createGain()];
  wave.type = type;
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  wave.connect(gain).connect(out);
  wave.start(at);
  wave.stop(at + length);
}
function hiss(pitch, length, volume, at = audio?.currentTime) {
  if (!on || !audio) return;
  const [source, filter, gain] = [audio.createBufferSource(), audio.createBiquadFilter(), audio.createGain()];
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
  source.stop(at + length);
}

const SCALE = [0, 2, 4, 7, 9];     // ヨナ抜き音階
const note = (i) => 330 * 2 ** (Math.floor(i / 5) + SCALE[i % 5] / 12);

export const button = () => { unlock(); tone(660, 660, 0.1, 0.12, 'triangle'); };
/** ジャストが続くほど、音が1つずつ高くなる。 */
export function kick(combo) {
  hiss(900, 0.07, 0.35);
  if (!combo) return tone(220, 330, 0.09, 0.14, 'triangle');
  const f = note(Math.min(combo - 1, 14));
  tone(f, f, 0.28, 0.2, 'triangle');
  tone(f * 2, f * 2, 0.12, 0.06, 'square');
}
export const touch = () => hiss(400, 0.05, 0.2);
export const tray = () => { tone(990, 990, 0.07, 0.1, 'square'); tone(1320, 1320, 0.16, 0.1, 'square', audio?.currentTime + 0.06); };
export const spice = () => [0, 2, 4, 5, 7].forEach((n, i) => tone(note(n), note(n), 0.16, 0.14, 'triangle', audio?.currentTime + i * 0.05));
export const rocket = () => { tone(140, 1200, 1, 0.12, 'sawtooth'); hiss(700, 0.45, 0.3); };
export const spare = () => [5, 7].forEach((n, i) => tone(note(n), note(n), 0.2, 0.12, 'square', audio?.currentTime + 0.08 + i * 0.09));
export const goal = () => [0, 2, 3, 5, 5, 7].forEach((n, i) => tone(note(n), note(n), 0.3, 0.16, 'triangle', audio?.currentTime + [0, 0.1, 0.2, 0.3, 0.5, 0.6][i]));
export const spring = () => tone(220, 880, 0.25, 0.2, 'triangle');
export const stomp = () => { tone(500, 160, 0.14, 0.2, 'square'); hiss(1800, 0.1, 0.2); };
export const hurt = () => { tone(420, 90, 0.3, 0.2, 'sawtooth'); hiss(1200, 0.25, 0.3); };
export const over = () => { hurt(); [4, 2, 1, 0].forEach((n, i) => tone(note(n) / 2, note(n) / 2, 0.22, 0.16, 'triangle', audio?.currentTime + 0.3 + i * 0.16)); };

// ---- おはやし出前 ----
// 伴奏は少し先まで予約し、メロディーは蹴ったときに鳴らす。anchor は、曲の0秒にあたる audio の時刻
let anchor = null, step = 0;
const running = () => !!audio && audio.state === 'running';
export const thud = () => { tone(130, 70, 0.14, 0.2, 'triangle'); hiss(300, 0.1, 0.2); };
/** 曲を time 秒の所から鳴らす準備をする。 */
export function cueSong(song, time) {
  anchor = running() ? audio.currentTime + 0.05 - time : null;
  step = Math.ceil(time / song.unit - 1e-6);
}
/** 毎フレーム呼ぶ。伴奏を予約し、耳に届いている音に合わせた曲の時刻を返す（音が使えなければ time のまま）。 */
export function playSong(song, time) {
  if (!running()) { anchor = null; return time; }
  if (anchor === null) cueSong(song, time);
  const total = song.melody.length;
  while (anchor + step * song.unit < audio.currentTime + 0.12) {
    const at = Math.max(audio.currentTime, anchor + step * song.unit);
    if (step < 0) {
      if (step % song.beat === 0) { hiss(2600, 0.05, 0.3, at); tone(880, 880, 0.05, 0.08, 'square', at); }
    } else if (step < total) {
      const i = step % song.bar;
      const { drum, clap, rim, bass, chop } = song.groove;
      const base = song.root / 4 * 2 ** (song.bass[Math.floor(step / song.bar)] / 12);
      if (bass[i] === 'x') tone(base, base, Math.min(0.3, song.unit * 1.4), 0.2, 'triangle', at);
      if (chop[i] === 'x') for (const k of [2, 3]) tone(base * k, base * k, 0.14, 0.035, 'square', at);
      if (drum[i] === 'x') tone(i ? 120 : 150, i ? 70 : 50, 0.16, i ? 0.16 : 0.26, 'sine', at);
      if (clap[i] === 'x') hiss(1500, 0.11, 0.17, at);
      if (rim[i] === 'x') hiss(4200, 0.03, 0.05, at);
    } else if (step === total) {
      for (const k of [1, 2, 3, 4]) tone(song.root / 2 * k, song.root / 2 * k, 1.2, 0.1, 'triangle', at);
      tone(150, 45, 0.5, 0.3, 'sine', at);
    }
    step++;
  }
  return audio.currentTime - anchor - Math.min(0.3, audio.outputLatency || 0);
}
/** メロディーの1音。早めに蹴っても、鳴るのは拍ちょうど。 */
export function sing(frequency, time, length, best, voice) {
  if (!running()) return;
  const at = anchor === null ? audio.currentTime : Math.max(audio.currentTime, anchor + time);
  // 角のある音色ほど大きく聞こえるので、そのぶん絞る
  tone(frequency, frequency, Math.min(0.7, length * 1.1), { sine: 0.3, triangle: 0.24, square: 0.1, sawtooth: 0.11 }[voice], voice, at);
  tone(frequency * 2, frequency * 2, 0.16, 0.06, 'square', at);
  if (best) tone(frequency * 4, frequency * 4, 0.1, 0.03, 'sine', at);
  hiss(1800, 0.03, 0.18, at);
}

// おはやし。1小節16拍。太鼓と鉦だけで、蹴った音がメロディーになる
const DRUM = 'x..x..x.x..xx.x.', RIM = '..x...x...x...xx';
let beat = 0, next = 0;
export function startMusic() { beat = 0; next = 0; }
/** 毎フレーム呼ぶ。floor が上がるほど少しずつ速くなる。 */
export function playMusic(floor) {
  if (!audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  if (next < now) next = now + 0.02;
  while (next < now + 0.12) {
    const i = beat++ % 16;
    if (DRUM[i] === 'x') tone(i % 8 ? 120 : 150, i % 8 ? 70 : 50, 0.16, i % 8 ? 0.16 : 0.26, 'sine', next);
    if (RIM[i] === 'x') hiss(4200, 0.03, 0.06, next);
    next += 60 / (128 + Math.min(floor, 120) * 0.35) / 4;
  }
}
