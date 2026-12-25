// Salgın (Infected)
//  - Herkes Hayatta Kalan (takım 'm') olarak doğar ve dağılır. 15 sn sonra rastgele biri Alfa Enfekte olur (takım 'k').
//  - Enfekteler yalnız bıçakla saldırır, %15 daha hızlıdır ve ölünce birkaç saniyede yeniden doğar.
//  - Hayatta kalanların ateşli silahları vardır ama mermileri sınırlıdır (her silah için birkaç yedek şarjör).
//  - Bir hayatta kalan öldüğünde elenmez: anında Enfekte takımına geçer ve öldüğü yerde enfekte olarak kalkar.
//  - Süre bitmeden herkes enfekte olursa Enfekteler, süre bittiğinde en az bir hayatta kalan varsa Hayatta Kalanlar kazanır.
import { G } from '../durum.js';
import { OyunModu } from './modlar.js';

const SALGIN_BEKLE = 15, ENFEKTE_DONANIM = { ana: null, yakin: 'bicak' };
export const YEDEK_SARJOR = 3;

export class Salgin extends OyunModu {
  hazirla() {
    for (const k of G.kisiler.values()) { k.takim = 'm'; k.alfa = false; k.yeniEnfekte = null; }
    this.faz = 'bekle'; this.bitisZ = 0; this.alfa = null;
  }
  basla() {
    this.faz = 'bekle'; this.bitisZ = G.Z + SALGIN_BEKLE;
    for (const k of G.kisiler.values()) this.api.dogur(k);
    this.yayinla({ tip: 'bekle' });
  }
  sayilar() {
    const c = { k: 0, m: 0 };
    for (const k of G.kisiler.values()) if (k.takim === 'k' || k.takim === 'm') c[k.takim]++;
    return c;
  }
  enfekteEt(k, alfa = false) {
    k.alfa = alfa;
    this.api.takimDegistir(k, 'k');
    if (k.canli) { k.can = this.canMax(k); this.api.silahVer(k, ENFEKTE_DONANIM); }
  }
  guncelle(dt) {
    if (this.faz === 'bekle' && G.Z >= this.bitisZ) {
      const adaylar = [...G.kisiler.values()].filter(k => k.takim === 'm' && k.canli);
      const a = adaylar[(Math.random() * adaylar.length) | 0] || [...G.kisiler.values()][0];
      this.faz = 'salgin'; this.alfa = a?.no ?? null;
      if (a) this.enfekteEt(a, true);
      this.yayinla({ tip: 'alfa', no: this.alfa });
      this.kontrol();
    }
    // enfekte kalmadıysa (alfa oyundan çıktı) yeni bir alfa seç
    if (this.faz === 'salgin' && !G.mac.bitti) {
      const c = this.sayilar();
      if (c.k === 0 && c.m > 0) {
        const l = [...G.kisiler.values()].filter(k => k.takim === 'm' && k.canli);
        if (l.length) { const a = l[(Math.random() * l.length) | 0]; this.alfa = a.no; this.enfekteEt(a, true); this.yayinla({ tip: 'alfa', no: a.no }); }
      }
    }
    super.guncelle(dt);
  }
  kontrol() {
    if (this.faz !== 'salgin' || G.mac.bitti) return;
    const c = this.sayilar();
    if (c.m === 0) this.api.macBit('k');
  }
  sureBitti() { this.api.macBit(this.sayilar().m > 0 ? 'm' : 'k'); }
  bitisKontrol() { }

  donanim(k) { return k.takim === 'k' ? ENFEKTE_DONANIM : null; }
  canMax(k) { return k.takim === 'k' ? (k.alfa ? 200 : 120) : 100; }
  hiz(k) { return k.takim === 'k' ? 1.15 : 1; }
  dogusSure(k) { return k.yeniEnfekte ? 1.2 : k.takim === 'k' ? 3 : 3; }
  dogmaListesi(k) {
    if (k.yeniEnfekte) { const p = k.yeniEnfekte; k.yeniEnfekte = null; return [p]; }
    return null;
  }
  hasar(h, atan, miktar) {
    if (this.faz !== 'salgin' && atan && atan !== h) return 0; // salgın başlamadan kimse kimseyi vuramaz
    return miktar;
  }
  oldu(h, atan) {
    if (this.faz !== 'salgin') return;
    if (h.takim === 'm') {
      // elenmez: enfekte olur, öldüğü yerde kalkar
      h.yeniEnfekte = [h.poz[0], h.poz[1], h.poz[2]];
      this.enfekteEt(h, false);
      this.yayinla({ tip: 'enfekte', no: h.no, kim: atan && atan !== h ? atan.no : -1 });
      this.kontrol();
    }
  }
  yeniOyuncu(k) { k.takim = this.faz === 'salgin' ? 'k' : 'm'; }
  durum() {
    const c = this.sayilar();
    return { id: this.id, faz: this.faz, bitisZ: this.bitisZ, alfa: this.alfa, sayi: c, yedek: YEDEK_SARJOR };
  }
}
