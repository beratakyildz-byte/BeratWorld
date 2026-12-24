// Depo Baskını: tel örgüyle çevrili bir lojistik sahası. Ortada büyük oluklu sac depo (içeride raflar,
// asma kat, ofis), dışarıda konteynerler, tır, otopark. Kuzeydeki beton merdiven kulesinden depo çatısına çıkılır;
// doğudaki havalandırma kanalından eğilerek ofise sızılır. (Klasik baskın haritalarından esinlenen özgün yerleşim)
import * as THREE from 'three';
import { Yapici, doku, rng, donustur, gokKubbe, sandik, floresan } from '../insa.js';

const GUNES = [-34, 21, 12];
const H = 7.5; // depo duvar yüksekliği (çatı plakası 7.5..7.8)

export default {
  id: 'depo', ad: 'Depo Baskını', ozet: 'Tel örgülü lojistik sahası. Depoda raflar ve asma kat, çatıya merdiven kulesinden çıkılır. Doğudaki kanaldan eğilerek ofise sızabilirsin.',
  renk: '#7fa6c9',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek });
    const Y = new Yapici();
    const r = rng(4242);
    const M = {
      asfalt: Y.mal('zemin', () => new THREE.MeshStandardMaterial({ map: doku.asfalt(), roughness: 0.88 }), { golge: false }),
      beton: Y.mal('depoBeton', () => new THREE.MeshStandardMaterial({ map: doku.beton('#9a9b98'), roughness: 0.9 })),
      zeminIc: Y.mal('depoZemin', () => new THREE.MeshStandardMaterial({ map: doku.beton('#8c8f8f', false), roughness: 0.6, metalness: 0.05 }), { golge: false }),
      sac: Y.mal('sacMavi', () => new THREE.MeshStandardMaterial({ map: doku.oluklu('#6f8496', 0.6), roughness: 0.55, metalness: 0.45 })),
      sacIc: Y.mal('sacIc', () => new THREE.MeshStandardMaterial({ map: doku.oluklu('#a7acae', 0.25), roughness: 0.6, metalness: 0.35 })),
      catı: Y.mal('catiZemin', () => new THREE.MeshStandardMaterial({ map: doku.beton('#6c6e70', false), roughness: 0.95 })),
      celik: Y.renk('#59626b', { metal: true }),
      koyuCelik: Y.renk('#2f353b', { metal: true }),
      sari: Y.renk('#e8b81f'),
      turuncu: Y.renk('#e0662a'),
      mavi: Y.renk('#2d5b9a'),
      izgara: Y.mal('izgaraMetal', () => new THREE.MeshStandardMaterial({ map: doku.metal('#7a838b', 'baklava'), roughness: 0.45, metalness: 0.55 })),
      cam: Y.mal('cam', () => new THREE.MeshStandardMaterial({ color: '#9fc3d6', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32 }), { golge: false }),
      tel: Y.mal('telOrgu', () => { const t = doku.tel(); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6, color: '#c7ccd1' }); }, { golge: false }),
      lamba: Y.mal('depoLamba', () => new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffe3b0', emissiveIntensity: 2.6 }), { golge: false }),
      ekran: Y.renk('#59d3ff', { isik: 1.4, golge: false }),
      palet: Y.mal('palet', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#a57a48', 3), roughness: 0.9 })),
      karton: Y.renk('#b98c58'),
      seritli: Y.mal('seritSari', () => new THREE.MeshStandardMaterial({ map: doku.seritli(), roughness: 0.6 })),
      lastik: Y.renk('#1b1c1e'),
      beyaz: Y.renk('#e6e8ea'),
      kirmizi: Y.renk('#b8322b'),
    };

    // ---------- yardımcılar ----------
    const kutu = (m, x0, y0, z0, x1, y1, z1, tur = null, ek = {}, uv = 1) => { Y.kutu(m, x0, y0, z0, x1, y1, z1, uv); if (tur) k(x0, y0, z0, x1, y1, z1, tur, ek); };
    // nakliye konteyneri (x boyunca ya da z boyunca)
    const RENK_K = ['#b8452f', '#2f6aa0', '#3f7d4a', '#c98a1e', '#6b6f75', '#8a3e86'];
    const konteyner = (cx, cz, xBoyunca, renk, y0 = 0) => {
      const L = 6.06, W = 2.44, Hh = 2.59;
      const sx = xBoyunca ? L : W, sz = xBoyunca ? W : L;
      const m = Y.mal('kont' + renk, () => new THREE.MeshStandardMaterial({ map: doku.oluklu(renk, 0.8), roughness: 0.6, metalness: 0.35 }));
      const x0 = cx - sx / 2, z0 = cz - sz / 2;
      kutu(m, x0, y0, z0, x0 + sx, y0 + Hh, z0 + sz, 'metal', {}, 0.4);
      // köşe dökümleri ve kapı tarafı
      const kc = Y.renk('#2a2c2f', { metal: true });
      for (const [a, b] of [[x0, z0], [x0 + sx, z0], [x0, z0 + sz], [x0 + sx, z0 + sz]]) Y.kutu(kc, a - 0.06, y0, b - 0.06, a + 0.06, y0 + Hh, b + 0.06);
      const ucZ = xBoyunca ? null : z0 + sz, ucX = xBoyunca ? x0 + sx : null;
      for (let i = 1; i <= 4; i++) {
        if (xBoyunca) Y.kutu(kc, ucX, y0 + 0.1, z0 + sz * i / 5 - 0.03, ucX + 0.04, y0 + Hh - 0.1, z0 + sz * i / 5 + 0.03);
        else Y.kutu(kc, x0 + sx * i / 5 - 0.03, y0 + 0.1, ucZ, x0 + sx * i / 5 + 0.03, y0 + Hh - 0.1, ucZ + 0.04);
      }
    };
    const varil = (x, z, renk = '#2d5b9a', y = 0) => {
      const m = Y.renk(renk, { parlak: true });
      Y.silindir(m, x, y + 0.45, z, 0.3, 0.3, 0.9, 12);
      for (const yy of [0.3, 0.6]) Y.silindir(M.koyuCelik, x, y + yy, z, 0.31, 0.31, 0.03, 12);
      k(x - 0.3, y, z - 0.3, x + 0.3, y + 0.9, z + 0.3, 'metal');
    };
    const palet = (x0, z0, y0 = 0, yuk = true) => {
      for (const dz of [0.05, 0.55, 1.05]) Y.kutu(M.palet, x0, y0, z0 + dz, x0 + 1.2, y0 + 0.1, z0 + dz + 0.1);
      for (let i = 0; i < 6; i++) Y.kutu(M.palet, x0 + i * 0.21, y0 + 0.1, z0, x0 + i * 0.21 + 0.13, y0 + 0.14, z0 + 1.2);
      let h = 0.14;
      if (yuk) { h = 0.14 + 0.6 + r() * 0.6; Y.kutu(M.karton, x0 + 0.05, y0 + 0.14, z0 + 0.05, x0 + 1.15, y0 + h, z0 + 1.15, 1.2); Y.kutu(M.cam, x0 + 0.03, y0 + 0.14, z0 + 0.03, x0 + 1.17, y0 + h + 0.02, z0 + 1.17); }
      k(x0, y0, z0, x0 + 1.2, y0 + h, z0 + 1.2, 'ahsap');
    };
    const merdiven = (x0, z0, x1, z1, yon, y1, y0 = 0, mal = M.beton, burun = M.sari) => {
      const L = yon[0] === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 0.5)), h = (y1 - y0) / n, d = L / n;
      for (let i = 1; i <= n; i++) {
        let a0, a1;
        if (yon[1] === '+') { a0 = (yon[0] === 'x' ? x0 : z0) + (i - 1) * d; a1 = a0 + d; } else { a1 = (yon[0] === 'x' ? x1 : z1) - (i - 1) * d; a0 = a1 - d; }
        const yy = y0 + h * i;
        if (yon[0] === 'x') { k(a0, y0, z0, a1, yy, z1, 'basamak'); Y.kutu(mal, a0, y0, z0, a1, yy, z1, 0.6); Y.kutu(burun, yon[1] === '+' ? a0 : a1 - 0.05, yy - 0.04, z0, yon[1] === '+' ? a0 + 0.05 : a1, yy + 0.004, z1); }
        else { k(x0, y0, a0, x1, yy, a1, 'basamak'); Y.kutu(mal, x0, y0, a0, x1, yy, a1, 0.6); Y.kutu(burun, x0, yy - 0.04, yon[1] === '+' ? a0 : a1 - 0.05, x1, yy + 0.004, yon[1] === '+' ? a0 + 0.05 : a1); }
      }
    };
    const korkuluk = (x0, z0, x1, z1, y, h = 1.0) => { // mermi geçer, oyuncu geçemez
      k(x0, y, z0, x1, y + h, z1, 'metal', { isinGecer: true });
      const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      Y.kutu(M.sari, X ? x0 : cx - 0.03, y + h - 0.06, X ? cz - 0.03 : z0, X ? x1 : cx + 0.03, y + h, X ? cz + 0.03 : z1);
      Y.kutu(M.sari, X ? x0 : cx - 0.02, y + h * 0.5 - 0.02, X ? cz - 0.02 : z0, X ? x1 : cx + 0.02, y + h * 0.5 + 0.02, X ? cz + 0.02 : z1);
      for (let u = 0; u <= L + 1e-6; u += Math.min(1.2, L)) { const px = X ? x0 + u : cx, pz = X ? cz : z0 + u; Y.kutu(M.sari, px - 0.03, y, pz - 0.03, px + 0.03, y + h, pz + 0.03); }
    };
    const arac = (cx, cz, xBoyunca, renk) => { // binek araç
      const L = 4.3, W = 1.86;
      const sx = xBoyunca ? L : W, sz = xBoyunca ? W : L;
      const boya = Y.mal('arac' + renk, () => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.3, metalness: 0.35 }));
      const cam = Y.mal('aracCam', () => new THREE.MeshStandardMaterial({ color: '#1b2633', roughness: 0.1, metalness: 0.6 }));
      Y.kutu(boya, cx - sx / 2, 0.32, cz - sz / 2, cx + sx / 2, 0.92, cz + sz / 2);
      const kx = xBoyunca ? 1.05 : W / 2 - 0.1, kz = xBoyunca ? W / 2 - 0.1 : 1.05;
      Y.kutu(boya, cx - kx, 0.92, cz - kz, cx + kx, 1.42, cz + kz);
      Y.kutu(cam, cx - kx - 0.02, 0.98, cz - kz - 0.02, cx + kx + 0.02, 1.36, cz + kz + 0.02);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const px = cx + (xBoyunca ? a * (L / 2 - 0.75) : b * (W / 2 - 0.02)), pz = cz + (xBoyunca ? b * (W / 2 - 0.02) : a * (L / 2 - 0.75));
        Y.silindir(M.lastik, px, 0.34, pz, 0.34, 0.34, 0.24, 12, xBoyunca ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]);
      }
      k(cx - sx / 2, 0, cz - sz / 2, cx + sx / 2, 0.92, cz + sz / 2, 'metal');
      k(cx - kx, 0.92, cz - kz, cx + kx, 1.42, cz + kz, 'metal');
    };
    const bariyer = (x0, z0, x1, z1) => { // beton yol bariyeri
      const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0;
      const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.12, 0.3); s.lineTo(0.09, 0.82); s.lineTo(-0.09, 0.82); s.lineTo(-0.12, 0.3); s.lineTo(-0.3, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2);
      Y.ekle(M.beton, donustur(g, { p: [(x0 + x1) / 2, 0, (z0 + z1) / 2], r: [0, X ? Math.PI / 2 : 0, 0] }));
      k(x0, 0, z0, x1, 0.82, z1, 'beton');
    };
    const direk = (x, z, h = 6.5) => { // sokak lambası
      Y.silindir(M.koyuCelik, x, h / 2, z, 0.08, 0.12, h, 8);
      Y.kutu(M.koyuCelik, x - 0.05, h - 0.1, z - 0.05, x + 0.9, h, z + 0.05);
      Y.kutu(M.lamba, x + 0.55, h - 0.2, z - 0.15, x + 1.0, h - 0.1, z + 0.15);
      k(x - 0.12, 0, z - 0.12, x + 0.12, h, z + 0.12, 'metal');
    };

    // ---------- zemin ve sınır ----------
    k(-26, -1, -20, 26, 0, 20, 'zemin');
    Y.kutu(M.asfalt, -90, -1, -90, 90, 0, 90, 0.2);
    Y.kutu(M.beton, -13.5, 0, -10.5, 13.5, 0.015, 10.5, 0.25); // deponun çevresindeki beton önlük
    k(-32, 0, -26, -26, 14, 26, 'duvar', { navYok: true }); k(26, 0, -26, 32, 14, 26, 'duvar', { navYok: true });
    k(-32, 0, -26, 32, 14, -20, 'duvar', { navYok: true }); k(-32, 0, 20, 32, 14, 26, 'duvar', { navYok: true });
    // tel örgü çit
    const cit = (x0, z0, x1, z1) => {
      const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0);
      const g = new THREE.PlaneGeometry(L, 3.2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 1.6, u.getY(i) * 2);
      Y.ekle(M.tel, donustur(g, { p: [(x0 + x1) / 2, 1.6, (z0 + z1) / 2], r: [0, X ? 0 : Math.PI / 2, 0] }));
      for (let t = 0; t <= L + 0.01; t += 3) { const px = X ? Math.min(x0, x1) + t : x0, pz = X ? z0 : Math.min(z0, z1) + t; Y.silindir(M.celik, px, 1.75, pz, 0.05, 0.05, 3.5, 6); }
      Y.silindir(M.celik, (x0 + x1) / 2, 3.2, (z0 + z1) / 2, 0.03, 0.03, L, 5, X ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
      for (const dy of [3.4, 3.55]) Y.silindir(M.koyuCelik, (x0 + x1) / 2, dy, (z0 + z1) / 2, 0.012, 0.012, L, 4, X ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
    };
    cit(-26, -20, 26, -20); cit(-26, 20, 26, 20); cit(-26, -20, -26, 20); cit(26, -20, 26, 20);

    // ---------- uzak sanayi silueti ----------
    const uzak = Y.mal('uzakBina', () => new THREE.MeshStandardMaterial({ map: doku.oluklu('#7d8288', 0.4), roughness: 0.8 }));
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + r() * 0.1, d = 42 + r() * 20, w = 8 + r() * 12, h = 6 + r() * 12;
      Y.blok(uzak, Math.cos(a) * d * 1.1, h / 2, Math.sin(a) * d, w, h, 6 + r() * 8, Math.atan2(Math.sin(a), Math.cos(a)), 0.2);
    }
    for (const [x, z, h] of [[-48, -30, 28], [52, 22, 34], [40, -46, 24]]) { Y.silindir(M.beton, x, h / 2, z, 1.4, 2.0, h, 12); for (let i = 0; i < 3; i++) Y.silindir(i % 2 ? M.kirmizi : M.beyaz, x, h - 1 - i * 1.6, z, 1.45, 1.45, 0.8, 12); }
    // su kulesi
    { const x = -40, z = 34; for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) Y.silindir(M.celik, x + dx, 7, z + dz, 0.15, 0.15, 14, 6); Y.silindir(M.beyaz, x, 16, z, 3.6, 3.6, 4.5, 16); Y.ekle(M.beyaz, donustur(new THREE.ConeGeometry(3.8, 1.6, 16), { p: [x, 19, z] })); }
    // vinç
    { const x = 48, z = -8; for (let y = 0; y < 26; y += 2) { Y.kutu(M.sari, x - 1, y, z - 1, x - 0.85, y + 2, z - 0.85); Y.kutu(M.sari, x + 0.85, y, z - 1, x + 1, y + 2, z - 0.85); Y.kutu(M.sari, x - 1, y, z + 0.85, x - 0.85, y + 2, z + 1); Y.kutu(M.sari, x + 0.85, y, z + 0.85, x + 1, y + 2, z + 1); }
      Y.kutu(M.sari, x - 22, 26, z - 0.5, x + 8, 27, z + 0.5); Y.kutu(M.koyuCelik, x + 4, 22, z - 1.5, x + 8, 26, z + 1.5); }

    // ---------- depo kabuğu ----------
    const duvarParca = (x0, y0, z0, x1, y1, z1) => { kutu(M.sac, x0, y0, z0, x1, y1, z1, 'metal', { navYok: true }, 0.35); if (y0 < 0.1) Y.kutu(M.beton, x0 - 0.04, 0, z0 - 0.04, x1 + 0.04, 1.0, z1 + 0.04, 0.5); };
    // kuzey (kapı x -7..-5.8)
    duvarParca(-12, 0, -9, -7, H, -8.6); duvarParca(-5.8, 0, -9, 12, H, -8.6); duvarParca(-7, 2.3, -9, -5.8, H, -8.6);
    // güney (servis kapısı x -8..-6.8, garaj kapısı x -4..2 alttan 1.25 açık)
    duvarParca(-12, 0, 8.6, -8, H, 9); duvarParca(-6.8, 0, 8.6, -4, H, 9); duvarParca(-8, 2.3, 8.6, -6.8, H, 9); duvarParca(2, 0, 8.6, 12, H, 9);
    duvarParca(-4, 4.4, 8.6, 2, H, 9);
    { // yarı açık kepenk
      const kep = Y.mal('kepenk', () => new THREE.MeshStandardMaterial({ map: doku.oluklu('#c9ccc9', 0.3), roughness: 0.5, metalness: 0.5 }));
      Y.ekle(kep, donustur(new THREE.BoxGeometry(6, 3.15, 0.08), { p: [-1, 2.825, 8.8], r: [0, 0, 0] }));
      k(-4, 1.25, 8.6, 2, 4.4, 9, 'metal', { navYok: true });
      Y.kutu(M.koyuCelik, -4.1, 4.4, 8.5, 2.1, 4.75, 9.15); Y.kutu(M.seritli, -4, 1.2, 8.98, 2, 1.25, 9.1);
      Y.kutu(M.seritli, -4.15, 0, 8.55, -4, 4.4, 9.05); Y.kutu(M.seritli, 2, 0, 8.55, 2.15, 4.4, 9.05);
    }
    // batı (büyük açıklık z -2..4, yükseklik 5)
    duvarParca(-12, 0, -9, -11.6, H, -2); duvarParca(-12, 0, 4, -11.6, H, 9); duvarParca(-12, 5, -2, -11.6, H, 4);
    Y.kutu(M.koyuCelik, -12.15, 4.9, -2.2, -11.45, 5.2, 4.2);
    Y.kutu(M.sacIc, -12.35, 0.02, 4.1, -12.15, 5.0, 9.6); // açılmış sürgülü kapı kanadı (duvar dışında)
    k(-12.4, 0, 4, -12, 5, 9.6, 'metal');
    // doğu (yükleme kapısı z -1.5..2.5, kanal deliği z 6..7.2 alttan 1.25)
    duvarParca(11.6, 0, -9, 12, H, -1.5); duvarParca(11.6, 4.4, -1.5, 12, H, 2.5); duvarParca(11.6, 0, 2.5, 12, H, 6); duvarParca(11.6, 1.25, 6, 12, H, 7.2); duvarParca(11.6, 0, 7.2, 12, H, 9);
    Y.kutu(M.seritli, 11.55, 0, -1.65, 12.05, 4.4, -1.5); Y.kutu(M.seritli, 11.55, 0, 2.5, 12.05, 4.4, 2.65);
    Y.kutu(M.koyuCelik, 11.5, 4.4, -1.7, 12.1, 4.7, 2.7);
    // çatı
    kutu(M.koyuCelik, -12, H, -9, 12, H + 0.3, 9, 'metal');
    Y.kutu(M.catı, -12, H + 0.3, -9, 12, H + 0.32, 9, 0.25);
    // çatı korkuluğu duvarı (merdiven çıkışı x -2.5..-1 açık)
    const ust = H + 0.3;
    kutu(M.sac, -12, ust, -9, -2.5, ust + 0.7, -8.7, 'metal', {}, 0.35); kutu(M.sac, -1, ust, -9, 12, ust + 0.7, -8.7, 'metal', {}, 0.35);
    kutu(M.sac, -12, ust, 8.7, 12, ust + 0.7, 9, 'metal', {}, 0.35);
    kutu(M.sac, -12, ust, -8.7, -11.7, ust + 0.7, 8.7, 'metal', {}, 0.35); kutu(M.sac, 11.7, ust, -8.7, 12, ust + 0.7, 8.7, 'metal', {}, 0.35);
    // çatı ışıklıkları (camdan kubbecikler) ve klima üniteleri
    for (const [x0, z0] of [[-8, -4], [-1.5, -4], [5, -4], [-8, 2.6], [5, 2.6]]) {
      kutu(M.celik, x0, ust, z0, x0 + 3, ust + 0.32, z0 + 1.6, 'metal');
      Y.kutu(M.cam, x0 + 0.08, ust + 0.32, z0 + 0.08, x0 + 2.92, ust + 0.42, z0 + 1.52);
      Y.kutu(Y.mal('isikliCam', () => new THREE.MeshStandardMaterial({ color: '#dfeefa', emissive: '#cfe6ff', emissiveIntensity: 0.9 }), { golge: false }), x0 + 0.1, H - 0.02, z0 + 0.1, x0 + 2.9, H, z0 + 1.5);
    }
    const klima = (x, z) => {
      kutu(M.beyaz, x - 0.8, ust, z - 0.6, x + 0.8, ust + 1.15, z + 0.6, 'metal');
      Y.silindir(M.koyuCelik, x, ust + 1.16, z, 0.42, 0.42, 0.04, 14);
      for (let i = -3; i <= 3; i++) Y.kutu(M.koyuCelik, x - 0.81, ust + 0.2, z + i * 0.15 - 0.02, x - 0.79, ust + 0.95, z + i * 0.15 + 0.02);
    };
    klima(-4.8, 6.2); klima(8.6, -6.6); klima(1.8, 6.4); klima(-9.8, -7.0);
    Y.silindir(M.celik, 9.5, ust + 0.6, 6.5, 0.25, 0.25, 1.2, 10); k(9.25, ust, 6.25, 9.75, ust + 1.2, 6.75, 'metal');
    Y.silindir(M.celik, -6.5, ust + 0.6, -7.4, 0.25, 0.25, 1.2, 10); k(-6.75, ust, -7.65, -6.25, ust + 1.2, -7.15, 'metal');
    kutu(M.koyuCelik, -0.5, ust, 6.6, 1.0, ust + 0.9, 7.6, 'metal');

    // ---------- iç mekân ----------
    Y.kutu(M.zeminIc, -11.6, 0, -8.6, 11.6, 0.02, 8.6, 0.25);
    // sarı güvenlik şeritleri
    for (const z of [-3.6, 0.0]) Y.kutu(M.sari, -10, 0.02, z - 0.05, 10, 0.026, z + 0.05);
    for (const x of [-10, 10]) Y.kutu(M.sari, x - 0.05, 0.02, -3.6, x + 0.05, 0.026, 0);
    // makaslar (çatı kirişleri)
    for (let x = -10.5; x <= 10.5; x += 3) {
      Y.kutu(M.koyuCelik, x - 0.1, H - 0.55, -8.6, x + 0.1, H - 0.35, 8.6);
      for (let z = -8; z < 8.5; z += 2.15) Y.ekle(M.koyuCelik, donustur(new THREE.BoxGeometry(0.06, 0.08, 1.15), { p: [x, H - 0.25, z + 0.55], r: [0.35 * (Math.round(z) % 2 ? 1 : -1), 0, 0] }));
    }
    for (const [x, z] of [[-7.5, -1.8], [0, -1.8], [7.5, -1.8], [-7.5, 4.5], [0, 4.5], [4.5, 4.5]]) {
      Y.silindir(M.koyuCelik, x, H - 0.9, z, 0.01, 0.01, 1.1, 4);
      Y.ekle(M.koyuCelik, donustur(new THREE.ConeGeometry(0.45, 0.35, 12, 1, true), { p: [x, H - 1.55, z] }));
      Y.kutu(M.lamba, x - 0.2, H - 1.75, z - 0.2, x + 0.2, H - 1.7, z + 0.2);
    }
    // asma kat (kuzey duvarı boyunca) ve iki merdiven
    const AK = 3.6;
    kutu(M.izgara, -11.6, AK - 0.15, -8.6, 11.6, AK, -7.0, 'platform', {}, 0.8);
    for (let x = -9; x <= 9; x += 3) kutu(M.koyuCelik, x - 0.08, 0, -7.2, x + 0.08, AK - 0.15, -7.04, 'metal');
    korkuluk(-10, -7.05, 10, -6.95, AK);
    merdiven(10, -7.0, 11.6, -2.6, 'z-', AK, 0, M.izgara, M.sari);
    merdiven(-11.6, -7.0, -10, -2.6, 'z-', AK, 0, M.izgara, M.sari);
    korkuluk(9.92, -6.95, 10.0, -2.6, 0.9, 1.0); korkuluk(-10.0, -6.95, -9.92, -2.6, 0.9, 1.0);
    // asma kattaki kasalar (siper)
    sandik(Y, -6.2, AK, -8.5, -5.2, AK + 1.0, -7.5, 'metal'); k(-6.2, AK, -8.5, -5.2, AK + 1.0, -7.5, 'metal');
    sandik(Y, 3.2, AK, -8.5, 4.4, AK + 1.2, -7.3); k(3.2, AK, -8.5, 4.4, AK + 1.2, -7.3, 'ahsap');
    // raflar
    const raf = (x0, z0, x1, z1, h = 3.2) => {
      k(x0, 0, z0, x1, h, z1, 'metal');
      const dikme = M.mavi, kiris = M.turuncu;
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 2.2)) for (const z of [z0, z1 - 0.08]) Y.kutu(dikme, x - 0.05, 0, z, x + 0.05, h, z + 0.08);
      for (const y of [0.12, 1.15, 2.2, h - 0.08]) { Y.kutu(kiris, x0, y, z0 - 0.02, x1, y + 0.1, z0 + 0.08); Y.kutu(kiris, x0, y, z1 - 0.08, x1, y + 0.1, z1 + 0.02); Y.kutu(M.palet, x0, y + 0.1, z0, x1, y + 0.13, z1); }
      for (const y of [0.25, 1.28, 2.33]) for (let x = x0 + 0.1; x < x1 - 1.0; x += 1.3) {
        const t = r();
        if (t < 0.45) Y.kutu(M.karton, x, y, z0 + 0.1, x + 1.1, y + 0.55 + r() * 0.35, z1 - 0.1, 1.5);
        else if (t < 0.7) for (const dz of [0.32, 0.88]) { Y.silindir(Y.renk(r() < 0.5 ? '#2d5b9a' : '#b8322b', { parlak: true }), x + 0.35, y + 0.42, z0 + dz, 0.26, 0.26, 0.84, 10); }
        else if (t < 0.85) Y.kutu(Y.mal('sandikAhsap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#b07a45', 5), roughness: 0.85 })), x, y, z0 + 0.12, x + 1.0, y + 0.8, z1 - 0.12, 1.4);
      }
    };
    raf(-8.6, -5.4, -1.6, -4.2); raf(1.6, -5.4, 8.6, -4.2);
    raf(-8.6, 1.2, -4.2, 2.4, 2.6);
    // orta istif: paletler, kasalar, varil
    palet(-1.4, 1.0); palet(-1.4, 2.4); palet(0.0, 1.0, 0, false);
    sandik(Y, 1.6, 0, 1.2, 2.9, 1.3, 2.5); k(1.6, 0, 1.2, 2.9, 1.3, 2.5, 'ahsap');
    sandik(Y, 1.8, 1.3, 1.4, 2.7, 2.2, 2.3); k(1.8, 1.3, 1.4, 2.7, 2.2, 2.3, 'ahsap');
    varil(-3.1, -1.6, '#b8322b'); varil(-2.5, -1.9, '#b8322b'); varil(5.3, 1.6); varil(5.9, 1.9);
    palet(-10.6, -0.6); palet(-10.6, 5.6); palet(-9.2, 7.0);
    // forklift
    { const x = 4.2, z = 6.6;
      kutu(M.sari, x - 0.65, 0.25, z - 1.0, x + 0.65, 1.25, z + 0.9, 'metal');
      Y.kutu(M.koyuCelik, x - 0.6, 1.25, z - 0.2, x + 0.6, 1.35, z + 0.9);
      for (const dx of [-0.58, 0.58]) { Y.kutu(M.koyuCelik, x + dx - 0.04, 1.25, z - 0.2, x + dx + 0.04, 2.3, z - 0.12); Y.kutu(M.koyuCelik, x + dx - 0.04, 1.25, z + 0.82, x + dx + 0.04, 2.3, z + 0.9); }
      Y.kutu(M.koyuCelik, x - 0.62, 2.25, z - 0.2, x + 0.62, 2.32, z + 0.9);
      Y.kutu(M.koyuCelik, x - 0.4, 0.05, z - 1.1, x + 0.4, 2.6, z - 1.0);
      for (const dx of [-0.25, 0.25]) Y.kutu(M.koyuCelik, x + dx - 0.05, 0.05, z - 2.1, x + dx + 0.05, 0.1, z - 1.1);
      for (const [dx, dz] of [[-0.62, -0.7], [0.62, -0.7], [-0.62, 0.6], [0.62, 0.6]]) Y.silindir(M.lastik, x + dx, 0.28, z + dz, 0.28, 0.28, 0.2, 10, [0, 0, Math.PI / 2]);
      k(x - 0.4, 0, z - 2.1, x + 0.4, 0.12, z - 1.0, 'metal');
    }
    // ofis (güneydoğu köşe): x 6.4..11.6, z 3.6..8.6
    {
      const ofis = Y.mal('ofisDuvar', () => new THREE.MeshStandardMaterial({ map: doku.beton('#c9c5bb', false), roughness: 0.9 }));
      // batı duvarı: kapı z 4.2..5.3, pencere z 6..8 (y 1..2.2)
      kutu(ofis, 6.4, 0, 5.3, 6.6, 1.0, 8.6, 'duvar'); kutu(ofis, 6.4, 2.2, 5.3, 6.6, 3.0, 8.6, 'duvar'); kutu(ofis, 6.4, 1.0, 5.3, 6.6, 2.2, 6.0, 'duvar'); kutu(ofis, 6.4, 1.0, 8.0, 6.6, 2.2, 8.6, 'duvar');
      kutu(M.cam, 6.45, 1.0, 6.0, 6.55, 2.2, 8.0, 'cam');
      kutu(ofis, 6.4, 0, 3.6, 6.6, 3.0, 4.2, 'duvar'); kutu(ofis, 6.4, 2.25, 4.2, 6.6, 3.0, 5.3, 'duvar', { navYok: true });
      // kuzey duvarı: pencere x 8..10.4
      kutu(ofis, 6.4, 0, 3.6, 11.6, 1.0, 3.8, 'duvar'); kutu(ofis, 6.4, 2.2, 3.6, 11.6, 3.0, 3.8, 'duvar'); kutu(ofis, 6.6, 1.0, 3.6, 8.0, 2.2, 3.8, 'duvar'); kutu(ofis, 10.4, 1.0, 3.6, 11.6, 2.2, 3.8, 'duvar');
      kutu(M.cam, 8.0, 1.0, 3.65, 10.4, 2.2, 3.75, 'cam');
      kutu(ofis, 6.4, 3.0, 3.6, 11.6, 3.2, 8.6, 'duvar', { navYok: true });
      Y.kutu(M.koyuCelik, 6.35, 3.15, 3.55, 11.65, 3.25, 8.65);
      floresan(Y, 9, 2.95, 6.1, 1.6);
      // masa, sandalye, dolaplar, bilgisayar
      kutu(Y.renk('#6a4b33'), 8.2, 0.72, 6.6, 10.2, 0.78, 7.6, 'ahsap'); Y.kutu(Y.renk('#3b2a1d'), 8.25, 0, 6.65, 8.35, 0.72, 7.55); Y.kutu(Y.renk('#3b2a1d'), 10.05, 0, 6.65, 10.15, 0.72, 7.55);
      Y.kutu(M.koyuCelik, 9.0, 0.78, 7.15, 9.6, 1.2, 7.2); Y.kutu(M.ekran, 9.03, 0.82, 7.13, 9.57, 1.17, 7.15);
      kutu(M.celik, 10.9, 0, 4.0, 11.55, 1.9, 5.2, 'metal');
      for (const y of [0.45, 0.95, 1.45]) Y.kutu(M.koyuCelik, 10.88, y, 4.3, 10.9, y + 0.04, 4.9);
      Y.kutu(Y.renk('#1f2328'), 8.9, 0.45, 5.6, 9.4, 0.52, 6.1); Y.kutu(Y.renk('#1f2328'), 8.9, 0.52, 5.55, 9.4, 1.05, 5.6);
      // kanaldan ofise giriş ızgarası (yerde, sökülmüş)
      Y.ekle(M.izgara, donustur(new THREE.BoxGeometry(1.1, 0.04, 1.2), { p: [10.8, 0.03, 7.9], r: [0, 0.3, 0] }));
    }

    // ---------- havalandırma kanalı (doğu, eğilerek geçilir) ----------
    {
      const kanal = Y.mal('kanal', () => new THREE.MeshStandardMaterial({ map: doku.metal('#a4abb2'), roughness: 0.4, metalness: 0.7 }));
      kutu(kanal, 12, 0, 5.85, 16.2, 1.45, 6.0, 'metal'); kutu(kanal, 12, 0, 7.2, 16.2, 1.45, 7.35, 'metal');
      kutu(kanal, 12, 1.25, 5.85, 16.2, 1.45, 7.35, 'metal', { navYok: true });
      for (let x = 12.4; x < 16; x += 0.9) Y.kutu(M.koyuCelik, x, 1.45, 5.82, x + 0.06, 1.48, 7.38);
      Y.kutu(M.koyuCelik, 16.15, 1.25, 5.8, 16.25, 1.5, 7.4);
      Y.ekle(M.izgara, donustur(new THREE.BoxGeometry(1.2, 1.3, 0.04), { p: [16.9, 0.55, 6.1], r: [0, 0.9, -0.3] }));
    }

    // ---------- merdiven kulesi (kuzey, çatıya çıkış) ----------
    // 1. kol dışta (z -12.9..-11.7) batıdan girilir, doğuya yükselir; sahanlık doğuda;
    // 2. kol duvar dibinde (z -10.3..-9.1) batıya yükselir; üst sahanlık çatı kenarına bağlanır.
    {
      const kat1 = H / 2 + 0.15, cati = H + 0.3;
      merdiven(-1, -12.9, 3.5, -11.7, 'x+', kat1, 0);
      kutu(M.beton, 3.5, 0, -12.9, 5.0, kat1, -9.1, 'beton', {}, 0.6);
      kutu(M.beton, -1, 0, -11.7, 3.5, kat1, -9.1, 'beton', {}, 0.6);
      merdiven(-1, -10.3, 3.5, -9.1, 'x-', cati, kat1);
      kutu(M.beton, -2.5, 0, -10.3, -1, cati, -9, 'beton', {}, 0.6);
      korkuluk(-1, -12.96, 5.06, -12.9, 0, 1.0);
      korkuluk(5.0, -12.9, 5.06, -9.1, kat1);
      korkuluk(-1, -11.72, 3.5, -11.66, kat1);
      korkuluk(-2.56, -10.36, -1, -10.3, cati); korkuluk(-2.56, -10.3, -2.5, -9.0, cati); korkuluk(-1.06, -11.66, -1.0, -10.3, kat1);
      Y.kutu(M.seritli, -2.5, cati - 0.02, -9.2, -1, cati + 0.01, -9.0);
      Y.kutu(M.lamba, 4.0, kat1 + 2.2, -9.12, 4.6, kat1 + 2.3, -9.04);
    }

    // ---------- avlu: konteynerler, tır, siperler ----------
    konteyner(-19, -15.5, true, RENK_K[0]); konteyner(-19, -15.5, true, RENK_K[1], 2.59);
    konteyner(-9.5, -16.4, true, RENK_K[2]);
    konteyner(10.5, -16.0, true, RENK_K[3]); konteyner(17.5, -13.2, false, RENK_K[4]);
    konteyner(-20.5, -3.0, false, RENK_K[5]); konteyner(-17.6, 5.6, false, RENK_K[1]); konteyner(-17.6, 5.6, false, RENK_K[0], 2.59);
    konteyner(21.5, 11.0, false, RENK_K[2]);
    // tır dorsesi (doğu, x boyunca): altından eğilerek geçilir
    {
      const x0 = 14.2, x1 = 22.4, z0 = -6.6, z1 = -4.1;
      const dorse = Y.mal('dorse', () => new THREE.MeshStandardMaterial({ map: doku.oluklu('#d8dadc', 0.35), roughness: 0.5, metalness: 0.4 }));
      kutu(dorse, x0, 1.35, z0, x1, 4.0, z1, 'metal', { navYok: true }, 0.4);
      Y.kutu(M.koyuCelik, x0, 1.15, z0 + 0.1, x1, 1.35, z1 - 0.1);
      for (const x of [x1 - 2.2, x1 - 1.2]) for (const z of [z0 + 0.25, z1 - 0.25]) { Y.silindir(M.lastik, x, 0.5, z, 0.5, 0.5, 0.35, 12, [Math.PI / 2, 0, 0]); k(x - 0.5, 0, z - 0.2, x + 0.5, 1.0, z + 0.2, 'metal'); }
      Y.kutu(M.koyuCelik, x0 + 1.5, 0, z0 + 0.3, x0 + 1.6, 1.15, z0 + 0.4); Y.kutu(M.koyuCelik, x0 + 1.5, 0, z1 - 0.4, x0 + 1.6, 1.15, z1 - 0.3);
      // çekici
      const cek = Y.renk('#a8262a', { parlak: true });
      kutu(cek, x1 + 0.3, 0.6, z0 + 0.05, x1 + 3.2, 3.1, z1 - 0.05, 'metal');
      Y.kutu(Y.mal('aracCam', () => new THREE.MeshStandardMaterial({ color: '#1b2633', roughness: 0.1, metalness: 0.6 })), x1 + 2.4, 1.9, z0 + 0.1, x1 + 3.22, 2.8, z1 - 0.1);
      for (const x of [x1 + 0.9, x1 + 2.6]) for (const z of [z0 + 0.2, z1 - 0.2]) Y.silindir(M.lastik, x, 0.5, z, 0.5, 0.5, 0.35, 12, [Math.PI / 2, 0, 0]);
      Y.silindir(M.celik, x1 + 0.45, 3.4, z0 + 0.2, 0.08, 0.08, 1.4, 8);
    }
    // jersey bariyerleri ve palet yığınları
    bariyer(-9, 12.2, -4, 12.8); bariyer(2, 12.2, 7, 12.8); bariyer(-22, 11.5, -21.4, 15.5);
    palet(-23, -9.4); palet(-23, -8.0); palet(-21.6, -9.0, 0, false);
    palet(14.5, 1.4); palet(15.9, 1.6);
    varil(-14.2, -12.2, '#2d5b9a'); varil(-13.6, -12.5, '#2d5b9a'); varil(-14.0, -11.6, '#e0662a');
    varil(22.8, 3.0, '#3f7d4a'); varil(23.4, 3.4, '#3f7d4a');
    varil(14.4, 9.6, '#b8322b'); varil(15.0, 9.9, '#b8322b');
    sandik(Y, 18.4, 0, 3.6, 19.6, 1.2, 4.8); k(18.4, 0, 3.6, 19.6, 1.2, 4.8, 'ahsap');
    sandik(Y, 19.6, 0, 3.8, 20.6, 1.0, 4.8, 'metal'); k(19.6, 0, 3.8, 20.6, 1.0, 4.8, 'metal');
    sandik(Y, 1.0, 0, -15.6, 2.2, 1.2, -14.4); k(1.0, 0, -15.6, 2.2, 1.2, -14.4, 'ahsap');
    sandik(Y, -24.4, 0, 1.8, -23.2, 1.2, 3.0, 'metal'); k(-24.4, 0, 1.8, -23.2, 1.2, 3.0, 'metal');

    // ---------- güney otopark (Mavi doğuş) ----------
    for (let x = -18; x <= 18; x += 3) Y.kutu(M.beyaz, x - 0.05, 0.016, 14.2, x + 0.05, 0.02, 19.4);
    arac(-13.5, 16.8, false, '#c0392b'); arac(-4.5, 16.8, false, '#e8e8e4'); arac(10.5, 16.8, false, '#23262b'); arac(16.5, 16.8, false, '#2e6fbf');
    arac(19.6, -16.8, true, '#9aa3ad');
    // bekçi kulübesi
    {
      const x0 = -24.6, z0 = 15.6, x1 = -22.6, z1 = 18.4;
      const kul = Y.mal('kulube', () => new THREE.MeshStandardMaterial({ map: doku.beton('#d7d2c6', false), roughness: 0.9 }));
      kutu(kul, x0, 0, z0, x1, 2.6, z1, 'beton', { navYok: true }, 0.6);
      Y.kutu(M.cam, x1 - 0.02, 1.1, z0 + 0.4, x1 + 0.02, 2.1, z1 - 0.4); Y.kutu(M.cam, x0 + 0.3, 1.1, z0 - 0.02, x1 - 0.3, 2.1, z0 + 0.02);
      kutu(M.koyuCelik, x0 - 0.2, 2.6, z0 - 0.2, x1 + 0.2, 2.8, z1 + 0.2, 'metal', { navYok: true });
      // bariyer kolu
      Y.kutu(M.koyuCelik, x1 + 0.1, 0, 15.3, x1 + 0.4, 1.0, 15.6); Y.kutu(M.seritli, x1 + 0.25, 0.92, 15.4, x1 + 5.0, 1.0, 15.5);
    }
    for (const [x, z] of [[-18, 12.5], [0, 12.6], [18, 12.5], [-24.5, -4], [24.5, -2], [0, -19.2]]) direk(x, z);
    // depo üzerinde yazı
    Y.ekle(Y.mal('yaziDepo', () => new THREE.MeshStandardMaterial({ map: doku.yazi('DEPO 7', '#f2f2ee'), transparent: true, depthWrite: false, roughness: 0.8 }), { golge: false }), donustur(new THREE.PlaneGeometry(5, 5), { p: [6, 5.4, 9.03] }));

    Y.bitir(grup);
    grup.add(gokKubbe('#5a86b8', '#f0c99a', GUNES));
    // iç ışıklar
    const i1 = new THREE.PointLight('#ffe3b8', 9, 14, 1.5); i1.position.set(-6, 5.4, 0.5); grup.add(i1);
    const i2 = new THREE.PointLight('#ffe3b8', 9, 14, 1.5); i2.position.set(5, 5.4, 0.5); grup.add(i2);
    const i3 = new THREE.PointLight('#fff2dc', 3.5, 6, 1.6); i3.position.set(9, 2.5, 6.1); grup.add(i3);

    return {
      kutular: K,
      sinir: { x0: -26, x1: 26, z0: -20, z1: 20 },
      merkez: [0, 0],
      dogma: [[-21, 0, -11.5], [-22, 0, 9.5], [0, 0, -16.5], [14.5, 0, -10], [20.5, 0, 7], [23.5, 0, -10], [-6.5, H + 0.3, -0.5], [9.0, H + 0.3, 4.9], [-6, 0, -2.4], [-3, 0, 6.6], [6, AK, -7.8], [0.5, 0, 14.2], [-17, 0, 17], [22, 0, 17.5]],
      takim: {
        k: [[-9.2, 0, -1.4], [-9.2, 0, 3.2], [-5.4, 0, 6.4], [-4.6, 0, -2.6], [0.6, 0, -2.6], [-1.2, 0, 6.4]],
        m: [[-8.8, 0, 17.6], [-1.2, 0, 18.2], [4.2, 0, 17.6], [7.6, 0, 18.2], [13.4, 0, 17.6], [-17.6, 0, 17.4]],
      },
      ortam: { tavanli: false, hemi: ['#c9d8ea', '#6e6457', 0.62], gunes: { renk: '#ffd6a8', guc: 2.4, yon: GUNES, alan: 32 }, sis: ['#d7c3ad', 45, 160], arka: '#d8c1a6', maruz: 0.9, cevre: 0.42 },
      guncelle(dt, zaman) {
        i1.intensity = 9 + Math.sin(zaman * 47) * (Math.sin(zaman * 0.7) > 0.96 ? 4 : 0);
      },
    };
  },
};
