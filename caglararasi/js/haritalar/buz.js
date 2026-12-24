// Buz Dünyası: donmuş göl, buz mağarası, küçük araştırma istasyonu, düşmüş uçak
import * as THREE from 'three';
import { Yapici, doku, rng, donustur, gokKubbe, kaya, camAgaci, sandik } from '../insa.js';

const GUNES = [-28, 22, 18];

export default {
  id: 'buz', ad: 'Buz Dünyası', ozet: 'Donmuş göl kaygan: kayarak hızla geç. Kuzeyde istasyonun çatısı, güneyde buz mağarası. Ara ara kar fırtınası çıkar.',
  renk: '#7fd3ff',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek });
    const Y = new Yapici();
    const r = rng(77);
    const M = {
      kar: Y.mal('karZemin', () => new THREE.MeshStandardMaterial({ map: doku.kar(), roughness: 0.92 }), { golge: false }),
      karY: Y.mal('karYumusak', () => new THREE.MeshStandardMaterial({ color: '#f4f8fb', roughness: 0.85 })),
      buz: Y.mal('gol', () => new THREE.MeshStandardMaterial({ map: doku.buz(), color: '#d9f3ff', roughness: 0.07, metalness: 0.05, envMapIntensity: 1.6 }), { golge: false }),
      kaya: Y.mal('kaya', () => new THREE.MeshStandardMaterial({ map: doku.kaya('#6f7984'), roughness: 0.9, flatShading: true })),
      kayaKoyu: Y.mal('kayaKoyu', () => new THREE.MeshStandardMaterial({ map: doku.kaya('#525b66'), roughness: 0.92, flatShading: true })),
      buzKristal: Y.mal('kristal', () => new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: '#4fc8ff', emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.82 }), { golge: false }),
      sarkit: Y.mal('sarkit', () => new THREE.MeshStandardMaterial({ color: '#d8f4ff', roughness: 0.1, transparent: true, opacity: 0.8 }), { golge: false }),
      ahsap: Y.mal('kulubeAhsap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#8b5a34', 6), roughness: 0.85 })),
      ahsapKoyu: Y.mal('ahsapKoyu', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#5b3a22', 5), roughness: 0.9 })),
      panel: Y.mal('istasyonPanel', () => new THREE.MeshStandardMaterial({ map: doku.panel('#e6e9ec', '#ff6a3a'), roughness: 0.55 })),
      turuncu: Y.renk('#e8622c'),
      kirmizi: Y.renk('#c8342b'),
      celik: Y.renk('#8e98a3', { metal: true }),
      koyuCelik: Y.renk('#3b434c', { metal: true }),
      izgara: Y.mal('izgaraMetal2', () => new THREE.MeshStandardMaterial({ map: doku.metal('#7e8892', 'baklava'), roughness: 0.45, metalness: 0.5 })),
      cam: Y.mal('cam', () => new THREE.MeshStandardMaterial({ color: '#a9d2e6', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }), { golge: false }),
      ekran: Y.renk('#59d3ff', { isik: 1.2, golge: false }),
      lamba: Y.mal('sicakLamba', () => new THREE.MeshStandardMaterial({ color: '#ffd49a', emissive: '#ffb35a', emissiveIntensity: 2.4 }), { golge: false }),
      ates: Y.mal('ates', () => new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.9 }), { golge: false }),
    };

    // ---------- zemin ve dış dünya ----------
    k(-24, -1, -18, 24, 0, 18, 'kar');
    Y.kutu(M.kar, -60, -1, -60, 60, 0, 60, 0.12);
    // görünmez sınır (kayalık)
    k(-26, 0, -20, -22, 12, 20, 'kaya', { navYok: true }); k(22, 0, -20, 26, 12, 20, 'kaya', { navYok: true });
    k(-26, 0, -20, 26, 12, -16, 'kaya', { navYok: true }); k(-26, 0, 16, 26, 12, 20, 'kaya', { navYok: true });
    // kenar kayaları
    let t = 1;
    for (let x = -22; x <= 22; x += 2.6) {
      kaya(Y, M.kaya, x + r() * 1.2, 0.2, -17.2 - r() * 0.8, 1.6 + r() * 1.4, 1.8 + r() * 2.6, 1.4 + r(), t++, r() * 6);
      kaya(Y, M.kaya, x + r() * 1.2, 0.2, 17.2 + r() * 0.8, 1.6 + r() * 1.4, 1.8 + r() * 2.6, 1.4 + r(), t++, r() * 6);
    }
    for (let z = -16; z <= 16; z += 2.6) {
      kaya(Y, M.kaya, -23.2 - r() * 0.8, 0.2, z + r(), 1.4 + r(), 1.8 + r() * 2.8, 1.6 + r() * 1.4, t++, r() * 6);
      kaya(Y, M.kaya, 23.2 + r() * 0.8, 0.2, z + r(), 1.4 + r(), 1.8 + r() * 2.8, 1.6 + r() * 1.4, t++, r() * 6);
    }
    // kenar kar yığıntıları
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2, x = Math.cos(a) * (21 + r()), z = Math.sin(a) * (15 + r());
      kaya(Y, M.karY, Math.max(-21.6, Math.min(21.6, x)), -0.1, Math.max(-15.6, Math.min(15.6, z)), 1.2 + r() * 1.4, 0.35 + r() * 0.4, 1 + r(), t++, r() * 6);
    }
    // uzak dağlar
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + r() * 0.2, d = 95 + r() * 40, h = 30 + r() * 38;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      Y.ekle(M.kayaKoyu, donustur(new THREE.ConeGeometry(h * 0.9, h, 7), { p: [x, h / 2 - 4, z], r: [0, r() * 6, 0] }));
      Y.ekle(M.karY, donustur(new THREE.ConeGeometry(h * 0.42, h * 0.47, 7), { p: [x, h * 0.78 - 4, z], r: [0, r() * 6, 0] }));
    }
    // dış çam ormanı (arka plan)
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = 30 + r() * 28;
      camAgaci(Y, Math.cos(a) * d * 1.15, Math.sin(a) * d, 6 + r() * 5, 300 + i);
    }

    // ---------- donmuş göl ----------
    const golSekil = new THREE.Shape();
    const gw = 10.5, gd = 6.5, gr = 3.2;
    golSekil.moveTo(-gw + gr, -gd); golSekil.lineTo(gw - gr, -gd); golSekil.quadraticCurveTo(gw, -gd, gw, -gd + gr);
    golSekil.lineTo(gw, gd - gr); golSekil.quadraticCurveTo(gw, gd, gw - gr, gd); golSekil.lineTo(-gw + gr, gd);
    golSekil.quadraticCurveTo(-gw, gd, -gw, gd - gr); golSekil.lineTo(-gw, -gd + gr); golSekil.quadraticCurveTo(-gw, -gd, -gw + gr, -gd);
    const golGeo = new THREE.ShapeGeometry(golSekil, 12);
    golGeo.rotateX(-Math.PI / 2); golGeo.translate(0, 0.012, 0);
    { const p = golGeo.attributes.position, u = golGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.12, p.getZ(i) * 0.12); }
    Y.ekle(M.buz, golGeo);
    // göl kenarındaki kar kabarıkları
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2;
      const x = Math.sign(Math.cos(a)) * Math.min(gw + 0.3, Math.abs(Math.cos(a)) * (gw + 3.2)), z = Math.sign(Math.sin(a)) * Math.min(gd + 0.3, Math.abs(Math.sin(a)) * (gd + 3.2));
      kaya(Y, M.karY, x, -0.18, z, 0.9 + r() * 0.8, 0.28 + r() * 0.2, 0.7 + r() * 0.5, t++, r() * 6);
    }
    // gölde buz sütunları
    const buzSutun = (x, z, h, s) => {
      kaya(Y, M.buzKristal, x, h * 0.45, z, 0.7 * s, h * 0.55, 0.6 * s, t++, r() * 6);
      kaya(Y, M.karY, x, h * 0.98, z, 0.55 * s, 0.18, 0.5 * s, t++);
      k(x - 0.55 * s, 0, z - 0.5 * s, x + 0.55 * s, h, z + 0.5 * s, 'buz');
    };
    buzSutun(-6.5, 3.2, 2.4, 1.1); buzSutun(6.8, -3.4, 2.2, 1.0); buzSutun(-7.6, -3.8, 1.3, 1.25); buzSutun(7.2, 3.9, 1.4, 1.2);

    // ---------- göl ortası: buz balıkçı kulübesi ----------
    {
      const x0 = -1.5, x1 = 1.5, z0 = -1.25, z1 = 1.25, d = 0.12, H = 2.35;
      const duvar = (a, b, c, d2, y0, y1) => { k(a, y0, b, c, y1, d2, 'ahsap'); Y.kutu(M.ahsap, a, y0, b, c, y1, d2, 1.2); };
      for (const [za, zb] of [[z0, z0 + d], [z1 - d, z1]]) {
        duvar(x0, za, x1, zb, 0, 1.0); duvar(x0, za, x1, zb, 1.65, H);
        duvar(x0, za, -0.45, zb, 1.0, 1.65); duvar(0.45, za, x1, zb, 1.0, 1.65);
        Y.kutu(M.ahsapKoyu, -0.5, 0.96, za - 0.03, 0.5, 1.02, zb + 0.03); // pencere eşiği
      }
      for (const [xa, xb] of [[x0, x0 + d], [x1 - d, x1]]) {
        duvar(xa, z0, xb, -0.55, 0, H); duvar(xa, 0.55, xb, z1, 0, H); duvar(xa, -0.55, xb, 0.55, 2.0, H);
      }
      // çatı: iki eğimli yüz
      for (const s of [-1, 1]) Y.ekle(M.ahsapKoyu, donustur(new THREE.BoxGeometry(3.4, 0.1, 1.6), { p: [0, H + 0.33, s * 0.68], r: [s * 0.42, 0, 0] }));
      for (const s of [-1, 1]) Y.ekle(M.karY, donustur(new THREE.BoxGeometry(3.3, 0.08, 1.55), { p: [0, H + 0.42, s * 0.66], r: [s * 0.42, 0, 0] }));
      k(x0 - 0.15, H, z0 - 0.2, x1 + 0.15, H + 0.75, z1 + 0.2, 'ahsap');
      Y.silindir(M.koyuCelik, 0.9, H + 0.6, -0.4, 0.07, 0.07, 1.1, 8); // soba borusu
      // içerde: buz deliği, tabure, fener
      Y.silindir(Y.renk('#0e2a3a', { parlak: true }), -0.3, 0.015, 0.2, 0.32, 0.32, 0.02, 16);
      Y.silindir(M.ahsapKoyu, 0.6, 0.22, 0.5, 0.18, 0.2, 0.44, 8);
      Y.kutu(M.lamba, -0.08, 1.98, -0.08, 0.08, 2.14, 0.08);
      k(0.42, 0, 0.32, 0.78, 0.44, 0.68, 'ahsap');
    }

    // ---------- kuzey: araştırma istasyonu ----------
    const ix0 = -9, ix1 = 3, iz0 = -15.5, iz1 = -10.5, IH = 3.3, dw = 0.2;
    {
      const duvar = (a, b, c, d2, y0, y1) => { k(a, y0, b, c, y1, d2, 'metal'); Y.kutu(M.panel, a, y0, b, c, y1, d2, 0.35); };
      // taban
      k(ix0 - 0.2, 0, iz0 - 0.2, ix1 + 0.2, 0.3, iz1 + 0.2, 'metal'); Y.kutu(M.izgara, ix0 - 0.2, 0, iz0 - 0.2, ix1 + 0.2, 0.3, iz1 + 0.2, 1);
      // kuzey ve batı/doğu duvarları
      duvar(ix0, iz0, ix1, iz0 + dw, 0.3, IH);
      duvar(ix0, iz0, ix0 + dw, iz1, 0.3, 1.2); duvar(ix0, iz0, ix0 + dw, iz1, 2.2, IH);
      duvar(ix0, iz0, ix0 + dw, -14.2, 1.2, 2.2); duvar(ix0, -11.8, ix0 + dw, iz1, 1.2, 2.2);
      k(ix0, 1.2, -14.2, ix0 + dw, 2.2, -11.8, 'cam', { isinGecer: true }); Y.kutu(M.cam, ix0 + 0.03, 1.2, -14.2, ix0 + dw - 0.03, 2.2, -11.8);
      duvar(ix1 - dw, iz0, ix1, iz1, 0.3, IH);
      // güney duvarı: iki kapı, iki pencere
      const gz0 = iz1 - dw, gz1 = iz1;
      duvar(ix0, gz0, -6.2, gz1, 0.3, IH); duvar(-4.8, gz0, -3.6, gz1, 0.3, IH); duvar(-1.4, gz0, 0.0, gz1, 0.3, IH); duvar(1.4, gz0, ix1, gz1, 0.3, IH);
      duvar(-6.2, gz0, -4.8, gz1, 2.5, IH); duvar(0.0, gz0, 1.4, gz1, 2.5, IH);
      duvar(-3.6, gz0, -1.4, gz1, 0.3, 1.25); duvar(-3.6, gz0, -1.4, gz1, 2.3, IH);
      k(-3.6, 1.25, gz0, -1.4, 2.3, gz1, 'cam', { isinGecer: true }); Y.kutu(M.cam, -3.6, 1.25, gz0 + 0.03, -1.4, 2.3, gz1 - 0.03);
      // çatı
      k(ix0 - 0.25, IH, iz0 - 0.25, ix1 + 0.25, IH + 0.2, iz1 + 0.25, 'metal'); Y.kutu(M.koyuCelik, ix0 - 0.25, IH, iz0 - 0.25, ix1 + 0.25, IH + 0.2, iz1 + 0.25);
      Y.kutu(M.karY, ix0 - 0.2, IH + 0.2, iz0 - 0.2, ix1 - 1.2, IH + 0.27, iz1 + 0.2);
      // turuncu şerit ve yazı
      Y.kutu(M.turuncu, ix0 - 0.01, 2.6, iz1 - 0.01, ix1 + 0.01, 2.85, iz1 + 0.02);
      const yazi = Y.mal('tabelaKutup', () => new THREE.MeshBasicMaterial({ map: doku.yazi('KUTUP-7', '#ffffff', 'rgba(0,0,0,0)'), transparent: true }), { golge: false });
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(2.4, 2.4), { p: [-7.4, 2.95, iz1 + 0.04] }));
      // kapı üstü lambalar
      for (const x of [-5.5, 0.7]) { Y.kutu(M.lamba, x - 0.15, 2.6, iz1, x + 0.15, 2.7, iz1 + 0.12); Y.kutu(M.koyuCelik, x - 0.7, 2.5, iz1, x + 0.7, 2.56, iz1 + 0.5); }
      // içerisi: masalar, ekranlar, raf, sunucu
      const masa = (x0, z0, x1, z1) => {
        k(x0, 0.3, z0, x1, 1.08, z1, 'metal');
        Y.kutu(M.celik, x0, 1.0, z0, x1, 1.08, z1); Y.kutu(M.koyuCelik, x0 + 0.05, 0.3, z0 + 0.05, x0 + 0.12, 1.0, z1 - 0.05); Y.kutu(M.koyuCelik, x1 - 0.12, 0.3, z0 + 0.05, x1 - 0.05, 1.0, z1 - 0.05);
      };
      masa(-8.6, -15.1, -6.2, -14.3); masa(-2.8, -15.1, 0.2, -14.3);
      for (const x of [-8.0, -6.9, -2.2, -0.8]) { Y.kutu(M.koyuCelik, x - 0.3, 1.08, -14.95, x + 0.3, 1.5, -14.88); Y.kutu(M.ekran, x - 0.27, 1.11, -14.88, x + 0.27, 1.47, -14.86); }
      k(1.6, 0.3, -15.2, 2.6, 2.4, -14.4, 'metal'); Y.kutu(M.koyuCelik, 1.6, 0.3, -15.2, 2.6, 2.4, -14.4);
      for (let i = 0; i < 9; i++) Y.kutu(i % 3 ? Y.renk('#3dff8a', { isik: 1.5, golge: false }) : Y.renk('#ff4d3d', { isik: 1.5, golge: false }), 1.7 + (i % 3) * 0.08, 0.6 + Math.floor(i / 3) * 0.55, -14.39, 1.74 + (i % 3) * 0.08, 0.64 + Math.floor(i / 3) * 0.55, -14.38);
      k(-5.2, 0.3, -13.4, -3.4, 1.0, -12.4, 'metal'); Y.kutu(M.celik, -5.2, 0.92, -13.4, -3.4, 1.0, -12.4); Y.kutu(M.koyuCelik, -4.9, 0.3, -13.1, -3.7, 0.92, -12.7);
      Y.kure(Y.renk('#3a7bd5', { parlak: true }), -4.3, 1.25, -12.9, 0.24, [1, 1, 1], 16); // dünya küresi
      // tavan lambaları
      for (const x of [-7, -3, 1]) Y.kutu(Y.mal('floresan', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.2 }), { golge: false }), x - 0.9, IH - 0.06, -13.1, x + 0.9, IH - 0.02, -12.9);
    }
    // dış merdiven (doğu) ve çatı
    {
      const n = 8, h = (IH + 0.2) / n;
      for (let i = 1; i <= n; i++) {
        const za = -10.6 - (i - 1) * 0.5, zb = za - 0.5;
        k(3.2, 0, zb, 4.6, h * i, za, 'metal');
        Y.kutu(M.izgara, 3.2, h * i - 0.06, zb, 4.6, h * i, za, 1);
      }
      k(3.0, 0, -15.6, 4.6, IH + 0.2, -14.6, 'metal'); Y.kutu(M.izgara, 3.0, IH + 0.14, -15.6, 4.6, IH + 0.2, -14.6, 1);
      Y.kutu(M.koyuCelik, 4.5, 0, -15.5, 4.6, IH + 0.2, -15.4); Y.kutu(M.koyuCelik, 4.5, 0, -10.7, 4.6, 0.5, -10.6);
      Y.ekle(M.turuncu, donustur(new THREE.BoxGeometry(0.05, 0.05, Math.hypot(4, IH)), { p: [4.62, IH / 2 + 0.95, -12.6], r: [-Math.atan2(IH, 4), 0, 0] }));
      // çatı korkuluğu (merdiven çıkışı açık)
      const kor = (a, b, c, d2) => { k(a, IH + 0.2, b, c, IH + 1.15, d2, 'metal', { isinGecer: true }); Y.kutu(M.turuncu, a, IH + 1.05, b, c, IH + 1.12, d2); };
      kor(ix0 - 0.25, iz0 - 0.25, ix1 + 0.25, iz0 - 0.15); kor(ix0 - 0.25, iz1 + 0.15, ix1 + 0.25, iz1 + 0.25); kor(ix0 - 0.25, iz0 - 0.25, ix0 - 0.15, iz1 + 0.25);
      kor(ix1 + 0.15, iz1 - 1.5, ix1 + 0.25, iz1 + 0.25);
      for (let x = ix0; x <= ix1; x += 1.5) { Y.kutu(M.turuncu, x - 0.03, IH + 0.2, iz0 - 0.24, x + 0.03, IH + 1.1, iz0 - 0.16); Y.kutu(M.turuncu, x - 0.03, IH + 0.2, iz1 + 0.16, x + 0.03, IH + 1.1, iz1 + 0.24); }
      // anten, radar, güneş paneli, siper kasaları
      Y.silindir(M.celik, -7.8, IH + 3.2, -14.6, 0.06, 0.1, 6, 8);
      for (let i = 0; i < 4; i++) Y.kutu(M.kirmizi, -7.86, IH + 1 + i * 1.4, -14.66, -7.74, IH + 1.12 + i * 1.4, -14.54);
      Y.kutu(Y.renk('#ff3b2f', { isik: 3, golge: false }), -7.86, IH + 6.15, -14.66, -7.74, IH + 6.27, -14.54);
      const radar = new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, 1.1);
      Y.ekle(Y.renk('#e8ecef'), donustur(radar, { p: [-1.5, IH + 1.4, -14.4], r: [-0.9, 0.5, 0] }));
      Y.silindir(M.celik, -1.5, IH + 0.75, -14.4, 0.08, 0.12, 1.1, 8);
      k(-2.1, IH + 0.2, -15.0, -0.9, IH + 1.1, -13.8, 'metal');
      for (const x of [-5.5, -4.0]) { Y.ekle(Y.renk('#1d3557', { parlak: true }), donustur(new THREE.BoxGeometry(1.3, 0.05, 1.0), { p: [x, IH + 0.75, -11.6], r: [0.5, 0, 0] })); Y.kutu(M.celik, x - 0.05, IH + 0.2, -11.65, x + 0.05, IH + 0.6, -11.55); }
      sandik(Y, 0.2, IH + 0.2, -12.2, 1.2, IH + 1.1, -11.2, 'metal'); k(0.2, IH + 0.2, -12.2, 1.2, IH + 1.1, -11.2, 'metal');
      sandik(Y, -8.6, IH + 0.2, -12.0, -7.6, IH + 0.9, -11.0, 'metal'); k(-8.6, IH + 0.2, -12.0, -7.6, IH + 0.9, -11.0, 'metal');
    }

    // ---------- jeneratör hangarı ve yakıt tankları ----------
    {
      const hx0 = 7, hx1 = 12.4, hz0 = -15.6, hz1 = -11.8, HH = 2.8;
      const d = (a, b, c, d2, y0, y1) => { k(a, y0, b, c, y1, d2, 'metal'); Y.kutu(Y.mal('hangar', () => new THREE.MeshStandardMaterial({ map: doku.metal('#7d8f6e'), roughness: 0.6, metalness: 0.3 })), a, y0, b, c, y1, d2, 0.6); };
      d(hx0, hz0, hx1, hz0 + 0.15, 0, HH); d(hx0, hz0, hx0 + 0.15, hz1, 0, HH); d(hx1 - 0.15, hz0, hx1, hz1, 0, HH);
      k(hx0 - 0.2, HH, hz0 - 0.2, hx1 + 0.2, HH + 0.2, hz1 + 0.4, 'metal'); Y.kutu(M.koyuCelik, hx0 - 0.2, HH, hz0 - 0.2, hx1 + 0.2, HH + 0.2, hz1 + 0.4);
      Y.kutu(M.karY, hx0 - 0.15, HH + 0.2, hz0 - 0.15, hx1 + 0.15, HH + 0.3, hz1 + 0.35);
      Y.kutu(Y.mal('serit', () => new THREE.MeshStandardMaterial({ map: doku.seritli(), roughness: 0.6 })), hx0, HH - 0.25, hz1 + 0.2, hx1, HH, hz1 + 0.4, 1.6);
      // kar aracı
      const ax = 9.7, az = -13.6;
      Y.kutu(M.kirmizi, ax - 1.6, 0.45, az - 0.75, ax + 1.0, 1.3, az + 0.75);
      Y.kutu(M.kirmizi, ax - 0.4, 1.3, az - 0.7, ax + 0.9, 2.0, az + 0.7);
      Y.kutu(Y.renk('#22303d', { parlak: true }), ax - 0.42, 1.38, az - 0.72, ax + 0.92, 1.9, az + 0.72);
      for (const s of [-1, 1]) Y.kutu(Y.renk('#1b1c1e'), ax - 1.7, 0, az + s * 0.95 - 0.25, ax + 1.1, 0.55, az + s * 0.95 + 0.25);
      k(ax - 1.7, 0, az - 1.2, ax + 1.1, 1.3, az + 1.2, 'metal'); k(ax - 0.4, 1.3, az - 0.7, ax + 0.9, 2.0, az + 0.7, 'metal');
      // yakıt tankları
      for (const z of [-14.6, -12.6]) {
        Y.silindir(M.turuncu, 15.2, 1.05, z, 0.75, 0.75, 3.4, 16, [0, 0, Math.PI / 2]);
        for (const x of [13.9, 16.5]) Y.kutu(M.koyuCelik, x - 0.1, 0, z - 0.55, x + 0.1, 0.5, z + 0.55);
        Y.kutu(M.karY, 13.8, 1.7, z - 0.4, 16.6, 1.82, z + 0.4);
        k(13.5, 0, z - 0.78, 16.9, 1.8, z + 0.78, 'metal');
      }
    }

    // ---------- güney: buz mağarası ----------
    {
      const mx0 = -15, mx1 = 1, tz0 = 11.3, tz1 = 13.7, MH = 4.5, TH = 2.8;
      k(mx0, 0, 9.5, -7.5, MH, tz0, 'kaya'); k(-5.5, 0, 9.5, mx1, MH, tz0, 'kaya'); k(-7.5, 2.6, 9.5, -5.5, MH, tz0, 'kaya');
      k(mx0, 0, tz1, mx1, MH, 15.5, 'kaya');
      k(mx0, TH, tz0, mx1, MH, tz1, 'kaya');
      // görünüm: dış kaya kabuğu
      for (let x = mx0 + 0.8; x <= mx1 - 0.6; x += 1.9) {
        if (x > -8.2 && x < -4.9) { kaya(Y, M.kaya, x, 3.4, 10.0, 1.2, 1.3, 0.9, t++, r() * 6); continue; }
        kaya(Y, M.kaya, x, 1.6, 9.9 + r() * 0.3, 1.3 + r() * 0.3, 2.4 + r() * 0.6, 0.9, t++, r() * 6);
        kaya(Y, M.kaya, x, 1.6, 15.2, 1.4, 2.6 + r() * 0.5, 0.9, t++, r() * 6);
      }
      for (const x of [mx0, mx1]) for (const z of [10.4, 14.6]) kaya(Y, M.kaya, x, 1.8, z, 1.1, 2.6, 1.3, t++, r() * 6);
      // tünel iç yüzleri (koyu kaya)
      Y.kutu(M.kayaKoyu, mx0, TH, tz0, mx1, TH + 0.15, tz1, 0.5);
      Y.kutu(M.kayaKoyu, mx0, 0, tz1 - 0.05, mx1, TH, tz1, 0.5);
      Y.kutu(M.kayaKoyu, mx0, 0, tz0, -7.5, TH, tz0 + 0.05, 0.5); Y.kutu(M.kayaKoyu, -5.5, 0, tz0, mx1, TH, tz0 + 0.05, 0.5);
      // üst: kar örtüsü
      Y.kutu(M.karY, mx0 - 0.3, MH, 9.3, mx1 + 0.3, MH + 0.18, 15.7);
      for (let i = 0; i < 9; i++) kaya(Y, M.karY, mx0 + 1 + r() * 14, MH + 0.1, 10 + r() * 5, 1 + r(), 0.3, 0.8 + r() * 0.6, t++);
      // sarkıtlar ve kristaller
      for (let x = mx0 + 0.6; x < mx1; x += 0.55 + r() * 0.5) {
        const z = tz0 + 0.2 + r() * (tz1 - tz0 - 0.4), L = 0.25 + r() * 0.55;
        Y.ekle(M.sarkit, donustur(new THREE.ConeGeometry(0.05 + r() * 0.06, L, 6), { p: [x, TH - L / 2, z], r: [Math.PI, 0, 0] }));
      }
      for (let i = 0; i < 14; i++) {
        const x = mx0 + 0.5 + r() * 15, z = r() < 0.5 ? tz0 + 0.12 : tz1 - 0.12, h = 0.4 + r() * 0.9;
        Y.ekle(M.buzKristal, donustur(new THREE.OctahedronGeometry(1, 0), { p: [x, h * 0.45, z], r: [r() * 0.5, r() * 3, (r() - 0.5) * 0.6], s: [0.16, h, 0.16] }));
      }
      // mağaraya kar rampası (doğudan çıkış): görünmez basamaklar + eğimli kar
      const n = 10, h = MH / n;
      for (let i = 1; i <= n; i++) { const xa = mx1 + (n - i) * 0.5; k(xa, 0, 9.6, xa + 0.5, h * i, 11.2, 'kar'); }
      const L = Math.hypot(n * 0.5, MH);
      Y.ekle(M.karY, donustur(new THREE.BoxGeometry(L, 0.5, 1.8), { p: [mx1 + n * 0.25, MH / 2 - 0.12, 10.4], r: [0, 0, -Math.atan2(MH, n * 0.5)] }));
      Y.ekle(M.kaya, donustur(new THREE.BoxGeometry(L * 0.98, 1.2, 0.3), { p: [mx1 + n * 0.25, MH / 2 - 0.5, 9.45], r: [0, 0, -Math.atan2(MH, n * 0.5)] }));
      // üstte siper kayaları
      kaya(Y, M.kaya, -4, MH + 0.4, 10.2, 0.9, 0.6, 0.6, t++); k(-4.8, MH, 9.7, -3.2, MH + 0.8, 10.7, 'kaya');
      kaya(Y, M.kaya, -11, MH + 0.4, 10.3, 1.0, 0.6, 0.6, t++); k(-11.9, MH, 9.8, -10.1, MH + 0.8, 10.8, 'kaya');
    }

    // ---------- güneydoğu: kamp ----------
    {
      const cadir = (x, z, ry, renk) => {
        const g = new THREE.CylinderGeometry(1.25, 1.25, 2.6, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2);
        Y.ekle(Y.renk(renk), donustur(g, { p: [x, 0.62, z], r: [0, ry, 0], s: [1, 1, 1] }));
        k(x - 1.3, 0, z - 1.3, x + 1.3, 1.6, z + 1.3, 'kumas');
      };
      cadir(9.5, 13.8, 0.2, '#d9822b'); cadir(14.2, 12.8, -0.35, '#2b7bd9');
      // kamp ateşi
      const fx = 11.6, fz = 10.6;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; Y.kure(M.kaya, fx + Math.cos(a) * 0.55, 0.1, fz + Math.sin(a) * 0.55, 0.16, [1, 0.7, 1], 6); }
      for (let i = 0; i < 4; i++) Y.ekle(M.ahsapKoyu, donustur(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), { p: [fx, 0.2, fz], r: [Math.PI / 2 - 0.4, i * 0.8, 0] }));
      Y.ekle(M.ates, donustur(new THREE.ConeGeometry(0.28, 0.75, 7), { p: [fx, 0.5, fz] }));
      Y.ekle(Y.mal('atesIc', () => new THREE.MeshBasicMaterial({ color: '#fff1b0' }), { golge: false }), donustur(new THREE.ConeGeometry(0.14, 0.45, 6), { p: [fx, 0.38, fz] }));
      for (const [x, z, ry] of [[10.0, 9.6, 0.3], [13.2, 10.0, -0.4]]) {
        Y.ekle(M.ahsap, donustur(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 10), { p: [x, 0.22, z], r: [0, ry, Math.PI / 2] }));
        k(x - 0.9, 0, z - 0.3, x + 0.9, 0.44, z + 0.3, 'ahsap');
      }
      for (const [x, z, h] of [[17.5, 14.2, 6.5], [19.6, 11.8, 7.5], [16.0, 9.8, 5.5], [20.2, 8.2, 6.8], [19.2, 14.8, 5.8]]) { camAgaci(Y, x, z, h, x * 13); k(x - 0.45, 0, z - 0.45, x + 0.45, h, z + 0.45, 'ahsap'); }
    }

    // ---------- batı: düşmüş uçak ----------
    {
      const ux = -16.8, uz = -3.0, ry = 0.25;
      const govde = Y.renk('#c9cfd6', { metal: true }), seritM = M.kirmizi;
      const P = (lx, ly, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [ux + lx * c + lz * s, ly, uz - lx * s + lz * c]; };
      Y.ekle(govde, donustur(new THREE.CylinderGeometry(0.85, 0.65, 7.5, 14), { p: P(0, 0.75, 0), r: [Math.PI / 2 - 0.06, ry, 0], sira: 'YXZ' }));
      Y.ekle(seritM, donustur(new THREE.CylinderGeometry(0.87, 0.82, 0.5, 14), { p: P(0, 0.85, -1.6), r: [Math.PI / 2 - 0.06, ry, 0], sira: 'YXZ' }));
      Y.ekle(Y.renk('#2b3138'), donustur(new THREE.SphereGeometry(0.62, 12, 8), { p: P(0, 1.0, -3.8), s: [1, 1, 1.2] }));
      // pervane (eğri)
      for (let i = 0; i < 3; i++) Y.ekle(M.koyuCelik, donustur(new THREE.BoxGeometry(0.16, 1.3, 0.05), { p: P(0, 1.05, -4.5), r: [0.2, ry, i * 2.1 + 0.4] }));
      // kanatlar: biri yerde, biri kırık
      Y.ekle(govde, donustur(new THREE.BoxGeometry(4.2, 0.14, 1.5), { p: P(2.6, 0.12, -1.2), r: [0, ry, 0.03] }));
      Y.ekle(govde, donustur(new THREE.BoxGeometry(3.0, 0.14, 1.4), { p: P(-2.4, 0.5, -1.0), r: [0.1, ry, 0.32] }));
      Y.ekle(seritM, donustur(new THREE.BoxGeometry(0.12, 1.5, 1.2), { p: P(0, 1.6, 3.3), r: [0, ry, 0] }));
      Y.ekle(govde, donustur(new THREE.BoxGeometry(2.6, 0.1, 0.9), { p: P(0, 1.0, 3.4), r: [0, ry, 0.08] }));
      // gövde üstü kar
      Y.ekle(M.karY, donustur(new THREE.BoxGeometry(1.0, 0.12, 6.2), { p: P(0, 1.55, 0.2), r: [-0.06, ry, 0] }));
      // çarpışma (yaklaşık)
      const kc = (lx0, lz0, lx1, lz1, y1, tur) => { const a = P(lx0, 0, lz0), b = P(lx1, 0, lz1); k(a[0], 0, a[2], b[0], y1, b[2], tur); };
      kc(-0.85, -4.0, 0.85, 3.8, 1.6, 'metal');
      kc(-3.9, -1.7, -0.85, -0.3, 1.0, 'metal');
      // etraftaki enkaz kasaları
      sandik(Y, -20.2, 0, -7.4, -19.0, 1.1, -6.2); k(-20.2, 0, -7.4, -19.0, 1.1, -6.2, 'ahsap');
      sandik(Y, -19.4, 0, -6.0, -18.6, 0.8, -5.2); k(-19.4, 0, -6.0, -18.6, 0.8, -5.2, 'ahsap');
      for (const [x, z, s] of [[-13.6, 2.8, 1.2], [-19.6, 4.6, 1.5], [-14.2, -8.6, 1.1]]) { kaya(Y, M.kaya, x, 0.4, z, s, s * 0.9, s * 0.8, t++, r() * 6); k(x - s * 0.8, 0, z - s * 0.7, x + s * 0.8, s * 1.15, z + s * 0.7, 'kaya'); kaya(Y, M.karY, x, s * 1.12, z, s * 0.7, 0.18, s * 0.6, t++); }
    }

    // ---------- doğu: kızak ve kardan adam, kasa yığını ----------
    {
      sandik(Y, 15.6, 0, -1.0, 17.0, 1.2, 0.4, 'metal'); k(15.6, 0, -1.0, 17.0, 1.2, 0.4, 'metal');
      sandik(Y, 15.9, 1.2, -0.7, 16.8, 2.0, 0.2, 'metal'); k(15.9, 1.2, -0.7, 16.8, 2.0, 0.2, 'metal');
      sandik(Y, 17.2, 0, 0.8, 18.2, 0.9, 1.8); k(17.2, 0, 0.8, 18.2, 0.9, 1.8, 'ahsap');
      // kardan adam
      const sx = 13.6, sz = 5.2;
      Y.kure(M.karY, sx, 0.45, sz, 0.55, [1, 0.9, 1], 14); Y.kure(M.karY, sx, 1.15, sz, 0.4, [1, 1, 1], 14); Y.kure(M.karY, sx, 1.68, sz, 0.28, [1, 1, 1], 12);
      Y.ekle(M.turuncu, donustur(new THREE.ConeGeometry(0.05, 0.3, 6), { p: [sx - 0.3, 1.7, sz], r: [0, 0, Math.PI / 2] }));
      for (const dz of [-0.09, 0.09]) Y.kure(Y.renk('#111'), sx - 0.24, 1.78, sz + dz, 0.03, [1, 1, 1], 6);
      Y.silindir(Y.renk('#1d1f22'), sx, 1.98, sz, 0.2, 0.2, 0.28, 12); Y.silindir(Y.renk('#1d1f22'), sx, 1.85, sz, 0.3, 0.3, 0.03, 12);
      Y.kutu(M.kirmizi, sx - 0.28, 1.42, sz - 0.3, sx + 0.28, 1.5, sz + 0.3);
      k(sx - 0.5, 0, sz - 0.5, sx + 0.5, 1.9, sz + 0.5, 'kar');
      // kızak
      Y.kutu(M.ahsap, 18.2, 0.25, -6.2, 19.2, 0.35, -4.0);
      for (const x of [18.25, 19.15]) Y.kutu(M.celik, x - 0.03, 0.03, -6.4, x + 0.03, 0.08, -3.9);
      k(18.2, 0, -6.2, 19.2, 0.35, -4.0, 'ahsap');
      // buz duvarı (yarım ay)
      for (let i = 0; i < 6; i++) {
        const a = -0.9 + i * 0.36, x = 12.6 + Math.cos(a) * 2.2, z = -6.6 + Math.sin(a) * 2.2;
        Y.ekle(M.buzKristal, donustur(new THREE.BoxGeometry(0.5, 1.15, 0.85), { p: [x, 0.57, z], r: [0, -a, 0] }));
        k(x - 0.4, 0, z - 0.4, x + 0.4, 1.15, z + 0.4, 'buz');
      }
      for (const [x, z, h] of [[19.8, -9.6, 6.2], [20.4, -13.4, 7], [17.4, 8.6, 5.4]]) { camAgaci(Y, x, z, h, x * 17); k(x - 0.45, 0, z - 0.45, x + 0.45, h, z + 0.45, 'ahsap'); }
      for (const [x, z, h] of [[-19.6, 11.0, 6.4], [-20.4, -13.0, 7.2], [-18.0, 14.4, 5.6]]) { camAgaci(Y, x, z, h, x * 19); k(x - 0.45, 0, z - 0.45, x + 0.45, h, z + 0.45, 'ahsap'); }
    }

    Y.bitir(grup);
    grup.add(gokKubbe('#3f74b8', '#d3e1ef', GUNES));

    // ışıklar: mağara, kulübe, ateş
    const magara = new THREE.PointLight('#5cc8ff', 9, 10, 1.6); magara.position.set(-7, 2.0, 12.5); grup.add(magara);
    const magara2 = new THREE.PointLight('#5cc8ff', 6, 8, 1.6); magara2.position.set(-12.5, 2.0, 12.5); grup.add(magara2);
    const kulube = new THREE.PointLight('#ffb35a', 5, 6, 1.6); kulube.position.set(0, 1.9, 0); grup.add(kulube);
    const istasyon = new THREE.PointLight('#e8f4ff', 7, 9, 1.6); istasyon.position.set(-3, 2.8, -13); grup.add(istasyon);
    const ates = new THREE.PointLight('#ff9a40', 10, 9, 1.6); ates.position.set(11.6, 1.1, 10.6); grup.add(ates);

    // kar taneleri
    const N = 2400, pos = new Float32Array(N * 3), hiz = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 56; pos[i * 3 + 1] = r() * 16; pos[i * 3 + 2] = (r() - 0.5) * 42; hiz[i] = 0.7 + r() * 0.9; }
    const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const kcv = document.createElement('canvas'); kcv.width = kcv.height = 32;
    { const g = kcv.getContext('2d'), rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.7)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 32, 32); }
    const kt = new THREE.CanvasTexture(kcv);
    const karM = new THREE.PointsMaterial({ size: 0.09, map: kt, transparent: true, depthWrite: false, opacity: 0.9, color: '#ffffff' });
    const kar = new THREE.Points(kg, karM); kar.frustumCulled = false; grup.add(kar);

    let firtina = 0;
    return {
      kutular: K,
      bolgeler: [
        { tip: 'buz', min: [-gw, -0.5, -gd + gr * 0.7], max: [gw, 1.2, gd - gr * 0.7] },
        { tip: 'buz', min: [-gw + gr * 0.7, -0.5, -gd], max: [gw - gr * 0.7, 1.2, gd] },
      ],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[-19, 0, -12.5], [19, 0, -9], [-19, 0, 13.4], [19.5, 0, 2.6], [-19.5, 0, 0.8], [5, 0, 13.6], [-4, 0, -8.6], [5.5, 0, -9.2], [-12, 0, -9.5], [12.5, 0, 8.2]],
      takim: { k: [[-19, 0, -12.5], [-19, 0, 13.4], [-19.5, 0, 0.8], [-12, 0, -9.5], [-13.5, 0, 7.6]], m: [[19, 0, -9], [19.5, 0, 2.6], [12.5, 0, 8.2], [17.5, 0, -3.5], [14.5, 0, -9.8]] },
      ortam: { tavanli: false, hemi: ['#d2e2f6', '#7a8ba0', 0.78], gunes: { renk: '#ffeed6', guc: 2.35, yon: GUNES, alan: 30 }, sis: ['#bfd0e2', 34, 120], arka: '#b4c9df', maruz: 0.8, cevre: 0.45 },
      guncelle(dt, zaman, sahne) {
        // fırtına: her 55 sn'de bir, 12 sn
        const c = zaman % 55, hedef = c > 40 && c < 52 ? 1 : 0;
        firtina += (hedef - firtina) * Math.min(1, dt * 0.6);
        const ruzgar = 0.6 + firtina * 5.5;
        const p = kg.attributes.position.array;
        for (let i = 0; i < N; i++) {
          p[i * 3 + 1] -= hiz[i] * (1 + firtina * 1.5) * dt;
          p[i * 3] += (ruzgar + Math.sin(zaman * 0.9 + i) * 0.4) * dt;
          if (p[i * 3 + 1] < 0) { p[i * 3 + 1] = 16; }
          if (p[i * 3] > 28) p[i * 3] -= 56;
        }
        kg.attributes.position.needsUpdate = true;
        karM.size = 0.09 + firtina * 0.05; karM.opacity = 0.85 + firtina * 0.15;
        if (sahne?.fog) { sahne.fog.far = 120 - firtina * 96; sahne.fog.near = 34 - firtina * 31; }
        ates.intensity = 8.5 + Math.sin(zaman * 13) * 1.2 + Math.sin(zaman * 7.3) * 0.9;
      },
    };
  },
};
