// Drives the mech of a side that is led by the commander AI. The pilot fills the same input struct as the keyboard and gives the
// same commands through world.exec, so its mech obeys exactly the rules of a player's mech. It knows only what its side can see.
// How well it aims, moves and judges a fight depends on the difficulty, see PILOT in config.js.
import { WEAPONS, MECH, MELEE, ABILITY, STRUCTURES, UNITS, NEUTRAL, WATER, PILOT_WEIGHT } from '../config.js';
import { wrap, centerY, airborne, gap, flightTime, seenBy, versus, reachOf, pickTarget } from './combat.js';
import { dist, popOf, nearest, isGun } from './tactics.js';

const IDLE = { mx: 0, mz: 0, boost: false, brake: false, fire1: false, fire2: false, reload: false, lock: 0 };
const AWAY = new Set(['repair', 'withdraw']); // jobs that mean leaving the fight
const gunOf = (e) => (e.kind === 'structure' ? STRUCTURES[e.type].weapon : e.kind === 'unit' ? UNITS[e.type].weapon : null);

export class Pilot {
  constructor(commander) {
    this.c = commander; this.w = commander.w; this.team = commander.team; this.job = { type: 'wait', x: 0, z: 0, stop: 10 }; this.out = true;
    this.aim = null; this.err = { x: 0, y: 0, z: 0, at: 0 }; this.side = 1; this.turn = 0; this.shift = 0; this.swapAt = 0; this.flee = 0; this.salvo = false; this.log = {};
  }
  get p() { return this.c.d.pilot; }
  get m() { return this.w.mechs[this.team]; }
  exec(type, extra) { return this.w.exec({ type, team: this.team, ...extra }); }

  update(dt) {
    const { w, m } = this, inp = w.inputs[this.team];
    if (!m.alive) { if (!this.out) this.fallen(inp); return; }
    if (this.out) Object.assign(this, { out: false, think: 0, path: null, repath: 0, since: 0, target: 0, close: false, slip: 0, still: 0, lx: m.x, lz: m.z, flee: 0, burn: false, job: { type: 'wait', x: m.x, z: m.z, stop: 10 }, aim: { x: m.x + Math.sin(m.yaw) * 50, y: m.y + 4, z: m.z + Math.cos(m.yaw) * 50 } });
    this.think -= dt; this.repath -= dt; this.since += dt;
    if (this.think <= 0) { this.think = this.p.react * (0.85 + w.rng() * 0.3); this.decide(inp); }
    this.fight(inp, dt); this.drive(inp, dt);
  }
  // Shot down: let go of the controls and pick the place to come back.
  fallen(inp) {
    const { w, team } = this; this.out = true; Object.assign(inp, IDLE); inp.aim = null; if (w.mechs[team].benched || !this.p.kite) return;
    const foe = w.factions[1 - team].hq, safe = w.respawnOptions(team).filter((s) => s && !s.contested && !w.entities.some((e) => e.kind !== 'structure' && w.hostile(team, e) && seenBy(w, team, e) && dist(e, s) < 80)), s = nearest(safe, foe);
    this.exec('respawnAt', s ? { building: s.id } : {});
  }

  decide(inp) {
    const { w, m, team } = this, old = this.target;
    this.job = this.choose(); this.log[this.job.type] = (this.log[this.job.type] || 0) + 1;
    const t = this.look(); this.target = m.target = t ? t.id : 0; if (this.target !== old) this.since = 0;
    this.close = !!t && this.engages(t); this.gear(); this.arm(t, inp);
    const s = this.site; if (s && s.team !== team && !s.mechCap[team] && m.mode === 'walker' && dist(m, s) < STRUCTURES[s.type].zone) this.exec('capture');
  }
  get site() { return this.job.site ? this.w.byId.get(this.job.site) : null; }

  // --- what to do ---
  // Its own survival first, then the plan of the commander, then whatever nobody else is doing.
  choose() {
    const { w, m, p, c, team } = this, was = this.job, s = c.last, F = w.factions, f = F[team], foe = F[1 - team].hq, k = c.strike, atHome = dist(m, f.hq) < 130;
    if (m.hp / m.maxHp < (was.type === 'repair' ? p.back : p.retreat)) return { type: 'repair', ...this.shelter(), stop: 6 };
    this.odds = this.weigh(); if (!atHome && this.odds > p.nerve * (was.type === 'assault' ? 1.4 : 1)) this.flee = w.time + 4;
    if (w.time < this.flee) return { type: 'withdraw', ...this.shelter(), stop: 6 };
    const to = (type, q, stop, extra) => ({ type, x: q.x, z: q.z, stop, ...extra });
    if (!s) return to('wait', f.rally, 12);
    if (c.state === 'DEFENSE') return to('defend', nearest(s.nearBase.filter((e) => e.type !== 'scout'), m) || f.rally, 30);
    const men = p.storm && k && k.base ? k.units.filter((u) => u.alive) : [];
    if (men.length) { const a = nearest(men, foe), d = dist(a, foe) || 1; return to('assault', { x: a.x - ((foe.x - a.x) / d) * 12, z: a.z - ((foe.z - a.z) / d) * 12 }, 12); } // right behind the point of the attack
    const help = s.threatened.find((q) => dist(q, m) < p.help && q.team === team); if (help) return to('defend', help, STRUCTURES[help.type].radius + 8);
    const raid = k && !k.base && w.byId.get(k.site), q = raid && raid.team !== team ? raid : this.open(s);
    if (q) return to('take', q, STRUCTURES[q.type].zone - 6, { site: q.id });
    return to('join', nearest(s.units.filter((u) => u.state !== 'retreat' && (p.storm || dist(u, foe) > 220)), foe) || f.rally, 16);
  }
  // The strategic point most worth going to: close, badly guarded and not already being taken by our own tanks.
  open(s) {
    const { w, m, p } = this; let best = null, bs = 1e9;
    for (const q of s.targets) {
      const held = q.team !== NEUTRAL && !q.disabled, guard = s.foes.reduce((n, e) => n + (dist(e, q) < 80 && e.type !== 'scout' ? popOf(e) * (e.hp / e.maxHp) : 0), 0); if ((held && !p.raid) || guard > p.nerve * 2) continue;
      const v = dist(m, q) + (held ? 70 : 0) + guard * 25 + s.units.filter((u) => u.order.site === q.id && dist(u, q) < 60).length * 70 - (q.type === 'outpost' ? 40 : 0) - (this.job.site === q.id ? 60 : 0);
      if (v < bs) { bs = v; best = q; }
    }
    return best;
  }
  // Closest place that repairs the mech.
  shelter() {
    const { w, m, team } = this, f = w.factions[team], list = [{ x: f.spawn.x, z: f.spawn.z }];
    for (const s of w.sites) if (s.type === 'outpost' && s.team === team && !s.contested && !w.entities.some((e) => e.kind !== 'structure' && w.hostile(team, e) && seenBy(w, team, e) && dist(e, s) < 75)) list.push(w.nav.snap(s.x, s.z + Math.sign(f.hq.z) * 17));
    const p = nearest(list, m); return { x: p.x, z: p.z };
  }
  // Enemy strength around the mech compared with our own, as far as anybody on our side can see it.
  weigh() {
    const { w, m, team } = this; let foe = 0, own = PILOT_WEIGHT * (m.hp / m.maxHp);
    for (const e of w.entities) {
      if (!e.alive || e.disabled || e === m || e.team === NEUTRAL || e.type === 'scout' || e.type === 'repair') continue;
      const bad = e.team !== team, d = gap(m, e); let n = 0;
      if (e.kind === 'structure') { const g = gunOf(e); if (g && d < reachOf(WEAPONS[g], m) + (bad ? 8 : 0)) n = 1.6; } else if (d < 95 && (!bad || seenBy(w, team, e))) n = e.kind === 'mech' ? PILOT_WEIGHT : popOf(e);
      n *= e.hp / e.maxHp; if (bad) foe += n; else own += n;
    }
    return foe / own;
  }

  // --- whom to fight ---
  look() {
    const { w, m, p, job } = this, bound = job.type === 'take' || job.type === 'defend';
    return pickTarget(w, m, p.eyes, 5, (e) => {
      if (e.kind === 'structure') return e.id === job.site ? -60 : isGun(e) && gap(m, e) < reachOf(WEAPONS[gunOf(e)], m) + 12 ? -15 : job.type === 'assault' && p.kite && e.type === 'shieldgen' ? -40 : 45;
      return (e.kind === 'mech' ? -25 : e.type === 'scout' ? 45 : e.cls === 'air' ? 15 : 0) + (bound ? Math.max(0, dist(e, job) - 70) * 0.5 : 0);
    });
  }
  // Stop and fight, or shoot in passing?
  engages(t) {
    const { w, m, job } = this, g = gap(m, t); if (AWAY.has(job.type)) return false;
    if (t.kind === 'structure') return t.id === job.site || (job.type === 'assault' && g < 120);
    return g < 105 && (dist(t, job) < 80 || dist(m, job) < 50 || t.kind === 'mech' || (g < 75 && w.time - m.lastHit < 2));
  }
  // Distance to keep. A good pilot stays just outside the reach of what it fights.
  range(t) {
    const g = gunOf(t), reach = g ? reachOf(WEAPONS[g], this.m) : 0;
    if (!this.p.kite) return t.kind === 'structure' ? 40 : Math.min(42, reach * 0.75 || 38);
    if (t.kind === 'mech') return 58;
    return !reach ? 38 : WEAPONS[g].minRange ? 24 : t.cls === 'air' ? 45 : reach + 9;
  }

  // --- weapons and mode ---
  gear() {
    const { w, m, job } = this, far = dist(m, job), wet = w.terrain.depth(m.x, m.z) > WATER.wet && !w.terrain.deckAt(m.x, m.z);
    const want = wet || (!this.close && far > (m.mode === 'hover' ? job.stop + 14 : this.p.glide)) ? 'hover' : 'walker';
    if (want !== m.mode && w.time > this.shift && (m.morph === 0 || m.morph === 1) && this.exec('transform').ok) this.shift = w.time + 2.5;
  }
  arm(t, inp) {
    const { w, m, p, team } = this, near = (r) => w.entities.filter((e) => w.hostile(team, e) && (e.kind === 'structure' || seenBy(w, team, e)) && gap(m, e) < r);
    if (t) {
      let best = m.weapon, bs = 0; for (const k of p.guns) { const v = this.worth(k, t); if (v > bs) { bs = v; best = k; } }
      if (best !== m.weapon && w.time > this.swapAt) { this.exec('weapon', { weapon: best }); this.swapAt = w.time + 0.9; }
    } else if (w.time - m.lastHit > 3 && m.ammo[m.weapon] && m.ammo[m.weapon].n < WEAPONS[m.weapon].mag * 0.6) inp.reload = true;
    if (m.abilityCd <= 0 && near(ABILITY.radius * 0.8).reduce((n, e) => n + (e.kind === 'structure' ? (isGun(e) ? 1.5 : 0.5) : popOf(e)), 0) >= p.shock) this.exec('ability');
    if (p.blade && m.mode === 'walker' && !m.morph && m.meleeCd <= 0 && near(m.radius + 8).some((e) => (e.kind === 'structure' ? gap(m, e) : dist(m, e) - e.radius) < m.radius + MELEE.reach - 0.8 && !airborne(e) && Math.abs(wrap(Math.atan2(e.x - m.x, e.z - m.z) - m.turretYaw)) < MELEE.arc * 0.8)) this.exec('melee');
  }
  // Damage per second this weapon would do to t from here.
  worth(k, t) {
    const { m, p } = this, d = WEAPONS[k], a = m.ammo[k], g = gap(m, t); if (!a || g > d.range * 0.96) return 0;
    const v = Math.hypot(t.vx, t.vz), late = flightTime(k, g) * v * (1.15 - p.lead * 0.75), hit = Math.max(0.1, 1 - late / (t.radius + (d.splash || 0) + 4)) * (k === 'autocannon' ? Math.max(0.35, 1.2 - g / 150) : 1) * (airborne(t) && d.gravity ? 0.05 : 1);
    const loaded = a.n > 0 && !(a.reload > 0), rate = p.swap && loaded ? 1 / d.interval : d.mag / (d.mag * d.interval + d.reload);
    return d.dmg * versus(d, t) * (1 - t.armor * (1 - d.pen)) * hit * rate * (loaded ? 1 : p.swap ? 0.05 : 0.7) * (k === m.weapon ? 1.25 : 1);
  }

  // The crosshair: moves to the target with the speed and precision of the pilot. The triggers are pulled once it is there.
  fight(inp, dt) {
    const { w, m, p, team } = this, q = w.alive(this.target), t = q && w.hostile(team, q) && (q.kind === 'structure' || seenBy(w, team, q)) ? q : null, a = this.aim, k = 1 - Math.exp(-p.track * dt);
    inp.fire1 = inp.fire2 = false; inp.lock = 0; inp.aim = a;
    if (!t) { // looks where it is going
      const v = Math.hypot(m.vx, m.vz) > 3 ? Math.atan2(m.vx, m.vz) : m.yaw; a.x += (m.x + Math.sin(v) * 50 - a.x) * k; a.z += (m.z + Math.cos(v) * 50 - a.z) * k; a.y += (m.y + 4 - a.y) * k; inp.yaw = Math.atan2(a.x - m.x, a.z - m.z); return;
    }
    const g = gap(m, t), s = flightTime(m.weapon, Math.max(4, dist(m, t)), centerY(t) - m.y - 5) * p.lead, e = this.err;
    if (w.time > e.at) { const r = Math.max(8, g) * p.miss, n = () => (w.rng() + w.rng() - 1) * 1.6 * r; Object.assign(e, { x: n(), y: n() * 0.5, z: n(), at: w.time + 0.35 + w.rng() * 0.4 }); }
    const x = t.x + t.vx * s + e.x, y = centerY(t) + e.y, z = t.z + t.vz * s + e.z; a.x += (x - a.x) * k; a.y += (y - a.y) * k; a.z += (z - a.z) * k;
    inp.yaw = Math.atan2(a.x - m.x, a.z - m.z);
    const on = this.since > p.react * 0.6 && Math.hypot(a.x - x, a.z - z) < t.radius + 2.5, rockets = m.ammo.missile ? m.ammo.missile.n : 0;
    inp.fire1 = on && g < WEAPONS[m.weapon].range * 0.97;
    if (rockets >= p.salvo) this.salvo = true; else if (!rockets) this.salvo = false; // a salvo is fired to the last missile
    if (on && this.salvo && g < WEAPONS.missile.range * 0.9) { inp.fire2 = true; inp.lock = t.id; }
  }

  // --- driving ---
  drive(inp, dt) {
    const { w, m, p, job } = this, s = this.site, t = this.close ? w.alive(this.target) : null; let dir = null, far = 0, fast = false;
    const siege = s && p.kite && s.team === 1 - this.team && !s.disabled && !!STRUCTURES[s.type].weapon, zone = s && !siege ? STRUCTURES[s.type].zone - 6 : 0; // guns are knocked out from a distance before anybody walks in
    if (this.slip > 0) { this.slip -= dt; dir = this.slipDir; }
    else if (t && !(zone && dist(m, s) > zone)) { const r = this.spar(t, zone ? s : null, dt); dir = r.dir; fast = r.fast; }
    else { const r = this.follow(job, job.stop); dir = r.dir; far = r.far; fast = far > 14; }
    const S = Math.sin(inp.yaw), C = Math.cos(inp.yaw), [dx, dz] = dir || [0, 0]; inp.mz = S * dx + C * dz; inp.mx = -C * dx + S * dz;
    // Boost in hover mode on the straights, sprint on foot, never down to the last bit of energy unless it runs for its life.
    const reserve = AWAY.has(job.type) ? 0.05 : 0.3; if (m.energy > MECH.energy * (reserve + 0.35)) this.burn = true; else if (m.energy < MECH.energy * reserve) this.burn = false;
    const v = Math.hypot(m.vx, m.vz), straight = v < 12 || (m.vx * dx + m.vz * dz) / v > 0.85; inp.boost = !!dir && fast && this.burn && (m.mode === 'walker' || (far > 50 && straight)); inp.brake = !dir;
    // Not getting anywhere: step aside, jump if possible, look for another way.
    if (!dir) { this.still = 0; this.lx = m.x; this.lz = m.z; return; }
    if ((this.still += dt) > 1.4) {
      if (Math.hypot(m.x - this.lx, m.z - this.lz) < 2.5 && this.slip <= 0) { const a = Math.atan2(dx, dz) + (w.rng() < 0.5 ? 1 : -1) * (1.2 + w.rng()); this.slip = 0.8; this.slipDir = [Math.sin(a), Math.cos(a)]; this.path = null; this.repath = 0; if (m.mode === 'walker') this.exec('jump'); }
      this.still = 0; this.lx = m.x; this.lz = m.z;
    }
  }
  // Fighting on foot: keep the distance and keep moving sideways, so that shells miss. site: stay inside its capture zone.
  spar(t, site, dt) {
    const { w, m, p } = this, d = dist(m, t) || 1, rx = (t.x - m.x) / d, rz = (t.z - m.z) / d, off = gap(m, t) - this.range(t);
    this.turn -= dt; if (this.turn <= 0) { this.turn = 0.9 + w.rng() * 1.8; if (w.rng() < 0.6) this.side = -this.side; }
    let k = off > 7 ? 1 : off < -7 ? -1 : 0, x = rx * k - rz * this.side * p.strafe, z = rz * k + rx * this.side * p.strafe;
    if (site) { const a = dist(m, site) || 1, edge = STRUCTURES[site.type].zone - 9; if (a > edge) { x = (site.x - m.x) / a; z = (site.z - m.z) / a; } else { x = -rz * this.side * p.strafe; z = rx * this.side * p.strafe; } k = 0; }
    const l = Math.hypot(x, z); if (l < 0.1) return { dir: null, fast: false }; x /= l; z /= l;
    if (w.nav.isBlocked(m.x + x * 7, m.z + z * 7)) { // a wall: the other way round, or around it
      this.side = -this.side; if (k > 0) { const r = this.follow(t, this.range(t)); return { dir: r.dir, fast: true }; }
      x = -rz * this.side; z = rx * this.side; if (w.nav.isBlocked(m.x + x * 7, m.z + z * 7)) return { dir: null, fast: false };
    }
    return { dir: [x, z], fast: Math.abs(off) > 16 || (p.strafe >= 1 && w.time - m.lastHit < 1.5) };
  }
  // Along the navigation grid like every other vehicle. far: distance that is left.
  follow(goal, stop) {
    const { w, m } = this, far = dist(m, goal); if (far <= stop) { this.path = null; return { dir: null, far: 0 }; }
    const old = this.goal, moved = !old || dist(old, goal) > 9;
    if (far < 45 && w.nav.clear(m.x, m.z, goal.x, goal.z)) { this.path = null; return { dir: [(goal.x - m.x) / far, (goal.z - m.z) / far], far }; }
    if ((!this.path || moved || this.repath <= 0) && w.pathBudget > 0) { w.pathBudget--; this.path = w.nav.path(m.x, m.z, goal.x, goal.z, true); this.wp = 0; this.repath = 5; this.goal = { x: goal.x, z: goal.z }; }
    const q = this.path; if (!q || !q.length) return { dir: [(goal.x - m.x) / far, (goal.z - m.z) / far], far };
    const away = (i) => Math.hypot(q[i][0] - m.x, q[i][1] - m.z); while (this.wp < q.length - 1 && (away(this.wp) < 8 || away(this.wp + 1) < away(this.wp))) this.wp++;
    let i = this.wp; for (let n = Math.min(q.length - 1, this.wp + 6); n > this.wp; n--) if (w.nav.clear(m.x, m.z, q[n][0], q[n][1])) { i = n; break; }
    const l = away(i) || 1; return { dir: [(q[i][0] - m.x) / l, (q[i][1] - m.z) / l], far };
  }
}
