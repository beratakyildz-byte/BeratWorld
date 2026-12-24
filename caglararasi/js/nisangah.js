// Çağlar Arası · Nişangâhlar
// Her ateşli silaha modeline uygun bir nişangâh takılır:
//  - modern ve uzay tüfekleri: holografik nişangâh (camın içinde parlayan halka + nokta)
//  - tabancalar: mini kırmızı nokta (RMR tipi)
//  - 2. Dünya Savaşı silahları: ışıklı arpacık ve gez (halka gez ya da üç nokta)
//  - av tüfeği ve arbalet: ışıklı boncuk / halka gez
// Yerleri silahın üst yüzeyine yukarıdan ışın atılarak bulunur; nişan çizgisi (gez) buna göre ayarlanır.
import * as THREE from 'three';

// göz ile kabza arası uzaklık (elSilah TUTUS.ads ile aynı)
export const ADS = { tabanca: 0.32, tufek: 0.3, arbalet: 0.32 };
// varsayılan yakın düzlem (elSilah ile aynı)
const YAKIN = { tabanca: 0.11, tufek: 0.27, arbalet: 0.11 };

export const NISANGAH = {
  servisTabancasi: { tur: 'ucNokta', tutus: 'tabanca', zR: 0.045, renk: 'yesil' },
  kurmali: { tur: 'halka', zR: -0.02, renk: 'yesil' },
  yariOtomatik: { tur: 'halka', zR: -0.02, renk: 'yesil' },
  makineliTabanca: { tur: 'halka', zR: -0.035, renk: 'yesil' },
  siperPompalisi: { tur: 'boncuk', renk: 'turuncu' },
  arbalet: { tur: 'halka', tutus: 'arbalet', zR: -0.02, renk: 'yesil' },
  tabanca: { tur: 'mini', tutus: 'tabanca', zM: -0.012, renk: 'kirmizi' },
  taarruz: { tur: 'holo', zM: -0.085, renk: 'kirmizi' },
  hafifMakineli: { tur: 'holo', zM: -0.058, renk: 'kirmizi' }, // taşıma kulpunun üstüne
  pompali: { tur: 'holo', zM: -0.085, renk: 'kirmizi' },
  lazer: { tur: 'holo', zM: -0.26, renk: 'cam', uzay: true, yakin: 0.45 },
  ray: { tur: 'holo', zM: -0.14, renk: 'mor', uzay: true, yakin: 0.37 },
  plazma: { tur: 'mini', tutus: 'tabanca', zM: -0.05, renk: 'yesil', uzay: true },
  blaster: { tur: 'mini', tutus: 'tabanca', zM: -0.06, renk: 'cam', uzay: true },
};

// nişangâh gövdelerinin büyütme katsayısı (oyunlarda olduğu gibi gerçekten biraz iri: nişan alırken net görünsün)
const OLCEK = { holo: 1.65, mini: 1.45 };
export const NISAN_PLAN = new Map(); // id → hesaplanan yerleşim (önbellek)

// HDR renkler (tonlama kapalı; parlama efektiyle ışıldar)
const RENK = {
  kirmizi: [3.4, 0.32, 0.22], yesil: [0.55, 3.2, 0.45], cam: [0.35, 2.6, 3.4], mor: [2.3, 0.75, 3.4], turuncu: [3.4, 1.3, 0.2],
};
const renk = (ad, k = 1) => { const r = RENK[ad] || RENK.kirmizi; return new THREE.Color(r[0] * k, r[1] * k, r[2] * k); };

// ---------- dokular ----------
const DOKU = new Map();
function tuval(ad, ciz) {
  if (DOKU.has(ad)) return DOKU.get(ad);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  ciz(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  DOKU.set(ad, t);
  return t;
}
// çizimi iki kez yap: önce yumuşak hare, sonra keskin çizgi
function parlak(g, ciz, hare = 14) {
  g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = hare; g.globalAlpha = 0.55; ciz(); g.restore();
  ciz();
}
// retikül: kenarı 256 piksel; R = 1 birim yarıçap için 100 piksel
const RET = 100;
const retikul = {
  // EOTech tipi: halka, dört çentik, ortada nokta
  halka: () => tuval('r_halka', g => {
    g.fillStyle = g.strokeStyle = '#fff';
    parlak(g, () => {
      g.lineWidth = 7; g.beginPath(); g.arc(0, 0, RET * 0.8, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 7;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(a) * RET * 0.8, Math.sin(a) * RET * 0.8); g.lineTo(Math.cos(a) * RET * 0.98, Math.sin(a) * RET * 0.98); g.stroke(); }
      g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
    });
  }),
  // uzay: dört parçalı halka, yukarı bakan ok ve nokta
  uzay: () => tuval('r_uzay', g => {
    g.fillStyle = g.strokeStyle = '#fff';
    parlak(g, () => {
      g.lineWidth = 6;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(0, 0, RET * 0.78, a - 0.5, a + 0.5); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(-22, 24); g.lineTo(0, 6); g.lineTo(22, 24); g.stroke();
      g.beginPath(); g.arc(0, 0, 6.5, 0, Math.PI * 2); g.fill();
    });
  }),
  // mini kırmızı nokta: tek, parlak nokta (dokunun yarıçapı RET birim)
  nokta: () => tuval('r_nokta', g => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, RET);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, RET, 0, Math.PI * 2); g.fill();
  }),
  // ışıklı arpacık noktasının çevresindeki hare
  hare: () => tuval('r_hare', g => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(-128, -128, 256, 256);
  }),
  // holografik cam: üstte biraz koyu, çaprazda ince yansıma
  cam: () => tuval('r_cam', g => {
    const gr = g.createLinearGradient(0, -128, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0.32)');
    g.fillStyle = gr; g.fillRect(-128, -128, 256, 256);
    g.globalCompositeOperation = 'lighter';
    const y = g.createLinearGradient(-128, -128, 128, 128);
    y.addColorStop(0.0, 'rgba(255,255,255,0)'); y.addColorStop(0.18, 'rgba(255,255,255,0.35)'); y.addColorStop(0.26, 'rgba(255,255,255,0)');
    y.addColorStop(0.31, 'rgba(255,255,255,0.18)'); y.addColorStop(0.36, 'rgba(255,255,255,0)'); y.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = y; g.fillRect(-128, -128, 256, 256);
  }),
};

// ---------- malzemeler ----------
const MC = new Map();
function m(ad, f) { if (!MC.has(ad)) MC.set(ad, f()); return MC.get(ad); }
const MAL = {
  govde: () => m('govde', () => new THREE.MeshStandardMaterial({ color: '#25292e', roughness: 0.5, metalness: 0.55 })),
  koyu: () => m('koyu', () => new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.75, metalness: 0.2 })),
  celik: () => m('celik', () => new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.38, metalness: 0.75 })),
  lastik: () => m('lastik', () => new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.92, metalness: 0 })),
  uzayGovde: () => m('uzayGovde', () => new THREE.MeshStandardMaterial({ color: '#d5dde6', roughness: 0.32, metalness: 0.45 })),
  uzayKoyu: () => m('uzayKoyu', () => new THREE.MeshStandardMaterial({ color: '#1d2430', roughness: 0.45, metalness: 0.5 })),
  isik: (ad, k = 1) => m('isik' + ad + k, () => new THREE.MeshBasicMaterial({ color: renk(ad, k), toneMapped: false })),
  hare: (ad) => m('hare' + ad, () => new THREE.SpriteMaterial({ map: retikul.hare(), color: renk(ad, 0.55), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })),
  cam: (uzay) => m('cam' + uzay, () => new THREE.MeshBasicMaterial({ map: retikul.cam(), color: uzay ? '#9ff6ff' : '#a8d8ff', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })),
};
function retikulMat(tip, ad) {
  return new THREE.MeshBasicMaterial({ map: retikul[tip](), color: renk(ad), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
}

const GEO = new Map();
function kutuGeo(w, h, d) { const k = `${w}|${h}|${d}`; if (!GEO.has(k)) { const g = new THREE.BoxGeometry(w, h, d); g.userData.paylasimli = true; GEO.set(k, g); } return GEO.get(k); }
function K(g, w, h, d, mt, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(kutuGeo(w, h, d), mt); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
function kure(g, r, mt, x, y, z) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mt); o.position.set(x, y, z); g.add(o); return o; }
function hare(g, ad, boy, x, y, z) { const s = new THREE.Sprite(MAL.hare(ad)); s.userData.paylasimli = true; s.scale.setScalar(boy); s.position.set(x, y, z); g.add(s); return s; }

// ---------- silahın üst yüzeyi ----------
const isin = new THREE.Raycaster();
const asagi = new THREE.Vector3(0, -1, 0);
function yuzey(grup) {
  grup.updateMatrixWorld(true);
  const hedefler = [];
  grup.traverse(o => { if (o.isMesh && o.visible) hedefler.push(o); });
  // (z, x yarı genişlik) noktasındaki en yüksek yüzey
  const ust = (z, gen = 0.01) => {
    let y = -Infinity;
    for (const x of gen > 0 ? [-gen, -gen / 2, 0, gen / 2, gen] : [0]) {
      isin.set(new THREE.Vector3(x, 1, z), asagi); isin.far = 2;
      const h = isin.intersectObjects(hedefler, false)[0];
      if (h) y = Math.max(y, h.point.y);
    }
    return y;
  };
  // z aralığında en yüksek yüzey
  const aralik = (z0, z1, gen = 0.01, adim = 0.008) => {
    let y = -Infinity;
    const a = Math.min(z0, z1), b = Math.max(z0, z1);
    for (let z = a; z <= b + 1e-6; z += adim) y = Math.max(y, ust(z, gen));
    return y;
  };
  return { ust, aralik };
}

// ---------- parçalar ----------
// Holografik nişangâh. Yerel kök: ray yüzeyi (y=0), gövde ortası (z=0); ileri -Z.
function holoKur(uzay) {
  const g = new THREE.Group();
  const L = 0.07, Lw = 0.05, W = 0.03, H = 0.023, t = 0.0042, B = 0.008;
  const gv = uzay ? MAL.uzayGovde() : MAL.govde(), ky = uzay ? MAL.uzayKoyu() : MAL.koyu();
  const z0 = -L / 2 + Lw / 2; // pencere tünelinin ortası (önde)
  // taban ve ray kelepçesi
  K(g, W + 0.004, B, L, gv, 0, B / 2, 0);
  K(g, W - 0.006, 0.004, L * 0.86, ky, 0, -0.001, 0);
  K(g, 0.006, 0.006, 0.014, ky, -(W / 2 + 0.004), 0.003, L / 2 - 0.016);
  K(g, 0.004, 0.009, 0.004, MAL.celik(), -(W / 2 + 0.007), 0.004, L / 2 - 0.016, 0, 0, 0.3);
  // tünel: yan duvarlar, tavan
  K(g, t, H + t, Lw, gv, -(W / 2 + t / 2), B + (H + t) / 2, z0);
  K(g, t, H + t, Lw, gv, W / 2 + t / 2, B + (H + t) / 2, z0);
  K(g, W + 2 * t, t, Lw, gv, 0, B + H + t / 2, z0);
  // ön ve arka çerçeve dudakları
  for (const [z, k] of [[-L / 2 + 0.0015, 1.0], [-L / 2 + Lw - 0.0015, 1.0]]) {
    K(g, W + 2 * t + 0.002, 0.0032, 0.003 * k, ky, 0, B + H + t + 0.0004, z);
    K(g, 0.0032, H + t + 0.001, 0.003 * k, ky, -(W / 2 + t + 0.0006), B + (H + t) / 2, z);
    K(g, 0.0032, H + t + 0.001, 0.003 * k, ky, W / 2 + t + 0.0006, B + (H + t) / 2, z);
  }
  // arka kısım: düğmeler tabanın arkasında, görüşün altında
  K(g, W * 0.9, 0.004, L - Lw, ky, 0, B + 0.002, L / 2 - (L - Lw) / 2);
  for (const x of [-0.008, 0.008]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.002, 10), MAL.lastik()); d.position.set(x, B + 0.0045, L / 2 - 0.009); g.add(d); }
  // sağ yanda ayar düğmeleri
  for (const z of [z0 - 0.01, z0 + 0.008]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.004, 10), MAL.lastik()); d.rotation.z = Math.PI / 2; d.position.set(W / 2 + t + 0.002, B + H * 0.55, z); g.add(d); }
  if (uzay) {
    // ışıklı şeritler ve tepe kanatçıkları
    const cizgi = MAL.isik('cam', 0.9);
    K(g, 0.0012, 0.0012, Lw * 0.9, cizgi, -(W / 2 + t + 0.0006), B + H + t + 0.0006, z0);
    K(g, 0.0012, 0.0012, Lw * 0.9, cizgi, W / 2 + t + 0.0006, B + H + t + 0.0006, z0);
    K(g, W * 0.7, 0.0012, 0.0012, cizgi, 0, B + 0.0005, -L / 2 - 0.0005);
    K(g, 0.004, 0.008, Lw * 0.7, gv, -(W / 2 + t * 0.6), B + H + t + 0.003, z0 + 0.004, 0, 0, 0.45);
    K(g, 0.004, 0.008, Lw * 0.7, gv, W / 2 + t * 0.6, B + H + t + 0.003, z0 + 0.004, 0, 0, -0.45);
  }
  // cam ve retikül: tünelin önünde
  const camZ = -L / 2 + 0.006;
  const cam = new THREE.Mesh(new THREE.PlaneGeometry(W, H), MAL.cam(uzay)); cam.position.set(0, B + H / 2, camZ); cam.renderOrder = 2; g.add(cam);
  return { g, merkez: B + H / 2, camZ, L, W, H, arka: L / 2 };
}

// Mini kırmızı nokta (tabanca sürgüsü üstüne)
function miniKur(uzay) {
  const g = new THREE.Group();
  const L = 0.032, W = 0.021, H = 0.015, t = 0.0028, B = 0.0055;
  const gv = uzay ? MAL.uzayGovde() : MAL.govde(), ky = uzay ? MAL.uzayKoyu() : MAL.koyu();
  K(g, W + 0.003, B, L, gv, 0, B / 2, 0);
  // eğimli koruyucu: yanlarda kama profili
  const sh = new THREE.Shape();
  sh.moveTo(L / 2, B); sh.lineTo(L / 2, B + 0.004); sh.lineTo(-L / 2 + 0.012, B + H + t); sh.lineTo(-L / 2, B + H + t); sh.lineTo(-L / 2, B); sh.lineTo(L / 2, B);
  // şeklin x'i dünya z'si olur, kalınlık x yönünde (-t..0)
  const kama = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
  kama.rotateY(-Math.PI / 2);
  for (const x of [-(W / 2 + t / 2), W / 2 + t / 2]) { const o = new THREE.Mesh(kama, gv); o.position.set(x + t / 2, 0, 0); g.add(o); }
  // ön çerçeve tavanı
  K(g, W + 2 * t, t, 0.012, gv, 0, B + H + t / 2, -L / 2 + 0.006);
  K(g, W + 2 * t + 0.001, 0.0025, 0.0025, ky, 0, B + H + t + 0.0003, -L / 2 + 0.0012);
  // pil kapağı ve düğme
  K(g, 0.008, 0.002, 0.008, ky, 0, B + 0.001, L / 2 - 0.007);
  if (uzay) K(g, W * 0.8, 0.001, 0.001, MAL.isik('cam', 0.9), 0, B + 0.0006, -L / 2 - 0.0004);
  const camZ = -L / 2 + 0.004;
  const cam = new THREE.Mesh(new THREE.PlaneGeometry(W, H), MAL.cam(uzay)); cam.position.set(0, B + H / 2, camZ); cam.renderOrder = 2; g.add(cam);
  return { g, merkez: B + H / 2, camZ, L, W, H, arka: L / 2 };
}

// ---------- ana fonksiyon ----------
const PLAN = NISAN_PLAN;

function planla(id, m, ay) {
  const tutus = ay.tutus || 'tufek';
  const Y = yuzey(m.grup);
  const np = new THREE.Vector3(); m.namlu?.getWorldPosition(np);
  m.grup.updateMatrixWorld(true); np.applyMatrix4(m.grup.matrixWorld.clone().invert());
  const namluZ = Math.min(np.z, -0.1);
  const ads = ADS[tutus], yakin = ay.yakin || YAKIN[tutus];
  const p = { tur: ay.tur, tutus, ads, namluZ };
  if (ay.tur === 'holo' || ay.tur === 'mini') {
    const k = OLCEK[ay.tur] * (ay.olcek || 1);
    const boy = ay.tur === 'holo' ? { L: 0.07 * k, W: 0.034 * k, merkez: 0.0195 * k } : { L: 0.032 * k, W: 0.024 * k, merkez: 0.013 * k };
    const zM = ay.zM;
    let taban = Y.aralik(zM - boy.L / 2 + 0.004, zM + boy.L / 2 - 0.004, boy.W / 2 - 0.004);
    if (!isFinite(taban)) taban = m.gez || 0.03;
    // önde nişan çizgisini kesen bir şey (arpacık, kule) varsa yükselt
    const onde = Y.aralik(zM - boy.L / 2 - 0.01, namluZ + 0.01, 0.004, 0.01);
    // arkada (göz ile nişangâh arasında, yakın düzlemin ötesinde) yükselen bir şey varsa
    const arkaSinir = ads - yakin - 0.005;
    const arkada = zM + boy.L / 2 + 0.004 < arkaSinir ? Y.aralik(zM + boy.L / 2 + 0.004, arkaSinir, 0.006, 0.008) : -Infinity;
    let cizgi = taban + boy.merkez;
    const gerek = Math.max(onde + 0.006, arkada + 0.004);
    const yukselt = gerek > cizgi ? gerek - cizgi : 0;
    cizgi += yukselt;
    Object.assign(p, { zM, taban, yukselt, cizgi, yakin: ay.yakin, k, onde, arkada });
  } else {
    // demir nişangâh: gez (arka) ve arpacık (ön)
    const zR = ay.zR ?? 0;
    const zF = ay.tur === 'ucNokta' ? namluZ + 0.012 : namluZ + 0.045;
    const ustOn = Y.aralik(zR - 0.01, zF, 0.006, 0.01);
    const pay = ay.tur === 'ucNokta' ? 0.004 : ay.tur === 'boncuk' ? 0.007 : 0.006;
    const cizgi = Math.max(ustOn + pay, (m.gez || 0) + (ay.tur === 'boncuk' ? 0.003 : 0));
    const tR = Y.ust(zR, 0.006), tF = Y.ust(zF, 0.003);
    Object.assign(p, { zR, zF, cizgi, tR: isFinite(tR) ? tR : cizgi - 0.01, tF: isFinite(tF) ? tF : cizgi - 0.01 });
  }
  return p;
}

export function nisangahTak(id, m) {
  const ay = NISANGAH[id];
  if (!ay || !m?.grup) return m;
  if (!PLAN.has(id)) PLAN.set(id, planla(id, m, ay));
  const p = PLAN.get(id);
  const n = new THREE.Group(); n.name = 'nisangah';
  let retikulM = null, nisanZ = null, altAci = -0.035;
  if (p.tur === 'holo' || p.tur === 'mini') {
    const H = p.tur === 'holo' ? holoKur(!!ay.uzay) : miniKur(!!ay.uzay);
    H.g.position.set(0, p.taban + p.yukselt, p.zM);
    H.g.scale.setScalar(p.k);
    for (const a of ['merkez', 'camZ', 'L', 'W', 'H', 'arka']) H[a] *= p.k;
    n.add(H.g);
    if (p.yukselt > 0.002) {
      // yükseltici kaide
      const ky = ay.uzay ? MAL.uzayKoyu() : MAL.govde();
      K(n, H.W * 0.75, p.yukselt + 0.002, H.L * 0.8, ky, 0, p.taban + p.yukselt / 2 - 0.001, p.zM);
      K(n, H.W * 0.95, 0.004, H.L * 0.9, MAL.koyu(), 0, p.taban + 0.001, p.zM);
    }
    // retikül: açısal boyutu sabit tutmak için göz uzaklığına göre boyutlanır
    const D = p.ads - (p.zM + H.camZ);
    const tip = p.tur === 'mini' ? 'nokta' : ay.uzay ? 'uzay' : 'halka';
    const aci = p.tur === 'mini' ? 0.0042 / 0.2 : 0.0215 / 0.8; // birim yarıçap başına (radyan): nokta çekirdeği ≈0.24°, halka ≈1.23°
    const boy = 2 * D * aci * (256 / 2 / RET);
    retikulM = new THREE.Mesh(new THREE.PlaneGeometry(boy, boy), retikulMat(tip, ay.renk));
    retikulM.position.set(0, p.cizgi, p.zM + H.camZ + 0.0008);
    retikulM.renderOrder = 3; retikulM.visible = false;
    n.add(retikulM);
    nisanZ = p.zM + H.arka;
    // eller pencerenin alt kenarının altında kalmalı
    altAci = -(H.H / 2 + 0.003) / D;
  } else {
    const gv = MAL.celik(), ky = MAL.koyu();
    const dF = p.ads - p.zF, dR = p.ads - p.zR;
    if (p.tur === 'halka') {
      // arpacık: direk + yan kulaklar + ışıklı nokta
      const r = dF * 0.0056;
      const h = Math.max(0.004, p.cizgi - p.tF + r * 0.5);
      K(n, 0.0032, h, 0.005, gv, 0, p.tF + h / 2 - 0.001, p.zF);
      for (const x of [-0.0085, 0.0085]) K(n, 0.0026, h * 0.95 + 0.003, 0.008, ky, x, p.tF + (h * 0.95 + 0.003) / 2 - 0.001, p.zF);
      K(n, 0.02, 0.004, 0.012, ky, 0, p.tF + 0.001, p.zF);
      kure(n, r, MAL.isik(ay.renk), 0, p.cizgi, p.zF + 0.0028);
      hare(n, ay.renk, r * 7, 0, p.cizgi, p.zF + 0.004);
      // halka gez
      const R = dR * 0.036, kal = Math.max(0.0016, R * 0.17);
      const halka = new THREE.Mesh(new THREE.TorusGeometry(R, kal, 10, 32), gv); halka.position.set(0, p.cizgi, p.zR); n.add(halka);
      const ic = new THREE.Mesh(new THREE.TorusGeometry(R - kal * 0.55, kal * 0.22, 6, 40), MAL.isik(ay.renk, 0.32)); ic.position.set(0, p.cizgi, p.zR + kal * 0.6); n.add(ic);
      const kaideH = Math.max(0.003, p.cizgi - R - p.tR + 0.001);
      K(n, R * 1.5, kaideH, 0.008, gv, 0, p.tR + kaideH / 2 - 0.0005, p.zR);
      for (const x of [-(R + kal * 1.6), R + kal * 1.6]) K(n, kal * 1.6, R * 1.1 + kaideH, 0.008, ky, x, p.tR + (R * 1.1 + kaideH) / 2 - 0.0005, p.zR);
      nisanZ = p.zR + 0.004;
      altAci = -(R + kal * 2) / dR;
    } else if (p.tur === 'ucNokta') {
      // tabanca: arpacıkta bir, gezde iki ışıklı nokta
      const rF = dF * 0.0056, rR = dR * 0.005;
      const hF = Math.max(0.004, p.cizgi - p.tF + rF * 1.4);
      K(n, 0.0034, hF, 0.006, gv, 0, p.tF + hF / 2 - 0.0008, p.zF);
      kure(n, rF, MAL.isik(ay.renk), 0, p.cizgi, p.zF + 0.0031);
      hare(n, ay.renk, rF * 6, 0, p.cizgi, p.zF + 0.004);
      const hR = Math.max(0.004, p.cizgi - p.tR + 0.0035);
      const ara = 0.0042;
      for (const s of [-1, 1]) {
        K(n, 0.0085, hR, 0.007, ky, s * (ara + 0.00425), p.tR + hR / 2 - 0.0008, p.zR);
        kure(n, rR, MAL.isik(ay.renk, 0.75), s * (ara + 0.00425), p.cizgi, p.zR + 0.0036);
      }
      K(n, 0.026, 0.004, 0.009, ky, 0, p.tR + 0.0012, p.zR);
      nisanZ = p.zR + 0.004;
      altAci = -Math.max(0.03, (p.cizgi - p.tR + 0.004) / dR);
    } else if (p.tur === 'boncuk') {
      // av tüfeği: ışıklı ön boncuk ve küçük orta boncuk (üst üste "8" görünür)
      const rF = dF * 0.0055;
      const zM = (p.zF + 0) / 2, dM = p.ads - zM, rM = dM * 0.0034;
      const yM = p.cizgi - dM * (rF / dF + rM / dM) - 0.0004;
      const hF = Math.max(0.003, p.cizgi - p.tF);
      K(n, 0.003, hF, 0.004, gv, 0, p.tF + hF / 2 - 0.0008, p.zF);
      kure(n, rF, MAL.isik(ay.renk), 0, p.cizgi, p.zF);
      hare(n, ay.renk, rF * 6, 0, p.cizgi, p.zF + 0.003);
      // havalandırmalı nişan rayı
      const Y = yuzey(m.grup);
      const tM = Y.ust(zM, 0.003);
      const rayY = Math.min(yM - rM * 0.6, p.cizgi - 0.003);
      const rayL = Math.abs(p.zF - zM) + 0.04;
      if (isFinite(tM)) {
        K(n, 0.0055, 0.0018, rayL, gv, 0, rayY, (p.zF + zM) / 2 + 0.01);
        for (let i = 0; i < 6; i++) { const z = zM + 0.02 + (p.zF - zM) * i / 6; const ty = Y.ust(z, 0.002); if (isFinite(ty) && rayY - ty > 0.001) K(n, 0.0035, rayY - ty, 0.004, gv, 0, (rayY + ty) / 2, z); }
      }
      kure(n, rM, new THREE.MeshStandardMaterial({ color: '#e8e2d0', roughness: 0.3, metalness: 0.2, emissive: '#3a352a' }), 0, yM, zM);
      nisanZ = zM + 0.01;
    }
  }
  m.grup.add(n);
  m.gez = p.cizgi;
  m.nisangah = { tur: p.tur, retikul: retikulM, nisanZ, yakin: p.yakin || null, altAci };
  return m;
}
