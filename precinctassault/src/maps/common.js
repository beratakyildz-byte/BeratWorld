// Building blocks shared by all maps. A map is data only: it is authored for the southern half (z > 0) and mirrored over z = 0,
// so both sides always get exactly the same ground. Lists a map may have:
// rocks { x, z, rx, rz, h }: steep hills. pads { x, z, r }: level building ground. ridges { path, w, h, ramp }: elevated roads.
// blocks { kind, x, z, w, d, h }: large buildings that cannot be destroyed, w and d in steps of 4 and at least 12, see view/blocks.js for the kinds.
// rivers { path: [x, z, half width], depth, level, fords, lava }, bridges, ice { x, z, rx, rz }: frozen lakes. vents { x, z }: cracks that erupt.
// props: destructible scenery, see PROPS in config.js. weather: kind of storm. sight: share of the normal sight. edge: what lies beyond the border.

// A row of fence panels from a to b, each four metres long.
export const fence = (ax, az, bx, bz) => {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4)), yaw = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
  return Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return { type: 'fence', x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw }; });
};
export const row = (type, list, yaw = 0) => list.map(([x, z, y]) => ({ type, x, z, yaw: y ?? yaw }));
export const block = (kind, x, z, w, d, h, extra) => ({ kind, x, z, w, d, h, ...extra });

// Exits around an outpost: front and back first, then the corners.
const exits = (x, z) => [[0, 20], [0, -20], [-15, 18], [-15, -18], [15, 18], [15, -18]].map(([a, b]) => ({ x: x + a, z: z + b }));
export const site = (type, name, x, z = 0) => ({ type, name, x, z, ...(type === 'outpost' ? { exits: exits(x, z) } : {}) });
// The same site on both halves, with a name for each.
export const pair = (type, south, north, x, z) => [site(type, south, x, z), site(type, north, x, -z)];

export const SIZE = { halfX: 240, halfZ: 380, playX: 200, playZ: 340 }; // terrain extents and playable extents
// Every map starts with the same base, so nobody has to learn it again.
export const BASE = {
  spawn: { x: 0, z: 268 }, rally: { x: 0, z: 215 }, service: { x: -17, z: 283 }, // service: where damaged vehicles stop for repairs
  hq: { x: 0, z: 310 }, factory: { x: 60, z: 292 }, shieldgen: { x: -44, z: 304 },
  turrets: [{ x: -27, z: 248 }, { x: 27, z: 248 }], barriers: [{ x: -27, z: 235.5 }, { x: 27, z: 235.5 }],
  battery: { x: -56, z: 260 }, radar: { x: -68, z: 284 }, generator: { x: 34, z: 323 }, repairbay: { x: -33, z: 283 }, platform: { x: 0, z: 268 },
  exits: [{ x: 60, z: 268 }, { x: 49, z: 265 }, { x: 71, z: 265 }, { x: 60, z: 256 }],
};
export const HOME = { x: 0, z: 288, r: 72 }; // level ground under the base
// Concrete in front of the base, on every map.
export const OUTWORKS = row('barricade', [[-39, 226, 0.2], [-44.5, 224.5, 0.3], [-50, 222.5, 0.4], [39, 226, -0.2], [44.5, 224.5, -0.3], [50, 222.5, -0.4]]);
