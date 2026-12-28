// Procedural low-poly models. Every part is merged into one lit mesh plus one glowing mesh,
// so a tank costs four draw calls instead of thirty. Local +z is forward.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { detailed, plates } from './surface.js';

export const PALETTE = {
  '-1': { main: 0x9a9280, trim: 0x6b6558, dark: 0x3b3933, glow: 0xffd27a },
  0: { main: 0xe9e5dd, trim: 0xc3202a, dark: 0x3b3d42, glow: 0xff5a35 },
  1: { main: 0x2b3a5c, trim: 0x2f7bea, dark: 0x161a24, glow: 0x46b8ff },
};
export const bodyMat = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.52, flatShading: true }), 'metal');
export const propMat = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.68, flatShading: true }), 'prop'); // houses, crates, fences: worn, but without the joints of machines
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const wreckMat = detailed(new THREE.MeshStandardMaterial({ color: 0x1c1a19, metalness: 0.3, roughness: 0.95, flatShading: true }), 'metal');

// Faint shade at the foot of a part, as if the light had trouble getting there.
function ground(g) {
  const p = g.attributes.position, c = g.attributes.color; let low = Infinity, top = -Infinity; for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); top = Math.max(top, p.getY(i)); }
  const h = Math.min(2.4, (top - low) * 0.5) || 1; for (let i = 0; i < p.count; i++) { const k = 0.7 + 0.3 * Math.min(1, (p.getY(i) - low) / h); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return g;
}

// Box whose top face can be shrunk and shifted: the base shape for armor plates.
export function wedge(w, h, d, tx = 1, tz = 1, shift = 0) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tx); p.setZ(i, p.getZ(i) * tz + shift); }
  return g;
}
export const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
const tube = (r, len, seg = 8, r2 = r) => cyl(r2, r, len, seg).rotateX(Math.PI / 2); // points to +z

/** Collects coloured pieces (add: lit, glow: shining) and merges them into at most two meshes. */
export class Part {
  constructor(name) { this.name = name; this.solid = []; this.lit = []; }
  push(list, g, color, x, y, z, rx, ry, rz, boost) {
    g = g.index ? g.toNonIndexed() : g;
    if (list === this.solid) g.setAttribute('face', new THREE.BufferAttribute(plates(g), 4)); g.deleteAttribute('uv');
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z); g.computeVertexNormals();
    const c = new THREE.Color(color).multiplyScalar(boost), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g); return this;
  }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.push(this.solid, g, color, x, y, z, rx, ry, rz, 1); }
  glow(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.push(this.lit, g, color, x, y, z, rx, ry, rz, 2.4); }
  both(f) { f(1, this); f(-1, this); return this; }
  build(x = 0, y = 0, z = 0) {
    const o = new THREE.Group(); o.name = this.name; o.position.set(x, y, z);
    if (this.solid.length) { const m = new THREE.Mesh(ground(mergeGeometries(this.solid)), bodyMat); m.castShadow = m.receiveShadow = true; o.add(m); }
    if (this.lit.length) o.add(new THREE.Mesh(mergeGeometries(this.lit), glowMat));
    return o;
  }
}

function tank(c) {
  const hull = new Part('hull')
    .add(wedge(4.1, 1.05, 7, 0.86, 0.8, -0.25), c.main, 0, 1.45, 0)
    .add(wedge(3.4, 0.7, 5.6, 0.9, 0.95), c.dark, 0, 0.8, 0)
    .add(wedge(3.3, 0.35, 1.6, 0.8, 0.5, -0.3), c.trim, 0, 1.75, 2.35, 0.32)
    .add(wedge(2.6, 0.5, 1.7, 0.9, 0.8), c.dark, 0, 2.1, -2.3)
    .both((s, hull) => {
      hull.add(wedge(1.15, 1.25, 7.3, 1, 0.78), c.dark, s * 2.25, 0.75, 0)
        .add(wedge(1.35, 0.28, 7.1, 0.8, 0.92), c.main, s * 2.25, 1.55, 0)
        .add(wedge(0.12, 0.42, 3.4), c.trim, s * 2.95, 1.28, 0.4)
        .glow(new THREE.BoxGeometry(0.55, 0.16, 0.12), c.glow, s * 1.35, 1.35, 3.42)
        .glow(new THREE.BoxGeometry(0.7, 0.2, 0.1), c.glow, s * 0.7, 2.05, -3.12);
      for (let i = -2; i <= 2; i++) hull.add(cyl(0.48, 0.48, 1.3, 8).rotateZ(Math.PI / 2), 0x55565a, s * 2.28, 0.52, i * 1.25);
    });
  const turret = new Part('turret')
    .add(wedge(2.7, 0.95, 3.3, 0.72, 0.66, -0.2), c.main, 0, 0.5, -0.1)
    .add(wedge(1.1, 0.75, 1, 0.8, 0.7), c.trim, 0, 0.42, 1.6)
    .add(wedge(1.6, 0.6, 1.1, 0.8, 0.8), c.dark, 0, 0.5, -1.95)
    .add(cyl(0.36, 0.42, 0.28, 8), c.dark, -0.55, 1.1, -0.35)
    .add(cyl(0.03, 0.04, 1.7, 4), c.dark, 0.95, 1.6, -1.3)
    .glow(new THREE.BoxGeometry(0.5, 0.12, 0.12), c.glow, 0.45, 0.88, 0.95)
    .both((s, turret) => turret.add(wedge(0.3, 0.6, 2, 1, 0.7), c.trim, s * 1.35, 0.45, -0.1, 0, 0, s * 0.25));
  const barrel = new Part('barrel')
    .add(tube(0.2, 3.3), c.dark, 0, 0, 1.7).add(tube(0.3, 0.7), c.main, 0, 0, 0.6).add(tube(0.29, 0.6), c.dark, 0, 0, 3.4)
    .glow(tube(0.14, 0.08), c.glow, 0, 0, 3.72);
  const root = new THREE.Group(), t = turret.build(0, 2, -0.3);
  t.add(barrel.build(0, 0.55, 1.7)); root.add(hull.build(), t);
  return root;
}

// Vehicles. Part names used by the view: turret, barrel (or barrelL/barrelR), gun (second turret), rotor, tail, brace, arm.
function titan(c) { // four track pods, slab armour and one very long gun
  const hull = new Part('hull')
    .add(wedge(5.2, 1.5, 8.6, 0.84, 0.84, -0.3), c.main, 0, 1.9, 0).add(wedge(4.6, 0.9, 8, 0.95, 0.96), c.dark, 0, 1, 0)
    .add(wedge(4.8, 0.5, 2.4, 0.8, 0.5, -0.5), c.trim, 0, 2.25, 3.1, 0.38).add(wedge(3.6, 0.8, 2, 0.9, 0.8), c.dark, 0, 2.8, -3)
    .both((s, p) => {
      for (const z of [2.45, -2.45]) p.add(wedge(1.7, 1.7, 4.5, 1, 0.72), c.dark, s * 2.85, 0.95, z).add(wedge(2, 0.42, 4.6, 0.82, 0.86), c.main, s * 2.9, 1.98, z).add(wedge(0.16, 0.7, 2.6), c.trim, s * 3.86, 1.7, z);
      for (let i = 0; i < 6; i++) p.add(cyl(0.62, 0.62, 1.8, 8).rotateZ(Math.PI / 2), 0x55565a, s * 2.88, 0.66, -3.9 + i * 1.56);
      p.glow(new THREE.BoxGeometry(0.8, 0.2, 0.12), c.glow, s * 1.6, 1.85, 4.28).glow(cyl(0.28, 0.28, 0.12, 8).rotateX(Math.PI / 2), c.glow, s * 1.1, 2.75, -4.05).add(cyl(0.3, 0.36, 1.5, 6), c.dark, s * 1.5, 3.4, -3.3, -0.3);
    });
  const turret = new Part('turret').add(wedge(4.2, 1.5, 4.6, 0.72, 0.68, -0.35), c.main, 0, 0.75, -0.3).add(wedge(4.5, 0.35, 4.8, 0.92, 0.92), c.trim, 0, 0.1, -0.3)
    .add(wedge(1.9, 1.15, 1.5, 0.8, 0.7), c.dark, 0, 0.7, 2.1).add(cyl(0.5, 0.6, 0.4, 8), c.dark, -0.9, 1.65, -0.7).add(cyl(0.04, 0.05, 2.4, 4), c.dark, 1.3, 2.4, -1.7).glow(new THREE.BoxGeometry(0.9, 0.16, 0.12), c.glow, 0.6, 1.3, 1.22)
    .both((s, p) => p.add(wedge(0.5, 1.1, 3.4, 1, 0.75), c.dark, s * 2.15, 0.7, -0.3, 0, 0, s * 0.2).add(wedge(0.7, 0.5, 0.9), c.trim, s * 1.5, 1.5, 0.3));
  const barrel = new Part('barrel').add(tube(0.36, 4.8, 8, 0.28), c.dark, 0, 0, 2.4).add(tube(0.5, 1.3), c.main, 0, 0, 0.7).add(tube(0.48, 0.9), c.trim, 0, 0, 4.7).glow(tube(0.24, 0.1), c.glow, 0, 0, 5.18);
  const root = new THREE.Group(), t = turret.build(0, 2.6, -0.4); t.add(barrel.build(0, 0.75, 2.5)); root.add(hull.build(), t); return root;
}

function viper(c) { // attack helicopter: slim body, stub wings, four-blade rotor
  const hull = new Part('hull').add(wedge(1.7, 1.7, 5, 0.75, 0.8, -0.2), c.main, 0, 1.5, 0.6).add(wedge(1.2, 1, 1.9, 0.6, 0.4, -0.35), c.dark, 0, 2.15, 1.9).add(wedge(1.3, 0.8, 1.6, 0.6, 0.5), c.trim, 0, 1.25, 3.3)
    .add(wedge(1.2, 0.9, 2.2, 0.8, 0.8), c.dark, 0, 2.6, -0.4).add(tube(0.42, 5, 6, 0.24).rotateY(Math.PI), c.main, 0, 1.75, -4.2).add(wedge(0.18, 2, 1.1, 1, 0.5, -0.4), c.trim, 0, 2.6, -6.4).add(wedge(2.4, 0.14, 0.8, 0.8, 0.7), c.main, 0, 1.8, -5.9).add(cyl(0.16, 0.2, 0.8, 6), c.dark, 0, 3.2, -0.2)
    .glow(new THREE.BoxGeometry(0.75, 0.16, 0.5), c.glow, 0, 2.12, 2.75, 0.5)
    .both((s, p) => {
      p.add(wedge(2.1, 0.2, 1.3, 1, 0.7), c.main, s * 1.8, 1.5, 0).add(wedge(0.2, 0.6, 1.5, 1, 0.7), c.trim, s * 2.85, 1.45, 0).add(tube(0.36, 1.7), c.dark, s * 2.1, 1.1, 0.1).glow(tube(0.24, 0.08), c.glow, s * 2.1, 1.1, 0.98)
        .add(cyl(0.3, 0.38, 1.7, 8).rotateX(Math.PI / 2), c.dark, s * 0.85, 2.5, -0.6).glow(cyl(0.24, 0.24, 0.1, 8).rotateX(Math.PI / 2), c.glow, s * 0.85, 2.5, -1.5).add(tube(0.07, 3.2, 5), c.dark, s * 0.95, 0.1, 0.5).add(cyl(0.05, 0.05, 1, 4), c.dark, s * 0.85, 0.55, 1.3, 0, 0, s * 0.2).add(cyl(0.05, 0.05, 1, 4), c.dark, s * 0.85, 0.55, -0.5, 0, 0, s * 0.2);
    });
  const rotor = new Part('rotor').add(cyl(0.3, 0.35, 0.3, 8), c.dark); for (let i = 0; i < 4; i++) rotor.add(wedge(0.34, 0.07, 4.6), i % 2 ? c.dark : c.trim, Math.sin((i * Math.PI) / 2) * 2.4, 0.1, Math.cos((i * Math.PI) / 2) * 2.4, 0, (i * Math.PI) / 2, 0);
  const tail = new Part('tail'); for (let i = 0; i < 3; i++) tail.add(wedge(0.06, 1.7, 0.2), c.dark, 0, 0, 0, (i * Math.PI) / 3, 0, 0);
  const gun = new Part('turret').add(cyl(0.34, 0.26, 0.4, 8), c.dark, 0, 0, 0).add(tube(0.09, 1.9, 6), c.dark, 0.12, -0.12, 0.9).add(tube(0.09, 1.9, 6), c.dark, -0.12, -0.12, 0.9).glow(tube(0.07, 0.06, 6), c.glow, 0, -0.12, 1.88);
  const root = new THREE.Group(); root.add(hull.build(), rotor.build(0, 3.6, -0.2), tail.build(0.3, 2.9, -6.6), gun.build(0, 0.62, 2.5)); return root;
}

function phantom(c) { // swept delta fighter with twin tails and two engines
  const hull = new Part('hull').add(wedge(1.5, 1, 8, 0.6, 0.78, -0.4), c.main, 0, 1, 0.4).add(wedge(0.95, 0.6, 2.6, 0.3, 0.3, 0.4), c.dark, 0, 1.6, 1.7).add(wedge(0.7, 0.45, 2.4, 0.5, 0.3, -0.5), c.trim, 0, 0.95, 4.9)
    .glow(new THREE.BoxGeometry(0.4, 0.1, 1.2), c.glow, 0, 1.86, 1.9).add(wedge(2.6, 0.7, 3.2, 0.8, 0.8), c.dark, 0, 0.95, -2)
    .both((s, p) => {
      const w = new THREE.BufferGeometry(), v = [[0.6, 0, 2.6], [5, 0, -2.4], [5, 0, -3.4], [0.6, 0, -3]], h = 0.16, P = [];
      const q = (a, b, d) => P.push(...a, ...b, ...d), up = (o, y) => [o[0] * s, y, o[2]], T = v.map((o) => up(o, h)), B = v.map((o) => up(o, -h * 0.4)), f = (a, b, d) => (s > 0 ? q(a, d, b) : q(a, b, d));
      f(T[0], T[1], T[2]); f(T[0], T[2], T[3]); f(B[0], B[2], B[1]); f(B[0], B[3], B[2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f(T[i], B[i], B[j]); f(T[i], B[j], T[j]); }
      w.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); w.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3));
      p.add(w, c.main, 0, 0.95, 0).add(wedge(1.6, 0.22, 1, 1, 0.7), c.trim, s * 4, 0.98, -2.6)
        .add(wedge(0.16, 1.9, 1.5, 1, 0.45, -0.5), c.trim, s * 1.35, 2.1, -3, 0, 0, -s * 0.35).add(tube(0.5, 1.8, 8, 0.42), c.dark, s * 0.72, 0.95, -3.7).glow(tube(0.36, 0.14), c.glow, s * 0.72, 0.95, -4.64)
        .add(wedge(0.7, 0.6, 1.9, 0.8, 1), c.dark, s * 1.15, 0.75, 1).add(tube(0.17, 1.9, 6, 0.06), 0xd8d4cc, s * 2.4, 0.66, -0.3).add(tube(0.09, 1.4, 6), c.dark, s * 0.9, 0.75, 2.5);
    });
  const root = new THREE.Group(); root.add(hull.build()); return root;
}

function siege(c) { // open gun carriage, long howitzer, fold-out stabilisers
  const hull = new Part('hull').add(wedge(3.8, 0.9, 8.4, 0.92, 0.94), c.dark, 0, 1, 0).add(wedge(3.4, 1.2, 2.2, 0.8, 0.75, -0.2), c.main, 0, 2, 3).add(wedge(2.8, 0.4, 0.9, 0.8, 0.6), c.trim, 0, 2.4, 3.9, 0.4).add(wedge(3.8, 0.35, 5, 0.95, 0.95), c.main, 0, 1.6, -1.4)
    .both((s, p) => { p.add(wedge(0.95, 1.1, 8.2, 1, 0.82), c.dark, s * 2.25, 0.7, 0).add(wedge(1.15, 0.24, 8, 0.85, 0.94), c.trim, s * 2.25, 1.38, 0).glow(new THREE.BoxGeometry(0.5, 0.16, 0.1), c.glow, s * 1.1, 1.75, 4.14); for (let i = 0; i < 6; i++) p.add(cyl(0.45, 0.45, 1.1, 8).rotateZ(Math.PI / 2), 0x55565a, s * 2.28, 0.48, -3.4 + i * 1.36); });
  const turret = new Part('turret').add(cyl(1.7, 1.9, 0.5, 8), c.dark, 0, 0.2, 0).add(wedge(3, 1.6, 0.35, 0.8, 1), c.main, 0, 1.4, 1.1, -0.15).both((s, p) => p.add(wedge(0.4, 1.9, 1.8, 1, 0.6), c.main, s * 1, 1.1, -0.2).add(wedge(0.7, 0.9, 1.6, 0.9, 0.9), c.dark, s * 1.5, 0.8, -1).glow(new THREE.BoxGeometry(0.1, 0.5, 0.9), c.glow, s * 1.88, 0.85, -1));
  const barrel = new Part('barrel').add(tube(0.42, 6.4, 8, 0.3), c.dark, 0, 0, 2.6).add(tube(0.62, 1.8), c.main, 0, 0, 0).add(tube(0.55, 0.8), c.trim, 0, 0, 5.8).add(wedge(0.5, 0.4, 2.6), c.trim, 0, 0.55, 1).glow(tube(0.24, 0.1), c.glow, 0, 0, 6.24);
  const root = new THREE.Group(), t = turret.build(0, 1.8, -1.2), b = barrel.build(0, 1.9, 0); b.rotation.x = -0.62; t.add(b); root.add(hull.build(), t);
  for (const [i, x, z] of [[0, 2.5, 3], [1, -2.5, 3], [2, 2.5, -3.4], [3, -2.5, -3.4]]) { const s = Math.sign(x), g = new Part('brace' + i).add(wedge(2.6, 0.35, 0.5), c.main, s * 1.3, 0, 0).add(wedge(0.9, 0.3, 1.1, 0.8, 0.8), c.dark, s * 2.6, -0.15, 0).build(x, 1.3, z); g.userData.side = s; root.add(g); }
  return root;
}

function repairTruck(c) { // six wheels, workshop body and a jointed welding arm
  const green = 0x7dffa0, hull = new Part('hull').add(wedge(3.2, 0.7, 6.6, 0.95, 0.96), c.dark, 0, 1, 0).add(wedge(3, 1.6, 2, 0.8, 0.7, -0.25), c.main, 0, 2.1, 2.1).add(wedge(3.1, 1.3, 3.6, 0.92, 0.95), c.main, 0, 1.95, -1.3).add(wedge(3.3, 0.3, 3.8), c.trim, 0, 1.5, -1.3)
    .glow(new THREE.BoxGeometry(2, 0.4, 0.1), c.glow, 0, 2.45, 2.98, -0.35).glow(new THREE.BoxGeometry(0.28, 0.9, 0.08), green, 0, 2.05, -3.12).glow(new THREE.BoxGeometry(0.9, 0.28, 0.08), green, 0, 2.05, -3.12)
    .both((s, p) => { for (const z of [2.2, -0.6, -2.4]) p.add(cyl(0.78, 0.78, 0.7, 10).rotateZ(Math.PI / 2), 0x2a2a2d, s * 1.7, 0.78, z).add(cyl(0.36, 0.36, 0.76, 6).rotateZ(Math.PI / 2), 0x77777a, s * 1.7, 0.78, z); p.glow(new THREE.BoxGeometry(0.08, 0.26, 0.9), green, s * 1.5, 2.1, -1.3).glow(new THREE.BoxGeometry(0.08, 0.9, 0.26), green, s * 1.5, 2.1, -1.3).add(cyl(0.3, 0.3, 2.4, 8).rotateX(Math.PI / 2), c.dark, s * 1.1, 2.85, -1.6); });
  const gun = new Part('turret').add(cyl(0.4, 0.5, 0.4, 8), c.dark, 0, 0.1, 0).add(tube(0.09, 1.3, 6), c.dark, 0, 0.25, 0.8);
  const arm = new Part('arm').add(cyl(0.6, 0.7, 0.5, 8), c.dark, 0, 0.1, 0).add(wedge(0.45, 2.6, 0.5, 0.8, 0.8), c.trim, 0, 1.3, 0.5, 0.4).add(wedge(0.36, 0.36, 2.6), c.main, 0, 2.5, 2.1, 0.12).add(cyl(0.3, 0.3, 0.6, 6).rotateZ(Math.PI / 2), c.dark, 0, 2.55, 0.95).glow(new THREE.OctahedronGeometry(0.34), green, 0, 2.3, 3.5);
  const root = new THREE.Group(); root.add(hull.build(), gun.build(0, 3, 2), arm.build(0, 2.6, -1.4)); return root;
}

function scout(c) { // small sensor disc on four ducted rotors
  const hull = new Part('hull').add(cyl(0.7, 0.95, 0.45, 8), c.main, 0, 0.7, 0).add(cyl(0.4, 0.7, 0.3, 8), c.trim, 0, 1.05, 0).glow(cyl(0.97, 0.97, 0.08, 8), c.glow, 0, 0.66, 0).add(cyl(0.02, 0.03, 0.9, 4), c.dark, 0.2, 1.5, -0.3)
    .both((s, p) => { for (const z of [1.05, -1.05]) p.add(wedge(0.2, 0.14, 1.5), c.dark, s * 0.75, 0.72, z * 0.7, 0, Math.atan2(s * 1.15, z), 0).add(new THREE.TorusGeometry(0.62, 0.09, 5, 12).rotateX(Math.PI / 2), c.main, s * 1.25, 0.78, z); });
  const root = new THREE.Group(); root.add(hull.build());
  for (const [x, z] of [[1.25, 1.05], [-1.25, 1.05], [1.25, -1.05], [-1.25, -1.05]]) root.add(new Part('rotor').add(wedge(0.12, 0.03, 1.1), c.dark).add(wedge(1.1, 0.03, 0.12), c.dark).build(x, 0.8, z));
  root.add(new Part('turret').add(new THREE.SphereGeometry(0.36, 8, 6), c.dark, 0, 0, 0).glow(cyl(0.18, 0.18, 0.1, 8).rotateX(Math.PI / 2), c.glow, 0, -0.04, 0.34).build(0, 0.42, 0.35)); return root;
}

function dreadnought(c) { // mobile fortress: four giant track units, stepped hull, twin guns, reactor spine
  const hull = new Part('hull').add(wedge(7.6, 2, 14.5, 0.86, 0.9, -0.2), c.main, 0, 3, 0).add(wedge(6.6, 1.3, 13.4), c.dark, 0, 1.7, 0).add(wedge(6.8, 0.8, 3.4, 0.7, 0.4, -0.9), c.trim, 0, 3.4, 6.3, 0.36).add(wedge(6, 1.2, 9, 0.84, 0.86), c.main, 0, 4.5, -1.2).add(wedge(4.6, 1.3, 3.2, 0.8, 0.75), c.dark, 0, 5.2, -5)
    .add(wedge(3.2, 1.4, 1.4, 0.85, 0.7), c.dark, 0, 2.6, 7.4)
    .both((s, p) => {
      for (const z of [4.4, -4.4]) {
        p.add(wedge(2.9, 3, 7, 1, 0.7), c.dark, s * 4.5, 1.55, z).add(wedge(3.3, 0.7, 7.2, 0.8, 0.82), c.main, s * 4.55, 3.35, z).add(wedge(0.24, 1.2, 4.4, 1, 0.8), c.trim, s * 6.1, 2.6, z).glow(new THREE.BoxGeometry(0.12, 0.22, 3.4), c.glow, s * 6.24, 3.1, z);
        for (let i = 0; i < 4; i++) p.add(cyl(1, 1, 3.05, 8).rotateZ(Math.PI / 2), 0x55565a, s * 4.5, 1.05, z - 2.7 + i * 1.8);
      }
      p.add(cyl(0.55, 0.7, 2.6, 8), c.dark, s * 1.7, 6.4, -5.4, -0.25).glow(cyl(0.44, 0.44, 0.12, 8), c.glow, s * 1.7, 7.68, -5.72, -0.25).glow(new THREE.BoxGeometry(1.6, 0.3, 0.16), c.glow, s * 2, 3.1, 7.32).add(wedge(1.1, 1.6, 3, 0.7, 0.8), c.trim, s * 3.3, 5, -1.8);
    });
  for (const z of [-6.9, -7.1]) hull.glow(new THREE.BoxGeometry(4, 0.35, 0.12), c.glow, 0, 3.2 + (z + 7) * 6, -7.35);
  const turret = new Part('turret').add(cyl(3, 3.4, 0.6, 10), c.dark, 0, 0.2, 0).add(wedge(6, 2.2, 6.4, 0.72, 0.7, -0.5), c.main, 0, 1.5, -0.2).add(wedge(6.3, 0.5, 6.6, 0.92, 0.92), c.trim, 0, 0.6, -0.2).add(wedge(4.2, 1.6, 1.8, 0.85, 0.7), c.dark, 0, 1.4, 3).glow(new THREE.BoxGeometry(2, 0.22, 0.14), c.glow, 0, 2.35, 1.72)
    .both((s, p) => p.add(wedge(0.8, 1.7, 5, 1, 0.75), c.dark, s * 3.05, 1.4, -0.3, 0, 0, s * 0.18).add(cyl(0.05, 0.08, 3.6, 4), c.dark, s * 1.9, 4, -2.4));
  const root = new THREE.Group(), t = turret.build(0, 5, 0.6);
  for (const [n, x] of [['barrelL', 1.3], ['barrelR', -1.3]]) t.add(new Part(n).add(tube(0.52, 6.6, 8, 0.4), c.dark, 0, 0, 3.3).add(tube(0.74, 1.9), c.main, 0, 0, 1).add(tube(0.68, 1.3), c.trim, 0, 0, 6).glow(tube(0.34, 0.12), c.glow, 0, 0, 6.7).glow(tube(0.6, 0.18), c.glow, 0, 0, 3.2).build(x, 1.5, 3.4));
  const gun = new Part('gun').add(cyl(1, 1.2, 0.4, 8), c.dark, 0, 0.1, 0).add(wedge(1.7, 1, 2, 0.75, 0.75), c.main, 0, 0.7, -0.1).glow(new THREE.BoxGeometry(0.6, 0.12, 0.1), c.glow, 0, 0.95, 0.82).both((s, p) => p.add(tube(0.13, 2.1, 6), c.dark, s * 0.6, 0.7, 1.5));
  t.add(gun.build(0, 2.6, -1)); root.add(hull.build(), t); return root;
}

function mech(c) {
  const root = new THREE.Group(), body = new THREE.Group(); body.name = 'body'; root.add(body);
  const pelvis = new Part('pelvis')
    .add(wedge(1.7, 0.8, 1.3, 0.8, 0.8), c.dark).add(wedge(0.8, 0.9, 1.5, 0.7, 0.8), c.trim, 0, -0.1, 0.1).build(0, 3.1, 0);
  const torso = new Part('torso')
    .add(wedge(2.5, 1.5, 1.9, 1.15, 1.05), c.main, 0, 1.05, 0)
    .add(wedge(1.5, 0.7, 1.3, 1.2, 1.1), c.dark, 0, 0.1, 0)
    .add(wedge(1.4, 0.95, 0.7, 0.8, 0.5, -0.12), c.trim, 0, 1.15, 1.1)
    .add(wedge(0.95, 0.75, 1.15, 0.7, 0.65, -0.12), c.main, 0, 2.2, 0.35)
    .glow(new THREE.BoxGeometry(0.7, 0.16, 0.12), c.glow, 0, 2.18, 0.9)
    .glow(cyl(0.2, 0.2, 0.1, 8).rotateX(Math.PI / 2), c.glow, 0, 1.2, 1.4)
    .add(wedge(1.7, 1.5, 0.8, 0.85, 0.8), c.dark, 0, 1.25, -1.2)
    .add(cyl(0.03, 0.04, 1.6, 4), c.dark, 0.5, 2.7, -0.9);
  const torsoG = torso.build(0, 3.45, 0);
  for (const s of [1, -1]) {
    const arm = new Part('arm' + (s > 0 ? 'L' : 'R'))
      .add(wedge(1.05, 1, 1.5, 0.8, 0.8), c.main, s * 0.35, 0.35, 0).add(wedge(0.25, 0.8, 1.7, 1, 0.7), c.trim, s * 0.92, 0.35, 0)
      .add(wedge(0.6, 1, 0.7), c.dark, s * 0.25, -0.35, 0)
      .add(wedge(0.8, 0.75, 1.9, 0.85, 0.9), c.main, s * 0.25, -0.95, 0.8)
      .add(tube(0.2, 1.5), c.dark, s * 0.25 - 0.17, -0.95, 2.2).add(tube(0.2, 1.5), c.dark, s * 0.25 + 0.17, -0.95, 2.2)
      .glow(new THREE.BoxGeometry(0.1, 0.12, 1.1), c.glow, s * 0.68, -0.85, 0.8);
    const ag = arm.build(s * 1.65, 1.35, 0); torsoG.add(ag);
    if (s < 0) { // energy blade, shown only while striking
      const blade = new Part('blade').glow(wedge(0.16, 0.7, 5, 1, 0.55, 0.6), c.glow, 0, 0, 2.9).add(wedge(0.5, 0.6, 1, 0.8, 0.8), c.dark, 0, 0, 0.2).build(s * 0.25, -0.95, 1.6);
      blade.visible = false; ag.add(blade);
    }
    // Shoulder missile pod
    const pod = new Part('pod').add(wedge(0.95, 0.8, 1.4, 0.9, 0.95), c.dark).add(wedge(1.02, 0.2, 1.5, 0.8, 0.9), c.trim, 0, 0.45, 0);
    for (const i of [-0.24, 0.24]) for (const j of [-0.18, 0.18]) pod.glow(cyl(0.11, 0.11, 0.06, 6).rotateX(Math.PI / 2), c.glow, i, j, 0.72);
    torsoG.add(pod.build(s * 1.25, 2.4, -0.3));
    // Back wing: folded when walking, spread when hovering
    const wing = new Part('wing' + (s > 0 ? 'L' : 'R'))
      .add(wedge(0.22, 2.6, 1.1, 1, 0.45, -0.3), c.main, 0, 1.1, 0).add(wedge(0.26, 1.4, 0.35, 1, 0.6, -0.1), c.trim, 0, 1.2, -0.55)
      .add(cyl(0.36, 0.45, 0.9, 8), c.dark, 0, -0.1, 0).glow(cyl(0.3, 0.3, 0.1, 8), c.glow, 0, -0.58, 0);
    const wg = wing.build(s * 0.75, 1.4, -1.6); torsoG.add(wg);
    // Leg chain: thigh > shin > foot
    const thigh = new Part('thigh' + (s > 0 ? 'L' : 'R')).add(wedge(0.85, 1.6, 1.05, 1.15, 1.15), c.main, 0, -0.65, 0)
      .add(cyl(0.45, 0.45, 1, 8).rotateZ(Math.PI / 2), c.dark, 0, 0, 0).add(wedge(0.2, 1.1, 0.8, 1, 0.8), c.trim, s * 0.52, -0.6, 0).build(s * 1.05, 3, 0);
    const shin = new Part('shin').add(cyl(0.36, 0.36, 0.95, 8).rotateZ(Math.PI / 2), c.dark)
      .add(wedge(0.95, 1.5, 1.1, 0.8, 0.8), c.main, 0, -0.8, 0).add(wedge(0.7, 0.9, 0.3, 0.7, 1), c.trim, 0, -0.6, 0.55)
      .glow(new THREE.BoxGeometry(0.3, 0.5, 0.1), c.glow, 0, -0.8, -0.56).build(0, -1.4, 0);
    const foot = new Part('foot').add(wedge(1.15, 0.45, 1.9, 0.7, 0.65, -0.12), c.dark, 0, -0.05, 0.25).add(wedge(0.8, 0.3, 0.8, 0.7, 0.6), c.main, 0, 0.18, 0.3).build(0, -1.4, 0);
    shin.add(foot); thigh.add(shin); body.add(thigh);
  }
  body.add(pelvis, torsoG);
  return root;
}

function gunHead(c, scale = 1) { // twin machine gun
  const p = new Part('turret').add(wedge(2.2, 1.3, 2.6, 0.75, 0.75, -0.1), c.main, 0, 0.6, 0).add(wedge(2.5, 0.35, 2.7, 0.9, 0.9), c.trim, 0, 0.1, 0)
    .glow(new THREE.BoxGeometry(0.9, 0.18, 0.1), c.glow, 0, 0.75, 1.15)
    .both((s, p) => p.add(tube(0.17, 2.6), c.dark, s * 1.15, 0.5, 1.6).add(wedge(0.5, 0.7, 1.4, 0.9, 0.9), c.dark, s * 1.15, 0.5, 0.2));
  const g = p.build(); g.scale.setScalar(scale); return g;
}

function plasmaHead(c) { // one heavy barrel wrapped in glowing coils
  const p = new Part('turret').add(wedge(3, 1.7, 3, 0.75, 0.75, -0.2), c.main, 0, 0.8, -0.3).add(wedge(3.3, 0.4, 3.2, 0.9, 0.9), c.trim, 0, 0.1, -0.2)
    .add(tube(0.42, 3.4, 8, 0.34), c.dark, 0, 0.9, 2.6).add(tube(0.62, 0.7), c.main, 0, 0.9, 4.1).glow(tube(0.34, 0.12), c.glow, 0, 0.9, 4.5);
  for (const z of [1.6, 2.3, 3]) p.glow(tube(0.56, 0.2), c.glow, 0, 0.9, z);
  return p.both((s, p) => p.add(wedge(0.7, 1.3, 2.2, 0.7, 0.7), c.dark, s * 1.75, 0.8, -0.4).glow(new THREE.BoxGeometry(0.1, 0.9, 0.3), c.glow, s * 2.12, 0.8, -0.4)).build();
}
function missileHead(c) { // two launch boxes tilted upwards
  const p = new Part('turret').add(wedge(1.6, 1.5, 2, 0.8, 0.8), c.dark, 0, 0.6, 0).add(cyl(1.7, 1.9, 0.4, 8), c.trim, 0, 0.1, 0).glow(new THREE.BoxGeometry(0.7, 0.16, 0.1), c.glow, 0, 1, 0.95);
  const box = new Part('box').both((s, b) => {
    b.add(wedge(1.5, 1.5, 3), c.main, s * 1.65, 0, 0).add(wedge(1.6, 0.25, 3.1, 0.9, 1), c.trim, s * 1.65, 0.85, 0);
    for (const i of [-0.36, 0.36]) for (const j of [-0.36, 0.36]) b.glow(tube(0.22, 0.1), c.glow, s * 1.65 + i, j, 1.52);
  }).build(0, 1.5, 0);
  box.rotation.x = -0.35; const g = p.build(); g.add(box); return g;
}
function flakHead(c) { // four fast barrels and a turning radar
  const g = new Part('turret').add(wedge(2, 1.4, 2.4, 0.8, 0.75, -0.1), c.main, 0, 0.7, -0.2).add(wedge(2.3, 0.35, 2.6, 0.9, 0.9), c.trim, 0, 0.1, 0).glow(new THREE.BoxGeometry(0.8, 0.16, 0.1), c.glow, 0, 0.9, 0.95)
    .both((s, p) => { p.add(wedge(0.8, 1.5, 1.6, 0.9, 0.9), c.dark, s * 1.35, 0.8, 0.1); for (const y of [0.5, 1.15]) p.add(tube(0.12, 3), c.dark, s * 1.35, y + 0.15, 2, -0.12).glow(tube(0.09, 0.08), c.glow, s * 1.35, y + 0.33, 3.5, -0.12); }).build();
  g.add(new Part('spin').add(wedge(2.2, 0.8, 0.15, 0.8, 1), c.trim, 0, 0.7, 0.1).add(cyl(0.1, 0.14, 0.7, 6), c.dark, 0, 0.2, 0).glow(new THREE.BoxGeometry(1.6, 0.08, 0.06), c.glow, 0, 0.7, 0.2).build(0, 1.5, -0.6));
  return g;
}

const tower = (makeHead) => (c) => { // the same mast carries every gun type
  const p = new Part('base').add(cyl(3.3, 4.3, 1.2, 8), c.dark, 0, 0.6, 0).add(cyl(2.7, 3.2, 0.8, 8), c.main, 0, 1.6, 0)
    .add(cyl(1.35, 2.1, 7.2, 8), c.main, 0, 5.4, 0).add(cyl(2.3, 1.4, 1.1, 8), c.trim, 0, 9.4, 0).add(cyl(2.4, 2.4, 0.4, 8), c.dark, 0, 10.1, 0)
    .glow(cyl(1.62, 1.72, 0.3, 8), c.glow, 0, 6.5, 0).glow(cyl(2.9, 3, 0.22, 8), c.glow, 0, 2.1, 0);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; p.add(wedge(0.7, 6, 1.6, 1, 0.3, -0.5), c.dark, Math.sin(a) * 2, 4, Math.cos(a) * 2, 0, a, 0); }
  const root = new THREE.Group(), h = makeHead(c); h.position.y = 10.4; root.add(p.build(), h); return root;
};

function outpost(c) {
  const p = new Part('base').add(cyl(9, 10, 0.9, 10), c.dark, 0, 0.45, 0).add(wedge(9.5, 4.4, 7.5, 0.82, 0.78), c.main, 0, 3, 0)
    .add(wedge(6.2, 2.2, 5, 0.8, 0.8), c.dark, 0, 6.2, 0).add(cyl(1.7, 2.1, 1.8, 8), c.trim, 0, 8.1, 0)
    .add(wedge(10, 0.5, 8, 0.96, 0.95), c.trim, 0, 5.1, 0);
  for (const z of [1, -1]) p.add(wedge(4.4, 3, 0.8, 0.9, 1), c.dark, 0, 2.3, z * 3.5).glow(new THREE.BoxGeometry(3.4, 0.2, 0.2), c.glow, 0, 4.05, z * 3.55);
  p.both((s) => p.add(cyl(1, 1.2, 4.6, 8), c.main, s * 6.4, 3, 2.4).add(cyl(1.15, 1.15, 0.5, 8), c.trim, s * 6.4, 5.3, 2.4).glow(cyl(1.06, 1.06, 0.2, 8), c.glow, s * 6.4, 4.4, 2.4)
    .add(wedge(1.6, 2.6, 3, 0.7, 0.8), c.dark, s * 6, 2, -2.6).add(cyl(0.05, 0.08, 6, 4), c.dark, s * 2.6, 9.5, -1.6));
  const root = new THREE.Group(), h = gunHead(c); h.position.y = 9; root.add(p.build(), h); return root;
}

function baseTurret(c) {
  const p = new Part('base').add(cyl(3, 4, 1.4, 6), c.dark, 0, 0.7, 0).add(cyl(2, 2.7, 3.2, 6), c.main, 0, 3, 0).add(cyl(2.4, 2, 0.6, 6), c.trim, 0, 4.9, 0).glow(cyl(2.35, 2.45, 0.2, 6), c.glow, 0, 2.7, 0);
  const t = new Part('turret').add(wedge(3.4, 1.8, 3.8, 0.7, 0.7, -0.2), c.main, 0, 1, 0).add(wedge(1.4, 1.1, 1.2, 0.8, 0.7), c.trim, 0, 1, 1.8)
    .add(tube(0.38, 4), c.dark, 0, 1.1, 3.6).add(tube(0.52, 0.9), c.main, 0, 1.1, 5.2).glow(tube(0.25, 0.1), c.glow, 0, 1.1, 5.7).glow(new THREE.BoxGeometry(1, 0.2, 0.1), c.glow, 0, 1.65, 1.35);
  const root = new THREE.Group(); root.add(p.build(), t.build(0, 5.2, 0)); return root;
}

function hq(c) {
  const p = new Part('base').add(cyl(14.5, 16, 1.6, 8), c.dark, 0, 0.8, 0).add(cyl(9.5, 12.5, 6, 8), c.main, 0, 4.6, 0)
    .add(cyl(10, 10, 0.9, 8), c.trim, 0, 8, 0).add(cyl(5.6, 8, 5.5, 8), c.main, 0, 11.2, 0).add(cyl(6.2, 6.2, 0.7, 8), c.dark, 0, 14.2, 0)
    .add(cyl(2.6, 4.2, 5, 8), c.dark, 0, 17, 0).add(cyl(4.4, 2.8, 1.2, 8), c.trim, 0, 20, 0)
    .glow(cyl(11.1, 11.6, 0.35, 8), c.glow, 0, 4.6, 0).glow(cyl(6.95, 7.15, 0.35, 8), c.glow, 0, 11.4, 0).glow(cyl(3.5, 3.6, 0.7, 8), c.glow, 0, 17, 0)
    .add(wedge(5.5, 4, 3, 0.8, 0.7), c.dark, 0, 3.2, 11).glow(new THREE.BoxGeometry(3.6, 0.3, 0.2), c.glow, 0, 4.6, 12.15);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; p.add(wedge(1.5, 9, 3.2, 0.8, 0.25, -1.2), i % 2 ? c.trim : c.dark, Math.sin(a) * 11.2, 5.2, Math.cos(a) * 11.2, 0, a, 0); }
  p.both((s) => p.add(cyl(0.12, 0.25, 9, 5), c.dark, s * 3.2, 24, -1).glow(new THREE.OctahedronGeometry(0.4), c.glow, s * 3.2, 28.6, -1));
  const dish = new Part('spin').add(wedge(6, 1.6, 0.4, 0.8, 1), c.main, 0, 0.9, 0.4).add(cyl(0.3, 0.4, 1.4, 6), c.dark).glow(new THREE.BoxGeometry(4.4, 0.15, 0.1), c.glow, 0, 0.9, 0.65);
  const root = new THREE.Group(); root.add(p.build(), dish.build(0, 21.2, 0)); return root;
}

function factory(c) { // open front bay: the tank under construction is visible inside
  const p = new Part('base').add(wedge(22, 0.8, 21, 0.98, 0.98), c.dark, 0, 0.4, 0).add(wedge(17, 8, 1.6, 0.96, 1), c.main, 0, 4.6, -8)
    .add(wedge(19, 1.6, 17.5, 0.82, 0.9), c.main, 0, 9.2, -0.4).add(wedge(17, 0.7, 18, 0.95, 0.98), c.trim, 0, 8.1, -0.2)
    .add(wedge(5, 1.6, 6, 0.8, 0.8), c.dark, -3, 10.7, -2).glow(new THREE.BoxGeometry(12, 0.3, 0.2), c.glow, 0, 7.4, 8.7);
  p.both((s) => {
    p.add(wedge(2.6, 8, 16.5, 0.75, 0.96), c.main, s * 7.6, 4.6, -0.3).add(wedge(0.4, 5, 10), c.trim, s * 8.85, 4.4, 0, 0, 0, s * 0.04)
      .glow(new THREE.BoxGeometry(0.2, 5, 0.25), c.glow, s * 6.2, 4, 8).add(cyl(0.8, 1, 5, 8), c.dark, s * 5.5, 12, -5).add(cyl(0.95, 0.95, 0.4, 8), c.trim, s * 5.5, 14, -5);
    for (let i = 0; i < 4; i++) p.glow(new THREE.BoxGeometry(0.4, 0.1, 1.2), c.glow, s * 4.2, 0.86, 9 - i * 4);
  });
  const crane = new Part('crane').add(wedge(13, 0.6, 0.9), c.dark, 0, 0, 0).add(wedge(1.4, 1, 1.4, 0.8, 0.8), c.trim, 0, -0.6, 0).add(cyl(0.12, 0.12, 1.8, 5), c.dark, 0, -1.8, 0).glow(new THREE.OctahedronGeometry(0.28), 0xfff0c0, 0, -2.8, 0);
  const root = new THREE.Group(); root.add(p.build(), crane.build(0, 7.4, 0)); return root;
}

function shieldgen(c) {
  const p = new Part('base').add(cyl(5, 6.2, 1.4, 6), c.dark, 0, 0.7, 0).add(cyl(2.6, 4, 3, 6), c.main, 0, 2.9, 0).add(cyl(3, 2.6, 0.6, 6), c.trim, 0, 4.6, 0).glow(cyl(3.5, 3.7, 0.25, 6), c.glow, 0, 2.4, 0);
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; p.add(wedge(0.9, 7, 1.6, 0.8, 0.5, -0.9), c.main, Math.sin(a) * 3.8, 4.6, Math.cos(a) * 3.8, 0, a, 0); }
  const orb = new Part('spin').glow(new THREE.IcosahedronGeometry(1.5), c.glow).add(new THREE.TorusGeometry(2.3, 0.18, 5, 12), c.dark, 0, 0, 0, 1.2);
  const root = new THREE.Group(); root.add(p.build(), orb.build(0, 7.4, 0)); return root;
}

// Buildings of a base, see base.js for what they do.
function battery(c) { // six launch cells on a turning mount
  const p = new Part('base').add(cyl(3.4, 4.2, 1.2, 8), c.dark, 0, 0.6, 0).add(cyl(2.3, 2.9, 1.8, 8), c.main, 0, 2, 0).add(cyl(2.6, 2.4, 0.4, 8), c.trim, 0, 3.05, 0).glow(cyl(2.86, 2.94, 0.2, 8), c.glow, 0, 1.5, 0);
  const t = new Part('turret').add(wedge(2.2, 1.3, 2.2, 0.85, 0.85), c.dark, 0, 0.6, 0).glow(new THREE.BoxGeometry(0.8, 0.16, 0.1), c.glow, 0, 0.75, 1.02).both((s, q) => q.add(wedge(0.5, 2, 1.5, 0.8, 0.8), c.main, s * 1.95, 1.1, -0.2).add(wedge(0.2, 0.9, 1, 1, 0.7), c.trim, s * 2.25, 1.3, -0.2));
  const box = new Part('box').add(wedge(3.2, 2.2, 4), c.main).add(wedge(3.4, 0.3, 4.2, 0.95, 1), c.trim, 0, 1.2, 0).add(wedge(3.4, 0.3, 0.6), c.dark, 0, -1.15, 1.6).add(wedge(2.6, 1.6, 0.5, 0.8, 0.8), c.dark, 0, 0, -2.1);
  for (const x of [-1, 0, 1]) for (const y of [-0.52, 0.52]) box.add(tube(0.42, 0.16), c.dark, x, y, 2.02).glow(tube(0.27, 0.12), c.glow, x, y, 2.08);
  const root = new THREE.Group(), g = t.build(0, 3.3, 0), b = box.build(0, 2.1, 0.1); b.rotation.x = -0.4; g.add(b); root.add(p.build(), g); return root;
}
function radar(c) { // lattice mast with a large turning dish
  const p = new Part('base').add(cyl(3.6, 4.4, 1.2, 8), c.dark, 0, 0.6, 0).add(wedge(3.4, 2.4, 3.4, 0.85, 0.85), c.main, 0, 2.2, 0).add(wedge(3.8, 0.35, 3.8, 0.95, 0.95), c.trim, 0, 3.5, 0).glow(new THREE.BoxGeometry(1.6, 0.24, 0.1), c.glow, 0, 2.5, 1.62).glow(cyl(3.7, 3.8, 0.18, 8), c.glow, 0, 1.3, 0);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4, s = Math.sin(a), k = Math.cos(a); p.add(wedge(0.4, 8, 0.4, 0.7, 0.7), c.dark, s * 1.15, 7.4, k * 1.15, k * -0.1, 0, s * 0.1); for (let j = 0; j < 3; j++) p.add(wedge(1.9 - j * 0.3, 0.18, 0.18), c.trim, Math.sin(a + 0.785) * 1.05, 5 + j * 2.4, Math.cos(a + 0.785) * 1.05, 0, a + 0.785, 0); }
  p.add(cyl(1.1, 0.8, 0.6, 8), c.dark, 0, 11.5, 0);
  const d = new Part('spin').add(cyl(0.35, 0.5, 1.4, 6), c.dark, 0, 0.6, 0).add(wedge(7.4, 3.1, 0.4, 0.78, 1), c.main, 0, 1.9, -0.5).add(wedge(5.4, 2.2, 0.3, 0.8, 1), c.trim, 0, 1.85, -0.2).add(wedge(0.16, 0.16, 2.6), c.dark, 0, 1.6, 0.9).glow(new THREE.OctahedronGeometry(0.34), c.glow, 0, 1.6, 2.2)
    .both((s, q) => q.add(wedge(0.5, 2.6, 0.9, 0.8, 0.7), c.main, s * 3.3, 1.9, -0.2, 0, s * -0.5, 0).glow(new THREE.BoxGeometry(0.12, 1.8, 0.12), c.glow, s * 2.6, 1.9, 0));
  const root = new THREE.Group(); root.add(p.build(), d.build(0, 11.6, 0)); return root;
}
function generator(c) { // glowing core between two rings, three cooling stacks
  const p = new Part('base').add(cyl(5.6, 6.4, 1.2, 8), c.dark, 0, 0.6, 0).add(cyl(2.9, 3.4, 1.4, 8), c.main, 0, 1.9, 0).add(cyl(3, 2.6, 1.1, 8), c.main, 0, 7, 0).add(cyl(1.6, 2.6, 0.9, 8), c.trim, 0, 8, 0).glow(cyl(1.5, 1.5, 3.9, 8), c.glow, 0, 4.5, 0);
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3 + 0.5, s = Math.sin(a), k = Math.cos(a); p.add(wedge(0.7, 4.4, 1, 0.8, 0.8), c.dark, s * 2.7, 4.4, k * 2.7, 0, a, 0).add(cyl(1, 1.4, 5.4, 8), c.main, s * -4.1, 3.9, k * -4.1).add(cyl(1.15, 1.05, 0.5, 8), c.trim, s * -4.1, 6.5, k * -4.1).glow(cyl(0.8, 0.8, 0.1, 8), c.glow, s * -4.1, 6.78, k * -4.1).add(tube(0.35, 2.6, 6), c.dark, s * -2.9, 2.3, k * -2.9, 0, a, 0); }
  const ring = new Part('spin').add(new THREE.TorusGeometry(2.3, 0.24, 5, 12).rotateX(Math.PI / 2), c.trim).both((s, q) => q.glow(new THREE.BoxGeometry(0.4, 0.5, 0.4), c.glow, s * 2.3, 0, 0));
  const root = new THREE.Group(); root.add(p.build(), ring.build(0, 4.4, 0)); return root;
}
function repairbay(c) { // covered workshop floor with two gantry arms
  const green = 0x7dffa0, p = new Part('base').add(cyl(6.2, 6.6, 0.5, 8), c.dark, 0, 0.25, 0).add(wedge(9.4, 0.7, 5.4, 0.94, 0.9), c.main, 0, 6, -1.6).add(wedge(9.8, 0.3, 5.8, 0.96, 0.94), c.trim, 0, 5.55, -1.6).add(wedge(8.2, 4.6, 0.8, 0.95, 1), c.main, 0, 2.9, -4)
    .glow(new THREE.BoxGeometry(2.2, 0.6, 0.12), green, 0, 3.4, -3.52).glow(new THREE.BoxGeometry(0.6, 2.2, 0.12), green, 0, 3.4, -3.52).glow(new THREE.BoxGeometry(2.4, 0.12, 0.7), green, 0, 6.42, -1.6).glow(new THREE.BoxGeometry(0.7, 0.12, 2.4), green, 0, 6.42, -1.6)
    .both((s, q) => { q.add(wedge(0.9, 5.2, 4.6, 0.8, 0.85), c.main, s * 4.2, 2.9, -1.6).add(wedge(0.2, 2.6, 3), c.trim, s * 4.68, 2.8, -1.6).add(cyl(0.6, 0.8, 1.2, 8), c.dark, s * 3.6, 1, 2.6).add(wedge(0.45, 3.2, 0.5, 0.8, 0.8), c.trim, s * 3.4, 2.9, 2.5, -0.15, 0, s * 0.18).add(wedge(2.6, 0.35, 0.4), c.dark, s * 2, 4.3, 2.3, 0, 0, s * -0.2).glow(new THREE.OctahedronGeometry(0.3), green, s * 0.8, 3.9, 2.3); for (let i = 0; i < 3; i++) q.glow(new THREE.BoxGeometry(0.3, 0.08, 0.9), c.glow, s * 2.4, 0.54, 4.6 - i * 1.9); });
  const root = new THREE.Group(); root.add(p.build()); return root;
}
function platform(c) { // flat landing disc with arrows towards the front
  const p = new Part('base').add(cyl(8, 8.5, 0.16, 16), c.dark, 0, 0.08, 0).add(cyl(5.4, 5.4, 0.06, 16), c.main, 0, 0.18, 0).glow(new THREE.TorusGeometry(7.2, 0.1, 4, 32).rotateX(Math.PI / 2), c.glow, 0, 0.18, 0);
  for (let i = 0; i < 3; i++) p.both((s, q) => q.glow(new THREE.BoxGeometry(2, 0.05, 0.36), c.glow, s * 0.7, 0.24, -2 + i * 2.1, 0, s * 0.75, 0));
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4, s = Math.sin(a) * 8.7, k = Math.cos(a) * 8.7; p.add(wedge(1, 2, 1.4, 0.7, 0.6), c.main, s, 1, k, 0, a, 0).add(wedge(1.1, 0.3, 1.5, 0.9, 0.9), c.trim, s, 0.4, k, 0, a, 0).glow(new THREE.OctahedronGeometry(0.32), c.glow, s, 2.3, k); }
  const root = new THREE.Group(); root.add(p.build()); return root;
}
function barrier(c) { // three emitters around the energy field, the field itself is drawn by the view
  const p = new Part('base').add(new THREE.TorusGeometry(5, 0.5, 5, 18).rotateX(Math.PI / 2), c.dark, 0, 0.25, 0).add(cyl(1.6, 2.1, 0.9, 8), c.main, 0, 0.45, 0).glow(cyl(1.1, 1.1, 0.2, 8), c.glow, 0, 0.95, 0);
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, s = Math.sin(a), k = Math.cos(a); p.add(wedge(0.3, 0.3, 3.6), c.dark, s * 3.1, 0.2, k * 3.1, 0, a, 0).add(wedge(1.3, 2.6, 1.5, 0.6, 0.5, -0.3), c.main, s * 5.1, 1.3, k * 5.1, 0, a, 0).add(wedge(1.4, 0.4, 1.6, 0.9, 0.9), c.trim, s * 5.1, 0.5, k * 5.1, 0, a, 0).glow(new THREE.OctahedronGeometry(0.4), c.glow, s * 4.8, 2.9, k * 4.8); }
  const root = new THREE.Group(); root.add(p.build()); return root;
}

// Destructible scenery, drawn in large numbers: one plain geometry per kind, intact or in ruins.
const PROP = {
  house: [(p) => { p.add(wedge(6.4, 3.4, 5.6, 0.96, 0.96), 0xb9956b, 0, 1.7, 0).add(wedge(6.7, 0.35, 5.9), 0x8d6a4a, 0, 3.45, 0).add(wedge(3.4, 1.9, 4.6, 0.95, 0.95), 0xc4a27a, -1.3, 4.5, 0).add(wedge(3.7, 0.25, 4.9), 0x8d6a4a, -1.3, 5.5, 0).add(cyl(0.7, 0.7, 1.1, 8), 0x6f7f86, 2, 4.2, -1.2).add(wedge(1.2, 2.2, 0.16), 0x4a3626, 0.8, 1.1, 2.76).add(wedge(2.6, 0.14, 1.4), 0x7c4b34, 0.8, 2.5, 3.2, 0.2);
      for (const [x, y, z, w, h] of [[-1.8, 2, 2.74, 1, 0.9], [-1.8, 2, -2.74, 1, 0.9], [1.6, 2, -2.74, 1, 0.9], [-1.3, 4.6, 2.28, 1.4, 0.7]]) p.add(new THREE.BoxGeometry(w, h, 0.12), 0x2b2622, x, y, z); for (const s of [1, -1]) p.add(new THREE.BoxGeometry(0.12, 0.9, 1.1), 0x2b2622, s * 3.14, 2, 0.6); },
    (p) => { p.add(wedge(6.4, 0.9, 5.6, 0.94, 0.94), 0x6b5640, 0, 0.3, 0).add(wedge(0.4, 2.6, 4.2, 1, 0.45, -0.7), 0x8b7050, -3, 1.3, 0.2).add(wedge(4.2, 1.9, 0.4, 0.5, 1), 0x7d6448, 0.8, 1, -2.7).add(wedge(3.6, 0.3, 3, 1, 1), 0x5a4632, 0.6, 1.1, 0.6, 0.35, 0.3, 0.22); for (let i = 0; i < 9; i++) p.add(wedge(0.9 + (i % 3) * 0.4, 0.6, 0.8), i % 2 ? 0x4c3d2f : 0x86694a, Math.sin(i * 2.4) * 2.9, 0.4 + (i % 3) * 0.25, Math.cos(i * 2.4) * 2.6, i, i * 2, 0); }],
  fuel: [(p) => { p.add(cyl(2.3, 2.5, 0.4, 10), 0x55524c, 0, 0.2, 0).add(cyl(1.75, 1.75, 3.3, 10), 0xb33a26, 0, 2.05, 0).add(cyl(1.79, 1.79, 0.55, 10), 0xe8c23a, 0, 2.2, 0).add(cyl(0.7, 1.75, 0.6, 10), 0x8e2c1d, 0, 4, 0).add(cyl(0.25, 0.25, 0.5, 6), 0x3a3a3c, 0, 4.4, 0).add(wedge(0.14, 3.4, 0.7), 0x3a3a3c, 0, 2, 1.95).add(tube(0.14, 1.6, 6), 0x3a3a3c, 1.5, 0.7, 1.6); },
    (p) => { p.add(cyl(3.2, 3.4, 0.08, 12), 0x1d1916, 0, 0.05, 0).add(cyl(2.3, 2.5, 0.35, 10), 0x35312c, 0, 0.17, 0); for (let i = 0; i < 7; i++) { const a = i * 0.9; p.add(wedge(1.4, 1 + (i % 3) * 0.5, 0.14, 0.6, 1), 0x4a2018, Math.sin(a) * 1.75, 0.7, Math.cos(a) * 1.75, 0.5, a, 0.2); } }],
  barricade: [(p) => { for (const s of [1, 0, -1]) p.add(wedge(1.5, 1.7, 1.5, 1, 0.45), s ? 0x9a958a : 0xa8a396, s * 1.55, 0.85, 0).add(wedge(1.3, 0.3, 0.1), 0xc9a02e, s * 1.55, 0.95, 0.56, -0.28).add(wedge(1.3, 0.3, 0.1), 0xc9a02e, s * 1.55, 0.95, -0.56, 0.28); for (const s of [1, -1]) p.add(wedge(0.16, 2.6, 0.16), 0x5b4638, s * 0.8, 1.2, 0, 0.7, 0, 0.4).add(wedge(0.16, 2.6, 0.16), 0x5b4638, s * 0.8, 1.2, 0, -0.7, 0, -0.4); },
    (p) => { for (let i = 0; i < 8; i++) p.add(wedge(1 + (i % 2) * 0.5, 0.6, 0.9, 0.8, 0.8), i % 3 ? 0x7d786e : 0x5d5850, Math.sin(i * 2.4) * 1.9, 0.22, Math.cos(i * 2.4) * 1.1, i * 0.5, i, 0.3); }],
  fence: [(p) => { for (const s of [1, -1]) p.add(wedge(0.18, 1.8, 0.18), 0x5b4a3a, s * 1.9, 0.9, 0); for (let i = 0; i < 3; i++) p.add(wedge(3.9, 0.12, 0.08), 0x8a7356, 0, 0.45 + i * 0.52, 0); for (let i = -3; i <= 3; i++) p.add(wedge(0.07, 1.35, 0.05), 0x77787a, i * 0.52, 0.95, 0); },
    (p) => { for (let i = 0; i < 3; i++) p.add(wedge(3.4, 0.08, 0.12), 0x6a5a45, 0.1 * i, 0.06, 0.3 + i * 0.42, 0, 0.12 * (i - 1), 0); p.add(wedge(0.16, 0.7, 0.16), 0x4c3e31, 1.9, 0.3, 0, 0.5).add(wedge(0.16, 0.5, 0.16), 0x4c3e31, -1.9, 0.2, 0, 0.7); }],
  container: [(p) => { // one mid tone: the view tints every piece
      p.add(wedge(2.46, 2.5, 5.9), 0x9a6a50, 0, 1.4, 0); for (const y of [0.18, 2.72]) p.both((s, q) => q.add(wedge(0.16, 0.24, 6), 0x5e4438, s * 1.22, y, 0).add(wedge(2.6, 0.24, 0.16), 0x5e4438, 0, y, s * 2.94));
      p.both((s, q) => { for (const z of [1, -1]) q.add(wedge(0.2, 2.8, 0.2), 0x5e4438, s * 1.22, 1.45, z * 2.92); for (let i = 0; i < 9; i++) q.add(wedge(0.1, 2.2, 0.3), 0x8a5e47, s * 1.25, 1.45, -2.4 + i * 0.6); for (const x of [0.38, 0.85]) q.add(wedge(0.07, 2.3, 0.07), 0xb5aea2, s * x, 1.45, 3); q.add(wedge(0.4, 0.1, 0.12), 0xb5aea2, s * 0.6, 1.3, 3.02); })
        .add(wedge(0.06, 2.3, 0.04), 0x3a2c26, 0, 1.45, 2.97).add(wedge(1.5, 0.7, 0.05), 0xc9bfa8, 0, 1.75, -2.98); for (let i = 0; i < 5; i++) p.add(wedge(2.3, 0.08, 0.3), 0x8a5e47, 0, 2.7, -2.3 + i * 1.15); },
    (p) => { p.add(wedge(2.6, 0.3, 6), 0x3f302a, 0, 0.15, 0).add(wedge(0.12, 1.9, 5.4, 1, 0.55, -0.9), 0x6b4636, -1.35, 0.85, 0, 0, 0, 0.42).add(wedge(0.12, 1.5, 4.6, 1, 0.6, 0.7), 0x5a3b2f, 1.55, 0.5, -0.2, 0, 0, -1).add(wedge(2.3, 0.12, 3.4), 0x7c543f, 0.2, 0.85, -0.9, 0.22, 0.1, 0.16).add(wedge(2.2, 1.6, 0.12, 0.6, 1), 0x6b4636, 0, 0.6, -2.85, -0.7).add(wedge(1.2, 0.1, 2.3), 0x7c543f, -0.4, 0.3, 3.1, 0.12, 0.5, 0);
      for (let i = 0; i < 7; i++) p.add(wedge(0.8, 0.5, 0.7, 0.8, 0.8), i % 2 ? 0x8a7a62 : 0x5d5146, Math.sin(i * 2.4) * 1, 0.45, Math.cos(i * 2.4) * 2, i, i * 2, 0); }],
  car: [(p) => { // burnt out: no glass, flat tyres, bonnet half open. The front is +z
      p.add(wedge(1.72, 0.5, 4.1, 0.97, 0.97), 0x5b4a40, 0, 0.55, 0).add(wedge(1.66, 0.22, 1.25, 0.92, 0.95), 0x6d4a38, 0, 0.88, -1.4).add(wedge(1.5, 0.08, 1.2), 0x7a4b36, 0, 1.06, 1.32, 0.28).add(wedge(1.3, 0.12, 1), 0x1c1a19, 0, 0.82, 1.35).add(wedge(1.4, 0.08, 1.35), 0x4a3a32, 0, 1.4, -0.25).add(wedge(1.34, 0.42, 1.6), 0x161413, 0, 0.92, -0.2).add(wedge(1.2, 0.3, 0.4), 0x2a2523, 0, 1.02, -0.75)
        .add(wedge(1.6, 0.2, 0.16), 0x2f2a28, 0, 0.42, 2.06).add(wedge(1.6, 0.2, 0.16), 0x2f2a28, 0.06, 0.42, -2.06, 0, 0.05)
        .both((s, q) => { q.add(wedge(0.1, 0.62, 0.1), 0x3f322b, s * 0.76, 1.12, 0.62, -0.62, 0, s * 0.14).add(wedge(0.1, 0.56, 0.1), 0x3f322b, s * 0.76, 1.12, -0.32, 0, 0, s * 0.14).add(wedge(0.1, 0.6, 0.1), 0x3f322b, s * 0.76, 1.12, -1.05, 0.5, 0, s * 0.14).add(wedge(0.08, 0.36, 1.5), 0x6a5142, s * 0.86, 0.72, -0.1).add(cyl(0.15, 0.15, 0.1, 6).rotateX(Math.PI / 2), 0x201d1c, s * 0.6, 0.66, 2.05);
          for (const z of [1.3, -1.3]) q.add(cyl(0.36, 0.36, 0.24, 9).rotateZ(Math.PI / 2), 0x191716, s * 0.78, 0.33, z).add(cyl(0.2, 0.2, 0.27, 7).rotateZ(Math.PI / 2), 0x6b5a4c, s * 0.78, 0.33, z); }); },
    (p) => { p.add(cyl(2.1, 2.2, 0.06, 12), 0x1d1916, 0, 0.04, 0).add(wedge(1.9, 0.3, 4.1, 0.92, 0.94), 0x40342d, 0, 0.24, 0, 0, 0.06).add(wedge(1.6, 0.14, 1.8, 0.8, 0.9), 0x5b4034, 0.1, 0.48, -0.3, 0.08, 0.15, 0.1).add(wedge(1.4, 0.07, 1.1), 0x6d4634, -0.35, 0.42, 1.7, -0.2, 0.5, 0.12).add(wedge(0.07, 0.4, 1.2, 1, 0.7), 0x5b4034, 1.05, 0.25, 0.4, 0, 0.2, 0.9);
      for (const [x, z, a] of [[1.15, 1.5, 0.3], [-1.1, 1.2, 1.2], [1.05, -1.5, 0], [-1.2, -1.3, 0.7]]) p.add(cyl(0.36, 0.36, 0.22, 9), 0x191716, x, 0.14, z, 0.2, a, 0); for (let i = 0; i < 5; i++) p.add(wedge(0.4, 0.25, 0.35), 0x2c2623, Math.sin(i * 2.4) * 1.2, 0.35, Math.cos(i * 2.4) * 1.3, i, i, 0); }],
};
const propCache = new Map();
export function propGeometry(type, ruin) { const k = type + ruin; if (!propCache.has(k)) { const p = new Part(k); PROP[type][ruin ? 1 : 0](p); propCache.set(k, ground(mergeGeometries(p.solid))); } return propCache.get(k); }

// The deck follows the curve that vehicles drive on, see Terrain.height.
const DECK = { hw: 7.5, hl: 14.5, rise: 1.1 };
function bridgeModel(ruin, deck = DECK) {
  return () => {
    const { hw, hl, rise } = deck, deckY = (z) => rise * (1 - (z / hl) ** 2), long = hl / DECK.hl, p = new Part('base'), N = Math.round(10 * long), L = (hl * 2) / N;
    for (let i = 0; i < N; i++) {
      const z = -hl + (i + 0.5) * L, y = deckY(z), slope = Math.atan2(deckY(z + L / 2) - deckY(z - L / 2), L), down = ruin && Math.abs(z) < hl * 0.607, k = down ? { y: -1.5 - (i % 3) * 0.5, rx: (i % 2 ? 1 : -1) * 0.5, rz: (i % 3 - 1) * 0.35 } : { y, rx: -slope, rz: 0 };
      p.add(new THREE.BoxGeometry(hw * 2, 0.5, L * (down ? 0.92 : 1.01)), i % 2 ? 0x6e695f : 0x757065, 0, k.y - 0.25, z, k.rx, 0, k.rz);
      if (down) continue;
      p.both((s, q) => { q.add(new THREE.BoxGeometry(0.5, 0.9, L * 1.01), 0x7a4a36, s * (hw - 0.2), y - 0.35, z, -slope).add(new THREE.BoxGeometry(0.2, 1.1, 0.2), 0x55504a, s * (hw - 0.2), y + 0.6, z).add(new THREE.BoxGeometry(0.14, 0.14, L), 0x8d5a42, s * (hw - 0.2), y + 1.1, z, -slope); });
      if (i % 2) p.add(new THREE.BoxGeometry(0.22, 0.04, 1.6), 0xc9b88c, 0, y + 0.03, z, -slope);
    }
    // Pillars stand at half the length, long bridges have a third row in the middle. The deeper the channel the wider it is, so they grow with the length too.
    for (const z of long > 1.3 ? [-hl * 0.51, 0, hl * 0.51] : [-hl * 0.51, hl * 0.51]) { const y = deckY(z) - 0.76, t = (ruin ? 3 : 4.6) * long; p.both((s, q) => q.add(cyl(0.75, 1, t, 8), 0x68635a, s * hw * 0.613, ruin ? -1.1 - t / 2 : y + 0.35 - t / 2, z, ruin ? 0.18 * s : 0)).add(new THREE.BoxGeometry(hw * 1.6, 0.7, 1.4), 0x5d5850, 0, ruin ? -1.6 : y, z, 0, 0, ruin ? 0.14 : 0); }
    if (ruin) p.both((s, q) => q.add(wedge(0.5, 0.5, 6, 0.8, 1), 0x4a2f24, s * hw * 0.667, -0.6, s * hl * 0.207, 0.35, 0.3, 0));
    const root = new THREE.Group(); root.add(p.build()); return root;
  };
}

const BUILD = { battery, radar, generator, repairbay, platform, barrier, bridge: bridgeModel(false), bridgeRuin: bridgeModel(true), raptor: tank, titan, viper, phantom, siege, repair: repairTruck, scout, dreadnought, mech, tower: tower((c) => gunHead(c, 1.15)), plasmaTower: tower(plasmaHead), missileTower: tower(missileHead), aaTower: tower(flakHead), outpost, turret: baseTurret, hq, factory, shieldgen };
const cache = new Map();
export function createModel(type, team) {
  const key = type + team;
  if (!cache.has(key)) cache.set(key, BUILD[type](PALETTE[team]));
  return cache.get(key).clone(true); // clones share geometry and materials
}
/**
 * Bridge that fits its deck, standing or collapsed. Every size is built once, the clones share geometry and materials.
 * @param {{ hw: number, hl: number, rise: number }} deck half width, half length and height of the middle
 * @param {boolean} ruin
 * @returns {THREE.Group}
 */
export function createBridge(deck, ruin) {
  const key = `bridge/${deck.hw}/${deck.hl}/${deck.rise}/${!!ruin}`; if (!cache.has(key)) cache.set(key, bridgeModel(ruin, deck)());
  return cache.get(key).clone(true);
}
export function toWreck(root) { root.traverse((o) => { if (o.isMesh) { if (o.material === glowMat) o.visible = false; else o.material = wreckMat; } }); }
