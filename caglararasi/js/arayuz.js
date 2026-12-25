// Çağlar Arası · HUD ve oyun içi katmanlar
import { simge } from './silahModel.js';

const $ = (id) => document.getElementById(id);
export const kacis = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sure = (s) => { s = Math.ceil(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export class Arayuz {
  constructor() {
    this.hud = $('hud');
    this.nisan = $('nisan'); this.nisanParca = [...this.nisan.querySelectorAll('i')]; this.nisanHalka = $('nisanHalka');
    this.vurus = $('vurus'); this.vurusT = 0;
    this.vinyet = $('vinyet'); this.kanKenar = $('kanKenar'); this.kanKenarT = 0;
    this.hasarYon = $('hasarYon');
    this.mermiSay = $('mermiSay'); this.mermiAlt = $('mermiAlt'); this.silahAd = $('silahAd'); this.cubuk = $('dolumCubuk'); this.cubukIc = this.cubuk.querySelector('i');
    this.olay = $('olayAkisi');
    this.duyuruEl = $('duyuru'); this.duyuruT = 0;
    this.olumEl = $('olumEkrani'); this.olumYazi = $('olumYazi'); this.olumSayac = $('olumSayac');
    this.skorTablo = $('skorTablosu');
    this.ustOrta = $('ustOrta');
    this.odaKutu = $('odaKutu');
    this.ipucuEl = $('ipucu'); this.ipucuT = 0;
    this.durbunEl = $('durbun'); this.noktaEl = $('kirmiziNokta'); this.adsNoktaEl = $('adsNokta');
    this.modIpucuEl = $('modIpucu'); this.korPerdeEl = $('korPerde'); this.olumBaslikEl = this.olumEl.querySelector('h2'); this.olumKisayolEl = $('olumKisayol');
    this.geriSayimEl = $('geriSayim');
    this.donanimEl = $('donanimPanel'); this.imlec = $('sanalImlec');
    this.sohbetAkis = $('sohbetAkis'); this.sohbetKutu = $('sohbetKutu'); this.sohbetGir = $('sohbetGir');
    this.imlecX = innerWidth / 2; this.imlecY = innerHeight / 2;
    this._son = {};
  }

  goster(v) { this.hud.hidden = !v; }
  _ayni(anahtar, deger) { if (this._son[anahtar] === deger) return true; this._son[anahtar] = deger; return false; }

  nisanRengi(r) { document.documentElement.style.setProperty('--nisan', r); }
  nisangah(acik, aralik, yakin, menzilde = false) {
    this.nisan.style.opacity = acik ? 1 : 0;
    this.nisan.classList.toggle('yakin', !!yakin);
    this.nisan.classList.toggle('menzilde', !!menzilde);
    const g = 4 + aralik + (this.nisanTepki || 0) * 6;
    const [u, a, s, sg] = this.nisanParca;
    u.style.top = (-g - 9) + 'px'; a.style.top = g + 'px'; s.style.left = (-g - 9) + 'px'; sg.style.left = g + 'px';
  }

  // vuruş işareti: büyükten küçüğe "patlar", kafada sarı, öldürmede kırmızı ve daha uzun
  vurusIsareti(olum, kafa) {
    this.vurus.classList.toggle('olum', !!olum);
    this.vurus.classList.toggle('kafa', !olum && !!kafa);
    this.vurus.style.opacity = 1;
    const son = olum ? 1.35 : kafa ? 1.2 : 1;
    this.vurus.style.transform = `scale(${son})`;
    this.vurus.animate?.([{ transform: `scale(${son * 1.75}) rotate(${olum ? 12 : 6}deg)` }, { transform: `scale(${son})` }], { duration: olum ? 170 : 110, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    this.vurusT = olum ? 0.4 : 0.2;
    // nişangâh da kısa bir an açılır
    this.nisanTepki = Math.min(1, (this.nisanTepki || 0) + (olum ? 1 : 0.6));
  }

  mermi(b) {
    const anahtar = `${b.ad}|${b.sayi}|${b.alt}|${b.az}`;
    if (!this._ayni('mermi', anahtar)) {
      this.silahAd.textContent = b.ad; this.mermiSay.textContent = b.sayi; this.mermiAlt.textContent = b.alt;
      this.mermiSay.classList.toggle('az', !!b.az);
    }
    this.cubuk.style.opacity = b.cubuk == null ? 0 : 1;
    if (b.cubuk != null) { this.cubukIc.style.width = (b.cubuk * 100).toFixed(1) + '%'; this.cubukIc.style.background = b.cubukRenk || '#ffb02e'; }
  }

  can(can) { const k = Math.max(0, 1 - can / 100); this.vinyet.style.opacity = (k ** 1.3 * 1.05).toFixed(3); }
  kanFlas() { this.kanKenarT = 0.35; }

  hasarYonu(aci) {
    const el = document.createElement('div');
    el.className = 'ok'; el.style.transform = `rotate(${aci}rad)`;
    this.hasarYon.appendChild(el);
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 1500, easing: 'ease-in' }).onfinish = () => el.remove();
    while (this.hasarYon.children.length > 6) this.hasarYon.firstChild.remove();
  }

  olayEkle(katil, kurban, kafa, benimle, silahId) {
    const el = document.createElement('div');
    if (benimle) el.className = 'ben';
    const ikon = silahId && silahId !== 'dusme' ? `<img src="${simge(silahId, 'beyaz')}" alt="">` : '<i class="dus">✕</i>';
    el.innerHTML = `<span style="color:${kacis(katil.renk)}">${kacis(katil.ad)}</span>${ikon}${kafa ? '<span class="kafa">KAFA</span>' : ''}<span style="color:${kacis(kurban.renk)}">${kacis(kurban.ad)}</span>`;
    this.olay.prepend(el);
    setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 450); }, 5200);
    while (this.olay.children.length > 6) this.olay.lastChild.remove();
  }

  duyuru(yazi, alt = '') {
    this.duyuruEl.innerHTML = kacis(yazi) + (alt ? `<small>${kacis(alt)}</small>` : '');
    this.duyuruEl.classList.add('goster'); this.duyuruT = 1.8;
  }
  ipucu(yazi, sure = 4) { this.ipucuEl.textContent = yazi; this.ipucuEl.classList.add('goster'); this.ipucuT = sure; }

  olum(goster, katilAd, kafa, kalan, silahId) {
    this.olumEl.hidden = !goster;
    if (!goster) return;
    if (katilAd !== undefined) {
      this.olumYazi.innerHTML = katilAd ? `<b>${kacis(katilAd)}</b> seni ${kafa ? 'kafandan ' : ''}vurdu${silahId && silahId !== 'dusme' ? ` <img src="${simge(silahId, 'beyaz')}" alt="">` : ''}` : 'Kendini harcadın';
    }
    if (this._olumNot) this.olumSayac.textContent = this._olumNot;
    else this.olumSayac.textContent = Math.max(1, Math.ceil(kalan));
  }

  // moda özel üst orta alan (değişmedikçe yeniden çizilmez)
  ustOrtaHtml(h) { if (!this._ayni('ustHtml', h)) { this._son.skor = null; this.ustOrta.innerHTML = h; } }
  modIpucu(h) { if (!this._ayni('modIpucu', h)) { this.modIpucuEl.innerHTML = h; this.modIpucuEl.hidden = !h; } }
  korPerde(acik, h = '') { if (!this._ayni('kor', acik + h)) { this.korPerdeEl.hidden = !acik; this.korPerdeEl.innerHTML = h; } }
  flasPerde(o) {
    this.flasEl ??= document.getElementById('flasPerde');
    const v = Math.round(o * 100) / 100;
    if (!this._ayni('flas', v)) { this.flasEl.style.opacity = v; this.flasEl.hidden = v <= 0; }
  }
  olumKisayol(h) { if (this.olumKisayolEl) this.olumKisayolEl.innerHTML = h; }
  olumBaslik(t) { if (this.olumBaslikEl) this.olumBaslikEl.textContent = t; }
  olumNot(t) { this._olumNot = t; this.olumSayac.classList.toggle('not', !!t); if (t) this.olumSayac.textContent = t; }
  skor(d) {
    this._son.ustHtml = null;
    const anahtar = JSON.stringify([d.takim, d.benLes, d.sinir, d.kalan == null ? -1 : Math.ceil(d.kalan), d.lider, d.liderLes, d.tk, d.benTakim]);
    if (this._ayni('skor', anahtar)) return;
    const zaman = d.kalan == null ? '' : `<span class="zaman">${sure(d.kalan)}</span>`;
    if (d.takim) {
      this.ustOrta.innerHTML = `<div class="takimSkor"><b class="k${d.benTakim === 'k' ? ' benim' : ''}">${d.tk.k}</b>${zaman}<b class="m${d.benTakim === 'm' ? ' benim' : ''}">${d.tk.m}</b></div><div class="skorAlt">İLK ${d.sinir} LEŞ KAZANIR</div>`;
    } else {
      this.ustOrta.innerHTML = `<div class="skorBen">${d.benLes}</div><div class="skorAlt"><span>İLK ${d.sinir} LEŞ</span>${zaman}${d.lider ? `<span class="lider">LİDER: ${kacis(d.lider)} ${d.liderLes}</span>` : ''}</div>`;
    }
  }

  oda(kod, kisi) { const h = kod ? `ODA <b>${kacis(kod)}</b> · ${kisi} kişi` : ''; if (!this._ayni('oda', h)) this.odaKutu.innerHTML = h; }

  tablo(liste) {
    return `<table class="skor"><tr><th>#</th><th>OYUNCU</th><th class="n">LEŞ</th><th class="n">ÖLÜM</th></tr>` +
      liste.map((k, i) => `<tr class="${k.ben ? 'ben' : ''}${k.takim ? ' t' + k.takim : ''}"><td>${i + 1}</td><td><span class="nokta" style="background:${kacis(k.renk)}"></span>${kacis(k.ad)}${k.bot ? '<span class="bot">BOT</span>' : ''}</td><td class="n">${k.les}</td><td class="n">${k.olum}</td></tr>`).join('') + '</table>';
  }
  skorTablosu(goster, liste, baslik) {
    this.skorTablo.hidden = !goster;
    if (!goster) return;
    const h = `<h3>${kacis(baslik)}</h3>` + this.tablo(liste);
    if (!this._ayni('tablo', h)) this.skorTablo.innerHTML = h;
  }
  macSonu() { }

  adsNokta(v) { const o = v.toFixed(2); if (this._adsO !== o) { this._adsO = o; this.adsNoktaEl.style.opacity = o; } }
  nokta(v) { const o = v.toFixed(2); if (this._noktaO !== o) { this._noktaO = o; this.noktaEl.style.opacity = o; this.hud.classList.toggle('noktada', v > 0.5); } }
  durbun(v) { if (!this._ayni('durbun', v)) this.durbunEl.hidden = !v; this.hud.classList.toggle('durbunde', !!v); }

  geriSayim(kalan) {
    if (kalan == null) { if (!this._ayni('gs', 'yok')) this.geriSayimEl.hidden = true; return; }
    const n = Math.max(1, Math.ceil(kalan));
    if (this._ayni('gs', n)) return;
    this.geriSayimEl.hidden = false;
    this.geriSayimEl.querySelector('b').textContent = n;
    this.geriSayimFn?.(n);
  }

  // silah seçim paneli (geri sayım ve ölüm ekranında)
  donanimGoster(v, not = '') {
    this.donanimEl.hidden = !v;
    if (v) {
      this.donanimDoldur?.(this.donanimEl);
      if (not) this.donanimEl.insertAdjacentHTML('afterbegin', `<div class="donanimNot">${kacis(not)}</div>`);
      this.imlecX = innerWidth / 2; this.imlecY = innerHeight * 0.62; this.imlecCiz();
    }
    this.imlec.hidden = !v;
  }
  donanimAcik() { return !this.donanimEl.hidden; }
  imlecOynat(dx, dy) { this.imlecX = Math.max(0, Math.min(innerWidth, this.imlecX + dx)); this.imlecY = Math.max(0, Math.min(innerHeight, this.imlecY + dy)); this.imlecCiz(); }
  imlecCiz() {
    this.imlec.style.transform = `translate(${this.imlecX}px, ${this.imlecY}px)`;
    const el = document.elementFromPoint(this.imlecX, this.imlecY);
    for (const k of this.donanimEl.querySelectorAll('.kart.uzerinde')) k.classList.remove('uzerinde');
    el?.closest?.('.kart')?.classList.add('uzerinde');
  }
  imlecTikla() { const el = document.elementFromPoint(this.imlecX, this.imlecY); el?.closest?.('button, .kart')?.click(); }

  sohbet(ad, renk, metin) {
    const el = document.createElement('div');
    el.innerHTML = `<b style="color:${kacis(renk)}">${kacis(ad)}:</b> ${kacis(metin)}`;
    this.sohbetAkis.appendChild(el);
    setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 500); }, 8000);
    while (this.sohbetAkis.children.length > 6) this.sohbetAkis.firstChild.remove();
  }
  sohbetGirdi(acik, bitti) {
    this.sohbetKutu.hidden = !acik;
    if (!acik) return;
    const g = this.sohbetGir;
    g.value = ''; g.focus();
    const kapat = (metin) => { g.onkeydown = null; g.onblur = null; this.sohbetKutu.hidden = true; bitti(metin); };
    g.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') kapat(g.value.trim()); else if (e.key === 'Escape') kapat(''); };
    g.onblur = () => kapat('');
  }

  adim(dt) {
    if (this.vurusT > 0) { this.vurusT -= dt; if (this.vurusT <= 0) this.vurus.style.opacity = 0; }
    if (this.nisanTepki > 0) this.nisanTepki = Math.max(0, this.nisanTepki - dt * 7);
    if (this.duyuruT > 0) { this.duyuruT -= dt; if (this.duyuruT <= 0) this.duyuruEl.classList.remove('goster'); }
    if (this.ipucuT > 0) { this.ipucuT -= dt; if (this.ipucuT <= 0) this.ipucuEl.classList.remove('goster'); }
    if (this.kanKenarT > 0) { this.kanKenarT -= dt; this.kanKenar.style.opacity = Math.max(0, this.kanKenarT / 0.35).toFixed(2); }
  }
}
