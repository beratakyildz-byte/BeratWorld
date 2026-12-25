// Çağlar Arası · Kurucu (hakem) kuralları: hasar, ölüm, doğma, skor, mermiler, botlar, maç akışı
import { SILAH, SILAHLAR, acikSilahlar, hasarCarpani, silahNo } from './silahlar.js';
import { G, SABIT, r2, r3, kenet, sayiMi, diziMi, normal, BOT_ADLARI, BOT_RENK, BOT_SINIR, TAKIM, ZORLUK, simdi } from './durum.js';
import * as D from './dunya.js';
import { botDusun, botHazirla, botDonanim, botYonu, botYol } from './bot.js';
import { modOlustur, modBilgi } from './modlar/index.js';
import { nesneKutusu } from './modlar/nesneler.js';
import {
  olumUygula, dogusUygula, hasarGeldi, atisGorsel, skorUygula, macSonuUygula, isinTara, kisiYap, kisiSil, karakterDegis,
  yakinGorsel, yakinIsabetGorsel, mermiGorselEkle, mermiBitirGorsel, plazmaGorsel, sarjGorsel, lobiGonder, sohbetGoster, alGorsel, lobiyeGec,
  modDurumUygula, silahVerUygula, takimDegisUygula, dunyaTemizleUygula, nesnelerUygula, nesneUygula, modOlayUygula,
} from './oyun.js';

export const evMi = () => G.rol === 'ev' || G.rol === 'tek';
export function yay(m, haric = -1) { if (G.ag && G.rol === 'ev') G.ag.yay(m, haric); }
export function gonder(no, m) { if (G.ag && G.rol === 'ev') G.ag.gonder(no, m); }

export const takimli = () => modBilgi(G.oda?.mod).takimli;
// lobide takımı oyuncu mu seçer (Takımlı, Eleme) yoksa mod mu dağıtır (Salgın, Saklambaç)
export const takimSecimli = () => !!modBilgi(G.oda?.mod).takimSecimi;
export function dusmanMi(a, b) {
  if (!a || !b || a === b) return false;
  if (takimli() && a.takim && a.takim === b.takim) return false;
  return true;
}

export function istatSifir(k) {
  k.istat = { kafa: 0, yakin: 0, yumruk: 0, ok: 0, uzay: 0, seriMax: 0, silah: {}, uzakLes: 0 };
}

// ---------- oyun modu ----------
// Modlar kural.js'i içe aktarmaz; ihtiyaç duydukları işlevler bu api ile verilir.
export const modApi = {
  dogur: (k) => dogur(k),
  macBit: (w) => macBit(w),
  skorGonder: () => skorGonder(),
  dusmanMi: (a, b) => dusmanMi(a, b),
  hasarVer: (...a) => hasarVer(...a),
  yay: (m, h) => yay(m, h),
  gonder: (no, m) => gonder(no, m),
  modYayinla: (d) => { yay({ k: 'md', d }); modDurumUygula(d); },
  silahVer: (k, don) => silahVer(k, don),
  takimDegistir: (k, t) => { if (k.takim === t) return; k.takim = t; const m = { k: 'tkd', no: k.no, t }; yay(m); takimDegisUygula(m); },
  dunyaTemizle: () => { yay({ k: 'mt' }); dunyaTemizleUygula(); },
  nesnelerKur: (l) => { yay({ k: 'ns', l }); nesnelerUygula(l); },
  nesneAyarla: (k, n) => { const m = { k: 'nb', no: k.no, t: n ? n.t : -1, o: n ? n.o : 1 }; yay(m); nesneUygula(m); },
  olay: (o) => { yay({ k: 'mo', o }); modOlayUygula(o); },
  botYol: (k, h, dt) => botYol(k, h, dt),
  botTara: (k, id, sapma) => { const s = SILAH[id]; if (s) { k.silah = id; botTarama(k, s, sapma); } },
  gorusVar: (a, b, haric = null) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); return L < 1e-6 || !D.isinHarita(a, [d[0] / L, d[1] / L, d[2] / L], L - 0.05, haric); },
};
// Oyuncuya yeni donanım ver (silah yarışında seviye atlayınca, salgında enfekte olunca): şarjörler dolu gelir
export function silahVer(k, don) {
  k.donanim = { ana: don.ana || null, yakin: don.yakin || null };
  if (k.bot) botDonanim(k, k.donanim.ana, k.donanim.yakin);
  else k.silah = k.donanim.ana || k.donanim.yakin || 'yumruk';
  const m = { k: 'sv', no: k.no, don: [k.donanim.ana, k.donanim.yakin] };
  yay(m); silahVerUygula(m);
}
// oyuncunun vuruş kutuları (eşyaya dönüşmüşse eşyanın kutusu)
export const kisiKutulari = (k, p = k.poz, egik = k.egik) => k.nesne ? [nesneKutusu(k.nesne.t, k.nesne.o, p)] : D.vurusKutulari(p, egik);
// konumu gönderirken: kilitli eşyanın yönü sabittir
export const gonderYaw = (k) => (k.nesne && k.kilit && k.nesneYaw != null) ? k.nesneYaw : k.yaw;

// ---------- doğma ----------
function dogmaSec(k) {
  const H = G.harita;
  const ozel = G.mod?.dogmaListesi(k);
  let liste = ozel || H.dogma;
  if (!ozel && takimli() && k.takim && H.takim?.[k.takim]?.length) liste = H.takim[k.takim];
  if (liste.length === 1) return liste[0];
  const sirali = liste.map(d => {
    let yakin = 1e9;
    for (const o of G.kisiler.values()) if (o !== k && o.canli && dusmanMi(k, o)) yakin = Math.min(yakin, Math.hypot(o.poz[0] - d[0], o.poz[2] - d[2]));
    for (const o of G.kisiler.values()) if (o !== k && o.canli && Math.hypot(o.poz[0] - d[0], o.poz[2] - d[2]) < 1.2) yakin = -1;
    return { d, s: yakin + Math.random() * 4 };
  }).sort((a, b) => b.s - a.s);
  return sirali[0].d;
}

export function donanimDuzelt(k) {
  const acik = new Set(acikSilahlar(G.oda.donemler, G.oda.kapali));
  let { ana, yakin } = k.donanim || {};
  if (!ana || !acik.has(ana) || SILAH[ana]?.sinif !== 'ana') ana = SILAHLAR.find(s => s.sinif === 'ana' && acik.has(s.id))?.id || null;
  if (!yakin || !acik.has(yakin) || SILAH[yakin]?.sinif !== 'yakin') yakin = SILAHLAR.find(s => s.sinif === 'yakin' && acik.has(s.id))?.id || null;
  k.donanim = { ana, yakin };
  return k.donanim;
}

export function dogur(k) {
  const d = dogmaSec(k);
  k.poz = [d[0], d[1] || 0, d[2]]; k.hiz = [0, 0, 0]; k.yaw = Math.atan2(d[0] - (G.harita.merkez?.[0] || 0), d[2] - (G.harita.merkez?.[1] || 0)) + (Math.random() - 0.5) * 0.4; k.pitch = 0;
  k.canli = true; k.can = G.mod?.canMax(k) ?? 100; k.korumaT = G.Z + SABIT.KORUMA; k.dogusNo++; k.sonHasarT = -99;
  const ozel = G.mod?.donanim(k);
  const don = ozel ? (k.donanim = { ana: ozel.ana || null, yakin: ozel.yakin || null }) : donanimDuzelt(k);
  if (k.bot) { botHazirla(k); botDonanim(k, don.ana, don.yakin); }
  else k.silah = don.ana || don.yakin || 'yumruk';
  const m = { k: 'd', no: k.no, p: k.poz.map(r2), y: r3(k.yaw), dg: k.dogusNo, don: [don.ana, don.yakin] };
  yay(m); dogusUygula(m);
}

// ---------- hasar ve ölüm ----------
export function hasarVer(hedefNo, atanNo, miktar, bolge, yon, silahId, ek = {}) {
  const h = G.kisiler.get(hedefNo);
  if (!h || !h.canli || G.Z < h.korumaT || G.mac?.bitti || !G.mac?.basladi) return false;
  const atan = G.kisiler.get(atanNo);
  if (atan && atan !== h && !dusmanMi(atan, h) && !G.oda?.dostAtesi) return false;
  if (atan && atan !== h && !dusmanMi(atan, h)) miktar *= 0.5;
  if (G.mod) { miktar = G.mod.hasar(h, atan, miktar, silahId, ek); if (!(miktar > 0)) return false; }
  h.can -= miktar; h.sonHasarT = G.Z;
  const kaynak = atan ? [r2(atan.poz[0]), r2(atan.poz[1] + 1.4), r2(atan.poz[2])] : null;
  if (h.can <= 0) { oldur(h, atan, bolge === 'kafa', yon, silahId, ek); return true; }
  if (h.ben) hasarGeldi({ z: miktar, o: kaynak });
  else if (h.bot) { h.ai.hasarT = G.Z; h.ai.ilgi = kaynak; h.ai.ilgiT = G.Z; }
  else gonder(h.no, { k: 'h', z: Math.round(miktar), o: kaynak });
  return true;
}

export function oldur(h, atan, kafa, yon, silahId, ek = {}) {
  h.canli = false; h.can = 0; h.olumT = G.Z; h.olum++; h.seri = 0;
  const intihar = !atan || atan === h;
  if (intihar) h.les = Math.max(0, h.les - 1);
  else if (dusmanMi(atan, h)) {
    atan.les++; atan.seri++;
    const i = atan.istat;
    if (i) {
      i.seriMax = Math.max(i.seriMax, atan.seri);
      i.silah[silahId] = (i.silah[silahId] || 0) + 1;
      if (kafa) i.kafa++;
      const s = SILAH[silahId];
      if (silahId === 'yumruk') i.yumruk++;
      if (s?.tur === 'yakin' || silahId === 'dipcik') i.yakin++;
      if (['kisaYay', 'uzunYay', 'arbalet'].includes(silahId)) i.ok++;
      if (s?.donem === 'uzay') i.uzay++;
      const uz = Math.hypot(atan.poz[0] - h.poz[0], atan.poz[2] - h.poz[2]);
      i.uzakLes = Math.max(i.uzakLes, uz);
    }
    if (G.oda?.mod === 'takim' && atan.takim) G.mac.takimLes[atan.takim]++;
  } else if (G.oda?.mod === 'takim' && atan?.takim) G.mac.takimLes[atan.takim] = Math.max(0, G.mac.takimLes[atan.takim] - 1);
  const m = {
    k: 'o', kb: h.no, kt: atan ? atan.no : -1, kf: kafa ? 1 : 0, y: (yon || [0, 0, -1]).map(r3), p: h.poz.map(r2), e: h.egik ? 1 : 0,
    s: (Math.random() * 1e9) | 0, ks: atan ? atan.seri : 0, sl: silahId === 'dipcik' ? -1 : silahNo(silahId), pt: ek.patlama ? 1 : 0,
  };
  yay(m); olumUygula(m);
  G.mod?.oldu(h, atan, silahId, ek);
  skorGonder();
  macKontrol();
}

export function skorGonder() {
  const l = [...G.kisiler.values()].map(k => [k.no, k.les, k.olum]);
  const m = { k: 'sk', l, tk: G.mac ? [G.mac.takimLes.k, G.mac.takimLes.m] : [0, 0] };
  yay(m); skorUygula(m);
}

function macKontrol() {
  const M = G.mac;
  if (!M || M.bitti || !M.basladi) return;
  G.mod?.bitisKontrol();
}

export function macBit(kazanan) {
  const M = G.mac;
  if (!M || M.bitti) return;
  M.bitti = true;
  if (kazanan == null) { // süre bitti
    if (takimli() && takimSecimli()) kazanan = M.takimLes.k === M.takimLes.m ? 'berabere' : M.takimLes.k > M.takimLes.m ? 'k' : 'm';
    else { const l = [...G.kisiler.values()].sort((a, b) => b.les - a.les || a.olum - b.olum); kazanan = l[0]?.no ?? -1; }
  }
  const m = { k: 'son', w: kazanan, od: odulHesapla(), tk: [M.takimLes.k, M.takimLes.m], md: G.mod?.durum() };
  yay(m); macSonuUygula(m);
}

function odulHesapla() {
  const l = [...G.kisiler.values()].filter(k => k.istat);
  const sec = (ad, aciklama, f, min = 1) => {
    let en = null, ed = 0;
    for (const k of l) { const v = f(k); if (v > ed) { ed = v; en = k; } }
    return en && ed >= min ? [ad, aciklama, en.no, Math.round(ed * 10) / 10] : null;
  };
  const enCok = (k) => { let e = null, n = 0; for (const [id, x] of Object.entries(k.istat.silah)) if (x > n) { n = x; e = id; } return [e, n]; };
  const od = [
    sec('Durdurulamaz', 'en uzun leş serisi', k => k.istat.seriMax, 3),
    sec('Keskin Göz', 'kafadan vuruş', k => k.istat.kafa, 2),
    sec('En Çok Yumruk Atan', 'yumrukla leş', k => k.istat.yumruk, 1),
    sec('Okun Efendisi', 'ok ve cıvatayla leş', k => k.istat.ok, 2),
    sec('Kasap', 'yakın dövüş leşi', k => k.istat.yakin, 2),
    sec('Uzay Kovboyu', 'uzay silahıyla leş', k => k.istat.uzay, 3),
    sec('Kartal Bakışı', 'metre en uzak leş', k => k.istat.uzakLes, 25),
    sec('Talihsiz', 'kez öldü', k => k.olum, 5),
  ].filter(Boolean).slice(0, 5);
  const silahlar = l.map(k => { const [id, n] = enCok(k); return [k.no, id ? silahNo(id) : -1, n]; });
  return { od, sl: silahlar };
}

// ---------- anlık isabet (tarama) ----------
// parcalar: [{d, t, nokta, n, kisiNo, bolge, kutu, sekme?}]
export function atisIsle(atanNo, s, o, parcalar) {
  const atan = G.kisiler.get(atanNo);
  if (!atan) return;
  atan.korumaT = 0; atan.sonAtisT = G.Z;
  const e = [], sk = [];
  const hasarlar = new Map();
  const ekle = (p, d) => {
    e.push([r2(p.nokta[0]), r2(p.nokta[1]), r2(p.nokta[2]), p.kisiNo ?? -1, p.kutu?.no ?? -1, ...(p.n || [0, 0, 0])]);
    if (p.kisiNo != null) {
      const uz = p.toplam ?? p.t;
      let h = (s.hasar || 25) * hasarCarpani(s, p.bolge);
      if (s.dusus) { const [a, b, mn] = s.dusus; h *= uz <= a ? 1 : uz >= b ? mn : 1 - (1 - mn) * (uz - a) / (b - a); }
      const x = hasarlar.get(p.kisiNo) || { h: 0, bolge: p.bolge, d };
      x.h += h; if (p.bolge === 'kafa') x.bolge = 'kafa';
      hasarlar.set(p.kisiNo, x);
    }
  };
  for (const p of parcalar) {
    ekle(p, p.d);
    if (p.sekme) { p.sekme.toplam = p.t + p.sekme.t; ekle(p.sekme, p.sekme.d); sk.push([r2(p.nokta[0]), r2(p.nokta[1]), r2(p.nokta[2]), r2(p.sekme.nokta[0]), r2(p.sekme.nokta[1]), r2(p.sekme.nokta[2])]); }
  }
  const m = { k: 'a', no: atanNo, s: s.no, o: o.map(r2), e, sk };
  yay(m, atan.ben || atan.bot ? -1 : atanNo);
  if (!atan.ben) atisGorsel(m);
  for (const [no, x] of hasarlar) hasarVer(no, atanNo, x.h, x.bolge, x.d, s.id);
  if (G.mod) for (const p of parcalar) { const kt = p.kisiNo == null ? p.kutu : null; if (kt?.tur === 'nesne') { G.mod.haritaVurus(atan, kt); break; } }
  botlarDuysun(atan, o);
}

function botlarDuysun(atan, o) {
  for (const k of G.kisiler.values()) {
    if (!k.bot || k === atan || !k.canli || !dusmanMi(k, atan)) continue;
    if (Math.hypot(k.poz[0] - o[0], k.poz[2] - o[2]) < 26) { k.ai.sonGorulen = atan.poz.slice(); k.ai.sonGorT = G.Z; }
  }
}

function parcaDogrula(k, o, x, s) {
  if (!x || !diziMi(x.d, 3) || !sayiMi(x.u)) return null;
  const d = normal(x.d), u = kenet(x.u, 0, s.menzil || 150);
  if (sayiMi(x.h) && x.h >= 0 && ['kafa', 'govde', 'bacak'].includes(x.b)) {
    const h = G.kisiler.get(x.h);
    if (h && h.canli && h !== k) {
      const c = [h.poz[0] - o[0], h.poz[1] + 0.9 - o[1], h.poz[2] - o[2]];
      const boy = c[0] * d[0] + c[1] * d[1] + c[2] * d[2];
      const dik = Math.hypot(c[0] - d[0] * boy, c[1] - d[1] * boy, c[2] - d[2] * boy);
      const hm = s.delme ? D.isinDelici(o, d, u, s.delme) : D.isinHarita(o, d, u);
      const engel = s.delme ? hm.t < u - 0.3 : hm && hm.t < u - 0.25;
      if (boy > 0 && dik < 2.4 && !engel) return { d, t: u, nokta: [o[0] + d[0] * u, o[1] + d[1] * u, o[2] + d[2] * u], n: null, kisiNo: x.h, bolge: x.b };
    }
  }
  const hm = D.isinHarita(o, d, s.menzil || 150);
  const t = hm ? hm.t : (s.menzil || 150);
  return { d, t, nokta: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n: hm ? hm.n : null, kisiNo: null, kutu: hm?.kutu };
}

export function atisDogrula(no, m) {
  const k = G.kisiler.get(no);
  if (!k || !k.canli || G.mac?.bitti || !G.mac?.basladi) return;
  const s = SILAHLAR[m.s] || null;
  if (!s || !['tarama', 'lazer', 'ray'].includes(s.tur)) return;
  if (G.Z - k.sonAtisT < (s.aralik || 0.1) * 0.6) return;
  if (!diziMi(m.o, 3) || !Array.isArray(m.p) || m.p.length > (s.sacma || 1)) return;
  const o = m.o;
  if (Math.hypot(o[0] - k.poz[0], o[1] - k.poz[1] - 1.3, o[2] - k.poz[2]) > 3.5) return;
  const parcalar = [];
  for (const x of m.p) {
    const p = parcaDogrula(k, o, x, s);
    if (!p) continue;
    if (x.sk && s.sekme && diziMi(x.sk.o, 3)) { const q = parcaDogrula(k, x.sk.o, x.sk, { ...s, menzil: s.sekme }); if (q) p.sekme = q; }
    parcalar.push(p);
  }
  k.silah = s.id;
  atisIsle(no, s, o, parcalar);
}

// ---------- botların ateşi ----------
const botGoz = (k) => [k.poz[0], k.poz[1] + (k.egik ? 1.0 : 1.55), k.poz[2]];
export function botTarama(k, s, sapma) {
  const o = botGoz(k);
  const temel = botYonu(k, sapma);
  const parcalar = [];
  for (let i = 0; i < (s.sacma || 1); i++) {
    let d = temel;
    if (s.sacma) { const a = Math.random() * 6.28, r = s.sacmaAci * Math.sqrt(Math.random()); d = normal([d[0] + Math.cos(a) * r, d[1] + Math.sin(a) * r * 0.7, d[2] + Math.sin(a + 1) * r]); }
    const p = isinTara(o, d, s.menzil || 150, k.no, false, s.delme);
    p.d = d; parcalar.push(p);
  }
  k.model?.userData.ates();
  atisIsle(k.no, s, o, parcalar);
}

export function botMermi(k, silahId, tip, m, carpan) {
  const o = botGoz(k), d = botYonu(k, 0.012);
  const bas = [o[0] + d[0] * 0.5, o[1] + d[1] * 0.5, o[2] + d[2] * 0.5];
  mermiOlustur(k.no, silahId, tip, bas, d.map(x => x * m.hiz * (tip === 'balta' || tip === 'mizrak' ? 1 : 1)).map((x, i) => i === 1 && (tip === 'balta' || tip === 'mizrak') ? x + 1.2 : x), m.yercekimi || 0, carpan, null);
}

export function botYakin(k, silahId, hedef) {
  const s = SILAH[silahId];
  yay({ k: 'ys', no: k.no, t: ['pala', 'enerjiKilici', 'balta', 'kilic'].includes(silahId) ? 2 : 0 });
  yakinGorsel({ no: k.no, t: silahId === 'pala' ? 1 : silahId === 'balta' ? 2 : 0 });
  const arka = arkadanMi(k, hedef);
  setTimeout(() => {
    if (!k.canli || !hedef.canli) return;
    const uz = Math.hypot(hedef.poz[0] - k.poz[0], hedef.poz[2] - k.poz[2]);
    if (uz > s.yakin.menzil + 0.6) return;
    yakinUygula(k, s.id, s.yakin, [[hedef.no, arka ? 1 : 0]]);
  }, s.yakin.gecikme * 1000);
}

export function botSarj(k, v) { yay({ k: 'rs', no: k.no, v: v ? 1 : 0 }); sarjGorsel(k.no, v); }

// ---------- yakın dövüş ----------
export function arkadanMi(atan, hedef) {
  const fx = -Math.sin(hedef.yaw), fz = -Math.cos(hedef.yaw);
  const dx = atan.poz[0] - hedef.poz[0], dz = atan.poz[2] - hedef.poz[2], L = Math.hypot(dx, dz) || 1;
  return (fx * dx + fz * dz) / L < -0.35;
}
function onundenMi(hedef, kaynak) {
  const fx = -Math.sin(hedef.yaw), fz = -Math.cos(hedef.yaw);
  const dx = kaynak[0] - hedef.poz[0], dz = kaynak[2] - hedef.poz[2], L = Math.hypot(dx, dz) || 1;
  return (fx * dx + fz * dz) / L > 0.35;
}

// hedefler: [[no, arka]]
export function yakinUygula(atan, silahId, y, hedefler) {
  for (const [no, arkaIddia] of hedefler) {
    const h = G.kisiler.get(no);
    if (!h || !h.canli || h === atan) continue;
    if (Math.hypot(h.poz[0] - atan.poz[0], h.poz[2] - atan.poz[2]) > y.menzil + 1.6) continue;
    const arka = arkaIddia && arkadanMi(atan, h);
    if (h.blok && SILAH[h.silah]?.blok && onundenMi(h, atan.poz) && !arka) {
      const p = [h.poz[0], h.poz[1] + 1.3, h.poz[2]];
      yay({ k: 'yh', no: h.no, p: p.map(r2), b: 1 }); yakinIsabetGorsel({ no: h.no, p, b: 1 });
      continue;
    }
    const dmg = arka ? y.arka : y.hasar;
    const p = [h.poz[0], h.poz[1] + 1.2, h.poz[2]];
    yay({ k: 'yh', no: h.no, p: p.map(r2), b: 0, a: atan.no }); yakinIsabetGorsel({ no: h.no, p, b: 0, a: atan.no });
    const d = normal([h.poz[0] - atan.poz[0], 0.2, h.poz[2] - atan.poz[2]]);
    hasarVer(no, atan.no, dmg, arka ? 'kafa' : 'govde', d, silahId);
    if (!y.cok) break;
  }
  atan.korumaT = 0;
}

export function yakinDogrula(no, m) {
  const k = G.kisiler.get(no);
  if (!k || !k.canli || !Array.isArray(m.h)) return;
  const id = m.s === -1 ? 'dipcik' : SILAHLAR[m.s]?.id;
  const y = id === 'dipcik' ? { menzil: 1.85, hasar: 45, arka: 100 } : SILAH[id]?.yakin;
  if (!y) return;
  if (G.Z - (k.sonYakinT || -9) < (y.aralik || 0.3) * 0.6) return;
  k.sonYakinT = G.Z;
  yakinUygula(k, id, y, m.h.slice(0, y.cok ? 3 : 1).filter(x => Array.isArray(x) && sayiMi(x[0])));
}

// ---------- mermiler (kurucu yetkili) ----------
let mermiSira = 1;
export function mermiOlustur(sahipNo, silahId, tip, o, v, g, carpan, lid) {
  const sahip = G.kisiler.get(sahipNo);
  if (!sahip) return;
  sahip.korumaT = 0;
  const id = 'e' + (mermiSira++);
  const s = SILAH[silahId];
  const tanimM = tip === 'balta' ? s.firlat : s.mermi;
  const m = { id, tip, sahip: sahipNo, poz: o.slice(), hiz: v.slice(), g, silah: silahId, hasar: tanimM.hasar * (carpan || 1), kafa: tanimM.kafa ?? 1.5, alan: tanimM.alan };
  if (sahip.ben && lid && G.mermiler.liste.has(lid)) { G.mermiler.kimlikDegis(lid, id); Object.assign(G.mermiler.liste.get(id), m); }
  else G.mermiler.ekle(m);
  const ag = { k: 'pr', id, t: tip, s: sahipNo, p: o.map(r3), v: v.map(r3), g };
  if (sahip.bot || sahip.ben) yay(ag);
  else { yay(ag, sahipNo); if (lid) gonder(sahipNo, { k: 'pe', lid, id }); }
  botlarDuysun(sahip, o);
}

export function mermiDogrula(no, m) {
  const k = G.kisiler.get(no);
  if (!k || !k.canli || !diziMi(m.o, 3) || !diziMi(m.v, 3)) return;
  const id = SILAHLAR[m.s]?.id;
  const s = SILAH[id];
  if (!s) return;
  const tip = m.t === 'balta' ? 'balta' : s.mermi?.tip;
  if (!tip) return;
  if (Math.hypot(m.o[0] - k.poz[0], m.o[1] - k.poz[1] - 1.3, m.o[2] - k.poz[2]) > 3) return;
  const tm = tip === 'balta' ? s.firlat : s.mermi;
  const hiz = Math.hypot(...m.v);
  if (hiz > tm.hiz * 1.15 + 2) return;
  if (G.Z - (k.sonMermiT || -9) < 0.15) return;
  k.sonMermiT = G.Z;
  const carpan = kenet(m.c ?? 1, 0.1, 1);
  mermiOlustur(no, id, tip, m.o, m.v, tm.yercekimi || 0, carpan, typeof m.lid === 'string' ? m.lid.slice(0, 12) : null);
  if (k.silah !== id && tip !== 'balta') k.silah = id;
}

// Kurucuda mermi çarpışması: harita + oyuncu kutuları
export function mermiCarpKurucu(a, b, o) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
  if (L < 1e-6) return null;
  const n = [d[0] / L, d[1] / L, d[2] / L];
  const hm = D.isinHarita(a, n, L);
  let en = hm ? { t: hm.t, n: hm.n, kutu: hm.kutu } : null;
  for (const k of G.kisiler.values()) {
    if (!k.canli || (k.no === o.sahip && o.yas < 0.3)) continue;
    if (k.no === o.sahip) continue;
    for (const bx of kisiKutulari(k)) {
      const c = D.isinKutu(a, n, bx, en ? en.t : L);
      if (c && (!en || c.t < en.t)) en = { t: c.t, kisiNo: k.no, bolge: bx.bolge };
    }
  }
  if (!en) return null;
  en.nokta = [a[0] + n[0] * en.t, a[1] + n[1] * en.t, a[2] + n[2] * en.t];
  en.yon = n;
  return en;
}

export function mermiOlayKurucu(o, c) {
  const nokta = c.nokta.map(r2);
  if (o.tip === 'plazma') {
    const m = { k: 'pv', id: o.id, p: nokta, x: 1 };
    yay(m); G.mermiler.sil(o.id); plazmaGorsel(nokta);
    if (c.kisiNo != null) hasarVer(c.kisiNo, o.sahip, o.hasar * hasarCarpani({ kafa: o.kafa }, c.bolge), c.bolge, c.yon || [0, 0, -1], o.silah, { patlama: true });
    const al = o.alan;
    for (const k of G.kisiler.values()) {
      if (!k.canli || k.no === c.kisiNo) continue;
      const mrk = [k.poz[0], k.poz[1] + 0.9, k.poz[2]];
      const uz = Math.hypot(mrk[0] - nokta[0], mrk[1] - nokta[1], mrk[2] - nokta[2]);
      if (uz > al.yaricap || !D.gorusVar([nokta[0], nokta[1] + 0.1, nokta[2]], mrk)) continue;
      let h = al.hasar * (1 - uz / al.yaricap * 0.6);
      if (k.no === o.sahip) h *= 0.35;
      hasarVer(k.no, o.sahip, h, 'govde', normal([mrk[0] - nokta[0], 0.5, mrk[2] - nokta[2]]), o.silah, { patlama: true });
    }
    return;
  }
  if (c.kisiNo != null) {
    const h = G.kisiler.get(c.kisiNo);
    // kılıçla blok: önden gelen ok ve mızrak
    if (h && h.blok && SILAH[h.silah]?.blok && onundenMi(h, o.poz.map((x, i) => x - o.hiz[i] * 0.1))) {
      yay({ k: 'pv', id: o.id, p: nokta, b: 1 }); mermiBitirGorsel({ id: o.id, p: nokta, b: 1 });
      return;
    }
    yay({ k: 'pv', id: o.id, p: nokta, h: c.kisiNo }); mermiBitirGorsel({ id: o.id, p: nokta, h: c.kisiNo });
    hasarVer(c.kisiNo, o.sahip, o.hasar * (c.bolge === 'kafa' ? o.kafa : c.bolge === 'bacak' ? 0.8 : 1), c.bolge, c.yon || [0, 0, -1], o.silah);
    // fırlatılan balta ve mızrak düşer, toplanabilir kalır
    if (o.tip === 'balta' || o.tip === 'mizrak') birak(o, [nokta[0], nokta[1] - 0.6, nokta[2]], [0, -1, 0]);
    return;
  }
  // haritaya saplandı
  if (c.kutu?.tur === 'nesne') G.mod?.haritaVurus(G.kisiler.get(o.sahip), c.kutu);
  const alinabilir = o.tip === 'balta' || o.tip === 'mizrak';
  const m = { k: 'pv', id: o.id, p: nokta, s: 1, y: (c.yon || o.hiz).map(r3), al: alinabilir ? 1 : 0, kt: c.kutu?.no ?? -1 };
  yay(m); mermiBitirGorsel(m);
}

function birak(o, p, y) {
  const id = 'b' + (mermiSira++);
  G.mermiler.ekle({ id, tip: o.tip, sahip: o.sahip, poz: p, hiz: [0, -1, 0], g: 0 });
  G.mermiler.saplan(id, p, [0, -1, 0], true);
  yay({ k: 'pr', id, t: o.tip, s: o.sahip, p: p.map(r3), v: [0, -1, 0], g: 0, sap: 1 });
}

function toplamaKontrol() {
  for (const o of G.mermiler.liste.values()) {
    if (!o.yapisti || !o.alinabilir) continue;
    for (const k of G.kisiler.values()) {
      if (!k.canli) continue;
      const uygun = o.tip === 'mizrak' ? k.donanim?.ana === 'mizrak' : k.donanim?.yakin === 'balta';
      if (!uygun) continue;
      if (Math.hypot(k.poz[0] - o.poz[0], k.poz[2] - o.poz[2]) > 1.3 || Math.abs(k.poz[1] + 0.8 - o.poz[1]) > 1.8) continue;
      if (k.bot) { if (o.tip === 'mizrak') { if (k.ai.mizrak >= 3) continue; k.ai.mizrak++; } else { if (k.ai.balta) continue; k.ai.balta = true; } }
      else if (k.ben) alGorsel(o.tip);
      else gonder(k.no, { k: 'al', t: o.tip });
      yay({ k: 'pv', id: o.id, sil: 1 }); G.mermiler.sil(o.id);
      break;
    }
  }
}

// ---------- mesajlar ----------
export function evAl(m, no) {
  const k = G.kisiler.get(no);
  if (!k) return;
  switch (m.k) {
    case 'p': {
      if (!diziMi(m.d, 7) || m.dg !== k.dogusNo) return;
      const d = m.d, s = G.harita?.sinir || D.D.sinir;
      k.poz = [kenet(d[0], s.x0 - 1, s.x1 + 1), kenet(d[1], -30, 40), kenet(d[2], s.z0 - 1, s.z1 + 1)];
      k.yaw = d[3]; k.pitch = kenet(d[4], -1.6, 1.6);
      const f = d[5];
      k.egik = !!(f & 2); k.ads = !!(f & 4); k.yerde = !!(f & 8); k.blok = !!(f & 32); k.durbun = !!(f & 64); k.sarjiyor = !!(f & 128); k.gorunmez = !!(f & 256);
      const sid = SILAHLAR[d[6]]?.id;
      if (sid && (sid === 'yumruk' || sid === k.donanim?.ana || sid === k.donanim?.yakin)) k.silah = sid;
      if (k.canli) { k.tampon.push({ t: G.Z, x: k.poz[0], y: k.poz[1], z: k.poz[2], yaw: k.yaw, pitch: k.pitch, f: bayrak(k), s: silahNo(k.silah) }); if (k.tampon.length > 40) k.tampon.shift(); }
      break;
    }
    case 'a': atisDogrula(no, m); break;
    case 'm': mermiDogrula(no, m); break;
    case 'y': yakinDogrula(no, m); break;
    case 'ys': if (k.canli) { yay({ k: 'ys', no, t: m.t | 0 }, no); yakinGorsel({ no, t: m.t | 0 }); } break;
    case 'rs': yay({ k: 'rs', no, v: m.v ? 1 : 0 }, no); sarjGorsel(no, !!m.v); break;
    case 'dl': if (k.canli) { yay({ k: 'dl', no }, no); G.ses?.doldur([k.poz[0], k.poz[1] + 1.4, k.poz[2]]); } break;
    case 'don': if (Array.isArray(m.d)) { k.donanim = { ana: m.d[0], yakin: m.d[1] }; donanimDuzelt(k); } break;
    case 'hz': k.hazir = !!m.v; lobiGonder(); break;
    case 'kr': if (typeof m.kr === 'string') { karakterDegis(k, m.kr); lobiGonder(); } break;
    case 'tk': if (takimSecimli() && G.durum === 'lobi' && (m.t === 'k' || m.t === 'm')) { k.takim = m.t; k.model?.userData.renkAyarla(TAKIM[m.t].renk); lobiGonder(); } break;
    case 'ss': if (typeof m.m === 'string') { const t = m.m.slice(0, 80); yay({ k: 'ss', no, m: t }); sohbetGoster(no, t); } break;
    case 'nb': case 'kl': case 'nr': case 'fl': G.mod?.mesaj(k, m); break;
    case 'tkO': { const r = oyundaTakimDegis(k, m.t); if (r) gonder(no, { k: 'bilgi', m: r }); break; }
  }
}

export const bayrak = (k) => (k.canli ? 1 : 0) | (k.egik ? 2 : 0) | (k.ads ? 4 : 0) | (k.yerde ? 8 : 0) | (G.Z < k.korumaT ? 16 : 0) | (k.blok ? 32 : 0) | (k.durbun ? 64 : 0) | (k.sarjiyor ? 128 : 0) | (k.gorunmez ? 256 : 0);

let gonderT = 0;
function anlikGonder() {
  if (G.rol !== 'ev' || !G.ag) return;
  const kp = G.harita?.kapiDurumu?.() ?? 0;
  for (const e of G.ag.o.values()) {
    const l = [];
    for (const k of G.kisiler.values()) if (k.no !== e.no) l.push([k.no, r2(k.poz[0]), r2(k.poz[1]), r2(k.poz[2]), r3(gonderYaw(k)), r3(k.pitch), bayrak(k), silahNo(k.silah)]);
    const kk = G.kisiler.get(e.no);
    G.ag.gonder(e.no, { k: 's', t: r3(G.Z), l, c: Math.round(kk ? Math.max(0, kk.can) : 100), kp });
  }
}

export function evGuncelle(dt) {
  const M = G.mac;
  if (M && (G.durum === 'mac' || G.durum === 'sonuc')) {
    const Md = G.mod;
    if (!M.basladi && G.Z >= M.basZ) {
      M.basladi = true;
      yay({ k: 'bs' });
      Md.basla();
    }
    if (M.basladi && !M.bitti) {
      if (Md.sureVar() && G.Z >= M.sonZ) Md.sureBitti();
      if (!M.bitti) Md.guncelle(dt);
      for (const k of G.kisiler.values()) {
        if (M.bitti) break;
        if (k.canli) {
          const cm = Md.canMax(k);
          if (Md.canYenile(k) && G.Z - k.sonHasarT > SABIT.YENI_BEKLE && k.can < cm) k.can = Math.min(cm, k.can + SABIT.YENI_HIZ * dt);
          const b = D.bolgede(k.poz[0], k.poz[1] + 0.2, k.poz[2], 'sicak');
          if (b) { k.yanikT = (k.yanikT || 0) + dt; if (k.yanikT > 0.25) { k.yanikT = 0; hasarVer(k.no, k.no, b.hasar * 0.25, 'govde', [0, 1, 0], 'sicak'); } }
          if (k.poz[1] < (G.harita.sinir.yAlt ?? -20)) oldur(k, null, false, [0, 1, 0], 'dusme');
        } else if (G.Z - k.olumT >= Md.dogusSure(k) && k.olumT > -90 && Md.dogabilir(k)) dogur(k);
        if (k.bot && !G.botDur && !Md.botDusun(k, dt)) botDusun(k, dt);
      }
      toplamaKontrol();
    }
    if (M.bitti && (simdi() - (M.bitisYerel ?? simdi())) >= SABIT.SONUC_SURE) lobiyeDon();
  }
  gonderT -= dt;
  if (gonderT <= 0) { gonderT = 0.05; anlikGonder(); }
}

// ---------- botlar ----------
function botEkle(takim) {
  let no = 10; while (G.kisiler.has(no)) no++;
  const adlar = BOT_ADLARI.filter(a => ![...G.kisiler.values()].some(b => b.ad === a));
  const ad = adlar[(Math.random() * adlar.length) | 0] || 'Bot ' + no;
  const renk = BOT_RENK[(no - 10) % BOT_RENK.length];
  const b = kisiYap(no, ad, renk, true, false);
  istatSifir(b); botHazirla(b);
  b.hazir = true;
  b.takim = takimSecimli() ? (takim || takimSec()) : null;
  if (b.takim) b.model?.userData.renkAyarla(TAKIM[b.takim].renk);
  const acik = acikSilahlar(G.oda.donemler, G.oda.kapali);
  const anaL = acik.filter(id => SILAH[id].sinif === 'ana'), yakinL = acik.filter(id => SILAH[id].sinif === 'yakin');
  b.donanim = { ana: anaL[(Math.random() * anaL.length) | 0] || null, yakin: yakinL[(Math.random() * yakinL.length) | 0] || null };
  const macta = G.durum === 'mac' && G.mac && !G.mac.bitti;
  if (macta && G.mod) G.mod.yeniOyuncu(b); // maç sırasında eklenen bot: moda göre takım / seviye
  yay({ k: 'geldi', no, ad, renk, bot: 1, tk: b.takim || null, kr: b.kr });
  if (macta) { b.olumT = G.Z - SABIT.OLUM_SURE + 0.5; G.mod?.yayinla(); }
  return b;
}
function botCikar(b) { kisiSil(b.no); yay({ k: 'gitti', no: b.no }); }

// odadaki bot sayısını ayara eşitle: serbestte toplam, takımlıda her takım için ayrı
export function botlariEsitle() {
  const oda = G.oda;
  const botlar = [...G.kisiler.values()].filter(k => k.bot);
  if (takimSecimli()) {
    const hedef = { k: kenet(oda.botK | 0, 0, BOT_SINIR.takim), m: kenet(oda.botM | 0, 0, BOT_SINIR.takim) };
    oda.botK = hedef.k; oda.botM = hedef.m;
    const say = { k: botlar.filter(b => b.takim === 'k'), m: botlar.filter(b => b.takim === 'm') };
    for (const b of botlar) if (b.takim !== 'k' && b.takim !== 'm') {
      const t = say.k.length < hedef.k ? 'k' : say.m.length < hedef.m ? 'm' : null;
      if (t) { b.takim = t; b.model?.userData.renkAyarla(TAKIM[t].renk); say[t].push(b); } else botCikar(b);
    }
    for (const t of ['k', 'm']) {
      while (say[t].length > hedef[t]) botCikar(say[t].pop());
      while (say[t].length < hedef[t]) say[t].push(botEkle(t));
    }
    oda.bot = hedef.k + hedef.m;
  } else {
    const n = kenet(oda.bot | 0, 0, BOT_SINIR.serbest); oda.bot = n;
    while (botlar.length > n) botCikar(botlar.pop());
    while (botlar.length < n) botlar.push(botEkle(null));
  }
  lobiGonder();
}
export function botlariAyarla(sayi) { G.oda.bot = sayi; botlariEsitle(); }

// serbestten takımlıya geçerken botları takımlara dengeli dağıt
export function takimBotlariHesapla() {
  const oda = G.oda;
  const insan = [...G.kisiler.values()].filter(k => !k.bot);
  const hk = insan.filter(k => k.takim === 'k').length, hm = insan.filter(k => k.takim === 'm').length;
  const bot = Math.max(oda.bot | 0, 1);
  const toplam = insan.length + bot, yari = Math.ceil(toplam / 2);
  oda.botK = kenet(yari - hk, 0, BOT_SINIR.takim);
  oda.botM = kenet(bot - oda.botK, 0, BOT_SINIR.takim);
  if (hm + oda.botM < hk + oda.botK - 1) oda.botM = kenet(hk + oda.botK - hm, 0, BOT_SINIR.takim);
}

export function takimSec() {
  let k = 0, m = 0;
  for (const x of G.kisiler.values()) { if (x.takim === 'k') k++; else if (x.takim === 'm') m++; }
  return k <= m ? 'k' : 'm';
}

export function takimlariDengele(sadeceInsan = false) {
  if (!takimSecimli()) { for (const k of G.kisiler.values()) k.takim = null; return; }
  for (const k of G.kisiler.values()) if (!k.takim && !k.bot) k.takim = takimSec();
  if (!sadeceInsan) for (const k of G.kisiler.values()) if (!k.takim) k.takim = takimSec();
}

// ---------- maç akışı ----------
export function macBaslatKurucu() {
  const oda = G.oda;
  let harita = oda.harita;
  if (harita === 'rastgele') { const l = G.haritaListesi.filter(h => h !== 'kutu'); harita = l[(Math.random() * l.length) | 0]; }
  takimlariDengele();
  for (const k of G.kisiler.values()) { k.les = 0; k.olum = 0; k.seri = 0; k.canli = false; k.olumT = -99; k.nesne = null; k.kilit = false; k.seviye = 0; istatSifir(k); }
  G.mod?.temizle();
  G.mod = modOlustur(modApi, oda);
  G.mod.hazirla();
  const basZ = G.Z + SABIT.GERI_SAYIM;
  const sure = oda.mod === 'salgin' ? (oda.salginSure || 3) * 60 : (oda.sure || 10) * 60;
  const m = { k: 'basla', oda, harita, basZ: r3(basZ), sonZ: r3(basZ + sure), t: r3(G.Z), tk: [...G.kisiler.values()].map(k => [k.no, k.takim || null]) };
  yay(m);
  G.mod.yayinla();
  return m;
}

// maç sırasında takım değiştir (Takımlı ve Eleme). Hata varsa açıklama döner.
export function oyundaTakimDegis(k, t) {
  const M = G.mac;
  if (!M || M.bitti || !takimSecimli() || (t !== 'k' && t !== 'm') || k.takim === t) return null;
  const eleme = G.oda.mod === 'eleme', faz = G.mod?.faz;
  if (eleme && k.canli && faz === 'tur') return 'Tur sürerken takım değiştiremezsin; ölünce ya da tur arasında değiştir.';
  modApi.takimDegistir(k, t);
  // canlıysa yeni takımının doğuş noktasına alınır (leş/ölüm sayılmaz); ölüyse yeni takımda doğar
  if (k.canli && M.basladi && (!eleme || faz === 'hazir')) dogur(k);
  if (eleme) G.mod?.yayinla();
  lobiGonder();
  return null;
}
// kurucu maç sırasında süreyi ya da skor sınırını değiştirdi
export function macAyarDegis(yama) {
  const M = G.mac;
  if (!M || M.bitti) return;
  const mod = G.oda.mod;
  if ('sure' in yama && (mod === 'tek' || mod === 'takim' || mod === 'silahYarisi')) M.sonZ = M.basZ + yama.sure * 60;
  if ('salginSure' in yama && mod === 'salgin') M.sonZ = M.basZ + yama.salginSure * 60;
  yay({ k: 'mz', sonZ: M.sonZ, oda: G.oda });
  if (M.basladi && 'sinir' in yama) G.mod?.bitisKontrol();
}

export function lobiyeDon() {
  G.mod?.temizle(); G.mod = null;
  for (const k of G.kisiler.values()) { k.hazir = !!k.bot || k.ben; }
  yay({ k: 'lobiDon' });
  lobiyeGec();
}
