// Çağlar Arası · Sesler (WebAudio ile üretilir, dosya yok)
export class Ses {
  constructor() { this.ctx = null; this.seviye = 0.8; this._kalpT = 0; }

  ac() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = this.ctx = new C();
    this.ana = c.createGain(); this.ana.gain.value = this.seviye;
    this.bogukluk = c.createBiquadFilter(); this.bogukluk.type = 'lowpass'; this.bogukluk.frequency.value = 20000;
    this.sikistir = c.createDynamicsCompressor();
    this.sikistir.threshold.value = -14; this.sikistir.ratio.value = 4;
    this.bogukluk.connect(this.ana); this.ana.connect(this.sikistir); this.sikistir.connect(c.destination);
    // beyaz gürültü tamponu
    const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.gurultu = b;
  }

  setSeviye(v) { this.seviye = v; if (this.ana) this.ana.gain.value = v; }

  // can azalınca sesler boğuklaşır
  setCan(can) {
    if (!this.ctx) return;
    const f = can >= 70 ? 20000 : 700 + (can / 70) ** 2 * 19300;
    this.bogukluk.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08);
  }

  dinleyici(p, ileri) {
    if (!this.ctx) return;
    const L = this.ctx.listener, t = this.ctx.currentTime;
    if (L.positionX) {
      L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t);
      L.forwardX.setValueAtTime(ileri.x, t); L.forwardY.setValueAtTime(ileri.y, t); L.forwardZ.setValueAtTime(ileri.z, t);
      L.upX.setValueAtTime(0, t); L.upY.setValueAtTime(1, t); L.upZ.setValueAtTime(0, t);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(ileri.x, ileri.y, ileri.z, 0, 1, 0); }
  }

  // hedef düğüm: konum verilirse 3B
  _cikis(poz, ses = 1) {
    const c = this.ctx, g = c.createGain(); g.gain.value = ses;
    if (poz) {
      const p = c.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.5; p.rolloffFactor = 1.1; p.maxDistance = 80;
      if (p.positionX) { p.positionX.value = poz[0]; p.positionY.value = poz[1]; p.positionZ.value = poz[2]; } else p.setPosition(...poz);
      g.connect(p); p.connect(this.bogukluk);
    } else g.connect(this.bogukluk);
    return g;
  }

  _gurultu(hedef, t0, sure, { tip = 'bandpass', f = 1000, q = 1, f2 = null, ses = 1, atak = 0.002 } = {}) {
    const c = this.ctx, s = c.createBufferSource();
    s.buffer = this.gurultu;
    const fl = c.createBiquadFilter(); fl.type = tip; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + sure);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(ses, t0 + atak); g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    s.connect(fl); fl.connect(g); g.connect(hedef);
    s.start(t0, Math.random() * Math.max(0, 1.4 - sure)); s.stop(t0 + sure + 0.05);
  }

  _ton(hedef, t0, sure, f1, f2, { tip = 'sine', ses = 1, atak = 0.003 } = {}) {
    const c = this.ctx, o = c.createOscillator(); o.type = tip;
    o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + sure);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(ses, t0 + atak); g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    o.connect(g); g.connect(hedef); o.start(t0); o.stop(t0 + sure + 0.05);
  }

  ates(poz = null, uzaklik = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, poz ? 0.9 : 0.7);
    const boguk = uzaklik > 18;
    this._gurultu(h, t, 0.09, { tip: 'highpass', f: boguk ? 900 : 2200, ses: boguk ? 0.4 : 0.9, atak: 0.001 });
    this._gurultu(h, t, 0.22, { tip: 'lowpass', f: 2400, f2: 300, ses: 1.0, atak: 0.001 });
    this._ton(h, t, 0.13, 160, 45, { ses: 0.9, atak: 0.001 });
    if (!poz) this._ton(h, t + 0.005, 0.02, 3400, 1800, { tip: 'square', ses: 0.05 });
    if (!poz) this._gurultu(h, t + 0.03, 0.35, { tip: 'bandpass', f: 600, q: 0.6, ses: 0.18, atak: 0.02 }); // yankı
  }

  bos() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.5);
    this._gurultu(h, t, 0.03, { tip: 'bandpass', f: 3200, q: 4, ses: 0.8 });
  }

  doldur(poz = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.55);
    this._gurultu(h, t + 0.18, 0.05, { tip: 'bandpass', f: 1800, q: 3, ses: 0.8 });
    this._ton(h, t + 0.2, 0.05, 700, 400, { tip: 'triangle', ses: 0.25 });
    this._gurultu(h, t + 0.8, 0.06, { tip: 'bandpass', f: 1400, q: 3, ses: 0.9 });
    this._gurultu(h, t + 1.12, 0.07, { tip: 'bandpass', f: 2600, q: 2, ses: 1 });
    this._ton(h, t + 1.13, 0.04, 1200, 900, { tip: 'square', ses: 0.08 });
  }

  kovan() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.35 + Math.random() * 0.1, h = this._cikis(null, 0.15);
    this._ton(h, t, 0.08, 5200 + Math.random() * 800, 4800, { tip: 'triangle', ses: 0.5 });
    this._ton(h, t + 0.09, 0.05, 5600, 5000, { tip: 'triangle', ses: 0.25 });
  }

  oldurme() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.7);
    this._ton(h, t, 0.18, 220, 90, { tip: 'triangle', ses: 0.6 });
    this._ton(h, t + 0.02, 0.35, 1320, 1300, { ses: 0.22 });
    this._ton(h, t + 0.08, 0.35, 1980, 1960, { ses: 0.16 });
  }

  // parçalanma: bir yaratığın bir anda parçalara ayrılması. Patlama gürlemesi yok;
  // ıslak yırtılma, şapırtı, kemik çıtırtısı, kısa bir et tokluğu ve yere düşen parçaların ıslak şaplamaları.
  parcalan(poz) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, h = this._cikis(poz, 1.5);
    const R = Math.random;
    // 1) yırtılma: art arda çok kısa, ıslak çıtırtılar (deri ve kas kopuyor)
    for (let k = 0; k < 16; k++) {
      const tt = t + k * (0.008 + R() * 0.007);
      this._gurultu(h, tt, 0.012 + R() * 0.018, { tip: 'bandpass', f: 900 + R() * 2600, q: 2.5 + R() * 3, ses: 0.35 + R() * 0.4, atak: 0.001 });
    }
    // 2) şapırtı: formantı kayan ıslak gürültü ("şlop") — iki katman
    for (const [d, f0, f1, f2, sure, ses] of [[0.0, 420, 1500, 380, 0.26, 0.9], [0.05, 260, 900, 220, 0.32, 0.7]]) {
      const src = c.createBufferSource(); src.buffer = this.gurultu;
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 5;
      fl.frequency.setValueAtTime(f0, t + d); fl.frequency.linearRampToValueAtTime(f1, t + d + sure * 0.3); fl.frequency.exponentialRampToValueAtTime(f2, t + d + sure);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(ses, t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d + sure);
      src.connect(fl); fl.connect(g); g.connect(h); src.start(t + d, R()); src.stop(t + d + sure + 0.05);
    }
    // 3) et tokluğu: kısa, yumuşak gövde vuruşu (gürleme değil)
    this._ton(h, t, 0.11, 150, 75, { ses: 0.55, atak: 0.003 });
    this._gurultu(h, t, 0.09, { tip: 'lowpass', f: 700, f2: 250, ses: 0.6, atak: 0.002 });
    // 4) kemik çıtırtısı
    for (let k = 0; k < 3; k++) {
      const tt = t + 0.02 + R() * 0.09;
      this._gurultu(h, tt, 0.007, { tip: 'highpass', f: 3500, ses: 0.5, atak: 0.0005 });
      this._ton(h, tt, 0.02, 1700 + R() * 900, 900, { tip: 'triangle', ses: 0.12, atak: 0.0005 });
    }
    // 5) etin sıvı sıçraması
    this._gurultu(h, t + 0.04, 0.3, { tip: 'bandpass', f: 1800, f2: 700, q: 0.8, ses: 0.25, atak: 0.02 });
    // 6) parçaların yere ıslak şaplaması ve damlalar
    for (let k = 0; k < 9; k++) {
      const tt = t + 0.28 + R() * 0.9;
      this._gurultu(h, tt, 0.05 + R() * 0.05, { tip: 'bandpass', f: 350 + R() * 500, q: 1.6, f2: 160, ses: 0.18 + R() * 0.25, atak: 0.002 });
      this._gurultu(h, tt, 0.02, { tip: 'bandpass', f: 1600 + R() * 800, q: 3, ses: 0.08, atak: 0.001 });
    }
    for (let k = 0; k < 5; k++) { const tt = t + 0.5 + R() * 1.2; this._ton(h, tt, 0.06, 1300 + R() * 900, 500, { ses: 0.05, atak: 0.002 }); }
  }

  // saklambaç flaşı: keskin çatlama + kısa parlak "pop" ve tıslama
  flas(poz) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 1.3);
    this._gurultu(h, t, 0.05, { tip: 'highpass', f: 1800, ses: 1, atak: 0.0005 });
    this._gurultu(h, t, 0.35, { tip: 'bandpass', f: 3200, f2: 900, q: 0.7, ses: 0.45, atak: 0.002 });
    this._ton(h, t, 0.12, 320, 90, { ses: 0.5, atak: 0.001 });
  }
  // gözü kamaşan arayanın kulağında çınlama
  cinlama(guc = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.5 * guc);
    this._ton(h, t + 0.05, 1.2 + guc * 1.6, 3600, 3550, { ses: 0.22, atak: 0.05 });
  }

  // vuruş onayı: kısa çıtırtı + etli tok ses + işaret tınısı (kafada parlak "dink")
  vurus(kafa) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 1.05);
    this._gurultu(h, t, 0.012, { tip: 'highpass', f: 4200, ses: 0.7, atak: 0.0005 });
    this._gurultu(h, t, 0.075, { tip: 'lowpass', f: 900, f2: 260, ses: 0.75, atak: 0.001 });
    this._ton(h, t, 0.06, 240, 110, { ses: 0.5, atak: 0.001 });
    if (kafa) {
      this._ton(h, t + 0.005, 0.32, 2350, 2300, { tip: 'triangle', ses: 0.38 });
      this._ton(h, t + 0.005, 0.24, 3520, 3480, { ses: 0.18 });
      this._gurultu(h, t, 0.03, { tip: 'bandpass', f: 2600, q: 3, ses: 0.5 });
    } else this._ton(h, t + 0.004, 0.07, 1900, 1750, { tip: 'triangle', ses: 0.16 });
  }

  et(poz) { // mermi vücuda giriş sesi (diğer oyuncular)
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.6);
    this._gurultu(h, t, 0.07, { tip: 'bandpass', f: 700, q: 1.2, f2: 250, ses: 0.8 });
  }

  sekme(poz) {
    if (!this.ctx || Math.random() < 0.5) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.2);
    this._gurultu(h, t, 0.06, { tip: 'bandpass', f: 2500, q: 3, ses: 0.6 });
  }

  adim(poz = null, ses = 0.3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, ses);
    this._gurultu(h, t, 0.07, { tip: 'lowpass', f: 380 + Math.random() * 200, ses: 0.9, atak: 0.004 });
    this._gurultu(h, t + 0.01, 0.04, { tip: 'bandpass', f: 1800 + Math.random() * 600, q: 1.5, ses: 0.15 });
  }

  yereDus() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.5);
    this._gurultu(h, t, 0.12, { tip: 'lowpass', f: 300, ses: 1 });
  }

  hasarAl() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.7);
    this._ton(h, t, 0.16, 120, 60, { ses: 0.8 });
    this._gurultu(h, t, 0.1, { tip: 'bandpass', f: 600, q: 1, ses: 0.5 });
  }

  kalp(t0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.55);
    this._ton(h, t, 0.12, 62, 48, { ses: 1 });
    this._ton(h, t + 0.2, 0.14, 55, 42, { ses: 0.75 });
  }

  seri() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.35);
    [523, 659, 784, 1046].forEach((f, i) => this._ton(h, t + i * 0.07, 0.25, f, f, { tip: 'triangle', ses: 0.5 }));
  }

  dogus() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.3);
    this._ton(h, t, 0.35, 330, 660, { tip: 'triangle', ses: 0.4, atak: 0.05 });
  }

  tik() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.25);
    this._ton(h, t, 0.05, 1200, 1100, { tip: 'square', ses: 0.15 });
  }

  // silaha göre ateş sesi
  silahSesi(tur, poz = null, uzaklik = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, boguk = uzaklik > 20;
    const h = this._cikis(poz, poz ? 0.9 : 0.75);
    const G = (sure, o) => this._gurultu(h, t, sure, o), T = (sure, f1, f2, o) => this._ton(h, t, sure, f1, f2, o);
    const yanki = (sure, ses = 0.18, f = 600) => { if (!poz) this._gurultu(h, t + 0.03, sure, { tip: 'bandpass', f, q: 0.6, ses, atak: 0.02 }); };
    switch (tur) {
      case 'tabancaKalin': G(0.08, { tip: 'highpass', f: boguk ? 800 : 1700, ses: 0.8, atak: 0.001 }); G(0.26, { tip: 'lowpass', f: 1800, f2: 220, ses: 1.1, atak: 0.001 }); T(0.16, 130, 40, { ses: 1, atak: 0.001 }); yanki(0.4); break;
      case 'tufek': G(0.07, { tip: 'highpass', f: boguk ? 900 : 2600, ses: 1, atak: 0.001 }); G(0.32, { tip: 'lowpass', f: 2600, f2: 200, ses: 1.1, atak: 0.001 }); T(0.18, 140, 38, { ses: 1, atak: 0.001 }); yanki(0.6, 0.24); break;
      case 'tufekAgir': case 'keskin': G(0.08, { tip: 'highpass', f: boguk ? 900 : 3000, ses: 1.1, atak: 0.001 }); G(0.45, { tip: 'lowpass', f: 2400, f2: 120, ses: 1.25, atak: 0.001 }); T(0.26, 110, 30, { ses: 1.2, atak: 0.001 }); yanki(tur === 'keskin' ? 1.3 : 0.9, 0.3, 420); break;
      case 'smgEski': case 'smg': G(0.05, { tip: 'highpass', f: boguk ? 900 : 2000, ses: 0.7, atak: 0.001 }); G(0.12, { tip: 'lowpass', f: 2200, f2: 400, ses: 0.8, atak: 0.001 }); T(0.07, tur === 'smg' ? 190 : 160, 60, { ses: 0.7, atak: 0.001 }); break;
      case 'taarruz': G(0.06, { tip: 'highpass', f: boguk ? 900 : 2300, ses: 0.85, atak: 0.001 }); G(0.16, { tip: 'lowpass', f: 2400, f2: 300, ses: 0.95, atak: 0.001 }); T(0.1, 150, 50, { ses: 0.85, atak: 0.001 }); yanki(0.3, 0.12); break;
      case 'pompali': G(0.1, { tip: 'highpass', f: boguk ? 700 : 1500, ses: 1, atak: 0.001 }); G(0.4, { tip: 'lowpass', f: 1600, f2: 100, ses: 1.35, atak: 0.001 }); T(0.24, 90, 30, { ses: 1.3, atak: 0.001 }); yanki(0.7, 0.26, 380); break;
      case 'lazer': T(0.14, 1900, 380, { tip: 'sawtooth', ses: 0.22, atak: 0.002 }); T(0.12, 950, 300, { tip: 'square', ses: 0.1, atak: 0.002 }); G(0.05, { tip: 'bandpass', f: 4200, q: 3, ses: 0.25 }); break;
      case 'plazma': T(0.22, 420, 70, { ses: 0.7, atak: 0.003 }); T(0.18, 900, 200, { tip: 'triangle', ses: 0.25 }); G(0.15, { tip: 'bandpass', f: 900, q: 1.5, f2: 300, ses: 0.4 }); break;
      case 'ray': T(0.5, 2600, 120, { tip: 'sawtooth', ses: 0.35, atak: 0.001 }); G(0.08, { tip: 'highpass', f: 3000, ses: 1, atak: 0.001 }); G(0.5, { tip: 'lowpass', f: 1500, f2: 100, ses: 0.8, atak: 0.002 }); T(0.3, 90, 30, { ses: 1, atak: 0.001 }); break;
      case 'blaster': T(0.18, 700, 90, { tip: 'square', ses: 0.3, atak: 0.002 }); G(0.22, { tip: 'lowpass', f: 1800, f2: 200, ses: 1, atak: 0.001 }); T(0.2, 120, 40, { ses: 0.9, atak: 0.001 }); break;
      case 'yay': T(0.12, 210, 140, { tip: 'triangle', ses: 0.55, atak: 0.002 }); G(0.08, { tip: 'bandpass', f: 1200, q: 2, ses: 0.35 }); this._gurultu(h, t + 0.02, 0.25, { tip: 'bandpass', f: 600, f2: 2400, q: 1, ses: 0.25, atak: 0.05 }); break;
      case 'arbalet': T(0.08, 160, 90, { tip: 'triangle', ses: 0.7, atak: 0.001 }); G(0.07, { tip: 'lowpass', f: 900, ses: 0.9, atak: 0.001 }); G(0.05, { tip: 'bandpass', f: 2400, q: 3, ses: 0.5 }); break;
      case 'firlat': this._gurultu(h, t, 0.3, { tip: 'bandpass', f: 400, f2: 1600, q: 1, ses: 0.5, atak: 0.06 }); break;
      default: this.ates(poz, uzaklik);
    }
  }

  savur(agir = false, enerji = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.45);
    this._gurultu(h, t, agir ? 0.32 : 0.18, { tip: 'bandpass', f: agir ? 350 : 700, f2: agir ? 1400 : 2600, q: 1.2, ses: 0.7, atak: 0.04 });
    if (enerji) this._ton(h, t, 0.35, 160, 90, { tip: 'sawtooth', ses: 0.18, atak: 0.03 });
  }

  yakinIsabet(poz, keskin = true) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.8);
    this._gurultu(h, t, 0.12, { tip: 'lowpass', f: 900, ses: 1, atak: 0.002 });
    this._ton(h, t, 0.1, 140, 60, { ses: 0.7 });
    if (keskin) this._gurultu(h, t, 0.08, { tip: 'bandpass', f: 2600, q: 2, ses: 0.5 });
  }

  blok(poz) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.7);
    for (const f of [1850, 2790, 4100]) this._ton(h, t, 0.5, f, f * 0.98, { tip: 'triangle', ses: 0.22 });
    this._gurultu(h, t, 0.05, { tip: 'highpass', f: 3000, ses: 0.6 });
  }

  ping() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.05, h = this._cikis(null, 0.4);
    this._ton(h, t, 0.6, 2700, 2650, { tip: 'triangle', ses: 0.5 }); this._ton(h, t, 0.4, 5400, 5300, { ses: 0.15 });
  }

  kurma(poz = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.5);
    this._gurultu(h, t + 0.12, 0.05, { tip: 'bandpass', f: 1600, q: 3, ses: 0.8 });
    this._gurultu(h, t + 0.42, 0.06, { tip: 'bandpass', f: 2200, q: 3, ses: 0.9 });
  }

  pompa(poz = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.6);
    this._gurultu(h, t + 0.05, 0.07, { tip: 'bandpass', f: 900, q: 2, ses: 0.9 });
    this._gurultu(h, t + 0.22, 0.07, { tip: 'bandpass', f: 1300, q: 2, ses: 1 });
  }

  fisek() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.45);
    this._gurultu(h, t, 0.05, { tip: 'bandpass', f: 1400, q: 3, ses: 0.8 });
  }

  germe() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.25);
    this._ton(h, t, 0.35, 90, 140, { tip: 'sawtooth', ses: 0.08, atak: 0.1 });
    this._gurultu(h, t, 0.3, { tip: 'bandpass', f: 800, q: 4, ses: 0.15, atak: 0.1 });
  }

  isiKilit() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.6);
    this._gurultu(h, t, 1.6, { tip: 'highpass', f: 2500, ses: 0.5, atak: 0.05 });
    this._ton(h, t, 0.3, 600, 200, { tip: 'square', ses: 0.12 });
  }

  sarjBasla() {
    if (!this.ctx) return null;
    const c = this.ctx, t = c.currentTime, h = this._cikis(null, 0.3);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(1800, t + 1.0);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.9);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000;
    o.connect(f); f.connect(g); g.connect(h); o.start(t);
    return { dur: () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.05); o.stop(c.currentTime + 0.08); } catch { } } };
  }

  atilma() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.5);
    this._gurultu(h, t, 0.3, { tip: 'bandpass', f: 300, f2: 3000, q: 1, ses: 0.7, atak: 0.02 });
    this._ton(h, t, 0.3, 120, 600, { tip: 'sawtooth', ses: 0.15 });
  }

  sicrama(poz = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.6);
    this._gurultu(h, t, 0.4, { tip: 'lowpass', f: 1400, f2: 300, ses: 0.9, atak: 0.01 });
    this._gurultu(h, t + 0.05, 0.3, { tip: 'bandpass', f: 2500, q: 1, ses: 0.3 });
  }

  plazmaPatla(poz) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.8);
    this._ton(h, t, 0.35, 240, 50, { ses: 0.9 });
    this._gurultu(h, t, 0.3, { tip: 'lowpass', f: 2000, f2: 200, ses: 0.7 });
    this._ton(h, t, 0.2, 1200, 300, { tip: 'triangle', ses: 0.2 });
  }

  saplan(poz) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(poz, 0.5);
    this._gurultu(h, t, 0.06, { tip: 'bandpass', f: 1100, q: 2, ses: 0.8 });
    this._ton(h, t, 0.12, 260, 180, { tip: 'triangle', ses: 0.3 });
  }

  gerisayim(son = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.35);
    this._ton(h, t, son ? 0.5 : 0.15, son ? 1320 : 880, son ? 1320 : 880, { tip: 'triangle', ses: 0.5 });
  }

  sohbet() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, h = this._cikis(null, 0.2);
    this._ton(h, t, 0.08, 1500, 1500, { ses: 0.3 }); this._ton(h, t + 0.07, 0.1, 2000, 2000, { ses: 0.25 });
  }
}
