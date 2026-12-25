// Çağlar Arası · Telefon ve tablet için dokunmatik kontroller
//  - Telefon/tablet tarayıcısı algılanınca oyun ekranına joystick, bakış alanı ve düğmeler eklenir.
//  - Sol joystick: yürü (sonuna kadar ileri itince koş). Ekranın sağını kaydır: bak. ATEŞ düğmesi basılıyken kaydırınca da bakarsın.
//  - Düğmelerin yeri ve boyutu Ayarlar → "Düğmeleri düzenle" ekranından değiştirilir ve cihazda saklanır.
import { G, ayar, ayarKaydet } from './durum.js';

// telefon / tablet mi (dokunmatik, ince imleç yok). Ayarlardan zorla açılıp kapatılabilir.
export function mobilAlgila() {
  const ua = navigator.userAgent || '';
  const dokunur = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const kaba = matchMedia('(pointer: coarse)').matches;
  const ince = matchMedia('(pointer: fine)').matches;
  const telefonUA = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|Opera Mini|IEMobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return dokunur && (telefonUA || (kaba && !ince));
}
export const dokunAcikMi = () => ayar.dokun === 'acik' || (ayar.dokun !== 'kapali' && mobilAlgila());

// düğmeler: x, y ekranın oranı (merkez), b taban boyutu (px), s ölçek
export const DUGMELER = [
  { id: 'joy', ad: '', x: 0.15, y: 0.7, b: 150, joy: true },
  { id: 'ates', grup: 'silah', ad: 'ATEŞ', x: 0.86, y: 0.62, b: 92, tip: 'ates' , kosul: (a) => !a.silahsiz() },
  { id: 'nisan', grup: 'silah', ad: 'NİŞAN', x: 0.94, y: 0.36, b: 62, tip: 'nisan' , kosul: (a) => !a.silahsiz() },
  { id: 'zipla', ad: 'ZIPLA', x: 0.945, y: 0.82, b: 66, tus: 'Space' },
  { id: 'egil', ad: 'EĞİL', x: 0.815, y: 0.88, b: 58, tus: 'KeyC', ac: true },
  { id: 'doldur', grup: 'silah', ad: 'DOLDUR', x: 0.79, y: 0.38, b: 56, tus: 'KeyR' , kosul: (a) => !a.silahsiz() },
  { id: 'degis', grup: 'silah', ad: 'SİLAH', x: 0.685, y: 0.9, b: 56, tus: 'KeyQ' , kosul: (a) => !a.silahsiz() },
  { id: 'yakin', grup: 'silah', ad: 'DİPÇİK', x: 0.69, y: 0.74, b: 52, tus: 'KeyV' , kosul: (a) => !a.silahsiz() },
  { id: 'donus', grup: 'saklanan', ad: 'DÖNÜŞ', x: 0.86, y: 0.62, b: 80, tus: 'KeyE', kosul: (a) => a.saklanan() },
  { id: 'baska', grup: 'saklanan', ad: 'BAŞKA EŞYA', x: 0.72, y: 0.82, b: 64, tus: 'KeyR', kosul: (a) => a.saklanan() },
  { id: 'kilit', grup: 'saklanan', ad: 'KİLİT', x: 0.72, y: 0.6, b: 58, tus: 'KeyF', kosul: (a) => a.esyada() },
  { id: 'flas', grup: 'saklanan', ad: 'FLAŞ', x: 0.86, y: 0.32, b: 70, tus: 'KeyG', kosul: (a) => a.saklanan() },
  { id: 'silahMenu', ad: 'SİLAH SEÇ', x: 0.42, y: 0.9, b: 60, tus: 'KeyB', olu: true, kosul: (a) => a.silahSecilebilir() },
  { id: 'takim', ad: 'TAKIM', x: 0.58, y: 0.9, b: 60, tus: 'KeyM', olu: true, kosul: (a) => a.takimSecimli() },
  { id: 'menu', ad: '☰', x: 0.035, y: 0.08, b: 46, tus: 'Escape', hep: true },
  { id: 'skor', ad: 'SKOR', x: 0.1, y: 0.08, b: 46, tus: 'Tab', basili: true, hep: true },
  { id: 'tam', ad: '⛶', x: 0.965, y: 0.08, b: 46, tip: 'tam', hep: true },
];
const VARSAYILAN = Object.fromEntries(DUGMELER.map(d => [d.id, { x: d.x, y: d.y, s: 1 }]));
const duzen = (id) => ({ ...VARSAYILAN[id], ...(ayar.dokunDuzen?.[id] || {}) });

export function tamEkran(ac = !document.fullscreenElement) {
  const d = document.documentElement;
  if (ac) {
    const f = d.requestFullscreen || d.webkitRequestFullscreen;
    try { const p = f?.call(d, { navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); } catch { }
  } else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
}

export class Dokunmatik {
  constructor(api, kap) {
    this.api = api; this.kap = kap;
    this.parmak = new Map(); // pointerId → { rol, ... }
    this.el = document.createElement('div'); this.el.id = 'dokun';
    kap.appendChild(this.el);
    this.dugmeler = new Map();
    for (const d of DUGMELER) {
      const e = document.createElement('div');
      e.className = 'dkDugme' + (d.joy ? ' dkJoy' : '') + (d.tip === 'ates' ? ' dkAtes' : '');
      e.dataset.id = d.id;
      e.innerHTML = d.joy ? '<i class="dkTopuz"></i>' : `<span>${d.ad}</span>`;
      this.el.appendChild(e);
      this.dugmeler.set(d.id, { d, e });
    }
    this.topuz = this.el.querySelector('.dkTopuz');
    this.yerlestir();
    addEventListener('resize', () => this.yerlestir());
    const s = { passive: false };
    this.el.addEventListener('pointerdown', (e) => this.bas(e), s);
    this.el.addEventListener('pointermove', (e) => this.oynat(e), s);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) this.el.addEventListener(t, (e) => this.birak(e), s);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.ilkDokunus = true;
    this.guncelle();
  }

  yerlestir(el = this.el, kaynak = duzen) {
    for (const d of DUGMELER) {
      const e = el.querySelector(`[data-id="${d.id}"]`); if (!e) continue;
      const u = kaynak(d.id), b = Math.round(d.b * u.s);
      e.style.width = e.style.height = b + 'px';
      e.style.left = (u.x * innerWidth - b / 2) + 'px'; e.style.top = (u.y * innerHeight - b / 2) + 'px';
      e.style.fontSize = Math.max(9, Math.round(b * 0.2)) + 'px';
    }
  }

  // her karede: görünürlük ve koşullu düğmeler
  guncelle() {
    const acik = dokunAcikMi() && G.durum === 'mac';
    document.body.classList.toggle('mobil', dokunAcikMi());
    document.body.classList.toggle('macta', G.durum === 'mac');
    this.el.hidden = !acik;
    if (!acik) { if (this.parmak.size) this.hepsiniBirak(); return; }
    this.el.style.setProperty('--dkOpak', ayar.dokunOpak ?? 0.75);
    const a = this.api, canli = a.canli();
    this.el.classList.toggle('olu', !canli);
    document.body.classList.toggle('oluyken', !canli);
    for (const { d, e } of this.dugmeler.values()) {
      let gor = d.hep || (d.olu ? !canli : canli);
      if (gor && d.kosul) gor = d.kosul(a);
      if (d.id === 'yakin') e.querySelector('span').textContent = a.yakinAd();
      if (d.id === 'flas') { e.querySelector('span').textContent = a.flasYazi(); e.classList.toggle('hazir', a.flasHazir()); }
      e.classList.toggle('gizli', !gor);
      if (d.tip === 'nisan') e.classList.toggle('acik', a.nisanAcik());
      if (d.ac) e.classList.toggle('acik', !!this.acikTus?.[d.tus]);
    }
  }

  bas(e) {
    e.preventDefault();
    if (this.ilkDokunus) { this.ilkDokunus = false; this.api.sesAc(); }
    try { this.el.setPointerCapture(e.pointerId); } catch { }
    const hedef = e.target.closest?.('.dkDugme');
    const id = hedef?.dataset.id;
    const joy = this.dugmeler.get('joy');
    const jr = joy.e.getBoundingClientRect(), jx = jr.left + jr.width / 2, jy = jr.top + jr.height / 2;
    // joystick: kendi dairesi ya da ekranın sol alt bölgesi (taban parmağın altına gelir)
    if (id === 'joy' || (!id && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.3)) {
      const yeniMerkez = id === 'joy' ? [jx, jy] : [e.clientX, e.clientY];
      if (id !== 'joy') { joy.e.style.left = (yeniMerkez[0] - jr.width / 2) + 'px'; joy.e.style.top = (yeniMerkez[1] - jr.height / 2) + 'px'; }
      this.parmak.set(e.pointerId, { rol: 'joy', m: yeniMerkez, r: jr.width / 2 });
      joy.e.classList.add('basili');
      this.joyOynat(e);
      return;
    }
    if (id && id !== 'joy') {
      const { d } = this.dugmeler.get(id);
      this.dugmeler.get(id).e.classList.add('basili');
      if (navigator.vibrate) try { navigator.vibrate(8); } catch { }
      if (d.tip === 'ates') { this.api.ates(true); this.parmak.set(e.pointerId, { rol: 'ates', id, x: e.clientX, y: e.clientY }); return; }
      if (d.tip === 'nisan') { this.api.nisan(); this.parmak.set(e.pointerId, { rol: 'dugme', id, x: e.clientX, y: e.clientY, bak: true }); return; }
      if (d.tip === 'tam') { tamEkran(); this.parmak.set(e.pointerId, { rol: 'dugme', id }); return; }
      if (d.ac) { // aç/kapa (eğilme)
        this.acikTus ??= {};
        const v = !this.acikTus[d.tus]; this.acikTus[d.tus] = v; this.api.tus(d.tus, v);
        this.parmak.set(e.pointerId, { rol: 'dugme', id }); return;
      }
      this.api.tus(d.tus, true);
      this.parmak.set(e.pointerId, { rol: 'dugme', id, tus: d.tus, basili: d.basili });
      return;
    }
    // ekranın geri kalanı: bakış (ölüyken izleyicide dokunuş sonraki oyuncuya geçer)
    if (!this.api.canli()) { this.api.izleSonraki(); return; }
    this.parmak.set(e.pointerId, { rol: 'bak', x: e.clientX, y: e.clientY });
  }

  joyOynat(e) {
    const p = this.parmak.get(e.pointerId);
    let dx = e.clientX - p.m[0], dy = e.clientY - p.m[1];
    const L = Math.hypot(dx, dy), r = p.r * 0.8;
    if (L > r) { dx *= r / L; dy *= r / L; }
    this.topuz.style.transform = `translate(${dx}px, ${dy}px)`;
    this.api.hareket(dx / r, dy / r);
  }

  oynat(e) {
    const p = this.parmak.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    if (p.rol === 'joy') return this.joyOynat(e);
    if (p.rol === 'bak' || p.rol === 'ates' || p.bak) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (dx || dy) this.api.bak(dx, dy);
    }
  }

  birak(e) {
    const p = this.parmak.get(e.pointerId);
    if (!p) return;
    this.parmak.delete(e.pointerId);
    if (p.rol === 'joy') {
      this.topuz.style.transform = ''; this.api.hareket(0, 0);
      const j = this.dugmeler.get('joy'); j.e.classList.remove('basili');
      this.yerlestir();
      return;
    }
    if (p.id) this.dugmeler.get(p.id)?.e.classList.remove('basili');
    if (p.rol === 'ates') this.api.ates(false);
    if (p.tus) this.api.tus(p.tus, false);
  }

  hepsiniBirak() {
    for (const [id, p] of this.parmak) this.birak({ pointerId: id });
    this.parmak.clear();
    if (this.acikTus) { for (const k in this.acikTus) if (this.acikTus[k]) this.api.tus(k, false); this.acikTus = {}; }
  }

  // ---------- düzenleme ekranı: sürükle, seç, boyutlandır ----------
  duzenle(bitince) {
    const ek = document.createElement('div'); ek.id = 'dkDuzen';
    const taslak = Object.fromEntries(DUGMELER.map(d => [d.id, duzen(d.id)]));
    ek.innerHTML = `<div class="dkSahne"></div>
      <div class="dkAraclar"><b>Düğmeyi sürükle · seçip boyutunu ayarla</b>
        <label><span>Boyut</span><input type="range" min="0.6" max="1.9" step="0.05" id="dkBoyut"></label>
        <label><span>Saydamlık</span><input type="range" min="0.25" max="1" step="0.05" id="dkOpak"></label>
        <button id="dkGrup" class="kucuk">Saklambaç düğmeleri</button><button id="dkSifirla" class="kucuk">Varsayılan</button><button id="dkBitti" class="ana">Kaydet</button></div>`;
    document.body.appendChild(ek);
    const sahne = ek.querySelector('.dkSahne');
    sahne.style.setProperty('--dkOpak', 1);
    for (const d of DUGMELER) {
      const e = document.createElement('div');
      e.className = 'dkDugme' + (d.joy ? ' dkJoy' : '') + (d.tip === 'ates' ? ' dkAtes' : '');
      e.dataset.id = d.id;
      e.innerHTML = d.joy ? '<i class="dkTopuz"></i><em>YÜRÜ</em>' : `<span>${d.ad}</span>`;
      sahne.appendChild(e);
    }
    // iki sayfa: silahlı oyun ve saklambaçta saklanan (aynı yerde farklı düğmeler olabilir)
    let grup = 'silah';
    const ciz = () => {
      this.yerlestir(sahne, (id) => taslak[id]);
      for (const e of sahne.children) { const d = DUGMELER.find(x => x.id === e.dataset.id); e.classList.toggle('gizli', !!d.grup && d.grup !== grup); }
    };
    let secili = 'ates';
    const boyut = ek.querySelector('#dkBoyut'), opak = ek.querySelector('#dkOpak');
    opak.value = ayar.dokunOpak ?? 0.75;
    const sec = (id) => { secili = id; boyut.value = taslak[id].s; for (const e of sahne.children) e.classList.toggle('secili', e.dataset.id === id); };
    sec(secili); ciz();
    let surukle = null;
    sahne.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('.dkDugme'); if (!h) return;
      e.preventDefault(); try { sahne.setPointerCapture(e.pointerId); } catch { }
      sec(h.dataset.id);
      const u = taslak[h.dataset.id];
      surukle = { id: h.dataset.id, dx: e.clientX - u.x * innerWidth, dy: e.clientY - u.y * innerHeight };
    });
    sahne.addEventListener('pointermove', (e) => {
      if (!surukle) return;
      const u = taslak[surukle.id];
      u.x = Math.min(0.99, Math.max(0.01, (e.clientX - surukle.dx) / innerWidth));
      u.y = Math.min(0.99, Math.max(0.01, (e.clientY - surukle.dy) / innerHeight));
      ciz();
    });
    sahne.addEventListener('pointerup', () => { surukle = null; });
    ek.querySelector('#dkGrup').onclick = (e) => { grup = grup === 'silah' ? 'saklanan' : 'silah'; e.target.textContent = grup === 'silah' ? 'Saklambaç düğmeleri' : 'Silahlı oyun düğmeleri'; sec(grup === 'silah' ? 'ates' : 'donus'); ciz(); };
    boyut.addEventListener('input', () => { taslak[secili].s = +boyut.value; ciz(); });
    ek.querySelector('#dkSifirla').onclick = () => { for (const d of DUGMELER) taslak[d.id] = { ...VARSAYILAN[d.id] }; opak.value = 0.75; sec(secili); ciz(); };
    ek.querySelector('#dkBitti').onclick = () => {
      ayar.dokunDuzen = taslak; ayar.dokunOpak = +opak.value; ayarKaydet();
      ek.remove(); removeEventListener('resize', ciz); this.yerlestir(); bitince?.();
    };
    addEventListener('resize', ciz);
  }
}
