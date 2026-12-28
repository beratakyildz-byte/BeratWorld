// How the ground slows vehicles down: slopes and shallow water.
import { SLOPE, WATER, ICE } from '../config.js';

// Share of the normal speed when heading for (dx, dz), a unit vector: slower uphill, a little faster downhill.
export function slopeFactor(w, e, dx, dz) {
  const r = 3, g = (w.terrain.height(e.x + dx * r, e.z + dz * r) - w.terrain.height(e.x - dx * r, e.z - dz * r)) / (2 * r);
  return Math.max(SLOPE.min, Math.min(SLOPE.max, 1 - SLOPE.k * g));
}
// Grip of tracks and wheels: { accel, turn } as shares of the normal values.
const DRY = { accel: 1, turn: 1 };
export const grip = (w, e) => (w.terrain.iceAt(e.x, e.z) ? ICE : DRY);
export const fordFactor = (w, e) => (w.terrain.riverAt(e.x, e.z) && !w.terrain.deckAt(e.x, e.z) && w.terrain.depth(e.x, e.z) > WATER.wet ? WATER.ford : 1);