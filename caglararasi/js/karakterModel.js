// Çağlar Arası · Hazır karakter modelleri ve otomatik iskelet
// Gelen modellerin iskeleti yok. Yükleme sırasında boy oranlarından ve köşe dağılımından eklemler bulunur,
// her köşe en yakın kemik parçalarına yumuşak ağırlıklarla bağlanır (deri), hareketler kodla verilir.
// Karakter yüzü -Z, ayak hizası y = 0.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { pisir } from './modeller.js';

export const KARAKTERLER = [
  { id: 'k_kahraman', ad: 'Kaptan', don: [['y', 180]] },
  { id: 'k_kovboy', ad: 'Kovboy', don: [['y', 180]], kolAci: { 1: 33, '-1': 33 } },
  { id: 'k_sovalye', ad: 'Şövalye', don: [['y', 90]] },
  { id: 'k_savasci', ad: 'Kızıl Savaşçı', don: [['y', 180]] },
  { id: 'k_android', ad: 'Android', don: [['y', 180]] },
  { id: 'k_gezgin', ad: 'Avcı', don: [['y', 90]], eklem: {
    sagKol: [0.15, 1.45, -0.05], sagDirsek: [0.185, 1.17, -0.09], sagEl: [0.2, 0.97, -0.16], sagElUc: [0.2, 0.86, -0.19],
    solKol: [-0.15, 1.45, -0.05], solDirsek: [-0.185, 1.17, -0.09], solEl: [-0.2, 0.97, -0.16], solElUc: [-0.2, 0.86, -0.19] } },
];
export const KARAKTER = Object.fromEntries(KARAKTERLER.map(k => [k.id, k]));
export const BOY = 1.82;

const SABLON = new Map();
const EKSEN = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

// Kemikler: ad, ebeveyn, (ağırlık için) parça ucu
const KEMIK = ['kalca', 'bel', 'gogus', 'boyun', 'kafa',
  'sagKol', 'sagDirsek', 'sagEl', 'solKol', 'solDirsek', 'solEl',
  'sagUyluk', 'sagBaldir', 'sagAyak', 'solUyluk', 'solBaldir', 'solAyak'];
const EBEVEYN = { bel: 'kalca', gogus: 'bel', boyun: 'gogus', kafa: 'boyun',
  sagKol: 'gogus', sagDirsek: 'sagKol', sagEl: 'sagDirsek', solKol: 'gogus', solDirsek: 'solKol', solEl: 'solDirsek',
  sagUyluk: 'kalca', sagBaldir: 'sagUyluk', sagAyak: 'sagBaldir', solUyluk: 'kalca', solBaldir: 'solUyluk', solAyak: 'solBaldir' };
const KI = Object.fromEntries(KEMIK.map((k, i) => [k, i]));

function donusQ(adimlar) {
  const q = new THREE.Quaternion(), t = new THREE.Quaternion();
  for (const [e, d] of adimlar || []) { t.setFromAxisAngle(EKSEN[e], d * Math.PI / 180); q.premultiply(t); }
  return q;
}

// ---------- eklem tahmini ----------
function eklemBul(P, H, ayar) {
  const n = P.length / 3;
  const ort = (f) => { let sx = 0, sy = 0, sz = 0, c = 0; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (f(x, y, z)) { sx += x; sy += y; sz += z; c++; } } return c ? new THREE.Vector3(sx / c, sy / c, sz / c) : null; };
  const govdeZ = (y0) => (ort((x, y) => Math.abs(y - y0) < 0.02 * H && Math.abs(x) < 0.12)?.z) ?? 0;
  const E = {};
  const pelvisY = 0.53 * H;
  E.kalca = new THREE.Vector3(0, pelvisY, govdeZ(pelvisY));
  E.bel = new THREE.Vector3(0, 0.61 * H, govdeZ(0.61 * H));
  E.gogus = new THREE.Vector3(0, 0.70 * H, govdeZ(0.70 * H));
  E.boyun = new THREE.Vector3(0, 0.835 * H, govdeZ(0.835 * H));
  E.kafa = new THREE.Vector3(0, 0.875 * H, govdeZ(0.9 * H));
  E.kafaUc = new THREE.Vector3(0, H, E.kafa.z);
  // kol yönü: omuzdan çıkan ışınlar içinde en çok köşe toplayan açı (A ya da T duruşu)
  const kolAci = (s) => {
    const omuz = new THREE.Vector3(0.1 * H * s, 0.81 * H, 0);
    let enIyi = -1, enIyiA = 45;
    for (let ac = 10; ac <= 86; ac += 2) {
      const dx = s * Math.cos(ac * Math.PI / 180), dy = -Math.sin(ac * Math.PI / 180);
      let say = 0;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1];
        if (x * s < 0.2) continue;
        const rx = x - omuz.x, ry = y - omuz.y, t = rx * dx + ry * dy;
        if (t < 0.22 || t > 0.62) continue;
        if (Math.abs(rx * dy - ry * dx) < 0.045) say += t;
      }
      if (say > enIyi) { enIyi = say; enIyiA = ac; }
    }
    return { aci: enIyiA, puan: enIyi };
  };
  const acilar = { 1: kolAci(1), '-1': kolAci(-1) };
  // elle verilmiş açı (bulunamayan duruşlar için)
  if (ayar?.kolAci) for (const s of [1, -1]) if (ayar.kolAci[s] != null) acilar[s].aci = ayar.kolAci[s];
  for (const [s, on] of [[1, 'sag'], [-1, 'sol']]) {
    // bacaklar: yükseklik dilimlerinde o yandaki köşelerin ortası
    const dilim = (y0, gen = 0.25) => ort((x, y) => Math.abs(y - y0) < 0.025 * H && x * s > 0.01 && x * s < gen);
    const kalcaE = dilim(0.49 * H, 0.2) || new THREE.Vector3(0.1 * s, 0.49 * H, 0);
    const diz = dilim(0.285 * H) || new THREE.Vector3(0.1 * s, 0.285 * H, 0);
    const bilek = dilim(0.05 * H) || new THREE.Vector3(0.1 * s, 0.05 * H, 0);
    kalcaE.x = s * Math.max(0.07, Math.min(0.13, Math.abs(kalcaE.x))); kalcaE.y = 0.49 * H;
    diz.y = 0.285 * H; bilek.y = 0.05 * H;
    E[on + 'Uyluk'] = kalcaE; E[on + 'Baldir'] = diz; E[on + 'Ayak'] = bilek;
    E[on + 'AyakUc'] = new THREE.Vector3(bilek.x, 0.01, bilek.z - 0.16);
    const omuz = new THREE.Vector3(0.1 * H * s, 0.81 * H, govdeZ(0.8 * H));
    const ac = acilar[s].aci;
    const dx = s * Math.cos(ac * Math.PI / 180), dy = -Math.sin(ac * Math.PI / 180);
    let tUc = 0.55;
    const zDilim = [[0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (y < 0.3 * H) continue;
      const rx = x - omuz.x, ry = y - omuz.y, t = rx * dx + ry * dy, dik = Math.abs(rx * dy - ry * dx);
      if (t > 0.1 && dik < 0.07 && x * s > 0.16 && t > tUc) tUc = t;
      if (t > 0.1 && dik < 0.05) { const j = t < 0.3 ? 0 : t < 0.5 ? 1 : 2; zDilim[j][0] += z; zDilim[j][1]++; }
    }
    tUc = Math.min(tUc, 0.85);
    const zOrt = (j, v) => zDilim[j][1] ? zDilim[j][0] / zDilim[j][1] : v;
    const nokta = (t, z) => new THREE.Vector3(omuz.x + dx * t, omuz.y + dy * t, z);
    E[on + 'Kol'] = omuz;
    E[on + 'Dirsek'] = nokta(tUc * 0.42, zOrt(0, omuz.z) * 0.5 + zOrt(1, omuz.z) * 0.5);
    E[on + 'El'] = nokta(tUc * 0.78, zOrt(2, omuz.z));
    E[on + 'ElUc'] = nokta(tUc, zOrt(2, omuz.z));
  }
  return E;
}

// Parça (kemik) uçları: ağırlık için her kemiğin başı ve sonu
function parcalar(E) {
  return {
    kalca: [E.kalca, E.bel], bel: [E.bel, E.gogus], gogus: [E.gogus, E.boyun], boyun: [E.boyun, E.kafa], kafa: [E.kafa, E.kafaUc],
    sagKol: [E.sagKol, E.sagDirsek], sagDirsek: [E.sagDirsek, E.sagEl], sagEl: [E.sagEl, E.sagElUc],
    solKol: [E.solKol, E.solDirsek], solDirsek: [E.solDirsek, E.solEl], solEl: [E.solEl, E.solElUc],
    sagUyluk: [E.sagUyluk, E.sagBaldir], sagBaldir: [E.sagBaldir, E.sagAyak], sagAyak: [E.sagAyak, E.sagAyakUc],
    solUyluk: [E.solUyluk, E.solBaldir], solBaldir: [E.solBaldir, E.solAyak], solAyak: [E.solAyak, E.solAyakUc],
  };
}

function parcaUzaklik(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const apx = p.x - a.x, apy = p.y - a.y, apz = p.z - a.z;
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz || 1)));
  const dx = apx - abx * t, dy = apy - aby * t, dz = apz - abz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// Her köşe için 4 kemik ağırlığı.
// Ağırlık, yüzey üzerinden ölçülen uzaklıkla verilir (Dijkstra): kemiğe çok yakın köşeler tohum olur, etki yüzey boyunca yayılır.
// Böylece ele yakın ama palto eteğine ait köşeler kola bağlanmaz (aradaki yol yüzey üzerinden uzundur).
const CEKIRDEK = { kalca: 0.17, bel: 0.17, gogus: 0.18, boyun: 0.09, kafa: 0.14, Kol: 0.1, Dirsek: 0.088, El: 0.055, Uyluk: 0.11, Baldir: 0.09, Ayak: 0.08 };
const cekirdek = (ad) => CEKIRDEK[ad] ?? CEKIRDEK[ad.replace(/^(sag|sol)/, '')];

class Yigin {
  constructor() { this.d = []; this.v = []; }
  get bos() { return this.d.length === 0; }
  ekle(v, d) {
    const D = this.d, V = this.v; let i = D.length; D.push(d); V.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (D[p] <= D[i]) break; [D[p], D[i]] = [D[i], D[p]]; [V[p], V[i]] = [V[i], V[p]]; i = p; }
  }
  al() {
    const D = this.d, V = this.v, v = V[0], d = D[0], sd = D.pop(), sv = V.pop();
    if (D.length) {
      D[0] = sd; V[0] = sv; let i = 0;
      for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < D.length && D[l] < D[m]) m = l; if (r < D.length && D[r] < D[m]) m = r; if (m === i) break; [D[m], D[i]] = [D[i], D[m]]; [V[m], V[i]] = [V[i], V[m]]; i = m; }
    }
    this.sonD = d; return v;
  }
}

function deriAgirlik(geo, E, H) {
  const pos = geo.attributes.position, n = pos.count;
  const PR = parcalar(E), pelvisY = E.kalca.y;
  // aynı konumdaki köşeleri birleştir (doku dikişleri grafiği koparmasın)
  const anahtar = new Map(), cid = new Int32Array(n), cp = [], cn = [];
  const nor = geo.attributes.normal;
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos.getX(i) * 2000) + ',' + Math.round(pos.getY(i) * 2000) + ',' + Math.round(pos.getZ(i) * 2000);
    let c = anahtar.get(k);
    if (c === undefined) { c = cp.length / 3; anahtar.set(k, c); cp.push(pos.getX(i), pos.getY(i), pos.getZ(i)); cn.push(nor ? nor.getX(i) : 0, nor ? nor.getY(i) : 0, nor ? nor.getZ(i) : 0); }
    cid[i] = c;
  }
  // kol köşeleri bilek/parmak ucunun biraz altına kadar (A duruşunda ellerin yanındaki etek kola bağlanmasın)
  const kolAlt = { 1: Math.min(E.sagEl.y, E.sagElUc.y) - 0.16, '-1': Math.min(E.solEl.y, E.solElUc.y) - 0.16 };
  const m = cp.length / 3;
  const komsu = Array.from({ length: m }, () => []);
  const ix = geo.index ? geo.index.array : null, ucgen = ix ? ix.length : n;
  const bag = (a, b) => { if (a === b) return; const L = Math.hypot(cp[a * 3] - cp[b * 3], cp[a * 3 + 1] - cp[b * 3 + 1], cp[a * 3 + 2] - cp[b * 3 + 2]); komsu[a].push(b, L); komsu[b].push(a, L); };
  for (let t = 0; t < ucgen; t += 3) {
    const a = cid[ix ? ix[t] : t], b = cid[ix ? ix[t + 1] : t + 1], c = cid[ix ? ix[t + 2] : t + 2];
    bag(a, b); bag(b, c); bag(c, a);
  }
  const p = new THREE.Vector3();
  const izinli = (ad, x, y) => {
    const yan = ad.startsWith('sag') ? 1 : ad.startsWith('sol') ? -1 : 0;
    if (yan && x * yan < -0.025) return false;
    const bacak = ad.includes('Uyluk') || ad.includes('Baldir') || ad.includes('Ayak');
    const kol = ad.includes('Kol') || ad.includes('Dirsek') || ad.endsWith('El');
    if (bacak && y > pelvisY + 0.04) return false;
    if (kol && (Math.abs(x) < 0.075 || y < 0.36 * H || y < kolAlt[yan])) return false;
    if ((ad === 'kafa' || ad === 'boyun') && y < 0.79 * H) return false;
    return true;
  };
  const G = KEMIK.map(() => null);
  for (let k = 0; k < KEMIK.length; k++) {
    const ad = KEMIK[k], r = cekirdek(ad), a = PR[ad][0], b = PR[ad][1];
    const kolMu = ad.includes('Kol') || ad.includes('Dirsek') || ad.endsWith('El');
    const sinir = kolMu ? r + 0.4 : Infinity;
    const dist = new Float64Array(m).fill(Infinity), yig = new Yigin();
    const ab = new THREE.Vector3().subVectors(b, a), ab2 = ab.lengthSq() || 1, q = new THREE.Vector3();
    for (let c = 0; c < m; c++) {
      const x = cp[c * 3], y = cp[c * 3 + 1];
      if (!izinli(ad, x, y)) continue;
      p.set(x, y, cp[c * 3 + 2]);
      const t = Math.max(0, Math.min(1, q.subVectors(p, a).dot(ab) / ab2));
      q.copy(a).addScaledVector(ab, t); q.subVectors(p, q);
      const u = q.length();
      if (u >= r) continue;
      // yüzey kemiğe dönük değilse (ör. elin yanındaki palto) tohum olmasın
      if (u > Math.max(0.015, r * 0.5) && (q.x * cn[c * 3] + q.y * cn[c * 3 + 1] + q.z * cn[c * 3 + 2]) / u < 0.2) continue;
      dist[c] = u; yig.ekle(c, u);
    }
    let say = 0;
    while (!yig.bos) {
      const c = yig.al(), d = yig.sonD;
      if (++say > m * 40) { console.warn('dijkstra taştı', ad, m, d, dist[c], yig.d.length); break; }
      if (d > dist[c]) continue;
      const K = komsu[c];
      for (let j = 0; j < K.length; j += 2) {
        const e = K[j];
        const nd = d + K[j + 1];
        if (nd < dist[e] && nd < sinir && izinli(ad, cp[e * 3], cp[e * 3 + 1])) { dist[e] = nd; yig.ekle(e, nd); }
      }
    }
    G[k] = dist;
  }
  const IX = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  const sigma = 0.035, d = new Float32Array(KEMIK.length);
  for (let c = 0, i; c < m; c++) void c;
  const sonuc = new Map();
  for (let i = 0; i < n; i++) {
    const c = cid[i];
    let r = sonuc.get(c);
    if (!r) {
      let dmin = Infinity;
      for (let k = 0; k < KEMIK.length; k++) { d[k] = G[k][c]; if (d[k] < dmin) dmin = d[k]; }
      if (!isFinite(dmin)) {
        // hiçbir tohum ulaşamadı (kopuk giysi parçası): kol dışındaki en yakın kemik
        p.set(cp[c * 3], cp[c * 3 + 1], cp[c * 3 + 2]);
        for (let k = 0; k < KEMIK.length; k++) {
          const ad = KEMIK[k];
          const kol = ad.includes('Kol') || ad.includes('Dirsek') || ad.endsWith('El');
          d[k] = (kol && Math.abs(p.x) < 0.27) || !izinli(ad, p.x, p.y) ? Infinity : parcaUzaklik(p, PR[ad][0], PR[ad][1]);
          if (d[k] < dmin) dmin = d[k];
        }
      }
      const sec = [];
      for (let k = 0; k < KEMIK.length; k++) if (d[k] < dmin + 0.12) sec.push(k);
      sec.sort((a, b) => d[a] - d[b]);
      let top = 0; const ws = [];
      for (let j = 0; j < Math.min(4, sec.length); j++) { const v = Math.exp(-(((d[sec[j]] - dmin) / sigma) ** 2)); ws.push(v); top += v; }
      r = { ix: sec.slice(0, 4), w: ws.map(v => v / top) };
      sonuc.set(c, r);
    }
    for (let j = 0; j < 4; j++) { IX[i * 4 + j] = r.ix[j] ?? 0; W[i * 4 + j] = r.w[j] ?? 0; }
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(IX, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
}

// Dokudan renk paleti (parçalanma efekti için)
function paletCikar(grup) {
  const renkler = [];
  const cv = document.createElement('canvas'); cv.width = cv.height = 48;
  const g = cv.getContext('2d', { willReadFrequently: true });
  for (const m of grup.children) {
    const img = m.material?.map?.image;
    let veri = null;
    if (img) { try { g.clearRect(0, 0, 48, 48); g.drawImage(img, 0, 0, 48, 48); veri = g.getImageData(0, 0, 48, 48).data; } catch (e) { veri = null; } }
    const uv = m.geometry.attributes.uv, say = m.geometry.attributes.position.count;
    for (let k = 0; k < 14; k++) {
      const i = (Math.random() * say) | 0;
      if (veri && uv) {
        let u = uv.getX(i) % 1, v = uv.getY(i) % 1; if (u < 0) u += 1; if (v < 0) v += 1;
        const px = Math.min(47, (u * 48) | 0), py = Math.min(47, (v * 48) | 0), o = (py * 48 + px) * 4;
        const c = new THREE.Color().setRGB(veri[o] / 255, veri[o + 1] / 255, veri[o + 2] / 255, THREE.SRGBColorSpace);
        if (m.material.color) c.multiply(m.material.color);
        renkler.push('#' + c.getHexString());
      } else if (m.material?.color) renkler.push('#' + m.material.color.getHexString());
    }
  }
  return renkler.length ? renkler : ['#666666'];
}

export function karakterPisir(id, sahne) {
  const A = KARAKTER[id];
  const { grup } = pisir(sahne);
  const q = donusQ(A.don);
  const m4 = new THREE.Matrix4().makeRotationFromQuaternion(q);
  grup.traverse(o => { if (o.isMesh) o.geometry.applyMatrix4(m4); });
  const b = new THREE.Box3(); grup.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } });
  const s = BOY / (b.max.y - b.min.y);
  const c = b.getCenter(new THREE.Vector3());
  const m2 = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
  grup.traverse(o => { if (o.isMesh) o.geometry.applyMatrix4(m2); });
  // tüm köşeler
  let toplam = 0; for (const m of grup.children) toplam += m.geometry.attributes.position.count;
  const P = new Float32Array(toplam * 3); let o = 0;
  for (const m of grup.children) { P.set(m.geometry.attributes.position.array, o); o += m.geometry.attributes.position.array.length; }
  const E = eklemBul(P, BOY, A);
  if (A.eklem) for (const [k, v] of Object.entries(A.eklem)) E[k] = new THREE.Vector3(...v);
  for (const m of grup.children) {
    deriAgirlik(m.geometry, E, BOY);
    const mat = m.material;
    if (mat && mat.isMeshStandardMaterial) { mat.envMapIntensity = 0.9; mat.side = THREE.FrontSide; }
  }
  const sablon = { grup, E, palet: paletCikar(grup) };
  SABLON.set(id, sablon);
  return sablon;
}

export const karakterVar = (id) => SABLON.has(id);
export const karakterPaleti = (id) => SABLON.get(id)?.palet || null;

export async function karakterleriYukle(ilerleme, taban = 'modeller/') {
  const y = new GLTFLoader();
  let biten = 0;
  await Promise.all(KARAKTERLER.map(async k => {
    try { const g = await y.loadAsync(taban + k.id + '.glb'); karakterPisir(k.id, g.scene); }
    catch (e) { console.warn('karakter yüklenemedi', k.id, e); }
    biten++; ilerleme?.(biten, KARAKTERLER.length);
  }));
}

// ---------- örnek (sahnedeki tek karakter) ----------
export function karakterOrnegi(id) {
  const S = SABLON.get(id);
  if (!S) return null;
  const E = S.E;
  const kemikler = {};
  for (const ad of KEMIK) {
    const b = new THREE.Bone(); b.name = ad;
    const ebe = EBEVEYN[ad];
    const konum = E[ad].clone();
    if (ebe) konum.sub(E[ebe]);
    b.position.copy(konum);
    kemikler[ad] = b;
  }
  for (const ad of KEMIK) { const ebe = EBEVEYN[ad]; if (ebe) kemikler[ebe].add(kemikler[ad]); }
  const kok = new THREE.Group();
  const govde = new THREE.Group(); kok.add(govde);
  govde.add(kemikler.kalca);
  govde.updateMatrixWorld(true);
  const iskelet = new THREE.Skeleton(KEMIK.map(a => kemikler[a]));
  const agilar = [];
  for (const m of S.grup.children) {
    const sm = new THREE.SkinnedMesh(m.geometry, m.material);
    sm.castShadow = true; sm.receiveShadow = false; sm.frustumCulled = false;
    sm.userData.paylasimli = true;
    govde.add(sm);
    sm.bind(iskelet, new THREE.Matrix4());
    agilar.push(sm);
  }
  // kemik uzunlukları (IK)
  const uzun = (a, b) => kemikler[b].position.length();
  const L = { sagUst: uzun('sagKol', 'sagDirsek'), sagAlt: uzun('sagDirsek', 'sagEl'), solUst: uzun('solKol', 'solDirsek'), solAlt: uzun('solDirsek', 'solEl') };
  const dinlenme = {}; for (const ad of KEMIK) dinlenme[ad] = kemikler[ad].position.clone();
  return { kok, govde, kemikler, iskelet, agilar, L, dinlenme, E, palet: S.palet };
}

// Kemiği, çocuğunun (dinlenme konumu) dünya hedefine bakacak şekilde döndürür (dinlenme dönüşü birim)
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();
export function kemikBak(kemik, cocukKonum, hedefDunya) {
  kemik.parent.updateMatrixWorld(true);
  _v2.copy(hedefDunya); kemik.parent.worldToLocal(_v2); _v2.sub(kemik.position).normalize();
  _v1.copy(cocukKonum).normalize();
  kemik.quaternion.setFromUnitVectors(_v1, _v2);
  kemik.updateMatrixWorld(true);
}

// İki kemikli IK (omuz-dirsek-el)
const _S = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _E = new THREE.Vector3(), _T = new THREE.Vector3();
export function ikKol(omuz, dirsek, el, L1, L2, hedef, kutup) {
  omuz.updateMatrixWorld(true);
  omuz.getWorldPosition(_S);
  _d.subVectors(hedef, _S);
  let D = _d.length();
  const enAz = Math.abs(L1 - L2) + 0.01, enCok = L1 + L2 - 0.005;
  D = Math.max(enAz, Math.min(enCok, D));
  _d.normalize();
  _T.copy(_S).addScaledVector(_d, D);
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _p.subVectors(kutup, _S); _p.addScaledVector(_d, -_p.dot(_d));
  if (_p.lengthSq() < 1e-8) _p.set(0, -1, 0); _p.normalize();
  _E.copy(_S).addScaledVector(_d, a).addScaledVector(_p, h);
  kemikBak(omuz, dirsek.position, _E);
  kemikBak(dirsek, el.position, _T);
}

// Lobi için küçük portreler
const PORTRE = new Map();
export function portreleriUret(renderer) {
  const W = 160, Hh = 200;
  const hedef = new THREE.WebGLRenderTarget(W, Hh, { samples: 4 });
  const sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x6a7686, 2.6));
  const g = new THREE.DirectionalLight(0xfff2e0, 3.0); g.position.set(-1.2, 2.6, -2.8); sahne.add(g);
  const g2 = new THREE.DirectionalLight(0x9fc4ff, 1.6); g2.position.set(2.5, 1.5, 1.5); sahne.add(g2);
  const kam = new THREE.PerspectiveCamera(24, W / Hh, 0.1, 20);
  const piksel = new Uint8Array(W * Hh * 4);
  const onceki = renderer.getRenderTarget(), oncekiRenk = new THREE.Color(); renderer.getClearColor(oncekiRenk);
  const oncekiAlfa = renderer.getClearAlpha();
  for (const k of KARAKTERLER) {
    const o = karakterOrnegi(k.id); if (!o) continue;
    o.kok.rotation.y = -0.3; sahne.add(o.kok);
    // kollar biraz aşağı (A duruşu yumuşasın)
    kam.position.set(0, 1.15, -4.1); kam.lookAt(0, 1.0, 0);
    renderer.setRenderTarget(hedef); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(sahne, kam);
    renderer.readRenderTargetPixels(hedef, 0, 0, W, Hh, piksel);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, Hh);
    for (let y = 0; y < Hh; y++) im.data.set(piksel.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4);
    ctx.putImageData(im, 0, 0);
    PORTRE.set(k.id, cv.toDataURL('image/png'));
    sahne.remove(o.kok);
  }
  renderer.setRenderTarget(onceki); renderer.setClearColor(oncekiRenk, oncekiAlfa);
  hedef.dispose();
}
export const portre = (id) => PORTRE.get(id) || '';
