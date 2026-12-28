// Weapons, projectiles, targeting and damage. Shared by mech, vehicles and structures.
import { WEAPONS, UNITS, STRUCTURES, SHIELD, NEUTRAL, ECONOMY, OUTPOST, SPOT, VISION, MECH } from '../config.js';
import { gain, drawPower } from './economy.js';
import { stageOf, fireDelay, radarRange } from './base.js';
import { isProp, hurtProp, splashProps, sliceProps, bridgeAt } from './props.js';

export const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const turnTo = (a, b, max) => a + Math.max(-max, Math.min(max, wrap(b - a)));
export const centerY = (e) => e.y + e.height * 0.5;
// An active shield makes the headquarters a bigger target.
export const shielded = (e) => (e.type === 'hq' && e.shield > 0) || e.type === 'barrier';
export const hitRadius = (e) => (e.type === 'hq' && e.shield > 0 ? SHIELD.radius : e.radius);
// Aircraft, and a mech that hovers or is in mid jump.
export const airborne = (e) => (e.kind === 'mech' ? e.morph > 0.5 || !e.grounded : e.cls === 'air');
export const isAircraft = (e) => e.cls === 'air';
export const reachOf = (wp, e) => (wp.groundRange && !airborne(e) ? wp.groundRange : wp.range);
export const canHit = (wp, e) => !(wp.noAir && isAircraft(e));
// Marked by a scout drone of this team a moment ago.
export const spottedBy = (w, team, e) => !!e.spotted && e.spotted[team] > w.time;
// In sight of this team right now. After the battle everything is revealed.
export const seenBy = (w, team, e) => e.team === team || !!w.over || e.seen[team] > w.time;
const reveal = (w, e, team, time) => { if (e && team >= 0) e.seen[team] = Math.max(e.seen[team], w.time + time); };
export const versus = (d, e) => { const v = d.vs; if (!v) return 1; return (isAircraft(e) ? v.fly ?? v.air : airborne(e) && v.air ? v.air : v[e.cls]) ?? 1; };
// Distance from a to the surface of b.
export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - (b.kind === 'structure' ? hitRadius(b) : 0);

const LOB = 0.75; // launch angle of ballistic weapons
const lobSpeed = (d, r, h) => { const q = 2 * Math.cos(LOB) ** 2 * (r * Math.tan(LOB) - h); return q > 0 ? Math.min(d.speed, Math.sqrt((d.gravity * r * r) / q)) : d.speed; };
// Seconds until a shot reaches a point r away and h higher. Used to lead moving targets.
export function flightTime(weapon, r, h = 0) {
  const d = WEAPONS[weapon];
  return d.hitscan ? 0 : d.gravity ? r / (lobSpeed(d, r, h) * Math.cos(LOB)) : r / d.speed;
}

export function fire(w, weapon, src, x, y, z, tx, ty, tz, target = 0) {
  const d = WEAPONS[weapon]; reveal(w, src, 1 - src.team, VISION.flash); // the muzzle flash gives the shooter away
  if (d.hitscan) return fireRay(w, weapon, d, src, x, y, z, tx, ty, tz);
  if (d.gravity) {
    const hx = tx - x, hz = tz - z, r = Math.max(4, Math.hypot(hx, hz)), v = lobSpeed(d, r, ty - y), k = (v * Math.cos(LOB)) / r, vx = hx * k, vy = v * Math.sin(LOB), vz = hz * k;
    w.projectiles.push({ id: w.nextId++, weapon, team: src.team, src: src.id, x, y, z, px: x, py: y, pz: z, vx, vy, vz, life: 9, target: 0 });
    w.emit('fire', { weapon, team: src.team, x, y, z, dx: vx / v, dy: vy / v, dz: vz / v, src: src.id });
    return;
  }
  let dx = tx - x, dy = ty - y, dz = tz - z;
  const len = Math.hypot(dx, dy, dz) || 1, s = d.spread || 0;
  dx = dx / len + (w.rng() - 0.5) * 2 * s; dy = dy / len + (w.rng() - 0.5) * 2 * s; dz = dz / len + (w.rng() - 0.5) * 2 * s;
  w.projectiles.push({ id: w.nextId++, weapon, team: src.team, src: src.id, x, y, z, px: x, py: y, pz: z, vx: dx * d.speed, vy: dy * d.speed, vz: dz * d.speed, life: d.range / d.speed, target });
  w.emit('fire', { weapon, team: src.team, x, y, z, dx, dy, dz, src: src.id });
}

function fireRay(w, weapon, d, src, x, y, z, tx, ty, tz) {
  const l = Math.hypot(tx - x, ty - y, tz - z) || 1, dx = (tx - x) / l, dy = (ty - y) / l, dz = (tz - z) / l;
  let end = d.range, ground = false;
  for (let s = 1; s < d.range; s += 1) if (w.terrain.surface(x + dx * s, z + dz * s) > y + dy * s) { end = s; ground = true; break; }
  const hit = sweep(w, src.team, x, y, z, x + dx * end, y + dy * end, z + dz * end), s = hit ? hit.t * end : end;
  const p = { x: x + dx * s, y: y + dy * s, z: z + dz * s };
  w.emit('fire', { weapon, team: src.team, x, y, z, dx, dy, dz, src: src.id });
  w.emit('beam', { team: src.team, x, y, z, tx: p.x, ty: p.y, tz: p.z });
  if (hit || ground) w.emit('impact', { weapon, ...p, ground: !hit, water: !hit && inWater(w, p), shield: !!hit && shielded(hit.e) });
  sliceProps(w, x, y, z, p.x, p.y, p.z, d, src.id, src.team);
  const e = hit ? hit.e : ground ? bridgeAt(w, p.x, p.z) : null;
  if (e) damage(w, e, d.dmg, d, src.id, src.team);
}

const inWater = (w, p) => w.terrain.depth(p.x, p.z) > 0.1 && !w.terrain.deckAt(p.x, p.z);
// Where a segment enters an upright cylinder, 0..1, or -1. A start inside counts as 0.
export function enters(e, r, ax, ay, az, dx, dy, dz) {
  const ox = ax - e.x, oz = az - e.z, a = dx * dx + dz * dz, c = ox * ox + oz * oz - r * r; let t = 0;
  if (c > 0) {
    const b = ox * dx + oz * dz; if (b >= 0 || a < 1e-9) return -1;
    const disc = b * b - a * c; if (disc < 0) return -1;
    t = (-b - Math.sqrt(disc)) / a;
  }
  const y = ay + dy * t; return y < e.y - 1 || y > e.y + e.height + 0.4 ? -1 : t;
}
// First hostile entity or piece of scenery crossed by a segment. Returns {e, t} or null.
export function sweep(w, team, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let best = null, bt = 1.0001;
  for (const e of w.entities) {
    if (!w.hostile(team, e)) continue;
    const t = enters(e, hitRadius(e), ax, ay, az, dx, dy, dz); if (t >= 0 && t < bt) { bt = t; best = e; }
  }
  const x0 = Math.min(ax, bx) - 5, x1 = Math.max(ax, bx) + 5;
  for (const p of w.cover) { // houses, fuel tanks and barricades stop shots of both sides, except for a gun that stands right beside them
    if (p.x < x0 || p.x > x1) continue;
    const t = enters(p, p.radius, ax, ay, az, dx, dy, dz); if (t > 0 && t < bt) { bt = t; best = p; }
  }
  return best && { e: best, t: bt };
}
export function updateProjectiles(w, dt) {
  const list = w.projectiles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    if (!p) continue; // the list is emptied when a hit ends the match
    const d = WEAPONS[p.weapon];
    p.life -= dt;
    if (d.homing && p.target) {
      const t = w.alive(p.target);
      if (!t) p.target = 0;
      else {
        const dx = t.x - p.x, dy = centerY(t) - p.y, dz = t.z - p.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, d.homing * dt);
        p.vx += ((dx / l) * d.speed - p.vx) * k; p.vy += ((dy / l) * d.speed - p.vy) * k; p.vz += ((dz / l) * d.speed - p.vz) * k;
        const v = d.speed / (Math.hypot(p.vx, p.vy, p.vz) || 1);
        p.vx *= v; p.vy *= v; p.vz *= v;
      }
    }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt - (d.gravity || 0) * 0.5 * dt * dt, nz = p.z + p.vz * dt;
    if (d.gravity) p.vy -= d.gravity * dt;
    let hit = w.over ? null : sweep(w, p.team, p.x, p.y, p.z, nx, ny, nz), ground = false;
    if (!hit && ny < w.terrain.surface(nx, nz)) ground = true;
    p.px = p.x; p.py = p.y; p.pz = p.z;
    const t = hit ? hit.t : 1;
    p.x += (nx - p.x) * t; p.y += (ny - p.y) * t; p.z += (nz - p.z) * t;
    if (!w.over) sliceProps(w, p.px, p.py, p.pz, p.x, p.y, p.z, d, p.src, p.team);
    if (!hit && !ground && p.life > 0) continue;
    list[i] = list[list.length - 1]; list.pop();
    if (!hit && !ground && !d.splash) continue;
    w.emit('impact', { weapon: p.weapon, x: p.x, y: p.y, z: p.z, ground, water: ground && inWater(w, p), shield: !!hit && shielded(hit.e) });
    const e = hit ? hit.e : ground ? bridgeAt(w, p.x, p.z) : null; // a shell that lands on a bridge hits the bridge
    if (e) damage(w, e, d.dmg, d, p.src, p.team);
    if (d.splash) splash(w, p.x, p.y, p.z, d.splash, d.dmg * 0.6, d, p.src, p.team, e ? e.id : 0);
  }
}

export function splash(w, x, y, z, radius, dmg, d, src, team, skip = 0) {
  for (const e of [...w.entities]) {
    if (e.id === skip || !w.hostile(team, e)) continue;
    const dist = Math.max(0, Math.hypot(e.x - x, centerY(e) - y, e.z - z) - Math.max(hitRadius(e), e.height * 0.5));
    if (dist < radius) damage(w, e, dmg * (1 - (dist / radius) * 0.7), d, src, team);
  }
  splashProps(w, x, y, z, radius, dmg, d, src, team, skip);
}

export function damage(w, e, amount, d, srcId, team) {
  if (isProp(e)) return hurtProp(w, e, amount, d, srcId, team);
  if (!e.alive || e.disabled || w.over) return 0;
  const F = w.factions, foe = e.team !== team, was = e.kind === 'structure' ? stageOf(e) : 0; // explosions also hurt the side that caused them, which earns nothing for it
  const src = w.byId.get(srcId);
  e.attacker = srcId; if (e.team !== NEUTRAL && src && src.alive) reveal(w, src, e.team, VISION.hit);
  if (e.type === 'hq' && e.shield > 0) {
    const dealt = Math.min(e.shield, amount);
    e.shield -= dealt; e.shieldHit = w.time; if (foe) F[team].stats.damage += dealt;
    if (e.shield <= 0) { e.shield = 0; e.shieldDown = SHIELD.overload; w.emit('shieldDown', { team: e.team, x: e.x, y: e.y, z: e.z }); }
    if (src && src.kind === 'mech') w.emit('hitmark', { team: src.team, shield: true });
    return dealt;
  }
  const crit = w.rng() < 0.07 && !d.natural; // the ground never lands a lucky hit
  let dmg = amount * versus(d, e) * (1 - e.armor * (1 - (d.pen || 0))) * (crit ? 1.6 : 1) * (spottedBy(w, team, e) ? 1 + SPOT.bonus : 1);
  dmg = Math.min(dmg, e.hp);
  e.hp -= dmg; e.lastHit = w.time;
  if (foe) F[team].stats.damage += dmg;
  if (e.team !== NEUTRAL) F[e.team].stats.received += dmg;
  if (src && src.kind === 'mech') w.emit('hitmark', { team: src.team, crit, kill: e.hp <= 0 });
  if (e.kind === 'mech') w.emit('mechHit', { team: e.team, dmg, x: src ? src.x : e.x, z: src ? src.z : e.z });
  if (e.hp <= 0.001) destroy(w, e, team, srcId);
  else if (e.kind === 'structure' && stageOf(e) > was) w.emit('stage', { id: e.id, unit: e.type, team: e.team, stage: stageOf(e), name: e.siteName || e.name, x: e.x, y: e.y, z: e.z });
  return dmg;
}

export function destroy(w, e, team, srcId = 0) {
  e.hp = 0;
  const f = w.factions[team], foe = e.team !== team, d = STRUCTURES[e.type], info = { id: e.id, kind: e.kind, unit: e.type, team: e.team, by: team, x: e.x, y: e.y, z: e.z, yaw: e.yaw, name: e.siteName || e.name, air: isAircraft(e), vx: e.vx, vz: e.vz };
  if (e.kind === 'unit') {
    e.alive = false; w.factions[e.team].stats.lost++;
    if (foe) { f.stats.kills++; gain(f, UNITS[e.type].reward); }
  } else if (e.kind === 'mech') {
    e.alive = false; w.factions[e.team].stats.mechLost++; if (foe) gain(f, MECH.reward);
  } else if (w.sites.includes(e)) { // knocked out: anyone may rebuild it by capturing
    refundQueue(w, e);
    e.disabled = true; e.team = NEUTRAL; e.progress = 0; e.capTeam = NEUTRAL; e.mechCap = [false, false]; e.repair = 0;
    if (foe) f.stats.structures++;
  } else {
    if (d.offline) { e.disabled = true; e.offline = d.offline; } else e.alive = false; // some switch back on by themselves
    e.repair = 0; if (foe && !d.minor) f.stats.structures++;
  }
  if (d && d.blast) w.blasts.push({ at: w.time + 0.1, x: e.x, y: e.y + 2, z: e.z, ...d.blast, src: srcId, team });
  w.emit('destroyed', info);
  if (e.type === 'hq') w.finish(e.team);
}

export function refundQueue(w, b) {
  if (b.queue && b.queue.length && b.team !== NEUTRAL) for (const q of b.queue) gain(w.factions[b.team], UNITS[q.unit].cost, false);
  if (b.queue) b.queue.length = 0;
  if (b.project) { const p = b.project, c = p.cost; gain(w.factions[p.team], { energy: c.energy * 0.5, alloy: c.alloy * 0.5 }, false); b.project = null; }
}

// Best hostile within range that this side can see. bias(e) lets each unit class add its own priorities (lower is better).
// gun: skip what this weapon cannot hit. reach: also skip what it cannot reach from here.
// share: part of the reach that is left. indirect(e, distance): replaces the line of sight for artillery that fires over hills.
export function pickTarget(w, self, range, muzzleY, bias, { gun, reach, indirect, share = 1 } = {}) {
  let best = null, bs = 1e9;
  for (const e of w.entities) {
    if (!w.hostile(self.team, e) || (gun && !canHit(gun, e)) || (e.kind !== 'structure' && !seenBy(w, self.team, e))) continue;
    const d = gap(self, e);
    if (d > range * share || (reach && d > reachOf(gun, e) * share) || (gun && gun.minRange && d < gun.minRange)) continue;
    let s = d + (e.kind === 'structure' ? 22 : 0) - (self.attacker === e.id ? 18 : 0) - (1 - e.hp / e.maxHp) * 12 - (self.target === e.id ? 8 : 0);
    if (bias) s += bias(e);
    if (s >= bs || !(indirect ? indirect(e, d) : w.terrain.los(self.x, self.y + muzzleY, self.z, e.x, centerY(e) + 1, e.z))) continue;
    bs = s; best = e;
  }
  return best;
}

// Guns on land controlled by one of our outposts use less energy.
export const powerFactor = (w, e) => (w.sites.some((s) => s.type === 'outpost' && s.team === e.team && !s.disabled && Math.hypot(s.x - e.x, s.z - e.z) < OUTPOST.control) ? OUTPOST.saving : 1);

const MAIN = { yaw: 'turretYaw', cd: 'cooldown' };
export const SECOND = { yaw: 'gunYaw', cd: 'cooldown2' };
// Turn a gun and shoot when lined up. Leads moving targets. d describes the gun, m names the fields that hold its state.
export function aimAndFire(w, e, d, target, dt, m = MAIN, ready = true) {
  const wp = WEAPONS[d.weapon], rate = d.turretTurn || d.turn;
  e[m.cd] -= dt;
  if (!target) { if (e.kind === 'unit') e[m.yaw] = turnTo(e[m.yaw], e.yaw, rate * 0.5 * dt); return; }
  const flat = Math.hypot(target.x - e.x, target.z - e.z), t = wp.gravity ? flightTime(d.weapon, flat, centerY(target) - e.y - d.muzzle) : Math.hypot(flat, centerY(target) - e.y - d.muzzle) / wp.speed;
  const tx = target.x + target.vx * t, tz = target.z + target.vz * t;
  const want = Math.atan2(tx - e.x, tz - e.z);
  e[m.yaw] = turnTo(e[m.yaw], want, rate * dt);
  if (d.arc) e[m.yaw] = e.yaw + Math.max(-d.arc, Math.min(d.arc, wrap(e[m.yaw] - e.yaw))); // guns fixed to the nose
  const g = gap(e, target);
  if (!ready || e[m.cd] > 0 || Math.abs(wrap(want - e[m.yaw])) > (wp.homing ? 0.3 : 0.09) || g > reachOf(wp, target) || (wp.minRange && g < wp.minRange) || !canHit(wp, target)) return;
  e[m.cd] = wp.interval * (0.95 + w.rng() * 0.1) * fireDelay(w, e);
  if (wp.energy && e.kind === 'structure') {
    e.lowPower = !drawPower(w, w.factions[e.team], wp.energy * powerFactor(w, e)); if (e.lowPower) e.cooldown *= ECONOMY.lowPower;
  }
  if (d.side) e.arm = -(e.arm || 1); // twin barrels take turns
  const s = Math.sin(e[m.yaw]), c = Math.cos(e[m.yaw]), side = d.side ? d.side * e.arm : 0;
  fire(w, d.weapon, e, e.x + s * d.muzzleFwd + c * side, e.y + d.muzzle, e.z + c * d.muzzleFwd - s * side, tx, centerY(target), tz, wp.homing ? target.id : 0);
}

const worth = (e) => (e.kind === 'mech' ? 400 : e.kind === 'unit' ? UNITS[e.type].cost.energy + UNITS[e.type].cost.alloy + UNITS[e.type].cost.cp * 20 : 0);
// Lower is better, added to the distance.
const PREFER = {
  near: () => 0, capture: (e, s) => (e.capSite === s.id || (e.kind === 'mech' && s.mechCap && s.mechCap[e.team]) ? -90 : 0), value: (e) => -worth(e) * 0.4, weak: (e) => (e.hp / e.maxHp) * 90, air: (e) => (airborne(e) ? -120 : 0),
};

export function updateGun(w, e, d, dt) {
  e.think -= dt;
  if (e.think <= 0) {
    e.think = 0.3;
    const wp = WEAPONS[d.weapon], pref = PREFER[e.priority] || PREFER.near, air = wp.groundRange ? PREFER.air : PREFER.near; // anti-air guns always look up first
    const t = pickTarget(w, e, wp.range, d.muzzle, (o) => pref(o, e) + air(o), { gun: wp, reach: true, share: radarRange(w, e) });
    e.target = t ? t.id : 0;
  }
  aimAndFire(w, e, d, w.alive(e.target), dt);
}
