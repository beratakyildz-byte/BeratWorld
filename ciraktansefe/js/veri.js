/* Lezzet Dünyası — oyun verisi: malzemeler, tarifler, restoranlar, yerleşim, geliştirmeler, bölüm üretimi */
(function (kok) {
'use strict';

// ---------------------------------------------------------------- malzemeler
// ad: ekranda görünen isim, kisa: ipucu metinlerinde kullanılan isim
const MALZEME = {
  // burger
  ekmek: { ad: 'Hamburger ekmeği', kisa: 'ekmek', bel: 'ekmeği' },
  kofte: { ad: 'Köfte', kisa: 'köfte', bel: 'köfteyi' },
  peynir: { ad: 'Peynir', kisa: 'peynir' },
  domates: { ad: 'Domates', kisa: 'domates' },
  marul: { ad: 'Marul', kisa: 'marul' },
  ketcap: { ad: 'Ketçap', kisa: 'ketçap' },
  patatesCig: { ad: 'Patates', kisa: 'patates', bel: 'patatesi' },
  soganCig: { ad: 'Soğan halkası', kisa: 'soğan halkası', bel: 'soğan halkalarını' },
  patates: { ad: 'Patates kızartması', kisa: 'patates', bel: 'patatesi' },
  halka: { ad: 'Soğan halkası', kisa: 'soğan halkası', bel: 'soğan halkasını' },
  kola: { ad: 'Kola', kisa: 'kola', bel: 'kolayı' },
  dondurma: { ad: 'Dondurma', kisa: 'dondurma', bel: 'dondurmayı' },
  // döner
  lavas: { ad: 'Lavaş', kisa: 'lavaş', bel: 'lavaşı' },
  yarimEkmek: { ad: 'Yarım ekmek', kisa: 'ekmek', bel: 'ekmeği' },
  et: { ad: 'Döner eti', kisa: 'döner eti', bel: 'eti' },
  sogan: { ad: 'Soğan', kisa: 'soğan' },
  tursu: { ad: 'Turşu', kisa: 'turşu' },
  tostKasar: { ad: 'Kaşarlı tost', kisa: 'kaşarlı tost', bel: 'kaşarlı tostu' },
  tostKarisik: { ad: 'Karışık tost', kisa: 'karışık tost', bel: 'karışık tostu' },
  ayran: { ad: 'Ayran', kisa: 'ayran', bel: 'ayranı' },
  cay: { ad: 'Çay', kisa: 'çay', bel: 'çayı' },
  sicakCikolata: { ad: 'Sıcak çikolata', kisa: 'sıcak çikolata', bel: 'sıcak çikolatayı' },
  // pide & pizza
  pideHamur: { ad: 'Pide hamuru', kisa: 'pide hamuru', bel: 'pide hamurunu' },
  pizzaHamur: { ad: 'Pizza hamuru', kisa: 'pizza hamuru', bel: 'pizza hamurunu' },
  lahmacunHamur: { ad: 'Lahmacun hamuru', kisa: 'lahmacun hamuru', bel: 'lahmacun hamurunu' },
  sos: { ad: 'Domates sosu', kisa: 'domates sosu' },
  kasar: { ad: 'Kaşar', kisa: 'kaşar' },
  sucuk: { ad: 'Sucuk', kisa: 'sucuk' },
  kiyma: { ad: 'Kıyma', kisa: 'kıyma' },
  yumurta: { ad: 'Yumurta', kisa: 'yumurta' },
  mantar: { ad: 'Mantar', kisa: 'mantar' },
  biber: { ad: 'Biber', kisa: 'biber' },
  zeytin: { ad: 'Zeytin', kisa: 'zeytin' },
  harc: { ad: 'Lahmacun harcı', kisa: 'lahmacun harcı' },
};

// Tarif tipleri:
//  tabak   : tezgâhta tabakta kurulur, tabağa dokununca servis edilir (sarma: dürüm için önce sarılır)
//  firin   : tezgâhta kurulur, fırında pişer, kesim tezgâhında dilimlenip servis edilir
//  tutucu  : pişiricide pişer, sıcak tezgâha alınır, oradan servis edilir
//  makine  : makinede dolar, oradan servis edilir
//  dogrudan: dolaptan doğrudan müşteriye verilir
//  pisirici: pişiricide pişer, doğrudan müşteriye verilir
const TARIF = {
  // ---- burger
  hamburger: { ad: 'Hamburger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 1 }, fiyat: 6, bilgi: 'Hamburger köftesi ızgarada her yüzü 3–4 dakika pişer.' },
  peynirli: { ad: 'Peynirli Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 1, peynir: 1 }, fiyat: 8, bilgi: 'Peynir, sıcak köftenin üstüne konunca kendiliğinden erir.' },
  domatesli: { ad: 'Domatesli Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 1, peynir: 1, domates: 1 }, fiyat: 10, bilgi: 'Domates ince dilimlenirse burgerin suyu dağılmaz.' },
  klasik: { ad: 'Klasik Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 1, domates: 1, marul: 1 }, fiyat: 10, bilgi: 'Marul burgere çıtırlık katar; en sona konursa ezilmez.' },
  super: { ad: 'Süper Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 1, peynir: 1, domates: 1, marul: 1, ketcap: 1 }, fiyat: 14, bilgi: 'Ketçap domatesten yapılır; ilk tarifleri 200 yıl öncesine dayanır.' },
  duble: { ad: 'Duble Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 2, peynir: 1 }, fiyat: 13, bilgi: 'İki köfte demek iki kat sabır demek: ızgaraya ikisini birden koy.' },
  dev: { ad: 'Dev Burger', tip: 'tabak', taban: 'ekmek', parca: { kofte: 2, peynir: 1, domates: 1, marul: 1, ketcap: 1 }, fiyat: 19, bilgi: 'Dünyanın en büyük burgeri 1 tondan ağırmış!' },
  patates: { ad: 'Patates Kızartması', tip: 'tutucu', urun: 'patates', fiyat: 4, bilgi: 'Patates iki kez kızartılırsa daha çıtır olur.' },
  halka: { ad: 'Soğan Halkası', tip: 'tutucu', urun: 'halka', fiyat: 5, bilgi: 'Soğan halkası, dilimlenmiş soğanın hamura bulanıp kızartılmasıdır.' },
  kola: { ad: 'Kola', tip: 'makine', urun: 'kola', fiyat: 3, bilgi: 'Bardağı buzla doldurmak içeceği daha uzun süre soğuk tutar.' },
  dondurma: { ad: 'Dondurma', tip: 'makine', urun: 'dondurma', fiyat: 4, bilgi: 'Yumuşak dondurma makinesi dondurmayı karıştırarak köpük gibi yapar.' },
  // ---- döner
  durum: { ad: 'Dürüm', tip: 'tabak', taban: 'lavas', parca: { et: 1 }, sarma: true, fiyat: 9, bilgi: 'Döner, dik duran şişte dönerek pişer; adı da buradan gelir.' },
  ekmekArasi: { ad: 'Ekmek Arası Döner', tip: 'tabak', taban: 'yarimEkmek', parca: { et: 1, domates: 1 }, fiyat: 10, bilgi: 'Ekmek arası döner Türkiye\'nin en sevilen sokak lezzetlerindendir.' },
  sebzeliDurum: { ad: 'Sebzeli Dürüm', tip: 'tabak', taban: 'lavas', parca: { et: 1, domates: 1, sogan: 1 }, sarma: true, fiyat: 12, bilgi: 'Soğanı sumakla ovmak acılığını alır.' },
  tursuluEkmek: { ad: 'Turşulu Ekmek Arası', tip: 'tabak', taban: 'yarimEkmek', parca: { et: 1, marul: 1, tursu: 1 }, fiyat: 12, bilgi: 'Turşu, sebzelerin tuzlu suda bekletilmesiyle yapılır.' },
  bolEtli: { ad: 'Bol Etli Dürüm', tip: 'tabak', taban: 'lavas', parca: { et: 2, domates: 1 }, sarma: true, fiyat: 15, bilgi: 'Döner ustaları bıçağı yukarıdan aşağıya doğru çeker.' },
  devDurum: { ad: 'Dev Dürüm', tip: 'tabak', taban: 'lavas', parca: { et: 2, domates: 1, sogan: 1, marul: 1, tursu: 1 }, sarma: true, fiyat: 21, bilgi: 'Lavaş, sacda pişen ince bir ekmektir.' },
  tostKasar: { ad: 'Kaşarlı Tost', tip: 'pisirici', urun: 'tostKasar', fiyat: 7, bilgi: 'Tost makinesi ekmeği iki taraftan birden kızartır.' },
  tostKarisik: { ad: 'Karışık Tost', tip: 'pisirici', urun: 'tostKarisik', fiyat: 9, bilgi: 'Karışık tostta kaşarla birlikte sucuk olur.' },
  ayran: { ad: 'Ayran', tip: 'dogrudan', urun: 'ayran', fiyat: 3, bilgi: 'Ayran, yoğurt ve suyla yapılır; köpüğü tazeliğinin işaretidir.' },
  cay: { ad: 'Çay', tip: 'makine', urun: 'cay', fiyat: 2, bilgi: 'Türkiye\'de bir günde yaklaşık 250 milyon bardak çay içilir.' },
  sicakCikolata: { ad: 'Sıcak Çikolata', tip: 'makine', urun: 'sicakCikolata', fiyat: 5, bilgi: 'Kakao çekirdekleri, kakao ağacının meyvesinin içinden çıkar.' },
  // ---- pide & pizza
  kasarliPide: { ad: 'Kaşarlı Pide', tip: 'firin', taban: 'pideHamur', parca: { kasar: 1 }, kesim: 'parca', fiyat: 12, bilgi: 'Pide hamuru kayık şeklinde açılır, kenarları içe kıvrılır.' },
  margarita: { ad: 'Margarita Pizza', tip: 'firin', taban: 'pizzaHamur', parca: { sos: 1, kasar: 1 }, kesim: 'dilim', fiyat: 14, bilgi: 'Margarita pizza, İtalya bayrağının renklerini taşır.' },
  kiymaliPide: { ad: 'Kıymalı Pide', tip: 'firin', taban: 'pideHamur', parca: { kiyma: 1 }, kesim: 'parca', fiyat: 13, bilgi: 'Kıymalı pidenin harcına soğan ve biber de katılır.' },
  sucukluPizza: { ad: 'Sucuklu Pizza', tip: 'firin', taban: 'pizzaHamur', parca: { sos: 1, kasar: 1, sucuk: 1 }, kesim: 'dilim', fiyat: 16, bilgi: 'Taş fırın 300 dereceyi geçer; pizza birkaç dakikada pişer.' },
  lahmacun: { ad: 'Lahmacun', tip: 'firin', taban: 'lahmacunHamur', parca: { harc: 1 }, kesim: 'yok', fiyat: 10, bilgi: 'Lahmacun incecik açılır, bu yüzden fırında çok çabuk pişer.' },
  yumurtaliPide: { ad: 'Sucuklu Yumurtalı Pide', tip: 'firin', taban: 'pideHamur', parca: { kasar: 1, sucuk: 1, yumurta: 1 }, kesim: 'parca', fiyat: 17, bilgi: 'Yumurta pidenin ortasına fırına girmeden hemen önce kırılır.' },
  karisikPizza: { ad: 'Karışık Pizza', tip: 'firin', taban: 'pizzaHamur', parca: { sos: 1, kasar: 1, sucuk: 1, mantar: 1, biber: 1 }, kesim: 'dilim', fiyat: 20, bilgi: 'Pizza dilimlerinin hepsi aynı açıyla kesilirse eşit olur.' },
  sebzeliPizza: { ad: 'Sebzeli Pizza', tip: 'firin', taban: 'pizzaHamur', parca: { sos: 1, kasar: 1, mantar: 1, biber: 1, zeytin: 1 }, kesim: 'dilim', fiyat: 19, bilgi: 'Zeytin ağaçları yüzlerce yıl yaşayabilir.' },
  ustaPide: { ad: 'Usta Pidesi', tip: 'firin', taban: 'pideHamur', parca: { kasar: 1, kiyma: 1, yumurta: 1, biber: 1 }, kesim: 'parca', fiyat: 21, bilgi: 'Ustalar pideyi fırına uzun saplı bir kürekle sürer.' },
  ayranP: { ad: 'Ayran', tip: 'dogrudan', urun: 'ayran', fiyat: 3, bilgi: 'Ayran, yoğurt ve suyla yapılır; köpüğü tazeliğinin işaretidir.' },
};

// ---------------------------------------------------------------- geliştirmeler
// her istasyon geliştirmesi: seviye 0 bedava; maliyetler restoran çarpanıyla çarpılır
// etki fonksiyonları motor tarafından okunur
const GELISTIRME = {
  burger: [
    { id: 'izgara', ad: 'Izgara', ikon: 'kofte', seviyeler: ['2 göz', '3 göz', 'Daha hızlı pişirir', '4 göz, geç yakar'], maliyet: [0, 120, 320, 700] },
    { id: 'tabak', ad: 'Tezgâh', ikon: 'ekmek', seviyeler: ['2 tabak', '3 tabak', '4 tabak'], maliyet: [0, 150, 450] },
    { id: 'fritoz', ad: 'Fritöz', ikon: 'patates', seviyeler: ['1 sepet', '2 sepet', 'Daha hızlı kızartır', '3 sepet'], maliyet: [0, 140, 360, 750] },
    { id: 'sicak', ad: 'Sıcak tezgâh', ikon: 'halka', seviyeler: ['2 kutu', '3 kutu'], maliyet: [0, 220] },
    { id: 'icecek', ad: 'Kola makinesi', ikon: 'kola', seviyeler: ['2 bardak', 'Daha hızlı doldurur', '3 bardak', 'Çok hızlı'], maliyet: [0, 110, 300, 650] },
    { id: 'dondurma', ad: 'Dondurma makinesi', ikon: 'dondurma', seviyeler: ['1 külah', '2 külah', 'Daha hızlı'], maliyet: [0, 260, 600] },
    { id: 'bicak', ad: 'Bıçak', ikon: 'domates', seviyeler: ['3 vuruşta 4 dilim', '2 vuruşta 6 dilim', 'Tek vuruşta 8 dilim'], maliyet: [0, 180, 480] },
    { id: 'kalite', ad: 'Malzeme kalitesi', ikon: 'kofte', seviyeler: ['Normal', 'Dana köfte (+%10 fiyat)', 'Köy ekmeği (+%20)', 'Şef sosu (+%30)'], maliyet: [0, 400, 900, 1600] },
  ],
  doner: [
    { id: 'doner', ad: 'Döner ocağı', ikon: 'et', seviyeler: ['Normal', 'Daha hızlı pişirir', 'Büyük şiş', 'Çok hızlı'], maliyet: [0, 300, 700, 1300] },
    { id: 'tepsi', ad: 'Et tepsisi', ikon: 'et', seviyeler: ['4 porsiyon', '6 porsiyon', '8 porsiyon'], maliyet: [0, 250, 600] },
    { id: 'tabak', ad: 'Tezgâh', ikon: 'lavas', seviyeler: ['2 tabak', '3 tabak', '4 tabak'], maliyet: [0, 300, 800] },
    { id: 'tost', ad: 'Tost makinesi', ikon: 'tostKasar', seviyeler: ['1 tost', '2 tost', 'Daha hızlı', '3 tost'], maliyet: [0, 280, 650, 1200] },
    { id: 'cay', ad: 'Semaver', ikon: 'cay', seviyeler: ['2 bardak', 'Daha hızlı demler', '3 bardak'], maliyet: [0, 260, 600] },
    { id: 'cikolata', ad: 'Çikolata makinesi', ikon: 'sicakCikolata', seviyeler: ['1 fincan', '2 fincan', 'Daha hızlı'], maliyet: [0, 420, 900] },
    { id: 'bicak', ad: 'Bıçak', ikon: 'domates', seviyeler: ['3 vuruşta 4 dilim', '2 vuruşta 6 dilim', 'Tek vuruşta 8 dilim'], maliyet: [0, 300, 750] },
    { id: 'kalite', ad: 'Malzeme kalitesi', ikon: 'et', seviyeler: ['Normal', 'Kuzu eti (+%10)', 'Köy lavaşı (+%20)', 'Usta baharatı (+%30)'], maliyet: [0, 700, 1500, 2600] },
  ],
  pide: [
    { id: 'firin', ad: 'Taş fırın', ikon: 'kasarliPide', seviyeler: ['2 göz', '3 göz', 'Daha hızlı pişirir', '4 göz, geç yakar'], maliyet: [0, 450, 1000, 1900] },
    { id: 'tabak', ad: 'Hamur tezgâhı', ikon: 'pizzaHamur', seviyeler: ['2 tahta', '3 tahta', '4 tahta'], maliyet: [0, 500, 1200] },
    { id: 'kesim', ad: 'Kesim tezgâhı', ikon: 'margarita', seviyeler: ['2 tahta', '3 tahta'], maliyet: [0, 600] },
    { id: 'merdane', ad: 'Oklava', ikon: 'pideHamur', seviyeler: ['2 vuruşta açar', 'Tek vuruşta açar'], maliyet: [0, 700] },
    { id: 'bicak', ad: 'Bıçak', ikon: 'mantar', seviyeler: ['3 vuruşta 4 dilim', '2 vuruşta 6 dilim', 'Tek vuruşta 8 dilim'], maliyet: [0, 450, 1000] },
    { id: 'kalite', ad: 'Malzeme kalitesi', ikon: 'kasar', seviyeler: ['Normal', 'Taze kaşar (+%10)', 'Kayseri sucuğu (+%20)', 'Odun ateşi (+%30)'], maliyet: [0, 1000, 2200, 3800] },
  ],
};

// Dekorasyon: her biri bir kez alınır. sabir: müşteri sabrına %, bahsis: bahşişe %
const DEKOR = {
  burger: [
    { id: 'masa', ad: 'Renkli masalar', sabir: 0.08, maliyet: 200 },
    { id: 'cicek', ad: 'Saksı çiçekleri', bahsis: 0.15, maliyet: 260 },
    { id: 'muzik', ad: 'Müzik kutusu', sabir: 0.08, maliyet: 380 },
    { id: 'neon', ad: 'Neon tabela', bahsis: 0.15, maliyet: 500 },
  ],
  doner: [
    { id: 'masa', ad: 'Ahşap masalar', sabir: 0.08, maliyet: 450 },
    { id: 'cicek', ad: 'Sardunyalar', bahsis: 0.15, maliyet: 550 },
    { id: 'muzik', ad: 'Eski radyo', sabir: 0.08, maliyet: 750 },
    { id: 'neon', ad: 'Işıklı tabela', bahsis: 0.15, maliyet: 950 },
  ],
  pide: [
    { id: 'masa', ad: 'Kilim minderler', sabir: 0.08, maliyet: 900 },
    { id: 'cicek', ad: 'Fesleğenler', bahsis: 0.15, maliyet: 1100 },
    { id: 'muzik', ad: 'Bağlama köşesi', sabir: 0.08, maliyet: 1400 },
    { id: 'neon', ad: 'Bakır tabela', bahsis: 0.15, maliyet: 1700 },
  ],
};

// Elemanlar: her restoranda ayrı işe alınır
const ELEMAN = {
  burger: [
    { id: 'kasiyer', ad: 'Kasiyer Kemal', is: 'Paraları kendisi toplar', maliyet: 450 },
    { id: 'komi', ad: 'Komi Kerem', is: 'Kola ve dondurmayı kendisi doldurur', maliyet: 650 },
    { id: 'garson', ad: 'Garson Gül', is: 'Hazır yemekleri müşteriye kendisi götürür', maliyet: 1100 },
  ],
  doner: [
    { id: 'kasiyer', ad: 'Kasiyer Kemal', is: 'Paraları kendisi toplar', maliyet: 900 },
    { id: 'komi', ad: 'Çaycı Cemil', is: 'Çay ve sıcak çikolatayı kendisi doldurur', maliyet: 1200 },
    { id: 'garson', ad: 'Garson Gül', is: 'Hazır yemekleri müşteriye kendisi götürür', maliyet: 2000 },
  ],
  pide: [
    { id: 'kasiyer', ad: 'Kasiyer Kemal', is: 'Paraları kendisi toplar', maliyet: 1500 },
    { id: 'komi', ad: 'Hamurcu Hasan', is: 'Hamurları kendisi açar', maliyet: 2200 },
    { id: 'garson', ad: 'Garson Gül', is: 'Hazır yemekleri müşteriye kendisi götürür', maliyet: 3200 },
  ],
};

// ---------------------------------------------------------------- restoranlar ve yerleşim (1280x720 mantıksal ekran)
// istasyon tipleri: pisirici, tabak, tutucu, makine, doner, tepsi, kesim
// kutu hedefleri: 'taban' (boş tabağa), 'parca' (tabağa malzeme), 'pisir:<id>' (pişiriciye), 'musteri' (doğrudan)
const BOTTOM_Y = 642;
function altSira(liste, x0, gen, aralik) {
  return liste.map((k, i) => Object.assign({ x: x0 + i * aralik, y: BOTTOM_Y, w: gen, h: 118 }, k));
}

const RESTORAN = [
  {
    id: 'burger', ad: 'Çıtır Burger Büfesi', kisaAd: 'Burger Büfesi', unvan: 'Çırak', sonrakiUnvan: 'Kalfa',
    fiyatCarpan: 1, acilisBedeli: 0,
    aciklama: 'Izgarada köfte, fritözde patates, buz gibi kola. Mutfağa ilk adım!',
    yerler: [340, 570, 800, 1030],
    istasyonlar: [
      { id: 'izgara', tip: 'pisirici', ad: 'Izgara', adYon: 'ızgaraya', girdi: ['kofte'], cikis: 'parca', x: 160, y: 450, w: 280, h: 200,
        slotlar: [[95, 410], [225, 410], [95, 495], [225, 495]],
        gelistirme: 'izgara', kapasite: [2, 3, 3, 4], pisme: [5.5, 5, 4, 3.4], yanma: [6, 6.5, 7, 8.5] },
      { id: 'tabak', tip: 'tabak', ad: 'Tezgâh', x: 575, y: 460, w: 500, h: 180,
        slotlar: [[385, 460], [512, 460], [639, 460], [766, 460]], gelistirme: 'tabak', kapasite: [2, 3, 4] },
      { id: 'fritoz', tip: 'pisirici', ad: 'Fritöz', adYon: 'fritöze', girdi: ['patatesCig', 'soganCig'], cikis: 'tutucu:sicak', x: 945, y: 395, w: 200, h: 100,
        slotlar: [[886, 398], [946, 398], [1006, 398]], gelistirme: 'fritoz', kapasite: [1, 2, 2, 3], pisme: [6, 5.5, 4.4, 4], yanma: [7, 7, 8, 9],
        donusum: { patatesCig: 'patates', soganCig: 'halka' } },
      { id: 'sicak', tip: 'tutucu', ad: 'Sıcak tezgâh', x: 945, y: 510, w: 200, h: 96,
        slotlar: [[886, 512], [946, 512], [1006, 512]], gelistirme: 'sicak', kapasite: [2, 3] },
      { id: 'kolaMakine', tip: 'makine', ad: 'Kola makinesi', urun: 'kola', x: 1165, y: 450, w: 200, h: 210,
        slotlar: [[1110, 515], [1165, 515], [1220, 515]], gelistirme: 'icecek', kapasite: [2, 2, 3, 3], dolum: [3.2, 2.4, 2.4, 1.7] },
      { id: 'dondurmaMakine', tip: 'makine', ad: 'Dondurma', urun: 'dondurma', x: 1130, y: BOTTOM_Y, w: 120, h: 118,
        slotlar: [[1108, 668], [1152, 668]], gelistirme: 'dondurma', kapasite: [1, 2, 2], dolum: [4, 4, 2.8] },
    ],
    kutular: altSira([
      { id: 'kofte', malzeme: 'kofte', hedef: 'pisir:izgara', ad: 'Köfte' },
      { id: 'ekmek', malzeme: 'ekmek', hedef: 'taban', ad: 'Ekmek' },
      { id: 'peynir', malzeme: 'peynir', hedef: 'parca', ad: 'Peynir' },
      { id: 'domates', malzeme: 'domates', hedef: 'parca', ad: 'Domates', dogranir: true },
      { id: 'marul', malzeme: 'marul', hedef: 'parca', ad: 'Marul', dogranir: true },
      { id: 'ketcap', malzeme: 'ketcap', hedef: 'parca', ad: 'Ketçap' },
      { id: 'patatesCig', malzeme: 'patatesCig', hedef: 'pisir:fritoz', ad: 'Patates' },
      { id: 'soganCig', malzeme: 'soganCig', hedef: 'pisir:fritoz', ad: 'Soğan h.' },
    ], 78, 116, 124),
    cop: { x: 1235, y: BOTTOM_Y, w: 70, h: 118 },
    // [bölüm, tarif]
    acilis: [[1, 'hamburger'], [2, 'kola'], [4, 'peynirli'], [6, 'patates'], [9, 'domatesli'], [12, 'klasik'],
      [15, 'super'], [18, 'duble'], [21, 'halka'], [24, 'dondurma'], [27, 'dev']],
    // malzemenin hangi bölümde göründüğü (tezgâhta kutu olarak)
    kutuAcilis: { kofte: 1, ekmek: 1, peynir: 4, domates: 9, marul: 12, ketcap: 15, patatesCig: 6, soganCig: 21 },
    istasyonAcilis: { izgara: 1, tabak: 1, kolaMakine: 2, fritoz: 6, sicak: 6, dondurmaMakine: 24 },
  },
  {
    id: 'doner', ad: 'Döner ve Tost Evi', kisaAd: 'Döner Evi', unvan: 'Kalfa', sonrakiUnvan: 'Usta Aşçı',
    fiyatCarpan: 1.5, acilisBedeli: 1500,
    aciklama: 'Şişten döner kes, dürüm sar, tost bas, çay demle.',
    yerler: [400, 620, 840, 1060],
    istasyonlar: [
      { id: 'doner', tip: 'doner', ad: 'Döner', x: 118, y: 452, w: 190, h: 232, gelistirme: 'doner',
        uretim: [3.2, 2.5, 2.5, 1.8], kapasite: [3, 3, 5, 5], kararma: 9 },
      { id: 'tepsi', tip: 'tepsi', ad: 'Et tepsisi', x: 284, y: 500, w: 112, h: 104, gelistirme: 'tepsi', kapasite: [4, 6, 8] },
      { id: 'tabak', tip: 'tabak', ad: 'Tezgâh', x: 600, y: 455, w: 480, h: 180,
        slotlar: [[420, 455], [540, 455], [660, 455], [780, 455]], gelistirme: 'tabak', kapasite: [2, 3, 4] },
      { id: 'tost', tip: 'pisirici', ad: 'Tost makinesi', adYon: 'tost makinesine', girdi: ['tostKasar', 'tostKarisik'], cikis: 'musteri', x: 950, y: 400, w: 200, h: 110,
        slotlar: [[890, 405], [950, 405], [1010, 405]], gelistirme: 'tost', kapasite: [1, 2, 2, 3], pisme: [6, 6, 4.6, 4.2], yanma: [7, 7, 8, 9] },
      { id: 'cayMakine', tip: 'makine', ad: 'Semaver', urun: 'cay', x: 1165, y: 450, w: 200, h: 210,
        slotlar: [[1110, 520], [1165, 520], [1220, 520]], gelistirme: 'cay', kapasite: [2, 2, 3], dolum: [3, 2.2, 2.2] },
      { id: 'cikolataMakine', tip: 'makine', ad: 'Sıcak çikolata', urun: 'sicakCikolata', x: 950, y: 515, w: 200, h: 100,
        slotlar: [[910, 525], [990, 525]], gelistirme: 'cikolata', kapasite: [1, 2, 2], dolum: [4.2, 4.2, 3] },
    ],
    kutular: altSira([
      { id: 'lavas', malzeme: 'lavas', hedef: 'taban', ad: 'Lavaş' },
      { id: 'yarimEkmek', malzeme: 'yarimEkmek', hedef: 'taban', ad: 'Ekmek' },
      { id: 'domates', malzeme: 'domates', hedef: 'parca', ad: 'Domates', dogranir: true },
      { id: 'sogan', malzeme: 'sogan', hedef: 'parca', ad: 'Soğan', dogranir: true },
      { id: 'marul', malzeme: 'marul', hedef: 'parca', ad: 'Marul', dogranir: true },
      { id: 'tursu', malzeme: 'tursu', hedef: 'parca', ad: 'Turşu' },
      { id: 'tostKasar', malzeme: 'tostKasar', hedef: 'pisir:tost', ad: 'Kaşarlı' },
      { id: 'tostKarisik', malzeme: 'tostKarisik', hedef: 'pisir:tost', ad: 'Karışık' },
      { id: 'ayran', malzeme: 'ayran', hedef: 'musteri', ad: 'Ayran' },
    ], 70, 108, 116),
    cop: { x: 1235, y: BOTTOM_Y, w: 70, h: 118 },
    acilis: [[1, 'durum'], [2, 'ayran'], [4, 'ekmekArasi'], [6, 'tostKasar'], [9, 'cay'], [12, 'sebzeliDurum'],
      [15, 'tostKarisik'], [18, 'tursuluEkmek'], [21, 'bolEtli'], [24, 'sicakCikolata'], [27, 'devDurum']],
    kutuAcilis: { lavas: 1, yarimEkmek: 4, domates: 4, sogan: 12, marul: 18, tursu: 18, tostKasar: 6, tostKarisik: 15, ayran: 2 },
    istasyonAcilis: { doner: 1, tepsi: 1, tabak: 1, tost: 6, cayMakine: 9, cikolataMakine: 24 },
  },
  {
    id: 'pide', ad: 'Pideci ve Pizzacı', kisaAd: 'Pideci', unvan: 'Usta Aşçı', sonrakiUnvan: 'Sous Şef',
    fiyatCarpan: 2.2, acilisBedeli: 5000,
    aciklama: 'Hamuru aç, malzemeyi serp, taş fırında pişir, istenen dilimde kes.',
    yerler: [330, 560, 790, 1020],
    istasyonlar: [
      { id: 'tabak', tip: 'tabak', ad: 'Hamur tezgâhı', x: 300, y: 455, w: 560, h: 190,
        slotlar: [[88, 455], [228, 455], [368, 455], [508, 455]], gelistirme: 'tabak', kapasite: [2, 3, 4] },
      { id: 'kesim', tip: 'kesim', ad: 'Kesim tezgâhı', x: 760, y: 455, w: 320, h: 190,
        slotlar: [[655, 445], [760, 445], [865, 445]], gelistirme: 'kesim', kapasite: [2, 3] },
      { id: 'firin', tip: 'pisirici', ad: 'Taş fırın', adYon: 'fırına', girdi: ['__tabak'], cikis: 'kesim', x: 1110, y: 455, w: 300, h: 250,
        slotlar: [[1050, 430], [1170, 430], [1050, 515], [1170, 515]], gelistirme: 'firin', kapasite: [2, 3, 3, 4], pisme: [7, 7, 5.6, 5], yanma: [7, 7, 8, 9.5] },
    ],
    kutular: altSira([
      { id: 'pideHamur', malzeme: 'pideHamur', hedef: 'taban', ad: 'Pide' },
      { id: 'pizzaHamur', malzeme: 'pizzaHamur', hedef: 'taban', ad: 'Pizza' },
      { id: 'lahmacunHamur', malzeme: 'lahmacunHamur', hedef: 'taban', ad: 'Lahmacun' },
      { id: 'sos', malzeme: 'sos', hedef: 'parca', ad: 'Sos' },
      { id: 'kasar', malzeme: 'kasar', hedef: 'parca', ad: 'Kaşar' },
      { id: 'sucuk', malzeme: 'sucuk', hedef: 'parca', ad: 'Sucuk' },
      { id: 'kiyma', malzeme: 'kiyma', hedef: 'parca', ad: 'Kıyma' },
      { id: 'harc', malzeme: 'harc', hedef: 'parca', ad: 'Harç' },
      { id: 'yumurta', malzeme: 'yumurta', hedef: 'parca', ad: 'Yumurta' },
      { id: 'mantar', malzeme: 'mantar', hedef: 'parca', ad: 'Mantar', dogranir: true },
      { id: 'biber', malzeme: 'biber', hedef: 'parca', ad: 'Biber', dogranir: true },
      { id: 'zeytin', malzeme: 'zeytin', hedef: 'parca', ad: 'Zeytin' },
      { id: 'ayran', malzeme: 'ayran', hedef: 'musteri', ad: 'Ayran' },
    ], 50, 88, 92),
    cop: { x: 1235, y: BOTTOM_Y, w: 70, h: 118 },
    acilis: [[1, 'kasarliPide'], [2, 'ayranP'], [4, 'margarita'], [6, 'kiymaliPide'], [9, 'sucukluPizza'], [12, 'lahmacun'],
      [15, 'yumurtaliPide'], [18, 'karisikPizza'], [21, 'sebzeliPizza'], [24, 'ustaPide']],
    kutuAcilis: { pideHamur: 1, kasar: 1, ayran: 2, pizzaHamur: 4, sos: 4, kiyma: 6, sucuk: 9, lahmacunHamur: 12, harc: 12, yumurta: 15, mantar: 18, biber: 18, zeytin: 21 },
    istasyonAcilis: { tabak: 1, kesim: 1, firin: 1 },
  },
];

// Güçlendiriciler: bölüm başında altınla alınır, bölüm başına en fazla bir tane
const GUC = [
  { id: 'dondur', ad: 'Sabır dondurma', is: '10 saniye kimse sabırsızlanmaz', fiyat: 40, aktif: true },
  { id: 'anlik', ad: 'Anlık pişirme', is: 'Ocaktaki her şey bir anda pişer', fiyat: 50, aktif: true },
  { id: 'bahsis', ad: 'Çift bahşiş', is: 'Bu bölümde bahşişler iki katı', fiyat: 60, aktif: false },
];

// Yakında gelecek restoranlar (kariyer ekranında kilitli görünür)
const YAKINDA = [
  { ad: 'Ev Yemekleri Lokantası', unvan: 'Sous Şef', aciklama: 'Mercimek çorbası, kuru fasulye, pilav' },
  { ad: 'Tatlı ve Pastane', unvan: 'Şef', aciklama: 'Pasta süsleme, künefe, dondurma' },
  { ad: 'Dünya Mutfağı', unvan: 'Baş Şef', aciklama: 'Makarna, suşi, taco' },
  { ad: 'Yıldızlı Restoran', unvan: 'Ünlü Şef', aciklama: 'Gurme tabaklar, eleştirmen günleri' },
];

const UNVANLAR = ['Çırak', 'Kalfa', 'Usta Aşçı', 'Sous Şef'];

// ---------------------------------------------------------------- karakterler
const KARAKTER = [
  { id: 'ayse', ad: 'Ayşe Teyze', ten: '#f1c9a5', sac: '#9a9a9a', sacTip: 'topuz', gomlek: '#c46aa6', gozluk: true },
  { id: 'mehmet', ad: 'Mehmet Amca', ten: '#e0ac85', sac: '#5a4032', sacTip: 'kel', gomlek: '#4f7fbf', biyik: true },
  { id: 'can', ad: 'Can', ten: '#f3cfb0', sac: '#3b2a20', sacTip: 'kisa', gomlek: '#e85d4a' },
  { id: 'elif', ad: 'Elif', ten: '#f5d3b8', sac: '#7a3e1d', sacTip: 'uzun', gomlek: '#58b368' },
  { id: 'hasan', ad: 'Postacı Hasan', ten: '#d9a07a', sac: '#2b2b2b', sacTip: 'sapka', sapka: '#2f5fa0', gomlek: '#f2c14e' },
  { id: 'zeynep', ad: 'Öğrenci Zeynep', ten: '#f0c7a3', sac: '#1f1a17', sacTip: 'atkuyrugu', gomlek: '#8a6fd1' },
  { id: 'riza', ad: 'Usta Rıza', ten: '#c98d66', sac: '#4a3426', sacTip: 'baret', sapka: '#f2a81d', gomlek: '#e07b2a', biyik: true },
  { id: 'selin', ad: 'Doktor Selin', ten: '#f6d6bd', sac: '#c78a3a', sacTip: 'kisaKiz', gomlek: '#f4f4f4', gozluk: true },
  { id: 'tom', ad: 'Turist Tom', ten: '#f7d9c4', sac: '#e8c35a', sacTip: 'kisa', gomlek: '#3fb0b0', sapka: '#d8c07a', sacTip2: 'hasir' },
  { id: 'murat', ad: 'Polis Murat', ten: '#dca783', sac: '#1d1d1d', sacTip: 'sapka', sapka: '#20324f', gomlek: '#3a5a8c' },
  { id: 'deniz', ad: 'Deniz', ten: '#8d5a3b', sac: '#1a1110', sacTip: 'kivircik', gomlek: '#f06292' },
  { id: 'emre', ad: 'Emre', ten: '#b87a55', sac: '#2a1d16', sacTip: 'kisa', gomlek: '#26a69a', gozluk: true },
];
const VIP = { id: 'elestirmen', ad: 'Eleştirmen Bay Lezzet', ten: '#f0cfb5', sac: '#3a2e2a', sacTip: 'bere', sapka: '#7b1f3a', gomlek: '#2b2b38', biyik: true, vip: true };
const SEF = { id: 'sef', ad: 'Şef Usta', ten: '#e8b98f', sac: '#ffffff', sacTip: 'sefsapka', gomlek: '#ffffff', biyik: true, sef: true };

// ---------------------------------------------------------------- bölüm üretimi
function rng(tohum) {
  let a = tohum >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOLUM_SAYISI = 40;
const SINAV_BOLUMU = 31;

function bolumTuru(n) {
  if (n === SINAV_BOLUMU) return 'sinav';
  if (n === 10 || n === 20 || n === 30 || n === 38) return 'kalabalik';
  if (n === 7 || n === 23 || n === 35) return 'kusursuz';
  if (n === 14 || n === 28) return 'temiz';
  if (n === 17 || n === 26 || n === 34 || n === 40) return 'vip';
  return 'normal';
}

function aciklar(r, n) {
  return r.acilis.filter(a => a[0] <= n).map(a => a[1]);
}

// sipariş satırı: { tarif, dilim? }
function satirUret(r, tarifId, rnd) {
  const t = TARIF[tarifId];
  const s = { tarif: tarifId };
  if (t.tip === 'firin' && t.kesim === 'dilim') s.dilim = [4, 6, 8][Math.floor(rnd() * 3)];
  return s;
}

function bolumUret(rIndex, n) {
  const r = RESTORAN[rIndex];
  const rnd = rng(1000 * (rIndex + 1) + n * 7919);
  const tur = bolumTuru(n);
  const menu = aciklar(r, n);
  const yeni = r.acilis.find(a => a[0] === n);
  const yeniTarif = yeni ? yeni[1] : null;
  // ana yemekler ve yan ürünler
  const ana = menu.filter(id => ['tabak', 'firin'].includes(TARIF[id].tip) || (TARIF[id].tip === 'pisirici'));
  const yan = menu.filter(id => !ana.includes(id));
  const zorluk = Math.min(1, (n - 1) / 30); // 0..1
  const usta = n > SINAV_BOLUMU ? (n - SINAV_BOLUMU) / (BOLUM_SAYISI - SINAV_BOLUMU) : 0;

  let sayi = Math.round(5 + Math.min(n, 30) * 0.24 + usta * 1.2);
  if (n <= 2) sayi = 5;
  let aralik = 10.5 - zorluk * 4.6 - usta * 1.1; // müşteriler arası saniye
  let sabir = 52 - zorluk * 16 - usta * 4; // tek kalem sipariş için sabır saniyesi
  if (rIndex === 1) { sabir -= 3 + zorluk * 3; aralik -= 0.5 + zorluk * 0.4; }
  if (rIndex === 2) { sabir += 14; aralik += 3.2; sayi = Math.round(sayi * 0.68); }
  if (tur === 'kalabalik') { sayi = Math.round(sayi * 1.3); aralik *= 0.7; }
  if (tur === 'kusursuz' || tur === 'temiz') { sayi = Math.round(sayi * 0.85); aralik *= 1.1; sabir *= 1.15; }
  if (tur === 'sinav') { sayi = Math.max(8, sayi - 2); sabir *= 1.2; aralik *= 1.1; }
  if (yeniTarif && n > 2) { aralik *= 1.1; }
  const yerSayisi = n <= 2 ? 2 : n <= 8 ? 3 : 4;

  // kalem sayısı olasılıkları
  const maxKalem = n < 3 ? 1 : n < 6 ? 2 : (n < 16 ? 2 : 3);
  const musteriler = [];
  let zaman = 1.5;
  for (let i = 0; i < sayi; i++) {
    const kalemler = [];
    // ana yemek: yeni tarif ağırlıklı
    let k = 1;
    if (maxKalem >= 2 && rnd() < 0.35 + zorluk * 0.35) k++;
    if (maxKalem >= 3 && rnd() < 0.15 + zorluk * 0.3 + usta * 0.2) k++;
    const anaSec = () => {
      if (yeniTarif && ana.includes(yeniTarif) && rnd() < 0.45) return yeniTarif;
      // yeni açılan tarifler biraz daha sık gelsin
      const agirlik = ana.map(id => {
        const ac = r.acilis.find(a => a[1] === id)[0];
        return 1 + Math.max(0, 1 - (n - ac) / 8);
      });
      let top = agirlik.reduce((a, b) => a + b, 0), x = rnd() * top;
      for (let j = 0; j < ana.length; j++) { x -= agirlik[j]; if (x <= 0) return ana[j]; }
      return ana[ana.length - 1];
    };
    const yanSec = () => {
      if (yeniTarif && yan.includes(yeniTarif) && rnd() < 0.5) return yeniTarif;
      return yan[Math.floor(rnd() * yan.length)];
    };
    // ilk kalem: ana yemek (yan ürün yoksa hep ana)
    if (yan.length && rnd() < (n < 4 ? 0.3 : 0.18)) kalemler.push(satirUret(r, yanSec(), rnd));
    else kalemler.push(satirUret(r, anaSec(), rnd));
    while (kalemler.length < k) {
      if (yan.length && rnd() < 0.62) kalemler.push(satirUret(r, yanSec(), rnd));
      else kalemler.push(satirUret(r, anaSec(), rnd));
    }
    const kar = KARAKTER[Math.floor(rnd() * KARAKTER.length)];
    musteriler.push({ zaman, kalemler, karakter: kar.id, sabir: sabir * (1 + 0.32 * (kalemler.length - 1)) });
    zaman += aralik * (0.75 + rnd() * 0.5) * (1 + 0.15 * (kalemler.length - 1));
  }
  if (tur === 'vip') {
    // ortadaki bir müşteri eleştirmen olur: büyük sipariş, uzun sabır
    const i = Math.floor(sayi / 2);
    const kal = [satirUret(r, ana[ana.length - 1], rnd), satirUret(r, ana[Math.max(0, ana.length - 2)], rnd)];
    if (yan.length) kal.push(satirUret(r, yan[yan.length - 1], rnd));
    musteriler[i].kalemler = kal; musteriler[i].karakter = 'elestirmen'; musteriler[i].vip = true;
    musteriler[i].sabir = sabir * 1.9;
  }
  // temel değer (bahşişsiz, kalite bonussuz)
  let deger = 0;
  musteriler.forEach(m => m.kalemler.forEach(s => { deger += TARIF[s.tarif].fiyat * r.fiyatCarpan * (m.vip ? 2 : 1); }));
  const ilerle = Math.min(1, (n - 1) / 25);
  const hedef = [Math.round(deger * 0.7), Math.round(deger * (1.05 + 0.12 * ilerle)), Math.round(deger * (1.36 + 0.26 * ilerle))];
  return {
    rIndex, n, tur, menu, yeniTarif, musteriler, yerSayisi, hedef, deger,
    gecmeYildiz: 1,
  };
}

const VERI = { GUC, MALZEME, TARIF, GELISTIRME, DEKOR, ELEMAN, RESTORAN, YAKINDA, UNVANLAR, KARAKTER, VIP, SEF, BOLUM_SAYISI, SINAV_BOLUMU, bolumUret, bolumTuru, aciklar, rng };
if (typeof module !== 'undefined' && module.exports) module.exports = VERI;
else kok.VERI = VERI;
})(typeof window !== 'undefined' ? window : globalThis);
