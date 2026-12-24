/* Lezzet Dünyası — sesler ve hafif müzik (WebAudio ile üretilir, dosya gerekmez) */
(function (kok) {
'use strict';
const S = { acik: true, muzikAcik: true, ctx: null, ana: null, sfx: null, muz: null, gurultu: null, cizirtiG: null, fokurG: null };

S.baslat = function () {
  if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const c = S.ctx = new AC();
  S.ana = c.createGain(); S.ana.gain.value = 0.9; S.ana.connect(c.destination);
  S.sfx = c.createGain(); S.sfx.gain.value = S.acik ? 0.55 : 0; S.sfx.connect(S.ana);
  S.muz = c.createGain(); S.muz.gain.value = S.muzikAcik ? 0.16 : 0; S.muz.connect(S.ana);
  // gürültü tamponu
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  S.gurultu = b;
  // sürekli cızırtı (ızgara) ve fokurdama (fritöz)
  const kaynak = (fr, q, tip) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = tip || 'bandpass'; f.frequency.value = fr; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(S.sfx); s.start(); return g; };
  S.cizirtiG = kaynak(5200, 0.7, 'highpass');
  S.fokurG = kaynak(420, 2.5);
  if (S.bekleyenMuzik) { const m = S.bekleyenMuzik; S.bekleyenMuzik = null; S.muzik(m); }
};
S.ayarla = function (ses, muzik) {
  S.acik = ses; S.muzikAcik = muzik;
  if (!S.ctx) return;
  const t = S.ctx.currentTime;
  S.sfx.gain.setTargetAtTime(ses ? 0.55 : 0, t, 0.05);
  S.muz.gain.setTargetAtTime(muzik ? 0.16 : 0, t, 0.1);
};
S.mutfak = function (izgara, fritoz) { // sürekli seslerin seviyesi
  if (!S.ctx) return;
  const t = S.ctx.currentTime;
  S.cizirtiG.gain.setTargetAtTime(Math.min(0.06, izgara * 0.018), t, 0.2);
  S.fokurG.gain.setTargetAtTime(Math.min(0.08, fritoz * 0.035), t, 0.2);
};

function ton(frek, sure, tip, ses, baslangic, bitisFrek, hedef) {
  const c = S.ctx; if (!c) return;
  const t = c.currentTime + (baslangic || 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = tip || 'sine'; o.frequency.setValueAtTime(frek, t);
  if (bitisFrek) o.frequency.exponentialRampToValueAtTime(bitisFrek, t + sure);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses || 0.3, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g); g.connect(hedef || S.sfx); o.start(t); o.stop(t + sure + 0.05);
}
function gur(sure, frek, q, ses, baslangic, tip, bitisFrek) {
  const c = S.ctx; if (!c) return;
  const t = c.currentTime + (baslangic || 0);
  const s = c.createBufferSource(); s.buffer = S.gurultu;
  const f = c.createBiquadFilter(); f.type = tip || 'bandpass'; f.frequency.setValueAtTime(frek, t); f.Q.value = q || 1;
  if (bitisFrek) f.frequency.exponentialRampToValueAtTime(bitisFrek, t + sure);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses || 0.3, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  s.connect(f); f.connect(g); g.connect(S.sfx); s.start(t, Math.random()); s.stop(t + sure + 0.05);
}

const SESLER = {
  tik: () => ton(900, 0.06, 'triangle', 0.2),
  koy: () => { ton(520, 0.09, 'sine', 0.3, 0, 260); gur(0.05, 2000, 1, 0.08); },
  pop: () => ton(700, 0.12, 'sine', 0.3, 0, 1300),
  cizz: () => { gur(0.5, 6000, 0.6, 0.12, 0, 'highpass'); ton(300, 0.08, 'sine', 0.2, 0, 150); },
  ding: () => { ton(1318, 0.5, 'sine', 0.18); ton(1976, 0.35, 'sine', 0.08); },
  ding2: () => { ton(1046, 0.3, 'sine', 0.15); ton(1568, 0.25, 'sine', 0.07, 0.05); },
  uyari: () => { gur(0.25, 3000, 3, 0.15); ton(440, 0.12, 'square', 0.06); ton(440, 0.12, 'square', 0.06, 0.18); },
  yandi: () => { gur(0.6, 800, 0.8, 0.25, 0, 'lowpass', 200); ton(200, 0.3, 'sawtooth', 0.08, 0, 90); },
  servis: () => { ton(660, 0.12, 'triangle', 0.25); ton(990, 0.2, 'triangle', 0.22, 0.09); },
  mutlu: () => { ton(784, 0.1, 'sine', 0.15); ton(1046, 0.18, 'sine', 0.15, 0.08); },
  kombo: (n) => { const b = [523, 659, 784, 1046, 1318, 1568]; for (let i = 0; i < Math.min(6, (n || 2) + 1); i++) ton(b[i], 0.12, 'triangle', 0.18, i * 0.06); },
  para: () => { ton(1568, 0.08, 'square', 0.07); ton(2093, 0.18, 'square', 0.06, 0.06); ton(2637, 0.15, 'sine', 0.08, 0.06); },
  olmaz: () => { ton(196, 0.14, 'square', 0.1); ton(165, 0.16, 'square', 0.08, 0.1); },
  kizgin: () => { ton(330, 0.15, 'sawtooth', 0.1, 0, 220); ton(220, 0.25, 'sawtooth', 0.09, 0.14, 140); },
  dogra: () => { gur(0.06, 2500, 2, 0.3); ton(180, 0.05, 'sine', 0.25, 0, 90); },
  sar: () => gur(0.3, 1500, 0.8, 0.18, 0, 'bandpass', 4000),
  ac: () => { ton(140, 0.12, 'sine', 0.3, 0, 90); gur(0.08, 600, 1, 0.12); },
  kapi: () => { ton(1319, 0.35, 'sine', 0.12); ton(1047, 0.45, 'sine', 0.12, 0.16); },
  dok: () => gur(0.35, 900, 1.5, 0.12, 0, 'bandpass', 500),
  firin: () => { gur(0.4, 400, 0.7, 0.2, 0, 'lowpass', 1200); ton(110, 0.3, 'sine', 0.15); },
  cop: () => { gur(0.15, 1200, 1, 0.2); ton(150, 0.12, 'square', 0.06); },
  kaybet: () => { [523, 466, 415, 349].forEach((f, i) => ton(f, 0.3, 'triangle', 0.18, i * 0.18)); },
  zafer: () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => ton(f, i === 5 ? 0.6 : 0.16, 'triangle', 0.22, i * 0.12)); },
  yildiz: (n) => { const f = [784, 988, 1318][Math.min(2, (n || 1) - 1)]; ton(f, 0.3, 'sine', 0.22); ton(f * 1.5, 0.3, 'sine', 0.1, 0.05); },
  ipucu: () => { ton(880, 0.12, 'sine', 0.12); ton(1175, 0.18, 'sine', 0.12, 0.1); },
  satinal: () => { ton(784, 0.1, 'triangle', 0.2); ton(1175, 0.12, 'triangle', 0.2, 0.08); ton(1568, 0.25, 'triangle', 0.18, 0.16); para(); },
  terfi: () => { [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => ton(f, i === 6 ? 0.9 : 0.18, 'triangle', 0.24, i * 0.14)); },
};
function para() { SESLER.para(); }
S.cal = function (ad, ek) { if (!S.ctx || !S.acik) return; const f = SESLER[ad]; if (f) try { f(ek); } catch (e) {} };

// ------------------------------------------------------------------ müzik
const NOTA = n => 440 * Math.pow(2, (n - 69) / 12);
const PARCALAR = {
  menu: { bpm: 88, kok: 55, olcek: [0, 2, 4, 7, 9], akor: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], ses: 'sine', bas: 'triangle' },
  burger: { bpm: 108, kok: 60, olcek: [0, 2, 4, 7, 9], akor: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], ses: 'triangle', bas: 'triangle', swing: 0.12 },
  doner: { bpm: 96, kok: 62, olcek: [0, 1, 4, 5, 7, 8, 10], akor: [[0, 4, 7], [0, 4, 7], [-2, 1, 5], [0, 4, 7]], ses: 'triangle', bas: 'sine' },
  pide: { bpm: 100, kok: 65, olcek: [0, 2, 4, 5, 7, 9], akor: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], ses: 'square', bas: 'triangle' },
};
let calan = null, zamanlayici = null;
S.muzik = function (ad) {
  if (!S.ctx) { S.bekleyenMuzik = ad; return; }
  if (calan && calan.ad === ad) return;
  calan = { ad, p: PARCALAR[ad] || PARCALAR.menu, adim: 0, sonraki: S.ctx.currentTime + 0.1 };
  if (!zamanlayici) zamanlayici = setInterval(zamanla, 60);
};
S.muzikDur = function () { calan = null; };
function nota(frek, t, sure, tip, ses, filtre) {
  const c = S.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = tip; o.frequency.setValueAtTime(frek, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ses, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  if (filtre) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(S.muz); o.start(t); o.stop(t + sure + 0.05);
}
function zamanla() {
  if (!calan || !S.ctx) return;
  const c = S.ctx, p = calan.p, on6 = 60 / p.bpm / 4;
  while (calan.sonraki < c.currentTime + 0.25) {
    const a = calan.adim, t = calan.sonraki + ((a % 2) ? (p.swing || 0) * on6 : 0);
    const bar = Math.floor(a / 16) % 8, adimBar = a % 16;
    const akor = p.akor[bar % p.akor.length];
    // bas: 1 ve 3. vuruşta
    if (adimBar === 0 || adimBar === 8) nota(NOTA(p.kok - 24 + akor[0]), t, on6 * 6, p.bas, 0.32, 600);
    if (adimBar === 4 || adimBar === 12) nota(NOTA(p.kok - 12 + akor[0] + 7), t, on6 * 2, p.bas, 0.12, 700);
    // arpej (8'likler)
    if (adimBar % 2 === 0) { const ni = akor[(adimBar / 2) % 3]; nota(NOTA(p.kok + ni), t, on6 * 1.6, 'sine', 0.06); }
    // melodi
    const rnd = ((bar * 131 + adimBar * 17 + (calan.ad.length * 7)) * 2654435761) >>> 0;
    if ((adimBar % 4 === 0 || (rnd % 7 === 0 && adimBar % 2 === 0)) && rnd % 5 !== 0) {
      const o = p.olcek, k = o[(rnd >>> 3) % o.length] + ((rnd >>> 7) % 3 === 0 ? 12 : 0);
      nota(NOTA(p.kok + 12 + k), t, on6 * (adimBar % 4 === 0 ? 3 : 1.5), p.ses, p.ses === 'square' ? 0.035 : 0.07, p.ses === 'square' ? 1800 : null);
    }
    // hafif ritim
    if (adimBar % 4 === 2) { const s = c.createBufferSource(); s.buffer = S.gurultu; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(f); f.connect(g); g.connect(S.muz); s.start(t, Math.random()); s.stop(t + 0.08); }
    calan.adim++; calan.sonraki += on6;
  }
}

kok.SES = S;
})(window);
