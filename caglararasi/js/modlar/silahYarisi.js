// Silah Yarışı (Gun Game)
//  - Herkes listenin 1. silahıyla başlar; her leşte elindeki silah ANINDA sıradakiyle değişir, şarjör dolu gelir.
//  - Yakın dövüşle (bıçak, yumruk, dipçik ya da herhangi bir yakın silah) öldürülen oyuncu 1 seviye düşer (aşağılanma).
//  - 15. silahla (bıçak) leş alan ilk oyuncu maçı kazanır. Süre biterse en yüksek seviyedeki kazanır.
import { G } from '../durum.js';
import { SILAH } from '../silahlar.js';
import { OyunModu } from './modlar.js';

// İlerleme dizisi: tabancalar → hafif otomatikler → pompalılar → tüfekler → ağır/uzay → keskin → yay → bıçak
export const SILAH_SIRASI = [
  'servisTabancasi', 'tabanca', 'plazma', 'blaster', 'makineliTabanca',
  'siperPompalisi', 'pompali', 'yariOtomatik', 'taarruz', 'hafifMakineli',
  'lazer', 'ray', 'keskin', 'kisaYay', 'bicak',
];
export const SON_SEVIYE = SILAH_SIRASI.length - 1;
export const seviyeSilahi = (sv) => SILAH_SIRASI[Math.max(0, Math.min(SON_SEVIYE, sv | 0))];
// her seviyede elde bıçak da vardır (aşağılama için); son seviyede yalnızca bıçak
export function seviyeDonanimi(sv) {
  const id = seviyeSilahi(sv);
  return SILAH[id].sinif === 'ana' ? { ana: id, yakin: 'bicak' } : { ana: null, yakin: id };
}
export const yakinDovusMu = (silahId) => silahId === 'dipcik' || silahId === 'yumruk' || SILAH[silahId]?.tur === 'yakin';

export class SilahYarisi extends OyunModu {
  hazirla() { for (const k of G.kisiler.values()) k.seviye = 0; }
  donanim(k) { return seviyeDonanimi(k.seviye | 0); }
  bitisKontrol() { } // skor sınırı yok; kazanma oldu() içinde

  oldu(h, atan, silahId) {
    if (!atan || atan === h || !this.api.dusmanMi(atan, h)) return;
    // aşağılanma: yakın dövüşle ölen bir seviye geri düşer (yeni silahı yeniden doğunca gelir)
    if (yakinDovusMu(silahId) && (h.seviye | 0) > 0) {
      h.seviye--;
      this.yayinla({ tip: 'asagi', no: h.no, kim: atan.no, sv: h.seviye });
    }
    // son silahla leş: kazandı
    if ((atan.seviye | 0) >= SON_SEVIYE) { this.yayinla({ tip: 'bitir', no: atan.no }); this.api.macBit(atan.no); return; }
    // seviye atla: silah anında değişir, mermi tam
    atan.seviye = (atan.seviye | 0) + 1;
    if (atan.canli) this.api.silahVer(atan, seviyeDonanimi(atan.seviye));
    this.yayinla({ tip: 'yukari', no: atan.no, sv: atan.seviye });
  }

  sureBitti() {
    const l = [...G.kisiler.values()].sort((a, b) => (b.seviye | 0) - (a.seviye | 0) || b.les - a.les || a.olum - b.olum);
    this.api.macBit(l[0]?.no ?? -1);
  }
  yeniOyuncu(k) {
    // ortadan katılan en düşük seviyeden başlar
    let en = SON_SEVIYE;
    for (const x of G.kisiler.values()) if (x !== k) en = Math.min(en, x.seviye | 0);
    k.seviye = Math.max(0, en);
  }
  durum() {
    return { id: this.id, faz: this.faz, sv: [...G.kisiler.values()].map(k => [k.no, k.seviye | 0]) };
  }
}
