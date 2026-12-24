// Çağlar Arası · Uçan mermiler: ok, cıvata, mızrak, balta, plazma; yere saplananlar toplanabilir
import * as THREE from 'three';
import { okYap, mizrakYap, baltaKafa, mat, silahModeli } from './silahModel.js';
import { modelVar } from './modeller.js';

let plazmaDoku = null;
function plazmaParilti() {
  if (!plazmaDoku) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(230,255,220,1)'); rg.addColorStop(0.3, 'rgba(120,255,90,0.85)'); rg.addColorStop(1, 'rgba(40,255,20,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); plazmaDoku = new THREE.CanvasTexture(cv);
  }
  return new THREE.SpriteMaterial({ map: plazmaDoku, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
}

function gorselYap(tip) {
  const g = new THREE.Group();
  if (tip === 'ok') g.add(okYap(0.72));
  else if (tip === 'civata') { const o = okYap(0.36, '#3a3a3a'); g.add(o); }
  else if (tip === 'mizrak') { const m = modelVar('mizrak') ? silahModeli('mizrak').grup : mizrakYap(); m.position.z = 0.1; g.add(m); }
  else if (tip === 'balta') {
    const d = new THREE.Group(); g.add(d);
    if (modelVar('balta')) { const m = silahModeli('balta').grup; m.position.z = 0.3; d.add(m); g.userData.don = d; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
    const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.62, 8), mat('#8a5530', { p: 0.7 })); sap.rotation.x = Math.PI / 2; d.add(sap);
    const kafa = new THREE.Group(); kafa.position.z = -0.27; kafa.rotation.z = -Math.PI / 2; d.add(kafa); baltaKafa(kafa, 0);
    g.userData.don = d;
  } else if (tip === 'plazma') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat('#d6ffcc', { temel: true })));
    const s = new THREE.Sprite(plazmaParilti()); s.scale.setScalar(0.6); g.add(s);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Mermiler {
  constructor(sahne) {
    this.sahne = sahne; this.liste = new Map(); this.sira = 1;
    this._v = new THREE.Vector3();
  }

  // m: {id?, tip, sahip, poz:[3], hiz:[3], g, yerel}
  ekle(m) {
    const id = m.id ?? ('y' + this.sira++);
    const o = { ...m, id, yas: 0, yapisti: false, bitti: false, gorsel: gorselYap(m.tip), omur: m.tip === 'plazma' ? 4 : 12 };
    o.gorsel.position.set(...m.poz);
    this.sahne.add(o.gorsel);
    this.yonlendir(o);
    this.liste.set(id, o);
    return o;
  }

  yonlendir(o) {
    const v = o.hiz, L = Math.hypot(v[0], v[1], v[2]);
    if (L < 1e-4) return;
    this._v.set(o.poz[0] - v[0], o.poz[1] - v[1], o.poz[2] - v[2]);
    o.gorsel.lookAt(this._v); // +Z geriye → -Z ileri
  }

  kimlikDegis(eski, yeni) {
    const o = this.liste.get(eski);
    if (!o) return;
    this.liste.delete(eski); o.id = yeni; this.liste.set(yeni, o);
  }

  // carp(a, b, o) → {t(0..1), nokta, n, kisiNo, bolge, kutu} | null
  adim(dt, carp, olay) {
    for (const o of [...this.liste.values()]) {
      o.yas += dt;
      if (o.yapisti) {
        if (o.yas > o.kalma) this.sil(o.id);
        else if (o.alinabilir) { o.gorsel.position.y = o.sabitY + Math.sin(o.yas * 3) * 0.0; }
        continue;
      }
      if (o.yas > o.omur) { if (o.tip === 'plazma') olay(o, { nokta: o.poz.slice(), n: [0, 1, 0], kisiNo: null, kendiliginden: true }); this.sil(o.id); continue; }
      const alt = Math.max(1, Math.ceil(Math.hypot(...o.hiz) * dt / 0.5));
      const h = dt / alt;
      for (let i = 0; i < alt && !o.bitti; i++) {
        o.hiz[1] -= (o.g || 0) * h;
        const a = o.poz.slice(), b = [a[0] + o.hiz[0] * h, a[1] + o.hiz[1] * h, a[2] + o.hiz[2] * h];
        const c = carp(a, b, o);
        if (c) { o.poz = c.nokta.slice(); olay(o, c); break; }
        o.poz = b;
      }
      if (this.liste.has(o.id) && !o.yapisti) {
        o.gorsel.position.set(...o.poz);
        this.yonlendir(o);
        if (o.gorsel.userData.don) o.gorsel.userData.don.rotation.x -= dt * 16;
      }
    }
  }

  // Duvara saplan (ok, cıvata, mızrak, balta)
  saplan(id, nokta, yon, alinabilir) {
    const o = this.liste.get(id);
    if (!o) return;
    o.yapisti = true; o.bitti = true; o.yas = 0; o.kalma = alinabilir ? 40 : 25; o.alinabilir = alinabilir;
    const d = yon || o.hiz;
    o.gorsel.position.set(nokta[0], nokta[1], nokta[2]);
    this._v.set(nokta[0] - d[0], nokta[1] - d[1], nokta[2] - d[2]);
    o.gorsel.lookAt(this._v);
    const uc = { ok: 0.4, civata: 0.22, mizrak: 0.84, balta: 0.3 }[o.tip] ?? 0.3;
    o.gorsel.translateZ(uc - 0.07);
    if (o.gorsel.userData.don) o.gorsel.userData.don.rotation.x = -0.6;
    o.sabitY = o.gorsel.position.y;
    o.poz = [o.gorsel.position.x, o.gorsel.position.y, o.gorsel.position.z];
  }

  sil(id) {
    const o = this.liste.get(id);
    if (!o) return;
    this.sahne.remove(o.gorsel);
    o.gorsel.traverse(x => { if (x.geometry) x.geometry.dispose(); });
    this.liste.delete(id);
  }

  temizle() { for (const id of [...this.liste.keys()]) this.sil(id); }
}
