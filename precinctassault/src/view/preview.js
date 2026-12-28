// Pictures of the units for the menu and the battle screen, drawn once from the real models with a small renderer of their own.
import * as THREE from 'three';
import { UNITS } from '../config.js';
import { createModel } from './models.js';

const W = 264, H = 168; // pixels of one picture

export class UnitPictures {
  constructor(team = 0) { this.team = team; this.done = false; }
  /** Draws every type once and stores the pictures as CSS (.t-raptor and so on), so redrawing a menu costs nothing. */
  make(types) {
    if (this.done) return; this.done = true;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 0.5, 200), rules = [];
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; r.setSize(W, H, false);
    const key = new THREE.DirectionalLight(0xffe2b8, 3.4), rim = new THREE.DirectionalLight(0x9cc4ff, 2); key.position.set(4, 7, 5); rim.position.set(-6, 4, -5); scene.add(key, rim, new THREE.HemisphereLight(0xcfe0f0, 0x6a5240, 1.5));
    for (const k of types) {
      const m = createModel(k, this.team), v = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()), d = UNITS[k], far = (Math.hypot(v.x, v.y * 0.7, v.z) / 2) * 2.12, y = Math.min(v.y * 0.45, d.height * 0.55), a = 0.75, tilt = 0.36;
      for (const b of m.children) if (b.name.startsWith('brace')) b.rotation.z = b.userData.side * 0.4; // the legs of the artillery
      const t = m.getObjectByName('turret'); if (t) t.rotation.y = 0.35;
      camera.position.set(Math.sin(a) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, Math.cos(a) * Math.cos(tilt) * far); camera.lookAt(0, y, 0);
      scene.add(m); r.render(scene, camera); scene.remove(m); rules.push(`.t-${k} { background-image: url(${r.domElement.toDataURL('image/png')}); }`);
    }
    const el = document.createElement('style'); el.textContent = rules.join('\n'); document.head.append(el); r.dispose(); r.forceContextLoss();
  }
}
