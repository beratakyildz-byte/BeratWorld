// Otopark: kapalı, loş, floresan ışıklı yer altı otoparkı
import * as THREE from 'three';
import { Yapici, doku, rng, floresan, donustur, birlestir } from '../insa.js';

const TAVAN = 6.0;
const ARABA_RENK = ['#c0392b', '#2e6fbf', '#e8e8e4', '#23262b', '#9aa3ad', '#e5b22b', '#2f8f5b', '#7b4fa8', '#d6692c'];

function arabaYap(Y, K, x, z, yon, renk, no, isikListe) {
  // yon: 0 → ön -z tarafında, 1 → ön +z tarafında. Uzunluk z boyunca.
  const L = 4.3, W = 1.86, s = yon ? 1 : -1;
  const boya = Y.mal('araba' + renk, () => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.28, metalness: 0.35 }));
  const cam = Y.mal('arabaCam', () => new THREE.MeshStandardMaterial({ color: '#1b2633', roughness: 0.1, metalness: 0.6 }));
  const lastik = Y.renk('#1a1a1c');
  const jant = Y.renk('#b9bec4', { metal: true });
  const tampon = Y.renk('#2a2c30');
  // gövde
  Y.kutu(boya, x - W / 2, 0.32, z - L / 2, x + W / 2, 0.92, z + L / 2);
  // tavan kabini (arkaya yakın)
  const kz0 = z - L / 2 + 1.05, kz1 = z + L / 2 - 1.15, kc = (kz0 + kz1) / 2 - s * 0.1;
  Y.kutu(boya, x - W / 2 + 0.1, 0.92, kc - 1.05, x + W / 2 - 0.1, 1.42, kc + 1.05);
  Y.kutu(cam, x - W / 2 + 0.08, 0.98, kc - 1.07, x + W / 2 - 0.08, 1.36, kc + 1.07);
  // camlar ön/arka eğik görünümü: ince koyu şerit
  Y.kutu(cam, x - W / 2 + 0.18, 0.93, kc + s * 1.04 - 0.02, x + W / 2 - 0.18, 1.33, kc + s * 1.04 + 0.02);
  // tamponlar
  Y.kutu(tampon, x - W / 2 - 0.02, 0.3, z - L / 2 - 0.05, x + W / 2 + 0.02, 0.5, z - L / 2 + 0.12);
  Y.kutu(tampon, x - W / 2 - 0.02, 0.3, z + L / 2 - 0.12, x + W / 2 + 0.02, 0.5, z + L / 2 + 0.05);
  // tekerlekler
  for (const dz of [-L / 2 + 0.75, L / 2 - 0.75]) for (const dx of [-W / 2 + 0.02, W / 2 - 0.02]) {
    Y.silindir(lastik, x + dx, 0.34, z + dz, 0.34, 0.34, 0.24, 14, [0, 0, Math.PI / 2]);
    Y.silindir(jant, x + dx + Math.sign(dx) * 0.11, 0.34, z + dz, 0.2, 0.2, 0.04, 10, [0, 0, Math.PI / 2]);
  }
  // plaka
  const plaka = Y.renk('#f2f2ee');
  Y.kutu(plaka, x - 0.26, 0.5, z - L / 2 - 0.07, x + 0.26, 0.62, z - L / 2 - 0.05);
  Y.kutu(plaka, x - 0.26, 0.5, z + L / 2 + 0.05, x + 0.26, 0.62, z + L / 2 + 0.07);
  // farlar ayrı mesh (alarmda yanıp söner)
  const g = [];
  const onZ = z + s * (L / 2 + 0.02), arZ = z - s * (L / 2 + 0.02);
  for (const dx of [-W / 2 + 0.28, W / 2 - 0.28]) {
    g.push(donustur(new THREE.BoxGeometry(0.34, 0.12, 0.05), { p: [x + dx, 0.74, onZ] }));
    g.push(donustur(new THREE.BoxGeometry(0.3, 0.1, 0.05), { p: [x + dx, 0.74, arZ] }));
  }
  isikListe.push({ geolar: g, no, poz: [x, 0.8, z] });
  // çarpışma: gövde + kabin
  K.push({ min: [x - W / 2, 0, z - L / 2], max: [x + W / 2, 0.92, z + L / 2], tur: 'metal', arac: no });
  K.push({ min: [x - W / 2 + 0.1, 0.92, kc - 1.05], max: [x + W / 2 - 0.1, 1.42, kc + 1.05], tur: 'metal', arac: no });
}

export default {
  id: 'otopark', ad: 'Otopark', ozet: 'Loş yer altı otoparkı. Arabalar siper olur, vurulan araba öter. Ortadaki otobüsün çatısına çık.',
  renk: '#f2c230',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [x0, y0, z0], max: [x1, y1, z1], tur, ...ek });
    const Y = new Yapici();
    const r = rng(2024);
    const M = {
      zemin: Y.mal('zemin', () => new THREE.MeshStandardMaterial({ map: doku.asfalt(), roughness: 0.85 }), { golge: false }),
      beton: Y.mal('beton', () => new THREE.MeshStandardMaterial({ map: doku.beton('#9a9ea3'), roughness: 0.9 })),
      tavan: Y.mal('tavan', () => new THREE.MeshStandardMaterial({ map: doku.beton('#7c8086', false), roughness: 0.95 }), { golge: false }),
      kolon: Y.mal('kolon', () => new THREE.MeshStandardMaterial({ map: doku.beton('#b5b8bc', false), roughness: 0.85 })),
      serit: Y.mal('serit', () => new THREE.MeshStandardMaterial({ map: doku.seritli(), roughness: 0.6 })),
      boya: Y.mal('boyaBeyaz', () => new THREE.MeshStandardMaterial({ color: '#e9ecef', roughness: 0.6 }), { golge: false }),
      sari: Y.mal('boyaSari', () => new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.6 }), { golge: false }),
      mavi: Y.mal('boyaMavi', () => new THREE.MeshStandardMaterial({ color: '#2f6db5', roughness: 0.7 })),
      metal: Y.mal('izgaraMetal', () => new THREE.MeshStandardMaterial({ map: doku.metal('#8a939c', 'baklava'), roughness: 0.45, metalness: 0.5 })),
      boru: Y.renk('#c0563a'),
      boru2: Y.renk('#5d7f99', { metal: true }),
      cam: Y.mal('cam', () => new THREE.MeshStandardMaterial({ color: '#9fc6d8', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }), { golge: false }),
    };

    // ---------- zemin, tavan, duvarlar ----------
    k(-23, -1, -17, 23, 0, 17, 'zemin');
    Y.kutu(M.zemin, -23, -1, -17, 23, 0, 17, 0.25);
    k(-23, TAVAN, -17, 23, TAVAN + 1, 17, 'beton');
    Y.kutu(M.tavan, -23, TAVAN, -17, 23, TAVAN + 1, 17, 0.25);
    const duvar = (x0, z0, x1, z1) => {
      k(x0, 0, z0, x1, TAVAN, z1, 'beton');
      Y.kutu(M.beton, x0, 0, z0, x1, TAVAN, z1, 0.25);
    };
    duvar(-23, 16, 23, 17); duvar(-23, -17, 23, -16); duvar(22, -16, 23, 16); duvar(-23, -16, -22, 16);
    // duvar boya şeritleri (iç yüzler)
    for (const [x0, z0, x1, z1] of [[-22, 15.97, 22, 16], [-22, -16, 22, -15.97], [21.97, -16, 22, 16], [-22, -16, -21.97, 16]]) {
      Y.kutu(M.serit, x0, 0, z0, x1, 0.35, z1, 1.6);
      Y.kutu(M.mavi, x0, 1.05, z0, x1, 1.35, z1);
    }
    // tavan kirişleri ve borular
    for (const x of [-16, -8, 0, 8, 16]) Y.kutu(M.tavan, x - 0.35, TAVAN - 0.55, -16, x + 0.35, TAVAN, 16, 0.25);
    Y.silindir(M.boru, 0, TAVAN - 0.75, 13.2, 0.14, 0.14, 44, 10, [0, 0, Math.PI / 2]);
    Y.silindir(M.boru2, 0, TAVAN - 0.7, -13.4, 0.1, 0.1, 44, 10, [0, 0, Math.PI / 2]);
    Y.silindir(M.boru2, 0, TAVAN - 0.95, 6.2, 0.08, 0.08, 44, 8, [0, 0, Math.PI / 2]);

    // ---------- kolonlar ----------
    const kolon = (x, z) => {
      k(x - 0.4, 0, z - 0.4, x + 0.4, TAVAN, z + 0.4, 'beton');
      Y.kutu(M.kolon, x - 0.4, 0, z - 0.4, x + 0.4, TAVAN, z + 0.4, 0.5);
      Y.kutu(M.serit, x - 0.42, 0, z - 0.42, x + 0.42, 1.1, z + 0.42, 1.6);
    };
    for (const x of [-16, -8, 0, 8, 16]) { kolon(x, 10.6); kolon(x, -10.6); }
    for (const x of [-16, -8, 8, 16]) { kolon(x, 3.0); kolon(x, -3.0); }

    // ---------- park çizgileri ----------
    const cizgi = (x0, z0, x1, z1, m = M.boya) => Y.kutu(m, x0, 0, z0, x1, 0.006, z1);
    const slotlar = [];
    for (let i = 0; i < 15; i++) {
      const x = -18.2 + i * 2.6;
      for (const [za, zb] of [[11.0, 15.9], [-15.9, -11.0], [3.3, 7.4], [-7.4, -3.3]]) {
        cizgi(x - 1.3 - 0.05, za, x - 1.3 + 0.05, zb);
        if (i === 14) cizgi(x + 1.3 - 0.05, za, x + 1.3 + 0.05, zb);
        slotlar.push([x, (za + zb) / 2, za > 0 ? (za > 10 ? 1 : 0) : (za < -10 ? 0 : 1)]);
      }
    }
    // şerit ortası kesikli sarı çizgi
    for (let x = -20; x < 20; x += 2.4) { cizgi(x, 9.15, x + 1.2, 9.3, M.sari); cizgi(x, -9.3, x + 1.2, -9.15, M.sari); }
    // ok işaretleri
    const okMat = M.boya;
    for (const [x, z, y] of [[-12, 9.2, 1], [12, -9.2, -1], [-12, 0, 1], [12, 0, -1]]) {
      cizgi(x - 1.2 * y, z - 0.08, x + 0.6 * y, z + 0.08, okMat);
      Y.ekle(okMat, donustur(new THREE.ConeGeometry(0.45, 0.9, 3), { p: [x + 0.9 * y, 0.004, z], r: [Math.PI / 2, 0, -Math.PI / 2 * y], s: [1, 1, 0.01] }));
    }

    // ---------- arabalar ----------
    const isiklar = [];
    let arac = 0;
    const bos = new Set();
    for (const s of slotlar) {
      const [x, z] = s;
      // merdiven ve geçitler için boş bırakılanlar
      if (Math.abs(z) < 8 && Math.abs(x) < 5.5) continue;
      if (Math.abs(x) < 1.5 && Math.abs(z) < 8) continue;
      if (r() < (Math.abs(z) < 8 ? 0.42 : 0.3)) { bos.add(s); continue; }
      const renk = ARABA_RENK[(r() * ARABA_RENK.length) | 0];
      const yon = s[2];
      arabaYap(Y, K, x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.3, yon, renk, arac++, isiklar);
    }

    // ---------- otobüs ----------
    const otobus = Y.mal('otobus', () => new THREE.MeshStandardMaterial({ color: '#e3a417', roughness: 0.45, metalness: 0.15 }));
    const otobusAlt = Y.renk('#2b2e33');
    const otobusCam = Y.mal('otobusCam', () => new THREE.MeshStandardMaterial({ color: '#22303d', roughness: 0.15, metalness: 0.5 }));
    Y.kutu(otobus, -5, 0.45, -1.3, 5, 3.1, 1.3);
    Y.kutu(otobusAlt, -5.02, 0.3, -1.32, 5.02, 0.75, 1.32);
    Y.kutu(otobusCam, -4.6, 1.55, -1.32, 4.3, 2.55, 1.32);
    Y.kutu(otobusCam, -5.02, 1.4, -1.1, 5.02, 2.6, 1.1);
    for (const x of [-3.4, -1.2, 1.0, 3.2]) Y.kutu(otobus, x - 0.08, 1.5, -1.34, x + 0.08, 2.6, 1.34);
    for (const x of [-3.3, 3.3]) for (const z of [-1.25, 1.25]) Y.silindir(Y.renk('#161618'), x, 0.5, z, 0.5, 0.5, 0.3, 16, [Math.PI / 2, 0, 0]);
    Y.kutu(Y.renk('#c9cdd2', { metal: true }), -4.2, 3.1, -0.9, -2.4, 3.55, 0.9); // klima
    Y.kutu(Y.renk('#c9cdd2', { metal: true }), 1.8, 3.1, -0.6, 3.0, 3.45, 0.6);
    k(-5, 0, -1.3, 5, 3.1, 1.3, 'metal');
    k(-4.2, 3.1, -0.9, -2.4, 3.55, 0.9, 'metal');
    k(1.8, 3.1, -0.6, 3.0, 3.45, 0.6, 'metal');
    // iskele merdivenleri
    const merdiven = (x0, x1, zBas, yonZ) => {
      const n = 7, h = 3.1 / n;
      for (let i = 1; i <= n; i++) {
        const za = zBas + yonZ * (n - i) * 0.5, zb = za + yonZ * 0.5;
        const z0 = Math.min(za, zb), z1 = Math.max(za, zb);
        k(x0, 0, z0, x1, h * i, z1, 'metal');
        Y.kutu(M.metal, x0, h * i - 0.06, z0, x1, h * i, z1, 1);
        Y.kutu(Y.renk('#556270', { metal: true }), x0 + 0.05, 0, (z0 + z1) / 2 - 0.03, x0 + 0.1, h * i - 0.06, (z0 + z1) / 2 + 0.03);
        Y.kutu(Y.renk('#556270', { metal: true }), x1 - 0.1, 0, (z0 + z1) / 2 - 0.03, x1 - 0.05, h * i - 0.06, (z0 + z1) / 2 + 0.03);
      }
      const zU = zBas + yonZ * n * 0.5;
      for (const xx of [x0 + 0.02, x1 - 0.06]) {
        const L = Math.hypot(n * 0.5, 3.1);
        Y.ekle(M.sari, donustur(new THREE.BoxGeometry(0.05, 0.05, L), { p: [xx + 0.02, 3.1 / 2 + 0.95, (zBas + zU) / 2], r: [Math.atan2(3.1, n * 0.5) * yonZ, 0, 0] }));
      }
    };
    merdiven(-3.8, -2.4, 1.3, 1);
    merdiven(2.4, 3.8, -1.3, -1);

    // ---------- asansör lobisi (batı) ----------
    const camliDuvar = (x0, z0, x1, z1) => {
      k(x0, 0, z0, x1, 1.0, z1, 'beton'); Y.kutu(M.kolon, x0, 0, z0, x1, 1.0, z1, 0.5);
      k(x0, 1.0, z0, x1, 2.8, z1, 'cam', { isinGecer: true }); Y.kutu(M.cam, x0 + 0.02, 1.0, z0 + 0.02, x1 - 0.02, 2.8, z1 - 0.02);
      k(x0, 2.8, z0, x1, TAVAN, z1, 'beton'); Y.kutu(M.kolon, x0, 2.8, z0, x1, TAVAN, z1, 0.5);
    };
    camliDuvar(-17.3, -4.2, -17.0, -1.3); camliDuvar(-17.3, 1.3, -17.0, 4.2);
    k(-17.3, 2.8, -1.3, -17.0, TAVAN, 1.3, 'beton'); Y.kutu(M.kolon, -17.3, 2.8, -1.3, -17.0, TAVAN, 1.3, 0.5);
    duvar(-22, 4.2, -17.0, 4.6); duvar(-22, -4.6, -17.0, -4.2);
    // asansör kapıları
    const celik = Y.renk('#aeb5bd', { metal: true, parlak: true });
    for (const z of [-2.2, 2.2]) {
      Y.kutu(celik, -21.99, 0, z - 0.85, -21.9, 2.4, z - 0.02); Y.kutu(celik, -21.99, 0, z + 0.02, -21.9, 2.4, z + 0.85);
      Y.kutu(Y.renk('#4b5157'), -21.99, 2.4, z - 1.0, -21.88, 2.6, z + 1.0);
      Y.kutu(Y.renk('#ff6b3d', { isik: 1.4, golge: false }), -21.98, 2.45, z - 0.15, -21.86, 2.55, z + 0.15);
    }
    // bank ve saksı
    k(-19.6, 0, -0.9, -18.9, 0.5, 0.9, 'ahsap');
    Y.kutu(Y.mal('bankAhsap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#a26b3c', 6) })), -19.6, 0.4, -0.9, -18.9, 0.5, 0.9);
    Y.kutu(Y.renk('#3a3f45', { metal: true }), -19.5, 0, -0.8, -19.0, 0.4, 0.8);
    Y.silindir(Y.renk('#c46a3a'), -21.3, 0.35, 3.6, 0.32, 0.26, 0.7, 12);
    Y.kure(Y.renk('#3f8f3f'), -21.3, 1.0, 3.6, 0.55, [1, 1.1, 1], 10);
    k(-21.65, 0, 3.25, -20.95, 0.7, 3.95, 'beton');
    // tabela
    const tabela = Y.mal('tabelaB2', () => new THREE.MeshBasicMaterial({ map: doku.yazi('B2', '#ffd23f', '#1d3b5c'), }), { golge: false });
    for (const [x, z, ry] of [[-17.32, 0, -Math.PI / 2], [21.99, 9.2, -Math.PI / 2], [-21.99, -9.2, Math.PI / 2]]) {
      Y.ekle(tabela, donustur(new THREE.PlaneGeometry(1.3, 1.3), { p: [x, 3.6, z], r: [0, ry, 0] }));
    }

    // ---------- bekçi kulübesi (doğu) ----------
    const kul = Y.mal('kulube', () => new THREE.MeshStandardMaterial({ color: '#dfe3e6', roughness: 0.6 }));
    const kulCatı = Y.renk('#c0392b');
    const kx0 = 17.4, kx1 = 20.6, kz0 = -2.0, kz1 = 2.0;
    for (const [x0, z0, x1, z1] of [[kx0, kz0, kx1, kz0 + 0.15], [kx0, kz1 - 0.15, kx1, kz1], [kx1 - 0.15, kz0, kx1, kz1]]) {
      k(x0, 0, z0, x1, 1.05, z1, 'ahsap'); Y.kutu(kul, x0, 0, z0, x1, 1.05, z1);
      k(x0, 1.05, z0, x1, 2.2, z1, 'cam', { isinGecer: true }); Y.kutu(M.cam, x0 + 0.02, 1.05, z0 + 0.02, x1 - 0.02, 2.2, z1 - 0.02);
      k(x0, 2.2, z0, x1, 2.5, z1, 'ahsap'); Y.kutu(kul, x0, 2.2, z0, x1, 2.5, z1);
    }
    // ön yüz: kapı boşluğu
    k(kx0, 0, kz0, kx0 + 0.15, 1.05, kz0 + 1.2, 'ahsap'); Y.kutu(kul, kx0, 0, kz0, kx0 + 0.15, 1.05, kz0 + 1.2);
    k(kx0, 1.05, kz0, kx0 + 0.15, 2.2, kz0 + 1.2, 'cam', { isinGecer: true }); Y.kutu(M.cam, kx0 + 0.02, 1.05, kz0, kx0 + 0.13, 2.2, kz0 + 1.2);
    k(kx0, 0, kz1 - 1.2, kx0 + 0.15, 1.05, kz1, 'ahsap'); Y.kutu(kul, kx0, 0, kz1 - 1.2, kx0 + 0.15, 1.05, kz1);
    k(kx0, 1.05, kz1 - 1.2, kx0 + 0.15, 2.2, kz1, 'cam', { isinGecer: true }); Y.kutu(M.cam, kx0 + 0.02, 1.05, kz1 - 1.2, kx0 + 0.13, 2.2, kz1);
    k(kx0, 2.2, kz0, kx0 + 0.15, 2.5, kz1, 'ahsap'); Y.kutu(kul, kx0, 2.2, kz0, kx0 + 0.15, 2.5, kz1);
    k(kx0 - 0.2, 2.5, kz0 - 0.2, kx1 + 0.2, 2.7, kz1 + 0.2, 'metal'); Y.kutu(kulCatı, kx0 - 0.2, 2.5, kz0 - 0.2, kx1 + 0.2, 2.7, kz1 + 0.2);
    k(19.4, 0, -1.6, 20.4, 0.85, 0.2, 'ahsap'); Y.kutu(Y.mal('masa', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#8a5a33', 3) })), 19.4, 0.75, -1.6, 20.4, 0.85, 0.2);
    Y.kutu(Y.renk('#22262b'), 19.7, 0.85, -1.2, 20.2, 1.2, -0.8);
    Y.kutu(Y.renk('#5ad1ff', { isik: 0.9, golge: false }), 19.72, 0.9, -1.21, 20.18, 1.15, -1.19);
    // bariyer kolu
    Y.kutu(Y.renk('#30343a'), 20.8, 0, 2.3, 21.2, 1.1, 2.7);
    for (let i = 0; i < 6; i++) Y.kutu(i % 2 ? M.boya : Y.renk('#d63a2f'), 20.95, 0.95, 2.7 + i * 0.6, 21.05, 1.05, 3.3 + i * 0.6);
    k(20.8, 0, 2.3, 21.2, 1.1, 2.7, 'metal');

    // ---------- siperler: beton bariyerler, variller, paletler ----------
    const bariyer = (x, z, ry) => {
      const sx = ry ? 0.6 : 2.0, sz = ry ? 2.0 : 0.6;
      k(x - sx / 2, 0, z - sz / 2, x + sx / 2, 0.85, z + sz / 2, 'beton');
      Y.blok(M.kolon, x, 0.25, z, ry ? 0.6 : 2.0, 0.5, ry ? 2.0 : 0.6);
      Y.blok(M.kolon, x, 0.67, z, ry ? 0.34 : 2.0, 0.36, ry ? 2.0 : 0.34);
      Y.blok(M.sari, x, 0.86, z, ry ? 0.34 : 2.0, 0.02, ry ? 2.0 : 0.34);
    };
    bariyer(-12, 0, 1); bariyer(12, 0, 1); bariyer(-6.5, 9.2, 0); bariyer(6.5, -9.2, 0);
    const varil = (x, z, renk) => {
      k(x - 0.32, 0, z - 0.32, x + 0.32, 0.95, z + 0.32, 'metal');
      const m = Y.renk(renk, { metal: true });
      Y.silindir(m, x, 0.475, z, 0.3, 0.3, 0.95, 14);
      Y.silindir(Y.renk('#2c2f33'), x, 0.3, z, 0.31, 0.31, 0.05, 14); Y.silindir(Y.renk('#2c2f33'), x, 0.65, z, 0.31, 0.31, 0.05, 14);
    };
    varil(-20.6, 14.8, '#2f6db5'); varil(-19.9, 15.2, '#c0392b'); varil(20.7, -14.9, '#2f8f5b'); varil(-20.7, -11.6, '#c0392b');
    varil(14.2, 1.0, '#e5b22b'); varil(-14.2, -1.0, '#2f6db5');
    const palet = (x, z, kat) => {
      const ah = Y.mal('palet', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#b8895a', 6), roughness: 0.9 }));
      for (let i = 0; i < kat; i++) Y.kutu(ah, x - 0.6, i * 0.15, z - 0.5, x + 0.6, i * 0.15 + 0.13, z + 0.5);
      k(x - 0.6, 0, z - 0.5, x + 0.6, kat * 0.15, z + 0.5, 'ahsap');
    };
    palet(20.5, 13.0, 4); palet(-20.5, -13.2, 3);
    // trafik konileri (çarpışmasız)
    const koni = Y.renk('#ff6a1f'), koniBeyaz = M.boya;
    for (const [x, z] of [[-9.6, 8.2], [-9.0, 8.4], [9.4, -8.2], [4.5, 0.8], [-17.8, 5.6]]) {
      Y.silindir(koni, x, 0.3, z, 0.03, 0.16, 0.6, 10); Y.silindir(koniBeyaz, x, 0.36, z, 0.09, 0.11, 0.09, 10);
      Y.kutu(Y.renk('#22262b'), x - 0.2, 0, z - 0.2, x + 0.2, 0.03, z + 0.2);
    }
    // çıkış rampası kepengi (doğu duvarı)
    Y.kutu(Y.mal('kepenk', () => new THREE.MeshStandardMaterial({ map: doku.metal('#9aa1a8'), roughness: 0.5, metalness: 0.4 })), 21.94, 0, 4.5, 21.99, 3.6, 8.5, 0.5);
    const cikis = Y.mal('tabelaCikis', () => new THREE.MeshBasicMaterial({ map: doku.yazi('ÇIKIŞ', '#ffffff', '#1f8f4a') }), { golge: false });
    Y.ekle(cikis, donustur(new THREE.PlaneGeometry(1.6, 1.6), { p: [21.9, 4.2, 6.5], r: [0, -Math.PI / 2, 0] }));

    // ---------- tavan lambaları ----------
    for (let x = -18; x <= 18; x += 4) { floresan(Y, x, TAVAN - 0.62, 9.2, 2.2); floresan(Y, x, TAVAN - 0.62, -9.2, 2.2); }
    for (let x = -14; x <= 14; x += 4) if (Math.abs(x) > 3) floresan(Y, x, TAVAN - 0.62, 0, 2.2);
    for (let x = -18; x <= 18; x += 6) { floresan(Y, x, TAVAN - 0.62, 13.5, 2.2); floresan(Y, x, TAVAN - 0.62, -13.5, 2.2); floresan(Y, x, TAVAN - 0.62, 5.3, 2.2); floresan(Y, x, TAVAN - 0.62, -5.3, 2.2); }
    floresan(Y, -19.5, 3.0, 0, 2.2, 1); floresan(Y, 19.0, 2.45, 0, 1.6, 1);

    Y.bitir(grup);

    // alarm ışıkları (araba başına ayrı)
    const alarm = new Map();
    for (const a of isiklar) {
      const mat = new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffb347', emissiveIntensity: 0.15 });
      const m = new THREE.Mesh(birlestir(a.geolar), mat);
      grup.add(m);
      alarm.set(a.no, { mat, poz: a.poz, kalan: 0 });
    }
    // noktasal ışıklar
    const isikPoz = [[-14, 9.2], [0, 9.2], [14, 9.2], [-14, -9.2], [0, -9.2], [14, -9.2], [-19.5, 0], [8, 0]];
    for (const [x, z] of isikPoz) {
      const l = new THREE.PointLight('#e9f2ff', 14, 15, 1.7);
      l.position.set(x, TAVAN - 0.9, z); grup.add(l);
    }

    return {
      kutular: K,
      bolgeler: [],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[-19.5, 0, 9.2], [19.5, 0, 9.2], [-19.5, 0, -9.2], [19.5, 0, -9.2], [-19.6, 0, 2.0], [15.0, 0, 0.0], [-9.5, 0, 0.0], [9.5, 0, 1.0], [0, 0, 9.2], [0, 0, -9.2]],
      takim: { k: [[-19.5, 0, 9.2], [-19.5, 0, -9.2], [-19.6, 0, 2.0], [-14, 0, 9.2], [-14, 0, -9.2]], m: [[19.5, 0, 9.2], [19.5, 0, -9.2], [15.0, 0, 0.0], [14, 0, 9.2], [14, 0, -9.2]] },
      ortam: { tavanli: true, hemi: ['#b9c8d8', '#3b3e44', 0.55], gunes: { renk: '#eaf2ff', guc: 1.1, yon: [4, 30, 6], alan: 26 }, sis: ['#1c2128', 28, 70], arka: '#1c2128', maruz: 1.15 },
      // vurulan arabanın alarmı
      vuruldu(kutu, ses) {
        if (kutu.arac == null) return;
        const a = alarm.get(kutu.arac);
        if (!a) return;
        if (a.kalan <= 0) ses?.alarm?.(a.poz);
        a.kalan = 6;
      },
      guncelle(dt, zaman) {
        for (const a of alarm.values()) {
          if (a.kalan > 0) {
            a.kalan -= dt;
            a.mat.emissiveIntensity = Math.floor(zaman * 4) % 2 ? 3.2 : 0.2;
            if (a.kalan <= 0) a.mat.emissiveIntensity = 0.15;
          }
        }
      },
    };
  },
};
