/* Lezzet Dünyası — oyun motoru (çizimden bağımsız, Node'da da çalışır) */
(function (kok) {
'use strict';
const V = (typeof module !== 'undefined' && module.exports) ? require('./veri.js') : kok.VERI;
const { TARIF, RESTORAN, MALZEME, DEKOR, ELEMAN } = V;

const TABAN_HAMUR = { pideHamur: 1, pizzaHamur: 1, lahmacunHamur: 1 };

function parcaEsit(a, b) {
  const ka = Object.keys(a).filter(k => a[k] > 0), kb = Object.keys(b).filter(k => b[k] > 0);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (a[k] !== b[k]) return false;
  return true;
}
function altKume(a, b) { // a ⊆ b (adetlerle)
  for (const k in a) if (a[k] > 0 && (b[k] || 0) < a[k]) return false;
  return true;
}
function icerikEsit(p, t) { return p && p.taban === t.taban && parcaEsit(p.parca, t.parca); }
function icerikUyumlu(p, t) { return p && p.taban === t.taban && altKume(p.parca, t.parca); }
function eksikler(p, t) {
  const e = [];
  for (const k in t.parca) { const d = t.parca[k] - (p.parca[k] || 0); for (let i = 0; i < d; i++) e.push(k); }
  return e;
}

// =====================================================================================
function yeniOyun(lv, profil, secenek) {
  secenek = secenek || {};
  const r = RESTORAN[lv.rIndex];
  const pr = profil || {};
  const gel = id => (pr.gel && pr.gel[id]) || 0;
  const dekorlar = DEKOR[r.id].filter(d => pr.dekor && pr.dekor[d.id]);
  const G = {
    r, lv, pr, gel, t: 0, para: 0, kazanc: 0, olaylar: [],
    yerler: [], musteriler: [], siradaki: 0, sonGelis: -9,
    st: {}, kutu: {}, combo: 0, enKombo: 0, yanik: 0, kacan: 0, servisSayisi: 0, musteriServis: 0,
    bitti: false, sonuc: null, basarisiz: null, bitisT: null, copModu: 0,
    kolaylik: Math.max(0, Math.min(2, pr.kolaylik || 0)),
    sabirBonus: dekorlar.reduce((a, d) => a + (d.sabir || 0), 0) + 0.25 * Math.max(0, Math.min(2, pr.kolaylik || 0)),
    bahsisBonus: dekorlar.reduce((a, d) => a + (d.bahsis || 0), 0),
    kalite: 0.1 * gel('kalite'),
    eleman: Object.assign({}, pr.eleman || {}),
    elemanT: { garson: 0, komi: 0 },
    sayac: 0,
    guc: pr.guc ? { id: pr.guc, kullanildi: false } : null, donmaBitis: 0,
  };
  // yerler
  const aktif = lv.yerSayisi === 2 ? [1, 2] : lv.yerSayisi === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  r.yerler.forEach((x, i) => G.yerler.push({ i, x, aktif: aktif.includes(i), m: null, para: 0, paraT: 0 }));
  // istasyonlar
  for (const d of r.istasyonlar) {
    const acilis = (r.istasyonAcilis[d.id] || 1);
    const s = { def: d, tip: d.tip, acik: lv.n >= acilis || lv.tur === 'serbest' };
    const sv = gel(d.gelistirme);
    const pick = arr => arr ? arr[Math.min(sv, arr.length - 1)] : undefined;
    if (d.tip === 'pisirici') {
      s.kap = pick(d.kapasite); s.pisme = pick(d.pisme); s.yanma = pick(d.yanma) * (1 + 0.3 * Math.max(0, Math.min(2, pr.kolaylik || 0)));
      s.slots = new Array(s.kap).fill(null);
    } else if (d.tip === 'tabak' || d.tip === 'tutucu' || d.tip === 'kesim') {
      s.kap = pick(d.kapasite); s.slots = new Array(s.kap).fill(null);
    } else if (d.tip === 'makine') {
      s.kap = pick(d.kapasite); s.dolum = pick(d.dolum); s.slots = new Array(s.kap).fill(null);
    } else if (d.tip === 'doner') {
      s.uretim = pick(d.uretim); s.kap = pick(d.kapasite); s.pismis = 1.5; s.kararT = 0; s.kesT = 0;
    } else if (d.tip === 'tepsi') {
      s.kap = pick(d.kapasite); s.adet = 0;
    }
    G.st[d.id] = s;
  }
  // kutular
  const bicak = gel('bicak');
  for (const k of r.kutular) {
    const ac = r.kutuAcilis[k.id] || 1;
    const b = { def: k, acik: lv.n >= ac || lv.tur === 'serbest', dokunT: -9 };
    if (k.dogranir) { b.stokMax = [4, 6, 8][bicak]; b.vurus = [3, 2, 1][bicak]; b.stok = b.stokMax; b.dogra = 0; }
    G.kutu[k.id] = b;
  }
  G.acmaVurus = [2, 1][Math.min(1, gel('merdane'))];
  G.kalanMusteri = lv.musteriler.length;
  return G;
}

function olay(G, tip, veri) { G.olaylar.push(Object.assign({ tip, t: G.t }, veri || {})); }
function ceza(G, miktar) { G.para = Math.max(0, G.para - miktar); G.kazanc -= miktar; }

// ------------------------------------------------------------------ yardımcılar
function tabakIst(G) { return G.st.tabak; }
function bekleyenler(G) {
  const l = [];
  for (const y of G.yerler) if (y.m && y.m.durum === 'bekliyor') l.push(y.m);
  l.sort((a, b) => (a.sabir / a.sabirMax) - (b.sabir / b.sabirMax));
  return l;
}
function aktifTarifler(G) { return G.lv.menu.map(id => TARIF[id]); }
function kutuUrun(G, urun) { return G.r.kutular.find(k => k.malzeme === urun); }
function makineUrun(G, urun) { return Object.values(G.st).find(s => s.tip === 'makine' && s.def.urun === urun); }
function pisiriciGirdi(G, m) { return Object.values(G.st).find(s => s.tip === 'pisirici' && s.def.girdi.includes(m)); }
function pisiriciUretir(G, urun) {
  for (const s of Object.values(G.st)) {
    if (s.tip !== 'pisirici') continue;
    if (s.def.donusum) { for (const g in s.def.donusum) if (s.def.donusum[g] === urun) return { s, girdi: g }; }
    else if (s.def.girdi.includes(urun)) return { s, girdi: urun };
  }
  return null;
}
function urunAdi(m) { return (MALZEME[m] && MALZEME[m].kisa) || m; }
function bel(m) { return (MALZEME[m] && (MALZEME[m].bel || MALZEME[m].kisa)) || m; }
function buyuk(s) { return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1); }
function tarifIcin(urun) { return Object.values(TARIF).find(t => t.urun === urun); }

// Tabak/fırın siparişlerini kaynaklara eşleştirir (kesim > fırın > tabak)
function atamaHesapla(G) {
  const satirKaynak = new Map(), tabakSatir = new Map(), firinRez = new Set(), kesimRez = new Set();
  const ts = tabakIst(G);
  const satirlar = [];
  for (const m of bekleyenler(G)) for (const s of m.kalemler) {
    if (s.verildi) continue;
    const t = TARIF[s.tarif];
    if (t.tip === 'tabak' || t.tip === 'firin') satirlar.push({ m, s, t });
  }
  for (const L of satirlar) {
    if (L.t.tip === 'firin') {
      const ks = G.st.kesim;
      if (ks) {
        let en = -1;
        ks.slots.forEach((k, i) => {
          if (!k || kesimRez.has(i) || !icerikEsit(k.icerik, L.t)) return;
          if (L.t.kesim === 'dilim' && k.kes * 2 > L.s.dilim) return;
          if (en < 0) en = i;
        });
        if (en >= 0) { kesimRez.add(en); satirKaynak.set(L.s, { tur: 'kesim', i: en }); continue; }
      }
      const fs = G.st.firin;
      if (fs) {
        let en = -1;
        fs.slots.forEach((k, i) => { if (k && !k.yanik && !firinRez.has(i) && icerikEsit(k.icerik, L.t) && en < 0) en = i; });
        if (en >= 0) { firinRez.add(en); satirKaynak.set(L.s, { tur: 'firin', i: en }); continue; }
      }
    }
    // tabak
    let en = -1, skor = -1;
    ts.slots.forEach((p, i) => {
      if (!p || tabakSatir.has(i) || !icerikUyumlu(p, L.t)) return;
      if (p.sarili && !icerikEsit(p, L.t)) return;
      let sc = Object.values(p.parca).reduce((a, b) => a + b, 0) + (p.sarili ? 5 : 0) + (p.acma >= 1 ? 0.5 : 0);
      if (sc > skor) { skor = sc; en = i; }
    });
    if (en >= 0) { tabakSatir.set(en, L); satirKaynak.set(L.s, { tur: 'tabak', i: en }); }
  }
  return { satirKaynak, tabakSatir, satirlar };
}

// ------------------------------------------------------------------ servis ve ödeme
function musteriBul(G, kontrol, tercihYer) {
  if (tercihYer != null) {
    const y = G.yerler[tercihYer];
    if (y && y.m && y.m.durum === 'bekliyor') {
      const s = y.m.kalemler.find(s => !s.verildi && kontrol(s));
      if (s) return { m: y.m, s };
    }
    return null;
  }
  for (const m of bekleyenler(G)) {
    const s = m.kalemler.find(s => !s.verildi && kontrol(s));
    if (s) return { m, s };
  }
  return null;
}
function servisEt(G, bul, kaynakPoz, gorsel) {
  const { m, s } = bul;
  s.verildi = true;
  m.sabir = Math.min(m.sabirMax, m.sabir + m.sabirMax * 0.14);
  G.servisSayisi++;
  olay(G, 'servis', { yer: m.yer, poz: kaynakPoz, gorsel, tarif: s.tarif });
  if (m.kalemler.every(k => k.verildi)) odeme(G, m);
  return true;
}
function odeme(G, m) {
  const r = G.r;
  let temel = 0;
  for (const s of m.kalemler) temel += TARIF[s.tarif].fiyat * r.fiyatCarpan;
  temel *= (1 + G.kalite) * (m.vip ? 2 : 1);
  const oran = Math.max(0, m.sabir / m.sabirMax);
  if (oran >= 0.45) G.combo++; else G.combo = 0;
  G.enKombo = Math.max(G.enKombo, G.combo);
  const bahsis = temel * 0.32 * oran * (1 + G.bahsisBonus) * (G.guc && G.guc.id === 'bahsis' ? 2 : 1);
  const kombo = G.combo >= 2 ? temel * 0.08 * Math.min(G.combo - 1, 6) : 0;
  const toplam = Math.round(temel + bahsis + kombo);
  const y = G.yerler[m.yer];
  y.para += toplam; y.paraT = 0;
  G.kazanc += toplam;
  m.durum = 'mutlu'; m.durumT = 0;
  G.musteriServis++;
  olay(G, 'odeme', { yer: m.yer, miktar: toplam, bahsis: Math.round(bahsis), kombo: G.combo, vip: m.vip });
}
function paraTopla(G, yi, otomatik) {
  const y = G.yerler[yi];
  if (!y || y.para <= 0) return false;
  G.para += y.para;
  olay(G, 'para', { yer: yi, miktar: y.para, otomatik: !!otomatik });
  y.para = 0;
  return true;
}

// ------------------------------------------------------------------ tabaklara yönlendirme
function tabakIcinParcaHedef(G, m) {
  const ts = tabakIst(G);
  const at = atamaHesapla(G);
  // 1) bu malzemeye ihtiyacı olan, sıraya göre en acil siparişin tabağı
  for (const L of at.satirlar) {
    const k = at.satirKaynak.get(L.s);
    if (!k || k.tur !== 'tabak') continue;
    const p = ts.slots[k.i];
    if (TABAN_HAMUR[p.taban] && p.acma < 1) continue;
    if (p.sarili) continue;
    if ((L.t.parca[m] || 0) > (p.parca[m] || 0)) return k.i;
  }
  // 2) atanmamış ve bu malzemeyle hâlâ menüdeki bir tarife uyan tabak
  const menu = aktifTarifler(G).filter(t => t.tip === 'tabak' || t.tip === 'firin');
  for (let i = 0; i < ts.slots.length; i++) {
    const p = ts.slots[i];
    if (!p || p.sarili || at.tabakSatir.has(i)) continue;
    if (TABAN_HAMUR[p.taban] && p.acma < 1) continue;
    const yeni = Object.assign({}, p.parca); yeni[m] = (yeni[m] || 0) + 1;
    if (menu.some(t => t.taban === p.taban && altKume(yeni, t.parca))) return i;
  }
  return -1;
}
function tabagaEkle(G, i, m, kaynakPoz) {
  const p = tabakIst(G).slots[i];
  p.parca[m] = (p.parca[m] || 0) + 1;
  p.sira.push({ m, t: G.t });
  olay(G, 'ekle', { hedef: { t: 'slot', id: 'tabak', i }, m, poz: kaynakPoz });
}

// ------------------------------------------------------------------ dokunma
function olmaz(G, hedef, neden) { olay(G, 'olmaz', { hedef, neden }); return false; }

function dokun(G, h) {
  if (G.bitti || !h) return false;
  if (G.copModu > G.t && h.t === 'slot') { G.copModu = 0; return copla(G, h); }
  switch (h.t) {
    case 'kutu': return kutuDokun(G, h.id);
    case 'slot': {
      const s = G.st[h.id]; if (!s || !s.acik) return false;
      if (s.tip === 'pisirici') return pisiriciDokun(G, h.id, h.i);
      if (s.tip === 'tabak') return tabakDokun(G, h.i);
      if (s.tip === 'tutucu') return tutucuDokun(G, h.id, h.i);
      if (s.tip === 'makine') return makineSlotDokun(G, h.id, h.i);
      if (s.tip === 'kesim') return kesimDokun(G, h.i);
      return false;
    }
    case 'makine': return makineBaslat(G, h.id);
    case 'doner': return donerKes(G);
    case 'tepsi': return tepsiAl(G);
    case 'ver': return kesimVer(G, h.i);
    case 'para': return paraTopla(G, h.y);
    case 'cop': G.copModu = G.copModu > G.t ? 0 : G.t + 4; olay(G, 'copModu', { acik: G.copModu > 0 }); return true;
    case 'musteri': return false;
  }
  return false;
}

function kutuDokun(G, id, tercih) {
  const b = G.kutu[id]; if (!b || !b.acik) return false;
  const d = b.def, h = { t: 'kutu', id };
  const poz = { x: d.x, y: d.y };
  // doğranan malzeme: stok bitti ise doğra
  const kullan = () => { if (d.dogranir) { b.stok--; } };
  if (d.dogranir && b.stok <= 0) {
    b.dogra++;
    olay(G, 'dogra', { hedef: h, ilerleme: b.dogra / b.vurus });
    if (b.dogra >= b.vurus) { b.stok = b.stokMax; b.dogra = 0; olay(G, 'dograndi', { hedef: h }); }
    return true;
  }
  if (d.hedef === 'taban') {
    const ts = tabakIst(G);
    let i = tercih != null ? tercih : ts.slots.findIndex(p => !p);
    if (i < 0 || ts.slots[i]) return olmaz(G, h, 'Boş tabak yok');
    ts.slots[i] = { taban: d.malzeme, parca: {}, sira: [], acma: TABAN_HAMUR[d.malzeme] ? 0 : 1, sarili: false, t: G.t };
    if (G.eleman.komi && G.r.id === 'pide') ts.slots[i].acma = 0; // hamurcu açacak
    olay(G, 'taban', { hedef: { t: 'slot', id: 'tabak', i }, m: d.malzeme, poz });
    return true;
  }
  if (d.hedef === 'parca') {
    let i = tercih != null ? tercih : tabakIcinParcaHedef(G, d.malzeme);
    const ts = tabakIst(G);
    if (tercih != null) {
      const p = ts.slots[i];
      if (!p) return olmaz(G, { t: 'slot', id: 'tabak', i }, 'Önce tabağa taban koy');
      if (TABAN_HAMUR[p.taban] && p.acma < 1) return olmaz(G, { t: 'slot', id: 'tabak', i }, 'Önce hamuru aç');
      if (p.sarili) return olmaz(G, { t: 'slot', id: 'tabak', i }, 'Dürüm sarıldı');
    }
    if (i < 0) {
      const tabanli = ts.slots.some(p => p);
      return olmaz(G, h, tabanli ? `${urunAdi(d.malzeme)} isteyen tabak yok` : 'Önce tezgâha taban koy');
    }
    kullan();
    tabagaEkle(G, i, d.malzeme, poz);
    return true;
  }
  if (d.hedef.startsWith('pisir:')) {
    const s = G.st[d.hedef.slice(6)];
    if (!s.acik) return false;
    let i = tercih != null ? tercih : s.slots.findIndex(x => !x);
    if (i < 0 || s.slots[i]) return olmaz(G, h, `${s.def.ad} dolu`);
    s.slots[i] = { m: d.malzeme, t: 0, pisme: s.pisme, yanma: s.yanma, uyari: false };
    olay(G, 'pisir', { hedef: { t: 'slot', id: s.def.id, i }, m: d.malzeme, poz });
    return true;
  }
  if (d.hedef === 'musteri') {
    const bul = musteriBul(G, s => TARIF[s.tarif].urun === d.malzeme, tercih);
    if (!bul) return olmaz(G, h, `${urunAdi(d.malzeme)} isteyen yok`);
    return servisEt(G, bul, poz, d.malzeme);
  }
  return false;
}

function slotPoz(G, id, i) {
  const d = G.st[id].def;
  const sp = d.slotlar ? d.slotlar[i] : [d.x, d.y];
  return { x: sp[0], y: sp[1] };
}

function pisiriciDokun(G, id, i, tercih) {
  const s = G.st[id], it = s.slots[i], h = { t: 'slot', id, i };
  if (!it) return false;
  const poz = slotPoz(G, id, i);
  if (it.yanik) {
    s.slots[i] = null; ceza(G, Math.round(1 * G.r.fiyatCarpan));
    olay(G, 'cop', { poz, m: it.m, yanik: true });
    return true;
  }
  if (it.t < it.pisme) return olmaz(G, h, 'Henüz pişmedi');
  const cikis = s.def.cikis;
  if (cikis === 'parca') {
    let ti = tercih && tercih.t === 'slot' && tercih.id === 'tabak' ? tercih.i : tabakIcinParcaHedef(G, it.m);
    const p = ti >= 0 ? tabakIst(G).slots[ti] : null;
    if (!p) return olmaz(G, h, 'Köfteyi koyacak ekmek yok');
    s.slots[i] = null;
    tabagaEkle(G, ti, it.m, poz);
    return true;
  }
  if (cikis.startsWith('tutucu:')) {
    const tu = G.st[cikis.slice(7)];
    let j = tercih && tercih.t === 'slot' && tercih.id === tu.def.id ? tercih.i : tu.slots.findIndex(x => !x);
    const urun = s.def.donusum ? s.def.donusum[it.m] : it.m;
    // önce doğrudan müşteriye ver (sürüklenmişse)
    if (tercih && tercih.t === 'musteri') {
      const bul = musteriBul(G, x => TARIF[x.tarif].urun === urun, tercih.y);
      if (!bul) return olmaz(G, h, 'Bu müşteri bunu istemiyor');
      s.slots[i] = null; return servisEt(G, bul, poz, urun);
    }
    if (j < 0 || tu.slots[j]) return olmaz(G, h, `${tu.def.ad} dolu`);
    s.slots[i] = null; tu.slots[j] = { m: urun, t: G.t };
    olay(G, 'tasi', { kaynak: h, hedef: { t: 'slot', id: tu.def.id, i: j }, m: urun, poz });
    return true;
  }
  if (cikis === 'musteri') {
    const bul = musteriBul(G, x => TARIF[x.tarif].urun === it.m, tercih && tercih.t === 'musteri' ? tercih.y : null);
    if (!bul) return olmaz(G, h, `${urunAdi(it.m)} isteyen yok`);
    s.slots[i] = null;
    return servisEt(G, bul, poz, it.m);
  }
  if (cikis === 'kesim') {
    const t = Object.values(TARIF).find(t => t.tip === 'firin' && icerikEsit(it.icerik, t));
    // kesilmeyen (lahmacun) doğrudan müşteriye gidebilir
    if (t && t.kesim === 'yok') {
      const bul = musteriBul(G, x => x.tarif && TARIF[x.tarif] === t, tercih && tercih.t === 'musteri' ? tercih.y : null);
      if (bul) { s.slots[i] = null; return servisEt(G, bul, poz, { firin: it.icerik, kes: 0 }); }
    }
    const ks = G.st.kesim;
    let j = tercih && tercih.t === 'slot' && tercih.id === 'kesim' ? tercih.i : ks.slots.findIndex(x => !x);
    if (j < 0 || ks.slots[j]) return olmaz(G, h, 'Kesim tezgâhı dolu');
    s.slots[i] = null; ks.slots[j] = { icerik: it.icerik, kes: 0, t: G.t };
    olay(G, 'tasi', { kaynak: h, hedef: { t: 'slot', id: 'kesim', i: j }, poz });
    return true;
  }
  return false;
}

function tabakTamamTarif(G, p) {
  // tabak içeriğine birebir uyan menü tarifi (tabak veya fırın)
  for (const id of G.lv.menu) {
    const t = TARIF[id];
    if ((t.tip === 'tabak' || t.tip === 'firin') && icerikEsit(p, t)) return t;
  }
  return null;
}

function tabakDokun(G, i, tercih) {
  const ts = tabakIst(G), p = ts.slots[i], h = { t: 'slot', id: 'tabak', i };
  if (!p) return false;
  const poz = slotPoz(G, 'tabak', i);
  if (TABAN_HAMUR[p.taban] && p.acma < 1) {
    p.acma = Math.min(1, p.acma + 1 / G.acmaVurus);
    olay(G, 'ac', { hedef: h, ilerleme: p.acma });
    return true;
  }
  const t = tabakTamamTarif(G, p);
  if (t && t.sarma && !p.sarili) {
    p.sarili = true; p.sarT = G.t;
    olay(G, 'sar', { hedef: h });
    return true;
  }
  if (t && t.tip === 'tabak') {
    const bul = musteriBul(G, s => TARIF[s.tarif] === t, tercih && tercih.t === 'musteri' ? tercih.y : null);
    if (!bul) return olmaz(G, h, tercih ? 'Bu müşteri bunu istemiyor' : 'Bunu isteyen müşteri yok');
    ts.slots[i] = null;
    return servisEt(G, bul, poz, { tabak: p });
  }
  if (t && t.tip === 'firin') {
    const fs = G.st.firin;
    let j = tercih && tercih.t === 'slot' && tercih.id === 'firin' ? tercih.i : fs.slots.findIndex(x => !x);
    if (j < 0 || fs.slots[j]) return olmaz(G, h, 'Fırın dolu');
    ts.slots[i] = null;
    fs.slots[j] = { m: '__tabak', icerik: { taban: p.taban, parca: Object.assign({}, p.parca), sira: p.sira }, t: 0, pisme: fs.pisme, yanma: fs.yanma, uyari: false };
    olay(G, 'firin', { kaynak: h, hedef: { t: 'slot', id: 'firin', i: j }, poz });
    return true;
  }
  // eksik
  const at = atamaHesapla(G);
  const L = at.tabakSatir.get(i);
  if (L) {
    const e = eksikler(p, L.t);
    if (e.length) return olmaz(G, h, `Eksik: ${[...new Set(e)].map(urunAdi).join(', ')}`);
  }
  return olmaz(G, h, 'Bu tabak hiçbir siparişe uymuyor');
}

function tutucuDokun(G, id, i, tercih) {
  const s = G.st[id], it = s.slots[i], h = { t: 'slot', id, i };
  if (!it) return false;
  const bul = musteriBul(G, x => TARIF[x.tarif].urun === it.m, tercih && tercih.t === 'musteri' ? tercih.y : null);
  if (!bul) return olmaz(G, h, `${urunAdi(it.m)} isteyen yok`);
  s.slots[i] = null;
  return servisEt(G, bul, slotPoz(G, id, i), it.m);
}

function makineBaslat(G, id, j) {
  const s = G.st[id]; if (!s || !s.acik) return false;
  const i = j != null ? j : s.slots.findIndex(x => !x);
  if (i < 0 || s.slots[i]) return olmaz(G, { t: 'makine', id }, `${s.def.ad} dolu`);
  s.slots[i] = { t: 0, dolu: false };
  olay(G, 'makine', { hedef: { t: 'slot', id, i }, m: s.def.urun });
  return true;
}
function makineSlotDokun(G, id, i, tercih) {
  const s = G.st[id], it = s.slots[i];
  if (!it) return makineBaslat(G, id, i);
  if (!it.dolu) return olmaz(G, { t: 'slot', id, i }, 'Doluyor…');
  const bul = musteriBul(G, x => TARIF[x.tarif].urun === s.def.urun, tercih && tercih.t === 'musteri' ? tercih.y : null);
  if (!bul) return olmaz(G, { t: 'slot', id, i }, `${urunAdi(s.def.urun)} isteyen yok`);
  s.slots[i] = null;
  return servisEt(G, bul, slotPoz(G, id, i), s.def.urun);
}

function donerKes(G, tercih) {
  const s = G.st.doner, h = { t: 'doner' };
  if (s.pismis < 1) return olmaz(G, h, 'Et henüz pişmedi');
  const poz = { x: s.def.x, y: s.def.y };
  let ti = tercih && tercih.t === 'slot' && tercih.id === 'tabak' ? tercih.i : tabakIcinParcaHedef(G, 'et');
  if (tercih && tercih.t === 'slot' && tercih.id === 'tabak') {
    const p = tabakIst(G).slots[ti];
    if (!p || p.sarili) return olmaz(G, tercih, 'Önce tabağa lavaş ya da ekmek koy');
  }
  s.pismis -= 1; s.kararT = 0; s.kesT = G.t;
  if (ti >= 0) { tabagaEkle(G, ti, 'et', poz); olay(G, 'donerKes', {}); return true; }
  const tp = G.st.tepsi;
  if (tp.adet >= tp.kap) { s.pismis += 1; return olmaz(G, h, 'Tepsi dolu'); }
  tp.adet++;
  olay(G, 'donerKes', { tepsi: true });
  return true;
}
function tepsiAl(G, tercih) {
  const tp = G.st.tepsi, h = { t: 'tepsi' };
  if (tp.adet <= 0) return olmaz(G, h, 'Tepside et yok');
  let ti = tercih && tercih.t === 'slot' && tercih.id === 'tabak' ? tercih.i : tabakIcinParcaHedef(G, 'et');
  const p = ti >= 0 ? tabakIst(G).slots[ti] : null;
  if (!p || p.sarili) return olmaz(G, h, 'Eti koyacak tabak yok');
  tp.adet--;
  tabagaEkle(G, ti, 'et', { x: tp.def.x, y: tp.def.y });
  return true;
}

function kesimDokun(G, i) {
  const ks = G.st.kesim, k = ks.slots[i], h = { t: 'slot', id: 'kesim', i };
  if (!k) return false;
  const t = Object.values(TARIF).find(t => t.tip === 'firin' && icerikEsit(k.icerik, t));
  const max = t && t.kesim === 'parca' ? 3 : t && t.kesim === 'yok' ? 0 : 4;
  if (k.kes >= max) return olmaz(G, h, max === 0 ? 'Bu kesilmez, ver düğmesine bas' : 'Daha fazla kesilmez');
  k.kes++;
  olay(G, 'kes', { hedef: h, kes: k.kes });
  return true;
}
function kesimUyar(k, s) {
  const t = TARIF[s.tarif];
  if (t.tip !== 'firin' || !icerikEsit(k.icerik, t)) return false;
  if (t.kesim === 'dilim') return k.kes * 2 === s.dilim;
  if (t.kesim === 'parca') return k.kes >= 1;
  return true;
}
function kesimVer(G, i, tercih) {
  const ks = G.st.kesim, k = ks.slots[i], h = { t: 'slot', id: 'kesim', i };
  if (!k) return false;
  const bul = musteriBul(G, s => kesimUyar(k, s), tercih && tercih.t === 'musteri' ? tercih.y : null);
  if (!bul) {
    const bekleyen = musteriBul(G, s => { const t = TARIF[s.tarif]; return t.tip === 'firin' && icerikEsit(k.icerik, t); });
    if (bekleyen && bekleyen.s.dilim) return olmaz(G, h, `${bekleyen.s.dilim} dilim isteniyor`);
    if (bekleyen && TARIF[bekleyen.s.tarif].kesim === 'parca') return olmaz(G, h, 'Önce dilimle');
    return olmaz(G, h, 'Bunu isteyen müşteri yok');
  }
  ks.slots[i] = null;
  return servisEt(G, bul, slotPoz(G, 'kesim', i), { firin: k.icerik, kes: k.kes });
}

function copla(G, h) {
  if (h.t === 'slot') {
    const s = G.st[h.id], it = s.slots && s.slots[h.i];
    if (!it) return false;
    if (s.tip === 'makine' && !it.dolu) { s.slots[h.i] = null; return true; }
    s.slots[h.i] = null;
    ceza(G, Math.round(1 * G.r.fiyatCarpan));
    if (it.yanik) G.yanikCop = (G.yanikCop || 0) + 1;
    olay(G, 'cop', { poz: slotPoz(G, h.id, h.i) });
    return true;
  }
  if (h.t === 'tepsi' && G.st.tepsi.adet > 0) { G.st.tepsi.adet--; olay(G, 'cop', { poz: { x: G.st.tepsi.def.x, y: G.st.tepsi.def.y } }); return true; }
  return false;
}

function gucKullan(G) {
  const g = G.guc;
  if (!g || g.kullanildi || G.bitti) return false;
  if (g.id === 'dondur') G.donmaBitis = G.t + 10;
  else if (g.id === 'anlik') {
    for (const s of Object.values(G.st)) {
      if (s.tip === 'pisirici') s.slots.forEach(it => { if (it && !it.yanik && it.t < it.pisme) it.t = it.pisme; });
      else if (s.tip === 'makine') s.slots.forEach(it => { if (it) { it.dolu = true; it.t = s.dolum; } });
      else if (s.tip === 'doner') s.pismis = s.kap;
    }
  } else return false;
  g.kullanildi = true;
  olay(G, 'guc', { id: g.id });
  return true;
}

// Sürükle bırak: kaynaktan hedefe açık bir eylem
function surukle(G, k, h) {
  if (G.bitti || !k || !h) return false;
  if (h.t === 'cop') return copla(G, k);
  if (k.t === 'kutu') {
    const b = G.kutu[k.id]; if (!b) return false;
    const d = b.def;
    if (d.hedef === 'taban' && h.t === 'slot' && h.id === 'tabak') return kutuDokun(G, k.id, h.i);
    if (d.hedef === 'parca' && h.t === 'slot' && h.id === 'tabak') {
      if (d.dogranir && b.stok <= 0) return kutuDokun(G, k.id);
      return kutuDokun(G, k.id, h.i);
    }
    if (d.hedef.startsWith('pisir:') && h.t === 'slot' && h.id === d.hedef.slice(6)) return kutuDokun(G, k.id, h.i);
    if (d.hedef === 'musteri' && h.t === 'musteri') return kutuDokun(G, k.id, h.y);
    return kutuDokun(G, k.id);
  }
  if (k.t === 'slot') {
    const s = G.st[k.id]; if (!s) return false;
    if (s.tip === 'pisirici') return pisiriciDokun(G, k.id, k.i, h);
    if (s.tip === 'tabak') {
      if (h.t === 'musteri' || (h.t === 'slot' && h.id === 'firin')) return tabakDokun(G, k.i, h);
      return tabakDokun(G, k.i);
    }
    if (s.tip === 'tutucu') return tutucuDokun(G, k.id, k.i, h.t === 'musteri' ? h : null);
    if (s.tip === 'makine') return makineSlotDokun(G, k.id, k.i, h.t === 'musteri' ? h : null);
    if (s.tip === 'kesim') return h.t === 'musteri' ? kesimVer(G, k.i, h) : kesimDokun(G, k.i);
  }
  if (k.t === 'doner') return donerKes(G, h.t === 'slot' ? h : null);
  if (k.t === 'tepsi') return tepsiAl(G, h.t === 'slot' ? h : null);
  return false;
}

// ------------------------------------------------------------------ zaman
function guncelle(G, dt, dondur) {
  if (G.bitti) return;
  G.t += dt;
  const lv = G.lv;
  // pişiriciler
  for (const s of Object.values(G.st)) {
    if (s.tip === 'pisirici') {
      s.slots.forEach((it, i) => {
        if (!it || it.yanik) return;
        it.t += dt;
        if (it.t >= it.pisme && !it.pisti) { it.pisti = true; olay(G, 'pisti', { hedef: { t: 'slot', id: s.def.id, i }, m: it.m }); }
        if (!it.uyari && it.t >= it.pisme + it.yanma * 0.6) { it.uyari = true; olay(G, 'yaniyor', { hedef: { t: 'slot', id: s.def.id, i } }); }
        if (it.t >= it.pisme + it.yanma) { it.yanik = true; G.yanik++; olay(G, 'yandi', { hedef: { t: 'slot', id: s.def.id, i }, m: it.m }); }
      });
    } else if (s.tip === 'makine') {
      s.slots.forEach((it, i) => {
        if (!it || it.dolu) return;
        it.t += dt;
        if (it.t >= s.dolum) { it.dolu = true; olay(G, 'doldu', { hedef: { t: 'slot', id: s.def.id, i }, m: s.def.urun }); }
      });
    } else if (s.tip === 'doner') {
      if (s.pismis < s.kap) {
        const once = Math.floor(s.pismis);
        s.pismis = Math.min(s.kap, s.pismis + dt / s.uretim);
        if (Math.floor(s.pismis) > once) olay(G, 'donerHazir', { adet: Math.floor(s.pismis) });
      }
    }
  }
  // müşteriler
  for (const y of G.yerler) {
    const m = y.m;
    if (m) {
      m.durumT += dt;
      if (m.durum === 'giris') {
        if (m.durumT >= 1.1) { m.durum = 'bekliyor'; m.durumT = 0; olay(G, 'geldi', { yer: y.i }); }
      } else if (m.durum === 'bekliyor') {
        if (!dondur && !(G.donmaBitis > G.t)) m.sabir -= dt;
        if (m.sabir <= 0) {
          m.sabir = 0; m.durum = 'kizgin'; m.durumT = 0; G.kacan++; G.combo = 0;
          olay(G, 'kacti', { yer: y.i, vip: m.vip });
          if (m.vip) G.basarisiz = G.basarisiz || 'vip';
        }
      } else if (m.durumT >= 1.25) {
        y.m = null;
      }
    }
    if (y.para > 0) {
      y.paraT += dt;
      if ((G.eleman.kasiyer && y.paraT > 0.35) || y.paraT > 7) paraTopla(G, y.i, true);
    }
  }
  // yeni müşteri
  if (!dondur && G.siradaki < lv.musteriler.length) {
    const sir = lv.musteriler[G.siradaki];
    if (G.t >= sir.zaman * (1 + 0.12 * G.kolaylik) && G.t - G.sonGelis >= 1.2) {
      const bos = G.yerler.filter(y => y.aktif && !y.m && y.para <= 0);
      if (bos.length) {
        const y = bos[(G.siradaki * 7 + 3) % bos.length];
        const sabirMax = sir.sabir * (1 + G.sabirBonus);
        y.m = {
          no: G.siradaki, kar: sir.karakter, vip: !!sir.vip, yer: y.i,
          kalemler: sir.kalemler.map(k => Object.assign({ verildi: false }, k)),
          sabir: sabirMax, sabirMax, durum: 'giris', durumT: 0,
        };
        G.siradaki++; G.sonGelis = G.t;
        olay(G, 'giris', { yer: y.i, vip: !!sir.vip });
      }
    }
  }
  // elemanlar
  elemanlar(G, dt);
  // görev kontrolleri
  if (lv.tur === 'kusursuz' && !G.basarisiz && G.kacan > G.kolaylik) G.basarisiz = 'kusursuz';
  if (lv.tur === 'temiz' && !G.basarisiz && G.yanik > G.kolaylik) G.basarisiz = 'temiz';
  if (G.basarisiz && G.bitisT == null) { G.bitisT = G.t + 1.6; olay(G, 'gorevBozuldu', { neden: G.basarisiz }); }
  // bitiş
  const kalan = G.yerler.some(y => y.m);
  if (G.bitisT == null && G.siradaki >= lv.musteriler.length && !kalan) G.bitisT = G.t + 0.9;
  if (G.bitisT != null && G.t >= G.bitisT) bitir(G);
}

function elemanlar(G, dt) {
  const E = G.eleman;
  if (E.garson) {
    G.elemanT.garson += dt;
    if (G.elemanT.garson >= 1.6) {
      // hazır olanlardan birini ver
      const p = planla(G).find(a => a.servis && a.garsonUygun);
      if (p) { const n = G.olaylar.length; if (dokun(G, p.hedef)) { const sv = G.olaylar.slice(n).find(o => o.tip === 'servis'); olay(G, 'garson', { yer: sv ? sv.yer : null }); } G.elemanT.garson = 0; }
      else G.elemanT.garson = 1.2;
    }
  }
  if (E.komi) {
    G.elemanT.komi += dt;
    if (G.elemanT.komi >= 0.9) {
      G.elemanT.komi = 0;
      if (G.r.id === 'pide') {
        const ts = tabakIst(G);
        const i = ts.slots.findIndex(p => p && TABAN_HAMUR[p.taban] && p.acma < 1);
        if (i >= 0) { tabakDokun(G, i); }
      } else {
        for (const s of Object.values(G.st)) {
          if (s.tip !== 'makine' || !s.acik) continue;
          let talep = 0;
          for (const m of bekleyenler(G)) for (const k of m.kalemler) if (!k.verildi && TARIF[k.tarif].urun === s.def.urun) talep++;
          const arz = s.slots.filter(x => x).length;
          if (talep > arz && s.slots.some(x => !x)) { makineBaslat(G, s.def.id); break; }
        }
      }
    }
  }
}

function bitir(G) {
  // kalan paraları topla
  for (const y of G.yerler) if (y.para > 0) paraTopla(G, y.i, true);
  G.bitti = true;
  const h = G.lv.hedef;
  let yildiz = 0;
  for (let i = 0; i < 3; i++) if (G.para >= h[i]) yildiz = i + 1;
  if (G.basarisiz) yildiz = 0;
  const gecti = !G.basarisiz && yildiz >= G.lv.gecmeYildiz;
  G.sonuc = { para: G.para, yildiz, gecti, neden: G.basarisiz || (gecti ? null : (G.lv.gecmeYildiz > 1 && yildiz >= 1 ? 'sinav' : 'para')),
    servis: G.musteriServis, kacan: G.kacan, yanik: G.yanik, enKombo: G.enKombo, toplamMusteri: G.lv.musteriler.length };
  olay(G, 'bitti', { sonuc: G.sonuc });
}

// ------------------------------------------------------------------ planlayıcı: ipucu ve bot aynı mantığı kullanır
function planla(G) {
  const A = [];
  const at = atamaHesapla(G);
  const ts = tabakIst(G);
  const rez = { tabak: new Set(), pis: new Set(), tut: new Set(), mak: new Set(), tepsi: 0, doner: 0, bosPis: {}, bosTabak: 0 };
  const ekle = (hedef, p, ipucu, anahtar, ek) => A.push(Object.assign({ hedef, p, ipucu, anahtar }, ek || {}));
  const bosTabaklar = () => ts.slots.map((p, i) => (!p && !rez.tabak.has(i)) ? i : -1).filter(i => i >= 0);
  const pisiriciBos = s => s.slots.filter(x => !x).length - (rez.bosPis[s.def.id] || 0);

  const malzemeIcin = (m, adet, plakaVar, u) => {
    // pişiricide pişen malzeme (köfte)
    const pis = pisiriciGirdi(G, m);
    if (pis && pis.def.cikis === 'parca') {
      for (let k = 0; k < adet; k++) {
        let bulundu = false;
        // pişmiş
        for (let i = 0; i < pis.slots.length; i++) {
          const it = pis.slots[i], key = pis.def.id + i;
          if (it && !it.yanik && it.m === m && it.t >= it.pisme && !rez.pis.has(key)) {
            rez.pis.add(key); bulundu = true;
            if (plakaVar) ekle({ t: 'slot', id: pis.def.id, i }, 80 + u + (it.t - it.pisme) / it.yanma * 12, `Pişen ${bel(m)} tabağa al`, 'al:' + pis.def.id);
            break;
          }
        }
        if (bulundu) continue;
        for (let i = 0; i < pis.slots.length; i++) {
          const it = pis.slots[i], key = pis.def.id + i;
          if (it && !it.yanik && it.m === m && !rez.pis.has(key)) { rez.pis.add(key); bulundu = true; break; }
        }
        if (bulundu) continue;
        if (pisiriciBos(pis) > 0) {
          rez.bosPis[pis.def.id] = (rez.bosPis[pis.def.id] || 0) + 1;
          ekle({ t: 'kutu', id: kutuUrun(G, m).id }, 70 + u, `Çiğ ${bel(m)} ${pis.def.adYon} koy`, 'pisir:' + pis.def.id);
        }
      }
      return;
    }
    if (m === 'et' && G.st.doner) {
      for (let k = 0; k < adet; k++) {
        if (G.st.tepsi.adet - rez.tepsi > 0) { rez.tepsi++; if (plakaVar) ekle({ t: 'tepsi' }, 68 + u, 'Tepsideki eti tabağa koy', 'tepsi'); continue; }
        if (G.st.doner.pismis - rez.doner >= 1) { rez.doner++; if (plakaVar) ekle({ t: 'doner' }, 68 + u, 'Dönerden et kes', 'doner'); continue; }
      }
      return;
    }
    if (!plakaVar) return;
    const kd = kutuUrun(G, m); if (!kd) return;
    const b = G.kutu[kd.id];
    if (!b.acik) return;
    if (kd.dogranir && b.stok <= 0) ekle({ t: 'kutu', id: kd.id }, 52 + u, `${MALZEME[m].ad} bitti, doğramak için dokun`, 'dogra');
    else ekle({ t: 'kutu', id: kd.id }, 50 + u, `${MALZEME[m].ad} ekle`, 'parca');
  };

  const bekl = bekleyenler(G);
  for (let sira = 0; sira < bekl.length; sira++) {
    const m = bekl[sira];
    const u = (1 - m.sabir / m.sabirMax) * 10 + (m.vip ? 4 : 0);
    for (const s of m.kalemler) {
      if (s.verildi) continue;
      const t = TARIF[s.tarif];
      const kay = at.satirKaynak.get(s);
      if (t.tip === 'tabak' || t.tip === 'firin') {
        if (kay && kay.tur === 'kesim') {
          const k = G.st.kesim.slots[kay.i];
          if (t.kesim === 'dilim' && k.kes * 2 < s.dilim) ekle({ t: 'slot', id: 'kesim', i: kay.i }, 84 + u, `Pizzayı kes: ${s.dilim} dilim istiyor`, 'kes');
          else if (t.kesim === 'parca' && k.kes < 1) ekle({ t: 'slot', id: 'kesim', i: kay.i }, 84 + u, 'Pideyi dilimle', 'kes');
          else ekle({ t: 'ver', i: kay.i }, 90 + u, `${t.ad} hazır, müşteriye ver`, 'ver', { servis: true, garsonUygun: true });
          continue;
        }
        if (kay && kay.tur === 'firin') {
          const it = G.st.firin.slots[kay.i];
          const kesimBos = G.st.kesim.slots.some(x => !x);
          if (it.t >= it.pisme && (kesimBos || t.kesim === 'yok'))
            ekle({ t: 'slot', id: 'firin', i: kay.i }, 82 + u + (it.t - it.pisme) / it.yanma * 12, t.kesim === 'yok' ? `${t.ad} pişti, müşteriye ver` : `${t.ad} pişti, fırından al`, 'al:firin', t.kesim === 'yok' ? { servis: true, garsonUygun: true } : null);
          continue;
        }
        if (kay && kay.tur === 'tabak') {
          const p = ts.slots[kay.i];
          rez.tabak.add(kay.i);
          if (TABAN_HAMUR[p.taban] && p.acma < 1) {
            if (!G.eleman.komi) ekle({ t: 'slot', id: 'tabak', i: kay.i }, 72 + u, 'Hamuru açmak için dokun', 'ac');
            continue;
          }
          if (icerikEsit(p, t)) {
            if (t.sarma && !p.sarili) ekle({ t: 'slot', id: 'tabak', i: kay.i }, 85 + u, 'Dürümü sarmak için dokun', 'sar');
            else if (t.tip === 'tabak') ekle({ t: 'slot', id: 'tabak', i: kay.i }, 90 + u, `${t.ad} hazır, müşteriye ver`, 'servis:tabak', { servis: true, garsonUygun: true });
            else if (G.st.firin.slots.some(x => !x)) ekle({ t: 'slot', id: 'tabak', i: kay.i }, 78 + u, `${t.ad} hazır, fırına sür`, 'firin');
            continue;
          }
          const e = eksikler(p, t);
          const say = {};
          e.forEach(x => say[x] = (say[x] || 0) + 1);
          for (const x in say) malzemeIcin(x, say[x], true, u);
          continue;
        }
        // tabak yok
        const bos = bosTabaklar();
        if (bos.length) {
          rez.tabak.add(bos[0]);
          const kd = kutuUrun(G, t.taban);
          ekle({ t: 'kutu', id: kd.id }, 55 + u, `${buyuk(bel(t.taban))} tezgâha koy`, 'taban');
        }
        // pişmesi uzun süren malzemeyi şimdiden başlat (yalnızca en acil iki müşteri için)
        if (sira < 2) for (const x in t.parca) if (pisiriciGirdi(G, x)) malzemeIcin(x, t.parca[x], false, u);
        continue;
      }
      if (t.tip === 'tutucu') {
        const tu = Object.values(G.st).find(st => st.tip === 'tutucu');
        let j = tu.slots.findIndex((x, i) => x && x.m === t.urun && !rez.tut.has(tu.def.id + i));
        if (j >= 0) { rez.tut.add(tu.def.id + j); ekle({ t: 'slot', id: tu.def.id, i: j }, 90 + u, `${buyuk(bel(t.urun))} müşteriye ver`, 'servis:tutucu', { servis: true, garsonUygun: true }); continue; }
        const pu = pisiriciUretir(G, t.urun);
        const s2 = pu.s;
        let bul = false;
        for (let i = 0; i < s2.slots.length; i++) {
          const it = s2.slots[i], key = s2.def.id + i;
          if (it && !it.yanik && it.m === pu.girdi && !rez.pis.has(key) && it.t >= it.pisme) {
            rez.pis.add(key); bul = true;
            if (tu.slots.some(x => !x)) ekle({ t: 'slot', id: s2.def.id, i }, 80 + u + (it.t - it.pisme) / it.yanma * 12, `Pişen ${bel(t.urun)} sıcak tezgâha al`, 'al:' + s2.def.id);
            break;
          }
        }
        if (bul) continue;
        for (let i = 0; i < s2.slots.length; i++) {
          const it = s2.slots[i], key = s2.def.id + i;
          if (it && !it.yanik && it.m === pu.girdi && !rez.pis.has(key)) { rez.pis.add(key); bul = true; break; }
        }
        if (bul) continue;
        if (pisiriciBos(s2) > 0) {
          rez.bosPis[s2.def.id] = (rez.bosPis[s2.def.id] || 0) + 1;
          ekle({ t: 'kutu', id: kutuUrun(G, pu.girdi).id }, 70 + u, `${buyuk(bel(pu.girdi))} fritöze at`, 'pisir:' + s2.def.id);
        }
        continue;
      }
      if (t.tip === 'makine') {
        const mk = makineUrun(G, t.urun);
        let j = mk.slots.findIndex((x, i) => x && x.dolu && !rez.mak.has(mk.def.id + i));
        if (j >= 0) { rez.mak.add(mk.def.id + j); ekle({ t: 'slot', id: mk.def.id, i: j }, 90 + u, `${buyuk(bel(t.urun))} müşteriye ver`, 'servis:makine', { servis: true, garsonUygun: true }); continue; }
        j = mk.slots.findIndex((x, i) => x && !x.dolu && !rez.mak.has(mk.def.id + i));
        if (j >= 0) { rez.mak.add(mk.def.id + j); continue; }
        j = mk.slots.findIndex((x, i) => !x && !rez.mak.has(mk.def.id + i));
        if (j >= 0) { rez.mak.add(mk.def.id + j); if (!G.eleman.komi || G.r.id === 'pide') ekle({ t: 'makine', id: mk.def.id }, 65 + u, `${MALZEME[t.urun].ad} doldur`, 'makine'); }
        continue;
      }
      if (t.tip === 'dogrudan') {
        ekle({ t: 'kutu', id: kutuUrun(G, t.urun).id }, 88 + u, `${MALZEME[t.urun].ad} ver`, 'dogrudan', { servis: true });
        continue;
      }
      if (t.tip === 'pisirici') {
        const s2 = pisiriciGirdi(G, t.urun);
        let bul = false;
        for (let i = 0; i < s2.slots.length; i++) {
          const it = s2.slots[i], key = s2.def.id + i;
          if (it && !it.yanik && it.m === t.urun && !rez.pis.has(key) && it.t >= it.pisme) {
            rez.pis.add(key); bul = true;
            ekle({ t: 'slot', id: s2.def.id, i }, 88 + u, `${MALZEME[t.urun].ad} hazır, müşteriye ver`, 'servis:pisirici', { servis: true, garsonUygun: true });
            break;
          }
        }
        if (bul) continue;
        for (let i = 0; i < s2.slots.length; i++) {
          const it = s2.slots[i], key = s2.def.id + i;
          if (it && !it.yanik && it.m === t.urun && !rez.pis.has(key)) { rez.pis.add(key); bul = true; break; }
        }
        if (bul) continue;
        if (pisiriciBos(s2) > 0) {
          rez.bosPis[s2.def.id] = (rez.bosPis[s2.def.id] || 0) + 1;
          ekle({ t: 'kutu', id: kutuUrun(G, t.urun).id }, 70 + u, `${buyuk(bel(t.urun))} ${s2.def.adYon} koy`, 'pisir:' + s2.def.id);
        }
        continue;
      }
    }
  }
  // yanmış ürünler
  for (const s of Object.values(G.st)) {
    if (s.tip !== 'pisirici') continue;
    s.slots.forEach((it, i) => { if (it && it.yanik) ekle({ t: 'slot', id: s.def.id, i }, 60, 'Yanan yemeği çöpe atmak için dokun', 'yanik'); });
  }
  // döner şişi dolu: boş zamanda kesip tepsiye koy
  const dn = G.st.doner;
  if (dn && dn.pismis >= dn.kap - 0.25 && G.st.tepsi.adet < G.st.tepsi.kap) ekle({ t: 'doner' }, 35, 'Şiş doldu, eti kesip tepsiye koy', 'doner');
  // paralar
  const kuyruk = G.siradaki < G.lv.musteriler.length && G.t >= G.lv.musteriler[G.siradaki].zaman;
  const bosYer = G.yerler.some(y => y.aktif && !y.m && y.para <= 0);
  for (const y of G.yerler) if (y.para > 0 && !G.eleman.kasiyer) ekle({ t: 'para', y: y.i }, (kuyruk && !bosYer) ? 76 : 40, 'Parayı topla', 'para');
  // biten doğranmış malzeme
  for (const id in G.kutu) {
    const b = G.kutu[id];
    if (b.acik && b.def.dogranir && b.stok <= 0) ekle({ t: 'kutu', id }, 30, `${b.def.ad} bitti, doğramak için dokun`, 'dogra');
  }
  // hiçbir siparişe uymayan tabaklar ve fazla kesilmiş ürünler
  const menu = aktifTarifler(G).filter(t => t.tip === 'tabak' || t.tip === 'firin');
  const tabakIhtiyac = at.satirlar.some(L => !at.satirKaynak.get(L.s));
  ts.slots.forEach((p, i) => {
    if (!p || at.tabakSatir.has(i)) return;
    const uyar = menu.some(t => icerikUyumlu(p, t) && (!p.sarili || icerikEsit(p, t)));
    if (!uyar) ekle({ t: 'copla', kaynak: { t: 'slot', id: 'tabak', i } }, bosTabaklar().length ? 20 : 45, 'Bu tabak yanlış oldu, çöpe sürükle', 'cop');
    else if (tabakIhtiyac && !bosTabaklar().length && (p.sarili || tabakTamamTarif(G, p))) ekle({ t: 'copla', kaynak: { t: 'slot', id: 'tabak', i } }, 44, 'Bunu isteyen kalmadı, çöpe sürükle', 'cop');
  });
  if (G.st.kesim) {
    G.st.kesim.slots.forEach((k, i) => {
      if (!k) return;
      const bekleyen = musteriBul(G, s => { const t = TARIF[s.tarif]; return t.tip === 'firin' && icerikEsit(k.icerik, t) && (t.kesim !== 'dilim' || k.kes * 2 <= s.dilim); });
      if (!bekleyen && G.st.kesim.slots.every(x => x) && G.st.firin.slots.some(x => x && x.t >= x.pisme)) ekle({ t: 'copla', kaynak: { t: 'slot', id: 'kesim', i } }, 44, 'Bunu isteyen kalmadı, çöpe sürükle', 'cop');
    });
  }
  A.sort((a, b) => b.p - a.p);
  return A;
}

// Bot ve ipucu için eylemi uygula
function uygula(G, a) {
  if (!a) return false;
  if (a.hedef.t === 'copla') return surukle(G, a.hedef.kaynak, { t: 'cop' });
  return dokun(G, a.hedef);
}

const MOTOR = { gucKullan, yeniOyun, guncelle, dokun, surukle, planla, uygula, atamaHesapla, icerikEsit, icerikUyumlu, eksikler, TABAN_HAMUR, tabakTamamTarif, kesimUyar, bekleyenler };
if (typeof module !== 'undefined' && module.exports) module.exports = MOTOR;
else kok.MOTOR = MOTOR;
})(typeof window !== 'undefined' ? window : globalThis);
