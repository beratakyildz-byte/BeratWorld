// Çağlar Arası · Bağlantı katmanı
// Kuyu oyununun (Dipsiz Ada) oda kodu sisteminden taşındı: aynı PeerJS bulut eşleştirmesi,
// aynı STUN/TURN sunucuları, kurucu (ev) hakem; diğerleri koda bağlanır.
const ONEK = 'caglararasi-tr-2-';
export const SURUM = 2;
const ICE = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    // UDP'nin kapalı olduğu cihaz/ağlar için TCP üzerinden röle denemeleri
    { urls: ['turn:eu-0.turn.peerjs.com:3478?transport=tcp', 'turn:us-0.turn.peerjs.com:3478?transport=tcp'], username: 'peerjs', credential: 'peerjsp' },
  ],
  sdpSemantics: 'unified-plan',
};
const HARFLER = 'ABCDEFGHJKLMNPRSTUVYZ';
export const EN_COK = 4;

export const HATA = {
  yok: 'Birlikte oynama bu sayfada kapalı. Oyunu beratworld sitesinden aç.',
  tarayici: 'Tarayıcın birlikte oynamayı desteklemiyor. Chrome, Edge ya da Firefox dene.',
  sunucu: 'Eşleştirme servisine ulaşılamadı. İnternetini kontrol edip tekrar dene.',
  oda: 'Bu kodla açık bir oda yok. Kodu kontrol et, arkadaşının oyunu da açık olsun.',
  baglanti: 'Oda bulundu ama bağlantı kurulamadı.',
  dolu: 'Oda dolu. En fazla 4 kişi oynayabilir.',
  surum: 'Oyun sürümleriniz farklı. İkiniz de sayfayı Ctrl+F5 ile yenileyin.',
  kopuk: 'Kurucuyla bağlantı koptu.',
  kapandi: 'Kurucu odayı kapattı.',
  atildin: 'Odadan çıkarıldın.',
};

const bekle = (ms) => new Promise(r => setTimeout(r, ms));
const hata = (kod, ayrinti = '') => Object.assign(new Error(kod), { kod, ayrinti });
// Bağlantı kurulamadığında bu cihazın hangi yolları bulabildiğine göre açıklama:
// host = aynı ağdaki doğrudan yol, srflx = internetteki adres (STUN), relay = röle sunucusu (TURN)
function baglantiAyrintisi(tipler) {
  const v = (t) => tipler.has(t) ? '✓' : '✗';
  const iz = `(yerel ${v('host')} · dış ${v('srflx')} · röle ${v('relay')})`;
  if (!tipler.has('srflx') && !tipler.has('relay'))
    return `Bu cihaz internete WebRTC ile çıkamıyor: büyük olasılıkla VPN, reklam engelleyici/gizlilik eklentisi ya da tarayıcının WebRTC koruması (Brave, Opera) engelliyor. VPN'i kapatıp gizli sekmede ya da Chrome/Edge ile dene. ${iz}`;
  if (!tipler.has('relay'))
    return `Aynı ağda doğrudan bağlantı kurulamadı ve röle sunucusuna ulaşılamadı. Ağ, cihazların birbirini görmesini engelliyor olabilir (misafir, okul ya da iş ağı). Herkes kurucunun telefonundaki hotspot'a bağlanıp denesin. ${iz}`;
  return `Röle üzerinden bile bağlanılamadı; kurucunun ağı ya da güvenlik duvarı engelliyor olabilir. Başka biri odayı kurup deneyin. ${iz}`;
}
export const temizAd = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Oyuncu';
export const kodDuzelt = (s) => String(s || '').toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/[^A-Z]/g, '').slice(0, 5);

function ayarUstune() {
  try { return JSON.parse(localStorage.getItem('caglararasi-ag')) || {}; } catch { return {}; }
}

// h: { katildi(e) -> dünya verisi, gitti(e), al(mesaj, no), koptu(neden) }
export class Ag {
  constructor(h) {
    this.h = h; this.rol = null; this.kod = ''; this.no = 0;
    this.o = new Map(); this.p = null; this.c = null;
  }
  get acik() { return this.rol !== null; }
  get kisi() { return this.rol === 'ev' ? this.o.size + 1 : this.o.size + (this.rol ? 1 : 0); }

  async _peer(id) {
    const Peer = window.Peer;
    if (!Peer) throw hata('yok');
    if (typeof RTCPeerConnection === 'undefined') throw hata('tarayici');
    const ek = ayarUstune();
    return new Promise((tamam, red) => {
      const ayar = { debug: 0, config: ICE, ...ek };
      const p = id ? new Peer(id, ayar) : new Peer(ayar);
      let bitti = false;
      const son = (f) => { if (!bitti) { bitti = true; clearTimeout(zaman); f(); } };
      const zaman = setTimeout(() => son(() => { p.destroy(); red(hata('sunucu')); }), 14000);
      p.on('open', () => son(() => tamam(p)));
      p.on('error', (e) => son(() => { p.destroy(); red(hata(e.type === 'unavailable-id' ? 'kod-dolu' : e.type === 'browser-incompatible' ? 'tarayici' : 'sunucu')); }));
    });
  }

  async kur() {
    let p = null;
    for (let n = 0; n < 14 && !p; n++) {
      let kod = '';
      for (let i = 0; i < 5; i++) kod += HARFLER[(Math.random() * HARFLER.length) | 0];
      try { p = await this._peer(ONEK + kod); this.kod = kod; } catch (e) { if (e.kod !== 'kod-dolu') throw e; }
    }
    if (!p) throw hata('sunucu');
    this.p = p; this.rol = 'ev'; this.no = 0; this.o.clear();
    p.on('connection', (c) => this._gelen(c));
    this._ayakta(p);
    this._bekci();
    return this.kod;
  }

  _ayakta(p) {
    p.on('disconnected', () => {
      const dene = () => {
        if (this.p !== p || p.destroyed || !p.disconnected) return;
        try { p.reconnect(); } catch { }
        setTimeout(dene, 5000);
      };
      setTimeout(dene, 1500);
    });
    p.on('error', () => { });
  }

  _gelen(c) {
    let e = null;
    const zaman = setTimeout(() => { if (!e) c.close(); }, 12000);
    c.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if (e) { e.son = performance.now(); this.h.al(m, e.no); return; }
      if (m.k !== 'sel') return;
      clearTimeout(zaman);
      const neden = m.v !== SURUM ? 'surum' : this.kisi >= EN_COK ? 'dolu' : '';
      if (neden) { c.send({ k: 'red', n: neden }); setTimeout(() => c.close(), 800); return; }
      let no = 1;
      while (this.o.has(no)) no++;
      e = { no, ad: temizAd(m.ad), renk: m.renk, c, son: performance.now() };
      this.o.set(no, e);
      let dunya;
      try { dunya = this.h.katildi(e); } catch (er) { console.warn('oda', er); c.close(); return; }
      c.send({ k: 'dunya', no, ...dunya });
    });
    const git = () => {
      clearTimeout(zaman);
      if (e && this.o.get(e.no) === e) { this.o.delete(e.no); this.h.gitti(e); }
    };
    c.on('close', git); c.on('error', git); c._git = git;
  }

  at(no) {
    const e = this.o.get(no);
    if (!e) return;
    try { e.c.send({ k: 'atildin' }); } catch { }
    setTimeout(() => e.c.close(), 300); e.c._git();
  }

  _bagla(kod, ilk) {
    return new Promise((tamam, red) => {
      let bitti = false, p = null, c = null, acildi = false;
      const son = (f, yik = true) => { if (bitti) return; bitti = true; clearTimeout(zaman); if (yik && p) p.destroy(); f(); };
      const tipler = new Set();
      const bHata = () => hata('baglanti', baglantiAyrintisi(tipler));
      const zaman = setTimeout(() => son(() => red(acildi ? bHata() : hata('oda'))), 24000);
      this._peer().then((pp) => {
        p = pp;
        if (bitti) return p.destroy();
        p.on('error', (e) => { if (e.type === 'peer-unavailable') son(() => red(hata('oda'))); });
        c = p.connect(ONEK + kod, { reliable: true, serialization: 'json' });
        // bu cihazın bulduğu bağlantı yollarını topla (hata olursa açıklamak için)
        try { c.peerConnection?.addEventListener('icecandidate', (e) => { const cd = e.candidate; const t = cd?.type || / typ (\w+)/.exec(cd?.candidate || '')?.[1]; if (t) tipler.add(t); }); } catch { }
        setTimeout(() => { acildi = true; }, 5000);
        c.on('open', () => { acildi = true; c.send(ilk); });
        c.on('close', () => son(() => red(bHata())));
        c.on('error', () => son(() => red(bHata())));
        c.on('data', (m) => {
          if (bitti) return;
          if (m && m.k === 'red') son(() => red(hata(m.n in HATA ? m.n : 'baglanti')));
          else son(() => tamam({ p, c, m }), false);
        });
      }).catch((e) => son(() => red(e)));
    });
  }

  async katil(kod, ad, renk) {
    const { p, c, m } = await this._bagla(kod, { k: 'sel', v: SURUM, ad, renk });
    this.p = p; this.c = c; this.rol = 'konuk'; this.kod = kod; this.no = m.no;
    this.sonM = performance.now(); this.o.clear();
    c.on('data', (x) => {
      this.sonM = performance.now();
      if (!x || typeof x !== 'object') return;
      if (x.k === 'kapandi' || x.k === 'atildin') return this._koptu(x.k);
      this.h.al(x, 0);
    });
    const kop = () => this._koptu('kopuk');
    c.on('close', kop); c.on('error', kop);
    this._ayakta(p);
    this._bekci();
    return m;
  }

  _bekci() {
    clearInterval(this.iv);
    this.iv = setInterval(() => {
      const t = performance.now();
      if (this.rol === 'konuk') { if (t - this.sonM > 20000) this._koptu('kopuk'); return; }
      if (this.rol === 'ev') for (const e of [...this.o.values()]) if (t - e.son > 20000) { e.c.close(); e.c._git(); }
    }, 1000);
  }

  _koptu(neden) {
    if (this.rol !== 'konuk') return;
    this.birak();
    this.h.koptu(neden);
  }

  // ev: tek oyuncuya; konuk: kurucuya
  gonder(no, m) {
    if (this.rol === 'konuk') { if (this.c?.open) this.c.send(m); return; }
    const e = this.o.get(no);
    if (e && e.c.open) e.c.send(m);
  }

  // ev: herkese (haric hariç); konuk: kurucuya
  yay(m, haric = -1) {
    if (this.rol === 'konuk') { if (this.c?.open) this.c.send(m); return; }
    if (this.rol !== 'ev') return;
    for (const e of this.o.values()) if (e.no !== haric && e.c.open) e.c.send(m);
  }

  birak() {
    const p = this.p;
    clearInterval(this.iv);
    if (this.rol === 'ev') this.yay({ k: 'kapandi' });
    this.rol = null; this.o.clear(); this.p = this.c = null; this.kod = '';
    if (p) setTimeout(() => p.destroy(), 400);
  }
}
