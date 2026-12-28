// Makes damaged versions of any building model: dents, scorch marks and torn plates that grow from stage to stage.
import * as THREE from 'three';

const DENTS = [0, 6, 13, 22, 34];
const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453; return s - Math.floor(s) - 0.5; }; // the same for every copy of a vertex, so plates stay closed

// Splits large triangles so that a dent has something to bend.
function refine(geo, max) {
  const p = geo.attributes.position.array, c = geo.attributes.color.array, f = geo.attributes.face && geo.attributes.face.array, P = [], C = [], F = [], n = p.length / 9;
  const cut = (v, depth) => { // v: three corners of [x, y, z, r, g, b, place on the plate (4)]
    let far = 0, at = 0;
    for (let i = 0; i < 3; i++) { const a = v[i], b = v[(i + 1) % 3], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > far) { far = d; at = i; } }
    if (far <= max || depth > 9) { for (const q of v) { P.push(q[0], q[1], q[2]); C.push(q[3], q[4], q[5]); F.push(q[6], q[7], q[8], q[9]); } return; }
    const a = v[at], b = v[(at + 1) % 3], o = v[(at + 2) % 3], m = a.map((q, i) => (q + b[i]) / 2); cut([a, m, o], depth + 1); cut([m, b, o], depth + 1);
  };
  for (let i = 0; i < n; i++) cut([0, 1, 2].map((k) => { const j = i * 9 + k * 3, l = (i * 3 + k) * 4; return [p[j], p[j + 1], p[j + 2], c[j], c[j + 1], c[j + 2], ...(f ? [f[l], f[l + 1], f[l + 2], f[l + 3]] : [0, 0, 0, 0])]; }), 0);
  return { P: new Float32Array(P), C: new Float32Array(C), F: new THREE.BufferAttribute(new Float32Array(F), 4) };
}

const fine = new Map(), done = new Map();
// geo: a merged part with vertex colours, not indexed. stage: 1..4.
export function damaged(geo, stage) {
  const key = geo.uuid + stage; if (done.has(key)) return done.get(key);
  geo.computeBoundingSphere(); const size = geo.boundingSphere.radius;
  if (!fine.has(geo.uuid)) fine.set(geo.uuid, refine(geo, Math.max(0.7, size * 0.14)));
  const { P, C, F } = fine.get(geo.uuid), pos = P.slice(), col = C.slice(), r = random(pos.length), R = Math.max(0.8, size * (0.18 + stage * 0.02)), n = pos.length / 3, hits = [];
  for (let i = 0; i < DENTS[stage]; i++) { const k = Math.floor(r() * (n / 3)) * 9; hits.push([P[k], P[k + 1], P[k + 2], R * (0.6 + r() * 0.7)]); } // the first dents stay where they are, new ones join them
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let burnt = 0, dx = 0, dy = 0, dz = 0;
    for (const h of hits) {
      const d = Math.hypot(x - h[0], y - h[1], z - h[2]); if (d > h[3]) continue;
      const f = (1 - d / h[3]) ** 1.4, out = Math.hypot(x, z) || 1, deep = h[3] * 0.55 * f; burnt = Math.max(burnt, f);
      dx += (-x / out) * deep + noise(x, y, z) * deep * 1.3; dz += (-z / out) * deep + noise(z, x, y) * deep * 1.3; dy += noise(y, z, x) * deep * 1.2;
    }
    const lim = R * 0.7, l = Math.hypot(dx, dy, dz), s = l > lim ? lim / l : 1;
    pos[i * 3] = x + dx * s; pos[i * 3 + 1] = Math.max(Math.min(0, y), y + dy * s); pos[i * 3 + 2] = z + dz * s;
    const k = (1 - 0.09 * stage) * (1 - 0.93 * Math.min(1, burnt * 2)); col[i * 3] *= k; col[i * 3 + 1] *= k * 0.98; col[i * 3 + 2] *= k * 0.96;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('face', F); g.computeVertexNormals(); g.computeBoundingSphere();
  done.set(key, g); return g;
}
