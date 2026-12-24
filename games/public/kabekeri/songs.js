// 「おはやし出前」の曲とルール。音符の間が、そのまま路地の幅と登る高さになる。長さはマス、時間は秒。
// melody は、0〜9 が音の高さ（scale の何番目か）、- は伸ばす。空白で区切った1かたまりが1小節。音の間は最長2拍まで。
// bass は1小節に1つ、和音の根音（root からの半音の数）。
import { COLS, Course } from './course.js';
import { HALF, floorAt } from './core.js';

// 音階（根音からの半音）と、伴奏のノリ。ノリは1小節ぶんで、x の所で鳴る。
const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10], MIYAKO = [0, 1, 5, 7, 8];
const MATSURI = { drum: 'x---x--x', clap: '--------', rim: '-x-xxx-x', bass: 'x--x--x-', chop: '--x---x-' };
const WALTZ = { drum: 'x-----', clap: '------', rim: '--x-x-', bass: 'x-----', chop: '--x-x-' };
const ONDO = { drum: 'x--x-xx--x--', clap: '---x-----x-x', rim: 'x-xx-xx-xx-x', bass: 'x--x--x--x--', chop: '--x--x--x--x' };
const SAMBA = { drum: 'x--xx--x', clap: '--x--x--', rim: 'xxxxxxxx', bass: 'x--x--x-', chop: '-xx-x-x-' };
const ROCK = { drum: 'x--xx---', clap: '--x---x-', rim: 'x-x-x-x-', bass: 'xxxxxxxx', chop: 'x-----x-' };
const EURO = { drum: 'x-x-x-x-', clap: '--x---x-', rim: '-x-x-x-x', bass: '-x-x-x-x', chop: 'x--x--x-' };
const GALOP = { drum: 'x-x-x-x-', clap: '-x-x-x-x', rim: 'xxxxxxxx', bass: 'x-x-x-x-', chop: '-x-x-x-x' };

// bpm は1拍の速さ。beat は1拍が何文字か（なければ2）。voice は蹴ったときの音色。やさしい順に並べる。
export const SONGS = [
  {
    id: 'yuyake', name: '夕やけ帰り道', level: 'やさしい', bpm: 100, root: 294, scale: MAJOR, groove: WALTZ, voice: 'sine', scenery: 1, who: '晩ごはん待ちの一家',
    melody: `3---4- 5---4- 3---2- 1---3- 4---5- 7---5- 6---4- 5---3-
             7-6-5- 6---4- 5-4-3- 4---5- 2---3- 4-5-4- 3---1- 3---3-
             3-3-4- 5---4- 3-3-2- 1---3- 4-4-5- 7-7-5- 6-5-6- 5---5-`,
    bass: [0, -3, 0, 7, 5, 0, 7, 0, 0, 2, -3, 5, 0, 5, 7, 7, 0, -3, 0, 7, 5, 0, 7, 0],
  },
  {
    id: 'demae', name: '出前ばやし', level: 'やさしい', bpm: 112, root: 330, scale: MAJOR, groove: MATSURI, voice: 'triangle', scenery: 0, who: '祭りのみなさん',
    melody: `5-4-3-2- 3---2--- 0-2-3-4- 3---3--- 5-4-3-4- 5---7--- 6-5-4-2- 3---0---
             7---5-6- 7---8--- 7-6-5-4- 5---3--- 4---4-5- 6-5-4-3- 2-3-4-2- 3---5---
             5-453-2- 3-343--- 0-2-3-45 6---5--- 7-675-4- 3-454--- 6-5-4-32 3-0-5---`,
    bass: [0, 0, 5, 0, 0, -3, 7, 0, 0, 0, -3, -3, 5, 5, 7, 0, 0, 0, 5, 7, 0, -3, 7, 0],
  },
  {
    id: 'yukemuri', name: '湯けむり音頭', level: 'ふつう', bpm: 100, beat: 3, root: 294, scale: MAJOR, groove: ONDO, voice: 'triangle', scenery: 2, who: '銭湯の常連さん',
    melody: `5-45-43--3-- 2-34-32----- 3-45-43-21-- 0--0-12----- 5-45-67--7-- 6-76-54----- 3-45-65-43-2 1-20--0-----
             7--7-65--5-- 6--6-54----- 5--5-43-45-- 6-56-76----- 8--8-76-56-- 7--7-65-45-- 4-45-43--2-- 1-23--3-----
             5554-43--3-- 4443-32----- 3-45-67-65-- 6665-56----- 7-78-76-54-- 5-56-54-32-- 3-45-65-43-1 0-00--5-----`,
    bass: [0, -3, 7, 0, 0, 5, 0, 0, 0, 2, -3, 7, 7, -3, 5, 7, 0, -3, 0, 7, -3, 5, 7, 0],
  },
  {
    id: 'karasu', name: 'カラスのサンバ', level: 'ふつう', bpm: 126, root: 330, scale: MAJOR, groove: SAMBA, voice: 'triangle', scenery: 3, who: 'カラスの親分',
    melody: `5--4--3- 2--3--4- 5--4--5- 6---3--- 7--6--5- 4--5--4- 3--2--1- 3---3---
             55-4-55- 4-3-4--- 44-3-44- 3-2-3--- 77-6-77- 6-5-6--- 55-4-5-6 -7-6-5-4
             3--3-4-5 -5-4-3-- 4--4-5-6 -6-5-4-- 7--7-8-7 -6-5-6-- 5-6-5-4- 5---5---`,
    bass: [0, -3, 5, 7, 0, 5, 7, 0, 5, 5, 2, 0, -3, 7, 5, 0, 0, 0, 5, 2, -3, 7, 5, 0],
  },
  {
    id: 'shinobi', name: 'しのび足', level: 'むずかしい', bpm: 138, root: 294, scale: MIYAKO, groove: MATSURI, voice: 'triangle', scenery: 4, who: 'お城の忍者',
    melody: `0-1-2-34 5---4-3- 2-34-3-2 -1--0--- 0-1-2-34 5-6-5-4- 3-432-3- 5---5---
             7-7-6-5- 6---5-4- 3-4-5-6- 5--4--3- 7-7-6-5- 8---7-5- 6-5-4-3- 4---3---
             55-43-23 4-343--- 55-43-45 6---5--- 7-67-5-4 3-45-4-3 2-3-1-23 5---0---`,
    bass: [0, 8, 5, 1, 0, 8, 5, 0, 0, 5, 8, 1, 0, 8, 5, 0, 0, 5, 0, 8, 0, 5, 1, 0],
  },
  {
    id: 'rock', name: '天ぷらロック', level: 'むずかしい', bpm: 152, root: 330, scale: MINOR, groove: ROCK, voice: 'sawtooth', scenery: 2, who: '徹夜のバンドマン',
    melody: `0-01-0-3 -2-1-0-- 0-01-0-3 4-3-1--- 0-01-0-3 -2-1-0-- 5-4-3-1- 2---3---
             5-5-6-5- 4---3--- 3-3-4-3- 1---2--- 5-5-6-7- 8---7-6- 7-6-5-4- 3---3-3-
             55-5-4-5 -6-5-4-3 44-4-3-4 -5-4-3-1 33-3-1-3 -4-3-2-1 2-234-5- 7---8---
             0-01-0-3 -2-1-0-- 0-01-0-5 -4-3-1-- 5-56-5-8 -7-6-5-- 6-5-4-3- 0-0-0---`,
    bass: [0, 0, 0, 3, 0, 0, 3, 5, -4, -2, 3, 3, -4, 0, 5, 7, 0, 0, -2, -2, 3, 3, 5, 7, 0, 0, 0, 3, 0, 0, 3, 0],
  },
  {
    id: 'ebiten', name: 'えび天ユーロ', level: 'むずかしい', bpm: 160, root: 294, scale: MINOR, groove: EURO, voice: 'square', scenery: 5, who: '宇宙のおどり子',
    melody: `5-5-4-5- 4-4-3-4- 5-5-6-5- 3---1--- 5-5-6-7- 7-6-4-6- 8---7-6- 5---5---
             1-12-3-1 -3-4-3-- 2-23-4-2 -4-5-4-- 3-34-5-3 -5-6-5-- 6-5-4-5- 4-4-4-4-
             55-55-45 44-44-34 55-55-65 6-5-3--- 55-56-7- 7-67-6-4 8-78-7-6 -5---5--
             55-55-45 44-44-34 55-55-65 6-5-3-1- 55-56-7- 7-67-67- 8-8-8-7- 5---5---`,
    bass: [-4, -2, 0, 0, -4, -2, 0, 0, 3, 3, -2, -2, 0, 0, -4, -2, -4, -2, 0, 0, -4, -2, 0, 0, -4, -2, 0, 0, -4, -2, 0, 0],
  },
  {
    id: 'express', name: '超特急そば', level: 'おに', bpm: 184, root: 294, scale: MAJOR, groove: GALOP, voice: 'square', scenery: 0, who: '運動会の応援団',
    melody: `5-535-53 5-6-7--- 6-636-63 6-7-5--- 5-535-53 5-6-7-8- 8-7-6-4- 5-5-5---
             4-454-45 4-5-6--- 3-353-35 3-4-5--- 6-676-67 6-5-4--- 3-4-5-6- 8-7-6---
             7777-6-5 6666-5-4 5555-4-3 4-5-6--- 7777-8-7 6666-7-6 5-565-43 3-4-5---
             5-535-53 5-6-7--- 6-636-63 6-7-5--- 8-878-76 5-654-5- 6-6-7-6- 5-5-5---`,
    bass: [0, 0, 7, 0, 0, 0, 7, 0, 5, 5, 0, 0, 2, 2, 7, 7, 0, 2, -3, 5, 0, 7, 5, 0, 0, 0, 7, 0, 0, 5, 7, 0],
  },
].map((s) => {
  const beat = s.beat ?? 2;
  return { ...s, beat, melody: s.melody.replace(/\s/g, ''), unit: 60 / s.bpm / beat, bar: s.groove.drum.length };
});

/** 次の音までの拍の数 → [路地の幅, 登る高さ]。 */
function shapeOf(beats) {
  if (beats < 0.6) return [2, 2];
  if (beats < 0.9) return [3, 3];
  if (beats < 1.2) return [4, 3];
  return beats < 1.7 ? [5, 4] : [5, 5];
}
const PERFECT = 0.05, GOOD = 0.11, EARLY = 0.18;   // 拍からのずれ。GOOD〜EARLY だけ早いと「不可」
const LIFE = 10;                   // つゆとの間（マス）。不可で縮み、うまく蹴ると戻る
const LOSS = 1.7, GAIN = { 極: 0.5, 良: 0.25 };

export const pitchOf = (song, i) => song.root * 2 ** (Math.floor(i / song.scale.length) + song.scale[i % song.scale.length] / 12);

/** 曲を、蹴る場所の列にする。[{ time, gap, pitch, x, y, side, edge }] と路地の行を返す。 */
export function chart(song) {
  const at = [...song.melody].flatMap((c, i) => (c === '-' ? [] : [i]));
  const notes = at.map((i, n) => ({ time: i * song.unit, gap: (at[n + 1] ?? i + 2 * song.beat) - i, pitch: +song.melody[i] }));
  const rows = [];
  const row = (y) => { while (rows.length <= y) rows.push(Array(COLS).fill('.')); return rows[y]; };
  Object.assign(notes[0], { x: COLS / 2, y: 0, side: 0, edge: 0 });
  let [left, right] = [0, COLS];
  for (let n = 1; n < notes.length; n++) {
    const from = notes[n - 1];
    const side = n % 2 ? 1 : -1;
    const [narrow, rise] = shapeOf(from.gap / song.beat);
    const y = from.y + rise;
    const width = n === 1 ? COLS : narrow;
    if (side > 0) right = Math.min(COLS, left + width);
    else left = Math.max(0, right - width);
    const edge = side > 0 ? right : left;
    Object.assign(notes[n], { side, edge, y, x: edge - side * HALF });
    for (let r = y - 1; r <= y + 1; r++) {
      for (let c = 0; c < COLS; c++) if (side > 0 ? c >= right : c < left) row(r)[c] = '#';
    }
  }
  const last = notes.at(-1);
  row(last.y + 5);
  return { notes, rows: rows.map((r) => r.join('')), end: { time: last.time + 2 * song.beat * song.unit, x: COLS - 0.8, y: last.y + 5 } };
}

/** 1回の演奏。描画には Player と同じ形で見える。 */
export class SongRun {
  constructor(song) {
    const { notes, rows, end } = chart(song);
    Object.assign(this, { song, notes, end });
    this.course = new Course(0, { chunks: [{ from: 1, rows: ['.'.repeat(COLS)] }], scenery: song.scenery });
    this.course.rows = rows;
    this.results = notes.map(() => '');   // '' | 極 | 良 | 不可
    this.left = notes.map(() => Infinity);   // その場所を飛び立つ時刻
    this.next = 0;                 // まだたたいていない、最初の音符
    this.leg = -1;                 // いまどの音符から飛んでいるか
    this.gap = LIFE;
    this.time = -song.bar * song.unit;   // 曲の前に、1小節ぶんの合図
    Object.assign(this, {
      t: 0, x: COLS / 2, y: 0, vx: 0, vy: 0, mode: 'ground', side: -1, face: 1, combo: 0, topCombo: 0, trays: 0, safe: 0, best: 0,
      started: false, alive: true, arrived: false, cause: '', tsuyu: -LIFE, powers: {}, taken: new Set(),
    });
  }

  get floor() { return floorAt(this.best); }
  count(word) { return this.results.filter((r) => r === word).length; }
  /** 出来ばえ（0〜100）。 */
  get score() { return Math.floor((this.count('極') + this.count('良') * 0.6) / this.notes.length * 100); }

  /** time に押した。 */
  tap(time) {
    const note = this.notes[this.next];
    if (!note || !this.alive || time < note.time - EARLY) return {};
    const off = Math.abs(time - note.time);
    return this.judge(off <= PERFECT ? '極' : off <= GOOD ? '良' : '不可', time);
  }

  judge(word, time) {
    const note = this.notes[this.next];
    this.results[this.next] = word;
    this.left[this.next] = Math.max(note.time, time);
    this.next++;
    const hit = word !== '不可';
    this.combo = hit ? this.combo + 1 : 0;
    this.topCombo = Math.max(this.topCombo, this.combo);
    if (hit) this.trays = Math.min(30, Math.floor(this.combo / 3));
    this.gap = Math.min(LIFE, this.gap + (hit ? GAIN[word] : -LOSS));
    return { judge: { word, note, x: note.x, y: note.y }, spill: hit ? 0 : this.trays };
  }

  /** time まで進める。 */
  advance(time) {
    const elapsed = Math.max(0, time - this.time);
    this.time = time;
    this.t = Math.max(0, Math.round(time * 120));
    let event = {};
    if (this.next < this.notes.length && time > this.notes[this.next].time + GOOD) event = this.judge('不可', time);
    const was = this.mode;
    this.move(time);
    if (was === 'air' && this.mode === 'wall') event.touch = true;
    while (this.left[this.leg + 1] <= time) {
      this.leg++;
      event.kick = { fromWall: this.leg > 0, just: false };
      this.move(time);
    }
    this.best = Math.max(this.best, this.y);
    this.tsuyu += (this.y - this.gap - this.tsuyu) * Math.min(1, elapsed * 5);
    if (this.gap <= 0) {
      this.alive = false;
      this.cause = event.dead = 'tsuyu';
    } else if (time >= this.end.time) {
      this.arrived = event.goal = true;
    }
    return event;
  }

  /** time の位置。早めにたたいても、壁には拍ちょうどに着く。 */
  move(time) {
    let i = -1;
    while (this.left[i + 1] <= time) i++;
    const from = this.notes[i], to = this.notes[i + 1] ?? this.end;
    if (!from) return Object.assign(this, { x: COLS / 2, y: 0, vx: 0, vy: 0, mode: 'ground', face: 1 });
    const span = to.time - this.left[i];
    const k = Math.min(1, (time - this.left[i]) / span);
    const rise = to.y - from.y, bulge = rise * 0.2;
    this.x = from.x + (to.x - from.x) * k;
    this.y = from.y + rise * k + bulge * 4 * k * (1 - k);
    this.face = -from.side || 1;
    const landed = k >= 1 && to !== this.end;
    this.mode = landed ? 'wall' : 'air';
    this.side = landed ? to.side : this.side;
    this.vx = landed ? 0 : (to.x - from.x) / span;
    this.vy = landed ? 0 : (rise + bulge * 4 * (1 - 2 * k)) / span;
  }
}

/** 星は [届けた, 90点以上, 不可なし]。 */
export const songStars = (run) => [true, run.score >= 90, run.count('不可') === 0];
export const SONG_GOALS = ['最後まで登る', '出来ばえ90点以上', '「不可」を出さない'];
