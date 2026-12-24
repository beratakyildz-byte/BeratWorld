// Laboratuvar: uzay istasyonu. Kapılar kendiliğinden açılıp kapanır, batıdaki odada yer çekimi düşüktür.
import * as THREE from 'three';
import { Yapici, doku, rng, donustur, floresan } from '../insa.js';
import { D } from '../dunya.js';

const TAVAN = 5.2, ATRIYUM = 9.5;

function gezegenDoku() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const g = cv.getContext('2d'), r = rng(42);
  const renk = ['#c8743a', '#e0a25a', '#a85a30', '#efc27a', '#8c4a2a', '#d98b4a'];
  for (let y = 0; y < 512; y += 4) { g.fillStyle = renk[Math.floor((Math.sin(y * 0.045) + Math.sin(y * 0.013 + 2) + 2) * 1.5) % renk.length]; g.fillRect(0, y, 1024, 4); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,210' : '60,25,10'},${0.04 + r() * 0.08})`; const y = r() * 512; g.fillRect(r() * 1024, y, 30 + r() * 160, 2 + r() * 4); }
  g.fillStyle = 'rgba(160,60,30,0.6)'; g.beginPath(); g.ellipse(640, 320, 60, 30, 0, 0, 6.3); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default {
  id: 'lab', ad: 'Laboratuvar', ozet: 'Uzay istasyonu. Kapılar kendiliğinden açılıp kapanır; batıdaki odada yer çekimi düşük, zıplayışlar uzun sürer.',
  renk: '#9b6bff',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => { K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek }); return K.length - 1; };
    const Y = new Yapici();
    const r = rng(1337);
    const M = {
      zemin: Y.mal('labZemin', () => new THREE.MeshStandardMaterial({ map: doku.metal('#4a5260', 'baklava'), roughness: 0.4, metalness: 0.55 }), { golge: false }),
      panel: Y.mal('labPanel', () => new THREE.MeshStandardMaterial({ map: doku.panel('#d6dde5', '#4fe0ff'), roughness: 0.45, metalness: 0.15 })),
      panelMor: Y.mal('labPanelMor', () => new THREE.MeshStandardMaterial({ map: doku.panel('#cfd2e6', '#b36bff'), roughness: 0.45, metalness: 0.15 })),
      koyu: Y.renk('#2a2f38', { metal: true }),
      tavan: Y.mal('labTavan', () => new THREE.MeshStandardMaterial({ map: doku.panel('#9aa3ad', '#2a2f38'), roughness: 0.6 }), { golge: false }),
      seritC: Y.mal('seritCamgobegi', () => new THREE.MeshStandardMaterial({ color: '#5ff2ff', emissive: '#3fd6ff', emissiveIntensity: 2.2 }), { golge: false }),
      seritM: Y.mal('seritMor', () => new THREE.MeshStandardMaterial({ color: '#c08bff', emissive: '#a35cff', emissiveIntensity: 2.2 }), { golge: false }),
      seritT: Y.mal('seritTuruncu', () => new THREE.MeshStandardMaterial({ color: '#ffb36b', emissive: '#ff8a3a', emissiveIntensity: 2.0 }), { golge: false }),
      cam: Y.mal('labCam', () => new THREE.MeshStandardMaterial({ color: '#9fd6ff', roughness: 0.03, metalness: 0.3, transparent: true, opacity: 0.22 }), { golge: false }),
      celik: Y.renk('#aab4bf', { metal: true, parlak: true }),
      beyaz: Y.renk('#eef2f6'),
      sandik: Y.mal('kargo', () => new THREE.MeshStandardMaterial({ map: doku.metal('#5f6f86'), roughness: 0.5, metalness: 0.45 })),
      sandikSari: Y.mal('kargoSari', () => new THREE.MeshStandardMaterial({ map: doku.seritli('#e8b923', '#2b2b2f'), roughness: 0.6 })),
      ekran: Y.renk('#3fd6ff', { isik: 1.6, golge: false }),
      ekranY: Y.renk('#5dff9a', { isik: 1.6, golge: false }),
    };

    // ---------- kabuk ----------
    k(-24, -1, -18, 24, 0, 18, 'metal'); Y.kutu(M.zemin, -24, -1, -18, 24, 0, 18, 0.5);
    const duvar = (x0, z0, x1, z1, y0 = 0, y1 = TAVAN, m = M.panel) => { const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1); k(a, y0, c, b, y1, d, 'metal'); Y.kutu(m, a, y0, c, b, y1, d, 0.32); };
    // dış duvarlar (kuzeyde büyük pencere)
    k(-24, 0, -18, 24, 12, -16, 'metal', { navYok: true }); k(-24, 0, 16, 24, 12, 18, 'metal', { navYok: true });
    k(-24, 0, -18, -22, 12, 18, 'metal', { navYok: true }); k(22, 0, -18, 24, 12, 18, 'metal', { navYok: true });
    Y.kutu(M.panel, -22, 0, -16.05, 22, 1.0, -16, 0.32); Y.kutu(M.panel, -22, 4.2, -16.05, 22, TAVAN, -16, 0.32);
    for (let x = -22; x <= 22; x += 4) Y.kutu(M.koyu, x - 0.2, 1.0, -16.1, x + 0.2, 4.2, -15.9);
    Y.kutu(M.cam, -22, 1.0, -16.12, 22, 4.2, -16.08);
    Y.kutu(M.seritC, -22, 0.98, -15.95, 22, 1.04, -15.9);
    Y.kutu(M.panel, -22, 0, 16, 22, TAVAN, 16.05, 0.32); Y.kutu(M.panel, -22.05, 0, -16, -22, ATRIYUM, 16, 0.32); Y.kutu(M.panel, 22, 0, -16, 22.05, ATRIYUM, 16, 0.32);
    // tavanlar
    const tavan = (x0, z0, x1, z1, y) => { k(x0, y, z0, x1, y + 0.4, z1, 'metal', { navYok: true }); Y.kutu(M.tavan, x0, y, z0, x1, y + 0.4, z1, 0.3); };
    tavan(-22, -16, 22, -9, TAVAN); tavan(-22, 9, 22, 16, TAVAN);
    tavan(-22, -9, -11, 9, ATRIYUM); tavan(11, -9, 22, 9, TAVAN + 0.8);
    tavan(-11, -9, -8, 9, TAVAN); tavan(8, -9, 11, 9, TAVAN);
    tavan(-8, -9, 8, 9, ATRIYUM);

    // ---------- iç duvarlar ve kapılar ----------
    const kapilar = [];
    const kapi = (x0, z0, x1, z1, grupNo) => {
      const no = k(x0, 0, z0, x1, 3.0, z1, 'metal', { kapi: true, aktif: false });
      kapilar.push({ no, x0, z0, x1, z1, grupNo, acik: 1, hedef: 1 });
      // çerçeve
      const yatay = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      if (yatay) { Y.kutu(M.koyu, x0 - 0.25, 0, z0 - 0.1, x0, 3.3, z1 + 0.1); Y.kutu(M.koyu, x1, 0, z0 - 0.1, x1 + 0.25, 3.3, z1 + 0.1); Y.kutu(M.seritT, x0 - 0.05, 3.0, z0 - 0.12, x1 + 0.05, 3.08, z1 + 0.12); }
      else { Y.kutu(M.koyu, x0 - 0.1, 0, z0 - 0.25, x1 + 0.1, 3.3, z0); Y.kutu(M.koyu, x0 - 0.1, 0, z1, x1 + 0.1, 3.3, z1 + 0.25); Y.kutu(M.seritT, x0 - 0.12, 3.0, z0 - 0.05, x1 + 0.12, 3.08, z1 + 0.05); }
    };
    // z = -9 hattı (kuzey koridoru ile orta bant)
    const hat = (z0, z1) => {
      duvar(-22, z0, -17, z1, 0, ATRIYUM, M.panelMor); duvar(-15, z0, -11, z1, 0, ATRIYUM, M.panelMor); duvar(-15, z0, -17, z1, 3.2, ATRIYUM, M.panelMor);
      duvar(-8, z0, -1.3, z1, 0, ATRIYUM); duvar(1.3, z0, 8, z1, 0, ATRIYUM); duvar(-1.3, z0, 1.3, z1, 3.0, ATRIYUM);
      duvar(11, z0, 15, z1, 0, TAVAN + 0.8); duvar(17, z0, 22, z1, 0, TAVAN + 0.8); duvar(15, z0, 17, z1, 3.2, TAVAN + 0.8);
      duvar(-11, z0, -8, z1, 3.6, TAVAN); duvar(8, z0, 11, z1, 3.6, TAVAN);
      kapi(-1.3, z0 + 0.05, 1.3, z1 - 0.05, 0);
      for (const x of [-16, 16]) Y.kutu(M.seritM, x - 1.05, 3.2, z0 - 0.02, x + 1.05, 3.28, z1 + 0.02);
    };
    hat(-9.2, -9); hat(9, 9.2);
    // atriyum yan duvarları (x = ±8) ve oda duvarları (x = ±11)
    for (const s of [-1, 1]) {
      const xa = s * 8, xb = s * 8.2, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      duvar(x0, -9, x1, -1.3, 0, ATRIYUM); duvar(x0, 1.3, x1, 9, 0, ATRIYUM); duvar(x0, -1.3, x1, 1.3, 3.0, ATRIYUM);
      // cam bölmeler
      for (const [za, zb] of [[-7, -3.5], [3.5, 7]]) { Y.kutu(M.cam, x0 - 0.02, 1.0, za, x1 + 0.02, 2.8, zb); }
      kapi(x0 + 0.05, -1.3, x1 - 0.05, 1.3, 1);
      const ya = s * 11, yb = s * 11.2, y0 = Math.min(ya, yb), y1 = Math.max(ya, yb);
      duvar(y0, -9, y1, -1.3, 0, s < 0 ? ATRIYUM : TAVAN + 0.8, s < 0 ? M.panelMor : M.panel); duvar(y0, 1.3, y1, 9, 0, s < 0 ? ATRIYUM : TAVAN + 0.8, s < 0 ? M.panelMor : M.panel);
      duvar(y0, -1.3, y1, 1.3, 3.0, s < 0 ? ATRIYUM : TAVAN + 0.8, s < 0 ? M.panelMor : M.panel);
      kapi(y0 + 0.05, -1.3, y1 - 0.05, 1.3, 0);
    }

    // ---------- atriyum: reaktör çekirdeği ve üst yürüme yolları ----------
    {
      // çekirdek (görsel ayrı, ışıklı)
      Y.silindir(M.koyu, 0, 0.35, 0, 2.0, 2.2, 0.7, 24); Y.silindir(M.koyu, 0, ATRIYUM - 0.7, 0, 1.8, 2.0, 1.0, 24);
      for (const y of [1.4, 3.0, 4.6, 6.2, 7.8]) Y.ekle(M.celik, donustur(new THREE.TorusGeometry(1.45, 0.09, 8, 28), { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }));
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; Y.silindir(M.celik, Math.cos(a) * 1.55, ATRIYUM / 2, Math.sin(a) * 1.55, 0.06, 0.06, ATRIYUM - 1.2, 6); }
      k(-1.6, 0, -1.6, 1.6, ATRIYUM, 1.6, 'metal', { navYok: true });
      // çevre korkuluğu (alçak siper)
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + Math.PI / 8, x = Math.cos(a) * 3.2, z = Math.sin(a) * 3.2;
        if (i % 2 === 0) continue;
        Y.blok(M.koyu, x, 0.55, z, 2.2, 1.1, 0.35, -a + Math.PI / 2);
        Y.blok(M.seritC, x, 1.12, z, 2.2, 0.05, 0.37, -a + Math.PI / 2);
        k(x - 0.9, 0, z - 0.9, x + 0.9, 1.1, z + 0.9, 'metal');
      }
      // konsollar
      for (const [x, z, ry] of [[-5.5, -5.5, 0.8], [5.5, 5.5, -2.35]]) {
        Y.blok(M.koyu, x, 0.55, z, 1.8, 1.1, 0.9, ry); Y.ekle(M.ekran, donustur(new THREE.BoxGeometry(1.6, 0.05, 0.7), { p: [x, 1.12, z], r: [0, ry, 0] }));
        k(x - 0.9, 0, z - 0.9, x + 0.9, 1.15, z + 0.9, 'metal');
      }
      // kargo sandıkları
      for (const [x, z, y, s] of [[-6.4, 3.6, 0, 1.2], [-6.0, 5.1, 0, 1.0], [-6.2, 4.3, 1.2, 0.9], [6.3, -3.8, 0, 1.2], [5.0, -4.2, 0, 0.9]]) {
        Y.kutu(M.sandik, x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 1);
        Y.kutu(M.sandikSari, x - s / 2 - 0.01, y + s * 0.4, z - s / 2 - 0.01, x + s / 2 + 0.01, y + s * 0.55, z + s / 2 + 0.01, 2);
        k(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 'metal');
      }
      // üst yürüme yolları (kuzey ve güney), merdivenler
      const YY = 3.2;
      for (const s of [-1, 1]) {
        const z0 = s < 0 ? -9 : 7.0, z1 = s < 0 ? -7.0 : 9;
        k(-7.6, YY - 0.2, z0, 7.6, YY, z1, 'metal'); Y.kutu(M.zemin, -7.6, YY - 0.2, z0, 7.6, YY, z1, 0.5);
        Y.kutu(M.seritC, -7.6, YY - 0.25, s < 0 ? z1 - 0.05 : z0, 7.6, YY - 0.18, s < 0 ? z1 : z0 + 0.05);
        const kz = s < 0 ? z1 : z0;
        k(-5.8, YY, kz - 0.05, 7.6, YY + 1.0, kz + 0.05, 'cam', { isinGecer: true });
        Y.kutu(M.cam, -5.8, YY, kz - 0.03, 7.6, YY + 1.0, kz + 0.03); Y.kutu(M.celik, -5.8, YY + 0.95, kz - 0.05, 7.6, YY + 1.02, kz + 0.05);
        for (const x of [-4, 0, 4]) Y.kutu(M.koyu, x - 0.15, 0, kz - 0.15, x + 0.15, YY - 0.2, kz + 0.15);
        // merdiven: batı ucunda, atriyum içine doğru
        const n = 7, h = YY / n;
        for (let i = 1; i <= n; i++) {
          const za = s < 0 ? z1 + (n - i) * 0.5 : z0 - (n - i) * 0.5, zb = s < 0 ? za + 0.5 : za - 0.5;
          k(-7.6, 0, Math.min(za, zb), -6.0, h * i, Math.max(za, zb), 'metal');
          Y.kutu(M.zemin, -7.6, h * i - 0.08, Math.min(za, zb), -6.0, h * i, Math.max(za, zb), 0.5);
          Y.kutu(M.koyu, -7.6, 0, Math.min(za, zb), -7.5, h * i - 0.08, Math.max(za, zb));
        }
      }
      // tavan kubbesi ve ışıklar
      Y.ekle(M.cam, donustur(new THREE.SphereGeometry(5.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, ATRIYUM - 0.2, 0], s: [1, 0.35, 1] }));
      for (const [x, z] of [[-4, 0], [4, 0], [0, -4.5], [0, 4.5]]) floresan(Y, x, ATRIYUM - 0.1, z, 2.4, x ? 1 : 0);
      // holografik tabelalar
      const yazi = Y.mal('labYazi', () => new THREE.MeshBasicMaterial({ map: doku.yazi('REAKTÖR', '#5ff2ff', 'rgba(0,0,0,0)'), transparent: true, side: THREE.DoubleSide }), { golge: false });
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(3, 3), { p: [0, 5.3, -6.9] }));
    }

    // ---------- batı: düşük yer çekimi odası ----------
    {
      const isaret = Y.mal('labHafif', () => new THREE.MeshBasicMaterial({ map: doku.yazi('0.3 G', '#c08bff', 'rgba(0,0,0,0)'), transparent: true, side: THREE.DoubleSide }), { golge: false });
      Y.ekle(isaret, donustur(new THREE.PlaneGeometry(2.6, 2.6), { p: [-11.0, 4.6, 0], r: [0, Math.PI / 2, 0] }));
      const plat = (x, y, z, sx, sz) => {
        k(x - sx / 2, y - 0.3, z - sz / 2, x + sx / 2, y, z + sz / 2, 'metal');
        Y.kutu(M.koyu, x - sx / 2, y - 0.3, z - sz / 2, x + sx / 2, y, z + sz / 2);
        Y.kutu(M.seritM, x - sx / 2 - 0.02, y - 0.18, z - sz / 2 - 0.02, x + sx / 2 + 0.02, y - 0.12, z + sz / 2 + 0.02);
        Y.silindir(M.seritM, x, y - 0.32, z, 0.25, 0.4, 0.06, 12);
      };
      plat(-19, 2.4, -6, 3, 2.4); plat(-14.5, 3.8, -4.5, 2.6, 2.6); plat(-18.5, 5.4, 0, 3, 3); plat(-14, 3.2, 3.5, 2.6, 2.6); plat(-19, 4.4, 6.2, 2.6, 2.2); plat(-15.5, 6.8, -1.2, 2.2, 2.2);
      // zemin desenleri
      for (let i = 0; i < 5; i++) Y.ekle(M.seritM, donustur(new THREE.TorusGeometry(1.2 + i * 1.1, 0.04, 4, 48), { p: [-16.5, 0.02, 0], r: [Math.PI / 2, 0, 0] }));
      // sandıklar
      for (const [x, z] of [[-20.6, -7.6], [-20.6, 7.6], [-12.4, -7.8]]) { Y.kutu(M.sandik, x - 0.6, 0, z - 0.6, x + 0.6, 1.2, z + 0.6, 1); k(x - 0.6, 0, z - 0.6, x + 0.6, 1.2, z + 0.6, 'metal'); }
    }

    // ---------- doğu: biyolab ----------
    {
      const tank = (x, z) => {
        Y.silindir(M.koyu, x, 0.3, z, 0.95, 1.05, 0.6, 20); Y.silindir(M.koyu, x, 3.7, z, 0.95, 0.95, 0.5, 20);
        Y.silindir(M.cam, x, 2.0, z, 0.85, 0.85, 2.9, 20);
        k(x - 0.95, 0, z - 0.95, x + 0.95, 3.95, z + 0.95, 'cam');
      };
      for (const [x, z] of [[14, -6.5], [17.5, -6.5], [21, -6.5], [14, 6.5], [17.5, 6.5], [21, 6.5]]) tank(x, z);
      // laboratuvar tezgâhları
      for (const [x0, z0, x1, z1] of [[13.2, -2.6, 16.8, -1.4], [18.2, 1.4, 21.8, 2.6]]) {
        k(x0, 0, z0, x1, 1.05, z1, 'metal'); Y.kutu(M.beyaz, x0, 0.95, z0, x1, 1.05, z1); Y.kutu(M.koyu, x0 + 0.1, 0, z0 + 0.1, x1 - 0.1, 0.95, z1 - 0.1);
        for (let i = 0; i < 4; i++) Y.silindir(Y.renk(['#5dff9a', '#ffb36b', '#5ff2ff', '#ff6b9a'][i], { isik: 0.8, parlak: true, golge: false }), x0 + 0.5 + i * 0.8, 1.2, (z0 + z1) / 2, 0.08, 0.12, 0.3, 10);
      }
      // holo masa
      Y.silindir(M.koyu, 18, 0.45, -1.8, 1.1, 1.2, 0.9, 20); Y.silindir(M.ekran, 18, 0.92, -1.8, 1.0, 1.0, 0.03, 20);
      k(16.9, 0, -2.9, 19.1, 0.95, -0.7, 'metal');
      floresan(Y, 16, TAVAN + 0.7, 0, 3, 1); floresan(Y, 20, TAVAN + 0.7, 0, 3, 1);
      const yazi = Y.mal('labBio', () => new THREE.MeshBasicMaterial({ map: doku.yazi('BİYO', '#5dff9a', 'rgba(0,0,0,0)'), transparent: true, side: THREE.DoubleSide }), { golge: false });
      Y.ekle(yazi, donustur(new THREE.PlaneGeometry(2.4, 2.4), { p: [11.0, 4.4, 0], r: [0, -Math.PI / 2, 0] }));
    }

    // ---------- koridorlar: kargo, kaçış kapsülleri, borular ----------
    {
      for (const [x, z, s, kat] of [[18.5, -13.5, 1.3, 2], [20.2, -13.0, 1.1, 1], [-19.6, -13.8, 1.2, 1], [6, -14.2, 1.1, 1], [-6, 13.8, 1.2, 2], [-8.4, 14.2, 1.0, 1], [13.5, 13.6, 1.2, 1]]) {
        for (let i = 0; i < kat; i++) {
          const y = i * s;
          Y.kutu(i % 2 ? M.sandikSari : M.sandik, x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 1);
          k(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 'metal');
        }
      }
      // kaçış kapsülleri (güney duvarı)
      for (const x of [-16, -1, 16]) {
        Y.ekle(M.beyaz, donustur(new THREE.CapsuleGeometry(1.0, 1.4, 6, 14), { p: [x, 1.9, 16.6], r: [Math.PI / 2, 0, 0] }));
        Y.ekle(M.seritT, donustur(new THREE.TorusGeometry(1.05, 0.06, 6, 24), { p: [x, 1.9, 15.95] }));
        Y.ekle(M.cam, donustur(new THREE.CircleGeometry(0.55, 20), { p: [x, 2.0, 15.92], r: [0, Math.PI, 0] }));
        Y.kutu(M.koyu, x - 1.3, 0, 15.6, x + 1.3, 0.25, 16);
      }
      const kapsulYazi = Y.mal('labKapsul', () => new THREE.MeshBasicMaterial({ map: doku.yazi('KAÇIŞ', '#ffb36b', 'rgba(0,0,0,0)'), transparent: true }), { golge: false });
      for (const x of [-8.5, 8.5]) Y.ekle(kapsulYazi, donustur(new THREE.PlaneGeometry(2, 2), { p: [x, 3.6, 15.95], r: [0, Math.PI, 0] }));
      // tavan boruları
      Y.silindir(M.celik, 0, TAVAN - 0.35, -10.0, 0.14, 0.14, 44, 10, [0, 0, Math.PI / 2]);
      Y.silindir(Y.renk('#ff8a3a', { metal: true }), 0, TAVAN - 0.35, 10.0, 0.12, 0.12, 44, 10, [0, 0, Math.PI / 2]);
      for (let x = -20; x <= 20; x += 5) { floresan(Y, x, TAVAN - 0.05, -12.5, 2.2); floresan(Y, x, TAVAN - 0.05, 12.5, 2.2); }
      // zemin ışık şeritleri
      Y.kutu(M.seritC, -22, 0.01, -9.6, 22, 0.03, -9.5); Y.kutu(M.seritC, -22, 0.01, 9.5, 22, 0.03, 9.6);
    }

    Y.bitir(grup);

    // ---------- uzay: yıldızlar, gezegen ----------
    let gezMesh = null;
    {
      const N = 2500, p = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, b = Math.acos(r() * 2 - 1), R = 240; p[i * 3] = Math.sin(b) * Math.cos(a) * R; p[i * 3 + 1] = Math.cos(b) * R; p[i * 3 + 2] = Math.sin(b) * Math.sin(a) * R; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const yildiz = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.2, sizeAttenuation: false, fog: false })); yildiz.frustumCulled = false; grup.add(yildiz);
      const gd = gezegenDoku();
      const gez = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), new THREE.MeshStandardMaterial({ map: gd, emissiveMap: gd, emissive: '#ffffff', emissiveIntensity: 0.75, roughness: 0.9, fog: false }));
      gez.position.set(-60, 20, -170); gez.rotation.z = 0.35; grup.add(gez);
      const halka = new THREE.Mesh(new THREE.RingGeometry(90, 130, 64), new THREE.MeshBasicMaterial({ color: '#e8c79a', transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false }));
      halka.position.copy(gez.position); halka.rotation.set(1.25, 0.2, 0.35); grup.add(halka);
      gezMesh = gez;
    }

    // ---------- kapı panelleri ----------
    const kapiM = new THREE.MeshStandardMaterial({ map: doku.metal('#7c8796'), roughness: 0.35, metalness: 0.6 });
    const kapiSerit = new THREE.MeshStandardMaterial({ color: '#ff8a3a', emissive: '#ff6a1a', emissiveIntensity: 1.6 });
    for (const kp of kapilar) {
      const yatay = Math.abs(kp.x1 - kp.x0) > Math.abs(kp.z1 - kp.z0);
      const L = yatay ? kp.x1 - kp.x0 : kp.z1 - kp.z0, d = yatay ? kp.z1 - kp.z0 : kp.x1 - kp.x0;
      kp.paneller = [-1, 1].map(s => {
        const g = new THREE.Group();
        const m = new THREE.Mesh(new THREE.BoxGeometry(yatay ? L / 2 : d, 3.0, yatay ? d : L / 2), kapiM); m.castShadow = true; g.add(m);
        const sr = new THREE.Mesh(new THREE.BoxGeometry(yatay ? 0.06 : d + 0.02, 2.4, yatay ? d + 0.02 : 0.06), kapiSerit); sr.position[yatay ? 'x' : 'z'] = -s * L / 4 + s * 0.04; g.add(sr);
        grup.add(g);
        return { g, s, yatay, L };
      });
      kp.merkez = [(kp.x0 + kp.x1) / 2, (kp.z0 + kp.z1) / 2];
    }
    const kapiYerlestir = (kp) => {
      for (const p of kp.paneller) {
        const kayma = p.s * (p.L / 4 + kp.acik * (p.L / 2 - 0.05));
        p.g.position.set(kp.merkez[0] + (p.yatay ? kayma : 0), 1.5, kp.merkez[1] + (p.yatay ? 0 : kayma));
      }
    };
    kapilar.forEach(kapiYerlestir);

    // ışıklar
    const isiklar = [[0, 6, 0, '#8fe8ff', 30, 16], [-16.5, 6, 0, '#b77bff', 26, 16], [16.5, 4.5, 0, '#7dffb0', 20, 14], [-12, 4.2, -12.5, '#e8f4ff', 14, 14], [12, 4.2, -12.5, '#e8f4ff', 14, 14], [-12, 4.2, 12.5, '#e8f4ff', 14, 14], [12, 4.2, 12.5, '#e8f4ff', 14, 14]];
    const cekirdekIsik = [];
    for (const [x, y, z, c, g, d] of isiklar) { const l = new THREE.PointLight(c, g, d, 1.5); l.position.set(x, y, z); grup.add(l); if (!x && !z) cekirdekIsik.push(l); }
    // reaktör çekirdeği (nabız)
    const cekM = new THREE.MeshStandardMaterial({ color: '#6fd8f0', emissive: '#2fb8e8', emissiveIntensity: 1.6, transparent: true, opacity: 0.85 });
    const cek = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, ATRIYUM - 1.4, 24, 1, true), cekM); cek.position.y = ATRIYUM / 2; grup.add(cek);
    const cekIc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, ATRIYUM - 1.4, 12), new THREE.MeshBasicMaterial({ color: '#9fefff' })); cekIc.position.y = ATRIYUM / 2; grup.add(cekIc);
    const cekCam = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, ATRIYUM - 1.4, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false })); cekCam.position.y = ATRIYUM / 2; grup.add(cekCam);
    // tanklardaki numuneler ve kabarcıklar
    const tankSiv = new THREE.MeshStandardMaterial({ color: '#4dff9a', emissive: '#2bd97a', emissiveIntensity: 1.1, transparent: true, opacity: 0.45, depthWrite: false });
    const numune = new THREE.MeshStandardMaterial({ color: '#2b3a33', roughness: 0.6 });
    const kabarciklar = [];
    for (const [x, z] of [[14, -6.5], [17.5, -6.5], [21, -6.5], [14, 6.5], [17.5, 6.5], [21, 6.5]]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.7, 20), tankSiv); s.position.set(x, 2.0, z); grup.add(s);
      const n = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), numune); n.position.set(x, 2.0, z); n.scale.set(0.8, 1.4, 0.8); grup.add(n);
      const tentakul = new THREE.Mesh(new THREE.TorusKnotGeometry(0.3, 0.06, 40, 6, 2, 3), numune); tentakul.position.set(x, 1.3, z); grup.add(tentakul);
      kabarciklar.push({ n, x, z, faz: r() * 6 });
    }
    // düşük yer çekimi odasında süzülen parçacıklar
    const suzulen = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25 + r() * 0.3, 0.25 + r() * 0.3, 0.25 + r() * 0.3), new THREE.MeshStandardMaterial({ color: r() < 0.5 ? '#5f6f86' : '#e8b923', roughness: 0.5, metalness: 0.4 }));
      m.position.set(-21 + r() * 9.5, 1 + r() * 7, -8 + r() * 16); grup.add(m);
      suzulen.push({ m, v: [(r() - 0.5) * 0.2, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2], w: [(r() - 0.5), (r() - 0.5), (r() - 0.5)] });
    }

    // kapı zamanlaması: grup 0 ve grup 1 dönüşümlü (her zaman bir yol açık)
    const kapiHedef = (zaman, g) => { const t = (zaman + g * 5) % 10; return t < 6 ? 1 : 0; };
    let zorla = null;
    const tanim = {
      kutular: K,
      bolgeler: [{ tip: 'hafif', min: [-22, -0.5, -9], max: [-11.2, ATRIYUM, 9], yercekimi: 0.32 }],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[-19.5, 0, -12.5], [19.5, 0, -11.5], [-19.5, 0, 12.5], [19.5, 0, 12.5], [-3.5, 0, -12.5], [3.5, 0, 12.5], [-16.5, 0, 0], [15.5, 0, 0.4], [-9.5, 0, -5], [9.5, 0, 5]],
      takim: { k: [[-19.5, 0, -12.5], [-19.5, 0, 12.5], [-16.5, 0, 0], [-9.5, 0, -5], [-9.5, 0, 5]], m: [[19.5, 0, -11.5], [19.5, 0, 12.5], [15.5, 0, 0.4], [9.5, 0, 5], [9.5, 0, -5]] },
      ortam: { tavanli: true, hemi: ['#cfe6ff', '#3a3f4a', 0.55], gunes: { renk: '#e8f2ff', guc: 0.9, yon: [10, 30, -8], alan: 28 }, sis: ['#0b0f18', 40, 120], arka: '#05070d', maruz: 1.0, cevre: 0.5 },
      kapiDurumu() { let m = 0; kapilar.forEach((kp, i) => { if (kp.hedef) m |= 1 << i; }); return m; },
      kapiAyarla(m) { zorla = m; },
      guncelle(dt, zaman, sahne, kisiler) {
        for (const [i, kp] of kapilar.entries()) {
          let hedef = zorla != null ? (zorla >> i) & 1 : kapiHedef(zaman, kp.grupNo);
          // kapı boşluğunda biri varsa kapanmasın
          if (!hedef && kisiler) for (const kk of kisiler.values()) {
            if (!kk.canli) continue;
            const p = kk.ben ? kk.poz : (kk.gp ? [kk.gp.x, kk.gp.y, kk.gp.z] : kk.poz);
            if (p[0] > kp.x0 - 0.45 && p[0] < kp.x1 + 0.45 && p[2] > kp.z0 - 0.45 && p[2] < kp.z1 + 0.45 && p[1] < 3) { hedef = 1; break; }
          }
          kp.hedef = hedef;
          const onceki = kp.acik;
          kp.acik += Math.sign(hedef - kp.acik) * Math.min(Math.abs(hedef - kp.acik), dt * 2.2);
          if (kp.acik !== onceki) kapiYerlestir(kp);
          const kutu = D.kutular[kp.no];
          if (kutu) kutu.aktif = kp.acik < 0.35;
        }
        const nabiz = 0.5 + Math.sin(zaman * 2.2) * 0.5;
        cekM.emissiveIntensity = 1.2 + nabiz * 0.9;
        for (const l of cekirdekIsik) l.intensity = 20 + nabiz * 10;
        cekIc.scale.x = cekIc.scale.z = 0.9 + nabiz * 0.25;
        for (const b of kabarciklar) { b.n.position.y = 2.0 + Math.sin(zaman * 0.8 + b.faz) * 0.25; b.n.rotation.y = zaman * 0.3 + b.faz; }
        for (const s of suzulen) {
          const p = s.m.position;
          p.x += s.v[0] * dt; p.y += s.v[1] * dt + Math.sin(zaman + p.x) * 0.002; p.z += s.v[2] * dt;
          if (p.x < -21.5 || p.x > -11.8) s.v[0] *= -1; if (p.y < 0.5 || p.y > 8.5) s.v[1] *= -1; if (p.z < -8.5 || p.z > 8.5) s.v[2] *= -1;
          s.m.rotation.x += s.w[0] * dt; s.m.rotation.y += s.w[1] * dt; s.m.rotation.z += s.w[2] * dt;
        }
        if (gezMesh) gezMesh.rotation.y = zaman * 0.01;
      },
    };
    return tanim;
  },
};
