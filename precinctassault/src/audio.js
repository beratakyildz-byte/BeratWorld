// All sounds are synthesized, so the game ships without audio files.
import { UNITS, MECH, HAZARD } from './config.js';
import { seenBy } from './sim/combat.js';
import { Music, intensityOf, dangerOf } from './music.js';

const RAPID = new Set(['autocannon', 'towerGun', 'flak', 'viperGun', 'dreadGun', 'repairGun']), MISSILE = new Set(['baseMissile', 'missile','towerMissile', 'viperMissile', 'phantomMissile']);
// The air of a battlefield: one loop of noise through several filters. beds: filter type, Hz, resonance. gust: share of a bed that swells and fades.
// Loud enough to feel the storm, but quieter than the music and far below any shot. map: always there. weather: comes on top while a storm of that kind blows. lava: reach in metres and the levels right beside it. horn, thunder, bubble: shortest and longest time in seconds between two of them. every: seconds between two updates.
const AMBIENT = {
  every: 0.2, horn: [26, 50], thunder: [13, 32], bubble: [0.2, 0.8],
  beds: { wind: ['bandpass', 380, 0.6], howl: ['bandpass', 820, 6], patter: ['highpass', 4200, 0.4], pour: ['lowpass', 520, 0.4], rumble: ['lowpass', 70, 0.8], sea: ['lowpass', 380, 0.4], hum: ['bandpass', 118, 9], boil: ['lowpass', 170, 2] }, gust: { wind: 0.6, howl: 0.95, sea: 0.75, rumble: 0.4, boil: 0.4 },
  map: { desert: { wind: 0.14 }, industrial: { hum: 1.4, rumble: 0.35 }, arctic: { wind: 0.22, howl: 0.08 }, city: { hum: 1.1, pour: 0.1 }, volcanic: { rumble: 0.4 }, island: { sea: 0.35, wind: 0.06 } },
  weather: { sand: { wind: 0.33, howl: 0.2, patter: 0.006 }, snow: { wind: 0.24, howl: 0.28 }, rain: { patter: 0.022, pour: 0.2, wind: 0.06 }, ash: { rumble: 0.32, wind: 0.09, patter: 0.004 }, fog: { sea: 0.2, wind: 0.05 } },
  lava: { reach: 44, boil: 1, patter: 0.004 },
};
// bed: static while somebody talks. duck: share of the music that is left meanwhile.
const RADIO = { bed: 0.035, duck: 0.55 };
// Limiter behind the compressor: untouched up to the knee, never above 1. The curve covers -2..2.
const KNEE = 0.75, LIMIT = Float32Array.from({ length: 2049 }, (_, i) => { const x = (i / 1024 - 1) * 2, a = Math.abs(x); return a < KNEE ? x : Math.sign(x) * (KNEE + 0.23 * Math.tanh((a - KNEE) / 0.23)); });

export class Audio {
  constructor() { this.ctx = null; this.volume = 0.6; this.volumes = { master: 0.6, music: 0.7, radio: 0.8 }; this.last = {}; this.music = new Music(); this.music.volume = this.volumes.music; this.mood = {}; this.moodIn = 0; this.airAt = -9; this.calls = {}; this.voice = null; }
  start() { // must follow a user gesture
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext; if (!C) return;
    const c = (this.ctx = new C()), bus = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
    // Effects (out), music and radio meet in the master volume. Behind it loud guns push the music down by themselves.
    this.master = bus(this.volume); this.out = bus(1); this.musicBus = bus(1); this.radioBus = bus(this.volumes.radio); for (const b of [this.out, this.musicBus, this.radioBus]) b.connect(this.master);
    const comp = c.createDynamicsCompressor(), half = bus(0.5), limit = c.createWaveShaper(); limit.curve = LIMIT; this.master.connect(comp).connect(half).connect(limit).connect(c.destination);
    const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Mech engine: one looping voice whose pitch and level follow the movement.
    this.eng = c.createOscillator(); this.eng.type = 'sawtooth'; this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 160; this.engG = c.createGain(); this.engG.gain.value = 0;
    this.eng.connect(this.engF).connect(this.engG).connect(this.out); this.eng.start();
    this.wind = c.createBufferSource(); this.wind.buffer = n; this.wind.loop = true; this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 500; this.windG = c.createGain(); this.windG.gain.value = 0;
    this.wind.connect(this.windF).connect(this.windG).connect(this.out); this.wind.start();
    // Engines of the closest vehicle of each kind: tracks, rotors and jets sound different.
    const loop = (freq, q, type, chop) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = n; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); if (chop) { const a = c.createGain(), l = c.createOscillator(), k = c.createGain(); a.gain.value = 0.5; l.frequency.value = chop; k.gain.value = 0.5; l.connect(k).connect(a.gain); l.start(); f.connect(a).connect(g); } else f.connect(g); g.connect(p).connect(this.out); s.start(); return { f, g, p }; };
    this.motors = { tracks: loop(110, 1, 'lowpass', 9), heavy: loop(65, 2, 'lowpass', 5), rotor: loop(420, 0.8, 'bandpass', 13), jet: loop(900, 0.6, 'bandpass'), mech: loop(150, 3, 'lowpass', 7), drone: loop(1700, 6, 'bandpass', 60) };
    this.bed = this.filtered('bandpass', 1700, 1, this.radioBus); this.music.start(c, this.musicBus);
  }
  // Endless noise through a filter, silent until its gain is raised.
  filtered(type, freq, q, to) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.7 + Math.random() * 0.2; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(to); s.start(); return g; }
  setVolume(v) { this.volume = this.volumes.master = v; if (this.master) this.master.gain.value = v; }
  /** Volumes 0..1 of everything together, of the music and of the radio. Whatever is left out stays as it is. */
  setVolumes({ master, music, radio } = {}) {
    if (master !== undefined) this.setVolume(master);
    if (music !== undefined) { this.volumes.music = music; this.music.setVolume(music); }
    if (radio !== undefined) { this.volumes.radio = radio; if (this.radioBus) this.radioBus.gain.value = radio; }
  }
  suspend(on) { if (on && this.voice) this.voice.stop(); if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
  /** Lets the music follow the battle. Call every frame in every state. state: 'menu', 'playing', 'paused', 'ending' or 'over'. */
  score(dt, w, state) {
    if (!this.ctx) return; this.moodIn -= dt; const M = this.mood;
    if (this.moodIn <= 0 || M.state !== state) { this.moodIn = 0.2; M.state = state; M.map = w && w.map.id; M.intensity = intensityOf(w); M.danger = dangerOf(w); M.winner = w && w.over ? w.over.winner : undefined; }
    this.music.update(dt, M);
  }
  /** Opens or closes the radio: a short squelch and static, the music steps back meanwhile. silent: without the squelch. */
  radioClick(open, silent = false) {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.bed.gain.setTargetAtTime(open ? RADIO.bed : 0, t, 0.03); this.musicBus.gain.setTargetAtTime(open ? RADIO.duck : 1, t, open ? 0.12 : 0.5);
    if (silent || this.ctx.state !== 'running') return;
    this.burst(this.radioBus, open ? 0.07 : 0.13, open ? 2600 : 1900, open ? 1700 : 900, 0.12, 'bandpass'); this.tone(this.radioBus, 0.06, open ? 1250 : 820, open ? 1250 : 820, 0.035, 'square');
  }
  /** Wind, rain, sea, city and lava around the listener. Call every frame. on: whether the battlefield can be heard. */
  ambience(w, on) {
    if (!this.ctx) return; const t = this.ctx.currentTime, A = AMBIENT; if (on === this.airOn && t - this.airAt < A.every) return; this.airAt = t; this.airOn = on;
    if (!this.air) { if (!on) return; this.air = Object.fromEntries(Object.entries(A.beds).map(([k, [type, f, q]]) => [k, this.filtered(type, f, q, this.out)])); }
    const own = A.map[w.map.id] || {}, q = w.weather, storm = (q.kind && A.weather[q.kind]) || {}, hot = on ? this.lavaNear(w) : null, near = hot ? hot.k : 0; let i = 0;
    for (const [k, g] of Object.entries(this.air)) { i++; const gust = 0.5 + 0.25 * Math.sin(t * 0.37 + i * 2) + 0.25 * Math.sin(t * 0.91 + i * 5), level = (own[k] || 0) + (storm[k] || 0) * q.level + (A.lava[k] || 0) * near; g.gain.setTargetAtTime(on ? level * (1 - (A.gust[k] || 0) * gust) : 0, t, on ? 0.5 : 0.15); }
    if (!on) return;
    const due = (k) => { const [a, b] = A[k], next = () => (this.calls[k] = t + a + Math.random() * (b - a)); if (this.calls[k] === undefined || t - this.calls[k] > b) { next(); return false; } return t >= this.calls[k] && next() > 0; }; // the first one waits, too
    if (w.map.id === 'island' && due('horn')) this.horn(0.4 + q.level * 0.6);
    if (q.kind === 'rain' && q.level > 0.5 && due('thunder')) this.thunder(0.5);
    if (hot && due('bubble')) { const d = this.dest('bubble', 0.1, hot, A.lava.reach * 1.6); if (d) { const f = 70 + Math.random() * 80; this.tone(d, 0.12 + Math.random() * 0.12, f, f * 2.6, 0.16); } }
  }
  // Closest lava around the listener as { x, z, k }, k: 1 right beside it, or null. Looks at a few rings of points, that is exact enough for the ear.
  lavaNear(w) {
    const T = w.terrain, e = this.ear || w.mech, R = AMBIENT.lava.reach; if (!T.lava) return null;
    for (let r = 0; r < R; r += 7) for (let a = 0; a < 6.28; a += 0.785) { const x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r; if (T.lavaAt(x, z)) return { x, z, k: 1 - r / R }; }
    return null;
  }
  horn(k) { const d = this.dest('horn', 9); if (d) { this.hold(d, 2.2, 98, 0.13 * k, 'triangle'); this.hold(d, 2.2, 147, 0.07 * k, 'triangle'); } }
  thunder(k) { const d = this.dest('thunder', 5); if (d) { this.burst(d, 3.4, 420, 38, 0.5 * k); this.burst(d, 1.2, 1100, 90, 0.25 * k); } }
  engine(mech, on) {
    if (!this.ctx) return; const t = this.ctx.currentTime, sp = Math.hypot(mech.vx, mech.vz), h = mech.morph;
    this.eng.frequency.setTargetAtTime(38 + sp * 0.9 + h * 30, t, 0.1); this.engF.frequency.setTargetAtTime(120 + sp * 9, t, 0.1);
    this.engG.gain.setTargetAtTime(on && mech.alive ? 0.07 + h * 0.05 : 0, t, 0.1); this.windF.frequency.setTargetAtTime(350 + sp * 22, t, 0.1); this.windG.gain.setTargetAtTime(on && mech.alive ? h * (0.05 + sp * 0.003) : 0, t, 0.1);
  }
  vehicles(w, on) {
    if (!this.ctx) return; const t = this.ctx.currentTime, near = {};
    if (on && this.ear) for (const e of w.entities) {
      if (e.kind === 'structure' || e === w.mech || !e.alive || !seenBy(w, 0, e)) continue; // an unseen enemy does not give itself away by its engine
      const k = e.kind === 'mech' ? 'mech' : { gunship: 'rotor', fighter: 'jet', scout: 'drone', breaker: 'heavy', dreadnought: 'heavy' }[UNITS[e.type].ai] || 'tracks', d = Math.hypot(e.x - this.ear.x, e.z - this.ear.z); if (!near[k] || d < near[k].d) near[k] = { d, e };
    }
    const LEVEL = { tracks: 0.5, heavy: 1.1, rotor: 0.42, jet: 0.3, drone: 0.1, mech: 0.9 }, REACH = { tracks: 55, heavy: 90, rotor: 130, jet: 190, drone: 60, mech: 100 }, pace = (e) => (e.kind === 'mech' ? Math.hypot(e.vx, e.vz) / MECH.hover : Math.abs(e.speed) / UNITS[e.type].speed);
    for (const [k, m] of Object.entries(this.motors)) {
      const q = near[k], g = q ? Math.max(0, 1 - q.d / REACH[k]) ** 2 * LEVEL[k] * (0.45 + 0.55 * Math.min(1, pace(q.e))) : 0; m.g.gain.setTargetAtTime(g, t, 0.12);
      if (q && q.d > 3) m.p.pan.setTargetAtTime(((-(q.e.x - this.ear.x) * Math.cos(this.ear.yaw) + (q.e.z - this.ear.z) * Math.sin(this.ear.yaw)) / q.d) * 0.7, t, 0.12);
    }
  }
  // Distance and direction relative to the listener. Returns null when inaudible or throttled.
  dest(key, gap, pos, reach = 220) {
    if (!this.ctx || this.ctx.state !== 'running') return null;
    const t = this.ctx.currentTime; if (t - (this.last[key] || -9) < gap) return null; this.last[key] = t;
    let g = 1, pan = 0;
    if (pos && this.ear) { const dx = pos.x - this.ear.x, dz = pos.z - this.ear.z, d = Math.hypot(dx, dz); g = Math.max(0, 1 - d / reach) ** 2; if (g < 0.01) return null; pan = d > 4 ? ((-dx * Math.cos(this.ear.yaw) + dz * Math.sin(this.ear.yaw)) / d) * 0.7 : 0; }
    const v = this.ctx.createGain(), p = this.ctx.createStereoPanner(); v.gain.value = g; p.pan.value = pan; v.connect(p).connect(this.out); return v;
  }
  burst(to, dur, freq, end, gain, type = 'lowpass') {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + dur);
  }
  tone(to, dur, from, end, gain, type = 'sine', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  // A tone that stays, with soft edges.
  hold(to, dur, freq, gain, type) {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.3); g.gain.setValueAtTime(gain, t + dur - 0.5); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  // Noise that rises to its peak and then dies away.
  swell(to, rise, fall, freq, end, gain, type = 'bandpass') {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + rise);
    g.gain.value = 0; g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(gain, t + rise); g.gain.exponentialRampToValueAtTime(0.001, t + rise + fall); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + rise + fall);
  }
  chime(notes, type = 'triangle', gain = 0.16) { const d = this.dest('chime' + notes[0], 0.3); if (d) notes.forEach((n, i) => this.tone(d, 0.28, n, n, gain, type, i * 0.11)); }
  step(e) { const d = this.dest('step' + e.team, 0.12, e.team ? e : null, 110); if (d) { this.tone(d, 0.16, 85, 38, 0.4); this.burst(d, 0.09, 700, 150, 0.14); } }

  handle(e, w) {
    if (!this.ctx) return; let d; const at = e.team ? e : null; // our own mech is heard from inside, the other one from where it stands
    switch (e.type) {
      case 'fire':
        if (RAPID.has(e.weapon)) { if ((d = this.dest(e.weapon, 0.06, e))) { this.burst(d, 0.09, 2600, 400, 0.24); this.tone(d, 0.07, 190, 70, 0.2, 'square'); } }
        else if (e.weapon === 'plasma' || e.weapon === 'towerPlasma') { if ((d = this.dest('plasma', 0.1, e))) { this.tone(d, 0.35, 900, 90, 0.26, 'sawtooth'); this.burst(d, 0.3, 1800, 150, 0.25); } }
        else if (e.weapon === 'railgun') { if ((d = this.dest('rail', 0.1, e))) { this.tone(d, 0.5, 2400, 120, 0.3, 'sawtooth'); this.burst(d, 0.35, 6000, 500, 0.35, 'bandpass'); this.tone(d, 0.3, 110, 40, 0.4); } }
        else if (e.weapon === 'mortar') { if ((d = this.dest('mortar', 0.1, e))) { this.tone(d, 0.28, 170, 48, 0.6); this.burst(d, 0.2, 700, 120, 0.4); } }
        else if (e.weapon === 'phantomGun' || e.weapon === 'droneGun') { if ((d = this.dest(e.weapon, 0.07, e))) this.tone(d, 0.12, e.weapon === 'droneGun' ? 1800 : 760, 160, 0.16, 'sawtooth'); }
        else if (e.weapon === 'titanCannon') { if ((d = this.dest('titan', 0.06, e, 260))) { this.burst(d, 0.5, 1100, 60, 0.75); this.tone(d, 0.4, 95, 28, 0.7); } }
        else if (e.weapon === 'siegeCannon') { if ((d = this.dest('siege', 0.1, e, 340))) { this.tone(d, 0.6, 130, 26, 0.9); this.burst(d, 0.7, 800, 60, 0.7); } }
        else if (e.weapon === 'dreadCannon') { if ((d = this.dest('dread', 0.08, e, 380))) { this.burst(d, 0.9, 1500, 40, 0.95); this.tone(d, 0.8, 80, 20, 0.95); this.tone(d, 0.25, 420, 60, 0.3, 'sawtooth'); } }
        else if (MISSILE.has(e.weapon)) { if ((d = this.dest('missile', 0.08, e))) this.burst(d, 0.7, 700, 2400, 0.25, 'bandpass'); }
        else if ((d = this.dest('cannon', 0.05, e))) { this.burst(d, 0.35, 1400, 90, 0.55); this.tone(d, 0.25, 120, 36, 0.5); }
        break;
      case 'impact': if (e.water) { if ((d = this.dest('water', 0.07, e, 150))) { this.burst(d, 0.5, 2600, 500, 0.22, 'bandpass'); this.tone(d, 0.18, 240, 70, 0.16); } break; } if ((d = this.dest('impact', 0.07, e, 150))) this.burst(d, 0.22, e.shield ? 3000 : 900, e.shield ? 900 : 120, 0.2, e.shield ? 'bandpass' : 'lowpass'); break;
      case 'blast': if ((d = this.dest('blast', 0.05, e, 420))) { this.burst(d, 1.8, 1700, 40, 1); this.tone(d, 1, 75, 20, 0.95); this.burst(d, 0.12, 6000, 1500, 0.4, 'highpass'); } break;
      case 'propDestroyed': // wood snaps, walls crumble, a bridge groans and falls into the water
        if (e.prop === 'fence') { if ((d = this.dest('fence', 0.05, e, 120))) { this.burst(d, 0.12, 3200, 900, 0.3, 'bandpass'); this.tone(d, 0.06, 520, 190, 0.14, 'square'); } }
        else if (e.prop === 'bridge') { if ((d = this.dest('bridge', 0.1, e, 420))) { this.tone(d, 1.3, 210, 42, 0.4, 'sawtooth'); this.burst(d, 2.6, 900, 40, 1); this.tone(d, 1.2, 60, 20, 0.8, 'sine', 0.5); this.burst(d, 1.6, 2400, 400, 0.4, 'bandpass'); } }
        else if (e.prop === 'container') { if ((d = this.dest('container', 0.08, e, 260))) { [196, 311, 503, 787].forEach((f, i) => this.tone(d, 1.1 - i * 0.2, f, f * 0.97, 0.16 / (1 + i * 0.6), 'triangle', i && 0.01)); this.burst(d, 0.5, 1600, 160, 0.5); this.tone(d, 0.3, 110, 40, 0.4); this.tone(d, 0.5, 233, 226, 0.08, 'triangle', 0.19); } } // sheet metal rings
        else if (e.prop === 'car') { if ((d = this.dest('car', 0.06, e, 200))) { this.burst(d, 0.35, 3000, 700, 0.35, 'bandpass'); this.tone(d, 0.18, 340, 110, 0.13, 'square'); this.tone(d, 0.35, 910, 870, 0.06, 'triangle', 0.05); } }
        else if (e.prop !== 'fuel' && (d = this.dest('crumble', 0.06, e, 260))) { this.burst(d, 1.1, 1100, 90, 0.6); this.burst(d, 0.5, 2600, 500, 0.25, 'bandpass'); }
        break;
      case 'stage': if (e.unit !== 'barrier' && (d = this.dest('stage', 0.15, e, 300))) { this.tone(d, 0.5, 320, 90, 0.16 + e.stage * 0.04, 'sawtooth'); this.burst(d, 0.35 + e.stage * 0.15, 2000, 120, 0.3 + e.stage * 0.08); } break; // plates tear off
      case 'barrierDown': if ((d = this.dest('barrier', 0.2, e, 220))) this.tone(d, 0.6, 900, 60, 0.2, 'sawtooth'); break;
      case 'destroyed': if (e.unit === 'barrier') { if ((d = this.dest('barrier', 0.2, e, 260))) { this.tone(d, 0.7, 1200, 50, 0.25, 'sawtooth'); this.burst(d, 0.5, 5200, 700, 0.35, 'bandpass'); } break; } if ((d = this.dest('boom', 0.05, e, 420))) { const big = e.kind === 'structure'; this.burst(d, big ? 2.2 : 1.2, 1300, 45, 0.95); this.tone(d, big ? 1.4 : 0.7, 90, 24, 0.8); } break;
      case 'ability': if ((d = this.dest('ability', 0.1, at, 260))) { this.tone(d, 0.9, 260, 28, 0.7); this.burst(d, 0.8, 2200, 70, 0.6); } break;
      case 'transform': if ((d = this.dest('transform', 0.1, at, 150))) { this.tone(d, 0.9, e.mode === 'hover' ? 90 : 260, e.mode === 'hover' ? 280 : 80, 0.14, 'sawtooth'); [0, 0.25, 0.6].forEach((t) => this.tone(d, 0.06, 1300, 500, 0.12, 'square', t)); } break;
      case 'melee': if ((d = this.dest('melee', 0.1, at, 120))) { this.burst(d, 0.35, 900, 3600, 0.35, 'bandpass'); this.tone(d, 0.35, 180, 420, 0.12, 'sawtooth'); } break;
      case 'meleeHit': if ((d = this.dest('meleeHit', 0.1, at, 180))) { this.burst(d, 0.4, 5200, 500, 0.45); this.tone(d, 0.3, 300, 60, 0.45, 'square'); } break;
      case 'land': if ((d = this.dest('land', 0.1, at, 120))) { this.tone(d, 0.25, 90, 30, 0.6); this.burst(d, 0.2, 700, 100, 0.3); } break;
      case 'mechHit': if (e.team === 0 && (d = this.dest('hit', 0.09))) this.tone(d, 0.1, 420, 160, 0.13, 'square'); break;
      case 'hitmark': if (e.team === 0 && (d = this.dest('mark', 0.05))) this.tone(d, 0.05, e.kill ? 700 : 1500, e.kill ? 1400 : 1200, 0.05); break;
      case 'captured': this.chime(e.team === 0 ? [392, 523, 659, 784] : [392, 311, 233]); break;
      case 'megaStart': this.siren(2); break;
      case 'spotted': if (e.team === 0) this.chime([988, 1318, 988], 'sine', 0.09); break;
      case 'deployed': if (UNITS[e.unit].limit) this.siren(3); else if (e.team === 0) this.chime([440, 587]); break;
      case 'queued': if (e.team === 0) this.chime([660], 'sine', 0.1); break;
      case 'projectStart': case 'repairStart': if (e.team === 0 && (d = this.dest('weld', 0.2))) { this.burst(d, 0.5, 5200, 2600, 0.14, 'bandpass'); this.tone(d, 0.14, 330, 440, 0.1, 'square'); } break;
      case 'rebuilt': case 'refitted': if (e.team === 0) this.chime([523, 659, 880]); break;
      case 'shieldDown': this.chime(e.team === 0 ? [880, 620, 880, 620] : [523, 784], 'square', 0.08); break;
      case 'ventWarn': if ((d = this.dest('vent' + e.x + e.z, 1, e, 150))) { this.swell(d, HAZARD.vent.warn - 0.1, 0.4, 420, 2400, 0.3); this.swell(d, HAZARD.vent.warn, 0.4, 60, 170, 0.8, 'lowpass'); } break; // a key for every crack: many open at the same moment, and the closest one counts
      case 'erupt': if ((d = this.dest('erupt' + e.x + e.z, 1, e, 340))) { this.burst(d, 1.7, 1400, 45, 0.9); this.tone(d, 0.9, 85, 24, 0.8); this.burst(d, 1.1, 900, 2600, 0.2, 'bandpass'); } break;
      case 'weather': if ((d = this.dest('weather', 3))) { if (e.on) { this.swell(d, 2.6, 2.4, 220, 800, 0.3); if (e.kind === 'rain') this.thunder(0.8); else if (e.kind === 'fog') this.horn(1); else if (e.kind === 'ash') this.swell(d, 2, 3, 50, 110, 0.8, 'lowpass'); } else this.swell(d, 0.8, 3, 600, 220, 0.12); } break;
      case 'timeLeft': if ((d = this.ticks = this.dest('clock', 2))) { const n = e.seconds > 60 ? 4 : e.seconds > 10 ? 6 : 10, gap = e.seconds > 10 ? 0.5 : 1; for (let i = 0; i < n; i++) { this.tone(d, 0.05, i % 2 ? 1500 : 1900, i % 2 ? 1400 : 1750, 0.08, 'square', i * gap); this.tone(d, 0.09, 160, 90, 0.16, 'sine', i * gap); } this.tone(d, 1.4, 587, 584, 0.1, 'triangle', e.seconds > 10 ? n * gap : 0); } break; // like a clock, the last seconds one by one
      case 'over': if (this.ticks) this.ticks.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); this.chime(e.winner === 0 ? [392, 523, 659, 784, 1046] : e.winner === 1 ? [392, 349, 294, 220] : [392, 392, 330, 392], 'triangle', 0.25); break;
    }
  }
  siren(n) { const d = this.dest('siren', 2); if (d) for (let i = 0; i < n; i++) { this.tone(d, 0.9, 110, 220, 0.3, 'sawtooth', i * 1.05); this.tone(d, 0.9, 55, 110, 0.35, 'square', i * 1.05); } }
  lockOn(on) { const d = this.dest('lock', 0.05); if (d) [0, 0.07].forEach((t, i) => this.tone(d, 0.06, on === !!i ? 1500 : 1000, on === !!i ? 1500 : 1000, 0.09, 'square', t)); }
  alarm() { const d = this.dest('alarm', 2.5); if (d) for (let i = 0; i < 3; i++) this.tone(d, 0.3, 620, 440, 0.1, 'square', i * 0.42); }
}
