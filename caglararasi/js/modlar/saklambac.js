// Saklambaç (Prop Hunt)
// Durum makinesi:  Hazırlık (30 sn) → Av (süre) → TurSonu (5 sn) → [Hazırlık ...] → MaçSonu
//  - Roller: Arayanlar (takım 'k') ve Saklananlar (takım 'm'). Her tur roller sırayla döner.
//  - Hazırlıkta arayanlar doğdukları yerde donuk ve kördür; saklananlar dağılıp bir eşyaya dönüşür.
//  - Dönüşme: saklanan, haritadaki bir eşyaya bakıp E'ye basar; karakteri gizlenir, eşyanın modeli, boyutu ve
//    çarpışma kutusu ona geçer. F ile yerinde kilitlenir (eşya döner/kaymaz).
//  - Yanlış vuruş: arayan, oyuncu olmayan bir eşyayı vurursa 10 can kaybeder.
//  - Av süresi biterken en az bir saklanan hayattaysa tur saklananların, hepsi bulunursa arayanların.
//  - Puan: arayan her bulduğu saklanan için +1, saklanan hayatta kaldığı her tur için +2. En çok puan maçı alır.
import { G, aciFark, kenet } from '../durum.js';
import { SILAH } from '../silahlar.js';
import { OyunModu } from './modlar.js';
import { nesneDagit, NESNE_TIPLERI, tipBoyut } from './nesneler.js';

const HAZIRLIK = 30, TUR_SONU = 5, CEZA = 10;
const ARAYAN_DONANIM = { ana: 'pompali', yakin: 'bicak' }, SAKLANAN_DONANIM = { ana: null, yakin: null };

// basit tohumlu rastgele (tur başına farklı dağılım)
function tohumlu(t) { let a = t >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

export class Saklambac extends OyunModu {
  hazirla() {
    this.tur = 0; this.turSayi = Math.max(1, this.oda.turSayi | 0 || 3);
    this.avSure = (this.oda.avSure || 3) * 60; this.bitisZ = 0; this.sonKazanan = null; this.veri = [];
    for (const k of G.kisiler.values()) { k.nesne = null; k.kilit = false; }
  }
  sureVar() { return false; }
  basla() { this.turBasla(); }

  rolDagit() {
    const l = [...G.kisiler.values()].sort((a, b) => a.no - b.no);
    const n = l.length, ara = Math.max(1, Math.min(n - 1, Math.round(n / 3)));
    const bas = ((this.tur - 1) * ara) % Math.max(1, n);
    l.forEach((k, i) => { const arayan = ((i - bas + n) % n) < ara; this.api.takimDegistir(k, arayan ? 'k' : 'm'); });
  }
  turBasla() {
    this.tur++;
    this.rolDagit();
    for (const k of G.kisiler.values()) { if (k.nesne) this.api.nesneAyarla(k, null); k.kilit = false; if (k.ai) k.ai.sk = {}; }
    this.api.dunyaTemizle();
    this.veri = nesneDagit(tohumlu((Math.random() * 1e9) | 0));
    this.api.nesnelerKur(this.veri);
    this.faz = 'hazirlik'; this.bitisZ = G.Z + HAZIRLIK; this.sonKazanan = null;
    for (const k of G.kisiler.values()) this.api.dogur(k);
    this.yayinla({ tip: 'turBasla', tur: this.tur });
  }
  saklananlar(canli = true) { return [...G.kisiler.values()].filter(k => k.takim === 'm' && (!canli || k.canli)); }
  turBit(kazanan) {
    this.faz = 'turSonu'; this.bitisZ = G.Z + TUR_SONU; this.sonKazanan = kazanan;
    if (kazanan === 'm') for (const k of this.saklananlar()) k.les += 2;
    this.api.skorGonder();
    this.yayinla({ tip: 'turBit', kazanan });
  }
  guncelle(dt) {
    if (this.faz === 'hazirlik' && G.Z >= this.bitisZ) {
      this.faz = 'av'; this.bitisZ = G.Z + this.avSure;
      this.yayinla({ tip: 'av' });
    } else if (this.faz === 'av') {
      if (this.saklananlar().length === 0) this.turBit('k');
      else if (G.Z >= this.bitisZ) this.turBit('m');
    } else if (this.faz === 'turSonu' && G.Z >= this.bitisZ) {
      if (this.tur >= this.turSayi) {
        this.faz = 'macSonu';
        const l = [...G.kisiler.values()].sort((a, b) => b.les - a.les || a.olum - b.olum);
        this.api.macBit(l[0]?.no ?? -1);
      } else this.turBasla();
    }
    super.guncelle(dt);
  }
  bitisKontrol() { }

  // ---- oyuncu kuralları ----
  donanim(k) { return k.takim === 'k' ? ARAYAN_DONANIM : SAKLANAN_DONANIM; }
  dogmaListesi(k) { const H = G.harita; return k.takim === 'k' && H.takim?.k?.length ? H.takim.k : H.dogma; }
  dogabilir() { return this.faz === 'hazirlik'; }
  canYenile() { return false; }
  hasar(h, atan, miktar, silahId) {
    if (silahId === 'ceza') return miktar;
    if (this.faz !== 'av') return 0;
    if (atan && atan !== h && atan.takim === 'm') return 0; // saklananlar saldıramaz
    return miktar;
  }
  // arayanın atışı haritadaki gerçek bir eşyaya geldi: ceza
  haritaVurus(atan, kutu) {
    if (this.faz !== 'av' || !atan || atan.takim !== 'k' || kutu?.tur !== 'nesne' || !atan.canli) return;
    if (G.Z - (atan.cezaT || -9) < 0.15) return; // aynı atıştaki saçma taneleri tek ceza
    atan.cezaT = G.Z;
    this.api.olay({ tip: 'ceza', no: atan.no, n: CEZA });
    this.api.hasarVer(atan.no, atan.no, CEZA, 'govde', [0, 1, 0], 'ceza');
  }
  // istemciden: dönüşme isteği ('nb') ve kilit ('kl')
  mesaj(k, m) {
    if (m.k === 'nb') {
      const n = G.nesneAlani?.bul(m.id | 0);
      if (!n || !k.canli || k.takim !== 'm' || (this.faz !== 'hazirlik' && this.faz !== 'av')) return;
      if (Math.hypot(n.poz[0] - k.poz[0], n.poz[2] - k.poz[2]) > 5.5) return;
      this.donustur(k, n.tip, n.olcek);
    } else if (m.k === 'kl') k.kilit = !!m.v && !!k.nesne;
  }
  donustur(k, tip, olcek) { this.api.nesneAyarla(k, { t: tip, o: Math.round(olcek * 100) / 100 }); }
  yeniOyuncu(k) {
    k.takim = 'm'; k.nesne = null;
    this.api.gonder(k.no, { k: 'ns', l: this.veri });
    for (const x of G.kisiler.values()) if (x.nesne) this.api.gonder(k.no, { k: 'nb', no: x.no, t: x.nesne.t, o: x.nesne.o });
  }
  temizle() { G.nesneAlani?.temizle(); }
  durum() {
    const arayan = [...G.kisiler.values()].filter(k => k.takim === 'k').map(k => k.no);
    const hz = this.faz === 'hazirlik';
    return {
      id: this.id, faz: this.faz, tur: this.tur, turSayi: this.turSayi, bitisZ: this.bitisZ, kazanan: this.sonKazanan,
      kalan: this.saklananlar().length, donuk: hz ? arayan : null, kor: hz ? arayan : null, izle: true,
    };
  }

  // ---------- botlar ----------
  botDusun(k, dt) {
    k.istek = null;
    if (!k.canli || this.faz === 'turSonu' || this.faz === 'macSonu') return true;
    const S = (k.ai.sk ??= {});
    if (k.takim === 'm') this.saklananBot(k, dt, S); else this.arayanBot(k, dt, S);
    return true;
  }
  // saklanan: bir eşyanın yanına git, ona benze (çoğunlukla aynı tip), kilitlen; vurulursa kaç ve yeniden saklan
  saklananBot(k, dt, S) {
    const alan = G.nesneAlani;
    if (!alan?.liste.length) return;
    if (this.faz === 'av' && S.tamam && G.Z - (k.ai.hasarT ?? -99) < 0.5) { S.tamam = false; S.hedef = null; S.kacis = true; k.kilit = false; }
    if (S.tamam) return;
    if (!S.hedef) {
      const arayanlar = [...G.kisiler.values()].filter(x => x.takim === 'k' && x.canli);
      let en = null, enP = -1;
      for (let i = 0; i < 8; i++) {
        const n = alan.liste[(Math.random() * alan.liste.length) | 0];
        const uz = arayanlar.reduce((m, a) => Math.min(m, Math.hypot(a.poz[0] - n.poz[0], a.poz[2] - n.poz[2])), 99);
        const p = uz + Math.random() * 6 - (n.poz[1] > 0.4 ? 2 : 0);
        if (p > enP) { enP = p; en = n; }
      }
      const a = Math.random() * 6.28, r = 0.9 + Math.random() * 0.8;
      S.hedef = [en.poz[0] + Math.cos(a) * r, en.poz[1], en.poz[2] + Math.sin(a) * r];
      S.tip = Math.random() < 0.65 ? en.tip : (Math.random() * NESNE_TIPLERI.length) | 0;
      S.olcek = Math.random() < 0.65 ? en.olcek : 0.95 + Math.random() * 0.2;
      S.t0 = G.Z;
      if (!k.nesne) this.donustur(k, S.tip, S.olcek); // hazırlıkta hemen bir şeye dönüş (yolda da eşya gibi görünsün)
    }
    const L = Math.hypot(S.hedef[0] - k.poz[0], S.hedef[2] - k.poz[2]);
    if (L < 0.6 || G.Z - S.t0 > 22) {
      if (!k.nesne || k.nesne.t !== S.tip) this.donustur(k, S.tip, S.olcek);
      k.yaw = ((Math.random() * 4) | 0) * Math.PI / 2;
      k.kilit = true; S.tamam = true; S.kacis = false;
      return;
    }
    this.api.botYol(k, S.hedef, dt);
    const [ix, iz] = k.istekYon || [0, 0];
    if (ix || iz) k.yaw = Math.atan2(-ix, -iz);
    k.istek = [ix, iz, S.kacis ? 6.2 : 4.6];
  }
  // arayan: dolaş, görüş alanındaki eşyaları süz; şüpheli olanı vur. Yanlış vuruş canından gider.
  arayanBot(k, dt, S) {
    if (this.faz !== 'av') return; // kör ve donuk
    S.bakildi ??= new Map(); S.iz ??= new Map();
    const goz = [k.poz[0], k.poz[1] + 1.55, k.poz[2]];
    // saklananların hareket izi (hareket eden eşya şüphelidir)
    for (const h of G.kisiler.values()) {
      if (h.takim !== 'm' || !h.canli) continue;
      const iz = S.iz.get(h.no);
      if (!iz || Math.hypot(h.poz[0] - iz.p[0], h.poz[2] - iz.p[2]) > 0.25) S.iz.set(h.no, { p: h.poz.slice(), t: G.Z });
    }
    S.taraT = (S.taraT ?? Math.random() * 0.5) - dt;
    if (S.hedef && !this.hedefGecerli(S.hedef)) S.hedef = null;
    if (!S.hedef && S.taraT <= 0) { S.taraT = 0.45; S.hedef = this.supheliSec(k, goz, S); if (S.hedef) { S.atis = 0; S.atisHedef = 2 + ((Math.random() * 3) | 0); S.nisanT = 0; } }
    const s = SILAH[k.silah] || SILAH.pompali;
    if (S.hedef) {
      const c = this.hedefMerkez(S.hedef);
      const dx = c[0] - goz[0], dy = c[1] - goz[1], dz = c[2] - goz[2], yatay = Math.hypot(dx, dz);
      const iy = Math.atan2(-dx, -dz), ip = Math.atan2(dy, yatay);
      k.yaw += kenet(aciFark(k.yaw, iy), -4 * dt, 4 * dt); k.pitch += kenet(ip - k.pitch, -4 * dt, 4 * dt);
      const hata = Math.abs(aciFark(k.yaw, iy)) + Math.abs(ip - k.pitch);
      S.nisanT += dt;
      if (yatay > 6.5) { const L = yatay || 1; k.istek = [dx / L, dz / L, 3.4]; }
      if (hata < 0.07 && S.nisanT > 0.35 && G.Z >= (S.sonraki || 0)) {
        const h = S.hedef;
        this.api.botTara(k, s.id, 0.02); // atış, hedefi öldürüp turu bitirebilir (S.hedef boşalabilir)
        S.sonraki = G.Z + Math.max(0.35, (s.aralik || 0.3) + (s.kurma || 0)) * 1.2;
        if (++S.atis >= S.atisHedef) { if (h) S.bakildi.set(h.anahtar, G.Z); S.hedef = null; }
      }
      if (S.hedef && S.nisanT > 4) { S.bakildi.set(S.hedef.anahtar, G.Z); S.hedef = null; }
      return;
    }
    // dolaş
    this.api.botYol(k, null, dt);
    const [ix, iz] = k.istekYon || [0, 0];
    if (ix || iz) k.yaw += kenet(aciFark(k.yaw, Math.atan2(-ix, -iz)), -4 * dt, 4 * dt);
    k.pitch *= 0.9;
    k.istek = [ix, iz, 3.6];
  }
  hedefGecerli(h) {
    if (h.tur === 'k') { const x = G.kisiler.get(h.no); return !!(x && x.canli && x.nesne); }
    return !!G.nesneAlani?.bul(h.id);
  }
  hedefMerkez(h) {
    if (h.tur === 'k') { const x = G.kisiler.get(h.no); const [, hh] = tipBoyut(x.nesne.t, x.nesne.o); return [x.poz[0], x.poz[1] + hh * 0.5, x.poz[2]]; }
    const n = G.nesneAlani.bul(h.id); return [n.poz[0], n.poz[1] + n.boy[1] * 0.5, n.poz[2]];
  }
  supheliSec(k, goz, S) {
    const adaylar = [];
    const gorur = (c, kutu = null) => Math.hypot(c[0] - goz[0], c[2] - goz[2]) < 16 && this.api.gorusVar(goz, c, kutu);
    const ileri = [-Math.sin(k.yaw), -Math.cos(k.yaw)];
    const onunde = (c) => { const dx = c[0] - goz[0], dz = c[2] - goz[2], L = Math.hypot(dx, dz) || 1; return (dx * ileri[0] + dz * ileri[1]) / L > 0.2; };
    const tazemi = (a) => G.Z - (S.bakildi.get(a) ?? -99) > 25;
    const canAz = k.can < 35;
    for (const n of G.nesneAlani?.liste || []) {
      const a = 'n' + n.id; if (!tazemi(a)) continue;
      const c = [n.poz[0], n.poz[1] + n.boy[1] * 0.5, n.poz[2]];
      if (!onunde(c) || !gorur(c, n.kutu)) continue;
      adaylar.push({ tur: 'n', id: n.id, anahtar: a, p: canAz ? 0.004 : 0.035 });
    }
    for (const h of G.kisiler.values()) {
      if (h.takim !== 'm' || !h.canli) continue;
      const a = 'k' + h.no; if (!tazemi(a)) continue;
      const c = [h.poz[0], h.poz[1] + 0.4, h.poz[2]];
      if (!onunde(c) || !gorur(c)) continue;
      let p = 0.05;
      const iz = S.iz.get(h.no);
      if (!h.nesne || (iz && G.Z - iz.t < 2)) p += 0.75; // hareket eden ya da dönüşmemiş: kesin şüpheli
      if (!h.kilit) p += 0.15;
      if (Math.hypot(h.poz[0] - goz[0], h.poz[2] - goz[2]) < 4) p += 0.12;
      if (h.nesne && !(G.nesneAlani?.liste || []).some(n => n.tip === h.nesne.t && Math.hypot(n.poz[0] - h.poz[0], n.poz[2] - h.poz[2]) < 7)) p += 0.12; // tek başına duran tip
      if (canAz) p *= p > 0.5 ? 1 : 0.2;
      adaylar.push({ tur: 'k', no: h.no, anahtar: a, p });
    }
    let sec = null, enS = 0;
    for (const a of adaylar) { const s = a.p * Math.random(); if (Math.random() < a.p && s > enS) { enS = s; sec = a; } }
    return sec;
  }
}
