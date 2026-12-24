// Kum Kasabası: güneşli çöl kasabası. Kuzeyde uzun yol ve çift kapı, ortada kemerli cadde,
// güneyde kapalı çarşı tüneli. Doğuda yükseltilmiş A meydanı, duvarlı B avlusu.
// (Klasik çöl haritalarından esinlenen özgün yerleşim)
import * as THREE from 'three';
import { Yapici, doku, rng, donustur, gokKubbe, sandik, palmiye, kaya } from '../insa.js';

const GUNES = [22, 34, 15];

export default {
  id: 'kasaba', ad: 'Kum Kasabası', ozet: 'Güneşli çöl kasabası. Kuzeyde uzun yol ve çift kapı, ortada kemerli cadde, güneyde serin çarşı tüneli. Doğuda yüksek A meydanı.',
  renk: '#e0b062',
  kur(grup) {
    const K = [];
    const k = (x0, y0, z0, x1, y1, z1, tur, ek = {}) => K.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tur, ...ek });
    const Y = new Yapici();
    const r = rng(1999);
    const M = {
      kum: Y.mal('kumZemin', () => new THREE.MeshStandardMaterial({ map: doku.kum(), roughness: 0.95 }), { golge: false }),
      yol: Y.mal('kaldirim', () => new THREE.MeshStandardMaterial({ map: doku.kaldirim(), roughness: 0.9 }), { golge: false }),
      tas: Y.mal('kumtasi', () => new THREE.MeshStandardMaterial({ map: doku.kumtasi(), roughness: 0.92 })),
      tasKoyu: Y.mal('kumtasiKoyu', () => new THREE.MeshStandardMaterial({ map: doku.kumtasi('#a9814d'), roughness: 0.93 })),
      siva: Y.mal('siva', () => new THREE.MeshStandardMaterial({ map: doku.siva(), roughness: 0.95 })),
      sivaAcik: Y.mal('sivaAcik', () => new THREE.MeshStandardMaterial({ map: doku.siva('#e8d6b4'), roughness: 0.95 })),
      sivaPembe: Y.mal('sivaPembe', () => new THREE.MeshStandardMaterial({ map: doku.siva('#d9b08e'), roughness: 0.95 })),
      etek: Y.mal('etek', () => new THREE.MeshStandardMaterial({ map: doku.siva('#a88758'), roughness: 0.97 })),
      ahsap: Y.mal('kasabaAhsap', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#7a5230', 5), roughness: 0.9 })),
      ahsapKoyu: Y.mal('kasabaAhsapKoyu', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#4e3320', 5), roughness: 0.92 })),
      kapiMavi: Y.mal('kapiMavi', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#2f6286', 6), roughness: 0.8 })),
      kapiYesil: Y.mal('kapiYesil', () => new THREE.MeshStandardMaterial({ map: doku.ahsap('#3f6e4f', 6), roughness: 0.8 })),
      pencere: Y.renk('#1d1712', { golge: false }),
      demir: Y.renk('#2c2a28', { metal: true }),
      kil: Y.renk('#b8673c'),
      kilAcik: Y.renk('#d08a55'),
      kumas1: Y.mal('kumas1', () => new THREE.MeshStandardMaterial({ map: doku.seritli('#c8442f', '#efe2c4'), roughness: 0.9, side: THREE.DoubleSide }), { golge: true }),
      kumas2: Y.mal('kumas2', () => new THREE.MeshStandardMaterial({ map: doku.seritli('#2f6a9a', '#efe2c4'), roughness: 0.9, side: THREE.DoubleSide })),
      kumas3: Y.mal('kumas3', () => new THREE.MeshStandardMaterial({ color: '#e0c36a', roughness: 0.9, side: THREE.DoubleSide })),
      kubbe: Y.mal('kubbe', () => new THREE.MeshStandardMaterial({ color: '#4f8fae', roughness: 0.35, metalness: 0.2 })),
      fener: Y.mal('fener', () => new THREE.MeshStandardMaterial({ color: '#ffd59a', emissive: '#ffae4a', emissiveIntensity: 2.6 }), { golge: false }),
      saman: Y.renk('#d9b45a'),
      yesil: Y.renk('#5f8a3a'),
      su: Y.mal('kuyuSu', () => new THREE.MeshStandardMaterial({ color: '#2b5f6e', roughness: 0.1, metalness: 0.2 }), { golge: false }),
    };
    const DUVAR = [M.siva, M.sivaAcik, M.tas, M.sivaPembe];

    // ---------- yardımcılar ----------
    // pencere (yuz: 'n' z0, 's' z1, 'w' x0, 'e' x1), u: yüz boyunca konum, y: alt kenar
    // yüze yapışık kutu: a0..a1 yüz boyunca, c0..c1 dışarı doğru uzaklık
    const yuzKutu = (yuz, d, a0, a1, y0, y1, c0, c1, m) => {
      const dis = yuz === 'n' || yuz === 'w' ? -1 : 1, X = yuz === 'w' || yuz === 'e';
      const c = [Math.min(d + c0 * dis, d + c1 * dis), Math.max(d + c0 * dis, d + c1 * dis)];
      return X ? Y.kutu(m, c[0], y0, a0, c[1], y1, a1) : Y.kutu(m, a0, y0, c[0], a1, y1, c[1]);
    };
    const pencere = (yuz, d, u, y, gen = 0.8, boy = 1.05, kepenk = null) => {
      yuzKutu(yuz, d, u - gen / 2, u + gen / 2, y, y + boy, 0, 0.03, M.pencere);
      yuzKutu(yuz, d, u - gen / 2 - 0.15, u + gen / 2 + 0.15, y + boy, y + boy + 0.14, 0, 0.1, M.ahsapKoyu);
      yuzKutu(yuz, d, u - gen / 2 - 0.08, u + gen / 2 + 0.08, y - 0.08, y, 0, 0.12, M.tasKoyu);
      if (kepenk) for (const s of [-1, 1]) yuzKutu(yuz, d, u + s * (gen / 2 + 0.22) - 0.2, u + s * (gen / 2 + 0.22) + 0.2, y - 0.02, y + boy + 0.02, 0, 0.05, kepenk);
      else for (let i = 1; i < 4; i++) yuzKutu(yuz, d, u - gen / 2 + gen * i / 4 - 0.015, u - gen / 2 + gen * i / 4 + 0.015, y, y + boy, 0, 0.06, M.demir);
    };
    const kapi = (yuz, d, u, mal = M.ahsapKoyu, gen = 1.1, boy = 2.15) => {
      yuzKutu(yuz, d, u - gen / 2, u + gen / 2, 0, boy, 0, 0.04, mal);
      yuzKutu(yuz, d, u - gen / 2 - 0.16, u + gen / 2 + 0.16, boy, boy + 0.2, 0, 0.12, M.ahsapKoyu);
      yuzKutu(yuz, d, u - gen / 2 - 0.16, u - gen / 2, 0, boy, 0, 0.1, M.tasKoyu);
      yuzKutu(yuz, d, u + gen / 2, u + gen / 2 + 0.16, 0, boy, 0, 0.1, M.tasKoyu);
      yuzKutu(yuz, d, u + gen * 0.28, u + gen * 0.34, 1.0, 1.08, 0.04, 0.08, M.demir);
    };
    // bina: dolu kutu + sıva/taş, parapet, etek, pencereler, kirişler
    const bina = (x0, z0, x1, z1, h, o = {}) => {
      const mal = o.mal ?? DUVAR[(Math.abs(Math.round(x0 * 7 + z0 * 3))) % DUVAR.length];
      k(x0, 0, z0, x1, h, z1, 'duvar', { navYok: true });
      Y.kutu(mal, x0, 0, z0, x1, h, z1, 0.5);
      Y.kutu(M.etek, x0 - 0.03, 0, z0 - 0.03, x1 + 0.03, 0.42, z1 + 0.03, 0.5);
      // parapet ve küçük mazgallar
      Y.kutu(mal, x0 - 0.08, h - 0.16, z0 - 0.08, x1 + 0.08, h + 0.02, z1 + 0.08, 0.5);
      if (o.mazgal) for (let x = x0 + 0.4; x < x1 - 0.3; x += 1.1) { Y.kutu(mal, x, h, z0 - 0.08, x + 0.5, h + 0.45, z0 + 0.25, 0.5); Y.kutu(mal, x, h, z1 - 0.25, x + 0.5, h + 0.45, z1 + 0.08, 0.5); }
      const yuzler = o.yuz ?? 'nsew';
      const katlar = h > 4.6 ? [1.6, h - 2.25] : [1.6];
      for (const yz of yuzler) {
        const X = yz === 'w' || yz === 'e', a0 = X ? z0 : x0, a1 = X ? z1 : x1, d = yz === 'n' ? z0 : yz === 's' ? z1 : yz === 'w' ? x0 : x1;
        const L = a1 - a0; if (L < 1.6) continue;
        const n = Math.max(1, Math.floor(L / 2.7)), adim = L / n;
        const kapiNo = o.kapi === false ? -1 : (Math.abs(Math.round(d * 13 + a0))) % (n + 1);
        for (let i = 0; i < n; i++) {
          const u = a0 + adim * (i + 0.5);
          if (u - a0 < 0.7 || a1 - u < 0.7) continue;
          const kep = r() < 0.45 ? (r() < 0.5 ? M.kapiMavi : M.kapiYesil) : null;
          for (let j = 0; j < katlar.length; j++) {
            if (j === 0 && i === kapiNo && L > 3) { kapi(yz, d, u, r() < 0.5 ? M.kapiMavi : M.ahsapKoyu); continue; }
            if (j === 0 && r() < 0.3) continue;
            pencere(yz, d, u, katlar[j], 0.75 + r() * 0.2, 0.95 + r() * 0.2, kep);
          }
        }
        // kiriş uçları
        if (o.kiris !== false && h > 3.5) {
          const dis = yz === 'n' || yz === 'w' ? -1 : 1;
          for (let u = a0 + 0.6; u < a1 - 0.4; u += 0.95) {
            const p = X ? [d + dis * 0.18, h - 0.62, u] : [u, h - 0.62, d + dis * 0.18];
            Y.silindir(M.ahsapKoyu, p[0], p[1], p[2], 0.07, 0.07, 0.4, 6, X ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
          }
        }
      }
      if (o.kubbe) {
        const cx = (x0 + x1) / 2 + (o.kubbe.dx || 0), cz = (z0 + z1) / 2 + (o.kubbe.dz || 0), R = o.kubbe.r || 2;
        Y.silindir(mal, cx, h + 0.4, cz, R + 0.15, R + 0.2, 0.8, 18);
        Y.ekle(M.kubbe, donustur(new THREE.SphereGeometry(R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), { p: [cx, h + 0.8, cz] }));
        Y.silindir(M.demir, cx, h + 0.8 + R + 0.25, cz, 0.04, 0.06, 0.6, 6);
        Y.kure(M.kilAcik, cx, h + 0.8 + R + 0.6, cz, 0.12, [1, 1, 1], 8);
      }
      if (o.tank) { // çatı su deposu
        const [tx, tz] = o.tank;
        Y.silindir(M.demir, tx, h + 1.0, tz, 0.55, 0.55, 1.1, 12);
        for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) Y.kutu(M.demir, tx + dx - 0.03, h, tz + dz - 0.03, tx + dx + 0.03, h + 0.45, tz + dz + 0.03);
      }
    };
    // yuvarlak başlıklı alçak duvar
    const duvar = (x0, z0, x1, z1, h, mal = M.siva, y0 = 0) => {
      k(x0, y0, z0, x1, y0 + h, z1, 'duvar');
      Y.kutu(mal, x0, y0, z0, x1, y0 + h - 0.06, z1, 0.5);
      const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, kal = X ? z1 - z0 : x1 - x0;
      Y.silindir(mal, (x0 + x1) / 2, y0 + h - 0.06, (z0 + z1) / 2, kal / 2 + 0.02, kal / 2 + 0.02, L, 8, X ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
    };
    // kemerli duvar parçası: yatay (x boyunca) ya da dikey (z boyunca); açıklık zeminden başlar
    const kemer = (cx, cz, gen, yuk, kal, aw, ah, zBoyunca = false, mal = M.tas) => {
      const s = new THREE.Shape();
      s.moveTo(-gen / 2, 0); s.lineTo(-aw / 2, 0); s.lineTo(-aw / 2, ah);
      s.absarc(0, ah, aw / 2, Math.PI, 0, true);
      s.lineTo(aw / 2, 0); s.lineTo(gen / 2, 0); s.lineTo(gen / 2, yuk); s.lineTo(-gen / 2, yuk); s.lineTo(-gen / 2, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: kal, bevelEnabled: false, curveSegments: 14 });
      g.translate(0, 0, -kal / 2);
      const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.5, u.getY(i) * 0.5);
      Y.ekle(mal, donustur(g, { p: [cx, 0, cz], r: [0, zBoyunca ? Math.PI / 2 : 0, 0] }));
      // kemer taşı çerçevesi
      const c = new THREE.TorusGeometry(aw / 2 + 0.09, 0.1, 6, 16, Math.PI);
      for (const yon of [-1, 1]) Y.ekle(M.tasKoyu, donustur(c.clone(), { p: zBoyunca ? [cx + yon * kal / 2, ah, cz] : [cx, ah, cz + yon * kal / 2], r: [0, zBoyunca ? Math.PI / 2 : 0, 0] }));
      // çarpışma: iki ayak + üst
      const yan = (gen - aw) / 2;
      if (zBoyunca) {
        k(cx - kal / 2, 0, cz - gen / 2, cx + kal / 2, yuk, cz - gen / 2 + yan, 'duvar');
        k(cx - kal / 2, 0, cz + gen / 2 - yan, cx + kal / 2, yuk, cz + gen / 2, 'duvar');
        k(cx - kal / 2, ah + aw * 0.42, cz - gen / 2, cx + kal / 2, yuk, cz + gen / 2, 'duvar', { navYok: true });
      } else {
        k(cx - gen / 2, 0, cz - kal / 2, cx - gen / 2 + yan, yuk, cz + kal / 2, 'duvar');
        k(cx + gen / 2 - yan, 0, cz - kal / 2, cx + gen / 2, yuk, cz + kal / 2, 'duvar');
        k(cx - gen / 2, ah + aw * 0.42, cz - kal / 2, cx + gen / 2, yuk, cz + kal / 2, 'duvar', { navYok: true });
      }
    };
    // basamaklar: (x0..x1, z0..z1) alanında, yükselen yön ('x+','x-','z+','z-'), taban y0'dan y1'e
    const merdiven = (x0, z0, x1, z1, yon, y1, y0 = 0, mal = M.tas) => {
      const L = yon[0] === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 0.5)), h = (y1 - y0) / n, d = L / n;
      for (let i = 1; i <= n; i++) {
        let a0, a1;
        if (yon[1] === '+') { a0 = (yon[0] === 'x' ? x0 : z0) + (i - 1) * d; a1 = a0 + d; } else { a1 = (yon[0] === 'x' ? x1 : z1) - (i - 1) * d; a0 = a1 - d; }
        const yy = y0 + h * i;
        if (yon[0] === 'x') { k(a0, y0, z0, a1, yy, z1, 'basamak'); Y.kutu(mal, a0, y0, z0, a1, yy, z1, 0.5); Y.kutu(M.tasKoyu, yon[1] === '+' ? a0 : a1 - 0.06, yy - 0.06, z0, yon[1] === '+' ? a0 + 0.06 : a1, yy + 0.005, z1); }
        else { k(x0, y0, a0, x1, yy, a1, 'basamak'); Y.kutu(mal, x0, y0, a0, x1, yy, a1, 0.5); Y.kutu(M.tasKoyu, x0, yy - 0.06, yon[1] === '+' ? a0 : a1 - 0.06, x1, yy + 0.005, yon[1] === '+' ? a0 + 0.06 : a1); }
      }
    };
    const varil = (x, z, y = 0) => {
      Y.silindir(M.kil, x, y + 0.45, z, 0.32, 0.32, 0.9, 12);
      for (const yy of [0.15, 0.75]) Y.silindir(M.demir, x, y + yy, z, 0.335, 0.335, 0.05, 12);
      k(x - 0.32, y, z - 0.32, x + 0.32, y + 0.9, z + 0.32, 'metal');
    };
    const testi = (x, z, s = 1, y = 0) => {
      const pts = [[0, 0], [0.16, 0.02], [0.27, 0.22], [0.25, 0.45], [0.12, 0.62], [0.1, 0.72], [0.14, 0.76]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
      Y.ekle(r() < 0.5 ? M.kil : M.kilAcik, donustur(new THREE.LatheGeometry(pts, 10), { p: [x, y, z] }));
    };
    const tente = (x0, x1, z0, z1, y0, y1, mal) => { // eğimli kumaş gölgelik + direkler (yalnızca direkler çarpışır)
      const g = new THREE.PlaneGeometry(x1 - x0, Math.hypot(z1 - z0, y1 - y0), 6, 3);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / (x1 - x0) + 0.5) * Math.PI * 6) * 0.03 - Math.sin((p.getY(i) / (z1 - z0) + 0.5) * Math.PI) * 0.08);
      g.computeVertexNormals();
      Y.ekle(mal, donustur(g, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: [-Math.PI / 2 + Math.atan2(y0 - y1, z1 - z0), 0, 0], sira: 'XYZ' }));
      for (const x of [x0 + 0.1, x1 - 0.1]) { Y.silindir(M.ahsapKoyu, x, y1 / 2, z1, 0.05, 0.05, y1, 6); k(x - 0.08, 0, z1 - 0.08, x + 0.08, y1, z1 + 0.08, 'ahsap'); }
    };
    const araba = (x, z, ry = 0) => { // eşek arabası
      const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
      Y.ekle(M.ahsap, donustur(new THREE.BoxGeometry(1.4, 0.12, 2.2), { p: [x, 0.7, z], r: [0, ry, 0] }));
      for (const sx of [-0.68, 0.68]) { const [a, b] = P(sx, 0); Y.ekle(M.ahsap, donustur(new THREE.BoxGeometry(0.06, 0.45, 2.2), { p: [a, 0.98, b], r: [0, ry, 0] })); }
      for (const sx of [-0.78, 0.78]) { const [a, b] = P(sx, 0.2); Y.ekle(M.ahsapKoyu, donustur(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14), { p: [a, 0.5, b], r: [0, ry, Math.PI / 2], sira: 'YXZ' })); }
      for (const sx of [-0.4, 0.4]) { const [a, b] = P(sx, -1.6); Y.ekle(M.ahsapKoyu, donustur(new THREE.BoxGeometry(0.07, 0.07, 1.4), { p: [a, 0.62, b], r: [0.25, ry, 0], sira: 'YXZ' })); }
      Y.ekle(M.saman, donustur(new THREE.SphereGeometry(0.7, 10, 6), { p: [x, 0.9, z], s: [0.9, 0.5, 1.3], r: [0, ry, 0] }));
      const e = Math.abs(c) * 0.75 + Math.abs(s) * 1.15, f = Math.abs(s) * 0.75 + Math.abs(c) * 1.15;
      k(x - e, 0, z - f, x + e, 1.2, z + f, 'ahsap');
    };
    const kuyu = (x, z) => {
      Y.silindir(M.tas, x, 0.45, z, 0.95, 1.0, 0.9, 16);
      Y.silindir(M.su, x, 0.82, z, 0.75, 0.75, 0.02, 16);
      for (const dx of [-0.85, 0.85]) Y.kutu(M.ahsapKoyu, x + dx - 0.06, 0.9, z - 0.06, x + dx + 0.06, 2.3, z + 0.06);
      Y.ekle(M.ahsap, donustur(new THREE.ConeGeometry(1.25, 0.6, 4), { p: [x, 2.55, z], r: [0, Math.PI / 4, 0] }));
      Y.silindir(M.ahsapKoyu, x, 1.9, z, 0.05, 0.05, 1.7, 6, [0, 0, Math.PI / 2]);
      Y.silindir(M.demir, x + 0.1, 1.45, z, 0.12, 0.1, 0.2, 8);
      k(x - 1, 0, z - 1, x + 1, 0.9, z + 1, 'tas');
    };
    const kum = (x, z, sx, sz, h = 0.35) => kaya(Y, M.kum, x, -0.05, z, sx, h, sz, Math.round(x * 31 + z * 7), r() * 6);
    const kasa = (x0, z0, s = 1.2, y0 = 0, tur = 'ahsap') => { sandik(Y, x0, y0, z0, x0 + s, y0 + s, z0 + s, tur); k(x0, y0, z0, x0 + s, y0 + s, z0 + s, tur === 'ahsap' ? 'ahsap' : 'metal'); };
    const yazi = (harf, x, y, z, ry, boy = 1.6) => {
      const m = Y.mal('yazi' + harf, () => new THREE.MeshStandardMaterial({ map: doku.yazi(harf, '#b23a2a'), transparent: true, roughness: 0.9, depthWrite: false }), { golge: false });
      Y.ekle(m, donustur(new THREE.PlaneGeometry(boy, boy), { p: [x, y, z], r: [0, ry, 0] }));
    };

    // ---------- zemin ----------
    k(-26, -1, -20, 26, 0, 20, 'zemin');
    Y.kutu(M.kum, -90, -1, -90, 90, 0, 90, 0.25);
    // taş döşeli cadde ve sokaklar
    Y.kutu(M.yol, -18, 0, -3.6, 9, 0.012, 3.6, 0.35);
    Y.kutu(M.yol, 9.6, 0, -7.6, 26, 0.012, 7.6, 0.35);
    Y.kutu(M.yol, -18, 0, -17.6, 10, 0.012, -11.4, 0.35);
    // sınır (görünmez yüksek duvar; görsel olarak çevre evleri)
    k(-32, 0, -26, -26, 14, 26, 'duvar', { navYok: true }); k(26, 0, -26, 32, 14, 26, 'duvar', { navYok: true });
    k(-32, 0, -26, 32, 14, -20, 'duvar', { navYok: true }); k(-32, 0, 20, 32, 14, 26, 'duvar', { navYok: true });

    // ---------- çevre evleri ----------
    bina(-30, -24, -14, -18, 6.6, { yuz: 's', mazgal: true });
    bina(-14, -24, -4, -18, 5.4, { yuz: 's' });
    bina(-4, -24, 8, -18, 7.2, { yuz: 's', kubbe: { r: 2.4, dz: -1 } });
    bina(8, -24, 18, -18, 6.0, { yuz: 's', mal: M.tas });
    bina(18, -24, 30, -18, 6.8, { yuz: 's', tank: [24, -21] });
    bina(-30, 18, -12, 24, 6.0, { yuz: 'n' });
    bina(-12, 18, 0, 24, 5.2, { yuz: 'n', mazgal: true });
    bina(0, 18, 10, 24, 6.8, { yuz: 'n', tank: [5, 21] });
    bina(10, 18, 30, 24, 5.6, { yuz: 'n', mal: M.tas });
    bina(-32, -18, -26, -8, 6.2, { yuz: 'e' });
    bina(-32, -8, -26, 6, 5.0, { yuz: 'e', mal: M.sivaPembe });
    bina(-32, 6, -26, 18, 6.6, { yuz: 'e', kubbe: { r: 1.6, dx: -1 } });
    bina(26, -18, 32, -8, 6.0, { yuz: 'w' });
    bina(26, -8, 32, 8, 7.0, { yuz: 'w', mal: M.tas, mazgal: true });
    bina(26, 8, 32, 18, 5.5, { yuz: 'w' });
    // uzak siluet: kasaba damları ve kum tepeleri
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2 + r() * 0.1, d = 38 + r() * 14;
      const x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d, w = 4 + r() * 6, h = 4 + r() * 7;
      Y.blok(DUVAR[i % 4], x, h / 2, z, w, h, 3 + r() * 5, r() * 3);
      if (r() < 0.2) Y.ekle(M.kubbe, donustur(new THREE.SphereGeometry(1.6 + r(), 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), { p: [x, h, z] }));
    }
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 70 + r() * 30; kaya(Y, M.kum, Math.cos(a) * d, -2, Math.sin(a) * d, 18 + r() * 20, 5 + r() * 7, 12 + r() * 14, 900 + i, r() * 6); }
    // minare (uzakta, kuzeydoğu)
    Y.silindir(M.sivaAcik, 34, 9, -30, 1.3, 1.5, 18, 12); Y.silindir(M.tasKoyu, 34, 15.5, -30, 1.8, 1.8, 0.4, 12); Y.ekle(M.kubbe, donustur(new THREE.ConeGeometry(1.35, 3.2, 12), { p: [34, 19.6, -30] }));

    // ---------- kuzey blok (uzun yol ile cadde arası) ve kemerli geçit ----------
    bina(-18, -11, -8, -4, 6.0, { yuz: 'nsw', mazgal: true });
    bina(-5.6, -11, 6, -4, 5.2, { yuz: 'ns', tank: [1, -7.5] });
    // geçit: üstü ev (-8..-5.6), kemerli ağızlar
    k(-8, 3.4, -11, -5.6, 5.6, -4, 'duvar', { navYok: true });
    Y.kutu(M.siva, -8, 3.4, -10.6, -5.6, 5.6, -4.4, 0.5);
    Y.kutu(M.ahsapKoyu, -8, 3.3, -10.6, -5.6, 3.4, -4.4, 0.5);
    for (let z = -10.2; z < -4.6; z += 0.9) Y.kutu(M.ahsapKoyu, -8, 3.16, z, -5.6, 3.3, z + 0.16);
    kemer(-6.8, -10.8, 2.4, 5.6, 0.4, 1.9, 2.25, false, M.tas);
    kemer(-6.8, -4.2, 2.4, 5.6, 0.4, 1.9, 2.25, false, M.tas);
    Y.kutu(M.etek, -8, 0, -10.6, -7.95, 0.42, -4.4); Y.kutu(M.etek, -5.65, 0, -10.6, -5.6, 0.42, -4.4);
    Y.kutu(M.fener, -6.95, 2.9, -7.6, -6.65, 3.2, -7.3);

    // ---------- uzun yol (kuzey) ve çift kapı ----------
    // kapı duvarı x=-3..-2.4, açıklık z -15.8..-13.4
    k(-3, 0, -18, -2.4, 4.4, -15.8, 'duvar'); k(-3, 0, -13.4, -2.4, 4.4, -11, 'duvar'); k(-3, 3.3, -15.8, -2.4, 4.4, -13.4, 'duvar', { navYok: true });
    Y.kutu(M.tas, -3, 0, -18, -2.4, 4.4, -15.8, 0.5); Y.kutu(M.tas, -3, 0, -13.4, -2.4, 4.4, -11, 0.5); Y.kutu(M.tas, -3, 3.3, -15.8, -2.4, 4.4, -13.4, 0.5);
    Y.kutu(M.ahsapKoyu, -3.05, 3.15, -15.95, -2.35, 3.35, -13.25);
    Y.kutu(M.tasKoyu, -3.1, 4.3, -18, -2.3, 4.5, -11);
    // açık kanatlar (doğuya, duvara dik): ince kutular
    for (const [z0, z1] of [[-13.52, -13.4], [-15.8, -15.68]]) {
      k(-2.4, 0, z0, -1.15, 3.05, z1, 'ahsap');
      Y.kutu(M.kapiMavi, -2.4, 0.02, z0, -1.15, 3.05, z1, 0.8);
      for (const yy of [0.5, 1.5, 2.5]) Y.kutu(M.demir, -2.35, yy, z0 - 0.01, -1.2, yy + 0.07, z1 + 0.01);
    }
    // yol kenarı süsler
    varil(-14.6, -17.3); varil(-13.9, -17.4); testi(-12.9, -17.5, 1.2); testi(-12.4, -17.6, 0.9);
    kasa(3.2, -17.6); kasa(3.4, -17.6, 1.0, 1.2); kasa(4.4, -17.6, 1.2);
    araba(-9.5, -16.6, 0.15);
    kum(-17, -17.6, 1.6, 0.8); kum(7.5, -11.8, 1.4, 0.6); kum(-4, -11.8, 1.2, 0.5);
    // elektrik direkleri ve kablolar
    const direkler = [[-16.5, -11.4], [-1.5, -11.4], [8.6, -11.4]];
    for (const [x, z] of direkler) { Y.silindir(M.ahsapKoyu, x, 3.5, z, 0.09, 0.12, 7, 7); Y.kutu(M.ahsapKoyu, x - 0.5, 6.4, z - 0.05, x + 0.5, 6.5, z + 0.05); k(x - 0.12, 0, z - 0.12, x + 0.12, 7, z + 0.12, 'ahsap'); }
    for (let i = 0; i < direkler.length - 1; i++) for (const dx of [-0.4, 0.4]) {
      const a = new THREE.Vector3(direkler[i][0] + dx * 0, 6.5, direkler[i][1] + dx), b = new THREE.Vector3(direkler[i + 1][0], 6.5, direkler[i + 1][1] + dx);
      const m = a.clone().lerp(b, 0.5); m.y -= 0.8;
      Y.ekle(M.demir, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, 0.015, 4));
    }

    // ---------- kısa yol: cadde → yükseltilmiş geçit → A ----------
    k(6, 0, -11, 12, 1.2, -8, 'tas'); Y.kutu(M.tas, 6, 0, -11, 12, 1.2, -8, 0.5);
    Y.kutu(M.tasKoyu, 6, 1.14, -11, 12, 1.22, -8);
    duvar(6, -11.35, 10, -11, 2.2, M.tas);
    merdiven(6.5, -8, 9, -6, 'z-', 1.2);
    duvar(9, -8.35, 18, -8, 0.8, M.siva, 1.2);
    // A merdivenine iki taraftan korkuluk
    // ---------- A meydanı (yükseltilmiş) ----------
    k(12, 0, -18, 26, 1.2, -8, 'tas'); Y.kutu(M.tas, 12, 0, -18, 26, 1.2, -8, 0.5);
    Y.kutu(M.yol, 12, 1.2, -18, 26, 1.212, -8.35, 0.35);
    merdiven(10, -18, 12, -11, 'x+', 1.2);
    merdiven(18, -8, 20.5, -6.5, 'z-', 1.2);
    duvar(20.5, -8.35, 26, -8, 0.8, M.siva, 1.2);
    // A: kasalar, araba, varil
    kasa(14.2, -15.6, 1.4, 1.2); kasa(14.2, -15.6, 1.2, 2.6); kasa(15.6, -15.4, 1.2, 1.2);
    kasa(20.6, -12.2, 1.4, 1.2, 'metal'); kasa(22.0, -12.0, 1.2, 1.2);
    kasa(23.8, -17.0, 1.2, 1.2); kasa(23.8, -15.8, 1.2, 1.2);
    varil(18.6, -17.2, 1.2); varil(19.3, -17.3, 1.2);
    testi(13.2, -9.2, 1.1, 1.2); testi(12.8, -9.6, 0.9, 1.2);
    yazi('A', 19, 3.6, -17.98, 0, 1.8);
    palmiye(Y, 25, -9.2, 6.2, 31); k(24.8, 1.2, -9.4, 25.2, 6, -9.0, 'ahsap');

    // ---------- orta cadde: kemer köprü, kapılar ----------
    // büyük kemer (x -3..-1): üstü dolu ev köprüsü
    kemer(-2, 0, 8, 7.4, 2, 6.8, 1.9, true, M.tas);
    Y.kutu(M.tasKoyu, -3.1, 7.3, -4, -0.9, 7.5, 4);
    for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) Y.kutu(M.pencere, -3.03, 5.6, z - 0.25, -2.97, 6.5, z + 0.25);
    Y.kutu(M.fener, -2.15, 4.95, -0.15, -1.85, 5.25, 0.15);
    // orta kapılar: x 9..9.6 duvar (kuzeyde kısa yola, güneyde B duvarına kadar), açıklık z -1.3..1.3
    k(9, 0, -8, 9.6, 4.4, -1.3, 'duvar'); k(9, 0, 1.3, 9.6, 4.4, 8, 'duvar'); k(9, 3.3, -1.3, 9.6, 4.4, 1.3, 'duvar', { navYok: true });
    Y.kutu(M.tas, 9, 0, -8, 9.6, 4.4, -1.3, 0.5); Y.kutu(M.tas, 9, 0, 1.3, 9.6, 4.4, 8, 0.5); Y.kutu(M.tas, 9, 3.3, -1.3, 9.6, 4.4, 1.3, 0.5);
    Y.kutu(M.tasKoyu, 8.9, 4.3, -8, 9.7, 4.5, 8);
    Y.kutu(M.ahsapKoyu, 8.95, 3.15, -1.45, 9.65, 3.35, 1.45);
    for (const [z0, z1] of [[1.3, 1.42], [-1.42, -1.3]]) {
      k(9.6, 0, z0, 10.9, 3.05, z1, 'ahsap');
      Y.kutu(M.kapiYesil, 9.6, 0.02, z0, 10.9, 3.05, z1, 0.8);
      for (const yy of [0.5, 1.5, 2.5]) Y.kutu(M.demir, 9.65, yy, z0 - 0.01, 10.85, yy + 0.07, z1 + 0.01);
    }
    // cadde siperleri
    kasa(-13.2, 1.4, 1.3); kasa(-13.1, 0.2, 1.1);
    araba(3.8, -2.2, 1.45);
    varil(-6.8, 3.3); varil(-6.1, 3.4); testi(-5.4, 3.5, 1.1);
    kasa(6.2, 1.8, 1.2); kasa(7.4, 2.4, 1.0);
    duvar(-10.5, -1.2, -10.1, 1.2, 1.1, M.tas);
    tente(-17.6, -14.6, -3.9, -2.6, 3.1, 2.5, M.kumas1);
    tente(0.2, 3.8, 3.9, 2.4, 3.2, 2.6, M.kumas2);

    // ---------- güney blok ve kapalı çarşı tüneli ----------
    // dolu parçalar
    bina(-18, 4, -12.4, 6.2, 5.6, { yuz: 'nw', kapi: false });
    bina(-10, 4, 7, 6.2, 5.6, { yuz: 'n' });
    bina(-4, 6.2, 7, 11, 5.6, { yuz: 'se' });
    bina(-18, 9, -6.4, 11, 5.6, { yuz: 'sw', kapi: false });
    // tünel tavanı ve üstündeki kütle
    const tunel = [[-18, 6.2, -4, 9], [-6.4, 9, -4, 11], [-12.4, 4, -10, 6.2]];
    for (const [a, b, c, d] of tunel) {
      k(a, 2.8, b, c, 5.6, d, 'duvar', { navYok: true });
      Y.kutu(M.tasKoyu, a, 2.8, b, c, 2.95, d, 0.5);
      Y.kutu(M.siva, a, 2.95, b, c, 5.6, d, 0.5);
    }
    // tünel içi: koyu taş duvar kaplaması, kirişler, fenerler
    Y.kutu(M.tasKoyu, -18, 0, 6.18, -4, 2.8, 6.22, 0.5); Y.kutu(M.tasKoyu, -18, 0, 8.98, -6.4, 2.8, 9.02, 0.5);
    Y.kutu(M.tasKoyu, -4.02, 0, 6.2, -3.98, 2.8, 11, 0.5);
    for (let x = -17; x < -4; x += 2.2) Y.kutu(M.ahsapKoyu, x, 2.6, 6.2, x + 0.22, 2.8, 9);
    for (const [x, z] of [[-15.5, 6.3], [-9.5, 8.9], [-5.2, 10.6]]) Y.kutu(M.fener, x - 0.15, 2.0, z - 0.08, x + 0.15, 2.35, z + 0.08);
    kemer(-18, 7.6, 2.8, 5.6, 0.5, 2.4, 1.6, true, M.tas);
    Y.kutu(M.yol, -18, 0, 6.2, -4, 0.012, 9, 0.35); Y.kutu(M.yol, -6.4, 0, 9, -4, 0.012, 11, 0.35); Y.kutu(M.yol, -12.4, 0, 4, -10, 0.012, 6.2, 0.35);
    kasa(-8.6, 6.35, 1.0); varil(-15.9, 8.55);

    // ---------- güney yol (çarşı) ----------
    tente(-16, -11, 18, 16.2, 3.0, 2.4, M.kumas2);
    tente(-9.5, -5, 18, 16.2, 3.0, 2.4, M.kumas1);
    tente(-2, 3, 18, 16.2, 3.0, 2.4, M.kumas3);
    // tezgâhlar
    for (const [x0, x1] of [[-15.5, -12], [-9, -6], [-1.5, 2]]) {
      Y.kutu(M.ahsap, x0, 0.85, 16.6, x1, 0.95, 17.7); Y.kutu(M.ahsapKoyu, x0 + 0.05, 0, 16.65, x1 - 0.05, 0.85, 17.65);
      k(x0, 0, 16.6, x1, 0.95, 17.7, 'ahsap');
      for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.45) { if (r() < 0.5) testi(x, 17.1, 0.6 + r() * 0.3, 0.95); else Y.kure(r() < 0.5 ? Y.renk('#e07b2c') : M.yesil, x, 1.08, 17.1, 0.13, [1, 0.9, 1], 8); }
    }
    kasa(5.4, 16.6, 1.2); kasa(6.7, 16.9, 0.9); varil(-17.2, 12.1); varil(4.2, 11.6);
    araba(-10.5, 12.9, -1.5);
    kum(8.5, 11.4, 1.0, 0.5);

    // ---------- B avlusu ----------
    // batı duvarı (kırık), açıklık z 12.4..15.6
    duvar(10, 8, 10.6, 12.4, 3.4, M.tas); duvar(10, 15.6, 10.6, 18, 3.4, M.tas);
    kaya(Y, M.tasKoyu, 11.2, 0, 12.0, 0.6, 0.35, 0.5, 71, 1); kaya(Y, M.tasKoyu, 11.4, 0, 16.2, 0.5, 0.3, 0.4, 72, 2);
    // kuzey duvarı, kapı x 17..19.4
    duvar(10, 8, 17, 8.6, 3.6, M.siva); duvar(19.4, 8, 26, 8.6, 3.6, M.siva);
    k(17, 3.0, 8, 19.4, 3.6, 8.6, 'duvar', { navYok: true }); Y.kutu(M.siva, 17, 3.0, 8, 19.4, 3.6, 8.6, 0.5);
    Y.kutu(M.ahsapKoyu, 16.85, 2.9, 7.95, 19.55, 3.05, 8.65);
    yazi('B', 22.5, 2.4, 8.62, 0, 1.5);
    yazi('B', 13.2, 2.4, 17.98, Math.PI, 1.8);
    // B platformu ve kasalar
    k(18, 0, 13, 23.5, 0.9, 17.5, 'tas'); Y.kutu(M.tas, 18, 0, 13, 23.5, 0.9, 17.5, 0.5); Y.kutu(M.tasKoyu, 18, 0.84, 13, 23.5, 0.92, 17.5);
    merdiven(17, 13.6, 18, 16.6, 'x+', 0.9);
    kasa(20.2, 15.2, 1.4, 0.9); kasa(21.6, 15.5, 1.2, 0.9); kasa(20.4, 15.4, 1.0, 2.3);
    kasa(14.6, 10.4, 1.2); kasa(15.8, 10.6, 1.0, 0, 'metal'); kasa(14.8, 10.6, 0.9, 1.2);
    varil(24.6, 10.0); varil(24.9, 10.8); testi(23.8, 9.6, 1.2);
    araba(13.4, 14.8, 0.2);
    // pergola (gölgelik)
    for (const [x, z] of [[19.9, 9.5], [24.6, 9.5]]) { Y.silindir(M.ahsapKoyu, x, 1.5, z, 0.09, 0.09, 3, 7); k(x - 0.12, 0, z - 0.12, x + 0.12, 3, z + 0.12, 'ahsap'); }
    for (let x = 19.7; x <= 24.8; x += 0.6) Y.kutu(M.ahsap, x, 3.0, 8.6, x + 0.1, 3.1, 10.0);
    Y.kutu(M.ahsapKoyu, 19.7, 2.9, 9.42, 24.8, 3.0, 9.58);
    palmiye(Y, 12, 9.6, 5.6, 77); k(11.8, 0, 9.4, 12.2, 5.4, 9.8, 'ahsap');

    // ---------- meydan (Mavi doğuş) ----------
    kuyu(19.5, 0.2);
    palmiye(Y, 13.2, -6.2, 6.4, 13); k(13, 0, -6.4, 13.4, 6, -6.0, 'ahsap');
    palmiye(Y, 24.8, 6.6, 5.8, 17); k(24.6, 0, 6.4, 25.0, 5.6, 6.8, 'ahsap');
    kasa(12.2, 4.6, 1.2); kasa(12.4, 5.8, 1.0); varil(15.2, -5.6); varil(15.9, -5.9);
    tente(22.4, 25.8, -7.6, -5.8, 3.0, 2.4, M.kumas1);
    // meydan kenarında oturma sekisi
    k(25.2, 0, -3, 26, 0.5, 3, 'tas'); Y.kutu(M.tas, 25.2, 0, -3, 26, 0.5, 3, 0.5);

    // ---------- batı avlusu (Kırmızı doğuş) ----------
    kuyu(-22.2, -2.2);
    palmiye(Y, -24.6, -16.2, 6.8, 41); k(-24.8, 0, -16.4, -24.4, 6.4, -16.0, 'ahsap');
    palmiye(Y, -20.4, 16.4, 6.0, 43); k(-20.6, 0, 16.2, -20.2, 5.8, 16.6, 'ahsap');
    palmiye(Y, -25.0, 4.6, 5.4, 47); k(-25.2, 0, 4.4, -24.8, 5.2, 4.8, 'ahsap');
    kasa(-25.6, -11.4, 1.2); kasa(-25.6, -10.2, 1.2); kasa(-25.4, -11.2, 1.0, 1.2);
    varil(-19, 12.4); varil(-19.6, 12.9); testi(-25.4, 10.0, 1.2); testi(-25.1, 10.6, 0.9);
    araba(-22.0, 9.0, 0.4);
    tente(-26, -22.6, -6.6, -4.8, 3.0, 2.4, M.kumas2);
    kum(-25.2, -19, 2.4, 1.0, 0.5); kum(-25.6, 18.6, 2.2, 1.0, 0.45); kum(25.4, -19.2, 2.0, 1.0, 0.4); kum(25.4, 19.2, 2.0, 0.9, 0.4);
    // çamaşır ipleri
    for (const [ax, az, bx, bz, y] of [[-26, 12.6, -18, 12.0, 4.2], [-26, -9.2, -18, -9.6, 4.4]]) {
      const a = new THREE.Vector3(ax, y, az), b = new THREE.Vector3(bx, y, bz), m = a.clone().lerp(b, 0.5); m.y -= 0.5;
      const egri = new THREE.QuadraticBezierCurve3(a, m, b);
      Y.ekle(M.demir, new THREE.TubeGeometry(egri, 16, 0.012, 4));
      for (let i = 1; i < 6; i++) { const p = egri.getPoint(i / 6); Y.ekle([M.kumas1, M.kumas2, M.kumas3][i % 3], donustur(new THREE.PlaneGeometry(0.55, 0.75), { p: [p.x, p.y - 0.38, p.z], r: [0, Math.PI / 2 + 0.05, 0] })); }
    }

    Y.bitir(grup);
    grup.add(gokKubbe('#3f86cf', '#f1dbb0', GUNES));
    // tünel ışıkları (sıcak)
    const t1 = new THREE.PointLight('#ffb35a', 5, 9, 1.6); t1.position.set(-14, 2.2, 7.6); grup.add(t1);
    const t2 = new THREE.PointLight('#ffb35a', 4.5, 8, 1.6); t2.position.set(-6.5, 2.2, 8.6); grup.add(t2);
    const gecit = new THREE.PointLight('#ffc278', 3, 6, 1.6); gecit.position.set(-6.8, 2.6, -7.5); grup.add(gecit);

    // uçuşan kum zerreleri
    const N = 700, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 56; pos[i * 3 + 1] = r() * 5; pos[i * 3 + 2] = (r() - 0.5) * 42; }
    const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const zm = new THREE.PointsMaterial({ size: 0.04, color: '#f3dcae', transparent: true, opacity: 0.55, depthWrite: false });
    const zerre = new THREE.Points(zg, zm); zerre.frustumCulled = false; grup.add(zerre);

    return {
      kutular: K,
      sinir: { x0: -26, x1: 26, z0: -20, z1: 20 },
      merkez: [0, 0],
      dogma: [[-23, 0, -14.5], [-23.5, 0, 12.5], [-12, 0, -14.5], [5.5, 0, -14.5], [-15, 0, 1.8], [3.5, 0, 1.4], [18, 1.2, -13.6], [23.4, 1.2, -9.6], [22.5, 0, -3.5], [21, 0.9, 14.0], [15.2, 0, 17.0], [-10, 0, 14.8], [-14.6, 0, 7.6], [0.2, 0, 13.8]],
      takim: {
        k: [[-23.5, 0, -14], [-23.5, 0, -7.5], [-24.2, 0, 1.2], [-23.5, 0, 7.4], [-23.5, 0, 14.5], [-19.6, 0, -1.4]],
        m: [[23.5, 0, -4.8], [23.5, 0, 0], [23.5, 0, 4.8], [21.4, 0, -2.6], [21.4, 0, 2.8], [17, 0, -2.6]],
      },
      ortam: { tavanli: false, hemi: ['#d6e6f6', '#b48d5c', 0.72], gunes: { renk: '#fff1d8', guc: 2.6, yon: GUNES, alan: 32 }, sis: ['#ead7b0', 45, 150], arka: '#e2cfa8', maruz: 0.82, cevre: 0.45 },
      guncelle(dt, zaman) {
        const p = zg.attributes.position.array;
        for (let i = 0; i < N; i++) {
          p[i * 3] += (1.6 + Math.sin(i + zaman * 0.7) * 0.6) * dt;
          p[i * 3 + 1] += Math.sin(zaman * 1.3 + i * 0.7) * 0.25 * dt;
          if (p[i * 3] > 28) p[i * 3] -= 56;
        }
        zg.attributes.position.needsUpdate = true;
        t1.intensity = 4.6 + Math.sin(zaman * 11) * 0.4; t2.intensity = 4.2 + Math.sin(zaman * 9 + 1) * 0.4;
      },
    };
  },
};
