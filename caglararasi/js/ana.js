// Çağlar Arası · Menü ve ekran geçişleri
import * as O from './oyun.js';
import { G, ayar, ayarKaydet, RENKLER, SABIT, HAFIF } from './durum.js';
import { HATA, kodDuzelt } from './ag.js';
import { lobiCiz, lobiBagla, sonucCiz, SAYI_SINIR, sayiKenet } from './lobi.js';
import { modBilgi, takimBilgi } from './modlar/modlar.js';
import { BOT_SINIR } from './durum.js';
import * as K from './kural.js';
import { silahModelleriniYukle } from './modeller.js';
import { karakterleriYukle } from './karakterModel.js';
import { MODEL_KREDILERI } from './krediler.js';
import { kacis } from './arayuz.js';
import { Dokunmatik, dokunAcikMi, tamEkran } from './dokunmatik.js';

const $ = (id) => document.getElementById(id);
const ekranlar = { menu: $('menu'), lobi: $('lobi'), sonuc: $('sonuc') };
const durakla = $('duraklat'), ayarPanel = $('ayarPanel'), durumYazi = $('menuDurum');

// ---------- ekranlar ----------
let sonucZaman = null;
G.ui.ekran = (ad) => {
  for (const [k, el] of Object.entries(ekranlar)) el.hidden = k !== ad;
  durakla.hidden = true;
  if (ad === 'lobi') lobiCiz();
  if (ad === 'sonuc') { sonucCiz(); G.ui.goster(false); clearInterval(sonucZaman); sonucSayac(); sonucZaman = setInterval(sonucSayac, 250); $('btnSonucLobi').hidden = !K.evMi(); }
  else clearInterval(sonucZaman);
  if (ad === 'mac') G.ui.goster(true);
};
function sonucSayac() {
  const M = G.mac; if (!M) return;
  const kalan = Math.max(0, SABIT.SONUC_SURE - ((performance.now() / 1000) - M.bitisYerel));
  $('sonucNot').textContent = `Lobiye dönülüyor: ${Math.ceil(kalan)}`;
}
G.ui.lobiGuncelle = () => { if (G.durum === 'lobi') lobiCiz(); };
G.ui.duraklat = (acik) => {
  if (G.durum !== 'mac') return;
  if (acik) durakMenusu();
  durakla.hidden = !acik;
};
G.ui.cikis = (mesaj) => { durakla.hidden = true; ayarPanel.hidden = true; durum(mesaj, true); };
G.ui.geriSayimFn = (n) => { G.ses?.gerisayim?.(n <= 1); };

// ---------- kimlik ----------
const adGir = $('adGir');
if (!ayar.ad) ayar.ad = 'Oyuncu' + (100 + Math.floor(Math.random() * 900));
adGir.value = ayar.ad;
adGir.addEventListener('input', () => { ayar.ad = adGir.value; ayarKaydet(); });
const renkKutu = $('renkler');
function renkCiz() {
  renkKutu.innerHTML = '';
  for (const r of RENKLER) {
    const b = document.createElement('button');
    b.style.background = r; b.title = 'Renk';
    if (r === ayar.renk) b.className = 'secili';
    b.onclick = () => { ayar.renk = r; ayarKaydet(); renkCiz(); };
    renkKutu.appendChild(b);
  }
}
if (!RENKLER.includes(ayar.renk)) ayar.renk = RENKLER[0];
renkCiz();

const kodGir = $('kodGir');
kodGir.addEventListener('input', () => { const k = kodDuzelt(kodGir.value); if (k !== kodGir.value) kodGir.value = k; });
kodGir.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btnKatil').click(); });
try { const q = new URLSearchParams(location.search).get('oda'); if (q) kodGir.value = kodDuzelt(q); } catch { }
// telefon / tablet: dokunmatik kontroller
const dokun = new Dokunmatik(O.dokunApi, $('hud'));
G.dokun = dokun;
(function dokunDongu() { dokun.guncelle(); requestAnimationFrame(dokunDongu); })();
function mobilYaz() {
  const m = dokunAcikMi();
  $('mobilUyari').hidden = !m;
  $('mobilUyari').textContent = 'Dokunmatik kontroller açık: soldaki joystick ile yürü, ekranın sağını kaydırarak bak. Düğmelerin yerini Ayarlar\'dan değiştirebilirsin.';
  document.body.classList.toggle('mobil', m);
}
mobilYaz();

function durum(yazi, hata = false) { durumYazi.textContent = yazi || ''; durumYazi.classList.toggle('hata', hata); }
function dugmeler(acik) { for (const id of ['btnKur', 'btnKatil', 'btnTek']) $(id).disabled = !acik; }
const iframede = (() => { try { return self !== top; } catch { return true; } })();

$('btnTek').onclick = () => { durum(''); O.tekBaslat(); };
$('btnKur').onclick = async () => {
  if (iframede) { durum(HATA.yok, true); return; }
  dugmeler(false); durum('Oda kuruluyor…');
  try { await O.odaKur(); durum(''); } catch (e) { durum(HATA[e.kod] || HATA.sunucu, true); }
  dugmeler(true);
};
$('btnKatil').onclick = async () => {
  const kod = kodDuzelt(kodGir.value);
  if (kod.length !== 5) { durum('Oda kodu 5 harfli olmalı.', true); kodGir.focus(); return; }
  if (iframede) { durum(HATA.yok, true); return; }
  dugmeler(false); durum('Odaya bağlanılıyor…');
  try { await O.odayaKatil(kod); durum(''); } catch (e) { durum((HATA[e.kod] || HATA.baglanti) + (e.ayrinti ? ' ' + e.ayrinti : ''), true); }
  dugmeler(true);
};

// ---------- duraklatma menüsü ----------
function durakMenusu() {
  $('durBaslik').textContent = G.rol === 'tek' ? 'DURAKLADI' : 'MENÜ';
  const kod = G.ag?.acik ? G.ag.kod : '';
  $('odaBilgi').hidden = !kod;
  $('odaKod').textContent = kod;
  $('btnLobiyeDon').hidden = !K.evMi();
  oyunIciCiz();
}
// ESC menüsünde oyun içi ayarlar: silah, takım; kurucu için bot ekle/çıkar, süre ve skor sınırı
function oyunIciCiz() {
  const kap = $('durOyun');
  if (G.durum !== 'mac' || !G.ben) { kap.innerHTML = ''; return; }
  const b = G.ben, kurucu = K.evMi(), mb = modBilgi(), oda = G.oda;
  const takim = K.takimSecimli();
  let h = `<div class="ikiDugme"><button id="durSilah" class="kucuk" ${O.silahSecilebilir() ? '' : 'disabled'}><kbd>B</kbd> Silah değiştir</button>
    <button id="durTakim" class="kucuk" ${takim ? '' : 'disabled'}><kbd>M</kbd> Takım değiştir</button></div>`;
  if (takim && b.takim) h += `<p class="durNot">Takımın: <b style="color:${takimBilgi(b.takim).renk}">${kacis(takimBilgi(b.takim).ad)}</b></p>`;
  if (kurucu) {
    h += `<h3>${G.rol === 'tek' ? 'MAÇ AYARLARI' : 'ODA AYARLARI · KURUCU'}</h3>`;
    const sayac = (id, ad, n, enCok) => `<div class="satir durSatir"><span>${ad}</span><div class="sayac"><button data-b="${id}" data-d="-1" ${n > 0 ? '' : 'disabled'} aria-label="${ad} azalt">−</button><b>${n}</b><button data-b="${id}" data-d="1" ${n < enCok ? '' : 'disabled'} aria-label="${ad} artır">+</button></div></div>`;
    if (takim) {
      const bot = (t) => [...G.kisiler.values()].filter(k => k.bot && k.takim === t).length;
      h += sayac('k', `${kacis(takimBilgi('k').ad)} takım botu`, bot('k'), BOT_SINIR.takim);
      h += sayac('m', `${kacis(takimBilgi('m').ad)} takım botu`, bot('m'), BOT_SINIR.takim);
    } else h += sayac('s', 'Bot sayısı', [...G.kisiler.values()].filter(k => k.bot).length, BOT_SINIR.serbest);
    const sayi = (alan, ad) => { const [en, ek, adim, birim] = SAYI_SINIR[alan]; return `<div class="satir durSatir"><span>${ad}</span><label class="sayiGir"><input type="number" data-alan="${alan}" min="${en}" max="${ek}" step="${adim}" value="${oda[alan]}"><small>${birim}</small></label></div>`; };
    if (mb.kurallar.includes('sinir')) h += sayi('sinir', 'Skor sınırı');
    if (mb.kurallar.includes('sure')) h += sayi('sure', 'Maç süresi');
    if (mb.kurallar.includes('salginSure')) h += sayi('salginSure', 'Maç süresi');
  }
  kap.innerHTML = h;
  $('durSilah').onclick = () => { durakla.hidden = true; O.kilitle(true); setTimeout(() => O.silahMenusu(true), 60); };
  $('durTakim').onclick = () => { O.oyundaTakim(); setTimeout(oyunIciCiz, 400); };
  kap.querySelectorAll('.sayac button').forEach(bt => bt.onclick = () => {
    const d = +bt.dataset.d, id = bt.dataset.b;
    if (id === 's') O.odaAyarla({ bot: Math.max(0, Math.min(BOT_SINIR.serbest, (G.oda.bot | 0) + d)) });
    else O.takimBotDegis(id, d);
    G.ses?.tik?.();
    setTimeout(oyunIciCiz, 50);
  });
  kap.querySelectorAll('input[data-alan]').forEach(inp => {
    const alan = inp.dataset.alan, [en, ek, adim] = SAYI_SINIR[alan];
    const uygula = () => { const v = sayiKenet(inp.value, en, ek, adim); if (v == null) { inp.value = G.oda[alan]; return; } inp.value = v; if (v !== G.oda[alan]) { O.odaAyarla({ [alan]: v }); O.ipucu?.('Ayar maça uygulandı'); } };
    inp.addEventListener('change', uygula);
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { uygula(); inp.blur(); } });
  });
}
$('btnDevam').onclick = () => { durakla.hidden = true; O.kilitle(true); };
$('btnLobiyeDon').onclick = () => { durakla.hidden = true; K.lobiyeDon(); };
$('btnSonucLobi').onclick = () => { if (K.evMi() && G.durum === 'sonuc') K.lobiyeDon(); };
$('btnCik').onclick = () => { O.oyundanCik(); durum(''); };
const kopyala = async (b, yazi, eski) => { try { await navigator.clipboard.writeText(yazi); b.textContent = 'Kopyalandı ✓'; } catch { b.textContent = yazi; } setTimeout(() => { b.textContent = eski; }, 1800); };
$('btnKopyala').onclick = () => kopyala($('btnKopyala'), G.ag?.kod || '', 'Kodu kopyala');
$('btnLink').onclick = () => kopyala($('btnLink'), location.origin + location.pathname + '?oda=' + (G.ag?.kod || ''), 'Davet linki');
$('btnTam').onclick = () => tamEkran();
for (const id of ['btnTamMenu', 'btnTamLobi']) { const b = $(id); if (b) b.onclick = () => tamEkran(); }
const tamYaz = () => { for (const id of ['btnTamMenu', 'btnTamLobi', 'btnTam']) { const b = $(id); if (b) b.classList.toggle('acik', !!document.fullscreenElement); } $('btnTam').textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran'; };
document.addEventListener('fullscreenchange', tamYaz);

// ---------- ayarlar ----------
const kaydirici = [
  ['ayHas', 'hasDeger', 'has', (v) => v.toFixed(2)], ['ayAds', 'adsDeger', 'adsHas', (v) => v.toFixed(2)],
  ['ayFov', 'fovDeger', 'fov', (v) => v + '°'], ['aySes', 'sesDeger', 'ses', (v) => Math.round(v * 100) + '%'],
];
for (const [id, etiket, anahtar, bicim] of kaydirici) {
  const el = $(id);
  el.value = ayar[anahtar]; $(etiket).textContent = bicim(+ayar[anahtar]);
  el.addEventListener('input', () => { ayar[anahtar] = +el.value; $(etiket).textContent = bicim(+el.value); ayarKaydet(); O.ayarUygula(); });
}
$('ayKan').checked = ayar.kan; $('ayKan').onchange = () => { ayar.kan = $('ayKan').checked; ayarKaydet(); O.ayarUygula(); };
$('ayTers').checked = ayar.ters; $('ayTers').onchange = () => { ayar.ters = $('ayTers').checked; ayarKaydet(); };
// dokunmatik ayarları (telefon algılanınca görünür; istenirse elle açılır)
function dokunAyarCiz() {
  const m = dokunAcikMi();
  $('dokunAyar').hidden = false;
  for (const e of document.querySelectorAll('#dokunAyar .dkSadece')) e.hidden = !m;
  const sec = $('secDokun'); sec.innerHTML = '';
  for (const [v, ad] of [['oto', 'Otomatik'], ['acik', 'Açık'], ['kapali', 'Kapalı']]) {
    const b = document.createElement('button'); b.textContent = ad; if ((ayar.dokun || 'oto') === v) b.className = 'secili';
    b.onclick = () => { ayar.dokun = v; ayarKaydet(); dokunAyarCiz(); mobilYaz(); };
    sec.appendChild(b);
  }
  $('dkHasDeger').textContent = (ayar.dokunHas || 1).toFixed(2);
}
$('ayDokunHas').value = ayar.dokunHas || 1;
$('ayDokunHas').addEventListener('input', () => { ayar.dokunHas = +$('ayDokunHas').value; $('dkHasDeger').textContent = ayar.dokunHas.toFixed(2); ayarKaydet(); });
$('btnDokunDuzen').onclick = () => { $('ayarPanel').hidden = true; dokun.duzenle(() => { $('ayarPanel').hidden = false; }); };
dokunAyarCiz();
function nisanRenkCiz() {
  const k = $('nisanRenk'); k.innerHTML = '';
  for (const r of ['#ffffff', '#7dff6a', '#ffe14a', '#ff5ad1', '#5ae6ff']) {
    const b = document.createElement('button'); b.style.background = r; if (r === ayar.nisanRenk) b.className = 'secili';
    b.onclick = () => { ayar.nisanRenk = r; ayarKaydet(); O.ayarUygula(); nisanRenkCiz(); };
    k.appendChild(b);
  }
}
nisanRenkCiz();
function kaliteCiz() {
  const k = $('secKalite'); k.innerHTML = '';
  for (const [d, y] of [['cokdusuk', 'Çok düşük'], ['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']]) {
    const b = document.createElement('button'); b.textContent = y; if (d === ayar.kalite) b.className = 'secili';
    b.onclick = () => { ayar.kalite = d; ayarKaydet(); O.kaliteUygula(); kaliteCiz(); };
    k.appendChild(b);
  }
  const not = $('kaliteNot');
  if (not) not.textContent = ayar.kalite === 'cokdusuk' ? 'Zayıf bilgisayarlar için: çözünürlük kare hızına göre kendiliğinden ayarlanır. Kenar yumuşatma ayarı sayfa yenilenince değişir.' : '';
}
G.kaliteCiz = kaliteCiz;
kaliteCiz();
for (const id of ['btnAyar', 'btnAyar2', 'btnLobiAyar']) $(id).onclick = () => { ayarPanel.hidden = false; };
$('btnAyarKapat').onclick = () => { ayarPanel.hidden = true; };
$('btnKredi').onclick = () => {
  $('krediListe').innerHTML = MODEL_KREDILERI.map(k => `<div class="krediSatir"><b>${kacis(k.oyunda)}</b><a href="${kacis(k.kaynak)}" target="_blank" rel="noopener">${kacis(k.eser)}</a><span>${kacis(k.yazar)}</span><span class="lis${k.lisans.startsWith('CC') ? ' cc' : ''}">${kacis(k.lisans)}</span></div>`).join('');
  $('krediPanel').hidden = false;
};
$('btnKrediKapat').onclick = () => { $('krediPanel').hidden = true; };
O.ayarUygula();

lobiBagla();
window.CA = O.icerik;
// hafif sürüm: model dosyası indirilmez, silahlar ve karakter kodla çizilir; grafik ayarı sabit
if (HAFIF) {
  document.body.classList.add('hafif');
  $('secKalite').closest('.satir').hidden = true;
  $('kaliteNot').textContent = 'Hafif sürüm: grafik en düşükte sabit, çözünürlük kare hızına göre kendiliğinden ayarlanır.';
  $('btnKredi').hidden = true;
}
// hazır modeller: yüklenmezse kodla kurulan modellerle devam
if (!HAFIF) {
  const dolu = $('yukDolu'), yazi = $('yukYazi');
  let sa = 0, ka = 0;
  const yaz = () => { const t = sa + ka, n = 24; dolu.style.width = Math.round(t / n * 100) + '%'; yazi.textContent = sa < 18 ? `Silahlar hazırlanıyor · ${sa}/18` : `Karakterler hazırlanıyor · ${ka}/6`; };
  await Promise.race([
    Promise.all([silahModelleriniYukle((a) => { sa = a; yaz(); }), karakterleriYukle((a) => { ka = a; yaz(); })]),
    new Promise(r => setTimeout(r, 60000)),
  ]);
}
if (!HAFIF) O.vitrinKur();
G.ui.ekran('menu');
$('yukleniyor').hidden = true;
