// Çağlar Arası · Menü ve ekran geçişleri
import * as O from './oyun.js';
import { G, ayar, ayarKaydet, RENKLER, SABIT } from './durum.js';
import { HATA, kodDuzelt } from './ag.js';
import { lobiCiz, lobiBagla, sonucCiz } from './lobi.js';
import * as K from './kural.js';
import { silahModelleriniYukle } from './modeller.js';
import { karakterleriYukle } from './karakterModel.js';
import { MODEL_KREDILERI } from './krediler.js';
import { kacis } from './arayuz.js';

const $ = (id) => document.getElementById(id);
const ekranlar = { menu: $('menu'), lobi: $('lobi'), sonuc: $('sonuc') };
const durakla = $('duraklat'), ayarPanel = $('ayarPanel'), durumYazi = $('menuDurum');

// ---------- ekranlar ----------
let sonucZaman = null;
G.ui.ekran = (ad) => {
  for (const [k, el] of Object.entries(ekranlar)) el.hidden = k !== ad;
  durakla.hidden = true;
  if (ad === 'lobi') lobiCiz();
  if (ad === 'sonuc') { sonucCiz(); G.ui.goster(false); clearInterval(sonucZaman); sonucZaman = setInterval(sonucSayac, 250); $('btnSonucLobi').hidden = !K.evMi(); }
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
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) $('mobilUyari').hidden = false;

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
  try { await O.odayaKatil(kod); durum(''); } catch (e) { durum(HATA[e.kod] || HATA.baglanti, true); }
  dugmeler(true);
};

// ---------- duraklatma menüsü ----------
function durakMenusu() {
  $('durBaslik').textContent = G.rol === 'tek' ? 'DURAKLADI' : 'MENÜ';
  const kod = G.ag?.acik ? G.ag.kod : '';
  $('odaBilgi').hidden = !kod;
  $('odaKod').textContent = kod;
  $('btnLobiyeDon').hidden = !K.evMi();
}
$('btnDevam').onclick = () => { durakla.hidden = true; O.kilitle(true); };
$('btnLobiyeDon').onclick = () => { durakla.hidden = true; K.lobiyeDon(); };
$('btnSonucLobi').onclick = () => { if (K.evMi() && G.durum === 'sonuc') K.lobiyeDon(); };
$('btnCik').onclick = () => { O.oyundanCik(); durum(''); };
const kopyala = async (b, yazi, eski) => { try { await navigator.clipboard.writeText(yazi); b.textContent = 'Kopyalandı ✓'; } catch { b.textContent = yazi; } setTimeout(() => { b.textContent = eski; }, 1800); };
$('btnKopyala').onclick = () => kopyala($('btnKopyala'), G.ag?.kod || '', 'Kodu kopyala');
$('btnLink').onclick = () => kopyala($('btnLink'), location.origin + location.pathname + '?oda=' + (G.ag?.kod || ''), 'Davet linki');
$('btnTam').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => { }); };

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
  for (const [d, y] of [['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']]) {
    const b = document.createElement('button'); b.textContent = y; if (d === ayar.kalite) b.className = 'secili';
    b.onclick = () => { ayar.kalite = d; ayarKaydet(); O.kaliteUygula(); kaliteCiz(); };
    k.appendChild(b);
  }
}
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
// hazır modeller: yüklenmezse kodla kurulan modellerle devam
{
  const dolu = $('yukDolu'), yazi = $('yukYazi');
  let sa = 0, ka = 0;
  const yaz = () => { const t = sa + ka, n = 24; dolu.style.width = Math.round(t / n * 100) + '%'; yazi.textContent = sa < 18 ? `Silahlar hazırlanıyor · ${sa}/18` : `Karakterler hazırlanıyor · ${ka}/6`; };
  await Promise.race([
    Promise.all([silahModelleriniYukle((a) => { sa = a; yaz(); }), karakterleriYukle((a) => { ka = a; yaz(); })]),
    new Promise(r => setTimeout(r, 60000)),
  ]);
}
O.vitrinKur();
G.ui.ekran('menu');
$('yukleniyor').hidden = true;
