// Çağlar Arası · Oyun modları: tanımlar, temel sınıf, takım adları
//
// Mimari
//  - Her mod, OyunModu'ndan türeyen bir sınıftır ve yalnızca KURUCUDA (oda sahibi ya da tek oyuncu) çalışır.
//  - kural.js maç akışının belirli noktalarında modun kancalarını çağırır (doğma, donanım, hasar, ölüm, bitiş...).
//  - Mod, kural.js'e doğrudan bağlı değildir: ihtiyacı olan işlevler `api` nesnesiyle verilir (döngüsel içe aktarma olmaz).
//  - Modun durumu (faz, sayaçlar, skorlar) durum() ile düz bir nesneye çevrilir ve 'md' mesajıyla herkese yayınlanır;
//    istemciler HUD'u, kamerayı ve girdiyi bu durumdan yönetir (G.modDurum).
import { G, SABIT, TAKIM } from '../durum.js';

// Lobide görünen modlar (sıra önemli)
export const MOD_LISTESI = [
  { id: 'tek', renk: '#ff9f43', simge: '⚔', ad: 'Serbest', ozet: 'Herkes herkese karşı. Skor sınırına ilk ulaşan kazanır.', takimli: false, takimSecimi: false, kurallar: ['sinir', 'sure'] },
  { id: 'takim', renk: '#3a86ff', simge: '⚑', ad: 'Takımlı', ozet: 'Kırmızı ve Mavi. Botları istediğin takıma ekle.', takimli: true, takimSecimi: true, kurallar: ['sinir', 'sure', 'dost'] },
  { id: 'silahYarisi', renk: '#ffb703', simge: '⇧', ad: 'Silah Yarışı', ozet: 'Her leşte sıradaki silah. 15. silahla (bıçak) leş alan kazanır.', takimli: false, takimSecimi: false, donanimSecimi: false, kurallar: ['sure'] },
  { id: 'eleme', renk: '#e8453c', simge: '◎', ad: 'Eleme', ozet: 'Turlu takım maçı. Ölen tur bitene kadar izler. Yarıda taraflar değişir.', takimli: true, takimSecimi: true, kurallar: ['turHedef', 'turSure', 'dost'] },
  { id: 'salgin', renk: '#6fcf3b', simge: '☣', ad: 'Salgın', ozet: 'Biri enfekte olur; öldürdüğü herkes ona katılır. Süre bitene kadar dayan.', takimli: true, takimSecimi: false, kurallar: ['salginSure'],
    takimlar: { k: { ad: 'Enfekte', renk: '#6fcf3b' }, m: { ad: 'Hayatta Kalan', renk: '#3a86ff' } } },
  { id: 'saklambac', renk: '#4fd1a5', simge: '?', ad: 'Saklambaç', ozet: 'Saklananlar eşyaya dönüşür, arayanlar bulur. Saklananlar hızlıdır, tek atışta ölmez ve dakikada bir flaş patlatıp kaçabilir.', takimli: true, takimSecimi: false, donanimSecimi: false, kurallar: ['turSayi', 'avSure'],
    takimlar: { k: { ad: 'Arayan', renk: '#ff7a2f' }, m: { ad: 'Saklanan', renk: '#4fd1a5' } } },
];
export const MOD_BILGI = Object.fromEntries(MOD_LISTESI.map(m => [m.id, m]));
export const modBilgi = (id = G.oda?.mod) => MOD_BILGI[id] || MOD_BILGI.tek;

// Takım adı ve rengi: moda özel olabilir (Salgın: Enfekte / Hayatta Kalan)
export function takimBilgi(t, modId = G.oda?.mod) {
  return MOD_BILGI[modId]?.takimlar?.[t] || TAKIM[t] || { ad: '', renk: '#888' };
}

// Moda göre varsayılan kural değerleri
export const MOD_VARSAYILAN = {
  tek: { sinir: 20, sure: 10 },
  takim: { sinir: 30, sure: 10 },
  silahYarisi: { sure: 10 },
  eleme: { turHedef: 5, turSure: 2 },
  salgin: { salginSure: 3 },
  saklambac: { turSayi: 3, avSure: 3 },
};

// ---------- temel mod ----------
// Varsayılan davranış Serbest / Takımlı modun davranışıdır; türeyen modlar yalnızca değişeni ezer.
export class OyunModu {
  constructor(api, oda) {
    this.api = api; this.oda = oda;
    this.id = oda.mod;
    this.faz = 'oyun';
    this.yayinT = 0;
  }
  get bilgi() { return modBilgi(this.id); }
  get takimli() { return this.bilgi.takimli; }

  // ---- yaşam döngüsü ----
  hazirla() { }                       // maç kurulurken (takımlar burada dağıtılabilir)
  sureVar() { return true; }          // maç süresi (oda.sure) geçerli mi
  basla() { for (const k of G.kisiler.values()) this.api.dogur(k); this.yayinla(); }
  guncelle(dt) { this.yayinT -= dt; if (this.yayinT <= 0) { this.yayinT = 1; this.yayinla(); } }
  sureBitti() { this.api.macBit(null); }
  bitisKontrol() {
    const M = G.mac, sinir = this.oda.sinir;
    if (this.takimli) { for (const t of ['k', 'm']) if (M.takimLes[t] >= sinir) return this.api.macBit(t); }
    else for (const k of G.kisiler.values()) if (k.les >= sinir) return this.api.macBit(k.no);
  }

  // ---- oyuncu kuralları ----
  dogabilir() { return true; }
  dogusSure() { return SABIT.OLUM_SURE; }
  dogmaListesi() { return null; }      // null → harita doğuş noktaları
  donanim() { return null; }           // null → oyuncunun seçtiği donanım
  canMax() { return 100; }
  canYenile() { return true; }
  hasar(h, atan, miktar) { return miktar; }
  oldu() { }
  haritaVurus() { }                    // atış ya da mermi haritadaki bir kutuya çarptı
  mesaj() { }                          // moda özel istemci mesajı
  botDusun() { return false; }         // true dönerse varsayılan bot zekâsı çalışmaz
  hiz() { return 1; }
  yeniOyuncu() { }
  temizle() { }                        // maç biterken

  // ---- durum yayını ----
  durum() { return { id: this.id, faz: this.faz }; }
  yayinla(olay = null) { const d = this.durum(); if (olay) d.olay = olay; this.api.modYayinla(d); }
}

// İstemci tarafı yardımcılar (G.modDurum kurucudan gelir)
export const modDurum = () => G.modDurum || { id: G.oda?.mod || 'tek' };
// yerel oyuncu donuk mu (hareket ve ateş yok)
export function donukMu(k = G.ben) {
  const d = modDurum();
  if (!k || !d.donuk) return false;
  return d.donuk === 'hepsi' || (Array.isArray(d.donuk) && d.donuk.includes(k.no));
}
export function korMu(k = G.ben) {
  const d = modDurum();
  return !!(k && Array.isArray(d.kor) && d.kor.includes(k.no));
}
// hareket hızı çarpanı (istemci ve kurucu aynı kuralı kullanır)
export function modHiz(k) {
  const d = modDurum();
  if (d.id === 'salgin' && k?.takim === 'k') return 1.15;
  if (d.id === 'saklambac' && k?.takim === 'm') return (k.kacisBitis || 0) > performance.now() / 1000 ? 1.45 : 1.15;
  return 1;
}
// saldırı yasak mı (saklananlar ateş edemez)
export function silahsizMi(k = G.ben) {
  const d = modDurum();
  return d.id === 'saklambac' && k?.takim === 'm';
}
