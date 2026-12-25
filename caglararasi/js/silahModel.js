// Çağlar Arası · Low poly silah modelleri (kodla kurulur)
// Her model: tutuş noktası (sağ el) kökte, namlu -Z yönünde, yukarı +Y.
// Dönüş: { grup, namlu, gez (nişan çizgisi yüksekliği), gezZ, elSol, parca:{...} }
import * as THREE from 'three';
import { modelVar, sablon } from './modeller.js';
import { nisangahTak } from './nisangah.js';

const MC = new Map();
export function mat(renk, o = {}) {
  const k = renk + JSON.stringify(o);
  if (!MC.has(k)) {
    const m = o.temel ? new THREE.MeshBasicMaterial({ color: renk, transparent: !!o.saydam, opacity: o.saydam ?? 1, blending: o.toplam ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.saydam })
      : new THREE.MeshStandardMaterial({ color: renk, roughness: o.p ?? 0.6, metalness: o.m ?? 0.1, flatShading: o.duz ?? true, emissive: o.isik ? renk : 0x000000, emissiveIntensity: o.isik || 0 });
    MC.set(k, m);
  }
  return MC.get(k);
}
const R = {
  celik: () => mat('#4a5058', { p: 0.35, m: 0.6 }), koyu: () => mat('#26292e', { p: 0.5, m: 0.4 }), siyah: () => mat('#18191c', { p: 0.6, m: 0.2 }),
  polimer: () => mat('#2a2d31', { p: 0.75, m: 0.05 }), ahsap: () => mat('#8a5530', { p: 0.7 }), ahsapAcik: () => mat('#a8703f', { p: 0.7 }),
  pirinc: () => mat('#c9a03a', { p: 0.35, m: 0.7 }), deri: () => mat('#5a3a22', { p: 0.9 }), gumus: () => mat('#c4cad1', { p: 0.25, m: 0.8 }),
  beyaz: () => mat('#e9edf1', { p: 0.4, m: 0.1 }), turuncu: () => mat('#f07a2a', { p: 0.5 }), yesilKoyu: () => mat('#3d4a3a', { p: 0.7 }),
};

function K(g, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o;
}
function C(g, r1, r2, h, m, x = 0, y = 0, z = 0, rx = Math.PI / 2, ry = 0, rz = 0, seg = 10) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o;
}
function S(g, r, m, x = 0, y = 0, z = 0, s = [1, 1, 1], seg = 10) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), m); o.position.set(x, y, z); o.scale.set(...s); g.add(o); return o;
}
// 2B profil (x: uzunluk ileri, y: yükseklik) → -Z boyunca uzanan yassı parça
function profil(g, noktalar, kalinlik, m, x = 0, y = 0, z = 0, ryEk = 0) {
  const sh = new THREE.Shape(); sh.moveTo(noktalar[0][0], noktalar[0][1]);
  for (const p of noktalar.slice(1)) sh.lineTo(p[0], p[1]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: kalinlik, bevelEnabled: false });
  geo.translate(0, 0, -kalinlik / 2);
  const o = new THREE.Mesh(geo, m); o.rotation.y = Math.PI / 2 + ryEk; o.position.set(x, y, z); g.add(o); return o;
}
function tup(g, noktalar, r, m, seg = 24) {
  const egri = new THREE.CatmullRomCurve3(noktalar.map(p => new THREE.Vector3(...p)));
  const o = new THREE.Mesh(new THREE.TubeGeometry(egri, seg, r, 6), m); g.add(o); return o;
}
function nokta(g, x, y, z) { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; }

// İki nokta arası ince çubuk (yay kirişi)
function cubuk(m, kalin = 0.0025) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(kalin, kalin, 1, 4), m);
  o.userData.ayarla = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    o.position.copy(a).addScaledVector(d, 0.5);
    o.scale.set(1, Math.max(1e-4, L), 1);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  return o;
}

export function okYap(uzun = 0.72, renk = '#d23b2f') {
  const g = new THREE.Group();
  C(g, 0.0045, 0.0045, uzun, R.ahsapAcik(), 0, 0, 0);
  const uc = C(g, 0.0001, 0.012, 0.05, R.gumus(), 0, 0, -uzun / 2 - 0.02, -Math.PI / 2); uc.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.022, 0.02), new THREE.Vector3(0, 0.0, 0.09)]), mat(renk, { duz: true }));
    t.geometry.setIndex([0, 1, 2, 0, 2, 1]); t.geometry.computeVertexNormals();
    t.rotation.z = i * Math.PI * 2 / 3; t.position.z = uzun / 2 - 0.1; g.add(t);
  }
  return g;
}

export function mizrakYap() {
  const g = new THREE.Group();
  C(g, 0.011, 0.011, 1.5, R.ahsap(), 0, 0, 0.0);
  const uc = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 4), R.gumus()); uc.rotation.x = -Math.PI / 2; uc.position.z = -0.84; uc.scale.set(1, 1, 0.35); g.add(uc);
  C(g, 0.016, 0.016, 0.07, R.deri(), 0, 0, -0.72);
  C(g, 0.014, 0.014, 0.16, R.deri(), 0, 0, 0.05);
  return g;
}

export function baltaKafa(g, z = -0.5) {
  profil(g, [[0, -0.02], [0.05, -0.02], [0.13, -0.1], [0.16, 0.0], [0.13, 0.1], [0.05, 0.03], [0, 0.03]], 0.018, R.gumus(), 0, 0, z, -Math.PI / 2);
  K(g, 0.05, 0.06, 0.06, R.koyu(), 0, 0, z);
}

const MODEL = {
  yumruk() { return { grup: new THREE.Group(), gez: 0, gezZ: 0 }; },

  bicak() {
    const g = new THREE.Group();
    K(g, 0.026, 0.032, 0.11, R.siyah(), 0, 0, 0.02);
    K(g, 0.05, 0.012, 0.014, R.celik(), 0, 0.004, -0.04);
    profil(g, [[0, -0.012], [0.15, -0.012], [0.178, 0.002], [0.14, 0.018], [0, 0.018]], 0.004, R.gumus(), 0, 0, -0.045);
    return { grup: g, namlu: nokta(g, 0, 0, -0.22), gez: 0.03, gezZ: 0 };
  },
  pala() {
    const g = new THREE.Group();
    K(g, 0.028, 0.034, 0.13, R.deri(), 0, 0, 0.02);
    K(g, 0.07, 0.014, 0.018, R.pirinc(), 0, 0, -0.05);
    profil(g, [[0, -0.014], [0.2, -0.018], [0.38, -0.01], [0.5, 0.03], [0.46, 0.05], [0.3, 0.035], [0.12, 0.028], [0, 0.02]], 0.005, R.gumus(), 0, 0, -0.058);
    return { grup: g, namlu: nokta(g, 0, 0, -0.55), gez: 0.03, gezZ: 0 };
  },
  kilic() {
    const g = new THREE.Group();
    K(g, 0.026, 0.03, 0.16, R.deri(), 0, 0, 0.03);
    S(g, 0.022, R.pirinc(), 0, 0, 0.12);
    K(g, 0.2, 0.02, 0.025, R.pirinc(), 0, 0, -0.06);
    profil(g, [[0, -0.022], [0.72, -0.018], [0.8, 0.0], [0.72, 0.018], [0, 0.022]], 0.006, R.gumus(), 0, 0, -0.07);
    K(g, 0.0065, 0.008, 0.6, R.celik(), 0, 0, -0.38);
    return { grup: g, namlu: nokta(g, 0, 0, -0.87), gez: 0.03, gezZ: 0 };
  },
  balta() {
    const g = new THREE.Group();
    C(g, 0.016, 0.019, 0.62, R.ahsap(), 0, 0, -0.22);
    C(g, 0.02, 0.02, 0.1, R.deri(), 0, 0, 0.02);
    const kafa = new THREE.Group(); kafa.position.z = -0.48; kafa.rotation.z = -Math.PI / 2; g.add(kafa);
    baltaKafa(kafa, 0);
    return { grup: g, namlu: nokta(g, 0, 0.1, -0.5), gez: 0.03, gezZ: 0, parca: { kafa } };
  },
  enerjiKilici() {
    const g = new THREE.Group();
    C(g, 0.019, 0.019, 0.24, R.gumus(), 0, 0, 0.0);
    for (let i = 0; i < 4; i++) K(g, 0.042, 0.008, 0.012, R.siyah(), 0, 0, 0.08 - i * 0.04);
    C(g, 0.026, 0.022, 0.05, R.koyu(), 0, 0, -0.13);
    const isik = mat('#7ff6ff', { temel: true });
    const cekirdek = C(g, 0.012, 0.012, 0.9, isik, 0, 0, -0.6);
    const parilti = C(g, 0.032, 0.032, 0.94, mat('#30c8ff', { temel: true, saydam: 0.35, toplam: true }), 0, 0, -0.6);
    return { grup: g, namlu: nokta(g, 0, 0, -1.05), gez: 0.03, gezZ: 0, parca: { cekirdek, parilti } };
  },

  kisaYay() { return yayYap(0.55, 0.72); },
  uzunYay() { return yayYap(0.8, 0.86); },

  arbalet() {
    const g = new THREE.Group();
    K(g, 0.05, 0.06, 0.5, R.ahsap(), 0, 0.0, -0.05);
    K(g, 0.045, 0.1, 0.18, R.ahsap(), 0, -0.04, 0.24, 0.15);
    K(g, 0.03, 0.01, 0.42, R.koyu(), 0, 0.034, -0.12);
    K(g, 0.012, 0.05, 0.02, R.koyu(), 0, -0.05, 0.08);
    const kol = tup(g, [[-0.33, 0.03, -0.24], [-0.17, 0.03, -0.33], [0, 0.03, -0.36], [0.17, 0.03, -0.33], [0.33, 0.03, -0.24]], 0.011, R.koyu(), 18);
    C(g, 0.035, 0.035, 0.012, R.celik(), 0, 0.03, -0.42, 0, 0, Math.PI / 2, 12).scale.set(1, 1, 1);
    const kirisM = mat('#ddd6c4', {});
    const k1 = cubuk(kirisM, 0.0022), k2 = cubuk(kirisM, 0.0022); g.add(k1, k2);
    const sol = new THREE.Vector3(-0.33, 0.035, -0.24), sag = new THREE.Vector3(0.33, 0.035, -0.24);
    const civata = new THREE.Group(); g.add(civata);
    C(civata, 0.005, 0.005, 0.32, R.ahsapAcik(), 0, 0, 0);
    const u = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.035, 4), R.gumus()); u.rotation.x = -Math.PI / 2; u.position.z = -0.17; civata.add(u);
    const kiris = (gergin) => {
      const orta = new THREE.Vector3(0, 0.04, gergin ? -0.02 : -0.3);
      k1.userData.ayarla(sol, orta); k2.userData.ayarla(sag, orta);
      civata.visible = gergin; civata.position.set(0, 0.046, -0.18);
    };
    kiris(true);
    return { grup: g, namlu: nokta(g, 0, 0.046, -0.36), gez: 0.07, gezZ: 0.05, elSol: [0, -0.04, -0.28], parca: { kiris, civata } };
  },

  mizrak() {
    const g = new THREE.Group();
    const m = mizrakYap(); m.position.z = -0.25; g.add(m);
    return { grup: g, namlu: nokta(g, 0, 0, -1.1), gez: 0.04, gezZ: 0, parca: { mizrak: m } };
  },

  servisTabancasi() {
    const g = new THREE.Group();
    const kizak = new THREE.Group(); g.add(kizak);
    K(kizak, 0.03, 0.034, 0.21, R.koyu(), 0, 0.028, -0.07);
    K(kizak, 0.006, 0.01, 0.008, R.koyu(), 0, 0.05, -0.17);
    K(kizak, 0.006, 0.01, 0.008, R.koyu(), -0.008, 0.05, 0.025); K(kizak, 0.006, 0.01, 0.008, R.koyu(), 0.008, 0.05, 0.025);
    K(g, 0.029, 0.022, 0.18, R.koyu(), 0, 0.003, -0.06);
    K(g, 0.032, 0.11, 0.055, R.ahsap(), 0, -0.06, 0.03, -0.18);
    K(g, 0.012, 0.006, 0.05, R.koyu(), 0, -0.03, -0.03);
    K(g, 0.008, 0.016, 0.012, R.koyu(), 0, 0.04, 0.045, -0.5);
    const sarjor = K(g, 0.024, 0.1, 0.038, R.koyu(), 0, -0.07, 0.03, -0.18);
    return { grup: g, namlu: nokta(g, 0, 0.028, -0.18), gez: 0.055, gezZ: 0.02, elSol: [-0.03, -0.05, 0.01], parca: { kizak, sarjor } };
  },
  tabanca() {
    const g = new THREE.Group();
    const kizak = new THREE.Group(); g.add(kizak);
    K(kizak, 0.034, 0.038, 0.2, R.celik(), 0, 0.024, -0.06);
    K(kizak, 0.0065, 0.012, 0.012, R.celik(), -0.0072, 0.049, 0.03); K(kizak, 0.0065, 0.012, 0.012, R.celik(), 0.0072, 0.049, 0.03);
    K(kizak, 0.006, 0.012, 0.01, mat('#ff6a3d', { isik: 0.8 }), 0, 0.049, -0.152);
    K(kizak, 0.035, 0.006, 0.05, R.koyu(), 0, 0.016, -0.0);
    K(g, 0.032, 0.026, 0.17, R.polimer(), 0, -0.008, -0.05);
    K(g, 0.031, 0.115, 0.05, R.polimer(), 0, -0.068, 0.025, -0.24);
    K(g, 0.012, 0.006, 0.05, R.polimer(), 0, -0.04, -0.035);
    const sarjor = K(g, 0.026, 0.11, 0.04, R.celik(), 0, -0.078, 0.028, -0.24);
    return { grup: g, namlu: nokta(g, 0, 0.022, -0.17), gez: 0.055, gezZ: 0.03, elSol: [-0.03, -0.055, 0.015], parca: { kizak, sarjor } };
  },

  kurmali() {
    const g = new THREE.Group();
    profil(g, [[-0.42, -0.05], [-0.1, -0.03], [0.05, -0.02], [0.55, -0.02], [0.62, 0.0], [0.62, 0.025], [0.05, 0.03], [-0.12, 0.02], [-0.18, 0.015], [-0.4, 0.04], [-0.42, 0.06]], 0.042, R.ahsap(), 0, -0.005, 0.0);
    C(g, 0.011, 0.011, 0.78, R.koyu(), 0, 0.03, -0.42);
    K(g, 0.036, 0.04, 0.22, R.koyu(), 0, 0.03, -0.02);
    K(g, 0.006, 0.022, 0.012, R.koyu(), 0, 0.05, -0.79);
    K(g, 0.02, 0.012, 0.03, R.koyu(), 0, 0.052, -0.2);
    const surgu = new THREE.Group(); surgu.position.set(0.02, 0.034, 0.07); g.add(surgu);
    C(surgu, 0.004, 0.004, 0.045, R.gumus(), 0.022, 0, 0, 0, 0, Math.PI / 2);
    S(surgu, 0.009, R.gumus(), 0.046, -0.004, 0);
    K(g, 0.012, 0.022, 0.03, R.koyu(), 0, -0.03, 0.03);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.82), gez: 0.063, gezZ: 0.05, elSol: [0, -0.03, -0.32], parca: { surgu } };
  },
  yariOtomatik() {
    const g = new THREE.Group();
    profil(g, [[-0.4, -0.055], [-0.08, -0.035], [0.05, -0.025], [0.5, -0.02], [0.55, 0.005], [0.55, 0.025], [0.05, 0.03], [-0.12, 0.02], [-0.38, 0.045], [-0.4, 0.06]], 0.045, R.ahsapAcik(), 0, -0.005, 0.0);
    C(g, 0.012, 0.012, 0.62, R.koyu(), 0, 0.032, -0.36);
    K(g, 0.04, 0.045, 0.24, R.koyu(), 0, 0.032, -0.02);
    K(g, 0.006, 0.02, 0.012, R.koyu(), -0.007, 0.056, 0.06); K(g, 0.006, 0.02, 0.012, R.koyu(), 0.007, 0.056, 0.06);
    K(g, 0.005, 0.022, 0.01, R.koyu(), 0, 0.058, -0.65);
    K(g, 0.042, 0.03, 0.04, R.koyu(), 0, 0.0, -0.56);
    const sarjor = K(g, 0.03, 0.03, 0.06, R.pirinc(), 0, 0.05, -0.04);
    K(g, 0.012, 0.022, 0.03, R.koyu(), 0, -0.03, 0.03);
    return { grup: g, namlu: nokta(g, 0, 0.032, -0.68), gez: 0.07, gezZ: 0.06, elSol: [0, -0.03, -0.3], parca: { sarjor } };
  },
  makineliTabanca() {
    const g = new THREE.Group();
    C(g, 0.022, 0.022, 0.32, R.koyu(), 0, 0.03, -0.08);
    C(g, 0.012, 0.012, 0.16, R.celik(), 0, 0.03, -0.3);
    K(g, 0.03, 0.03, 0.12, R.siyah(), 0, -0.002, -0.02);
    K(g, 0.03, 0.1, 0.045, R.ahsap(), 0, -0.055, 0.03, -0.2);
    const sarjor = K(g, 0.024, 0.18, 0.032, R.koyu(), 0, -0.08, -0.13);
    K(g, 0.006, 0.006, 0.28, R.koyu(), -0.02, 0.0, 0.2); K(g, 0.006, 0.006, 0.28, R.koyu(), 0.02, 0.0, 0.2);
    K(g, 0.05, 0.05, 0.008, R.koyu(), 0, -0.01, 0.34);
    K(g, 0.005, 0.022, 0.01, R.koyu(), 0, 0.054, -0.36);
    K(g, 0.006, 0.016, 0.012, R.koyu(), -0.007, 0.054, 0.02); K(g, 0.006, 0.016, 0.012, R.koyu(), 0.007, 0.054, 0.02);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.39), gez: 0.065, gezZ: 0.04, elSol: [0, -0.06, -0.13], parca: { sarjor } };
  },
  siperPompalisi() {
    const g = new THREE.Group();
    profil(g, [[-0.38, -0.06], [-0.05, -0.03], [0.05, -0.02], [0.05, 0.02], [-0.1, 0.02], [-0.38, 0.05]], 0.045, R.ahsap(), 0, -0.01, 0.02);
    K(g, 0.04, 0.05, 0.16, R.koyu(), 0, 0.02, -0.08);
    C(g, 0.012, 0.012, 0.6, R.koyu(), 0, 0.035, -0.45);
    C(g, 0.009, 0.009, 0.48, R.koyu(), 0, 0.005, -0.38);
    const kalkan = C(g, 0.019, 0.019, 0.36, R.koyu(), 0, 0.035, -0.4);
    for (let i = 0; i < 6; i++) K(g, 0.04, 0.008, 0.012, R.siyah(), 0, 0.054, -0.26 - i * 0.055);
    const pompa = new THREE.Group(); pompa.position.set(0, 0.0, -0.3); g.add(pompa);
    for (let i = 0; i < 5; i++) C(pompa, 0.021, 0.021, 0.022, R.ahsap(), 0, 0.005, -0.05 + i * 0.024, Math.PI / 2, 0, 0, 10);
    K(g, 0.006, 0.012, 0.01, R.gumus(), 0, 0.054, -0.72);
    void kalkan;
    return { grup: g, namlu: nokta(g, 0, 0.035, -0.75), gez: 0.063, gezZ: 0.05, elSol: [0, -0.01, -0.3], parca: { pompa } };
  },

  taarruz() {
    const g = new THREE.Group();
    K(g, 0.038, 0.05, 0.22, R.polimer(), 0, 0.03, -0.03);
    K(g, 0.036, 0.04, 0.2, R.polimer(), 0, -0.01, -0.03);
    K(g, 0.044, 0.046, 0.25, R.koyu(), 0, 0.03, -0.26);
    for (let i = 0; i < 5; i++) K(g, 0.046, 0.012, 0.02, R.siyah(), 0, 0.03, -0.17 - i * 0.045);
    C(g, 0.009, 0.009, 0.16, R.koyu(), 0, 0.03, -0.45);
    C(g, 0.013, 0.013, 0.05, R.siyah(), 0, 0.03, -0.54);
    K(g, 0.022, 0.008, 0.4, R.siyah(), 0, 0.058, -0.12);
    const sarjor = new THREE.Group(); sarjor.position.set(0, -0.04, -0.07); g.add(sarjor);
    K(sarjor, 0.026, 0.07, 0.045, R.koyu(), 0, -0.03, 0, 0.12); K(sarjor, 0.026, 0.07, 0.045, R.koyu(), 0, -0.095, -0.015, 0.3);
    K(g, 0.03, 0.1, 0.04, R.polimer(), 0, -0.05, 0.08, -0.3);
    K(g, 0.03, 0.035, 0.2, R.polimer(), 0, 0.015, 0.22);
    K(g, 0.035, 0.08, 0.03, R.polimer(), 0, 0.005, 0.33);
    // refleks nişangâh
    K(g, 0.03, 0.012, 0.06, R.siyah(), 0, 0.068, -0.03);
    const cerceve = new THREE.Group(); cerceve.position.set(0, 0.092, -0.04); g.add(cerceve);
    K(cerceve, 0.006, 0.04, 0.006, R.siyah(), -0.019, 0, 0); K(cerceve, 0.006, 0.04, 0.006, R.siyah(), 0.019, 0, 0); K(cerceve, 0.044, 0.006, 0.006, R.siyah(), 0, 0.022, 0);
    const cam = K(cerceve, 0.032, 0.034, 0.002, mat('#7fd0ff', { temel: true, saydam: 0.12 }), 0, 0, 0);
    const nokta2 = K(cerceve, 0.0024, 0.0024, 0.001, mat('#ff2a2a', { temel: true }), 0, 0, -0.002);
    void cam; void nokta2;
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.57), gez: 0.092, gezZ: 0.08, elSol: [0, 0.0, -0.27], parca: { sarjor } };
  },
  hafifMakineli() {
    const g = new THREE.Group();
    K(g, 0.04, 0.055, 0.26, R.polimer(), 0, 0.022, -0.06);
    K(g, 0.034, 0.03, 0.08, R.koyu(), 0, 0.03, -0.23);
    C(g, 0.012, 0.012, 0.08, R.siyah(), 0, 0.03, -0.3);
    K(g, 0.03, 0.09, 0.035, R.polimer(), 0, -0.045, 0.06, -0.25);
    K(g, 0.028, 0.07, 0.03, R.polimer(), 0, -0.04, -0.2);
    const sarjor = K(g, 0.024, 0.13, 0.034, R.koyu(), 0, -0.07, -0.06, 0.05);
    K(g, 0.008, 0.008, 0.18, R.koyu(), -0.018, 0.02, 0.15); K(g, 0.008, 0.008, 0.18, R.koyu(), 0.018, 0.02, 0.15);
    K(g, 0.044, 0.05, 0.012, R.polimer(), 0, 0.01, 0.24);
    K(g, 0.022, 0.006, 0.18, R.siyah(), 0, 0.052, -0.06);
    const cerceve = new THREE.Group(); cerceve.position.set(0, 0.075, -0.04); g.add(cerceve);
    K(cerceve, 0.04, 0.008, 0.04, R.siyah(), 0, -0.014, 0);
    K(cerceve, 0.005, 0.03, 0.006, R.siyah(), -0.018, 0.003, -0.017); K(cerceve, 0.005, 0.03, 0.006, R.siyah(), 0.018, 0.003, -0.017);
    K(cerceve, 0.04, 0.005, 0.006, R.siyah(), 0, 0.019, -0.017);
    K(cerceve, 0.031, 0.025, 0.002, mat('#7fd0ff', { temel: true, saydam: 0.1 }), 0, 0.003, -0.017);
    K(cerceve, 0.003, 0.003, 0.001, mat('#ff2a2a', { temel: true }), 0, 0.004, -0.019);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.34), gez: 0.079, gezZ: 0.06, elSol: [0, -0.06, -0.2], parca: { sarjor } };
  },
  pompali() {
    const g = new THREE.Group();
    K(g, 0.042, 0.055, 0.2, R.polimer(), 0, 0.02, -0.06);
    C(g, 0.012, 0.012, 0.56, R.koyu(), 0, 0.034, -0.42);
    C(g, 0.011, 0.011, 0.46, R.koyu(), 0, 0.004, -0.36);
    const pompa = new THREE.Group(); pompa.position.set(0, 0.006, -0.32); g.add(pompa);
    K(pompa, 0.042, 0.04, 0.14, R.polimer(), 0, 0, 0);
    for (let i = 0; i < 4; i++) K(pompa, 0.044, 0.004, 0.006, R.siyah(), 0, -0.01, -0.05 + i * 0.033);
    K(g, 0.032, 0.1, 0.04, R.polimer(), 0, -0.05, 0.07, -0.35);
    K(g, 0.038, 0.06, 0.26, R.polimer(), 0, 0.0, 0.23, 0.08);
    K(g, 0.042, 0.085, 0.02, R.siyah(), 0, -0.012, 0.36);
    K(g, 0.016, 0.014, 0.016, R.koyu(), 0, 0.055, -0.02);
    K(g, 0.004, 0.014, 0.004, mat('#ffcf3a', { isik: 0.8 }), 0, 0.054, -0.68);
    return { grup: g, namlu: nokta(g, 0, 0.034, -0.7), gez: 0.062, gezZ: 0.06, elSol: [0, -0.02, -0.32], parca: { pompa } };
  },
  keskin() {
    const g = new THREE.Group();
    profil(g, [[-0.45, -0.07], [-0.15, -0.035], [0.05, -0.03], [0.5, -0.025], [0.52, 0.02], [0.05, 0.025], [-0.12, 0.03], [-0.3, 0.06], [-0.45, 0.07]], 0.046, mat('#5c6b4a', { p: 0.8 }), 0, -0.01, 0.0);
    C(g, 0.013, 0.01, 0.72, R.koyu(), 0, 0.03, -0.55);
    C(g, 0.018, 0.018, 0.05, R.siyah(), 0, 0.03, -0.9);
    K(g, 0.04, 0.045, 0.2, R.koyu(), 0, 0.028, -0.02);
    const surgu = new THREE.Group(); surgu.position.set(0.022, 0.035, 0.05); g.add(surgu);
    C(surgu, 0.005, 0.005, 0.07, R.gumus(), 0.035, 0, 0, 0, 0, Math.PI / 2); S(surgu, 0.013, R.siyah(), 0.072, -0.005, 0);
    // dürbün
    C(g, 0.017, 0.017, 0.3, R.siyah(), 0, 0.088, -0.04, Math.PI / 2, 0, 0, 14);
    C(g, 0.028, 0.017, 0.07, R.siyah(), 0, 0.088, -0.215, Math.PI / 2, 0, 0, 14);
    C(g, 0.023, 0.017, 0.05, R.siyah(), 0, 0.088, 0.13, -Math.PI / 2, 0, 0, 14);
    const lens = C(g, 0.025, 0.025, 0.004, mat('#5fb8ff', { p: 0.05, m: 0.9 }), 0, 0.088, -0.252, Math.PI / 2, 0, 0, 14);
    K(g, 0.012, 0.03, 0.012, R.siyah(), 0, 0.06, -0.1); K(g, 0.012, 0.03, 0.012, R.siyah(), 0, 0.06, 0.04);
    K(g, 0.012, 0.024, 0.03, R.koyu(), 0, -0.035, 0.04);
    K(g, 0.006, 0.006, 0.2, R.koyu(), -0.015, -0.01, -0.62, 0.2); K(g, 0.006, 0.006, 0.2, R.koyu(), 0.015, -0.01, -0.62, 0.2);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.93), gez: 0.088, gezZ: 0.12, elSol: [0, -0.03, -0.34], parca: { surgu, lens } };
  },

  lazer() {
    const g = new THREE.Group();
    K(g, 0.05, 0.07, 0.34, R.beyaz(), 0, 0.03, -0.1);
    K(g, 0.054, 0.03, 0.3, R.koyu(), 0, -0.012, -0.1);
    const isiM = new THREE.MeshStandardMaterial({ color: '#2fe6ff', emissive: '#2fe6ff', emissiveIntensity: 1.6, flatShading: true });
    K(g, 0.056, 0.01, 0.24, isiM, 0, 0.04, -0.12);
    C(g, 0.016, 0.022, 0.16, R.beyaz(), 0, 0.03, -0.34);
    for (let i = 0; i < 3; i++) C(g, 0.026, 0.026, 0.012, isiM, 0, 0.03, -0.3 - i * 0.04, Math.PI / 2, 0, 0, 12);
    K(g, 0.03, 0.1, 0.04, R.koyu(), 0, -0.05, 0.05, -0.3);
    K(g, 0.044, 0.07, 0.2, R.beyaz(), 0, 0.01, 0.17);
    K(g, 0.02, 0.016, 0.1, R.koyu(), 0, 0.072, -0.06);
    K(g, 0.004, 0.012, 0.004, isiM, 0, 0.086, -0.1);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.43), gez: 0.08, gezZ: 0.05, elSol: [0, -0.02, -0.24], parca: { isiM } };
  },
  plazma() {
    const g = new THREE.Group();
    S(g, 0.045, R.beyaz(), 0, 0.03, -0.04, [0.8, 0.9, 1.6], 12);
    const kure = S(g, 0.026, mat('#7dff6a', { temel: true }), 0, 0.045, -0.06, [1, 1, 1], 12);
    S(g, 0.034, mat('#4cff3a', { temel: true, saydam: 0.25, toplam: true }), 0, 0.045, -0.06, [1, 1, 1], 12);
    K(g, 0.03, 0.11, 0.045, R.koyu(), 0, -0.05, 0.03, -0.25);
    for (const [x, y] of [[0.018, 0.05], [-0.018, 0.05], [0, 0.012]]) K(g, 0.006, 0.006, 0.08, R.gumus(), x, y, -0.15);
    K(g, 0.012, 0.006, 0.04, R.koyu(), 0, -0.03, -0.02);
    return { grup: g, namlu: nokta(g, 0, 0.035, -0.2), gez: 0.08, gezZ: 0.02, elSol: [-0.03, -0.05, 0.02], parca: { kure } };
  },
  ray() {
    const g = new THREE.Group();
    K(g, 0.05, 0.06, 0.3, R.koyu(), 0, 0.02, -0.02);
    K(g, 0.012, 0.03, 0.62, R.gumus(), -0.022, 0.03, -0.45); K(g, 0.012, 0.03, 0.62, R.gumus(), 0.022, 0.03, -0.45);
    const sarjM = new THREE.MeshBasicMaterial({ color: '#c06bff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
    K(g, 0.03, 0.022, 0.6, sarjM, 0, 0.03, -0.45);
    for (let i = 0; i < 4; i++) K(g, 0.06, 0.04, 0.014, R.koyu(), 0, 0.03, -0.2 - i * 0.12);
    K(g, 0.03, 0.1, 0.04, R.polimer(), 0, -0.05, 0.07, -0.3);
    K(g, 0.04, 0.07, 0.2, R.koyu(), 0, 0.0, 0.22);
    K(g, 0.04, 0.008, 0.05, R.siyah(), 0, 0.058, -0.02);
    K(g, 0.005, 0.03, 0.006, R.siyah(), -0.018, 0.077, -0.04); K(g, 0.005, 0.03, 0.006, R.siyah(), 0.018, 0.077, -0.04);
    K(g, 0.041, 0.005, 0.006, R.siyah(), 0, 0.094, -0.04);
    K(g, 0.004, 0.004, 0.001, mat('#d18bff', { temel: true }), 0, 0.085, -0.042);
    const sarjor = K(g, 0.03, 0.05, 0.06, mat('#8a5cd6', { isik: 0.6 }), 0, -0.03, -0.12);
    return { grup: g, namlu: nokta(g, 0, 0.03, -0.77), gez: 0.085, gezZ: 0.08, elSol: [0, -0.01, -0.34], parca: { sarjM, sarjor } };
  },
  blaster() {
    const g = new THREE.Group();
    K(g, 0.06, 0.07, 0.3, R.turuncu(), 0, 0.02, -0.08);
    K(g, 0.064, 0.025, 0.26, R.beyaz(), 0, 0.06, -0.08);
    const agiz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.12, 8), R.beyaz()); agiz.rotation.x = Math.PI / 2; agiz.position.set(0, 0.025, -0.29); g.add(agiz);
    C(g, 0.04, 0.04, 0.005, mat('#3fe9ff', { temel: true }), 0, 0.025, -0.352, Math.PI / 2, 0, 0, 8);
    for (let i = 0; i < 3; i++) K(g, 0.066, 0.01, 0.03, mat('#3fe9ff', { isik: 1.2 }), 0, 0.034, -0.02 - i * 0.05);
    const pompa = new THREE.Group(); pompa.position.set(0, -0.025, -0.2); g.add(pompa);
    K(pompa, 0.05, 0.035, 0.1, R.koyu(), 0, 0, 0);
    K(g, 0.032, 0.1, 0.04, R.koyu(), 0, -0.05, 0.06, -0.3);
    K(g, 0.05, 0.06, 0.16, R.turuncu(), 0, 0.005, 0.15);
    K(g, 0.014, 0.014, 0.014, R.koyu(), 0, 0.08, -0.05);
    return { grup: g, namlu: nokta(g, 0, 0.025, -0.36), gez: 0.087, gezZ: 0.05, elSol: [0, -0.04, -0.2], parca: { pompa } };
  },
};

function yayYap(yari, okUzun) {
  const g = new THREE.Group();
  const govde = mat('#8a5a2e', { p: 0.55 });
  const ust = [[0, 0.05, -0.04], [0, yari * 0.45, -0.07], [0, yari * 0.8, -0.03], [0, yari, 0.04]];
  const alt = ust.map(([x, y, z]) => [x, -y, z]);
  tup(g, ust, 0.016, govde, 14); tup(g, alt, 0.016, govde, 14);
  C(g, 0.017, 0.017, 0.12, R.deri(), 0, 0, -0.035, 0, 0, 0);
  const kirisM = mat('#efe8d6', {});
  const k1 = cubuk(kirisM, 0.0018), k2 = cubuk(kirisM, 0.0018); g.add(k1, k2);
  const ucUst = new THREE.Vector3(0, yari, 0.04), ucAlt = new THREE.Vector3(0, -yari, 0.04);
  const ok = okYap(okUzun); g.add(ok);
  const kiris = (cekme, okVar = true) => {
    const z = 0.04 + cekme * okUzun * 0.72;
    const orta = new THREE.Vector3(0, 0, z);
    k1.userData.ayarla(ucUst, orta); k2.userData.ayarla(ucAlt, orta);
    ok.visible = okVar; ok.position.set(0.012, 0.0, z - okUzun / 2);
  };
  kiris(0);
  return { grup: g, namlu: nokta(g, 0, 0, -0.1), gez: 0.0, gezZ: 0, parca: { kiris, ok }, yay: true };
}

export function yordamsalModel(id) {
  const f = MODEL[id] || MODEL.tabanca;
  const s = f();
  s.grup.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return s;
}

// Hazır (GLB) model varsa onu, yoksa kodla kurulanı döndürür
export function silahModeli(id) {
  const m = modelVar(id) ? hazirModel(id) : yordamsalModel(id);
  return nisangahTak(id, m);
}

function hazirModel(id) {
  const { grup, meta } = sablon(id);
  const g = new THREE.Group();
  const govde = grup.clone();
  g.add(govde);
  if (meta.yay) {
    // kiriş ve ok kodla: uçlar modelden
    const kaydir = 0.04 - meta.yay.ust.z;
    govde.position.z = kaydir;
    const ucUst = meta.yay.ust.clone(), ucAlt = meta.yay.alt.clone(); ucUst.z += kaydir; ucAlt.z += kaydir;
    const kirisM = mat('#efe8d6', {});
    const k1 = cubuk(kirisM, 0.0018), k2 = cubuk(kirisM, 0.0018); g.add(k1, k2);
    const okUzun = meta.yay.okUzun, ok = okYap(okUzun); g.add(ok);
    const z0 = (ucUst.z + ucAlt.z) / 2, y0 = (ucUst.y + ucAlt.y) / 2;
    const kiris = (cekme, okVar = true) => {
      const z = z0 + cekme * okUzun * 0.72;
      const orta = new THREE.Vector3(0, y0 * 0.2, z);
      k1.userData.ayarla(ucUst, orta); k2.userData.ayarla(ucAlt, orta);
      ok.visible = okVar; ok.position.set(0.012, orta.y, z - okUzun / 2);
    };
    kiris(0);
    return { grup: g, namlu: nokta(g, 0, 0, -0.1), gez: 0, gezZ: 0, parca: { kiris, ok }, yay: true, hazir: true };
  }
  const parca = {};
  if (id === 'mizrak') parca.mizrak = govde;
  // hareketli parçalar (klonun içinde aynı adla bulunur)
  for (const [ad, pm] of Object.entries(meta.parca || {})) {
    const pg = govde.getObjectByName('parca:' + ad);
    if (!pg) continue;
    if (pm.pivot) {
      // sürgü: animasyon konumu mutlak verir (z = 0.04 + kayma); dış grup bunu dengeler
      const dis = new THREE.Group(), ic = new THREE.Group();
      dis.position.set(pm.pivot.x, pm.pivot.y, pm.pivot.z - 0.04);
      govde.remove(pg); govde.add(dis); dis.add(ic); ic.add(pg);
      ic.position.z = 0.04; pg.position.set(-pm.pivot.x, -pm.pivot.y, -pm.pivot.z);
      parca[ad] = ic;
    } else parca[ad] = pg;
  }
  return { grup: g, namlu: nokta(g, meta.namlu.x, meta.namlu.y, meta.namlu.z), gez: meta.gez, gezZ: 0, elSol: meta.elSol, parca, hazir: true, optik: meta.optik, adsYakin: meta.adsYakin };
}

// ---------- simgeler (kartlar ve leş akışı) ----------
const SIMGE = new Map();
export function simgeleriUret(renderer, idler, { hazirla = null, samples = 4 } = {}) {
  const W = 256, Hh = 112;
  const hedef = new THREE.WebGLRenderTarget(W, Hh, { samples });
  const sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 3.4));
  const g = new THREE.DirectionalLight(0xffffff, 2.6); g.position.set(2, 3, 1); sahne.add(g);
  const g2 = new THREE.DirectionalLight(0xbfd8ff, 1.4); g2.position.set(-2, 1, -1); sahne.add(g2);
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  const piksel = new Uint8Array(W * Hh * 4);
  const beyaz = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const onceki = renderer.getRenderTarget(), oncekiRenk = new THREE.Color(); renderer.getClearColor(oncekiRenk);
  const oncekiAlfa = renderer.getClearAlpha();
  for (const id of idler) {
    const m = silahModeli(id);
    const kok = new THREE.Group(); kok.add(m.grup); sahne.add(kok);
    if (id === 'yumruk') { const y = yumrukSimge(); kok.add(y); }
    hazirla?.(kok); // hafif sürüm: ucuz malzemeye çevir
    kok.rotation.y = Math.PI / 2; // -Z ileri → ekranda sola baksın
    if (m.yay) kok.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'YXZ');
    kok.updateMatrixWorld(true);
    const kutu = new THREE.Box3().setFromObject(kok);
    const c = kutu.getCenter(new THREE.Vector3()), b = kutu.getSize(new THREE.Vector3());
    const oran = W / Hh, gen = Math.max(b.z, b.x, b.y * oran) * 0.56 + 0.01;
    kam.left = -gen; kam.right = gen; kam.top = gen / oran; kam.bottom = -gen / oran;
    kam.position.set(c.x, c.y, c.z + 3); kam.lookAt(c); kam.updateProjectionMatrix();
    const ciktilar = {};
    for (const tur of ['renkli', 'beyaz']) {
      sahne.overrideMaterial = tur === 'beyaz' ? beyaz : null;
      renderer.setRenderTarget(hedef); renderer.setClearColor(0x000000, 0); renderer.clear();
      renderer.render(sahne, kam);
      renderer.readRenderTargetPixels(hedef, 0, 0, W, Hh, piksel);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
      const ctx = cv.getContext('2d'), im = ctx.createImageData(W, Hh);
      for (let y = 0; y < Hh; y++) im.data.set(piksel.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4);
      ctx.putImageData(im, 0, 0);
      ciktilar[tur] = cv.toDataURL('image/png');
    }
    SIMGE.set(id, ciktilar);
    sahne.remove(kok);
  }
  sahne.overrideMaterial = null;
  renderer.setRenderTarget(onceki); renderer.setClearColor(oncekiRenk, oncekiAlfa);
  hedef.dispose();
}
function yumrukSimge() {
  const g = new THREE.Group();
  const m = mat('#c98f62', {});
  K(g, 0.09, 0.08, 0.1, m, 0, 0, 0);
  for (let i = 0; i < 4; i++) K(g, 0.02, 0.025, 0.035, m, -0.033 + i * 0.022, 0.03, -0.06);
  K(g, 0.03, 0.025, 0.05, m, 0.05, -0.01, -0.02);
  return g;
}
export const simge = (id, tur = 'renkli') => SIMGE.get(id)?.[tur] || '';
