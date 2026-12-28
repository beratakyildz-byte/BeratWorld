// Aircraft: helicopter gunship, fighter and scout drone. They ignore the navigation grid, follow the terrain
// at their own height and route around anti-air guns.
import { WEAPONS, FLIGHT } from '../config.js';
import { pickTarget, turnTo, seenBy } from './combat.js';
import { dist, isAA, nearest, around, lineOf, repairPoint, aaGuns, aaReach, aaDanger, patrolPoint, charge, quarry } from './tactics.js';

// Point an aircraft works around, according to its order.
function anchor(w, u) {
  const o = u.order, f = w.factions[u.team], foe = w.factions[1 - u.team].hq;
  switch (o.type) {
    case 'defend': case 'sweep': case 'move': return o;
    case 'attack': { const q = quarry(w, u); return q ? q.at : f.rally; }
    case 'patrol': return patrolPoint(u, o);
    case 'capture': return w.byId.get(o.site);
    case 'follow': case 'escort': return charge(w, u) || f.rally;
    case 'hold': return u.post || (u.post = { x: u.x, z: u.z });
    case 'retreat': return f.rally;
  }
  // On its own judgement: over the ground force that is fighting, or the one closest to the enemy.
  const line = lineOf(w, u.team, u), group = o.type === 'attackBase' ? line.filter((q) => q.order.type === 'attackBase') : line;
  if (o.type === 'attackBase' && !group.length) return foe;
  const busy = group.filter((q) => q.state === 'engage');
  return nearest(busy.length ? busy : group, foe) || nearest(w.ownedSites(u.team), foe) || f.rally;
}

export function airThink(w, u, d) {
  const hp = u.hp / u.maxHp;
  u.capSite = 0;
  u.brave = u.order.type === 'attackBase' || u.order.type === 'attack' || w.units(u.team).filter((o) => o.cls === 'air' && o.type !== 'scout' && dist(o, u) < 70).length >= FLIGHT.brave;
  if (u.state === 'retreat' && hp >= FLIGHT.returnHp) u.state = 'advance';
  if (u.state !== 'retreat' && hp < FLIGHT.retreatHp + (d.spot ? 0.25 : 0) && u.order.type !== 'hold') { u.state = 'retreat'; u.retreatGoal = repairPoint(w, u); }
  if (u.state === 'retreat') { // still shoots at whatever is in reach on the way home
    const gun = WEAPONS[d.weapon], t = pickTarget(w, u, gun.range, d.muzzle, null, { gun, reach: true }); u.target = t ? t.id : 0; u.goal = u.retreatGoal; u.stop = 3; u.brave = false; return;
  }
  AIR[d.ai](w, u, d);
}

const risk = (w, u, e) => aaDanger(w, u, e) * (u.brave ? 12 : 75) + (isAA(e) ? (u.brave ? -10 : 40) : 0);
const wanted = (u, e) => (u.order.type === 'attack' && u.order.target === e.id ? -400 : 0);
const leashed = (u) =>!['auto', 'attackBase'].includes(u.order.type);

const AIR = {
  // Circles its target at a distance and never strays far from the troops it supports.
  gunship(w, u, d) {
    const a = anchor(w, u), gun = WEAPONS[d.weapon];
    let t = pickTarget(w, u, d.detect, d.muzzle, (e) => (e.kind === 'unit' && e.cls !== 'air' ? -14 : 0) + wanted(u, e) + risk(w, u, e) + Math.max(0, dist(e, a) - 60) * 0.6);
    if (t && (dist(t, a) > (leashed(u) ? 95 : 170) || (!u.brave && aaDanger(w, u, t) > 0.75))) t = null;
    u.target = t ? t.id : 0; u.stop = 2;
    if (u.order.type === 'hold') { u.state = 'hold'; u.goal = u.post || a; return; }
    if (t) { u.state = 'engage'; u.orbit += 0.11 * (u.num % 2 ? 1 : -1); const r = gun.range * 0.6 + (t.kind === 'structure' ? t.radius : 0); u.goal = { x: t.x + Math.cos(u.orbit) * r, z: t.z + Math.sin(u.orbit) * r }; return; }
    if (u.order.type === 'patrol') { u.state = 'patrol'; u.goal = a; return; } // flies the corners itself
    u.state = 'patrol'; u.orbit = w.time * 0.25 + u.num * 2.1; u.goal = { x: a.x + Math.cos(u.orbit) * 20, z: a.z + Math.sin(u.orbit) * 20 };
  },

  // Attack runs: dive in, fire, fly past, turn back. Other aircraft come first.
  fighter(w, u, d) {
    const a = anchor(w, u), value = (e) => (e.kind === 'mech' ? 12 : e.type === 'dreadnought' ? 30 : e.type === 'siege' ? 26 : e.cls === 'heavy' ? 10 : 0);
    let t = pickTarget(w, u, d.detect, d.muzzle, (e) => (e.cls === 'air' ? -95 : e.kind === 'structure' ? 30 : -value(e)) + wanted(u, e) + risk(w, u, e) + (leashed(u) ? Math.max(0, dist(e, a) - 80) : 0));
    if (t && ((leashed(u) && dist(t, a) > 140) || (!u.brave && aaDanger(w, u, t) > 0.6))) t = null;
    u.target = t ? t.id : 0; u.stop = 0;
    if (t) {
      const r = dist(u, t); u.state = 'engage';
      if (u.run === 'out' && (r > 125 || dist(u, u.exit) < 20)) u.run = 'in';
      else if (u.run !== 'out' && r < 32) { u.run = 'out'; const b = u.yaw + (u.num % 2 ? 0.5 : -0.5); u.exit = { x: clamp(u.x + Math.sin(b) * 150, w.map.playX - 10), z: clamp(u.z + Math.cos(b) * 150, w.map.playZ - 10) }; }
      u.goal = u.run === 'out' ? u.exit : { x: t.x + t.vx * 0.6, z: t.z + t.vz * 0.6 }; return;
    }
    u.run = 'in'; u.state = u.order.type === 'hold' ? 'hold' : 'patrol';
    const k = Math.atan2(u.x - a.x, u.z - a.z) + 0.8; u.goal = { x: a.x + Math.sin(k) * 46, z: a.z + Math.cos(k) * 46 };
  },

  // Visits whatever has been out of sight for the longest time and keeps its distance from enemy guns. Strategic points come first.
  scout(w, u, d) {
    const gun = WEAPONS[d.weapon], f = w.factions[u.team], foe = w.factions[1 - u.team].hq, t = pickTarget(w, u, gun.range, d.muzzle, null, { gun, reach: true });
    u.target = t ? t.id : 0; u.stop = 4; u.state = 'scout';
    const hunter = w.entities.find((e) => e.cls === 'air' && w.hostile(u.team, e) && seenBy(w, u.team, e) && e.type !== 'scout' && dist(e, u) < 65);
    if (hunter || w.time - u.lastHit < 2.5) { const h = f.hq; u.goal = { x: u.x + (h.x - u.x) * 0.4, z: u.z + (h.z - u.z) * 0.4 }; return; }
    if (u.order.type !== 'auto' && u.order.type !== 'attackBase') { const a = anchor(w, u), k = w.time * 0.3 + u.num; u.goal = { x: a.x + Math.cos(k) * 30, z: a.z + Math.sin(k) * 30 }; return; }
    const spots = [...w.sites, { id: 'left', key: true, x: foe.x - 90, z: foe.z * 0.72 }, { id: 'right', key: true, x: foe.x + 90, z: foe.z * 0.72 }, ...lookouts(w, foe)], seen = f.scouted;
    const age = (p) => Math.min(150, f.fog.age(w, p), w.time - (seen[p.id] ?? -999));
    for (const p of spots) if (dist(p, u) < (p.type || p.key ? 82 : 30)) seen[p.id] = w.time; // close enough, even when a hill hides the exact spot
    let best = null, bs = -1e9; for (const p of spots) { const s = age(p) + (p.type || p.key ? 25 : 0) - dist(p, u) * 0.3 + (p.id === u.look ? 14 : 0) - aaDanger(w, u, p) * 25; if (s > bs) { bs = s; best = p; } }
    u.look = best.id; const r = dist(u, best) || 1, off = best.team === 1 - u.team || best.key ? Math.min(r, 72) : 0; // looks at enemy ground from the side
    u.goal = { x: best.x + ((u.x - best.x) / r) * off, z: best.z + ((u.z - best.z) / r) * off };
  },
};

// Open ground a drone should look at: an even grid without the surroundings of the enemy base, which the two flank points cover.
const GRID = [-135, -45, 45, 135].flatMap((x) => [-240, -180, -120, -60, 0, 60, 120, 180, 240].map((z) => ({ id: x + ':' + z, x, z })));
const lookouts = (w, foe) => GRID.filter((p) => dist(p, foe) > 125);
const clamp = (v, m) => Math.max(-m, Math.min(m, v));

export function fly(w, u, d, dt) {
  const T = w.terrain, g = u.goal, ground = T.height(u.x, u.z), landing = u.state === 'retreat' && g && dist(u, g) < 13;
  let wx = 0, wz = 0;
  if (g) { const dx = g.x - u.x, dz = g.z - u.z, l = Math.hypot(dx, dz); if (l > u.stop) { const k = d.minSpeed && !landing ? 1 : Math.min(1, l / 16); wx = (dx / l) * k; wz = (dz / l) * k; } }
  for (const e of w.entities) { // keep apart from other aircraft
    if (e === u || !e.alive || e.cls !== 'air' || Math.abs(e.y - u.y) > 9) continue;
    const ox = u.x - e.x, oz = u.z - e.z, r = Math.hypot(ox, oz), reach = u.radius + e.radius + 7; if (r > reach || r < 1e-3) continue;
    const p = (1 - r / reach) * 1.4; wx += (ox / r) * p; wz += (oz / r) * p;
  }
  if (!u.brave) for (const e of aaGuns(w, u.team)) { // slide around the edge of anti-air cover
    const ox = u.x - e.x, oz = u.z - e.z, r = Math.hypot(ox, oz), R = aaReach(e, u) + 8; if (r > R || r < 1e-3) continue;
    const p = Math.min(1, (1 - r / R) * 5), side = -oz * wx + ox * wz > 0 ? 1 : -1, into = Math.min(0, (wx * ox + wz * oz) / r);
    wx += (ox / r) * (p - into * p) + (-oz / r) * side * p * 0.6; wz += (oz / r) * (p - into * p) + (ox / r) * side * p * 0.6;
  }
  const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }

  // Take-off comes first: no speed until there is air below.
  const fast = d.speed > 40, climb = FLIGHT.climb * (fast ? 2 : 1); u.lift = Math.min(1, (u.y - ground) / (d.alt * 0.7));
  const go = landing ? 1 : Math.max(0.05, Math.min(1, u.lift * 1.6));
  if (d.minSpeed && !landing) { // fixed wing: always moving, turns by banking
    const old = u.yaw; if (l > 0.02) u.yaw = turnTo(u.yaw, Math.atan2(wx, wz), d.turn * dt * go);
    u.bank = (u.yaw - old) / dt / d.turn;
    const top = (d.speed - (d.speed - d.minSpeed) * Math.min(1, Math.abs(u.bank)) * 0.8) * go; u.speed += clamp(top - u.speed, d.accel * dt);
    u.vx = Math.sin(u.yaw) * u.speed; u.vz = Math.cos(u.yaw) * u.speed;
  } else {
    const ax = wx * d.speed * go - u.vx, az = wz * d.speed * go - u.vz, a = Math.hypot(ax, az), k = a > d.accel * dt ? (d.accel * dt) / a : 1; u.vx += ax * k; u.vz += az * k; u.speed = Math.hypot(u.vx, u.vz);
    const t = w.alive(u.target), face = t && u.state !== 'retreat' ? Math.atan2(t.x - u.x, t.z - u.z) : u.speed > 2 ? Math.atan2(u.vx, u.vz) : u.yaw;
    u.yaw = turnTo(u.yaw, face, d.turn * dt); u.bank = 0;
  }
  u.x = clamp(u.x + u.vx * dt, w.map.playX); u.z = clamp(u.z + u.vz * dt, w.map.playZ);

  // Height: above the highest ground on the next two seconds of flight, in layers so aircraft do not share one.
  let h = T.height(u.x, u.z); for (const s of [0.7, 1.4, 2.1]) h = Math.max(h, T.height(u.x + u.vx * s, u.z + u.vz * s));
  const want = landing ? T.height(u.x, u.z) + 0.6 : h + d.alt + (u.num % 3) * 2.5;
  u.y = Math.max(T.height(u.x, u.z) + 0.4, u.y + clamp(want - u.y, climb * dt));
}
