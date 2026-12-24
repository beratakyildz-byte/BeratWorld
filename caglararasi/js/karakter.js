// Çağlar Arası · Low poly asker karakter (ayak hizasında pivot, yüzü -Z)
import * as THREE from 'three';
import { silahModeli } from './silahModel.js';
import { SILAH } from './silahlar.js';
import { karakterVar, karakterOrnegi, ikKol, KARAKTERLER } from './karakterModel.js';

const std = (renk, o = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: o.p ?? 0.6, metalness: o.m ?? 0.1, flatShading: true, ...(o.isik ? { emissive: renk, emissiveIntensity: o.isik } : {}) });

function isimEtiketi(ad, renk) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  g.font = '700 34px Oswald, system-ui, sans-serif';
  const w = Math.min(240, g.measureText(ad).width + 30), x = (256 - w) / 2;
  g.fillStyle = 'rgba(10,14,20,0.62)'; g.beginPath(); g.roundRect(x, 8, w, 46, 12); g.fill();
  g.fillStyle = renk; g.fillRect(x + 8, 22, 6, 18);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ad, 133, 32, 210);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(1.25, 0.31, 1); s.renderOrder = 5;
  return s;
}

let parlamaDoku = null;
function parlama() {
  if (!parlamaDoku) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.2, 'rgba(200,230,255,0.8)'); rg.addColorStop(1, 'rgba(120,180,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 30, 64, 4); g.fillRect(30, 0, 4, 64);
    parlamaDoku = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlamaDoku, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(0.9); s.visible = false;
  return s;
}

const kutu = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };

// tutuş pozları: [sağ omuz x,y,z], [sağ dirsek x], [sol omuz x,y,z], [sol dirsek x], silahın gövdeye göre dönüşü
const POZ = {
  tufek: { so: [-1.3, 0.12, 0.1], sd: -0.95, lo: [-1.25, -0.75, -0.2], ld: -0.55, sil: [0, 0, 0] },
  arbalet: { so: [-1.3, 0.12, 0.1], sd: -0.95, lo: [-1.25, -0.75, -0.2], ld: -0.55, sil: [0, 0, 0] },
  tabanca: { so: [-1.5, 0.25, 0], sd: -0.15, lo: [-1.45, -0.55, 0], ld: -0.2, sil: [0, 0, 0] },
  yay: { so: [-1.35, 0.45, 0.25], sd: -1.9, lo: [-1.55, -0.05, 0], ld: 0, sil: [0, 0, 0], solEl: true },
  kilic: { so: [-0.7, 0.2, 0.2], sd: -1.1, lo: [-0.3, -0.2, -0.2], ld: -0.5, sil: [0.95, 0, 0] },
  bicak: { so: [-0.9, 0.15, 0.15], sd: -1.0, lo: [-0.5, -0.3, -0.2], ld: -0.8, sil: [0.3, 0, 0] },
  balta: { so: [-0.6, 0.2, 0.2], sd: -1.2, lo: [-0.3, -0.2, -0.2], ld: -0.5, sil: [1.2, 0, 0] },
  mizrak: { so: [-2.7, 0.2, 0.25], sd: -0.5, lo: [-1.1, -0.4, 0], ld: -0.3, sil: [0.08, 0, 0] },
  yumruk: { so: [-1.0, 0.25, 0.15], sd: -2.0, lo: [-1.0, -0.25, -0.15], ld: -2.0, sil: [0, 0, 0] },
};

export function karakterYap(ad, renk, kr) {
  if (kr && karakterVar(kr)) return hazirKarakter(ad, renk, kr);
  return yordamsalKarakter(ad, renk);
}

function yordamsalKarakter(ad, renk) {
  const kok = new THREE.Group();
  const takim = std(renk), takimKoyu = std(new THREE.Color(renk).multiplyScalar(0.6));
  const elbise = std('#3b4351', { p: 0.85 }), elbiseKoyu = std('#2a303a', { p: 0.9 });
  const bot = std('#1e2126', { p: 0.8 }), vizorM = std('#121a24', { p: 0.12, m: 0.7 });
  const isikM = std('#5ff0ff', { isik: 1.4 }), eldiven = std('#2b2f36', { p: 0.9 });

  const kalca = new THREE.Group(); kalca.position.y = 0.95; kok.add(kalca);
  kalca.add(kutu(0.42, 0.16, 0.25, elbiseKoyu, 0, -0.02, 0));
  kalca.add(kutu(0.44, 0.05, 0.27, takimKoyu, 0, 0.05, 0));
  const ust = new THREE.Group(); ust.position.y = 0.04; kalca.add(ust);
  ust.add(kutu(0.44, 0.48, 0.24, elbise, 0, 0.27, 0));
  ust.add(kutu(0.4, 0.3, 0.06, takim, 0, 0.34, -0.14));
  ust.add(kutu(0.34, 0.06, 0.05, takimKoyu, 0, 0.18, -0.15));
  ust.add(kutu(0.3, 0.36, 0.14, elbiseKoyu, 0, 0.3, 0.18));
  ust.add(kutu(0.06, 0.06, 0.02, isikM, 0.1, 0.42, 0.255));
  // kafa
  const kafa = new THREE.Group(); kafa.position.y = 0.6; ust.add(kafa);
  kafa.add(kutu(0.12, 0.08, 0.12, elbiseKoyu, 0, -0.06, 0));
  const kask = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), takim); kask.scale.set(1, 0.95, 1.05); kask.position.y = 0.11; kafa.add(kask);
  kafa.add(kutu(0.36, 0.03, 0.36, takimKoyu, 0, 0.04, 0));
  const vizor = kutu(0.26, 0.08, 0.06, vizorM, 0, 0.1, -0.15); kafa.add(vizor);
  kafa.add(kutu(0.2, 0.012, 0.01, isikM, 0, 0.1, -0.182));
  kafa.add(kutu(0.02, 0.14, 0.02, elbiseKoyu, 0.12, 0.28, 0.05));
  const parilti = parlama(); parilti.position.set(0.05, 0.1, -0.32); kafa.add(parilti);
  // kollar
  const kolYap = (yon) => {
    const omuz = new THREE.Group(); omuz.position.set(0.29 * yon, 0.47, 0); ust.add(omuz);
    omuz.add(kutu(0.16, 0.1, 0.18, takim, 0, 0.03, 0));
    omuz.add(kutu(0.11, 0.28, 0.12, elbise, 0, -0.15, 0));
    const dirsek = new THREE.Group(); dirsek.position.y = -0.29; omuz.add(dirsek);
    dirsek.add(kutu(0.1, 0.26, 0.11, elbiseKoyu, 0, -0.13, 0));
    const el = new THREE.Group(); el.position.y = -0.28; dirsek.add(el);
    el.add(kutu(0.1, 0.09, 0.11, eldiven, 0, -0.03, 0));
    return { omuz, dirsek, el };
  };
  const sag = kolYap(1), sol = kolYap(-1);
  // bacaklar
  const bacakYap = (yon) => {
    const kalcaE = new THREE.Group(); kalcaE.position.set(0.12 * yon, -0.06, 0); kalca.add(kalcaE);
    kalcaE.add(kutu(0.15, 0.42, 0.17, elbise, 0, -0.21, 0));
    kalcaE.add(kutu(0.16, 0.12, 0.05, takimKoyu, 0, -0.14, -0.09));
    const diz = new THREE.Group(); diz.position.y = -0.42; kalcaE.add(diz);
    diz.add(kutu(0.13, 0.38, 0.15, elbiseKoyu, 0, -0.19, 0));
    diz.add(kutu(0.14, 0.12, 0.04, takim, 0, -0.04, -0.085));
    const ayak = kutu(0.15, 0.1, 0.27, bot, 0, -0.42, -0.04); diz.add(ayak);
    return { kalcaE, diz };
  };
  const bSag = bacakYap(1), bSol = bacakYap(-1);

  const etiket = isimEtiketi(ad, '#' + new THREE.Color(renk).getHexString());
  etiket.position.y = 2.12; kok.add(etiket);

  kok.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // silah
  let silah = null, silahId = null, poz = POZ.tufek;
  const silahKap = new THREE.Group(); sag.el.add(silahKap);
  const solKap = new THREE.Group(); sol.el.add(solKap);
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();

  function pozUygula(p, ek = {}) {
    sag.omuz.rotation.set(p.so[0] + (ek.so || 0), p.so[1], p.so[2] + (ek.soz || 0));
    sag.dirsek.rotation.set(p.sd + (ek.sd || 0), 0, 0);
    sol.omuz.rotation.set(p.lo[0] + (ek.lo || 0), p.lo[1], p.lo[2]);
    sol.dirsek.rotation.set(p.ld + (ek.ld || 0), 0, 0);
  }

  function silahAyarla(id) {
    if (id === silahId) return;
    silahId = id;
    if (silah) { (silah.grup.parent)?.remove(silah.grup); }
    const tanim = SILAH[id] || SILAH.yumruk;
    poz = POZ[tanim.tutus] || POZ.tufek;
    silah = silahModeli(id);
    silah.grup.traverse(o => { if (o.isMesh) o.castShadow = true; });
    // silahı gövdeye göre ileri baktır: elin dönüşünü tersle
    pozUygula(poz);
    kok.updateMatrixWorld(true);
    const kap = poz.solEl ? solKap : silahKap, el = poz.solEl ? sol.el : sag.el;
    el.getWorldQuaternion(_q); ust.getWorldQuaternion(_q2);
    const goreli = _q2.clone().invert().multiply(_q); // ust → el
    _e.set(poz.sil[0], poz.sil[1], poz.sil[2]);
    kap.quaternion.copy(goreli.invert()).multiply(new THREE.Quaternion().setFromEuler(_e));
    kap.position.set(0, -0.06, -0.02);
    kap.add(silah.grup);
    if (silah.parca?.kiris) silah.parca.kiris(0.4, true);
  }

  let faz = 0, egikK = 0, vurusT = 0, vurusTur = 0, geriT = 0, blokK = 0;
  kok.userData = {
    etiket, parilti, kafa,
    get namlu() { return silah?.namlu || sag.el; },
    silahAyarla,
    renkAyarla(r) { takim.color.set(r); takimKoyu.color.set(new THREE.Color(r).multiplyScalar(0.6)); },
    vurus(tur = 0) { vurusT = 0.32; vurusTur = tur; },
    ates() { geriT = 0.12; },
    guncelle(dt, { hiz = 0, egik = false, pitch = 0, yerde = true, blok = false, durbun = false, cekme = 0 }) {
      egikK += ((egik ? 1 : 0) - egikK) * Math.min(1, dt * 12);
      blokK += ((blok ? 1 : 0) - blokK) * Math.min(1, dt * 14);
      faz += dt * Math.min(hiz, 9) * 1.9;
      const a = Math.min(1, hiz / 4.5) * (yerde ? 1 : 0.2);
      // bacaklar
      const sal = Math.sin(faz) * 0.62 * a;
      bSag.kalcaE.rotation.x = sal - egikK * 1.25; bSol.kalcaE.rotation.x = -sal - egikK * 1.25;
      bSag.diz.rotation.x = Math.max(0, -Math.sin(faz + 0.6)) * 0.9 * a + egikK * 1.9;
      bSol.diz.rotation.x = Math.max(0, Math.sin(faz + 0.6)) * 0.9 * a + egikK * 1.9;
      if (!yerde) { bSag.kalcaE.rotation.x = -0.5; bSag.diz.rotation.x = 0.9; bSol.kalcaE.rotation.x = 0.2; bSol.diz.rotation.x = 0.4; }
      kalca.position.y = 0.95 - egikK * 0.36 + Math.abs(Math.cos(faz)) * 0.035 * a;
      kalca.rotation.x = egikK * 0.15;
      ust.rotation.x = -pitch * 0.55 - egikK * 0.05 + a * 0.06;
      ust.rotation.y = Math.sin(faz) * 0.06 * a;
      kafa.rotation.x = -pitch * 0.45;
      // kollar: poz + nişan eğimi + vuruş
      let ek = { so: -pitch * 0.4, lo: -pitch * 0.4 };
      if (vurusT > 0) {
        vurusT -= dt;
        const k = 1 - vurusT / 0.32, s = Math.sin(k * Math.PI);
        if (vurusTur === 1) { ek.so += -1.1 * s; ek.sd = 0.6 * s; ek.soz = -0.9 * s; } // savurma
        else if (vurusTur === 2) { ek.so += -1.6 * s + 0.6 * k; ek.sd = 0.9 * s; } // yukarıdan
        else { ek.so += -0.5 * s; ek.sd = 1.6 * s; } // dürtme / yumruk
      }
      if (blokK > 0.01) { ek.so += -0.6 * blokK; ek.soz = -0.9 * blokK; }
      if (geriT > 0) { geriT -= dt; ek.so += geriT * 1.2; }
      pozUygula(poz, ek);
      if (silah?.parca?.kiris && SILAH[silahId]?.tutus === 'yay') silah.parca.kiris(0.2 + cekme * 0.8, true);
      parilti.visible = durbun;
      if (durbun) parilti.material.opacity = 0.6 + Math.random() * 0.4;
      etiket.position.y = 2.12 - egikK * 0.5;
    },
  };
  silahAyarla('tabanca');
  return kok;
}

// ---------- hazır (dokulu) karakter: otomatik iskelet + kodla hareket ----------
// silahın göğse göre yeri ve dönüşü (göğüs kemiği nişan eğimiyle döner)
const TUT = {
  tufek: { p: [0.115, 0.13, -0.34], r: [0, 0, 0] },
  arbalet: { p: [0.115, 0.12, -0.36], r: [0, 0, 0] },
  tabanca: { p: [0.06, 0.15, -0.5], r: [0, 0, 0] },
  yay: { p: [-0.07, 0.17, -0.56], r: [0, 0, -0.22] },
  kilic: { p: [0.24, -0.16, -0.3], r: [0.95, 0, 0] },
  bicak: { p: [0.21, -0.08, -0.36], r: [0.35, 0, 0] },
  balta: { p: [0.24, -0.12, -0.28], r: [1.2, 0, 0] },
  mizrak: { p: [0.26, 0.28, 0.02], r: [0.08, 0, 0] },
  yumruk: { p: [0.14, 0.04, -0.3], r: [0, 0, 0] },
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _k = new THREE.Vector3();

let _halkaGeo = null;
function halkaGeo() {
  if (_halkaGeo) return _halkaGeo;
  // içten dışa yumuşayan halka (köşe renkleriyle)
  const g = new THREE.RingGeometry(0.36, 0.52, 48, 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); const t = 1 - Math.abs((r - 0.44) / 0.08); const v = Math.max(0, t) ** 1.5; c.set([v, v, v], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.userData.paylasimli = true;
  return (_halkaGeo = g);
}

function hazirKarakter(ad, renk, kr) {
  const O = karakterOrnegi(kr);
  const { kok, govde, kemikler: B, L, dinlenme } = O;
  // takım / oyuncu rengi: ayak altında ışıklı halka
  const halkaM = new THREE.MeshBasicMaterial({ color: renk, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
  const halka = new THREE.Mesh(halkaGeo(), halkaM); halka.rotation.x = -Math.PI / 2; halka.position.y = 0.025; halka.renderOrder = 2;
  kok.add(halka);
  const seritM = halkaM;
  const etiket = isimEtiketi(ad, '#' + new THREE.Color(renk).getHexString());
  etiket.position.y = 2.12; kok.add(etiket);
  const parilti = parlama(); parilti.position.set(0.05, 0.08, -0.3); B.kafa.add(parilti);

  // silah göğüs kemiğine bağlı bir kapta
  const silahKap = new THREE.Group(); B.gogus.add(silahKap);
  let silah = null, silahId = null, tanim = SILAH.yumruk, tut = TUT.yumruk;
  function silahAyarla(id) {
    if (id === silahId) return;
    silahId = id;
    if (silah) silahKap.remove(silah.grup);
    tanim = SILAH[id] || SILAH.yumruk;
    tut = TUT[tanim.tutus] || TUT.tufek;
    silah = silahModeli(id);
    silah.grup.traverse(o => { if (o.isMesh) o.castShadow = true; });
    silahKap.add(silah.grup);
    if (silah.parca?.kiris) silah.parca.kiris(0.3, true);
  }

  const kutupSag = new THREE.Vector3(), kutupSol = new THREE.Vector3();
  let faz = 0, egikK = 0, vurusT = 0, vurusTur = 0, geriT = 0, blokK = 0, havaK = 0;
  const yakinMi = () => tanim.tur === 'yakin';

  kok.userData = {
    etiket, parilti, kafa: B.kafa, palet: O.palet, halka,
    get namlu() { return silah?.namlu || B.sagEl; },
    silahAyarla,
    renkAyarla(r) { seritM.color.set(r); },
    vurus(tur = 0) { vurusT = 0.32; vurusTur = tur; },
    ates() { geriT = 0.12; },
    guncelle(dt, { hiz = 0, egik = false, pitch = 0, yerde = true, blok = false, durbun = false, cekme = 0 }) {
      egikK += ((egik ? 1 : 0) - egikK) * Math.min(1, dt * 12);
      blokK += ((blok ? 1 : 0) - blokK) * Math.min(1, dt * 14);
      havaK += ((yerde ? 0 : 1) - havaK) * Math.min(1, dt * 10);
      faz += dt * Math.min(hiz, 9) * 1.75;
      const a = Math.min(1, hiz / 4.5) * (1 - havaK);
      for (const ad in B) { B[ad].quaternion.identity(); B[ad].position.copy(dinlenme[ad]); }
      // bacaklar
      const sal = Math.sin(faz) * 0.55 * a;
      const dizS = Math.max(0, -Math.sin(faz + 0.7)) * 1.0 * a, dizL = Math.max(0, Math.sin(faz + 0.7)) * 1.0 * a;
      B.sagUyluk.rotation.x = sal + egikK * 1.05 + havaK * 0.55;
      B.solUyluk.rotation.x = -sal + egikK * 1.05 + havaK * 0.15;
      B.sagBaldir.rotation.x = -(dizS + egikK * 1.75 + havaK * 0.9);
      B.solBaldir.rotation.x = -(dizL + egikK * 1.75 + havaK * 0.35);
      B.sagAyak.rotation.x = egikK * 0.6 - dizS * 0.25; B.solAyak.rotation.x = egikK * 0.6 - dizL * 0.25;
      // kalça inişi ve yaylanma
      B.kalca.position.y = dinlenme.kalca.y - egikK * 0.42 + Math.abs(Math.cos(faz)) * 0.03 * a - havaK * 0.05;
      B.kalca.rotation.y = Math.sin(faz) * 0.08 * a;
      // gövde: nişan eğimi omurgaya dağılır
      const p = Math.max(-1.2, Math.min(1.2, pitch));
      B.bel.rotation.x = p * 0.3 - egikK * 0.12 + a * 0.05;
      B.bel.rotation.y = -Math.sin(faz) * 0.08 * a;
      B.gogus.rotation.x = p * 0.35;
      B.boyun.rotation.x = p * 0.15; B.kafa.rotation.x = p * 0.2;
      // silah kabı
      silahKap.position.set(...tut.p); silahKap.rotation.set(...tut.r);
      silahKap.rotation.x += egikK * 0.08 + p * 0.2;
      if (geriT > 0) { geriT -= dt; silahKap.position.z += geriT * 0.6; silahKap.rotation.x += geriT * 0.8; }
      let sagHedefYerel = null;
      if (vurusT > 0) {
        vurusT -= dt;
        const k = 1 - vurusT / 0.32, s = Math.sin(k * Math.PI);
        if (tanim.tutus === 'yumruk') sagHedefYerel = [0.12, 0.08, -0.3 - 0.32 * s];
        else if (vurusTur === 1) { silahKap.rotation.z += -1.3 * s; silahKap.rotation.y += 0.9 * s; silahKap.position.x -= 0.25 * s; }
        else if (vurusTur === 2) { silahKap.rotation.x += 1.2 * s - 0.6 * k; silahKap.position.y += 0.15 * s; }
        else { silahKap.position.z -= 0.3 * s; }
      }
      if (blokK > 0.01) { silahKap.rotation.z += -1.1 * blokK; silahKap.position.x -= 0.18 * blokK; silahKap.position.y += 0.25 * blokK; }
      if (silah?.parca?.kiris && tanim.tutus === 'yay') silah.parca.kiris(0.2 + cekme * 0.8, true);
      kok.updateMatrixWorld(true);
      // kollar: eller silahın tutma noktalarına (IK)
      kutupSag.set(0.55, -0.7, 0.25); govde.localToWorld(kutupSag.add(B.kalca.position));
      kutupSol.set(-0.55, -0.7, 0.25); govde.localToWorld(kutupSol.add(B.kalca.position));
      const sg = silah?.grup;
      if (tanim.tutus === 'yumruk') {
        _a.set(...(sagHedefYerel || [0.13, 0.06, -0.3])); B.gogus.localToWorld(_a);
        _b.set(-0.12, 0.1, -0.27); B.gogus.localToWorld(_b);
      } else {
        const sagNokta = yakinMi() || tanim.tutus === 'mizrak' ? [0, 0, 0.03] : tanim.tutus === 'yay' ? null : [0, -0.045, 0.02];
        if (tanim.tutus === 'yay') {
          // sol el yayın sapında, sağ el kirişte
          _b.set(0, -0.01, -0.02); sg.localToWorld(_b);
          _a.set(0, 0, 0.06 + cekme * 0.5); sg.localToWorld(_a);
        } else {
          _a.set(...sagNokta); sg.localToWorld(_a);
          const solN = silah.elSol || (tanim.tutus === 'tabanca' ? [-0.03, -0.05, 0.01] : null);
          if (solN) { _b.set(...solN); sg.localToWorld(_b); }
          else { _b.set(-0.24, -0.42, -0.02); B.gogus.localToWorld(_b); }
        }
      }
      ikKol(B.sagKol, B.sagDirsek, B.sagEl, L.sagUst, L.sagAlt, _a, kutupSag);
      ikKol(B.solKol, B.solDirsek, B.solEl, L.solUst, L.solAlt, _b, kutupSol);
      parilti.visible = durbun;
      if (durbun) parilti.material.opacity = 0.6 + Math.random() * 0.4;
      etiket.position.y = 2.12 - egikK * 0.5;
    },
  };
  silahAyarla('tabanca');
  return kok;
}
export { KARAKTERLER };
