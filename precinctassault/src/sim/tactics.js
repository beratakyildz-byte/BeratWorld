// Questions every vehicle class asks about the battlefield. No behaviour here.
import { UNITS, WEAPONS, STRUCTURES } from '../config.js';
import { seenBy } from './combat.js';
import { whereIs } from './vision.js';

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const isLine = (u) => !!UNITS[u.type].captures; // vehicles that form the front line
export const isGun = (e) => e.kind === 'structure' && (e.type === 'turret' || e.type === 'battery' || STRUCTURES[e.type].family === 'tower');
export const isAA = (e) => e.kind === 'structure' && !!STRUCTURES[e.type].weapon && !!WEAPONS[STRUCTURES[e.type].weapon].groundRange;
export const nearest = (list, p) => { let best = null, bd = 1e9; for (const e of list) { const d = dist(e, p); if (d < bd) { bd = d; best = e; } } return best; };

// Weight of vehicles in a fight. Works for units, the mech and remembered enemies alike.
export const popOf = (u) => (u.kind === 'mech' ? 2 : UNITS[u.type].pop);
export const sum = (list) => list.reduce((n, u) => n + popOf(u), 0);
export const strength = (list) => list.reduce((n, u) => n + (u.hp / u.maxHp) * popOf(u), 0);

// Spread units around a point so they do not fight over one spot.
export function around(u, p, r) { const a = u.num * 2.39996; return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r * (u.team ? -1 : 1) }; }

export const lineOf = (w, team, skip) => w.units(team).filter((o) => o !== skip && isLine(o) && o.state !== 'retreat');
// Enemy vehicles on the ground that we can see, the mech included.
export const groundFoes = (w, team) => w.entities.filter((e) => e.kind !== 'structure' && e.cls !== 'air' && w.hostile(team, e) && seenBy(w, team, e));

export function repairPoint(w, u) {
  const f = w.factions[u.team], list = [f.service];
  for (const s of w.sites) if (s.type === 'outpost' && s.team === u.team) list.push(around(u, s, 16));
  return nearest(list, u);
}

// Radius around an anti-air gun that an aircraft of type u stays out of. danger: 0 = safe, 1 = right above the gun.
export const aaReach = (e, u) => WEAPONS[STRUCTURES[e.type].weapon].range * UNITS[u.type].avoid;
export const aaGuns = (w, team) => w.entities.filter((e) => isAA(e) && w.hostile(team, e) && !e.project);
export function aaDanger(w, u, p) { let v = 0; for (const e of aaGuns(w, u.team)) v = Math.max(v, 1 - dist(e, p) / aaReach(e, u)); return v; }

// Next corner of a patrol around a point.
export function patrolPoint(u, o) {
  const at = () => { const a = (u.leg || 0) * 1.2566 + 0.6; return { x: o.x + Math.cos(a) * (o.r || 50), z: o.z + Math.sin(a) * (o.r || 50) }; };
  if (dist(u, at()) < 16) u.leg = ((u.leg || 0) + 1) % 5;
  return at();
}
// What an attack order points at: e is the target, at the place where we believe it is.
// The order is over when the target is gone, or when nobody finds it where it was last seen.
export function quarry(w, u) {
  const e = w.alive(u.order.target), at = e && w.hostile(u.team, e) ? whereIs(w, u.team, e) : null;
  if (at && (at === e || (dist(u, at) > (UNITS[u.type].air ? 55 : 22) && w.time - at.t < 90))) return { e, at, seen: at === e };
  w.setOrder(u, { type: 'auto' }); return null;
}
// The unit or mech an escort or follow order refers to. An escort whose charge is gone goes back to its own judgement.
export function charge(w, u) {
  const o = u.order;
  if (o.type === 'follow') return w.mechs[u.team].alive ? w.mechs[u.team] : null;
  const e = w.alive(o.unit);
  if (!e || e.team !== u.team || e === u) { w.setOrder(u, { type: 'auto' }); return null; }
  return e;
}
