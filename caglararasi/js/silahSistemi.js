// Çağlar Arası · Yerel oyuncunun silah mantığı (ateş, doldurma, germe, şarj, yakın dövüş)
import { SILAH } from './silahlar.js';
import { G, simdi, ileriYon, normal } from './durum.js';

const DIPCIK = { menzil: 1.85, aci: 0.5, hasar: 45, arka: 100, aralik: 0.7, gecikme: 0.1 };
const IZ_RENK = { lazer: '#5ff2ff', ray: '#d08bff', blaster: '#5ff2ff' };

export const S = {
  slotlar: [null, null, 'yumruk'], slot: 2, id: 'yumruk',
  mermi: {}, mizrak: 3, balta: true,
  sonraki: 0, tetikHazir: true, doldur: 0, doldurSure: 0, dolumTur: null, tekTekT: 0,
  kurma: 0, kurmaSure: 1, pompa: 0, isi: 0, kilit: 0, isiBekle: 0,
  sarj: 0, sarjiyor: false, germe: 0, germeTam: 0, takma: 0,
  vurus: null, vurusSure: 0.4, vurusVurdu: false, vurusTanim: null,
  firlat: null, firlatTip: null, blok: 0, atilmaKalan: 0, atilma: 0,
  ads: 0, kos: 0, cek: 1, bloom: 0, kosBekle: 0,
};
let F = {}; // oyun.js'in verdiği işlevler
export function silahBagla(f) { F = f; }

const tanim = () => SILAH[S.id];
export const silahAdi = () => tanim()?.ad || '';

// yedekSarjor: sınırlı mermi (salgın) için silah başına yedek şarjör sayısı; yoksa yedek sınırsız
export function donanimKur(ana, yakin, yedekSarjor = 0) {
  S.slotlar = [ana || null, yakin || null, 'yumruk'];
  S.mermi = {};
  S.yedek = yedekSarjor > 0 ? {} : null;
  for (const id of S.slotlar) if (id && SILAH[id].sarjor) { S.mermi[id] = SILAH[id].sarjor; if (S.yedek) S.yedek[id] = SILAH[id].sarjor * yedekSarjor; }
  S.mizrak = SILAH.mizrak.mizrakSayi; S.balta = true;
  Object.assign(S, { doldur: 0, kurma: 0, pompa: 0, isi: 0, kilit: 0, sarj: 0, sarjiyor: false, germe: 0, takma: 0, vurus: null, firlat: null, blok: 0, atilmaKalan: 0, atilma: 0, bloom: 0 });
  S.slot = -1;
  slotSec(S.slotlar[0] ? 0 : S.slotlar[1] ? 1 : 2, true);
}

export function slotSec(i, zorla = false) {
  if (i === S.slot && !zorla) return;
  const id = S.slotlar[i];
  if (!id) return;
  if (id === 'balta' && !S.balta) return;
  sarjIptal();
  S.slot = i; S.id = id;
  Object.assign(S, { doldur: 0, dolumTur: null, kurma: 0, pompa: 0, germe: 0, germeTam: 0, vurus: null, firlat: null, blok: 0 });
  const s = tanim();
  S.cek = 1; S.cekHiz = 1 / (s.cekme || (s.sinif === 'yakin' || s.tur === 'yumruk' ? 0.25 : 0.38));
  if (s.tutus === 'yay') S.takma = 0;
  G.el?.silahAyarla(id);
  G.ses?.fisek();
}

export function slotKaydir(yon) {
  for (let k = 1; k <= 3; k++) {
    const i = ((S.slot + yon * k) % 3 + 3) % 3;
    if (S.slotlar[i] && !(S.slotlar[i] === 'balta' && !S.balta)) { slotSec(i); return; }
  }
}

export function mermiAl(tip) {
  if (tip === 'mizrak') S.mizrak = Math.min(SILAH.mizrak.mizrakSayi, S.mizrak + 1);
  if (tip === 'balta') { S.balta = true; if (S.slotlar[1] === 'balta' && S.id === 'yumruk') slotSec(1); }
  G.ses?.fisek();
}

function sarjIptal() {
  if (S.sarjiyor) { S.sarjiyor = false; S.sarj = 0; S.sarjSes?.dur(); S.sarjSes = null; F.sarjBildir?.(false); }
}

export function dagilma() {
  const s = tanim(), k = G.ben;
  const d = s.dagilma || { hip: 0.01, ads: 0.002, hareket: 0.02 };
  let v = d.hip + (d.ads - d.hip) * S.ads;
  const yatay = k ? Math.hypot(k.hiz[0], k.hiz[2]) : 0;
  v += Math.min(1, yatay / 5) * (d.hareket ?? 0.02) * (1 - S.ads * 0.75);
  if (k && !k.yerde) v += 0.04;
  if (k?.egik) v *= 0.7;
  v += Math.min(d.isiMax ?? 0.05, S.bloom * (d.isi ?? 0.006)) * (1 - S.ads * 0.6);
  if (s.tutus === 'yay') v = 0.002 + (1 - S.germe) * 0.03 + yatay * 0.004 + (S.germeTam > (s.titreme || 2) ? (S.germeTam - s.titreme) * 0.02 : 0);
  return v;
}

const sarjorVar = (s) => !!s.sarjor;
function doldurBasla() {
  const s = tanim();
  if (!sarjorVar(s) || S.doldur > 0 || S.mermi[S.id] >= s.sarjor) return;
  if (S.yedek && !(S.yedek[S.id] > 0)) { G.ui?.ipucu('Yedek mermin bitti', 1.2); return; }
  if (s.tekTek) { S.dolumTur = 'tekTek'; S.doldur = 1; S.doldurSure = 1e9; S.tekTekT = s.tekTek * 0.8; }
  else { S.dolumTur = 'sarjor'; S.doldur = s.doldurma; S.doldurSure = s.doldurma; G.ses?.doldur(); }
  F.doldurBildir?.();
}

// girdi: {sol, solBas, solBirak, sag, sagBas, R, V, kos}
export function silahGuncelle(dt, girdi) {
  const s = tanim(), k = G.ben, t = simdi();
  if (!s || !k) return;
  S.cek = Math.max(0, S.cek - dt * (S.cekHiz || 3));
  S.bloom *= Math.exp(-5 * dt);
  if (S.atilmaKalan > 0) S.atilmaKalan -= dt;
  S.atilma = Math.max(0, S.atilma - dt * 4);
  // koşu ateşi engeller; ateşe basınca koşu biter
  if ((girdi.solBas || girdi.sagBas) && k.kosuyor) S.kosBekle = 0.25;
  if (S.kosBekle > 0) S.kosBekle -= dt;
  const kosuyor = k.kosuyor && S.kosBekle <= 0;
  S.kos += ((kosuyor && k.yerde ? 1 : 0) - S.kos) * Math.min(1, dt * 9);
  const hazir = S.cek < 0.35 && S.kos < 0.3;

  // nişan alma
  const adsOlur = !['yakin', 'yumruk'].includes(s.tur) && s.tutus !== 'mizrak' && !(S.doldur > 0 && S.dolumTur !== 'tekTek') && S.kurma <= 0.2 && !kosuyor;
  S.ads += (((girdi.sag && adsOlur) ? 1 : 0) - S.ads) * Math.min(1, dt * (s.durbun ? 9 : 12));
  k.ads = S.ads > 0.5;
  k.durbun = !!s.durbun && S.ads > 0.85;

  // doldurma
  if (S.doldur > 0) {
    if (S.dolumTur === 'tekTek') {
      S.tekTekT -= dt;
      if (S.tekTekT <= 0) {
        if (S.yedek) { if (!(S.yedek[S.id] > 0)) { S.doldur = 0; S.dolumTur = null; } else S.yedek[S.id]--; }
        if (S.doldur > 0) { S.mermi[S.id] = Math.min(s.sarjor, S.mermi[S.id] + 1); G.ses?.fisek(); S.tekTekT = s.tekTek; }
        if (S.mermi[S.id] >= s.sarjor) { S.doldur = 0; S.dolumTur = null; if (s.pompa) { S.pompa = 1; G.ses?.pompa(); } }
      }
      if (girdi.solBas && S.mermi[S.id] > 0) { S.doldur = 0; S.dolumTur = null; }
    } else {
      S.doldur -= dt;
      if (S.doldur <= 0) {
        S.doldur = 0; S.dolumTur = null;
        if (S.yedek) { const al = Math.min(s.sarjor - S.mermi[S.id], S.yedek[S.id] || 0); S.yedek[S.id] -= al; S.mermi[S.id] += al; }
        else S.mermi[S.id] = s.sarjor;
        if (s.tutus === 'arbalet') G.ses?.germe();
      }
    }
  }
  if (S.kurma > 0) { S.kurma -= dt / S.kurmaSure; if (S.kurma < 0) S.kurma = 0; }
  if (S.pompa > 0) S.pompa = Math.max(0, S.pompa - dt * 2.2);
  if (girdi.R) doldurBasla();

  // ısınma
  if (s.isi) {
    if (S.kilit > 0) { S.kilit -= dt; if (S.kilit <= 0) S.isi = 0.55; }
    else if (S.isiBekle > 0) S.isiBekle -= dt;
    else S.isi = Math.max(0, S.isi - s.isi.soguma * dt);
  }

  // V: hızlı dipçik
  if (girdi.V && S.vurus == null && t >= S.sonraki && s.tur !== 'yakin' && s.tur !== 'yumruk' && hazir) {
    S.vurus = 0; S.vurusSure = 0.55; S.vurusVurdu = false; S.vurusTanim = DIPCIK; S.sonraki = t + DIPCIK.aralik; G.ses?.savur(false);
    F.savurBildir?.(0);
  }
  if (S.vurus != null) {
    S.vurus += dt / S.vurusSure;
    const yk = S.vurusTanim;
    if (!S.vurusVurdu && S.vurus * S.vurusSure >= yk.gecikme) { S.vurusVurdu = true; F.yakinVur?.(yk, S.vurusTanim === DIPCIK ? 'dipcik' : S.id); }
    if (S.vurus >= 1) S.vurus = null;
  }
  if (S.firlat != null) {
    S.firlat += dt / 0.45;
    if (S.firlat >= 0.6 && !S.firlatti) { S.firlatti = true; firlatBirak(); }
    if (S.firlat >= 1) S.firlat = null;
  }

  // silah türüne göre
  if (s.tur === 'yakin' || s.tur === 'yumruk') yakinGuncelle(dt, girdi, s, t, hazir);
  else if (s.tutus === 'yay') yayGuncelle(dt, girdi, s, t, hazir);
  else if (s.tutus === 'mizrak') mizrakGuncelle(dt, girdi, s, t, hazir);
  else if (s.tur === 'ray') rayGuncelle(dt, girdi, s, t, hazir);
  else atesliGuncelle(dt, girdi, s, t, hazir);
  if (girdi.solBirak) S.tetikHazir = true;
}

function atesliGuncelle(dt, girdi, s, t, hazir) {
  const ammo = sarjorVar(s) ? S.mermi[S.id] : Infinity;
  if (!girdi.sol || !hazir || S.vurus != null || S.kurma > 0 || t < S.sonraki) return;
  if (S.doldur > 0 && S.dolumTur !== 'tekTek') return;
  if (!s.otomatik && !S.tetikHazir) return;
  if (s.isi && S.kilit > 0) { if (S.tetikHazir) { G.ses?.bos(); S.tetikHazir = false; } return; }
  if (ammo <= 0) { if (S.tetikHazir) { G.ses?.bos(); S.tetikHazir = false; doldurBasla(); } return; }
  if (S.doldur > 0) { S.doldur = 0; S.dolumTur = null; }
  S.tetikHazir = false;
  S.sonraki = t + (s.aralik || 0.15);
  if (sarjorVar(s)) S.mermi[S.id]--;
  if (s.isi) { S.isi += s.isi.atis; S.isiBekle = s.isi.bekleme; if (S.isi >= 1) { S.isi = 1; S.kilit = s.isi.kilit; G.ses?.isiKilit(); G.efekt && F.buhar?.(); } }
  if (s.kurma) { S.kurma = 1; S.kurmaSure = s.kurma; setTimeout(() => G.ses?.kurma(), 120); }
  if (s.pompa) { S.pompa = 1; setTimeout(() => G.ses?.pompa(), 160); }
  if (s.tur === 'mermi') plazmaAt(s); else taramaAt(s);
  if (sarjorVar(s) && S.mermi[S.id] === 0) {
    if (s.ping) G.ses?.ping();
    setTimeout(() => { if (G.ben?.canli && S.id === s.id && S.mermi[s.id] === 0) doldurBasla(); }, s.tutus === 'arbalet' ? 250 : 380);
  }
}

function yonVer(sapma, taban = null) {
  const k = G.ben, g = F.geriAci?.() || [0, 0];
  const yaw = k.yaw + g[1], pitch = k.pitch + g[0];
  const f = taban || ileriYon(yaw, pitch);
  const sag = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const ust = [sag[1] * f[2] - sag[2] * f[1], sag[2] * f[0] - sag[0] * f[2], sag[0] * f[1] - sag[1] * f[0]];
  const r = Math.sqrt(Math.random()) * sapma, a = Math.random() * 6.283;
  return normal([0, 1, 2].map(i => f[i] + sag[i] * r * Math.cos(a) + ust[i] * r * Math.sin(a)));
}

function taramaAt(s) {
  const o = F.goz();
  const temel = yonVer(dagilma());
  const sacma = s.sacma || 1;
  const sonuclar = [];
  for (let i = 0; i < sacma; i++) {
    const d = sacma > 1 ? yonVer(s.sacmaAci * (0.35 + Math.random() * 0.65), temel) : temel;
    const r = F.tara(o, d, s.menzil, { delme: s.delme });
    const parca = { d, ...r };
    if (s.sekme && r.kisiNo == null && r.n && r.t < s.menzil) {
      const n = r.n, dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
      const d2 = normal([d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1], d[2] - 2 * dn * n[2]]);
      const o2 = [r.nokta[0] + n[0] * 0.02, r.nokta[1] + n[1] * 0.02, r.nokta[2] + n[2] * 0.02];
      const r2 = F.tara(o2, d2, s.sekme, {});
      parca.sekme = { o: o2, d: d2, ...r2 };
    }
    sonuclar.push(parca);
  }
  S.bloom += 1;
  const gt = s.geri || [0.02, 0.01];
  F.geriTepme?.(gt[0] * (0.85 + Math.random() * 0.3) * (1 - S.ads * 0.35), (Math.random() - 0.5) * gt[1] * 2);
  G.el?.ates(s.id);
  G.ses?.silahSesi(s.ses);
  F.taramaSonuc?.(s, o, sonuclar);
}

function plazmaAt(s) {
  const o = F.goz(), d = yonVer(dagilma());
  const sag = [Math.cos(G.ben.yaw), 0, -Math.sin(G.ben.yaw)];
  const bas = [o[0] + d[0] * 0.5 + sag[0] * 0.1, o[1] + d[1] * 0.5 - 0.08, o[2] + d[2] * 0.5 + sag[2] * 0.1];
  const m = s.mermi;
  F.mermiAt?.({ s: s.id, tip: m.tip, o: bas, v: d.map(x => x * m.hiz), g: m.yercekimi, carpan: 1 });
  const gt = s.geri || [0.02, 0.01];
  F.geriTepme?.(gt[0], (Math.random() - 0.5) * gt[1] * 2);
  G.el?.ates(s.id);
  G.ses?.silahSesi(s.ses);
}

function rayGuncelle(dt, girdi, s, t, hazir) {
  if (S.sarjiyor) {
    if (!girdi.sol || !hazir || S.doldur > 0) { sarjIptal(); return; }
    S.sarj = Math.min(1, S.sarj + dt / s.sarj);
    if (S.sarj >= 1) {
      S.sarjSes?.dur(); S.sarjSes = null; S.sarjiyor = false; S.sarj = 0; F.sarjBildir?.(false);
      S.mermi[S.id]--; S.sonraki = t + s.aralik;
      taramaAt(s);
      if (S.mermi[S.id] === 0) setTimeout(() => { if (S.id === s.id && S.mermi[s.id] === 0) doldurBasla(); }, 400);
    }
    return;
  }
  if (girdi.solBas && hazir && t >= S.sonraki && S.doldur <= 0) {
    if (S.mermi[S.id] <= 0) { G.ses?.bos(); doldurBasla(); return; }
    S.sarjiyor = true; S.sarj = 0; S.sarjSes = G.ses?.sarjBasla(); F.sarjBildir?.(true);
  }
}

function yayGuncelle(dt, girdi, s, t, hazir) {
  if (S.takma > 0) { S.takma -= dt; return; }
  if (girdi.sol && hazir) {
    if (S.germe === 0) G.ses?.germe();
    S.germe = Math.min(1, S.germe + dt / s.germe);
    if (S.germe >= 1) S.germeTam += dt; else S.germeTam = 0;
  } else if (S.germe > 0) {
    if (S.germe >= 0.25 && hazir) {
      const o = F.goz(), d = yonVer(dagilma());
      const k = 0.35 + 0.65 * S.germe;
      const m = s.mermi;
      const bas = [o[0] + d[0] * 0.4, o[1] + d[1] * 0.4 - 0.03, o[2] + d[2] * 0.4];
      F.mermiAt?.({ s: s.id, tip: m.tip, o: bas, v: d.map(x => x * m.hiz * k), g: m.yercekimi, carpan: k * k });
      G.ses?.silahSesi('yay');
      G.el?.ates(s.id);
      S.takma = s.takma;
    }
    S.germe = 0; S.germeTam = 0;
  }
}

function mizrakGuncelle(dt, girdi, s, t, hazir) {
  if (girdi.solBas && hazir && S.firlat == null && t >= S.sonraki && S.mizrak > 0) {
    S.firlat = 0; S.firlatti = false; S.firlatTip = 'mizrak'; S.sonraki = t + s.aralik;
  }
}

function firlatBirak() {
  const tip = S.firlatTip;
  const s = tip === 'balta' ? SILAH.balta.firlat : SILAH.mizrak.mermi;
  const o = F.goz(), d = yonVer(0.004);
  const yaw = G.ben.yaw, sag = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const bas = [o[0] + d[0] * 0.5 + sag[0] * 0.15, o[1] + d[1] * 0.5 + 0.05, o[2] + d[2] * 0.5 + sag[2] * 0.15];
  F.mermiAt?.({ s: tip === 'balta' ? 'balta' : 'mizrak', tip, o: bas, v: [d[0] * s.hiz, d[1] * s.hiz + 1.2, d[2] * s.hiz], g: s.yercekimi, carpan: 1 });
  G.ses?.silahSesi('firlat');
  if (tip === 'mizrak') S.mizrak--;
  else { S.balta = false; setTimeout(() => { if (S.id === 'balta') slotSec(2); }, 150); }
}

function yakinGuncelle(dt, girdi, s, t, hazir) {
  // sağ tık özellikleri
  if (s.blok) S.blok += ((girdi.sag && S.vurus == null && hazir ? 1 : 0) - S.blok) * Math.min(1, dt * 14);
  else S.blok = 0;
  G.ben.blok = S.blok > 0.6;
  if (s.firlat && girdi.sagBas && S.balta && hazir && S.firlat == null && S.vurus == null) { S.firlat = 0; S.firlatti = false; S.firlatTip = 'balta'; return; }
  if (s.atilma && girdi.sagBas && S.atilmaKalan <= 0 && hazir) {
    S.atilmaKalan = s.atilma.bekleme; S.atilma = 1;
    F.atil?.(s.atilma.hiz, s.atilma.sure); G.ses?.atilma();
  }
  if (S.blok > 0.3) return;
  if ((girdi.solBas || (girdi.sol && s.tur === 'yumruk')) && hazir && S.vurus == null && t >= S.sonraki && S.firlat == null) {
    const y = s.yakin;
    S.vurus = 0; S.vurusSure = Math.max(0.3, Math.min(0.7, y.aralik * 0.95)); S.vurusVurdu = false; S.vurusTanim = y; S.sonraki = t + y.aralik;
    if (s.tur === 'yumruk' && G.el) G.el.yumrukSira = 1 - (G.el.yumrukSira || 0);
    G.ses?.savur(s.id === 'balta' || s.id === 'pala' || s.id === 'kilic', s.id === 'enerjiKilici');
    F.savurBildir?.(['pala', 'enerjiKilici', 'balta', 'kilic'].includes(s.id) ? 2 : 0);
    F.savurmaIzi?.(s.id, y, S.vurusSure);
  }
}

// HUD için
export function hudBilgi() {
  const s = tanim();
  if (!s) return { ad: '', sayi: '', alt: '' };
  let sayi = '∞', alt = '', cubuk = null, cubukRenk = null;
  if (s.tur === 'yakin' || s.tur === 'yumruk') { sayi = ''; alt = s.blok ? 'Sağ tık: blok' : s.firlat ? 'Sağ tık: fırlat' : s.atilma ? (S.atilmaKalan > 0 ? `Atılma ${Math.ceil(S.atilmaKalan)} sn` : 'Sağ tık: atıl') : ''; }
  else if (s.tutus === 'mizrak') { sayi = String(S.mizrak); alt = 'mızrak'; }
  else if (s.tutus === 'yay') { sayi = S.takma > 0 ? '…' : '1'; alt = 'ok'; cubuk = S.germe > 0 ? S.germe : null; cubukRenk = S.germe >= 1 ? '#7ee04a' : '#ffb02e'; }
  else if (s.isi) { sayi = ''; cubuk = S.isi; cubukRenk = S.kilit > 0 ? '#ff4b3a' : S.isi > 0.7 ? '#ff8a3d' : '#5ff2ff'; alt = S.kilit > 0 ? 'AŞIRI ISINDI' : 'ısı'; }
  else if (s.sarjor) { sayi = String(S.mermi[S.id] ?? 0); alt = S.yedek ? `/ ${S.yedek[S.id] ?? 0}` : '/ ∞'; }
  if (s.tur === 'ray' && S.sarjiyor) { cubuk = S.sarj; cubukRenk = '#d08bff'; }
  if (S.doldur > 0 && S.dolumTur === 'sarjor') { cubuk = 1 - S.doldur / S.doldurSure; cubukRenk = '#ffb02e'; }
  return { ad: s.ad.toLocaleUpperCase('tr'), sayi, alt, cubuk, cubukRenk, az: s.sarjor && S.mermi[S.id] <= Math.ceil(s.sarjor * 0.25) };
}

// el silahı animasyonu için durum
export function elDurumu(k, inis) {
  const s = tanim();
  return {
    ads: S.ads, kos: S.kos, cek: S.cek, hiz: Math.hypot(k.hiz[0], k.hiz[2]), yerde: k.yerde, inis,
    doldurma: S.doldur > 0 ? (S.dolumTur === 'tekTek' ? (performance.now() / 1000 % 0.5) / 0.5 : 1 - S.doldur / S.doldurSure) : (s?.tutus === 'arbalet' && S.mermi.arbalet === 0 ? 0 : null),
    dolumTur: S.dolumTur, kurma: S.kurma > 0 ? 1 - S.kurma : 0, pompa: S.pompa > 0 ? 1 - S.pompa : 0,
    isi: S.isi, kilitli: S.kilit > 0, sarj: S.sarj, vurus: S.vurus, blok: S.blok, firlat: S.firlat,
    cekme: S.germe, okHazir: S.takma <= 0, titreme: s?.titreme && S.germeTam > s.titreme ? Math.min(1, (S.germeTam - s.titreme) * 0.6) : 0,
    atilma: S.atilma, mizrak: S.mizrak,
  };
}
