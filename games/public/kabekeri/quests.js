// 注文帳。1件ごとに路地が決まっていて、何度やっても同じ形。seed は、理不尽な並びにならないものを選んである。
// course.js の形を変えると路地も変わるので、npm test で届けられるか確かめ、遊んでみて seed を選び直す。
//   floor 届け先の階 / par この秒数以内なら星 / extra もう1つの星の条件 / course・rush は路地とつゆの設定
// 星は [届けた, 時間内, extra]。id は記録に使うので変えない。
const EXTRAS = {
  trays: { text: (n) => `せいろ${n}枚を持って届ける`, met: (p, n) => p.trays >= n },
  combo: { text: (n) => `ジャスト${n}回連続`, met: (p, n) => p.topCombo >= n },
  stomps: { text: (n) => `カラスを${n}羽ふむ`, met: (p, n) => p.stomps >= n },
  spices: { text: (n) => `薬味を${n}個とる`, met: (p, n) => p.spices >= n },
  unhurt: { text: () => '身代わりを使わない', met: (p) => p.hits === 0 },
};

export const QUESTS = [
  { id: 'tanaka', name: 'はじめての出前', who: '田中さん', floor: 15, par: 10, extra: ['trays', 4], seed: 11, course: { kinds: ['open', 'ledge', 'sign'] } },
  { id: 'signs', name: '看板通り', who: '質屋のご主人', floor: 25, par: 16, extra: ['combo', 5], seed: 22, course: { kinds: ['sign', 'center', 'ledge'], level: 20 } },
  { id: 'crows', name: 'カラス町', who: '早起きのおばあちゃん', floor: 22, par: 18, extra: ['stomps', 1], seed: 11, course: { kinds: ['crow', 'open', 'ledge', 'sign'], level: 14, scenery: 1 } },
  { id: 'alley', name: 'せまい路地', who: '猫好きの大家さん', floor: 30, par: 17, extra: ['combo', 10], seed: 44, course: { kinds: ['alley', 'center'], level: 80, scenery: 1 } },
  { id: 'spikes', name: 'トゲ屋敷', who: '鳥ぎらいの先生', floor: 26, par: 16, extra: ['unhurt'], seed: 4, course: { kinds: ['spike', 'open'], level: 60, scenery: 2 } },
  { id: 'paint', name: 'ペンキぬりたて', who: '塗装屋さん', floor: 32, par: 20, extra: ['trays', 10], seed: 66, course: { kinds: ['paint', 'open', 'ledge'], level: 50, scenery: 3 } },
  { id: 'spice', name: '薬味横丁', who: '薬味屋の三姉妹', floor: 60, par: 33, extra: ['spices', 5], seed: 7, course: { items: true, level: 30, scenery: 0 } },
  { id: 'steam', name: '湯けむりビル', who: '銭湯の番頭さん', floor: 26, par: 20, extra: ['unhurt'], seed: 5, course: { kinds: ['steam', 'zigzag', 'open'], level: 60, scenery: 2 } },
  { id: 'castle', name: 'つゆの大洪水', who: 'お城の殿様', floor: 45, par: 28, extra: ['combo', 8], seed: 99, rush: 1.6, course: { level: 25, scenery: 4 } },
  { id: 'moon', name: '月まで出前', who: '月のうさぎ', floor: 100, par: 50, extra: ['trays', 20], seed: 110, course: { items: true, level: 60, scenery: 5 } },
].map((q) => ({ ...q, extraText: EXTRAS[q.extra[0]].text(q.extra[1]) }));

/** 届けた結果の星を [届けた, 時間内, extra] で返す。 */
export const starsOf = (quest, player, seconds) =>
  [true, seconds <= quest.par, EXTRAS[quest.extra[0]].met(player, quest.extra[1])];

/** 届けた件数より2件先まで選べる。1件でつまずいても、別の注文に進める。 */
export const isOpen = (index, delivered) => index <= delivered + 1;
