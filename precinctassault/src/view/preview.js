// Turntable for the production menu. It has its own small renderer and only draws while the menu shows it.
import * as THREE from 'three';
import { UNITS } from '../config.js';
import { createModel, PALETTE } from './models.js';

export class Preview {
  constructor(team = 0) {
    this.team = team; this.type = null; this.angle = 0.7; this.tilt = 0.32; this.t = 0; this.drag = null; this.w = this.h = 0;
    const c = (this.canvas = document.createElement('canvas')); c.className = 'stage'; c.setAttribute('aria-hidden', 'true');
    c.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, y: e.clientY }; e.stopPropagation(); });
    addEventListener('pointermove', (e) => { if (!this.drag) return; this.angle += (e.clientX - this.drag.x) * 0.011; this.tilt = Math.max(0.02, Math.min(1.2, this.tilt + (e.clientY - this.drag.y) * 0.007)); this.drag = { x: e.clientX, y: e.clientY }; });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { this.drag = null; });
  }

  init() {
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    const s = (this.scene = new THREE.Scene()), key = new THREE.DirectionalLight(0xffe2b8, 3.4), rim = new THREE.DirectionalLight(0x9cc4ff, 1.8); key.position.set(4, 7, 5); rim.position.set(-6, 4, -5);
    s.add(key, rim, new THREE.HemisphereLight(0xcfe0f0, 0x6a5240, 1.5));
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
    const glow = PALETTE[this.team].glow, disc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2c2623, roughness: 0.9 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.49, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow })); this.floor = new THREE.Group(); this.floor.add(disc, ring); s.add(this.floor);
  }

  // A still picture of every unit for the list, stored once as CSS so redrawing the menu costs nothing.
  thumbnails(types) {
    if (this.styled) return; this.styled = true; if (!this.r) this.init();
    const rules = [], floor = this.floor; floor.visible = false; this.size(176, 104);
    for (const k of types) { this.show(k); this.pose(0); this.look(0.75, 0.38, 2.7); this.r.render(this.scene, this.camera); rules.push(`.t-${k} { background-image: url(${this.canvas.toDataURL('image/png')}); }`); }
    floor.visible = true; const el = document.createElement('style'); el.textContent = rules.join('\n'); document.head.append(el); this.w = 0;
  }

  show(type) {
    if (type === this.type) return; if (!this.r) this.init();
    if (this.model) this.scene.remove(this.model);
    const m = (this.model = createModel(type, this.team)); this.type = type; this.t = 0; this.floor.scale.setScalar(UNITS[type].radius);
    const box = new THREE.Box3().setFromObject(m), v = box.getSize(new THREE.Vector3()); this.reach = Math.hypot(v.x, v.y * 0.7, v.z) / 2; this.mid = Math.min(v.y * 0.45, UNITS[type].height * 0.55); // camera distance follows the real size
    const kids = m.children, all = (k) => kids.filter((o) => o.name.startsWith(k)), get = (k) => m.getObjectByName(k);
    this.rig = { turret: get('turret'), gun: get('gun'), arm: get('arm'), tail: get('tail'), rotors: all('rotor'), braces: all('brace') }; this.scene.add(m);
  }
  size(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(2, devicePixelRatio)); this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  look(angle, tilt, k) { const r = this.reach * k, y = this.mid + this.model.position.y * 0.6; this.camera.position.set(Math.sin(angle) * Math.cos(tilt) * r, y + Math.sin(tilt) * r, Math.cos(angle) * Math.cos(tilt) * r); this.camera.lookAt(0, y, 0); }

  pose(dt) {
    const g = this.rig, t = (this.t += dt), air = UNITS[this.type].air;
    if (g.turret) g.turret.rotation.y = Math.sin(t * 0.6) * 0.55; if (g.gun) g.gun.rotation.y = Math.sin(t * 0.9 + 1) * 1.1; if (g.arm) g.arm.rotation.y = 0.6 + Math.sin(t * 0.7) * 0.8;
    if (g.tail) g.tail.rotation.x = t * 30; g.rotors.forEach((o, i) => { o.rotation.y = t * 17 * (i % 2 ? -1 : 1); });
    const k = 0.5 + 0.5 * Math.sin(t * 0.8); for (const b of g.braces) b.rotation.z = b.userData.side * (1.25 - k * 1.67);
    this.model.position.y = air ? UNITS[this.type].radius * 0.35 + Math.sin(t * 1.4) * 0.12 : 0; this.model.rotation.z = air ? Math.sin(t * 0.9) * 0.06 : 0;
  }

  // Put the canvas into the menu slot and draw one frame.
  frame(slot, type, dt) {
    this.show(type); if (this.canvas.parentNode !== slot) slot.append(this.canvas);
    const w = slot.clientWidth, h = slot.clientHeight; if (!w || !h) return; this.size(w, h);
    if (!this.drag) this.angle += dt * 0.45;
    this.pose(dt); this.look(this.angle, this.tilt, 3.25); this.r.render(this.scene, this.camera);
  }
}
