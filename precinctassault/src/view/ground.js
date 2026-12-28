// The land of a map: ground mesh, plants and loose stones, what lies beyond the border, cracks and the volcano.
// Everything comes from the data of the map. Reads the simulation, never changes it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELL, blockGap } from '../sim/terrain.js';
import { HAZARD } from '../config.js';
import { detailed } from './surface.js';

const own = (o) => { o.userData.own = true; return o; }; // freed together with the scene
const rnd = (a) => (Math.random() - 0.5) * 2 * a;

// Small tiling picture made of value noise. f(v) returns [r, g, b] from 0 to 255 for a value from 0 to 1.
function noiseTexture(n, cells, f, ridged = false) {
  const data = new Uint8Array(n * n * 4), grid = Array.from({ length: 4 }, (_, o) => { const c = cells << o; return { c, v: Float32Array.from({ length: c * c }, (_, i) => { const s = Math.sin(i * 91.7 + o * 47.3) * 43758.5453; return s - Math.floor(s); }) }; });
  const at = ({ c, v }, x, y) => { const px = x * c, py = y * c, i = Math.floor(px), j = Math.floor(py), sx = px - i, sy = py - j, u = sx * sx * (3 - 2 * sx), w = sy * sy * (3 - 2 * sy), q = (a, b) => v[(b % c) * c + (a % c)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let s = 0, a = 0.5; for (const g of grid) { const v = at(g, i / n, j / n); s += a * (ridged ? 1 - Math.abs(v * 2 - 1) : v); a *= 0.5; }
    const k = (j * n + i) * 4, c = f(Math.min(1, s / 0.9375)); data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
let grain = null, crust = null; // shared by all maps, made once
const grainMap = () => (grain ||= noiseTexture(256, 24, (v) => { const k = 196 + (v - 0.5) * 120; return [k, k, k]; }));
const lavaMap = () => (crust ||= noiseTexture(256, 5, (v) => { const k = Math.max(0, (v - 0.62) / 0.38); return [18 + 237 * Math.min(1, k * 2.2), 4 + 150 * k * k, 30 * k ** 3]; }, true));

// Glowing rock with a dark crust, for rivers of lava and the crater.
export function lavaMaterial() {
  const map = lavaMap().clone(); map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color: 0x140806, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 2.3, side: THREE.DoubleSide });
}

export function buildTerrain(scene, t) {
  const { nx, nz, h } = t, m = t.map, C = m.colors, n = nx * nz, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), land = new Float32Array(n * 2), idx = [];
  const c = {}; for (const k in C) c[k] = new THREE.Color(C[k]); const q = new THREE.Color(), white = new THREE.Color(0xffffff), sea = m.edge && m.edge.sea ? m.edge.level : -1e9;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = i * CELL - m.halfX, z = j * CELL - m.halfZ, sl = t.slope(x, z, 3), rd = t.roadDist(x, z), spot = (Math.sin(x * 0.13 + Math.sin(z * 0.07) * 3) * Math.cos(z * 0.11) * 0.5 + 0.5) * (m.flora === 'palm' ? 1.5 : 1);
    pos[k * 3] = x; pos[k * 3 + 1] = h[k]; pos[k * 3 + 2] = z; uv[k * 2] = x / 22; uv[k * 2 + 1] = z / 22;
    q.copy(c.sand).lerp(c.sandDark, Math.min(1, spot * 0.6));
    const wall = t.blocks.some((b) => blockGap(b, x, z) < 5), ridge = t.ridges.map((r) => ({ r, ...t.along(r, x, z) })).find((e) => e.h > 0.4 && e.gap < e.r.w + 6);
    for (const p of t.pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) q.lerp(c.pad, Math.min(0.55, (p.r - d) / 14)); }
    if (wall) q.lerp(c.pad, 0.6);
    if (rd < m.roadWidth + 3) q.lerp(c.road, Math.min(0.75, (m.roadWidth + 3 - rd) / 5));
    const near = t.rivers.find((r) => x > r.box[0] - 6 && x < r.box[1] + 6 && z > r.box[2] - 6 && z < r.box[3] + 6), sd = near ? t.shore(near, x, z) : 99, wet = sd < 5 ? near.level - h[k] : 0;
    land[k * 2] = Math.max(0, Math.min(1, (m.roadWidth + 2 - rd) / 3)); land[k * 2 + 1] = near && !near.lava && sd < 16 ? near.level - h[k] : sea > -1e8 && Math.max(Math.abs(x) - m.playX, Math.abs(z) - m.playZ) > -16 ? sea - h[k] : -9; // for the fine detail: road, depth below the water
    if (wet > 0) q.lerp(c.bed, Math.min(1, 0.6 + wet * 0.3)); else if (sd < 11) q.lerp(c.shore, (1 - sd / 11) * 0.65);
    if (h[k] < sea) q.lerp(c.bed, Math.min(1, 0.4 + (sea - h[k]) * 0.2)); else if (h[k] < sea + 1.6 && Math.max(Math.abs(x) - m.playX, Math.abs(z) - m.playZ) > -14) q.lerp(c.shore, 0.75);
    if (c.ice && t.iceAt(x, z)) q.copy(c.ice).lerp(white, Math.max(0, Math.sin(x * 0.21 + z * 0.33) * Math.sin(z * 0.17 - x * 0.09)) * 0.35);
    else if (ridge) q.copy(ridge.gap < ridge.r.w ? c.road : c.pad).multiplyScalar(ridge.gap < ridge.r.w ? 1.1 : 0.8);
    else if (sl > 0.45 && sd > 9 && !wall) q.lerp(c.rock, Math.min(1, (sl - 0.45) * 2.2)); else if (h[k] > 9 && !wall) q.lerp(c.rockTop, 0.7);
    q.multiplyScalar(0.93 + ((i * 7 + j * 13) % 5) * 0.03);
    col[k * 3] = q.r; col[k * 3 + 1] = q.g; col[k * 3 + 2] = q.b;
    if (i === nx - 1 || j === nz - 1) continue;
    const a = k, d = k + 1, b = k + nx, e = k + nx + 1; // matches Terrain.height
    if (j < (nz - 1) / 2) idx.push(a, b, e, a, e, d); else idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('land', new THREE.BufferAttribute(land, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = own(new THREE.Mesh(g, detailed(new THREE.MeshStandardMaterial({ vertexColors: true, map: grainMap(), color: 0xffffff, roughness: m.flora === 'pine' ? 0.8 : 0.96, metalness: 0, flatShading: true }), 'ground', { snow: m.flora === 'pine' ? 1 : 0 }))); mesh.material.color.setScalar(1.7); // makes up for the grey of the grain
  mesh.receiveShadow = mesh.castShadow = true; scene.add(mesh); return mesh;
}

// Frozen lakes: a thin clear sheet that mirrors the sky.
export function buildIce(scene, t) {
  for (const q of t.ice) {
    const y = t.land(q.x, q.z) + 0.05, m = own(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: t.map.colors.ice, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.45, envMapIntensity: 1.8, depthWrite: false })));
    m.position.set(q.x, y, q.z); m.scale.set(q.rx * 1.02, 1, q.rz * 1.02); m.receiveShadow = true; scene.add(m);
    const P = []; for (let i = 0; i < 16; i++) { let a = Math.random() * 6.28, x = rnd(0.6) * q.rx, z = rnd(0.6) * q.rz; for (let s = 0; s < 7; s++) { const nx = x + Math.cos(a) * 5, nz = z + Math.sin(a) * 5; if ((nx / q.rx) ** 2 + (nz / q.rz) ** 2 > 0.9) break; const w = 0.09 + 0.1 * (1 - s / 7), ox = -Math.sin(a) * w, oz = Math.cos(a) * w; P.push(x + ox, 0, z + oz, nx + ox, 0, nz + oz, x - ox, 0, z - oz, x - ox, 0, z - oz, nx + ox, 0, nz + oz, nx - ox, 0, nz - oz); x = nx; z = nz; a += rnd(0.7); } } // cracks
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const l = own(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }))); l.position.set(q.x, y + 0.03, q.z); scene.add(l);
  }
}

// One shape out of coloured pieces, so a tree is a single instance.
function shape(parts) {
  return mergeGeometries(parts.map(([g, color]) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }));
}
const cone = (r, h, seg, y) => new THREE.ConeGeometry(r, h, seg).translate(0, y, 0), box = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), rod = (a, b, h, seg, y) => new THREE.CylinderGeometry(a, b, h, seg).translate(0, y, 0);
const pine = () => shape([[rod(0.22, 0.34, 1.6, 5, 0.8), 0x4a3a30], [cone(1.9, 2.6, 7, 2.5), 0x3d5a4c], [cone(1.5, 2.3, 7, 4), 0x486a58], [cone(1, 2.1, 7, 5.5), 0xdfeaf0], [cone(1.95, 0.7, 7, 3.1), 0xd5e2ea]]);
const palm = () => { const parts = [[rod(0.16, 0.24, 2.6, 6, 1.3), 0x8a6f4f], [rod(0.13, 0.17, 2.4, 6, 1.2).rotateZ(-0.16).translate(0, 2.55, 0), 0x937757]]; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, g = new THREE.ConeGeometry(0.42, 2.9, 3).scale(1, 1, 0.16).rotateZ(-1.95 - (i % 2) * 0.22).translate(1.25, -0.42, 0).rotateY(a).translate(0.4, 5, 0); parts.push([g, i % 2 ? 0x4c7a34 : 0x5d8c3c]); } return shape(parts); };
const cactus = () => shape([[rod(0.32, 0.38, 3.2, 7, 1.6), 0x5e7a45], [box(1.1, 0.34, 0.34, 0.55, 1.5), 0x567040], [rod(0.22, 0.24, 1.3, 6, 2.1).translate(1, 0, 0), 0x5e7a45], [box(0.8, 0.3, 0.3, -0.45, 2), 0x567040], [rod(0.19, 0.2, 0.9, 6, 2.4).translate(-0.8, 0, 0), 0x5e7a45]]);
const chunk = () => shape([[box(1.6, 0.5, 1.1, 0, 0.2, 0, 0.4, 0.12), 0xffffff], [box(0.8, 0.4, 0.7, 0.9, 0.12, 0.6, 1.2, -0.2), 0xe0e0e0], [box(0.07, 1.1, 0.07, 0.2, 0.7, 0, 0, 0.3), 0x8a5a40], [box(0.07, 0.9, 0.07, -0.3, 0.6, 0.2, 0, -0.4), 0x8a5a40]]);
const junk = () => shape([[rod(0.4, 0.4, 1.1, 8, 0.4).rotateZ(1.5).translate(0.4, 0.4, 0), 0xb0693c], [box(1.4, 0.12, 1, -0.4, 0.12, 0.3, 0.5, 0.1), 0x9a9c9e], [box(0.3, 0.3, 1.6, 0, 0.16, -0.6, 0.9), 0x7c8288]]);
const pillar = () => shape([[rod(0.5, 0.5, 1.8, 6, 0.6), 0xffffff], [rod(0.45, 0.45, 1.2, 6, 0.4).translate(0.85, 0, 0.2), 0xd8d0d0], [rod(0.42, 0.42, 0.8, 6, 0.25).translate(0.3, 0, 0.85), 0xe8e0e0]]);
const tuft = () => shape([0, 1, 2, 3].map((i) => [new THREE.ConeGeometry(0.1, 0.9, 3).rotateZ(rnd(0.5)).rotateX(rnd(0.5)).translate(Math.cos(i * 1.7) * 0.22, 0.35, Math.sin(i * 1.7) * 0.22), i % 2 ? 0xffffff : 0xd8d8d8]));

// Small things stand anywhere off the road and are lower than a track. Tall ones only where no vehicle can go.
// Each entry: shape, how many, colour, smallest and largest size, and what it asks of its place.
const FLORA = {
  scrub: [[tuft, 420, 0x9a9455, 0.8, 1.7], [cactus, 46, 0xffffff, 0.8, 1.6, { tall: true }]],
  scrap: [[junk, 150, 0xd0ccc4, 0.5, 1], [chunk, 120, 0x8d8a84, 0.35, 0.8], [tuft, 160, 0x7c7c50, 0.6, 1.2]],
  pine: [[pine, 340, 0xffffff, 0.8, 1.7, { tall: true }], [tuft, 160, 0xa8b0a0, 0.5, 1]],
  rubble: [[chunk, 330, 0x7e818b, 0.35, 0.9], [junk, 60, 0xb8bcc8, 0.4, 0.8]],
  basalt: [[pillar, 230, 0x4a4040, 0.4, 0.9], [pillar, 90, 0x3a3030, 1.6, 4, { tall: true }]],
  palm: [[palm, 230, 0xffffff, 0.9, 1.6, { tall: true, low: true }], [tuft, 700, 0x88a350, 0.7, 1.5]],
};
export function buildFlora(scene, w) {
  const t = w.terrain, m = w.map, sea = m.edge && m.edge.sea ? m.edge.level : -1e9, o = new THREE.Object3D(), c = new THREE.Color();
  const free = (x, z) => t.roadDist(x, z) > m.roadWidth + 2 && !t.riverAt(x, z) && !t.iceAt(x, z) && !t.blockAt(x, z, 1) && !t.pads.some((p) => Math.hypot(x - p.x, z - p.z) < p.r) && t.land(x, z) > sea + 0.4;
  const make = (geo, count, color, a, b, { tall = false, low = false, stone = false, sway = false } = {}) => {
    const im = own(new THREE.InstancedMesh(geo, detailed(new THREE.MeshStandardMaterial({ vertexColors: !!geo.attributes.color, roughness: 0.95, flatShading: true }), sway ? 'plant' : 'stone'), count)), ex = tall ? m.halfX - m.playX - 4 : 15; let n = 0;
    for (let tries = 0; n < count && tries < count * 14; tries++) {
      const x = rnd(m.playX + ex), z = rnd(m.playZ + ex); if (!free(x, z)) continue;
      if (tall) { const wide = w.nav.isBlocked(x, z) && [[5, 0], [-5, 0], [0, 5], [0, -5]].every(([p, q]) => w.nav.isBlocked(x + p, z + q)); if (!wide || t.slope(x, z) > 1.1 || (low && t.land(x, z) > 14)) continue; }
      const s = a + Math.random() ** (stone ? 3 : 1.4) * (b - a); o.position.set(x, t.land(x, z) + (stone ? s * 0.15 : -0.05), z);
      if (stone) { o.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.scale.set(s, s * 0.65, s); } else { o.rotation.set(rnd(0.07), Math.random() * 6.28, rnd(0.07)); o.scale.set(s, s * (0.85 + Math.random() * 0.3), s); }
      o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c.set(color).multiplyScalar(0.8 + Math.random() * 0.4)); n++;
    }
    im.count = n; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  };
  const st = new THREE.Color(m.colors.rock).lerp(new THREE.Color(m.colors.sand), 0.25);
  make(new THREE.DodecahedronGeometry(1), m.flora === 'rubble' ? 120 : 420, st, 0.35, 1.65, { stone: true });
  for (const [f, count, color, a, b, extra] of FLORA[m.flora] || FLORA.scrub) make(f(), f === tuft ? count * 2 : count, color, a, b, { ...extra, sway: f === tuft || f === palm || f === pine });
}

// Beyond the border: open sea, the silhouette of a city, or simply more land.
export function buildHorizon(scene, w, wave) {
  const m = w.map, E = m.edge || {}, frame = (ix, iz, y, mat, tile) => {
    const s = new THREE.Shape([[-1500, -1500], [1500, -1500], [1500, 1500], [-1500, 1500]].map(([x, z]) => new THREE.Vector2(x, z))); s.holes.push(new THREE.Path([[-ix, -iz], [-ix, iz], [ix, iz], [ix, -iz]].map(([x, z]) => new THREE.Vector2(x, z))));
    const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); if (tile) { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); }
    const q = own(new THREE.Mesh(g, mat)); q.position.y = y; q.receiveShadow = true; scene.add(q); return q;
  };
  if (E.sea) return frame(m.playX + 1, m.playZ + 1, E.level - 0.06, detailed(new THREE.MeshStandardMaterial({ color: m.colors.water, roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.93, normalMap: wave, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.1 }), 'water'), 14);
  frame(m.halfX - 1, m.halfZ - 1, (E.h ?? 30) * 0.72, new THREE.MeshStandardMaterial({ color: new THREE.Color(m.colors.rock).lerp(new THREE.Color(m.colors.sandDark), 0.5), roughness: 1 }));
  if (E.skyline) skyline(scene, m); else if (m.flora === 'scrap') chimneys(scene, m);
  return null;
}
function skyline(scene, m) {
  const n = 64, data = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, cell = ((i >> 2) * 31 + (j >> 2) * 17) % 23, lit = i % 4 > 0 && i % 4 < 3 && j % 4 === 1 && cell < 6; const c = lit ? (cell < 4 ? [255, 196, 120] : [120, 190, 255]) : [0, 0, 0]; data.set([...c, 255], k); }
  const tex = new THREE.DataTexture(data, n, n); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const parts = [], put = (x, z) => { const b = 14 + Math.random() * 20, d = 14 + Math.random() * 20, h = 26 + Math.random() ** 2 * 85, g = new THREE.BoxGeometry(b, h, d), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * b) / 26 + x, (u.getY(i) * h) / 40); g.translate(x, h / 2 - 4, z); parts.push(g); };
  for (let z = -m.playZ - 30; z <= m.playZ + 30; z += 34) for (const s of [1, -1]) { put(s * (m.playX + 32 + Math.random() * 12), z + rnd(6)); put(s * (m.playX + 80 + Math.random() * 40), z + rnd(14)); }
  for (let x = -m.playX - 10; x <= m.playX + 10; x += 34) for (const s of [1, -1]) { put(x + rnd(6), s * (m.playZ + 34 + Math.random() * 12)); put(x + rnd(14), s * (m.playZ + 84 + Math.random() * 40)); }
  const mesh = own(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x3a3e4c, roughness: 0.7, metalness: 0.2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 }))); scene.add(mesh);
}
function chimneys(scene, m) {
  const parts = [], put = (x, z) => { const h = 40 + Math.random() * 34, r = 3 + Math.random() * 2.5; parts.push(new THREE.CylinderGeometry(r * 0.62, r, h, 10).translate(x, h / 2, z), new THREE.BoxGeometry(24 + Math.random() * 20, 16 + Math.random() * 14, 20 + Math.random() * 14).translate(x + rnd(20), 16, z + rnd(16))); };
  for (let z = -m.playZ; z <= m.playZ; z += 74) for (const s of [1, -1]) put(s * (m.playX + 46 + Math.random() * 40), z + rnd(16)); for (let x = -m.playX; x <= m.playX; x += 80) for (const s of [1, -1]) put(x, s * (m.playZ + 50 + Math.random() * 30));
  scene.add(own(new THREE.Mesh(mergeGeometries(parts.map((g) => g.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0x5a5854, roughness: 0.9, flatShading: true }))));
}

// The volcano: a lake of lava in the crater, a rim of rock, streams down the slopes and a column of smoke.
// Cracks in the ground glow before they erupt; the ring shows how far the eruption reaches.
export class Hazards {
  constructor(scene, w, fx) {
    this.w = w; this.fx = fx; this.lava = []; this.peak = null; this.smoke = 0;
    const t = w.terrain, r = t.rocks.find((q) => q.crater); if (r) this.volcano(scene, t, r);
    this.vents = w.vents.map((v) => this.vent(scene, t, v));
  }
  volcano(scene, t, r) {
    const R = Math.min(r.rx, r.rz) * 0.4; let y = 1e9, top = -1e9; for (let i = 0; i < 40; i++) { const a = i * 0.7, q = R * (0.4 + 0.6 * ((i * 7) % 10) / 10), h = t.land(r.x + Math.cos(a) * q, r.z + Math.sin(a) * q); y = Math.min(y, h); top = Math.max(top, h); }
    this.peak = { x: r.x, y: top, z: r.z, r: R }; const mat = lavaMaterial(); this.lava.push(mat.emissiveMap); mat.emissiveMap.repeat.set(2, 2);
    const lake = own(new THREE.Mesh(new THREE.CircleGeometry(R, 32).rotateX(-Math.PI / 2), mat)); lake.position.set(r.x, top + 0.3, r.z); scene.add(lake);
    const im = own(new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({ color: t.map.colors.rock, roughness: 0.95, flatShading: true }), 34)), o = new THREE.Object3D(); im.castShadow = true; im.frustumCulled = false;
    for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; o.position.set(r.x + Math.cos(a) * R * 1.08, top - 0.6, r.z + Math.sin(a) * R * 1.08); o.rotation.set(i, i * 2, 0); o.scale.set(2.6 + (i % 4), 2.6 + ((i * 5) % 4) * 0.9, 2.6 + (i % 3)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } scene.add(im);
    // Streams follow the slope down to just above the foot.
    const P = [], UV = [], idx = [];
    for (let s = 0; s < 6; s++) {
      let a = 0.5 + s * 1.05, run = 0; const base = P.length / 3, steps = 26;
      for (let i = 0; i <= steps; i++) { const k = R * 0.9 + (i / steps) * (r.rx * 0.98 - R * 0.9), b = a + Math.sin(i * 0.55 + s * 2) * 0.1, w = 1.5 * (1 - (i / steps) * 0.55); for (const e of [1, -1]) { const x = r.x + Math.cos(b) * k - Math.sin(b) * w * e, z = r.z + Math.sin(b) * k * (r.rz / r.rx) + Math.cos(b) * w * e; P.push(x, Math.max(t.land(x, z), t.land(r.x + Math.cos(b) * k, r.z + Math.sin(b) * k * (r.rz / r.rx))) + 0.22, z); UV.push(e * 0.08 + s * 0.3, run); } run += 0.09; if (i) { const q = base + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals();
    const sm = lavaMaterial(); this.stream = sm.emissiveMap; sm.emissiveIntensity = 2.8; scene.add(own(new THREE.Mesh(g, sm)));
  }
  vent(scene, t, v) {
    const flat = (P, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = own(new THREE.Mesh(g, mat)); m.frustumCulled = false; scene.add(m); return m; }, at = (x, z, up) => [v.x + x, t.land(v.x + x, v.z + z) + up, v.z + z], burnt = [], hot = [];
    for (let i = 0; i < 9; i++) { // jagged arms, dark at the edge and glowing inside
      let a = (i / 9) * 6.283 + rnd(0.25), x = 0, z = 0; const len = 4 + Math.random() * 3.5, n = 5;
      for (let s = 0; s < n; s++) { const nx = x + (Math.cos(a) * len) / n, nz = z + (Math.sin(a) * len) / n; for (const [list, w0, up] of [[burnt, 1.1, 0.07], [hot, 0.42, 0.13]]) { const p = w0 * (1 - s / n), q = w0 * (1 - (s + 1) / n), ox = -Math.sin(a), oz = Math.cos(a); list.push(...at(x + ox * p, z + oz * p, up), ...at(nx + ox * q, nz + oz * q, up), ...at(x - ox * p, z - oz * p, up), ...at(x - ox * p, z - oz * p, up), ...at(nx + ox * q, nz + oz * q, up), ...at(nx - ox * q, nz - oz * q, up)); } x = nx; z = nz; a += rnd(0.5); }
    }
    const R = HAZARD.vent.radius, P = []; for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, b = ((i + 1) / 64) * 6.283, c = (q, r) => at(Math.cos(q) * r, Math.sin(q) * r, 0.24); P.push(...c(a, R), ...c(b, R), ...c(a, R - 0.7), ...c(a, R - 0.7), ...c(b, R), ...c(b, R - 0.7)); }
    flat(burnt, new THREE.MeshBasicMaterial({ color: 0x120a08, side: THREE.DoubleSide }));
    return { v, hot: flat(hot, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })).material, ring: flat(P, new THREE.MeshBasicMaterial({ color: 0xff5a20, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })), heat: 0.35 };
  }
  erupt(e) { // a column of fire with glowing rocks
    const fx = this.fx; fx.explosion(e.x, e.y + 1, e.z, 1.5); fx.ring(e.x, e.y, e.z, HAZARD.vent.radius * 1.3, 0.7, 0xff6a20);
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, s = Math.random() * 7; fx.fire.add(e.x + rnd(1.5), e.y + 0.5, e.z + rnd(1.5), Math.cos(a) * s, 18 + Math.random() * 32, Math.sin(a) * s, 0.9 + Math.random() * 1.1, 2.6, 0.5, 3, 0.8 + Math.random() * 0.6, 0.12, 0.9, 0.5, 22); }
    for (let i = 0; i < 16; i++) fx.smoke.add(e.x + rnd(3), e.y + 2, e.z + rnd(3), rnd(5), 8 + Math.random() * 16, rnd(5), 2.5 + Math.random() * 2, 3, 13, 0.1, 0.08, 0.08, 0.65, 0.7);
    const n = this.vents.find((q) => q.v.x === e.x && q.v.z === e.z); if (n) n.heat = 1.6;
  }
  update(dt, time, focus) {
    for (const m of this.lava) { m.offset.x += dt * 0.012; m.offset.y += dt * 0.02; } if (this.stream) this.stream.offset.y -= dt * 0.12;
    const p = this.peak, fx = this.fx;
    if (p) { if ((this.smoke -= dt) <= 0) { this.smoke = 0.16; fx.smoke.add(p.x + rnd(p.r * 0.6), p.y + 1, p.z + rnd(p.r * 0.6), rnd(1.5) + 2.5, 7 + Math.random() * 4, rnd(1.5) + 1, 7 + Math.random() * 3, 8, 34, 0.2, 0.1, 0.07, 0.55, 0.12); if (Math.random() < 0.35) fx.fire.add(p.x + rnd(p.r * 0.7), p.y + 1, p.z + rnd(p.r * 0.7), rnd(4), 8 + Math.random() * 12, rnd(4), 1.8, 1.2, 0.2, 3, 1, 0.2, 1, 0.3, 14); } }
    for (const n of this.vents) {
      const v = n.v, want = v.warned ? 1.5 + Math.sin(time * 14) * 0.5 : 0.35 + Math.sin(time * 1.3 + v.x) * 0.1; n.heat += (want - n.heat) * Math.min(1, dt * (v.warned ? 3 : 0.8)); n.hot.color.setRGB(2.4 * n.heat, 0.62 * n.heat, 0.1 * n.heat);
      const r = n.ring; r.visible = v.warned; if (v.warned) r.material.opacity = 0.45 + Math.sin(time * 14) * 0.3;
      if (Math.hypot(v.x - focus.x, v.z - focus.z) > 200) continue;
      if (v.warned && Math.random() < dt * 40) { fx.spark(v.x + rnd(3), v.y + 0.3, v.z + rnd(3), 2); fx.smoke.add(v.x + rnd(3), v.y + 0.4, v.z + rnd(3), rnd(1), 4 + Math.random() * 4, rnd(1), 1.4, 1, 5, 0.3, 0.26, 0.25, 0.45, 0.6); } else if (Math.random() < dt * 2) fx.smoke.add(v.x + rnd(3), v.y + 0.3, v.z + rnd(3), 0.6, 2 + Math.random(), 0.2, 2.4, 0.8, 3.6, 0.42, 0.38, 0.36, 0.22, 0.4);
    }
  }
}
