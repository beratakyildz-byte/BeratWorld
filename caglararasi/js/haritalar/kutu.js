// Antrenman Alanı: Faz 0'ın gri kutu arenası
import * as THREE from 'three';
import { Yapici, doku, gokKubbe } from '../insa.js';

export default {
  id: 'kutu', ad: 'Antrenman Alanı', ozet: 'Gri kutular, orta platform, iki yan koridor. Faz 0 arenası.',
  renk: '#e8873d',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur) => K.push({ min: [x0, y0, z0], max: [x1, y1, z1], tur });
    const m = (cx, cz, sx, sy, sz, tur, y0 = 0) => k(cx - sx / 2, y0, cz - sz / 2, cx + sx / 2, y0 + sy, cz + sz / 2, tur);
    k(-23, -1, -17, 23, 0, 17, 'zemin');
    k(-23, 0, 16, 23, 6, 17, 'duvar'); k(-23, 0, -17, 23, 6, -16, 'duvar');
    k(22, 0, -16, 23, 6, 16, 'duvar'); k(-23, 0, -16, -22, 6, 16, 'duvar');
    k(-3.5, 0, -3.5, 3.5, 1.5, 3.5, 'platform');
    for (let i = 1; i <= 4; i++) {
      const ic = 3.5 + (4 - i) * 0.5, dis = 3.5 + (5 - i) * 0.5, ust = 0.3 * i;
      k(ic, 0, -1.5, dis, ust, 1.5, 'basamak'); k(-dis, 0, -1.5, -ic, ust, 1.5, 'basamak');
    }
    k(-3.5, 1.5, 3.0, -0.6, 2.5, 3.5, 'sandik'); k(0.6, 1.5, 3.0, 3.5, 2.5, 3.5, 'sandik');
    k(-3.5, 1.5, -3.5, -0.6, 2.5, -3.0, 'sandik'); k(0.6, 1.5, -3.5, 3.5, 2.5, -3.0, 'sandik');
    m(0, 0, 0.9, 2.6, 0.9, 'kolon', 1.5);
    for (const sz of [1, -1]) {
      const z0 = sz > 0 ? 9 : -9.6, z1 = z0 + 0.6;
      k(-14, 0, z0, -10.6, 2.6, z1, 'duvar'); k(-9.4, 0, z0, -5, 2.6, z1, 'duvar');
      k(-10.6, 0, z0, -9.4, 1.0, z1, 'duvar'); k(-10.6, 2.0, z0, -9.4, 2.6, z1, 'duvar');
      k(5, 0, z0, 9.4, 2.6, z1, 'duvar'); k(10.6, 0, z0, 14, 2.6, z1, 'duvar');
      k(9.4, 0, z0, 10.6, 1.0, z1, 'duvar'); k(9.4, 2.0, z0, 10.6, 2.6, z1, 'duvar');
    }
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const ax = (a, b) => sx > 0 ? [a, b] : [-b, -a], az = (a, b) => sz > 0 ? [a, b] : [-b, -a];
      let [x0, x1] = ax(15.5, 20), [z0, z1] = az(10.5, 11.1); k(x0, 0, z0, x1, 3, z1, 'duvar');
      [x0, x1] = ax(15.5, 16.1); [z0, z1] = az(11.1, 13.6); k(x0, 0, z0, x1, 3, z1, 'duvar');
    }
    for (const s of [1, -1]) {
      m(9 * s, -3.5 * s, 1.2, 1.2, 1.2, 'sandik'); m(9.9 * s, -2.1 * s, 1.0, 1.0, 1.0, 'sandik');
      m(-6 * s, 6 * s, 2.2, 1.0, 1.0, 'sandik'); m(15 * s, 0, 1.6, 1.4, 1.6, 'sandik'); m(15 * s, 0, 1.2, 1.1, 1.2, 'sandik', 1.4);
      m(14.6 * s, 5.6 * s, 1.2, 1.2, 1.2, 'sandik'); m(18.6 * s, -6.2 * s, 2.0, 1.2, 2.0, 'sandik');
      m(1.6 * s, 12.6 * s, 1.4, 1.4, 1.4, 'sandik'); m(-3 * s, 14 * s, 1.0, 1.0, 1.0, 'sandik'); m(3.2 * s, 10.6 * s, 1.0, 1.0, 1.0, 'sandik');
      m(-12 * s, -12.5 * s, 1.2, 1.2, 1.2, 'sandik'); m(11.5 * s, 6.6 * s, 0.8, 3.4, 0.8, 'kolon'); m(-11.5 * s, 6.6 * s, 0.8, 3.4, 0.8, 'kolon');
    }
    // görsel
    const Y = new Yapici();
    const mal = {
      zemin: Y.mal('z', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#68717d', '#4f5762', '#5d6570'), roughness: 0.92 }), { golge: false }),
      duvar: Y.mal('d', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#a9b2bd', '#8f99a5', '#9da6b1'), roughness: 0.88 })),
      sandik: Y.mal('s', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#e8873d', '#c56a26', '#da7a33'), roughness: 0.8 })),
      platform: Y.mal('p', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#3fa39a', '#2f857d', '#389990'), roughness: 0.8 })),
      basamak: Y.mal('b', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#54b8ae', '#3c968d', '#4aaca2'), roughness: 0.8 })),
      kolon: Y.mal('k', () => new THREE.MeshStandardMaterial({ map: doku.izgara('#d4d9e0', '#b3bac4', '#c6ccd4'), roughness: 0.75 })),
    };
    for (const b of K) Y.kutu(mal[b.tur], ...b.min, ...b.max, 1);
    Y.bitir(grup);
    grup.add(gokKubbe('#4f8fd0', '#c9dbe8', [0.45, 0.8, 0.3]));
    const silMat = new THREE.MeshStandardMaterial({ color: '#9fb4c8', roughness: 1 });
    const r = (a) => Math.sin(a * 12.9898) * 43758.5453 % 1;
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2, rr = 120 + Math.abs(r(i)) * 50, h = 14 + Math.abs(r(i + 7)) * 40, w = 8 + Math.abs(r(i + 3)) * 14;
      const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), silMat); s.position.set(Math.cos(a) * rr, h / 2 - 1, Math.sin(a) * rr); grup.add(s);
    }
    return {
      kutular: K, bolgeler: [],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[19.5, 0, 14], [-19.5, 0, 14], [19.5, 0, -14], [-19.5, 0, -14], [20, 0, 2.5], [-20, 0, -2.5], [-6.5, 0, 13], [6.5, 0, -13]],
      takim: { k: [[-19.5, 0, 14], [-19.5, 0, -14], [-20, 0, -2.5], [-17, 0, 6]], m: [[19.5, 0, 14], [19.5, 0, -14], [20, 0, 2.5], [17, 0, -6]] },
      ortam: { hemi: ['#e4f0ff', '#5b5f66', 1.15], gunes: { renk: '#fff0db', guc: 2.4, yon: [16, 30, 9], alan: 28 }, sis: ['#c9dbe8', 50, 150], maruz: 1.0 },
    };
  },
};
