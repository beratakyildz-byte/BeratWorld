/* Lezzet Dünyası — açılış, ekranlar, kayıt, ana döngü */
(function () {
'use strict';
const V = window.VERI, M = window.MOTOR, C = window.CIZIM, S = window.SES;
const W = 1280, H = 720;
const KAYIT_ANAHTAR = 'ciraktansefe_kayit_v1';
const RID = V.RESTORAN.map(r => r.id);

// ------------------------------------------------------------------ kayıt
function yeniKayit() {
  const r = {};
  RID.forEach((id, i) => r[id] = { acik: i === 0, yildiz: new Array(V.BOLUM_SAYISI).fill(0), gecilen: 0, gel: {}, dekor: {}, eleman: {} });
  return { oyun: 'CiraktanSefe', surum: 1, para: 0, toplamKazanc: 0, r, sinav: {}, ogretilen: {}, sonRestoran: 'burger',
    ayar: { ses: true, muzik: true, titresim: true, yardim: 'yeni' }, ist: { musteri: 0, kacan: 0, yanik: 0, enKombo: 0, oyun: 0 } };
}
function kayitDuzelt(k) {
  const v = yeniKayit();
  if (!k || typeof k !== 'object' || k.oyun !== 'CiraktanSefe') throw new Error('Bu dosya bir Lezzet Dünyası kaydı değil.');
  const sayi = (x, d) => (typeof x === 'number' && isFinite(x) && x >= 0) ? x : d;
  v.para = Math.floor(sayi(k.para, 0)); v.toplamKazanc = sayi(k.toplamKazanc, 0);
  for (const id of RID) {
    const a = (k.r && k.r[id]) || {}, b = v.r[id];
    b.acik = id === 'burger' ? true : !!a.acik;
    if (Array.isArray(a.yildiz)) a.yildiz.slice(0, V.BOLUM_SAYISI).forEach((y, i) => b.yildiz[i] = Math.max(0, Math.min(3, y | 0)));
    b.gecilen = Math.max(0, Math.min(V.BOLUM_SAYISI, sayi(a.gecilen, 0) | 0));
    for (const g of V.GELISTIRME[id]) b.gel[g.id] = Math.max(0, Math.min(g.maliyet.length - 1, (a.gel && a.gel[g.id]) | 0));
    for (const d of V.DEKOR[id]) b.dekor[d.id] = !!(a.dekor && a.dekor[d.id]);
    for (const e of V.ELEMAN[id]) b.eleman[e.id] = !!(a.eleman && a.eleman[e.id]);
    if (a.kayip && typeof a.kayip === 'object') { b.kayip = {}; for (const n in a.kayip) b.kayip[n] = Math.max(0, a.kayip[n] | 0); }
  }
  for (const id of RID) v.sinav[id] = !!(k.sinav && k.sinav[id]);
  v.ogretilen = (k.ogretilen && typeof k.ogretilen === 'object') ? k.ogretilen : {};
  if (k.ayar) Object.assign(v.ayar, k.ayar);
  if (k.ist) Object.assign(v.ist, k.ist);
  v.sonRestoran = RID.includes(k.sonRestoran) ? k.sonRestoran : 'burger';
  return v;
}
let K;
try { const ham = localStorage.getItem(KAYIT_ANAHTAR); K = ham ? kayitDuzelt(JSON.parse(ham)) : yeniKayit(); } catch (e) { K = yeniKayit(); }
function kaydet() { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(K)); } catch (e) {} }
window.K_KAYIT = () => K; // testler için

const bulunma = n => { const s = n % 10, o = (n % 100) / 10 | 0; const ek = s ? ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'][s] : ['da', 'da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da'][o]; return `${n}'${ek}`; };
window.BULUNMA = bulunma;
const unvan = () => V.UNVANLAR[Math.min(V.UNVANLAR.length - 1, RID.filter(id => K.sinav[id]).length)];
const kolaylik = (rid, n) => { const k = (K.r[rid].kayip || {})[n] || 0; return k >= 4 ? 2 : k >= 2 ? 1 : 0; };
const profil = (rid, n, guc) => ({ gel: K.r[rid].gel, dekor: K.r[rid].dekor, eleman: K.r[rid].eleman, kolaylik: kolaylik(rid, n), guc: guc || null });

// ------------------------------------------------------------------ sahne ölçekleme ve döndürme
const sahneEl = document.getElementById('sahne'), tuval = document.getElementById('tuval'), ctx = tuval.getContext('2d');
let olcek = 1, dondur = false, tx = 0, ty = 0, pikselOlcek = 1;
const dokunmatik = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
function boyutla() {
  const vw = window.innerWidth, vh = window.innerHeight;
  dondur = dokunmatik && vh > vw;
  if (dondur) { olcek = Math.min(vh / W, vw / H); tx = (vw + H * olcek) / 2; ty = (vh - W * olcek) / 2; sahneEl.style.transform = `translate(${tx}px,${ty}px) rotate(90deg) scale(${olcek})`; }
  else { olcek = Math.min(vw / W, vh / H); tx = (vw - W * olcek) / 2; ty = (vh - H * olcek) / 2; sahneEl.style.transform = `translate(${tx}px,${ty}px) scale(${olcek})`; }
  pikselOlcek = Math.min(2.5, olcek * (window.devicePixelRatio || 1));
  tuval.width = Math.round(W * pikselOlcek); tuval.height = Math.round(H * pikselOlcek);
  C.olcekAyarla(pikselOlcek);
  arkaplanCizildi = false;
}
function ekranToSahne(cx, cy) {
  if (dondur) return { x: (cy - ty) / olcek, y: (tx - cx) / olcek };
  return { x: (cx - tx) / olcek, y: (cy - ty) / olcek };
}
window.addEventListener('resize', boyutla);
window.addEventListener('orientationchange', () => setTimeout(boyutla, 200));

// ------------------------------------------------------------------ yardımcı DOM
const $ = s => document.querySelector(s);
const ekranlar = $('#ekranlar');
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
function ikon(w, h, fn, pad) {
  const cv = document.createElement('canvas'), k = Math.min(2, (window.devicePixelRatio || 1) * olcek * 1.2) || 1;
  cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const c = cv.getContext('2d'); c.scale(k, k); c.translate(w / 2, h / 2); fn(c);
  return cv;
}
const altinIkon = (s) => ikon(s || 40, s || 40, c => C.altin(c, 0, 0, (s || 40) * 0.4));
const yildizIkon = (s, dolu) => ikon(s, s, c => C.yildiz(c, 0, 0, s * 0.44, dolu));
function mesaj(yazi, sure) {
  const m = el(`<div class="mesaj">${yazi}</div>`); sahneEl.appendChild(m);
  setTimeout(() => m.remove(), sure || 2200);
}
function cuzdanHtml() { return `<div class="cuzdan" data-cuzdan><span data-para>${K.para}</span></div>`; }
function cuzdanBagla(kok) { kok.querySelectorAll('[data-cuzdan]').forEach(cz => { if (!cz.querySelector('canvas')) cz.prepend(altinIkon(40)); }); }
function cuzdanGuncelle() { document.querySelectorAll('[data-para]').forEach(e => e.textContent = K.para); }
function tik() { S.cal('tik'); }

// ------------------------------------------------------------------ ekran yönetimi
let aktifEkran = null, sahne = null, pencereEl = null, arkaRestoran = 'burger', arkaplanCizildi = false;
function ekranGoster(ad, kur) {
  ekranlar.innerHTML = '';
  pencereEl = null;
  const e = el(`<div class="ekran aktif" id="${ad}"></div>`);
  ekranlar.appendChild(e);
  kur(e);
  cuzdanBagla(e);
  aktifEkran = ad;
  arkaplanCizildi = false;
  document.body.classList.toggle('oyunda', ad === 'ekOyun');
}
function pencere(html, kapatilabilir) {
  pencereKapat();
  const p = el(`<div class="ekran aktif" id="pencere"><div class="ortu"></div><div class="pencere">${html}</div></div>`);
  ekranlar.appendChild(p); pencereEl = p;
  if (kapatilabilir) p.querySelector('.ortu').onclick = () => { tik(); pencereKapat(); };
  cuzdanBagla(p);
  return p;
}
function pencereKapat() { if (pencereEl) { pencereEl.remove(); pencereEl = null; } }

// ------------------------------------------------------------------ başlık
function baslik() {
  arkaRestoran = K.sonRestoran;
  S.muzik('menu');
  ekranGoster('ekBaslik', e => {
    e.innerHTML = `<div class="ortu" style="background:rgba(30,18,12,.35)"></div>
      <a class="bw-geri" href="../">← beratworld</a>
      <div class="kose">${cuzdanHtml()}<button class="dg mavi ikondg" data-ayar title="Ayarlar">⚙</button></div>
      <div class="logo"></div>
      <div class="alt"><button class="dg yesil" data-oyna>OYNA</button><div class="bilgi">Unvanın: <b>${unvan()}</b> · Toplam ${toplamYildiz()} ★</div></div>`;
    e.querySelector('.logo').appendChild(logoCiz());
    e.querySelector('[data-oyna]').onclick = () => { S.baslat(); tik(); kariyer(); };
    e.querySelector('[data-ayar]').onclick = () => { S.baslat(); tik(); ayarlar(); };
  });
}
function toplamYildiz(rid) { return (rid ? [rid] : RID).reduce((a, id) => a + K.r[id].yildiz.reduce((x, y) => x + y, 0), 0); }
function logoCiz() {
  return ikon(700, 300, c => {
    // şef şapkası ve burger
    c.save(); c.translate(0, -40);
    c.save(); c.translate(-270, 30); c.rotate(-0.15); C.burger(c, 120, { kofte: 1, peynir: 1, domates: 1, marul: 1 }, true); c.restore();
    c.save(); c.translate(275, 34); c.rotate(0.12); C.YEMEK.hamur(c, 130, 'pizzaHamur', 1, { sos: 1, kasar: 1, sucuk: 1, mantar: 1 }, 'pismis', 4); c.restore();
    c.restore();
    c.save(); c.translate(0, -78);
    C.rr(c, -46, -10, 92, 30, 8); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = C.OUT; c.stroke();
    for (let i = 0; i < 3; i++) { C.el(c, -30 + i * 30, -34, 30, 28); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    C.rr(c, -44, -22, 88, 24, 6); c.fillStyle = '#fff'; c.fill();
    c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 92; c.font = `700 ${fs}px Fredoka, sans-serif`; while (c.measureText('Lezzet Dünyası').width > 640 && fs > 50) { fs -= 2; c.font = `700 ${fs}px Fredoka, sans-serif`; } c.lineJoin = 'round';
    c.lineWidth = 18; c.strokeStyle = '#3e2723'; c.strokeText('Lezzet Dünyası', 0, 40);
    c.fillStyle = C.lg(c, 0, 0, 0, 80, [[0, '#ffe082'], [1, '#ff8f00']]); c.fillText('Lezzet Dünyası', 0, 40);
    c.font = '600 26px Fredoka, sans-serif'; c.lineWidth = 7; c.strokeText('Çıraktan şefe uzanan lezzet yolculuğu', 0, 112);
    c.fillStyle = '#fff'; c.fillText('Çıraktan şefe uzanan lezzet yolculuğu', 0, 112);
  });
}

// ------------------------------------------------------------------ kariyer
function kariyer() {
  S.muzik('menu');
  ekranGoster('ekKariyer', e => {
    e.innerHTML = `<div class="ortu"></div><div class="ust"><button class="geri" data-geri>◂ Ana menü</button><h1>Kariyer</h1><div class="unvan">${unvan()}</div>${cuzdanHtml()}</div><div class="kartlar"></div>`;
    e.querySelector('[data-geri]').onclick = () => { tik(); baslik(); };
    const kartlar = e.querySelector('.kartlar');
    V.RESTORAN.forEach((r, i) => {
      const kr = K.r[r.id];
      const onceki = i > 0 ? V.RESTORAN[i - 1] : null;
      const sinavTamam = !onceki || K.sinav[onceki.id];
      let durum, dugme;
      if (kr.acik) { durum = `<div class="yildizlar">★ ${toplamYildiz(r.id)} / 120 · Bölüm ${Math.min(40, kr.gecilen + 1)}</div>`; dugme = `<button class="dg yesil" data-gir="${r.id}">Gir ▸</button>`; }
      else if (!sinavTamam) { durum = `<div class="yildizlar" style="color:#8d6e63">🔒 Önce ${onceki.kisaAd} terfi sınavını geç</div>`; dugme = `<button class="dg gri" disabled>Kilitli</button>`; }
      else { durum = `<div class="yildizlar">Terfi sınavı geçildi!</div>`; dugme = `<button class="dg" data-al="${r.id}">Aç: ${r.acilisBedeli} altın</button>`; }
      const k = el(`<div class="rkart ${kr.acik ? '' : 'kilitli'}"><div class="cizim"></div><span class="rozet">${r.unvan}</span><h2>${r.ad}</h2><p>${r.aciklama}</p>${durum}${dugme}</div>`);
      k.querySelector('.cizim').appendChild(restoranResmi(r));
      kartlar.appendChild(k);
    });
    V.YAKINDA.forEach(y => {
      const k = el(`<div class="rkart yakinda"><div class="cizim"></div><span class="rozet">${y.unvan}</span><h2>${y.ad}</h2><p>${y.aciklama}</p><div class="yildizlar" style="color:#8d6e63">Yakında</div></div>`);
      k.querySelector('.cizim').appendChild(ikon(264, 170, c => { c.fillStyle = '#d7ccc8'; c.fillRect(-132, -85, 264, 170); c.font = '700 70px Fredoka'; c.fillStyle = '#a1887f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 0); }));
      kartlar.appendChild(k);
    });
    kartlar.addEventListener('wheel', ev => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { kartlar.scrollLeft += ev.deltaY; ev.preventDefault(); } }, { passive: false });
    // fareyle sürükleyerek kaydırma
    let sur = null;
    kartlar.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse') sur = { x: ev.clientX, s: kartlar.scrollLeft, id: ev.pointerId, aktif: false }; });
    kartlar.addEventListener('pointermove', ev => {
      if (!sur) return;
      const dx = ev.clientX - sur.x;
      if (!sur.aktif && Math.abs(dx) > 8) { sur.aktif = true; try { kartlar.setPointerCapture(sur.id); } catch (e) {} }
      if (sur.aktif) kartlar.scrollLeft = sur.s - dx / olcek;
    });
    const bitir = () => { sur = null; };
    kartlar.addEventListener('pointerup', bitir); kartlar.addEventListener('pointercancel', bitir); kartlar.addEventListener('lostpointercapture', bitir);
    e.querySelectorAll('[data-gir]').forEach(b => b.onclick = () => { tik(); restoran(b.dataset.gir); });
    e.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { tik(); restoranAc(b.dataset.al); });
  });
}
function restoranResmi(r) {
  return ikon(264, 170, c => {
    c.fillStyle = r.id === 'burger' ? '#ffe0b2' : r.id === 'doner' ? '#b2dfdb' : '#ffccbc'; c.fillRect(-132, -85, 264, 170);
    if (r.id === 'burger') { c.save(); c.translate(-50, 10); C.burger(c, 120, { kofte: 2, peynir: 1, domates: 1, marul: 1 }, true); c.restore(); c.save(); c.translate(60, 20); C.YEMEK.patates(c, 90); c.restore(); c.save(); c.translate(110, 10); C.YEMEK.kola(c, 70); c.restore(); }
    else if (r.id === 'doner') { c.save(); c.translate(-60, 0); c.scale(0.55, 0.55); C.donerSis(c, { x: 0, y: 0, w: 190, h: 270 }, 3, 3, 0); c.restore(); c.save(); c.translate(40, 20); C.YEMEK.durumSarili(c, 130, { et: 1, domates: 1 }); c.restore(); c.save(); c.translate(105, 0); C.YEMEK.cay(c, 70); c.restore(); }
    else { c.save(); c.translate(-40, 10); C.YEMEK.hamur(c, 150, 'pizzaHamur', 1, { sos: 1, kasar: 1, sucuk: 1, mantar: 1, biber: 1 }, 'pismis', 4); c.restore(); c.save(); c.translate(70, 30); c.rotate(-0.3); C.YEMEK.hamur(c, 130, 'pideHamur', 1, { kasar: 1, kiyma: 1, yumurta: 1 }, 'pismis', 2); c.restore(); }
  });
}
function restoranAc(rid) {
  const r = V.RESTORAN.find(x => x.id === rid);
  const p = pencere(`<h2>${r.ad}</h2><p>Bu restoranı ${r.acilisBedeli} altına açmak ister misin?</p><div class="dgler"><button class="dg gri" data-hayir>Vazgeç</button><button class="dg yesil" data-evet ${K.para < r.acilisBedeli ? 'disabled' : ''}>Aç (${r.acilisBedeli})</button></div>${K.para < r.acilisBedeli ? `<p style="color:#c62828">${r.acilisBedeli - K.para} altın daha lazım. Önceki bölümleri oynayıp yıldız toplayabilirsin.</p>` : ''}`, true);
  p.querySelector('[data-hayir]').onclick = () => { tik(); pencereKapat(); };
  p.querySelector('[data-evet]').onclick = () => {
    if (K.para < r.acilisBedeli) return;
    K.para -= r.acilisBedeli; K.r[rid].acik = true; kaydet(); S.cal('satinal');
    pencereKapat(); restoran(rid);
  };
}

// ------------------------------------------------------------------ restoran: bölüm haritası
function restoran(rid) {
  K.sonRestoran = rid; arkaRestoran = rid; kaydet();
  S.muzik('menu');
  const r = V.RESTORAN.find(x => x.id === rid), kr = K.r[rid];
  ekranGoster('ekRestoran', e => {
    e.innerHTML = `<div class="ortu" style="background:rgba(30,18,12,.45)"></div><div class="ust"><button class="geri" data-geri>◂ Kariyer</button><h1>${r.ad}</h1>${cuzdanHtml()}</div>
      <div class="govde"><div class="bolumler"></div><div class="yan">
        <div class="kutucuk">Yıldız: <b>${toplamYildiz(rid)}</b> / 120<br>Unvan: <b>${unvan()}</b></div>
        <button class="dg yesil" data-oyna>Oyna ▸</button>
        <button class="dg" data-mutfak>Mutfak</button>
        <button class="dg mavi" data-tarif>Tarif defteri</button>
        <button class="dg gri kucuk" data-ayar>⚙ Ayarlar</button>
      </div></div>`;
    const b = e.querySelector('.bolumler');
    const siradaki = Math.min(V.BOLUM_SAYISI, kr.gecilen + 1);
    for (let n = 1; n <= V.BOLUM_SAYISI; n++) {
      const tur = V.bolumTuru(n), kilit = n > kr.gecilen + 1, y = kr.yildiz[n - 1];
      const turEt = { kalabalik: '⏱', kusursuz: '♥', temiz: '✨', vip: '★', sinav: '🎓' }[tur];
      const d = el(`<button class="bd ${kilit ? 'kilit' : ''} ${n === siradaki && !kilit ? 'siradaki' : ''} ${tur === 'sinav' ? 'sinav' : ''}">${kilit ? '🔒' : n}<span class="y">${kilit ? '' : [0, 1, 2].map(i => i < y ? '<b>★</b>' : '<i>★</i>').join('')}</span>${turEt && !kilit ? `<span class="tur">${turEt}</span>` : ''}</button>`);
      if (!kilit) d.onclick = () => { tik(); bolumBasi(rid, n); };
      b.appendChild(d);
    }
    e.querySelector('[data-geri]').onclick = () => { tik(); kariyer(); };
    e.querySelector('[data-oyna]').onclick = () => { tik(); bolumBasi(rid, siradaki); };
    e.querySelector('[data-mutfak]').onclick = () => { tik(); mutfak(rid); };
    e.querySelector('[data-tarif]').onclick = () => { tik(); tarifDefteri(rid); };
    e.querySelector('[data-ayar]').onclick = () => { tik(); ayarlar(); };
  });
}

// ------------------------------------------------------------------ mutfak (geliştirmeler, dekor, elemanlar)
function mutfak(rid, sekme) {
  sekme = sekme || 'alet';
  const r = V.RESTORAN.find(x => x.id === rid), kr = K.r[rid];
  ekranGoster('ekMutfak', e => {
    e.innerHTML = `<div class="ortu" style="background:rgba(30,18,12,.55)"></div><div class="ust"><button class="geri" data-geri>◂ Bölümler</button><h1>Mutfak · ${r.kisaAd}</h1>${cuzdanHtml()}</div>
      <div class="sekmeler"><button class="sekme ${sekme === 'alet' ? 'aktif' : ''}" data-s="alet">Aletler</button><button class="sekme ${sekme === 'dekor' ? 'aktif' : ''}" data-s="dekor">Dekorasyon</button><button class="sekme ${sekme === 'eleman' ? 'aktif' : ''}" data-s="eleman">Elemanlar</button></div>
      <div class="liste"></div>`;
    e.querySelector('[data-geri]').onclick = () => { tik(); restoran(rid); };
    e.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { tik(); mutfak(rid, b.dataset.s); });
    const l = e.querySelector('.liste');
    const satir = (cizimFn, baslik, ortaHtml, fiyat, al) => {
      const u = el(`<div class="urun"><div class="cz"></div><div class="ic"><h3>${baslik}</h3>${ortaHtml}</div><div class="sag"></div></div>`);
      u.querySelector('.cz').replaceWith(ikon(76, 76, cizimFn));
      const sag = u.querySelector('.sag');
      if (fiyat == null) sag.innerHTML = '<span class="tamam">✔ Tamam</span>';
      else {
        const d = el(`<button class="dg kucuk ${K.para >= fiyat ? 'yesil' : 'gri'}">${fiyat}</button>`);
        d.prepend(altinIkon(24));
        d.disabled = K.para < fiyat;
        d.onclick = () => { if (K.para < fiyat) return; K.para -= fiyat; al(); kaydet(); S.cal('satinal'); mutfak(rid, sekme); mesaj('Satın alındı!', 1200); };
        sag.appendChild(d);
      }
      l.appendChild(u);
    };
    if (sekme === 'alet') {
      for (const g of V.GELISTIRME[rid]) {
        const sv = kr.gel[g.id] || 0, max = g.maliyet.length - 1;
        const sonraki = sv < max ? g.seviyeler[sv + 1] : null;
        const istId = r.istasyonlar.find(s => s.gelistirme === g.id);
        const acilis = istId ? r.istasyonAcilis[istId.id] : 1;
        const kilitNot = acilis > kr.gecilen + 1 ? `<small style="color:#c62828">Bölüm ${bulunma(acilis)} kullanılır</small>` : '';
        satir(c => C.malzemeIkon(c, g.ikon, 56), g.ad,
          `<div class="sv">${g.maliyet.slice(1).map((_, i) => `<i class="${i < sv ? 'd' : ''}"></i>`).join('')}</div><small>Şimdi: ${g.seviyeler[sv]}${sonraki ? `<br>Sonraki: <b>${sonraki}</b>` : ''}</small>${kilitNot}`,
          sonraki ? Math.round(g.maliyet[sv + 1]) : null, () => { kr.gel[g.id] = sv + 1; });
      }
    } else if (sekme === 'dekor') {
      for (const d of V.DEKOR[rid]) {
        satir(c => dekorIkon(c, d.id), d.ad, `<small>${d.sabir ? `Müşteriler %${Math.round(d.sabir * 100)} daha sabırlı` : `Bahşişler %${Math.round(d.bahsis * 100)} daha fazla`}</small>`,
          kr.dekor[d.id] ? null : d.maliyet, () => { kr.dekor[d.id] = true; });
      }
    } else {
      for (const m of V.ELEMAN[rid]) {
        const kar = { kasiyer: { ten: '#e8b98f', sac: '#3b2a20', sacTip: 'kisa', gomlek: '#43a047', id: 'k' }, komi: { ten: '#d9a07a', sac: '#1f1a17', sacTip: 'kisa', gomlek: '#ff7043', id: 'm' }, garson: { ten: '#f5d3b8', sac: '#7a3e1d', sacTip: 'atkuyrugu', gomlek: '#212121', id: 'g' } }[m.id];
        satir(c => { c.save(); c.translate(0, -2); C.karakter(c, kar, 'mutlu', 0, 1, 0.62); c.restore(); }, m.ad, `<small>${m.is}</small>`, kr.eleman[m.id] ? null : m.maliyet, () => { kr.eleman[m.id] = true; });
      }
    }
  });
}
function dekorIkon(c, id) {
  if (id === 'masa') { C.rr(c, -28, -8, 56, 10, 4); c.fillStyle = '#e53935'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.OUT; c.stroke(); c.fillStyle = C.OUT; c.fillRect(-22, 2, 5, 22); c.fillRect(17, 2, 5, 22); }
  else if (id === 'cicek') { C.rr(c, -14, 4, 28, 22, 5); c.fillStyle = '#d84315'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.OUT; c.stroke(); for (let i = 0; i < 5; i++) { const a = i * 1.26; C.el(c, Math.cos(a) * 11, -14 + Math.sin(a) * 11, 8, 8); c.fillStyle = '#f06292'; c.fill(); c.stroke(); } C.el(c, 0, -14, 6, 6); c.fillStyle = '#ffeb3b'; c.fill(); }
  else if (id === 'muzik') { C.rr(c, -26, -18, 52, 40, 8); c.fillStyle = '#8d6e63'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.OUT; c.stroke(); C.el(c, -10, 2, 10, 10); c.fillStyle = '#3e2723'; c.fill(); c.fillStyle = '#fff'; c.font = '700 22px Fredoka'; c.textAlign = 'center'; c.fillText('♪', 13, 10); }
  else { C.rr(c, -30, -16, 60, 32, 8); c.fillStyle = '#212121'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.OUT; c.stroke(); c.save(); c.shadowColor = '#ff4081'; c.shadowBlur = 10; c.fillStyle = '#ff80ab'; c.font = '700 18px Fredoka'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AÇIK', 0, 1); c.restore(); }
}

// ------------------------------------------------------------------ tarif defteri
function tarifAdimlari(tid) {
  const t = V.TARIF[tid], ad = m => V.MALZEME[m].ad;
  const bel = m => V.MALZEME[m].bel || V.MALZEME[m].kisa;
  const B = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  const a = [];
  if (t.tip === 'tabak' || t.tip === 'firin') {
    a.push(`${B(bel(t.taban))} tezgâha koy`);
    if (t.tip === 'firin') a.push('Hamura dokunup aç');
    for (const m in t.parca) {
      const n = t.parca[m] > 1 ? `${t.parca[m]} kez ` : '';
      if (m === 'kofte') a.push(`Köfteyi ızgarada pişir, ${n}tabağa al`);
      else if (m === 'et') a.push(`Dönerden ${n}et kes`);
      else a.push(`${n}${ad(m)} ekle`);
    }
    if (t.sarma) a.push('Dürümü sar');
    if (t.tip === 'firin') { a.push('Fırına sür, pişince al'); if (t.kesim === 'dilim') a.push('İstenen sayıda dilimle'); else if (t.kesim === 'parca') a.push('Pideyi dilimle'); a.push('VER düğmesine bas'); }
    else a.push('Müşteriye ver');
  } else if (t.tip === 'tutucu') { const g = t.urun === 'patates' ? 'patatesCig' : 'soganCig'; a.push(`${B(bel(g))} fritöze at`, 'Pişince sıcak tezgâha al', 'Müşteriye ver'); }
  else if (t.tip === 'makine') a.push('Makineye dokun, dolsun', 'Dolunca müşteriye ver');
  else if (t.tip === 'dogrudan') a.push('Dolaba dokun, müşteriye gitsin');
  else if (t.tip === 'pisirici') a.push(`${B(bel(t.urun))} makineye koy`, 'Pişince dokunup müşteriye ver');
  return a;
}
function tarifDefteri(rid) {
  const r = V.RESTORAN.find(x => x.id === rid), kr = K.r[rid];
  ekranGoster('ekTarif', e => {
    e.innerHTML = `<div class="ortu" style="background:rgba(30,18,12,.55)"></div><div class="ust"><button class="geri" data-geri>◂ Bölümler</button><h1>Tarif defteri · ${r.kisaAd}</h1>${cuzdanHtml()}</div><div class="liste tarifler" style="top:104px;border-radius:24px"></div>`;
    e.querySelector('[data-geri]').onclick = () => { tik(); restoran(rid); };
    const l = e.querySelector('.liste');
    for (const [n, tid] of r.acilis) {
      const t = V.TARIF[tid], acik = n <= kr.gecilen + 1;
      const parca = t.parca ? Object.keys(t.parca).map(m => `<span>${t.parca[m] > 1 ? t.parca[m] + '× ' : ''}${V.MALZEME[m].ad}</span>`).join('') : '';
      const k = el(`<div class="tarif ${acik ? '' : 'kapali'}"><div class="cz"></div><h3>${acik ? t.ad : '???'}</h3><div class="cipler">${acik ? (t.taban ? `<span>${V.MALZEME[t.taban].ad}</span>` : '') + parca : ''}</div><p>${acik ? `Fiyat: ${Math.round(t.fiyat * r.fiyatCarpan)} altın · ${t.bilgi}` : `Bölüm ${bulunma(n)} açılır`}</p></div>`);
      k.querySelector('.cz').replaceWith(ikon(260, 120, c => { if (acik) C.tarifIkon(c, tid, 100); else { c.font = '700 60px Fredoka'; c.fillStyle = '#bcaaa4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 0); } }));
      l.appendChild(k);
    }
  });
}

// ------------------------------------------------------------------ ayarlar
function ayarlar(oyundan) {
  const a = K.ayar;
  const anahtar = (ad, deger, sec) => `<div class="anahtar" data-a="${ad}">${sec.map(([v, y]) => `<button data-v="${v}" class="${String(deger) === String(v) ? 'sec' : ''}">${y}</button>`).join('')}</div>`;
  const p = pencere(`<h2>Ayarlar</h2><div class="ayarlar">
      <span>Sesler</span>${anahtar('ses', a.ses, [[true, 'Açık'], [false, 'Kapalı']])}
      <span>Müzik</span>${anahtar('muzik', a.muzik, [[true, 'Açık'], [false, 'Kapalı']])}
      <span>Titreşim</span>${anahtar('titresim', a.titresim, [[true, 'Açık'], [false, 'Kapalı']])}
      <span>Yardım okları</span>${anahtar('yardim', a.yardim, [['her', 'Her zaman'], ['yeni', 'Yeni tariflerde'], ['kapali', 'Kapalı']])}
    </div>
    <div class="dgler"><button class="dg mavi kucuk" data-tam>⛶ Tam ekran</button><button class="dg kucuk" data-indir>Kaydı indir</button><button class="dg kucuk" data-yukle>Kayıt yükle</button>${oyundan ? '' : '<button class="dg kirmizi kucuk" data-sifirla>Sıfırla</button>'}</div>
    <div class="dgler"><button class="dg yesil" data-kapat>Tamam</button></div>
    <input type="file" accept=".json,application/json" style="display:none" data-dosya>`, true);
  p.querySelectorAll('[data-a]').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
    const ad = g.dataset.a; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
    a[ad] = v; kaydet(); S.ayarla(a.ses, a.muzik); tik();
    g.querySelectorAll('button').forEach(x => x.classList.toggle('sec', x === b));
    if (sahne) { sahne.yardimModu = a.yardim; const lv = sahne.G.lv; sahne.okGoster = a.yardim === 'her' || (a.yardim === 'yeni' && (lv.n <= 3 || !!lv.yeniTarif)); }
  }));
  p.querySelector('[data-kapat]').onclick = () => { tik(); pencereKapat(); if (oyundan) duraklat(); };
  p.querySelector('[data-tam]').onclick = () => { tik(); tamEkran(); };
  p.querySelector('[data-indir]').onclick = () => { tik(); kayitIndir(); };
  const dosya = p.querySelector('[data-dosya]');
  p.querySelector('[data-yukle]').onclick = () => { tik(); dosya.click(); };
  dosya.onchange = () => {
    const f = dosya.files && dosya.files[0]; if (!f) return;
    const okuyucu = new FileReader();
    okuyucu.onload = () => {
      try { const yeni = kayitDuzelt(JSON.parse(okuyucu.result)); K = yeni; kaydet(); S.ayarla(K.ayar.ses, K.ayar.muzik); pencereKapat(); mesaj('Kayıt yüklendi!'); if (sahne) { sahne = null; } baslik(); }
      catch (err) { mesaj(err.message || 'Kayıt okunamadı'); }
    };
    okuyucu.readAsText(f);
  };
  const sf = p.querySelector('[data-sifirla]');
  if (sf) sf.onclick = () => {
    tik();
    const q = pencere(`<h2>Emin misin?</h2><p>Bütün ilerlemen, altının ve yıldızların silinir. Bu geri alınamaz.</p><div class="dgler"><button class="dg gri" data-h>Vazgeç</button><button class="dg kirmizi" data-e>Evet, sıfırla</button></div>`, true);
    q.querySelector('[data-h]').onclick = () => { tik(); ayarlar(); };
    q.querySelector('[data-e]').onclick = () => { const ayar = K.ayar; K = yeniKayit(); K.ayar = ayar; kaydet(); pencereKapat(); baslik(); mesaj('İlerleme sıfırlandı'); };
  };
}
function kayitIndir() {
  kaydet();
  const t = new Date(), p = v => String(v).padStart(2, '0');
  const ad = `LezzetDunyasi_kayit_${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}.json`;
  const blob = new Blob([JSON.stringify(K, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  mesaj('Kayıt dosyası indirildi');
}
function tamEkran() {
  const d = document.documentElement;
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    const f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (f) { const p = f.call(d); if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); }
  } else { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x) x.call(document); }
}

// ------------------------------------------------------------------ bölüm başı
const TUR_METIN = {
  normal: null,
  kalabalik: 'Kalabalık saat! Müşteriler peş peşe gelecek.',
  kusursuz: 'Kusursuz gün: hiçbir müşteri kızgın gitmesin.',
  temiz: 'Temiz mutfak: hiçbir yemeği yakma.',
  vip: 'Özel konuk: Eleştirmen Bay Lezzet gelecek. Onu bekletme!',
  sinav: 'Terfi sınavı! Şef Usta seni izliyor. Bütün tarifler karışık gelecek, sakin ol!',
};
function bolumBasi(rid, n) {
  const rI = RID.indexOf(rid), lv = V.bolumUret(rI, n), r = V.RESTORAN[rI];
  const hedefHtml = lv.hedef.map((h, i) => `<div data-y="${i + 1}">${h}</div>`).join('');
  let yeni = '';
  if (lv.yeniTarif) {
    const t = V.TARIF[lv.yeniTarif];
    yeni = `<div class="yeniTarif"><div class="cz"></div><div><span class="etk">YENİ TARİF</span> <b style="font-size:24px">${t.ad}</b><ol>${tarifAdimlari(lv.yeniTarif).map(s => `<li>${s}</li>`).join('')}</ol></div></div>`;
  }
  let gorev = TUR_METIN[lv.tur];
  const kol = kolaylik(rid, n);
  if (kol && (lv.tur === 'kusursuz' || lv.tur === 'temiz')) gorev = lv.tur === 'kusursuz' ? `Kusursuz gün: en fazla ${kol} müşteri kızgın gidebilir.` : `Temiz mutfak: en fazla ${kol} yemek yanabilir.`;
  const sefNot = kol ? `<p style="color:#2e7d32;font-weight:700">Şef Usta: "Bu sefer müşteriler biraz daha sabırlı olacak, ocak da daha yavaş yakacak. Sen yaparsın!"</p>` : '';
  const p = pencere(`<h2>Bölüm ${n} <small style="font-size:24px;color:#8d6e63">· ${r.kisaAd}</small></h2>${gorev ? `<div class="gorev">${gorev}</div>` : `<p>${lv.musteriler.length} müşteri gelecek. Hedefe ulaş!</p>`}
    <div class="hedefler">${hedefHtml}</div>${sefNot}<div class="bbIki">${yeni}
    <div class="guclar"><span class="gbas">Güçlendirici (isteğe bağlı):</span>${V.GUC.map(g => { const f = Math.round(g.fiyat * r.fiyatCarpan); return `<button class="guc" data-guc="${g.id}" data-f="${f}" ${K.para < f ? 'disabled' : ''}><b>${g.ad}</b><small>${g.is}</small><i>${f}</i></button>`; }).join('')}</div></div>
    <div class="dgler"><button class="dg gri" data-geri>Geri</button><button class="dg yesil" data-basla>Başla!</button></div>`, true);
  p.querySelector('.pencere').classList.add('genis');
  if (!lv.yeniTarif) p.querySelector('.bbIki').classList.add('tek');
  let secGuc = null;
  p.querySelectorAll('[data-guc]').forEach(b => { b.querySelector('i').prepend(altinIkon(22)); b.onclick = () => { tik(); secGuc = secGuc === b.dataset.guc ? null : b.dataset.guc; p.querySelectorAll('[data-guc]').forEach(x => x.classList.toggle('sec', x.dataset.guc === secGuc)); }; });
  p.querySelectorAll('.hedefler div').forEach(d => { const y = +d.dataset.y; for (let i = 0; i < y; i++) d.prepend(yildizIkon(30, true)); d.appendChild(altinIkon(30)); });
  const cz = p.querySelector('.cz'); if (cz) cz.replaceWith(ikon(130, 110, c => C.tarifIkon(c, lv.yeniTarif, 96)));
  p.querySelector('[data-geri]').onclick = () => { tik(); pencereKapat(); };
  p.querySelector('[data-basla]').onclick = () => {
    S.baslat(); tik();
    let guc = null;
    if (secGuc) { const g = V.GUC.find(x => x.id === secGuc), f = Math.round(g.fiyat * r.fiyatCarpan); if (K.para >= f) { K.para -= f; guc = secGuc; kaydet(); } }
    bolumBaslat(rid, n, guc);
  };
}

function bolumBaslat(rid, n, guc) {
  const rI = RID.indexOf(rid), lv = V.bolumUret(rI, n);
  pencereKapat();
  ekranGoster('ekOyun', e => { e.style.pointerEvents = 'none'; });
  sahne = new window.Sahne({
    lv, profil: profil(rid, n, guc), kayit: K, ses: S, kaydet,
    bitince: (sonuc, G) => bolumSonu(rid, n, sonuc, G),
    duraklat: () => duraklat(),
    tamEkran,
  });
  S.muzik(rid);
}

// ------------------------------------------------------------------ duraklat
function duraklat() {
  if (!sahne || sahne.G.bitti) return;
  sahne.durdu = true;
  S.mutfak(0, 0);
  const p = pencere(`<h2>Mola</h2><p>Mutfak seni bekliyor!</p><div class="dgler" style="flex-direction:column;align-items:center">
    <button class="dg yesil" data-devam style="min-width:320px">Devam et</button>
    <button class="dg" data-yeniden style="min-width:320px">Baştan başla</button>
    <button class="dg mavi" data-ayar style="min-width:320px">Ayarlar</button>
    <button class="dg gri" data-cik style="min-width:320px">Bölümlere dön</button>
    <a class="dg gri kucuk" href="../" style="text-decoration:none">← beratworld</a></div>`);
  p.querySelector('[data-devam]').onclick = () => { tik(); pencereKapat(); sahne.durdu = false; };
  p.querySelector('[data-yeniden]').onclick = () => { tik(); const lv = sahne.G.lv; sahne = null; bolumBaslat(RID[lv.rIndex], lv.n); };
  p.querySelector('[data-ayar]').onclick = () => { tik(); ayarlar(true); };
  p.querySelector('[data-cik]').onclick = () => { tik(); const rid = RID[sahne.G.lv.rIndex]; sahne = null; restoran(rid); };
}

// ------------------------------------------------------------------ bölüm sonu
function bolumSonu(rid, n, sonuc, G) {
  if (!sahne || sahne.G !== G) return;
  S.mutfak(0, 0);
  const kr = K.r[rid];
  const oncekiYildiz = kr.yildiz[n - 1];
  K.para += sonuc.para; K.toplamKazanc += sonuc.para;
  K.ist.oyun++; K.ist.musteri += sonuc.servis; K.ist.kacan += sonuc.kacan; K.ist.yanik += sonuc.yanik; K.ist.enKombo = Math.max(K.ist.enKombo, sonuc.enKombo);
  let terfi = false;
  kr.kayip = kr.kayip || {};
  if (sonuc.gecti) delete kr.kayip[n]; else kr.kayip[n] = (kr.kayip[n] || 0) + 1;
  if (sonuc.gecti) {
    kr.yildiz[n - 1] = Math.max(oncekiYildiz, sonuc.yildiz);
    if (n > kr.gecilen) kr.gecilen = n;
    if (n === V.SINAV_BOLUMU && !K.sinav[rid]) { K.sinav[rid] = true; terfi = true; }
  }
  kaydet();
  const neden = { para: 'Hedefe ulaşamadın.', kusursuz: 'Bir müşteri kızgın gitti.', temiz: 'Bir yemek yandı.', vip: 'Eleştirmen beklemekten sıkılıp gitti.', sinav: 'Terfi sınavı için 2 yıldız gerekiyor.' }[sonuc.neden];
  S.cal(sonuc.gecti ? 'zafer' : 'kaybet');
  const r = V.RESTORAN.find(x => x.id === rid);
  const p = pencere(`<h2>${sonuc.gecti ? (sonuc.yildiz === 3 ? 'Mükemmel!' : 'Harika iş!') : 'Olmadı…'}</h2>
    <div class="sonucYildiz"></div>
    ${sonuc.gecti ? '' : `<p style="color:#c62828;font-weight:700">${neden || ''} Bir daha dene!</p>`}
    <div class="kazanc" data-kaz>+${sonuc.para}</div>
    <div class="istat"><span>Servis: ${sonuc.servis}/${sonuc.toplamMusteri}</span><span>Kaçan: ${sonuc.kacan}</span><span>Yanan: ${sonuc.yanik}</span><span>En iyi kombo: ×${sonuc.enKombo}</span></div>
    <div class="dgler"><button class="dg gri" data-tekrar>Tekrar</button><button class="dg" data-mutfak>Mutfak</button>${sonuc.gecti && n < V.BOLUM_SAYISI ? '<button class="dg yesil" data-devam>Sonraki ▸</button>' : '<button class="dg yesil" data-harita>Bölümler</button>'}</div>`);
  p.querySelector('[data-kaz]').prepend(altinIkon(40));
  const ys = p.querySelector('.sonucYildiz');
  for (let i = 0; i < 3; i++) {
    const cv = yildizIkon(96, i < sonuc.yildiz); ys.appendChild(cv);
    setTimeout(() => { cv.classList.add('gel'); if (i < sonuc.yildiz) S.cal('yildiz', i + 1); }, 350 + i * 330);
  }
  p.querySelector('[data-tekrar]').onclick = () => { tik(); sahne = null; bolumBaslat(rid, n); };
  p.querySelector('[data-mutfak]').onclick = () => { tik(); sahne = null; mutfak(rid); };
  const dv = p.querySelector('[data-devam]'); if (dv) dv.onclick = () => { tik(); sahne = null; bolumBasi(rid, n + 1); restoranArka(rid); };
  const hr = p.querySelector('[data-harita]'); if (hr) hr.onclick = () => { tik(); sahne = null; restoran(rid); };
  if (terfi) setTimeout(() => terfiPenceresi(rid), 1600);
}
function restoranArka(rid) { // bölüm başı penceresinin arkasında bölüm haritası dursun
  const pen = pencereEl; pencereEl = null;
  restoran(rid);
  if (pen) { ekranlar.appendChild(pen); pencereEl = pen; }
}
function terfiPenceresi(rid) {
  const i = RID.indexOf(rid), r = V.RESTORAN[i], sonraki = V.RESTORAN[i + 1];
  S.cal('terfi');
  const p = pencere(`<h2>Tebrikler, ${r.sonrakiUnvan}!</h2><div class="sefc"></div>
    <p>Şef Usta: "Bu mutfakta işini öğrendin. Artık <b>${r.sonrakiUnvan}</b> unvanını hak ettin!"</p>
    ${sonraki ? `<p>Yeni restoran açılabilir: <b>${sonraki.ad}</b> (${sonraki.acilisBedeli} altın). Kariyer ekranından açabilirsin.</p>` : '<p>Yeni restoranlar çok yakında geliyor. O zamana kadar bütün bölümlerde 3 yıldız toplamaya ne dersin?</p>'}
    <div class="dgler"><button class="dg gri" data-kapat>Tamam</button>${sonraki ? '<button class="dg yesil" data-kariyer>Kariyere git</button>' : ''}</div>`);
  p.querySelector('.sefc').replaceWith(ikon(180, 200, c => { c.translate(0, -16); C.karakter(c, V.SEF, 'mutlu', 0, 1, 1.15); }));
  p.querySelector('[data-kapat]').onclick = () => { tik(); pencereKapat(); };
  const kb = p.querySelector('[data-kariyer]'); if (kb) kb.onclick = () => { tik(); sahne = null; kariyer(); };
}

// ------------------------------------------------------------------ giriş (dokunma)
let basiliId = null;
tuval.addEventListener('pointerdown', ev => {
  S.baslat();
  if (!sahne || pencereEl) return;
  ev.preventDefault();
  try { tuval.setPointerCapture(ev.pointerId); } catch (e) {}
  basiliId = ev.pointerId;
  const p = ekranToSahne(ev.clientX, ev.clientY);
  sahne.bas(p.x, p.y);
});
tuval.addEventListener('pointermove', ev => {
  if (!sahne || ev.pointerId !== basiliId) return;
  const p = ekranToSahne(ev.clientX, ev.clientY);
  sahne.hareket(p.x, p.y);
});
const birak = ev => {
  if (!sahne || ev.pointerId !== basiliId) return;
  basiliId = null;
  const p = ekranToSahne(ev.clientX, ev.clientY);
  sahne.birak(p.x, p.y);
};
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', birak);
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && sahne && !pencereEl) duraklat();
  else if (ev.key === 'Escape' && sahne && pencereEl && sahne.durdu) { pencereKapat(); sahne.durdu = false; }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && sahne && !sahne.G.bitti && !pencereEl) duraklat(); });
document.addEventListener('contextmenu', ev => ev.preventDefault());

// ------------------------------------------------------------------ ana döngü
let onceki = performance.now();
function dongu(simdi) {
  const dt = Math.min(0.05, (simdi - onceki) / 1000); onceki = simdi;
  ctx.setTransform(pikselOlcek, 0, 0, pikselOlcek, 0, 0);
  if (sahne && aktifEkran === 'ekOyun') {
    sahne.guncelle(dt);
    sahne.ciz(ctx, pikselOlcek);
    // mutfak sesleri
    const G = sahne.G;
    if (!sahne.durdu && !G.bitti) {
      const iz = G.st.izgara ? G.st.izgara.slots.filter(x => x).length : (G.st.tost ? G.st.tost.slots.filter(x => x).length : 0);
      const fr = G.st.fritoz ? G.st.fritoz.slots.filter(x => x).length : 0;
      S.mutfak(iz + (G.st.doner ? 0.6 : 0), fr);
    }
  } else if (!arkaplanCizildi) {
    const r = V.RESTORAN.find(x => x.id === arkaRestoran) || V.RESTORAN[0];
    ctx.clearRect(0, 0, W, H);
    C.arkaPlan(ctx, r);
    arkaplanCizildi = true;
  }
  requestAnimationFrame(dongu);
}

// ------------------------------------------------------------------ başlat
boyutla();
S.ayarla(K.ayar.ses, K.ayar.muzik);
window.addEventListener('pointerdown', () => S.baslat(), { once: true });
const fontHazir = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('500 20px Fredoka')]).catch(() => {}) : Promise.resolve();
Promise.race([fontHazir, new Promise(r => setTimeout(r, 1500))]).then(() => {
  C.olcekAyarla(pikselOlcek + 0.001); C.olcekAyarla(pikselOlcek);
  baslik();
  requestAnimationFrame(dongu);
});
// test kancaları
window.OYUN = { donusum: () => ({ dondur, olcek, tx, ty }), get sahne() { return sahne; }, bolumBaslat, restoran, kariyer, baslik, mutfak, tarifDefteri, ayarlar, kaydet, get K() { return K; }, set K(v) { K = v; } };
})();
