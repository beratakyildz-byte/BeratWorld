// Ground that hurts: rivers of lava and cracks that erupt. Nobody owns it, so nobody is rewarded for what it destroys.
import { HAZARD } from '../config.js';
import { mirror } from './terrain.js';
import { damage, isAircraft, centerY, hitRadius } from './combat.js';

const burn = (w, e, dmg) => damage(w, e, dmg, { pen: 1, natural: true }, 0, e.team);

// Cracks at mirrored places erupt together, so neither side is luckier.
export function createVents(w) {
  const [a, b] = HAZARD.vent.every;
  return (w.map.vents || []).flatMap((v, i) => { const every = a + ((i * 7) % 5) / 4 * (b - a), at = 14 + ((i * 11) % 7) * 4; return mirror([v]).map((p) => ({ x: p.x, z: p.z, y: w.terrain.land(p.x, p.z), every, at, warned: false })); });
}

export function updateHazards(w, dt) {
  const V = HAZARD.vent;
  for (const v of w.vents) {
    if (!v.warned && w.time > v.at - V.warn) { v.warned = true; w.emit('ventWarn', { x: v.x, y: v.y, z: v.z }); }
    if (w.time < v.at) continue;
    v.at += v.every; v.warned = false; w.emit('erupt', { x: v.x, y: v.y, z: v.z });
    for (const e of [...w.entities]) {
      if (!e.alive || e.kind === 'structure' || e.y > v.y + 24) continue;
      const r = Math.max(0, Math.hypot(e.x - v.x, (isAircraft(e) ? centerY(e) - v.y : 0) * 0.5, e.z - v.z) - hitRadius(e)); if (r < V.radius) burn(w, e, V.dmg * (1 - (r / V.radius) * 0.75));
    }
  }
  if (!w.terrain.lava || (w.lavaIn = (w.lavaIn || 0) - dt) > 0) return;
  w.lavaIn += HAZARD.tick;
  for (const e of [...w.entities]) {
    if (!e.alive || e.kind === 'structure' || isAircraft(e) || w.terrain.deckAt(e.x, e.z) || !w.terrain.lavaAt(e.x, e.z)) continue;
    const up = e.y - w.terrain.surface(e.x, e.z); if (up > 1.5) continue; // jumping over it
    burn(w, e, (e.kind === 'mech' && e.morph > 0.5 ? HAZARD.hover : HAZARD.lava) * HAZARD.tick);
  }
}
