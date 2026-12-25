// Çağlar Arası · Birinci şahıs silah ve kollar (ayrı sahnede çizilir)
import * as THREE from 'three';
import { silahModeli, mat } from './silahModel.js';
import { ADS } from './nisangah.js';
import { SILAH } from './silahlar.js';
import { alevDokusu } from './efekt.js';

// tutuş türüne göre konumlar (kamera uzayı)
const TUTUS = {
  tabanca: { hip: [0.13, -0.13, -0.34], ads: ADS.tabanca, rot: [0, 0.03, 0], fov: 0.74 },
  tufek: { hip: [0.14, -0.148, -0.38], ads: ADS.tufek, rot: [0, 0.035, 0], fov: 0.6 },
  arbalet: { hip: [0.14, -0.16, -0.4], ads: ADS.arbalet, rot: [0, 0.03, 0], fov: 0.7 },
  yay: { hip: [-0.1, -0.05, -0.44], ads: 0.46, rot: [0, 0.08, -0.32], adsKay: [-0.085, -0.06, 0.06] }, // nişanda yay sol alta kayar: eller hedefi kapatmaz
  kilic: { hip: [0.21, -0.3, -0.44], rot: [0.95, -0.35, -0.65] },
  bicak: { hip: [0.17, -0.19, -0.38], rot: [0.55, -0.3, -0.45] },
  balta: { hip: [0.2, -0.28, -0.38], rot: [1.1, -0.25, -0.35] },
  mizrak: { hip: [0.2, -0.02, -0.05], rot: [0.08, -0.04, 0] },
  yumruk: { hip: [0.16, -0.15, -0.36], rot: [0, 0, 0] },
};
const ALEV_RENK = { lazer: '#5ff2ff', ray: '#d08bff', plazma: '#8dff6a', blaster: '#5ff2ff' };

const kutuM = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

// Kapsül: a noktasından b noktasına
function kapsul(g, m, a, b, r) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, L), 3, 8), m);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.add(o); return o;
}
// Kavrayan el (sağ el). Tutulan eksen Y; avuç +X yanda, parmaklar önden (-Z) sola sarar, başparmak üstten.
function elSekli(eldiven, koruma, R, yumruk) {
  const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const avuc = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.03, 4, 12), eldiven);
  avuc.scale.set(0.6, 1, 1.05); avuc.position.set(R + 0.014, -0.004, 0.012); g.add(avuc);
  const sirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.026, 3, 10), koruma);
  sirt.scale.set(0.35, 1, 0.9); sirt.position.set(R + 0.028, -0.004, 0.008); g.add(sirt);
  const parmaklar = [[0.03, 1, 0.0092], [0.011, 1.04, 0.0095], [-0.008, 1, 0.0092], [-0.026, 0.86, 0.0084]];
  const P = (a, y, rr) => V(rr * Math.cos(a), y, -rr * Math.sin(a));
  for (const [y, uz, r] of parmaklar) {
    const Rf = R + r + 0.001, d = Math.PI / 180;
    const a0 = -12 * d, a1 = 58 * d, a2 = (58 + 62 * uz) * d, a3 = (120 + 58 * uz) * d;
    const p0 = P(a0, y, Rf + 0.004), p1 = P(a1, y, Rf), p2 = P(a2, y, Rf), p3 = P(a3, y, Rf * 0.98);
    kapsul(g, eldiven, p0, p1, r); kapsul(g, eldiven, p1, p2, r * 0.95); kapsul(g, eldiven, p2, p3, r * 0.88);
    const bogum = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 8, 6), koruma); bogum.position.copy(P(a1 - 0.18, y, Rf + 0.003)); g.add(bogum);
  }
  // başparmak: avucun üstünden sola ve öne
  const t0 = V(R + 0.012, 0.03, 0.022), t1 = V(R * 0.2, 0.047, 0.004), t2 = V(-R * 0.75, 0.046, -0.018);
  kapsul(g, eldiven, t0, t1, 0.0105); kapsul(g, eldiven, t1, t2, 0.0098);
  // bilek
  kapsul(g, eldiven, V(R + 0.01, -0.03, 0.03), V(R + 0.016, -0.05, 0.05), 0.027);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  if (yumruk) g.rotation.z = -Math.PI / 2;
  return g;
}

export class ElSilah {
  constructor() {
    this.sahne = new THREE.Scene();
    this.kamera = new THREE.PerspectiveCamera(55, 1, 0.01, 10);
    this.sahne.add(new THREE.HemisphereLight(0xe4f0ff, 0x4a4f58, 1.4));
    this.gunes = new THREE.DirectionalLight(0xfff0db, 1.7); this.gunes.position.set(0.9, 1.6, -0.25); this.sahne.add(this.gunes);
    this.dolgu = new THREE.DirectionalLight(0xbfd6ff, 0.55); this.dolgu.position.set(-1.2, 0.4, 0.8); this.sahne.add(this.dolgu);
    this.kok = new THREE.Group(); this.sahne.add(this.kok);
    this.tutus = new THREE.Group(); this.kok.add(this.tutus);
    // kollar: konik kollu (kumaş), bilek manşeti, takım rengi şerit, parmaklı eldiven
    this.kolMat = new THREE.MeshStandardMaterial({ color: '#3a424e', roughness: 0.92 });
    this.bantMat = new THREE.MeshStandardMaterial({ color: '#ff5d3a', roughness: 0.6, emissive: '#ff5d3a', emissiveIntensity: 0.12 });
    const eldiven = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.78, metalness: 0.05 });
    const koruma = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.45, metalness: 0.25 });
    const manset = new THREE.MeshStandardMaterial({ color: '#23272e', roughness: 0.85 });
    const kolGeo = new THREE.CylinderGeometry(0.031, 0.046, 1, 12, 1, true); kolGeo.rotateX(-Math.PI / 2); kolGeo.translate(0, 0, -0.5);
    this.kollar = [0, 1].map((i) => {
      const kol = new THREE.Mesh(kolGeo, this.kolMat);
      const bilek = new THREE.Group();
      const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.037, 0.05, 12), manset); m1.rotation.x = Math.PI / 2; m1.position.z = 0.0; bilek.add(m1);
      const m2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.012, 12), this.bantMat); m2.rotation.x = Math.PI / 2; m2.position.z = 0.04; bilek.add(m2);
      const el = new THREE.Group();
      const sekil = {
        sap: elSekli(eldiven, koruma, 0.021, false),     // eksen Y: tabanca kabzası, yay sapı
        sapZ: elSekli(eldiven, koruma, 0.017, false),    // eksen Z: kılıç sapı, el kundağı
        yumruk: elSekli(eldiven, koruma, 0.009, true),
      };
      for (const g of Object.values(sekil)) { g.visible = false; el.add(g); }
      el.scale.setScalar(0.92);
      if (i === 1) el.scale.x = -0.92; // sol el ayna
      this.sahne.add(kol, el, bilek);
      return { kol, el, bilek, sekil };
    });
    this.alev = new THREE.Sprite(new THREE.SpriteMaterial({ map: alevDokusu(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    this.alev.visible = false; this.alev.renderOrder = 10; this.sahne.add(this.alev);
    this.isik = new THREE.PointLight(0xffc070, 0, 1.4, 2); this.sahne.add(this.isik);
    this.kovanlar = [];
    const kg = new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 8), km = mat('#d4a53a', { p: 0.3, m: 0.8 });
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(kg, km); m.visible = false; this.sahne.add(m); this.kovanlar.push({ m, v: new THREE.Vector3(), w: 0, t: 0 }); }
    this.kovanSira = 0;
    this.alevT = 0; this.geri = 0; this.faz = 0; this.sx = 0; this.sy = 0; this.yumrukSira = 0;
    this.silah = null; this.id = null;
    this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
  }

  boyut(en, boy) { this.kamera.aspect = en / boy; this.kamera.updateProjectionMatrix(); }
  renk(r) {
    // sRGB uzayında karıştır (doğrusal karışım parlak renklerde kolu pembeleştiriyordu)
    const a = new THREE.Color('#3a424e'), b = new THREE.Color(r), t = 0.12;
    const ka = a.getRGB(new THREE.Color(), THREE.SRGBColorSpace), kb = b.getRGB(new THREE.Color(), THREE.SRGBColorSpace);
    this.kolMat.color.setRGB(ka.r + (kb.r - ka.r) * t, ka.g + (kb.g - ka.g) * t, ka.b + (kb.b - ka.b) * t, THREE.SRGBColorSpace);
    this.bantMat.color.set(r); this.bantMat.emissive.set(r);
  }

  silahAyarla(id) {
    if (this.id === id) return;
    this.id = id;
    if (this.silah) this.tutus.remove(this.silah.grup);
    this.tanim = SILAH[id];
    this.silah = silahModeli(id);
    this.silah.grup.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
    this.retikul = this.silah.nisangah?.retikul || null;
    if (this.retikul) { this.retikul.visible = true; this.retikul.material = this.retikul.material.clone(); }
    this.tutus.add(this.silah.grup);
    this.t = TUTUS[this.tanim.tutus] || TUTUS.tufek;
    this.ikinciYumruk = null;
    if (id === 'yumruk') this.silah.grup.visible = false;
  }

  sallaEkle(mx, my) {
    this.sx = Math.max(-0.035, Math.min(0.035, this.sx - mx * 0.00009));
    this.sy = Math.max(-0.035, Math.min(0.035, this.sy + my * 0.00009));
  }

  ates(id) {
    const s = this.tanim;
    this.geri = 1;
    if (s.tur === 'yakin' || s.tur === 'yumruk' || s.tutus === 'yay' || s.tutus === 'mizrak') return;
    this.alevT = 0.05;
    this.alev.material.color.set(ALEV_RENK[id] || '#ffffff');
    this.isik.color.set(ALEV_RENK[id] || '#ffc070');
    if (s.tur === 'tarama' && s.donem !== 'uzay') {
      const k = this.kovanlar[this.kovanSira]; this.kovanSira = (this.kovanSira + 1) % this.kovanlar.length;
      this.silah.grup.updateMatrixWorld(true);
      (this.silah.namlu || this.silah.grup).getWorldPosition(k.m.position);
      k.m.position.add(this._v.set(0.03, 0.01, 0.12));
      k.m.visible = true; k.t = 0; k.v.set(0.8 + Math.random() * 0.4, 1.0 + Math.random() * 0.5, 0.15); k.w = 22;
      k.m.scale.setScalar(s.sacma ? 1.7 : s.tutus === 'tufek' ? 1.35 : 1);
      k.m.material = s.sacma ? mat('#c0392b', { p: 0.5 }) : mat('#d4a53a', { p: 0.3, m: 0.8 });
    }
  }

  // d: silah sisteminin anlık durumu
  guncelle(dt, d) {
    if (!this.silah) return;
    const s = this.tanim, t = this.t, a = d.ads, h = 1 - a;
    this.geri *= Math.exp(-15 * dt);
    this.sx *= Math.exp(-7 * dt); this.sy *= Math.exp(-7 * dt);
    if (d.yerde) this.faz += dt * d.hiz * (d.kos > 0.5 ? 1.55 : 1.9);
    const hb = Math.min(1, d.hiz / 5);
    const p = this.kok.position, r = this.kok.rotation;
    // temel konum
    const hip = t.hip;
    const adsVar = t.ads != null;
    const gez = this.silah.gez || 0;
    // nişan alırken yakın düzlemi ileri al: dipçiğin göze yapışık kısmı görünmesin
    const N = this.silah.nisangah;
    let hedefYakin = N?.yakin || this.silah.adsYakin || (s.tutus === 'tufek' ? 0.27 : 0.11);
    // nişangâhın arka kenarı yakın düzlemin önünde kalsın
    if (N?.nisanZ != null && adsVar) hedefYakin = Math.min(hedefYakin, t.ads - N.nisanZ - 0.012);
    const yakinD = 0.01 + (adsVar && s.tutus !== 'yay' ? a * (hedefYakin - 0.01) : 0);
    this.nokta = 0;
    // holografik retikül nişan alırken parlar
    if (this.retikul) this.retikul.material.opacity = 0.3 + 0.7 * Math.min(1, a * 1.4);
    const gorus = 55 * (1 - a * (1 - (t.fov || 1)));
    if (Math.abs(this.kamera.near - yakinD) > 0.002 || Math.abs(this.kamera.fov - gorus) > 0.05) { this.kamera.near = yakinD; this.kamera.fov = gorus; this.kamera.updateProjectionMatrix(); }
    p.set(hip[0] * (adsVar ? h : 1), hip[1] * (adsVar ? h : 1) + (adsVar ? -gez * a : 0), hip[2] * (adsVar ? h : 1) + (adsVar ? -t.ads * a : 0));
    if (t.adsKay) { p.x += t.adsKay[0] * a; p.y += t.adsKay[1] * a; this.tutus.userData.adsYaw = t.adsKay[2] * a; } else this.tutus.userData.adsYaw = 0;
    r.set(0, 0, 0);
    this.tutus.rotation.set(t.rot[0] * (adsVar ? h : 1), t.rot[1] * (adsVar ? h : 1) + (this.tutus.userData.adsYaw || 0), t.rot[2] * (s.tutus === 'yay' ? 1 - a * 0.6 : (adsVar ? h : 1)));
    this.tutus.position.set(0, 0, 0);
    // sallanma ve yürüme
    p.x += Math.sin(this.faz) * 0.011 * hb * (1 - a * 0.85) + this.sx * (1 - a * 0.7);
    p.y += -Math.abs(Math.cos(this.faz)) * 0.01 * hb * (1 - a * 0.8) + this.sy * (1 - a * 0.7) - d.inis * 0.3;
    r.y = this.sx * 1.6; r.x = this.sy * 1.2;
    // geri tepme
    const gt = (s.geri?.[0] || 0.02) * 2.2;
    p.z += this.geri * (0.03 + gt) * (1 - a * 0.4);
    r.x += this.geri * (0.15 + gt * 6) * (1 - a * 0.6);
    // koşu
    p.y -= d.kos * 0.05; p.x -= d.kos * 0.02; r.x -= d.kos * 0.4; r.y += d.kos * 0.5; r.z += d.kos * 0.22;
    // silah değiştirme
    const c = d.cek * d.cek;
    p.y -= c * 0.3; r.x -= c * 0.8;
    this.ozelAnim(dt, d, p, r);
    // kurma, pompa, sürgü
    const P = this.silah.parca || {};
    if (P.kizak) P.kizak.position.z = this.geri * 0.03;
    if (P.surgu) { const k = d.kurma; P.surgu.rotation.z = k > 0 ? Math.sin(Math.min(1, k * 2.2) * Math.PI) * -1.2 : 0; P.surgu.position.z = 0.04 + (k > 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.06 : 0); }
    if (P.pompa) { const k = d.pompa; P.pompa.position.z = (P.pompa.userData.z0 ??= P.pompa.position.z) + (k > 0 ? Math.sin(k * Math.PI) * 0.08 : 0); }
    if (P.isiM) { const k = d.isi; P.isiM.emissive.setRGB(0.18 + k * 1.6, 0.9 - k * 0.6, 1.0 - k * 0.9); P.isiM.color.copy(P.isiM.emissive); P.isiM.emissiveIntensity = d.kilitli ? 1 + Math.random() : 1.6; }
    if (P.sarjM) P.sarjM.opacity = 0.2 + d.sarj * 0.8 + (d.sarj > 0.99 ? Math.random() * 0.2 : 0);
    if (P.civata) { P.kiris(d.doldurma == null); }
    if (P.kiris && s.tutus === 'yay') P.kiris(d.cekme, d.okHazir);
    if (P.cekirdek) P.cekirdek.scale.x = P.cekirdek.scale.z = 1 + Math.sin(performance.now() * 0.03) * 0.08;
    if (P.mizrak) P.mizrak.visible = d.mizrak > 0;
    // namlu alevi
    if (this.alevT > 0) {
      this.alevT -= dt;
      this.kok.updateMatrixWorld(true);
      (this.silah.namlu || this.silah.grup).getWorldPosition(this.alev.position);
      this.alev.scale.setScalar((s.sacma ? 0.16 : 0.1) + Math.random() * 0.04); this.alev.material.rotation = Math.random() * 6.28;
      this.alev.visible = true; this.isik.position.copy(this.alev.position); this.isik.intensity = 3;
    } else { this.alev.visible = false; this.isik.intensity = 0; }
    for (const q of this.kovanlar) {
      if (!q.m.visible) continue;
      q.t += dt; q.v.y -= 6 * dt;
      q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w * dt; q.m.rotation.z += q.w * 0.7 * dt;
      if (q.t > 0.6) q.m.visible = false;
    }
    this.kollariYerlestir(d);
  }

  ozelAnim(dt, d, p, r) {
    const s = this.tanim, tr = this.tutus.rotation, tp = this.tutus.position;
    // doldurma
    if (d.doldurma != null) {
      const k = d.doldurma, z = Math.sin(Math.min(1, k / 0.97) * Math.PI);
      if (d.dolumTur === 'tekTek') { r.z += 0.35 * z; r.x += 0.12 * z; p.x -= 0.02 * z; tp.y = Math.sin(k * Math.PI * 6) * 0.004; }
      else if (s.tutus === 'arbalet') { r.x -= 0.5 * z; p.y -= 0.06 * z; }
      else { r.x += -0.22 * z; r.z += 0.6 * z; r.y += 0.25 * z; p.y -= 0.01 * z; p.x -= 0.035 * z; }
      const P = this.silah.parca || {};
      if (P.sarjor && d.dolumTur !== 'tekTek') {
        let dus = 0;
        if (k > 0.15 && k < 0.42) dus = (k - 0.15) / 0.27; else if (k >= 0.42 && k < 0.6) dus = 1; else if (k >= 0.6 && k < 0.8) dus = 1 - (k - 0.6) / 0.2;
        P.sarjor.userData.y0 ??= P.sarjor.position.y;
        P.sarjor.position.y = P.sarjor.userData.y0 - dus * dus * 0.3;
      }
    } else if (this.silah.parca?.sarjor?.userData.y0 != null) this.silah.parca.sarjor.position.y = this.silah.parca.sarjor.userData.y0;
    // yakın dövüş vuruşu
    if (d.vurus != null) {
      const k = d.vurus, hz = k < 0.22 ? k / 0.22 : k < 0.5 ? 1 - (k - 0.22) / 0.28 * 2 : -1 + (k - 0.5) / 0.5;
      const v = Math.max(-1, Math.min(1, hz)); // -1..1 kalkış→vuruş
      const id = this.id;
      if (id === 'bicak') { r.y += v * 0.55; tp.x = v * 0.12; tp.z = -Math.max(0, -v) * 0.08; tr.z += -0.5 * Math.abs(Math.min(v, 0)); }
      else if (id === 'balta') { tr.x += v * 1.1; tp.y = v * 0.12; tp.z = -Math.max(0, -v) * 0.15; }
      // kılıçlar da baltalar gibi yukarıdan aşağı keser (her birinin küçük bir eğimi var)
      else if (id === 'kilic') { tr.x += v * 1.2; tr.z += v * 0.12; tp.y = v * 0.13; tp.z = -Math.max(0, -v) * 0.17; tp.x = -Math.max(0, -v) * 0.04; }
      else if (id === 'pala') { tr.x += v * 1.15; tr.z += v * 0.18; tp.y = v * 0.11; tp.z = -Math.max(0, -v) * 0.14; }
      else if (id === 'enerjiKilici') { tr.x += v * 1.25; tr.z += v * 0.08; tp.y = v * 0.13; tp.z = -Math.max(0, -v) * 0.18; }
      else if (id === 'yumruk') this.yumrukItme = Math.max(0, -v) * 0.3;
    }
    if (d.vurus == null) this.yumrukItme = 0;
    // kılıç blok
    if (d.blok > 0.01) { tr.z += -1.25 * d.blok; tr.x += -0.65 * d.blok; tp.x -= 0.18 * d.blok; tp.y += 0.06 * d.blok; }
    // fırlatma (mızrak, balta)
    if (d.firlat != null) {
      const k = d.firlat, geri = k < 0.6 ? k / 0.6 : 1 - (k - 0.6) / 0.4 * 2;
      tp.z = geri * 0.18; tr.x += -geri * 0.3;
    }
    // yay germe: yay ileri, sağ el kirişte
    if (this.tanim.tutus === 'yay') {
      // çekerken ve nişanda yay yatırılır: yere neredeyse paralel, hafif eğimli (~18°)
      const yat = Math.max(d.cekme || 0, (d.ads || 0) * 0.85);
      this.yayYat = (this.yayYat || 0) + (yat - (this.yayYat || 0)) * Math.min(1, dt * 9);
      // yay biraz aşağıda ve solda kalır: üst kol sağa uzanır, nişangâhın altından geçer
      tr.z += (-1.3 - tr.z) * this.yayYat; p.y -= 0.06 * this.yayYat; p.x -= 0.025 * this.yayYat;
    }
    if (this.tanim.tutus === 'yay') { p.z -= d.cekme * 0.05; r.z += Math.sin(performance.now() * 0.011) * d.titreme * 0.02; r.x += Math.sin(performance.now() * 0.017) * d.titreme * 0.015; }
    // atılma
    if (d.atilma > 0) { r.x -= d.atilma * 0.3; p.z -= d.atilma * 0.1; }
  }

  kollariYerlestir(d) {
    const s = this.tanim, P = this.silah.parca || {};
    this.kok.updateMatrixWorld(true);
    const g = this.silah.grup;
    const elKonum = (yerel, hedef) => hedef.copy(new THREE.Vector3(...yerel)).applyMatrix4(g.matrixWorld);
    const sagEl = new THREE.Vector3(), solEl = new THREE.Vector3();
    let solGizli = false;
    if (s.tutus === 'yumruk') {
      const it = this.yumrukItme || 0, kp = this.kok.position;
      sagEl.set(kp.x - (this.yumrukSira ? 0 : it * 0.25), kp.y + (this.yumrukSira ? 0 : it * 0.15), kp.z - (this.yumrukSira ? 0 : it));
      solEl.set(kp.x - 0.34 + (this.yumrukSira ? it * 0.25 : 0), kp.y + (this.yumrukSira ? it * 0.15 : 0), kp.z - (this.yumrukSira ? it : 0));
    } else if (s.tutus === 'yay') {
      elKonum([0, -0.01, -0.03], solEl);
      const z = 0.04 + d.cekme * (this.id === 'uzunYay' ? 0.86 : 0.72) * 0.72;
      elKonum([0.0, 0, z + 0.03], sagEl);
    } else {
      elKonum(s.tur === 'yakin' || s.tutus === 'mizrak' ? [0, 0, 0.03] : [0, -0.045, 0.02], sagEl);
      if (this.silah.elSol) {
        const e = this.silah.elSol, pz = P.pompa ? P.pompa.position.z - (P.pompa.userData.z0 || 0) : 0;
        elKonum([e[0], e[1], e[2] + pz], solEl);
      } else solGizli = true;
      if (s.tur === 'yakin' && !this.silah.elSol) solGizli = true;
      if (d.doldurma != null && d.doldurma > 0.12 && d.doldurma < 0.85 && P.sarjor && d.dolumTur !== 'tekTek') P.sarjor.getWorldPosition(solEl);
      if (d.dolumTur === 'tekTek' && d.doldurma != null) { elKonum([0, -0.03, -0.12], solEl); solEl.y += Math.sin(d.doldurma * Math.PI * 6) * 0.01; }
      if (d.kurma > 0 && P.surgu) { P.surgu.getWorldPosition(sagEl); sagEl.x += 0.04; }
    }
    const omuzSag = sagEl.clone().add(new THREE.Vector3(0.1, -0.3, 0.26)), omuzSol = solEl.clone().add(new THREE.Vector3(-0.17, -0.3, 0.2));
    // el şekilleri ve eksen düzeltmeleri (silah uzayında)
    const yakin = s.tur === 'yakin';
    let sagSekil = 'sap', sagDon = [-0.3, 0, 0], solSekil = 'sap', solDon = [-0.3, 0, 0];
    if (yakin) { sagSekil = 'sapZ'; sagDon = [-Math.PI / 2, 0, 0.35]; }
    else if (s.tutus === 'mizrak') { sagSekil = 'sapZ'; sagDon = [-Math.PI / 2, 0, 0.6]; }
    else if (s.tutus === 'yay') { sagDon = [0, 0.4, 0]; solDon = [0.1, 0, 0]; }
    else if (s.tutus === 'tufek' || s.tutus === 'arbalet') { solSekil = 'sapZ'; solDon = [-Math.PI / 2, 0, -0.35]; }
    else if (s.tutus === 'tabanca') { solDon = [-0.3, 0.25, 0]; }
    if (d.doldurma != null && P.sarjor && d.dolumTur !== 'tekTek' && d.doldurma > 0.12 && d.doldurma < 0.85) { solSekil = 'sap'; solDon = [0, 0, 0]; }
    if (s.tutus === 'yumruk') {
      this.kolYerlestir(this.kollar[0], omuzSag, sagEl, null, 'yumruk');
    } else this.kolYerlestir(this.kollar[0], omuzSag, sagEl, g, sagSekil, sagDon);
    const sol = this.kollar[1];
    sol.kol.visible = sol.el.visible = !solGizli || s.tutus === 'yumruk';
    if (s.tutus === 'yumruk') { this.kolYerlestir(sol, omuzSol, solEl, null, 'yumruk'); }
    else if (!solGizli) this.kolYerlestir(sol, omuzSol, solEl, g, solSekil, solDon);
    // nişan alırken parmak boğumları nişangâhın önüne çıkmasın: el, nişangâhın alt kenarının altına iner
    const ads = d.ads || 0;
    if (ads > 0.02 && !yakin && s.tutus !== 'yay' && s.tutus !== 'yumruk' && s.tutus !== 'mizrak') {
      const tavan = (this.silah.nisangah?.altAci ?? -0.035) - 0.014;
      const k = Math.min(1, ads * 1.6);
      if (!solGizli) {
        const [aci, D] = this.elUstAci(sol, solSekil);
        if (aci > tavan) { solEl.y -= (aci - tavan) * D * k + 0.002 * k; this.kolYerlestir(sol, omuzSol, solEl, g, solSekil, solDon); }
      }
      if (s.tutus === 'tabanca') {
        const sg = this.kollar[0];
        const [aci, D] = this.elUstAci(sg, sagSekil);
        if (aci > tavan) { sagEl.y -= (aci - tavan) * D * k + 0.002 * k; this.kolYerlestir(sg, omuzSag, sagEl, g, sagSekil, sagDon); }
      }
    }
    sol.bilek.visible = sol.kol.visible;
    const sagGizle = (s.tutus === 'tufek' || s.tutus === 'arbalet') && d.ads > 0.35 && d.doldurma == null && !(d.kurma > 0);
    this.kollar[0].kol.visible = this.kollar[0].el.visible = this.kollar[0].bilek.visible = !sagGizle;
    if (this.gizli) { this.kok.visible = false; for (const k of this.kollar) k.kol.visible = k.el.visible = k.bilek.visible = false; }
    else this.kok.visible = true;
  }

  kolYerlestir(k, omuz, el, silahGrup, sekil = 'sap', ekDonus = null) {
    const d = new THREE.Vector3().subVectors(el, omuz), L = d.length();
    k.kol.position.copy(omuz);
    k.kol.scale.set(1, 1, Math.max(0.05, L - 0.075));
    k.kol.lookAt(el); // -Z omuzdan ele bakar: geometri -Z boyunca uzanır
    k.kol.rotateY(Math.PI);
    k.el.position.copy(el);
    if (silahGrup) { silahGrup.getWorldQuaternion(this._q); k.el.quaternion.copy(this._q); }
    else k.el.quaternion.copy(k.kol.quaternion);
    for (const [ad, g] of Object.entries(k.sekil)) g.visible = ad === sekil;
    const sg = k.sekil[sekil];
    if (sekil !== 'yumruk') sg.rotation.set(...(ekDonus || [0, 0, 0]));
    // bilek manşeti: kol ucunda, kolun yönünde
    k.bilek.quaternion.copy(k.kol.quaternion);
    k.bilek.position.copy(omuz).addScaledVector(d.normalize(), Math.max(0.05, L - 0.085));
    k.bilek.visible = k.kol.visible;
  }

  // elin ekranda en üstte kalan noktasının açısı (y / uzaklık) ve uzaklığı; kamera kökte, -Z'ye bakar
  elUstAci(k, sekil) {
    const g = k.sekil[sekil]; if (!g) return [-1, 1];
    // elin yeni konumu bu karede verildi: üst nesnelerle birlikte dünya matrisini tazele (yoksa bir önceki kareyi ölçer)
    g.updateWorldMatrix(true, true);
    const v = (this._uv ??= new THREE.Vector3());
    let en = -Infinity, D = 0.3;
    g.traverse(o => {
      if (!o.isMesh) return;
      const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i += 2) {
        v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
        const u = Math.max(0.02, -v.z), a = v.y / u;
        if (a > en) { en = a; D = u; }
      }
    });
    return [en, D];
  }

  gizle(v) { this.gizli = v; }

  ciz(renderer) { renderer.render(this.sahne, this.kamera); }
}
