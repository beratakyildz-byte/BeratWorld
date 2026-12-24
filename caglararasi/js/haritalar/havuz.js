// Havuz Günü: güneşli tatil köyü. Su yavaşlatır ama su altında görünmez olursun; kaydırak hızlı kaçış, atlama kulesi yüksek nokta.
import * as THREE from 'three';
import { Yapici, doku, rng, donustur, gokKubbe, sandik, olukGeo, semsiye, palmiye } from '../insa.js';

const GUNES = [26, 38, 18];
const YUZEY = -0.15;
const KAYDIRAK = [[-16.1, 4.75, -8.3], [-15.8, 4.35, -10.5], [-13.8, 3.75, -12.0], [-11.2, 3.05, -11.6], [-9.4, 2.35, -9.8], [-9.0, 1.65, -7.6], [-9.6, 1.05, -6.2], [-8.4, 0.6, -4.6], [-7.0, 0.3, -3.6]];

export default {
  id: 'havuz', ad: 'Havuz Günü', ozet: 'Güneşli tatil köyü. Havuz yavaşlatır ama su altında görünmezsin. Kaydırakla kaç, atlama kulesinden nişan al.',
  renk: '#2fc2e6',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek });
    const Y = new Yapici();
    const r = rng(311);
    const M = {
      deck: Y.mal('deck', () => new THREE.MeshStandardMaterial({ map: doku.fayans('#d6c19d', '#a99472', 6), roughness: 0.85 }), { golge: false }),
      havuzIc: Y.mal('havuzIc', () => new THREE.MeshStandardMaterial({ map: doku.fayans('#3aa9d9', '#dff4fb', 10), roughness: 0.4 }), { golge: false }),
      kenar: Y.mal('havuzKenar', () => new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.55 })),
      seritMavi: Y.renk('#14508a'),
      beton: Y.mal('betonAcik', () => new THREE.MeshStandardMaterial({ map: doku.beton('#d9d6cf', false), roughness: 0.85 })),
      beyaz: Y.renk('#f4f4f2'),
      mavi: Y.renk('#1f7fd6'),
      sari: Y.renk('#ffc93c'),
      kirmizi: Y.renk('#e84a3c'),
      celik: Y.renk('#cfd5dc', { metal: true, parlak: true }),
      ahsap: Y.mal('ahsapDeck', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#b9875a', 6), roughness: 0.8 })),
      ahsapKoyu: Y.mal('ahsapKoyu2', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#7a5233', 5), roughness: 0.9 })),
      saman: Y.mal('saman', () => new THREE.MeshStandardMaterial({ color: '#c9a55a', roughness: 1, flatShading: true })),
      cit: Y.mal('cit', () => new THREE.MeshStandardMaterial({ map: doku.cim('#3f7d34'), roughness: 0.95 })),
      cim: Y.mal('cim', () => new THREE.MeshStandardMaterial({ map: doku.cim('#69a843'), roughness: 0.95 }), { golge: false }),
      cam: Y.mal('cam', () => new THREE.MeshStandardMaterial({ color: '#bfe2ef', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.3 }), { golge: false }),
      otel: Y.mal('otel', () => new THREE.MeshStandardMaterial({ color: '#f1e3cf', roughness: 0.85 })),
      otelPencere: Y.mal('otelPencere', () => new THREE.MeshStandardMaterial({ color: '#4d7fa3', roughness: 0.1, metalness: 0.4 })),
      kumas: [Y.renk('#ff7a59'), Y.renk('#3fb6c8'), Y.renk('#ffd166'), Y.renk('#f4f4f2')],
    };

    // ---------- zemin (havuz boşluğu dışında) ----------
    const zemin = (x0, z0, x1, z1) => { k(x0, -1, z0, x1, 0, z1, 'zemin'); Y.kutu(M.deck, x0, -1, z0, x1, 0, z1, 0.4); };
    zemin(-24, -18, 24, -5.3); zemin(-24, 5.3, 24, 18); zemin(-24, -5.3, -10.3, 5.3); zemin(8.3, -5.3, 24, 5.3);
    // havuz duvarları ve tabanı
    const havuz = (x0, y0, z0, x1, y1, z1) => { k(x0, y0, z0, x1, y1, z1, 'beton'); Y.kutu(M.havuzIc, x0, y0, z0, x1, y1, z1, 1); };
    havuz(-10.3, -3.3, -5.3, 8.3, 0, -5); havuz(-10.3, -3.3, 5, 8.3, 0, 5.3); havuz(-10.3, -3.3, -5, -10, 0, 5); havuz(8, -3.3, -5, 8.3, 0, 5);
    havuz(-10, -3.3, -5, -3, -1.2, 5); havuz(-3, -3.3, -5, -2, -1.65, 5); havuz(-2, -3.3, -5, -1, -2.1, 5); havuz(-1, -3.3, -5, 0, -2.55, 5); havuz(0, -3.3, -5, 8, -2.6, 5);
    // sığ uçtan çıkış basamakları
    havuz(-10, -3.3, -4.6, -9.5, -0.4, -2.2); havuz(-9.5, -3.3, -4.6, -9.0, -0.8, -2.2);
    Y.kutu(M.kenar, -10, -0.42, -4.6, -9.5, -0.38, -2.2); Y.kutu(M.kenar, -9.5, -0.82, -4.6, -9.0, -0.78, -2.2);
    // derin uçtan çıkış basamakları
    for (let i = 1; i <= 6; i++) { const x0 = 5.0 + (i - 1) * 0.5; havuz(x0, -3.3, 2.6, 8, -2.6 + 0.433 * i, 4.6); Y.kutu(M.kenar, x0, -2.62 + 0.433 * i, 2.6, x0 + 0.5, -2.58 + 0.433 * i, 4.6); }
    for (const z of [2.55, 4.65]) { Y.silindir(M.celik, 7.2, 0.45, z, 0.03, 0.03, 0.9, 6); Y.ekle(M.celik, donustur(new THREE.TorusGeometry(0.25, 0.03, 6, 10, Math.PI), { p: [7.45, 0.9, z], r: [0, 0, 0] })); }
    // kulvar şeritleri
    for (const z of [-2.5, 0, 2.5]) Y.kutu(M.seritMavi, 0.3, -2.6, z - 0.12, 7.7, -2.59, z + 0.12);
    for (const z of [-2.5, 0, 2.5]) Y.kutu(M.seritMavi, -9.7, -1.2, z - 0.12, -3.3, -1.19, z + 0.12);
    // havuz kenar taşı
    for (const [x0, z0, x1, z1] of [[-10.6, -5.6, 8.6, -5], [-10.6, 5, 8.6, 5.6], [-10.6, -5, -10, 5], [8, -5, 8.6, 5]]) Y.kutu(M.kenar, x0, -0.04, z0, x1, 0.06, z1, 1);
    // derinlik yazıları
    const derin = Y.mal('yaziDerin', () => new THREE.MeshBasicMaterial({ map: doku.yazi('2.6 m', '#14508a'), transparent: true }), { golge: false });
    const sig = Y.mal('yaziSig', () => new THREE.MeshBasicMaterial({ map: doku.yazi('1.2 m', '#14508a'), transparent: true }), { golge: false });
    Y.ekle(derin, donustur(new THREE.PlaneGeometry(1.1, 1.1), { p: [6, 0.075, -5.3], r: [-Math.PI / 2, 0, 0] }));
    Y.ekle(sig, donustur(new THREE.PlaneGeometry(1.1, 1.1), { p: [-8, 0.075, 5.3], r: [-Math.PI / 2, 0, Math.PI] }));

    // ---------- atlama kulesi (doğu, yüksek nokta) ----------
    {
      const tx0 = 8.6, tx1 = 11.2, tz0 = -1.3, tz1 = 1.3, TH = 5.0;
      k(tx0, TH - 0.25, tz0, tx1, TH, tz1, 'beton'); Y.kutu(M.beton, tx0, TH - 0.25, tz0, tx1, TH, tz1, 0.6);
      Y.kutu(M.mavi, tx0 - 0.02, TH - 0.3, tz0 - 0.02, tx1 + 0.02, TH - 0.2, tz1 + 0.02);
      for (const [x, z] of [[tx0 + 0.2, tz0 + 0.2], [tx1 - 0.2, tz0 + 0.2], [tx0 + 0.2, tz1 - 0.2], [tx1 - 0.2, tz1 - 0.2]]) { k(x - 0.2, 0, z - 0.2, x + 0.2, TH - 0.25, z + 0.2, 'beton'); Y.kutu(M.beton, x - 0.2, 0, z - 0.2, x + 0.2, TH - 0.25, z + 0.2, 0.6); }
      // atlama tahtası
      k(6.2, TH - 0.12, -0.35, tx0, TH, 0.35, 'ahsap'); Y.kutu(M.mavi, 6.2, TH - 0.12, -0.35, tx0, TH, 0.35); Y.kutu(Y.renk('#e9e2d4'), 6.2, TH, -0.33, tx0, TH + 0.01, 0.33);
      // korkuluklar (tahta tarafı açık)
      const kor = (x0, z0, x1, z1) => { k(x0, TH, z0, x1, TH + 1.0, z1, 'metal', { isinGecer: true }); Y.kutu(M.celik, x0, TH + 0.95, z0, x1, TH + 1.02, z1); };
      kor(tx0, tz0 - 0.05, tx1, tz0); kor(tx0, tz1, tx1, tz1 + 0.05); kor(tx0 - 0.05, tz0, tx0, -0.45); kor(tx0 - 0.05, 0.45, tx0, tz1);
      for (const x of [tx0, tx1]) for (const z of [tz0, tz1]) Y.silindir(M.celik, x, TH + 0.5, z, 0.03, 0.03, 1, 6);
      // merdiven (doğuya doğru)
      const n = 11, h = TH / n;
      for (let i = 1; i <= n; i++) {
        const x0 = tx1 + (n - i) * 0.5;
        k(x0, 0, -0.7, x0 + 0.5, h * i, 0.7, 'beton');
        Y.kutu(M.beton, x0, 0, -0.7, x0 + 0.5, h * i - 0.05, 0.7, 0.6); Y.kutu(M.mavi, x0, h * i - 0.05, -0.7, x0 + 0.5, h * i, 0.7);
      }
      const L = Math.hypot(n * 0.5, TH);
      for (const z of [-0.75, 0.75]) Y.ekle(M.celik, donustur(new THREE.BoxGeometry(L, 0.05, 0.05), { p: [tx1 + n * 0.25, TH / 2 + 0.95, z], r: [0, 0, -Math.atan2(TH, n * 0.5)] }));
      // alçak tramplen
      Y.kutu(M.beton, 8.4, 0, 2.6 - 0.35, 9.4, 0.55, 2.6 + 0.35); k(8.4, 0, 2.25, 9.4, 0.55, 2.95, 'beton');
      Y.ekle(M.beyaz, donustur(new THREE.BoxGeometry(2.6, 0.08, 0.5), { p: [7.4, 0.62, 2.6], r: [0, 0, 0.04] }));
      // bayraklar
      for (const [x, renk] of [[tx0 + 0.1, '#e84a3c'], [tx1 - 0.1, '#1f7fd6']]) {
        Y.silindir(M.celik, x, TH + 1.6, tz1, 0.025, 0.025, 2.2, 6);
        Y.ekle(Y.mal('bayrak' + renk, () => new THREE.MeshStandardMaterial({ color: renk, side: THREE.DoubleSide, roughness: 0.8 }), { golge: false }), donustur(new THREE.PlaneGeometry(0.8, 0.5), { p: [x + 0.4, TH + 2.4, tz1], r: [0, 0, 0] }));
      }
    }

    // ---------- kaydırak kulesi ve oluk (batı) ----------
    {
      const px0 = -18, px1 = -15.5, pz0 = -8.6, pz1 = -6.4, PH = 4.5;
      k(px0, PH - 0.2, pz0, px1, PH, pz1, 'ahsap'); Y.kutu(M.ahsap, px0, PH - 0.2, pz0, px1, PH, pz1, 1);
      for (const [x, z] of [[px0 + 0.15, pz0 + 0.15], [px1 - 0.15, pz0 + 0.15], [px0 + 0.15, pz1 - 0.15], [px1 - 0.15, pz1 - 0.15]]) { Y.silindir(M.sari, x, PH / 2, z, 0.12, 0.12, PH, 8); k(x - 0.13, 0, z - 0.13, x + 0.13, PH, z + 0.13, 'metal'); }
      const n = 10, h = PH / n;
      for (let i = 1; i <= n; i++) {
        const za = -1.4 - (i - 1) * 0.5, zb = za - 0.5;
        k(px0, 0, zb, px0 + 1.1, h * i, za, 'ahsap');
        Y.kutu(M.ahsap, px0, h * i - 0.08, zb, px0 + 1.1, h * i, za, 1);
        Y.kutu(M.sari, px0 + 0.02, 0, (za + zb) / 2 - 0.04, px0 + 0.1, h * i - 0.08, (za + zb) / 2 + 0.04);
      }
      const L = Math.hypot(n * 0.5, PH);
      Y.ekle(M.sari, donustur(new THREE.BoxGeometry(0.06, 0.06, L), { p: [px0 + 1.12, PH / 2 + 0.95, -1.4 - n * 0.25], r: [Math.atan2(PH, n * 0.5), 0, 0] }));
      const kor = (x0, z0, x1, z1) => { k(x0, PH, z0, x1, PH + 1.05, z1, 'metal', { isinGecer: true }); Y.kutu(M.sari, x0, PH + 0.98, z0, x1, PH + 1.05, z1); };
      kor(px0, pz0 - 0.05, -16.7, pz0); kor(px0 - 0.05, pz0, px0, pz1); kor(px1, pz0 + 0.9, px1 + 0.05, pz1);
      // gölgelik
      Y.ekle(Y.mal('tente', () => new THREE.MeshStandardMaterial({ color: '#ff7a59', roughness: 0.8, side: THREE.DoubleSide })), donustur(new THREE.ConeGeometry(2.0, 0.8, 4, 1, true), { p: [(px0 + px1) / 2, PH + 2.6, (pz0 + pz1) / 2], r: [0, Math.PI / 4, 0] }));
      for (const [x, z] of [[px0 + 0.15, pz0 + 0.15], [px1 - 0.15, pz1 - 0.15]]) Y.silindir(M.celik, x, PH + 1.1, z, 0.04, 0.04, 2.2, 6);
      // oluk
      const { geo, egri } = olukGeo(KAYDIRAK.map(p => [p[0], p[1] - 0.25, p[2]]), 0.62, 90, 12, 0.07);
      Y.ekle(Y.mal('oluk', () => new THREE.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.25, side: THREE.DoubleSide })), geo);
      // su akıntısı çizgisi ve destekler
      const ic = olukGeo(KAYDIRAK.map(p => [p[0], p[1] - 0.24, p[2]]), 0.5, 90, 6, 0.0).geo;
      Y.ekle(Y.mal('olukSu', () => new THREE.MeshStandardMaterial({ color: '#7fdcf2', roughness: 0.05, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), { golge: false }), ic);
      for (let u = 0.12; u < 0.86; u += 0.13) {
        const p = egri.getPointAt(u);
        if (p.y < 1.4) continue;
        Y.silindir(M.celik, p.x, (p.y - 0.8) / 2, p.z, 0.07, 0.07, p.y - 0.8, 8);
        k(p.x - 0.1, 0, p.z - 0.1, p.x + 0.1, p.y - 0.8, p.z + 0.1, 'metal');
      }
    }

    // ---------- havuz barı (güney) ----------
    {
      const bx0 = -3, bx1 = 5, bz0 = 9.4, bz1 = 13.6, RH = 2.9;
      // tezgâh
      const tez = (x0, z0, x1, z1) => { k(x0, 0, z0, x1, 1.1, z1, 'ahsap'); Y.kutu(M.ahsapKoyu, x0, 0, z0, x1, 1.0, z1, 1); Y.kutu(M.kenar, x0 - 0.06, 1.0, z0 - 0.06, x1 + 0.06, 1.1, z1 + 0.06); };
      tez(bx0, bz0, bx1, bz0 + 0.6); tez(bx0, bz0, bx0 + 0.6, bz0 + 2.6);
      // tabureler
      for (let x = bx0 + 1.2; x < bx1; x += 1.3) { Y.silindir(M.celik, x, 0.38, bz0 - 0.55, 0.04, 0.04, 0.76, 6); Y.silindir(M.kumas[(x * 3 | 0) % 3], x, 0.8, bz0 - 0.55, 0.22, 0.22, 0.08, 12); }
      // dikmeler ve saman çatı
      for (const [x, z] of [[bx0, bz0], [bx1, bz0], [bx0, bz1], [bx1, bz1]]) { Y.silindir(M.ahsapKoyu, x, RH / 2, z, 0.12, 0.14, RH, 8); k(x - 0.14, 0, z - 0.14, x + 0.14, RH, z + 0.14, 'ahsap'); }
      const cati = new THREE.ConeGeometry(6.0, 1.7, 4, 1);
      Y.ekle(M.saman, donustur(cati, { p: [(bx0 + bx1) / 2, RH + 0.75, (bz0 + bz1) / 2], r: [0, Math.PI / 4, 0], s: [1, 1, 0.62] }));
      k(bx0 - 0.6, RH, bz0 - 0.6, bx1 + 0.6, RH + 0.4, bz1 + 0.6, 'ahsap');
      // arka raf ve şişeler
      Y.kutu(M.ahsapKoyu, bx0 + 1, 0, bz1 - 0.5, bx1 - 0.3, 2.0, bz1 - 0.2); k(bx0 + 1, 0, bz1 - 0.5, bx1 - 0.3, 2.0, bz1 - 0.2, 'ahsap');
      for (let i = 0; i < 22; i++) {
        const x = bx0 + 1.2 + (i % 11) * 0.36, y = 1.05 + Math.floor(i / 11) * 0.5;
        const renk = ['#3dd68c', '#ff6b4a', '#ffd166', '#5ad1ff', '#c77dff'][i % 5];
        Y.silindir(Y.renk(renk, { parlak: true, isik: 0.35 }), x, y + 0.14, bz1 - 0.55, 0.05, 0.05, 0.28, 8);
      }
      Y.kutu(Y.renk('#f4f4f2', { parlak: true }), bx1 - 1.5, 0, bz1 - 1.3, bx1 - 0.6, 1.6, bz1 - 0.6); k(bx1 - 1.5, 0, bz1 - 1.3, bx1 - 0.6, 1.6, bz1 - 0.6, 'metal');
      const tabela = Y.mal('tabelaBar', () => new THREE.MeshBasicMaterial({ map: doku.yazi('BAR', '#ffffff', '#ff7a59', 256) }), { golge: false });
      Y.ekle(tabela, donustur(new THREE.PlaneGeometry(1.4, 1.4), { p: [(bx0 + bx1) / 2, RH + 0.25, bz0 - 0.62], r: [0, Math.PI, 0] }));
    }

    // ---------- soyunma kabinleri (kuzey) ----------
    {
      const renkler = ['#7fc8f8', '#ffb4a2', '#bde0a8', '#ffe08a', '#c9b6ff'];
      for (let i = 0; i < 5; i++) {
        const x0 = -16 + i * 1.95, x1 = x0 + 1.8, z0 = -15.6, z1 = -13.0, H = 2.4;
        const m = Y.renk(renkler[i]);
        k(x0, 0, z0, x1, H, z0 + 0.1, 'ahsap'); Y.kutu(m, x0, 0, z0, x1, H, z0 + 0.1);
        k(x0, 0, z0, x0 + 0.08, H, z1, 'ahsap'); Y.kutu(m, x0, 0, z0, x0 + 0.08, H, z1);
        k(x1 - 0.08, 0, z0, x1, H, z1, 'ahsap'); Y.kutu(m, x1 - 0.08, 0, z0, x1, H, z1);
        Y.kutu(M.beyaz, x0 - 0.05, H, z0 - 0.05, x1 + 0.05, H + 0.12, z1 + 0.1); k(x0 - 0.05, H, z0 - 0.05, x1 + 0.05, H + 0.12, z1 + 0.1, 'ahsap');
        // yarı açık kapı
        Y.ekle(m, donustur(new THREE.BoxGeometry(0.05, 1.9, 0.9), { p: [x0 + 0.5, 1.05, z1 + 0.35], r: [0, 1.0 + i * 0.1, 0] }));
        Y.kutu(M.ahsap, x0 + 0.15, 0.4, z0 + 0.1, x1 - 0.15, 0.45, z0 + 0.5); // bank
        Y.kutu(Y.renk('#ffffff'), x0 + 0.3, 1.5, z0 + 0.1, x0 + 0.7, 1.9, z0 + 0.14); // havlu
      }
      const tabela = Y.mal('tabelaKabin', () => new THREE.MeshBasicMaterial({ map: doku.yazi('KABİN', '#14508a', '#ffffff', 256) }), { golge: false });
      Y.ekle(tabela, donustur(new THREE.PlaneGeometry(1.2, 1.2), { p: [-6.0, 2.9, -13.0] }));
    }

    // ---------- şezlonglar, şemsiyeler, masalar ----------
    const sezlong = (x, z, ry, renk) => {
      const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
      Y.ekle(M.beyaz, donustur(new THREE.BoxGeometry(0.7, 0.06, 1.3), { p: P(0, 0.32, 0.25), r: [0, ry, 0] }));
      Y.ekle(M.beyaz, donustur(new THREE.BoxGeometry(0.7, 0.06, 0.7), { p: P(0, 0.55, -0.6), r: [0.6, ry, 0], sira: 'YXZ' }));
      Y.ekle(renk, donustur(new THREE.BoxGeometry(0.62, 0.05, 1.25), { p: P(0, 0.37, 0.25), r: [0, ry, 0] }));
      Y.ekle(renk, donustur(new THREE.BoxGeometry(0.62, 0.05, 0.65), { p: P(0, 0.6, -0.6), r: [0.6, ry, 0], sira: 'YXZ' }));
      for (const [lx, lz] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.8], [0.3, -0.8]]) Y.ekle(M.celik, donustur(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 5), { p: P(lx, 0.16, lz) }));
      const a = P(-0.4, 0, -1), b = P(0.4, 0, 1);
      k(Math.min(a[0], b[0]), 0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), 0.42, Math.max(a[2], b[2]), 'kumas');
    };
    for (let i = 0; i < 6; i++) { const x = -6 + i * 2.1; sezlong(x, -7.7, Math.PI, M.kumas[i % 4]); if (i % 2) semsiye(Y, x + 1.05, -8.2, ['#ff7a59', '#3fb6c8', '#ffd166'][i % 3]); }
    for (let i = 0; i < 5; i++) { const x = -7 + i * 2.2; sezlong(x, 7.4, 0, M.kumas[(i + 1) % 4]); if (i % 2 === 0) semsiye(Y, x + 1.1, 7.9, ['#3fb6c8', '#ff7a59', '#ffd166'][i % 3]); }
    [[-14, 4], [-14, -1], [14.5, 4.6], [17, -4.5], [-5, 15.2], [11, 13]].forEach(([x, z], j) => {
      Y.silindir(M.beyaz, x, 0.74, z, 0.5, 0.5, 0.05, 16); Y.silindir(M.celik, x, 0.37, z, 0.04, 0.04, 0.74, 6);
      for (let i = 0; i < 3; i++) { const a = i * 2.1; Y.silindir(M.kumas[3], x + Math.cos(a) * 0.85, 0.45, z + Math.sin(a) * 0.85, 0.22, 0.22, 0.06, 10); }
      semsiye(Y, x, z, ['#ff7a59', '#1f7fd6', '#ffd166'][j % 3], 2.5, 1.6);
      k(x - 0.5, 0, z - 0.5, x + 0.5, 0.78, z + 0.5, 'metal');
    });

    // ---------- saksılar ve palmiyeler, cankurtaran kulesi, havlu arabası ----------
    const saksi = (x, z, h) => {
      k(x - 0.65, 0, z - 0.65, x + 0.65, 0.85, z + 0.65, 'beton');
      Y.kutu(M.beton, x - 0.65, 0, z - 0.65, x + 0.65, 0.85, z + 0.65, 0.8); Y.kutu(M.cim, x - 0.55, 0.85, z - 0.55, x + 0.55, 0.88, z + 0.55);
      palmiye(Y, x, z, h, x * 11 + z);
    };
    saksi(-12.5, -10, 6.5); saksi(10.5, -9.5, 7); saksi(-12.5, 9.5, 6); saksi(12.5, 9.2, 7.2); saksi(19.5, -12, 6.2); saksi(-20, 12.5, 6.8); saksi(19.8, 13.4, 5.8); saksi(-20.5, -3, 6.4);
    // cankurtaran
    {
      const cx = -1.5, cz = -6.6;
      for (const [dx, dz] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) Y.ekle(M.beyaz, donustur(new THREE.BoxGeometry(0.08, 2.0, 0.08), { p: [cx + dx * 0.85, 1.0, cz + dz], r: [dz * 0.2, 0, -dx * 0.25] }));
      Y.kutu(M.kirmizi, cx - 0.4, 1.9, cz - 0.35, cx + 0.4, 2.0, cz + 0.35); Y.kutu(M.kirmizi, cx - 0.4, 2.0, cz + 0.25, cx + 0.4, 2.6, cz + 0.35);
      semsiye(Y, cx, cz, '#e84a3c', 3.4, 1.0);
      Y.ekle(M.kirmizi, donustur(new THREE.TorusGeometry(0.3, 0.08, 8, 14), { p: [cx + 0.55, 1.2, cz], r: [0, Math.PI / 2, 0] }));
      k(cx - 0.45, 0, cz - 0.4, cx + 0.45, 2.6, cz + 0.4, 'ahsap');
    }
    sandik(Y, 14.0, 0, -8.6, 15.4, 1.0, -7.4); k(14.0, 0, -8.6, 15.4, 1.0, -7.4, 'ahsap');
    Y.kutu(M.kumas[1], 14.1, 1.0, -8.5, 15.3, 1.2, -7.5); Y.kutu(M.kumas[0], 14.2, 1.2, -8.4, 15.2, 1.35, -7.6);
    sandik(Y, -16.6, 0, 6.8, -15.4, 1.1, 8.0); k(-16.6, 0, 6.8, -15.4, 1.1, 8.0, 'ahsap');
    // duş direkleri
    for (const [x, z] of [[-11.4, 6.0], [9.6, -6.2]]) { Y.silindir(M.celik, x, 1.15, z, 0.05, 0.05, 2.3, 8); Y.silindir(M.celik, x + 0.25, 2.25, z, 0.15, 0.15, 0.05, 12); Y.kutu(M.celik, x, 2.25, z - 0.02, x + 0.25, 2.29, z + 0.02); k(x - 0.08, 0, z - 0.08, x + 0.08, 2.3, z + 0.08, 'metal'); }

    // ---------- çevre: otel (kuzey), çit + deniz (doğu), çalılar (güney, batı) ----------
    k(-26, 0, -20, 26, 14, -16, 'beton', { navYok: true }); k(-26, 0, 16, 26, 14, 20, 'beton', { navYok: true }); k(-26, 0, -20, -22, 14, 20, 'beton', { navYok: true }); k(22, 0, -20, 26, 14, 20, 'beton', { navYok: true });
    {
      // otel cephesi
      Y.kutu(M.otel, -30, 0, -26, 30, 13, -16.2, 0.3);
      for (let kat = 0; kat < 3; kat++) for (let x = -20; x <= 20; x += 4) {
        const y = 2.2 + kat * 3.6;
        Y.kutu(M.otelPencere, x - 1.1, y, -16.22, x + 1.1, y + 1.9, -16.18);
        if (kat > 0) {
          Y.kutu(M.beyaz, x - 1.5, y - 0.2, -16.2, x + 1.5, y - 0.05, -15.3);
          Y.kutu(M.cam, x - 1.5, y - 0.05, -15.35, x + 1.5, y + 0.9, -15.3);
        } else Y.ekle(Y.mal('tenteMavi', () => new THREE.MeshStandardMaterial({ color: '#3fb6c8', roughness: 0.8, side: THREE.DoubleSide })), donustur(new THREE.PlaneGeometry(2.6, 1.1), { p: [x, y + 2.15, -15.75], r: [-0.9, 0, 0] }));
      }
      Y.kutu(Y.renk('#d8c3a5'), -30, 12.6, -26, 30, 13.2, -15.9);
      const otelYazi = Y.mal('otelYazi', () => new THREE.MeshBasicMaterial({ map: doku.yazi('MAVİ KOY', '#14508a', 'rgba(0,0,0,0)', 512), transparent: true }), { golge: false });
      Y.ekle(otelYazi, donustur(new THREE.PlaneGeometry(5, 5), { p: [0, 11.2, -16.15] }));
      // doğu: cam korkuluk ve deniz
      for (let z = -15.5; z <= 15.5; z += 1.6) { Y.kutu(M.cam, 21.95, 0, z - 0.78, 22.05, 1.1, z + 0.78); Y.silindir(M.celik, 22, 0.55, z - 0.8, 0.03, 0.03, 1.1, 6); }
      Y.kutu(M.celik, 21.92, 1.08, -16, 22.08, 1.14, 16);
      Y.kutu(Y.mal('kum', () => new THREE.MeshStandardMaterial({ color: '#e8d3a2', roughness: 1 }), { golge: false }), 22, -3, -60, 40, -0.6, 60);
      // güney ve batı: çit duvarı
      for (const [x0, z0, x1, z1] of [[-22, 16, 22, 17.2], [-23.2, -16, -22, 16]]) { Y.kutu(M.cit, x0, 0, z0, x1, 2.2, z1, 0.8); }
      for (let x = -21; x <= 21; x += 3) kaya2(Y, M.cit, x, 2.1, 16.6, r);
      for (let z = -15; z <= 15; z += 3) kaya2(Y, M.cit, -22.6, 2.1, z, r);
      for (let x = -28; x <= 28; x += 4.5) palmiye(Y, x + r() * 2, 19 + r() * 3, 7 + r() * 3, x * 3);
      for (let z = -12; z <= 12; z += 5) palmiye(Y, -26 - r() * 2, z + r() * 2, 7 + r() * 3, z * 5 + 1);
    }

    Y.bitir(grup);
    grup.add(gokKubbe('#2a7fd4', '#c8ecff', GUNES));

    // ---------- su ----------
    const dalgaDoku = doku.dalga().clone(); dalgaDoku.needsUpdate = true; dalgaDoku.repeat.set(3, 1.8);
    const suM = new THREE.MeshStandardMaterial({ color: '#29b8e0', map: dalgaDoku, transparent: true, opacity: 0.62, roughness: 0.04, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    const su = new THREE.Mesh(new THREE.PlaneGeometry(18, 10, 1, 1), suM);
    su.rotation.x = -Math.PI / 2; su.position.set(-1, YUZEY, 0); su.renderOrder = 3; grup.add(su);
    // deniz
    const denizDoku = doku.dalga().clone(); denizDoku.needsUpdate = true; denizDoku.repeat.set(40, 40);
    const denizM = new THREE.MeshStandardMaterial({ color: '#1677b8', map: denizDoku, roughness: 0.08, metalness: 0.25 });
    const deniz = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), denizM); deniz.rotation.x = -Math.PI / 2; deniz.position.set(300 + 32, -0.9, 0); grup.add(deniz);
    // şişme simit ve top (yüzer)
    const yuzen = [];
    const simit = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.16, 10, 20), new THREE.MeshStandardMaterial({ color: '#ff5d8f', roughness: 0.35 }));
    simit.rotation.x = Math.PI / 2; grup.add(simit); yuzen.push({ m: simit, x: -6, z: 2, a: 0 });
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.4 })); grup.add(top); yuzen.push({ m: top, x: 3.5, z: -2.5, a: 2 });
    const flamingo = new THREE.Group();
    { const pm = new THREE.MeshStandardMaterial({ color: '#ff8fb1', roughness: 0.35 });
      const g1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.2, 10, 20), pm); g1.rotation.x = Math.PI / 2; flamingo.add(g1);
      const boyun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.9, 8), pm); boyun.position.set(0.45, 0.45, 0); boyun.rotation.z = 0.25; flamingo.add(boyun);
      const kafa = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), pm); kafa.position.set(0.38, 0.92, 0); flamingo.add(kafa);
      const gaga = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#222' })); gaga.position.set(0.24, 0.9, 0); gaga.rotation.z = Math.PI / 2; flamingo.add(gaga); }
    grup.add(flamingo); yuzen.push({ m: flamingo, x: 5.5, z: 3.2, a: 4 });

    return {
      kutular: K,
      bolgeler: [
        { tip: 'su', min: [-10, -3.3, -5], max: [8, YUZEY, 5], yuzey: YUZEY },
        { tip: 'kaydirak', min: [-16.7, 4.4, -8.6], max: [-15.5, 6.2, -7.8], yol: KAYDIRAK, hiz: 3.4 },
      ],
      sinir: { x0: -22, x1: 22, z0: -16, z1: 16 },
      dogma: [[-19.5, 0, -12.5], [16.6, 0, -12.9], [-19.5, 0, 13.5], [16.4, 0, 14.4], [-20, 0, 2.5], [20, 0, 6.5], [-8, 0, 13.5], [8, 0, 14], [3, 0, -11.5], [-4.5, 0, -11.2]],
      takim: { k: [[-19.5, 0, -12.5], [-19.5, 0, 13.5], [-20, 0, 2.5], [-14, 0, -12.8], [-14.5, 0, 13.6]], m: [[16.6, 0, -12.9], [16.4, 0, 14.4], [20, 0, 6.5], [14, 0, -11.6], [13.5, 0, 14.6]] },
      ortam: { tavanli: false, hemi: ['#bfe2ff', '#a8916c', 0.72], gunes: { renk: '#fff0d2', guc: 2.7, yon: GUNES, alan: 30 }, sis: ['#bfe0f5', 80, 260], arka: '#9fd2f2', maruz: 0.78, cevre: 0.5 },
      guncelle(dt, zaman) {
        dalgaDoku.offset.set((zaman * 0.02) % 1, (zaman * 0.013) % 1);
        denizDoku.offset.set((zaman * 0.006) % 1, (zaman * 0.004) % 1);
        for (const y of yuzen) {
          const t = zaman * 0.35 + y.a;
          y.m.position.set(y.x + Math.sin(t) * 0.9, YUZEY + 0.08 + Math.sin(zaman * 1.7 + y.a) * 0.04, y.z + Math.cos(t * 0.8) * 0.7);
          if (y.m === flamingo) y.m.rotation.y = t * 0.3;
        }
      },
    };
  },
};

// çit üstü yuvarlak çalı
function kaya2(Y, m, x, y, z, r) {
  Y.kure(m, x, y, z, 0.9 + r() * 0.4, [1.2, 0.7, 0.8], 9);
}
