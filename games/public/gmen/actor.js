// 1試合の世界と、その中で動く人（画面にも通信にも触れない）。
// 人間も練習用の相手も、同じ「入力」を渡して同じルールで動く。
import {
  APOLOGY, CAUGHT_OUT, Coat, DETAIN, DISGUISE, DOORS, DURATION, ITEMS, REENTRY, RUN, SPOTS, STEAL_TIME, WALK,
  doorAt, heading, inStaffRoom, inStock, makeCrowd, nearShelf, resolve, shopperAt, spotNear, target,
} from './core.js';

const STARTS = [{ x: -2, z: -4 }, { x: 6.2, z: 3 }, { x: -6.2, z: 2.5 }, { x: 2, z: 3 }, { x: 6.2, z: -4 }, { x: -6.2, z: -4 }, { x: 2, z: -4 }, { x: -2, z: 3 }];
const newLook = () => Math.floor(Math.random() * 1e6);

export class World {
  /** roster: [{ name, gmen }] */
  constructor(seed, roster) {
    this.seed = seed;
    this.crowd = makeCrowd(seed);
    this.players = roster.map(({ name, gmen }, i) => new Actor(this, i, name, gmen));
  }

  get takes() { return this.players.flatMap((p) => p.takes); }

  /** 一般客ごとの、声をかけられた時刻。 */
  stops() {
    const stops = {};
    for (const p of this.players) for (const c of p.calls) if (c.who[0] === 'n') (stops[c.who] ??= []).push(c.t);
    for (const list of Object.values(stops)) list.sort((a, b) => a - b);
    return stops;
  }

  shoppers(t) {
    const stops = this.stops();
    return this.crowd.map((legs, i) => ({ key: `n${i}`, ...shopperAt(legs, t, stops[`n${i}`]) }));
  }

  everyone(t) { return [...this.shoppers(t), ...this.players]; }
}

export class Actor {
  constructor(world, i, name, gmen) {
    Object.assign(this, {
      world, i, name, gmen, key: `p${i}`, look: newLook(), m: 0, act: '', since: 0, out: false,
      takes: [], bank: 0, wronged: 0, seized: [], calls: [],
    });
    this.pocket = new Coat();
    this.coat = [];
    this.until = 0;                // 今の動作が終わる時刻
    this.stuck = false;            // その間は動けない
    this.armed = true;             // ボタンを一度離すまで、次の動作を始めない
    this.backAt = 0;
    this.heard = new Set();        // もう応えた声かけ
    this.news = [];                // 画面に知らせる出来事
    // 出入口から離れた通路に、ばらけて立つ
    const { x, z } = STARTS[(i * 3 + world.seed) % STARTS.length];
    Object.assign(this, { x, z, h: heading(-x, -z) });
  }

  begin(act, t, length, stuck) {
    Object.assign(this, { act, since: t, until: t + length, stuck });
  }

  leave(t, wait, door) {
    Object.assign(this, { out: true, backAt: t + wait, door, act: '', until: 0, stuck: false, m: 0 });
  }

  /**
   * input: { dx, dz: 進む向き（長さ1まで）, face: 向き（なければ進む向き）, run, hold: 押さえる, action: 盗む/買うフリを押している, call: 声をかける }
   */
  step(t, dt, input) {
    this.m = 0;
    if (!input.action) this.armed = true;
    this.answer(t);
    if (this.out) {
      if (t < this.backAt) return;
      const at = this.door < 0 ? { x: -11.1, z: -8.5 } : DOORS[this.door].in;
      Object.assign(this, { out: false, x: at.x, z: at.z, h: this.door === 0 ? Math.PI : this.door === 1 ? -Math.PI / 2 : 0, look: newLook() });
      this.news.push({ kind: 'back' });
    }
    if (this.act && t >= this.until) {
      const { act } = this;
      Object.assign(this, { act: '', stuck: false });
      if (act === 'caught') return this.leave(t, CAUGHT_OUT - DETAIN, 0);
      if (act === 'steal') this.pickUp(t);
    }
    if (this.stuck) return;
    if (this.act === 'steal' && !input.action) this.act = '';     // 途中で手を離した

    const burst = this.pocket.step(t, input.hold);
    if (burst >= 0) {
      this.begin(ITEMS[burst].act, t, ITEMS[burst].lasts, false);
      this.swerve = Math.random() < 0.5 ? 1 : -1;
      this.news.push({ kind: 'burst', item: burst });
    }
    if (this.act === 'crab') {
      if (Math.random() < dt * 1.5) this.swerve *= -1;
      return this.move(Math.cos(this.h) * this.swerve * 2.1 * dt, -Math.sin(this.h) * this.swerve * 2.1 * dt, t, 0);
    }
    if (input.hold && !this.gmen && this.act !== 'steal') {
      if (this.act !== 'belly') this.begin('belly', t, Infinity, false);
      return;
    }
    if (this.act === 'belly') this.act = '';
    const push = Math.min(1, Math.hypot(input.dx, input.dz));
    if (this.act === 'grab' && push > 0.3) this.act = '';           // フリは歩けばやめられる
    if (this.act === 'steal' || this.act === 'grab') return;

    if (input.face !== undefined) this.h = input.face;
    if (input.call && this.gmen) return this.accuse(t);
    if (input.action && !this.act && this.armed) {
      this.armed = false;
      const spot = this.gmen ? -1 : spotNear(this.x, this.z, this.h, t, this.world.takes);
      if (spot >= 0 && !this.pocket.full) {
        this.spot = spot;
        this.h = heading(SPOTS[spot].x - this.x, SPOTS[spot].z - this.z);
        return this.begin('steal', t, STEAL_TIME, false);
      }
      if (nearShelf(this.x, this.z)) return this.begin('grab', t, 1.3, false);
    }
    if (push < 0.15) return;
    const speed = (input.run ? RUN : WALK) * this.pocket.speed;
    const k = (speed * dt) / Math.hypot(input.dx, input.dz);
    if (input.face === undefined) this.h = heading(input.dx, input.dz);
    this.move(input.dx * k, input.dz * k, t, input.run ? 2 : 1);
  }

  move(dx, dz, t, m) {
    const p = resolve(this.x + dx, this.z + dz);
    this.m = m;
    this.x = p.x; this.z = p.z;
    const door = doorAt(p.x, p.z);
    if (!this.gmen && door >= 0) {
      const { value, list } = this.pocket;
      if (list.length) this.news.push({ kind: 'escaped', value, count: list.length });
      this.bank += this.pocket.empty();
      this.coat = [];
      this.leave(t, REENTRY, Math.random() < 0.5 ? 0 : 1);
    } else if (this.gmen && inStaffRoom(p.x, p.z)) {
      this.leave(t, DISGUISE, -1);
      this.news.push({ kind: 'disguise' });
    }
  }

  pickUp(t) {
    if (!inStock(this.spot, t, this.world.takes)) return;          // 先に取られた
    const { item } = SPOTS[this.spot];
    this.pocket.add(item, t);
    this.coat = this.pocket.list;
    this.takes.push([this.spot, t]);
    this.news.push({ kind: 'stole', item });
  }

  accuse(t) {
    const who = target(this, this.world.everyone(t).filter((p) => p !== this));
    if (!who) return;
    const ok = who.key[0] === 'p' && !who.gmen && who.coat.length > 0;
    this.calls.push({ who: who.key, t, ok });
    this.news.push({ kind: ok ? 'arrest' : 'mistake', who });
    this.begin(ok ? 'shout' : 'bow', t, ok ? 1.6 : APOLOGY, true);
  }

  /** 自分にかけられた声に応える。盗品を持っているかは本人の画面が決める。 */
  answer(t) {
    for (const g of this.world.players) {
      for (const c of g.calls) {
        const id = `${g.i}:${c.t}`;
        if (c.who !== this.key || this.heard.has(id)) continue;
        this.heard.add(id);
        if (this.out || t - c.t > 3) continue;
        if (c.ok && this.pocket.items.length) {
          const value = this.pocket.empty();
          this.coat = [];
          this.seized.push([g.i, value, t]);
          this.news.push({ kind: 'caught', value });
          this.begin('caught', t, DETAIN, true);
        } else if (!c.ok) {
          if (!this.gmen) this.wronged++;
          this.news.push({ kind: 'wronged' });
          this.begin('angry', t, DETAIN, true);
        }
      }
    }
  }
}

export const ended = (t) => t >= DURATION;
