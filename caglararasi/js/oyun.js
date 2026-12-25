// Çağlar Arası · Oyun çekirdeği: çizim, harita yükleme, oyuncular, ağ mesajları, kamera, HUD, akış
import * as THREE from 'three';
import { dokulariTemizle } from './insa.js';
import * as D from './dunya.js';
import { G, SABIT, ayar, ayarKaydet, simdi, r2, r3, kenet, aciFark, sayiMi, diziMi, ileriYon, normal, TAKIM, RENKLER, BOT_SINIR, HAFIF } from './durum.js';
import { SILAH, SILAHLAR, silahNo, acikSilahlar } from './silahlar.js';
import { Efektler } from './efekt.js';
import { Ses } from './ses.js';
import { Ag, HATA, temizAd } from './ag.js';
import { Arayuz } from './arayuz.js';
import { Mermiler } from './mermi.js';
import { ElSilah } from './elSilah.js';
import { karakterYap } from './karakter.js';
import { SonIslem } from './sonIslem.js';
import { KARAKTER, KARAKTERLER, karakterPaleti, portreleriUret, karakterVar } from './karakterModel.js';
import { simgeleriUret, simge } from './silahModel.js';
import { dokunAcikMi } from './dokunmatik.js';
import { S, silahBagla, silahGuncelle, donanimKur, slotSec, slotKaydir, mermiAl, dagilma, hudBilgi, elDurumu } from './silahSistemi.js';
import * as K from './kural.js';
import { modBilgi, takimBilgi, modDurum, donukMu, korMu, modHiz, silahsizMi } from './modlar/index.js';
import { NesneAlani, nesneModeli, nesneGovde, NESNE_TIPLERI, tipBoyut } from './modlar/nesneler.js';
import { SILAH_SIRASI, SON_SEVIYE } from './modlar/silahYarisi.js';
import kutuHarita from './haritalar/kutu.js';
import otoparkHarita from './haritalar/otopark.js';
import buzHarita from './haritalar/buz.js';
import havuzHarita from './haritalar/havuz.js';
import mutfakHarita from './haritalar/mutfak.js';
import labHarita from './haritalar/lab.js';
import kasabaHarita from './haritalar/kasaba.js';
import depoHarita from './haritalar/depo.js';

export const HARITALAR = { otopark: otoparkHarita, buz: buzHarita, havuz: havuzHarita, mutfak: mutfakHarita, lab: labHarita, kasaba: kasabaHarita, depo: depoHarita, kutu: kutuHarita };
G.haritaListesi = Object.keys(HARITALAR);

// ---------- çizim kurulumu ----------
const tuval = document.getElementById('sahne');
// Çok düşük kalitede kenar yumuşatma kapalı (bu ayar ancak sayfa açılırken seçilebiliyor)
// 3B çizim açılamazsa (eski ekran kartı / sürücü, WebGL 2 yok) açık bir mesaj göster
function webglYok(e) {
  const y = document.getElementById('yukleniyor');
  if (y) y.innerHTML = `<div style="max-width:520px;margin:auto;padding:24px;text-align:center;color:#eef3f8;font:16px/1.5 system-ui,sans-serif">
    <h2 style="margin:0 0 10px;font:700 22px system-ui">Bu bilgisayarda 3B çizim açılamadı</h2>
    <p>Tarayıcın ya da ekran kartı sürücün WebGL 2'yi desteklemiyor veya kapalı. Şunları dene:</p>
    <p style="text-align:left">• Chrome ya da Edge'in güncel sürümünü kullan.<br>• Tarayıcı ayarlarında "Kullanılabilir olduğunda donanım hızlandırmayı kullan"ı aç.<br>• Ekran kartı sürücünü güncelle.</p>
    <p style="opacity:.6;font-size:13px">${String(e?.message || e).replace(/[<>&]/g, '')}</p></div>`;
  throw e;
}
let renderer, baglamKayip = false;
// ekran kartı sürücüsü sıfırlanırsa (eski ekran kartlarında olur) tarayıcı çizimi geri getirsin; oyun beklesin
tuval.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); baglamKayip = true;
  try { G.ui?.ipucu('Ekran kartı sıfırlandı, görüntü geri getiriliyor…', 6); } catch { }
}, false);
tuval.addEventListener('webglcontextrestored', () => { baglamKayip = false; try { kaliteUygula(); G.ui?.ipucu('Görüntü geri geldi', 2); } catch { } }, false);
try {
  renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: ayar.kalite !== 'cokdusuk', powerPreference: HAFIF ? 'default' : 'high-performance', stencil: false });
} catch (e) { webglYok(e); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;
const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(60, 1, 0.05, 320); kamera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight(0xe4f0ff, 0x5b5f66, 1.1); sahne.add(hemi);
const gunes = new THREE.DirectionalLight(0xfff0db, 2.4); gunes.castShadow = true; sahne.add(gunes, gunes.target);
const el = new ElSilah();
const sonIslem = new SonIslem(renderer, sahne, kamera, el.sahne, el.kamera);
let ortamDoku = null;
// metal ve parlak yüzeyler için ortam haritası
(function ortamHaritasi() {
  if (HAFIF) return; // hafif sürümde yansıma haritası hiç kurulmaz
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 ust = vec3(0.85, 0.9, 1.0) * 1.3, ufuk = vec3(0.55, 0.57, 0.6), alt = vec3(0.12, 0.12, 0.13); vec3 c = h > 0.0 ? mix(ufuk, ust, pow(h, 0.6)) : mix(ufuk, alt, pow(-h, 0.5)); gl_FragColor = vec4(c, 1.0); }',
  })));
  for (const [x, y, z] of [[0, 6, -5], [5, 4, 3], [-6, 5, 1]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3.2), side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p);
  }
  const t = pm.fromScene(s, 0.03).texture;
  ortamDoku = t;
  sahne.environment = t; sahne.environmentIntensity = 0.4;
  el.sahne.environment = t; el.sahne.environmentIntensity = 0.85;
  pm.dispose();
})();
Object.assign(G, { sahne, kamera, renderer, el, ui: new Arayuz(), ses: new Ses(), efekt: new Efektler(sahne, kamera), mermiler: new Mermiler(sahne), nesneAlani: new NesneAlani(sahne) });
const { ui, ses, efekt } = G;

// ---------- kalite ----------
// Çok düşük ("düşüğün de düşüğü"): ekran çözünürlüğün %45–85'i arasında kendiliğinden ayarlanan çizim,
// kenar yumuşatma/gölge/son işlem yok, ucuz (Lambert) malzemeler, nokta ışıkları ve yansıma haritası kapalı,
// daha kısa görüş mesafesi ve daha az efekt parçacığı.
let cozOlcek = HAFIF ? 0.55 : 0.65;
const cokDusuk = () => ayar.kalite === 'cokdusuk';
export function kaliteUygula() {
  const q = ayar.kalite, cok = q === 'cokdusuk';
  renderer.setPixelRatio(cok ? cozOlcek : Math.min(window.devicePixelRatio || 1, q === 'dusuk' ? 1 : q === 'yuksek' ? 2 : 1.5));
  renderer.shadowMap.enabled = q !== 'dusuk' && !cok;
  gunes.castShadow = q !== 'dusuk' && !cok;
  const b = q === 'yuksek' ? 4096 : 2048;
  if (gunes.shadow.mapSize.x !== b) { gunes.shadow.mapSize.set(b, b); gunes.shadow.map?.dispose(); gunes.shadow.map = null; }
  boyutla();
  sonIslem.kur(cok ? 'dusuk' : q);
  ucuzMod(cok);
}
// ucuz mod: malzemeleri Lambert'e çevir (özgün malzeme saklanır, geri dönülebilir), ışıkları ve yansımayı kapat
const _ucuzMalz = new Map();
function ucuzMalzeme(m) {
  let u = _ucuzMalz.get(m);
  if (!u) {
    u = new THREE.MeshLambertMaterial({
      color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity,
      transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, alphaTest: m.alphaTest,
      flatShading: m.flatShading, depthWrite: m.depthWrite, depthTest: m.depthTest, fog: m.fog, alphaMap: m.alphaMap, blending: m.blending,
      polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, toneMapped: m.toneMapped,
    });
    u.userData.kaynak = m;
    _ucuzMalz.set(m, u);
  }
  return u;
}
// özel gölgelendirici eklenmiş malzemeler (su, parlayan çekirdek vb.) olduğu gibi kalır
const _bosDerleme = THREE.Material.prototype.onBeforeCompile;
const cevrilir = (m) => m.isMeshStandardMaterial && m.onBeforeCompile === _bosDerleme && !m.userData.ucuzYok;
function malzemeTara(kok, ucuz) {
  kok.traverse(o => {
    if (o.isLight && !o.isAmbientLight && !o.isHemisphereLight && !o.isDirectionalLight) {
      if (ucuz) { if (o.visible) { o.visible = false; o.userData.ucuzKapali = true; } }
      else if (o.userData.ucuzKapali) { o.visible = true; o.userData.ucuzKapali = false; }
      return;
    }
    if (!o.isMesh || !o.material) return;
    if (ucuz) {
      if (Array.isArray(o.material)) { if (o.material.some(cevrilir)) { o.userData.ozgunMalz ??= o.material; o.material = o.material.map(m => cevrilir(m) ? ucuzMalzeme(m) : m); } }
      else if (cevrilir(o.material)) { o.userData.ozgunMalz ??= o.material; o.material = ucuzMalzeme(o.material); }
    } else if (o.userData.ozgunMalz) { o.material = o.userData.ozgunMalz; delete o.userData.ozgunMalz; }
  });
}
let ucuzAcik = false, ucuzTaraT = 0;
function ucuzMod(ac) {
  ucuzAcik = ac;
  sahne.environment = ac ? null : ortamDoku; el.sahne.environment = ac ? null : ortamDoku;
  malzemeTara(sahne, ac); malzemeTara(el.sahne, ac);
  efekt.az = ac ? 0.35 : 1;
  if (G.harita) gorusAyarla();
}
// ucuz modda sonradan sahneye girenler (karakterler, eşyalar, silah modeli) ve renk değişimleri
function ucuzBakim(dt) {
  if (!ucuzAcik || (ucuzTaraT -= dt) > 0) return;
  ucuzTaraT = 0.5;
  malzemeTara(sahne, true); malzemeTara(el.sahne, true);
  for (const [m, u] of _ucuzMalz) { u.color.copy(m.color); u.emissive.copy(m.emissive); u.emissiveIntensity = m.emissiveIntensity; u.opacity = m.opacity; u.visible = m.visible; if (u.map !== m.map) { u.map = m.map; u.needsUpdate = true; } }
}
// çok düşükte daha kısa görüş: sis yaklaşır, kamera uzağı keser (uzaktaki arka plan hiç çizilmez)
function gorusAyarla() {
  const o = G.harita?.ortam; if (!o) return;
  const cok = cokDusuk();
  const yakin = cok ? o.sis[1] * 0.6 : o.sis[1], uzak = cok ? Math.max(45, o.sis[2] * 0.65) : o.sis[2];
  if (sahne.fog) { sahne.fog.near = yakin; sahne.fog.far = uzak; }
  kamera.far = cok ? uzak + 5 : 320; kamera.updateProjectionMatrix();
  hemi.intensity = o.hemi[2] * (cok ? 1.3 : 1); // kapanan nokta ışıklarının yerine biraz daha genel ışık
}
// çözünürlüğü kare hızına göre ayarla (yalnız çok düşükte) ve düşük FPS'te bir kez kendiliğinden çok düşüğe geç
const fpsOlc = { t: 0, n: 0, dusukSure: 0, otoYapildi: false, sonAyar: 0 };
export let sonFps = 60;
function fpsBakim(dt) {
  fpsOlc.t += dt; fpsOlc.n++;
  if (fpsOlc.t < 1) return;
  const fps = fpsOlc.n / fpsOlc.t; sonFps = fps;
  fpsOlc.t = 0; fpsOlc.n = 0;
  if (G.durum !== 'mac' || document.hidden) { fpsOlc.dusukSure = 0; return; }
  if (cokDusuk()) {
    const eski = cozOlcek;
    if (fps < 48) cozOlcek = Math.max(0.45, cozOlcek - (fps < 32 ? 0.1 : 0.05));
    else if (fps > 58 && simdi() - fpsOlc.sonAyar > 4) cozOlcek = Math.min(0.85, cozOlcek + 0.05);
    if (cozOlcek !== eski) { fpsOlc.sonAyar = simdi(); renderer.setPixelRatio(cozOlcek); boyutla(); }
    return;
  }
  fpsOlc.dusukSure = fps < 30 ? fpsOlc.dusukSure + 1 : 0;
  if (fpsOlc.dusukSure >= 8 && !fpsOlc.otoYapildi) {
    fpsOlc.otoYapildi = true;
    ayar.kalite = 'cokdusuk'; ayarKaydet(); kaliteUygula();
    G.kaliteCiz?.();
    ui.ipucu('Oyun yavaş çalışıyordu: kalite "Çok düşük"e alındı (Ayarlar\'dan değiştirebilirsin)', 6);
  }
}

// ---------- harita ----------
let haritaGrup = null;
export function haritaYukle(id) {
  const H = HARITALAR[id] || HARITALAR.kutu;
  G.nesneAlani.temizle(); nesneleriSifirla();
  if (vitrin && id !== 'otopark') vitrinKaldir();
  if (haritaGrup) {
    sahne.remove(haritaGrup);
    haritaGrup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } if (o.userData.ozgunMalz) (Array.isArray(o.userData.ozgunMalz) ? o.userData.ozgunMalz : [o.userData.ozgunMalz]).forEach(m => { m.dispose(); _ucuzMalz.delete(m); }); });
    // hafif sürüm: önceki haritanın dokularını ekran kartı belleğinden at (harita değiştikçe birikmesin)
    if (HAFIF) dokulariTemizle();
  }
  haritaGrup = new THREE.Group(); sahne.add(haritaGrup);
  const tanim = H.kur(haritaGrup);
  tanim.id = H.id; tanim.ad = H.ad;
  const o = tanim.ortam;
  hemi.color.set(o.hemi[0]); hemi.groundColor.set(o.hemi[1]); hemi.intensity = o.hemi[2];
  gunes.color.set(o.gunes.renk); gunes.intensity = o.gunes.guc;
  gunes.position.set(...o.gunes.yon); gunes.target.position.set(0, 0, 0);
  const a = o.gunes.alan || 28;
  Object.assign(gunes.shadow.camera, { left: -a, right: a, top: a * 0.8, bottom: -a * 0.8, near: 1, far: 90 });
  gunes.shadow.camera.updateProjectionMatrix();
  gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.03;
  sahne.fog = new THREE.Fog(o.sis[0], o.sis[1], o.sis[2]);
  sahne.background = new THREE.Color(o.arka || o.sis[0]);
  renderer.toneMappingExposure = o.maruz ?? 1;
  sahne.environmentIntensity = o.cevre ?? 0.4;
  D.dunyaYukle(tanim);
  G.harita = tanim; G.haritaId = H.id;
  gorusAyarla();
  if (ucuzAcik) malzemeTara(sahne, true);
  efekt.hepsiniTemizle(); G.mermiler.temizle();
  return tanim;
}

// ---------- oyuncular ----------
export function kisiYap(no, ad, renk, bot, benMi, kr) {
  kr = KARAKTER[kr] ? kr : KARAKTERLER[(no * 5 + 1) % KARAKTERLER.length].id;
  const k = {
    no, ad, renk, kr, bot: !!bot, ben: benMi, takim: null, hazir: !!bot,
    poz: [0, -60, 0], hiz: [0, 0, 0], yaw: 0, pitch: 0, egik: false, ads: false, yerde: true, ziplandi: false, blok: false, durbun: false, sarjiyor: false, gorunmez: false,
    canli: false, can: 100, korumaT: 0, olumT: -99, sonHasarT: -99, les: 0, olum: 0, seri: 0, sonAtisT: -9, dogusNo: 0,
    donanim: { ana: null, yakin: null }, silah: 'yumruk',
    tampon: [], gp: { x: 0, y: -60, z: 0, yaw: 0, pitch: 0, f: 0, s: 0 }, eski: null, adimM: 0, model: null, istek: null,
  };
  if (!benMi) { k.model = karakterYap(ad, renk, kr); k.model.visible = false; sahne.add(k.model); }
  K.istatSifir(k);
  G.kisiler.set(no, k);
  return k;
}
function modelAt(m) {
  sahne.remove(m);
  m.traverse(o => {
    if (o.userData?.paylasimli) return; // ortak geometri ve dokular (hazır karakter)
    if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); return; }
    if (o.geometry && !o.geometry.userData?.paylasimli) o.geometry.dispose();
  });
}
// Karakter seçimi değişince modeli yeniden kur
export function karakterDegis(k, kr) {
  if (!KARAKTER[kr] || k.kr === kr) return;
  k.kr = kr;
  if (k.ben || !k.model) return;
  const gorunur = k.model.visible, eski = k.model;
  k.model = karakterYap(k.ad, gorunenRenk(k), kr);
  k.model.visible = gorunur; k.model.position.copy(eski.position); k.model.rotation.copy(eski.rotation);
  sahne.add(k.model); modelAt(eski);
  if (k.canli) k.model.userData.silahAyarla(k.silah || 'yumruk');
}
export function kisiSil(no) {
  const k = G.kisiler.get(no);
  if (!k) return;
  if (k.model) modelAt(k.model);
  if (k.nesneGorsel) { sahne.remove(k.nesneGorsel); k.nesneGorsel = null; }
  efekt.sarjBitir('k' + no);
  G.kisiler.delete(no);
}
const gorunenRenk = (k) => (K.takimli() && k.takim) ? takimBilgi(k.takim).renk : k.renk;

// ---------- ışın taraması: harita + oyuncular ----------
export function isinTara(o, d, enUzak, haric, gorunen, delme = 0) {
  let hm, delindi = null;
  if (delme) { const r = D.isinDelici(o, d, enUzak, delme); hm = r.kutu ? { t: r.t, n: r.n, kutu: r.kutu } : (r.t < enUzak ? { t: r.t, n: r.n } : null); delindi = r.delindi; }
  else hm = D.isinHarita(o, d, enUzak);
  let en = { t: hm ? hm.t : enUzak, n: hm ? hm.n : null, kutu: hm?.kutu || null, kisiNo: null, bolge: null, delindi };
  for (const k of G.kisiler.values()) {
    if (k.no === haric || !k.canli) continue;
    let p, egik;
    if (k.ben || !gorunen) { p = k.poz; egik = k.egik; } else { p = [k.gp.x, k.gp.y, k.gp.z]; egik = !!(k.gp.f & 2); }
    for (const b of K.kisiKutulari(k, p, egik)) {
      const c = D.isinKutu(o, d, b, en.t);
      if (c && c.t < en.t) en = { t: c.t, n: null, kutu: null, kisiNo: k.no, bolge: b.bolge, delindi: delindi && delindi.t < c.t ? delindi : null };
    }
  }
  en.nokta = [o[0] + d[0] * en.t, o[1] + d[1] * en.t, o[2] + d[2] * en.t];
  return en;
}

// ---------- herkeste çalışan olaylar ----------
const IZ = { lazer: ['#5ff2ff', 0.035, 0.12, 0.9], ray: ['#d08bff', 0.06, 0.45, 1], blaster: ['#5ff2ff', 0.02, 0.09, 0.8] };
function izCiz(silah, bas, son, sonHedef, n, kutuNo, benim) {
  const iz = IZ[silah.id];
  if (iz) efekt.mermiIzi(bas, son, iz[0], iz[1], iz[2], iz[3]);
  else efekt.mermiIzi(bas, son);
  if (sonHedef >= 0) {
    if (!G.ben || sonHedef !== G.ben.no) {
      const d = normal([son[0] - bas[0], son[1] - bas[1], son[2] - bas[2]]);
      efekt.kanSicrat(son, d, false);
      sarsil(G.kisiler.get(sonHedef), d, benim ? 1 : 0.6);
      if (!benim) ses.et(son);
    }
  } else if (n && (n[0] || n[1] || n[2])) {
    if (silah.donem === 'uzay') efekt.enerjiIsabet(son, n, iz?.[0] || '#5ff2ff'); else efekt.isabet(son, n);
    if (Math.random() < 0.4) ses.sekme(son);
    const kutu = D.D.kutular[kutuNo];
    if (kutu && G.harita?.vuruldu) G.harita.vuruldu(kutu, ses);
  }
}

const _v = new THREE.Vector3();
function namluKonum(k) {
  if (k.model && k.model.visible) { k.model.updateMatrixWorld(true); k.model.userData.namlu.getWorldPosition(_v); return [_v.x, _v.y, _v.z]; }
  return null;
}

export function atisGorsel(m) {
  const k = G.kisiler.get(m.no), silah = SILAHLAR[m.s] || SILAH.tabanca;
  let bas = namluKonum(k) || m.o;
  if (k?.model?.visible) { k.model.userData.ates(); efekt.namluAlevi(bas); }
  const uz = Math.hypot(kamera.position.x - bas[0], kamera.position.y - bas[1], kamera.position.z - bas[2]);
  ses.silahSesi(silah.ses, bas, uz);
  for (const e of m.e || []) {
    let son = [e[0], e[1], e[2]];
    if (G.ben && e[3] === G.ben.no) { const d = [son[0] - bas[0], son[1] - bas[1], son[2] - bas[2]], L = Math.hypot(...d) || 1, f = Math.max(0, (L - 2.2) / L); son = [bas[0] + d[0] * f, bas[1] + d[1] * f, bas[2] + d[2] * f]; }
    izCiz(silah, bas, son, e[3], [e[5], e[6], e[7]], e[4], false);
  }
  for (const s of m.sk || []) efekt.mermiIzi([s[0], s[1], s[2]], [s[3], s[4], s[5]], '#5ff2ff', 0.02, 0.09, 0.8);
  if (silah.tur === 'ray') efekt.sarjBitir('k' + m.no);
}

export function olumUygula(m) {
  const kb = G.kisiler.get(m.kb), kt = G.kisiler.get(m.kt);
  if (kb) { kb.canli = false; if (kb.model) kb.model.visible = false; if (kb.nesneGorsel) kb.nesneGorsel.visible = false; efekt.sarjBitir('k' + kb.no); }
  const esya = kb?.nesne;
  efekt.patlat({ poz: m.p, renk: esya ? '#9b7a52' : kb ? gorunenRenk(kb) : '#888', palet: kb && !esya ? karakterPaleti(kb.kr) : null, yon: m.y, tohum: m.s, kafa: !!m.kf, egik: !!m.e || !!esya });
  ses.parcalan([m.p[0], m.p[1] + 0.9, m.p[2]]);
  const silahId = m.sl === -1 ? 'yumruk' : SILAHLAR[m.sl]?.id || 'yumruk';
  if (kb && kt) ui.olayEkle({ ad: kt.ad, renk: gorunenRenk(kt) }, { ad: kb.ad, renk: gorunenRenk(kb) }, m.kf, kb.ben || kt.ben, silahId);
  else if (kb) ui.olayEkle({ ad: kb.ad, renk: gorunenRenk(kb) }, { ad: m.kt === -1 ? 'kendini' : '', renk: '#aaa' }, 0, kb.ben, 'dusme');
  if (kt && kt.ben && kb !== kt) {
    ui.vurusIsareti(true, m.kf); ses.oldurme();
    const ks = m.ks;
    const yazi = ks === 2 ? 'ÇİFTE LEŞ' : ks === 3 ? '3 LEŞ SERİSİ' : ks === 5 ? 'DURDURULAMAZ!' : ks === 7 ? 'EFSANE!' : ks >= 10 && ks % 5 === 0 ? 'TANRISAL!' : '';
    if (yazi) { ui.duyuru(yazi, m.kf ? 'KAFADAN' : `${ks} SERİ`); ses.seri(); }
    else if (m.kf) ui.duyuru('KAFADAN!');
    else if (silahId === 'yumruk') ui.duyuru('NAKAVT!');
  } else if (kt && m.ks >= 5 && m.ks % 5 === 0 && kb && !kb.ben) ui.ipucu(`${kt.ad} durdurulamıyor: ${m.ks} leş serisi!`, 3);
  if (kb && kb.ben) {
    olumDurum = { t0: simdi(), katil: kt && kt !== kb ? kt.no : null, poz: m.p.slice(), kafa: !!m.kf, kamBas: kamera.position.clone(), sure: SABIT.OLUM_SURE };
    ui.olum(true, kt && kt !== kb ? kt.ad : null, !!m.kf, SABIT.OLUM_SURE, silahId);
    ui.olumBaslik(modDurum().id === 'salgin' && modDurum().faz === 'salgin' && kb.takim === 'm' ? 'ENFEKTE OLDUN' : 'VURULDUN');
    ui.olumNot(izleyiciMi(kb) ? 'Tur bitene kadar izleyicisin' : null);
    ui.olumKisayol(kisayolYazi());
    tus.clear(); solBasili = sagBasili = false;
    sarjIptalYerel();
  }
}

export function dogusUygula(m) {
  const k = G.kisiler.get(m.no);
  if (!k || !diziMi(m.p, 3)) return;
  k.canli = true; k.dogusNo = m.dg; k.poz = m.p.slice(); k.yaw = m.y; k.pitch = 0; k.hiz = [0, 0, 0];
  k.tampon.length = 0; k.gp = { x: m.p[0], y: m.p[1], z: m.p[2], yaw: m.y, pitch: 0, f: 1 | 8 | 16, s: 0 }; k.eski = null;
  k.korumaYerel = simdi() + SABIT.KORUMA;
  if (Array.isArray(m.don)) k.donanim = { ana: m.don[0], yakin: m.don[1] };
  if (k.ben) {
    k.can = 100; gorunenCan = 100; olumDurum = null; izlenen = null; ui.olum(false); ui.donanimGoster(false); if (nisanAcik) { nisanAcik = false; sagBasili = false; }
    k.kilit = false;
    donanimKur(k.donanim.ana, k.donanim.yakin, yedekSarjor(k));
    geriPitch = geriYaw = 0; gozOfset = 0; k.kayma = 0; k.atilmaT = 0;
    ses.dogus();
  } else if (k.model) {
    k.model.userData.silahAyarla(k.donanim.ana || k.donanim.yakin || 'yumruk');
    k.model.userData.renkAyarla(gorunenRenk(k));
  }
}

export function hasarGeldi(m) {
  ses.hasarAl(); ui.kanFlas(); hasarSarsinti = Math.min(1, hasarSarsinti + 0.5);
  if (diziMi(m.o, 3) && G.ben) {
    const b = G.ben, dx = m.o[0] - b.poz[0], dz = m.o[2] - b.poz[2];
    ui.hasarYonu(Math.atan2(dx * Math.cos(b.yaw) + dz * -Math.sin(b.yaw), dx * -Math.sin(b.yaw) + dz * -Math.cos(b.yaw)));
  }
}

export function skorUygula(m) {
  if (Array.isArray(m.l)) for (const [no, les, olum] of m.l) { const k = G.kisiler.get(no); if (k) { k.les = les; k.olum = olum; } }
  if (G.mac && Array.isArray(m.tk)) G.mac.takimLes = { k: m.tk[0] | 0, m: m.tk[1] | 0 };
}

export function macSonuUygula(m) {
  const M = G.mac; if (!M) return;
  M.bitti = true; M.kazanan = m.w; M.bitisZ = G.Z; M.bitisYerel = simdi(); M.odul = m.od;
  if (Array.isArray(m.tk)) M.takimLes = { k: m.tk[0], m: m.tk[1] };
  if (m.md) G.modDurum = m.md;
  ui.korPerde(false); ui.modIpucu('');
  const benKazandi = typeof m.w === 'string' ? G.ben?.takim === m.w : m.w === G.ben?.no;
  if (benKazandi) ses.seri();
  ui.duyuruT = 0; ui.duyuruEl.classList.remove('goster');
  G.durum = 'sonuc';
  tus.clear(); solBasili = sagBasili = false;
  if (document.pointerLockElement) document.exitPointerLock();
  G.ui.ekran?.('sonuc');
}

export function yakinGorsel(m) {
  const k = G.kisiler.get(m.no);
  if (!k?.model?.visible) return;
  k.model.userData.vurus(m.t | 0);
  ses.savur(m.t === 2, SILAH[k.silah]?.id === 'enerjiKilici');
  // rakibin savurma izi: erişimini o da görsün
  const y = SILAH[k.silah]?.yakin;
  if (y && !k.ben) {
    const sure = Math.max(0.3, Math.min(0.7, y.aralik * 0.95));
    const gp = k.gp && k.gp.y > -50 ? k.gp : { x: k.poz[0], y: k.poz[1], z: k.poz[2], yaw: k.yaw, pitch: k.pitch };
    efekt.savurma({ goz: [gp.x, gp.y + (k.egik ? 1.0 : 1.6), gp.z], ayak: [gp.x, gp.y, gp.z], yaw: gp.yaw, pitch: gp.pitch || 0, id: k.silah, y, bekle: sure * 0.2, sure: sure * 0.3 });
  }
}

export function yakinIsabetGorsel(m) {
  if (!diziMi(m.p, 3)) return;
  if (m.b) { efekt.metalCarpma(m.p); ses.blok(m.p); return; }
  if (!G.ben || m.no !== G.ben.no) efekt.kanSicrat(m.p, [0, 0.3, 0], true);
  ses.yakinIsabet(m.p);
  // en yakındaki oyuncu sarsılır (yakın dövüş isabeti)
  let en = null, ed = 1.2;
  for (const k of G.kisiler.values()) { if (!k.canli || k.ben || !k.gp) continue; const dd = Math.hypot(k.gp.x - m.p[0], k.gp.z - m.p[2]); if (dd < ed) { ed = dd; en = k; } }
  if (en) sarsil(en, normal([m.p[0] - (G.ben?.poz[0] ?? m.p[0]), 0, m.p[2] - (G.ben?.poz[2] ?? m.p[2] - 1)]), 1.3);
}

export function mermiGorselEkle(m) {
  if (G.mermiler.liste.has(m.id)) return;
  const o = G.mermiler.ekle({ id: m.id, tip: m.t, sahip: m.s, poz: m.p.slice(), hiz: m.v.slice(), g: m.g || 0 });
  if (m.sap) G.mermiler.saplan(m.id, m.p, [0, -1, 0], true);
  const k = G.kisiler.get(m.s);
  if (!m.sap && k?.model?.visible) {
    k.model.userData.ates();
    const tip = m.t;
    const uz = Math.hypot(kamera.position.x - m.p[0], kamera.position.z - m.p[2]);
    ses.silahSesi(tip === 'plazma' ? 'plazma' : tip === 'ok' ? 'yay' : tip === 'civata' ? 'arbalet' : 'firlat', m.p, uz);
  }
  return o;
}

export function mermiBitirGorsel(m) {
  const o = G.mermiler.liste.get(m.id);
  if (m.sil) { if (o) G.mermiler.sil(m.id); return; }
  if (m.x) { if (o) G.mermiler.sil(m.id); plazmaGorsel(m.p); return; }
  if (m.b) { if (o) G.mermiler.sil(m.id); efekt.metalCarpma(m.p); ses.blok(m.p); return; }
  if (m.h != null) {
    if (o) G.mermiler.sil(m.id);
    if (!G.ben || m.h !== G.ben.no) efekt.kanSicrat(m.p, [0, 0.2, 0], true);
    ses.et(m.p);
    return;
  }
  if (m.s) {
    if (!o) mermiGorselEkle({ id: m.id, t: 'ok', s: -1, p: m.p, v: m.y || [0, -1, 0] });
    const x = G.mermiler.liste.get(m.id);
    if (x) { G.mermiler.saplan(m.id, m.p, m.y || x.hiz, !!m.al); }
    efekt.toz(m.p); ses.saplan(m.p);
    const kutu = D.D.kutular[m.kt];
    if (kutu && G.harita?.vuruldu) G.harita.vuruldu(kutu, ses);
  }
}

export function plazmaGorsel(p) { efekt.plazmaPatlama(p); ses.plazmaPatla(p); const d = Math.hypot(kamera.position.x - p[0], kamera.position.z - p[2]); efekt.sarsinti = Math.max(efekt.sarsinti, Math.max(0, 1 - d / 8) * 0.4); }

export function sarjGorsel(no, v) { const k = G.kisiler.get(no); if (k) k.sarjiyor = v; if (!v) efekt.sarjBitir('k' + no); }

export function alGorsel(tip) { mermiAl(tip); ui.ipucu(tip === 'mizrak' ? 'Mızrağı geri aldın' : 'Baltanı geri aldın', 1.5); }

export function sohbetGoster(no, metin) {
  const k = G.kisiler.get(no);
  if (!k) return;
  ui.sohbet(k.ad, gorunenRenk(k), metin);
  ses.sohbet();
}

// ---------- konuk mesajları ----------

// ---------- oyun modları (herkeste) ----------
// Kurucunun yayınladığı mod durumu: faz, sayaçlar, skorlar. HUD, kamera ve girdi bu durumdan yönetilir.
export function modDurumUygula(d) {
  G.modDurum = d;
  if (d.olay) modOlayUygula(d.olay);
  if (d.id === 'eleme' && G.mac && d.skor) G.mac.takimLes = { k: d.skor.k | 0, m: d.skor.m | 0 };
  if (Array.isArray(d.sv)) for (const [no, sv] of d.sv) { const k = G.kisiler.get(no); if (k) k.seviye = sv; }
}
const yedekSarjor = (k) => { const d = modDurum(); return d.id === 'salgin' && k.takim === 'm' ? (d.yedek || 3) : 0; };
// oyun içinde donanım değişti (silah yarışı seviyesi, enfekte olma): şarjörler dolu
export function silahVerUygula(m) {
  const k = G.kisiler.get(m.no);
  if (!k || !Array.isArray(m.don)) return;
  k.donanim = { ana: m.don[0] || null, yakin: m.don[1] || null };
  if (k.ben) { if (k.canli) { donanimKur(k.donanim.ana, k.donanim.yakin, yedekSarjor(k)); sarjIptalYerel(); } }
  else { k.silah = k.donanim.ana || k.donanim.yakin || 'yumruk'; k.model?.userData.silahAyarla(k.silah); }
}
export function takimDegisUygula(m) {
  const k = G.kisiler.get(m.no);
  if (!k) return;
  k.takim = m.t;
  k.model?.userData.renkAyarla(gorunenRenk(k));
  if (k.ben) el.renk(gorunenRenk(k));
}
// tur arası temizlik: uçan ve saplanmış mermiler, izler, parçalar
export function dunyaTemizleUygula() { G.mermiler.temizle(); efekt.hepsiniTemizle(); }
export function nesnelerUygula(l) { G.nesneAlani.kur(l); }
function nesneleriSifirla() {
  for (const k of G.kisiler.values()) {
    if (k.nesneGorsel) { sahne.remove(k.nesneGorsel); k.nesneGorsel = null; }
    k.nesne = null; k.kilit = false; delete k.r; delete k.boy;
  }
}
// oyuncu bir eşyaya dönüştü (t = -1: eski hâline döndü)
export function nesneUygula(m) {
  const k = G.kisiler.get(m.no);
  if (!k) return;
  if (k.nesneGorsel) { sahne.remove(k.nesneGorsel); k.nesneGorsel = null; }
  if (!(m.t >= 0) || !NESNE_TIPLERI[m.t]) { k.nesne = null; k.kilit = false; delete k.r; delete k.boy; return; }
  k.nesne = { t: m.t | 0, o: sayiMi(m.o) ? m.o : 1 };
  k.nesneGorsel = nesneModeli(k.nesne.t, k.nesne.o);
  k.nesneGorsel.visible = false;
  sahne.add(k.nesneGorsel);
  if (k.ben || (K.evMi() && k.bot)) { const g = nesneGovde(k.nesne.t, k.nesne.o); k.r = g.r; k.boy = g.boy; k.egik = false; }
  if (k.ben) { ui.ipucu(`${NESNE_TIPLERI[k.nesne.t].ad} oldun`, 1.6); ses.fisek(); }
}
// mod olayları: duyuru ve bildirimler
export function modOlayUygula(o) {
  const ad = (no) => G.kisiler.get(no)?.ad || '';
  const ben = G.ben;
  switch (o.tip) {
    case 'yukari': {
      const sid = SILAH_SIRASI[o.sv];
      if (ben && o.no === ben.no) { ui.duyuru(`SEVİYE ${o.sv + 1}`, (SILAH[sid]?.ad || '').toLocaleUpperCase('tr')); ses.seri(); }
      if (o.sv === SON_SEVIYE) ui.ipucu(`${ad(o.no)} son silahta: bıçak!`, 3);
      break;
    }
    case 'asagi':
      if (ben && o.no === ben.no) { ui.duyuru('AŞAĞILANDIN!', `${ad(o.kim)} bıçakladı · seviye ${o.sv + 1}`); }
      else if (ben && o.kim === ben.no) ui.ipucu(`${ad(o.no)} bir seviye düştü`, 2);
      break;
    case 'turBasla': ui.duyuru(`${o.tur}. TUR`, modDurum().id === 'saklambac' ? (ben?.takim === 'k' ? 'ARAYANSIN · GÖZLERİN KAPALI' : 'SAKLANANSIN · BİR EŞYAYA DÖNÜŞ') : 'HAZIR OL'); ses.gerisayim?.(false); break;
    case 'turBaslat': ui.duyuru('BAŞLA!'); ses.gerisayim?.(true); break;
    case 'av': ui.duyuru('AV BAŞLADI', ben?.takim === 'k' ? 'SAKLANANLARI BUL' : 'SAKLAN · YAKALANIRSAN FLAŞLA KAÇ'); ses.gerisayim?.(true); break;
    case 'turBit': {
      const d = modDurum();
      const t = o.kazanan === 'k' || o.kazanan === 'm' ? takimBilgi(o.kazanan).ad.toLocaleUpperCase('tr') : null;
      const alt = d.id === 'eleme' ? `${d.skor?.k ?? 0} – ${d.skor?.m ?? 0}${o.degisim ? ' · TARAF DEĞİŞİMİ' : ''}` : '';
      ui.duyuru(t ? (d.id === 'saklambac' ? (o.kazanan === 'k' ? 'HEPSİ BULUNDU' : 'SAKLANANLAR KAZANDI') : `${t} TURU ALDI`) : 'BERABERE', alt);
      if (ben && ben.takim === o.kazanan) ses.seri();
      break;
    }
    case 'bekle': ui.duyuru('SALGIN YAKLAŞIYOR', '15 sn içinde biri enfekte olacak · dağılın'); break;
    case 'alfa':
      if (ben && o.no === ben.no) { ui.duyuru('ALFA ENFEKTE SENSİN', 'HEPSİNİ YAKALA'); ses.seri(); }
      else ui.duyuru('SALGIN BAŞLADI', `${ad(o.no)} enfekte oldu · kaç!`);
      break;
    case 'enfekte':
      if (ben && o.no === ben.no) { ui.duyuru('ENFEKTE OLDUN', 'ŞİMDİ SEN AVLA'); if (olumDurum) olumDurum.sure = 1.2; }
      else ui.ipucu(`${ad(o.no)} enfekte oldu`, 2);
      break;
    case 'bos': if (ben && o.no === ben.no) ui.ipucu('Gerçek eşya: içinde kimse yok', 1.1); break;
    case 'flas': flasUygula(o); break;
  }
}

function konukAl(m) {
  switch (m.k) {
    case 's': {
      if (!sayiMi(m.t) || !Array.isArray(m.l)) return;
      const fark = m.t - simdi();
      if (G.ofs === null || fark > G.ofs) G.ofs = fark; else G.ofs += (fark - G.ofs) * 0.01;
      for (const e of m.l) {
        const k = G.kisiler.get(e[0]);
        if (!k || k.ben) continue;
        k.poz = [e[1], e[2], e[3]]; k.yaw = e[4]; k.pitch = e[5];
        k.egik = !!(e[6] & 2); k.yerde = !!(e[6] & 8); k.blok = !!(e[6] & 32); k.durbun = !!(e[6] & 64); k.sarjiyor = !!(e[6] & 128); k.gorunmez = !!(e[6] & 256);
        k.silah = SILAHLAR[e[7]]?.id || k.silah;
        if (k.canli) { k.tampon.push({ t: m.t, x: e[1], y: e[2], z: e[3], yaw: e[4], pitch: e[5], f: e[6], s: e[7] }); if (k.tampon.length > 40) k.tampon.shift(); }
      }
      if (G.ben && sayiMi(m.c)) G.ben.can = m.c;
      if (sayiMi(m.kp)) G.harita?.kapiAyarla?.(m.kp);
      G.Z = m.t;
      break;
    }
    case 'a': atisGorsel(m); break;
    case 'h': hasarGeldi(m); break;
    case 'o': olumUygula(m); break;
    case 'd': dogusUygula(m); break;
    case 'sk': skorUygula(m); break;
    case 'geldi':
      if (!G.kisiler.has(m.no)) { const k = kisiYap(m.no, temizAd(m.ad), m.renk, m.bot, false, m.kr); k.takim = m.tk || null; k.hazir = !!m.bot; k.model?.userData.renkAyarla(gorunenRenk(k)); if (!m.bot) ui.ipucu(`${k.ad} odaya katıldı`); }
      G.ui.lobiGuncelle?.();
      break;
    case 'gitti': { const k = G.kisiler.get(m.no); if (k) { if (!k.bot) ui.ipucu(`${k.ad} ayrıldı`); kisiSil(m.no); } G.ui.lobiGuncelle?.(); break; }
    case 'son': macSonuUygula(m); break;
    case 'lobi': lobiUygula(m); break;
    case 'lobiDon': lobiyeGec(); break;
    case 'mz': if (G.mac && sayiMi(m.sonZ)) G.mac.sonZ = m.sonZ; if (m.oda) G.oda = m.oda; break;
    case 'bilgi': ui.ipucu(String(m.m || '').slice(0, 120), 3); break;
    case 'basla': macBasla(m); break;
    case 'bs': if (G.mac) G.mac.basladi = true; break;
    case 'pr': mermiGorselEkle(m); break;
    case 'pe': G.mermiler.kimlikDegis(m.lid, m.id); break;
    case 'pv': mermiBitirGorsel(m); break;
    case 'al': alGorsel(m.t); break;
    case 'ys': yakinGorsel(m); break;
    case 'yh': yakinIsabetGorsel(m); break;
    case 'rs': sarjGorsel(m.no, !!m.v); break;
    case 'ss': sohbetGoster(m.no, String(m.m || '').slice(0, 80)); break;
    case 'dl': { const k = G.kisiler.get(m.no); if (k?.model?.visible) ses.doldur([k.gp.x, k.gp.y + 1.4, k.gp.z]); break; }
    case 'md': if (m.d && typeof m.d === 'object') modDurumUygula(m.d); break;
    case 'sv': silahVerUygula(m); break;
    case 'tkd': takimDegisUygula(m); break;
    case 'mt': dunyaTemizleUygula(); break;
    case 'ns': if (Array.isArray(m.l)) nesnelerUygula(m.l); break;
    case 'nb': nesneUygula(m); break;
    case 'mo': if (m.o) modOlayUygula(m.o); break;
  }
}

// ---------- girdi ----------
const tus = new Set();
let solBasili = false, sagBasili = false, tabBasili = false, kilitli = false, kilitsiz = false, duraklatildi = false;
const analog = { x: 0, y: 0 };
let nisanAcik = false;
// dokunmatik kontrollerin oyunla konuştuğu yer (dokunmatik.js)
export const dokunApi = {
  canli: () => !!G.ben?.canli && G.mac?.basladi !== undefined,
  hareket(x, y) { analog.x = x; analog.y = y; },
  bak(dx, dy) {
    const b = G.ben;
    if (!b?.canli || duraklatildi || G.durum !== 'mac') return;
    const durbun = S.ads > 0.85 && SILAH[S.id]?.durbun;
    const k = 0.0052 * (ayar.dokunHas || 1) * (S.ads > 0.5 ? ayar.adsHas : 1) * (durbun ? 0.35 : 1) * (1 - 0.7 * sersem());
    b.yaw -= dx * k;
    b.pitch = kenet(b.pitch - dy * k * (ayar.ters ? -1 : 1), -1.52, 1.52);
    el.sallaEkle(dx * 0.5, dy * 0.5);
  },
  ates(v) { if (duraklatildi) return; if (v) { solBasili = true; kenar.solBas = true; } else { if (solBasili) kenar.solBirak = true; solBasili = false; } },
  nisan() { nisanAcik = !nisanAcik; sagBasili = nisanAcik; if (nisanAcik) kenar.sagBas = true; },
  nisanAcik: () => nisanAcik,
  tus(kod, v) { dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code: kod, key: kod })); },
  izleSonraki() { if (G.ben && !G.ben.canli && izleyiciMi(G.ben)) izleSonraki(); },
  saklanan: () => modDurum().id === 'saklambac' && G.ben?.takim === 'm' && !!G.ben?.canli,
  esyada: () => !!G.ben?.nesne,
  silahsiz: () => silahsizMi(G.ben),
  flasYazi: () => { const k = flasKalan(); return k == null ? 'FLAŞ' : k > 0 ? `FLAŞ ${Math.ceil(k)}` : 'FLAŞ'; },
  flasHazir: () => modDurum().faz === 'av' && flasKalan() === 0,
  silahSecilebilir: () => silahSecilebilir(),
  takimSecimli: () => K.takimSecimli(),
  yakinAd: () => SILAH[S.id]?.tur === 'yakin' ? 'VUR' : 'DİPÇİK',
  sesAc: () => ses.ac(),
};
export function nisanSifirla() { nisanAcik = false; analog.x = analog.y = 0; }
const kenar = { solBas: false, solBirak: false, sagBas: false, R: false, V: false, kayma: false };
let sohbetAcik = false;
const ileriTus = () => tus.has('KeyW') || tus.has('ArrowUp');
const oyunda = () => G.durum === 'mac' && G.mac?.basladi;

addEventListener('keydown', (e) => {
  if (G.durum !== 'mac' && G.durum !== 'sonuc') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'Tab') { tabBasili = true; return; }
  if (e.code === 'Escape' && kilitsiz) { duraklat(!duraklatildi); return; }
  if (e.code === 'Enter' && G.rol !== 'tek') { e.preventDefault(); sohbetAc(); return; }
  if (duraklatildi || !(kilitli || kilitsiz)) return;
  if (sohbetHizli(e)) return;
  tus.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyR') kenar.R = true;
  if (e.code === 'KeyV') kenar.V = true;
  if (e.code === 'KeyC' || e.code === 'ControlLeft') kenar.kayma = true;
  if (e.code === 'Digit1') slotSec(0);
  if (e.code === 'Digit2') slotSec(1);
  if (e.code === 'Digit3') slotSec(2);
  if (e.code === 'KeyQ') slotKaydir(-1);
  if (e.code === 'KeyE') nesneyeDonus();
  if (e.code === 'KeyF') kilitDegis();
  if (e.code === 'KeyB') silahMenusu();
  if (e.code === 'KeyG') flasAt();
  if (e.code === 'KeyR' && saklananMi()) rastgeleEsya();
  if (e.code === 'KeyM') oyundaTakim();
});
// saklambaç: bakılan eşyaya dönüş (E) ve yerinde kilitlenme (F)
function nesneyeDonus() {
  const b = G.ben;
  if (!b?.canli || modDurum().id !== 'saklambac' || b.takim !== 'm' || !oyunda()) return;
  const o = kamera.position.toArray(), d = kamera.getWorldDirection(_f).toArray();
  const n = G.nesneAlani.bakilan(o, d, b.nesne ? 8 : 5.5);
  if (!n) { ui.ipucu('Dönüşmek için bir eşyaya bak', 1.2); return; }
  if (Math.hypot(n.poz[0] - b.poz[0], n.poz[2] - b.poz[2]) > 5) { ui.ipucu('Biraz daha yaklaş', 1.2); return; }
  const m = { k: 'nb', id: n.id };
  if (K.evMi()) G.mod?.mesaj(b, m); else G.ag?.yay(m);
}
function kilitDegis() {
  const b = G.ben;
  if (!b?.canli || !b.nesne) return;
  b.kilit = !b.kilit;
  if (b.kilit) { b.nesneYaw = b.yaw; b.hiz[0] = b.hiz[2] = 0; }
  ui.ipucu(b.kilit ? 'Kilitlendin: yerinden kıpırdamıyorsun' : 'Kilit açıldı', 1.2);
  ses.tik?.();
  const m = { k: 'kl', v: b.kilit ? 1 : 0 };
  if (K.evMi()) G.mod?.mesaj(b, m); else G.ag?.yay(m);
}
addEventListener('keyup', (e) => {
  if (e.code === 'Tab') { tabBasili = false; e.preventDefault(); }
  tus.delete(e.code);
});
addEventListener('blur', () => { tus.clear(); solBasili = sagBasili = false; tabBasili = false; });
addEventListener('wheel', (e) => { if (oyunda() && (kilitli || kilitsiz) && !duraklatildi && G.ben?.canli) slotKaydir(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('mousemove', (e) => {
  if (G.durum !== 'mac' || duraklatildi || !(kilitli || kilitsiz)) return;
  if (sanalImlecAcik()) { ui.imlecOynat(e.movementX, e.movementY); return; }
  const b = G.ben;
  if (!b || !b.canli) return;
  const durbun = S.ads > 0.85 && SILAH[S.id]?.durbun;
  const k = 0.0022 * ayar.has * (S.ads > 0.5 ? ayar.adsHas : 1) * (durbun ? 0.35 : 1) * (1 - 0.7 * sersem());
  b.yaw -= e.movementX * k;
  b.pitch = kenet(b.pitch - e.movementY * k * (ayar.ters ? -1 : 1), -1.52, 1.52);
  el.sallaEkle(e.movementX, e.movementY);
});
tuval.addEventListener('mousedown', (e) => {
  if (G.durum !== 'mac') return;
  if (!kilitli && !kilitsiz) { kilitle(true); return; }
  if (duraklatildi) return;
  if (sanalImlecAcik()) { if (e.button === 0) ui.imlecTikla(); return; }
  if (e.button === 0 && G.ben && !G.ben.canli && izleyiciMi(G.ben)) { izleSonraki(); return; }
  if (e.button === 0) { solBasili = true; kenar.solBas = true; }
  if (e.button === 2) { sagBasili = true; kenar.sagBas = true; }
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) { if (solBasili) kenar.solBirak = true; solBasili = false; }
  if (e.button === 2) sagBasili = false;
});
tuval.addEventListener('contextmenu', (e) => e.preventDefault());
let sonKilitAcma = -9, kilitBekliyor = false;
document.addEventListener('pointerlockchange', () => {
  kilitli = document.pointerLockElement === tuval;
  if (!kilitli) sonKilitAcma = simdi();
  if (G.durum !== 'mac') return;
  if (kilitli) duraklat(false); else if (!kilitsiz && !sohbetAcik) duraklat(true);
});

export function kilitle(dogrudan = true) {
  ses.ac();
  if (dokunAcikMi()) { kilitsiz = true; duraklat(false); return; } // telefonda fare kilidi yok
  if (kilitsiz) { duraklat(false); return; }
  if (kilitBekliyor || kilitli) return;
  kilitBekliyor = true;
  const istekT = simdi();
  const tamam = () => { kilitBekliyor = false; };
  const olmadi = () => {
    kilitBekliyor = false;
    if (kilitli || document.pointerLockElement) return;
    if (!dogrudan) { duraklat(true); return; }
    if (istekT - sonKilitAcma < 1.6) { duraklat(true); ui.ipucu('Bir saniye bekleyip tekrar tıkla.', 2.5); return; }
    kilitsiz = true; duraklat(false);
    ui.ipucu('Fare kilitlenemedi: imleç görünür modda oynuyorsun. Esc ile menü.', 5);
  };
  let p = null;
  try { p = tuval.requestPointerLock({ unadjustedMovement: true }); } catch { p = null; }
  if (p && p.then) p.then(tamam).catch(() => { let p2 = null; try { p2 = tuval.requestPointerLock(); } catch { olmadi(); return; } if (p2 && p2.then) p2.then(tamam).catch(olmadi); else setTimeout(() => (kilitli ? tamam() : olmadi()), 500); });
  else setTimeout(() => (kilitli ? tamam() : olmadi()), 500);
}
function duraklat(v) {
  duraklatildi = v;
  if (v) { tus.clear(); solBasili = sagBasili = false; }
  G.ui.duraklat?.(v);
}

// sanal imleç: ölüm ve geri sayımda silah kartlarını seçmek için
function sanalImlecAcik() { return (kilitli || kilitsiz) && ui.donanimAcik() && !dokunAcikMi(); }

// sohbet
const HAZIR_MESAJ = ['GG', 'Pusuya dikkat!', 'Yardım et!', 'Hadi saldıralım!', 'Güzel atış!', 'Haha'];
function sohbetHizli(e) {
  if (!tus.has('KeyT')) return false;
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
  if (i < 0) return false;
  sohbetGonder(HAZIR_MESAJ[i]);
  return true;
}
function sohbetAc() {
  if (sohbetAcik) return;
  sohbetAcik = true; tus.clear(); solBasili = sagBasili = false;
  ui.sohbetGirdi(true, (metin) => {
    sohbetAcik = false;
    if (metin) sohbetGonder(metin);
    if (!kilitli && !kilitsiz && G.durum === 'mac') kilitle(true);
  });
}
export function sohbetGonder(metin) {
  metin = String(metin).replace(/[<>]/g, '').slice(0, 80).trim();
  if (!metin || !G.ben) return;
  if (G.rol === 'konuk') G.ag.yay({ k: 'ss', m: metin });
  else { K.yay({ k: 'ss', no: G.ben.no, m: metin }); sohbetGoster(G.ben.no, metin); }
}
export { HAZIR_MESAJ };

// ---------- yerel oyuncu: hareket ----------
const ADIM = 1 / 120;
let birikim = 0, geriPitch = 0, geriYaw = 0, gozY = 1.62, gozOfset = 0, inis = 0, kafaFaz = 0, adimM = 0;
let gorunenCan = 100, kalpT = 0, kalpSay = 0, hasarSarsinti = 0, olumDurum = null, gonderT = 0;

function yerelGirdi() {
  const k = G.ben;
  // kilitli eşya: yürümeye başlayınca kilit kendiliğinden açılır (yer değiştirmek için F'ye gerek yok)
  if (k.nesne && k.kilit && !donukMu(k) && (ileriTus() || ['KeyS', 'KeyA', 'KeyD', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(t => tus.has(t)) || Math.hypot(analog.x, analog.y) > 0.3)) kilitDegis();
  if (donukMu(k) || (k.nesne && k.kilit)) { k.istek = [0, 0, 0]; k.kosuyor = false; return; }
  const kos = tus.has('ShiftLeft') || tus.has('ShiftRight');
  const egikIstek = !k.nesne && (tus.has('KeyC') || tus.has('ControlLeft'));
  const s = SILAH[S.id];
  // kayma: koşarken eğil
  if (kenar.kayma && k.kosuyor && k.yerde && !k.kayma && !k.nesne) {
    const buz = D.bolgede(k.poz[0], k.poz[1] + 0.05, k.poz[2], 'buz');
    k.kayma = buz ? 1.3 : 0.75; k.kaymaSure = k.kayma;
    const L = Math.hypot(k.hiz[0], k.hiz[2]) || 1;
    k.kaymaYon = [k.hiz[0] / L, k.hiz[2] / L]; k.kaymaHiz = Math.max(L, SABIT.HIZ_KOS) * 1.32;
    ses.adim(null, 0.4);
  }
  if (egikIstek || k.kayma > 0) k.egik = true;
  else if (k.egik && D.ayagaKalkabilir(k)) k.egik = false;
  let fx = 0, fz = 0;
  if (ileriTus()) fz -= 1;
  if (tus.has('KeyS') || tus.has('ArrowDown')) fz += 1;
  if (tus.has('KeyA') || tus.has('ArrowLeft')) fx -= 1;
  if (tus.has('KeyD') || tus.has('ArrowRight')) fx += 1;
  // dokunmatik joystick: analog yön ve hız; sonuna kadar ileri itince koşar
  const am = Math.min(1, Math.hypot(analog.x, analog.y));
  const joy = am > 0.12;
  if (joy) { fx = analog.x; fz = analog.y; }
  const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L;
  const c = Math.cos(k.yaw), sn = Math.sin(k.yaw);
  const wx = fx * c + fz * sn, wz = -fx * sn + fz * c;
  const ileriGit = ileriTus() || (joy && fz < -0.75);
  k.kosuyor = (kos || (joy && am > 0.93)) && ileriGit && !k.egik && S.ads < 0.3 && !sagBasili && S.kosBekle <= 0;
  const carpan = (s?.hiz || 1) * (S.ads > 0.5 ? (s?.durbun ? 0.5 : 0.65) : 1) * (joy && !k.kosuyor ? Math.max(0.45, am) : 1);
  const hedefHiz = (k.egik ? SABIT.HIZ_EGIK : k.kosuyor ? SABIT.HIZ_KOS * carpan : SABIT.HIZ_YURU * carpan) * modHiz(k) * (1 - 0.65 * sersem());
  k.istek = [wx, wz, (fx || fz) ? hedefHiz : 0];
  const su = D.bolgede(k.poz[0], k.poz[1] + 0.6, k.poz[2], 'su');
  if (tus.has('Space')) {
    if (su && k.poz[1] < su.yuzey - 0.8) { k.hiz[1] = Math.max(k.hiz[1], 3.2); }
    else if (k.yerde) {
      if (k.egik && !k.kayma && D.ayagaKalkabilir(k)) k.egik = false;
      if (!k.egik || k.kayma) {
        const hafif = D.bolgede(k.poz[0], k.poz[1] + 0.5, k.poz[2], 'hafif');
        k.hiz[1] = D.GOVDE.ziplama * (hafif ? 1.45 : 1); k.yerde = false; k.ziplandi = true; k.kayma = 0;
      }
    }
  }
}

export function govdeAdim(k, dt) {
  // kaydırak sürüşü
  if (k.surus) {
    const s = k.surus; s.t += dt * s.hiz;
    const yol = s.yol, i = Math.min(yol.length - 2, Math.floor(s.t));
    const u = Math.min(1, s.t - i), a = yol[i], b = yol[i + 1];
    k.poz = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    if (s.t >= yol.length - 1) { const d = normal([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); k.hiz = [d[0] * 9, 2, d[2] * 9]; k.surus = null; k.yerde = false; if (k.ben) ses.sicrama(); }
    return;
  }
  const ist = k.istek || [0, 0, 0];
  const buz = k.yerde && D.bolgede(k.poz[0], k.poz[1] + 0.05, k.poz[2], 'buz');
  const su = D.bolgede(k.poz[0], k.poz[1] + 0.6, k.poz[2], 'su');
  const hafif = D.bolgede(k.poz[0], k.poz[1] + 0.5, k.poz[2], 'hafif');
  let hx = ist[0] * ist[2], hz = ist[1] * ist[2];
  if (su) { hx *= 0.55; hz *= 0.55; }
  if (k.kayma > 0) {
    k.kayma -= dt;
    const oran = Math.max(0, k.kayma / k.kaymaSure);
    hx = k.kaymaYon[0] * k.kaymaHiz * (0.35 + 0.65 * oran); hz = k.kaymaYon[1] * k.kaymaHiz * (0.35 + 0.65 * oran);
    if (k.kayma <= 0) k.kayma = 0;
  }
  if (k.atilmaT > 0) { k.atilmaT -= dt; hx = k.atilmaYon[0] * k.atilmaHiz; hz = k.atilmaYon[1] * k.atilmaHiz; }
  const ivme = k.atilmaT > 0 || k.kayma > 0 ? 30 : k.yerde ? (buz ? 1.1 : 13) : su ? 5 : 2.2;
  const f = 1 - Math.exp(-ivme * dt);
  k.hiz[0] += (hx - k.hiz[0]) * f; k.hiz[2] += (hz - k.hiz[2]) * f;
  let g = D.GOVDE.yercekimi * (hafif ? hafif.yercekimi ?? 0.35 : 1);
  if (su) { g *= 0.3; if (k.hiz[1] < -2.5) k.hiz[1] *= 0.9; if (k.poz[1] < su.yuzey - 1.25 && !k.egik) k.hiz[1] += 9 * dt; }
  k.hiz[1] -= g * dt;
  if (k.zipla && k.yerde) { k.hiz[1] = D.GOVDE.ziplama * (hafif ? 1.45 : 1); k.yerde = false; k.ziplandi = true; }
  k.zipla = false;
  const oncekiYerde = k.yerde, dusus = k.hiz[1];
  const cik = D.hareketEt(k, dt);
  if (k.yerde) k.ziplandi = false;
  k.gorunmez = !!(su && k.poz[1] + (k.egik ? 1.02 : 1.62) < su.yuzey - 0.05);
  if (k.ben) {
    gozOfset -= cik;
    if (k.yerde && !oncekiYerde && dusus < -6.5) { ses.yereDus(); inis = Math.min(0.12, -dusus * 0.012); }
    if (su && !k.suda) ses.sicrama();
    k.suda = !!su;
  }
  // kaydırağa giriş
  const kd = !k.surus && D.bolgede(k.poz[0], k.poz[1] + 0.3, k.poz[2], 'kaydirak');
  if (kd) k.surus = { yol: kd.yol, t: 0, hiz: kd.hiz || 3 };
}

// ---------- silah sistemine verilen işlevler ----------
function goz() { const b = G.ben; return [b.poz[0], b.poz[1] + gozY, b.poz[2]]; }
function sarjIptalYerel() { if (S.sarjiyor) { S.sarjiyor = false; S.sarj = 0; S.sarjSes?.dur(); S.sarjSes = null; } efekt.sarjBitir('ben'); }
silahBagla({
  goz,
  geriAci: () => [geriPitch, geriYaw],
  tara: (o, d, max, op = {}) => isinTara(o, d, max, G.ben.no, true, op.delme || 0),
  geriTepme: (p, y) => { geriPitch += p; geriYaw += y; },
  taramaSonuc(s, o, parcalar) {
    // yerel görseller
    el.kok.updateMatrixWorld(true);
    const b = G.ben, f = ileriYon(b.yaw + geriYaw, b.pitch + geriPitch), sag = [Math.cos(b.yaw), 0, -Math.sin(b.yaw)];
    const bas = [o[0] + sag[0] * 0.13 + f[0] * 0.55, o[1] - 0.1 + f[1] * 0.55, o[2] + sag[2] * 0.13 + f[2] * 0.55];
    for (const p of parcalar) {
      izCiz(s, bas, p.nokta, p.kisiNo ?? -1, p.n, p.kutu?.no ?? -1, true);
      if (p.sekme) izCiz(s, p.sekme.o, p.sekme.nokta, p.sekme.kisiNo ?? -1, p.sekme.n, p.sekme.kutu?.no ?? -1, true);
      if (p.delindi) efekt.enerjiIsabet([o[0] + p.d[0] * p.delindi.t, o[1] + p.d[1] * p.delindi.t, o[2] + p.d[2] * p.delindi.t], p.delindi.n, '#d08bff');
    }
    const vurdu = parcalar.find(p => p.kisiNo != null || p.sekme?.kisiNo != null);
    if (vurdu) { const kafa = parcalar.some(p => p.bolge === 'kafa'); ui.vurusIsareti(false, kafa); ses.vurus(kafa); }
    efekt.namluIsik.position.set(bas[0], bas[1], bas[2]); efekt.namluIsik.intensity = s.donem === 'uzay' ? 3 : 5; efekt.namluT = 0.05;
    if (G.rol === 'konuk') {
      const p = parcalar.map(x => {
        const o2 = { d: x.d.map(r3), u: r2(x.t), h: x.kisiNo ?? -1, b: x.bolge };
        if (x.sekme) o2.sk = { o: x.sekme.o.map(r3), d: x.sekme.d.map(r3), u: r2(x.sekme.t), h: x.sekme.kisiNo ?? -1, b: x.sekme.bolge };
        return o2;
      });
      G.ag.yay({ k: 'a', s: s.no, o: o.map(r3), p });
    } else K.atisIsle(b.no, s, o, parcalar);
  },
  mermiAt(m) {
    const lid = 'y' + Math.random().toString(36).slice(2, 8);
    G.mermiler.ekle({ id: lid, tip: m.tip, sahip: G.ben.no, poz: m.o.slice(), hiz: m.v.slice(), g: m.g, yerel: true });
    if (G.rol === 'konuk') G.ag.yay({ k: 'm', s: silahNo(m.s), t: m.tip, o: m.o.map(r3), v: m.v.map(r3), c: r3(m.carpan || 1), lid });
    else K.mermiOlustur(G.ben.no, m.s, m.tip, m.o, m.v, m.g, m.carpan, lid);
  },
  yakinVur(y, id) {
    const b = G.ben, o = goz(), f = ileriYon(b.yaw, b.pitch);
    const adaylar = [];
    for (const k of G.kisiler.values()) {
      if (k.ben || !k.canli || !K.dusmanMi(b, k)) continue;
      const c = [k.gp.x, k.gp.y + 0.95, k.gp.z];
      const d = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], L = Math.hypot(...d);
      if (L > y.menzil + 0.45) continue;
      const cosA = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / (L || 1);
      if (L > 1.1 && Math.acos(kenet(cosA, -1, 1)) > y.aci + 0.3) continue;
      if (!D.gorusVar(o, c)) continue;
      const hx = -Math.sin(k.gp.yaw), hz = -Math.cos(k.gp.yaw), ax = b.poz[0] - k.gp.x, az = b.poz[2] - k.gp.z, aL = Math.hypot(ax, az) || 1;
      adaylar.push([k.no, (hx * ax + hz * az) / aL < -0.35 ? 1 : 0, L, c]);
    }
    adaylar.sort((a, b2) => a[2] - b2[2]);
    const sec = adaylar.slice(0, y.cok ? 3 : 1);
    if (sec.length) {
      for (const a of sec) efekt.kanSicrat(a[3], f, true);
      ses.yakinIsabet(sec[0][3]); ui.vurusIsareti(false, sec[0][1] === 1);
      if (sec[0][1]) ui.duyuru('ARKADAN!');
    }
    const h = sec.map(a => [a[0], a[1]]);
    if (G.rol === 'konuk') { if (h.length) G.ag.yay({ k: 'y', s: id === 'dipcik' ? -1 : silahNo(id), h }); }
    else if (h.length) K.yakinUygula(b, id, y, h);
  },
  // savurma izi: vuruş evresiyle (kalkıştan sonra) aynı anda süpürülür
  savurmaIzi(id, y, sure) { const b = G.ben; efekt.savurma({ goz: goz(), ayak: b.yerde ? b.poz.slice() : null, yaw: b.yaw, pitch: b.pitch, id, y, bekle: sure * 0.2, sure: sure * 0.3 }); },
  savurBildir(t) { if (G.rol === 'konuk') G.ag.yay({ k: 'ys', t }); else K.yay({ k: 'ys', no: G.ben.no, t }); },
  sarjBildir(v) { G.ben.sarjiyor = v; if (G.rol === 'konuk') G.ag.yay({ k: 'rs', v: v ? 1 : 0 }); else K.yay({ k: 'rs', no: G.ben.no, v: v ? 1 : 0 }); if (!v) efekt.sarjBitir('ben'); },
  doldurBildir() { if (G.rol === 'konuk') G.ag.yay({ k: 'dl' }); else K.yay({ k: 'dl', no: G.ben.no }); },
  atil(hiz, sure) { const b = G.ben; b.atilmaT = sure; b.atilmaHiz = hiz; b.atilmaYon = [-Math.sin(b.yaw), -Math.cos(b.yaw)]; },
  buhar() { const o = goz(); efekt.toz([o[0] - Math.sin(G.ben.yaw) * 0.6, o[1] - 0.15, o[2] - Math.cos(G.ben.yaw) * 0.6]); },
});

// vurulan oyuncunun modeli bir an geriye/yana sarsılır (vuruş hissi)
function sarsil(k, d, guc = 1) {
  if (!k || k.ben || !k.canli) return;
  k.sarsT = 0.18; k.sarsGuc = Math.min(1.6, (k.sarsGuc || 0) * 0.4 + guc);
  const L = Math.hypot(d[0], d[2]) || 1; k.sarsYon = [d[0] / L, d[2] / L];
}
const _sq = new THREE.Quaternion(), _sa = new THREE.Vector3();

// ---------- uzaktaki oyuncuların çizimi ----------
function ornekle(k, rt) {
  const tb = k.tampon;
  if (!tb.length) return;
  while (tb.length > 2 && tb[1].t <= rt) tb.shift();
  const a = tb[0], b = tb[1];
  let s;
  if (!b || rt <= a.t) s = a;
  else {
    const u = kenet((rt - a.t) / Math.max(1e-3, b.t - a.t), 0, 1);
    s = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, yaw: a.yaw + aciFark(a.yaw, b.yaw) * u, pitch: a.pitch + (b.pitch - a.pitch) * u, f: u < 0.5 ? a.f : b.f, s: b.s };
  }
  k.gp = { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, f: s.f, s: s.s };
}

function uzaklariGuncelle(dt) {
  const rt = G.rol === 'konuk' ? simdi() + (G.ofs ?? 0) - 0.1 : G.Z - 0.1;
  const ben = G.ben;
  for (const k of G.kisiler.values()) {
    if (k.ben) continue;
    if (K.evMi() && k.bot) k.gp = { x: k.poz[0], y: k.poz[1], z: k.poz[2], yaw: k.yaw, pitch: k.pitch, f: K.bayrak(k), s: silahNo(k.silah) };
    else ornekle(k, rt);
    const g = k.gp, m = k.model;
    const koruma = simdi() < (k.korumaYerel || 0);
    const takimArkadasi = ben && K.takimli() && ben.takim && ben.takim === k.takim;
    const gizli = (g.f & 256) && !takimArkadasi;
    m.visible = k.canli && g.y > -30 && !gizli && (!koruma || Math.floor(simdi() * 10) % 2 === 0);
    m.userData.etiket.material.depthTest = !takimArkadasi;
    if (!k.canli) { k.eski = null; efekt.sarjBitir('k' + k.no); if (k.nesneGorsel) k.nesneGorsel.visible = false; continue; }
    if (k.nesne && k.nesneGorsel) {
      // eşyaya dönüşmüş: karakter gizli, eşya oyuncunun yerinde (sessiz, isimsiz)
      m.visible = false;
      k.nesneGorsel.visible = g.y > -30;
      k.nesneGorsel.position.set(g.x, g.y, g.z); k.nesneGorsel.rotation.y = g.yaw;
      k.eski = [g.x, g.y, g.z];
      continue;
    }
    m.position.set(g.x, g.y, g.z);
    m.rotation.set(0, g.yaw, 0);
    if (k.sarsT > 0) {
      k.sarsT -= dt;
      const u = Math.max(0, k.sarsT / 0.18), aci = Math.sin(u * Math.PI) * 0.16 * (k.sarsGuc || 1);
      _sa.set(k.sarsYon[1], 0, -k.sarsYon[0]); // yatay eksen: üst kısım vuruş yönüne yatar
      m.quaternion.premultiply(_sq.setFromAxisAngle(_sa, aci));
    }
    const sid = SILAHLAR[g.s]?.id || k.silah;
    m.userData.silahAyarla(sid);
    let hiz = 0;
    if (k.eski) {
      const d = Math.hypot(g.x - k.eski[0], g.z - k.eski[2]);
      hiz = dt > 0 ? d / dt : 0;
      if (d > 3) hiz = 0;
      if ((g.f & 8) && !(g.f & 2) && hiz > 1.5) { k.adimM += d; if (k.adimM > 2.3) { k.adimM = 0; ses.adim([g.x, g.y + 0.1, g.z], 0.5); } }
    }
    k.eski = [g.x, g.y, g.z];
    k.hizYumusak = (k.hizYumusak || 0) + (hiz - (k.hizYumusak || 0)) * Math.min(1, dt * 10);
    m.userData.guncelle(dt, { hiz: k.hizYumusak, egik: !!(g.f & 2), pitch: g.pitch, yerde: !!(g.f & 8), blok: !!(g.f & 32), durbun: !!(g.f & 64) });
    // ray şarj çizgisi başkalarına görünür
    if ((g.f & 128) || k.sarjiyor) {
      const bas = namluKonum(k);
      if (bas) { const d = ileriYon(g.yaw, g.pitch), r = D.isinHarita(bas, d, 120), t = r ? r.t : 120; efekt.sarjCizgisi('k' + k.no, bas, [bas[0] + d[0] * t, bas[1] + d[1] * t, bas[2] + d[2] * t], 0.6); }
    } else efekt.sarjBitir('k' + k.no);
  }
}

// ---------- kamera ----------
const _f = new THREE.Vector3(), _k = new THREE.Vector3(), _bak = new THREE.Vector3();
function kameraGuncelle(dt) {
  const b = G.ben;
  geriPitch *= Math.exp(-8 * dt); geriYaw *= Math.exp(-8 * dt);
  hasarSarsinti = Math.max(0, hasarSarsinti - dt * 2.5);
  const M = G.mac;
  if (!b || !M?.basladi || G.durum === 'sonuc') {
    // geri sayım ve sonuç: haritanın üstünde süzülen kamera
    const t = simdi() * 0.05, s = G.harita?.sinir || { x0: -20, x1: 20, z0: -15, z1: 15 };
    const tv = G.harita?.ortam?.tavanli, f = tv ? 0.36 : 0.55;
    const rx = (s.x1 - s.x0) * f, rz = (s.z1 - s.z0) * f;
    kamera.position.set(Math.cos(t) * rx, (tv ? 4.3 : 11), Math.sin(t) * rz);
    kamera.lookAt(0, 1, 0);
    fovAyarla(95);
    return;
  }
  gozY += ((b.kayma > 0 ? 0.9 : b.egik ? 1.02 : 1.62) - gozY) * Math.min(1, dt * 12);
  gozOfset *= Math.exp(-14 * dt);
  inis *= Math.exp(-9 * dt);
  const yatay = Math.hypot(b.hiz[0], b.hiz[2]);
  if (b.yerde && yatay > 0.5) kafaFaz += dt * yatay * 1.9;
  const salla = Math.sin(kafaFaz * 2) * 0.028 * Math.min(1, yatay / 5) * (1 - S.ads * 0.8) * (b.kayma > 0 ? 0 : 1);
  izleYazi = '';
  if (b.canli && b.nesne) {
    // eşyaya dönüşmüş saklanan: üçüncü şahıs kamera (kendini görür), duvara girmez
    const hh = tipBoyut(b.nesne.t, b.nesne.o)[1];
    const hedef = [b.poz[0], b.poz[1] + Math.max(0.45, hh * 0.85), b.poz[2]];
    const f = ileriYon(b.yaw, b.pitch), geri = [-f[0], -f[1], -f[2]], L = 2.3 + hh;
    const hm = D.isinHarita(hedef, geri, L);
    const u = hm ? Math.max(0.35, hm.t - 0.25) : L;
    kamera.position.set(hedef[0] + geri[0] * u, hedef[1] + geri[1] * u, hedef[2] + geri[2] * u);
    kamera.rotation.set(b.pitch, b.yaw, 0);
  } else if (b.canli || !olumDurum) {
    kamera.position.set(b.poz[0], b.poz[1] + gozY + gozOfset - inis + salla, b.poz[2]);
    kamera.rotation.set(b.pitch + geriPitch, b.yaw + geriYaw, b.kayma > 0 ? 0.06 : 0);
  } else if (izleyiciMi(b) && simdi() - olumDurum.t0 > 2.2 && izleKamera(dt)) {
    // izleyici: tur bitene kadar canlı bir oyuncuyu arkasından izle
  } else {
    const od = olumDurum, t = simdi() - od.t0;
    const merkez = _k.set(od.poz[0], od.poz[1] + 0.8, od.poz[2]);
    const katil = od.katil != null ? G.kisiler.get(od.katil) : null;
    let yx = Math.sin(b.yaw), yz = Math.cos(b.yaw);
    if (katil && katil.canli) { const dx = merkez.x - katil.gp.x, dz = merkez.z - katil.gp.z, L = Math.hypot(dx, dz) || 1; yx = dx / L; yz = dz / L; }
    const yon = normal([yx * 0.75, 0.66, yz * 0.75]);
    const hm = D.isinHarita([merkez.x, merkez.y, merkez.z], yon, 4.2);
    const uz = hm ? Math.max(0.6, hm.t - 0.3) : 4.2;
    const hedef = new THREE.Vector3(merkez.x + yon[0] * uz, merkez.y + yon[1] * uz, merkez.z + yon[2] * uz);
    if (t < 0.05) kamera.position.copy(od.kamBas);
    kamera.position.lerp(hedef, 1 - Math.exp(-3.5 * dt));
    const k2 = kenet((t - 1.0) / 1.2, 0, 1);
    _bak.copy(merkez);
    if (katil && katil.canli) _bak.lerp(_f.set(katil.gp.x, katil.gp.y + 1.4, katil.gp.z), k2 * 0.6);
    kamera.lookAt(_bak);
    ui.olum(true, undefined, false, (od.sure ?? SABIT.OLUM_SURE) - t);
  }
  const ss = efekt.sarsinti * 0.12 + hasarSarsinti * 0.02;
  if (ss > 0) { kamera.position.x += (Math.random() - 0.5) * ss; kamera.position.y += (Math.random() - 0.5) * ss; kamera.rotation.z += (Math.random() - 0.5) * ss * 0.3; }
  const s = SILAH[S.id];
  const zoom = 1 + ((s?.zoom ?? 0.85) - 1) * S.ads;
  fovAyarla(ayar.fov * zoom + S.kos * 6);
  kamera.getWorldDirection(_f);
  ses.dinleyici(kamera.position, _f);
}
// ---------- saklambaç: flaş (G), rastgele eşya (R), izleyici ----------
const saklananMi = () => modDurum().id === 'saklambac' && G.ben?.takim === 'm' && !!G.ben?.canli && !!G.mac?.basladi;
export function flasKalan() {
  const b = G.ben, hz = modDurum().fh?.[b?.no];
  return hz == null ? null : Math.max(0, hz - zSimdi());
}
function flasAt() {
  if (!saklananMi()) return;
  if (modDurum().faz !== 'av') { ui.ipucu('Flaş av başlayınca kullanılabilir', 1.4); return; }
  const k = flasKalan();
  if (k > 0) { ui.ipucu(`Flaş ${Math.ceil(k)} sn sonra hazır`, 1.2); return; }
  const m = { k: 'fl' };
  if (K.evMi()) G.mod?.mesaj(G.ben, m); else G.ag?.yay(m);
}
function rastgeleEsya() {
  const f = modDurum().faz;
  if (f !== 'hazirlik' && f !== 'av') return;
  const m = { k: 'nr' };
  if (K.evMi()) G.mod?.mesaj(G.ben, m); else G.ag?.yay(m);
  ses.tik?.();
}
// arayanlar saklambaçta av sırasında yeniden doğar: onlar izleyici değil
function izleyiciMi(k) {
  const d = modDurum();
  return !!d.izle && !(d.id === 'saklambac' && k?.takim === 'k' && d.faz === 'av');
}
// flaş patladı: görsel + ses; arayan ben isem ve flaşı görüyorsam gözüm kamaşır ve sersemlerim
let flasEtki = null;
const sersem = () => { if (!flasEtki) return 0; const t = simdi() - flasEtki.t0; return t > flasEtki.sersem ? 0 : flasEtki.guc * (1 - t / flasEtki.sersem); };
function flasUygula(o) {
  const p = o.p, kisi = G.kisiler.get(o.no);
  efekt.flasPatlat?.(p);
  ses.flas?.(p);
  if (kisi) { kisi.kacisBitis = simdi() + 3.5; kisi.kilit = false; }
  const b = G.ben;
  if (b && o.no === b.no) { b.kilit = false; ui.duyuru('FLAŞ!', 'KAÇ!'); return; }
  if (!b?.canli || b.takim !== 'k') return;
  const goz = kamera.position.toArray();
  const dx = p[0] - goz[0], dy = p[1] - goz[1], dz = p[2] - goz[2], d = Math.hypot(dx, dy, dz);
  if (d > 12) return;
  const hm = D.isinHarita(goz, [dx / d, dy / d, dz / d], d - 0.3);
  if (hm) return; // arada duvar var
  const f = kamera.getWorldDirection(_f), bakis = (f.x * dx + f.y * dy + f.z * dz) / d;
  const guc = Math.min(1, (bakis > 0.2 ? 1 : 0.45) * (1.15 - d / 12));
  flasEtki = { t0: simdi(), guc, kor: 0.8 + 2.8 * guc, sersem: 1 + 2.2 * guc };
  ses.cinlama?.(guc);
}

// ---------- oyun içi kısayollar: silah menüsü (B), takım değiştir (M) ----------
export function silahSecilebilir() {
  const b = G.ben;
  return modBilgi().donanimSecimi !== false && !(modDurum().id === 'salgin' && b?.takim === 'k');
}
// silah menüsü: seçim bir sonraki doğuşta geçerli; ölüyken ya da yaşarken açılabilir
export function silahMenusu(ac = !ui.donanimAcik()) {
  if (G.durum !== 'mac' || !G.ben) return;
  if (ac && !silahSecilebilir()) { ui.ipucu(modDurum().id === 'salgin' ? 'Enfekteler yalnızca bıçak kullanır' : 'Bu modda silahları oyun verir', 2); return; }
  ui.donanimGoster(ac, G.mac?.basladi ? (G.ben.canli ? 'Yeni silahın bir sonraki doğuşta gelir · kapat: B' : 'Doğunca bu silahlarla başlarsın · kapat: B') : '');
}
export function oyundaTakim() {
  const b = G.ben;
  if (G.durum !== 'mac' || !b || !G.mac) return;
  if (!K.takimSecimli()) { ui.ipucu('Bu modda takımları oyun belirler', 2); return; }
  const t = b.takim === 'k' ? 'm' : 'k';
  if (K.evMi()) { const r = K.oyundaTakimDegis(b, t); if (r) { ui.ipucu(r, 3); return; } }
  else G.ag?.yay({ k: 'tkO', t });
  ui.ipucu(`${takimBilgi(t).ad} takımına geçiyorsun`, 2);
  ses.tik?.();
}
function kisayolYazi() {
  if (dokunAcikMi()) return (silahSecilebilir() || K.takimSecimli()) ? 'Alttaki düğmelerle silahını ya da takımını değiştirebilirsin' : '';
  const l = [];
  if (silahSecilebilir()) l.push('<kbd>B</kbd> silah değiştir');
  if (K.takimSecimli()) l.push('<kbd>M</kbd> takım değiştir');
  l.push('<kbd>ESC</kbd> menü');
  return l.join(' · ');
}

// ---------- izleyici ----------
let izlenen = null, izleYazi = '';
function izlenecekler() {
  const b = G.ben;
  const l = [...G.kisiler.values()].filter(k => !k.ben && k.canli && k.gp && k.gp.y > -30);
  const ayni = l.filter(k => b?.takim && k.takim === b.takim);
  return ayni.length ? ayni : l;
}
function izleSonraki() {
  const l = izlenecekler();
  if (!l.length) { izlenen = null; return; }
  const i = l.findIndex(k => k.no === izlenen);
  izlenen = l[(i + 1) % l.length].no;
}
function izleKamera(dt) {
  let h = izlenen != null ? G.kisiler.get(izlenen) : null;
  if (!h || !h.canli) { izleSonraki(); h = izlenen != null ? G.kisiler.get(izlenen) : null; }
  if (!h) return false;
  const g = h.gp, ust = h.nesne ? 0.9 : 1.65;
  const bas = [g.x, g.y + ust, g.z], geri = normal([Math.sin(g.yaw), 0.42, Math.cos(g.yaw)]);
  const hm = D.isinHarita(bas, geri, 3.4), u = hm ? Math.max(0.5, hm.t - 0.3) : 3.4;
  _k.set(bas[0] + geri[0] * u, bas[1] + geri[1] * u, bas[2] + geri[2] * u);
  kamera.position.lerp(_k, 1 - Math.exp(-7 * dt));
  kamera.lookAt(g.x - Math.sin(g.yaw) * 4, g.y + ust - 0.2, g.z - Math.cos(g.yaw) * 4);
  ui.olum(false);
  izleYazi = `İZLİYORSUN: ${h.ad} · sol tık: sonraki`;
  return true;
}
function fovAyarla(yatay) {
  const dikey = 2 * Math.atan(Math.tan(yatay * Math.PI / 360) / kamera.aspect) * 180 / Math.PI;
  if (Math.abs(kamera.fov - dikey) > 0.01) { kamera.fov = dikey; kamera.updateProjectionMatrix(); }
}

// ---------- HUD ----------
// yakın dövüşte önümüzde erişim içinde bir rakip var mı (vuruş testinin aynısı)
function menzildeMi(y) {
  const b = G.ben, o = goz(), f = ileriYon(b.yaw, b.pitch);
  for (const k of G.kisiler.values()) {
    if (k.ben || !k.canli || !K.dusmanMi(b, k)) continue;
    const c = [k.gp.x, k.gp.y + 0.95, k.gp.z];
    const d = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], L = Math.hypot(...d);
    if (L > y.menzil + 0.45) continue;
    const cosA = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / (L || 1);
    if (L > 1.1 && Math.acos(kenet(cosA, -1, 1)) > y.aci + 0.3) continue;
    if (D.gorusVar(o, c)) return true;
  }
  return false;
}
// moda göre üst orta skor alanı (null: varsayılan skor)
const zSimdi = () => G.rol === 'konuk' ? simdi() + (G.ofs ?? 0) : G.Z;
const modKalan = () => (modDurum().bitisZ ?? 0) - zSimdi();
const sureYaz = (sn) => { sn = Math.max(0, Math.ceil(sn)); return `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`; };
function modUstOrta(M, b) {
  const d = modDurum();
  if (!M.basladi) return null;
  const kalanMac = Math.max(0, M.sonZ - zSimdi());
  if (d.id === 'silahYarisi') {
    const sv = b.seviye | 0, sid = SILAH_SIRASI[sv], sonraki = SILAH_SIRASI[sv + 1];
    let lider = null; for (const k of G.kisiler.values()) if (!lider || (k.seviye | 0) > (lider.seviye | 0)) lider = k;
    const merdiven = SILAH_SIRASI.map((id, i) => `<i class="${i < sv ? 'gecti' : i === sv ? 'simdi' : ''}"><img src="${simge(id, 'beyaz')}" alt=""></i>`).join('');
    return `<div class="svUst"><div class="skorBen">${sv + 1}<small>/${SON_SEVIYE + 1}</small></div><div class="svAd"><b>${SILAH[sid]?.ad || ''}</b>${sonraki ? `<span>sonra: ${SILAH[sonraki].ad}</span>` : '<span>son silah: bıçakla bitir!</span>'}</div></div>
      <div class="svMerdiven">${merdiven}</div>
      <div class="skorAlt"><span class="zaman">${sureYaz(kalanMac)}</span>${lider && !lider.ben ? `<span class="lider">LİDER: ${kacisH(lider.ad)} ${(lider.seviye | 0) + 1}/${SON_SEVIYE + 1}</span>` : ''}</div>`;
  }
  if (d.id === 'eleme') {
    const sk = d.skor || { k: 0, m: 0 }, c = d.canli || { k: 0, m: 0 };
    const faz = d.faz === 'hazir' ? `HAZIR OL ${Math.max(0, Math.ceil(modKalan()))}` : d.faz === 'turSonu' ? 'TUR BİTTİ' : sureYaz(modKalan());
    const nokta = (n, t) => Array.from({ length: Math.min(8, n) }, () => `<i class="${t}"></i>`).join('');
    return `<div class="takimSkor"><b class="k${b.takim === 'k' ? ' benim' : ''}">${sk.k}</b><span class="zaman">${faz}</span><b class="m${b.takim === 'm' ? ' benim' : ''}">${sk.m}</b></div>
      <div class="canlilar"><span>${nokta(c.k, 'k')}</span><span>${nokta(c.m, 'm')}</span></div>
      <div class="skorAlt"><span>${d.tur || 1}. TUR · İLK ${d.hedef} TURU ALAN KAZANIR${d.yerDegis ? ' · TARAFLAR DEĞİŞTİ' : ''}</span></div>`;
  }
  if (d.id === 'salgin') {
    const n = d.sayi || { k: 0, m: 0 }, ek = takimBilgi('k'), hk = takimBilgi('m');
    const alt = d.faz === 'bekle' ? `SALGIN ${Math.max(0, Math.ceil(modKalan()))} SN SONRA BAŞLIYOR` : b.takim === 'k' ? 'ENFEKTESİN · HEPSİNİ YAKALA' : 'HAYATTA KAL';
    return `<div class="takimSkor"><b style="background:${ek.renk}" class="${b.takim === 'k' ? 'benim' : ''}">${n.k}</b><span class="zaman">${sureYaz(kalanMac)}</span><b style="background:${hk.renk}" class="${b.takim === 'm' ? 'benim' : ''}">${n.m}</b></div>
      <div class="skorAlt"><span>${ek.ad.toLocaleUpperCase('tr')} · ${hk.ad.toLocaleUpperCase('tr')}</span><span class="lider">${alt}</span></div>`;
  }
  if (d.id === 'saklambac') {
    const rol = takimBilgi(b.takim || 'm');
    const faz = d.faz === 'hazirlik' ? 'SAKLANMA' : d.faz === 'av' ? 'AV' : 'TUR BİTTİ';
    return `<div class="skorBen">${d.kalan ?? 0}<small> saklanan</small></div>
      <div class="skorAlt"><span class="zaman">${d.faz === 'turSonu' ? '—' : sureYaz(modKalan())}</span><span>${faz} · ${d.tur || 1}/${d.turSayi || 1}. TUR</span><span class="lider" style="color:${rol.renk}">${rol.ad.toLocaleUpperCase('tr')}SIN · ${b.les} PUAN</span></div>`;
  }
  return null;
}
const kacisH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function modIpucuYazi(b) {
  if (izleYazi && !b.canli) return izleYazi;
  const d = modDurum();
  if (!b.canli || !G.mac?.basladi) return '';
  if (d.id === 'saklambac') {
    if (b.takim === 'm') {
      if (d.faz !== 'hazirlik' && d.faz !== 'av') return '';
      const bak = G.nesneAlani.bakilan(kamera.position.toArray(), kamera.getWorldDirection(_f).toArray(), b.nesne ? 8 : 5.5);
      const e = bak ? `<kbd>E</kbd> ${NESNE_TIPLERI[bak.tip].ad} ol` : `<kbd>E</kbd> bir eşyaya bakıp dönüş`;
      const fk = flasKalan();
      const fl = d.faz === 'av' ? ` · <kbd>G</kbd> flaş${fk > 0 ? ` (${Math.ceil(fk)} sn)` : ' HAZIR'}` : '';
      return `${e} · <kbd>R</kbd> başka eşya · <kbd>F</kbd> ${b.kilit ? 'kilitli (yürüyünce açılır)' : 'kilitle'}${fl}${b.nesne ? ` · şu an: ${NESNE_TIPLERI[b.nesne.t].ad}` : ''}`;
    }
    return d.faz === 'av' ? 'Şüpheli eşyaya ateş et · saklananlar flaş patlatabilir' : '';
  }
  if (d.id === 'salgin' && b.takim === 'k') return 'Bıçakla yakala · %15 daha hızlısın · ölürsen yeniden doğarsın';
  if (d.id === 'salgin' && d.faz === 'bekle') return 'Dağıl ve iyi bir yer bul: salgın birazdan başlıyor';
  return '';
}
function hudGuncelle(dt) {
  const b = G.ben, M = G.mac;
  if (!b || !M) return;
  gorunenCan += (Math.max(0, b.can) - gorunenCan) * Math.min(1, dt * 6);
  ui.can(b.canli ? gorunenCan : 45);
  ses.setCan(b.canli ? gorunenCan : 100);
  // can düşünce yalnızca üç kalp atışı (sürekli tekrar etmez)
  if (b.canli && b.can < 38) { if (kalpSay < 3) { kalpT -= dt; if (kalpT <= 0) { kalpT = 0.85; kalpSay++; ses.kalp(); } } } else if (!b.canli || b.can > 55) { kalpT = 0; kalpSay = 0; }
  const s = SILAH[S.id];
  const yakin = s && (s.tur === 'yakin' || s.tur === 'yumruk');
  const px = Math.tan(dagilma()) / Math.tan(kamera.fov * Math.PI / 360) * (innerHeight / 2);
  ui.nisangah(b.canli && M.basladi && S.ads < 0.55 && S.kos < 0.5, yakin ? 2 : Math.min(60, px + el.geri * 6), yakin, yakin && s.yakin && menzildeMi(s.yakin));
  if (b.nesne && NESNE_TIPLERI[b.nesne.t]) ui.mermi({ ad: NESNE_TIPLERI[b.nesne.t].ad.toLocaleUpperCase('tr'), sayi: '', alt: b.kilit ? 'KİLİTLİ' : '' });
  else if (silahsizMi(b)) ui.mermi({ ad: 'SAKLANAN', sayi: '', alt: '' });
  else ui.mermi(hudBilgi());
  const durbun = b.canli && s?.durbun && S.ads > 0.9;
  ui.durbun(durbun); el.gizle(durbun || silahsizMi(b) || !!b.nesne || !b.canli); ui.nokta(b.canli && !durbun ? (el.nokta || 0) : 0);
  // yay ve mızrağın nişangâhı yok: nişan alırken ortada nokta ve ince halka
  const nisansiz = s && (s.tutus === 'yay' || s.tutus === 'mizrak');
  ui.adsNokta(b.canli && M.basladi && nisansiz ? Math.max(0, Math.min(1, (S.ads - 0.35) / 0.4)) : 0);
  // skor ve süre
  const kalan = Math.max(0, M.sonZ - (G.rol === 'konuk' ? simdi() + (G.ofs ?? 0) : G.Z));
  const takim = K.takimli();
  let lider = null;
  for (const k of G.kisiler.values()) if (!lider || k.les > lider.les) lider = k;
  const ozel = modUstOrta(M, b);
  if (ozel) ui.ustOrtaHtml(ozel);
  else ui.skor({
    takim, benLes: b.les, sinir: G.oda.sinir, kalan: M.basladi ? kalan : null,
    lider: lider && lider.les > 0 && !lider.ben ? lider.ad : '', liderLes: lider?.les ?? 0,
    tk: M.takimLes, benTakim: b.takim,
  });
  // moda özel ipucu satırı ve arayanların kör perdesi
  ui.modIpucu(modIpucuYazi(b));
  // flaş: beyaz perde (gözü kamaşan arayan)
  let fo = 0;
  if (flasEtki) { const t = simdi() - flasEtki.t0; fo = t < flasEtki.kor ? Math.min(1, flasEtki.guc * 1.15) * (t < flasEtki.kor * 0.45 ? 1 : 1 - (t - flasEtki.kor * 0.45) / (flasEtki.kor * 0.55)) : 0; if (t > Math.max(flasEtki.kor, flasEtki.sersem)) flasEtki = null; }
  ui.flasPerde(fo);
  const kor = korMu(b) && b.canli;
  ui.korPerde(kor, kor ? `<b>GÖZLERİN KAPALI</b><span>Saklananlar gizleniyor</span><em>${Math.max(0, Math.ceil(modKalan()))}</em>` : '');
  ui.oda(G.ag?.acik ? G.ag.kod : '', [...G.kisiler.values()].filter(k => !k.bot).length);
  const liste = [...G.kisiler.values()].sort((a, c) => (takim ? (a.takim || '').localeCompare(c.takim || '') : 0) || c.les - a.les || a.olum - c.olum);
  const md = modDurum();
  const sv = md.id === 'silahYarisi';
  if (sv) liste.sort((a, c) => (c.seviye | 0) - (a.seviye | 0) || c.les - a.les);
  const baslik = md.id === 'eleme' ? `KIRMIZI ${M.takimLes.k} · ${M.takimLes.m} MAVİ · ${md.tur || 1}. TUR` : md.id === 'salgin' ? `ENFEKTE ${md.sayi?.k ?? 0} · ${md.sayi?.m ?? 0} HAYATTA KALAN`
    : md.id === 'saklambac' ? `SAKLAMBAÇ · ${md.tur || 1}/${md.turSayi || 1}. TUR` : takim ? `KIRMIZI ${M.takimLes.k} · ${M.takimLes.m} MAVİ` : 'SKOR TABLOSU';
  ui.skorTablosu(tabBasili && G.durum === 'mac', liste.map(k => ({ ad: k.ad + (sv ? ` · ${(k.seviye | 0) + 1}/${SON_SEVIYE + 1}` : md.id === 'saklambac' && k.takim ? ` · ${takimBilgi(k.takim).ad}` : ''), renk: gorunenRenk(k), les: k.les, olum: k.olum, bot: k.bot, ben: k.ben, takim: k.takim })), baslik);
  if (!M.basladi) {
    const kalanBas = M.basZ - (G.rol === 'konuk' ? simdi() + (G.ofs ?? 0) : G.Z);
    ui.geriSayim(Math.max(0, kalanBas));
  } else ui.geriSayim(null);
}

// ---------- ana döngü ----------
let sonZaman = simdi(), sonCizim = simdi();
try {
  const isci = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},50)'], { type: 'text/javascript' })));
  isci.onmessage = () => {
    if (simdi() - sonCizim < 0.25) return;
    const t = simdi(), dt = Math.min(0.25, t - sonZaman); sonZaman = t;
    adim(dt);
  };
} catch { }
function dongu() {
  requestAnimationFrame(dongu);
  const t = simdi(); sonCizim = t;
  const dt = Math.min(0.25, t - sonZaman); sonZaman = t;
  fpsBakim(t - (dongu.onceki ?? t)); dongu.onceki = t;
  ucuzBakim(dt);
  adim(dt);
  ui.adim(Math.min(0.05, dt));
  ciz();
}

// ---------- menü vitrini: karakterler silahlarıyla otoparkta ----------
let vitrin = null;
const VITRIN = [
  ['k_kahraman', 'servisTabancasi', [2.45, 3.55], 0.34],
  ['k_kovboy', 'kurmali', [3.5, 4.6], 0.22],
  ['k_sovalye', 'kilic', [4.55, 3.5], 0.08],
  ['k_android', 'lazer', [5.6, 4.55], -0.06],
  ['k_savasci', 'balta', [6.65, 3.5], -0.2],
  ['k_gezgin', 'kisaYay', [7.7, 4.6], -0.36],
];
export function vitrinKur() {
  if (vitrin || !karakterVar('k_kahraman')) return;
  if (G.haritaId !== 'otopark') haritaYukle('otopark');
  const g = new THREE.Group(); sahne.add(g);
  const kisiler = VITRIN.map(([kr, sid, p, yaw], i) => {
    const m = karakterYap('', '#ffffff', kr);
    m.userData.etiket.visible = false;
    if (m.userData.halka) m.userData.halka.visible = false;
    m.position.set(p[0], 0, p[1]); m.rotation.y = Math.PI + yaw;
    m.userData.silahAyarla(sid);
    g.add(m);
    return { m, faz: i * 1.37 };
  });
  // vitrin ışıkları: sıcak ana ışık ve soğuk arka ışık
  const ana = new THREE.SpotLight(0xffe2c0, 70, 16, 0.7, 0.55, 1.6); ana.position.set(1.5, 4.8, 9.5); ana.target.position.set(5.0, 1.0, 4.0);
  ana.castShadow = true; ana.shadow.mapSize.set(1024, 1024); ana.shadow.bias = -0.0006; ana.shadow.normalBias = 0.02;
  const arka = new THREE.SpotLight(0x7fb4ff, 55, 14, 0.75, 0.6, 1.6); arka.position.set(5.5, 4.4, 0.2); arka.target.position.set(4.5, 1.2, 4.2);
  g.add(ana, ana.target, arka, arka.target);
  vitrin = { g, kisiler, t: 0 };
}
export function vitrinKaldir() {
  if (!vitrin) return;
  sahne.remove(vitrin.g);
  vitrin.g.traverse(o => { if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } });
  vitrin = null;
}
let vitrinOzel = null;
function vitrinAdim(dt) {
  const V = vitrin; V.t += dt;
  for (const k of V.kisiler) k.m.userData.guncelle(dt, { hiz: 0, pitch: -0.12 + Math.sin(V.t * 0.7 + k.faz) * 0.05, yerde: true });
  const t = V.t;
  if (vitrinOzel) { kamera.position.set(...vitrinOzel[0]); kamera.lookAt(...vitrinOzel[1]); fovAyarla(vitrinOzel[2]); return; }
  kamera.position.set(3.2 + Math.sin(t * 0.11) * 0.4, 1.42 + Math.sin(t * 0.17) * 0.05, 11.2 + Math.cos(t * 0.09) * 0.15);
  kamera.lookAt(2.55 + Math.sin(t * 0.13) * 0.1, 1.05, 3.9);
  fovAyarla(84);
}

let menuT = 0;
function adim(gercekDt) {
  const dt = Math.min(0.05, gercekDt);
  if ((G.durum === 'menu' || G.durum === 'lobi') && vitrin) {
    menuT += dt;
    vitrinAdim(dt);
    efekt.adim(dt);
    G.harita?.guncelle?.(dt, menuT, sahne, G.kisiler);
    if (G.durum === 'lobi' && K.evMi()) { G.Z += gercekDt; K.evGuncelle(gercekDt); }
    else if (G.durum === 'lobi') G.Z += gercekDt;
    return;
  }
  if (G.durum === 'menu' || G.durum === 'lobi') {
    menuT += dt;
    const a = menuT * 0.06, s = G.harita?.sinir || { x0: -22, x1: 22, z0: -16, z1: 16 };
    const tavan = G.harita?.ortam?.tavanli, f = tavan ? 0.36 : 0.55;
    kamera.position.set(Math.cos(a) * (s.x1 - s.x0) * f, tavan ? 4.4 : 10.5, Math.sin(a) * (s.z1 - s.z0) * f);
    kamera.lookAt(0, tavan ? 1.6 : 1.2, 0);
    fovAyarla(95);
    efekt.adim(dt);
    G.harita?.guncelle?.(dt, menuT, sahne, G.kisiler);
    if (G.durum === 'lobi' && K.evMi()) { G.Z += gercekDt; K.evGuncelle(gercekDt); }
    else if (G.durum === 'lobi') G.Z += gercekDt;
    return;
  }
  if (G.rol === 'tek' && duraklatildi && G.durum === 'mac') return;
  G.Z += gercekDt;
  const b = G.ben;
  const oynuyor = b && b.canli && !duraklatildi && (kilitli || kilitsiz) && !sohbetAcik && G.durum === 'mac';
  if (b && b.canli) { if (oynuyor) yerelGirdi(); else { b.istek = [0, 0, 0]; b.kosuyor = false; } }
  birikim = Math.min(0.1, birikim + gercekDt);
  let n = 0;
  while (birikim >= ADIM && n < 12) {
    birikim -= ADIM; n++;
    if (b && b.canli) govdeAdim(b, ADIM);
    if (K.evMi()) for (const k of G.kisiler.values()) if (k.bot && k.canli) govdeAdim(k, ADIM);
  }
  if (b && !b.canli && b.nesneGorsel) b.nesneGorsel.visible = false;
  if (b && b.canli) {
    const girdi = { sol: solBasili, sag: sagBasili, solBas: kenar.solBas, solBirak: kenar.solBirak, sagBas: kenar.sagBas, R: kenar.R, V: kenar.V };
    if (oynuyor && !sanalImlecAcik() && !silahsizMi(b) && !donukMu(b) && !b.nesne) silahGuncelle(gercekDt, girdi);
    else { S.ads += (0 - S.ads) * Math.min(1, dt * 12); }
    const yatay = Math.hypot(b.hiz[0], b.hiz[2]);
    if (b.yerde && !b.egik && yatay > 1.5) { adimM += yatay * dt; if (adimM > (b.kosuyor ? 2.7 : 2.2)) { adimM = 0; ses.adim(null, 0.18); } }
    b.silah = S.id;
    if (b.nesneGorsel) { b.nesneGorsel.visible = true; b.nesneGorsel.position.set(b.poz[0], b.poz[1], b.poz[2]); b.nesneGorsel.rotation.y = b.kilit ? b.nesneYaw : b.yaw; }
    // ray şarjı kendi ekranımda
    if (S.sarjiyor) { const o = goz(), d = ileriYon(b.yaw, b.pitch), r = D.isinHarita(o, d, 120); const bas = [o[0] + Math.cos(b.yaw) * 0.12 + d[0] * 0.6, o[1] - 0.1, o[2] - Math.sin(b.yaw) * 0.12 + d[2] * 0.6]; efekt.sarjCizgisi('ben', bas, [o[0] + d[0] * (r?.t ?? 120), o[1] + d[1] * (r?.t ?? 120), o[2] + d[2] * (r?.t ?? 120)], S.sarj); }
  }
  for (const key in kenar) kenar[key] = false;
  // mermiler
  G.mermiler.adim(dt, K.evMi() ? K.mermiCarpKurucu : mermiCarpGorsel, K.evMi() ? K.mermiOlayKurucu : mermiOlayGorsel);
  if (K.evMi()) K.evGuncelle(gercekDt);
  if (G.rol === 'konuk' && b) {
    gonderT -= gercekDt;
    if (gonderT <= 0) { gonderT = 0.05; G.ag.yay({ k: 'p', d: [r2(b.poz[0]), r2(b.poz[1]), r2(b.poz[2]), r3(K.gonderYaw(b)), r3(b.pitch), K.bayrak(b), silahNo(S.id)], dg: b.dogusNo }); }
  }
  uzaklariGuncelle(dt);
  efekt.adim(dt);
  G.harita?.guncelle?.(dt, G.Z, sahne, G.kisiler);
  kameraGuncelle(dt);
  if (b) el.guncelle(dt, elDurumu(b, inis));
  hudGuncelle(dt);
}

function mermiCarpGorsel(a, c, o) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d);
  if (L < 1e-6) return null;
  const n = [d[0] / L, d[1] / L, d[2] / L];
  const hm = D.isinHarita(a, n, L);
  if (!hm) return null;
  return { nokta: [a[0] + n[0] * hm.t, a[1] + n[1] * hm.t, a[2] + n[2] * hm.t], n: hm.n, yon: n, kutu: hm.kutu };
}
function mermiOlayGorsel(o, c) {
  if (o.tip === 'plazma') { G.mermiler.sil(o.id); plazmaGorsel(c.nokta); return; }
  G.mermiler.saplan(o.id, c.nokta, c.yon || o.hiz, false);
  efekt.toz(c.nokta); ses.saplan(c.nokta);
}

let suAltiEl = null, suAltiDurum = false;
function suAltiKontrol() {
  suAltiEl ??= document.getElementById('suAlti');
  const p = kamera.position, b = D.bolgede(p.x, p.y, p.z, 'su');
  const alt = !!(b && p.y < b.yuzey) && G.durum === 'mac';
  if (alt !== suAltiDurum) { suAltiDurum = alt; suAltiEl?.classList.toggle('acik', alt); }
}
function ciz() {
  if (HAFIF && G.durum !== 'mac') return; // hafif sürümde menüler resimli arka planla: 3B çizim yok
  if (HAFIF && !baglamKayip) { malzemeTara(sahne, true); malzemeTara(el.sahne, true); } // ağır (PBR) gölgelendirici hiç derlenmesin
  if (baglamKayip) return;
  suAltiKontrol();
  sonIslem.ciz(G.durum === 'mac' && G.ben && G.ben.canli && G.mac?.basladi);
}
function boyutla() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h; kamera.updateProjectionMatrix();
  el.boyut(w, h);
  sonIslem.boyut(w, h);
}
addEventListener('resize', boyutla);

// ---------- lobi ve maç akışı ----------
const varsayilanOda = () => ({ mod: 'tek', botK: 1, botM: 2, harita: 'rastgele', donemler: ['yakin', 'ilkel', 'ikinci', 'modern', 'uzay'], kapali: [], sinir: 20, sure: 10, dostAtesi: false, bot: 0, zorluk: 'orta', paket: 'kaos' });

export function lobiGonder() {
  if (G.rol === 'ev') {
    const l = [...G.kisiler.values()].map(k => [k.no, k.ad, k.renk, k.hazir ? 1 : 0, k.takim, k.bot ? 1 : 0, k.kr]);
    K.yay({ k: 'lobi', oda: G.oda, l, d: G.durum });
  }
  G.ui.lobiGuncelle?.();
}
function lobiUygula(m) {
  if (m.oda) G.oda = m.oda;
  // 'lobiDon' kaçtıysa ya da geç geldiyse: kurucu lobideyken gelen oda bilgisi konuğu da lobiye alır
  if (m.d === 'lobi' && (G.durum === 'sonuc' || G.durum === 'mac') && G.rol === 'konuk') { lobiyeGec(); }
  if (Array.isArray(m.l)) for (const [no, ad, renk, hz, tk, bot, kr] of m.l) {
    let k = G.kisiler.get(no);
    if (!k) k = kisiYap(no, temizAd(ad), renk, bot, no === G.ag?.no, kr);
    else if (kr && kr !== k.kr) karakterDegis(k, kr);
    k.hazir = !!hz; k.takim = tk || null;
    if (k.model) k.model.userData.renkAyarla(gorunenRenk(k));
  }
  G.ui.lobiGuncelle?.();
}

export function odaAyarla(yama) {
  if (!K.evMi()) return;
  const eskiMod = G.oda.mod;
  Object.assign(G.oda, yama);
  if ('mod' in yama && yama.mod !== eskiMod) {
    for (const k of G.kisiler.values()) if (k.bot) k.takim = null;
    K.takimlariDengele(true);
    if (K.takimSecimli()) K.takimBotlariHesapla();
    K.botlariEsitle();
    for (const k of G.kisiler.values()) k.model?.userData.renkAyarla(gorunenRenk(k));
  } else if ('bot' in yama || 'botK' in yama || 'botM' in yama) K.botlariEsitle();
  if (G.durum === 'mac' && ('sure' in yama || 'sinir' in yama || 'salginSure' in yama)) K.macAyarDegis(yama);
  ayar.oda = { ...G.oda }; ayarKaydet();
  lobiGonder();
}

export function lobiyeGec() {
  G.durum = 'lobi'; G.mac = null; G.modDurum = null;
  G.nesneAlani.temizle(); nesneleriSifirla(); izlenen = null;
  ui.korPerde(false); ui.modIpucu('');
  for (const k of G.kisiler.values()) { k.canli = false; if (k.model) k.model.visible = false; k.hazir = k.bot || k.ben; }
  efekt.sarjBitir('ben');
  ui.goster(false); ui.olum(false); ui.macSonu(false);
  if (document.pointerLockElement) document.exitPointerLock();
  G.mermiler.temizle();
  // maçtan dönünce vitrin sahnesini yeniden kur (kan ve parçalar temizlenir)
  if (!vitrin && karakterVar('k_kahraman')) { if (G.haritaId === 'otopark') haritaYukle('otopark'); vitrinKur(); }
  G.ui.ekran?.('lobi');
  lobiGonder();
}

// herkes: maçı başlat (kurucuda doğrudan, konukta 'basla' mesajıyla)
function macBasla(m) {
  if (m.oda) G.oda = m.oda;
  if (G.rol === 'konuk') G.modDurum = { id: G.oda?.mod || 'tek' };
  vitrinKaldir();
  haritaYukle(m.harita);
  ui.korPerde(false); ui.modIpucu(''); izlenen = null;
  if (Array.isArray(m.tk)) for (const [no, tk] of m.tk) { const k = G.kisiler.get(no); if (k) k.takim = tk; }
  for (const k of G.kisiler.values()) { k.les = 0; k.olum = 0; k.canli = false; if (k.model) { k.model.visible = false; k.model.userData.renkAyarla(gorunenRenk(k)); } }
  G.mac = { harita: m.harita, basZ: m.basZ, sonZ: m.sonZ, basladi: false, bitti: false, takimLes: { k: 0, m: 0 } };
  if (G.rol === 'konuk' && sayiMi(m.t)) { G.Z = m.t; G.ofs = m.t - simdi(); }
  G.durum = 'mac';
  olumDurum = null;
  ui.goster(true); ui.olum(false); ui.macSonu(false);
  el.renk(G.ben ? gorunenRenk(G.ben) : ayar.renk);
  donanimGonder();
  G.ui.ekran?.('mac');
  if (silahSecilebilir()) ui.donanimGoster(true);
  kilitle(false);
}

export function macBaslatKurucuya() {
  if (!K.evMi()) return;
  const m = K.macBaslatKurucu();
  macBasla(m);
}

export function donanimSec(ana, yakin) {
  ayar.donanim = { ana, yakin }; ayarKaydet();
  if (G.ben) G.ben.donanim = { ana, yakin };
  donanimGonder();
}
function donanimGonder() {
  const b = G.ben; if (!b) return;
  b.donanim = { ...ayar.donanim };
  if (G.rol === 'konuk') G.ag.yay({ k: 'don', d: [b.donanim.ana, b.donanim.yakin] });
  else if (G.oda) K.donanimDuzelt(b);
}
export function acikSilahListesi() { return G.oda ? acikSilahlar(G.oda.donemler, G.oda.kapali) : []; }

export function hazirDegistir() {
  const b = G.ben; if (!b) return;
  b.hazir = !b.hazir;
  if (G.rol === 'konuk') G.ag.yay({ k: 'hz', v: b.hazir });
  lobiGonder();
}
export function takimDegistir(t) {
  const b = G.ben; if (!b || !K.takimSecimli()) return;
  if (G.rol === 'konuk') G.ag.yay({ k: 'tk', t });
  else { b.takim = t; lobiGonder(); }
}
export function karakterSec(kr) {
  if (!KARAKTER[kr]) return;
  ayar.karakter = kr; ayarKaydet();
  const b = G.ben; if (!b) return;
  b.kr = kr;
  if (G.rol === 'konuk') G.ag.yay({ k: 'kr', kr });
  else lobiGonder();
  G.ui.lobiGuncelle?.();
}
export function oyuncuTakimAyarla(no, t) {
  if (!K.evMi() || !K.takimSecimli() || (t !== 'k' && t !== 'm')) return;
  const k = G.kisiler.get(no); if (!k) return;
  if (k.bot) {
    const say = [...G.kisiler.values()].filter(x => x.bot && x.takim === t).length;
    if (say >= BOT_SINIR.takim) return;
  }
  k.takim = t; k.model?.userData.renkAyarla(gorunenRenk(k));
  if (k.bot) { const b = [...G.kisiler.values()].filter(x => x.bot); G.oda.botK = b.filter(x => x.takim === 'k').length; G.oda.botM = b.filter(x => x.takim === 'm').length; ayar.oda = { ...G.oda }; ayarKaydet(); }
  lobiGonder();
}
// takımlı modda bir takıma bot ekle (+1) ya da çıkar (-1)
export function takimBotDegis(t, d) {
  if (!K.evMi() || !K.takimSecimli()) return;
  const a = t === 'k' ? 'botK' : 'botM';
  const n = Math.max(0, Math.min(BOT_SINIR.takim, (G.oda[a] | 0) + d));
  if (n !== G.oda[a]) odaAyarla({ [a]: n });
}

// ---------- ağ ----------
const agIsleyici = {
  katildi(e) {
    const dolu = new Set([...G.kisiler.values()].filter(k => !k.bot).map(k => k.renk));
    if (!RENKLER.includes(e.renk) || dolu.has(e.renk)) e.renk = RENKLER.find(r => !dolu.has(r)) || RENKLER[e.no % RENKLER.length];
    const k = kisiYap(e.no, e.ad, e.renk, false, false);
    k.hazir = false;
    if (K.takimSecimli() && G.durum === 'lobi') k.takim = K.takimSec();
    K.yay({ k: 'geldi', no: e.no, ad: e.ad, renk: e.renk, bot: 0, tk: k.takim, kr: k.kr }, e.no);
    ui.ipucu(`${e.ad} odaya katıldı`);
    const macta = G.durum === 'mac' && G.mac && !G.mac.bitti;
    if (macta) {
      k.olumT = G.Z - SABIT.OLUM_SURE + 1.0;
      // ortadan katılan: mod durumunu ve (saklambaçta) eşyaları al
      setTimeout(() => { if (!G.mod || !G.kisiler.has(e.no)) return; G.mod.yeniOyuncu(k); K.gonder(e.no, { k: 'md', d: G.mod.durum() }); if (k.takim) K.yay({ k: 'tkd', no: k.no, t: k.takim }); }, 700);
    }
    setTimeout(lobiGonder, 50);
    return {
      liste: [...G.kisiler.values()].map(x => [x.no, x.ad, x.renk, x.bot ? 1 : 0, x.canli ? 1 : 0, x.les, x.olum, x.dogusNo, x.takim, x.hazir ? 1 : 0, x.kr]),
      oda: G.oda, t: r3(G.Z), durum: G.durum,
      mac: macta ? { harita: G.mac.harita, basZ: G.mac.basZ, sonZ: G.mac.sonZ, basladi: G.mac.basladi, tk: [G.mac.takimLes.k, G.mac.takimLes.m] } : null,
      harita: G.haritaId,
    };
  },
  gitti(e) { kisiSil(e.no); K.yay({ k: 'gitti', no: e.no }); ui.ipucu(`${e.ad} ayrıldı`); lobiGonder(); },
  al(m, no) { if (G.rol === 'ev') K.evAl(m, no); else if (G.rol === 'konuk') konukAl(m); },
  koptu(neden) { G.ui.cikis?.(HATA[neden] || HATA.kopuk); oyundanCik(); },
};

function temizle() {
  G.nesneAlani.temizle(); nesneleriSifirla(); G.modDurum = null; G.mod = null;
  for (const no of [...G.kisiler.keys()]) kisiSil(no);
  G.ben = null; G.mac = null; olumDurum = null;
  G.Z = 0; G.ofs = null; birikim = 0;
  efekt.hepsiniTemizle(); G.mermiler.temizle();
}

let simgelerHazir = false;
function simgeHazirla() { if (simgelerHazir) return; simgelerHazir = true; try { simgeleriUret(renderer, SILAHLAR.map(s => s.id), HAFIF ? { hazirla: (o) => malzemeTara(o, true), samples: 0 } : {}); } catch (e) { console.warn('simge', e); } if (!HAFIF) try { portreleriUret(renderer); } catch (e) { console.warn('portre', e); } }

function benOlustur(no) {
  const b = kisiYap(no, temizAd(ayar.ad), ayar.renk, false, true, ayar.karakter);
  b.donanim = { ...ayar.donanim }; b.hazir = true;
  G.ben = b;
  return b;
}

export function tekBaslat() {
  ses.ac(); simgeHazirla();
  temizle();
  G.rol = 'tek'; G.ag = null;
  G.oda = { ...varsayilanOda(), bot: 3, ...(ayar.oda || {}), mod: (ayar.oda?.mod === 'takim' ? 'takim' : 'tek') };
  if (G.oda.bot < 1) G.oda.bot = 3;
  if (G.oda.mod === 'takim' && !(G.oda.botK + G.oda.botM)) { G.oda.botK = 1; G.oda.botM = 2; }
  benOlustur(0);
  K.takimlariDengele(true);
  K.botlariEsitle();
  lobiyeGec();
}

export async function odaKur() {
  ses.ac(); simgeHazirla();
  const a = new Ag(agIsleyici);
  await a.kur();
  temizle();
  G.ag = a; G.rol = 'ev';
  G.oda = { ...varsayilanOda(), ...(ayar.oda || {}) };
  if (G.oda.bot > 3) G.oda.bot = 0;
  if ((G.oda.botK | 0) + (G.oda.botM | 0) > 3) { G.oda.botK = 0; G.oda.botM = 0; }
  benOlustur(0);
  K.takimlariDengele(true);
  K.botlariEsitle();
  lobiyeGec();
  return a.kod;
}

export async function odayaKatil(kod) {
  ses.ac(); simgeHazirla();
  const a = new Ag(agIsleyici);
  const m = await a.katil(kod, temizAd(ayar.ad), ayar.renk);
  temizle();
  G.ag = a; G.rol = 'konuk';
  G.oda = m.oda || varsayilanOda();
  G.ofs = sayiMi(m.t) ? m.t - simdi() : 0; G.Z = m.t || 0;
  for (const e of m.liste || []) {
    const [no, ad, renk, bot, canli, les, olum, dg, tk, hz, kr] = e;
    const k = no === m.no ? benOlustur(no) : kisiYap(no, temizAd(ad), renk, bot, false, kr);
    if (no === m.no) k.renk = renk;
    k.les = les | 0; k.olum = olum | 0; k.dogusNo = dg | 0; k.takim = tk || null; k.hazir = !!hz;
    k.canli = no !== m.no && !!canli;
  }
  if (!G.ben) benOlustur(m.no);
  if (m.harita && HARITALAR[m.harita]) haritaYukle(m.harita);
  if (m.durum === 'mac' && m.mac) {
    macBasla({ oda: G.oda, harita: m.mac.harita, basZ: m.mac.basZ, sonZ: m.mac.sonZ, t: m.t });
    G.mac.basladi = m.mac.basladi; G.mac.takimLes = { k: m.mac.tk[0], m: m.mac.tk[1] };
  } else lobiyeGec();
  if (G.ben) { G.ben.kr = KARAKTER[ayar.karakter] ? ayar.karakter : G.ben.kr; a.yay({ k: 'kr', kr: G.ben.kr }); }
  ui.ipucu('Odaya bağlandın.', 3);
}

export function oyundanCik() {
  if (G.ag) { try { G.ag.birak(); } catch { } G.ag = null; }
  G.rol = null; G.durum = 'menu';
  temizle();
  ui.goster(false); ui.skorTablosu(false); ui.macSonu(false); ui.olum(false); ui.durbun(false); ui.nokta(0);
  duraklatildi = false; kilitsiz = false;
  if (document.pointerLockElement) document.exitPointerLock();
  if (karakterVar('k_kahraman')) { vitrinKaldir(); vitrinKur(); } else if (G.haritaId !== 'kutu') haritaYukle('kutu');
  G.ui.ekran?.('menu');
}

export function ayarUygula() { ses.setSeviye(ayar.ses); efekt.kan = ayar.kan; ui.nisanRengi(ayar.nisanRenk); }
export const durumBilgi = () => ({ kilitli, kilitsiz, duraklatildi });

// başlangıç
kaliteUygula();
haritaYukle('kutu');
requestAnimationFrame(dongu);

export const icerik = {
  kalite(q) { ayar.kalite = q; kaliteUygula(); },
  vitrinKamera(p, l, f) { vitrinOzel = p ? [p, l, f] : null; },
  get G() { return G; }, S, el, efekt,
  ates() { kenar.solBas = true; solBasili = true; }, birak() { solBasili = false; kenar.solBirak = true; },
  bak(yaw, pitch) { if (G.ben) { G.ben.yaw = yaw; G.ben.pitch = pitch; } },
  tus(kod, v) { if (v) tus.add(kod); else tus.delete(kod); }, sol(v) { if (v) kenar.solBas = true; else kenar.solBirak = true; solBasili = v; }, sag(v) { if (v) kenar.sagBas = true; sagBasili = v; },
  kenar, kilitsizYap() { kilitsiz = true; duraklat(false); }, tab(v) { tabBasili = v; },
  haritaYukle, isinTara, D, K, nesneyeDonus, kilitDegis, flasKalan, fpsOlc, get kamera() { return kamera; },
  adimla(dt) { adim(dt); }, ciz,
  dene(id) { const s = SILAH[id]; donanimKur(s.sinif === 'ana' ? id : null, s.sinif === 'yakin' ? id : null); if (id === 'yumruk') slotSec(2); },
};
export const ipucu = (t, s = 2) => ui.ipucu(t, s);
