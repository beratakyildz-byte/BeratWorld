// Çağlar Arası · Silah tablosu
// Yeni silah = bu tabloya bir satır + silahModel.js'te bir model.
// tur: yumruk | yakin | tarama (anlık isabet, saçma dahil) | mermi (uçan ok, cıvata, mızrak, plazma) | lazer | ray

export const DONEMLER = [
  { id: 'yakin', ad: 'Yakın Dövüş', kisa: 'YAKIN', renk: '#e8a23a' },
  { id: 'ilkel', ad: 'İlkel', kisa: 'İLKEL', renk: '#7fc24a' },
  { id: 'ikinci', ad: '2. Dünya Savaşı', kisa: '2. DS', renk: '#c9a46a' },
  { id: 'modern', ad: 'Modern', kisa: 'MODERN', renk: '#5aa6ea' },
  { id: 'uzay', ad: 'Uzay Çağı', kisa: 'UZAY', renk: '#b277ff' },
];

const S = [];
const ekle = (s) => { S.push(s); return s; };

// ---------- yakın dövüş ----------
ekle({
  id: 'yumruk', ad: 'Yumruk', donem: 'hepsi', sinif: 'yumruk', tur: 'yumruk', tutus: 'yumruk',
  etiket: 'Yakın dövüş', aciklama: 'Her zaman elinde. 3 yumrukta indirir, arkadan tek vuruş. En hızlı koşu.',
  yakin: { menzil: 1.75, aci: 0.6, hasar: 34, arka: 100, aralik: 0.42, gecikme: 0.07 }, hiz: 1.14, puan: [2, 0, 4, 5],
});
ekle({
  id: 'bicak', ad: 'Bıçak', donem: 'yakin', sinif: 'yakin', tur: 'yakin', tutus: 'bicak', otoAc: ['ikinci', 'modern'],
  etiket: 'Yakın dövüş', aciklama: 'Çok hızlı saldırı, kısa erişim. Arkadan tek vuruş.',
  yakin: { menzil: 1.85, aci: 0.55, hasar: 50, arka: 100, aralik: 0.34, gecikme: 0.07 }, hiz: 1.12, puan: [3, 0, 5, 5],
});
ekle({
  id: 'pala', ad: 'Gladyus', donem: 'yakin', sinif: 'yakin', tur: 'yakin', tutus: 'kilic',
  etiket: 'Yakın dövüş', aciklama: 'Yukarıdan aşağı geniş kesiş; yan yana iki kişiyi birden vurabilir.',
  yakin: { menzil: 2.25, aci: 1.1, hasar: 55, arka: 100, aralik: 0.62, gecikme: 0.14, cok: true }, hiz: 1.06, puan: [3, 1, 3, 4],
});
ekle({
  id: 'kilic', ad: 'Kılıç', donem: 'yakin', sinif: 'yakin', tur: 'yakin', tutus: 'kilic', otoAc: ['ilkel'],
  etiket: 'Yakın dövüş', aciklama: 'Uzun erişim. Sağ tıkla blok: önden gelen yakın dövüşü ve okları karşılar.',
  yakin: { menzil: 2.75, aci: 0.55, hasar: 55, arka: 100, aralik: 0.55, gecikme: 0.12 }, blok: true, hiz: 1.05, puan: [3, 1, 3, 4],
});
ekle({
  id: 'balta', ad: 'Savaş Baltası', donem: 'yakin', sinif: 'yakin', tur: 'yakin', tutus: 'balta', otoAc: ['ilkel'],
  etiket: 'Yakın dövüş', aciklama: 'Yavaş ama tek vuruşta öldürür. Sağ tıkla fırlatılır, yerden geri alınır.',
  yakin: { menzil: 2.3, aci: 0.5, hasar: 100, arka: 100, aralik: 1.05, gecikme: 0.32 },
  firlat: { tip: 'balta', hiz: 21, yercekimi: 12, hasar: 100, kafa: 1 }, hiz: 1.0, puan: [5, 1, 1, 4],
});
ekle({
  id: 'enerjiKilici', ad: 'Enerji Kılıcı', donem: 'uzay', sinif: 'yakin', tur: 'yakin', tutus: 'kilic', otoAc: ['uzay'],
  etiket: 'Yakın dövüş', aciklama: 'Sağ tıkla 5 metre ileri atılır. Atılma 6 saniyede bir dolar.',
  yakin: { menzil: 2.5, aci: 0.65, hasar: 60, arka: 100, aralik: 0.5, gecikme: 0.1 },
  atilma: { hiz: 24, sure: 0.21, bekleme: 6 }, hiz: 1.08, puan: [3, 2, 3, 5],
});

// ---------- ilkel ----------
ekle({
  id: 'kisaYay', ad: 'Kısa Yay', donem: 'ilkel', sinif: 'ana', tur: 'mermi', tutus: 'yay',
  etiket: 'Orta menzil', aciklama: 'Basılı tut, ger, bırak. Tam gerili ok gövdeye 2, kafaya 1 vuruş.',
  germe: 0.4, takma: 0.35, mermi: { tip: 'ok', hiz: 46, yercekimi: 9.8, hasar: 55, kafa: 2.0 },
  titreme: 1.6, zoom: 0.85, hiz: 1.0, puan: [3, 3, 3, 4],
});
ekle({
  id: 'uzunYay', ad: 'Uzun Yay', donem: 'ilkel', sinif: 'ana', tur: 'mermi', tutus: 'yay', buyuk: true,
  etiket: 'Uzak menzil', aciklama: 'Germesi uzun, ok hızlı ve düz gider. Tam gerili tek ok öldürür.',
  germe: 0.9, takma: 0.5, mermi: { tip: 'ok', hiz: 76, yercekimi: 5, hasar: 100, kafa: 1.5 },
  titreme: 1.4, zoom: 0.7, hiz: 0.96, puan: [5, 4, 1, 3],
});
ekle({
  id: 'arbalet', ad: 'Arbalet', donem: 'ilkel', sinif: 'ana', tur: 'mermi', tutus: 'arbalet',
  etiket: 'Uzak menzil', aciklama: 'Gergin bekler, titremez. Tek atış, 2 sn dolum. Gövdeye tek vuruş.',
  sarjor: 1, doldurma: 2.0, aralik: 0.2, mermi: { tip: 'civata', hiz: 95, yercekimi: 3, hasar: 100, kafa: 1.5 },
  dagilma: { hip: 0.02, ads: 0.0, hareket: 0.02 }, geri: [0.05, 0.01], zoom: 0.7, hiz: 0.95, puan: [5, 4, 1, 3],
});
ekle({
  id: 'mizrak', ad: 'Fırlatma Mızrağı', donem: 'ilkel', sinif: 'ana', tur: 'mermi', tutus: 'mizrak',
  etiket: 'Orta menzil', aciklama: '3 mızrak taşınır, kavisli uçar. Yere saplanan mızrağın üstünden geçip geri al.',
  mizrakSayi: 3, aralik: 0.85, germe: 0.25, mermi: { tip: 'mizrak', hiz: 27, yercekimi: 13, hasar: 75, kafa: 2.0 },
  zoom: 0.9, hiz: 1.0, puan: [4, 2, 2, 4],
});

// ---------- 2. Dünya Savaşı ----------
ekle({
  id: 'servisTabancasi', ad: 'Servis Tabancası', donem: 'ikinci', sinif: 'ana', tur: 'tarama', tutus: 'tabanca', ses: 'tabancaKalin',
  etiket: 'Yan silah', aciklama: '7 mermi, orta hasar, hızlı çekilir.',
  hasar: 30, aralik: 0.17, sarjor: 7, doldurma: 1.6, menzil: 80, dusus: [15, 40, 0.7],
  dagilma: { hip: 0.012, ads: 0.003, hareket: 0.02, isi: 0.008 }, geri: [0.03, 0.01], zoom: 0.85, cekme: 0.25, hiz: 1.0, puan: [3, 2, 3, 4],
});
ekle({
  id: 'kurmali', ad: 'Kurmalı Tüfek', donem: 'ikinci', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'tufekAgir',
  etiket: 'Uzak menzil', aciklama: 'Her atıştan sonra kurma (1 sn). Gövdeye tek vuruş, çok isabetli.',
  hasar: 100, bacak: 0.8, aralik: 0.15, kurma: 1.0, sarjor: 5, doldurma: 2.6, menzil: 200,
  dagilma: { hip: 0.03, ads: 0.0, hareket: 0.03 }, geri: [0.065, 0.012], zoom: 0.62, hiz: 0.92, puan: [5, 5, 1, 2],
});
ekle({
  id: 'yariOtomatik', ad: 'Yarı Otomatik Tüfek', donem: 'ikinci', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'tufek',
  etiket: 'Orta menzil', aciklama: '8 mermi, her tıklamada bir atış. Şarjör bitince “ping” sesi.',
  hasar: 40, aralik: 0.2, sarjor: 8, doldurma: 2.1, menzil: 150, dusus: [30, 70, 0.8], ping: true,
  dagilma: { hip: 0.02, ads: 0.002, hareket: 0.025, isi: 0.006 }, geri: [0.036, 0.012], zoom: 0.7, hiz: 0.95, puan: [4, 4, 3, 3],
});
ekle({
  id: 'makineliTabanca', ad: 'Makineli Tabanca', donem: 'ikinci', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'smgEski', otomatik: true,
  etiket: 'Yakın-orta', aciklama: 'Çok hızlı atış, düşük hasar, uzakta dağılır.',
  hasar: 17, aralik: 0.086, sarjor: 32, doldurma: 2.2, menzil: 70, dusus: [12, 28, 0.6],
  dagilma: { hip: 0.03, ads: 0.012, hareket: 0.02, isi: 0.004, isiMax: 0.04 }, geri: [0.012, 0.012], zoom: 0.85, hiz: 1.04, puan: [2, 2, 5, 4],
});
ekle({
  id: 'siperPompalisi', ad: 'Siper Pompalısı', donem: 'ikinci', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'pompali',
  etiket: 'Yakın', aciklama: '5 fişek, yakında tek atış, 10 metreden sonra etkisiz.',
  hasar: 14, sacma: 9, sacmaAci: 0.07, kafa: 1.2, aralik: 0.8, pompa: true, sarjor: 5, tekTek: 0.5, menzil: 30, dusus: [6, 14, 0.12],
  dagilma: { hip: 0.0, ads: 0.0, hareket: 0.0 }, geri: [0.075, 0.02], zoom: 0.9, hiz: 0.97, puan: [5, 1, 1, 3],
});

// ---------- modern ----------
ekle({
  id: 'tabanca', ad: 'Tabanca', donem: 'modern', sinif: 'ana', tur: 'tarama', tutus: 'tabanca', ses: 'tabanca',
  etiket: 'Yan silah', aciklama: '15 mermi, isabetli, hızlı atış.',
  hasar: 25, aralik: 0.14, sarjor: 15, doldurma: 1.4, menzil: 90, dusus: [18, 45, 0.7],
  dagilma: { hip: 0.011, ads: 0.002, hareket: 0.02, isi: 0.007 }, geri: [0.024, 0.01], zoom: 0.85, cekme: 0.25, hiz: 1.02, puan: [2, 2, 4, 4],
});
ekle({
  id: 'taarruz', ad: 'Taarruz Tüfeği', donem: 'modern', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'taarruz', otomatik: true,
  etiket: 'Orta menzil', aciklama: 'Otomatik, düşük hasar, yüksek hız. Her duruma uyar, hiçbirinde en iyi değil.',
  hasar: 19, aralik: 0.098, sarjor: 30, doldurma: 2.2, menzil: 150, dusus: [25, 60, 0.75],
  dagilma: { hip: 0.028, ads: 0.004, hareket: 0.025, isi: 0.0025, isiMax: 0.02 }, geri: [0.014, 0.008], zoom: 0.75, hiz: 0.97, puan: [3, 4, 4, 3],
});
ekle({
  id: 'hafifMakineli', ad: 'Hafif Makineli', donem: 'modern', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'smg', otomatik: true,
  etiket: 'Yakın', aciklama: 'En hızlı atış, en hızlı koşu, kısa menzil.',
  hasar: 15, aralik: 0.068, sarjor: 35, doldurma: 2.0, menzil: 70, dusus: [12, 26, 0.6],
  dagilma: { hip: 0.026, ads: 0.012, hareket: 0.012, isi: 0.003, isiMax: 0.035 }, geri: [0.01, 0.012], zoom: 0.85, hiz: 1.08, puan: [2, 2, 5, 5],
});
ekle({
  id: 'pompali', ad: 'Pompalı', donem: 'modern', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'pompali',
  etiket: 'Yakın', aciklama: '8 fişek, geniş saçma. Yakında tek atış.',
  hasar: 15, sacma: 8, sacmaAci: 0.08, kafa: 1.2, aralik: 0.85, pompa: true, sarjor: 8, tekTek: 0.45, menzil: 35, dusus: [8, 16, 0.12],
  dagilma: { hip: 0.0, ads: 0.0, hareket: 0.0 }, geri: [0.08, 0.02], zoom: 0.88, hiz: 0.97, puan: [5, 1, 1, 3],
});
ekle({
  id: 'keskin', ad: 'Keskin Nişancı Tüfeği', donem: 'modern', sinif: 'ana', tur: 'tarama', tutus: 'tufek', ses: 'keskin',
  etiket: 'Uzak menzil', aciklama: 'Dürbün, gövdeye tek vuruş. Nişan alırken dürbün parlar, yerini belli eder.',
  hasar: 100, kafa: 2, bacak: 0.85, aralik: 0.15, kurma: 1.25, sarjor: 5, doldurma: 2.8, menzil: 260, durbun: true,
  dagilma: { hip: 0.08, ads: 0.0, hareket: 0.06 }, geri: [0.08, 0.012], zoom: 0.25, hiz: 0.88, puan: [5, 5, 1, 1],
});

// ---------- uzay çağı ----------
ekle({
  id: 'lazer', ad: 'Lazer Tüfeği', donem: 'uzay', sinif: 'ana', tur: 'lazer', tutus: 'tufek', ses: 'lazer', otomatik: true,
  etiket: 'Orta-uzak', aciklama: 'Mermi yok, ısınma var. Aşırı ısınırsa 2 sn kilitlenir. Anlık isabet.',
  hasar: 16, aralik: 0.1, menzil: 120, isi: { atis: 0.075, soguma: 0.75, bekleme: 0.25, kilit: 2 },
  dagilma: { hip: 0.008, ads: 0.002, hareket: 0.01 }, geri: [0.004, 0.003], zoom: 0.75, hiz: 0.97, puan: [3, 4, 4, 3],
});
ekle({
  id: 'plazma', ad: 'Plazma Tabancası', donem: 'uzay', sinif: 'ana', tur: 'mermi', tutus: 'tabanca', ses: 'plazma',
  etiket: 'Yakın-orta', aciklama: 'Yavaş uçan parlak toplar; çarptığı yerde patlar, köşe arkasını vurur.',
  aralik: 0.33, sarjor: 14, doldurma: 1.8, mermi: { tip: 'plazma', hiz: 24, yercekimi: 0, hasar: 28, kafa: 1.2, alan: { yaricap: 2.3, hasar: 32 } },
  dagilma: { hip: 0.01, ads: 0.004, hareket: 0.012 }, geri: [0.02, 0.01], zoom: 0.85, hiz: 1.0, puan: [3, 2, 3, 4],
});
ekle({
  id: 'ray', ad: 'Ray Tüfeği', donem: 'uzay', sinif: 'ana', tur: 'ray', tutus: 'tufek', ses: 'ray',
  etiket: 'Uzak menzil', aciklama: '1 sn şarj eder, şarjda parlak çizgi yerini belli eder. İnce duvarı deler, tek vuruş.',
  hasar: 120, sarj: 1.0, aralik: 0.4, sarjor: 4, doldurma: 2.5, menzil: 260, delme: 0.8,
  dagilma: { hip: 0.004, ads: 0.0, hareket: 0.01 }, geri: [0.07, 0.01], zoom: 0.6, hiz: 0.92, puan: [5, 5, 1, 2],
});
ekle({
  id: 'blaster', ad: 'Saçma Blaster', donem: 'uzay', sinif: 'ana', tur: 'tarama', tutus: 'tabanca', ses: 'blaster',
  etiket: 'Yakın', aciklama: 'Enerji saçması; duvardan bir kere seker.',
  hasar: 15, sacma: 7, sacmaAci: 0.075, sekme: 9, aralik: 0.7, sarjor: 6, doldurma: 2.0, menzil: 28, dusus: [8, 18, 0.25],
  dagilma: { hip: 0.0, ads: 0.0, hareket: 0.0 }, geri: [0.06, 0.02], zoom: 0.88, hiz: 1.0, puan: [4, 2, 2, 4],
});

export const SILAHLAR = S;
export const SILAH = Object.fromEntries(S.map((s, i) => [s.id, Object.assign(s, { no: i })]));
export const silahNo = (id) => SILAH[id]?.no ?? 0;

export const PAKETLER = [
  { id: 'ortacag', ad: 'Ortaçağ Turnuvası', donemler: ['yakin', 'ilkel'], silahlar: null },
  { id: 'yakinTemas', ad: 'Yakın Temas', donemler: ['yakin', 'ikinci', 'modern', 'uzay'], silahlar: ['siperPompalisi', 'pompali', 'blaster', 'bicak', 'pala', 'kilic', 'balta', 'enerjiKilici'] },
  { id: 'normandiya', ad: 'Normandiya', donemler: ['ikinci'], silahlar: null },
  { id: 'gelecek', ad: 'Gelecek', donemler: ['uzay'], silahlar: null },
  { id: 'kaos', ad: 'Kaos', donemler: ['yakin', 'ilkel', 'ikinci', 'modern', 'uzay'], silahlar: null },
];

// Oda ayarlarından açık silah listesi
export function acikSilahlar(donemler, kapali = []) {
  const d = new Set(donemler), k = new Set(kapali);
  return S.filter(s => {
    if (s.id === 'yumruk') return true;
    if (k.has(s.id)) return false;
    if (d.has(s.donem)) return true;
    return (s.otoAc || []).some(x => d.has(x));
  }).map(s => s.id);
}

export function paketAyari(paketId) {
  const p = PAKETLER.find(x => x.id === paketId);
  if (!p) return null;
  const donemler = p.donemler.slice();
  let kapali = [];
  if (p.silahlar) {
    const acik = new Set(p.silahlar);
    kapali = S.filter(s => s.id !== 'yumruk' && !acik.has(s.id)).map(s => s.id);
  }
  return { donemler, kapali };
}

export const hasarCarpani = (s, bolge) => bolge === 'kafa' ? (s.kafa ?? s.mermi?.kafa ?? 1.5) : bolge === 'bacak' ? (s.bacak ?? 0.8) : 1;
