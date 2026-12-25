// Çağlar Arası · Efektler: parçalanma, kan, iz (decal), mermi izi, kıvılcım, namlu alevi
import * as THREE from 'three';
import { D, isinHarita } from './dunya.js';
import { Savurmalar } from './savurma.js';
import { ET_TIPLERI, ET_CESIT, YIGIN_SAYI, yiginGeo, duzensizKutu } from './et.js';

export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ---------- dokular ----------
function izAtlasi() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S * 4;
  const g = cv.getContext('2d');
  const rnd = mulberry(7);
  for (let c = 0; c < 12; c++) {
    const ox = (c % 4) * S, oy = Math.floor(c / 4) * S, cx = ox + S / 2, cy = oy + S / 2;
    g.save();
    g.beginPath(); g.rect(ox + 2, oy + 2, S - 4, S - 4); g.clip();
    const yonlu = c >= 8; // son 4 hücre: sıçrama izi (uzun)
    const ana = yonlu ? 46 : 62 + rnd() * 20;
    const renk = (a) => `rgba(${105 + rnd() * 40 | 0},${rnd() * 8 | 0},${rnd() * 6 | 0},${a})`;
    // ana leke: üst üste daireler
    for (let k = 0; k < 26; k++) {
      const a = rnd() * Math.PI * 2, d = rnd() * ana * 0.55;
      const r = ana * (0.25 + rnd() * 0.45);
      g.fillStyle = renk(0.92);
      g.beginPath(); g.arc(cx + Math.cos(a) * d - (yonlu ? 40 : 0), cy + Math.sin(a) * d * (yonlu ? 0.6 : 1), r, 0, Math.PI * 2); g.fill();
    }
    // kollar ve damlalar
    const kol = yonlu ? 9 : 5 + (rnd() * 6 | 0);
    for (let k = 0; k < kol; k++) {
      const a = yonlu ? (rnd() - 0.5) * 0.9 : rnd() * Math.PI * 2;
      const L = ana * (0.9 + rnd() * (yonlu ? 1.4 : 0.8));
      const w = 4 + rnd() * 10;
      g.strokeStyle = renk(0.9); g.lineCap = 'round'; g.lineWidth = w;
      const bx = cx - (yonlu ? 40 : 0);
      g.beginPath(); g.moveTo(bx, cy); g.lineTo(bx + Math.cos(a) * L, cy + Math.sin(a) * L); g.stroke();
      g.fillStyle = renk(0.9);
      g.beginPath(); g.arc(bx + Math.cos(a) * L, cy + Math.sin(a) * L, w * 0.75, 0, Math.PI * 2); g.fill();
    }
    for (let k = 0; k < 34; k++) {
      const a = rnd() * Math.PI * 2, d = ana * (1 + rnd() * 1.1);
      if (yonlu && Math.cos(a) < 0) continue;
      g.fillStyle = renk(0.85);
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * (yonlu ? 0.5 : 1), 1.5 + rnd() * 5, 0, Math.PI * 2); g.fill();
    }
    // ıslak koyuluk: merkez
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, ana);
    rg.addColorStop(0, 'rgba(40,0,0,0.45)'); rg.addColorStop(1, 'rgba(40,0,0,0)');
    g.fillStyle = rg; g.globalCompositeOperation = 'source-atop';
    g.fillRect(ox, oy, S, S);
    g.restore();
  }
  // kurşun delikleri
  for (let c = 12; c < 16; c++) {
    const ox = (c % 4) * S, oy = Math.floor(c / 4) * S, cx = ox + S / 2, cy = oy + S / 2;
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 110);
    rg.addColorStop(0, 'rgba(10,10,12,1)'); rg.addColorStop(0.28, 'rgba(25,25,28,0.95)');
    rg.addColorStop(0.42, 'rgba(60,60,64,0.55)'); rg.addColorStop(1, 'rgba(60,60,64,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 110, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(20,20,22,0.6)'; g.lineWidth = 3;
    for (let k = 0; k < 6; k++) { const a = rnd() * 6.28; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (50 + rnd() * 50), cy + Math.sin(a) * (50 + rnd() * 50)); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function yumusakDaire(ic, dis) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, ic); rg.addColorStop(1, dis);
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function alevDokusu() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.translate(64, 64);
  for (let k = 0; k < 7; k++) {
    g.rotate(Math.PI * 2 / 7 + 0.2);
    const gr = g.createLinearGradient(0, 0, 60, 0);
    gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.4, 'rgba(255,190,60,0.9)'); gr.addColorStop(1, 'rgba(255,90,0,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -7); g.lineTo(60 - (k % 2) * 18, 0); g.lineTo(0, 7); g.fill();
  }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 30);
  rg.addColorStop(0, 'rgba(255,255,235,1)'); rg.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- iz yığını: tek çizimde yüzlerce düz leke ----------
class IzYigini {
  constructor(sahne, kapasite, malzeme) {
    this.kap = kapasite; this.n = 0; this.yaz = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(kapasite * 12);
    this.nor = new Float32Array(kapasite * 12);
    this.uv = new Float32Array(kapasite * 8);
    const idx = new Uint32Array(kapasite * 6);
    for (let i = 0; i < kapasite; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, malzeme);
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 2;
    sahne.add(this.mesh);
    this.buyuyen = [];
    this.kirliMin = Infinity; this.kirliMax = -1;
  }
  _yaz(i, p, n, s, hucre, aci, kat) {
    if (i < this.kirliMin) this.kirliMin = i;
    if (i > this.kirliMax) this.kirliMax = i;
    const t1 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    // t2 = n × t1 ; t1 = t2 × n
    let t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]];
    const a = [t2[1] * n[2] - t2[2] * n[1], t2[2] * n[0] - t2[0] * n[2], t2[0] * n[1] - t2[1] * n[0]];
    const c = Math.cos(aci), si = Math.sin(aci), h = s / 2;
    const u = [a[0] * c + t2[0] * si, a[1] * c + t2[1] * si, a[2] * c + t2[2] * si];
    const w = [-a[0] * si + t2[0] * c, -a[1] * si + t2[1] * c, -a[2] * si + t2[2] * c];
    const off = 0.004 + kat * 0.00035;
    const ux = u[0] * h, uy = u[1] * h, uz = u[2] * h, wx = w[0] * h * (this.uzama || 1), wy = w[1] * h * (this.uzama || 1), wz = w[2] * h * (this.uzama || 1);
    const bx = p[0] + n[0] * off, by = p[1] + n[1] * off, bz = p[2] + n[2] * off;
    const P = this.pos, o = i * 12;
    P[o] = bx - ux - wx; P[o + 1] = by - uy - wy; P[o + 2] = bz - uz - wz;
    P[o + 3] = bx + ux - wx; P[o + 4] = by + uy - wy; P[o + 5] = bz + uz - wz;
    P[o + 6] = bx + ux + wx; P[o + 7] = by + uy + wy; P[o + 8] = bz + uz + wz;
    P[o + 9] = bx - ux + wx; P[o + 10] = by - uy + wy; P[o + 11] = bz - uz + wz;
    for (let k = 0; k < 4; k++) { this.nor[o + k * 3] = n[0]; this.nor[o + k * 3 + 1] = n[1]; this.nor[o + k * 3 + 2] = n[2]; }
    const col = hucre % 4, row = Math.floor(hucre / 4), pad = 0.004;
    const u0 = col / 4 + pad, u1 = (col + 1) / 4 - pad, v0 = 1 - (row + 1) / 4 + pad, v1 = 1 - row / 4 - pad;
    const U = this.uv, q = i * 8;
    U[q] = u0; U[q + 1] = v0; U[q + 2] = u1; U[q + 3] = v0; U[q + 4] = u1; U[q + 5] = v1; U[q + 6] = u0; U[q + 7] = v1;
  }
  ekle(p, n, s, hucre, aci, buyume = 0) {
    const i = this.yaz;
    this.yaz = (this.yaz + 1) % this.kap;
    this.n = Math.min(this.n + 1, this.kap);
    this.buyuyen = this.buyuyen.filter(b => b.i !== i);
    const kat = i % 24;
    if (buyume > 0) this.buyuyen.push({ i, p: p.slice(), n: n.slice(), s, hucre, aci, kat, t: 0, sure: buyume });
    this._yaz(i, p, n, buyume > 0 ? s * 0.25 : s, hucre, aci, kat);
    this.geo.setDrawRange(0, this.n * 6);
  }
  // değişen lekeleri karede bir kez ekran kartına gönder
  _gonder() {
    if (this.kirliMax < 0) return;
    const a = this.kirliMin, say = this.kirliMax - a + 1;
    for (const [ad, k] of [['position', 12], ['normal', 12], ['uv', 8]]) {
      const at = this.geo.attributes[ad];
      at.clearUpdateRanges(); at.addUpdateRange(a * k, say * k); at.needsUpdate = true;
    }
    this.kirliMin = Infinity; this.kirliMax = -1;
  }
  adim(dt) {
    if (!this.buyuyen.length) { this._gonder(); return; }
    for (const b of this.buyuyen) {
      b.t += dt;
      const k = Math.min(1, b.t / b.sure), e = 1 - Math.pow(1 - k, 3);
      this._yaz(b.i, b.p, b.n, b.s * (0.25 + 0.75 * e), b.hucre, b.aci, b.kat);
    }
    this.buyuyen = this.buyuyen.filter(b => b.t < b.sure);
    this._gonder();
  }
  temizle() { this.n = 0; this.yaz = 0; this.buyuyen = []; this.geo.setDrawRange(0, 0); }
}

// ---------- düzensiz üçgen prizma ----------
function prizmaGeo(rnd) {
  const a = [], ang0 = rnd() * 6.28;
  for (let k = 0; k < 3; k++) {
    const ang = ang0 + k * 2.094 + (rnd() - 0.5) * 1.1, r = 0.35 + rnd() * 0.3;
    a.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }
  const d = 0.5;
  const v = [];
  const tri = (p, q, r) => v.push(...p, ...q, ...r);
  const A = (i, z) => [a[i][0], a[i][1], z];
  tri(A(0, d), A(1, d), A(2, d));
  tri(A(0, -d), A(2, -d), A(1, -d));
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    tri(A(i, -d), A(j, -d), A(j, d));
    tri(A(i, -d), A(j, d), A(i, d));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const geo = g; geo.computeVertexNormals();
  // ön yüz yönü kontrolü: normaller dışarı baksın
  const p = geo.attributes.position, n = geo.attributes.normal;
  let ters = 0;
  for (let i = 0; i < p.count; i++) if (p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i) < 0) ters++;
  if (ters > p.count / 2) { for (let i = 0; i < p.count; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t); } geo.computeVertexNormals(); }
  return geo;
}

const ET_RENKLERI = ['#7d0a0a', '#a3120f', '#5a0505', '#c42a1e', '#8f1d14', '#6e0b0b'];

export class Efektler {
  constructor(sahne, kamera) {
    this.sahne = sahne; this.kamera = kamera;
    this.kan = true;
    this.sarsinti = 0;
    const atlas = izAtlasi();
    this.kanIz = new IzYigini(sahne, 2400, new THREE.MeshPhongMaterial({
      map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      shininess: 70, specular: 0x331111,
    }));
    this.delikIz = new IzYigini(sahne, 300, new THREE.MeshLambertMaterial({
      map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }));

    // parçalar
    this.PK = 520;
    const rnd = mulberry(99);
    this.geolar = [duzensizKutu(rnd)];
    for (let k = 0; k < 4; k++) this.geolar.push(prizmaGeo(rnd));
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
    this.parcaMesh = this.geolar.map((geo, gi) => {
      const kap = gi === 0 ? 300 : 110;
      const m = new THREE.InstancedMesh(geo, mat, kap);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const c = new THREE.Color(1, 1, 1);
      for (let i = 0; i < kap; i++) { m.setColorAt(i, c); m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
      m.count = kap;
      sahne.add(m);
      return { m, kap, yuva: Array.from({ length: kap }, () => null), sira: 0 };
    });
    // et ve kemik parçaları (el, kol, kafatası, omurga...) ve küçük et yığınları: renkler geometride
    const etMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.03 });
    const etMesh = (geo, kap) => {
      const m = new THREE.InstancedMesh(geo, etMat, kap);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const c = new THREE.Color(1, 1, 1);
      for (let i = 0; i < kap; i++) { m.setColorAt(i, c); m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
      sahne.add(m);
      const g = { m, kap, yuva: Array.from({ length: kap }, () => null), sira: 0, boyut: geo.userData.boyut };
      this.parcaMesh.push(g);
      return this.parcaMesh.length - 1;
    };
    this.etTip = ET_TIPLERI.map(t => ({ ...t, gil: Array.from({ length: ET_CESIT }, (_, c) => etMesh(t.yap(c), 10)) }));
    this.yiginGi = Array.from({ length: YIGIN_SAYI }, (_, i) => etMesh(yiginGeo(i), 70));

    // damlalar
    this.DK = 1300;
    this.damlaMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x9a0d0d, roughness: 0.25, metalness: 0 }), this.DK);
    this.damlaMesh.frustumCulled = false; this.damlaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.DK; i++) this.damlaMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
    sahne.add(this.damlaMesh);
    this.damlalar = []; this.damlaSira = 0; this.damlaYuva = new Array(this.DK).fill(null);

    // kıvılcımlar
    this.KK = 320;
    this.kivMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffd36a }), this.KK);
    this.kivMesh.frustumCulled = false;
    this.kivMesh.material.color.set('#ffffff');
    for (let i = 0; i < this.KK; i++) { this.kivMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.kivMesh.setColorAt(i, new THREE.Color('#ffd36a')); }
    sahne.add(this.kivMesh);
    this.kivYuva = new Array(this.KK).fill(null); this.kivSira = 0;

    // puf (sis) bulutları
    this.sisDoku = yumusakDaire('rgba(150,8,8,0.85)', 'rgba(110,0,0,0)');
    this.tozDoku = yumusakDaire('rgba(200,195,185,0.7)', 'rgba(200,195,185,0)');
    this.puflar = [];
    for (let i = 0; i < 48; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sisDoku, transparent: true, depthWrite: false }));
      s.visible = false; sahne.add(s); this.puflar.push({ s, t: 0, sure: 0, aktif: false });
    }
    this.pufSira = 0;

    // mermi izleri
    this.izGeo = new THREE.BoxGeometry(1, 1, 1);
    this.izGeo.translate(0, 0, 0.5);
    this.cizgiler = [];
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(this.izGeo, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; sahne.add(m); this.cizgiler.push({ m, t: 0, aktif: false });
    }
    this.cizgiSira = 0;

    // namlu alevleri (diğer oyuncular)
    this.alevDoku = alevDokusu();
    this.alevler = [];
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.alevDoku, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.visible = false; sahne.add(s); this.alevler.push({ s, t: 0 });
    }
    this.alevSira = 0;

    // sabit ışıklar (sayı değişmesin, gölgelendirici yeniden derlenmesin)
    this.patlamaIsik = new THREE.PointLight(0xff5a30, 0, 9, 1.6); sahne.add(this.patlamaIsik);
    this.namluIsik = new THREE.PointLight(0xffc070, 0, 7, 1.8); sahne.add(this.namluIsik);
    this.patlamaT = 0; this.namluT = 0;

    this._d = new THREE.Object3D();
    this._d.rotation.order = 'YXZ';
    this._c = new THREE.Color();
    // yakın dövüş savurma izleri
    this.savurmalar = new Savurmalar(sahne);
  }

  savurma(o) { this.savurmalar.ekle(o); }

  // ---------- parçalanma ----------
  patlat({ poz, renk, palet = null, yon = [0, 0, 0], tohum = 1, kafa = false, egik = false }) {
    const rnd = mulberry(tohum * 2654435761 >>> 0);
    const kan = this.kan;
    const boy = egik ? 1.16 : 1.76;
    const mx = poz[0], my = poz[1] + boy * 0.55, mz = poz[2];
    const takim = new THREE.Color(renk);
    const yL = Math.hypot(yon[0], yon[1], yon[2]) || 1;
    const yx = yon[0] / yL, yy = yon[1] / yL, yz = yon[2] / yL;
    const az = this.az ?? 1; // çok düşük kalitede daha az parçacık
    const say = Math.round((72 + (kafa ? 14 : 0)) * az);
    for (let k = 0; k < say; k++) {
      const kafaParcasi = kafa && k >= say - Math.round(14 * az);
      const r = rnd();
      let c;
      if (kan) {
        if (r < 0.38) c = palet && r > 0.05 ? this._c.set(palet[(rnd() * palet.length) | 0]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08) : this._c.copy(takim).offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.16);
        else if (r < 0.46) c = this._c.set('#1b2430');
        else if (r < 0.95) c = this._c.set(ET_RENKLERI[(rnd() * ET_RENKLERI.length) | 0]);
        else c = this._c.set('#eadfc8');
      } else {
        c = r < 0.6 ? (palet && r > 0.1 ? this._c.set(palet[(rnd() * palet.length) | 0]) : this._c.copy(takim).offsetHSL(0, 0, (rnd() - 0.5) * 0.2)) : r < 0.8 ? this._c.set('#1b2430') : this._c.set(['#ffe066', '#ffffff', '#7ce8ff'][(rnd() * 3) | 0]);
      }
      const kanli = kan && r >= 0.46 && r < 0.95;
      const ry = kafaParcasi ? boy - 0.2 + rnd() * 0.2 : 0.12 + rnd() * (boy - 0.2);
      const aci = rnd() * 6.28, rr = rnd() * 0.27;
      const px = mx + Math.cos(aci) * rr, py = poz[1] + ry, pz = mz + Math.sin(aci) * rr;
      let dx = px - mx, dy = py - my, dz = pz - mz;
      const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
      const hiz = 3.2 + rnd() * 6.5 + (kafaParcasi ? 2.5 : 0);
      const itme = 2.5 + rnd() * 4.5;
      const v = [dx * hiz + yx * itme, dy * hiz * 0.6 + 2 + rnd() * 4.2 + yy * itme, dz * hiz + yz * itme];
      const prizma = rnd() < 0.42;
      // küçük, düzensiz dikdörtgen ve üçgen prizmalar (büyük et parçalarının yanında ufak kırıntı gibi)
      const s = prizma ? [0.025 + rnd() * 0.045, 0.025 + rnd() * 0.045, 0.015 + rnd() * 0.04]
        : [0.016 + rnd() * 0.05, 0.016 + rnd() * 0.045, 0.016 + rnd() * 0.05];
      this._parcaEkle(prizma ? 1 + ((rnd() * 4) | 0) : 0, [px, py, pz], v, s, c, kanli, rnd);
    }
    if (kan) this._etSac(rnd, mx, my, mz, poz[1], boy, yx, yy, yz, kafa);
    if (kan) {
      for (let k = 0, n = Math.round(270 * az); k < n; k++) {
        const aci = rnd() * 6.28, el = (rnd() - 0.2) * 1.4;
        const hiz = 3 + rnd() * 8.5;
        const v = [Math.cos(aci) * Math.cos(el) * hiz + yx * 3.5, Math.sin(el) * hiz + 2.5 + yy * 2, Math.sin(aci) * Math.cos(el) * hiz + yz * 3.5];
        this._damla([mx + (rnd() - 0.5) * 0.4, poz[1] + 0.3 + rnd() * (boy - 0.3), mz + (rnd() - 0.5) * 0.4], v, 0.012 + rnd() * 0.03, rnd() < 0.28);
      }
      // (kan sisi bulutları kaldırıldı: koyu kare gibi görünüyordu)
      // altındaki büyüyen kan gölü
      const alt = isinHarita([mx, poz[1] + 0.5, mz], [0, -1, 0], 4);
      if (alt) {
        this.kanIz.ekle([mx, poz[1] + 0.5 - alt.t, mz], alt.n, 2.1 + rnd() * 0.8, (rnd() * 8) | 0, rnd() * 6.28, 2.6);
        // gölün çevresine taşan küçük birikintiler
        for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, r = 0.7 + rnd() * 0.9; this.kanIz.ekle([mx + Math.cos(a) * r, poz[1] + 0.5 - alt.t, mz + Math.sin(a) * r], alt.n, 0.5 + rnd() * 0.6, (rnd() * 8) | 0, rnd() * 6.28, 1.6); }
      }
      // yere ve duvarlara savrulan lekeler
      for (let k = 0, n = Math.round(22 * Math.max(0.5, az)); k < n; k++) {
        const aci = rnd() * 6.28;
        let dx = Math.cos(aci) * 0.7 + yx * 1.1, dz = Math.sin(aci) * 0.7 + yz * 1.1, dy = (rnd() - 0.65) * 1.1;
        const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
        const h = isinHarita([mx, my, mz], [dx, dy, dz], 4.5);
        if (h) {
          const p = [mx + dx * h.t, my + dy * h.t, mz + dz * h.t];
          const yatay = Math.abs(h.n[1]) > 0.5;
          this.kanIz.ekle(p, h.n, (0.45 + rnd() * 0.75) * (1.2 - h.t / 6), yatay ? (rnd() * 8) | 0 : 8 + ((rnd() * 4) | 0), yatay ? Math.atan2(dz, dx) : rnd() * 6.28);
        }
      }
    } else {
      for (let k = 0; k < 40; k++) this._kivilcim([mx, my, mz], [(rnd() - 0.5) * 12, rnd() * 9, (rnd() - 0.5) * 12], 0.6);
    }
    this.patlamaIsik.position.set(mx, my + 0.3, mz);
    this.patlamaIsik.color.set(kan ? 0xff4422 : 0xffdd66);
    this.patlamaIsik.intensity = 26; this.patlamaT = 0.22;
    const kp = this.kamera.position;
    const uz = Math.hypot(kp.x - mx, kp.y - my, kp.z - mz);
    this.sarsinti = Math.max(this.sarsinti, Math.max(0, 1 - uz / 14) * 0.7);
  }

  // büyük et/kemik parçaları (rastgele 2–8 tane, her ölümde başka karışım) ve küçük et yığınları
  _etSac(rnd, mx, my, mz, taban, boy, yx, yy, yz, kafa) {
    const adet = 2 + ((rnd() * 7) | 0);
    const sayac = new Map(), secilen = [];
    if (kafa && rnd() < 0.75) { const t = this.etTip.find(x => x.ad === 'kafatasi'); secilen.push(t); sayac.set(t, 1); }
    for (let d = 0; secilen.length < adet && d < 40; d++) {
      const t = this.etTip[(rnd() * this.etTip.length) | 0];
      const n = sayac.get(t) || 0;
      if (n >= t.en) continue;
      sayac.set(t, n + 1); secilen.push(t);
    }
    const beyaz = this._c.set('#ffffff');
    for (const t of secilen) {
      const yuk = t.ad === 'kafatasi' ? boy - 0.15 : t.ad === 'but' ? 0.55 + rnd() * 0.3 : 0.5 + rnd() * (boy - 0.7);
      const aci = rnd() * 6.28, rr = 0.1 + rnd() * 0.2;
      const p = [mx + Math.cos(aci) * rr, taban + yuk, mz + Math.sin(aci) * rr];
      const hiz = 3.5 + rnd() * 5;
      const v = [Math.cos(aci) * hiz + yx * (2 + rnd() * 3), 3 + rnd() * 4.5 + yy * 2, Math.sin(aci) * hiz + yz * (2 + rnd() * 3)];
      const k = 1.2 + rnd() * 0.35;
      this._etEkle(t.gil[(rnd() * t.gil.length) | 0], p, v, k, beyaz.setHSL(0, 0, 0.92 + rnd() * 0.08), rnd, true);
    }
    // küçük, uzunca, düzensiz et yığınları
    const kucuk = Math.round((12 + ((rnd() * 12) | 0)) * Math.max(0.4, this.az ?? 1));
    for (let i = 0; i < kucuk; i++) {
      const gi = this.yiginGi[(rnd() * this.yiginGi.length) | 0];
      const aci = rnd() * 6.28, rr = rnd() * 0.25;
      const p = [mx + Math.cos(aci) * rr, taban + 0.25 + rnd() * (boy - 0.4), mz + Math.sin(aci) * rr];
      const hiz = 2.5 + rnd() * 7;
      const v = [Math.cos(aci) * hiz + yx * 3, 2 + rnd() * 5 + yy * 2, Math.sin(aci) * hiz + yz * 3];
      // ton farkı: koyu, parlak ya da pembemsi kırmızı
      const c = this._c.setHSL(0.99 + rnd() * 0.03, 0.55 + rnd() * 0.3, 0.75 + rnd() * 0.35);
      this._etEkle(gi, p, v, 0.8 + rnd() * 1.0, c, rnd, rnd() < 0.5);
    }
  }
  _etEkle(gi, p, v, k, c, rnd, damlat) {
    const g = this.parcaMesh[gi], b = g.boyut;
    this._parcaEkle(gi, p, v, [k, k, k], c, true, rnd);
    const q = g.yuva[(g.sira - 1 + g.kap) % g.kap];
    q.ds = [b[0] * k, b[1] * k, b[2] * k];
    q.yr = Math.min(q.ds[0], q.ds[1], q.ds[2]) * 0.5;
    q.w = q.w.map(w => w * 0.45);
    q.omur += 6;
    q.damla = damlat ? 0 : null; // uçarken arkasında kan damlatır
  }

  _parcaEkle(gi, p, v, s, c, kanli, rnd) {
    const g = this.parcaMesh[gi];
    const i = g.sira; g.sira = (g.sira + 1) % g.kap;
    g.yuva[i] = {
      p, v, s, r: [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28],
      w: [(rnd() - 0.5) * 26, (rnd() - 0.5) * 26, (rnd() - 0.5) * 26],
      yas: 0, omur: 22 + rnd() * 6, uyku: false, kanli, izBekle: 0, sekme: 0,
      yr: Math.min(s[0], s[1], s[2]) * 0.5,
    };
    g.m.setColorAt(i, c); g.m.instanceColor.needsUpdate = true;
  }

  _damla(p, v, r, izBirak) {
    const i = this.damlaSira; this.damlaSira = (this.damlaSira + 1) % this.DK;
    this.damlaYuva[i] = { p, v, r, yas: 0, izBirak };
  }

  _kivilcim(p, v, omur, renk = '#ffd36a') {
    const i = this.kivSira; this.kivSira = (this.kivSira + 1) % this.KK;
    this.kivYuva[i] = { p: p.slice(), v, yas: 0, omur };
    this.kivMesh.setColorAt(i, this._c.set(renk)); this.kivMesh.instanceColor.needsUpdate = true;
  }

  _puf(doku, p, s0, s1, sure, op, v = [0, 0.3, 0]) {
    const f = this.puflar[this.pufSira]; this.pufSira = (this.pufSira + 1) % this.puflar.length;
    f.s.material.map = doku; f.s.position.set(p[0], p[1], p[2]);
    f.s.material.rotation = Math.random() * 6.28;
    f.s0 = s0; f.s1 = s1; f.sure = sure; f.op = op; f.t = 0; f.aktif = true; f.v = v; f.s.visible = true;
  }

  // vurulunca (ölmeden) kan sıçraması
  kanSicrat(p, yon, guclu = false) {
    if (!this.kan) { for (let k = 0; k < 8; k++) this._kivilcim(p, [(Math.random() - 0.5) * 6 + yon[0] * 3, Math.random() * 4, (Math.random() - 0.5) * 6 + yon[2] * 3], 0.3); return; }
    const n = Math.round((guclu ? 34 : 18) * Math.max(0.4, this.az ?? 1));
    for (let k = 0; k < n; k++) {
      const sp = 1.5 + Math.random() * 4.5;
      this._damla(p.slice(), [yon[0] * sp + (Math.random() - 0.5) * 2.4, yon[1] * sp + Math.random() * 2.2, yon[2] * sp + (Math.random() - 0.5) * 2.4], 0.01 + Math.random() * 0.022, Math.random() < 0.3);
    }
    const h = isinHarita(p, yon, 2.6);
    if (h) this.kanIz.ekle([p[0] + yon[0] * h.t, p[1] + yon[1] * h.t, p[2] + yon[2] * h.t], h.n, 0.35 + Math.random() * 0.4, Math.abs(h.n[1]) > 0.5 ? (Math.random() * 8) | 0 : 8 + ((Math.random() * 4) | 0), Math.random() * 6.28);
  }

  // haritaya isabet: delik, kıvılcım, toz
  isabet(p, n) {
    this.delikIz.ekle(p, n, 0.085 + Math.random() * 0.03, 12 + ((Math.random() * 4) | 0), Math.random() * 6.28);
    for (let k = 0; k < 6; k++) this._kivilcim(p, [n[0] * 3 + (Math.random() - 0.5) * 4, n[1] * 3 + Math.random() * 3, n[2] * 3 + (Math.random() - 0.5) * 4], 0.18 + Math.random() * 0.15);
    // duman bulutu yok: yalnızca birkaç küçük toz/sıva kırıntısı
    for (let k = 0; k < 5; k++) this._kivilcim(p, [n[0] * 2.2 + (Math.random() - 0.5) * 2.5, n[1] * 2.2 + Math.random() * 2, n[2] * 2.2 + (Math.random() - 0.5) * 2.5], 0.25 + Math.random() * 0.2, '#b9b2a6');
  }

  mermiIzi(a, b, renk = '#fff0b0', kalin = 0.018, sure = 0.07, op = 0.75) {
    const c = this.cizgiler[this.cizgiSira]; this.cizgiSira = (this.cizgiSira + 1) % this.cizgiler.length;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    c.m.position.set(a[0], a[1], a[2]);
    c.m.lookAt(b[0], b[1], b[2]);
    c.m.scale.set(kalin, kalin, L);
    c.m.material.color.set(renk);
    c.op = op; c.sure = sure; c.kalin = kalin;
    c.m.material.opacity = op; c.m.visible = true; c.t = 0; c.aktif = true;
  }

  // ray tüfeği şarj çizgisi (sürekli güncellenir)
  sarjCizgisi(anahtar, a, b, oran) {
    this.sarjlar ??= new Map();
    let m = this.sarjlar.get(anahtar);
    if (!m) {
      m = new THREE.Mesh(this.izGeo, new THREE.MeshBasicMaterial({ color: '#c77dff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.sahne.add(m); this.sarjlar.set(anahtar, m);
    }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    m.position.set(a[0], a[1], a[2]); m.lookAt(b[0], b[1], b[2]);
    const k = 0.006 + oran * 0.012;
    m.scale.set(k, k, L); m.material.opacity = 0.25 + oran * 0.5 + Math.random() * 0.15; m.visible = true;
  }
  sarjBitir(anahtar) { const m = this.sarjlar?.get(anahtar); if (m) m.visible = false; }

  plazmaPatlama(p) {
    for (let k = 0; k < 22; k++) this._kivilcim(p, [(Math.random() - 0.5) * 10, Math.random() * 7, (Math.random() - 0.5) * 10], 0.35, Math.random() < 0.5 ? '#9dff7a' : '#e8ffd8');
    this._puf(this.yesilDoku ??= yumusakDaire('rgba(150,255,110,0.9)', 'rgba(40,255,20,0)'), p, 0.3, 2.6, 0.35, 0.9, [0, 0.4, 0]);
    this.patlamaIsik.position.set(p[0], p[1] + 0.2, p[2]); this.patlamaIsik.color.set('#7dff5a'); this.patlamaIsik.intensity = 18; this.patlamaT = 0.18;
  }

  enerjiIsabet(p, n, renk) {
    for (let k = 0; k < 9; k++) this._kivilcim(p, [n[0] * 3 + (Math.random() - 0.5) * 5, n[1] * 3 + Math.random() * 3, n[2] * 3 + (Math.random() - 0.5) * 5], 0.22 + Math.random() * 0.15, renk);
    this.delikIz.ekle(p, n, 0.11 + Math.random() * 0.04, 12 + ((Math.random() * 4) | 0), Math.random() * 6.28);
  }

  metalCarpma(p) {
    for (let k = 0; k < 14; k++) this._kivilcim(p, [(Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7], 0.3, '#fff1b0');
  }

  // saklambaç flaşı: büyüyüp sönen parlak küre ve kısa, çok güçlü bir ışık
  flasPatlat(p) {
    if (!this.flasMesh) {
      this.flasMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.flasMesh.visible = false; this.flasMesh.renderOrder = 10;
      this.flasIsik = new THREE.PointLight(0xfff4dc, 0, 22, 1.6);
      this.sahne.add(this.flasMesh, this.flasIsik);
    }
    this.flasMesh.position.set(...p); this.flasIsik.position.set(...p);
    this.flasT = 0; this.flasMesh.visible = true;
    for (let k = 0; k < 14; k++) this._kivilcim(p, [(Math.random() - 0.5) * 9, Math.random() * 6, (Math.random() - 0.5) * 9], 0.3 + Math.random() * 0.3, '#fff6d8');
  }
  _flasAdim(dt) {
    if (this.flasT == null) return;
    this.flasT += dt;
    const u = this.flasT / 0.45;
    if (u >= 1) { this.flasMesh.visible = false; this.flasIsik.intensity = 0; this.flasT = null; return; }
    this.flasMesh.scale.setScalar(0.3 + 2.6 * Math.sqrt(u));
    this.flasMesh.material.opacity = (1 - u) * 0.9;
    this.flasIsik.intensity = 220 * (1 - u) * (1 - u);
  }
  toz(p) {
    for (let k = 0; k < 5; k++) this._kivilcim(p, [(Math.random() - 0.5) * 2.5, Math.random() * 2, (Math.random() - 0.5) * 2.5], 0.25 + Math.random() * 0.2, '#b9b2a6');
  }

  namluAlevi(p) {
    const a = this.alevler[this.alevSira]; this.alevSira = (this.alevSira + 1) % this.alevler.length;
    a.s.position.set(p[0], p[1], p[2]); a.s.scale.setScalar(0.45 + Math.random() * 0.2);
    a.s.material.rotation = Math.random() * 6.28; a.s.visible = true; a.t = 0.05;
    this.namluIsik.position.set(p[0], p[1], p[2]); this.namluIsik.intensity = 6; this.namluT = 0.06;
  }

  // ---------- her kare ----------
  adim(dt) {
    this.kanIz.adim(dt);
    this.savurmalar.adim(dt);
    this._flasAdim(dt);
    const d = this._d;
    const G = 18;
    for (const g of this.parcaMesh) {
      let degisti = false;
      for (let i = 0; i < g.kap; i++) {
        const q = g.yuva[i];
        if (!q) continue;
        degisti = true;
        q.yas += dt;
        let olcek = 1;
        if (q.yas > q.omur) {
          const k = (q.yas - q.omur) / 2;
          if (k >= 1) { g.yuva[i] = null; g.m.setMatrixAt(i, d.matrix.makeScale(0, 0, 0)); continue; }
          olcek = 1 - k; q.p[1] -= dt * 0.05;
        }
        if (!q.uyku) {
          const alt = Math.max(1, Math.ceil(Math.hypot(q.v[0], q.v[1], q.v[2]) * dt / 0.08));
          const h = dt / alt;
          for (let s = 0; s < alt; s++) {
            q.v[1] -= G * h;
            const surt = Math.exp(-0.25 * h);
            q.v[0] *= surt; q.v[2] *= surt;
            q.p[0] += q.v[0] * h; q.p[1] += q.v[1] * h; q.p[2] += q.v[2] * h;
            for (let a = 0; a < 3; a++) q.r[a] += q.w[a] * h;
            this._parcaCarp(q);
          }
          if (q.izBekle > 0) q.izBekle -= dt;
          if (q.damla != null && q.yas < 1.5 && this.kan) {
            q.damla -= dt;
            if (q.damla <= 0) { q.damla = 0.03 + Math.random() * 0.03; this._damla(q.p.slice(), [q.v[0] * 0.2 + (Math.random() - 0.5) * 0.8, q.v[1] * 0.2 + Math.random() * 0.4, q.v[2] * 0.2 + (Math.random() - 0.5) * 0.8], 0.01 + Math.random() * 0.016, Math.random() < 0.7); }
          }
        } else if (q.hedefR) {
          const k = Math.min(1, dt * 14);
          for (let a = 0; a < 3; a++) {
            let f = q.hedefR[a] - q.r[a];
            f = Math.atan2(Math.sin(f), Math.cos(f));
            q.r[a] += f * k;
          }
          q.p[1] += (q.hedefY - q.p[1]) * k;
          if (q.yas > q.uykuT + 0.5) q.hedefR = null;
        }
        d.position.set(q.p[0], q.p[1], q.p[2]);
        d.rotation.set(q.r[0], q.r[1], q.r[2]);
        d.scale.set(q.s[0] * olcek, q.s[1] * olcek, q.s[2] * olcek);
        d.updateMatrix();
        g.m.setMatrixAt(i, d.matrix);
      }
      if (degisti) g.m.instanceMatrix.needsUpdate = true;
    }
    // damlalar
    let dd = false;
    for (let i = 0; i < this.DK; i++) {
      const q = this.damlaYuva[i];
      if (!q) continue;
      dd = true;
      q.yas += dt;
      q.v[1] -= G * dt;
      const ox = q.p[0], oy = q.p[1], oz = q.p[2];
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      let bitti = q.yas > 3;
      const b = this._icindeKutu(q.p, 0);
      if (b) {
        const L = Math.hypot(q.p[0] - ox, q.p[1] - oy, q.p[2] - oz) || 1;
        const yon = [(q.p[0] - ox) / L, (q.p[1] - oy) / L, (q.p[2] - oz) / L];
        const h = isinHarita([ox, oy, oz], yon, L + 0.05);
        if (h && q.izBirak) {
          const p = [ox + yon[0] * h.t, oy + yon[1] * h.t, oz + yon[2] * h.t];
          this.kanIz.ekle(p, h.n, 0.07 + q.r * 5 + Math.random() * 0.08, (Math.random() * 8) | 0, Math.random() * 6.28);
        }
        bitti = true;
      }
      if (bitti) { this.damlaYuva[i] = null; this.damlaMesh.setMatrixAt(i, d.matrix.makeScale(0, 0, 0)); continue; }
      const hz = Math.hypot(q.v[0], q.v[1], q.v[2]);
      d.position.set(q.p[0], q.p[1], q.p[2]);
      d.rotation.set(0, 0, 0);
      d.lookAt(q.p[0] + q.v[0], q.p[1] + q.v[1], q.p[2] + q.v[2]);
      d.scale.set(q.r, q.r, q.r * (1 + Math.min(2.5, hz * 0.25)));
      d.updateMatrix();
      this.damlaMesh.setMatrixAt(i, d.matrix);
    }
    if (dd) this.damlaMesh.instanceMatrix.needsUpdate = true;
    // kıvılcımlar
    let kd = false;
    for (let i = 0; i < this.KK; i++) {
      const q = this.kivYuva[i];
      if (!q) continue;
      kd = true;
      q.yas += dt;
      if (q.yas > q.omur) { this.kivYuva[i] = null; this.kivMesh.setMatrixAt(i, d.matrix.makeScale(0, 0, 0)); continue; }
      q.v[1] -= 14 * dt;
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      const s = 0.025 * (1 - q.yas / q.omur);
      d.position.set(q.p[0], q.p[1], q.p[2]); d.rotation.set(0, 0, 0);
      d.lookAt(q.p[0] + q.v[0], q.p[1] + q.v[1], q.p[2] + q.v[2]);
      d.scale.set(s, s, s * 4); d.updateMatrix();
      this.kivMesh.setMatrixAt(i, d.matrix);
    }
    if (kd) this.kivMesh.instanceMatrix.needsUpdate = true;
    // puflar
    for (const f of this.puflar) {
      if (!f.aktif) continue;
      f.t += dt;
      const k = f.t / f.sure;
      if (k >= 1) { f.aktif = false; f.s.visible = false; continue; }
      const e = 1 - Math.pow(1 - k, 2);
      f.s.scale.setScalar(f.s0 + (f.s1 - f.s0) * e);
      f.s.material.opacity = f.op * (1 - k);
      f.s.position.x += f.v[0] * dt; f.s.position.y += f.v[1] * dt; f.s.position.z += f.v[2] * dt;
    }
    for (const c of this.cizgiler) {
      if (!c.aktif) continue;
      c.t += dt;
      const k = c.t / (c.sure || 0.07);
      c.m.material.opacity = Math.max(0, (c.op ?? 0.75) * (1 - k));
      if (c.sure > 0.15) { const kk = (c.kalin || 0.02) * (1 - k * 0.7); c.m.scale.x = c.m.scale.y = kk; }
      if (k >= 1) { c.aktif = false; c.m.visible = false; }
    }
    for (const a of this.alevler) if (a.s.visible) { a.t -= dt; if (a.t <= 0) a.s.visible = false; }
    if (this.patlamaT > 0) { this.patlamaT -= dt; this.patlamaIsik.intensity = Math.max(0, 26 * this.patlamaT / 0.22); }
    else this.patlamaIsik.intensity = 0;
    if (this.namluT > 0) { this.namluT -= dt; this.namluIsik.intensity = Math.max(0, 6 * this.namluT / 0.06); }
    else this.namluIsik.intensity = 0;
    this.sarsinti = Math.max(0, this.sarsinti - dt * 1.8);
  }

  _icindeKutu(p, r) {
    for (const b of D.kutular) {
      if (!b.aktif || b.isinGecer) continue;
      if (p[0] > b.min[0] - r && p[0] < b.max[0] + r && p[1] > b.min[1] - r && p[1] < b.max[1] + r && p[2] > b.min[2] - r && p[2] < b.max[2] + r) return b;
    }
    return null;
  }

  _parcaCarp(q) {
    const r = q.yr;
    const b = this._icindeKutu(q.p, r);
    if (!b) return;
    // en az girilen eksen
    let en = 1e9, ek = 1, is = 1;
    for (let a = 0; a < 3; a++) {
      const g1 = q.p[a] - (b.min[a] - r), g2 = (b.max[a] + r) - q.p[a];
      if (g1 < en) { en = g1; ek = a; is = -1; }
      if (g2 < en) { en = g2; ek = a; is = 1; }
    }
    q.p[ek] = is > 0 ? b.max[ek] + r : b.min[ek] - r;
    const vn = q.v[ek];
    const carpma = Math.abs(vn);
    if (vn * is < 0) q.v[ek] = -vn * (0.22 + Math.random() * 0.18);
    const surt = 0.55;
    for (let a = 0; a < 3; a++) if (a !== ek) q.v[a] *= surt;
    for (let a = 0; a < 3; a++) q.w[a] *= 0.6;
    q.sekme++;
    if (q.kanli && this.kan && carpma > 2.2 && q.izBekle <= 0) {
      const n = [0, 0, 0]; n[ek] = is;
      const p = q.p.slice(); p[ek] = is > 0 ? b.max[ek] : b.min[ek];
      this.kanIz.ekle(p, n, (q.ds ? 0.24 : 0.16) + Math.min(0.5, carpma * 0.045) + Math.random() * 0.12, Math.abs(n[1]) > 0.5 ? (Math.random() * 8) | 0 : 8 + ((Math.random() * 4) | 0), Math.atan2(q.v[2], q.v[0]));
      q.izBekle = 0.25;
    }
    if (ek === 1 && is > 0 && Math.hypot(q.v[0], q.v[1], q.v[2]) < 0.55) {
      q.uyku = true; q.v = [0, 0, 0];
      // yere yatır: en ince ekseni dik yap
      const s = q.ds || q.s; const ince = s[0] <= s[1] && s[0] <= s[2] ? 0 : s[1] <= s[2] ? 1 : 2;
      q.hedefR = ince === 1 ? [0, q.r[1], 0] : ince === 0 ? [0, q.r[1], Math.PI / 2] : [Math.PI / 2, q.r[1], 0];
      q.hedefY = b.max[1] + s[ince] * 0.5; q.uykuT = q.yas;
    }
  }

  hepsiniTemizle() {
    this.kanIz.temizle(); this.delikIz.temizle();
    for (const g of this.parcaMesh) { g.yuva.fill(null); for (let i = 0; i < g.kap; i++) g.m.setMatrixAt(i, this._d.matrix.makeScale(0, 0, 0)); g.m.instanceMatrix.needsUpdate = true; }
    this.damlaYuva.fill(null); this.kivYuva.fill(null);
    for (let i = 0; i < this.DK; i++) this.damlaMesh.setMatrixAt(i, this._d.matrix.makeScale(0, 0, 0));
    for (let i = 0; i < this.KK; i++) this.kivMesh.setMatrixAt(i, this._d.matrix.makeScale(0, 0, 0));
    this.damlaMesh.instanceMatrix.needsUpdate = true; this.kivMesh.instanceMatrix.needsUpdate = true;
    for (const f of this.puflar) { f.aktif = false; f.s.visible = false; }
    this.savurmalar.temizle();
  }
}
