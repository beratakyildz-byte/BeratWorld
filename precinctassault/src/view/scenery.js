// Draws what lies between the bases: rivers, bridges and destructible scenery. Reads the simulation, never changes it.
import * as THREE from 'three';
import { createBridge, propGeometry, bodyMat, propMat } from './models.js';
import { detailed } from './surface.js';
import { damaged } from './damage.js';
import { stageOf } from '../sim/base.js';
import { lavaMaterial } from './ground.js';
import { REPAIR } from '../config.js';

// Small tiling normal map made of a few waves.
function ripples() {
  const n = 64, data = new Uint8Array(n * n * 4), T = Math.PI * 2, h = (x, y) => Math.sin(T * (x * 2 + y)) + Math.sin(T * (x - y * 3) + 1.3) * 0.7 + Math.sin(T * (x * 5 + y * 2) + 4) * 0.35 + Math.sin(T * (y * 6 - x * 3)) * 0.25;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, e = 1 / n, dx = (h(x + e, y) - h(x - e, y)) * 0.3, dy = (h(x, y + e) - h(x, y - e)) * 0.3, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    data[k] = (-dx / l * 0.5 + 0.5) * 255; data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; data[k + 2] = (1 / l * 0.5 + 0.5) * 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const PAINT = [0xffffff, 0xf2b08a, 0x9fc4e8, 0xe8d08a, 0xa8d0a8, 0xe89a8f, 0xc8ccd4]; // containers and cars come in several colours

export class Scenery {
  constructor(scene, world, fx) {
    this.scene = scene; this.w = world; this.fx = fx; this.o = new THREE.Object3D(); this.sets = {}; this.bridges = new Map();
    this.buildWater(world.terrain); if (['scrub', 'palm'].includes(world.map.flora)) this.buildReeds(world.terrain);
    for (const type of new Set(world.props.map((p) => p.type))) this.buildSet(type, world.props.filter((p) => p.type === type));
    for (const b of world.bridges) this.raise(b);
  }

  buildWater(t) {
    this.wave = ripples(); this.water = []; this.lava = [];
    for (const r of t.rivers) {
      const P = [], UV = [], idx = [], pts = r.path, line = [];
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) line.push(pts[i].map((v, q) => v + (pts[i + 1][q] - v) * (k / 4)));
      line.push(pts[pts.length - 1]); let run = 0;
      line.forEach(([x, z, w], i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, R = w + 3.5; if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
        for (const s of [1, -1]) { P.push(x + nx * R * s, r.level, z + nz * R * s); UV.push(run / 14, (s * R) / 14); }
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      for (const e of [0, line.length - 1]) { // round ends, like small lakes
        const [x, z, w] = line[e], c = P.length / 3; P.push(x, r.level, z); UV.push(0, 0);
        for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; P.push(x + Math.cos(a) * (w + 3.5), r.level, z + Math.sin(a) * (w + 3.5)); UV.push((Math.cos(a) * w) / 14, (Math.sin(a) * w) / 14); if (i) idx.push(c, c + i + 1, c + i); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
      const hot = r.lava && lavaMaterial(); if (hot) { this.lava.push({ map: hot.emissiveMap, r }); }
      const m = new THREE.Mesh(g, hot || detailed(new THREE.MeshStandardMaterial({ color: t.map.colors.water, roughness: 0.2, metalness: 0.12, transparent: true, opacity: 0.84, normalMap: this.wave, normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.1 }), 'water'));
      m.receiveShadow = true; m.userData.own = true; this.scene.add(m); this.water.push(m);
    }
  }
  buildReeds(t) {
    const spots = []; for (let i = 0; i < 2600 && spots.length < 360; i++) { const r = t.rivers[i % t.rivers.length]; if (!r) return; const x = r.box[0] + Math.random() * (r.box[1] - r.box[0]), z = r.box[2] + Math.random() * (r.box[3] - r.box[2]), d = t.shore(r, x, z); if (d > 0.5 && d < 6 && !t.deckAt(x, z) && t.roadDist(x, z) > t.map.roadWidth && r.fords.every((f) => Math.hypot(x - f.x, z - f.z) > f.r + 2)) spots.push([x, z]); }
    if (!spots.length) return;
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 2, 4), detailed(new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), 'plant'), spots.length), c = new THREE.Color(), o = this.o;
    spots.forEach(([x, z], i) => { const s = 0.5 + Math.random() * 0.9; o.position.set(x, t.land(x, z) + s * 0.7, z); o.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5); o.scale.set(s * 1.4, s, s * 1.4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(i % 3 ? 0x7f8a3d : 0xa39a4c).multiplyScalar(0.75 + Math.random() * 0.4)); });
    im.castShadow = true; im.userData.own = true; im.frustumCulled = false; this.scene.add(im);
  }

  // All pieces of one kind share two meshes: the ones that stand and the remains.
  buildSet(type, list) {
    const make = (ruin) => { const m = new THREE.InstancedMesh(propGeometry(type, ruin), propMat, list.length); m.castShadow = !ruin || type === 'house'; m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; };
    const s = (this.sets[type] = { up: make(false), down: make(true), slot: new Map() }), c = new THREE.Color(), tint = this.w.map.tint || { house: 0xffffff };
    list.forEach((p, i) => { s.slot.set(p.id, i); this.stand(s.up, i, p, 1); this.stand(s.down, i, p, 0); const k = 0.86 + ((p.id * 37) % 10) * 0.028; if (type === 'house') c.set(tint.house).multiplyScalar(k); else if (type === 'container' || type === 'car') c.setHex(PAINT[(p.id * 7) % PAINT.length]).multiplyScalar(k); else c.setRGB(k, k * 0.99, k * 0.96); s.up.setColorAt(i, c); });
  }
  stand(mesh, i, p, scale) { const o = this.o; o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.yaw, 0); o.scale.setScalar(scale); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.instanceMatrix.needsUpdate = true; }

  raise(b) {
    const old = this.bridges.get(b.id); if (old) this.scene.remove(old.root);
    const root = createBridge(b.deck, !b.alive), n = { root, up: b.alive, stage: 0, burn: 0, solid: [] }; root.position.set(b.x, 0, b.z); root.traverse((o) => { if (o.isMesh && o.material === bodyMat) n.solid.push([o, o.geometry]); });
    this.scene.add(root); this.bridges.set(b.id, n); return n;
  }

  // One piece of scenery is gone.
  destroyed(ev) {
    const fx = this.fx, s = this.sets[ev.prop];
    if (s) { const i = s.slot.get(ev.id), at = { x: ev.x, y: ev.y, z: ev.z, yaw: 0 }; const m = new THREE.Matrix4(), e = new THREE.Euler(); s.up.getMatrixAt(i, m); at.yaw = e.setFromRotationMatrix(m, 'YXZ').y; this.stand(s.up, i, at, 0); this.stand(s.down, i, at, 1); }
    if (ev.prop === 'bridge') { for (let i = -1; i <= 1; i++) { fx.explosion(ev.x, 1, ev.z + i * 8, 1); fx.splash(ev.x + i * 3, -0.8, ev.z, 3); } fx.dust(ev.x, 0, ev.z, 40, 6); }
    else if (ev.prop === 'house') { fx.dust(ev.x, ev.y, ev.z, 30, 3.5); fx.rubble(ev.x, ev.y + 2, ev.z, 14, 0xb08c62); }
    else if (ev.prop === 'barricade') { fx.dust(ev.x, ev.y, ev.z, 12, 2); fx.rubble(ev.x, ev.y + 1, ev.z, 7, 0x9a958a); }
    else if (ev.prop === 'container') { fx.dust(ev.x, ev.y, ev.z, 14, 2.4); fx.rubble(ev.x, ev.y + 1.5, ev.z, 12, 0x7a5a48); fx.spark(ev.x, ev.y + 2, ev.z, 14); }
    else if (ev.prop === 'car') { fx.explosion(ev.x, ev.y + 1, ev.z, 0.55); fx.rubble(ev.x, ev.y + 1, ev.z, 6, 0x3a3a3e); }
    else if (ev.prop === 'fence') { fx.dust(ev.x, ev.y, ev.z, 4, 1); fx.rubble(ev.x, ev.y + 1, ev.z, 3, 0x6d5a45); }
  }

  update(dt, focus) {
    const w = this.w, near = (p) => Math.hypot(p.x - focus.x, p.z - focus.z) < 260; this.wave.offset.x -= dt * 0.045; this.wave.offset.y += dt * 0.012;
    for (const { map, r } of this.lava) { map.offset.x -= dt * 0.01; map.offset.y += dt * 0.004; if (Math.random() < dt * 22) this.ember(r, focus); }
    for (const b of w.bridges) {
      let n = this.bridges.get(b.id); if (n.up !== b.alive) n = this.raise(b);
      const stage = b.alive ? stageOf(b) : 0; if (stage !== n.stage) { n.stage = stage; for (const [m, g] of n.solid) m.geometry = stage ? damaged(g, stage) : g; }
      if (stage > 1 && near(b) && (n.burn -= dt) <= 0) { n.burn = 0.7 / stage; this.fx.burn(b.x + (Math.random() - 0.5) * b.deck.hw * 1.6, 1, b.z + (Math.random() - 0.5) * b.deck.hl * 1.4, 0.4 + stage * 0.2, stage > 2 ? 0.6 : 0.1); }
      if (b.project || (b.repair > 0 && w.time - b.lastHit > REPAIR.structureDelay)) this.weldBridge(b, dt);
    }
    for (const p of w.cover) if (p.hp < p.maxHp * 0.6 && Math.random() < dt * 5 && near(p)) this.fx.burn(p.x, p.y + p.height * 0.7, p.z, p.radius * 0.25, p.type === 'fuel' ? 0.9 : 0.4);
  }
  ember(r, focus) { // sparks and heat rise from the lava close to the player
    const i = (Math.random() * (r.path.length - 1)) | 0, k = Math.random(), a = r.path[i], b = r.path[i + 1], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k + (Math.random() - 0.5) * a[2] * 1.6; if (Math.hypot(x - focus.x, z - focus.z) > 170) return;
    this.fx.fire.add(x, r.level + 0.3, z, (Math.random() - 0.5) * 2 + 0.8, 3 + Math.random() * 5, (Math.random() - 0.5) * 2, 1.6 + Math.random(), 0.7, 0.1, 3, 1, 0.2, 1, 0.3, 1); if (Math.random() < 0.3) this.fx.smoke.add(x, r.level + 0.6, z, 0.8, 2.5, 0.3, 2.6, 1.4, 6, 0.24, 0.16, 0.13, 0.3, 0.3);
  }
  weldBridge(b, dt) {
    const k = b.project ? b.project.t / b.project.total : 1; // the work moves from one bank to the other
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { const x = b.x + (Math.random() - 0.5) * b.deck.hw * 2, z = b.z - b.deck.hl + b.deck.hl * 2 * (b.project ? k * Math.random() : Math.random()); this.fx.spark(x, 0.8, z, 4); }
  }
}
