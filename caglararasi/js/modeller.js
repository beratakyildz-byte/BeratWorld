// Çağlar Arası · Hazır 3B modeller (GLB)
// Modeller yüklenince her biri tek seferlik "pişirilir": iskelet/düğüm dönüşümleri köşelere işlenir,
// aynı malzemeli parçalar birleştirilir, sonra oyunun ölçüsüne çevrilir:
// tutuş noktası (sağ el) kökte, namlu -Z yönünde, yukarı +Y, birim metre.
// Kesirler [fx, fy, fz] kutu içindeki konumdur: fx 0 sol → 1 sağ, fy 0 alt → 1 üst, fz 0 ön (namlu) → 1 arka.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';

export const SILAH_AYAR = {
  kilic: { don: [['y', 90], ['z', 90]], boy: 1.0, tut: [0.5, 0.5, 0.86] },
  pala: { don: [['y', 180], ['z', 90]], boy: 0.68, tut: [0.5, 0.5, 0.86] },
  balta: { don: [['x', -90], ['z', -90]], boy: 0.72, tut: [0.5, 0.5, 0.9], namlu: [0.5, 0.05] },
  kisaYay: { don: [['y', 90]], yBoy: 1.1, tut: [0.5, 0.5, 0.5], yay: { okUzun: 0.72 } },
  uzunYay: { don: [['x', 90], ['y', -90]], yBoy: 1.5, tut: [0.5, 0.5, 0.5], gizle: /^Object_2$/, yay: { okUzun: 0.86 } },
  mizrak: { don: [['x', 206]], boy: 1.7, tut: [0.5, 0.5, 0.55] },
  servisTabancasi: { elSolM: [-0.03, -0.05, 0.01], don: [['y', 180]], boy: 0.24, tut: [0.5, 0.8, 0.68], gez: 0.96, namlu: [0.85, 0] },
  yariOtomatik: { don: [['y', 180]], boy: 0.9, tut: [0.5, 0.79, 0.544], gez: 0.985, namlu: [0.85, 0], elSol: [0.5, 0.71, 0.27] },
  kurmali: { don: [['y', 90]], gizle: /^(Clip|Bullet)/, boy: 1.1, tut: [0.5, 0.74, 0.71], gez: 0.99, namlu: [0.85, 0], elSol: [0.5, 0.74, 0.36],
    parca: { surgu: { ad: /^Bolt/, eksen: true } } },
  makineliTabanca: { adsYakin: 0.12, don: [['y', -90]], boy: 0.85, tut: [0.5, 0.64, 0.553], gez: 0.985, namlu: [0.8, 0], elSol: [0.5, 0.72, 0.22] },
  siperPompalisi: { don: [], boy: 1.0, tut: [0.5, 0.85, 0.65], gez: 0.995, namlu: [0.83, 0], elSol: [0.5, 0.64, 0.265],
    parca: { pompa: { ad: /^corncob/ } } },
  tabanca: { elSolM: [-0.03, -0.05, 0.01], don: [['y', -90]], boy: 0.22, tut: [0.5, 0.82, 0.71], gez: 0.967, namlu: [0.85, 0] },
  taarruz: { don: [['y', 180]], boy: 0.88, tut: [0.5, 0.71, 0.62], gez: 0.99, namlu: [0.8, 0], elSol: [0.5, 0.69, 0.32] },
  keskin: { don: [['y', 180]], boy: 1.15, tut: [0.5, 0.35, 0.71], gez: 0.88, namlu: [0.68, 0], elSol: [0.5, 0.41, 0.42] },
  hafifMakineli: { optik: { yakin: 0.43 }, don: [['y', 180]], boy: 0.66, tut: [0.5, 0.6, 0.625], gez: 0.91, namlu: [0.67, 0], elSol: [0.5, 0.66, 0.33] },
  lazer: { don: [['y', -90]], boy: 0.82, tut: [0.5, 0.47, 0.65], gez: 0.93, namlu: [0.66, 0], elSol: [0.5, 0.39, 0.27] },
  plazma: { elSolM: [-0.03, -0.05, 0.01], don: [], boy: 0.3, tut: [0.5, 0.49, 0.79], gez: 0.97, namlu: [0.73, 0.05] },
  blaster: { elSolM: [-0.03, -0.05, 0.01], don: [['y', -90]], boy: 0.3, tut: [0.5, 0.64, 0.7], gez: 0.97, namlu: [0.71, 0] },
};

const SABLON = new Map();   // id → { grup, meta }
let yukleyici = null;

const EKSEN = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
function donusQ(adimlar) {
  const q = new THREE.Quaternion(), t = new THREE.Quaternion();
  for (const [e, d] of adimlar || []) { t.setFromAxisAngle(EKSEN[e], d * Math.PI / 180); q.premultiply(t); }
  return q;
}

// Nicelenmiş (int) öznitelikleri düz float'a çevir
function duzOznitelik(a) {
  if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return a.clone();
  const n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
  for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) arr[i * s + k] = a.getComponent ? a.getComponent(i, k) : [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][k];
  return new THREE.BufferAttribute(arr, s);
}

// Sahnedeki tüm parçaları dünya uzayına pişirir; aynı malzemeliler birleşir.
export function pisir(kok, gizle, parcalar = {}) {
  if (typeof gizle === 'string') gizle = new RegExp(gizle);
  kok.updateMatrixWorld(true);
  const kume = new Map(), parcaKume = {};
  const parcaAdi = (o) => { for (const [ad, p] of Object.entries(parcalar)) { let n = o; while (n) { if (p.ad.test(n.name)) return ad; n = n.parent; } } return null; };
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  kok.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes.position) return;
    if (gizle && (gizle.test(o.name) || gizle.test(o.parent?.name || ''))) return;
    if (o.isSkinnedMesh) o.skeleton.update();
    const src = o.geometry, g = new THREE.BufferGeometry();
    const p = duzOznitelik(src.attributes.position);
    if (o.isSkinnedMesh) {
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); }
    } else p.applyMatrix4(o.matrixWorld);
    g.setAttribute('position', p);
    if (src.attributes.uv) g.setAttribute('uv', duzOznitelik(src.attributes.uv));
    else g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    if (src.attributes.normal && !o.isSkinnedMesh) {
      const n = duzOznitelik(src.attributes.normal); nm.getNormalMatrix(o.matrixWorld); n.applyNormalMatrix(nm); g.setAttribute('normal', n);
    }
    if (src.index) g.setIndex(src.index.clone()); else g.setIndex([...Array(p.count).keys()]);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (o.matrixWorld.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const m = mats[0];
    const pa = parcaAdi(o), hedef = pa ? (parcaKume[pa] ??= new Map()) : kume;
    if (!hedef.has(m)) hedef.set(m, []);
    hedef.get(m).push(g);
  });
  const doldur = (grup, k) => {
    for (const [m, gs] of k) {
      const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0];
      if (!g) { for (const x of gs) grup.add(new THREE.Mesh(x, m)); continue; }
      grup.add(new THREE.Mesh(g, m));
    }
  };
  const grup = new THREE.Group();
  doldur(grup, kume);
  const parca = {};
  for (const [ad, k] of Object.entries(parcaKume)) { const pg = new THREE.Group(); pg.name = 'parca:' + ad; doldur(pg, k); grup.add(pg); parca[ad] = pg; }
  return { grup, parca };
}

function kutuOf(grup) {
  const b = new THREE.Box3();
  grup.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } });
  return b;
}
// Y ekseninde en uç köşeler (yay uçları)
function uclar(grup) {
  let ust = null, alt = null; const v = new THREE.Vector3();
  grup.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (!ust || v.y > ust.y) ust = v.clone(); if (!alt || v.y < alt.y) alt = v.clone(); }
  });
  return { ust, alt };
}
function geoUygula(grup, m) { grup.traverse(o => { if (o.isMesh) { o.geometry.applyMatrix4(m); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); } }); }

// Kesir → kutu içinde nokta
function kesirNokta(b, f) {
  return new THREE.Vector3(
    b.min.x + (b.max.x - b.min.x) * f[0],
    b.min.y + (b.max.y - b.min.y) * f[1],
    b.min.z + (b.max.z - b.min.z) * f[2]);
}

export function silahPisir(id, sahne) {
  const A = SILAH_AYAR[id];
  const { grup, parca } = pisir(sahne, A.gizle, A.parca);
  // dönüş
  geoUygula(grup, new THREE.Matrix4().makeRotationFromQuaternion(donusQ(A.don)));
  let b = kutuOf(grup);
  const boyut = b.getSize(new THREE.Vector3());
  const olcek = A.yBoy ? A.yBoy / boyut.y : A.boy / boyut.z;
  geoUygula(grup, new THREE.Matrix4().makeScale(olcek, olcek, olcek));
  b = kutuOf(grup);
  const tut = kesirNokta(b, A.tut);
  geoUygula(grup, new THREE.Matrix4().makeTranslation(-tut.x, -tut.y, -tut.z));
  b = kutuOf(grup);
  const H = b.max.y - b.min.y;
  const meta = {
    kutu: b.clone(),
    namlu: A.namlu ? kesirNokta(b, [0.5, A.namlu[0], A.namlu[1]]) : new THREE.Vector3(0, 0, b.min.z),
    gez: A.gez != null ? b.min.y + H * A.gez : 0.03,
    elSol: A.elSol ? kesirNokta(b, A.elSol).toArray() : (A.elSolM || null),
    yay: A.yay ? { ...uclar(grup), okUzun: A.yay.okUzun } : null,
    parca: {},
    optik: A.optik || null,
    adsYakin: A.adsYakin || null,
  };
  if (meta.yay) { meta.yay.ust.x = 0; meta.yay.alt.x = 0; meta.yay.ust.y -= 0.01; meta.yay.alt.y += 0.01; }
  // hareketli parçalar: eksen istenirse parçanın kendi merkezi pivot olur
  for (const [ad, pg] of Object.entries(parca)) {
    const pb = kutuOf(pg), pm = pb.getCenter(new THREE.Vector3());
    meta.parca[ad] = { pivot: A.parca[ad].eksen ? new THREE.Vector3(0, pm.y, pm.z) : null };
  }
  grup.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.geometry.userData.paylasimli = true;
    const m = o.material;
    if (m && m.isMeshStandardMaterial) { m.envMapIntensity = 1; m.side = THREE.DoubleSide; if (m.metalness > 0.9 && !m.metalnessMap) m.metalness = 0.75; }
  });
  SABLON.set(id, { grup, meta });
  return { grup, meta };
}

export const modelVar = (id) => SABLON.has(id);
export const sablon = (id) => SABLON.get(id);

// Yükle: tüm silah modelleri (karakterler ayrı)
export async function silahModelleriniYukle(ilerleme, taban = 'modeller/') {
  yukleyici ??= new GLTFLoader();
  const idler = Object.keys(SILAH_AYAR);
  let biten = 0;
  await Promise.all(idler.map(async id => {
    try {
      const g = await yukleyici.loadAsync(taban + (SILAH_AYAR[id].dosya || id) + '.glb');
      silahPisir(id, g.scene);
    } catch (e) { console.warn('model yüklenemedi', id, e); }
    biten++; ilerleme?.(biten, idler.length);
  }));
}
