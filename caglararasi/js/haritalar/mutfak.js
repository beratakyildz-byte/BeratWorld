// Dev Mutfak: oyuncular fare boyunda. Tezgâh ve buzdolabı rafları dikey bir harita kurar; yanan ocak gözleri ve fırın kapağı yakar.
import * as THREE from 'three';
import { Yapici, doku, rng, donustur } from '../insa.js';

const TEZ = 4.4;            // tezgâh üstü
const RAF = [TEZ, 7.0, 9.6]; // buzdolabı rafları

export default {
  id: 'mutfak', ad: 'Dev Mutfak', ozet: 'Fare boyundasın. Kitap yığınından tezgâha, oradan buzdolabının raflarına çık. Yanan ocak gözüne basma.',
  renk: '#ff9f43',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek });
    const Y = new Yapici();
    const r = rng(909);
    const M = {
      zemin: Y.mal('mutfakZemin', () => new THREE.MeshStandardMaterial({ map: doku.fayans('#d9cdb5', '#a39579', 2), roughness: 0.4, metalness: 0.02 }), { golge: false }),
      duvar: Y.mal('mutfakDuvar', () => new THREE.MeshStandardMaterial({ color: '#f3e7cf', roughness: 0.9 }), { golge: false }),
      fayans: Y.mal('tezgahArkasi', () => new THREE.MeshStandardMaterial({ map: doku.fayans('#7fb7a8', '#e8efe9', 6), roughness: 0.3 }), { golge: false }),
      dolap: Y.mal('dolap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#c8935c', 3), roughness: 0.7 })),
      dolapKoyu: Y.mal('dolapKoyu', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#9a6a3e', 3), roughness: 0.75 })),
      tezgah: Y.mal('tezgah', () => new THREE.MeshStandardMaterial({ map: doku.mermer(), roughness: 0.25 })),
      kulp: Y.renk('#d8dde2', { metal: true, parlak: true }),
      celik: Y.renk('#c7cdd3', { metal: true, parlak: true }),
      siyahCam: Y.mal('ocakCam', () => new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.12, metalness: 0.3 })),
      beyaz: Y.renk('#f6f6f4'),
      buzdolabi: Y.mal('buzdolabi', () => new THREE.MeshStandardMaterial({ color: '#cdd4da', roughness: 0.3, metalness: 0.2 })),
      bdIc: Y.mal('bdIc', () => new THREE.MeshStandardMaterial({ color: '#d5dde3', roughness: 0.5 }), { golge: false }),
      rafCam: Y.mal('rafCam', () => new THREE.MeshStandardMaterial({ color: '#cdeaf2', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 })),
      ahsap: Y.mal('kesmeTahtasi', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#c99a62', 5), roughness: 0.6 })),
    };

    // ---------- oda kabuğu ----------
    k(-24, -1, -18, 24, 0, 18, 'zemin'); Y.kutu(M.zemin, -24, -1, -18, 24, 0, 18, 0.25);
    const duvar = (x0, z0, x1, z1) => { k(x0, 0, z0, x1, 22, z1, 'beton', { navYok: true }); Y.kutu(M.duvar, x0, 0, z0, x1, 22, z1, 0.1); };
    duvar(-24, -18, 24, -16); duvar(-24, 16, 24, 18); duvar(-24, -16, -22, 16); duvar(22, -16, 24, 16);
    k(-24, 22, -18, 24, 23, 18, 'beton', { navYok: true }); Y.kutu(M.duvar, -24, 22, -18, 24, 23, 18, 0.1);
    // süpürgelikler
    for (const [x0, z0, x1, z1] of [[-22, -16, 22, -15.7], [-22, 15.7, 22, 16], [-22, -16, -21.7, 16], [21.7, -16, 22, 16]]) Y.kutu(M.dolapKoyu, x0, 0, z0, x1, 0.6, z1, 0.5);
    // priz
    Y.kutu(M.beyaz, -21.99, 1.6, 5.0, -21.75, 3.4, 6.4); for (const z of [5.4, 6.0]) Y.kutu(Y.renk('#30343a'), -21.76, 2.35, z - 0.08, -21.7, 2.75, z + 0.08);
    // fare deliği (güney duvarı)
    Y.ekle(Y.renk('#1a1310'), donustur(new THREE.CircleGeometry(1.0, 20, 0, Math.PI), { p: [-8, 0.0, 15.69], r: [0, Math.PI, 0] }));
    Y.kutu(Y.renk('#1a1310'), -9, 0, 15.68, -7, 0.02, 15.69);

    // ---------- kuzey tezgâhı ----------
    const tz0 = -16, tz1 = -10.3;
    k(-22, 0, tz0, 16.5, TEZ, tz1, 'ahsap');
    Y.kutu(M.dolap, -22, 0.9, tz0, 16.5, TEZ - 0.25, tz1 + 0.2, 0.25);
    Y.kutu(Y.renk('#3a2a1c'), -22, 0, tz0, 16.5, 0.9, tz1 + 0.05); // tekmelik
    Y.kutu(M.tezgah, -22, TEZ - 0.25, tz0, 16.5, TEZ, tz1 - 0.25 + 0.4, 0.12);
    // dolap kapakları ve kulplar
    for (let x = -21.6; x < 16; x += 4.2) {
      Y.kutu(M.dolapKoyu, x + 0.05, 1.1, tz1 + 0.2, x + 3.95, TEZ - 0.45, tz1 + 0.28);
      Y.kutu(M.dolap, x + 0.3, 1.35, tz1 + 0.28, x + 3.7, TEZ - 0.7, tz1 + 0.33);
      Y.kutu(M.kulp, x + 1.4, TEZ - 1.25, tz1 + 0.33, x + 2.6, TEZ - 1.1, tz1 + 0.55);
    }
    // arka fayans ve üst dolaplar
    Y.kutu(M.fayans, -22, TEZ, -15.98, 16.5, 8.2, -15.9, 0.35);
    Y.kutu(M.dolap, -22, 8.2, tz0, 16.5, 14, -12.6, 0.25);
    for (let x = -21.6; x < 16; x += 4.2) { Y.kutu(M.dolapKoyu, x + 0.05, 8.4, -12.6, x + 3.95, 13.8, -12.52); Y.kutu(M.kulp, x + 1.4, 8.7, -12.52, x + 2.6, 8.85, -12.3); }
    k(-22, 8.2, tz0, 16.5, 14, -12.6, 'ahsap', { navYok: true });
    // ocak (cam seramik) ve gözler
    const ocakX0 = -6, ocakX1 = 2;
    Y.kutu(M.siyahCam, ocakX0, TEZ, -15.4, ocakX1, TEZ + 0.06, -10.8);
    Y.kutu(M.celik, ocakX0 - 0.1, TEZ, -15.5, ocakX1 + 0.1, TEZ + 0.04, -10.7);
    const gozler = [[-4.0, -12.2, true], [-0.1, -12.3, false], [-4.0, -14.3, false], [-0.1, -14.2, true]];
    const yanikM = [];
    for (const [x, z, acik] of gozler) {
      for (const rr of [1.3, 0.85, 0.4]) Y.ekle(Y.renk('#2a2b2e'), donustur(new THREE.TorusGeometry(rr, 0.03, 4, 28), { p: [x, TEZ + 0.065, z], r: [Math.PI / 2, 0, 0] }));
      if (acik) yanikM.push([x, z]);
    }
    // fırın (ocağın altında), kapağı açık: kızgın
    {
      Y.kutu(M.celik, -6.4, 0.9, tz1 - 0.02, 2.4, TEZ - 0.3, tz1 + 0.35);
      Y.kutu(Y.renk('#1b0d06'), -5.8, 1.3, tz1 + 0.3, 1.8, TEZ - 0.9, tz1 + 0.36);
      Y.kutu(Y.renk('#ff6a1a', { isik: 1.6, golge: false }), -5.6, 1.5, tz1 + 0.34, 1.6, 1.6, tz1 + 0.37);
      // açık kapak (zemine yakın, kızgın iç yüz)
      k(-6.2, 0, tz1 + 0.35, 2.2, 1.0, tz1 + 2.9, 'metal');
      Y.kutu(M.siyahCam, -6.2, 0.82, tz1 + 0.35, 2.2, 1.0, tz1 + 2.9);
      Y.kutu(M.celik, -6.2, 0, tz1 + 2.6, 2.2, 0.82, tz1 + 2.9);
      Y.kutu(M.kulp, -4.5, 0.5, tz1 + 2.9, 0.5, 0.7, tz1 + 3.15);
      Y.kutu(Y.renk('#ff7a2a', { isik: 0.9, golge: false }), -5.9, 1.0, tz1 + 0.5, 1.9, 1.01, tz1 + 2.5);
    }
    // tencere (kaynar) ve tava
    {
      const px = -0.1, pz = -14.2;
      Y.silindir(M.celik, px, TEZ + 1.6, pz, 1.25, 1.2, 3.1, 28);
      Y.silindir(Y.renk('#c74a2a'), px, TEZ + 3.05, pz, 1.12, 1.12, 0.06, 24); // çorba
      for (const s of [-1, 1]) Y.kutu(Y.renk('#2a2b2e'), px + s * 1.25, TEZ + 2.6, pz - 0.15, px + s * 1.6, TEZ + 2.75, pz + 0.15);
      k(px - 1.3, TEZ, pz - 1.3, px + 1.3, TEZ + 3.15, pz + 1.3, 'metal');
      // tava
      const tx = -4.0, tzp = -14.3;
      Y.silindir(Y.renk('#2a2b2e'), tx, TEZ + 0.3, tzp, 1.35, 1.2, 0.45, 26);
      Y.silindir(Y.renk('#f6f2e6'), tx, TEZ + 0.53, tzp, 0.75, 0.75, 0.04, 20);
      Y.kure(Y.renk('#ffb627'), tx + 0.15, TEZ + 0.56, tzp, 0.36, [1, 0.35, 1], 14);
      Y.kutu(Y.renk('#2a2b2e'), tx + 1.3, TEZ + 0.4, tzp - 0.15, tx + 4.2, TEZ + 0.55, tzp + 0.15);
      k(tx - 1.35, TEZ, tzp - 1.35, tx + 1.35, TEZ + 0.55, tzp + 1.35, 'metal');
    }
    // lavabo (su dolu çanak) ve musluk
    {
      const sx0 = 5.5, sx1 = 11.5, sz0 = -15.2, sz1 = -11.2;
      for (const [a, b, c, d] of [[sx0, sz0, sx1, sz0 + 0.3], [sx0, sz1 - 0.3, sx1, sz1], [sx0, sz0, sx0 + 0.3, sz1], [sx1 - 0.3, sz0, sx1, sz1]]) { Y.kutu(M.celik, a, TEZ, b, c, TEZ + 0.25, d); k(a, TEZ, b, c, TEZ + 0.25, d, 'metal'); }
      Y.kutu(Y.mal('lavaboSu', () => new THREE.MeshStandardMaterial({ color: '#7fcfe8', roughness: 0.05, transparent: true, opacity: 0.7 }), { golge: false }), sx0 + 0.3, TEZ + 0.12, sz0 + 0.3, sx1 - 0.3, TEZ + 0.13, sz1 - 0.3);
      Y.silindir(M.celik, 8.5, TEZ + 1.5, -15.5, 0.25, 0.3, 3.0, 12);
      Y.ekle(M.celik, donustur(new THREE.TorusGeometry(1.0, 0.18, 8, 16, Math.PI), { p: [8.5, TEZ + 3.0, -14.5], r: [0, Math.PI / 2, 0] }));
      k(8.2, TEZ, -15.8, 8.8, TEZ + 3.2, -15.2, 'metal');
      // sünger
      Y.kutu(Y.renk('#ffd84a'), 12.2, TEZ, -12.2, 14.2, TEZ + 0.8, -11.0); Y.kutu(Y.renk('#2f9e55'), 12.2, TEZ + 0.8, -12.2, 14.2, TEZ + 1.05, -11.0);
      k(12.2, TEZ, -12.2, 14.2, TEZ + 1.05, -11.0, 'kumas');
    }
    // kesme tahtası, havuç, bıçak, baharat kavanozları, ekmek kızartma makinesi
    {
      Y.kutu(M.ahsap, -15.5, TEZ, -14.8, -9.5, TEZ + 0.35, -11.3); k(-15.5, TEZ, -14.8, -9.5, TEZ + 0.35, -11.3, 'ahsap');
      Y.ekle(Y.renk('#ff7f1f'), donustur(new THREE.ConeGeometry(0.55, 4.4, 14), { p: [-12.4, TEZ + 0.9, -13.4], r: [0, 0.3, Math.PI / 2] }));
      Y.ekle(Y.renk('#3f9a3a'), donustur(new THREE.ConeGeometry(0.35, 1.2, 8), { p: [-10.0, TEZ + 0.9, -13.3], r: [0, 0.3, -Math.PI / 2] }));
      k(-14.7, TEZ + 0.35, -14.0, -10.4, TEZ + 1.45, -12.8, 'ahsap');
      Y.ekle(M.celik, donustur(new THREE.BoxGeometry(5.2, 0.05, 0.8), { p: [-12.6, TEZ + 0.39, -11.9], r: [0, -0.15, 0] }));
      Y.ekle(Y.renk('#1f1f22'), donustur(new THREE.BoxGeometry(2.2, 0.3, 0.45), { p: [-9.0, TEZ + 0.5, -11.4], r: [0, -0.15, 0] }));
      const baharat = [['#c0392b', -19.5], ['#e8b923', -18.2], ['#5a8f3a', -16.9]];
      for (const [renk, x] of baharat) {
        Y.silindir(Y.mal('kavanoz', () => new THREE.MeshStandardMaterial({ color: '#dff1f5', roughness: 0.05, transparent: true, opacity: 0.45 }), { golge: false }), x, TEZ + 1.3, -14.6, 0.55, 0.55, 2.6, 16);
        Y.silindir(Y.renk(renk), x, TEZ + 0.8, -14.6, 0.5, 0.5, 1.55, 16);
        Y.silindir(Y.renk('#2b2b2b'), x, TEZ + 2.7, -14.6, 0.58, 0.58, 0.3, 16);
        k(x - 0.58, TEZ, -15.2, x + 0.58, TEZ + 2.85, -14.0, 'cam');
      }
      // tost makinesi
      Y.kutu(M.celik, 13.0, TEZ, -15.5, 16.0, TEZ + 2.4, -13.6); Y.kutu(Y.renk('#1d1d20'), 13.4, TEZ + 2.4, -15.1, 15.6, TEZ + 2.42, -14.9); Y.kutu(Y.renk('#1d1d20'), 13.4, TEZ + 2.4, -14.3, 15.6, TEZ + 2.42, -14.1);
      Y.kutu(Y.renk('#e0a458'), 13.6, TEZ + 2.4, -15.05, 15.4, TEZ + 3.0, -14.95);
      k(13.0, TEZ, -15.5, 16.0, TEZ + 2.4, -13.6, 'metal');
      // meyve kasesi
      Y.silindir(Y.renk('#3a6fb5'), -1.5, TEZ + 0.45, -11.4, 1.6, 1.0, 0.9, 20);
      for (const [dx, dz, c] of [[-0.6, 0, '#e8352b'], [0.5, 0.3, '#f2b632'], [0.1, -0.5, '#8bc34a'], [0.0, 0.2, '#e8352b']]) Y.kure(Y.renk(c), -1.5 + dx, TEZ + 1.25 + (c === '#8bc34a' ? 0.2 : 0), -11.4 + dz, 0.55, [1, 1, 1], 14);
      k(-3.1, TEZ, -13.0, 0.1, TEZ + 1.6, -10.4, 'kumas');
    }

    // ---------- kitap yığını merdiveni (batı) ----------
    {
      const renkler = ['#2f5d8a', '#a33a2f', '#3f7d4f', '#c9902d', '#6b3f86', '#2d6f7a', '#8a2f4f', '#4a4f5a', '#b65a2a', '#2f4f9a'];
      const n = 10, h = TEZ / n;
      for (let i = 1; i <= n; i++) {
        const x0 = -20.4 + (i - 1) * 0.62, z0 = -10.3, z1 = -7.4 + (r() - 0.5) * 0.3;
        k(x0, 0, z0, x0 + 0.62, h * i, z1, 'ahsap');
        const renk = renkler[i - 1];
        // her kitap bir katman
        const sol = -20.7 + (r() - 0.5) * 0.2;
        Y.kutu(Y.renk(renk), sol, h * (i - 1), z0 - 0.05 + (r() - 0.5) * 0.2, x0 + 0.64, h * i - 0.02, z1 + 0.1);
        Y.kutu(Y.renk('#f5efe0'), sol + 0.08, h * (i - 1) + 0.04, z1 + 0.1, x0 + 0.56, h * i - 0.06, z1 + 0.12);
        Y.kutu(Y.renk('#f5d77a'), x0 + 0.64, h * (i - 1) + h * 0.35, z0 + 0.4, x0 + 0.65, h * (i - 1) + h * 0.65, z1 - 0.4);
      }
    }
    // ---------- tahta kaşık rampası (doğu) ----------
    {
      const n = 10, h = TEZ / n, x0 = 13.8, x1 = 15.6;
      for (let i = 1; i <= n; i++) { const za = -1.8 - (i - 1) * 0.85; k(x0, 0, za - 0.85, x1, h * i, za, 'ahsap'); }
      const L = Math.hypot(n * 0.85, TEZ);
      Y.ekle(M.ahsap, donustur(new THREE.BoxGeometry(1.8, 0.35, L), { p: [(x0 + x1) / 2, TEZ / 2 - 0.12, -1.8 - n * 0.425], r: [Math.atan2(TEZ, n * 0.85), 0, 0] }));
      Y.kure(M.ahsap, (x0 + x1) / 2, 0.35, -0.6, 1.4, [1.1, 0.3, 1.5], 14);
      k(x0 - 0.4, 0, -2.0, x1 + 0.4, 0.42, 0.8, 'ahsap');
    }

    // ---------- buzdolabı (doğu): kapağı açık, raflar ----------
    {
      const bx0 = 16.5, bx1 = 22, bz0 = -16, bz1 = -11.0, BH = 12.2, d = 0.3;
      // gövde
      k(bx0, RAF[0], bz0, bx0 + d, BH, bz1 - 0.6, 'metal'); Y.kutu(M.buzdolabi, bx0, 0, bz0, bx0 + d, BH, bz1 - 0.6); Y.kutu(M.buzdolabi, bx0, RAF[0] + 0.05, bz1 - 0.6, bx0 + d, BH, bz1);
      k(bx1 - d, 0, bz0, bx1, BH, bz1, 'metal'); Y.kutu(M.buzdolabi, bx1 - d, 0, bz0, bx1, BH, bz1);
      k(bx0, BH - 0.4, bz0, bx1, BH, bz1, 'metal', { navYok: true }); Y.kutu(M.buzdolabi, bx0, BH - 0.4, bz0, bx1, BH, bz1);
      Y.kutu(M.bdIc, bx0 + d, 0, bz0, bx1 - d, BH, bz0 + 0.1);
      // alt sebzelik (tezgâh hizasına kadar dolu)
      k(bx0 + d, 0, bz0, bx1 - d, RAF[0], bz1, 'metal'); k(bx0, 0, bz1, bx1 - d, RAF[0], bz1 + 0.7, 'metal');
      Y.kutu(M.bdIc, bx0 + d, 0, bz0, bx1 - d, RAF[0] - 0.15, bz1 + 0.7, 0.3);
      Y.kutu(M.celik, bx0, RAF[0] - 0.15, bz1, bx1 - d, RAF[0], bz1 + 0.7);
      Y.kutu(M.rafCam, bx0 + d + 0.2, 1.0, bz1 - 0.05, bx1 - d - 0.2, RAF[0] - 0.4, bz1);
      Y.kutu(Y.renk('#7bc96f'), bx0 + d + 0.6, 1.2, bz1 - 3.5, bx1 - d - 0.6, RAF[0] - 0.6, bz1 - 0.1);
      // raflar
      // raf 2 doğuda, raf 3 batıda açık bırakılır (basamaklar oradan çıkar)
      const raf = (x0, x1, y) => { k(x0, y - 0.15, bz0, x1, y, bz1, 'cam'); Y.kutu(M.rafCam, x0, y - 0.15, bz0, x1, y, bz1); Y.kutu(M.celik, x0, y - 0.2, bz1 - 0.1, x1, y, bz1); };
      raf(bx0 + d, 20.0, RAF[1]); raf(18.5, bx1 - d, RAF[2]);
      // raf 1 → raf 2 basamakları: peynir kalıpları
      const n = 6, h = (RAF[1] - RAF[0]) / n;
      for (let i = 1; i <= n; i++) {
        const z1 = bz1 - 0.2 - (i - 1) * 0.55, z0 = z1 - 0.55;
        k(bx1 - d - 1.6, RAF[0], z0, bx1 - d, RAF[0] + h * i, z1, 'kumas');
        Y.kutu(i % 2 ? Y.renk('#f4d35e') : Y.renk('#f6e7a1'), bx1 - d - 1.6, RAF[0] + h * (i - 1), z0, bx1 - d, RAF[0] + h * i, z1);
      }
      // raf 2 → raf 3 basamakları: yoğurt kapları
      const h2 = (RAF[2] - RAF[1]) / n;
      for (let i = 1; i <= n; i++) {
        const z1 = bz1 - 0.2 - (i - 1) * 0.55, z0 = z1 - 0.55, x0 = bx0 + d, x1 = x0 + 1.6;
        k(x0, RAF[1], z0, x1, RAF[1] + h2 * i, z1, 'kumas');
        Y.silindir(i % 2 ? Y.renk('#ffffff') : Y.renk('#ffd1dc'), (x0 + x1) / 2, RAF[1] + h2 * i / 2, (z0 + z1) / 2, 0.62, 0.55, h2 * i, 16);
        Y.silindir(Y.renk('#9fd4ff'), (x0 + x1) / 2, RAF[1] + h2 * i + 0.01, (z0 + z1) / 2, 0.64, 0.64, 0.03, 16);
      }
      // raflardaki yiyecekler (siper)
      Y.silindir(Y.renk('#ffffff'), 18.0, RAF[0] + 1.6, -14.9, 0.7, 0.7, 3.2, 16); Y.silindir(Y.renk('#2f6db5'), 18.0, RAF[0] + 3.3, -14.9, 0.45, 0.6, 0.4, 16);
      k(17.3, RAF[0], -15.6, 18.7, RAF[0] + 3.5, -14.2, 'cam');
      for (let i = 0; i < 6; i++) Y.kure(Y.renk('#f7ecd6'), 18.1 + (i % 3) * 0.55, RAF[1] + 0.35, -15.3 + Math.floor(i / 3) * 0.6, 0.3, [1, 1.3, 1], 10);
      Y.kutu(Y.renk('#c9b9a0'), 17.7, RAF[1], -15.7, 19.7, RAF[1] + 0.25, -14.4); k(17.7, RAF[1], -15.7, 19.7, RAF[1] + 0.7, -14.4, 'kumas');
      Y.silindir(Y.renk('#c0392b'), 20.2, RAF[2] + 1.0, -14.8, 0.55, 0.55, 2.0, 16); k(19.6, RAF[2], -15.4, 20.8, RAF[2] + 2.0, -14.2, 'cam');
      // iç ışık şeridi
      Y.kutu(Y.renk('#eaf6ff', { isik: 1.2, golge: false }), bx0 + d + 0.3, BH - 0.55, bz0 + 0.5, bx1 - d - 0.3, BH - 0.45, bz1 - 0.5);
      // açık kapı (duvara yaslı)
      k(bx1 - 0.6, 0, bz1, bx1, BH, bz1 + 5.4, 'metal'); Y.kutu(M.buzdolabi, bx1 - 0.6, 0, bz1, bx1, BH, bz1 + 5.4);
      for (const y of [2.2, 5.2, 8.2]) {
        Y.kutu(M.rafCam, bx1 - 1.6, y, bz1 + 0.3, bx1 - 0.6, y + 0.9, bz1 + 5.1);
        k(bx1 - 1.6, y - 0.1, bz1 + 0.3, bx1 - 0.6, y + 0.9, bz1 + 5.1, 'cam');
        for (let j = 0; j < 3; j++) Y.silindir(Y.renk(['#2e8b57', '#e8b923', '#c0392b'][j]), bx1 - 1.1, y + 1.2, bz1 + 1.1 + j * 1.6, 0.35, 0.35, 1.8, 12);
      }
      Y.kutu(M.kulp, bx1 - 0.7, 3.0, bz1 + 5.0, bx1 - 0.6, 8.0, bz1 + 5.2);
      // magnetler
      for (const [y, z, c] of [[6, -9, '#ff5d5d'], [6.6, -7.5, '#5dc1ff'], [5.4, -8.2, '#ffd45d']]) Y.kutu(Y.renk(c), bx1 - 0.62, y, z - 0.25, bx1 - 0.58, y + 0.5, z + 0.25);
    }

    // ---------- zemin dağınıklığı ----------
    // mısır gevreği kutusu (yan yatmış, içinden geçilir)
    {
      const x0 = -5.5, x1 = 2.5, z0 = -2.0, z1 = 2.6, H = 3.0, d = 0.12;
      const kutuM = Y.mal('gevrek', () => new THREE.MeshStandardMaterial({ color: '#e8b923', roughness: 0.75 }));
      for (const [a, b, c, e, y0, y1] of [[x0, z0, x1, z0 + d, 0, H], [x0, z1 - d, x1, z1, 0, H], [x0, z0, x1, z1, H - d, H]]) { k(a, y0, b, c, y1, e, 'kumas'); Y.kutu(kutuM, a, y0, b, c, y1, e); }
      Y.kutu(Y.renk('#c8341f'), x0, 0.6, z1, x1, 2.4, z1 + 0.01);
      const yazi = Y.mal('gevrekYazi', () => new THREE.MeshBasicMaterial({ map: doku.yazi('MISIR', '#ffffff', 'rgba(0,0,0,0)'), transparent: true }), { golge: false });
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(3.2, 3.2), { p: [(x0 + x1) / 2, 1.5, z1 + 0.02] }));
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(3.2, 3.2), { p: [(x0 + x1) / 2, 1.5, z0 - 0.02], r: [0, Math.PI, 0] }));
      // dökülen gevrekler
      for (let i = 0; i < 26; i++) { const x = x1 + 0.5 + r() * 6, z = z0 + r() * 5; Y.ekle(Y.renk('#f0c25a'), donustur(new THREE.TorusGeometry(0.22, 0.1, 6, 10), { p: [x, 0.1, z], r: [Math.PI / 2 + (r() - 0.5) * 0.6, r() * 3, 0] })); }
    }
    // şeker küpleri
    for (const [x, z, y] of [[-12, 3, 0], [-10.8, 3.4, 0], [-11.4, 3.1, 1.2], [9, 6, 0], [7.8, 6.6, 0]]) {
      const m = Y.mal('seker', () => new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.95 }));
      Y.kutu(m, x - 0.6, y, z - 0.6, x + 0.6, y + 1.2, z + 0.6, 1); k(x - 0.6, y, z - 0.6, x + 0.6, y + 1.2, z + 0.6, 'kumas');
    }
    // dev portakal, yumak
    Y.kure(Y.renk('#ff9f1c'), 6.5, 1.5, -5.5, 1.5, [1, 1, 1], 20); Y.kure(Y.renk('#3a7d2c'), 6.5, 3.0, -5.5, 0.25, [1, 0.6, 1], 8); k(5.3, 0, -6.7, 7.7, 2.9, -4.3, 'kumas');
    Y.kure(Y.renk('#d6455d'), -14.5, 1.1, 8.5, 1.1, [1, 1, 1], 16);
    for (let i = 0; i < 7; i++) Y.ekle(Y.renk('#b8344d'), donustur(new THREE.TorusGeometry(1.1, 0.04, 4, 24), { p: [-14.5, 1.1, 8.5], r: [r() * 3, r() * 3, 0] }));
    k(-15.4, 0, 7.6, -13.6, 2.1, 9.4, 'kumas');
    // kedi mama kabı
    {
      const x = 13, z = 9;
      Y.silindir(Y.renk('#3a8fd6'), x, 0.45, z, 2.2, 2.6, 0.9, 28); Y.silindir(Y.renk('#8a5a33'), x, 0.82, z, 1.9, 1.9, 0.1, 24);
      for (let i = 0; i < 18; i++) Y.kure(Y.renk('#a0662f'), x + (r() - 0.5) * 3, 0.9, z + (r() - 0.5) * 3, 0.22, [1, 0.6, 1], 6);
      const yazi = Y.mal('kediYazi', () => new THREE.MeshBasicMaterial({ map: doku.yazi('PİSİ', '#ffffff', 'rgba(0,0,0,0)', 256), transparent: true }), { golge: false });
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(1.6, 1.6), { p: [x, 0.5, z - 2.48], r: [0, Math.PI, 0] }));
      k(x - 2.4, 0, z - 2.4, x + 2.4, 0.95, z + 2.4, 'kumas');
    }
    // paspas kovası ve sap
    {
      const x = -17, z = 11.5;
      Y.silindir(Y.renk('#e84a3c'), x, 1.6, z, 2.0, 1.7, 3.2, 24); Y.silindir(Y.mal('kovaSu', () => new THREE.MeshStandardMaterial({ color: '#7a8f6a', roughness: 0.1 }), { golge: false }), x, 3.0, z, 1.85, 1.85, 0.04, 20);
      Y.ekle(Y.renk('#c9c9c9', { metal: true }), donustur(new THREE.TorusGeometry(1.9, 0.06, 6, 24, Math.PI), { p: [x, 3.3, z], r: [0, 0.4, 0] }));
      Y.ekle(M.ahsap, donustur(new THREE.CylinderGeometry(0.18, 0.18, 12, 10), { p: [x + 3.0, 5.4, z - 0.6], r: [0, 0, 0.55] }));
      k(x - 2.0, 0, z - 2.0, x + 2.0, 3.2, z + 2.0, 'metal');
    }
    // dev çorap ve madeni para (alçak siper)
    Y.ekle(Y.mal('corap', () => new THREE.MeshStandardMaterial({ map: doku.fayans('#ff8fa3', '#ffffff', 4), roughness: 1 })), donustur(new THREE.CapsuleGeometry(0.75, 4.2, 6, 12), { p: [-2, 0.55, 10.5], r: [0, 0, Math.PI / 2], s: [1, 1, 0.7] }));
    k(-4.8, 0, 9.9, 0.8, 1.05, 11.1, 'kumas');
    for (const [x, z] of [[4, 12], [5.6, 12.6]]) { Y.silindir(Y.renk('#d9b44a', { metal: true }), x, 0.18, z, 1.2, 1.2, 0.36, 24); }
    k(2.7, 0, 10.7, 6.9, 0.36, 13.9, 'metal');
    // kibrit kutusu
    Y.kutu(Y.renk('#2f5d8a'), 9, 0, 1, 12.5, 1.1, 3.2); Y.kutu(Y.renk('#a33a2f'), 9.4, 1.1, 1.3, 12.1, 1.12, 2.9); k(9, 0, 1, 12.5, 1.1, 3.2, 'kumas');
    for (let i = 0; i < 4; i++) { Y.kutu(Y.renk('#e8d3a2'), 12.6 + i * 0.35, 0, -0.5 + i * 0.2, 12.75 + i * 0.35, 0.15, 3.0 + i * 0.2); Y.kutu(Y.renk('#c0392b'), 12.55 + i * 0.35, 0, 3.0 + i * 0.2, 12.8 + i * 0.35, 0.22, 3.35 + i * 0.2); }

    // ---------- pencere (batı duvarı) ve lambalar ----------
    Y.kutu(Y.renk('#ffffff', { isik: 1.6, golge: false }), -21.98, 6, -6, -21.9, 14, 6);
    Y.kutu(M.beyaz, -21.95, 5.6, -6.4, -21.6, 6, 6.4); Y.kutu(M.beyaz, -21.95, 14, -6.4, -21.7, 14.4, 6.4);
    for (const z of [-6.2, 0, 6.2]) Y.kutu(M.beyaz, -21.95, 6, z - 0.2, -21.75, 14, z + 0.2);
    for (const [x, z] of [[-8, 0], [8, 0], [0, 9]]) {
      Y.silindir(Y.renk('#2b2e33'), x, 20.5, z, 0.05, 0.05, 3, 6);
      Y.ekle(Y.mal('abajur', () => new THREE.MeshStandardMaterial({ color: '#2f6b5a', roughness: 0.6, side: THREE.DoubleSide })), donustur(new THREE.ConeGeometry(1.6, 1.4, 20, 1, true), { p: [x, 18.6, z] }));
      Y.kure(Y.mal('ampul', () => new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: 3 }), { golge: false }), x, 18.0, z, 0.35, [1, 1, 1], 10);
    }

    Y.bitir(grup);

    // kızgın ocak gözleri (ayrı malzeme, nabız)
    const gozM = new THREE.MeshStandardMaterial({ color: '#ff3a12', emissive: '#ff3a12', emissiveIntensity: 2.4, roughness: 0.4 });
    for (const [x, z] of yanikM) for (const rr of [1.3, 0.85, 0.4]) { const m = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.07, 6, 32), gozM); m.rotation.x = Math.PI / 2; m.position.set(x, TEZ + 0.07, z); grup.add(m); }
    // buhar
    const buhar = [];
    const bcv = document.createElement('canvas'); bcv.width = bcv.height = 64;
    { const g = bcv.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); }
    const bt = new THREE.CanvasTexture(bcv);
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, transparent: true, depthWrite: false, opacity: 0.5 })); grup.add(s); buhar.push({ s, t: i / 14 }); }
    // ışıklar
    const pencere = new THREE.PointLight('#fff4dc', 24, 30, 1.5); pencere.position.set(-19, 10, 0); grup.add(pencere);
    for (const [x, z] of [[-8, 0], [8, 0], [0, 9]]) { const l = new THREE.PointLight('#ffd9a0', 18, 26, 1.6); l.position.set(x, 17.5, z); grup.add(l); }
    const bdIsik = new THREE.PointLight('#dff2ff', 7, 10, 1.6); bdIsik.position.set(19.2, 10, -12.5); grup.add(bdIsik);
    const ocakIsik = new THREE.PointLight('#ff5a1a', 8, 6, 1.6); ocakIsik.position.set(-2, TEZ + 0.6, -13); grup.add(ocakIsik);
    const firinIsik = new THREE.PointLight('#ff7a2a', 7, 6, 1.6); firinIsik.position.set(-2, 1.8, -9.5); grup.add(firinIsik);

    return {
      kutular: K,
      bolgeler: [
        ...yanikM.map(([x, z]) => ({ tip: 'sicak', min: [x - 1.3, TEZ - 0.1, z - 1.3], max: [x + 1.3, TEZ + 1.2, z + 1.3], hasar: 30 })),
        { tip: 'sicak', min: [-6.2, 0.9, -10.0], max: [2.2, 2.0, -7.4], hasar: 22 },
      ],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[-19.5, 0, 13.5], [19.5, 0, 13.5], [-19.5, 0, -2], [19.5, 0, 3], [0, 0, 7.5], [-9, 0, 13.5], [8.5, 0, 14], [-8, TEZ, -11.4], [4, TEZ, -11.2], [17, 0, -6]],
      takim: { k: [[-19.5, 0, 13.5], [-19.5, 0, -2], [-9, 0, 13.5], [-19.5, 0, 6], [-8, TEZ, -11.4]], m: [[19.5, 0, 13.5], [19.5, 0, 3], [8.5, 0, 14], [17, 0, -6], [4, TEZ, -11.2]] },
      ortam: { tavanli: true, hemi: ['#fff3e0', '#7a6550', 0.55], gunes: { renk: '#fff0d6', guc: 1.9, yon: [-30, 26, 8], alan: 30 }, sis: ['#3a2f27', 50, 140], arka: '#2a221c', maruz: 0.82, cevre: 0.4 },
      guncelle(dt, zaman) {
        gozM.emissiveIntensity = 2.1 + Math.sin(zaman * 3) * 0.5;
        ocakIsik.intensity = 7 + Math.sin(zaman * 3) * 1.5;
        for (const b of buhar) {
          b.t = (b.t + dt * 0.25) % 1;
          const t = b.t;
          b.s.position.set(-0.1 + Math.sin(t * 9 + b.t * 40) * 0.5 * t, TEZ + 3.2 + t * 4.5, -14.2 + Math.cos(t * 7) * 0.4 * t);
          b.s.scale.setScalar(0.8 + t * 3); b.s.material.opacity = 0.55 * (1 - t) * Math.min(1, t * 6);
        }
      },
    };
  },
};
