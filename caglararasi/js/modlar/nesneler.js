// Saklambaç nesneleri (Props)
//
//  NESNE_TIPLERI   : dönüşülebilir eşya tipleri (prefab listesi). Her tip; modeli (parçalar: geometri + malzeme),
//                    boyutu ve can çarpanıyla tanımlanır. Ağda tip, dizideki sırasıyla (tipNo) gönderilir.
//  nesneDagit()    : tur başında haritanın yol ağından doğal noktalar (duvar dipleri, köşeler, sandık üstleri)
//                    seçip rastgele eşyalar yerleştirir. Kurucu hesaplar, liste herkese aynen gönderilir.
//  NesneAlani      : yerleştirilen eşyaları tutar. Her eşyanın kimliği (PropID), tipi, konumu, ölçeği ve çarpışma
//                    kutusu vardır. Çizim tip başına InstancedMesh ile yapılır; hiçbirinde fizik yoktur (tamamen
//                    durağan), çarpışma kutuları haritanın ızgarasına bir kez eklenir.
//  nesneModeli()   : bir oyuncu eşyaya dönüşünce kullanılacak ayrı model (parçaların kopyası).
//  nesneKutusu()   : dönüşmüş oyuncunun vuruş/çarpışma kutusu.
import * as THREE from 'three';
import * as D from '../dunya.js';
import { doku } from '../insa.js';

const MC = new Map();
const mal = (ad, f) => { if (!MC.has(ad)) MC.set(ad, f()); return MC.get(ad); };
const std = (renk, o = {}) => mal('n' + renk + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color: renk, roughness: o.p ?? 0.7, metalness: o.m ?? 0.05, ...(o.isik ? { emissive: o.isik, emissiveIntensity: 1.6 } : {}), ...(o.harita ? { map: o.harita } : {}) }));
const kutuG = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const silG = (r1, r2, h, x = 0, y = 0, z = 0, seg = 14) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y + h / 2, z);
const torna = (n, s = 1, seg = 14) => new THREE.LatheGeometry(n.map(([a, b]) => new THREE.Vector2(a * s, b * s)), seg);

// Her tip: parçalar → [[geometri, malzeme], ...] (taban y=0'da, merkezde)
export const NESNE_TIPLERI = [
  { id: 'varil', ad: 'Varil', yap: () => [[silG(0.3, 0.3, 0.9), std('#2d5b9a', { p: 0.35, m: 0.4 })], [silG(0.31, 0.31, 0.04, 0, 0.28), std('#1d2a3a', { m: 0.6 })], [silG(0.31, 0.31, 0.04, 0, 0.6), std('#1d2a3a', { m: 0.6 })]] },
  { id: 'kirmiziVaril', ad: 'Kırmızı varil', yap: () => [[silG(0.28, 0.28, 0.85), std('#b8322b', { p: 0.35, m: 0.4 })], [silG(0.29, 0.29, 0.04, 0, 0.25), std('#3a1714', { m: 0.6 })], [silG(0.29, 0.29, 0.04, 0, 0.57), std('#3a1714', { m: 0.6 })]] },
  { id: 'tahtaKasa', ad: 'Tahta kasa', yap: () => { const a = std('#b07a45', { harita: doku.ahsap('#b07a45', 4) }), e = std('#6e4524'); return [[kutuG(0.7, 0.7, 0.7), a], [kutuG(0.74, 0.07, 0.74, 0, 0.63), e], [kutuG(0.74, 0.07, 0.74), e]]; } },
  { id: 'karton', ad: 'Karton kutu', yap: () => [[kutuG(0.56, 0.42, 0.46), std('#b98c58', { p: 0.9 })], [kutuG(0.08, 0.005, 0.47, 0, 0.42), std('#d9c38f')]] },
  { id: 'sandalye', ad: 'Sandalye', yap: () => { const a = std('#7a5230'); const p = [[kutuG(0.46, 0.05, 0.46, 0, 0.44), a], [kutuG(0.46, 0.5, 0.05, 0, 0.49, -0.205), a]]; for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) p.push([kutuG(0.05, 0.44, 0.05, x, 0, z), a]); return p; } },
  { id: 'saksi', ad: 'Saksı', yap: () => [[torna([[0, 0], [0.16, 0], [0.22, 0.34], [0.25, 0.36], [0.25, 0.4], [0, 0.4]]), std('#b8673c')], [new THREE.IcosahedronGeometry(0.32, 1).scale(1, 1.25, 1).translate(0, 0.72, 0), std('#4d8a3a', { p: 0.85 })]] },
  { id: 'lamba', ad: 'Ayaklı lamba', yap: () => [[silG(0.2, 0.22, 0.04), std('#2a2c30', { m: 0.6 })], [silG(0.025, 0.025, 1.45), std('#2a2c30', { m: 0.6 })], [new THREE.CylinderGeometry(0.16, 0.26, 0.3, 16, 1, true).translate(0, 1.5, 0), std('#efe2c4', { isik: '#ffcf8a' })]] },
  { id: 'kova', ad: 'Kova', yap: () => [[torna([[0, 0], [0.15, 0], [0.19, 0.34], [0.2, 0.35], [0, 0.35]]), std('#8e98a3', { p: 0.4, m: 0.6 })], [new THREE.TorusGeometry(0.19, 0.008, 4, 16, Math.PI).translate(0, 0.35, 0), std('#3a3f46', { m: 0.6 })]] },
  { id: 'koni', ad: 'Trafik konisi', yap: () => [[kutuG(0.42, 0.04, 0.42), std('#1d1f22')], [silG(0.03, 0.17, 0.66, 0, 0.04), std('#f07a2a', { p: 0.5 })], [silG(0.1, 0.12, 0.08, 0, 0.36), std('#f2f2ee')], [silG(0.06, 0.075, 0.06, 0, 0.53), std('#f2f2ee')]] },
  { id: 'testi', ad: 'Testi', yap: () => [[torna([[0, 0], [0.13, 0.01], [0.22, 0.18], [0.2, 0.38], [0.09, 0.5], [0.08, 0.58], [0.11, 0.6], [0, 0.6]]), std('#c07a45')]] },
  { id: 'kitaplar', ad: 'Kitap yığını', yap: () => { const r = ['#a83a2e', '#2e5f8a', '#d9b24a', '#3f7d4a', '#7a4a8a', '#c96a2a']; const p = []; let y = 0; for (let i = 0; i < 6; i++) { const h = 0.05 + (i % 3) * 0.012; p.push([kutuG(0.36 - i * 0.012, h, 0.26 - (i % 2) * 0.02, (i % 2 ? 0.02 : -0.015), y, (i % 3 - 1) * 0.012), std(r[i])]); y += h; } return p; } },
  { id: 'copKutusu', ad: 'Çöp kutusu', yap: () => [[silG(0.27, 0.24, 0.78), std('#4a6b52', { p: 0.45, m: 0.4 })], [silG(0.3, 0.3, 0.06, 0, 0.78), std('#36503d', { m: 0.4 })], [kutuG(0.16, 0.04, 0.05, 0, 0.84), std('#2a2c30')]] },
  { id: 'yanginTupu', ad: 'Yangın tüpü', yap: () => [[silG(0.1, 0.1, 0.55), std('#c8281e', { p: 0.3, m: 0.2 })], [silG(0.045, 0.06, 0.1, 0, 0.55), std('#2a2c30', { m: 0.6 })], [kutuG(0.16, 0.03, 0.04, 0.05, 0.64), std('#2a2c30', { m: 0.6 })]] },
  { id: 'sehpa', ad: 'Sehpa', yap: () => { const a = std('#8a5a34', { harita: doku.ahsap('#8a5a34', 3) }); const p = [[kutuG(0.62, 0.05, 0.5, 0, 0.5), a]]; for (const [x, z] of [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.2], [0.26, 0.2]]) p.push([kutuG(0.05, 0.5, 0.05, x, 0, z), a]); return p; } },
  { id: 'radyo', ad: 'Eski radyo', yap: () => [[kutuG(0.46, 0.3, 0.2), std('#6b4426', { p: 0.6 })], [kutuG(0.2, 0.18, 0.01, -0.08, 0.06, 0.1), std('#d6c7a2')], [silG(0.035, 0.035, 0.02, 0.15, 0.12, 0.1, 10).rotateX(Math.PI / 2), std('#2a2c30')]] },
  { id: 'kupa', ad: 'Kupa', yap: () => [[kutuG(0.2, 0.08, 0.2), std('#3a2a1d')], [torna([[0, 0], [0.04, 0], [0.03, 0.12], [0.12, 0.2], [0.14, 0.36], [0, 0.32]]).translate(0, 0.08, 0), std('#e2b23a', { p: 0.25, m: 0.85 })]] },
];
export const tipNo = (id) => NESNE_TIPLERI.findIndex(t => t.id === id);

// Tip şablonu: parçalar + taban boyutu (önbellekli)
const SABLON = new Map();
export function sablon(no) {
  if (SABLON.has(no)) return SABLON.get(no);
  const t = NESNE_TIPLERI[no] || NESNE_TIPLERI[0];
  const parca = t.yap();
  const kutu = new THREE.Box3();
  for (const [g] of parca) { g.computeBoundingBox(); kutu.union(g.boundingBox); }
  const boy = kutu.getSize(new THREE.Vector3());
  const s = { tip: t, parca, boy: [boy.x, boy.y, boy.z] };
  SABLON.set(no, s);
  return s;
}
// ölçek ve 90°'lik dönüşe göre (yönİndeksi 0..3) dünya boyutu
export function tipBoyut(no, olcek = 1, yon = 0) {
  const [w, h, d] = sablon(no).boy;
  return yon % 2 ? [d * olcek, h * olcek, w * olcek] : [w * olcek, h * olcek, d * olcek];
}

// Dönüşmüş oyuncunun modeli: şablon parçalarının kopyası (geometri ve malzeme paylaşılır)
export function nesneModeli(no, olcek = 1) {
  const g = new THREE.Group();
  for (const [geo, m] of sablon(no).parca) { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; me.userData.paylasimli = true; g.add(me); }
  g.scale.setScalar(olcek);
  g.userData.paylasimli = true;
  return g;
}
// Dönüşmüş oyuncunun eksene hizalı vuruş kutusu (dönen eşyada kare taban: en geniş kenar)
export function nesneKutusu(no, olcek, p) {
  const [w, h, d] = tipBoyut(no, olcek);
  const r = Math.max(w, d) / 2;
  return { bolge: 'govde', min: [p[0] - r, p[1], p[2] - r], max: [p[0] + r, p[1] + h, p[2] + r] };
}
// Dönüşmüş oyuncunun hareket gövdesi
export function nesneGovde(no, olcek) {
  const [w, h, d] = tipBoyut(no, olcek);
  return { r: Math.min(0.5, Math.max(0.18, Math.max(w, d) * 0.45)), boy: Math.min(1.7, Math.max(0.32, h)) };
}

// ---------- rastgele ve doğal dağılım ----------
// Aday noktalar: botların yol ağı düğümleri (zemin, platform, sandık üstleri). Duvar dibi / köşe olanlar öne çıkar.
export function nesneDagit(rnd, adet = 46) {
  const H = D.D.tanim, nav = D.D.nav;
  if (!nav) return [];
  const yasak = [...(H.dogma || []), ...(H.takim?.k || []), ...(H.takim?.m || [])];
  const aday = [];
  const YON = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  for (const n of nav.ana) {
    if (rnd() > 0.35) continue; // örnekleme (hız)
    if (yasak.some(p => Math.hypot(p[0] - n.x, p[2] - n.z) < 2.6 && Math.abs((p[1] || 0) - n.y) < 1.5)) continue;
    let dolu = 0, yonX = 0, yonZ = 0;
    for (const [dx, dz] of YON) if (D.cakisan(n.x + dx * 0.8, n.y + 0.25, n.z + dz * 0.8, 0.08, 0.9)) { dolu++; yonX += dx; yonZ += dz; }
    if (dolu >= 6) continue; // dar geçitleri tıkamasın
    const puan = dolu * (dolu === 2 || dolu === 3 ? 1.6 : 1) + (n.y > 0.3 ? 1.2 : 0) + rnd() * 2.2;
    aday.push({ n, puan, duvar: dolu ? Math.atan2(yonX, yonZ) : rnd() * 6.28 });
  }
  aday.sort((a, b) => b.puan - a.puan);
  const secilen = [], sonuc = [];
  for (const a of aday) {
    if (secilen.length >= adet) break;
    if (secilen.some(s => Math.hypot(s.n.x - a.n.x, s.n.z - a.n.z) < 2.0 && Math.abs(s.n.y - a.n.y) < 1.5)) continue;
    const tip = (rnd() * NESNE_TIPLERI.length) | 0;
    const olcek = 0.92 + rnd() * 0.26;
    const yon = Math.round(((a.duvar + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 2)) % 4;
    const [w, h, d] = tipBoyut(tip, olcek, yon);
    // duvara yasla
    let x = a.n.x, z = a.n.z;
    if (a.puan > 1) { const L = Math.hypot(Math.sin(a.duvar), Math.cos(a.duvar)) || 1; x += Math.sin(a.duvar) / L * 0.18; z += Math.cos(a.duvar) / L * 0.18; }
    if (D.cakisan(x, a.n.y + 0.03, z, Math.max(w, d) / 2 * 0.92, Math.max(0.3, h))) { x = a.n.x; z = a.n.z; if (D.cakisan(x, a.n.y + 0.03, z, Math.max(w, d) / 2 * 0.92, Math.max(0.3, h))) continue; }
    secilen.push(a);
    sonuc.push([tip, Math.round(x * 100) / 100, Math.round(a.n.y * 1000) / 1000, Math.round(z * 100) / 100, yon, Math.round(olcek * 100) / 100]);
  }
  return sonuc;
}

// ---------- haritadaki eşyalar ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
export class NesneAlani {
  constructor(sahne) { this.sahne = sahne; this.liste = []; this.cizim = []; }
  // veri: [[tipNo, x, y, z, yon(0..3), olcek], ...]
  kur(veri) {
    this.temizle();
    const tipler = new Map();
    veri.forEach((v, id) => {
      const [tip, x, y, z, yon, olcek] = v;
      if (!NESNE_TIPLERI[tip]) return;
      const [w, h, d] = tipBoyut(tip, olcek, yon);
      const kutu = { min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], tur: 'nesne', nesne: id, aktif: true };
      D.kutuEkle(kutu);
      const n = { id, tip, poz: [x, y, z], yaw: yon * Math.PI / 2, olcek, boy: [w, h, d], kutu };
      this.liste.push(n);
      if (!tipler.has(tip)) tipler.set(tip, []);
      tipler.get(tip).push(n);
    });
    // çizim: tip ve parça başına tek InstancedMesh (az çizim çağrısı, durağan)
    for (const [tip, l] of tipler) {
      for (const [geo, m] of sablon(tip).parca) {
        const im = new THREE.InstancedMesh(geo, m, l.length);
        l.forEach((n, i) => { _q.setFromAxisAngle(_y, n.yaw); _m.compose(_p.set(...n.poz), _q, _s.setScalar(n.olcek)); im.setMatrixAt(i, _m); });
        im.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        im.castShadow = true; im.receiveShadow = true;
        im.computeBoundingSphere();
        this.sahne.add(im); this.cizim.push(im);
      }
    }
  }
  temizle() {
    for (const n of this.liste) D.kutuSil(n.kutu);
    for (const im of this.cizim) { this.sahne.remove(im); im.dispose(); }
    this.liste = []; this.cizim = [];
  }
  bul(id) { return this.liste[id] && this.liste[id].id === id ? this.liste[id] : this.liste.find(n => n.id === id) || null; }
  // bakılan eşya (göz → ileri), en fazla `menzil` metre
  bakilan(o, d, menzil = 4.5) {
    const h = D.isinHarita(o, d, menzil);
    return h?.kutu?.tur === 'nesne' ? this.bul(h.kutu.nesne) : null;
  }
}
