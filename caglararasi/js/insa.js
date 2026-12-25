// Çağlar Arası · Harita inşa yardımcıları: dokular, birleştirici yapıcı, ortak süsler
import * as THREE from 'three';
import { HAFIF } from './durum.js';

// ---------- rastgele ----------
export function rng(tohum = 1) {
  let a = tohum >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ---------- dokular ----------
const dokuOnbellek = new Map();
function tuvalDoku(anahtar, boyut, ciz, { tekrar = true, srgb = true } = {}) {
  if (dokuOnbellek.has(anahtar)) return dokuOnbellek.get(anahtar);
  // hafif sürüm: dokular küçük (ekran kartı belleği ~16 kat az); yazılar okunur kalsın diye biraz daha büyük
  if (HAFIF) boyut = Math.min(boyut, anahtar.startsWith('yazi') ? 256 : 128);
  const cv = document.createElement('canvas'); cv.width = cv.height = boyut;
  const g = cv.getContext('2d');
  ciz(g, boyut, rng(anahtar.length * 977 + boyut));
  const t = new THREE.CanvasTexture(cv);
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = HAFIF ? 1 : 8;
  dokuOnbellek.set(anahtar, t);
  return t;
}
export function dokulariTemizle() { for (const t of dokuOnbellek.values()) t.dispose(); dokuOnbellek.clear(); }

function gurultu(g, S, r, guc, buyukluk = 1) {
  const im = g.getImageData(0, 0, S, S), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * guc; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
  if (buyukluk > 1) for (let k = 0; k < 60; k++) {
    const x = r() * S, y = r() * S, rr = 10 + r() * S * 0.15;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    const a = (r() - 0.5) * 0.12;
    gr.addColorStop(0, a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
}

export const doku = {
  izgara: (taban, cizgi, ince) => tuvalDoku(`izgara${taban}${cizgi}`, 256, (g, S, r) => {
    g.fillStyle = taban; g.fillRect(0, 0, S, S); gurultu(g, S, r, 9);
    g.strokeStyle = ince; g.lineWidth = 2; g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
    g.strokeStyle = cizgi; g.lineWidth = 7; g.strokeRect(0, 0, S, S);
  }),
  beton: (renk = '#8d9196', panel = true) => tuvalDoku(`beton${renk}${panel}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 22, 2);
    for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(40,40,40,${0.04 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 70, 8 + r() * 30, r() * 3, 0, 6.3); g.fill(); }
    if (panel) { g.strokeStyle = 'rgba(30,30,30,0.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, S - 3, S - 3); g.fillStyle = 'rgba(30,30,30,0.35)'; for (const [x, y] of [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]]) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); } }
  }),
  asfalt: () => tuvalDoku('asfalt', 512, (g, S, r) => {
    g.fillStyle = '#3d4045'; g.fillRect(0, 0, S, S); gurultu(g, S, r, 30, 2);
    for (let k = 0; k < 2500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)'; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(15,15,18,0.18)'; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 60, 20 + r() * 40, r() * 3, 0, 6.3); g.fill(); }
  }),
  fayans: (renk, derz, adet = 8) => tuvalDoku(`fayans${renk}${derz}${adet}`, 512, (g, S, r) => {
    g.fillStyle = derz; g.fillRect(0, 0, S, S);
    const c = S / adet;
    for (let i = 0; i < adet; i++) for (let j = 0; j < adet; j++) {
      const t = new THREE.Color(renk).offsetHSL(0, 0, (r() - 0.5) * 0.05);
      g.fillStyle = '#' + t.getHexString(); g.fillRect(i * c + 2, j * c + 2, c - 4, c - 4);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(i * c + 3, j * c + 3, c - 6, 3);
    }
  }),
  buz: () => tuvalDoku('buz', 512, (g, S, r) => {
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#bfe6f5'); gr.addColorStop(1, '#9fd2ea');
    g.fillStyle = gr; g.fillRect(0, 0, S, S); gurultu(g, S, r, 10, 2);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5;
    for (let k = 0; k < 26; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(80,140,170,0.25)'; g.lineWidth = 1;
    for (let k = 0; k < 20; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  }),
  kar: () => tuvalDoku('kar', 512, (g, S, r) => {
    g.fillStyle = '#eef4f8'; g.fillRect(0, 0, S, S); gurultu(g, S, r, 12, 2);
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(170,200,225,0.12)'; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 60, 10 + r() * 20, r() * 3, 0, 6.3); g.fill(); }
  }),
  ahsap: (renk = '#9b6a3f', tahta = 4) => tuvalDoku(`ahsap${renk}${tahta}`, 512, (g, S, r) => {
    const h = S / tahta;
    for (let i = 0; i < tahta; i++) {
      const c = new THREE.Color(renk).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(0, i * h, S, h);
      g.strokeStyle = 'rgba(60,30,10,0.25)'; g.lineWidth = 1;
      for (let k = 0; k < 14; k++) { const y = i * h + r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 3); g.stroke(); }
      g.fillStyle = 'rgba(40,20,5,0.55)'; g.fillRect(0, i * h, S, 3);
    }
    gurultu(g, S, r, 10);
  }),
  metal: (renk = '#7d858f', desen = 'cizik') => tuvalDoku(`metal${renk}${desen}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S);
    if (desen === 'baklava') {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let x = 0; x < S; x += 32) for (let y = 0; y < S; y += 32) { g.save(); g.translate(x + ((y / 32) % 2) * 16, y); g.rotate(0.7); g.fillRect(-10, -2.5, 20, 5); g.restore(); }
    } else for (let k = 0; k < 900; k++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.05})`; const y = r() * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (r() - 0.5) * 4); g.stroke(); }
    gurultu(g, S, r, 8);
  }),
  panel: (renk = '#cfd6de', isik = '#4fe0ff') => tuvalDoku(`panel${renk}${isik}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 8);
    g.strokeStyle = 'rgba(40,50,60,0.45)'; g.lineWidth = 4;
    g.strokeRect(4, 4, S - 8, S - 8); g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.strokeRect(9, 9, S - 18, S / 2 - 18);
    g.fillStyle = 'rgba(40,50,60,0.4)'; for (const [x, y] of [[20, 20], [S - 20, 20], [20, S - 20], [S - 20, S - 20]]) { g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
    g.fillStyle = isik; g.fillRect(S * 0.7, S * 0.62, S * 0.18, 8);
  }),
  mermer: () => tuvalDoku('mermer', 512, (g, S, r) => {
    g.fillStyle = '#f1efe9'; g.fillRect(0, 0, S, S); gurultu(g, S, r, 6, 2);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(120,120,130,${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 2.5;
      let x = r() * S, y = 0; g.beginPath(); g.moveTo(x, y);
      while (y < S) { x += (r() - 0.5) * 50; y += 20 + r() * 30; g.lineTo(x, y); } g.stroke();
    }
  }),
  seritli: (a = '#f2c230', b = '#1d1d1f') => tuvalDoku(`serit${a}${b}`, 256, (g, S) => {
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b;
    for (let k = -S; k < S * 2; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 32, 0); g.lineTo(k + 32 - S, S); g.lineTo(k - S, S); g.fill(); }
  }),
  su: () => tuvalDoku('su', 512, (g, S, r) => {
    g.fillStyle = '#2aa9d8'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 220; k++) {
      g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.18})`; g.lineWidth = 1 + r() * 2;
      const x = r() * S, y = r() * S, w = 20 + r() * 60;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 6, x + w * 0.7, y + 6, x + w, y); g.stroke();
    }
  }),
  kaya: (renk = '#7c8590') => tuvalDoku(`kaya${renk}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 34, 2);
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(20,24,30,${0.12 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let t = 0; t < 5; t++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 50; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 40, 5 + r() * 15, r() * 3, 0, 6.3); g.fill(); }
  }),
  cim: (renk = '#5f9a3a') => tuvalDoku(`cim${renk}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 26, 2);
    for (let k = 0; k < 5000; k++) { const c = new THREE.Color(renk).offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.25); g.strokeStyle = '#' + c.getHexString(); g.lineWidth = 1; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke(); }
  }),
  dalga: () => tuvalDoku('dalga', 512, (g, S, r) => {
    g.fillStyle = '#7fd9ef'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 160; k++) {
      g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.3})`; g.lineWidth = 1.5 + r() * 2.5;
      const x = r() * S, y = r() * S, w = 18 + r() * 50;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.5, y - 8 - r() * 6, x + w, y + (r() - 0.5) * 6); g.stroke();
    }
  }),
  // kumtaşı duvar: kaydırmalı blok sıraları, harç, aşınma
  kumtasi: (renk = '#c9a46c') => tuvalDoku(`kumtasi${renk}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S);
    const sira = 8, h = S / sira, adet = 4, w = S / adet;
    for (let j = 0; j < sira; j++) {
      const kay = (j % 2) * 0.5;
      for (let i = -1; i <= adet; i++) {
        const c = new THREE.Color(renk).offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.06, (r() - 0.5) * 0.1);
        g.fillStyle = '#' + c.getHexString();
        const x = (i + kay) * w;
        g.fillRect(x + 2, j * h + 2, w - 4, h - 4);
        // blok kenarında hafif aşınma
        g.fillStyle = 'rgba(255,240,210,0.10)'; g.fillRect(x + 3, j * h + 3, w - 6, 3);
        g.fillStyle = 'rgba(70,45,20,0.12)'; g.fillRect(x + 3, j * h + h - 6, w - 6, 3);
      }
    }
    gurultu(g, S, r, 26, 2);
    g.strokeStyle = 'rgba(95,66,36,0.55)'; g.lineWidth = 3;
    for (let j = 0; j <= sira; j++) { g.beginPath(); g.moveTo(0, j * h); g.lineTo(S, j * h); g.stroke(); }
    for (let j = 0; j < sira; j++) for (let i = 0; i <= adet; i++) { const x = ((i + (j % 2) * 0.5) % adet) * w; g.beginPath(); g.moveTo(x, j * h); g.lineTo(x, j * h + h); g.stroke(); }
    for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(80,55,30,${0.04 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * S, r() * S, 12 + r() * 50, 6 + r() * 20, r() * 3, 0, 6.3); g.fill(); }
    for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(60,40,20,${0.2 + r() * 0.2})`; g.lineWidth = 1; let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let t = 0; t < 4; t++) { x += (r() - 0.5) * 30; y += r() * 26; g.lineTo(x, y); } g.stroke(); }
  }),
  // sıva: yumuşak dalgalı yüzey, lekeler, yer yer dökülmüş sıvanın altından taş
  siva: (renk = '#dcc39a') => tuvalDoku(`siva${renk}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 14, 2);
    for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,245,225' : '120,90,55'},${0.04 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, 6.3); g.fill(); }
    // aşağı doğru akıntı lekeleri
    for (let k = 0; k < 10; k++) { const x = r() * S, y = r() * S * 0.5, L = 40 + r() * 140; const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(110,80,50,0.18)'); gr.addColorStop(1, 'rgba(110,80,50,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 8, L); }
    // dökülmüş sıva
    for (let k = 0; k < 3; k++) {
      const x = r() * S, y = r() * S, rw = 26 + r() * 40, rh = 16 + r() * 24;
      g.save(); g.beginPath(); g.ellipse(x, y, rw, rh, r() * 3, 0, 6.3); g.clip();
      g.fillStyle = '#b08a5a'; g.fillRect(x - rw, y - rh, rw * 2, rh * 2);
      g.strokeStyle = 'rgba(80,55,30,0.6)'; g.lineWidth = 2;
      for (let yy = y - rh; yy < y + rh; yy += 12) { g.beginPath(); g.moveTo(x - rw, yy); g.lineTo(x + rw, yy); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(90,62,34,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0, 6.3); g.stroke();
    }
    for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(70,48,25,${0.25 + r() * 0.2})`; g.lineWidth = 1; let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let t = 0; t < 5; t++) { x += (r() - 0.5) * 34; y += (r() - 0.2) * 28; g.lineTo(x, y); } g.stroke(); }
  }),
  // kum zemin: rüzgâr dalgacıkları ve taneler
  kum: (renk = '#d9b985') => tuvalDoku(`kum${renk}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S); gurultu(g, S, r, 20, 2);
    for (let k = 0; k < 90; k++) {
      const y = r() * S, x = r() * S, w = 60 + r() * 160;
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,240,205' : '150,112,64'},${0.12 + r() * 0.12})`; g.lineWidth = 1.5 + r() * 2;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 5, x + w * 0.6, y + 5, x + w, y); g.stroke();
    }
    for (let k = 0; k < 3500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(255,248,225,0.22)' : 'rgba(110,80,45,0.22)'; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
    for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(120,90,55,0.08)'; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 70, 14 + r() * 30, r() * 3, 0, 6.3); g.fill(); }
  }),
  // oluklu sac (dikey oluklar, pas akıntıları)
  oluklu: (renk = '#8a9299', pas = 0.5) => tuvalDoku(`oluklu${renk}${pas}`, 512, (g, S, r) => {
    g.fillStyle = renk; g.fillRect(0, 0, S, S);
    const ad = 16, w = S / ad;
    for (let i = 0; i < ad; i++) {
      const gr = g.createLinearGradient(i * w, 0, i * w + w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.28)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
      g.fillStyle = gr; g.fillRect(i * w, 0, w, S);
    }
    gurultu(g, S, r, 14, 2);
    for (let k = 0; k < 26 * pas; k++) { const x = r() * S, y = r() * S * 0.6, L = 40 + r() * 200; const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(130,62,25,0.45)'); gr.addColorStop(1, 'rgba(130,62,25,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 6, L); }
    g.fillStyle = 'rgba(40,40,40,0.5)'; g.fillRect(0, S - 6, S, 6); g.fillRect(0, 0, S, 4);
    for (let x = w / 2; x < S; x += w * 2) { g.fillStyle = 'rgba(30,30,30,0.6)'; g.beginPath(); g.arc(x, 12, 3, 0, 6.3); g.arc(x, S - 14, 3, 0, 6.3); g.fill(); }
  }),
  // tel örgü (saydam zeminli)
  tel: () => tuvalDoku('tel', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    g.strokeStyle = 'rgba(170,176,182,1)'; g.lineWidth = 3;
    for (let k = -S; k < S * 2; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); g.beginPath(); g.moveTo(k, S); g.lineTo(k + S, 0); g.stroke(); }
  }),
  // kaldırım taşı (düzensiz taşlar)
  kaldirim: (renk = '#b89b74') => tuvalDoku(`kaldirim${renk}`, 512, (g, S, r) => {
    g.fillStyle = '#7a6448'; g.fillRect(0, 0, S, S);
    const n = 6, c = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const t = new THREE.Color(renk).offsetHSL(0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + t.getHexString();
      const x = i * c + (j % 2) * c * 0.5, y = j * c, p = 4 + r() * 4;
      for (const ox of [0, -S]) { g.beginPath(); g.moveTo(x + ox + p, y + p); g.lineTo(x + ox + c - p * 0.6, y + p * 0.8); g.lineTo(x + ox + c - p, y + c - p); g.lineTo(x + ox + p * 0.7, y + c - p * 0.6); g.closePath(); g.fill(); }
    }
    gurultu(g, S, r, 18, 2);
  }),
  yazi: (yazi, renk = '#ffd23f', zemin = 'rgba(0,0,0,0)', boyut = 512) => tuvalDoku(`yazi${yazi}${renk}${zemin}`, boyut, (g, S) => {
    g.fillStyle = zemin; g.fillRect(0, 0, S, S);
    g.fillStyle = renk; g.font = `700 ${S * 0.62}px Oswald, Arial Narrow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(yazi, S / 2, S / 2 + S * 0.04, S * 0.95);
  }, { tekrar: false }),
};

// ---------- birleştirici ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

export function birlestir(geolar) {
  let n = 0;
  const hazir = geolar.map(g => { const x = g.index ? g.toNonIndexed() : g; n += x.attributes.position.count; return x; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of hazir) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
    o += c;
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  s.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  s.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  s.computeBoundingSphere(); s.computeBoundingBox();
  return s;
}

export function donustur(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], sira = 'YXZ' } = {}) {
  _e.set(r[0], r[1], r[2], sira); _q.setFromEuler(_e);
  _m.compose(_p.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
  return geo.applyMatrix4(_m);
}

// Dünya koordinatlı kutu: UV metre ölçeğinde (uv = metre başına tekrar)
export function kutuGeo(x0, y0, z0, x1, y1, z1, uv = 1) {
  const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(n.getX(i)) > 0.5) u.setXY(i, z * Math.sign(n.getX(i)) * uv, y * uv);
    else if (Math.abs(n.getY(i)) > 0.5) u.setXY(i, x * uv, z * uv);
    else u.setXY(i, -x * Math.sign(n.getZ(i)) * uv, y * uv);
  }
  return geo;
}

export class Yapici {
  constructor() { this.mallar = new Map(); this.parca = new Map(); }
  // malzeme kaydı: golge (gölge düşürür), alir (gölge alır)
  mal(ad, olustur, { golge = true, alir = true } = {}) {
    if (!this.mallar.has(ad)) this.mallar.set(ad, { m: typeof olustur === 'function' ? olustur() : olustur, golge, alir });
    return ad;
  }
  renk(hex, o = {}) {
    const ad = 'renk' + hex + (o.parlak ? 'p' : '') + (o.metal ? 'm' : '') + (o.isik ? 'i' : '');
    return this.mal(ad, () => new THREE.MeshStandardMaterial({
      color: hex, roughness: o.parlak ? 0.25 : 0.7, metalness: o.metal ? 0.6 : 0.05,
      ...(o.isik ? { emissive: hex, emissiveIntensity: o.isik } : {}),
    }), o);
  }
  ekle(mal, geo) {
    if (!this.parca.has(mal)) this.parca.set(mal, []);
    this.parca.get(mal).push(geo);
    return this;
  }
  kutu(mal, x0, y0, z0, x1, y1, z1, uv = 1) { return this.ekle(mal, kutuGeo(x0, y0, z0, x1, y1, z1, uv)); }
  // merkez + boyut, isteğe bağlı Y dönüşü
  blok(mal, cx, cy, cz, sx, sy, sz, ry = 0, uv = 1) {
    if (!ry) return this.kutu(mal, cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, uv);
    const g = new THREE.BoxGeometry(sx, sy, sz);
    return this.ekle(mal, donustur(g, { p: [cx, cy, cz], r: [0, ry, 0] }));
  }
  silindir(mal, cx, cy, cz, r1, r2, h, seg = 12, rot = [0, 0, 0]) {
    return this.ekle(mal, donustur(new THREE.CylinderGeometry(r1, r2, h, seg), { p: [cx, cy, cz], r: rot }));
  }
  kure(mal, cx, cy, cz, r, s = [1, 1, 1], seg = 12) {
    return this.ekle(mal, donustur(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.6 | 0)), { p: [cx, cy, cz], s }));
  }
  bitir(grup) {
    for (const [ad, liste] of this.parca) {
      const k = this.mallar.get(ad);
      if (!k || !liste.length) continue;
      const m = new THREE.Mesh(birlestir(liste), k.m);
      m.castShadow = k.golge; m.receiveShadow = k.alir;
      m.matrixAutoUpdate = false; m.updateMatrix();
      grup.add(m);
      for (const g of liste) g.dispose();
    }
    this.parca.clear();
  }
}

// ---------- ortak süsler ----------
// Floresan lamba: yayıcı tüp + kasası
export function floresan(Y, x, y, z, uzun = 2.2, ry = 0) {
  const kasa = Y.renk('#c9ced4', { golge: false });
  const tup = Y.mal('floresan', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.2 }), { golge: false });
  Y.blok(kasa, x, y + 0.04, z, ry ? 0.3 : uzun + 0.1, 0.06, ry ? uzun + 0.1 : 0.3);
  Y.blok(tup, x, y - 0.02, z, ry ? 0.16 : uzun, 0.05, ry ? uzun : 0.16);
}

// Ahşap / metal sandık
export function sandik(Y, x0, y0, z0, x1, y1, z1, tur = 'ahsap') {
  const m = tur === 'ahsap' ? Y.mal('sandikAhsap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#b07a45', 5), roughness: 0.85 }))
    : Y.mal('sandikMetal', () => new THREE.MeshStandardMaterial({ map: doku.metal('#5f7a8c'), roughness: 0.5, metalness: 0.4 }));
  Y.kutu(m, x0, y0, z0, x1, y1, z1, 1.4);
  const kenar = tur === 'ahsap' ? Y.renk('#6e4524') : Y.renk('#3d4c57', { metal: true });
  const e = 0.06, k = 0.02;
  for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) Y.kutu(kenar, a - k, y0, b - k, a + k, y1, b + k);
  Y.kutu(kenar, x0 - k, y1 - e, z0 - k, x1 + k, y1 + k, z0 + k); Y.kutu(kenar, x0 - k, y1 - e, z1 - k, x1 + k, y1 + k, z1 + k);
  Y.kutu(kenar, x0 - k, y1 - e, z0 - k, x0 + k, y1 + k, z1 + k); Y.kutu(kenar, x1 - k, y1 - e, z0 - k, x1 + k, y1 + k, z1 + k);
}

// Düzensiz kaya (rastgele itilmiş köşeli küre)
export function kaya(Y, mal, x, y, z, sx, sy, sz, tohum = 1, ry = 0) {
  const r = rng(tohum * 7919 + 13);
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const harita = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3);
    if (!harita.has(k)) harita.set(k, 0.78 + r() * 0.38);
    const f = harita.get(k);
    p.setXYZ(i, p.getX(i) * f, Math.max(-0.35, p.getY(i)) * f, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  Y.ekle(mal, donustur(g.toNonIndexed ? g : g, { p: [x, y, z], r: [0, ry, 0], s: [sx, sy, sz] }));
}
// Karlı çam ağacı
export function camAgaci(Y, x, z, h = 6, tohum = 1, karli = true) {
  const r = rng(tohum * 31 + 7);
  const govde = Y.mal('camGovde', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#5a3d26', 8), roughness: 0.95 }));
  const yaprak = Y.renk('#2f5a3e');
  const kar = Y.mal('karYumusak', () => new THREE.MeshStandardMaterial({ color: '#f4f8fb', roughness: 0.85 }));
  Y.silindir(govde, x, h * 0.18, z, 0.14 * h / 6, 0.22 * h / 6, h * 0.36, 8);
  const kat = 4;
  for (let i = 0; i < kat; i++) {
    const t = i / kat, rad = (1.6 - t * 1.15) * h / 6 * (0.9 + r() * 0.2), y0 = h * (0.22 + t * 0.62), hh = h * 0.34;
    const ry = r() * 6;
    Y.ekle(yaprak, donustur(new THREE.ConeGeometry(rad, hh, 9), { p: [x, y0 + hh / 2, z], r: [0, ry, 0] }));
    if (karli) Y.ekle(kar, donustur(new THREE.ConeGeometry(rad * 0.72, hh * 0.42, 9), { p: [x, y0 + hh * 0.79, z], r: [0, ry, 0] }));
  }
}

// Kaydırak oluğu: eğri boyunca yarım boru (açık tarafı yukarı)
export function olukGeo(noktalar, r = 0.55, adim = 80, yay = 10, kalin = 0.06) {
  const egri = new THREE.CatmullRomCurve3(noktalar.map(p => new THREE.Vector3(...p)));
  const P = [], I = [], up = new THREE.Vector3(0, 1, 0), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), c = new THREE.Vector3();
  const halka = (yay + 1) * 2;
  for (let i = 0; i <= adim; i++) {
    const u = i / adim; egri.getPointAt(u, c); egri.getTangentAt(u, T);
    S.crossVectors(T, up).normalize(); N.crossVectors(S, T).normalize();
    for (const rr of [r, r + kalin]) for (let j = 0; j <= yay; j++) {
      const a = j / yay * Math.PI;
      P.push(c.x + S.x * Math.cos(a) * rr - N.x * Math.sin(a) * rr, c.y + S.y * Math.cos(a) * rr - N.y * Math.sin(a) * rr, c.z + S.z * Math.cos(a) * rr - N.z * Math.sin(a) * rr);
    }
  }
  for (let i = 0; i < adim; i++) for (let k2 = 0; k2 < 2; k2++) for (let j = 0; j < yay; j++) {
    const a = i * halka + k2 * (yay + 1) + j, b = a + halka;
    if (k2 === 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  g.computeVertexNormals();
  const uv = new Float32Array(P.length / 3 * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return { geo: g, egri };
}
// Güneş şemsiyesi
export function semsiye(Y, x, z, renk, h = 2.4, R = 1.5) {
  Y.silindir(Y.renk('#e8e4dc', { metal: true }), x, h / 2, z, 0.035, 0.035, h, 6);
  const g = new THREE.ConeGeometry(R, 0.55, 8, 1, true);
  Y.ekle(Y.mal('semsiye' + renk, () => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.75, side: THREE.DoubleSide })), donustur(g, { p: [x, h + 0.1, z] }));
  Y.silindir(Y.renk('#f4f1ea'), x, h + 0.4, z, 0.05, 0.05, 0.12, 6);
  Y.silindir(Y.renk('#5a5f66'), x, 0.04, z, 0.28, 0.32, 0.08, 10);
}
// Palmiye
export function palmiye(Y, x, z, h = 6, tohum = 1) {
  const r = rng(tohum * 53 + 3);
  const govde = Y.mal('palmiyeGovde', () => new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: 0.95, flatShading: true }));
  const yaprak = Y.mal('palmiyeYaprak', () => new THREE.MeshStandardMaterial({ color: '#3f8f3a', roughness: 0.8, side: THREE.DoubleSide, flatShading: true }));
  const egim = (r() - 0.5) * 0.5, yon = r() * 6.28;
  let px = x, pz = z, py = 0; const n = 7;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, dx = Math.cos(yon) * egim * t * t * h * 0.25, dz = Math.sin(yon) * egim * t * t * h * 0.25;
    Y.ekle(govde, donustur(new THREE.CylinderGeometry(0.17 - t * 0.05, 0.2 - t * 0.05, h / n * 1.05, 7), { p: [x + dx, py + h / n / 2, z + dz] }));
    py += h / n; px = x + dx; pz = z + dz;
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + r() * 0.3, L = 2.2 + r() * 0.8;
    const g = new THREE.PlaneGeometry(L, 0.55, 4, 1);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const xx = p.getX(j) + L / 2; p.setY(j, p.getY(j) * (1 - xx / L * 0.8)); p.setZ(j, -0.35 * (xx / L) ** 2 * L * 0.6); }
    g.translate(L / 2, 0, 0); g.rotateX(-Math.PI / 2 + 0.25); g.computeVertexNormals();
    Y.ekle(yaprak, donustur(g, { p: [px, py, pz], r: [0, a, -0.25 - r() * 0.3], sira: 'YXZ' }));
  }
  Y.kure(Y.renk('#5b4630'), px, py - 0.1, pz, 0.28, [1, 0.8, 1], 8);
}

// Gökyüzü kubbesi
export function gokKubbe(ust, alt, gunesYon = null) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ust: { value: new THREE.Color(ust) }, alt: { value: new THREE.Color(alt) }, gy: { value: new THREE.Vector3(...(gunesYon || [0, -1, 0])).normalize() }, gv: { value: gunesYon ? 1 : 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 ust; uniform vec3 alt; uniform vec3 gy; uniform float gv; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.8 + 0.05, 0.0, 1.0); vec3 c = mix(alt, ust, pow(h, 0.8)); float s = max(dot(vP, gy), 0.0); c += gv * (pow(s, 600.0) * vec3(1.6,1.4,1.0) + pow(s, 8.0) * vec3(0.25,0.2,0.1)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 16), mat);
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}
