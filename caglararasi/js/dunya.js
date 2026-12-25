// Çağlar Arası · Dünya: yüklü haritanın çarpışma, ışın, bölge ve bot yol ağı
// Harita tanımı: { kutular:[{min,max,tur,...}], bolgeler:[], kapilar:[], dogma:[], takim:{k:[],m:[]}, sinir }

export const D = {
  tanim: null, kutular: [], bolgeler: [], sinir: { x0: -22, x1: 22, z0: -16, z1: 16, yAlt: -20 },
  nav: null, izgara: null,
};

export const GOVDE = { r: 0.34, boy: 1.76, egikBoy: 1.16, adim: 0.46, yercekimi: 22, ziplama: 7.4 };
const EPS = 1e-4;
const HUCRE = 2; // çarpışma ızgarası

// ---------- yükleme ----------
export function dunyaYukle(tanim) {
  D.tanim = tanim;
  D.kutular = tanim.kutular.map((k, i) => ({ ...k, no: i, aktif: k.aktif !== false }));
  D.bolgeler = tanim.bolgeler || [];
  D.sinir = { yAlt: -20, ...tanim.sinir };
  izgaraKur();
  D.nav = navKur();
}

function izgaraKur() {
  const s = D.sinir;
  const x0 = s.x0 - 4, z0 = s.z0 - 4;
  const nx = Math.ceil((s.x1 - s.x0 + 8) / HUCRE), nz = Math.ceil((s.z1 - s.z0 + 8) / HUCRE);
  const h = Array.from({ length: nx * nz }, () => []);
  for (const b of D.kutular) {
    const i0 = Math.max(0, Math.floor((b.min[0] - x0) / HUCRE)), i1 = Math.min(nx - 1, Math.floor((b.max[0] - x0) / HUCRE));
    const j0 = Math.max(0, Math.floor((b.min[2] - z0) / HUCRE)), j1 = Math.min(nz - 1, Math.floor((b.max[2] - z0) / HUCRE));
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > nx * nz * 0.5) { b.buyuk = true; continue; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) h[i + j * nx].push(b);
  }
  D.izgara = { x0, z0, nx, nz, h, buyuk: D.kutular.filter(b => b.buyuk) };
}

// Haritaya sonradan kutu ekle / çıkar (saklambaç eşyaları gibi). Izgaraya da işlenir.
function hucreler(b, f) {
  const g = D.izgara; if (!g) return;
  const i0 = Math.max(0, Math.floor((b.min[0] - g.x0) / HUCRE)), i1 = Math.min(g.nx - 1, Math.floor((b.max[0] - g.x0) / HUCRE));
  const j0 = Math.max(0, Math.floor((b.min[2] - g.z0) / HUCRE)), j1 = Math.min(g.nz - 1, Math.floor((b.max[2] - g.z0) / HUCRE));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) f(g.h[i + j * g.nx]);
}
export function kutuEkle(b) {
  b.no = D.kutular.length; b.aktif = b.aktif !== false;
  D.kutular.push(b);
  hucreler(b, (h) => h.push(b));
  return b;
}
export function kutuSil(b) {
  const i = D.kutular.indexOf(b);
  if (i >= 0) D.kutular.splice(i, 1);
  hucreler(b, (h) => { const j = h.indexOf(b); if (j >= 0) h.splice(j, 1); });
}

let _sorgu = 0;
function aday(x0, z0, x1, z1, f) {
  const g = D.izgara;
  _sorgu++;
  for (const b of g.buyuk) if (b.aktif) { const r = f(b); if (r) return r; }
  const i0 = Math.max(0, Math.floor((x0 - g.x0) / HUCRE)), i1 = Math.min(g.nx - 1, Math.floor((x1 - g.x0) / HUCRE));
  const j0 = Math.max(0, Math.floor((z0 - g.z0) / HUCRE)), j1 = Math.min(g.nz - 1, Math.floor((z1 - g.z0) / HUCRE));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    for (const b of g.h[i + j * g.nx]) {
      if (!b.aktif || b._s === _sorgu) continue;
      b._s = _sorgu;
      const r = f(b); if (r) return r;
    }
  }
  return null;
}

// ---------- çarpışma ----------
export function cakisan(x, y, z, r, h) {
  return aday(x - r, z - r, x + r, z + r, (b) =>
    (x + r > b.min[0] + EPS && x - r < b.max[0] - EPS && y + h > b.min[1] + EPS && y < b.max[1] - EPS &&
      z + r > b.min[2] + EPS && z - r < b.max[2] - EPS && !b.gecilir) ? b : null);
}

const boyu = (g) => g.boy ?? (g.egik ? GOVDE.egikBoy : GOVDE.boy);

// g: {poz, hiz, yerde, egik, ziplandi, r?, boy?}. Basamak çıkış yüksekliğini döndürür.
export function hareketEt(g, dt) {
  const r = g.r ?? GOVDE.r, h = boyu(g), adim = g.adim ?? GOVDE.adim;
  const p = g.poz, v = g.hiz;
  let cikis = 0;
  const oncekiYerde = g.yerde;
  g.duvar = false;
  for (const ek of [0, 2]) {
    const yeni = p[ek] + v[ek] * dt, eski = p[ek];
    p[ek] = yeni;
    for (let i = 0; i < 4; i++) {
      const b = cakisan(p[0], p[1], p[2], r, h);
      if (!b) break;
      const fark = b.max[1] - p[1];
      if (oncekiYerde && fark > 0 && fark <= adim && !cakisan(p[0], b.max[1] + 0.002, p[2], r, h)) { p[1] = b.max[1] + 0.002; cikis += fark; continue; }
      if (yeni > eski) p[ek] = b.min[ek] - r - EPS * 2; else p[ek] = b.max[ek] + r + EPS * 2;
      v[ek] = 0; g.duvar = true;
    }
  }
  g.yerde = false;
  p[1] += v[1] * dt;
  for (let i = 0; i < 4; i++) {
    const b = cakisan(p[0], p[1], p[2], r, h);
    if (!b) break;
    if (v[1] <= 0) { p[1] = b.max[1]; g.yerde = true; g.zemin = b; } else p[1] = b.min[1] - h - EPS * 2;
    v[1] = 0;
  }
  if (!g.yerde && oncekiYerde && v[1] <= 0 && !g.ziplandi) {
    const ust = altZemin(p[0], p[1], p[2], r, 0.5);
    if (ust) { p[1] = ust.max[1]; v[1] = 0; g.yerde = true; g.zemin = ust; }
  }
  return cikis;
}

export function altZemin(x, y, z, r, derin) {
  let en = null;
  aday(x - r, z - r, x + r, z + r, (b) => {
    if (!b.gecilir && x + r > b.min[0] && x - r < b.max[0] && z + r > b.min[2] && z - r < b.max[2] && b.max[1] <= y + 1e-3 && b.max[1] >= y - derin) {
      if (!en || b.max[1] > en.max[1]) en = b;
    }
    return null;
  });
  return en;
}

export const ayagaKalkabilir = (g) => !cakisan(g.poz[0], g.poz[1], g.poz[2], g.r ?? GOVDE.r, GOVDE.boy);

// ---------- ışın ----------
export function isinKutu(o, d, b, enUzak) {
  let tmin = 0, tmax = enUzak, nEk = -1, nIs = 0;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) return null; continue; }
    const inv = 1 / d[a];
    let t1 = (b.min[a] - o[a]) * inv, t2 = (b.max[a] - o[a]) * inv, is = -1;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; is = 1; }
    if (t1 > tmin) { tmin = t1; nEk = a; nIs = is; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (nEk < 0) return null;
  const n = [0, 0, 0]; n[nEk] = nIs;
  return { t: tmin, n, cikis: tmax };
}

// Kutu çıkış uzaklığı (delme için): ışının kutudan çıktığı t
function kutuCikis(o, d, b) {
  let tmax = 1e9;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) continue;
    const t1 = (b.min[a] - o[a]) / d[a], t2 = (b.max[a] - o[a]) / d[a];
    tmax = Math.min(tmax, Math.max(t1, t2));
  }
  return tmax;
}

export function isinHarita(o, d, enUzak = 300, haricKutu = null) {
  let en = null;
  const f = (b) => {
    if (b === haricKutu || b.isinGecer) return null;
    const k = isinKutu(o, d, b, en ? en.t : enUzak);
    if (k && (!en || k.t < en.t)) { en = k; en.kutu = b; }
    return null;
  };
  // ışın boyunca ızgarayı kaba tara: başlangıç ve bitiş kapsayan dikdörtgen
  const L = Math.min(enUzak, 400);
  const ex = o[0] + d[0] * L, ez = o[2] + d[2] * L;
  if (L > 30) { // uzun ışın: hepsini dene
    for (const b of D.kutular) if (b.aktif) f(b);
  } else aday(Math.min(o[0], ex), Math.min(o[2], ez), Math.max(o[0], ex), Math.max(o[2], ez), f);
  return en;
}

// Delici ışın: ince (kalınlığı < sinir) ilk duvarı geçer
export function isinDelici(o, d, enUzak, sinir) {
  const ilk = isinHarita(o, d, enUzak);
  if (!ilk) return { t: enUzak, delindi: null };
  const kal = kutuCikis(o, d, ilk.kutu) - ilk.t;
  if (kal > sinir || ilk.kutu.tur === 'zemin') return { t: ilk.t, n: ilk.n, kutu: ilk.kutu, delindi: null };
  const o2 = [o[0] + d[0] * (ilk.t + kal + 0.01), o[1] + d[1] * (ilk.t + kal + 0.01), o[2] + d[2] * (ilk.t + kal + 0.01)];
  const ikinci = isinHarita(o2, d, enUzak - ilk.t - kal);
  const t2 = ikinci ? ikinci.t + ilk.t + kal + 0.01 : enUzak;
  return { t: t2, n: ikinci?.n, kutu: ikinci?.kutu, delindi: { t: ilk.t, n: ilk.n, cikis: ilk.t + kal } };
}

export function gorusVar(a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(d[0], d[1], d[2]);
  if (L < 1e-6) return true;
  return !isinHarita(a, [d[0] / L, d[1] / L, d[2] / L], L);
}

export function vurusKutulari(p, egik, o = 1) {
  const h = (egik ? GOVDE.egikBoy : GOVDE.boy) * o;
  const [x, y, z] = p, w = o;
  return [
    { bolge: 'kafa', min: [x - 0.19 * w, y + h - 0.36 * o, z - 0.19 * w], max: [x + 0.19 * w, y + h + 0.02 * o, z + 0.19 * w] },
    { bolge: 'govde', min: [x - 0.31 * w, y + h * 0.43, z - 0.31 * w], max: [x + 0.31 * w, y + h - 0.36 * o, z + 0.31 * w] },
    { bolge: 'bacak', min: [x - 0.26 * w, y, z - 0.26 * w], max: [x + 0.26 * w, y + h * 0.43, z + 0.26 * w] },
  ];
}

// ---------- bölgeler ----------
export function bolgede(x, y, z, tip) {
  for (const b of D.bolgeler) {
    if (tip && b.tip !== tip) continue;
    if (x >= b.min[0] && x <= b.max[0] && y >= b.min[1] && y <= b.max[1] && z >= b.min[2] && z <= b.max[2]) return b;
  }
  return null;
}

// ---------- bot yol ağı (çok katlı, 0,5 m) ----------
const NH = 0.5;
function navKur() {
  const s = D.sinir;
  const nx = Math.ceil((s.x1 - s.x0) / NH), nz = Math.ceil((s.z1 - s.z0) / NH);
  const sutun = Array.from({ length: nx * nz }, () => []);
  const dugum = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const cx = s.x0 + (i + 0.5) * NH, cz = s.z0 + (j + 0.5) * NH;
    const ustler = new Set();
    aday(cx - 0.01, cz - 0.01, cx + 0.01, cz + 0.01, (b) => {
      if (!b.gecilir && !b.navYok && cx >= b.min[0] && cx <= b.max[0] && cz >= b.min[2] && cz <= b.max[2] && b.max[1] < 30) ustler.add(Math.round(b.max[1] * 1000) / 1000);
      return null;
    });
    for (const y of [...ustler].sort((a, b) => a - b)) {
      // ayak hizasındaki alçak engeller (bir sonraki basamak) düğümü geçersiz kılmasın
      if (cakisan(cx, y + 0.5, cz, 0.3, 1.25)) continue;
      const tehlike = D.bolgeler.some(z => z.tip === 'sicak' && cx >= z.min[0] && cx <= z.max[0] && cz >= z.min[2] && cz <= z.max[2] && y + 0.5 >= z.min[1] && y <= z.max[1]);
      if (tehlike) continue;
      const n = { i, j, x: cx, y, z: cz, k: [], id: dugum.length, bilesen: -1 };
      dugum.push(n); sutun[i + j * nx].push(n);
    }
  }
  const bul = (i, j) => (i >= 0 && j >= 0 && i < nx && j < nz) ? sutun[i + j * nx] : [];
  for (const n of dugum) {
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      for (const m of bul(n.i + di, n.j + dj)) {
        const dy = m.y - n.y;
        if (dy > 0.5 || dy < -4.5) continue;
        const ust = Math.max(n.y, m.y) + 0.05;
        if (cakisan((n.x + m.x) / 2, ust + 0.45, (n.z + m.z) / 2, 0.28, 1.15)) continue;
        if (di && dj) { // çaprazda köşe kesme
          const a = bul(n.i + di, n.j).some(q => Math.abs(q.y - n.y) < 0.5), c = bul(n.i, n.j + dj).some(q => Math.abs(q.y - n.y) < 0.5);
          if (!a || !c) continue;
        }
        const yatay = di && dj ? NH * 1.414 : NH;
        n.k.push([m, yatay + Math.max(0, dy) * 1.5 + (dy < -0.5 ? 0.6 : 0)]);
      }
    }
  }
  // bileşenler
  let enBuyuk = -1, enSay = 0, b = 0;
  for (const n of dugum) {
    if (n.bilesen >= 0) continue;
    const yigin = [n]; n.bilesen = b; let say = 0;
    while (yigin.length) {
      const q = yigin.pop(); say++;
      for (const [m] of q.k) if (m.bilesen < 0) { m.bilesen = b; yigin.push(m); }
    }
    if (say > enSay) { enSay = say; enBuyuk = b; }
    b++;
  }
  const ana = dugum.filter(n => n.bilesen === enBuyuk);
  return { nx, nz, sutun, dugum, ana, bul };
}

export function navDugum(x, y, z) {
  const N = D.nav; if (!N) return null;
  const s = D.sinir;
  const i = Math.floor((x - s.x0) / NH), j = Math.floor((z - s.z0) / NH);
  let en = null, ed = 1e9;
  for (let r = 0; r <= 3 && !en; r++) {
    for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      for (const n of N.bul(i + di, j + dj)) {
        if (n.y > y + 0.7) continue;
        const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 2;
        if (d < ed) { ed = d; en = n; }
      }
    }
  }
  return en;
}

export function rastgeleNav(rnd = Math.random) {
  const a = D.nav?.ana;
  if (!a || !a.length) return null;
  return a[(rnd() * a.length) | 0];
}

// İkili yığınlı A*
export function navYol(a, b) {
  if (!a || !b || a.bilesen !== b.bilesen) return null;
  const N = D.nav.dugum.length;
  const g = new Float32Array(N).fill(1e9), once = new Int32Array(N).fill(-1), kapali = new Uint8Array(N);
  const yig = [];
  const it = (f, id) => { yig.push([f, id]); let i = yig.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (yig[p][0] <= yig[i][0]) break; [yig[p], yig[i]] = [yig[i], yig[p]]; i = p; } };
  const al = () => { const u = yig[0], s = yig.pop(); if (yig.length) { yig[0] = s; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < yig.length && yig[l][0] < yig[m][0]) m = l; if (r < yig.length && yig[r][0] < yig[m][0]) m = r; if (m === i) break; [yig[m], yig[i]] = [yig[i], yig[m]]; i = m; } } return u; };
  const h = (n) => Math.hypot(n.x - b.x, n.z - b.z) + Math.abs(n.y - b.y);
  g[a.id] = 0; it(h(a), a.id);
  const dug = D.nav.dugum;
  let say = 0;
  while (yig.length && say++ < 20000) {
    const [, id] = al();
    if (id === b.id) break;
    if (kapali[id]) continue;
    kapali[id] = 1;
    const n = dug[id];
    for (const [m, c] of n.k) {
      const ng = g[id] + c;
      if (ng < g[m.id]) { g[m.id] = ng; once[m.id] = id; it(ng + h(m), m.id); }
    }
  }
  if (once[b.id] < 0 && a !== b) return null;
  const yol = [];
  for (let id = b.id; id !== -1 && id !== a.id; id = once[id]) yol.push(dug[id]);
  yol.reverse();
  return sadelestir(a, yol);
}

function duzGecilir(a, b) {
  if (Math.abs(a.y - b.y) > 0.05) return false;
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.3);
  for (let k = 1; k < n; k++) {
    const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
    if (cakisan(x, a.y + 0.05, z, 0.34, 1.6)) return false;
    const alt = altZemin(x, a.y + 0.01, z, 0.05, 0.3);
    if (!alt) return false;
  }
  return true;
}

function sadelestir(bas, yol) {
  if (yol.length < 3) return yol.map(n => [n.x, n.y, n.z]);
  const out = [];
  let a = bas, i = 0;
  while (i < yol.length) {
    let j = Math.min(yol.length - 1, i + 24);
    while (j > i && !duzGecilir(a, yol[j])) j--;
    out.push([yol[j].x, yol[j].y, yol[j].z]); a = yol[j]; i = j + 1;
  }
  return out;
}
