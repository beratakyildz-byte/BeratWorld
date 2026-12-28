// What sets the best commander apart: it learns the opponent's habits, plans around them and leads fights.
// It knows only what its side has seen and gives the same orders a player can give on the tactical map.
import { UNITS, WEAPONS } from '../config.js';
import { dist, isGun, nearest, popOf, strength, repairPoint } from './tactics.js';
import { canHit, gap, seenBy } from './combat.js';

const LANES = [-150, 0, 150];
export const laneOf = (p) => (p.x < -95 ? 0 : p.x > 100 ? 2 : 1);
const middle = (list) => ({ x: list.reduce((n, u) => n + u.x, 0) / list.length, z: list.reduce((n, u) => n + u.z, 0) / list.length });

export class Strategist {
  constructor(commander) {
    this.c = commander; this.p = commander.d.plan; this.w = commander.w; this.team = commander.team; this.at = this.w.time;
    this.heat = [0, 0, 0]; this.aggression = 0.5; this.pull = new Map(); this.aim = new Map(); this.saved = 0;
  }

  // Habits: which lane the enemy army uses and how much of it operates on our half of the map.
  observe(s) {
    const dt = this.w.time - this.at, k = 1 - Math.exp(-dt / this.p.habit); this.at = this.w.time;
    this.heat = this.heat.map((h) => h * (1 - k)); let ours = 0, all = 0;
    for (const e of s.fresh) {
      if (e.cls === 'air') continue;
      const p = popOf(e), over = dist(e, s.foe.hq) - dist(e, s.me.hq); all += p; if (over > 0) ours += p;
      if (dist(e, s.foe.hq) > 130) this.heat[laneOf(e)] += p * dt * (over > -60 ? 1 : 0.3);
    }
    if (all) this.aggression += (ours / all - this.aggression) * k;
  }
  axis() { const m = Math.max(...this.heat); return m > this.p.sure ? this.heat.indexOf(m) : -1; } // -1: no clear habit yet

  // Known enemy strength around a place. guns: count armed buildings as well.
  threat(s, p, r, guns = false) {
    let n = strength(s.fresh.filter((e) => e.type !== 'scout' && dist(e, p) < r));
    if (guns) for (const e of this.w.entities) if (isGun(e) && this.w.hostile(this.team, e) && dist(e, p) < r) n += this.p.gun * (e.hp / e.maxHp);
    return n;
  }
  // How well a site is covered by the enemy army. A site far from their troops is an opening.
  guard(s, p) { return s.foes.reduce((n, e) => n + (e.type === 'scout' ? 0 : popOf(e) * (e.hp / e.maxHp) * Math.max(0, 1 - dist(e, p) / 170)), 0); }
  // A group of enemies is coming for this site and the troops there cannot stop it.
  incoming(s, p) { const t = this.threat(s, p, 115); return t >= 3 && t > strength(s.units.filter((u) => dist(u, p) < 75)); }
  // How many of the nearest units it takes to win at p. 0 when the place cannot be held: then the army strikes elsewhere.
  enough(s, near, p, must = false) {
    const t = this.threat(s, p, 115) * this.p.margin; let n = 0, got = 0;
    if (!must && strength(near) < t * 0.5) return 0;
    while (n < near.length && (got < t || n < 2)) got += strength([near[n++]]);
    return n;
  }

  // Reserves wait in the lane the enemy prefers.
  post(s, spot) {
    const a = this.axis(); if (a < 0 || this.aggression < this.p.wary) return spot;
    return nearest(s.now.filter((q) => this.w.isFront(q) && laneOf(q) === a), spot) || spot;
  }

  // The attack is going wrong: bring the survivors home instead of feeding them to the enemy one by one.
  losing(s, k) {
    if (k.base && s.foe.hq.hp < s.foe.hq.maxHp * 0.3) return false;
    const main = this.main(k), c = middle(main), near = main.filter((u) => dist(u, c) < 80);
    return near.some((u) => this.w.time - u.lastHit < 3) && this.threat(s, c, 85, true) > strength(near) * this.p.losing;
  }
  fallBack(k) {
    this.saved++;
    for (const u of k.units) { const p = repairPoint(this.w, u); this.pull.set(u.id, { until: this.w.time + 30, ...p }); this.w.setOrder(u, { type: 'move', x: p.x, z: p.z }); }
  }
  // Units with a task of their own that the commander must not overwrite.
  busy(u) {
    const p = this.pull.get(u.id); if (p) { if (this.w.time < p.until && dist(u, p) > 34) return true; this.pull.delete(u.id); }
    const t = this.aim.get(u.id), e = t && this.w.alive(t); if (e && this.inReach(u, e)) return true;
    this.aim.delete(u.id); return false;
  }
  inReach(u, e) { const g = WEAPONS[UNITS[u.type].weapon]; return u.state !== 'retreat' && canHit(g, e) && seenBy(this.w, this.team, e) && gap(u, e) < g.range * 0.95; }

  // Concentrated fire: vehicles that can reach the same enemy shoot at it together until it is gone.
  focus(s) {
    if (!this.p.focus) return;
    const { w } = this, free = s.units.filter((u) => !this.pull.has(u.id) && !this.aim.has(u.id) && u.type !== 'dreadnought' && u.state === 'engage');
    if (free.length < 2) return;
    const list = w.entities.filter((e) => e.kind !== 'structure' && e.type !== 'scout' && w.hostile(this.team, e) && seenBy(w, this.team, e)), used = new Set();
    const score = (e, by) => { const dps = by.reduce((n, u) => { const g = WEAPONS[UNITS[u.type].weapon]; return n + (g.dmg / g.interval) * ((g.vs || {})[e.cls] ?? 1); }, 0); return (Math.min(1, (dps * 6) / e.hp) * popOf(e) * (e.type === 'siege' ? 1.6 : 1)) / Math.max(0.3, e.hp / e.maxHp); };
    for (let i = 0; i < 4; i++) {
      let best = null, bs = 0, team = null;
      for (const e of list) { const by = free.filter((u) => !used.has(u) && this.inReach(u, e)); if (by.length < 2) continue; const v = score(e, by); if (v > bs) { bs = v; best = e; team = by; } }
      if (!best) return;
      list.splice(list.indexOf(best), 1);
      for (const u of team.slice(0, 5)) { used.add(u); this.aim.set(u.id, best.id); w.setOrder(u, { type: 'attack', target: best.id }); }
    }
  }

  // A second group for a full assault: it takes an outer lane and arrives together with the main force.
  flank(s, units) {
    const fast = units.filter((u) => u.type === 'raptor'), n = this.p.flank && units.length >= 5 ? Math.max(2, Math.round(units.length * this.p.flank)) : 0; if (!n || fast.length < n) return null;
    const lane = this.axis() === 0 ? 2 : 0, z = Math.sign(s.foe.hq.z) * this.p.flankZ, at = this.w.nav.snap(LANES[lane], z);
    return { units: fast.sort((a, b) => dist(a, at) - dist(b, at)).slice(0, n), at, until: this.w.time + 75, go: false };
  }
  main(k) { const m = k.flank && !k.flank.go ? k.units.filter((u) => !k.flank.units.includes(u)) : k.units; return m.length ? m : k.units; }
  // The outer group holds until the main force is as close to the enemy headquarters as it is itself.
  waits(s, k, u) {
    const f = k.flank; if (!f || f.go) return false;
    if (this.w.time > f.until || dist(middle(this.main(k)), s.foe.hq) < dist(f.at, s.foe.hq) + 10) { f.go = true; return false; }
    return f.units.includes(u);
  }
}
