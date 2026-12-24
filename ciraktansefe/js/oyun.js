/* Lezzet Dünyası — oyun sahnesi: çizim, dokunma, sürükleme, efektler, rehberlik */
(function (kok) {
'use strict';
const V = kok.VERI, M = kok.MOTOR, C = kok.CIZIM;
const W = 1280, H = 720;
const { TARIF, MALZEME } = V;

function Sahne(opts) {
  this.o = opts; // { lv, profil, kayit, ses, bitince(sonuc), duraklat() }
  this.G = M.yeniOyun(opts.lv, opts.profil);
  this.r = this.G.r;
  this.efekt = []; this.parcacik = []; this.sallanan = []; this.ucan = []; this.yazi = [];
  this.zaman = 0; this.son = 0; this.durdu = false; this.bitisBildirildi = false;
  this.surukle = null; this.basili = null;
  this.ipucu = null; this.ipucuT = 0; this.bostaT = 0; this.ogretici = null;
  this.toast = null; this.kombo = null;
  this.statik = null; this.planT = 0; this.cizirti = 0;
  this.hudPara = 0;
  const lv = opts.lv;
  this.yardimModu = opts.kayit.ayar.yardim || 'yeni';
  this.okGoster = this.yardimModu === 'her' || (this.yardimModu === 'yeni' && (lv.n <= 3 || !!lv.yeniTarif));
  this.baslangicT = 0;
}
kok.Sahne = Sahne;
const P = Sahne.prototype;

// ------------------------------------------------------------------ statik katman
P.statikCiz = function (olcek) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * olcek); cv.height = Math.round(H * olcek);
  const c = cv.getContext('2d'); c.scale(olcek, olcek);
  const G = this.G, r = this.r;
  C.arkaPlan(c, r);
  for (const id in G.st) {
    const s = G.st[id], d = s.def;
    if (!s.acik) { this.kilitliIstasyon(c, d); continue; }
    if (s.tip === 'pisirici') {
      if (id === 'izgara') C.izgara(c, d, s.kap);
      else if (id === 'fritoz') C.fritoz(c, d, s.kap);
      else if (id === 'tost') C.tostMakinesi(c, d, s.kap);
    } else if (s.tip === 'tabak') C.tabakAlani(c, d, s.kap, r.id === 'pide' ? 'tahta' : 'tabak');
    else if (s.tip === 'kesim') this.kesimAlani(c, d, s.kap);
    else if (s.tip === 'tutucu') C.tutucu(c, d, s.kap);
    else if (s.tip === 'makine') C.makine(c, d, s.kap, d.urun === 'kola' ? 'kola' : d.urun);
  }
  for (const k of r.kutular) {
    const b = G.kutu[k.id];
    if (!b.acik) { this.kilitliKutu(c, k); continue; }
    if (k.malzeme === 'ayran') C.ayranDolabi(c, k);
    else { C.kutu(c, k, b); }
  }
  C.cop(c, r.cop, false);
  this.statik = { cv, olcek };
};
P.kilitliKutu = function (c, k) {
  const x = k.x - k.w / 2, y = k.y - k.h / 2;
  C.rr(c, x + 3, y + 12, k.w - 6, k.h - 16, 12); c.fillStyle = 'rgba(30,20,15,0.35)'; c.fill();
  c.setLineDash([6, 6]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.25)'; c.stroke(); c.setLineDash([]);
  this.kilit(c, k.x, k.y - 8, 16);
  const ac = this.r.kutuAcilis[k.id];
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.font = '600 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText(`Bölüm ${ac}`, k.x, k.y + 30);
};
P.kilitliIstasyon = function (c, d) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  C.rr(c, x + 4, y + 4, d.w - 8, d.h - 8, 14); c.fillStyle = 'rgba(60,70,80,0.18)'; c.fill();
  c.setLineDash([8, 8]); c.lineWidth = 2.5; c.strokeStyle = 'rgba(60,70,80,0.35)'; c.stroke(); c.setLineDash([]);
  this.kilit(c, d.x, d.y - 8, Math.min(22, d.h * 0.18), 'rgba(60,70,80,0.55)');
  const ac = this.r.istasyonAcilis[d.id];
  c.fillStyle = 'rgba(60,70,80,0.7)'; c.font = '600 15px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText(`${d.ad} · Bölüm ${ac}`, d.x, d.y + Math.min(40, d.h * 0.32));
};
P.kilit = function (c, x, y, s, renk) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, -s * 0.35, s * 0.55, Math.PI, 0); c.lineWidth = s * 0.22; c.strokeStyle = renk || 'rgba(255,255,255,0.55)'; c.stroke();
  C.rr(c, -s * 0.8, -s * 0.35, s * 1.6, s * 1.2, s * 0.25); c.fillStyle = renk || 'rgba(255,255,255,0.55)'; c.fill();
  c.restore();
};
P.kesimAlani = function (c, d, kap) {
  const x = d.x - d.w / 2, y = d.y - d.h / 2;
  C.rr(c, x, y, d.w, d.h, 16); c.fillStyle = 'rgba(80,60,40,0.12)'; c.fill();
  d.slotlar.forEach((s, i) => {
    C.golge(c, s[0] + 2, s[1] + 8, 50, 46, 0.15);
    C.el(c, s[0], s[1], 50, 48);
    if (i < kap) { c.fillStyle = C.lg(c, 0, s[1] - 48, 0, s[1] + 48, [[0, '#d9a066'], [1, '#a86c37']]); c.fill(); c.lineWidth = 3; c.strokeStyle = C.OUT; c.stroke(); }
    else { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fill(); }
  });
  c.fillStyle = 'rgba(74,42,23,0.6)'; c.font = '600 15px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('Kesim tezgâhı', d.x, y + d.h - 8);
};

// ------------------------------------------------------------------ güncelleme
P.guncelle = function (dt) {
  this.zaman += dt;
  const G = this.G;
  if (this.ogretici || this.durdu) { this.efektGuncelle(dt); return; }
  M.guncelle(G, dt, false);
  this.olaylariIsle();
  this.efektGuncelle(dt);
  // ipucu ve öğretici
  this.planT -= dt; this.bostaT += dt;
  if (this.planT <= 0) { this.planT = 0.2; this.ipucuHesapla(); }
  if (G.bitti && !this.bitisBildirildi) {
    this.bitisBildirildi = true;
    setTimeout(() => this.o.bitince(G.sonuc, G), 700);
  }
};
P.ipucuHesapla = function () {
  const G = this.G;
  if (G.bitti) { this.ipucu = null; return; }
  const plan = M.planla(G);
  const a = plan[0] || null;
  this.ipucu = a;
  const K = this.o.kayit;
  if (a && this.yardimModu !== 'kapali' && !K.ogretilen[a.anahtar] && !this.ogretici && G.t > 0.8) {
    this.ogretici = { a, t0: this.zaman };
    this.o.ses && this.o.ses.cal('ipucu');
  }
};
P.efektGuncelle = function (dt) {
  const z = this.zaman;
  this.yazi = this.yazi.filter(e => z - e.t0 < e.sure);
  this.ucan = this.ucan.filter(e => z - e.t0 < e.sure);
  this.sallanan = this.sallanan.filter(e => z - e.t0 < 0.4);
  for (const p of this.parcacik) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.omur -= dt; }
  this.parcacik = this.parcacik.filter(p => p.omur > 0);
  if (this.toast && z - this.toast.t0 > 1.6) this.toast = null;
  if (this.kombo && z - this.kombo.t0 > 1.4) this.kombo = null;
  // buhar ve duman
  const G = this.G;
  this.buharT = (this.buharT || 0) - dt;
  if (this.buharT <= 0) {
    this.buharT = 0.12;
    for (const s of Object.values(G.st)) {
      if (s.tip !== 'pisirici' || !s.acik) continue;
      s.slots.forEach((it, i) => {
        if (!it) return;
        const [x, y] = s.def.slotlar[i];
        const yaniyor = it.yanik || it.t > it.pisme + it.yanma * 0.6;
        if (Math.random() < (yaniyor ? 0.9 : 0.35)) this.parcacik.push({ x: x + (Math.random() - 0.5) * 40, y: y - 10, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 30, omur: 1.1, max: 1.1, r: 8 + Math.random() * 8, renk: yaniyor ? 'rgba(60,60,60,' : 'rgba(255,255,255,', tip: 'buhar' });
      });
    }
  }
};

// ------------------------------------------------------------------ olaylar → ses ve efekt
P.olaylariIsle = function () {
  const G = this.G, S = this.o.ses;
  for (const o of G.olaylar) {
    switch (o.tip) {
      case 'taban': case 'ekle': S && S.cal('koy'); if (o.poz) this.ucus(o.m, o.poz, this.hedefPoz(o.hedef)); this.bostaT = 0; break;
      case 'pisir': S && S.cal('cizz'); if (o.poz) this.ucus(o.m, o.poz, this.hedefPoz(o.hedef)); this.bostaT = 0; break;
      case 'pisti': S && S.cal('ding'); this.yildizPatla(this.hedefPoz(o.hedef), '#ffe082', 6); break;
      case 'yaniyor': S && S.cal('uyari'); if (this.o.kayit.ayar.titresim && navigator.vibrate) navigator.vibrate(40); break;
      case 'yandi': S && S.cal('yandi'); this.yaziEkle(this.hedefPoz(o.hedef), 'Yandı!', '#ff5252'); break;
      case 'servis': S && S.cal('servis'); this.bostaT = 0; { const y = G.yerler[o.yer]; if (o.poz) this.ucusGorsel(o.gorsel, o.poz, { x: y.x, y: 200 }); this.yildizPatla({ x: y.x, y: 170 }, '#fff59d', 10); } break;
      case 'odeme': { const y = G.yerler[o.yer]; S && S.cal('mutlu'); this.yaziEkle({ x: y.x, y: 150 }, `+${o.miktar}`, '#ffd54f', 30);
        if (o.kombo >= 2) { this.kombo = { n: o.kombo, t0: this.zaman }; S && S.cal('kombo', o.kombo); } } break;
      case 'para': { const y = G.yerler[o.yer]; S && S.cal('para'); for (let i = 0; i < Math.min(6, 2 + o.miktar / 15); i++) this.ucan.push({ tip: 'altin', x0: y.x + (Math.random() - 0.5) * 30, y0: 300, x1: 512, y1: 28, t0: this.zaman + i * 0.05, sure: 0.55 + i * 0.05 }); } break;
      case 'olmaz': S && S.cal('olmaz'); this.sallanan.push({ h: o.hedef, t0: this.zaman }); this.toast = { yazi: o.neden, poz: this.hedefPoz(o.hedef), t0: this.zaman }; break;
      case 'kacti': S && S.cal('kizgin'); { const y = G.yerler[o.yer]; this.yaziEkle({ x: y.x, y: 150 }, 'Hıh!', '#ff7043'); } break;
      case 'dogra': case 'kes': S && S.cal('dogra'); this.bostaT = 0; this.kirinti(this.hedefPoz(o.hedef)); break;
      case 'dograndi': S && S.cal('pop'); this.yildizPatla(this.hedefPoz(o.hedef), '#a5d6a7', 8); break;
      case 'sar': S && S.cal('sar'); this.bostaT = 0; break;
      case 'ac': S && S.cal('ac'); this.bostaT = 0; this.kirinti(this.hedefPoz(o.hedef), '#fff8e1'); break;
      case 'giris': S && S.cal('kapi'); break;
      case 'makine': S && S.cal('dok'); this.bostaT = 0; break;
      case 'doldu': S && S.cal('ding2'); break;
      case 'firin': S && S.cal('firin'); this.bostaT = 0; break;
      case 'tasi': S && S.cal('koy'); this.bostaT = 0; break;
      case 'donerKes': S && S.cal('dogra'); this.bostaT = 0; this.kirinti({ x: G.st.doner.def.x + 30, y: G.st.doner.def.y }, '#a0522d'); break;
      case 'cop': S && S.cal('cop'); break;
      case 'copModu': S && S.cal('tik'); break;
      case 'guc': S && S.cal('kombo', 4); this.toast = { yazi: o.id === 'dondur' ? 'Sabır donduruldu! 10 saniye' : 'Her şey bir anda pişti!', poz: { x: 640, y: 380 }, t0: this.zaman, buyuk: true }; for (const y of G.yerler) if (y.m) this.yildizPatla({ x: y.x, y: 150 }, o.id === 'dondur' ? '#b3e5fc' : '#ffcc80', 8); break;
      case 'garson': S && S.cal('tik'); if (o.yer != null) { const y = G.yerler[o.yer]; this.yaziEkle({ x: y.x, y: 250 }, 'Garson Gül getirdi', '#b2ebf2', 18); } break;
      case 'gorevBozuldu': S && S.cal('kaybet'); this.toast = { yazi: o.neden === 'vip' ? 'Eleştirmen kızgın gitti!' : o.neden === 'temiz' ? 'Bir yemek yandı!' : 'Bir müşteri kaçtı!', poz: { x: 640, y: 360 }, t0: this.zaman, buyuk: true }; break;
    }
  }
  G.olaylar.length = 0;
};
P.hedefPoz = function (h) {
  const G = this.G;
  if (!h) return { x: 640, y: 360 };
  if (h.t === 'slot') { const d = G.st[h.id].def; const s = d.slotlar[h.i]; return { x: s[0], y: s[1] }; }
  if (h.t === 'kutu') { const k = G.kutu[h.id].def; return { x: k.x, y: k.y }; }
  if (h.t === 'makine') { const d = G.st[h.id].def; return { x: d.x, y: d.y - 20 }; }
  if (h.t === 'doner') { const d = G.st.doner.def; return { x: d.x, y: d.y }; }
  if (h.t === 'tepsi') { const d = G.st.tepsi.def; return { x: d.x, y: d.y }; }
  if (h.t === 'para') { return { x: G.yerler[h.y].x, y: 300 }; }
  if (h.t === 'ver') { const s = G.st.kesim.def.slotlar[h.i]; return { x: s[0], y: s[1] + 66 }; }
  if (h.t === 'cop') return { x: this.r.cop.x, y: this.r.cop.y };
  if (h.t === 'copla') return this.hedefPoz(h.kaynak);
  return { x: 640, y: 360 };
};
P.ucus = function (m, a, b) { this.ucan.push({ tip: 'malzeme', m, x0: a.x, y0: a.y - 10, x1: b.x, y1: b.y - 10, t0: this.zaman, sure: 0.2 }); };
P.ucusGorsel = function (g, a, b) { this.ucan.push({ tip: 'gorsel', g, x0: a.x, y0: a.y, x1: b.x, y1: b.y, t0: this.zaman, sure: 0.28 }); };
P.yaziEkle = function (p, yazi, renk, boy) { this.yazi.push({ x: p.x, y: p.y, yazi, renk, boy: boy || 26, t0: this.zaman, sure: 1.2 }); };
P.yildizPatla = function (p, renk, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 120; this.parcacik.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, omur: 0.6, max: 0.6, r: 4 + Math.random() * 4, renk, tip: 'yildiz' }); }
};
P.kirinti = function (p, renk) {
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 90 + Math.random() * 90; this.parcacik.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 500, omur: 0.45, max: 0.45, r: 3 + Math.random() * 3, renk: renk || '#e53935', tip: 'kirinti' }); }
};

// ------------------------------------------------------------------ çizim
P.ciz = function (c, olcek) {
  const G = this.G, z = this.zaman;
  if (!this.statik || this.statik.olcek !== olcek) this.statikCiz(olcek);
  c.drawImage(this.statik.cv, 0, 0, W, H);
  // canlı istasyonlar
  for (const id in G.st) {
    const s = G.st[id];
    if (!s.acik) continue;
    const d = s.def;
    if (s.tip === 'doner') C.donerSis(c, this.sal({ t: 'doner' }, d), s.pismis, s.kap, z);
    else if (s.tip === 'tepsi') C.tepsi(c, this.sal({ t: 'tepsi' }, d), s.adet, s.kap);
    else if (id === 'firin') C.firin(c, d, s.kap, z);
  }
  // kutulardaki malzemeler
  for (const k of this.r.kutular) {
    const b = G.kutu[k.id];
    if (!b.acik || k.malzeme === 'ayran') continue;
    const dx = this.salX({ t: 'kutu', id: k.id });
    const ikonS = k.w < 100 ? 54 : 64;
    C.sprite(c, 'ikon:' + k.malzeme + ':' + ikonS, ikonS * 1.3, ikonS * 1.3, cx => C.malzemeIkon(cx, k.malzeme, ikonS), k.x + dx, k.y - 12);
    if (k.dogranir) this.stokCiz(c, k, b, dx);
  }
  // pişiriciler, tabaklar, tutucular, makineler, kesim
  for (const id in G.st) {
    const s = G.st[id];
    if (!s.acik) continue;
    if (s.tip === 'pisirici') this.pisiriciCiz(c, s);
    else if (s.tip === 'tabak') this.tabaklariCiz(c, s);
    else if (s.tip === 'tutucu') s.slots.forEach((it, i) => { if (!it) return; const [x, y] = s.def.slotlar[i]; const dx = this.salX({ t: 'slot', id, i }); C.sprite(c, 'y:' + it.m, 70, 80, cx => kok.CIZIM_YEMEK[it.m](cx, 56), x + dx, y); });
    else if (s.tip === 'makine') this.makineCiz(c, s);
    else if (s.tip === 'kesim') this.kesimCiz(c, s);
  }
  // çöp
  if (G.copModu > G.t) { C.cop(c, this.r.cop, true); this.parlama(c, this.r.cop.x, this.r.cop.y, 52, '#ff5252'); }
  // müşteriler
  this.musterileriCiz(c);
  // paralar
  for (const y of G.yerler) {
    if (y.para <= 0) continue;
    const zp = Math.sin(z * 6 + y.i) * 3;
    for (let k = 0; k < Math.min(5, 1 + y.para / 12); k++) C.altin(c, y.x - 18 + k * 9, 296 - k * 4 + zp, 15);
    c.fillStyle = '#fff'; c.font = '700 20px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = C.OUT; c.strokeText(y.para, y.x + 34, 292 + zp); c.fillText(y.para, y.x + 34, 292 + zp);
  }
  // parçacıklar
  for (const p of this.parcacik) {
    const a = p.omur / p.max;
    if (p.tip === 'buhar') { C.el(c, p.x, p.y, p.r * (1.6 - a), p.r * (1.6 - a)); c.fillStyle = p.renk + (0.35 * a) + ')'; c.fill(); }
    else { c.globalAlpha = Math.min(1, a * 1.5); C.el(c, p.x, p.y, p.r, p.r); c.fillStyle = p.renk; c.fill(); c.globalAlpha = 1; }
  }
  // uçan şeyler
  for (const u of this.ucan) {
    const k = Math.max(0, Math.min(1, (z - u.t0) / u.sure));
    if (z < u.t0) continue;
    const x = u.x0 + (u.x1 - u.x0) * k, y = u.y0 + (u.y1 - u.y0) * k - Math.sin(k * Math.PI) * 60;
    if (u.tip === 'altin') C.altin(c, x, y, 13);
    else if (u.tip === 'malzeme') C.sprite(c, 'ikon:' + u.m + ':44', 58, 58, cx => C.malzemeIkon(cx, u.m, 44), x, y);
    else if (u.tip === 'gorsel') this.gorselCiz(c, u.g, x, y, 56 * (1 - k * 0.3));
  }
  // yazılar
  for (const e of this.yazi) {
    const k = (z - e.t0) / e.sure;
    c.globalAlpha = Math.min(1, (1 - k) * 2);
    c.font = `700 ${e.boy}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = C.OUT;
    c.strokeText(e.yazi, e.x, e.y - k * 50); c.fillStyle = e.renk; c.fillText(e.yazi, e.x, e.y - k * 50);
    c.globalAlpha = 1;
  }
  // sürüklenen
  if (this.surukle && this.surukle.aktif) this.suruklenenCiz(c);
  // ipucu oku
  const okGor = this.okGoster || this.bostaT > 6;
  if (this.ipucu && !this.ogretici && okGor && !G.bitti && this.yardimModu !== 'kapali') this.ipucuCiz(c, this.ipucu, false);
  // kombo
  if (this.kombo) {
    const k = (z - this.kombo.t0) / 1.4, s = 1 + Math.sin(Math.min(1, k * 4) * Math.PI) * 0.2;
    c.save(); c.translate(640, 330); c.scale(s, s); c.globalAlpha = Math.min(1, (1 - k) * 3);
    c.font = '700 44px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = C.OUT; c.strokeText(`KOMBO ×${this.kombo.n}!`, 0, 0);
    c.fillStyle = C.lg(c, 0, -30, 0, 10, [[0, '#fff176'], [1, '#ff9800']]); c.fillText(`KOMBO ×${this.kombo.n}!`, 0, 0); c.restore(); c.globalAlpha = 1;
  }
  // uyarı kutusu
  if (this.toast) this.toastCiz(c);
  this.hudCiz(c);
  if (G.copModu > G.t) this.bilgiSeridi(c, 'Çöpe atmak istediğin şeye dokun', '#ff5252');
  if (this.ogretici) this.ogreticiCiz(c);
};

P.sal = function (h, d) { const dx = this.salX(h); return dx ? Object.assign({}, d, { x: d.x + dx }) : d; };
P.salX = function (h) {
  for (const s of this.sallanan) {
    const e = s.h; if (!e || e.t !== h.t) continue;
    if ((e.id !== undefined && e.id !== h.id) || (e.i !== undefined && e.i !== h.i)) continue;
    const k = (this.zaman - s.t0) / 0.4;
    return Math.sin(k * Math.PI * 6) * 8 * (1 - k);
  }
  return 0;
};

P.stokCiz = function (c, k, b, dx) {
  const x = k.x + dx;
  if (b.stok > 0) {
    for (let i = 0; i < b.stokMax; i++) { C.el(c, x - (b.stokMax - 1) * 5 + i * 10, k.y + 24, 3.5, 3.5); c.fillStyle = i < b.stok ? '#43a047' : 'rgba(0,0,0,0.2)'; c.fill(); }
  } else {
    C.rr(c, x - k.w / 2 + 6, k.y - k.h / 2 + 14, k.w - 12, k.h - 48, 10); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
    // bıçak ve tahta
    C.rr(c, x - 34, k.y - 18, 68, 30, 8); c.fillStyle = '#d7a46b'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = C.OUT; c.stroke();
    C.sprite(c, 'ikon:' + k.malzeme + ':40', 54, 54, cx => C.malzemeIkon(cx, k.malzeme, 40), x - 8, k.y - 10);
    const a = Math.sin(this.zaman * 10) * 0.3;
    c.save(); c.translate(x + 22, k.y - 28); c.rotate(-0.6 + a);
    C.rr(c, -4, -2, 8, 22, 3); c.fillStyle = '#5d4037'; c.fill(); c.beginPath(); c.moveTo(-5, -2); c.lineTo(5, -2); c.lineTo(5, -30); c.quadraticCurveTo(-6, -28, -5, -2); c.fillStyle = '#e0e6ea'; c.fill(); c.lineWidth = 2; c.strokeStyle = C.OUT; c.stroke();
    c.restore();
    c.fillStyle = '#c62828'; c.font = '700 16px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('Doğra!', x, k.y + 22);
    if (b.dogra > 0) C.ilerleme(c, x, k.y - 8, 30, b.dogra / b.vurus, '#66bb6a', 5);
  }
};

P.pisiriciCiz = function (c, s) {
  const id = s.def.id;
  s.slots.forEach((it, i) => {
    if (!it) return;
    const [x0, y] = s.def.slotlar[i];
    const x = x0 + this.salX({ t: 'slot', id, i });
    const durum = it.yanik ? 'yanik' : it.t >= it.pisme ? 'pismis' : 'cig';
    if (id === 'izgara') {
      const dur = durum === 'cig' && it.t > it.pisme * 0.5 ? 'cig' : durum;
      C.sprite(c, 'kofteUst:' + dur, 110, 100, cx => C.UST.kofte(cx, 100, dur), x, y);
      if (durum === 'cig' && it.t > it.pisme * 0.45) { c.globalAlpha = Math.min(1, (it.t / it.pisme - 0.45) * 1.8); C.sprite(c, 'kofteUst:pismis', 110, 100, cx => C.UST.kofte(cx, 100, 'pismis'), x, y); c.globalAlpha = 1; }
    } else if (id === 'fritoz') {
      const pis = durum !== 'cig';
      const anah = it.m + (durum === 'yanik' ? 'Y' : pis ? 'P' : 'C');
      C.sprite(c, 'fr:' + anah, 64, 70, cx => {
        C.rr(cx, -24, -28, 48, 56, 8); cx.fillStyle = 'rgba(230,230,230,0.35)'; cx.fill();
        if (it.m === 'patatesCig') (pis ? C.UST.patatesPismis : C.UST.patatesCig)(cx, 70); else (pis ? C.UST.halkaPismis : C.UST.halkaCig)(cx, 70);
        if (durum === 'yanik') { cx.fillStyle = 'rgba(40,25,15,0.7)'; cx.fillRect(-26, -30, 52, 60); }
        for (let k = 0; k < 5; k++) { cx.beginPath(); cx.moveTo(-24 + k * 12, -28); cx.lineTo(-24 + k * 12, 28); cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(70,80,90,0.7)'; cx.stroke(); }
        C.rr(cx, -24, -28, 48, 56, 8); cx.lineWidth = 3; cx.strokeStyle = '#59636b'; cx.stroke();
        cx.beginPath(); cx.moveTo(0, -28); cx.lineTo(0, -40); cx.lineWidth = 5; cx.strokeStyle = '#3e2723'; cx.stroke();
      }, x, y);
    } else if (id === 'tost') {
      C.sprite(c, 'tost:' + it.m + durum, 60, 56, cx => kok.CIZIM_YEMEK.tost(cx, 64, it.m, durum), x, y);
      if (durum === 'cig') { c.fillStyle = 'rgba(70,75,80,0.55)'; C.rr(c, x - 28, y - 26, 56, 18, 6); c.fill(); }
    } else if (id === 'firin') {
      const kk = 'firinU:' + JSON.stringify(it.icerik.parca) + it.icerik.taban + durum;
      C.sprite(c, kk, 110, 90, cx => { cx.scale(0.85, 0.7); kok.CIZIM_YEMEK.hamur(cx, 120, it.icerik.taban, 1, it.icerik.parca, durum, 0); }, x, y);
    }
    // ilerleme
    const r = id === 'izgara' ? 46 : id === 'firin' ? 44 : 32;
    if (durum === 'cig') C.ilerleme(c, x, y, r, it.t / it.pisme, '#ffca28', id === 'fritoz' || id === 'tost' ? 5 : 6);
    else if (durum === 'pismis') {
      const k = (it.t - it.pisme) / it.yanma;
      if (k > 0.6) { const n = (Math.sin(this.zaman * 14) + 1) / 2; C.ilerleme(c, x, y, r, 1 - k, `rgb(255,${80 + n * 80},60)`, 6); }
      else { C.ilerleme(c, x, y, r, 1 - k, '#66bb6a', 5); }
      this.tik(c, x + r * 0.75, y - r * 0.75);
    } else {
      c.fillStyle = 'rgba(30,20,10,0.55)'; c.font = '700 14px Fredoka, sans-serif'; c.textAlign = 'center';
      c.fillText('Çöpe at', x, y + r + 16);
    }
  });
};
P.tik = function (c, x, y) {
  C.el(c, x, y, 11, 11); c.fillStyle = '#43a047'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke();
  c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x - 1, y + 4); c.lineTo(x + 5, y - 4); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
};

P.gorunurParca = function (p) {
  const out = {};
  for (const s of p.sira) if (this.G.t - s.t >= 0.17) out[s.m] = (out[s.m] || 0) + 1;
  return out;
};
P.tabaklariCiz = function (c, s) {
  const G = this.G, r = this.r;
  s.slots.forEach((p, i) => {
    if (!p) return;
    const [x0, y] = s.def.slotlar[i];
    const x = x0 + this.salX({ t: 'slot', id: 'tabak', i });
    const parca = this.gorunurParca(p);
    const tam = M.tabakTamamTarif(G, p);
    if (r.id === 'burger') {
      c.save(); c.translate(x, y - 6); C.burger(c, 96, parca, !!tam); c.restore();
    } else if (p.taban === 'lavas') {
      c.save(); c.translate(x, y);
      if (p.sarili) { const k = Math.min(1, (G.t - p.sarT) / 0.3); c.scale(0.8 + k * 0.2, 0.8 + k * 0.2); kok.CIZIM_YEMEK.durumSarili(c, 118, parca); }
      else kok.CIZIM_YEMEK.durumAcik(c, 118, parca);
      c.restore();
    } else if (p.taban === 'yarimEkmek') {
      c.save(); c.translate(x, y); kok.CIZIM_YEMEK.yarimEkmek(c, 112, parca); c.restore();
    } else {
      c.save(); c.translate(x, y); kok.CIZIM_YEMEK.hamur(c, 118, p.taban, p.acma, parca, 'cig', 0); c.restore();
      if (p.acma < 1) { C.ilerleme(c, x, y, 50, p.acma, '#ffb74d', 5); this.etiket(c, x, y + 54, 'Aç!', '#ef6c00'); }
    }
    // durum etiketi
    if (tam) {
      if (tam.sarma && !p.sarili) this.etiket(c, x, y + 56, 'Sar!', '#1e88e5');
      else if (tam.tip === 'firin') this.etiket(c, x, y + 56, 'Fırına!', '#e64a19');
      else this.tik(c, x + 44, y - 40);
    }
  });
};
P.etiket = function (c, x, y, yazi, renk) {
  c.font = '700 17px Fredoka, sans-serif'; const w = c.measureText(yazi).width + 18;
  C.rr(c, x - w / 2, y - 13, w, 26, 13); c.fillStyle = renk; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, x, y + 1); c.textBaseline = 'alphabetic';
};
P.makineCiz = function (c, s) {
  const d = s.def;
  s.slots.forEach((it, i) => {
    if (!it) return;
    const [x0, y] = d.slotlar[i];
    const x = x0 + this.salX({ t: 'slot', id: d.id, i });
    const dol = it.dolu ? 1 : Math.min(1, it.t / s.dolum);
    const sz = d.urun === 'dondurma' ? 44 : d.urun === 'cay' ? 52 : d.urun === 'sicakCikolata' ? 50 : 54;
    if (dol >= 1) C.sprite(c, 'mk:' + d.urun, sz * 1.2, sz * 1.4, cx => kok.CIZIM_YEMEK[d.urun](cx, sz, 1), x, y);
    else {
      c.save(); c.translate(x, y); kok.CIZIM_YEMEK[d.urun](c, sz, dol); c.restore();
      // akan sıvı
      const renk = d.urun === 'kola' ? '#5d1a12' : d.urun === 'cay' ? '#b33a14' : d.urun === 'sicakCikolata' ? '#5d3420' : '#fff6e6';
      c.fillStyle = renk; c.fillRect(x - 2, y - sz * 0.9, 4, sz * 0.6);
      C.ilerleme(c, x, y - sz * 0.05, sz * 0.55, dol, '#4fc3f7', 4);
    }
    if (it.dolu) this.tik(c, x + sz * 0.38, y - sz * 0.5);
  });
};
P.kesimCiz = function (c, s) {
  const G = this.G;
  s.slots.forEach((k, i) => {
    if (!k) return;
    const [x0, y] = s.def.slotlar[i];
    const x = x0 + this.salX({ t: 'slot', id: 'kesim', i });
    c.save(); c.translate(x, y); c.scale(0.86, 0.86); kok.CIZIM_YEMEK.hamur(c, 112, k.icerik.taban, 1, k.icerik.parca, 'pismis', k.kes); c.restore();
    const t = Object.values(TARIF).find(t => t.tip === 'firin' && M.icerikEsit(k.icerik, t));
    const metin = t && t.kesim === 'dilim' ? `${k.kes * 2 || 1} dilim` : t && t.kesim === 'parca' ? (k.kes ? 'Dilimli' : 'Kes!') : '';
    if (metin) { c.font = '700 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(metin, x, y - 44); c.fillStyle = C.OUT; c.fillText(metin, x, y - 44); }
    // ver düğmesi
    const bx = x, by = y + 64;
    const dx = this.salX({ t: 'ver', i });
    C.rr(c, bx - 38 + dx, by - 15, 76, 30, 15); c.fillStyle = C.lg(c, 0, by - 15, 0, by + 15, [[0, '#66bb6a'], [1, '#2e7d32']]); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#1b5e20'; c.stroke();
    c.fillStyle = '#fff'; c.font = '700 17px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VER ➜', bx + dx, by + 1); c.textBaseline = 'alphabetic';
  });
};

// ------------------------------------------------------------------ müşteriler ve sipariş balonları
P.musteriKonum = function (y) {
  const m = y.m; if (!m) return null;
  let x = y.x;
  if (m.durum === 'giris') { const k = Math.min(1, m.durumT / 1.1); x = 80 + (y.x - 80) * (1 - Math.pow(1 - k, 2)); }
  else if (m.durum === 'mutlu' || m.durum === 'kizgin') { const k = Math.max(0, (m.durumT - 0.35) / 0.9); x = y.x + k * 700; }
  return x;
};
P.musterileriCiz = function (c) {
  const G = this.G, z = this.zaman;
  for (const y of G.yerler) {
    const m = y.m; if (!m) continue;
    const x = this.musteriKonum(y);
    const yuruyor = m.durum !== 'bekliyor';
    const bob = yuruyor ? Math.abs(Math.sin(z * 9)) * -6 : Math.sin(z * 2 + y.i) * 1.5;
    const kar = m.vip ? V.VIP : (V.KARAKTER.find(k => k.id === m.kar) || V.KARAKTER[0]);
    const oran = m.sabir / m.sabirMax;
    c.save(); c.translate(x, 206 + bob);
    if (m.durum === 'kizgin' || m.durum === 'mutlu') c.globalAlpha = Math.max(0, 1 - Math.max(0, m.durumT - 0.8) / 0.45);
    C.karakter(c, kar, m.durum, z + y.i * 3, m.durum === 'bekliyor' ? oran : 1);
    c.restore(); c.globalAlpha = 1;
    // tezgâh önü (müşterinin alt gövdesini kapatır)
    c.fillStyle = C.lg(c, 0, 284, 0, 300, [[0, '#f4c27c'], [1, '#d99a4e']]); c.fillRect(x - 60, 284, 120, 16);
    if (m.vip && m.durum === 'bekliyor') { c.font = '700 14px Fredoka, sans-serif'; this.etiket(c, x, 280, 'Eleştirmen', '#8e24aa'); }
    if (m.durum === 'bekliyor' || (m.durum === 'giris' && m.durumT > 0.7)) this.balonCiz(c, m, x);
  }
  // tezgâh üst çizgisi yeniden (müşteri kesilmiş görünsün)
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 300, W, 3);
};
P.balonCiz = function (c, m, x) {
  const n = m.kalemler.length, ik = 62, pad = 10;
  const w = n * ik + pad * 2, h = 84, y0 = 58;
  const bx = Math.max(6, Math.min(W - w - 6, x - w / 2));
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.18)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  C.rr(c, bx, y0, w, h, 16); c.fillStyle = '#ffffff'; c.fill(); c.restore();
  c.beginPath(); c.moveTo(x - 10, y0 + h - 1); c.lineTo(x, y0 + h + 14); c.lineTo(x + 10, y0 + h - 1); c.fillStyle = '#fff'; c.fill();
  C.rr(c, bx, y0, w, h, 16); c.lineWidth = 2.5; c.strokeStyle = 'rgba(74,42,23,0.55)'; c.stroke();
  m.kalemler.forEach((s, i) => {
    const cx = bx + pad + ik * i + ik / 2, cy = y0 + 36;
    const T = TARIF[s.tarif];
    if (s.verildi) c.globalAlpha = 0.3;
    const key = 'tik:' + s.tarif + ':' + (s.dilim || 0);
    C.sprite(c, key, 66, 66, cx2 => C.tarifIkon(cx2, s.tarif, 54, s), cx, cy);
    c.globalAlpha = 1;
    if (s.verildi) this.tik(c, cx + 16, cy - 14);
    else if (s.dilim) { C.el(c, cx + 20, cy + 18, 12, 12); c.fillStyle = '#e64a19'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.font = '700 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.dilim, cx + 20, cy + 19); c.textBaseline = 'alphabetic'; }
  });
  // sabır çubuğu
  const oran = Math.max(0, m.sabir / m.sabirMax);
  const by = y0 + h - 14, bw = w - 40;
  C.rr(c, bx + 30, by, bw, 9, 4.5); c.fillStyle = '#e0e0e0'; c.fill();
  const renk = this.G.donmaBitis > this.G.t ? '#29b6f6' : oran > 0.5 ? '#66bb6a' : oran > 0.25 ? '#ffb300' : '#ef5350';
  if (oran > 0) { C.rr(c, bx + 30, by, Math.max(9, bw * oran), 9, 4.5); c.fillStyle = renk; c.fill(); }
  C.kalp(c, bx + 18, by + 4, 7, renk);
};

// ------------------------------------------------------------------ HUD
P.hudCiz = function (c) {
  const G = this.G, lv = G.lv;
  c.fillStyle = C.lg(c, 0, 0, 0, 52, [[0, '#5d4037'], [1, '#3e2723']]); c.fillRect(0, 0, W, 52);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 52, W, 4);
  // sol: bölüm
  c.fillStyle = '#ffe0b2'; c.font = '700 22px Fredoka, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(`Bölüm ${lv.n}`, 18, 27);
  const tur = { kalabalik: 'Kalabalık saat', kusursuz: 'Kusursuz gün', temiz: 'Temiz mutfak', vip: 'Özel konuk', sinav: 'Terfi sınavı' }[lv.tur];
  if (tur) { c.font = '600 15px Fredoka, sans-serif'; c.fillStyle = '#ffcc80'; c.fillText(tur, 126, 28); }
  // orta: para ve yıldız çubuğu
  this.hudPara += (G.para - this.hudPara) * 0.2;
  const px = 470, pw = 330, py = 26;
  C.altin(c, px - 22, py, 16);
  c.fillStyle = '#fff'; c.font = '700 24px Fredoka, sans-serif'; c.textAlign = 'right'; c.fillText(Math.round(this.hudPara), px + 50, py + 1);
  const hx = px + 62, hw = pw - 62;
  C.rr(c, hx, py - 9, hw, 18, 9); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fill();
  const max = lv.hedef[2] * 1.08;
  const k = Math.min(1, this.hudPara / max);
  if (k > 0) { C.rr(c, hx, py - 9, Math.max(18, hw * k), 18, 9); c.fillStyle = C.lg(c, 0, py - 9, 0, py + 9, [[0, '#ffe082'], [1, '#ffa000']]); c.fill(); }
  for (let i = 0; i < 3; i++) { const sx = hx + hw * (lv.hedef[i] / max); C.yildiz(c, sx, py, 13, this.hudPara >= lv.hedef[i]); }
  // sağ: müşteri sayısı
  const kalan = lv.musteriler.length - G.siradaki + G.yerler.filter(y => y.m && (y.m.durum === 'bekliyor' || y.m.durum === 'giris')).length;
  c.fillStyle = '#ffe0b2'; c.font = '600 19px Fredoka, sans-serif'; c.textAlign = 'right';
  this.kisiIkon(c, 960, py); c.fillText(`${kalan} müşteri`, 1080, py + 1);
  // güçlendirici
  if (G.guc) this.gucDugme(c, 880, py);
  // düğmeler
  this.dugme(c, 1176, py, 'tam'); this.dugme(c, 1236, py, 'dur');
  c.textBaseline = 'alphabetic';
};
P.gucDugme = function (c, x, y) {
  const g = this.G.guc, kul = g.kullanildi, pasif = g.id === 'bahsis';
  const a = !kul && !pasif ? 0.5 + 0.5 * Math.sin(this.zaman * 5) : 0;
  C.el(c, x, y, 21 + a * 2, 21 + a * 2); c.fillStyle = kul ? '#8d6e63' : g.id === 'dondur' ? '#29b6f6' : g.id === 'anlik' ? '#ff7043' : '#ffca28'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3e2723'; c.stroke();
  c.save(); c.translate(x, y); c.globalAlpha = kul ? 0.5 : 1;
  if (g.id === 'dondur') { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.moveTo(-4, -9); c.lineTo(0, -5); c.lineTo(4, -9); c.moveTo(-4, 9); c.lineTo(0, 5); c.lineTo(4, 9); c.stroke(); c.restore(); } }
  else if (g.id === 'anlik') { c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(10, -2, 6, 8); c.quadraticCurveTo(0, 14, -6, 8); c.quadraticCurveTo(-10, -2, 0, -13); c.fillStyle = '#fff3e0'; c.fill(); }
  else { C.altin(c, 0, 0, 11); c.fillStyle = '#fff'; c.font = '700 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('×2', 13, -10); }
  c.restore(); c.globalAlpha = 1;
  if (this.G.donmaBitis > this.G.t) { c.fillStyle = '#b3e5fc'; c.font = '700 15px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText(Math.ceil(this.G.donmaBitis - this.G.t) + ' sn', x, y + 34); }
};
P.kisiIkon = function (c, x, y) {
  C.el(c, x, y - 5, 7, 7); c.fillStyle = '#ffe0b2'; c.fill();
  c.beginPath(); c.arc(x, y + 12, 12, Math.PI, 0); c.fill();
};
P.dugme = function (c, x, y, tur) {
  C.rr(c, x - 22, y - 20, 44, 40, 12); c.fillStyle = C.lg(c, 0, y - 20, 0, y + 20, [[0, '#ffb74d'], [1, '#ef6c00']]); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#3e2723'; c.stroke();
  c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 3.5;
  if (tur === 'dur') { C.rr(c, x - 9, y - 10, 6, 20, 2); c.fill(); C.rr(c, x + 3, y - 10, 6, 20, 2); c.fill(); }
  else { c.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.moveTo(x + sx * 10, y + sy * 3); c.lineTo(x + sx * 10, y + sy * 10); c.lineTo(x + sx * 3, y + sy * 10); } c.stroke(); }
};
P.bilgiSeridi = function (c, yazi, renk) {
  c.font = '700 20px Fredoka, sans-serif'; const w = c.measureText(yazi).width + 40;
  C.rr(c, 640 - w / 2, 66, w, 36, 18); c.fillStyle = renk; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, 640, 85); c.textBaseline = 'alphabetic';
};
P.toastCiz = function (c) {
  const t = this.toast, k = (this.zaman - t.t0) / 1.6;
  c.globalAlpha = Math.min(1, (1 - k) * 3);
  const yazi = t.yazi;
  c.font = `700 ${t.buyuk ? 32 : 21}px Fredoka, sans-serif`;
  const w = c.measureText(yazi).width + 32, h = t.buyuk ? 54 : 38;
  const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, t.poz.x)), y = t.buyuk ? t.poz.y : Math.max(76, t.poz.y - 80);
  C.rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(62,39,35,0.92)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#ffab91'; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, x, y + 1); c.textBaseline = 'alphabetic';
  c.globalAlpha = 1;
};
P.parlama = function (c, x, y, r, renk) {
  const a = 0.5 + 0.5 * Math.sin(this.zaman * 8);
  C.el(c, x, y, r + a * 6, r + a * 6); c.lineWidth = 4; c.strokeStyle = renk; c.globalAlpha = 0.5 + a * 0.4; c.stroke(); c.globalAlpha = 1;
};

P.ipucuHedefKutu = function (h) {
  const G = this.G;
  if (h.t === 'copla') return this.ipucuHedefKutu(h.kaynak);
  const p = this.hedefPoz(h);
  let r = 50;
  if (h.t === 'kutu') r = 56; else if (h.t === 'para') r = 40; else if (h.t === 'ver') r = 40;
  else if (h.t === 'slot') { const tip = G.st[h.id].tip; r = tip === 'tabak' ? 64 : tip === 'makine' || tip === 'tutucu' ? 36 : 50; }
  else if (h.t === 'doner') r = 90; else if (h.t === 'makine') r = 70;
  return { x: p.x, y: p.y, r };
};
P.ipucuCiz = function (c, a, ogretici) {
  const b = this.ipucuHedefKutu(a.hedef);
  this.parlama(c, b.x, b.y, b.r, '#76ff03');
  C.ok(c, b.x, b.y - b.r + 6, this.zaman);
  // metin
  const yazi = a.ipucu;
  c.font = '700 22px Fredoka, sans-serif';
  const w = c.measureText(yazi).width + 30;
  let ty = b.y - b.r - 70; if (ty < 72) ty = b.y + b.r + 44;
  const tx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, b.x));
  C.rr(c, tx - w / 2, ty - 19, w, 38, 19); c.fillStyle = 'rgba(27,94,32,0.92)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#ccff90'; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, tx, ty + 1); c.textBaseline = 'alphabetic';
};
P.ogreticiCiz = function (c) {
  const a = this.ogretici.a;
  const b = this.ipucuHedefKutu(a.hedef);
  // karartma (hedef hariç)
  c.save();
  c.beginPath(); c.rect(0, 0, W, H); c.arc(b.x, b.y, b.r + 16, 0, Math.PI * 2, true);
  c.fillStyle = 'rgba(20,12,8,0.62)'; c.fill('evenodd');
  c.restore();
  this.parlama(c, b.x, b.y, b.r + 10, '#ffeb3b');
  // el
  const k = (this.zaman * 1.6) % 1;
  const ex = b.x + 30 - Math.sin(k * Math.PI) * 6, ey = b.y + 26 + Math.abs(Math.sin(k * Math.PI * 2)) * -10;
  C.isaretEl(c, ex, ey, this.zaman, k > 0.5);
  if (a.hedef.t === 'copla') { // çöpe sürükleme gösterimi
    const cp = this.r.cop, kk = (this.zaman * 0.7) % 1;
    C.isaretEl(c, b.x + (cp.x - b.x) * kk, b.y + (cp.y - b.y) * kk, this.zaman, true);
  }
  // kart
  const yazi = a.ipucu;
  const ust = b.y > 360;
  const ky = ust ? 120 : 520;
  c.font = '700 28px Fredoka, sans-serif';
  const w = Math.max(420, c.measureText(yazi).width + 60);
  C.rr(c, 640 - w / 2, ky - 50, w, 100, 22); c.fillStyle = '#fff8e1'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#ff8f00'; c.stroke();
  c.fillStyle = '#3e2723'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, 640, ky - 12);
  c.font = '600 17px Fredoka, sans-serif'; c.fillStyle = '#8d6e63';
  c.fillText(a.hedef.t === 'copla' ? 'Parmağınla tutup çöp kutusuna sürükle' : 'Parlayan yere dokun', 640, ky + 24);
  // geç düğmesi
  C.rr(c, 1150, ky - 22, 100, 44, 22); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#8d6e63'; c.stroke();
  c.fillStyle = '#5d4037'; c.font = '700 18px Fredoka, sans-serif'; c.fillText('Geç ▸', 1200, ky + 1);
  this.ogretici.gec = { x: 1150, y: ky - 22, w: 100, h: 44 };
  c.textBaseline = 'alphabetic';
};

P.gorselCiz = function (c, g, x, y, s) {
  c.save(); c.translate(x, y);
  if (typeof g === 'string') { if (kok.CIZIM_YEMEK[g]) kok.CIZIM_YEMEK[g](c, s); else C.malzemeIkon(c, g, s); }
  else if (g && g.tabak) { const p = g.tabak; if (p.taban === 'ekmek') C.burger(c, s * 1.4, p.parca, true); else if (p.taban === 'lavas') kok.CIZIM_YEMEK.durumSarili(c, s * 1.5, p.parca); else kok.CIZIM_YEMEK.yarimEkmek(c, s * 1.5, p.parca); }
  else if (g && g.firin) kok.CIZIM_YEMEK.hamur(c, s * 1.4, g.firin.taban, 1, g.firin.parca, 'pismis', g.kes);
  c.restore();
};
P.suruklenenCiz = function (c) {
  const s = this.surukle, G = this.G;
  c.globalAlpha = 0.9;
  const k = s.kaynak;
  if (k.t === 'kutu') C.sprite(c, 'ikon:' + G.kutu[k.id].def.malzeme + ':60', 80, 80, cx => C.malzemeIkon(cx, G.kutu[k.id].def.malzeme, 60), s.x, s.y);
  else if (k.t === 'slot') {
    const st = G.st[k.id], it = st.slots[k.i];
    if (it) {
      if (st.tip === 'tabak') this.gorselCiz(c, { tabak: it }, s.x, s.y, 60);
      else if (st.tip === 'kesim') this.gorselCiz(c, { firin: it.icerik, kes: it.kes }, s.x, s.y, 60);
      else if (st.tip === 'makine') this.gorselCiz(c, st.def.urun, s.x, s.y, 54);
      else if (st.tip === 'tutucu') this.gorselCiz(c, it.m, s.x, s.y, 54);
      else if (k.id === 'izgara') C.sprite(c, 'kofteUst:' + (it.yanik ? 'yanik' : 'pismis'), 110, 100, cx => C.UST.kofte(cx, 100, it.yanik ? 'yanik' : 'pismis'), s.x, s.y);
      else if (k.id === 'firin') this.gorselCiz(c, { firin: it.icerik, kes: 0 }, s.x, s.y, 60);
      else this.gorselCiz(c, k.id === 'fritoz' ? (st.def.donusum[it.m]) : it.m, s.x, s.y, 54);
    }
  } else if (k.t === 'doner' || k.t === 'tepsi') { c.save(); c.translate(s.x, s.y); for (let i = 0; i < 4; i++) { c.save(); c.translate((i - 1.5) * 10, (i % 2) * 6); C.parcaCiz(c, 90, 'et'); c.restore(); } c.restore(); }
  c.globalAlpha = 1;
};

// ------------------------------------------------------------------ dokunma
P.hedefBul = function (x, y, birakma) {
  const G = this.G, r = this.r;
  // HUD
  if (y < 52) { if (Math.abs(x - 1236) < 26) return { t: 'hud', id: 'dur' }; if (Math.abs(x - 1176) < 26) return { t: 'hud', id: 'tam' }; if (G.guc && Math.abs(x - 880) < 26) return { t: 'hud', id: 'guc' }; return null; }
  // paralar
  if (!birakma) for (const yy of G.yerler) if (yy.para > 0 && Math.hypot(x - yy.x - 10, y - 296) < 46) return { t: 'para', y: yy.i };
  // müşteri bölgesi (bırakma)
  if (birakma && y < 300) {
    let en = null, ed = 1e9;
    for (const yy of G.yerler) { if (!yy.m || yy.m.durum !== 'bekliyor') continue; const d = Math.abs(x - yy.x); if (d < 120 && d < ed) { ed = d; en = yy; } }
    if (en) return { t: 'musteri', y: en.i };
  }
  // kesim ver düğmeleri
  if (G.st.kesim) for (let i = 0; i < G.st.kesim.slots.length; i++) { if (!G.st.kesim.slots[i]) continue; const s = G.st.kesim.def.slotlar[i]; if (Math.abs(x - s[0]) < 42 && Math.abs(y - (s[1] + 64)) < 20) return { t: 'ver', i }; }
  // istasyon yuvaları
  let en = null, ed = 1e9;
  for (const id in G.st) {
    const s = G.st[id]; if (!s.acik) continue;
    const d = s.def;
    if (s.tip === 'doner') { if (Math.abs(x - d.x) < d.w / 2 && Math.abs(y - d.y) < d.h / 2) return { t: 'doner' }; continue; }
    if (s.tip === 'tepsi') { if (Math.abs(x - d.x) < d.w / 2 && Math.abs(y - d.y) < d.h / 2) return { t: 'tepsi' }; continue; }
    const R = s.tip === 'tabak' ? 66 : s.tip === 'makine' ? 34 : s.tip === 'tutucu' ? 32 : s.tip === 'kesim' ? 52 : id === 'izgara' ? 64 : id === 'firin' ? 56 : 32;
    for (let i = 0; i < s.slots.length; i++) {
      const sp = d.slotlar[i];
      const dd = Math.hypot(x - sp[0], (y - sp[1]) * (s.tip === 'tabak' ? 1.1 : 1));
      if (dd < R && dd < ed) { ed = dd; en = { t: 'slot', id, i }; }
    }
    if (s.tip === 'makine' && !en && Math.abs(x - d.x) < d.w / 2 && Math.abs(y - d.y) < d.h / 2) en = { t: 'makine', id };
  }
  if (en) return en;
  // kutular
  for (const k of r.kutular) if (G.kutu[k.id].acik && Math.abs(x - k.x) < k.w / 2 && Math.abs(y - k.y) < k.h / 2) return { t: 'kutu', id: k.id };
  const cp = r.cop; if (Math.abs(x - cp.x) < cp.w / 2 + 6 && Math.abs(y - cp.y) < cp.h / 2 + 6) return { t: 'cop' };
  // pişirici gövdesi (boş yer)
  for (const id in G.st) { const s = G.st[id], d = s.def; if (s.acik && Math.abs(x - d.x) < d.w / 2 && Math.abs(y - d.y) < d.h / 2) return { t: 'govde', id }; }
  return null;
};
P.suruklenebilir = function (h) {
  if (!h) return false;
  const G = this.G;
  if (h.t === 'kutu') return true;
  if (h.t === 'doner') return G.st.doner.pismis >= 1;
  if (h.t === 'tepsi') return G.st.tepsi.adet > 0;
  if (h.t === 'slot') { const s = G.st[h.id]; return !!(s.slots && s.slots[h.i]); }
  return false;
};
P.bas = function (x, y) {
  const G = this.G;
  if (this.ogretici) {
    const g = this.ogretici.gec;
    if (g && x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h) { this.o.kayit.ogretilen[this.ogretici.a.anahtar] = 1; this.ogretici = null; this.o.kaydet(); this.o.ses && this.o.ses.cal('tik'); return; }
    const b = this.ipucuHedefKutu(this.ogretici.a.hedef);
    if (Math.hypot(x - b.x, y - b.y) > b.r + 22) { this.o.ses && this.o.ses.cal('olmaz'); return; }
  }
  const h = this.hedefBul(x, y, false);
  if (h && h.t === 'hud') { this.o.ses && this.o.ses.cal('tik'); if (h.id === 'dur') this.o.duraklat(); else if (h.id === 'guc') { M.gucKullan(G); this.olaylariIsle(); } else this.o.tamEkran(); return; }
  this.basili = { h, x0: x, y0: y };
  if (this.suruklenebilir(h)) this.surukle = { kaynak: h, x, y, aktif: false };
};
P.hareket = function (x, y) {
  const s = this.surukle;
  if (!s) return;
  s.x = x; s.y = y;
  if (!s.aktif && Math.hypot(x - this.basili.x0, y - this.basili.y0) > 16) s.aktif = true;
};
P.birak = function (x, y) {
  const G = this.G, s = this.surukle, b = this.basili;
  this.surukle = null; this.basili = null;
  if (!b) return;
  let sonuc = false, eylem = null;
  if (s && s.aktif) {
    const h = this.hedefBul(x, y, true);
    if (!h || h.t === 'hud' || h.t === 'govde') { // pişirici gövdesine bırakma: o pişiricinin boş yuvası
      if (h && h.t === 'govde') { const st = G.st[h.id]; const i = st.slots ? st.slots.findIndex(v => !v) : -1; if (i >= 0) { eylem = { k: s.kaynak, h: { t: 'slot', id: h.id, i } }; } }
      if (!eylem) return;
    } else eylem = { k: s.kaynak, h };
    if (eylem.h.t === 'slot' && eylem.k.t === 'slot' && eylem.h.id === eylem.k.id && eylem.h.i === eylem.k.i) eylem = null;
    if (!eylem) return;
    sonuc = M.surukle(G, eylem.k, eylem.h);
  } else {
    if (!b.h) return;
    if (b.h.t === 'govde') { // makine gövdesi gibi davran
      if (G.st[b.h.id].tip === 'makine') sonuc = M.dokun(G, { t: 'makine', id: b.h.id });
      else return;
    } else sonuc = M.dokun(G, b.h);
  }
  if (sonuc) {
    this.bostaT = 0;
    if (this.ogretici) { this.o.kayit.ogretilen[this.ogretici.a.anahtar] = 1; this.ogretici = null; this.o.kaydet(); this.ipucuHesapla(); }
  }
  this.olaylariIsle();
};

})(window);
