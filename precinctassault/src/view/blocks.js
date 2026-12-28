// Draws the large buildings that cannot be destroyed (blocks of a map). Reads the terrain, never changes it.
// The height field below a building is a blunt pyramid: ground level on the outline, full height four metres further in. So a wall may only
// step back by p.free(y) at height y, otherwise that pyramid shows. The solid roof lies just above block.h, because shells stop there.
import * as THREE from 'three';
import { detailed } from './surface.js';
import { Part, wedge, cyl } from './models.js';

const random = (x, z) => { let s = (Math.round(x * 13 + z * 7919) + 77) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shade = (color, k) => new THREE.Color(color).multiplyScalar(k), blend = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const NEON = [0x35d0ff, 0xff4fa0, 0xffa63d, 0x6dffb0], WARM = 0xffc27a, COOL = 0xcfe2ff, RED = 0xff3a22, BLACK = 0x15161a, STEEL = 0x55585e;
const CARGO = [0xa8442f, 0x2f5d8a, 0x3d7a5a, 0xc98f2e, 0x8a8f96, 0x6b4a5e, 0xc9c7bc, 0x2f7f86];

function shape(P) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); return g; }
// Many boxes [x0, x1, y0, y1, z0, z1] in one geometry. faces: the sides that are drawn (right, left, top, bottom, front, back), hidden ones cost nothing.
function boxes(list, faces = 'rltfk') {
  const P = [], q = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) P.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); };
  for (const [a, b, c, d, e, f] of list) for (const s of faces) {
    if (s === 'r') q(b, c, f, b, c, e, b, d, e, b, d, f); else if (s === 'l') q(a, c, e, a, c, f, a, d, f, a, d, e);
    else if (s === 't') q(a, d, f, b, d, f, b, d, e, a, d, e); else if (s === 'b') q(a, c, e, b, c, e, b, c, f, a, c, f);
    else if (s === 'f') q(a, c, f, b, c, f, b, d, f, a, d, f); else q(b, c, e, a, c, e, a, d, e, b, d, e);
  }
  return shape(P);
}
// Skin over rings of points. Rings run from +z to +x when stacked upwards, from +y to +z when stacked along x, from +x to +y along z.
function loft(rings, start = false, end = true) {
  const P = [], n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = rings[i][j], b = rings[i][k], c = rings[i + 1][k], d = rings[i + 1][j]; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const s = rings[0], e = rings[rings.length - 1];
  for (let j = 1; j < n - 1; j++) { if (start) P.push(...s[0], ...s[j + 1], ...s[j]); if (end) P.push(...e[0], ...e[j], ...e[j + 1]); }
  return shape(P);
}
// Calls f(half length, distance from the middle, yaw, number) for the four walls of a box. Pieces are made for the wall that faces +z and turned into place.
const walls = (hw, hd, f) => { for (let i = 0; i < 4; i++) f(i % 2 ? hd : hw, i % 2 ? hw : hd, (i * Math.PI) / 2, i); };

class Kit extends Part {
  constructor(b, map, low, w = b.w, d = b.d) { super(b.kind); Object.assign(this, { hw: w / 2, hd: d / 2, h: b.h, low, map, r: random(b.x, Math.abs(b.z)), glass: [], tone: (map.tint && map.tint.house) || 0xd9b98c }); }
  free(y) { return (4 * (y - this.low)) / (this.h - this.low) - 0.12; }
  rnd(a, b) { return a + this.r() * (b - a); }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }
  c(color, k = 0.25) { return blend(color, this.tone, k); } // a little of the map in every wall
  pane(g, color, ...at) { return this.push(this.glass, g, color, at[0] || 0, at[1] || 0, at[2] || 0, at[3] || 0, at[4] || 0, at[5] || 0, 1); }
  shine(g, color, power, ...at) { return this.push(this.lit, g, color, at[0] || 0, at[1] || 0, at[2] || 0, at[3] || 0, at[4] || 0, at[5] || 0, power); }
  box(color, x0, x1, y0, y1, z0, z1, faces) { return this.add(boxes([[x0, x1, y0, y1, z0, z1]], faces), color); }
  // Straight bar between two points.
  beam(color, a, b, t = 0.2) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.BoxGeometry(t, t, v.length());
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize())); return this.add(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
}

// ---- pieces shared by several buildings

// Ground floor on the outline: shop windows between pillars, entrances with a canopy and a ledge on top.
function lobby(p, top, stone, lit, neon) {
  const { hw, hd } = p, trim = shade(stone, 0.62), face = Math.floor(p.r() * 2);
  p.box(stone, -hw - 0.04, hw + 0.04, p.low, top, -hd - 0.04, hd + 0.04, 'rlfk').box(trim, -hw - 0.4, hw + 0.4, top - 0.45, top + 0.05, -hd - 0.4, hd + 0.4, 'rltbfk');
  walls(hw, hd, (L, D, yaw, i) => {
    const n = Math.max(3, Math.round(L / 2)), W = (L * 2) / n, off = [], on = [], posts = [], door = i % 2 === face ? n >> 1 : -1;
    for (let k = 0; k < n; k++) {
      const x = -L + (k + 0.5) * W; if (k) posts.push([x - W / 2 - 0.3, x - W / 2 + 0.3, p.low, top - 0.45, D, D + 0.25]);
      if (k !== door) { (p.r() < lit ? on : off).push([x - W * 0.36, x + W * 0.36, 0.7, top - 1.1, D, D + 0.09]); continue; }
      p.add(boxes([[x - W * 0.62, x + W * 0.62, top - 1.75, top - 1.35, D, D + 0.54], [x - W * 0.5, x - W * 0.4, 0, top - 1.75, D, D + 0.4], [x + W * 0.4, x + W * 0.5, 0, top - 1.75, D, D + 0.4]], 'rltbf'), trim, 0, 0, 0, 0, yaw)
        .shine(boxes([[x - W * 0.38, x - 0.1, 0.1, top - 1.8, D, D + 0.1], [x + 0.1, x + W * 0.38, 0.1, top - 1.8, D, D + 0.1]], 'f'), WARM, 0.85, 0, 0, 0, 0, yaw).shine(boxes([[x - W * 0.55, x + W * 0.55, top - 1.65, top - 1.45, D, D + 0.58]], 'f'), neon, 2.2, 0, 0, 0, 0, yaw);
    }
    p.add(boxes(posts, 'rlf'), shade(stone, 0.85), 0, 0, 0, 0, yaw).pane(boxes(off, 'f'), 0x2a3842, 0, 0, 0, 0, yaw).shine(boxes(on, 'f'), WARM, 0.7, 0, 0, 0, 0, yaw);
  });
}

// Storeys of glass between floor slabs and piers. x, z: middle, hw, hd: half size of the glass, y0, y1: from, to, floor: height of a storey, slab, pier: thickness, gap: between piers, out: how far they stand out, lit: share of lit windows.
function storeys(p, o) {
  const { x: ox = 0, z: oz = 0, hw, hd, y0, y1, slab = 0.7, pier = 0.4, out = 0.3, lit = 0.2, wall, fin = wall, crown = 0 } = o, n = Math.max(1, Math.round((y1 - y0) / o.floor)), H = (y1 - y0) / n;
  p.pane(boxes([[-hw, hw, y0, y1, -hd, hd]], 'rlfk'), o.glass, ox, 0, oz);
  const busy = Array.from({ length: n }, () => (p.r() < 0.3 ? 2.2 : p.r() < 0.4 ? 0.25 : 1)); // whole floors work late, others are dark
  walls(hw, hd, (L, D, yaw) => {
    const m = Math.max(1, Math.round((L * 2) / o.gap)), W = (L * 2) / m, bars = [], posts = [], warm = [], cool = [], blind = [], cut = W > 2.6 ? 2 : 1, w = (W - pier - 0.24) / cut;
    for (let f = 0; f <= n; f++) bars.push([-L - out, L + out, Math.max(y0, y0 + f * H - slab / 2), Math.min(y1, y0 + f * H + slab / 2), D, D + out]);
    if (pier) for (let k = 0; k <= m; k++) posts.push([k ? -L + k * W - pier / 2 : -L - out * 0.9, k < m ? -L + k * W + pier / 2 : L + out * 0.9, y0, y1 + crown, D, D + out * (crown ? 1.3 : 0.9)]);
    for (let f = 0; f < n; f++) for (let k = 0; k < m; k++) for (let j = 0; j < cut; j++) {
      const v = p.r(), at = -L + k * W + pier / 2 + 0.12 + j * w, q = [at + 0.06, at + w - 0.06, y0 + f * H + slab / 2 + 0.12, y0 + (f + 1) * H - slab / 2 - 0.12, D, D + 0.05];
      if (v < lit * busy[f]) (v * 97 % 1 < 0.6 ? warm : cool).push(q); else if (v > 0.86) blind.push(q);
    }
    p.add(boxes(bars, 'rltbf'), wall, ox, 0, oz, 0, yaw).add(boxes(posts, crown ? 'rltfk' : 'rlf'), fin, ox, 0, oz, 0, yaw).pane(boxes(blind, 'f'), blend(o.glass, 0x9fb4c4, 0.45), ox, 0, oz, 0, yaw)
      .shine(boxes(warm, 'f'), WARM, 0.75, ox, 0, oz, 0, yaw).shine(boxes(cool, 'f'), COOL, 0.6, ox, 0, oz, 0, yaw);
  });
}

// Flat roof with a parapet.
function flat(p, x0, x1, z0, z1, y, color, edge = 0.9) {
  p.box(shade(color, 0.5), x0, x1, y - 0.1, y, z0, z1, 't');
  p.add(boxes([[x0, x1, y - 0.5, y + edge, z1 - 0.35, z1], [x0, x1, y - 0.5, y + edge, z0, z0 + 0.35], [x0, x0 + 0.35, y - 0.5, y + edge, z0 + 0.35, z1 - 0.35], [x1 - 0.35, x1, y - 0.5, y + edge, z0 + 0.35, z1 - 0.35]]), color);
}
// Machines on a roof, one per cell of a coarse grid, so they never touch.
function gear(p, x0, x1, z0, z1, y, n, metal = 0x9a9ea4) {
  const nx = Math.max(1, Math.floor((x1 - x0) / 5)), nz = Math.max(1, Math.floor((z1 - z0) / 5)), cells = Array.from({ length: nx * nz }, (_, i) => [x0 + ((i % nx) + 0.5) * ((x1 - x0) / nx), z0 + (((i / nx) | 0) + 0.5) * ((z1 - z0) / nz)]), dark = shade(metal, 0.4);
  for (let i = 0; i < n && cells.length; i++) {
    const [x, z] = cells.splice(Math.floor(p.r() * cells.length), 1)[0], k = Math.floor(p.r() * 5);
    if (k < 2) p.add(boxes([[x - 1.7, x + 1.7, y, y + 1.6, z - 1.1, z + 1.1]]), metal).add(boxes([[x - 1.4, x + 1.4, y + 0.35, y + 1.25, z - 1.16, z + 1.16]], 'fk'), dark).add(cyl(0.7, 0.7, 0.3, 8), dark, x - 0.75, y + 1.7, z).add(cyl(0.7, 0.7, 0.3, 8), dark, x + 0.75, y + 1.7, z);
    else if (k === 2) for (const s of [-1, 1]) p.add(cyl(0.45, 0.45, 1.8, 7), metal, x + s, y + 0.9, z).add(cyl(0.7, 0.55, 0.35, 7), dark, x + s, y + 1.9, z);
    else if (k === 3) { p.add(cyl(1.5, 1.5, 2.4, 9), shade(metal, 0.8), x, y + 2.1, z).add(cyl(0.2, 1.6, 0.7, 9), dark, x, y + 3.6, z); for (const s of [-1, 1]) p.box(dark, x + s - 0.12, x + s + 0.12, y, y + 1, z - 1, z + 1); }
    else p.add(cyl(0.12, 0.2, 2.2, 5), dark, x, y + 1.1, z).add(cyl(1.5, 0.35, 0.6, 9), 0xd8dade, x, y + 2.4, z, 0.7, p.rnd(0, 6)).add(boxes([[x - 1.2, x + 1.2, y, y + 0.7, z - 0.8, z + 0.8]]), metal);
  }
}
function mast(p, x, z, y, len) { p.add(cyl(0.07, 0.26, len, 5), STEEL, x, y + len / 2, z).add(boxes([[x - 0.7, x + 0.7, y + len * 0.55, y + len * 0.55 + 0.1, z - 0.07, z + 0.07], [x - 0.5, x + 0.5, y + len * 0.72, y + len * 0.72 + 0.1, z - 0.07, z + 0.07]], 'rltbfk'), STEEL).shine(new THREE.OctahedronGeometry(0.32), RED, 3, x, y + len + 0.2, z); }
// Advertising wall: bright fields, no letters.
function sign(p, x, y, z, w, h, yaw) {
  const a = p.pick(NEON), b = p.pick(NEON), lay = Math.floor(p.r() * 3), H = h / 2, W = w / 2, at = [x, y, z, 0, yaw, 0];
  p.add(boxes([[-W - 0.2, W + 0.2, -H - 0.2, H + 0.2, -0.2, 0.1]], 'rltbfk'), BLACK, ...at).add(boxes([[-W, W, -H, H, 0, 0.14]], 'f'), blend(BLACK, a, 0.1), ...at);
  const F = lay === 0 ? [[-W * 0.85, -W * 0.1, -H * 0.75, H * 0.75], [W * 0.05, W * 0.85, H * 0.2, H * 0.75], [W * 0.05, W * 0.6, -H * 0.3, H * 0.02], [W * 0.05, W * 0.75, -H * 0.75, -H * 0.5]] : lay === 1 ? [[-W * 0.85, W * 0.85, H * 0.35, H * 0.8], [-W * 0.85, W * 0.3, -H * 0.15, H * 0.15], [-W * 0.85, W * 0.6, -H * 0.8, -H * 0.4]] : [-0.75, -0.35, 0.05, 0.45].map((k, i) => [W * k, W * (k + 0.3), -H * 0.8, H * [0.1, 0.75, 0.4, 0.8][i]]);
  F.forEach(([x0, x1, y0, y1], i) => p.shine(boxes([[x0, x1, y0, y1, 0, 0.2]], 'f'), i % 2 ? b : a, i ? 0.9 : 1.25, ...at));
}

// ---- the buildings

function skyscraper(p) {
  const { hw, hd, h } = p, wall = p.c(p.pick([0xb4bac6, 0x8b93a2, 0x5d6472, 0xc4b6a6])), glass = p.pick([0x24404f, 0x2c4560, 0x33404c, 0x3a3f58]), neon = p.pick(NEON), top = h + 0.3, wide = hw > hd + 2, style = wide ? 1 : Math.floor(p.r() * 3), g = 5.2;
  lobby(p, g, shade(wall, 0.6), 0.55, neon);
  const a = Math.min(0.55, p.free(g)), W = hw - a, D = hd - a;
  if (style === 0) { // steps back twice, with a slim crown
    const y1 = g + (h - g) * 0.52, b = p.free(y1) - 0.4, floor = 3.3;
    storeys(p, { hw: W, hd: D, y0: g, y1, floor, gap: 3.6, wall, glass, lit: 0.26 }); flat(p, -W - 0.3, W + 0.3, -D - 0.3, D + 0.3, y1 + 0.05, wall, 0.5);
    storeys(p, { hw: hw - b, hd: hd - b, y0: y1, y1: top, floor, gap: 3.6, wall: shade(wall, 0.9), glass, lit: 0.26 }); flat(p, -hw + b - 0.3, hw - b + 0.3, -hd + b - 0.3, hd - b + 0.3, top + 0.05, wall);
    storeys(p, { hw: hw * 0.42, hd: hd * 0.42, y0: top, y1: top + 5.5, floor: 2.75, gap: 3, wall: shade(wall, 0.75), glass, lit: 0.35, pier: 0.3 }); flat(p, -hw * 0.42 - 0.3, hw * 0.42 + 0.3, -hd * 0.42 - 0.3, hd * 0.42 + 0.3, top + 5.55, wall, 0.5);
    walls(hw * 0.42 + 0.32, hd * 0.42 + 0.32, (L, d, yaw) => p.shine(boxes([[-L, L, top + 5.15, top + 5.4, d, d + 0.05]], 'f'), neon, 2, 0, 0, 0, 0, yaw)); mast(p, hw * 0.15, -hd * 0.1, top + 5.6, 9); gear(p, hw * 0.45, hw - b - 0.5, -hd + b + 1, hd - b - 1, top, 3); gear(p, -hw + b + 0.5, -hw * 0.45, -hd + b + 1, hd - b - 1, top, 3);
  } else if (style === 1) { // two slabs of different height, joined by a dark spine
    const s = p.r() < 0.5 ? 1 : -1, cut = hw * p.rnd(0.05, 0.3), up = top + 4.6, f2 = shade(wall, 0.72), L1 = (W + cut) / 2, L2 = (W - cut) / 2;
    storeys(p, { x: s * (L1 - W), hw: L1, hd: D - 0.1, y0: g, y1: top, floor: 3.2, gap: 4, slab: 1, pier: 0, wall, glass, lit: 0.24, out: 0.26 }); flat(p, s > 0 ? -W - 0.3 : -cut, s > 0 ? cut : W + 0.3, -D - 0.2, D + 0.2, top + 0.05, wall);
    storeys(p, { x: s * (W - L2), hw: L2, hd: D, y0: g, y1: up, floor: 3.2, gap: 2.7, slab: 0.45, pier: 0.5, out: 0.5, wall: f2, glass: shade(glass, 0.8), lit: 0.3 }); flat(p, s > 0 ? cut - 0.4 : -W - 0.5, s > 0 ? W + 0.5 : -cut + 0.4, -D - 0.5, D + 0.5, up + 0.05, f2);
    for (const e of [1, -1]) p.box(BLACK, s * cut - 0.75, s * cut + 0.75, g, up + 1.4, e > 0 ? D : -D - 0.55, e > 0 ? D + 0.55 : -D).shine(boxes([[s * cut - 0.16, s * cut + 0.16, g + 0.5, up + 1, -D - 0.6, D + 0.6]], 'fk'), neon, 1.7);
    gear(p, Math.min(-s * W + s, s * (cut - 1.5)), Math.max(-s * W + s, s * (cut - 1.5)), -D + 1, D - 1, top, 5); gear(p, Math.min(s * (cut + 1.5), s * (W - 1)), Math.max(s * (cut + 1.5), s * (W - 1)), -D + 1, 0, up, 2); mast(p, s * (W - 3), D - 4, up, 8);
  } else { // tall fins that grow over the roof
    storeys(p, { hw: W, hd: D, y0: g, y1: top, floor: 3.4, gap: 2.9, slab: 0.35, pier: 0.45, out: 0.5, wall: shade(wall, 0.55), fin: wall, glass, lit: 0.24, crown: 3.4 }); p.box(shade(wall, 0.4), -W, W, top - 0.1, top + 0.05, -D, D, 't');
    walls(W + 0.05, D + 0.05, (L, d, yaw) => { const y = g + (h - g) * 0.62; p.add(boxes([[-L - 0.55, L + 0.55, y, y + 1.5, d, d + 0.55]], 'rltbf'), shade(wall, 0.35), 0, 0, 0, 0, yaw).shine(boxes([[-L - 0.5, L + 0.5, y + 0.6, y + 0.85, d, d + 0.6]], 'f'), neon, 1.8, 0, 0, 0, 0, yaw).add(boxes([[-L, L, top + 2.6, top + 3, d - 0.1, d + 0.3]], 'rltbfk'), wall, 0, 0, 0, 0, yaw); });
    p.box(shade(wall, 0.5), -6, 6, top, top + 3.6, -5, 5).box(shade(wall, 0.4), -4, 1, top + 3.6, top + 5, -3, 3); mast(p, 3.5, 2, top + 3.6, 8); mast(p, -3, 0, top + 5, 5); gear(p, -W + 1, -7, -D + 1, D - 1, top, 3); gear(p, 7, W - 1, -D + 1, D - 1, top, 3);
  }
  if (style !== 1) { const f = p.r() < 0.5 ? 0 : 1, y = g + (h - g) * 0.3; for (const s of [0, 2]) { const yaw = ((f + s) * Math.PI) / 2, d = (f ? hw : hd) + 0.16; sign(p, Math.sin(yaw) * d + Math.cos(yaw) * 7, y + 2, Math.cos(yaw) * d - Math.sin(yaw) * 7, 7, 5, yaw); } }
}

function office(p) {
  const { hw, hd, h } = p, style = Math.floor(p.r() * 3), wall = p.c([p.pick([0xd2cfc6, 0xb9bec4]), p.pick([0x8f6a5a, 0x9c8570]), p.pick([0xc7b79c, 0x8d9aa3])][style], 0.2), g = 4.4, top = h + 0.3, a = Math.min(0.45, p.free(g)), W = hw - a, D = hd - a, neon = p.pick(NEON);
  lobby(p, g, shade(wall, 0.62), 0.45, neon);
  storeys(p, { hw: W, hd: D, y0: g, y1: top, floor: 3.3, lit: 0.2, wall, glass: 0x2b3a44, ...[{ slab: 1.6, pier: 0, gap: 3.2, out: 0.32 }, { slab: 1.3, pier: 1.2, gap: 3, out: 0.3, fin: shade(wall, 0.92) }, { slab: 0.9, pier: 0.7, gap: 4.4, out: 0.4, fin: shade(wall, 0.78) }][style] });
  flat(p, -W - 0.35, W + 0.35, -D - 0.35, D + 0.35, top + 0.05, wall);
  const s = p.r() < 0.5 ? 1 : -1, e = p.r() < 0.5 ? 1 : -1, x = s * (W - 3.2), z = e * (D - 3.2), core = shade(wall, 0.55); // stairwell on one corner
  p.box(core, x - 3.6, x + 3.6, g, top + 4, z - 3.6, z + 3.6).box(shade(core, 0.7), x - 3.8, x + 3.8, top + 3.7, top + 4.2, z - 3.8, z + 3.8, 'rltbfk');
  p.shine(boxes([[x - 0.3, x + 0.3, g + 1, top + 3, z - 3.65, z + 3.65]], e > 0 ? 'f' : 'k'), COOL, 0.9).shine(boxes([[x - 3.65, x + 3.65, g + 1, top + 3, z - 0.3, z + 0.3]], s > 0 ? 'r' : 'l'), COOL, 0.9);
  gear(p, s > 0 ? -W + 1.5 : -W + 8, s > 0 ? W - 8 : W - 1.5, -D + 1.5, D - 1.5, top, hw > 18 ? 9 : 6); mast(p, x, z, top + 4.2, 5);
  const y = top + 4.2, sx = -s * (W - 6.5); for (const k of [-3, 3]) p.box(STEEL, sx + k - 0.15, sx + k + 0.15, top, y, e * -(D - 1.3) - 0.15, e * -(D - 1.3) + 0.15); sign(p, sx, y, e * -(D - 1.1), 8, 4, e > 0 ? Math.PI : 0);
}

// Broken skyscraper: closed storeys below, open floors above, one corner that still stands and a missing corner.
function ruin(p) {
  const { hw, hd, h } = p, con = p.c(p.pick([0x8f8d89, 0x978a7c, 0x80858c]), 0.15), dust = shade(con, 0.6), top = h + 0.3, n = Math.max(3, Math.round(h / 3.4)), H = top / n, m = Math.ceil(n * 0.5), a = 0.45, W = hw - a, D = hd - a, sx = p.r() < 0.5 ? 1 : -1, sz = p.r() < 0.5 ? 1 : -1, ci = Math.min(3, p.free(m * H));
  const lost = (x, z, q) => x * -sx > hw - q && z * -sz > hd - q, at = (L, d, yaw, u) => [Math.sin(yaw) * d + Math.cos(yaw) * u, Math.cos(yaw) * d - Math.sin(yaw) * u];
  p.add(wedge(hw * 2 + 0.5, 2.8, hd * 2 + 0.5, (hw - 0.25) / (hw + 0.25), (hd - 0.25) / (hd + 0.25)), dust, 0, 0.9, 0).box(con, -W, W, p.low, m * H - 0.02, -D, D, 'rltfk').box(0x26272b, -hw + ci, hw - ci, m * H, top, -hd + ci, hd - ci, 'rlfk');
  walls(W, D, (L, d, yaw) => { // the closed storeys: dead windows, soot, a few fires
    const c = Math.max(3, Math.round((L * 2) / 3.6)), w = (L * 2) / c, hole = [], soot = [], board = [], sill = [], fire = [], posts = [];
    for (let k = 0; k <= c; k++) posts.push([-L + k * w - (k ? 0.35 : 0.25), -L + k * w + (k < c ? 0.35 : 0.25), 0, m * H - 0.4, d, d + 0.28]);
    for (let f = 0; f < m; f++) for (let k = 0; k < c; k++) {
      const x = -L + (k + 0.5) * w, y = f * H, v = p.r(); sill.push([x - w / 2, x + w / 2, y + H - 0.45, y + H - 0.05, d, d + 0.2]);
      if (v < 0.08) continue; hole.push([x - 1.15, x + 1.15, y + 1, y + H - 0.7, d, d + 0.04]);
      if (v > 0.9) fire.push([x - 0.9, x + 0.7, y + 1, y + 1.7, d, d + 0.08]); if (v > 0.7) soot.push([x - 1.3, x + 1.3, y + H - 0.7, y + H + 0.9, d, d + 0.03]); else if (v < 0.25) board.push([x - 1.2, x + 1.2, y + 1.3 + v * 2, y + 1.6 + v * 2, d, d + 0.1]);
    }
    p.add(boxes(posts, 'rlf'), shade(con, 0.88), 0, 0, 0, 0, yaw).add(boxes(sill, 'rltbf'), shade(con, 1.08), 0, 0, 0, 0, yaw).add(boxes(soot, 'f'), 0x2b2a2a, 0, 0, 0, 0, yaw).add(boxes(hole, 'f'), 0x101114, 0, 0, 0, 0, yaw).add(boxes(board, 'tbf'), 0x6d5a45, 0, 0, 0, 0, yaw).shine(boxes(fire, 'f'), 0xff6a1a, 1.3, 0, 0, 0, 0, yaw);
  });
  for (let f = m; f <= n; f++) { // open floors: torn slabs round a dark core
    const y = f * H; if (f === n) p.box(shade(con, 0.7), -hw + ci, hw - ci, top - 0.05, top, -hd + ci, hd - ci, 't');
    walls(hw, hd, (L, d, yaw) => {
      const c = Math.round((L * 2) / 2.7), w = (L * 2) / c, tiles = [], side = [], legs = [], panel = [], rod = []; let prev = ci;
      for (let k = 0; k < c; k++) {
        const x = -L + (k + 0.5) * w, [gx, gz] = at(L, d - 0.5, yaw, x), gone = lost(gx, gz, 5.5 + (f - m) * 1.5), inn = gone ? ci - 0.05 : p.r() < 0.2 ? p.rnd(0.8, ci - 0.4) : p.rnd(0.05, 0.4);
        tiles.push([gone && x < 0 && k < 3 ? Math.max(-L + ci, x - w / 2) : x - w / 2, gone && x > 0 && k > c - 4 ? Math.min(L - ci, x + w / 2) : x + w / 2, y - 0.45, y, d - ci - 0.05, d - inn]); if (Math.abs(inn - prev) > 0.02) { const X = inn < prev ? tiles[k][0] : tiles[k - 1][1]; side.push([X, X, y - 0.45, y, d - Math.max(inn, prev), d - Math.min(inn, prev), inn < prev]); } prev = inn; if (inn > 0.7) for (const j of [-0.5, 0.6]) rod.push([x + j, x + j + 0.08, y - 0.25, y - 0.18, d - inn, Math.min(d + 0.5, d - inn + p.rnd(0.3, 0.9))]);
        if (f < n && k % 2 === 0 && !gone && p.r() > 0.12) legs.push([x - 0.3, x + 0.3, y, y + H - 0.4, d - 1.1, d - 0.5]);
        if (f < n && !gone && p.r() < 0.35) legs.push([x - 0.1, x + 0.1, y, y + H - 0.4, d - ci, d - 1.2]); if (f < n && !gone && p.r() < 0.3) panel.push([x - w / 2, x + w / 2, y, y + p.rnd(0.8, H - 0.3), d - 0.75, d - 0.5]);
      }
      side.push([tiles[c - 1][1], tiles[c - 1][1], y - 0.45, y, d - ci, d - prev]); for (const q of ['l', 'r']) p.add(boxes(side.filter((v) => (q === 'l') === !!v[6]), q), con, 0, 0, 0, 0, yaw);
      p.add(boxes(tiles, 'tbf'), f % 2 ? con : shade(con, 0.9), 0, 0, 0, 0, yaw).add(boxes(legs, 'rlfk'), shade(con, 0.8), 0, 0, 0, 0, yaw).add(boxes(panel), shade(con, 1.05), 0, 0, 0, 0, yaw).add(boxes(rod, 'rlt'), 0x6a4334, 0, 0, 0, 0, yaw);
    });
  }
  const up = 3 + (p.r() < 0.5 ? 1 : 0); let lx = hw * p.rnd(1, 1.4), lz = hd * p.rnd(0.9, 1.3); // the corner that still stands
  for (let j = 0; j < up; j++) {
    const y = top + j * H, X = sx * hw, Z = sz * hd, X1 = X - sx * lx, Z1 = Z - sz * lz, legs = [], skin = [], sp = (u, v, g, k, q, e) => [Math.min(u, v), Math.max(u, v), g, k, Math.min(q, e), Math.max(q, e)];
    for (let x = 0.6; x < lx; x += 4.2) for (let z = 0.6; z < lz; z += 4.2) if ((x < 1 || z < 1) && p.r() > 0.1) legs.push(sp(X - sx * x, X - sx * (x + 0.6), y, y + H - 0.4, Z - sz * z, Z - sz * (z + 0.6)));
    for (let x = 0; x < lx - 2.6; x += 2.8) { if (p.r() < 0.75) skin.push(sp(X - sx * x, X - sx * (x + 2.8), y, y + 1.1, Z - sz * 0.2, Z - sz * 0.5)); if (p.r() < 0.6) skin.push(sp(X - sx * x, X - sx * (x + 0.8), y + 1.1, y + H - 0.4, Z - sz * 0.2, Z - sz * 0.5)); }
    for (let z = 0; z < lz - 2.6; z += 2.8) { if (p.r() < 0.75) skin.push(sp(X - sx * 0.2, X - sx * 0.5, y, y + 1.1, Z - sz * z, Z - sz * (z + 2.8))); if (p.r() < 0.6) skin.push(sp(X - sx * 0.2, X - sx * 0.5, y + 1.1, y + H - 0.4, Z - sz * z, Z - sz * (z + 0.8))); }
    const torn = []; for (let z = 0; z < lz; z += 2.2) torn.push(sp(X - sx * 0.1, X1 + sx * p.rnd(0, 3) + sx * (z / lz) * lx * 0.55, y + H - 0.4, y + H, Z - sz * z, Z - sz * Math.min(lz, z + 2.2)));
    const lip = []; torn.forEach((t, i) => { const e = (q) => (q ? (sx > 0 ? q[0] : q[1]) : X), me = e(t); for (const [n, z] of [[torn[i - 1], t[sz > 0 ? 5 : 4]], [torn[i + 1], t[sz > 0 ? 4 : 5]]]) { const to = n ? e(n) : X; if ((me - to) * sx < 0) lip.push([Math.min(me, to), Math.max(me, to), t[2], t[3], z, z]); } }); // edges only where a strip sticks out
    p.add(boxes(legs, 'rlfk'), shade(con, 0.8)).add(boxes(skin), con).add(boxes(lip, 'fk'), con).add(boxes(torn, 'rltb'), j % 2 ? con : shade(con, 0.9));
    for (let i = 0; i < 4; i++) { const t = torn[Math.floor(p.r() * torn.length)], x = sx > 0 ? t[0] : t[1], z = p.rnd(t[4], t[5]); p.beam(0x6a4334, [x, y + H - 0.2, z], [x - sx * p.rnd(0.6, 1.6), y + H - p.rnd(0, 0.9), z + p.rnd(-0.4, 0.4)], 0.08); }
    lx *= p.rnd(0.6, 0.78); lz *= p.rnd(0.6, 0.78);
  }
  p.add(new THREE.BoxGeometry(6.5, 0.45, 5), shade(con, 0.95), -sx * hw * 0.35, top + 1.5, sz * hd * 0.35, 0.3, 0.4, 0.42 * sx);
  const lump = (x, y, z, s) => p.add(wedge(s * 1.3, s * 0.8, s, 0.7, 0.75), shade(con, p.rnd(0.45, 0.95)), x, y, z, p.r() * 6, p.r() * 6, p.rnd(-0.5, 0.5));
  for (let i = 0; i < 20; i++) lump(p.rnd(-hw + 3.5, hw - 3.5), top + 0.2, p.rnd(-hd + 3.5, hd - 3.5), p.rnd(0.7, 2.2));
  walls(hw, hd, (L, d, yaw) => { for (let i = 0; i < L * 0.6; i++) { const s = p.rnd(0.9, 2.1), [x, z] = at(L, d + 0.35 - s * 0.62, yaw, p.rnd(-L + 0.9, L - 0.9)); lump(x, p.rnd(0.1, 1.9 - s * 0.4), z, s); } });
}

// Factory hall in two steps with saw-tooth roof, chimneys, silos and pipes on the ledge.
function plant(p) {
  const { hw, hd, h } = p, wall = p.c(p.pick([0x8a8d8c, 0x7f8a90, 0x9a8a72])), trim = p.pick([0xc4642a, 0x2f6f8a, 0xb8902c]), top = h + 0.3, y1 = h * 0.58, a = Math.min(2.2, p.free(y1)), W = hw - a, D = hd - a, up = shade(wall, 0.8), dark = shade(wall, 0.35);
  p.box(wall, -hw, hw, p.low, y1, -hd, hd, 'rltfk').box(up, -W, W, y1, top, -D, D, 'rltfk');
  walls(hw, hd, (L, d, yaw, i) => {
    const n = Math.round((L * 2) / 7), w = (L * 2) / n, ribs = [], posts = [], frame = [], gate = [], lamp = [], heat = [], bars = [], slit = [];
    for (let k = 0; k <= n; k++) posts.push([-L + k * w - (k ? 0.45 : 0.5), -L + k * w + (k < n ? 0.45 : 0.5), p.low, y1 + 0.35, d, d + 0.5]);
    for (let k = 0; k < n; k++) {
      const x = -L + (k + 0.5) * w, G = w * 0.33, v = (k + i) % 3;
      if (v === 0) { frame.push([x - G - 0.35, x - G, 0, 5.4, d, d + 0.35], [x + G, x + G + 0.35, 0, 5.4, d, d + 0.35], [x - G - 0.35, x + G + 0.35, 5, 5.4, d, d + 0.35]); if (p.r() < 0.45) { heat.push([x - G, x + G, 0.3, 5, d, d + 0.05]); for (let j = 1; j < 5; j++) bars.push([x - G + (j * G) / 2.5 - 0.09, x - G + (j * G) / 2.5 + 0.09, 0, 5, d, d + 0.18]); } else for (let j = 0; j < 6; j++) gate.push([x - G, x + G, j * 0.83 + 0.06, j * 0.83 + 0.8, d, d + 0.14]); lamp.push([x - 0.7, x + 0.7, 5.6, 5.85, d, d + 0.3]); }
      else { for (let j = 0; j < 4; j++) ribs.push([x - w * 0.34 + j * w * 0.2, x - w * 0.34 + j * w * 0.2 + 0.28, 1.1, y1 - 2, d, d + 0.16]); if (v === 1) for (const y of [2.6, 4.4]) slit.push([x - G, x + G, y, y + 0.9, d, d + 0.2]); }
    }
    p.add(boxes(ribs, 'rltf'), shade(wall, 0.9), 0, 0, 0, 0, yaw).add(boxes(posts), shade(wall, 0.66), 0, 0, 0, 0, yaw).add(boxes(frame, 'rltbf'), trim, 0, 0, 0, 0, yaw).add(boxes(gate, 'tbf'), shade(wall, 0.52), 0, 0, 0, 0, yaw).add(boxes(bars, 'rlf'), BLACK, 0, 0, 0, 0, yaw).add(boxes([[-L - 0.2, L + 0.2, p.low, 1, d, d + 0.22]], 'rltf'), dark, 0, 0, 0, 0, yaw).add(boxes([[-L - 0.25, L + 0.25, y1 - 1.8, y1 - 0.9, d, d + 0.3]], 'rltbf'), trim, 0, 0, 0, 0, yaw)
      .pane(boxes(slit, 'f'), 0x2a3438, 0, 0, 0, 0, yaw).shine(boxes(heat, 'f'), 0xff8a2a, 0.9, 0, 0, 0, 0, yaw).shine(boxes(lamp, 'rlbf'), WARM, 1.9, 0, 0, 0, 0, yaw);
  });
  walls(W, D, (L, d, yaw, i) => { // upper hall: long window band, pipes on the ledge below
    const n = Math.round((L * 2) / 2.4), w = (L * 2) / n, off = [], on = [], bars = [], feet = [], hot = p.rnd(0.2, 0.6), y = y1 + 1.6; for (let k = 0; k < n; k++) { const x = -L + k * w; (p.r() < hot ? on : off).push([x + 0.15, x + w - 0.15, y, top - 1.2, d, d + 0.05]); if (k) bars.push([x - 0.15, x + 0.15, y1, top, d, d + 0.18]); if (k % 4 === 2) feet.push([x - 0.2, x + 0.2, y1, y1 + 1.5, d + 0.3, d + a - 0.3]); }
    p.add(boxes(bars, 'rlf'), dark, 0, 0, 0, 0, yaw).add(boxes(feet, 'rltf'), STEEL, 0, 0, 0, 0, yaw).pane(boxes(off, 'f'), 0x2f3c42, 0, 0, 0, 0, yaw).shine(boxes(on, 'f'), 0xffa04a, 0.8, 0, 0, 0, 0, yaw).add(boxes([[-L - 0.3, L + 0.3, top - 0.5, top + 0.5, d - 0.1, d + 0.3]], 'rltbfk'), trim, 0, 0, 0, 0, yaw);
    const q = (rad, off2, yy, color) => p.add(cyl(rad, rad, L * 2 + a, 7).rotateZ(Math.PI / 2), color, Math.sin(yaw) * (d + off2), yy, Math.cos(yaw) * (d + off2), 0, yaw); if (a > 1.2) { q(0.42, a * 0.62, y1 + 0.75, i % 2 ? shade(trim, 0.8) : 0x9a9c9e); q(0.26, a * 0.3, y1 + 1.4, 0x6f7276); }
  });
  const split = W * 0.25, n = Math.max(2, Math.round((W + split) / 6)), T = (W + split - 1) / n; // saw-tooth roof on one part, machines on the other
  for (let i = 0; i < n; i++) { const x = -W + 0.8 + i * T, tri = (z) => [[x, top - 0.1, z], [x + T, top - 0.1, z], [x, top + 3, z]]; p.add(loft([tri(-D + 1), tri(D - 1)], true, true), i % 2 ? up : shade(wall, 0.7)); const m = Math.round(D / 1.6), k = (2 * D - 2) / m, cold = [], warm = []; for (let j = 0; j < m; j++) (p.r() < 0.4 ? warm : cold).push([x - 0.05, x, top + 0.5, top + 2.6, -D + 1 + j * k + 0.12, -D + 1 + (j + 1) * k - 0.12]); p.pane(boxes(cold, 'l'), 0x34464e).shine(boxes(warm, 'l'), 0xffb060, 0.7); }
  const x0 = split + 2, big = hw > 24, stack = (x, z, r, len) => { for (let i = 0; i < 5; i++) { const A = r * (1 - i * 0.07), B = r * (1 - (i + 1) * 0.07); p.add(cyl(B, A, len / 5, 12), i === 4 ? 0xb8402c : i === 3 ? 0xcfcac0 : i === 2 ? 0xb8402c : shade(wall, 0.62 + i * 0.05), x, top + (i + 0.5) * (len / 5), z); } p.add(cyl(r * 0.75, r * 0.72, 0.4, 12), BLACK, x, top + len, z).shine(cyl(r * 0.5, r * 0.5, 0.1, 8), 0xff7a30, 1.6, x, top + len + 0.22, z).shine(new THREE.OctahedronGeometry(0.3), RED, 3, x + r * 0.8, top + len + 0.5, z); };
  if (big) { stack(x0 + 2.5, -D + 5, 2, 15); stack(x0 + 9, -D + 5, 2, 15); stack(x0 + 2.5, -D + 12, 1.6, 11); }
  else { stack(x0 + 1.5, -D + 3.6, 1.3, 9); stack(x0 + 6, -D + 3.6, 1.3, 9); }
  const s = big ? 1 : 0.62, zs = D - 4.6 * s, silo = (x) => p.add(cyl(3.1 * s, 3.1 * s, 6.5 * s, 12), 0xaeb0ae, x, top + 3.25 * s, zs).add(cyl(0.5, 3.2 * s, 1.6 * s, 12), 0x85888a, x, top + 7.3 * s, zs).add(cyl(3.16 * s, 3.16 * s, 0.7 * s, 12), trim, x, top + 4.8 * s, zs); silo(x0 + 3.2 * s); silo(x0 + 10.2 * s);
  p.beam(0x7c7f82, [x0 + 3.2 * s, top + 8.2 * s, zs], [x0 + 10.2 * s, top + 8.2 * s, zs], 0.7).beam(0x7c7f82, [x0 + 3.2 * s, top + 7.9 * s, zs], [x0 + 2.5, top + 1, big ? -D + 14 : 0], 0.9); if (big) gear(p, x0 + 6, W - 1, -D + 9, D - 10, top, 4);
}

// Hall with a gabled or a round roof, always along x.
function warehouse(p) {
  const { hw, hd, h } = p, wall = p.c(p.pick([0x9aa4a8, 0xa87a58, 0x7f8f86])), roof = p.c(p.pick([0x6f7a80, 0x8c4a36, 0x5d6a62]), 0.15), round = p.r() < 0.5, trim = p.pick([0xd0a02c, 0xc4642a, 0x2f6f8a]), need = h + 0.35, t = 1 - 4 / hd;
  const e = h * (round ? 0.66 : 0.82), R = round ? e + (need - e) / Math.sqrt(1 - t * t) : e + ((need - e) * hd) / 4, N = round ? 8 : 2, prof = Array.from({ length: N + 1 }, (_, i) => { const z = round ? hd * Math.sin((i / N - 0.5) * Math.PI) : (i - 1) * hd; return [z, round ? e + (R - e) * Math.sqrt(Math.max(0, 1 - (z / hd) ** 2)) : i === 1 ? R : e]; }); // from the -z eave over the ridge to the +z eave
  const ring = (x) => [...prof.map(([z, y]) => [x, y, z]), [x, p.low, hd], [x, p.low, -hd]]; p.add(loft([ring(-hw), ring(hw)], true, true), wall);
  for (let i = 0; i < N; i++) { // roof plates with raised seams and a few skylights
    const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], l = Math.hypot(z1 - z0, y1 - y0) + (round ? 0.1 : 0.45), rx = -Math.atan2(y1 - y0, z1 - z0), k = round ? 0 : i ? 0.16 : -0.16, z = (z0 + z1) / 2 + k, y = (y0 + y1) / 2 - Math.abs(k) * 0.4, m = Math.round((hw * 2) / 4), seam = [];
    p.add(new THREE.BoxGeometry(hw * 2 + 0.7, 0.3, l), roof, 0, y, z, rx); for (let j = 0; j <= m; j++) { const x = -hw + (j * hw * 2) / m; seam.push([x - 0.1, x + 0.1, 0.1, 0.28, -l / 2, l / 2]); }
    p.add(boxes(seam, 'rlt'), shade(roof, 0.75), 0, y, z, rx);
    if (round ? i === 2 || i === 5 : true) for (let j = 1; j < m - 1; j += 3) { const x = -hw + ((j + 0.5) * hw * 2) / m, g = boxes([[x - 1.3, x + 1.3, 0.16, 0.24, -l * (round ? 0.4 : 0.25), l * (round ? 0.4 : 0.25)]], 'rltfk'); if (p.r() < 0.35) p.shine(g, WARM, 0.7, 0, y, z, rx); else p.pane(g, 0x3b4c55, 0, y, z, rx); }
  }
  for (let j = 0, m = Math.floor(hw / 5); j < m; j++) p.add(cyl(0.7, 0.7, 0.9, 8), 0x8b9094, -hw + ((j + 0.5) * hw * 2) / m, R + 0.4, 0).add(cyl(1, 0.9, 0.35, 8), shade(roof, 0.6), -hw + ((j + 0.5) * hw * 2) / m, R + 1, 0);
  walls(hw, hd, (L, d, yaw, i) => {
    const n = Math.max(1, Math.round((L * 2) / (i % 2 ? 9 : 8))), w = (L * 2) / n, H = Math.min(4.8, e - 1.2), G = Math.min(2.3, w * 0.32), ribs = [], leaf = [], frame = [], lamp = [], bump = [], pane = [], c = Math.round(L * 1.1);
    for (let k = 0; k <= c; k++) { const x = -L + (k * L * 2) / c; ribs.push([x - 0.1, x + 0.1, 0.9, e - 0.3, d, d + 0.1]); }
    for (let k = 0; k < n; k++) {
      const x = -L + (k + 0.5) * w; if (i % 2 === 0 && k % 2) { pane.push([x - 2, x - 0.1, e - 2.3, e - 1.1, d, d + 0.16], [x + 0.1, x + 2, e - 2.3, e - 1.1, d, d + 0.16]); frame.push([x - 2.2, x + 2.2, e - 2.55, e - 2.3, d, d + 0.3]); continue; }
      frame.push([x - G - 0.4, x - G, 0, H + 0.4, d, d + 0.4], [x + G, x + G + 0.4, 0, H + 0.4, d, d + 0.4], [x - G - 0.4, x + G + 0.4, H, H + 0.4, d, d + 0.55]); for (let j = 0; j < 7; j++) leaf.push([x - G, x + G, (j * H) / 7 + 0.05, ((j + 1) * H) / 7, d, d + 0.2]);
      lamp.push([x - 0.5, x + 0.5, H + 0.6, H + 0.8, d, d + 0.35]); for (let j = 0; j < 6; j += 2) bump.push([x - G + (j * G) / 3, x - G + ((j + 1) * G) / 3, 0.02, 0.6, d, d + 0.24]);
    }
    p.add(boxes(ribs, 'rlf'), shade(wall, 0.86), 0, 0, 0, 0, yaw).add(boxes([[-L - 0.15, L + 0.15, p.low, 0.95, d, d + 0.2]], 'rltf'), shade(wall, 0.42), 0, 0, 0, 0, yaw).add(boxes(leaf, 'tbf'), shade(trim, 0.6), 0, 0, 0, 0, yaw).add(boxes(frame, 'rltbf'), shade(wall, 0.5), 0, 0, 0, 0, yaw).add(boxes(bump, 'rltf'), 0xd8b02c, 0, 0, 0, 0, yaw)
      .pane(boxes(pane, 'f'), 0x2c3a42, 0, 0, 0, 0, yaw).shine(boxes(lamp, 'rlbf'), WARM, 1.9, 0, 0, 0, 0, yaw);
    if (i % 2) p.add(cyl(1.3, 1.3, 0.3, 10).rotateX(Math.PI / 2), shade(wall, 0.45), Math.sin(yaw) * (d + 0.05), e + (R - e) * 0.42, Math.cos(yaw) * (d + 0.05), 0, yaw).add(boxes([[-1, 1, e + (R - e) * 0.42 - 0.12, e + (R - e) * 0.42 + 0.12, d, d + 0.28]], 'tbf'), BLACK, 0, 0, 0, 0, yaw);
  });
}

// Round buildings leave the corners of the square ground uncovered: a low wall on the outline and slanted buttresses hide them. R: radius of the round part, k: share of it that is left at the height of the buttresses. Returns the height of the wall.
function corners(p, R, color, edge, k = 1) {
  const m = (p.h - p.low) / 4, H = p.hw, end = H - R * 0.7 * k, b = m + 0.35, y = end * m + 0.4, top = H - end + 0.05; p.box(color, -H - 0.15, H + 0.15, p.low, b, -H - 0.15, H + 0.15);
  p.add(wedge((H - 0.85) * 2, y - b, (H - 0.85) * 2, top / (H - 0.85), top / (H - 0.85)), shade(color, 0.86), 0, (b + y) / 2, 0); for (const u of [-1, 1]) for (const v of [-1, 1]) p.beam(edge, [u * (H - 0.85), b, v * (H - 0.85)], [u * top, y, v * top], 0.4);
  return b;
}

function tank(p) { // storage tank in a square concrete basin
  const { hw, h } = p, R = hw + 0.05, skin = p.c(p.pick([0xd4d0c4, 0xb9bfc0, 0xc08a58]), 0.2), band = p.pick([0xb8402c, 0x2f6f8a, 0xc98f2e]), con = p.c(0x8f8a80), top = h + 0.3, b = corners(p, R, con, shade(con, 0.55)), H = top - b, S = 28;
  p.add(cyl(R, R, H, S), skin, 0, b + H / 2, 0).add(cyl(R * 0.2, R + 0.1, 1.7, S), shade(skin, 0.8), 0, top + 0.85, 0).add(cyl(1, 1.2, 0.8, 8), STEEL, 0, top + 1.9, 0).add(cyl(R + 0.07, R + 0.07, H * 0.2, S), band, 0, b + H * 0.66, 0);
  for (const k of [0.18, 0.38, 0.52, 0.86, 0.985]) p.add(cyl(R + 0.14, R + 0.14, 0.2, S), shade(skin, 0.62), 0, b + H * k, 0);
  for (let i = 0; i < 8; i++) { const a = p.r() * 6.28, l = p.rnd(1, H * 0.4); p.add(boxes([[-0.35, 0.35, top - l, top - 0.1, 0, R + 0.03]], 'f'), blend(skin, 0x7a4a2c, 0.7), 0, 0, 0, 0, Math.round((a / 6.283) * S - 0.5) * (6.283185 / S) + 3.14159265 / S); }
  const N = 34, face = Math.floor(p.r() * 4) * Math.PI * 0.5; let last = null; // stairs in two flights between two buttresses
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = face + (1 - Math.abs(1 - t * 2) * 2) * 0.6, y = b + t * (H - 0.1) + 0.1, P = (r, q) => [Math.sin(a) * r, y + q, Math.cos(a) * r]; p.add(boxes([[-0.42, 0.42, y - 0.14, y, R - 0.2, R + 0.5]], 'rltbf'), 0x44474a, 0, 0, 0, 0, a);
    if (i % 2 === 0) { if (i) p.beam(0xd0a02c, last, P(R + 0.44, 1.1), 0.09); p.beam(0xd0a02c, P(R + 0.44, 0), P(R + 0.44, 1.1), 0.08); last = P(R + 0.44, 1.1); }
  }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283185, c = ((i + 1) / 20) * 6.283185, r = R - 0.3; p.beam(0xd0a02c, [Math.sin(a) * r, top + 1.1, Math.cos(a) * r], [Math.sin(c) * r, top + 1.1, Math.cos(c) * r], 0.1).beam(0xd0a02c, [Math.sin(a) * r, top, Math.cos(a) * r], [Math.sin(a) * r, top + 1.1, Math.cos(a) * r], 0.08); }
  walls(hw, hw, (L, d, yaw, i) => { // basin wall: hazard stripes, pipes with valves, lamps
    const st = [], sup = []; for (let x = -L + 0.4; x < L - 0.8; x += 1.6) st.push([x, x + 0.8, b - 0.75, b - 0.3, d, d + 0.19]); for (let x = -L + 1; x < L; x += (L * 2 - 2) / 4) sup.push([x - 0.3, x + 0.3, p.low, b - 1, d, d + 0.45]);
    p.add(boxes(st, 'f'), 0xc9a02e, 0, 0, 0, 0, yaw).add(boxes(sup, 'rltf'), shade(con, 0.78), 0, 0, 0, 0, yaw); if (i % 2) return;
    const at = (x, y, e) => [Math.sin(yaw) * e + Math.cos(yaw) * x, y, Math.cos(yaw) * e - Math.sin(yaw) * x, 0, yaw]; p.add(cyl(0.3, 0.3, L * 1.5, 8).rotateZ(Math.PI / 2), 0x8f3a2a, ...at(0, 1.3, d + 0.28)).add(cyl(0.3, 0.3, 1.6, 8), 0x8f3a2a, ...at(L * 0.4, 0.6, d + 0.28)).add(new THREE.TorusGeometry(0.42, 0.08, 4, 10), 0xd0a02c, ...at(L * 0.15, 1.3, d + 0.5)).shine(boxes([[-0.4, 0.4, b - 1.4, b - 1.15, d, d + 0.4]], 'rlbf'), WARM, 2, 0, 0, 0, 0, yaw);
  });
}

// One shipping container along x. open: the sides nobody stands against.
function cargo(p, x0, x1, y0, y1, z0, z1, color, open) {
  if (!open) return; const c = p.c(color, 0.12), n = Math.round((x1 - x0) / 0.95), dark = shade(c, 0.6), ribs = [], g = 0.05, ends = ['f', 'k'].filter((s) => open.includes(s)), rails = [];
  p.add(boxes([[x0 + g, x1 - g, y0 + 0.02, y1 - 0.04, z0 + g, z1 - g]], open), c); for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; ribs.push([x - 0.16, x + 0.16, y0 + 0.28, y1 - 0.25, z0 - 0.02, z1 + 0.02]); }
  for (const e of ends) { const [a, b] = e === 'f' ? [z1 - 0.12, z1 + 0.04] : [z0 - 0.04, z0 + 0.12]; for (const y of [y0 + 0.02, y1 - 0.2]) rails.push([x0, x1, y, y + 0.2, a, b]); }
  if (ends.length) p.add(boxes(ribs, 'rl' + ends.join('')), shade(c, 0.86)).add(boxes(rails, 'tb' + ends.join('')), dark).add(boxes([[x0, x0 + 0.2, y0, y1, z0 - 0.04, z1 + 0.04], [x1 - 0.2, x1, y0, y1, z0 - 0.04, z1 + 0.04]], 'rl' + ends.join('') + (open.includes('t') ? 't' : '')), dark);
  for (const [s, x, k] of [['r', x1 - g, 1], ['l', x0 + g, -1]]) if (open.includes(s)) { const rods = [0.2, 0.4, 0.6, 0.8].map((t) => { const z = z0 + (z1 - z0) * t; return [Math.min(x, x + k * 0.08), Math.max(x, x + k * 0.08), y0 + 0.2, y1 - 0.2, z - 0.05, z + 0.05]; }), mid = (z0 + z1) / 2; p.add(boxes(rods, s + 'fk'), blend(c, 0xc9c7bc, 0.4)).add(boxes([[Math.min(x, x + k * 0.03), Math.max(x, x + k * 0.03), y0 + 0.1, y1 - 0.1, mid - 0.05, mid + 0.05]], s), BLACK); }
}
// Blocks of containers. high(i, j): how many lie on top of each other in column i, row j. Only sides that can be seen are drawn.
function piles(p, xs, z0, wide, rows, y0, tall, high) {
  const at = (i, j) => (i < 0 || j < 0 || i >= xs.length || j >= rows ? 0 : H[i][j]), H = xs.map((_, i) => Array.from({ length: rows }, (_, j) => high(i, j)));
  xs.forEach(([x0, x1, gap], i) => { for (let j = 0; j < rows; j++) for (let k = 0; k < H[i][j]; k++) cargo(p, x0, x1, y0 + k * tall, y0 + (k + 1) * tall, z0 + j * wide, z0 + (j + 1) * wide, p.pick(CARGO), (gap || at(i + 1, j) <= k ? 'r' : '') + (gap || at(i - 1, j) <= k ? 'l' : '') + (at(i, j) - 1 <= k ? 't' : '') + (at(i, j + 1) <= k ? 'f' : '') + (at(i, j - 1) <= k ? 'k' : '')); });
}
function stack(p) {
  const { hw, hd, h } = p, n = Math.max(1, Math.round((hw * 2) / 12)), L = (hw * 2) / n, rows = Math.max(1, Math.round((hd * 2) / 2.42)), wide = (hd * 2) / rows, layers = Math.ceil(h / 2.75), tall = (h + 0.2) / layers;
  p.box(0x3a3a38, -hw - 0.25, hw + 0.25, p.low, 0.12, -hd - 0.25, hd + 0.25); // the rows on the edge may miss their top container, the ground is still covered there
  piles(p, Array.from({ length: n }, (_, i) => [-hw + i * L, -hw + (i + 1) * L]), -hd, wide, rows, 0.1, tall, (i, j) => (j === 0 || j === rows - 1 ? layers - (p.r() < 0.45 && p.free((layers - 1) * tall) > wide ? 1 : 0) : layers + (p.r() < 0.35 ? 1 : 0)));
}

function bunker(p) { // low concrete with firing slits
  const { hw, hd, h } = p, con = p.c(0x8d8a80, 0.35), dark = shade(con, 0.45), top = h + 0.25, i = Math.min(1.3, p.free(top)), tx = (hw + 0.4 - i) / (hw + 0.4), tz = (hd + 0.4 - i) / (hd + 0.4);
  p.add(wedge(hw * 2 + 0.8, top + 0.5, hd * 2 + 0.8, tx, tz), con, 0, (top - 0.5) / 2, 0).add(wedge((hw - i) * 2 + 1.5, 0.75, (hd - i) * 2 + 1.5, 0.93, 0.91), shade(con, 0.8), 0, top + 0.2, 0);
  walls(hw, hd, (L, d, yaw, k) => { // the walls lean back: pieces follow them by their height
    const lean = (y) => d + 0.4 - (i * (y + 0.5)) / (top + 0.5), y = h * 0.56, S = L * 0.62; p.add(boxes([[-S - 0.5, S + 0.5, y + 0.85, y + 1.25, lean(y) - 1.5, lean(y) + 0.28], [-S - 0.5, -S, y - 0.3, y + 0.85, lean(y) - 1.5, lean(y) + 0.2], [S, S + 0.5, y - 0.3, y + 0.85, lean(y) - 1.5, lean(y) + 0.2], [-S - 0.5, S + 0.5, y - 0.55, y - 0.3, lean(y) - 1.5, lean(y) + 0.3]], 'rltbf'), shade(con, 0.82), 0, 0, 0, 0, yaw).add(boxes([[-S, S, y - 0.3, y + 0.85, lean(y) - 1.2, lean(y) + 0.06]], 'f'), 0x0c0c0e, 0, 0, 0, 0, yaw).shine(boxes([[-S * 0.7, -S * 0.7 + 0.5, y + 0.1, y + 0.4, lean(y) - 1, lean(y) + 0.1], [S * 0.7 - 0.5, S * 0.7, y + 0.1, y + 0.4, lean(y) - 1, lean(y) + 0.1]], 'f'), 0xff5a2a, 1.6, 0, 0, 0, 0, yaw);
    if (k === 1) p.add(boxes([[-1.2, 1.2, 0, 2.1, d - 1, lean(1) + 0.3]], 'rltf'), dark, 0, 0, 0, 0, yaw);
    for (let j = 0; j < 2; j++) for (let u = -L * 0.92 + j * 0.5; u < L * 0.92; u += 1.02) { if (k === 1 && Math.abs(u) < 1.8) continue; const e = lean(0.4 + j * 0.4) + 0.02 - j * 0.06; p.add(boxes([[-0.48, 0.48, 0, 0.4, -0.3, 0.2]], 'rltf'), blend(0xa08c62, con, 0.3).multiplyScalar(p.rnd(0.8, 1.05)), Math.sin(yaw) * e + Math.cos(yaw) * u, j * 0.4, Math.cos(yaw) * e - Math.sin(yaw) * u, 0, yaw + p.rnd(-0.1, 0.1)); } // sandbags
  });
  const y = top + 0.55; p.add(cyl(1.5, 1.8, 0.7, 8), dark, -hw * 0.35, y + 0.3, 0).add(cyl(1.15, 1.35, 0.5, 8), con, -hw * 0.35, y + 0.85, 0).shine(boxes([[-hw * 0.35 - 0.7, -hw * 0.35 + 0.7, y + 0.75, y + 0.95, -1.33, 1.33]], 'fk'), 0xff5a2a, 1.4);
  for (const x of [0.15, 0.32]) p.add(cyl(0.32, 0.32, 1, 7), STEEL, hw * x, y + 0.4, -hd * 0.3).add(cyl(0.5, 0.4, 0.3, 7), dark, hw * x, y + 1, -hd * 0.3); p.box(shade(con, 0.6), hw * 0.45, hw * 0.45 + 1.8, y - 0.1, y + 0.45, 0, 1.8); mast(p, hw * 0.6, -hd * 0.4, y - 0.1, 5);
}

const SNOW = 0xf2f7fb;
// Snow lying on a flat piece: soft edge, a little uneven.
function snow(p, x0, x1, z0, z1, y, t = 0.35) { p.add(wedge(x1 - x0, t, z1 - z0, 1 - 0.7 / (x1 - x0), 1 - 0.7 / (z1 - z0)), SNOW, (x0 + x1) / 2, y + t / 2, (z0 + z1) / 2); }

function dome(p) { // research dome on a round drum, with a slit like an observatory
  const { hw, h } = p, R = hw + 0.05, white = 0xdfe6ea, hull = p.pick([0xc8542e, 0x2f6f9a, 0xd09a2c]), k = h * 0.52, b = corners(p, R, p.c(0x8f99a2, 0.4), hull, 0.92), r1 = hw - 4, H = (h + 0.35 - k) / Math.sqrt(1 - 2 * (r1 / R) ** 2), S = 20, up = [0, 0.2, 0.42, 0.66, 0.86, 1].map((t) => t * Math.PI * 0.5);
  const ring = (a, e = 0) => Array.from({ length: S }, (_, i) => { const t = (i / S) * Math.PI * 2; return [Math.sin(t) * Math.cos(a) * (R + e), k + Math.sin(a) * (H + e), Math.cos(t) * Math.cos(a) * (R + e)]; });
  p.add(cyl(R, R, k - 0.2, S), hull, 0, (k + 0.2) / 2, 0).add(cyl(R + 0.25, R + 0.25, 0.5, S), shade(white, 0.7), 0, k, 0).add(loft([ring(0), ring(up[1]), ring(up[2])]), white).add(loft([ring(up[2] - 0.12, 0.1), ring(up[2], 0.42), ring(up[3], 0.42), ring(up[4], 0.4), ring(Math.PI * 0.499, 0.36)]), SNOW);
  for (let i = 0; i < S; i++) { const t = ((i + 0.5) / S) * Math.PI * 2, q = R * 0.985, on = p.r() < 0.6, g = boxes([[-R * 0.11, R * 0.11, b + 0.35, k - 0.5, 0, q + 0.12]], 'f'); if (on) p.shine(g, 0xffd08a, 1.2, 0, 0, 0, 0, t); else p.pane(g, 0x24343e, 0, 0, 0, 0, t); if (i % 2 === 0) for (let j = 0; j < 2; j++) { const P = (a) => [Math.sin(t + Math.PI / S) * Math.cos(a) * (R + 0.02), k + Math.sin(a) * (H + 0.02), Math.cos(t + Math.PI / S) * Math.cos(a) * (R + 0.02)]; p.beam(shade(hull, 0.9), P(up[j]), P(up[j + 1]), 0.26); } }
  const yaw = p.pick([0, 0.5, 1, 1.5]) * Math.PI, slit = []; for (let i = 0; i <= 6; i++) { const a = 0.12 + (i / 6) * 1.5; slit.push([Math.cos(a) * (R + 0.5), k + Math.sin(a) * (H + 0.55)]); } // dark slit with bright rails, runs from the rim to the top
  for (let i = 0; i < 6; i++) { const [z0, y0] = slit[i], [z1, y1] = slit[i + 1], l = Math.hypot(z1 - z0, y1 - y0) + 0.12, a = Math.atan2(z0 - z1, y1 - y0), at = [(Math.sin(yaw) * (z0 + z1)) / 2, (y0 + y1) / 2, (Math.cos(yaw) * (z0 + z1)) / 2], turn = (g) => g.rotateX(-a); p.add(turn(boxes([[-R * 0.13, R * 0.13, -l / 2, l / 2, -0.3, 0.05]], 'rltbf')), 0x1a242c, ...at, 0, yaw).add(turn(boxes([[-R * 0.13 - 0.3, -R * 0.13, -l / 2, l / 2, -0.4, 0.3], [R * 0.13, R * 0.13 + 0.3, -l / 2, l / 2, -0.4, 0.3]], 'rltbf')), hull, ...at, 0, yaw); }
  walls(hw, hw, (L, d, w, i) => { p.add(boxes([[-L - 0.2, L + 0.2, p.low, 0.8, d, d + 0.35]], 'rltf'), SNOW, 0, 0, 0, 0, w); if (i % 2 === 0) p.add(boxes([[-1.5, 1.5, 0, 3, d - 1, d + 0.5]], 'rltf'), 0xaab4ba, 0, 0, 0, 0, w).add(boxes([[-1, 1, 0.1, 2.5, d, d + 0.56]], 'f'), shade(hull, 0.8), 0, 0, 0, 0, w).shine(boxes([[-1.2, 1.2, 2.65, 2.85, d, d + 0.58]], 'f'), 0xffd08a, 2.2, 0, 0, 0, 0, w); });
}

function station(p) { // polar station: a row of rounded modules in signal colours
  const { hw, hd, h } = p, top = h + 0.3, k = h * 0.58, c = Math.min(1.6, p.free(top) * 0.45), hull = p.pick([[0xc8482a, 0xd8dee2], [0x2a5f96, 0xd8dee2], [0xd8dee2, 0xc8482a]]), n = Math.max(2, Math.round((hw * 2) / 8)), w = (hw * 2) / n, dark = 0x4a545c;
  const ring = (x, e = 0) => [[x, top + e, hd - c + e * 0.4], [x, k, hd + e], [x, 0.9, hd + e], [x, p.low, hd - 0.0 + e], [x, p.low, -hd - e], [x, 0.9, -hd - e], [x, k, -hd - e], [x, top + e, -hd + c - e * 0.4]];
  for (let i = 0; i < n; i++) {
    const x0 = -hw + i * w, x1 = x0 + w, col = hull[i % 2], win = [], on = []; p.add(loft([ring(x0), ring(x1)], i === 0, i === n - 1), col).add(loft([ring(x0 - (i ? 0.3 : 0), 0.22), ring(x0 + 0.35, 0.22)].map((q) => (i ? q : q.map(([x, y, z]) => [x + 0.12, y, z]))), true, true), dark); if (i === n - 1) p.add(loft([ring(x1 - 0.45, 0.22), ring(x1 - 0.12, 0.22)], true, true), dark);
    for (let j = 0; j < 3; j++) { const x = x0 + 1 + j * ((w - 2) / 3), q = [x + 0.15, x + (w - 2) / 3 - 0.15, k - 1.7, k - 0.35]; (p.r() < 0.6 ? on : win).push([...q, hd, hd + 0.08], [...q, -hd - 0.08, -hd]); }
    p.pane(boxes(win, 'fk'), 0x22323c).shine(boxes(on, 'fk'), 0xffd08a, 1.1).add(boxes([[x0 + 0.8, x1 - 0.6, k - 2, k - 1.75, -hd - 0.22, hd + 0.22], [x0 + 0.8, x1 - 0.6, k - 0.3, k - 0.1, -hd - 0.22, hd + 0.22]], 'rltbfk'), dark); snow(p, x0 + 0.5, x1 - 0.1, -hd + c - 0.5, hd - c + 0.5, top - 0.02, p.rnd(0.35, 0.6));
  }
  p.add(boxes([[-hw - 0.3, hw + 0.3, p.low, 0.75, -hd - 0.45, hd + 0.45]], 'rltfk'), SNOW);
  for (const s of [-1, 1]) { const x = s * hw, f = s > 0 ? 'r' : 'l', q = (a, b) => [Math.min(x + s * a, x + s * b), Math.max(x + s * a, x + s * b)]; p.add(boxes([[...q(-0.5, 0.5), 0, 3.1, -1.6, 1.6]], 'rltfk'), dark).add(boxes([[...q(0, 0.56), 0.2, 2.6, -1.1, 1.1]], f), hull[1]).shine(boxes([[...q(0, 0.58), 2.72, 2.92, -1.2, 1.2]], f), 0xffd08a, 2.2).pane(boxes([[...q(0, 0.1), k - 1.6, k - 0.4, -hd + 1.4, -2.2], [...q(0, 0.1), k - 1.6, k - 0.4, 2.2, hd - 1.4]], f), 0x22323c); }
  const s = p.r() < 0.5 ? 1 : -1, y = top + 0.4; p.add(cyl(1.3, 1.6, 0.8, 10), dark, s * hw * 0.55, y + 0.4, 0).add(new THREE.IcosahedronGeometry(2.1, 1), 0xe8eef2, s * hw * 0.55, y + 2.4, 0); mast(p, -s * hw * 0.2, hd * 0.25, y - 0.2, 7); // radome, mast, dish, exhausts
  p.add(cyl(0.16, 0.24, 1.8, 6), dark, -s * hw * 0.65, y + 0.8, -hd * 0.1).add(cyl(1.8, 0.4, 0.7, 10), 0xe0e6ea, -s * hw * 0.65, y + 2, -hd * 0.1, 0.8, 0.6); for (const e of [-1, 0, 1]) p.add(cyl(0.25, 0.25, 1.5, 6), 0x8a949a, s * hw * 0.12 + e * 0.9, y + 0.6, -hd * 0.35).add(cyl(0.4, 0.3, 0.25, 6), dark, s * hw * 0.12 + e * 0.9, y + 1.4, -hd * 0.35);
}

const LANTERN = 33; // height of the lamp above the ground in a lighthouse of 26 m
function lighthouse(p) {
  const { hw, h } = p, stone = p.c(0xb8ab96, 0.2), white = 0xe9e6dc, red = 0xb8352a, k = h / 26, S = 16, g = 5.6 * k, m = 11.4 * k, end = 30 * k, R = (y) => (y < 9.8 * k ? hw + 0.3 : hw + 0.3 - ((hw + 0.3) - hw * 0.5) * ((y - 9.8 * k) / (end - 9.8 * k)));
  p.box(white, -hw - 0.2, hw + 0.2, p.low, g, -hw - 0.2, hw + 0.2, 'rlfk').box(red, -hw - 0.5, hw + 0.5, g - 0.1, g + 0.35, -hw - 0.5, hw + 0.5, 'rltbfk').box(shade(stone, 0.6), -hw - 0.4, hw + 0.4, p.low, 0.9, -hw - 0.4, hw + 0.4); // keeper's house around the foot
  p.add(wedge(hw * 1.78, m - g, hw * 1.78, 0.86, 0.86), stone, 0, (g + m) / 2, 0); const cuts = [g, 9.8 * k, 14.2 * k, 18.4 * k, 22.4 * k, 26.3 * k, end]; for (let i = 0; i < 6; i++) p.add(cyl(R(cuts[i + 1]), R(cuts[i]), cuts[i + 1] - cuts[i], S), i % 2 ? red : white, 0, (cuts[i] + cuts[i + 1]) / 2, 0);
  walls(hw, hw, (L, d, yaw, i) => {
    const win = [], on = [], fr = []; for (const x of [-0.62, 0.62]) { (p.r() < 0.6 ? on : win).push([x * L - 0.7, x * L + 0.7, 1.9, 3.7, d, d + 0.26]); fr.push([x * L - 0.95, x * L + 0.95, 1.6, 1.9, d, d + 0.5], [x * L - 0.95, x * L + 0.95, 3.7, 3.95, d, d + 0.45]); } p.add(boxes([[-L - 0.35, -L + 0.5, 0, g, d, d + 0.4], [L - 0.5, L + 0.35, 0, g, d, d + 0.4]], 'rlf'), stone, 0, 0, 0, 0, yaw).pane(boxes(win, 'f'), 0x2a3a44, 0, 0, 0, 0, yaw).shine(boxes(on, 'f'), WARM, 0.9, 0, 0, 0, 0, yaw).add(boxes(fr, 'rltbf'), stone, 0, 0, 0, 0, yaw);
    if (i % 2 === 0) p.add(boxes([[-1.1, 1.1, 0, 3.3, d, d + 0.4]], 'rltf'), stone, 0, 0, 0, 0, yaw).add(boxes([[-0.75, 0.75, 0, 2.8, d, d + 0.46]], 'f'), 0x3f5a4a, 0, 0, 0, 0, yaw).shine(boxes([[-0.3, 0.3, 3.5, 3.8, d, d + 0.45]], 'rlbf'), WARM, 2, 0, 0, 0, 0, yaw);
  });
  for (let i = 0; i < 5; i++) { const y = (12 + i * 3.6) * k, a = i * 1.35 + 0.4, r = R(y) + 0.02; p.add(boxes([[-0.55, 0.55, y - 0.9, y + 0.9, 0, r + 0.12]], 'rltbf'), stone, 0, 0, 0, 0, a).shine(boxes([[-0.32, 0.32, y - 0.65, y + 0.65, 0, r + 0.16]], 'f'), WARM, 0.9, 0, 0, 0, 0, a); }
  const G = hw * 0.74; p.add(cyl(G, hw * 0.5, 1, S), stone, 0, end + 0.1, 0).add(cyl(G + 0.15, G + 0.15, 0.3, S), 0x4a4e52, 0, end + 0.7, 0); // gallery with railing, lantern, dome
  for (let i = 0; i < S; i++) { const a = (i / S) * 6.283185, c = ((i + 1) / S) * 6.283185, P = (t, y) => [Math.sin(t) * G, end + y, Math.cos(t) * G]; p.beam(0x2e3236, P(a, 0.8), P(a, 1.9), 0.09).beam(0x2e3236, P(a, 1.9), P(c, 1.9), 0.1).beam(0x2e3236, P(a, 1.35), P(c, 1.35), 0.06); }
  const y = end + 0.8, r = hw * 0.36; p.add(cyl(r + 0.15, r + 0.15, 0.7, 12), red, 0, y + 0.35, 0).shine(cyl(r * 0.45, r * 0.45, 2.4, 8), 0xfff0c0, 3, 0, y + 2, 0).add(cyl(r + 0.4, r + 0.5, 0.3, 12), red, 0, y + 3.4, 0).add(cyl(0.3, r + 0.3, 1.6, 12), red, 0, y + 4.3, 0).add(new THREE.SphereGeometry(0.4, 8, 6), 0x2e3236, 0, y + 5.3, 0).add(cyl(0.04, 0.07, 2, 4), 0x2e3236, 0, y + 6.4, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283185; p.beam(0x2e3236, [Math.sin(a) * r, y + 0.7, Math.cos(a) * r], [Math.sin(a) * r, y + 3.3, Math.cos(a) * r], 0.12); }
}

function ship(p) { // container ship, bow at +x. The hull stays blunt below, because the ground under it is
  const { hw, hd, h } = p, hull = p.pick([0x23405e, 0x2e4a3c, 0x5a2a28]), deck = 5.2, L = hw, B = hd, white = 0xdcdcd4;
  const low = [[-L - 0.4, B - 0.7], [-L + 0.4, B + 0.2], [L - 4.5, B + 0.2], [L - 0.8, B - 1], [L + 0.5, B - 5], [L + 0.5, 5 - B], [L - 0.8, 1 - B], [L - 4.5, -B - 0.2], [-L + 0.4, -B - 0.2], [-L - 0.4, 0.7 - B]], high = [[-L - 0.5, B - 0.7], [-L + 0.4, B + 0.4], [L - 7, B + 0.4], [L - 2.2, B - 2.4], [L + 0.55, 0.9], [L + 0.55, -0.9], [L - 2.2, 2.4 - B], [L - 7, -B - 0.4], [-L + 0.4, -B - 0.4], [-L - 0.5, 0.7 - B]];
  const ring = (t, y, e = 0) => low.map(([x, z], i) => [x + (high[i][0] - x) * t + Math.sign(x) * e, y, z + (high[i][1] - z) * t + Math.sign(z) * e]);
  p.add(loft([ring(0, p.low - 0.4), ring(0, -0.2)], false, false), 0x8a2f26).add(loft([ring(0, -0.2, 0.03), ring(0.04, 0.12, 0.03)], false, false), white).add(loft([ring(0.04, 0.12), ring(0.5, 2.8), ring(1, deck)], false, true), hull).add(loft([ring(0.97, deck - 0.5, 0.06), ring(1, deck + 0.12, 0.06)], false, false), white);
  const nose = (y0, y1) => { const f = (y, e) => [[L - 9, y, B + 0.35 + e], ...high.slice(2, 8).map(([x, z]) => [x, y, z]), [L - 9, y, -B - 0.35 - e]]; return loft([f(y0, 0), f(y1, 0)], false, true); }; p.add(nose(deck, deck + 1.9), hull).add(loft([low.map((_, i) => [high[i][0], deck, high[i][1]]), low.map((_, i) => [high[i][0], deck + 0.9, high[i][1]])], false, false), hull); // raised bow and bulwark
  p.box(0x3a3f44, -L + 2.6, L - 2.8, deck - 0.1, h + 0.15, -B + 2.7, B - 2.7).box(0x8f9498, L - 3.2, L - 2.6, deck, h + 0.9, -B + 2.6, B - 2.6); // lashing bridges between the containers, breakwater in front
  const x0 = -L + 15.6, x1 = L - 3.6, n = Math.max(1, Math.floor((x1 - x0) / 12.5)), rest = x1 - x0 - n * 12.5, xs = Array.from({ length: n }, (_, i) => [x0 + i * 12.5, x0 + i * 12.5 + 12.1, 1]); if (rest > 5.5) xs.push([x1 - rest, x1 - rest + 5.6, 1]);
  const rows = Math.max(1, Math.floor((B * 2 - 2.6) / 2.55)), base = Math.ceil((h - deck) / 2.6); piles(p, xs, (-rows * 2.55) / 2, 2.55, rows, deck + 0.15, 2.6, (i, j) => base + (i === xs.length - 1 ? 0 : Math.floor(p.r() * (j === 0 || j === rows - 1 ? 1.7 : 2.5))));
  const a = -L + 2.2, b = -L + 13.6, T = 17.6, W = B - 1.6; p.box(white, a, b, deck, T - 3.4, -W, W, 'rltfk').box(white, a + 1.5, b - 0.8, T - 3.4, T, -W + 0.6, W - 0.6, 'rltfk').box(shade(white, 0.85), b - 4.4, b - 0.6, T - 3.2, T - 0.4, -B - 0.3, B + 0.3, 'rltbfk'); // superstructure with bridge wings
  const on = [], off = [], ledge = []; for (let y = deck + 0.9; y < T - 4; y += 2.6) { ledge.push([a - 0.2, b + 0.25, y + 1.75, y + 1.95, -W - 0.3, W + 0.3]); for (let x = a + 0.7; x < b - 1; x += 1.5) (p.r() < 0.4 ? on : off).push([x, x + 0.8, y, y + 0.9, -W - 0.05, W + 0.05]); }
  p.add(boxes(ledge, 'rltbfk'), shade(white, 0.7)).pane(boxes(off, 'fk'), 0x22323c).shine(boxes(on, 'fk'), WARM, 0.9).pane(boxes([[b - 4.5, b - 0.55, T - 2.1, T - 0.9, -B - 0.35, B + 0.35]], 'rlfk'), 0x1d3440).box(shade(white, 0.8), a + 1.2, b - 0.4, T, T + 0.3, -W, W, 'rltbfk');
  const ow = [], ew = []; for (let y = deck + 0.9; y < T - 4; y += 2.6) for (let z = -W + 0.9; z < W - 1; z += 1.7) (p.r() < 0.4 ? ow : ew).push([a - 0.05, b + 0.05, y, y + 0.9, z, z + 0.8]); p.shine(boxes(ow, 'rl'), WARM, 0.9).pane(boxes(ew, 'rl'), 0x22323c);
  p.box(hull, a + 2, a + 5.2, T, T + 3.4, -1.6, 1.6).box(0xc98f2e, a + 1.95, a + 5.25, T + 1.1, T + 2.2, -1.65, 1.65, 'rlfk'); for (const z of [-0.7, 0.7]) p.add(cyl(0.3, 0.3, 1.2, 6), BLACK, a + 3.4, T + 3.8, z); mast(p, b - 2.6, 0, T + 0.2, 5); p.box(STEEL, b - 3.6, b - 1.6, T + 2.6, T + 2.85, -0.25, 0.25, 'rltbfk');
  for (const s of [-1, 1]) { const Z = s * (B - 0.7); p.add(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 6).rotateZ(Math.PI / 2), 0xe0682a, a + 3.4, deck + 2.6, Z).box(STEEL, a + 1.9, a + 2.1, deck, deck + 3.9, Z - 0.15, Z + 0.15).box(STEEL, a + 4.7, a + 4.9, deck, deck + 3.9, Z - 0.15, Z + 0.15).add(wedge(0.9, 1.2, 0.3, 0.4, 1), 0x3a3f44, L - 3.6, 3.4, s * (B - 1.75), 0, s * 0.45); p.shine(new THREE.OctahedronGeometry(0.35), s > 0 ? 0x40ff80 : RED, 2.6, b - 2.4, T - 0.1, s * (B + 0.2)); }
  p.add(cyl(0.12, 0.28, 7, 6), STEEL, L - 1.9, deck + 5.2, 0).add(boxes([[L - 2, L - 1.8, deck + 6.4, deck + 6.6, -1.2, 1.2]], 'rltbfk'), STEEL).shine(new THREE.OctahedronGeometry(0.3), 0xfff4d8, 3, L - 1.9, deck + 8.9, 0); for (const z of [-1.6, 1.6]) p.add(cyl(0.45, 0.45, 0.9, 8), STEEL, L - 3.8 + Math.abs(z), deck + 2.3, z * 0.8);
}

function crane(p) { // braced tower that carries the turning part, see jib
  const { hw, h } = p, paint = 0xd98a24, dark = 0x3a4048, g = 3.3, top = h + 0.4, H = (y) => 6 * (hw / 6) - ((y - p.low) * 4) / (h - p.low) + 0.32;
  p.box(p.c(0x8c8a84), -hw - 0.1, hw + 0.1, p.low, g, -hw - 0.1, hw + 0.1, 'rlfk').box(paint, -hw - 0.35, hw + 0.35, g - 0.6, g + 0.1, -hw - 0.35, hw + 0.35, 'rltbfk').add(wedge(H(g) * 2, top - g, H(g) * 2, H(top) / H(g), H(top) / H(g)), dark, 0, (g + top) / 2, 0);
  const lv = [0, 0.3, 0.57, 0.8, 1].map((t) => g + (top - g) * t), P = (x, y, z) => [x * (H(y) + 0.08), y, z * (H(y) + 0.08)];
  for (const s of [-1, 1]) for (const e of [-1, 1]) p.beam(paint, P(s, g, e), P(s, top, e), 0.55);
  walls(1, 1, (_, __, yaw, i) => {
    const q = (u, y) => (i % 2 ? P(i === 1 ? 1 : -1, y, u) : P(u, y, i ? -1 : 1)); for (let k = 0; k < 4; k++) p.beam(paint, q(-1, lv[k]), q(1, lv[k + 1]), 0.3).beam(paint, q(1, lv[k]), q(-1, lv[k + 1]), 0.3).beam(shade(paint, 0.8), q(-1, lv[k + 1]), q(1, lv[k + 1]), 0.34);
    const st = []; for (let x = -hw + 0.3; x < hw - 0.8; x += 1.7) st.push([x, x + 0.85, 0.1, 0.75, hw, hw + 0.16]); p.add(boxes(st, 'f'), 0xd8b02c, 0, 0, 0, 0, yaw).add(boxes([[-hw - 0.15, hw + 0.15, 0, 0.8, hw, hw + 0.13]], 'rltf'), BLACK, 0, 0, 0, 0, yaw).shine(boxes([[-0.6, 0.6, g - 1.1, g - 0.8, hw, hw + 0.4]], 'rlbf'), WARM, 2, 0, 0, 0, 0, yaw);
    if (i % 2) p.add(boxes([[-1, 1, 0, 2.2, hw, hw + 0.3]], 'rltf'), dark, 0, 0, 0, 0, yaw); else for (const x of [-3.4, 3.4]) p.add(boxes([[x - 1, x + 1, 1, 2.2, hw, hw + 0.2]], 'rltbf'), shade(paint, 0.7), 0, 0, 0, 0, yaw);
  });
  const e = 3.3; p.box(dark, -e, e, top - 0.1, top + 0.25, -e, e, 'rltbfk').shine(cyl(2.05, 2.05, 0.18, 12), 0xffb040, 1.8, 0, top + 0.5, 0); walls(e, e, (L, d, yaw) => p.add(boxes([[-L, L, top + 1.1, top + 1.2, d - 0.1, d], [-L, -L + 0.1, top, top + 1.2, d - 0.1, d], [-0.05, 0.05, top, top + 1.2, d - 0.1, d]], 'rltbfk'), 0xd8b02c, 0, 0, 0, 0, yaw));
}
// The turning part of the crane, its foot at y = 0. Everything stays within six metres of the axis: vehicles and aircraft never meet it.
function jib() {
  const p = new Kit({ kind: 'jib', x: 0, z: 0, w: 12, d: 12, h: 1 }, {}, 0), paint = 0xd98a24, dark = 0x3a4048, a = [0, 2.6, -0.6], b = [0, 21.5, 5.6], at = (t, x, y) => [x * (1 - t * 0.6), a[1] + (b[1] - a[1]) * t + y * 0.3 * (1 - t * 0.6), a[2] + (b[2] - a[2]) * t - y * 0.95 * (1 - t * 0.6)], N = 9;
  p.add(cyl(1.9, 1.9, 0.6, 12), dark, 0, 0.3, 0).box(paint, -1.9, 1.9, 0.6, 3.2, -4.6, 0.4, 'rltbfk').box(shade(paint, 0.7), -2, 2, 3.2, 3.45, -4.7, 0.5, 'rltbfk').box(0x5a5e62, -1.7, 1.7, 0.3, 2.6, -5.6, -4.6, 'rltbfk').box(0xdcdcd4, 1.3, 2.9, 0.7, 2.9, 0.4, 2.3, 'rltbfk'); // machine house, counterweight, cabin
  p.pane(boxes([[1.26, 2.94, 1.5, 2.6, 0.7, 2.34]], 'rlf'), 0x1d3440).add(boxes([[-1.93, 1.93, 1.2, 2.3, -4, -1]], 'rl'), dark);
  for (const [x, y] of [[0.8, 0.7], [-0.8, 0.7], [0.8, -0.7], [-0.8, -0.7]]) p.beam(paint, at(0, x, y), at(1, x, y), 0.2);
  for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, s = i % 2 ? 1 : -1; for (const y of [0.7, -0.7]) p.beam(shade(paint, 0.8), at(t, 0.8 * s, y), at(u, -0.8 * s, y), 0.12); for (const x of [0.8, -0.8]) p.beam(shade(paint, 0.8), at(t, x, 0.7 * s), at(u, x, -0.7 * s), 0.12); }
  for (const x of [-1.2, 1.2]) p.beam(paint, [x, 3.3, -0.8], [x * 0.5, 9.5, -3], 0.26).beam(paint, [x, 3.3, -4.2], [x * 0.5, 9.5, -3], 0.22).beam(0x202428, [x * 0.5, 9.5, -3], [x * 0.25, 21.3, 5.4], 0.07); p.beam(paint, [-0.7, 9.5, -3], [0.7, 9.5, -3], 0.3);
  p.add(cyl(0.5, 0.5, 0.9, 8).rotateZ(Math.PI / 2), dark, 0, 21.6, 5.5); for (const x of [-0.18, 0.18]) p.beam(0x202428, [x, 21.5, 5.75], [x, 7.6, 5.75], 0.06); p.add(wedge(0.7, 1.1, 0.4, 0.7, 1), 0xd8b02c, 0, 7.1, 5.72).add(cyl(0.06, 0.12, 0.9, 5), dark, 0, 6.2, 5.72); return p;
}

const KINDS = { skyscraper, office, ruin, plant, warehouse, tank, stack, bunker, dome, station, lighthouse, ship, crane };
const LONG = { warehouse, stack, ship, station }; // drawn along x and turned when the outline is deeper than wide

// Puts the finished pieces of many buildings into one mesh. The northern half is a true mirror image, so its triangles are turned around.
function bake(list, name, material) {
  let n = 0; for (const s of list) for (const g of name === 'solid' ? [...s.solid, ...s.glass] : s.lit) n += g.attributes.position.count;
  if (!n) return null;
  const size = name === 'solid' ? 4 : 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * size), T = [0, 2, 1]; let o = 0;
  const put = (s, list, alpha) => { for (const g of list) { const p = g.attributes.position.array, m = g.attributes.normal.array, c = g.attributes.color.array, k = p.length / 3; for (let i = 0; i < k; i++, o++) {
    const q = (s.flip ? i - (i % 3) + T[i % 3] : i) * 3, f = s.flip ? -1 : 1, x = s.turn ? p[q + 2] : p[q], z = s.turn ? -p[q] : p[q + 2], y = p[q + 1], dirt = size === 4 ? 0.74 + 0.26 * Math.min(1, Math.max(0, y) / 5) : 1; // walls are darker near the ground
    P[o * 3] = s.x + x; P[o * 3 + 1] = y; P[o * 3 + 2] = s.z + z * f; N[o * 3] = s.turn ? m[q + 2] : m[q]; N[o * 3 + 1] = m[q + 1]; N[o * 3 + 2] = (s.turn ? -m[q] : m[q + 2]) * f;
    C[o * size] = c[q] * dirt; C[o * size + 1] = c[q + 1] * dirt; C[o * size + 2] = c[q + 2] * dirt; if (size === 4) C[o * 4 + 3] = alpha;
  } } };
  for (const s of list) { put(s, s[name], 1); if (size === 4) put(s, s.glass, 0); }
  return finish(P, N, C, size, material);
}
function finish(P, N, C, size, material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, size)); const m = new THREE.Mesh(g, material); m.userData.own = true; return m; }

/**
 * Draws every building of world.terrain.blocks into the scene, merged into a few large meshes.
 * All geometry and materials belong to this call (userData.own = true), so View.setWorld disposes of them.
 * @param {THREE.Object3D} scene
 * @param {{ terrain: import('../sim/terrain.js').Terrain, map: object }} world
 * @returns {{ update(dt: number, time: number): void }} call update once per frame, it turns cranes and lighthouse lamps
 */
export function buildBlocks(scene, world) {
  const { terrain } = world, blocks = terrain.blocks || [], map = world.map || terrain.map, made = new Map(), quarters = [[], [], [], []], cranes = [], lamps = [];
  for (const b of blocks) {
    const key = b.kind + b.x + '/' + Math.abs(b.z);
    if (!made.has(key)) {
      const turn = !!LONG[b.kind] && b.d > b.w; let low = 0; // a ship stands on the bed of the channel, its hull reaches down to it
      if (terrain.land) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) low = Math.min(low, terrain.land(b.x + (u * b.w) / 2, b.z + (v * b.d) / 2));
      const p = new Kit(b, map, low < -0.5 ? low : 0, turn ? b.d : b.w, turn ? b.w : b.d); p.base = p.low; (KINDS[b.kind] || office)(p); made.set(key, { solid: p.solid, glass: p.glass, lit: p.lit, turn });
    }
    quarters[(b.x > 0 ? 1 : 0) + (b.z < 0 ? 2 : 0)].push({ ...made.get(key), x: b.x, z: b.z, flip: b.z < 0 });
    if (b.kind === 'crane') cranes.push(b); if (b.kind === 'lighthouse') lamps.push(b);
  }
  // The alpha of the vertex colour tells wall (1) from glass (0): glass is smooth and mirrors the sky, without a second draw call.
  const wall = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.08, roughness: 0.82, flatShading: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  wall.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = mix( 0.14, roughnessFactor, vColor.a ); metalnessFactor = mix( 0.7, metalnessFactor, vColor.a );'); };
  detailed(wall, 'wall');
  const show = (m, solid) => { if (!m) return; m.castShadow = m.receiveShadow = solid; scene.add(m); };
  for (const q of quarters) show(bake(q, 'solid', wall), true);
  for (const i of [0, 2]) show(bake([...quarters[i], ...quarters[i + 1]], 'lit', glow), false);

  const many = (mesh, n) => { const m = new THREE.InstancedMesh(mesh.geometry, mesh.material, n); m.userData.own = true; m.frustumCulled = false; scene.add(m); return m; }, o = new THREE.Object3D();
  let arms = null, beams = null;
  if (cranes.length) { arms = many(bake([{ ...pieces(jib()), x: 0, z: 0 }], 'solid', wall), cranes.length); arms.castShadow = arms.receiveShadow = true; }
  if (lamps.length) { // two beams of light that fade towards their end
    const P = [], C = [], S = 8, len = 46; for (const e of [1, -1]) for (let i = 0; i < S; i++) { const a = (i / S) * 6.283185, c = ((i + 1) / S) * 6.283185, v = (t, r, z, k) => { P.push(Math.cos(t) * r, Math.sin(t) * r * 0.7, z * e); C.push(k, k * 0.93, k * 0.75); }; v(a, 0.5, 1, 0.3); v(c, 0.5, 1, 0.3); v(c, 4.2, len, 0); v(a, 0.5, 1, 0.3); v(c, 4.2, len, 0); v(a, 4.2, len, 0); }
    beams = many(finish(new Float32Array(P), new Float32Array(P.length), new Float32Array(C), 3, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })), lamps.length); beams.renderOrder = 2;
  }
  const turn = (mesh, list, angle, y) => { list.forEach((b, i) => { const a = angle(b); o.position.set(b.x, y(b), b.z); o.rotation.set(0, b.z < 0 ? Math.PI - a : a, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
  const handle = { update(dt, time) {
    if (arms) turn(arms, cranes, (b) => Math.PI + Math.sin(time * 0.11 + b.x) * 0.9, (b) => b.h + 0.65);
    if (beams) turn(beams, lamps, () => time * 0.55, (b) => (b.h / 26) * LANTERN - 0.2);
  } };
  handle.update(0, 0); return handle;
}
const pieces = (p) => ({ solid: p.solid, glass: p.glass, lit: p.lit });
