// Eleme (Round-Based Team Deathmatch)
// Durum makinesi:  Isınma (maç geri sayımı) → Hazır (3 sn donma) → Tur → TurSonu (5 sn) → [Hazır ...] → MaçSonu
//  - Her tur başında herkes kendi üssünde tam can ve dolu şarjörle doğar; tur içinde yeniden doğma yoktur.
//  - Ölen oyuncu tur bitene kadar izleyici olur (takım arkadaşlarını izler).
//  - Karşı takımı bitiren turu alır. Süre biterse hayatta kalan sayısı, o da eşitse toplam can kazanır.
//  - Tur sonunda yerdeki mermiler, saplanan mızrak/baltalar ve izler temizlenir.
//  - Maçın yarısında (ör. ilk 5 için 4. tur sonunda) takımların doğuş üsleri yer değiştirir.
import { G } from '../durum.js';
import { OyunModu } from './modlar.js';

const HAZIR_SURE = 3, TUR_SONU_SURE = 5;

export class Eleme extends OyunModu {
  hazirla() {
    this.tur = 0; this.skor = { k: 0, m: 0 }; this.yerDegis = false; this.sonKazanan = null; this.bitisZ = 0;
    this.hedef = Math.max(1, this.oda.turHedef | 0 || 5);
    this.turSure = (this.oda.turSure || 2) * 60;
  }
  sureVar() { return false; }
  basla() { this.turBasla(); }

  turBasla() {
    this.tur++;
    this.faz = 'hazir'; this.bitisZ = G.Z + HAZIR_SURE; this.sonKazanan = null;
    this.api.dunyaTemizle();
    for (const k of G.kisiler.values()) this.api.dogur(k);
    this.yayinla({ tip: 'turBasla', tur: this.tur });
  }

  turBit(kazanan) {
    this.faz = 'turSonu'; this.bitisZ = G.Z + TUR_SONU_SURE; this.sonKazanan = kazanan;
    if (kazanan === 'k' || kazanan === 'm') this.skor[kazanan]++;
    G.mac.takimLes = { ...this.skor };
    let degisim = false;
    // yarı: (2*hedef-1) turluk maçın ortası
    if (!this.yerDegis && this.tur === this.hedef - 1 && this.skor.k < this.hedef && this.skor.m < this.hedef) { this.yerDegis = true; degisim = true; }
    this.api.skorGonder();
    this.yayinla({ tip: 'turBit', kazanan, degisim });
  }

  canlilar() {
    const c = { k: 0, m: 0, canK: 0, canM: 0 };
    for (const k of G.kisiler.values()) if (k.canli && (k.takim === 'k' || k.takim === 'm')) { c[k.takim]++; if (k.takim === 'k') c.canK += k.can; else c.canM += k.can; }
    return c;
  }

  guncelle(dt) {
    if (this.faz === 'hazir' && G.Z >= this.bitisZ) {
      this.faz = 'tur'; this.bitisZ = G.Z + this.turSure; this.yayinla({ tip: 'turBaslat' });
    } else if (this.faz === 'tur') {
      const c = this.canlilar();
      if (c.k === 0 || c.m === 0) this.turBit(c.k === c.m ? 'berabere' : c.k > 0 ? 'k' : 'm');
      else if (G.Z >= this.bitisZ) this.turBit(c.k !== c.m ? (c.k > c.m ? 'k' : 'm') : c.canK !== c.canM ? (c.canK > c.canM ? 'k' : 'm') : 'berabere');
    } else if (this.faz === 'turSonu' && G.Z >= this.bitisZ) {
      if (this.skor.k >= this.hedef || this.skor.m >= this.hedef) { this.faz = 'macSonu'; this.api.macBit(this.skor.k >= this.hedef ? 'k' : 'm'); }
      else this.turBasla();
    }
    super.guncelle(dt);
  }

  bitisKontrol() { }
  dogabilir() { return this.faz === 'hazir'; }
  canYenile() { return false; }
  hasar(h, atan, miktar) { return this.faz === 'tur' ? miktar : 0; }
  dogmaListesi(k) {
    const H = G.harita, t = this.yerDegis ? (k.takim === 'k' ? 'm' : 'k') : k.takim;
    return H.takim?.[t]?.length ? H.takim[t] : null;
  }
  botDusun(k) { if (this.faz === 'hazir' || this.faz === 'turSonu') { k.istek = null; return true; } return false; }
  durum() {
    const c = this.canlilar();
    return {
      id: this.id, faz: this.faz, tur: this.tur, skor: { ...this.skor }, hedef: this.hedef, bitisZ: this.bitisZ,
      yerDegis: this.yerDegis, kazanan: this.sonKazanan, canli: { k: c.k, m: c.m },
      donuk: this.faz === 'hazir' ? 'hepsi' : null, izle: true,
    };
  }
}
