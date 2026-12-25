// Çağlar Arası · Paylaşılan durum ve küçük yardımcılar
export const simdi = () => performance.now() / 1000;
export const r2 = (v) => Math.round(v * 100) / 100;
export const r3 = (v) => Math.round(v * 1000) / 1000;
export const kenet = (v, a, b) => Math.max(a, Math.min(b, v));
export const aciFark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const sayiMi = (v) => typeof v === 'number' && Number.isFinite(v);
export const diziMi = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(sayiMi);
export const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
export const ileriYon = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
export const normal = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };

export const RENKLER = ['#ff5d3a', '#2fb6ff', '#7ee04a', '#ffc21f', '#c86bff', '#ff4f9a'];
export const TAKIM = { k: { ad: 'Kırmızı', renk: '#e8453c' }, m: { ad: 'Mavi', renk: '#3a86ff' } };
export const BOT_ADLARI = ['Teneke Tarık', 'Demir Dilek', 'Vida Veli', 'Pil Pelin', 'Çip Cemil', 'Somun Sema', 'Kablo Kenan', 'Dişli Duru', 'Yay Yavuz', 'Cıvata Ceren'];
export const BOT_SINIR = { serbest: 7, takim: 4 };
export const BOT_RENK = ['#9aa6b5', '#e07b39', '#4fc4ad', '#d8cf45', '#8f7bd9', '#d65f8f', '#7fcf5a', '#5ab0e0'];
export const ZORLUK = {
  kolay: { ad: 'Kolay', sapma: 0.075, tepki: 0.8, donus: 2.4, aralikCarpan: 1.6 },
  orta: { ad: 'Orta', sapma: 0.045, tepki: 0.5, donus: 4.0, aralikCarpan: 1.2 },
  zor: { ad: 'Zor', sapma: 0.026, tepki: 0.3, donus: 6.5, aralikCarpan: 1.0 },
};
export const SABIT = { OLUM_SURE: 3, KORUMA: 1.5, YENI_BEKLE: 4, YENI_HIZ: 50, SONUC_SURE: 10, GERI_SAYIM: 5, HIZ_YURU: 5.2, HIZ_KOS: 7.6, HIZ_EGIK: 2.6 };

// Tüm modüllerin paylaştığı durum
export const G = {
  durum: 'menu',        // menu | lobi | mac | sonuc
  rol: null,            // tek | ev | konuk
  ag: null, Z: 0, ofs: null,
  kisiler: new Map(), ben: null,
  oda: null,            // oda ayarları (kurucunun seçtiği)
  mac: null,            // { harita, basZ, sonZ, bitti, kazanan, ... }
  harita: null,         // yüklü harita tanımı
  // görsel/sistem nesneleri (oyun.js doldurur)
  sahne: null, kamera: null, renderer: null, el: null, efekt: null, ses: null, ui: null, mermiler: null,
};

// Hafif sürüm (hafif.html): eski bilgisayarlar için. Hazır 3B model dosyası yok, tek kodla çizilen karakter,
// grafik her zaman "çok düşük". Ayarları ayrı saklanır (ad, renk, fare hassasiyeti normal sürümden alınır).
export const HAFIF = !!globalThis.CA_HAFIF;
const AYAR_ANAHTAR = HAFIF ? 'caglararasi_hafif_ayar_v1' : 'caglararasi_ayar_v2';
export const ayar = Object.assign({
  ad: '', renk: RENKLER[0], has: 1, adsHas: 0.75, fov: 90, ses: 0.8, kan: true, ters: false, nisanRenk: '#ffffff', kalite: 'orta',
  donanim: { ana: 'taarruz', yakin: 'bicak' }, karakter: ['k_kahraman', 'k_kovboy', 'k_sovalye', 'k_savasci', 'k_android', 'k_gezgin'][(Math.random() * 6) | 0],
  oda: null,
}, (() => {
  try {
    const eski = JSON.parse(localStorage.getItem('caglararasi_ayar_v1')) || {};
    const normal = HAFIF ? (JSON.parse(localStorage.getItem('caglararasi_ayar_v2')) || {}) : {};
    return { ...eski, ...normal, ...(JSON.parse(localStorage.getItem(AYAR_ANAHTAR)) || {}) };
  } catch { return {}; }
})());
if (HAFIF) ayar.kalite = 'cokdusuk';
export function ayarKaydet() { try { localStorage.setItem(AYAR_ANAHTAR, JSON.stringify(ayar)); } catch { } }
