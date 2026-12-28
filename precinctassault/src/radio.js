// Voices on the radio: turns events of a battle into short messages with a speaker. One at a time, important ones first, old news is dropped.
import { UNITS, HAZARD, PLAYER, ENEMY, NEUTRAL } from './config.js';

// quiet: seconds of silence before a message, by priority 0..5. cut: a message of this priority interrupts a less important one. talk: seconds before and per letter, at least and at most. near: metres to a unit that can report, vent: to a crack worth a warning.
export const RADIO = { quiet: [8, 6, 3.5, 1.5, 0.6, 0], cut: 5, talk: [0.9, 0.062, 1.7, 6.5], most: 4, near: 160, vent: HAZARD.vent.radius * 2.6, rate: 1.12, pitch: 0.75, gain: 0.9 };

const FOE = { raptor: 'Raptor tankı', titan: 'Titan tankı', viper: 'Viper helikopteri', phantom: 'Phantom uçağı', siege: 'kuşatma topçusu', repair: 'onarım aracı', scout: 'keşif dronu', dreadnought: 'Dreadnought\'u', mech: 'mech\'i' }; // after "düşman"
const OURS = { raptor: 'Raptor', titan: 'Titan', viper: 'Viper', phantom: 'Phantom', siege: 'Kuşatma topçusu', repair: 'Onarım aracı', scout: 'Keşif dronu', dreadnought: 'Dreadnought' };
const FOE_BUILDING = { factory: 'fabrikası', shieldgen: 'kalkan jeneratörü', turret: 'üs tareti', battery: 'füze bataryası', radar: 'radarı', generator: 'enerji santrali', repairbay: 'onarım tesisi', platform: 'sevk platformu' };
// What it means to lose a building of our base.
const LOST = {
  factory: ['Fabrika vuruldu, üretim durdu!', 'Fabrikayı kaybettik, onarım ekibi yolda.'], shieldgen: ['Kalkan jeneratörü yok edildi, karargâh korumasız!', 'Kalkan jeneratörünü kaybettik!'], turret: ['Üs taretlerinden biri düştü!', 'Bir tareti kaybettik, üs kapısı açık.'],
  battery: ['Füze bataryası yok edildi, uçaklara dikkat!', 'Bataryayı kaybettik, hava savunmamız zayıf.'], radar: ['Radar yıkıldı, erken uyarımız yok.', 'Radarı kaybettik, gözler dört açılsın.'], generator: ['Enerji santrali patladı, üs acil güçte!', 'Santrali kaybettik, enerji düşüyor!'],
  repairbay: ['Onarım tesisi yıkıldı, onarımlar yavaşlayacak.', 'Onarım tesisini kaybettik.'], platform: ['Sevk platformu yıkıldı, sevkiyat yavaşladı.', 'Sevk platformunu kaybettik.'], barrier: ['Enerji bariyeri çöktü!', 'Bariyerlerden biri düştü.'],
};
const LOST_SITE = ['{name} yıkıldı!', '{name} artık yok, geri almamız gerek.', '{name} düştü, elimizde yıkıntı kaldı.'];
export const ACK = {
  auto: ['Anlaşıldı, kendi başımızayız.', 'Tamam, fırsat kolluyoruz.', 'Anlaşıldı, serbest harekât.'], attackBase: ['Hedef düşman karargâhı, ilerliyoruz!', 'Üsse saldırıyoruz!', 'Anlaşıldı, son hücum!'], hold: ['Mevzideyiz, kıpırdamıyoruz.', 'Anlaşıldı, burada bekliyoruz.', 'Mevzi alındı.'],
  follow: ['Arkanızdayız komutanım.', 'Mech\'i takip ediyoruz.', 'Anlaşıldı, sizinleyiz.'], retreat: ['Geri çekiliyoruz!', 'Anlaşıldı, üsse dönüyoruz.', 'Temas kesiliyor, dönüyoruz.'], defend: ['Savunmaya geçiyoruz.', 'Anlaşıldı, buradan kimse geçemez.', 'Bölgeyi koruyoruz.'],
  patrol: ['Devriyeye çıkıyoruz.', 'Anlaşıldı, devriye başlıyor.', 'Bölgeyi kolaçan ediyoruz.'], sweep: ['Taarruza geçiyoruz!', 'Anlaşıldı, yolu temizliyoruz.', 'İleri, savaşarak gidiyoruz!'], move: ['Yoldayız.', 'Anlaşıldı, hareket ediyoruz.', 'Yeni konuma geçiyoruz.'],
  capture: ['Noktayı almaya gidiyoruz.', 'Anlaşıldı, bölge bizim olacak.', 'Hedef nokta, yoldayız.'], escort: ['Eşlik ediyoruz.', 'Anlaşıldı, yanından ayrılmayız.', 'Koruma düzenindeyiz.'], attack: ['Hedef alındı!', 'Anlaşıldı, hedefe ateş!', 'Hedefi görüyoruz, saldırıyoruz!'],
};
const WEATHER_ON = { sand: ['Kum fırtınası geliyor, görüş azalacak.', 'Ufukta kum fırtınası var, birbirinizden kopmayın.'], snow: ['Kar fırtınası başlıyor, görüş düşüyor.', 'Tipi yaklaşıyor, dikkatli ilerleyin.'], rain: ['Sağanak başlıyor, görüş biraz düşecek.', 'Yağmur bastırıyor, dikkatli olun.'], ash: ['Kül yağmuru başladı, görüş düşüyor.', 'Volkan kül püskürtüyor, dikkat.'], fog: ['Denizden sis geliyor, göz gözü görmeyecek.', 'Sis çöküyor, radara güvenin.'] };
const WEATHER_OFF = { sand: ['Kum fırtınası diniyor.', 'Fırtına geçti, görüş açılıyor.'], snow: ['Kar fırtınası diniyor.', 'Tipi geçti, görüş açılıyor.'], rain: ['Yağmur diniyor.', 'Sağanak geçti, görüş açılıyor.'], ash: ['Kül yağmuru azalıyor.', 'Hava açılıyor, kül dağıldı.'], fog: ['Sis dağılıyor.', 'Sis kalktı, görüş açık.'] };
const LEFT = { 300: ['Son beş dakika. Üstünlüğü ele alın!', 'Beş dakikamız kaldı.'], 60: ['Son bir dakika!', 'Bir dakika kaldı, ne varsa sahaya!'], 10: ['Son on saniye!', 'On saniye kaldı!'] }, LEFT_ANY = ['Süre azalıyor, kalan {n} saniye.', 'Dikkat, {n} saniye kaldı.'];

// Every message. who: speaker ('@': one of our vehicles). p: priority, 5 is the most urgent. gap: seconds until the same kind may be heard again. age: seconds until it is old news.
// text: wordings with {name}, {near}, {unit}, or a table of them that is chosen by the event.
export const LINES = {
  contact: { who: 'Keşif', p: 2, gap: 22, age: 5, text: ['Temas! {near} düşman {unit}.', 'Düşman {unit} göründü, {near}.', '{near} düşman {unit} var, dikkat.', 'Gözümüz üstünde: düşman {unit}, {near}.'] },
  spotted: { who: 'Keşif', p: 3, gap: 25, age: 8, text: ['Drone tespit etti: düşman {unit}, {near}.', 'Hedef işaretlendi, düşman {unit}.', 'Düşman {unit} bulundu, {near}.'] },
  taken: { who: 'Komuta', p: 3, gap: 6, age: 10, text: ['{name} artık bizim.', '{name} alındı, iyi iş!', '{name} kontrolümüz altında.', '{name} ele geçirildi, ilerlemeye devam.'] },
  lost: { who: 'Komuta', p: 3, gap: 6, age: 10, text: ['{name} düşmanın eline geçti!', '{name} kaybedildi, geri almalıyız.', '{name} elimizden çıktı.'] },
  foeTook: { who: 'Keşif', p: 1, gap: 40, age: 6, text: ['Düşman bir nokta aldı: {name}.', '{name} düşman kontrolüne geçti.', 'Düşman yayılıyor, {name} onlarda.'] },
  underCapture: { who: 'Komuta', p: 4, gap: 14, age: 6, text: ['{name} ele geçirilmek üzere, destek gönderin!', 'Düşman {name} noktasında, orayı kaybediyoruz!', '{name} tehlikede, yetişin!'] },
  contested: { who: 'Komuta', p: 2, gap: 25, age: 6, text: ['{name} için çatışma sürüyor.', '{name} noktasında yakın temas!', 'İki taraf da {name} için savaşıyor.'] },
  shieldDown: { who: 'Mühendis', p: 5, gap: 12, age: 6, text: ['Karargâh kalkanı düştü!', 'Kalkanımız çöktü, karargâh açıkta!', 'Kalkan gitti, üssü savunun!'] },
  shieldUp: { who: 'Mühendis', p: 3, gap: 12, age: 6, text: ['Kalkanımız yeniden devrede.', 'Kalkan ayağa kalktı, nefes alabiliriz.', 'Kalkan çalışıyor, güç yükseliyor.'] },
  foeShieldDown: { who: 'Komuta', p: 4, gap: 12, age: 6, text: ['Düşman kalkanı düştü, şimdi vurun!', 'Kalkanları yok, bütün ateş karargâha!', 'Düşman karargâhı açıkta, saldırın!'] },
  foeShieldUp: { who: 'Keşif', p: 2, gap: 20, age: 5, text: ['Düşman kalkanı yeniden devrede.', 'Düşman karargâhının kalkanı geri geldi.'] },
  hq2: { who: 'Mühendis', p: 4, gap: 20, age: 8, text: ['Karargâh ağır hasar aldı!', 'Karargâhın duvarları çatlıyor, savunmaya dönün!'] },
  hq3: { who: 'Mühendis', p: 5, gap: 20, age: 8, text: ['Karargâh yanıyor, acil destek!', 'Karargâhta yangın var, herkes savunmaya!'] },
  hq4: { who: 'Komuta', p: 5, gap: 20, age: 8, text: ['Karargâh çökmek üzere, herkes geri dönsün!', 'Dayanamıyoruz, karargâh yıkılıyor!'] },
  foeHq: { who: 'Komuta', p: 3, gap: 15, age: 8, text: ['Düşman karargâhı ağır yara aldı, durmayın!', 'Karargâhları sallanıyor, bastırın!', 'Düşman karargâhı hasarlı, vurmaya devam!'] },
  baseLost: { who: 'Mühendis', p: 4, gap: 4, age: 8, text: LOST },
  siteLost: { who: 'Komuta', p: 3, gap: 8, age: 8, text: LOST_SITE },
  foeBase: { who: 'Komuta', p: 2, gap: 10, age: 6, text: ['Düşman {unit} yıkıldı, güzel atış!', 'Düşman {unit} yok edildi, devam!', 'Bir engel daha kalktı: düşman {unit}.'] },
  online: { who: 'Mühendis', p: 2, gap: 15, age: 8, text: ['{name} yeniden ayakta.', 'Onarım tamam: {name} hazır.', '{name} tekrar kullanımda.'] },
  deployed: { who: 'Fabrika', p: 0, gap: 50, age: 5, text: ['{unit} cepheye çıktı.', '{unit} üretimden çıktı, emrinizde.', 'Yeni birlik hazır: {unit}.'] },
  unitLost: { who: '@', p: 1, gap: 35, age: 4, text: ['Kayıp verdik: {unit}!', '{unit} vuruldu, kaybettik!', '{unit} imha edildi, dikkatli olun.'] },
  megaOurs: { who: 'Fabrika', p: 3, gap: 20, age: 12, text: ['Dreadnought üretimi başladı.', 'Dreadnought tezgâha alındı, fabrikayı koruyun.'] },
  megaFoe: { who: 'Keşif', p: 4, gap: 20, age: 12, text: ['Düşman Dreadnought üretiyor, hazırlanın!', 'Kötü haber: düşman bir Dreadnought yapıyor.'] },
  megaOut: { who: 'Dreadnought', p: 4, gap: 5, age: 12, text: ['Dreadnought cephede. Yolumdan çekilin.', 'Bütün sistemler hazır, Dreadnought ilerliyor.'] },
  megaFoeOut: { who: 'Komuta', p: 5, gap: 5, age: 12, text: ['Düşman Dreadnought\'u sahada, bütün birlikler dikkat!', 'Dikkat, düşman Dreadnought\'u yola çıktı!'] },
  megaLost: { who: 'Komuta', p: 4, gap: 5, age: 10, text: ['Dreadnought\'umuzu kaybettik!', 'Dreadnought düştü, hattı koruyun!'] },
  megaKill: { who: 'Komuta', p: 4, gap: 5, age: 10, text: ['Düşman Dreadnought\'u yok edildi!', 'O dev devrildi! Şimdi sıra karargâhlarında!'] },
  mechLost: { who: 'Komuta', p: 4, gap: 5, age: 5, text: ['Mech yok edildi! Yenisi hazırlanıyor.', 'Mech\'i kaybettik, dayanın, yenisi geliyor.', 'Komutanın mech\'i düştü, hattı koruyun!'] },
  respawn: { who: 'Komuta', p: 2, gap: 10, age: 4, text: ['Yeni mech sahada, iyi avlar.', 'Mech hazır komutanım, cephe sizi bekliyor.', 'Tekrar hoş geldiniz komutanım.'] },
  mechKill: { who: 'Komuta', p: 4, gap: 5, age: 6, text: ['Düşman mech\'i yok edildi!', 'Düşman mech\'i devrildi, fırsat bu fırsat!', 'Harika atış, düşman mech\'i saf dışı!'] },
  lowPower: { who: 'Mühendis', p: 3, gap: 40, age: 8, text: ['Enerji bitti, kuleler yavaş ateş ediyor!', 'Depolar boş, kuleler zorlanıyor.', 'Enerjimiz tükendi, harcamaya dikkat.'] },
  bridge: { who: 'Keşif', p: 3, gap: 6, age: 10, text: ['{name} yıkıldı, başka yol bulun.', '{name} çöktü, oradan geçiş yok!', '{name} artık geçilmez.'] },
  weatherOn: { who: 'Keşif', p: 2, gap: 20, age: 12, text: WEATHER_ON },
  weatherOff: { who: 'Keşif', p: 1, gap: 20, age: 10, text: WEATHER_OFF },
  vent: { who: 'Keşif', p: 5, gap: 9, age: 1.2, text: ['Zemin çatlıyor, uzaklaşın!', 'Patlama geliyor, oradan çıkın!', 'Dikkat, altınız kaynıyor!'] },
  timeLeft: { who: 'Komuta', p: 5, gap: 3, age: 4, text: LEFT },
  ack: { who: '@', p: 3, gap: 5, age: 2, quiet: 0, text: ACK },
  win: { who: 'Komuta', p: 5, gap: 0, age: 20, text: ['Düşman karargâhı yıkıldı. Zafer bizim!', 'Başardık! Bütün birlikler, savaş bitti.', 'Zafer! Harika iş çıkardınız komutanım.'] },
  winTime: { who: 'Komuta', p: 5, gap: 0, age: 20, text: ['Süre doldu, üstünlük bizde. Zafer!', 'Zaman bitti ve kazandık!'] },
  defeat: { who: 'Komuta', p: 5, gap: 0, age: 20, text: ['Karargâhımız düştü. Geri çekiliyoruz.', 'Bitti... Karargâhı kaybettik.'] },
  defeatTime: { who: 'Komuta', p: 5, gap: 0, age: 20, text: ['Süre doldu, bu kez düşman üstün geldi.', 'Zaman bitti, savaşı kaybettik.'] },
  draw: { who: 'Komuta', p: 5, gap: 0, age: 20, text: ['Kimse kazanamadı, ateşkes.', 'Savaş berabere bitti.'] },
};
const upper = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The place nobody has to look up: the closest site or headquarters, in words. */
export function nearText(w, p) {
  const l = [...w.sites.map((s) => [s, `${s.siteName} yakınında`]), [w.factions[PLAYER].hq, 'karargâhımızın yakınında'], [w.factions[ENEMY].hq, 'düşman karargâhının yakınında']]; return l.reduce((a, b) => (dist(b[0], p) < dist(a[0], p) ? b : a))[1];
}
const callsign = (u) => (u.type === 'dreadnought' ? 'Dreadnought' : `${UNITS[u.type].short} ${u.num}`);

/** Which message an event is worth, as [kind, words, key of the table of wordings], or null. Never tells more than the HUD already shows. */
export function messageOf(e, w) {
  const mine = e.team === PLAYER, mega = !!UNITS[e.unit] && !!UNITS[e.unit].limit, near = () => nearText(w, e);
  switch (e.type) {
    case 'contact': case 'spotted': return mine ? [e.type, { unit: FOE[e.unit], near: near() }] : null;
    case 'captured': return [mine ? 'taken' : e.prev === PLAYER ? 'lost' : 'foeTook', { name: e.name }];
    case 'underCapture': return mine ? ['underCapture', { name: e.name }] : null;
    case 'contested': return ['contested', { name: e.name }];
    case 'shieldDown': case 'shieldUp': return [mine ? e.type : e.type === 'shieldDown' ? 'foeShieldDown' : 'foeShieldUp', {}];
    case 'stage': return e.unit !== 'hq' || e.stage < 2 ? null : [mine ? 'hq' + Math.min(4, e.stage) : 'foeHq', {}];
    case 'backOnline': return mine && e.unit !== 'barrier' ? ['online', { name: e.unit === 'factory' ? 'Fabrika' : 'Üs yapısı' }] : null;
    case 'rebuilt': return mine ? ['online', { name: e.name }] : null;
    case 'megaStart': return [mine ? 'megaOurs' : 'megaFoe', {}];
    case 'deployed': return mega ? [mine ? 'megaOut' : 'megaFoeOut', {}] : mine && w.time > 1 ? ['deployed', { unit: OURS[e.unit] }] : null;
    case 'destroyed':
      if (e.kind === 'mech') return [mine ? 'mechLost' : 'mechKill', {}];
      if (e.kind === 'unit') return mega ? [mine ? 'megaLost' : 'megaKill', {}] : mine ? ['unitLost', { unit: OURS[e.unit] }] : null;
      if (e.unit === 'hq' || (!mine && !FOE_BUILDING[e.unit])) return null; // the end of the battle has words of its own
      return !mine ? ['foeBase', { unit: FOE_BUILDING[e.unit] }] : LOST[e.unit] ? ['baseLost', {}, e.unit] : ['siteLost', { name: e.name }];
    case 'respawn': return mine ? ['respawn', {}] : null;
    case 'lowPower': return mine ? ['lowPower', {}] : null;
    case 'propDestroyed': return e.prop === 'bridge' ? ['bridge', { name: e.name }] : null;
    case 'weather': return WEATHER_ON[e.kind] ? [e.on ? 'weatherOn' : 'weatherOff', {}, e.kind] : null;
    case 'ventWarn': return w.mech.alive && dist(w.mech, e) < RADIO.vent ? ['vent', {}] : null;
    case 'timeLeft': return ['timeLeft', { n: e.seconds }, e.seconds];
    case 'over': return [e.winner === NEUTRAL ? 'draw' : (e.winner === PLAYER ? 'win' : 'defeat') + (e.reason === 'time' ? 'Time' : ''), {}];
  }
  return null;
}
/** Seconds a message stays on the air. */
export const airTime = (text) => { const [a, k, low, high] = RADIO.talk; return Math.max(low, Math.min(high, a + text.length * k)); };

export class Radio {
  /** say(speaker, text, priority, seconds): shows the subtitle. voice: speak(text, { urgent }), stop() and optionally busy. now: clock in seconds, by default the time that update() has counted. */
  constructor({ say = () => {}, voice = null, now, rng = Math.random } = {}) { this.say = say; this.voice = voice; this.t = 0; this.now = now || (() => this.t); this.rng = rng; this.turns = {}; this.on = true; this.reset(); }
  get enabled() { return this.on; }
  set enabled(v) { this.on = !!v; if (!v) this.reset(); }
  /** Silence and an empty queue, for a new battle. */
  reset() { this.queue = []; this.last = {}; this.cur = null; this.until = -99; if (this.voice) this.voice.stop(); }

  /** Takes any event of the world; most of them are worth no message. */
  handle(e, w) {
    if (!this.on) return; const m = messageOf(e, w); if (!m) return; const [kind, words, key] = m;
    if (e.type === 'over') { this.queue.length = 0; if (this.voice) this.voice.stop(); this.until = this.now() + 1; this.cur = null; } // nothing else matters any more, and the signal of the end comes first
    this.post(kind, words, key, w, e);
  }
  /** Answer of the vehicles to an order. orderType: type of the order as given to world.exec. */
  acknowledge(w, count, orderType) { if (this.on && count > 0 && ACK[orderType]) this.post('ack', {}, orderType, w, w.units(PLAYER).find((u) => u.order.type === orderType) || w.mech); }

  post(kind, words, key, w, at) {
    const L = LINES[kind], t = this.now(); if (t - (this.last[kind] ?? -999) < L.gap) return;
    const list = Array.isArray(L.text) ? L.text : L.text[key] || LEFT_ANY, name = kind + (key ?? ''), n = (this.turns[name] = this.turns[name] === undefined ? (this.rng() * list.length) | 0 : (this.turns[name] + 1) % list.length); // takes turns, so nothing is heard twice in a row
    const text = upper(list[n].replace(/\{(\w+)\}/g, (_, k) => words[k])), item = { kind, p: L.p, text, who: L.who === '@' ? this.reporter(w, at) : L.who, at: t, age: L.age, quiet: L.quiet ?? RADIO.quiet[L.p] };
    this.queue = this.queue.filter((q) => q.kind !== kind); this.queue.push(item); // the newest report of a kind replaces the one that was still waiting
    if (this.queue.length > RADIO.most) { const low = this.queue.reduce((a, b) => (b.p < a.p ? b : a)); this.queue.splice(this.queue.indexOf(low), 1); }
  }
  reporter(w, at) { let best = null, d = RADIO.near; for (const u of w.units(PLAYER)) { const q = at ? dist(u, at) : 0; if (q < d) { d = q; best = u; } } return best ? callsign(best) : 'Komuta'; }

  /** Call every frame of a running battle. */
  update(dt, w) {
    this.t += dt; if (!this.on) return; const t = this.now(); this.queue = this.queue.filter((q) => t - q.at <= q.age); if (!this.queue.length) return;
    const q = this.queue.reduce((a, b) => (b.p > a.p ? b : a)), talking = t < this.until || !!(this.voice && this.voice.busy && t < this.until + 5), cut = this.cur && q.p >= RADIO.cut && this.cur.p < RADIO.cut; // a voice that never reports its end must not block the radio
    if (talking ? !cut : t < this.until + q.quiet) return;
    this.queue.splice(this.queue.indexOf(q), 1); if (talking && this.voice) this.voice.stop();
    const long = airTime(q.text); this.cur = q; this.last[q.kind] = t; this.until = t + long; this.say(q.who, q.text, q.p, long); if (this.voice) this.voice.speak(q.text, { urgent: q.p >= 4 });
  }
}

/** A Turkish voice that lives on this computer, or null. Others would send the text to a server and need a connection. */
export const localVoice = (list) => (list || []).find((v) => v.localService === true && /^tr\b/i.test(v.lang || '')) || null;

/** Speaks through the speech engine of the browser if it has a local Turkish voice, otherwise only the radio tones are heard. */
export class RadioVoice {
  // audio: gives the radio tones and the volume. synth and make can be replaced for tests. speech: false keeps only the tones.
  constructor(audio = null, synth = globalThis.speechSynthesis, make = (text) => new SpeechSynthesisUtterance(text)) {
    this.audio = audio; this.synth = synth; this.make = make; this.speech = true; this.busy = false; this.timer = 0; this.voice = null; if (audio) audio.voice = this; // so that audio.suspend() also silences the speech
    const find = () => { try { this.voice = localVoice(synth.getVoices()); } catch { this.voice = null; } }; if (synth) { find(); if (synth.addEventListener) synth.addEventListener('voiceschanged', find); } // the list is empty at first
  }
  speak(text, { urgent = false } = {}) {
    this.stop(); this.busy = true; if (this.audio) this.audio.radioClick(true);
    const v = this.audio ? this.audio.volumes : { master: 1, radio: 1 }, loud = v.master * v.radio * RADIO.gain; let long = airTime(text), end = () => this.finish();
    if (this.voice && this.speech && loud > 0) try {
      const u = (this.said = this.make(text)); u.voice = this.voice; u.lang = this.voice.lang; u.rate = RADIO.rate * (urgent ? 1.08 : 1); u.pitch = RADIO.pitch; u.volume = Math.min(1, loud); u.onend = u.onerror = () => { if (this.said === u) end(); }; this.synth.speak(u); long = long * 2 + 2; // the timer is only a safety net then
    } catch { this.said = null; }
    this.timer = setTimeout(end, long * 1000);
  }
  finish() { clearTimeout(this.timer); this.said = null; if (!this.busy) return; this.busy = false; if (this.audio) this.audio.radioClick(false); }
  /** Silence at once, for a pause or a more urgent message. */
  stop() { clearTimeout(this.timer); const was = this.said; this.said = null; if (was && this.synth) this.synth.cancel(); if (this.busy) { this.busy = false; if (this.audio) this.audio.radioClick(false, true); } }
}
