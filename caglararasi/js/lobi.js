// Çağlar Arası · Lobi, oda ayarları, silah kartları, maç sonu ekranı
import * as O from './oyun.js';
import { G, ayar, TAKIM, ZORLUK, BOT_SINIR } from './durum.js';
import { SILAH, SILAHLAR, DONEMLER, PAKETLER, paketAyari } from './silahlar.js';
import { simge } from './silahModel.js';
import { KARAKTERLER, KARAKTER, portre } from './karakterModel.js';
import { kacis } from './arayuz.js';
import { evMi, takimli } from './kural.js';

const $ = (id) => document.getElementById(id);
const PUAN_AD = ['Hasar', 'Menzil', 'Atış hızı', 'Hareket'];

// ---------- silah kartları ----------
export function kartHTML(s, secili, kucuk = false) {
  const d = DONEMLER.find(x => x.id === s.donem);
  const bar = s.puan ? s.puan.map((v, i) => `<div class="bar"><span>${PUAN_AD[i]}</span><i><b style="width:${v * 20}%"></b></i></div>`).join('') : '';
  return `<button class="kart${secili ? ' secili' : ''}${kucuk ? ' kucuk' : ''}" data-id="${s.id}">
    <img src="${simge(s.id)}" alt="">
    <div class="kartAd">${kacis(s.ad)}</div>
    <div class="kartEt"><span style="background:${d?.renk || '#888'}">${d?.kisa || 'HEPSİ'}</span>${kacis(s.etiket)}</div>
    ${kucuk ? '' : `<p>${kacis(s.aciklama)}</p>`}
    <div class="barlar">${bar}</div>
  </button>`;
}

export function donanimKartlari(kap, kucuk = false) {
  const acik = new Set(O.acikSilahListesi());
  const anaL = SILAHLAR.filter(s => s.sinif === 'ana' && acik.has(s.id));
  const yakinL = SILAHLAR.filter(s => s.sinif === 'yakin' && acik.has(s.id));
  let { ana, yakin } = ayar.donanim;
  if (!anaL.some(s => s.id === ana)) ana = anaL[0]?.id || null;
  if (!yakinL.some(s => s.id === yakin)) yakin = yakinL[0]?.id || null;
  if (ana !== ayar.donanim.ana || yakin !== ayar.donanim.yakin) O.donanimSec(ana, yakin);
  kap.innerHTML = `
    <div class="kartBaslik">ANA SİLAH <small>1</small></div>
    <div class="kartlar">${anaL.length ? anaL.map(s => kartHTML(s, s.id === ana, kucuk)).join('') : '<p class="bos">Bu odada ateşli silah yok, yalnızca yakın dövüş.</p>'}</div>
    <div class="kartBaslik">YAKIN DÖVÜŞ <small>2</small> <span>Yumruk her zaman elinde (3)</span></div>
    <div class="kartlar">${yakinL.length ? yakinL.map(s => kartHTML(s, s.id === yakin, kucuk)).join('') : '<p class="bos">Yakın dövüş silahı kapalı; yumruğun var.</p>'}</div>`;
  kap.querySelectorAll('.kart').forEach(b => b.onclick = () => {
    const s = SILAH[b.dataset.id];
    const d = { ...ayar.donanim };
    if (s.sinif === 'ana') d.ana = s.id; else d.yakin = s.id;
    O.donanimSec(d.ana, d.yakin);
    donanimKartlari(kap, kucuk);
    G.ses?.tik?.();
  });
}

// ---------- karakter seçimi ----------
export function karakterCiz(kap) {
  const secili = G.ben?.kr || ayar.karakter;
  kap.innerHTML = KARAKTERLER.map(k => `<button class="krKart${k.id === secili ? ' secili' : ''}" data-id="${k.id}" title="${kacis(k.ad)}">
    ${portre(k.id) ? `<img src="${portre(k.id)}" alt="">` : '<i></i>'}<span>${kacis(k.ad)}</span></button>`).join('');
  kap.querySelectorAll('.krKart').forEach(b => b.onclick = () => { O.karakterSec(b.dataset.id); G.ses?.tik?.(); });
}

// ---------- lobi ----------
function secim(kap, secenekler, secili, f, kapali = false) {
  kap.innerHTML = '';
  for (const [deger, yazi] of secenekler) {
    const b = document.createElement('button');
    b.textContent = yazi; b.disabled = kapali;
    if (deger === secili) b.className = 'secili';
    b.onclick = () => f(deger);
    kap.appendChild(b);
  }
}

export function lobiCiz() {
  if (G.durum !== 'lobi' || !G.oda) return;
  const oda = G.oda, kurucu = evMi();
  // başlık
  const kod = G.ag?.acik ? G.ag.kod : '';
  $('lobiBaslik').textContent = G.rol === 'tek' ? 'TEK BAŞINA' : kurucu ? 'ODAN HAZIR' : 'ODADASIN';
  $('lobiKod').hidden = !kod;
  $('lobiKodYazi').textContent = kod;
  // oyuncular
  const liste = [...G.kisiler.values()].sort((a, b) => (a.bot - b.bot) || a.no - b.no);
  const ol = $('lobiOyuncular');
  const takim = takimli();
  const satir = (k) => {
    const pr = portre(k.kr);
    const degis = takim && (kurucu || k.ben) ? `<button class="takimDegis" data-no="${k.no}" title="Diğer takıma geçir" aria-label="Diğer takıma geçir">⇄</button>` : '';
    return `<div class="oyuncu${k.ben ? ' ben' : ''}">${pr ? `<span class="avatar" style="--r:${kacis(takim && k.takim ? TAKIM[k.takim].renk : k.renk)}"><img src="${pr}" alt=""></span>` : `<span class="nokta" style="background:${kacis(k.renk)}"></span>`}<b>${kacis(k.ad)}</b>${k.bot ? '<span class="bot">BOT</span>' : ''}<span class="hazirMi ${k.hazir ? 'evet' : ''}">${k.bot ? '' : k.hazir ? 'HAZIR' : 'bekliyor'}</span>${degis}</div>`;
  };
  if (takim) {
    ol.className = 'takimli';
    ol.innerHTML = ['k', 'm'].map(t => {
      const uyeler = liste.filter(k => k.takim === t);
      const botSay = uyeler.filter(k => k.bot).length;
      return `<div class="takimSutun t${t}">
        <div class="tsBaslik"><b>${TAKIM[t].ad.toLocaleUpperCase('tr')} TAKIM</b><span>${uyeler.length} kişi</span></div>
        <div class="tsListe">${uyeler.map(satir).join('') || '<p class="bos">Boş</p>'}</div>
        <div class="tsBot"><span>Bot <b>${botSay}</b></span><button data-t="${t}" data-d="-1" ${kurucu && botSay > 0 ? '' : 'disabled'} aria-label="${TAKIM[t].ad} takımdan bot çıkar">−</button><button data-t="${t}" data-d="1" ${kurucu && botSay < BOT_SINIR.takim ? '' : 'disabled'} aria-label="${TAKIM[t].ad} takıma bot ekle">+</button></div>
      </div>`;
    }).join('');
    ol.querySelectorAll('.tsBot button').forEach(b => b.onclick = () => { O.takimBotDegis(b.dataset.t, +b.dataset.d); G.ses?.tik?.(); });
  } else {
    ol.className = '';
    ol.innerHTML = liste.map(satir).join('');
  }
  ol.querySelectorAll('.takimDegis').forEach(b => b.onclick = () => {
    const k = G.kisiler.get(+b.dataset.no); if (!k) return;
    const yeni = k.takim === 'k' ? 'm' : 'k';
    if (k.ben && !kurucu) O.takimDegistir(yeni); else O.oyuncuTakimAyarla(k.no, yeni);
    G.ses?.tik?.();
  });
  $('satirBot').hidden = takim;
  secim($('secBot'), Array.from({ length: BOT_SINIR.serbest + 1 }, (_, i) => [i, String(i)]), oda.bot, (n) => O.odaAyarla({ bot: n }), !kurucu);
  secim($('secZorluk'), Object.entries(ZORLUK).map(([k, v]) => [k, v.ad]), oda.zorluk, (z) => O.odaAyarla({ zorluk: z }), !kurucu);
  // mod, harita
  secim($('secMod'), [['tek', 'Serbest'], ['takim', 'Takımlı']], oda.mod, (m) => { if (m !== oda.mod) O.odaAyarla({ mod: m, sinir: m === 'takim' ? 30 : 20 }); }, !kurucu);
  $('modNot').textContent = takim ? 'Kırmızı ve Mavi takım. Botları istediğin takıma ekle; ⇄ ile oyuncuyu öbür takıma geçir.' : 'Herkes herkese karşı. Skor sınırına ilk ulaşan kazanır.';
  const hk = $('secHarita');
  const haritalar = [['rastgele', 'Rastgele', 'Her maçta başka harita', '#6b7a8c'], ...Object.values(O.HARITALAR).map(h => [h.id, h.ad, h.ozet, h.renk])];
  hk.innerHTML = haritalar.map(([id, ad, ozet, renk]) => `<button class="haritaKart${oda.harita === id ? ' secili' : ''}${id === 'rastgele' ? ' rastgele' : ''}" data-id="${id}" ${kurucu ? '' : 'disabled'} style="--r:${renk}${id !== 'rastgele' ? `;--g:url('onizleme/${id}.jpg')` : ''}"><b>${kacis(ad)}</b><small>${kacis(ozet)}</small></button>`).join('');
  hk.querySelectorAll('button').forEach(b => b.onclick = () => O.odaAyarla({ harita: b.dataset.id }));
  // paketler ve dönemler
  secim($('secPaket'), PAKETLER.map(p => [p.id, p.ad]), oda.paket, (id) => { const a = paketAyari(id); O.odaAyarla({ ...a, paket: id }); }, !kurucu);
  const dk = $('secDonem');
  dk.innerHTML = DONEMLER.map(d => `<button class="donem${oda.donemler.includes(d.id) ? ' secili' : ''}" data-id="${d.id}" ${kurucu ? '' : 'disabled'} style="--r:${d.renk}">${kacis(d.ad)}</button>`).join('');
  dk.querySelectorAll('button').forEach(b => b.onclick = () => {
    const s = new Set(G.oda.donemler);
    if (s.has(b.dataset.id)) { if (s.size > 1) s.delete(b.dataset.id); } else s.add(b.dataset.id);
    O.odaAyarla({ donemler: [...s], paket: null });
  });
  // tek tek silahlar
  const acik = new Set(O.acikSilahListesi());
  const sk = $('secSilahlar');
  const gorunen = SILAHLAR.filter(s => s.id !== 'yumruk' && (oda.donemler.includes(s.donem) || (s.otoAc || []).some(x => oda.donemler.includes(x))));
  sk.innerHTML = gorunen.map(s => `<button class="silahTik${acik.has(s.id) ? ' secili' : ''}" data-id="${s.id}" ${kurucu ? '' : 'disabled'} title="${kacis(s.aciklama)}"><img src="${simge(s.id, 'beyaz')}" alt=""><span>${kacis(s.ad)}</span></button>`).join('');
  sk.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = new Set(G.oda.kapali);
    if (k.has(b.dataset.id)) k.delete(b.dataset.id); else k.add(b.dataset.id);
    O.odaAyarla({ kapali: [...k], paket: null });
  });
  // kurallar
  const sinirlar = takimli() ? [[20, '20'], [30, '30'], [40, '40']] : [[10, '10'], [20, '20'], [30, '30']];
  secim($('secSinir'), sinirlar, oda.sinir, (n) => O.odaAyarla({ sinir: n }), !kurucu);
  secim($('secSure'), [[5, '5 dk'], [10, '10 dk'], [15, '15 dk']], oda.sure, (n) => O.odaAyarla({ sure: n }), !kurucu);
  $('satirDost').hidden = !takimli();
  secim($('secDost'), [[false, 'Kapalı'], [true, 'Açık']], oda.dostAtesi, (v) => O.odaAyarla({ dostAtesi: v }), !kurucu);
  // donanım
  karakterCiz($('lobiKarakter'));
  donanimKartlari($('lobiDonanim'));
  // alt düğmeler
  const ben = G.ben;
  const insanlar = liste.filter(k => !k.bot);
  const hazirSay = insanlar.filter(k => k.hazir).length;
  $('btnBasla').hidden = !kurucu;
  $('btnHazir').hidden = kurucu;
  $('btnHazir').textContent = ben?.hazir ? 'HAZIRIM ✓' : 'HAZIR';
  $('btnHazir').classList.toggle('secili', !!ben?.hazir);
  $('lobiNot').textContent = kurucu
    ? (G.rol === 'tek' ? 'Ayarları seç, silahını seç ve başlat.' : insanlar.length < 2 ? 'Arkadaşın kodu yazıp katılınca listede görünecek. İstersen botlarla da başlayabilirsin.' : `${hazirSay}/${insanlar.length} oyuncu hazır.`)
    : 'Kurucu maçı başlatınca oyun açılacak. Bu arada silahını seç.';
}

export function sonucCiz() {
  const M = G.mac; if (!M) return;
  const takim = takimli();
  let baslik = '';
  if (takim) baslik = M.kazanan === 'berabere' ? 'BERABERE' : `${TAKIM[M.kazanan]?.ad.toLocaleUpperCase('tr')} TAKIM KAZANDI`;
  else { const k = G.kisiler.get(M.kazanan); baslik = k ? (k.ben ? 'KAZANDIN!' : `${k.ad.toLocaleUpperCase('tr')} KAZANDI`) : 'MAÇ BİTTİ'; }
  if (takim && G.ben?.takim === M.kazanan) baslik += ' · SİZ!';
  $('sonucBaslik').textContent = baslik;
  $('sonucTakim').hidden = !takim;
  if (takim) $('sonucTakim').innerHTML = `<b class="k">${M.takimLes.k}</b><span>–</span><b class="m">${M.takimLes.m}</b>`;
  const liste = [...G.kisiler.values()].sort((a, b) => (takim ? (a.takim || '').localeCompare(b.takim || '') : 0) || b.les - a.les || a.olum - b.olum);
  const enCok = new Map((M.odul?.sl || []).map(([no, sl, n]) => [no, [sl, n]]));
  $('sonucTablo').innerHTML = `<table class="skor"><tr><th>#</th><th>OYUNCU</th><th class="n">LEŞ</th><th class="n">ÖLÜM</th><th>EN ÇOK KULLANDIĞI</th></tr>` +
    liste.map((k, i) => { const e = enCok.get(k.no); const s = e && e[0] >= 0 ? SILAHLAR[e[0]] : null; const renk = takim && k.takim ? TAKIM[k.takim].renk : k.renk; return `<tr class="${k.ben ? 'ben' : ''}"><td>${i + 1}</td><td><span class="nokta" style="background:${kacis(renk)}"></span>${kacis(k.ad)}${k.bot ? '<span class="bot">BOT</span>' : ''}</td><td class="n">${k.les}</td><td class="n">${k.olum}</td><td>${s ? `<img class="tabloSilah" src="${simge(s.id, 'beyaz')}" alt=""> ${kacis(s.ad)}` : '—'}</td></tr>`; }).join('') + '</table>';
  const od = M.odul?.od || [];
  $('sonucOdul').innerHTML = od.map(([ad, ack, no, deger]) => { const k = G.kisiler.get(no); return k ? `<div class="odul"><small>${kacis(ad)}</small><b>${kacis(k.ad)}</b><span>${deger} ${kacis(ack)}</span></div>` : ''; }).join('');
}

export function lobiBagla() {
  $('btnBasla').onclick = () => O.macBaslatKurucuya();
  $('btnHazir').onclick = () => O.hazirDegistir();
  $('btnLobiCik').onclick = () => O.oyundanCik();
  const kopyala = async (b, yazi, eski) => {
    try { await navigator.clipboard.writeText(yazi); b.textContent = 'Kopyalandı ✓'; } catch { b.textContent = yazi; }
    setTimeout(() => { b.textContent = eski; }, 1800);
  };
  $('btnLobiKod').onclick = () => kopyala($('btnLobiKod'), G.ag?.kod || '', 'Kodu kopyala');
  $('btnLobiLink').onclick = () => kopyala($('btnLobiLink'), location.origin + location.pathname + '?oda=' + (G.ag?.kod || ''), 'Davet linki');
  G.ui.donanimDoldur = (kap) => donanimKartlari(kap, true);
}
