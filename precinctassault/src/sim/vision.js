// What each side can see and what it remembers. The player, the units and the enemy commander all rely on this.
// Buildings and strategic points are always known, vehicles only while somebody has them in sight.
import { VISION, UNITS, STRUCTURES, MECH, NEUTRAL } from '../config.js';
import { airborne, centerY, seenBy } from './combat.js';
import { work } from './base.js';

const NEVER = -1e9;

// Grid of the last time each patch of ground was in sight of one side.
export class Fog {
  constructor(map) {
    this.hx = map.halfX; this.hz = map.halfZ; this.nx = Math.ceil((map.halfX * 2) / VISION.cell); this.nz = Math.ceil((map.halfZ * 2) / VISION.cell);
    this.at = new Float32Array(this.nx * this.nz).fill(NEVER);
    this.play = []; for (let k = 0; k < this.at.length; k++) if (Math.abs(this.cx(k)) < map.playX && Math.abs(this.cz(k)) < map.playZ) this.play.push(k);
  }
  cx(k) { return ((k % this.nx) + 0.5) * VISION.cell - this.hx; }
  cz(k) { return (((k / this.nx) | 0) + 0.5) * VISION.cell - this.hz; }
  index(x, z) {
    const i = Math.max(0, Math.min(this.nx - 1, Math.floor((x + this.hx) / VISION.cell))), j = Math.max(0, Math.min(this.nz - 1, Math.floor((z + this.hz) / VISION.cell)));
    return j * this.nx + i;
  }
  age(w, p) { return w.time - this.at[this.index(p.x, p.z)]; } // seconds since this place was last in sight
  explored() { return this.play.filter((k) => this.at[k] > NEVER).length / this.play.length; }
}

// Bad weather and the map itself shorten the sight of everybody.
export const sightOf = (w, e) => w.weather.sight * (e.kind === 'unit' ? UNITS[e.type].detect : e.kind === 'mech' ? MECH.sight : STRUCTURES[e.type].sight);
const eye = (e) => e.y + e.height + 1.5;

export function sees(w, v, e) {
  const d = Math.hypot(v.x - e.x, v.z - e.z) - (e.kind === 'structure' ? e.radius : 0), S = v.kind === 'structure' ? STRUCTURES[v.type] : null, radar = S && S.radar;
  if (S && S.scan && d <= S.scan * work(v)) return true; // the radar of a base looks through hills, less far the more it is damaged
  return d <= (radar && airborne(e) ? radar : sightOf(w, v)) && w.terrain.los(v.x, eye(v), v.z, e.x, centerY(e) + 1, e.z);
}

// Patches of ground in view of one observer. now: leave out the ones somebody already looked at in this round.
function cellsOf(w, fog, v, now) {
  const r = sightOf(w, v), n = Math.ceil(r / VISION.cell), c = fog.index(v.x, v.z), ci = c % fog.nx, cj = (c / fog.nx) | 0, out = [], y = eye(v);
  for (let j = Math.max(0, cj - n); j <= Math.min(fog.nz - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(fog.nx - 1, ci + n); i++) {
    const k = j * fog.nx + i; if (fog.at[k] === now) continue;
    const x = fog.cx(k), z = fog.cz(k); if (Math.hypot(x - v.x, z - v.z) <= r && w.terrain.los(v.x, y, v.z, x, w.terrain.height(x, z) + 2.5, z)) out.push(k);
  }
  return out;
}

export function updateVision(w, dt) {
  w.lookIn -= dt; if (w.lookIn > 0) return;
  w.lookIn += VISION.tick; w.looks++;
  for (const f of w.factions) {
    const team = f.team, eyes = w.entities.filter((e) => e.alive && !e.disabled && e.team === team);
    for (const e of w.entities) {
      if (!e.alive || e.team === team || e.team === NEUTRAL) continue;
      if (eyes.some((v) => sees(w, v, e))) e.seen[team] = Math.max(e.seen[team], w.time + VISION.keep);
      if (e.kind === 'structure' || e.seen[team] <= w.time) continue;
      const old = f.intel.get(e.id); if (!(old && w.time - old.t < VISION.ghost)) w.emit('contact', { team, unit: e.type, x: e.x, z: e.z });
      f.intel.set(e.id, { id: e.id, kind: e.kind, type: e.type, cls: e.cls, team: e.team, x: e.x, z: e.z, yaw: e.yaw, hp: e.hp, maxHp: e.maxHp, hover: e.morph > 0.5, t: w.time });
    }
    for (const id of f.intel.keys()) if (!w.alive(id)) f.intel.delete(id); // only we could have destroyed it, so we know
    const fog = f.fog, now = Math.fround(w.time), still = (v) => v.kind === 'structure';
    for (const v of eyes) if (still(v)) { if (v.viewType !== v.type || (v.viewSight !== w.weather.sight && (v.id + w.looks) % 10 === 0)) { v.view = cellsOf(w, fog, v); v.viewType = v.type; v.viewSight = w.weather.sight; } for (const k of v.view) fog.at[k] = now; } // buildings always see the same ground
    for (const v of eyes) if (!still(v) && ((v.id + w.looks) % 5 === 0 || v.view !== f)) { v.view = f; for (const k of cellsOf(w, fog, v, now)) fog.at[k] = now; } // moving observers take turns
  }
}

// Enemy vehicles this side knows about: in sight now, or seen at most memory seconds ago.
export const recall = (w, team, memory) => [...w.factions[team].intel.values()].filter((i) => w.time - i.t <= memory);
// Position of an enemy as this side knows it, or null.
export function whereIs(w, team, e) { return e.kind === 'structure' || seenBy(w, team, e) ? e : w.factions[team].intel.get(e.id) || null; }
// 0..1: how much of the ground that matters (contested sites, enemy assembly area, enemy base) was looked at lately.
export function confidence(w, team, within = 75) {
  const f = w.factions[team], foe = w.factions[1 - team], z = Math.sign(foe.hq.z);
  const spots = [...w.sites.filter((s) => w.isFront(s) || s.team === 1 - team), foe.rally, foe.rally, { x: -90, z: z * 215 }, { x: 90, z: z * 215 }, { x: 0, z: z * 265 }, { x: 0, z: z * 265 }];
  return spots.filter((p) => f.fog.age(w, p) < within).length / spots.length;
}
