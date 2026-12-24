/* Lezzet Dünyası — çizimler: yemekler, istasyonlar, mutfaklar, müşteriler (Canvas 2D, kod ile) */
(function (kok) {
'use strict';
const C = {};
const OUT = '#4a2a17';
C.OUT = OUT;

// ------------------------------------------------------------------ yardımcılar
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
C.rr = rr;
function el(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); }
C.el = el;
function lg(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0], s[1])); return g; }
function rg(c, x, y, r0, r1, stops, x1, y1) { const g = c.createRadialGradient(x, y, r0, x1 == null ? x : x1, y1 == null ? y : y1, r1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; }
C.lg = lg; C.rg = rg;
function cizgi(c, w, renk) { c.lineWidth = w; c.strokeStyle = renk || OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function doldur(c, renk) { c.fillStyle = renk; c.fill(); }
function golge(c, x, y, rx, ry, a) { el(c, x, y, rx, ry); c.fillStyle = `rgba(40,20,10,${a == null ? 0.18 : a})`; c.fill(); }
C.golge = golge;
function parlak(c, x, y, rx, ry, a, rot) { el(c, x, y, rx, ry, rot); c.fillStyle = `rgba(255,255,255,${a == null ? 0.45 : a})`; c.fill(); }
function ton(hex, k) { // k<0 koyu, k>0 açık
  let n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
C.ton = ton;
// sabit sözde rastgele (çizimler her karede aynı kalsın)
function srnd(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
C.srnd = srnd;

// ------------------------------------------------------------------ önbellek
const onbellek = new Map();
let olcek = 1;
C.olcekAyarla = function (s) { if (Math.abs(s - olcek) > 0.01) { olcek = s; onbellek.clear(); } };
// fn(c) (0,0) merkezli w x h alana çizer
C.sprite = function (c, anahtar, w, h, fn, x, y) {
  let s = onbellek.get(anahtar);
  if (!s) {
    const pad = 6;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((w + pad * 2) * olcek); cv.height = Math.ceil((h + pad * 2) * olcek);
    const cx = cv.getContext('2d');
    cx.scale(olcek, olcek); cx.translate(w / 2 + pad, h / 2 + pad);
    fn(cx);
    s = { cv, w: w + pad * 2, h: h + pad * 2 };
    onbellek.set(anahtar, s);
  }
  c.drawImage(s.cv, x - s.w / 2, y - s.h / 2, s.w, s.h);
};

// =====================================================================================
// YEMEKLER (yan görünüm: burger katmanları)
const KAT = {
  ekmekAlt(c, s) {
    const w = s, h = s * 0.26;
    c.beginPath(); c.moveTo(-w / 2, -h * 0.35); c.quadraticCurveTo(-w / 2, h * 0.6, -w * 0.32, h * 0.6);
    c.lineTo(w * 0.32, h * 0.6); c.quadraticCurveTo(w / 2, h * 0.6, w / 2, -h * 0.35); c.closePath();
    doldur(c, lg(c, 0, -h, 0, h, [[0, '#f6c477'], [1, '#c9782b']])); cizgi(c, s * 0.035);
    c.beginPath(); c.moveTo(-w / 2 + 2, -h * 0.35); c.lineTo(w / 2 - 2, -h * 0.35); c.lineWidth = s * 0.06; c.strokeStyle = '#fde2b0'; c.stroke();
  },
  ekmekUst(c, s) {
    const w = s * 1.02, h = s * 0.46;
    c.beginPath(); c.moveTo(-w / 2, h * 0.3); c.bezierCurveTo(-w / 2, -h * 0.9, w / 2, -h * 0.9, w / 2, h * 0.3);
    c.quadraticCurveTo(0, h * 0.5, -w / 2, h * 0.3); c.closePath();
    doldur(c, lg(c, 0, -h * 0.7, 0, h * 0.4, [[0, '#f9c36a'], [0.6, '#e2922f'], [1, '#b8651f']])); cizgi(c, s * 0.035);
    parlak(c, -w * 0.16, -h * 0.35, w * 0.2, h * 0.12, 0.5, -0.2);
    const r = srnd(7);
    for (let i = 0; i < 9; i++) { el(c, (r() - 0.5) * w * 0.7, -h * 0.15 - r() * h * 0.42, s * 0.025, s * 0.014, r() * 3); doldur(c, '#fff4d8'); }
  },
  kofte(c, s, durum) {
    const w = s * 0.96, h = s * 0.2;
    const renk = durum === 'yanik' ? ['#3a2a22', '#1b1310'] : durum === 'cig' ? ['#ec8f8f', '#c55a5f'] : ['#9a542b', '#5a2b14'];
    rr(c, -w / 2, -h / 2, w, h, h * 0.45); doldur(c, lg(c, 0, -h / 2, 0, h / 2, [[0, renk[0]], [1, renk[1]]])); cizgi(c, s * 0.035);
    const r = srnd(3);
    for (let i = 0; i < 7; i++) { el(c, (r() - 0.5) * w * 0.85, (r() - 0.5) * h * 0.5, s * 0.03, s * 0.015); doldur(c, durum === 'cig' ? '#f8c4c0' : 'rgba(0,0,0,0.25)'); }
  },
  peynir(c, s) {
    const w = s * 1.02, h = s * 0.06;
    c.beginPath(); c.moveTo(-w / 2, -h);
    c.lineTo(w / 2, -h); c.lineTo(w / 2 - s * 0.04, h);
    c.lineTo(w * 0.28, h); c.lineTo(w * 0.22, h + s * 0.1); c.lineTo(w * 0.16, h);
    c.lineTo(-w * 0.12, h); c.lineTo(-w * 0.2, h + s * 0.13); c.lineTo(-w * 0.28, h);
    c.lineTo(-w / 2 + s * 0.03, h); c.closePath();
    doldur(c, lg(c, 0, -h, 0, h + s * 0.1, [[0, '#ffe066'], [1, '#f5a700']])); cizgi(c, s * 0.03);
  },
  domates(c, s) {
    const w = s * 0.92, h = s * 0.08;
    rr(c, -w / 2, -h, w, h * 2, h); doldur(c, '#e53b2f'); cizgi(c, s * 0.03);
    for (let i = -2; i <= 2; i++) { el(c, i * w * 0.18, 0, s * 0.03, s * 0.022); doldur(c, '#ffd27a'); }
  },
  marul(c, s) {
    const w = s * 1.06, h = s * 0.07;
    c.beginPath(); c.moveTo(-w / 2, 0);
    for (let i = 0; i <= 12; i++) { const x = -w / 2 + (w * i) / 12; c.lineTo(x, (i % 2 ? h * 1.4 : -h * 0.6)); }
    c.lineTo(w / 2, -h); c.lineTo(-w / 2, -h); c.closePath();
    doldur(c, lg(c, 0, -h, 0, h, [[0, '#9be15d'], [1, '#4a9d2a']])); cizgi(c, s * 0.03);
  },
  ketcap(c, s) {
    const w = s * 0.8, h = s * 0.05;
    c.beginPath(); c.moveTo(-w / 2, 0);
    for (let i = 0; i <= 8; i++) { const x = -w / 2 + (w * i) / 8; c.quadraticCurveTo(x - w / 16, i % 2 ? h * 2 : -h, x, 0); }
    c.lineWidth = s * 0.07; c.strokeStyle = '#c4170f'; c.lineCap = 'round'; c.stroke();
    c.lineWidth = s * 0.025; c.strokeStyle = '#ff6a5a'; c.stroke();
  },
  et(c, s) { // ekmek arası / dürüm içinde döner eti (yan)
    const w = s * 0.92, h = s * 0.14;
    c.beginPath(); c.moveTo(-w / 2, 0);
    for (let i = 0; i <= 10; i++) { const x = -w / 2 + (w * i) / 10; c.lineTo(x, (i % 2 ? -h : -h * 0.3)); }
    c.lineTo(w / 2, h * 0.6); c.lineTo(-w / 2, h * 0.6); c.closePath();
    doldur(c, lg(c, 0, -h, 0, h, [[0, '#b4693a'], [1, '#6c3519']])); cizgi(c, s * 0.03);
  },
};
C.KAT = KAT;

// Burger katmanı yükseklikleri (yan görünüm)
const KAT_H = { kofte: 0.2, peynir: 0.09, domates: 0.12, marul: 0.1, ketcap: 0.07 };
const KAT_SIRA = ['kofte', 'peynir', 'domates', 'marul', 'ketcap'];
C.burger = function (c, s, parca, tamam, ust) {
  // alttan yukarı
  let y = s * 0.18;
  golge(c, 0, y + s * 0.12, s * 0.55, s * 0.08);
  c.save(); c.translate(0, y); KAT.ekmekAlt(c, s); c.restore();
  y -= s * 0.08;
  for (const k of KAT_SIRA) {
    const n = (parca && parca[k]) || 0;
    for (let i = 0; i < n; i++) {
      y -= s * KAT_H[k] * 0.55;
      c.save(); c.translate(0, y); KAT[k](c, s, 'pismis'); c.restore();
      y -= s * KAT_H[k] * 0.45;
    }
  }
  if (tamam || ust) { c.save(); c.translate(0, y - s * 0.12); KAT.ekmekUst(c, s); c.restore(); }
};

// ---- üstten görünen yiyecekler
const UST = {
  kofte(c, s, durum, oran) { // ızgarada üstten köfte
    const r = s * 0.42;
    golge(c, 2, 4, r * 1.02, r * 0.9, 0.3);
    el(c, 0, 0, r, r * 0.88);
    const renk = durum === 'yanik' ? ['#3d2d24', '#16100d'] : durum === 'cig' ? ['#f29a98', '#c24f57'] : ['#a35a2e', '#5b2a12'];
    doldur(c, rg(c, -r * 0.3, -r * 0.3, r * 0.1, r * 1.2, [[0, renk[0]], [1, renk[1]]])); cizgi(c, s * 0.04);
    const rn = srnd(11);
    if (durum === 'cig') {
      for (let i = 0; i < 10; i++) { el(c, (rn() - 0.5) * r * 1.4, (rn() - 0.5) * r * 1.2, r * 0.09, r * 0.05, rn() * 3); doldur(c, '#fbd0cd'); }
    } else if (durum === 'pismis') {
      c.save(); el(c, 0, 0, r * 0.95, r * 0.83); c.clip();
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.42 - r, -r); c.lineTo(i * r * 0.42 + r * 0.6, r); c.lineWidth = r * 0.14; c.strokeStyle = 'rgba(40,16,6,0.55)'; c.stroke(); }
      c.restore();
      parlak(c, -r * 0.35, -r * 0.4, r * 0.25, r * 0.1, 0.25, -0.4);
    } else {
      for (let i = 0; i < 6; i++) { el(c, (rn() - 0.5) * r, (rn() - 0.5) * r, r * 0.12, r * 0.08); doldur(c, '#5a4636'); }
    }
  },
  patatesCig(c, s) { // sepette çiğ patates
    const rn = srnd(5);
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate((rn() - 0.5) * s * 0.5, (rn() - 0.5) * s * 0.3); c.rotate((rn() - 0.5) * 1.4);
      rr(c, -s * 0.05, -s * 0.24, s * 0.1, s * 0.48, s * 0.03); doldur(c, '#fff0b8'); cizgi(c, s * 0.025);
      c.restore();
    }
  },
  patatesPismis(c, s) {
    const rn = srnd(5);
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate((rn() - 0.5) * s * 0.5, (rn() - 0.5) * s * 0.3); c.rotate((rn() - 0.5) * 1.4);
      rr(c, -s * 0.05, -s * 0.24, s * 0.1, s * 0.48, s * 0.03); doldur(c, lg(c, -s * 0.05, 0, s * 0.05, 0, [[0, '#ffd257'], [1, '#e19a26']])); cizgi(c, s * 0.025);
      c.restore();
    }
  },
  halkaCig(c, s) {
    const rn = srnd(9);
    for (let i = 0; i < 4; i++) { c.save(); c.translate((rn() - 0.5) * s * 0.4, (rn() - 0.5) * s * 0.3); el(c, 0, 0, s * 0.17, s * 0.13); c.lineWidth = s * 0.09; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.06; c.strokeStyle = '#f7ecd2'; c.stroke(); c.restore(); }
  },
  halkaPismis(c, s) {
    const rn = srnd(9);
    for (let i = 0; i < 4; i++) { c.save(); c.translate((rn() - 0.5) * s * 0.4, (rn() - 0.5) * s * 0.3); el(c, 0, 0, s * 0.17, s * 0.13); c.lineWidth = s * 0.1; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.07; c.strokeStyle = '#e8a33c'; c.stroke(); c.restore(); }
  },
};
C.UST = UST;

// ---- servis edilen / ikon yiyecekler
const YEMEK = {};
YEMEK.patates = (c, s) => { // kırmızı kutuda patates
  golge(c, 0, s * 0.42, s * 0.34, s * 0.07);
  const rn = srnd(2);
  for (let i = 0; i < 8; i++) {
    const x = -s * 0.24 + i * s * 0.068, hh = s * (0.34 + rn() * 0.14);
    rr(c, x - s * 0.035, -hh, s * 0.07, hh, s * 0.02); doldur(c, lg(c, x, 0, x + 0.1, 0, [[0, '#ffd75e'], [1, '#e9a42e']])); cizgi(c, s * 0.025);
  }
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.08); c.lineTo(s * 0.3, -s * 0.08); c.lineTo(s * 0.24, s * 0.42); c.lineTo(-s * 0.24, s * 0.42); c.closePath();
  doldur(c, lg(c, 0, -s * 0.1, 0, s * 0.42, [[0, '#f04a3f'], [1, '#b71c1c']])); cizgi(c, s * 0.035);
  c.beginPath(); c.moveTo(-s * 0.27, s * 0.12); c.quadraticCurveTo(0, s * 0.04, s * 0.27, s * 0.12); c.lineWidth = s * 0.05; c.strokeStyle = '#ffe3a1'; c.stroke();
};
YEMEK.halka = (c, s) => { // kağıt kayıkta soğan halkası
  golge(c, 0, s * 0.33, s * 0.38, s * 0.07);
  const rn = srnd(4);
  for (let i = 0; i < 4; i++) { c.save(); c.translate(-s * 0.2 + i * s * 0.13, -s * 0.04 - (i % 2) * s * 0.08); c.rotate(rn() - 0.5); el(c, 0, 0, s * 0.15, s * 0.12); c.lineWidth = s * 0.1; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.07; c.strokeStyle = '#e8a33c'; c.stroke(); c.restore(); }
  c.beginPath(); c.moveTo(-s * 0.4, s * 0.05); c.lineTo(s * 0.4, s * 0.05); c.lineTo(s * 0.3, s * 0.32); c.lineTo(-s * 0.3, s * 0.32); c.closePath();
  doldur(c, '#fbf3df'); cizgi(c, s * 0.035);
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * s * 0.12, s * 0.07); c.lineTo(i * s * 0.1, s * 0.3); c.lineWidth = s * 0.04; c.strokeStyle = '#e53935'; c.stroke(); }
};
function bardak(c, s, renk1, renk2, doluluk, kapak) {
  golge(c, 0, s * 0.45, s * 0.25, s * 0.06);
  c.beginPath(); c.moveTo(-s * 0.24, -s * 0.3); c.lineTo(s * 0.24, -s * 0.3); c.lineTo(s * 0.18, s * 0.44); c.lineTo(-s * 0.18, s * 0.44); c.closePath();
  doldur(c, lg(c, -s * 0.24, 0, s * 0.24, 0, [[0, renk1], [0.5, ton(renk1, 0.25)], [1, renk2]])); cizgi(c, s * 0.035);
  return doluluk;
}
YEMEK.kola = (c, s, d) => {
  const dol = d == null ? 1 : d;
  bardak(c, s, '#ef3b33', '#a8150f', dol);
  c.beginPath(); c.moveTo(-s * 0.22, s * 0.0); c.quadraticCurveTo(0, -s * 0.12, s * 0.22, s * 0.04); c.lineWidth = s * 0.05; c.strokeStyle = '#fff'; c.stroke();
  if (dol >= 1) {
    rr(c, -s * 0.27, -s * 0.36, s * 0.54, s * 0.08, s * 0.03); doldur(c, '#f8f8f8'); cizgi(c, s * 0.03);
    c.beginPath(); c.moveTo(s * 0.05, -s * 0.34); c.lineTo(s * 0.12, -s * 0.62); c.lineTo(s * 0.2, -s * 0.62); c.lineWidth = s * 0.07; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.045; c.strokeStyle = '#ff6b6b'; c.stroke();
  } else {
    // dolarken: köpüklü üst
    const y = -s * 0.3 + (1 - dol) * s * 0.7;
    c.save(); c.beginPath(); c.moveTo(-s * 0.24, -s * 0.3); c.lineTo(s * 0.24, -s * 0.3); c.lineTo(s * 0.18, s * 0.44); c.lineTo(-s * 0.18, s * 0.44); c.closePath(); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(-s * 0.3, -s * 0.32, s * 0.6, y + s * 0.32);
    c.restore();
  }
};
YEMEK.dondurma = (c, s, d) => {
  const dol = d == null ? 1 : d;
  golge(c, 0, s * 0.46, s * 0.12, s * 0.04);
  c.beginPath(); c.moveTo(-s * 0.2, -s * 0.05); c.lineTo(s * 0.2, -s * 0.05); c.lineTo(0, s * 0.46); c.closePath();
  doldur(c, lg(c, -s * 0.2, 0, s * 0.2, 0, [[0, '#e8b46a'], [1, '#b97a35']])); cizgi(c, s * 0.035);
  c.save(); c.clip();
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * s * 0.08 - s * 0.2, -s * 0.1); c.lineTo(i * s * 0.08 + s * 0.2, s * 0.5); c.moveTo(i * s * 0.08 + s * 0.2, -s * 0.1); c.lineTo(i * s * 0.08 - s * 0.2, s * 0.5); c.lineWidth = s * 0.015; c.strokeStyle = 'rgba(120,70,20,0.5)'; c.stroke(); }
  c.restore();
  const katlar = Math.ceil(dol * 3);
  const renk = ['#fff8ec', '#ffd1dc', '#fff8ec'];
  for (let i = 0; i < katlar; i++) {
    const y = -s * 0.1 - i * s * 0.14, w = s * (0.25 - i * 0.06);
    el(c, 0, y, w, s * 0.09); doldur(c, renk[i]); cizgi(c, s * 0.03);
  }
  if (dol >= 1) { c.beginPath(); c.moveTo(-s * 0.03, -s * 0.38); c.quadraticCurveTo(0, -s * 0.48, s * 0.04, -s * 0.4); c.lineWidth = s * 0.05; c.strokeStyle = OUT; c.stroke(); el(c, 0.02 * s, -s * 0.45, s * 0.045, s * 0.045); doldur(c, '#e53935'); cizgi(c, s * 0.02); }
};
YEMEK.ayran = (c, s) => {
  golge(c, 0, s * 0.45, s * 0.24, s * 0.06);
  c.beginPath(); c.moveTo(-s * 0.22, -s * 0.28); c.lineTo(s * 0.22, -s * 0.28); c.lineTo(s * 0.19, s * 0.44); c.lineTo(-s * 0.19, s * 0.44); c.closePath();
  doldur(c, lg(c, -s * 0.22, 0, s * 0.22, 0, [[0, '#ffffff'], [1, '#dfe8ee']])); cizgi(c, s * 0.035);
  rr(c, -s * 0.2, -s * 0.02, s * 0.4, s * 0.2, s * 0.04); doldur(c, '#2d7fd3');
  c.fillStyle = '#fff'; c.font = `700 ${s * 0.13}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AYRAN', 0, s * 0.085);
  rr(c, -s * 0.25, -s * 0.36, s * 0.5, s * 0.1, s * 0.03); doldur(c, '#e6eef3'); cizgi(c, s * 0.03);
};
YEMEK.cay = (c, s, d) => {
  const dol = d == null ? 1 : d;
  golge(c, 0, s * 0.4, s * 0.3, s * 0.07);
  el(c, 0, s * 0.36, s * 0.3, s * 0.07); doldur(c, '#e94b3c'); cizgi(c, s * 0.03); // tabak
  el(c, 0, s * 0.34, s * 0.2, s * 0.04); doldur(c, '#ff8a7a');
  // ince belli bardak
  const yol = () => { c.beginPath(); c.moveTo(-s * 0.15, -s * 0.36); c.quadraticCurveTo(-s * 0.2, -s * 0.18, -s * 0.09, -s * 0.04); c.quadraticCurveTo(-s * 0.2, s * 0.14, -s * 0.12, s * 0.32); c.lineTo(s * 0.12, s * 0.32); c.quadraticCurveTo(s * 0.2, s * 0.14, s * 0.09, -s * 0.04); c.quadraticCurveTo(s * 0.2, -s * 0.18, s * 0.15, -s * 0.36); c.closePath(); };
  yol(); doldur(c, 'rgba(255,255,255,0.55)');
  c.save(); yol(); c.clip();
  const y = s * 0.32 - dol * s * 0.62;
  c.fillStyle = lg(c, 0, y, 0, s * 0.32, [[0, '#d0461f'], [1, '#7a1d0c']]); c.fillRect(-s * 0.3, y, s * 0.6, s);
  c.restore();
  yol(); cizgi(c, s * 0.03);
  parlak(c, -s * 0.08, -s * 0.2, s * 0.025, s * 0.1, 0.6);
};
YEMEK.sicakCikolata = (c, s, d) => {
  const dol = d == null ? 1 : d;
  golge(c, 0, s * 0.42, s * 0.3, s * 0.06);
  c.beginPath(); c.arc(s * 0.27, s * 0.1, s * 0.12, -1.2, 1.2); c.lineWidth = s * 0.08; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.045; c.strokeStyle = '#f2f2f2'; c.stroke();
  rr(c, -s * 0.27, -s * 0.18, s * 0.5, s * 0.6, s * 0.1); doldur(c, lg(c, -s * 0.27, 0, s * 0.27, 0, [[0, '#ffffff'], [1, '#d6dde3']])); cizgi(c, s * 0.035);
  el(c, -s * 0.02, -s * 0.18, s * 0.25, s * 0.06); doldur(c, dol >= 0.3 ? '#6b3a1e' : '#e9e9e9'); cizgi(c, s * 0.03);
  if (dol >= 1) { for (let i = 0; i < 3; i++) { el(c, -s * 0.1 + i * s * 0.08, -s * 0.24 - (i % 2) * s * 0.06, s * 0.1, s * 0.08); doldur(c, '#fffaf0'); cizgi(c, s * 0.025); } }
  c.fillStyle = '#c0392b'; c.font = `700 ${s * 0.16}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', -s * 0.02, s * 0.15);
};
YEMEK.tost = (c, s, tur, durum) => { // üstten tost
  const w = s * 0.7, h = s * 0.62;
  golge(c, 3, 5, w * 0.55, h * 0.5, 0.25);
  const renk = durum === 'yanik' ? ['#4a3426', '#221812'] : durum === 'cig' ? ['#fff2d2', '#ead8b0'] : ['#f2b65a', '#c77a2c'];
  rr(c, -w / 2, -h / 2, w, h, s * 0.12); doldur(c, lg(c, 0, -h / 2, 0, h / 2, [[0, renk[0]], [1, renk[1]]])); cizgi(c, s * 0.035);
  rr(c, -w / 2 + s * 0.05, -h / 2 + s * 0.05, w - s * 0.1, h - s * 0.1, s * 0.09); c.lineWidth = s * 0.02; c.strokeStyle = 'rgba(120,70,20,0.35)'; c.stroke();
  if (durum === 'pismis') {
    c.save(); rr(c, -w / 2, -h / 2, w, h, s * 0.12); c.clip();
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * s * 0.12, -h); c.lineTo(i * s * 0.12 + s * 0.3, h); c.lineWidth = s * 0.03; c.strokeStyle = 'rgba(110,55,15,0.45)'; c.stroke(); }
    c.restore();
  }
  // kaşar taşması
  c.beginPath(); c.moveTo(w * 0.1, h / 2 - 1); c.quadraticCurveTo(w * 0.18, h / 2 + s * 0.08, w * 0.26, h / 2 - 1); c.fillStyle = '#ffd23a'; c.fill();
  if (tur === 'tostKarisik') { el(c, -w * 0.5, 0, s * 0.06, s * 0.1); doldur(c, '#b3261e'); cizgi(c, s * 0.02); el(c, w * 0.5, -h * 0.2, s * 0.06, s * 0.09); doldur(c, '#b3261e'); cizgi(c, s * 0.02); }
};
YEMEK.tostKasar = (c, s) => YEMEK.tost(c, s, 'tostKasar', 'pismis');
YEMEK.tostKarisik = (c, s) => YEMEK.tost(c, s, 'tostKarisik', 'pismis');

// ---- döner: lavaş, dürüm, yarım ekmek
function lavasUst(c, s) {
  el(c, 0, 0, s * 0.5, s * 0.44); doldur(c, rg(c, -s * 0.1, -s * 0.1, s * 0.05, s * 0.55, [[0, '#fbe7c0'], [1, '#e9c88c']])); cizgi(c, s * 0.03);
  const rn = srnd(21);
  for (let i = 0; i < 14; i++) { el(c, (rn() - 0.5) * s * 0.75, (rn() - 0.5) * s * 0.65, s * 0.03, s * 0.02); doldur(c, 'rgba(160,100,40,0.45)'); }
}
function ustMalzeme(c, s, m, i, n) { // tabakta üstten malzemeler (dağınık)
  const rn = srnd(31 + i * 17 + (m.charCodeAt(0) * 3));
  const say = m === 'et' ? 7 : m === 'kasar' ? 14 : m === 'sos' || m === 'harc' ? 0 : 5;
  if (m === 'sos' || m === 'harc') return; // tabana boya olarak çizilir
  for (let k = 0; k < say; k++) {
    const a = rn() * Math.PI * 2, d = Math.sqrt(rn()) * s * 0.28;
    const x = Math.cos(a) * d * 1.1, y = Math.sin(a) * d * 0.9;
    c.save(); c.translate(x, y); c.rotate(rn() * 6);
    parcaCiz(c, s, m);
    c.restore();
  }
}
function parcaCiz(c, s, m) {
  const u = s * 0.06;
  switch (m) {
    case 'et': c.beginPath(); c.moveTo(-u * 1.8, -u * 0.4); c.quadraticCurveTo(-u * 0.6, -u * 1.1, u * 0.4, -u * 0.6); c.quadraticCurveTo(u * 1.3, -u * 0.9, u * 1.8, -u * 0.3); c.quadraticCurveTo(u * 1.2, u * 0.5, u * 0.2, u * 0.4); c.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 1.8, -u * 0.4); c.closePath(); doldur(c, lg(c, 0, -u, 0, u, [[0, '#c0743a'], [1, '#7a3a16']])); cizgi(c, s * 0.012); c.beginPath(); c.moveTo(-u * 1.2, -u * 0.35); c.quadraticCurveTo(0, -u * 0.6, u * 1.2, -u * 0.35); c.lineWidth = u * 0.22; c.strokeStyle = 'rgba(255,200,150,0.45)'; c.stroke(); break;
    case 'domates': el(c, 0, 0, u * 1.2, u * 1.2); doldur(c, '#e53b2f'); cizgi(c, s * 0.012); el(c, 0, 0, u * 0.6, u * 0.6); doldur(c, '#ff9a7a'); break;
    case 'sogan': el(c, 0, 0, u * 1.1, u * 0.9); c.lineWidth = u * 0.5; c.strokeStyle = '#a24a8f'; c.stroke(); el(c, 0, 0, u * 1.1, u * 0.9); c.lineWidth = u * 0.2; c.strokeStyle = '#f4e1ee'; c.stroke(); break;
    case 'marul': c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.lineTo(Math.cos(a) * u * (i % 2 ? 1.6 : 1), Math.sin(a) * u * (i % 2 ? 1.6 : 1)); } c.closePath(); doldur(c, '#7fd34e'); cizgi(c, s * 0.012); break;
    case 'tursu': el(c, 0, 0, u * 1.5, u * 0.7); doldur(c, '#8bbf3a'); cizgi(c, s * 0.012); el(c, 0, 0, u * 0.6, u * 0.25); doldur(c, '#cfe68a'); break;
    case 'kasar': rr(c, -u * 0.9, -u * 0.25, u * 1.8, u * 0.5, u * 0.2); doldur(c, '#ffd23a'); cizgi(c, s * 0.008, '#c79300'); break;
    case 'sucuk': el(c, 0, 0, u * 1.15, u * 1.15); doldur(c, '#b3261e'); cizgi(c, s * 0.012); for (let i = 0; i < 3; i++) { el(c, (i - 1) * u * 0.45, (i % 2 - 0.5) * u * 0.5, u * 0.15, u * 0.15); doldur(c, '#f6c3b5'); } break;
    case 'kiyma': for (let i = 0; i < 3; i++) { el(c, (i - 1) * u * 0.7, (i % 2) * u * 0.5, u * 0.55, u * 0.45); doldur(c, '#7b4123'); } break;
    case 'yumurta': break; // ortaya bir tane çizilir
    case 'mantar': c.beginPath(); c.arc(0, 0, u * 1.1, Math.PI, 0); c.lineTo(u * 0.35, 0); c.lineTo(u * 0.35, u * 0.9); c.lineTo(-u * 0.35, u * 0.9); c.lineTo(-u * 0.35, 0); c.closePath(); doldur(c, '#efe2cf'); cizgi(c, s * 0.012, '#8a6a4a'); break;
    case 'biber': el(c, 0, 0, u * 1.0, u * 0.8); c.lineWidth = u * 0.45; c.strokeStyle = '#2f9e3a'; c.stroke(); break;
    case 'zeytin': el(c, 0, 0, u * 0.75, u * 0.75); c.lineWidth = u * 0.5; c.strokeStyle = '#26221f'; c.stroke(); break;
    case 'peynir': rr(c, -u, -u, u * 2, u * 2, u * 0.3); doldur(c, '#ffd23a'); cizgi(c, s * 0.012); break;
    case 'ketcap': c.beginPath(); c.moveTo(-u * 1.5, 0); c.quadraticCurveTo(0, -u, u * 1.5, 0); c.lineWidth = u * 0.6; c.strokeStyle = '#c4170f'; c.stroke(); break;
  }
}
C.parcaCiz = parcaCiz;

YEMEK.durumAcik = (c, s, parca) => { // lavaş açık, üstünde malzemeler
  golge(c, 3, 6, s * 0.5, s * 0.42, 0.22);
  lavasUst(c, s);
  let i = 0;
  for (const m of ['et', 'domates', 'sogan', 'marul', 'tursu']) { const n = (parca && parca[m]) || 0; for (let k = 0; k < n; k++) ustMalzeme(c, s, m, i++, n); }
};
YEMEK.durumSarili = (c, s, parca) => { // sarılmış dürüm (yatay)
  golge(c, 0, s * 0.2, s * 0.5, s * 0.09, 0.25);
  c.save(); c.rotate(-0.12);
  rr(c, -s * 0.48, -s * 0.16, s * 0.96, s * 0.32, s * 0.16); doldur(c, lg(c, 0, -s * 0.16, 0, s * 0.16, [[0, '#f9e2b4'], [1, '#d9ae6a']])); cizgi(c, s * 0.035);
  // uçta görünen iç
  el(c, s * 0.45, 0, s * 0.06, s * 0.15); doldur(c, '#93501f'); cizgi(c, s * 0.02);
  if (parca && parca.domates) { el(c, s * 0.45, -s * 0.06, s * 0.03, s * 0.04); doldur(c, '#e53b2f'); }
  if (parca && parca.marul) { el(c, s * 0.46, s * 0.07, s * 0.03, s * 0.04); doldur(c, '#7fd34e'); }
  // folyo ve kağıt
  rr(c, -s * 0.5, -s * 0.18, s * 0.36, s * 0.36, s * 0.1); doldur(c, lg(c, 0, -s * 0.18, 0, s * 0.18, [[0, '#ffffff'], [0.5, '#cfd6dc'], [1, '#9ea7ae']])); cizgi(c, s * 0.03);
  c.beginPath(); c.moveTo(-s * 0.2, -s * 0.18); c.lineTo(-s * 0.14, s * 0.18); c.lineWidth = s * 0.02; c.strokeStyle = 'rgba(90,90,90,0.4)'; c.stroke();
  c.restore();
  for (let i = 0; i < 4; i++) { el(c, -s * 0.05 + i * s * 0.12, -s * 0.02 - i * s * 0.012, s * 0.025, s * 0.015); doldur(c, 'rgba(160,100,40,0.5)'); }
};
YEMEK.yarimEkmek = (c, s, parca) => { // üstten açık yarım ekmek
  golge(c, 3, 6, s * 0.52, s * 0.25, 0.22);
  rr(c, -s * 0.5, -s * 0.22, s, s * 0.44, s * 0.2); doldur(c, lg(c, 0, -s * 0.22, 0, s * 0.22, [[0, '#f0b664'], [1, '#c27a2c']])); cizgi(c, s * 0.035);
  rr(c, -s * 0.42, -s * 0.12, s * 0.84, s * 0.24, s * 0.12); doldur(c, '#fbecc9');
  let i = 0;
  c.save(); rr(c, -s * 0.42, -s * 0.14, s * 0.84, s * 0.28, s * 0.12); c.clip();
  for (const m of ['et', 'domates', 'sogan', 'marul', 'tursu']) {
    const n = (parca && parca[m]) || 0;
    for (let k = 0; k < n; k++) {
      const rn = srnd(40 + i * 7);
      for (let j = 0; j < 6; j++) { c.save(); c.translate(-s * 0.34 + j * s * 0.135 + rn() * s * 0.03, (rn() - 0.5) * s * 0.1); c.rotate(rn() * 6); parcaCiz(c, s * 0.9, m); c.restore(); }
      i++;
    }
  }
  c.restore();
};

// ---- pide / pizza / lahmacun (üstten)
YEMEK.hamur = (c, s, taban, acma, parca, durum, kes) => {
  // acma: 0..1 (0: top, 1: açılmış), durum: cig | pismis | yanik
  if (acma < 1) {
    const k = 0.45 + acma * 0.55;
    golge(c, 2, s * 0.12, s * 0.28 * (1 + acma), s * 0.12, 0.2);
    if (taban === 'pideHamur') el(c, 0, 0, s * 0.24 * (1 + acma * 1.2), s * 0.2 * (1 - acma * 0.3));
    else el(c, 0, 0, s * 0.24 * (1 + acma * 0.9), s * 0.2 * (1 + acma * 0.6));
    doldur(c, rg(c, -s * 0.08, -s * 0.08, s * 0.02, s * 0.4, [[0, '#fff8ea'], [1, '#ecd5b0']])); cizgi(c, s * 0.03);
    parlak(c, -s * 0.07, -s * 0.07, s * 0.08 * k, s * 0.04 * k, 0.6);
    // un
    const rn = srnd(8); for (let i = 0; i < 10; i++) { el(c, (rn() - 0.5) * s * 0.8, (rn() - 0.5) * s * 0.5, s * 0.012, s * 0.012); doldur(c, 'rgba(255,255,255,0.8)'); }
    return;
  }
  const pis = durum === 'pismis', yan = durum === 'yanik';
  const kenar = yan ? ['#5a3b28', '#2a1a10'] : pis ? ['#f0b25a', '#b8691f'] : ['#fbeedb', '#e5cfa6'];
  const ic = yan ? '#3b2618' : pis ? '#f4cf8a' : '#fbefdc';
  golge(c, 3, 7, s * 0.5, s * 0.36, 0.22);
  let yol;
  if (taban === 'pideHamur') {
    yol = (k) => { c.beginPath(); c.moveTo(-s * 0.55 * k, 0); c.quadraticCurveTo(-s * 0.3 * k, -s * 0.27 * k, 0, -s * 0.27 * k); c.quadraticCurveTo(s * 0.3 * k, -s * 0.27 * k, s * 0.55 * k, 0); c.quadraticCurveTo(s * 0.3 * k, s * 0.27 * k, 0, s * 0.27 * k); c.quadraticCurveTo(-s * 0.3 * k, s * 0.27 * k, -s * 0.55 * k, 0); c.closePath(); };
  } else if (taban === 'lahmacunHamur') {
    yol = (k) => { el(c, 0, 0, s * 0.47 * k, s * 0.42 * k); };
  } else {
    yol = (k) => { el(c, 0, 0, s * 0.46 * k, s * 0.4 * k); };
  }
  yol(1); doldur(c, lg(c, 0, -s * 0.4, 0, s * 0.4, [[0, kenar[0]], [1, kenar[1]]])); cizgi(c, s * 0.032);
  const icK = taban === 'lahmacunHamur' ? 0.93 : 0.8;
  yol(icK); doldur(c, ic);
  c.save(); yol(icK); c.clip();
  // sos / harç
  if (parca && (parca.sos || parca.harc)) {
    yol(icK * 0.97); doldur(c, parca.harc ? (pis ? '#9c3b1e' : '#b8452a') : (pis ? '#c8361f' : '#e2452e'));
    if (parca.harc) { const rn = srnd(12); for (let i = 0; i < 30; i++) { el(c, (rn() - 0.5) * s * 0.8, (rn() - 0.5) * s * 0.7, s * 0.02, s * 0.015); doldur(c, '#6b2412'); } }
  }
  let i = 0;
  for (const m of ['kasar', 'kiyma', 'sucuk', 'mantar', 'biber', 'zeytin']) {
    const n = (parca && parca[m]) || 0;
    for (let k = 0; k < n; k++) {
      if (m === 'kasar' && pis) { const rn = srnd(70 + i); for (let j = 0; j < 9; j++) { el(c, (rn() - 0.5) * s * 0.62, (rn() - 0.5) * s * 0.45, s * 0.09, s * 0.06); doldur(c, '#ffd447'); } for (let j = 0; j < 7; j++) { el(c, (rn() - 0.5) * s * 0.6, (rn() - 0.5) * s * 0.45, s * 0.03, s * 0.02); doldur(c, '#d98a1a'); } }
      else ustMalzeme(c, s * (taban === 'pideHamur' ? 1.25 : 1.15), m, i, n);
      i++;
    }
  }
  if (parca && parca.yumurta) {
    el(c, 0, 0, s * 0.15, s * 0.11); doldur(c, pis ? '#fffdf5' : 'rgba(255,255,255,0.85)'); cizgi(c, s * 0.012, '#d8c9a8');
    el(c, 0, 0, s * 0.06, s * 0.06); doldur(c, pis ? '#f7a823' : '#ffb52e');
  }
  if (yan) { c.fillStyle = 'rgba(20,10,5,0.45)'; c.fillRect(-s, -s, s * 2, s * 2); }
  c.restore();
  // kesim çizgileri
  if (kes) {
    c.save(); yol(1); c.clip();
    c.lineWidth = s * 0.022; c.strokeStyle = 'rgba(70,35,15,0.85)';
    if (taban === 'pideHamur') {
      for (let k = 1; k <= kes; k++) { const x = -s * 0.55 + (s * 1.1 * k) / (kes + 1); c.beginPath(); c.moveTo(x, -s * 0.4); c.lineTo(x, s * 0.4); c.stroke(); }
    } else {
      for (let k = 0; k < kes; k++) { const a = (k / kes) * Math.PI; c.beginPath(); c.moveTo(-Math.cos(a) * s * 0.6, -Math.sin(a) * s * 0.6); c.lineTo(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6); c.stroke(); }
    }
    c.restore();
  }
};

// İkon: sipariş balonunda ve tarif defterinde kullanılan tek parça görsel
C.tarifIkon = function (c, tarifId, s, ek) {
  const T = (kok.VERI || {}).TARIF[tarifId];
  if (!T) return;
  if (T.tip === 'tabak' && T.taban === 'ekmek') { C.burger(c, s, T.parca, true); return; }
  if (T.tip === 'tabak' && T.taban === 'lavas') {
    c.save(); c.translate(-s * 0.04, s * 0.04); YEMEK.durumAcik(c, s * 1.02, T.parca); c.restore();
    c.save(); c.translate(s * 0.3, -s * 0.3); c.rotate(-0.5); c.scale(0.42, 0.42); YEMEK.durumSarili(c, s, null); c.restore();
    return;
  }
  if (T.tip === 'tabak' && T.taban === 'yarimEkmek') { YEMEK.yarimEkmek(c, s, T.parca); return; }
  if (T.tip === 'firin') {
    const kes = T.kesim === 'dilim' ? ((ek && ek.dilim) || 8) / 2 : T.kesim === 'parca' ? 3 : 0;
    YEMEK.hamur(c, s, T.taban, 1, T.parca, 'pismis', kes); return;
  }
  const u = T.urun;
  if (u === 'tostKasar' || u === 'tostKarisik') { YEMEK.tost(c, s, u, 'pismis'); return; }
  if (YEMEK[u]) YEMEK[u](c, s);
};

// Malzeme ikonu (kutu ve rehber için)
C.malzemeIkon = function (c, m, s) {
  switch (m) {
    case 'ekmek': c.save(); c.translate(0, s * 0.12); KAT.ekmekAlt(c, s * 0.9); c.restore(); c.save(); c.translate(0, -s * 0.05); KAT.ekmekUst(c, s * 0.9); c.restore(); return;
    case 'kofte': UST.kofte(c, s * 0.9, 'cig'); return;
    case 'et': { el(c, 0, s * 0.12, s * 0.38, s * 0.16); doldur(c, '#cfd8dc'); cizgi(c, s * 0.03); const r3 = srnd(6); for (let i = 0; i < 9; i++) { c.save(); c.translate((r3() - 0.5) * s * 0.45, s * 0.02 - r3() * s * 0.16); c.rotate((r3() - 0.5) * 1.5); parcaCiz(c, s * 1.6, 'et'); c.restore(); } return; }
    case 'peynir': c.save(); c.rotate(-0.2); rr(c, -s * 0.3, -s * 0.3, s * 0.6, s * 0.6, s * 0.05); doldur(c, lg(c, 0, -s * 0.3, 0, s * 0.3, [[0, '#ffe066'], [1, '#f5a700']])); cizgi(c, s * 0.04); for (let i = 0; i < 4; i++) { el(c, -s * 0.15 + (i % 2) * s * 0.25, -s * 0.12 + Math.floor(i / 2) * s * 0.24, s * 0.04, s * 0.04); doldur(c, '#f0a400'); } c.restore(); return;
    case 'domates': el(c, 0, s * 0.04, s * 0.34, s * 0.3); doldur(c, rg(c, -s * 0.1, -s * 0.06, s * 0.02, s * 0.36, [[0, '#ff7262'], [1, '#c4231a']])); cizgi(c, s * 0.04); c.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * s * 0.13, -s * 0.24 + Math.sin(a) * s * 0.06); c.lineTo(Math.cos(a + 0.6) * s * 0.04, -s * 0.24 + Math.sin(a + 0.6) * s * 0.02); } c.closePath(); doldur(c, '#3f9b2f'); parlak(c, -s * 0.12, -s * 0.06, s * 0.07, s * 0.04, 0.6); return;
    case 'marul': for (let i = 0; i < 3; i++) { c.save(); c.rotate((i - 1) * 0.5); el(c, 0, -s * 0.08, s * 0.16, s * 0.3); doldur(c, lg(c, 0, -s * 0.4, 0, s * 0.2, [[0, '#a6ea6a'], [1, '#4f9f2c']])); cizgi(c, s * 0.035); c.beginPath(); c.moveTo(0, s * 0.18); c.lineTo(0, -s * 0.3); c.lineWidth = s * 0.02; c.strokeStyle = '#d7f5b8'; c.stroke(); c.restore(); } return;
    case 'ketcap': rr(c, -s * 0.14, -s * 0.22, s * 0.28, s * 0.56, s * 0.08); doldur(c, lg(c, -s * 0.14, 0, s * 0.14, 0, [[0, '#f0362b'], [1, '#a5150f']])); cizgi(c, s * 0.04); c.beginPath(); c.moveTo(-s * 0.06, -s * 0.22); c.lineTo(0, -s * 0.38); c.lineTo(s * 0.06, -s * 0.22); c.closePath(); doldur(c, '#ffffff'); cizgi(c, s * 0.03); rr(c, -s * 0.1, -s * 0.02, s * 0.2, s * 0.14, s * 0.03); doldur(c, '#fff'); return;
    case 'patatesCig': for (let i = -1; i <= 1; i++) { c.save(); c.rotate(i * 0.35); el(c, 0, 0, s * 0.18, s * 0.26); doldur(c, rg(c, -s * 0.05, -s * 0.08, s * 0.02, s * 0.3, [[0, '#e8c38a'], [1, '#a7773e']])); cizgi(c, s * 0.035); c.restore(); } return;
    case 'soganCig': UST.halkaCig(c, s * 1.1); return;
    case 'lavas': c.save(); c.scale(1, 0.75); for (let i = 2; i >= 0; i--) { c.save(); c.translate(0, -i * s * 0.05); lavasUst(c, s * 0.9); c.restore(); } c.restore(); return;
    case 'yarimEkmek': c.save(); c.rotate(-0.3); rr(c, -s * 0.42, -s * 0.15, s * 0.84, s * 0.3, s * 0.15); doldur(c, lg(c, 0, -s * 0.15, 0, s * 0.15, [[0, '#f5bd6a'], [1, '#c27a2c']])); cizgi(c, s * 0.04); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.2 - s * 0.05, -s * 0.1); c.lineTo(i * s * 0.2 + s * 0.06, s * 0.08); c.lineWidth = s * 0.03; c.strokeStyle = '#a8621f'; c.stroke(); } c.restore(); return;
    case 'sogan': el(c, 0, s * 0.03, s * 0.3, s * 0.28); doldur(c, rg(c, -s * 0.08, -s * 0.05, s * 0.02, s * 0.32, [[0, '#d98ac8'], [1, '#7d2a6a']])); cizgi(c, s * 0.04); c.beginPath(); c.moveTo(0, -s * 0.25); c.lineTo(-s * 0.04, -s * 0.38); c.moveTo(0, -s * 0.25); c.lineTo(s * 0.05, -s * 0.36); c.lineWidth = s * 0.03; c.strokeStyle = '#5f9b2f'; c.stroke(); return;
    case 'tursu': for (let i = -1; i <= 1; i++) { c.save(); c.translate(i * s * 0.14, 0); c.rotate(i * 0.3); el(c, 0, 0, s * 0.09, s * 0.28); doldur(c, lg(c, -s * 0.09, 0, s * 0.09, 0, [[0, '#a9d84d'], [1, '#5c8f21']])); cizgi(c, s * 0.03); c.restore(); } return;
    case 'tostKasar': YEMEK.tost(c, s * 0.95, 'tostKasar', 'cig'); return;
    case 'tostKarisik': YEMEK.tost(c, s * 0.95, 'tostKarisik', 'cig'); return;
    case 'ayran': YEMEK.ayran(c, s * 0.9); return;
    case 'pideHamur': case 'pizzaHamur': case 'lahmacunHamur':
      c.save(); if (m === 'lahmacunHamur') { c.translate(0, -s * 0.06); for (let i = 2; i >= 0; i--) { c.save(); c.translate(0, i * s * 0.07); c.scale(1, 0.55); YEMEK.hamur(c, s * 1.15, m, 1, null, 'cig', 0); c.restore(); } }
      else if (m === 'pideHamur') { c.scale(1.25, 0.8); YEMEK.hamur(c, s * 1.1, m, 0, null, 'cig', 0); }
      else { YEMEK.hamur(c, s * 1.25, m, 0, null, 'cig', 0); }
      c.restore(); return;
    case 'sos': el(c, 0, s * 0.1, s * 0.34, s * 0.2); doldur(c, '#d6d6d6'); cizgi(c, s * 0.04); el(c, 0, s * 0.06, s * 0.28, s * 0.13); doldur(c, '#d83a22'); c.beginPath(); c.moveTo(s * 0.1, s * 0.05); c.lineTo(s * 0.34, -s * 0.35); c.lineWidth = s * 0.06; c.strokeStyle = OUT; c.stroke(); c.lineWidth = s * 0.035; c.strokeStyle = '#c68b4e'; c.stroke(); return;
    case 'kasar': c.save(); c.translate(0, s * 0.04); const rn = srnd(3); for (let i = 0; i < 16; i++) { c.save(); c.translate((rn() - 0.5) * s * 0.55, (rn() - 0.5) * s * 0.35); c.rotate(rn() * 3); rr(c, -s * 0.1, -s * 0.025, s * 0.2, s * 0.05, s * 0.02); doldur(c, '#ffd23a'); cizgi(c, s * 0.012, '#c79300'); c.restore(); } c.restore(); return;
    case 'sucuk': c.save(); c.rotate(-0.4); rr(c, -s * 0.38, -s * 0.09, s * 0.6, s * 0.18, s * 0.09); doldur(c, lg(c, 0, -s * 0.09, 0, s * 0.09, [[0, '#d84a3a'], [1, '#8a1a12']])); cizgi(c, s * 0.035); c.restore(); for (let i = 0; i < 2; i++) { c.save(); c.translate(s * 0.15 + i * s * 0.1, s * 0.12 - i * s * 0.1); parcaCiz(c, s * 2.2, 'sucuk'); c.restore(); } return;
    case 'kiyma': el(c, 0, s * 0.05, s * 0.34, s * 0.22); doldur(c, '#e6e6e6'); cizgi(c, s * 0.035); { const r2 = srnd(5); for (let i = 0; i < 18; i++) { el(c, (r2() - 0.5) * s * 0.5, s * 0.02 + (r2() - 0.5) * s * 0.22, s * 0.05, s * 0.04); doldur(c, i % 3 ? '#9b4e2a' : '#7a3a1d'); } } return;
    case 'harc': el(c, 0, s * 0.05, s * 0.34, s * 0.22); doldur(c, '#e6e6e6'); cizgi(c, s * 0.035); el(c, 0, s * 0.03, s * 0.28, s * 0.15); doldur(c, '#b8452a'); { const r2 = srnd(9); for (let i = 0; i < 14; i++) { el(c, (r2() - 0.5) * s * 0.4, s * 0.03 + (r2() - 0.5) * s * 0.14, s * 0.025, s * 0.02); doldur(c, i % 2 ? '#6b2412' : '#3f8f2f'); } } return;
    case 'yumurta': for (let i = 0; i < 2; i++) { el(c, (i - 0.5) * s * 0.28, 0, s * 0.16, s * 0.21); doldur(c, rg(c, (i - 0.5) * s * 0.28 - s * 0.05, -s * 0.06, s * 0.01, s * 0.22, [[0, '#fffaf0'], [1, '#e9d6b5']])); cizgi(c, s * 0.035); } return;
    case 'mantar': for (let i = 0; i < 2; i++) { c.save(); c.translate((i - 0.5) * s * 0.3, i * s * 0.05); rr(c, -s * 0.06, -s * 0.02, s * 0.12, s * 0.22, s * 0.04); doldur(c, '#f1e6d4'); cizgi(c, s * 0.03); c.beginPath(); c.arc(0, -s * 0.02, s * 0.17, Math.PI, 0); c.closePath(); doldur(c, lg(c, 0, -s * 0.2, 0, 0, [[0, '#d7b48c'], [1, '#a77d52']])); cizgi(c, s * 0.03); c.restore(); } return;
    case 'biber': c.save(); c.rotate(0.5); c.beginPath(); c.moveTo(-s * 0.35, -s * 0.04); c.quadraticCurveTo(0, -s * 0.18, s * 0.32, -s * 0.02); c.quadraticCurveTo(s * 0.36, s * 0.08, s * 0.2, s * 0.1); c.quadraticCurveTo(0, s * 0.12, -s * 0.35, -s * 0.04); doldur(c, lg(c, 0, -s * 0.15, 0, s * 0.1, [[0, '#56c255'], [1, '#237a2a']])); cizgi(c, s * 0.035); c.restore(); return;
    case 'zeytin': for (let i = 0; i < 5; i++) { const a = i * 1.3; el(c, Math.cos(a) * s * 0.15, Math.sin(a) * s * 0.1, s * 0.1, s * 0.08); doldur(c, rg(c, Math.cos(a) * s * 0.15 - s * 0.03, Math.sin(a) * s * 0.1 - s * 0.03, s * 0.01, s * 0.11, [[0, '#5c5450'], [1, '#141110']])); cizgi(c, s * 0.02); } return;
  }
  const T = (kok.VERI || {}).TARIF;
  const tarif = T && Object.keys(T).find(k => T[k].urun === m);
  if (tarif) C.tarifIkon(c, tarif, s);
};

// =====================================================================================
// İSTASYONLAR
C.celik = function (c, x, y, w, h, r) {
  rr(c, x, y, w, h, r);
  doldur(c, lg(c, x, y, x, y + h, [[0, '#dfe6ec'], [0.5, '#b7c2cb'], [1, '#8f9ca7']])); cizgi(c, 3);
};
C.izgara = function (c, d, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  C.celik(c, x, y, d.w, d.h, 16);
  rr(c, x + 12, y + 12, d.w - 24, d.h - 24, 10); doldur(c, '#2d3236');
  // ızgara çubukları
  c.save(); rr(c, x + 12, y + 12, d.w - 24, d.h - 24, 10); c.clip();
  c.fillStyle = rg(c, d.x, d.y + 20, 10, d.w * 0.6, [[0, 'rgba(255,110,40,0.55)'], [1, 'rgba(255,60,20,0)']]); c.fillRect(x, y, d.w, d.h);
  for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#1d2124' : '#3c4349'; c.fillRect(x + 16 + i * ((d.w - 32) / 14), y + 14, 6, d.h - 28); }
  c.restore();
  d.slotlar.forEach((s, i) => {
    el(c, s[0], s[1] + 2, 50, 40);
    if (i < kap) { c.setLineDash([7, 7]); c.strokeStyle = 'rgba(255,220,180,0.35)'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = 'rgba(0,0,0,0.55)'; c.fill(); }
  });
};
C.fritoz = function (c, d, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  C.celik(c, x, y, d.w, d.h, 14);
  rr(c, x + 10, y + 12, d.w - 20, d.h - 24, 10); doldur(c, lg(c, 0, y, 0, y + d.h, [[0, '#f2c14e'], [1, '#c98a1c']])); cizgi(c, 2);
  d.slotlar.forEach((s, i) => {
    rr(c, s[0] - 26, s[1] - 30, 52, 60, 8);
    if (i < kap) { c.strokeStyle = '#59636b'; c.lineWidth = 3; c.stroke(); c.fillStyle = 'rgba(80,60,20,0.15)'; c.fill(); }
    else { c.fillStyle = 'rgba(60,40,10,0.5)'; c.fill(); }
  });
};
C.tutucu = function (c, d, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  // ısı lambası
  rr(c, x + 10, y - 14, d.w - 20, 16, 6); doldur(c, '#5b6670'); cizgi(c, 2);
  c.fillStyle = 'rgba(255,170,60,0.25)'; c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + d.w - 16, y); c.lineTo(x + d.w, y + d.h); c.lineTo(x, y + d.h); c.closePath(); c.fill();
  rr(c, x, y + d.h - 34, d.w, 30, 8); doldur(c, lg(c, 0, y + d.h - 34, 0, y + d.h, [[0, '#dfe6ec'], [1, '#8f9ca7']])); cizgi(c, 2.5);
  d.slotlar.forEach((s, i) => { if (i >= kap) { el(c, s[0], s[1] + 22, 22, 6); doldur(c, 'rgba(0,0,0,0.25)'); } });
};
C.makine = function (c, d, kap, tur) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  if (tur === 'kola') {
    rr(c, x + 6, y, d.w - 12, d.h - 10, 16); doldur(c, lg(c, x, 0, x + d.w, 0, [[0, '#d32f2f'], [0.5, '#ef5350'], [1, '#b71c1c']])); cizgi(c, 3);
    rr(c, x + 20, y + 14, d.w - 40, 50, 10); doldur(c, '#1d1d1d'); cizgi(c, 2);
    c.fillStyle = '#fff'; c.font = '700 26px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KOLA', d.x, y + 40);
    for (let i = 0; i < 3; i++) { el(c, d.x - 30 + i * 30, y + 82, 9, 9); doldur(c, i < kap ? '#ffeb3b' : '#555'); cizgi(c, 2); }
    rr(c, x + 14, y + 100, d.w - 28, d.h - 120, 10); doldur(c, '#3a3a3a');
    d.slotlar.forEach((s, i) => { rr(c, s[0] - 10, y + 100, 20, 14, 4); doldur(c, i < kap ? '#9aa4ad' : '#555'); cizgi(c, 1.5); el(c, s[0], s[1] + 34, 24, 6); doldur(c, i < kap ? '#666' : '#4a4a4a'); });
  } else if (tur === 'dondurma') {
    rr(c, x + 6, y + 4, d.w - 12, d.h - 8, 14); doldur(c, lg(c, x, 0, x + d.w, 0, [[0, '#f8bbd0'], [0.5, '#ffe4ec'], [1, '#f48fb1']])); cizgi(c, 3);
    rr(c, x + 16, y + 12, d.w - 32, 26, 8); doldur(c, '#fff'); cizgi(c, 2);
    c.fillStyle = '#d81b60'; c.font = '700 15px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DONDURMA', d.x, y + 26);
    d.slotlar.forEach((s, i) => { rr(c, s[0] - 7, y + 40, 14, 12, 3); doldur(c, i < kap ? '#bbb' : '#777'); cizgi(c, 1.5); });
  } else if (tur === 'cay') { // semaver
    golge(c, d.x, y + d.h - 6, d.w * 0.45, 10);
    rr(c, x + 10, y + d.h - 46, d.w - 20, 34, 10); doldur(c, lg(c, 0, y + d.h - 46, 0, y + d.h, [[0, '#e9c46a'], [1, '#b8862b']])); cizgi(c, 2.5);
    c.beginPath(); c.moveTo(d.x - 56, y + d.h - 46); c.quadraticCurveTo(d.x - 70, y + 60, d.x - 36, y + 34); c.lineTo(d.x + 36, y + 34); c.quadraticCurveTo(d.x + 70, y + 60, d.x + 56, y + d.h - 46); c.closePath();
    doldur(c, lg(c, x, 0, x + d.w, 0, [[0, '#b8862b'], [0.4, '#f6d98b'], [1, '#9c6f1f']])); cizgi(c, 3);
    // demlik
    el(c, d.x, y + 22, 30, 20); doldur(c, '#f2f2f2'); cizgi(c, 2.5);
    for (let i = 0; i < 3; i++) { el(c, d.x - 14 + i * 14, y + 22, 4, 4); doldur(c, '#d32f2f'); }
    rr(c, d.x - 8, y + 92, 16, 22, 4); doldur(c, '#9c6f1f'); cizgi(c, 2);
    c.fillStyle = '#7a4f12'; c.font = '700 18px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('ÇAY', d.x, y + 76);
  } else if (tur === 'sicakCikolata') {
    rr(c, x + 6, y + 2, d.w - 12, d.h - 6, 14); doldur(c, lg(c, x, 0, x + d.w, 0, [[0, '#6d4c41'], [0.5, '#8d6e63'], [1, '#4e342e']])); cizgi(c, 3);
    rr(c, x + 18, y + 10, d.w - 36, 22, 8); doldur(c, '#fff3e0'); cizgi(c, 2);
    c.fillStyle = '#5d4037'; c.font = '700 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SICAK ÇİKOLATA', d.x, y + 22);
  }
};
C.tabakAlani = function (c, d, kap, tur) {
  // tabaklar / tahtalar
  d.slotlar.forEach((s, i) => {
    if (tur === 'tahta') {
      golge(c, s[0] + 2, s[1] + 8, 64, 52, 0.15);
      rr(c, s[0] - 64, s[1] - 58, 128, 116, 14);
      if (i < kap) { doldur(c, lg(c, 0, s[1] - 58, 0, s[1] + 58, [[0, '#e0b07a'], [1, '#b98049']])); cizgi(c, 3); c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(s[0] - 56, s[1] - 40 + k * 26); c.lineTo(s[0] + 56, s[1] - 36 + k * 26); } c.lineWidth = 1.5; c.strokeStyle = 'rgba(120,70,30,0.3)'; c.stroke(); }
      else { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fill(); }
    } else {
      golge(c, s[0] + 2, s[1] + 8, 58, 40, 0.15);
      el(c, s[0], s[1], 58, 44);
      if (i < kap) { doldur(c, rg(c, s[0] - 10, s[1] - 10, 5, 60, [[0, '#ffffff'], [1, '#dfe4e8']])); cizgi(c, 3); el(c, s[0], s[1], 42, 30); c.lineWidth = 2; c.strokeStyle = 'rgba(120,140,160,0.35)'; c.stroke(); }
      else { c.fillStyle = 'rgba(0,0,0,0.1)'; c.fill(); c.setLineDash([6, 6]); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,0.2)'; c.stroke(); c.setLineDash([]); }
    }
  });
};
C.kutu = function (c, k, b, zaman) {
  const x = k.x - k.w / 2, y = k.y - k.h / 2;
  golge(c, k.x, y + k.h - 2, k.w * 0.45, 8, 0.2);
  rr(c, x + 3, y + 12, k.w - 6, k.h - 16, 12);
  doldur(c, lg(c, 0, y, 0, y + k.h, [[0, '#f7f9fb'], [1, '#c9d2da']])); cizgi(c, 3);
  rr(c, x + 10, y + 20, k.w - 20, k.h - 52, 8); doldur(c, lg(c, 0, y + 20, 0, y + k.h - 32, [[0, '#8e9aa5'], [1, '#c7d0d8']]));
  // etiket
  rr(c, x + 8, y + k.h - 32, k.w - 16, 24, 8); doldur(c, '#fff8e8'); c.lineWidth = 1.5; c.strokeStyle = 'rgba(74,42,23,0.4)'; c.stroke();
  c.fillStyle = OUT; c.font = `600 ${k.w < 100 ? 16 : 18}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(k.ad, k.x, y + k.h - 20);
};
C.cop = function (c, d, acik) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  golge(c, d.x, y + d.h - 4, 30, 7);
  c.beginPath(); c.moveTo(x + 8, y + 26); c.lineTo(x + d.w - 8, y + 26); c.lineTo(x + d.w - 14, y + d.h - 6); c.lineTo(x + 14, y + d.h - 6); c.closePath();
  doldur(c, lg(c, x, 0, x + d.w, 0, [[0, '#6c7a86'], [0.5, '#a3b0bb'], [1, '#5d6973']])); cizgi(c, 3);
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 10 + i * (d.w - 20) / 4, y + 34); c.lineTo(x + 12 + i * (d.w - 24) / 4, y + d.h - 12); c.lineWidth = 2; c.strokeStyle = 'rgba(40,50,60,0.35)'; c.stroke(); }
  c.save(); c.translate(d.x, y + 24); if (acik) c.rotate(-0.5);
  rr(c, -d.w / 2 + 4, -10, d.w - 8, 12, 5); doldur(c, '#7f8c97'); cizgi(c, 2.5); rr(c, -8, -18, 16, 9, 3); doldur(c, '#5d6973'); cizgi(c, 2);
  c.restore();
  c.fillStyle = '#fff'; c.font = '600 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Çöp', d.x, y + d.h - 24);
};
C.donerSis = function (c, d, pismis, kap, t) {
  const x = d.x, y0 = d.y - d.h / 2 + 10, y1 = d.y + d.h / 2 - 12;
  // ısıtıcı panel
  rr(c, x - d.w / 2 - 4, y0 - 6, 24, y1 - y0 + 10, 8); doldur(c, '#5b6670'); cizgi(c, 2.5);
  for (let i = 0; i < 6; i++) { rr(c, x - d.w / 2 + 2, y0 + 8 + i * ((y1 - y0 - 20) / 6), 12, (y1 - y0 - 30) / 6, 3); doldur(c, `rgba(255,${110 + (i % 2) * 30},40,${0.8 + 0.2 * Math.sin(t * 3 + i)})`); }
  // şiş
  c.fillStyle = '#9aa4ad'; c.fillRect(x - 3, y0 - 16, 6, y1 - y0 + 26);
  // et konisi
  const ust = d.w * 0.44, alt = d.w * 0.25;
  c.beginPath(); c.moveTo(x - ust, y0 + 8); c.quadraticCurveTo(x, y0 - 6, x + ust, y0 + 8); c.lineTo(x + alt, y1); c.quadraticCurveTo(x, y1 + 8, x - alt, y1); c.closePath();
  const dolu = Math.min(1, pismis / kap);
  doldur(c, lg(c, x - ust, 0, x + ust, 0, [[0, ton('#7d3d18', -0.1)], [0.35, ton('#b9672f', dolu * 0.1)], [0.6, '#a9561f'], [1, '#5e2a0e']]));
  cizgi(c, 3);
  // katman çizgileri
  c.save(); c.beginPath(); c.moveTo(x - ust, y0 + 8); c.quadraticCurveTo(x, y0 - 6, x + ust, y0 + 8); c.lineTo(x + alt, y1); c.quadraticCurveTo(x, y1 + 8, x - alt, y1); c.closePath(); c.clip();
  for (let i = 0; i < 14; i++) { const yy = y0 + 10 + i * (y1 - y0) / 14; c.beginPath(); c.moveTo(x - ust, yy + Math.sin(i + t) * 2); c.quadraticCurveTo(x, yy + 6, x + ust, yy); c.lineWidth = 2; c.strokeStyle = 'rgba(70,30,10,0.35)'; c.stroke(); }
  // pişmiş dış kabuk parlaması
  c.fillStyle = `rgba(255,160,70,${0.12 + dolu * 0.3})`; c.fillRect(x - ust, y0 - 10, ust * 0.7, y1 - y0 + 20);
  c.restore();
  el(c, x, y0 + 2, ust * 0.95, 8); doldur(c, '#8a4a22'); cizgi(c, 2);
  rr(c, x - 22, y0 - 26, 44, 14, 5); doldur(c, '#9aa4ad'); cizgi(c, 2);
  // alt tabla
  el(c, x, y1 + 12, d.w * 0.4, 12); doldur(c, '#b7c2cb'); cizgi(c, 2.5);
  // hazır porsiyon göstergesi
  for (let i = 0; i < kap; i++) {
    const tam = pismis >= i + 1, kismi = !tam && pismis > i;
    const px = x + d.w / 2 - 12, py = y1 - 14 - i * 26;
    el(c, px, py, 11, 11); doldur(c, tam ? '#ffb74d' : '#e0e0e0'); cizgi(c, 2);
    if (kismi) { c.beginPath(); c.moveTo(px, py); c.arc(px, py, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pismis - i)); c.closePath(); doldur(c, '#ffcc80'); }
  }
};
C.tepsi = function (c, d, adet, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  golge(c, d.x, y + d.h - 6, d.w * 0.48, 10);
  rr(c, x, y + 16, d.w, d.h - 26, 12); doldur(c, lg(c, 0, y, 0, y + d.h, [[0, '#e3e9ee'], [1, '#9fabb5']])); cizgi(c, 3);
  rr(c, x + 8, y + 24, d.w - 16, d.h - 42, 8); doldur(c, '#c4ced6');
  const rn = srnd(4);
  for (let i = 0; i < adet; i++) {
    const px = x + 22 + (i % 3) * ((d.w - 44) / 2), py = y + 40 + Math.floor(i / 3) * 18;
    for (let k = 0; k < 4; k++) { c.save(); c.translate(px + (rn() - 0.5) * 14, py + (rn() - 0.5) * 8); c.rotate(rn() * 3); parcaCiz(c, 70, 'et'); c.restore(); }
  }
  c.fillStyle = OUT; c.font = '600 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`${adet}/${kap}`, d.x, y + d.h - 2);
};
C.tostMakinesi = function (c, d, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  C.celik(c, x, y, d.w, d.h, 14);
  rr(c, x + 10, y + 10, d.w - 20, d.h - 20, 10); doldur(c, '#2f3437');
  c.save(); rr(c, x + 10, y + 10, d.w - 20, d.h - 20, 10); c.clip();
  for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(x + 10 + i * 18, y); c.lineTo(x + 30 + i * 18, y + d.h); c.lineWidth = 4; c.strokeStyle = '#3d4448'; c.stroke(); }
  c.restore();
  d.slotlar.forEach((s, i) => { if (i >= kap) { rr(c, s[0] - 26, s[1] - 26, 52, 52, 8); doldur(c, 'rgba(0,0,0,0.5)'); } });
};
C.firin = function (c, d, kap, t) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  // taş kubbe
  c.beginPath(); c.moveTo(x, y + d.h); c.lineTo(x, y + 60); c.quadraticCurveTo(x, y - 20, d.x, y - 26); c.quadraticCurveTo(x + d.w, y - 20, x + d.w, y + 60); c.lineTo(x + d.w, y + d.h); c.closePath();
  doldur(c, lg(c, 0, y - 20, 0, y + d.h, [[0, '#c2643f'], [1, '#8d3f22']])); cizgi(c, 3);
  // tuğlalar
  c.save(); c.clip();
  for (let r = 0; r < 10; r++) for (let k = 0; k < 9; k++) { rr(c, x + (r % 2) * 18 + k * 36 - 10, y - 30 + r * 30, 32, 26, 4); c.lineWidth = 2; c.strokeStyle = 'rgba(70,25,10,0.35)'; c.stroke(); }
  c.restore();
  // ağız
  const ax = x + 22, ay = y + 40, aw = d.w - 44, ah = d.h - 70;
  c.beginPath(); c.moveTo(ax, ay + ah); c.lineTo(ax, ay + 30); c.quadraticCurveTo(ax, ay, ax + 30, ay); c.lineTo(ax + aw - 30, ay); c.quadraticCurveTo(ax + aw, ay, ax + aw, ay + 30); c.lineTo(ax + aw, ay + ah); c.closePath();
  doldur(c, rg(c, d.x, ay + ah, 10, aw * 0.8, [[0, '#ffb74d'], [0.35, '#d84315'], [1, '#3e1a0c']])); cizgi(c, 3);
  // alevler
  for (let i = 0; i < 5; i++) {
    const fx = ax + 20 + i * (aw - 40) / 4, fh = 18 + 8 * Math.sin(t * 6 + i * 1.7);
    c.beginPath(); c.moveTo(fx - 10, ay + ah); c.quadraticCurveTo(fx - 8, ay + ah - fh * 0.6, fx, ay + ah - fh); c.quadraticCurveTo(fx + 8, ay + ah - fh * 0.6, fx + 10, ay + ah); c.closePath();
    doldur(c, `rgba(255,${180 + i * 10},60,0.85)`);
  }
  // taban taşı
  rr(c, ax + 4, ay + ah - 8, aw - 8, 10, 4); doldur(c, '#7a5a48');
  d.slotlar.forEach((s, i) => { if (i >= kap) { el(c, s[0], s[1], 48, 30); doldur(c, 'rgba(0,0,0,0.45)'); } });
  c.fillStyle = '#fff3e0'; c.font = '700 18px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('TAŞ FIRIN', d.x, y + 18);
};
C.ayranDolabi = function (c, k) {
  const x = k.x - k.w / 2, y = k.y - k.h / 2;
  rr(c, x + 3, y + 8, k.w - 6, k.h - 12, 12); doldur(c, lg(c, 0, y, 0, y + k.h, [[0, '#e3f2fd'], [1, '#90caf9']])); cizgi(c, 3);
  rr(c, x + 10, y + 16, k.w - 20, k.h - 50, 8); doldur(c, 'rgba(255,255,255,0.6)');
  for (let i = 0; i < 3; i++) { c.save(); c.translate(x + k.w / 2 - 26 + i * 26, y + 52); YEMEK.ayran(c, 34); c.restore(); }
  rr(c, x + 8, y + k.h - 32, k.w - 16, 24, 8); doldur(c, '#fff8e8');
  c.fillStyle = OUT; c.font = `600 ${k.w < 100 ? 14 : 16}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k.ad, k.x, y + k.h - 20);
};

// =====================================================================================
// ARKA PLANLAR
C.arkaPlan = function (c, r) {
  const W = 1280, H = 720;
  // duvar
  if (r.id === 'burger') {
    c.fillStyle = lg(c, 0, 56, 0, 300, [[0, '#ffe9c7'], [1, '#ffd9a0']]); c.fillRect(0, 0, W, 320);
    // kırmızı-beyaz şerit
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#e94f37' : '#fff6e8'; c.fillRect(i * 32, 236, 32, 22); }
    c.fillStyle = '#c23a28'; c.fillRect(0, 232, W, 5); c.fillRect(0, 257, W, 5);
    // pencere
    vitrin(c, 1120, 70, 140, 140, '#9fd8ff');
    // menü panosu
    menuPanosu(c, 200, 70, 'Çıtır Burger', '#2b2b2b', '#ffd54f');
  } else if (r.id === 'doner') {
    c.fillStyle = '#e8f4f1'; c.fillRect(0, 0, W, 320);
    // çini
    for (let i = 0; i < 42; i++) for (let j = 0; j < 3; j++) cini(c, i * 32, 222 + j * 32 - 32, 32);
    c.fillStyle = '#1f6f6c'; c.fillRect(0, 186, W, 6);
    vitrin(c, 1130, 66, 130, 110, '#ffd59a');
    menuPanosu(c, 250, 66, 'Döner & Tost', '#1f4d4b', '#fff3c4');
    lamba(c, 520, 56); lamba(c, 760, 56); lamba(c, 1000, 56);
  } else {
    c.fillStyle = '#c7663f'; c.fillRect(0, 0, W, 320);
    for (let r2 = 0; r2 < 10; r2++) for (let k = 0; k < 42; k++) { rr(c, k * 36 + (r2 % 2) * 18 - 18, 50 + r2 * 26, 34, 24, 3); c.fillStyle = (k + r2) % 3 ? '#b85a36' : '#a94f2e'; c.fill(); }
    c.fillStyle = '#6d3a1f'; c.fillRect(0, 56, W, 14); c.fillRect(0, 180, W, 10);
    menuPanosu(c, 210, 76, 'Pide & Pizza', '#3e2723', '#ffe0b2');
    vitrin(c, 1130, 80, 130, 100, '#bfe6ff');
    lamba(c, 600, 56); lamba(c, 860, 56);
  }
  // kapı (sol)
  const kx = 30;
  rr(c, kx, 90, 100, 210, 10); doldur(c, r.id === 'pide' ? '#5d4037' : '#8d6e63'); cizgi(c, 4);
  rr(c, kx + 12, 104, 76, 90, 8); doldur(c, 'rgba(190,230,255,0.75)'); cizgi(c, 3);
  el(c, kx + 82, 210, 6, 6); doldur(c, '#ffd54f'); cizgi(c, 2);
  c.fillStyle = '#fff'; c.font = '700 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('GİRİŞ', kx + 50, 228);
  // servis tezgâhı
  c.fillStyle = lg(c, 0, 284, 0, 300, [[0, '#f4c27c'], [1, '#d99a4e']]); c.fillRect(0, 284, W, 16);
  c.fillStyle = lg(c, 0, 300, 0, 334, [[0, '#a8662e'], [1, '#7e4a1f']]); c.fillRect(0, 300, W, 34);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 300, W, 3);
  for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(i * 70, 304, 3, 28); }
  // mutfak tezgâhı (çelik)
  c.fillStyle = lg(c, 0, 334, 0, 574, [[0, '#d9e1e7'], [1, '#aeb9c2']]); c.fillRect(0, 334, W, 240);
  for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, 340 + i * 8, W, 1); }
  // alt raf
  c.fillStyle = lg(c, 0, 574, 0, 720, [[0, '#6d5543'], [1, '#4b3a2e']]); c.fillRect(0, 574, W, 146);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 574, W, 6);
  c.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 6; i++) c.fillRect(0, 600 + i * 22, W, 2);
};
function vitrin(c, x, y, w, h, renk) {
  rr(c, x, y, w, h, 10); doldur(c, '#7a5a44'); cizgi(c, 3);
  rr(c, x + 10, y + 10, w - 20, h - 20, 6); doldur(c, lg(c, 0, y, 0, y + h, [[0, renk], [1, ton(renk, -0.15)]]));
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x + 20, y + h - 20); c.lineTo(x + 50, y + 10); c.lineTo(x + 70, y + 10); c.lineTo(x + 40, y + h - 20); c.fill();
  c.fillStyle = '#7a5a44'; c.fillRect(x + w / 2 - 3, y + 10, 6, h - 20); c.fillRect(x + 10, y + h / 2 - 3, w - 20, 6);
}
function menuPanosu(c, x, y, baslik, zemin, yazi) {
  rr(c, x, y, 300, 130, 12); doldur(c, '#6d4c41'); cizgi(c, 4);
  rr(c, x + 10, y + 10, 280, 110, 8); doldur(c, zemin);
  c.fillStyle = yazi; c.font = '700 26px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(baslik, x + 150, y + 38);
  c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 3; i++) { c.fillRect(x + 40, y + 66 + i * 16, 150, 5); c.fillRect(x + 210, y + 66 + i * 16, 50, 5); }
}
function neon(c, x, y, s, renk) {
  c.save(); c.shadowColor = renk; c.shadowBlur = 18; c.fillStyle = renk; c.font = '700 40px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText(s, x, y); c.restore();
  c.fillStyle = '#fff'; c.font = '700 40px Fredoka, sans-serif'; c.textAlign = 'center'; c.globalAlpha = 0.6; c.fillText(s, x, y); c.globalAlpha = 1;
}
function cini(c, x, y, s) {
  c.fillStyle = '#fdfdfb'; c.fillRect(x, y, s, s);
  c.strokeStyle = '#2b8c88'; c.lineWidth = 2; c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  c.beginPath(); c.moveTo(x + s / 2, y + 4); c.quadraticCurveTo(x + s - 4, y + s / 2, x + s / 2, y + s - 4); c.quadraticCurveTo(x + 4, y + s / 2, x + s / 2, y + 4); c.fillStyle = '#2b8c88'; c.fill();
  el(c, x + s / 2, y + s / 2, 3, 3); c.fillStyle = '#d84a3a'; c.fill();
}
function lamba(c, x, y) {
  c.fillStyle = '#5d4037'; c.fillRect(x - 1, y, 2, 30);
  c.beginPath(); c.moveTo(x - 26, y + 50); c.quadraticCurveTo(x, y + 18, x + 26, y + 50); c.closePath(); doldur(c, '#c2853a'); cizgi(c, 2.5);
  el(c, x, y + 52, 10, 5); doldur(c, '#fff3b0');
  c.fillStyle = rg(c, x, y + 60, 2, 80, [[0, 'rgba(255,240,170,0.35)'], [1, 'rgba(255,240,170,0)']]); c.fillRect(x - 80, y + 40, 160, 120);
}

// =====================================================================================
// KARAKTERLER
C.karakter = function (c, k, durum, t, oran, olcekK) {
  // (0,0) baş merkezi
  const s = olcekK || 1;
  c.save(); c.scale(s, s);
  const kizgin = durum === 'kizgin' || oran < 0.2, endise = !kizgin && oran < 0.5, mutlu = durum === 'mutlu';
  const ten = kizgin && durum !== 'kizgin' ? karistir(k.ten, '#ff6b5b', 0.25) : durum === 'kizgin' ? karistir(k.ten, '#ff4a3a', 0.4) : k.ten;
  // gövde
  c.beginPath(); c.moveTo(-46, 110); c.quadraticCurveTo(-48, 46, -24, 38); c.lineTo(24, 38); c.quadraticCurveTo(48, 46, 46, 110); c.closePath();
  doldur(c, lg(c, 0, 38, 0, 110, [[0, ton(k.gomlek, 0.1)], [1, ton(k.gomlek, -0.25)]])); cizgi(c, 3.5);
  if (k.sef) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { el(c, -10 + i * 20, 56 + j * 20, 3.5, 3.5); doldur(c, '#9e9e9e'); } }
  if (k.vip) { c.beginPath(); c.moveTo(-8, 40); c.lineTo(0, 62); c.lineTo(8, 40); c.closePath(); doldur(c, '#fff'); c.beginPath(); c.moveTo(-6, 44); c.lineTo(0, 50); c.lineTo(6, 44); c.lineTo(0, 76); c.closePath(); doldur(c, '#c62828'); }
  else { c.beginPath(); c.moveTo(-14, 38); c.lineTo(0, 52); c.lineTo(14, 38); c.lineWidth = 3; c.strokeStyle = ton(k.gomlek, -0.35); c.stroke(); }
  // boyun
  rr(c, -10, 26, 20, 16, 6); doldur(c, ton(ten, -0.08));
  // saç arka
  const sac = k.sac;
  if (k.sacTip === 'uzun' || k.sacTip === 'atkuyrugu') { rr(c, -44, -20, 88, 78, 30); doldur(c, sac); cizgi(c, 3); }
  if (k.sacTip === 'kisaKiz') { rr(c, -46, -24, 92, 66, 28); doldur(c, sac); cizgi(c, 3); }
  if (k.sacTip === 'kivircik') { for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; el(c, Math.cos(a) * 40, -6 + Math.sin(a) * 38, 17, 17); doldur(c, sac); cizgi(c, 3); } }
  // kafa
  el(c, 0, 0, 40, 41); doldur(c, rg(c, -12, -14, 4, 48, [[0, ton(ten, 0.12)], [1, ton(ten, -0.08)]])); cizgi(c, 3.5);
  // kulaklar
  el(c, -40, 4, 7, 10); doldur(c, ten); cizgi(c, 3); el(c, 40, 4, 7, 10); doldur(c, ten); cizgi(c, 3);
  // saç ön
  if (k.sacTip === 'kisa' || k.sacTip === 'kisaKiz' || k.sacTip === 'uzun' || k.sacTip === 'atkuyrugu') {
    c.beginPath(); c.moveTo(-40, -2); c.quadraticCurveTo(-44, -42, 0, -44); c.quadraticCurveTo(44, -42, 40, -2);
    c.quadraticCurveTo(34, -22, 12, -24); c.quadraticCurveTo(-4, -14, -18, -26); c.quadraticCurveTo(-34, -18, -40, -2); c.closePath();
    doldur(c, sac); cizgi(c, 3);
  }
  if (k.sacTip === 'topuz') { el(c, 0, -46, 16, 13); doldur(c, sac); cizgi(c, 3); c.beginPath(); c.moveTo(-40, -2); c.quadraticCurveTo(-42, -40, 0, -42); c.quadraticCurveTo(42, -40, 40, -2); c.quadraticCurveTo(20, -30, -40, -2); doldur(c, sac); cizgi(c, 3); }
  if (k.sacTip === 'atkuyrugu') { c.beginPath(); c.moveTo(34, -22); c.quadraticCurveTo(70, -10, 56, 40); c.quadraticCurveTo(48, 6, 30, -6); c.closePath(); doldur(c, sac); cizgi(c, 3); }
  if (k.sacTip === 'kel') { c.beginPath(); c.moveTo(-40, 6); c.quadraticCurveTo(-42, -16, -30, -24); c.lineTo(-30, 2); c.closePath(); doldur(c, sac); c.beginPath(); c.moveTo(40, 6); c.quadraticCurveTo(42, -16, 30, -24); c.lineTo(30, 2); c.closePath(); doldur(c, sac); parlak(c, -12, -26, 12, 6, 0.4, -0.3); }
  if (k.sacTip === 'kivircik') { for (let i = 0; i < 6; i++) { el(c, -30 + i * 12, -34 + Math.abs(i - 2.5) * 3, 11, 10); doldur(c, sac); cizgi(c, 2.5); } }
  if (k.sacTip === 'sapka' || k.sacTip === 'baret') {
    const renk = k.sapka;
    c.beginPath(); c.moveTo(-42, -10); c.quadraticCurveTo(-42, -50, 0, -50); c.quadraticCurveTo(42, -50, 42, -10); c.closePath(); doldur(c, renk); cizgi(c, 3);
    if (k.sacTip === 'sapka') { c.beginPath(); c.moveTo(-6, -12); c.quadraticCurveTo(30, -18, 54, -6); c.quadraticCurveTo(30, -2, -6, -6); c.closePath(); doldur(c, ton(renk, -0.2)); cizgi(c, 3); }
    else { rr(c, -50, -14, 100, 8, 4); doldur(c, ton(renk, -0.1)); cizgi(c, 3); rr(c, -6, -50, 12, 36, 4); doldur(c, ton(renk, 0.2)); }
  }
  if (k.sacTip2 === 'hasir') { el(c, 0, -30, 58, 12); doldur(c, k.sapka); cizgi(c, 3); c.beginPath(); c.moveTo(-30, -32); c.quadraticCurveTo(-30, -62, 0, -62); c.quadraticCurveTo(30, -62, 30, -32); c.closePath(); doldur(c, k.sapka); cizgi(c, 3); rr(c, -30, -40, 60, 8, 2); doldur(c, '#c0392b'); }
  if (k.sacTip === 'bere') { el(c, 6, -34, 46, 18, -0.15); doldur(c, k.sapka); cizgi(c, 3); rr(c, 2, -56, 6, 10, 2); doldur(c, k.sapka); }
  if (k.sacTip === 'sefsapka') {
    rr(c, -34, -46, 68, 22, 6); doldur(c, '#fff'); cizgi(c, 3);
    for (let i = 0; i < 3; i++) { el(c, -22 + i * 22, -64, 22, 22); doldur(c, '#fff'); cizgi(c, 3); }
    rr(c, -33, -54, 66, 16, 4); doldur(c, '#fff');
  }
  // yüz
  const goz = Math.sin(t * 1.3 + k.id.length) > 0.97 ? 'kapali' : 'acik';
  const gy = 2;
  if (mutlu) { c.beginPath(); c.arc(-14, gy + 4, 7, Math.PI * 1.1, Math.PI * 1.9); c.arc(14, gy + 4, 7, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); }
  else if (goz === 'kapali') { c.beginPath(); c.moveTo(-20, gy); c.lineTo(-8, gy); c.moveTo(8, gy); c.lineTo(20, gy); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); }
  else { for (const sx of [-14, 14]) { el(c, sx, gy, 7.5, 9); doldur(c, '#fff'); cizgi(c, 2.5); el(c, sx + (kizgin ? 0 : 1), gy + 1.5, 4, 5); doldur(c, '#2b1a10'); el(c, sx + 2, gy - 1, 1.6, 1.6); doldur(c, '#fff'); } }
  // kaşlar
  c.beginPath();
  if (kizgin) { c.moveTo(-22, -16); c.lineTo(-7, -9); c.moveTo(22, -16); c.lineTo(7, -9); }
  else if (endise) { c.moveTo(-21, -10); c.lineTo(-8, -15); c.moveTo(21, -10); c.lineTo(8, -15); }
  else { c.moveTo(-21, -14); c.quadraticCurveTo(-14, -18, -7, -14); c.moveTo(21, -14); c.quadraticCurveTo(14, -18, 7, -14); }
  c.lineWidth = 4; c.strokeStyle = k.sacTip === 'kel' || k.sac === '#ffffff' ? '#6d5a4c' : ton(k.sac, -0.1); c.stroke();
  if (k.gozluk) { el(c, -14, gy, 11, 10); c.lineWidth = 2.5; c.strokeStyle = '#333'; c.stroke(); el(c, 14, gy, 11, 10); c.stroke(); c.beginPath(); c.moveTo(-3, gy); c.lineTo(3, gy); c.stroke(); }
  // yanaklar
  el(c, -24, 16, 7, 4.5); doldur(c, 'rgba(255,120,120,0.35)'); el(c, 24, 16, 7, 4.5); doldur(c, 'rgba(255,120,120,0.35)');
  // burun
  c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(4, 14, -1, 15); c.lineWidth = 2.5; c.strokeStyle = ton(ten, -0.35); c.stroke();
  // bıyık
  if (k.biyik) { c.beginPath(); c.moveTo(-16, 20); c.quadraticCurveTo(-8, 14, 0, 18); c.quadraticCurveTo(8, 14, 16, 20); c.quadraticCurveTo(8, 24, 0, 21); c.quadraticCurveTo(-8, 24, -16, 20); doldur(c, k.sac === '#ffffff' ? '#e0e0e0' : ton(k.sac, -0.1)); }
  // ağız
  c.beginPath();
  if (mutlu) { c.moveTo(-12, 22); c.quadraticCurveTo(0, 36, 12, 22); c.closePath(); doldur(c, '#7a2a1a'); c.beginPath(); c.moveTo(-6, 28); c.quadraticCurveTo(0, 33, 6, 28); c.lineWidth = 3; c.strokeStyle = '#ff8a80'; c.stroke(); }
  else if (kizgin) { c.moveTo(-11, 29); c.quadraticCurveTo(0, 20, 11, 29); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); }
  else if (endise) { c.moveTo(-9, 26); c.lineTo(9, 25); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); }
  else { c.moveTo(-10, 23); c.quadraticCurveTo(0, 30, 10, 23); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); }
  if (durum === 'kizgin') { // buhar
    for (let i = 0; i < 2; i++) { const yy = -54 - ((t * 40 + i * 14) % 26); c.globalAlpha = 0.7; el(c, -26 + i * 52, yy, 8, 6); doldur(c, '#fff'); c.globalAlpha = 1; }
  }
  c.restore();
};
function karistir(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) * (1 - k) + (pb >> 16) * k) | 0, g = (((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k) | 0, bb = ((pa & 255) * (1 - k) + (pb & 255) * k) | 0;
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bb).toString(16).slice(1);
}
C.karistir = karistir;

// =====================================================================================
// ARAYÜZ PARÇALARI
C.altin = function (c, x, y, r) {
  el(c, x, y + r * 0.15, r, r * 0.95); doldur(c, '#c98a00');
  el(c, x, y, r, r * 0.95); doldur(c, rg(c, x - r * 0.3, y - r * 0.3, r * 0.1, r * 1.1, [[0, '#fff1a8'], [0.5, '#ffd23a'], [1, '#e0a100']])); cizgi(c, Math.max(1.5, r * 0.12), '#8a5a00');
  el(c, x, y, r * 0.62, r * 0.58); c.lineWidth = Math.max(1, r * 0.08); c.strokeStyle = 'rgba(160,100,0,0.6)'; c.stroke();
  c.fillStyle = '#b07800'; c.font = `700 ${r * 0.9}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Ç', x, y + r * 0.05);
};
C.yildiz = function (c, x, y, r, dolu) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  c.closePath();
  doldur(c, dolu ? lg(c, x, y - r, x, y + r, [[0, '#fff176'], [1, '#ffb300']]) : 'rgba(255,255,255,0.35)'); cizgi(c, Math.max(2, r * 0.14), dolu ? '#8a5a00' : 'rgba(74,42,23,0.45)');
};
C.kalp = function (c, x, y, r, renk) {
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
  c.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  doldur(c, renk); cizgi(c, 2);
};
C.ok = function (c, x, y, t) { // ipucu oku (aşağı bakan)
  const yy = y - 18 - Math.abs(Math.sin(t * 5)) * 14;
  c.save(); c.translate(x, yy);
  c.beginPath(); c.moveTo(-14, -34); c.lineTo(14, -34); c.lineTo(14, -12); c.lineTo(26, -12); c.lineTo(0, 12); c.lineTo(-26, -12); c.lineTo(-14, -12); c.closePath();
  doldur(c, lg(c, 0, -34, 0, 12, [[0, '#7cff6b'], [1, '#2ebd3a']])); cizgi(c, 4, '#145c1b');
  c.restore();
};
C.isaretEl = function (c, x, y, t, bas) { // öğretici el
  c.save(); c.translate(x, y); const s = bas ? 0.9 : 1; c.scale(s, s); c.rotate(-0.35);
  // işaret parmağı
  rr(c, -7, -6, 14, 40, 7); doldur(c, '#ffe0c2'); cizgi(c, 3);
  rr(c, -24, 24, 48, 44, 16); doldur(c, '#ffe0c2'); cizgi(c, 3);
  for (let i = 0; i < 3; i++) { rr(c, 4 + i * 6 - 18 + 12, 18, 12, 16, 6); doldur(c, '#ffe0c2'); cizgi(c, 2.5); }
  rr(c, -28, 54, 56, 22, 8); doldur(c, '#4fc3f7'); cizgi(c, 3);
  c.restore();
};
C.ilerleme = function (c, x, y, r, oran, renk, kalin) { // dairesel ilerleme
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.lineWidth = (kalin || 7) + 3; c.strokeStyle = 'rgba(40,20,10,0.45)'; c.stroke();
  c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, oran))); c.lineWidth = kalin || 7; c.strokeStyle = renk; c.lineCap = 'round'; c.stroke();
};

C.YEMEK = YEMEK;
kok.CIZIM = C;
kok.CIZIM_YEMEK = YEMEK;
})(window);
