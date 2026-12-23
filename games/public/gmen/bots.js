// ひとりで練習するときの相手。人間と同じ入力だけで動く。
import { ACT_TIME, DOORS, DURATION, ITEMS, SPOTS, canSee, heading, inStock, route, sales } from './core.js';

const chance = (p) => Math.random() < p;
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const LOUD = ITEMS.map((i) => i.act).filter(Boolean);
const IDLE = { dx: 0, dz: 0 };

class Walker {
  constructor(me) { this.me = me; this.path = []; }

  go(to) { this.to = to; this.path = route(this.me, to, Math.random).slice(1); this.tired = 0; }

  /** 道順に沿って進む入力。着いたら null。 */
  walk(dt, run = false) {
    const { me } = this;
    while (this.path.length && Math.hypot(this.path[0].x - me.x, this.path[0].z - me.z) < (this.path.length > 1 ? 0.22 : 0.12)) this.path.shift();
    if (!this.path.length) return null;
    const dx = this.path[0].x - me.x, dz = this.path[0].z - me.z, d = Math.hypot(dx, dz);
    this.tired += dt;
    if (this.tired > 40) this.go(this.to);           // 引っかかったら道を探し直す
    return { dx: dx / d, dz: dz / d, run };
  }
}

export class ThiefBot extends Walker {
  constructor(me) { super(me); this.wait = between(1, 5); this.want = 1 + Math.floor(Math.random() * 3); }

  think(t, dt) {
    const { me } = this;
    if (me.out) { this.path = []; this.plan = ''; this.wait = between(0.2, 1); this.want = 1 + Math.floor(Math.random() * 3); return IDLE; }
    const warn = me.pocket.warning(t);
    if (warn && warn.next !== this.warned) { this.warned = warn.next; this.careful = chance(0.62); }
    if (warn && this.careful && warn.next - t < 0.6) return { ...IDLE, hold: true };

    if (me.act === 'steal') return { ...IDLE, action: true };
    if (this.wait > 0) { this.wait -= dt; return IDLE; }
    const step = this.walk(dt, t > DURATION - 16 && me.pocket.items.length > 0);
    if (step) return step;

    if (this.plan === 'steal') {
      this.plan = ''; this.wait = between(0.3, 1.2);
      if (!me.pocket.full && inStock(this.spot, t, me.world.takes)) return { ...IDLE, face: SPOTS[this.spot].stand.h, action: true };
    } else if (this.plan === 'browse') {
      this.plan = ''; this.wait = ACT_TIME.grab + between(0.3, 1.5);
      return { ...IDLE, face: this.to.h, action: me.pocket.full || !this.risky(t) };
    }
    const enough = me.pocket.items.length >= this.want || (t > DURATION - 25 && me.pocket.items.length > 0);
    if (enough) { this.go(pick(DOORS)); this.plan = 'leave'; return IDLE; }
    const list = SPOTS.map((_, i) => i).filter((i) => inStock(i, t, me.world.takes));
    this.spot = pick(list) ?? 0;
    this.plan = chance(0.6) ? 'steal' : 'browse';
    this.go(SPOTS[this.spot].stand);
    this.wait = between(0.2, 1);
    return IDLE;
  }

  /** そこで手を伸ばすと盗んでしまうか（買うフリだけしたいとき）。 */
  risky(t) { return inStock(this.spot, t, this.me.world.takes); }
}

export class GmenBot extends Walker {
  constructor(me) { super(me); this.wait = between(0, 2); this.doubt = new Map(); this.events = sales(me.world.seed); this.judged = new Set(); this.noises = new Set(); }

  think(t, dt) {
    const { me } = this;
    if (me.out || me.stuck) { this.chase = null; this.path = []; return IDLE; }
    const people = me.world.everyone(t);
    this.watch(people, t, dt);

    if (this.chase) {
      const who = people.find((p) => p.key === this.chase);
      const d = who ? Math.hypot(who.x - me.x, who.z - me.z) : 99;
      if (!who || who.out || t > this.giveUp) { this.chase = null; this.path = []; }
      else {
        const face = heading(who.x - me.x, who.z - me.z);
        if (d < 1.9 && canSee(me, who)) { this.chase = null; this.doubt.delete(who.key); this.path = []; return { ...IDLE, face, call: true }; }
        if (!this.path.length || t > this.replan) { this.go(who); this.replan = t + 0.8; }
        return this.walk(dt, d > 3) ?? { dx: Math.sin(face), dz: Math.cos(face), run: d > 3 };
      }
    }
    // 物音が聞こえたら、棚の向こうでも見に行く
    const noise = people.find((p) => p.key[0] === 'p' && p !== me && !p.out && LOUD.includes(p.act) && Math.hypot(p.x - me.x, p.z - me.z) < 12 && !this.noises.has(p.since));
    if (noise) { this.noises.add(noise.since); this.go({ x: noise.x, z: noise.z, h: noise.h }); this.wait = 0; }
    if (this.wait > 0) { this.wait -= dt; return IDLE; }
    const step = this.walk(dt);
    if (step) return step;
    this.wait = between(0.8, 3);
    const { h } = this.to ?? me;
    this.go(pick(SPOTS).stand);
    return { ...IDLE, face: h, action: chance(0.5) };
  }

  /** 見えている範囲の怪しい動きを覚える。 */
  watch(people, t, dt) {
    const { me } = this, sale = this.events.some((e) => t > e.t - 1 && t < e.until + 2);
    for (const p of people) {
      if (p === me || p.out) continue;
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz);
      let more = -0.03;
      if (d < 9 && (d < 1.5 || Math.cos(heading(dx, dz) - me.h) > 0.2) && canSee(me, p)) {
        if (p.act === 'steal') more = 1.1;
        else if (LOUD.includes(p.act)) more = 1.1;
        else if (p.m === 2 && !sale) more = 0.3;
        else if (d < 5 && p.coat.some((i) => ['bread', 'tuna', 'melon'].includes(ITEMS[i].id))) more = 0.45;
        else if (p.act === 'belly') {
          more = 0.1;
          const id = `${p.key}:${p.since}`;                        // 具合の悪い客を、たまに疑いすぎる
          if (!this.judged.has(id)) { this.judged.add(id); if (chance(0.2)) more = 99; }
        }
      }
      const doubt = Math.max(0, Math.min(1.2, (this.doubt.get(p.key) ?? 0) + more * (more > 9 ? 1 : dt)));
      this.doubt.set(p.key, doubt);
      if (doubt >= 1 && !this.chase) { this.chase = p.key; this.giveUp = t + 12; this.replan = 0; }
    }
  }
}
