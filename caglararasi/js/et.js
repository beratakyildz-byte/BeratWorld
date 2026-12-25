// Çağlar Arası · Parçalanmada saçılan et ve kemik parçaları
//  - Büyük parçalar: derisi yüzülmüş el, ön kol, kafatası, omurga, kaburga, but (kemikli et), iç organ.
//  - Küçük parçalar: somun ekmeğine benzeyen, düzensiz, uzunca et yığınları (birkaç çeşit).
//  - Her parça renkleri köşelere işlenmiş TEK bir geometridir (InstancedMesh ile çizilir, ölüm başına ek çizim çağrısı yok).
//  - Geometriler gerçek boyutta (metre) ve merkezlenmiş kurulur; efekt tarafı yalnızca küçük bir ölçek oynaması uygular.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';

// renkler
const ET = ['#8e1410', '#a51b14', '#741010', '#b8261c', '#6a0c0b'];
const ET_ACIK = '#c8453a', PIHTI = '#3e0606', YAG = '#e0b39a', SINIR = '#d8a08a', KEMIK = '#ece3cc', KEMIK_K = '#cdbf9c', ORGAN = '#5e0d1a', BAGIRSAK = '#c97a7a';

const _c = new THREE.Color(), _c2 = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// konuma bağlı tutarlı gürültü (aynı köşenin kopyaları aynı yere gider: yüzeyde yırtık olmaz)
function hash(x, y, z, t = 0) {
  let h = Math.imul((x * 1000) | 0, 73856093) ^ Math.imul((y * 1000) | 0, 19349663) ^ Math.imul((z * 1000) | 0, 83492791) ^ Math.imul(t + 1, 2654435761);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const gurultu = (x, y, z, t) => {
  // iki ölçekli, yumuşak değer gürültüsü
  const f = (s) => { const X = Math.floor(x * s), Y = Math.floor(y * s), Z = Math.floor(z * s); const fx = x * s - X, fy = y * s - Y, fz = z * s - Z;
    const l = (a, b, k) => a + (b - a) * (k * k * (3 - 2 * k));
    const h = (i, j, k) => hash(X + i, Y + j, Z + k, t);
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz); };
  return f(1) * 0.65 + f(2.3) * 0.35;
};

// bir alt parçayı (geometri + renk işlevi + dönüşüm) düz, renkli parçaya çevir
function parca(geo, renk, poz = [0, 0, 0], don = [0, 0, 0], olc = [1, 1, 1], bozul = 0, tohum = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  // yüzey bozma: et düz değil, girintili çıkıntılı
  if (bozul > 0) {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = gurultu(x * 9, y * 9, z * 9, tohum) - 0.5;
      const L = Math.hypot(x, y, z) || 1;
      p.setXYZ(i, x + (x / L) * n * bozul, y + (y / L) * n * bozul * 0.8, z + (z / L) * n * bozul);
    }
  }
  _m.compose(_v.set(...poz), _q.setFromEuler(_e.set(...don)), _s.set(...olc));
  g.applyMatrix4(_m);
  const renkler = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (typeof renk === 'function') renk(_c, x, y, z); else _c.set(renk);
    renkler[i * 3] = _c.r; renkler[i * 3 + 1] = _c.g; renkler[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
  return g;
}

// çiğ kas: koyu-açık kırmızı damarlı, yer yer beyazımsı lif ve pıhtı
function kasRengi(tohum, yogunluk = 1) {
  return (c, x, y, z) => {
    const n = gurultu(x * 14, y * 14, z * 14, tohum);
    const lif = Math.abs(Math.sin((y * 60 + x * 18 + n * 6)));
    c.set(ET[(n * ET.length) | 0]);
    if (lif > 0.93 && yogunluk > 0.5) c.lerp(_c2.set(SINIR), 0.55);
    else if (n > 0.78) c.lerp(_c2.set(ET_ACIK), 0.5);
    else if (n < 0.16) c.lerp(_c2.set(PIHTI), 0.6);
  };
}
const kemikRengi = (tohum) => (c, x, y, z) => { const n = gurultu(x * 20, y * 20, z * 20, tohum); c.set(KEMIK).lerp(_c2.set(KEMIK_K), n * 0.8); if (n > 0.82) c.lerp(_c2.set(ET[1]), 0.65); };

// bütün parçayı simetrisiz yap: uzun eksen boyunca bük, hafif bur, bir yanı şişir, yüzeyi yumuşak gürültüyle oynat.
// Gürültü konuma bağlı olduğu için alt parçalar birbirinden kopmaz, birlikte eğilir.
function asimetrik(g, t, guc = 1) {
  g.computeBoundingBox();
  const b = g.boundingBox, mn = [b.min.x, b.min.y, b.min.z], boy = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  const ek = boy[0] >= boy[1] && boy[0] >= boy[2] ? 0 : boy[1] >= boy[2] ? 1 : 2;
  const e1 = (ek + 1) % 3, e2 = (ek + 2) % 3;
  const L = boy[ek], olc = Math.max(...boy);
  const h = (i) => hash(t, i, 7, 3) - 0.5;
  const bk1 = h(1) * 0.42 * guc, bk2 = h(2) * 0.42 * guc, bk3 = h(3) * 0.3 * guc;
  const bur = h(4) * 0.9 * guc, sis = h(5) * 0.5 * guc, yan = h(6) * 0.35 * guc;
  const p = g.attributes.position, v = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    const u = ((v[ek] - mn[ek]) / (L || 1)) * 2 - 1; // -1..1 uzun eksende
    // bir uç kalın, öbür uç ince; bir yan daha şişkin
    const kal = 1 + sis * u + yan * Math.sign(v[e1] - (mn[e1] + boy[e1] / 2)) * (1 - u * u);
    const c1 = mn[e1] + boy[e1] / 2, c2 = mn[e2] + boy[e2] / 2;
    let a = (v[e1] - c1) * kal, c = (v[e2] - c2) * kal;
    // burulma
    const ab = bur * u * 0.5, ca = Math.cos(ab), sa = Math.sin(ab);
    [a, c] = [a * ca - c * sa, a * sa + c * ca];
    // bükülme (simetrik olmayan: kare + küp terimi)
    a += L * (bk1 * (u * u - 0.33) + bk3 * u * u * u * 0.5);
    c += L * bk2 * (u * u - 0.33);
    v[e1] = c1 + a; v[e2] = c2 + c;
    // yumuşak yüzey gürültüsü, üç eksende ayrı
    const x = v[0] / olc * 3, y = v[1] / olc * 3, z = v[2] / olc * 3;
    v[0] += (gurultu(x, y, z, t + 11) - 0.5) * olc * 0.09 * guc;
    v[1] += (gurultu(x, y, z, t + 23) - 0.5) * olc * 0.09 * guc;
    v[2] += (gurultu(x, y, z, t + 37) - 0.5) * olc * 0.09 * guc;
    p.setXYZ(i, v[0], v[1], v[2]);
  }
}

function birlestir(parcalar, t = 1, guc = 1) {
  const g = mergeGeometries(parcalar, false);
  asimetrik(g, t, guc);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const m = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-m.x, -m.y, -m.z);
  g.computeBoundingBox();
  const b = g.boundingBox; g.userData.boyut = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  for (const p of parcalar) p.dispose();
  return g;
}

// ---------- büyük parçalar ----------
function el(t) {
  // derisi yüzülmüş el: kırmızı avuç, parmaklar, üstte açık renk tendonlar, bilekte kemik uçları
  const L = [];
  const kas = kasRengi(t);
  L.push(parca(new THREE.BoxGeometry(0.095, 0.03, 0.1, 3, 1, 3), kas, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.012, t));
  const parmak = [[-0.034, 0.085, 0.07], [-0.011, 0.095, 0.03], [0.012, 0.09, -0.02], [0.034, 0.075, -0.05]];
  parmak.forEach(([x, uz, bk], i) => {
    let z = 0.05, y = 0, a = 0;
    for (let s = 0; s < 3; s++) {
      const l = uz / 3;
      a += 0.25 + bk + (s * 0.12);
      const cz = z + Math.cos(a) * l / 2, cy = y - Math.sin(a) * l / 2;
      L.push(parca(new THREE.BoxGeometry(0.019 - s * 0.002, 0.018 - s * 0.002, l * 1.05), kasRengi(t + i * 7 + s), [x, cy, cz], [a, 0, 0]));
      // parmağın sırtında tendon
      L.push(parca(new THREE.BoxGeometry(0.005, 0.004, l * 0.9), SINIR, [x, cy + Math.cos(a) * 0.009, cz + Math.sin(a) * 0.009], [a, 0, 0]));
      z += Math.cos(a) * l; y -= Math.sin(a) * l;
    }
  });
  // başparmak
  L.push(parca(new THREE.BoxGeometry(0.02, 0.019, 0.055), kas, [-0.06, -0.004, 0.01], [0.2, -0.7, 0.3], [1, 1, 1], 0.004, t + 3));
  L.push(parca(new THREE.BoxGeometry(0.017, 0.016, 0.035), kas, [-0.082, -0.01, 0.048], [0.4, -0.3, 0.3]));
  // el sırtı tendonları
  for (let i = 0; i < 4; i++) L.push(parca(new THREE.BoxGeometry(0.005, 0.005, 0.1), SINIR, [-0.033 + i * 0.022, 0.017, 0.0], [0, (i - 1.5) * 0.06, 0]));
  // bilek: iki kemik ucu ve kopuk kas
  L.push(parca(new THREE.CylinderGeometry(0.03, 0.036, 0.04, 8), kas, [0, 0, -0.068], [Math.PI / 2, 0, 0], [1.2, 1, 0.55], 0.008, t + 5));
  L.push(parca(new THREE.CylinderGeometry(0.009, 0.011, 0.05, 6), kemikRengi(t), [-0.014, 0, -0.1], [Math.PI / 2, 0, 0]));
  L.push(parca(new THREE.CylinderGeometry(0.008, 0.01, 0.042, 6), kemikRengi(t + 1), [0.016, 0.002, -0.096], [Math.PI / 2, 0, 0]));
  L.push(parca(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 8), PIHTI, [0, 0, -0.088], [Math.PI / 2, 0, 0], [1.2, 1, 0.55]));
  return birlestir(L, t, 0.8);
}

function onKol(t, pazi = false) {
  // ön kol / üst kol: uçlara doğru incelen kas, lif çizgileri, iki uçta kemik ve yağ halkası
  const L = [];
  const uz = pazi ? 0.32 : 0.3, r1 = pazi ? 0.06 : 0.048, r2 = pazi ? 0.05 : 0.036;
  const g = new THREE.CylinderGeometry(r2, r1, uz, 10, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // kas şişkinliği
    const y = p.getY(i) / uz + 0.5, sis = 1 + Math.sin(y * Math.PI) * (pazi ? 0.28 : 0.16);
    p.setX(i, p.getX(i) * sis); p.setZ(i, p.getZ(i) * sis * 0.9);
  }
  L.push(parca(g, kasRengi(t), [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.03, t));
  // uzun tendon / sinir şeritleri
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + t; L.push(parca(new THREE.BoxGeometry(0.006, uz * 0.8, 0.005), SINIR, [Math.cos(a) * r1 * 1.08, 0, Math.sin(a) * r1 * 1.0], [0, -a, 0.05])); }
  // kopuk uçlar: yağ halkası, pıhtı, dışarı çıkan kemik
  for (const s of [-1, 1]) {
    const r = s < 0 ? r1 : r2;
    const egim = [(hash(t, s, 1) - 0.5) * 0.7, 0, (hash(t, s, 2) - 0.5) * 0.7];
    L.push(parca(new THREE.CylinderGeometry(r * 1.02, r * 0.9, 0.014, 9), YAG, [0, s * uz / 2, 0], egim, [1, 1, 0.8 + hash(t, s, 3) * 0.3], 0.01, t + s));
    L.push(parca(new THREE.CylinderGeometry(r * 0.82, r * 0.7, 0.016, 9), PIHTI, [0, s * (uz / 2 + 0.002), 0], egim, [1, 1, 0.85], 0.012, t + s + 1));
    L.push(parca(new THREE.CylinderGeometry(r * 0.3, r * 0.34, 0.07, 7), kemikRengi(t + s), [r * 0.15, s * (uz / 2 + 0.03), 0], [0, 0, s * 0.08]));
    // kemik ucu: eklem topuzu ya da kırık sivri uç
    if (s > 0) L.push(parca(new THREE.SphereGeometry(r * 0.42, 7, 5), kemikRengi(t + 9), [r * 0.2, uz / 2 + 0.065, 0]));
    else L.push(parca(new THREE.ConeGeometry(r * 0.3, 0.04, 6), kemikRengi(t + 4), [r * 0.12, -uz / 2 - 0.078, 0], [Math.PI, 0, 0.2]));
  }
  return birlestir(L, t, 1.1);
}

function kafatasi(t) {
  const L = [];
  const kas = kasRengi(t, 0.3);
  // kafatası: kemik, yer yer üstünde kalmış kırmızı et
  const kafa = (c, x, y, z) => { const n = gurultu(x * 16 + 3, y * 16, z * 16, t); if (n > 0.52 - (y < -0.01 ? 0.15 : 0)) kas(c, x, y, z); else kemikRengi(t)(c, x, y, z); };
  L.push(parca(new THREE.IcosahedronGeometry(0.09, 2), kafa, [0, 0.02, -0.01], [0, 0, 0], [0.92, 0.95, 1.12], 0.008, t));
  // yüz: elmacık, üst çene
  L.push(parca(new THREE.BoxGeometry(0.11, 0.05, 0.06, 2, 2, 2), kafa, [0, -0.045, 0.06], [0.15, 0, 0], [1, 1, 1], 0.006, t + 2));
  // göz çukurları ve burun boşluğu
  for (const s of [-1, 1]) L.push(parca(new THREE.SphereGeometry(0.021, 7, 5), PIHTI, [s * 0.03, -0.008, 0.085], [0, 0, 0], [1, 0.85, 0.6]));
  L.push(parca(new THREE.ConeGeometry(0.012, 0.026, 3), PIHTI, [0, -0.04, 0.093], [0, 0, Math.PI]));
  // dişler
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.17; L.push(parca(new THREE.BoxGeometry(0.009, 0.014, 0.008), '#f3eee0', [Math.sin(a) * 0.045, -0.077, 0.066 + Math.cos(a) * 0.018 - 0.018], [0, a, 0])); }
  // boyun kopuğu: omurun ilk halkası ve et
  L.push(parca(new THREE.CylinderGeometry(0.032, 0.04, 0.035, 8), kas, [0, -0.09, -0.03], [0.3, 0, 0], [1, 1, 1], 0.01, t + 6));
  L.push(parca(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6), kemikRengi(t), [0, -0.115, -0.038], [0.3, 0, 0]));
  return birlestir(L, t, 0.6);
}

function omurga(t) {
  // hafif S kıvrımlı omur dizisi: kemik gövdeler, kırmızı diskler, dikenler, yanlarında et şeritleri
  const L = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), y = (k - 0.5) * 0.36, z = Math.sin(k * Math.PI * 1.3) * 0.03, a = Math.cos(k * Math.PI * 1.3) * 0.25;
    const kr = kemikRengi(t + i);
    L.push(parca(new THREE.CylinderGeometry(0.024, 0.026, 0.034, 8), kr, [0, y, z], [a, 0, 0]));
    L.push(parca(new THREE.BoxGeometry(0.012, 0.018, 0.045), kr, [0, y - 0.006, z - 0.04], [a - 0.5, 0, 0]));
    L.push(parca(new THREE.BoxGeometry(0.075, 0.011, 0.012), kr, [0, y, z - 0.012], [a, 0, 0]));
    if (i < n - 1) L.push(parca(new THREE.CylinderGeometry(0.022, 0.022, 0.017, 8), (c, x, yy, zz) => kasRengi(t + i)(c, x, yy, zz), [0, y + 0.03, z + 0.004], [a, 0, 0], [1, 1, 1], 0.004, t + i));
  }
  // kopuk sırt kasları
  for (const s of [-1, 1]) L.push(parca(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 6, 5), kasRengi(t + 20 + s), [s * 0.032, 0, -0.03], [0.08, 0, s * 0.05], [1, 1, 0.8], 0.012, t + s));
  return birlestir(L, t, 0.9);
}

function kaburga(t) {
  // 4 kavisli kaburga, aralarında kas ve kopuk göğüs kemiği parçası
  const L = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.TorusGeometry(0.13 - i * 0.006, 0.0085, 5, 14, Math.PI * 0.62);
    L.push(parca(g, kemikRengi(t + i), [0, i * 0.042, 0], [Math.PI / 2 + 0.12, 0, 0.3]));
    if (i < 3) L.push(parca(new THREE.TorusGeometry(0.128 - i * 0.006, 0.013, 4, 12, Math.PI * 0.55), kasRengi(t + i), [0, i * 0.042 + 0.021, 0], [Math.PI / 2 + 0.12, 0, 0.36], [1, 1, 0.55], 0.006, t + i));
  }
  L.push(parca(new THREE.BoxGeometry(0.03, 0.16, 0.02, 1, 3, 1), kemikRengi(t + 7), [0.125, 0.06, 0.04], [0, 0, 0.05]));
  L.push(parca(new THREE.BoxGeometry(0.04, 0.17, 0.05, 2, 3, 2), kasRengi(t + 8), [-0.02, 0.06, -0.12], [0, 0.4, 0], [1, 1, 1], 0.012, t));
  return birlestir(L, t, 0.8);
}

function but(t) {
  // kalın et parçası, ortasından iki ucu dışarı çıkan uyluk kemiği ve yağ tabakası
  const L = [];
  const g = new THREE.CylinderGeometry(0.075, 0.085, 0.22, 12, 5);
  L.push(parca(g, (c, x, y, z) => { const r = Math.hypot(x, z); if (r > 0.081) { c.set(YAG).lerp(_c2.set(ET[0]), gurultu(x * 30, y * 30, z * 30, t) * 0.6); } else kasRengi(t)(c, x, y, z); }, [0, 0, 0], [0, 0, 0], [1, 1, 0.82], 0.045, t));
  for (const s of [-1, 1]) {
    L.push(parca(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 12), (c, x, y, z) => { const r = Math.hypot(x, z / 0.82); c.set(r > 0.06 ? YAG : r > 0.024 ? ET_ACIK : PIHTI); }, [0, s * 0.112, 0], [0, 0, 0], [1, 1, 0.82]));
    L.push(parca(new THREE.CylinderGeometry(0.019, 0.022, 0.08, 8), kemikRengi(t + s), [0.008, s * 0.15, 0]));
  }
  L.push(parca(new THREE.SphereGeometry(0.03, 8, 6), kemikRengi(t + 5), [0.01, 0.195, 0], [0, 0, 0], [1, 0.8, 1]));
  return birlestir(L, t, 1.1);
}

function organ(t) {
  // koyu, parlak, yuvarlak iç organ (kalp/karaciğer benzeri) ve kopuk damarlar
  const L = [];
  L.push(parca(new THREE.IcosahedronGeometry(0.07, 2), (c, x, y, z) => { const n = gurultu(x * 18, y * 18, z * 18, t); c.set(ORGAN).lerp(_c2.set(ET[3]), n * 0.55); if (n < 0.2) c.lerp(_c2.set(PIHTI), 0.5); }, [0, 0, 0], [0, 0, 0.3], [1.15, 0.85, 0.9], 0.035, t));
  for (let i = 0; i < 3; i++) {
    const a = i * 1.1 - 1.1;
    L.push(parca(new THREE.CylinderGeometry(0.012, 0.016, 0.06, 7), (c) => c.set(i === 1 ? '#7a3a4e' : '#8a1a22'), [Math.sin(a) * 0.03, 0.07, Math.cos(a) * 0.01], [0.2 * i - 0.2, 0, a * 0.4]));
    L.push(parca(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 7), PIHTI, [Math.sin(a) * 0.03 - Math.sin(a * 0.4) * 0.03, 0.1, Math.cos(a) * 0.01]));
  }
  return birlestir(L, t, 1.2);
}

function bagirsak(t) {
  // kıvrık pembe bağırsak parçası
  const L = [];
  const yol = [];
  for (let i = 0; i <= 18; i++) { const k = i / 18, a = k * Math.PI * 2.6; yol.push(new THREE.Vector3(Math.cos(a) * (0.05 + k * 0.035), Math.sin(k * 9) * 0.012, Math.sin(a) * (0.05 + k * 0.03))); }
  const egri = new THREE.CatmullRomCurve3(yol);
  L.push(parca(new THREE.TubeGeometry(egri, 40, 0.016, 6, false), (c, x, y, z) => { const n = gurultu(x * 30, y * 30, z * 30, t); c.set(BAGIRSAK).lerp(_c2.set(ET[1]), n * 0.6); }, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.006, t));
  return birlestir(L, t, 0.9);
}

// ---------- küçük et yığınları ----------
function etYigini(t) {
  // somun ekmeği gibi: uzunca, yuvarlak hatlı, düzensiz; damarlı kırmızı tonlar, bir yüzü yağlı/açık
  const L = [];
  const g = new THREE.IcosahedronGeometry(0.05, 1);
  const uz = 1.7 + (t % 3) * 0.35;
  L.push(parca(g, (c, x, y, z) => { kasRengi(t, 0.8)(c, x, y, z); if (y < -0.025 && gurultu(x * 40, 0, z * 40, t) > 0.5) c.lerp(_c2.set(YAG), 0.5); }, [0, 0, 0], [0, 0, 0], [uz, 0.78, 0.95], 0.03, t));
  if (t % 2) L.push(parca(new THREE.IcosahedronGeometry(0.03, 0), kasRengi(t + 50), [0.04 * uz, 0.015, 0.01], [0.3, 0.2, 0], [1.2, 0.8, 1], 0.012, t + 1));
  return birlestir(L, t, 1.3);
}

// tip tanımları: geometri ve ölüm başına en çok kaç tane
// her tipin birkaç çeşidi kurulur (farklı tohum: farklı bükülme, şişlik, yüzey); her ölümde rastgele biri seçilir
export const ET_CESIT = 2;
export const ET_TIPLERI = [
  { ad: 'el', yap: (c) => el(11 + c * 97), en: 2 },
  { ad: 'onKol', yap: (c) => onKol(21 + c * 97), en: 2 },
  { ad: 'ustKol', yap: (c) => onKol(31 + c * 97, true), en: 2 },
  { ad: 'kafatasi', yap: (c) => kafatasi(41 + c * 97), en: 1 },
  { ad: 'omurga', yap: (c) => omurga(51 + c * 97), en: 1 },
  { ad: 'kaburga', yap: (c) => kaburga(61 + c * 97), en: 1 },
  { ad: 'but', yap: (c) => but(71 + c * 97), en: 1 },
  { ad: 'organ', yap: (c) => organ(81 + c * 97), en: 2 },
  { ad: 'bagirsak', yap: (c) => bagirsak(91 + c * 97), en: 1 },
];
export const YIGIN_SAYI = 6;
export const yiginGeo = (i) => etYigini(101 + i * 13);

// parçalanmanın küçük "dikdörtgen" kırıntıları: köşeleri oynatılmış, hiçbir yüzü paralel olmayan kutu
export function duzensizKutu(rnd) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.attributes.position, kos = new Map();
  for (let i = 0; i < p.count; i++) {
    const a = `${Math.sign(p.getX(i))}${Math.sign(p.getY(i))}${Math.sign(p.getZ(i))}`;
    if (!kos.has(a)) kos.set(a, [(rnd() - 0.5) * 0.34, (rnd() - 0.5) * 0.34, (rnd() - 0.5) * 0.34]);
    const o = kos.get(a);
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
  }
  g.computeVertexNormals();
  return g;
}
