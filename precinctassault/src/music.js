// The score of a battle, composed while it plays. Layers come and go with the fight, but only at bar lines and always as a crossfade.
import { PLAYER, NEUTRAL } from './config.js';
import { seenBy } from './sim/combat.js';

// How a battle turns into a number, see intensityOf. fade: seconds until a hit is forgotten. reach: metres around our mech in which visible enemies count.
// foe: each of them, unit: each vehicle in a fight, building: each building under fire, the second number is the limit of all together.
// mech, base, hq, mega, ourMega: these alone lift it to this level. low: health of our headquarters at which danger begins and is complete. calm: seconds without a hit until the danger motif rests.
export const HEAT = { fade: 6, reach: 120, foe: [0.1, 0.3], unit: [0.05, 0.4], building: [0.16, 0.32], mech: 0.26, base: 0.5, hq: 0.8, mega: 0.6, ourMega: 0.34, low: [0.5, 0.2], calm: 60 };

/** 0..1: how hard the battle is being fought, as far as the player can know it. Reads the world, changes nothing. */
export function intensityOf(w) {
  if (!w || w.over) return 0;
  const H = HEAT, m = w.mech, hot = (at) => Math.max(0, 1 - (w.time - at) / H.fade); let foes = 0, units = 0, buildings = 0, base = 0;
  for (const e of w.entities) {
    if (!e.alive || e.team === NEUTRAL) continue;
    const ours = e.team === PLAYER, h = hot(e.lastHit);
    if (e.kind === 'structure') { // everybody knows where buildings are, and only we could be shooting at those of the enemy
      if (e.type === 'hq') base = Math.max(base, H.hq * Math.max(h, hot(e.shieldHit))); else { buildings += H.building[0] * h; if (ours && !e.siteName) base = Math.max(base, H.base * h); }
      continue;
    }
    if (!ours && !seenBy(w, PLAYER, e)) continue; // music must not betray an ambush
    if (e === m) { base = Math.max(base, H.mech * h); continue; }
    units += H.unit[0] * h; if (e.type === 'dreadnought') base = Math.max(base, ours ? H.ourMega : H.mega);
    if (!ours && m.alive) foes += H.foe[0] * Math.max(0, 1 - Math.hypot(e.x - m.x, e.z - m.z) / H.reach);
  }
  const more = Math.min(H.foe[1], foes) + Math.min(H.unit[1], units) + Math.min(H.building[1], buildings);
  return Math.min(1, base + more * (1 - base));
}

/** 0..1: how close our headquarters is to falling. Fades to a third while nobody shoots at it. */
export function dangerOf(w) {
  if (!w || w.over) return 0;
  const q = w.factions[PLAYER].hq, [a, b] = HEAT.low, low = Math.max(0, Math.min(1, (a - q.hp / q.maxHp) / (a - b)));
  return low * Math.max(0.35, 1 - (w.time - q.lastHit) / HEAT.calm);
}

const MINOR = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10];
// One entry per map. root: midi note of the key. chords: steps of the scale, two bars each. pad: wave and cutoff of the chords. pulse, bass, lead: waves. kit: extra percussion sound.
// tune: a phrase over two bars, [sixteenth, steps above the chord, length], answered by the second one. mix: levels that differ from LAYERS.
export const SCORES = {
  menu: { bpm: 92, root: 38, scale: MINOR, chords: [0, 5, 2, 6, 0, 5, 3, 6], pad: ['sawtooth', 760], pulse: 'triangle', bass: 'triangle', lead: 'triangle', kit: 'skin', menu: true, mix: { pad: 1, pulse: 0.7, lead: 1, bass: 0.8, drum: 0.55, hat: 0.5 }, tune: [[[0, 7, 10], [12, 6, 4], [16, 4, 14]], [[0, 9, 6], [6, 8, 6], [12, 7, 4], [16, 7, 14]]] },
  desert: { bpm: 96, root: 38, scale: PHRYGIAN, chords: [0, 1, 0, 5, 0, 3, 1, 0], pad: ['sawtooth', 800], pulse: 'triangle', bass: 'sawtooth', lead: 'triangle', kit: 'skin', tune: [[[0, 7, 8], [8, 8, 3], [11, 7, 5], [18, 4, 12]], [[2, 9, 4], [6, 8, 4], [10, 7, 6], [16, 6, 4], [20, 7, 10]]] },
  industrial: { bpm: 104, root: 36, scale: MINOR, chords: [0, 0, 5, 6, 0, 3, 5, 6], pad: ['sawtooth', 660], pulse: 'square', bass: 'square', lead: 'sawtooth', kit: 'anvil', tune: [[[0, 4, 6], [8, 7, 6], [16, 6, 14]], [[0, 4, 6], [8, 2, 6], [16, 4, 14]]] },
  arctic: { bpm: 92, root: 45, scale: MINOR, chords: [0, 5, 2, 6, 0, 3, 5, 6], pad: ['triangle', 1800], pulse: 'sine', bass: 'triangle', lead: 'sine', kit: 'glass', tune: [[[0, 4, 14], [16, 7, 14]], [[4, 9, 8], [12, 8, 8], [22, 7, 9]]] },
  city: { bpm: 100, root: 42, scale: MINOR, chords: [0, 6, 5, 6, 0, 2, 5, 6], pad: ['sawtooth', 1000], pulse: 'sawtooth', bass: 'sawtooth', lead: 'square', kit: 'glass', tune: [[[0, 7, 6], [6, 4, 6], [14, 6, 4], [18, 4, 12]], [[0, 7, 6], [6, 9, 6], [14, 8, 4], [18, 7, 12]]] },
  volcanic: { bpm: 108, root: 40, scale: PHRYGIAN, chords: [0, 0, 1, 0, 0, 6, 1, 0], pad: ['sawtooth', 600], pulse: 'square', bass: 'sawtooth', lead: 'sawtooth', kit: 'anvil', tune: [[[0, 4, 12], [16, 5, 4], [20, 4, 10]], [[0, 7, 12], [16, 6, 6], [24, 4, 8]]] },
  island: { bpm: 96, root: 43, scale: DORIAN, chords: [0, 3, 0, 6, 0, 2, 3, 6], pad: ['triangle', 1600], pulse: 'triangle', bass: 'triangle', lead: 'triangle', kit: 'skin', tune: [[[0, 4, 6], [8, 6, 6], [16, 7, 12]], [[2, 9, 6], [8, 7, 6], [16, 4, 6], [24, 6, 8]]] },
};
// mix: loudness while calm, in a skirmish and in an assault. filter: type, Hz, resonance. echo: also goes into the echo.
const LAYERS = {
  pad: { mix: [1, 0.8, 0.6], filter: ['lowpass', 480, 0.4] }, pulse: { mix: [0.8, 0.7, 0], filter: ['lowpass', 1700, 0.6], pan: -0.3, echo: true }, lead: { mix: [1, 0.45, 0], filter: ['lowpass', 2400, 0.3], pan: 0.2, echo: true },
  bass: { mix: [0, 0.9, 1], filter: ['lowpass', 440, 0.8] }, drum: { mix: [0, 0.75, 1] }, hat: { mix: [0, 0.7, 1], filter: ['highpass', 6200, 0.5], pan: 0.15 },
  strings: { mix: [0, 0, 1], filter: ['lowpass', 1300, 0.6], pan: 0.3 }, brass: { mix: [0, 0, 1], filter: ['lowpass', 420, 0.7], pan: -0.15, echo: true }, threat: { mix: [0, 0, 0], filter: ['lowpass', 520, 0.8] },
};
// Loudness of one note of each kind, before the layer. total: the whole score, set so that it stays well below the guns.
const GAIN = { pad: 0.042, pulse: 0.1, lead: 0.075, bass: 0.13, kick: 0.27, tom: 0.2, snare: 0.13, snap: 0.13, hat: 0.03, crash: 0.09, kit: 0.022, strings: 0.055, brass: 0.065, threat: 0.09, beat: 0.2, cadence: 0.06, total: 1 };
// heat at which the music steps up to a skirmish and to an assault, and below which it may step down again. stay: bars it holds a level at least. danger: on and off.
const STEP = { up: [0, 0.2, 0.6], down: [0, 0.12, 0.45], stay: [0, 4, 6], danger: [0.45, 0.3], attack: 0.7, release: 7 };
const AHEAD = 0.25, FADE = 0.35, STEPS = 16; // seconds planned ahead (longer than any slow frame), crossfade, sixteenths in a bar

// One character is a sixteenth. Melodic: note of the chord, 3 and up an octave higher. Drums: loudness 1..9. Dot: rest.
const PULSE = ['0.....2...3.....', '0..3......2.....', '..0...2.....3...', '0...2...3...2...', '0.....3.....5...'], REST = '................';
const BASS = [null, ['0.....0...0.....', '0..0......0.0...', '0.....0.0...2...', '0...0.....0..2..'], ['0.000.000.000.02', '0.0.0.0.0.0.0.3.', '0..00..00..00.2.', '0.00.00.0.00.0.3']];
const DRUMS = [null,
  [{ kick: '7.........5.....', tom: '......3.....4.3.', hat: '..2...2...2...2.' }, { kick: '7.....4...5.....', tom: '....5.......5...', hat: '2.1.2.1.2.1.2.1.' }, { kick: '6..5......6.....', tom: '......4.3.....42', hat: '....3.......3...' }, { kick: '7.......6.......', tom: '...3..3....3..3.', hat: '..3...3...3...3.' }],
  [{ kick: '9...7...9...7...', snare: '....8.......8...', hat: '3.2.3.2.3.2.3.2.' }, { kick: '9..6..6.8..6..6.', snare: '....8.......8..3', hat: '..3...3...3...3.' }, { kick: '9.6...8.9.6...8.', snare: '....8..3....8...', hat: '3.213.213.213.21' }, { kick: '9.....7.8.....7.', snare: '....8.......8.4.', tom: '..4.....4.4.....', hat: '3...3...3...3...' }]];
const FILL = [null, { kick: '7.......5.......', tom: '........4.4.5.56', hat: '..2...2.........' }, { kick: '9...7...9.7.9.9.', snare: '....8...3.4.5678', hat: '3.2.3.2.........' }];
const STRINGS = ['0.0.2.0.0.0.3.2.', '0020002000300020', '0.2.3.2.0.2.3.2.', '3.0.0.2.0.0.3.0.', '00..00..00..0032'];
const STABS = [['8...............', REST, '8..6..8.........', REST], ['8.....6.........', REST, REST, '........5.5.8...'], ['8..8..6.........', REST, '6..6..8.........', REST], [REST, '8.....8.........', REST, '8...6...8.......']];
const THREAT = ['0...0.1.0...0.1.', '0.....0.1.....1.', '0..1..0.....1...'], PULSEBEAT = '7..4............'; // semitone over a held key note, and a heartbeat
// What is heard on top of the chords, changes every eight bars. Long quiet stretches must not tire anybody.
const CALM = [{ pulse: 1 }, { lead: 1 }, {}, { pulse: 1, lead: 1 }, { lead: 1, sparse: 1 }], MENU = [{ lead: 1 }, { lead: 1, bass: '0.........0.....', drum: { tom: '5.........3.....' } }, { pulse: 1, bass: '0.........0.....' }, { pulse: 1, lead: 1, bass: '0.......0.0.....', drum: { tom: '5.......3.4.....', hat: '....2.......2...' } }];
// End of a battle: chords in midi notes with their length in seconds. wait: lets the signal of the end sound first.
const CADENCE = {
  wait: 1, win: [[[32, 44, 51, 56, 60], 1.15], [[34, 46, 53, 58, 62], 1.15], [[36, 48, 55, 60, 64], 4]], lose: [[[38, 45, 53, 57], 1.5], [[34, 46, 50, 53], 1.5], [[31, 43, 50, 58], 1.5], [[26, 38, 45], 3.2]], draw: [[[36, 48, 55, 60], 1.5], [[39, 46, 51, 58], 1.5], [[36, 48, 53, 55], 3.6]],
};

const hz = (m) => 440 * 2 ** ((m - 69) / 12), fold = (m, low) => low + ((((m - low) % 12) + 12) % 12); // fold: the same note within the octave above low
const degree = (S, d) => S.root + 12 * Math.floor(d / 7) + S.scale[((d % 7) + 7) % 7];

// The instruments of one score. Two of them exist only while one score fades into the next.
class Deck {
  constructor(ctx, out, S, noise) {
    this.ctx = ctx; this.noise = noise; this.voices = new Set(); this.out = ctx.createGain(); this.out.connect(out); this.set = {};
    const e = (this.echo = ctx.createDelay(1)), back = (this.back = ctx.createGain()), send = ctx.createGain(); e.delayTime.value = (60 / S.bpm) * 0.75; back.gain.value = 0.36; send.gain.value = 0.42; send.connect(e).connect(back).connect(e); e.connect(this.out);
    for (const [k, L] of Object.entries(LAYERS)) {
      const g = ctx.createGain(); g.gain.value = 0; let into = g, to = this.out;
      if (L.filter) { const f = (into = ctx.createBiquadFilter()); f.type = L.filter[0]; f.frequency.value = k === 'pad' ? S.pad[1] : L.filter[1]; f.Q.value = L.filter[2]; f.connect(g); }
      if (L.pan) { to = ctx.createStereoPanner(); to.pan.value = L.pan; to.connect(this.out); }
      g.connect(to); if (L.echo) g.connect(send); this.set[k] = { into, g, level: 0 };
    }
  }
  fade(k, level, t, tau = FADE) { const L = this.set[k]; if (L.level === level) return; L.level = level; L.g.gain.setTargetAtTime(level, t, tau); }
  // Every sound ends by itself and lets go of its nodes.
  own(src, g, end) { src.stop(end); this.voices.add(src); src.onended = () => { this.voices.delete(src); src.disconnect(); g.disconnect(); }; }
  gate() { const g = this.ctx.createGain(); g.gain.value = 0; return g; } // closed from the start: otherwise the first sample may slip through at full level
  pluck(k, t, midi, dur, gain, type, end = 0, attack = 0.006) {
    const o = this.ctx.createOscillator(), g = this.gate(); o.type = type; o.frequency.setValueAtTime(hz(midi), t); if (end) o.frequency.exponentialRampToValueAtTime(hz(end), t + dur * 0.5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setTargetAtTime(0, t + attack, dur / 4.5); o.connect(g).connect(this.set[k].into); o.start(t); this.own(o, g, t + attack + dur * 1.2);
  }
  // Several notes under one envelope, which saves nodes.
  chord(k, t, notes, dur, gain, type, attack, release) {
    const g = this.gate(); attack = Math.min(attack, dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setValueAtTime(gain, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + release); g.connect(this.set[k].into);
    notes.forEach((n, i) => { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz(n), t); o.detune.value = i % 2 ? 4 : -4; o.connect(g); o.start(t); this.own(o, g, t + dur + release + 0.02); });
  }
  hiss(k, t, dur, gain, from) {
    const s = this.ctx.createBufferSource(), g = this.gate(); s.buffer = this.noise; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, dur / 4.5); s.connect(g).connect(this.set[k].into); s.start(t, from); this.own(s, g, t + dur * 1.2);
  }
  close(t) { this.out.gain.setTargetAtTime(0, t, 0.18); for (const v of this.voices) v.stop(t + 1.3); this.endAt = t + 1.4; }
  release() { this.out.disconnect(); this.back.disconnect(); }
}

export class Music {
  constructor({ seed = 1 } = {}) { this.ctx = null; this.volume = 1; this.dice = seed >>> 0 || 1; this.key = ''; this.deck = null; this.old = []; this.turns = {}; this.heat = 0; this.level = 0; this.threat = false; }
  rng() { this.dice = (Math.imul(this.dice, 1664525) + 1013904223) >>> 0; return (this.dice >>> 8) / 16777216; }
  /** Connects the score to an audio context. out: the node it plays into. Without a context nothing ever happens. */
  start(ctx, out) {
    if (!ctx || this.ctx) return; this.ctx = ctx;
    this.bus = ctx.createGain(); this.bus.gain.value = this.volume * GAIN.total;
    const room = ctx.createBiquadFilter(); room.type = 'peaking'; room.frequency.value = 2200; room.Q.value = 0.6; room.gain.value = -5; this.bus.connect(room).connect(out || ctx.destination); // leaves the range of guns and voices free
    const n = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = this.rng() * 2 - 1;
  }
  /** 0..1, how loud the score is. */
  setVolume(v) { this.volume = v; if (this.ctx) this.bus.gain.setTargetAtTime(v * GAIN.total, this.ctx.currentTime, 0.05); }
  /** Call every frame, also in the menus. info: { state, intensity, danger, map, winner }. */
  update(dt, info) {
    if (!this.ctx || !info) return;
    const now = this.ctx.currentTime, hot = info.intensity || 0; this.heat += (hot - this.heat) * (1 - Math.exp(-dt / (hot > this.heat ? STEP.attack : STEP.release))); this.danger = info.danger || 0;
    this.old = this.old.filter((d) => now < d.endAt || d.release()); // release() returns nothing, so the deck drops out
    const battle = info.state === 'playing' || info.state === 'paused', done = info.state === 'ending' || (info.state === 'over' && this.key === 'end' && now < this.endAt), key = battle ? (SCORES[info.map] && !SCORES[info.map].menu ? info.map : 'desert') : done ? 'end' : 'menu';
    if (key !== this.key) this.swap(key, info, now); if (this.key !== 'end' && this.volume > 0) this.plan(now); // muted: nothing to do
  }
  swap(key, info, now) {
    if (this.deck) { this.deck.close(now); this.old.push(this.deck); }
    const S = (this.score = SCORES[key] || SCORES.desert), first = !this.key; this.key = key; this.deck = new Deck(this.ctx, this.bus, S, this.noise); this.at = 0; this.bar = -1; this.level = 0; this.since = 0; this.threat = false; this.padTo = 0; this.part = {}; this.next = now + (first ? 0.1 : 0.6);
    if (key === 'end') this.cadence(now + CADENCE.wait, info.winner === 0 ? 'win' : info.winner === 1 ? 'lose' : 'draw'); else this.heat = Math.min(this.heat, 0.1);
  }
  // The scheduler. Sounds are planned a little ahead on the clock of the sound card, so slow frames are not heard.
  plan(now) {
    const len = 60 / this.score.bpm / 4;
    if (now - this.next > len * 4) { this.at = (Math.floor(this.at / STEPS) + 1) * STEPS; this.next = now + 0.06; } // after a long pause (hidden tab) go on with a new bar, never catch up
    while (this.next < now) { this.next += len; this.at++; }
    while (this.next < now + AHEAD) { this.step(this.next, len); this.next += len; this.at++; }
  }
  turn(name, list) { const n = list.length, was = this.turns[name]; this.turns[name] = was === undefined ? (this.rng() * n) | 0 : (was + 1 + ((this.rng() * (n - 1)) | 0)) % n; return list[this.turns[name]]; } // never the same one twice in a row

  // Everything that may change does so here, at a bar line.
  newBar(t, bar, s, len) {
    const S = this.score, D = this.deck, was = this.level, first = this.bar < 0, B = bar % 8; this.bar = bar;
    if (!S.menu) {
      let want = this.heat > STEP.up[2] ? 2 : this.heat > STEP.up[1] ? 1 : 0; if (want < was) want = this.heat > STEP.down[was] || bar - this.since < STEP.stay[was] ? was : was - 1; // up at once, down one step at a time
      this.threat = this.danger > STEP.danger[this.threat ? 1 : 0]; if (want !== was) { this.level = want; this.since = bar; if (want > was) { D.hiss('hat', t, 1.8, GAIN.crash, this.rng() * 0.1); D.pluck('drum', t, 38, 1.2, GAIN.kick, 'sine', 24); } }
    }
    const L = this.level, P = this.part, fresh = first || B === 0 || L !== was;
    if (fresh) { P.scene = S.menu ? this.turn('menu', MENU) : this.turn('calm', CALM); P.stabs = this.turn('stabs', STABS); P.tune = this.turn('tune', [0, 1]); }
    if (fresh || B === 4) { P.pulse = this.turn('pulse', PULSE); P.drum = L ? this.turn('drum' + L, DRUMS[L]) : P.scene.drum; P.bass = L ? this.turn('bass' + L, BASS[L]) : P.scene.bass; P.strings = this.turn('strings', STRINGS); P.threat = this.turn('threat', THREAT); }
    P.fill = B === 7 && L ? FILL[L] : null;
    for (const [k, l] of Object.entries(LAYERS)) D.fade(k, k === 'threat' ? (this.threat ? 1 : 0) : (S.mix && S.mix[k]) ?? l.mix[L], t, first ? 0.6 : FADE);
    if (bar % 2 && t < this.padTo - 0.05) return; // chords last two bars
    const c = this.threat ? 0 : S.chords[(bar >> 1) % S.chords.length], dur = ((2 - (bar % 2)) * STEPS - s) * len, tones = [0, 2, 4].map((k) => fold(degree(S, c + k), 50)); this.root = c; this.padTo = t + dur;
    if (!L) tones.push(fold(degree(S, c), 38), ...(this.rng() < 0.6 ? [fold(degree(S, c + (this.rng() < 0.5 ? 6 : 8)), 58)] : [])); // while there is no bass: a low root, now and then a seventh or ninth
    D.chord('pad', t, tones, dur, GAIN.pad, S.pad[0], L === 2 ? 0.25 : 0.9, 1.3); D.set.pad.into.frequency.setTargetAtTime(S.pad[1] * (0.75 + this.rng() * 0.6) * (this.threat ? 0.7 : 1), t, 1.4);
  }
  step(t, len) {
    const s = this.at % STEPS, bar = (this.at - s) / STEPS; if (bar !== this.bar) this.newBar(t, bar, s, len);
    const S = this.score, D = this.deck, P = this.part, L = this.level, at = (p) => (p ? p.charCodeAt(s) - 48 : -1), live = () => 0.82 + this.rng() * 0.18, tone = (k, low) => fold(degree(S, this.root + 2 * (k % 3)), low) + 12 * ((k / 3) | 0); let k;
    if ((L === 1 || P.scene.pulse) && L < 2 && (k = at(P.pulse)) >= 0) D.pluck('pulse', t, tone(k, 50), 0.34, GAIN.pulse * live(), S.pulse);
    if (!L && P.scene.lead && !(P.scene.sparse && bar % 4 > 1)) for (const [q, up, n] of S.tune[(P.tune + (bar >> 1)) % 2]) if (q === this.at % 32) D.chord('lead', t, [fold(degree(S, this.root), 50) + degree(S, this.root + up) - degree(S, this.root)], n * len * 0.8, GAIN.lead * live(), S.lead, 0.09, 0.5);
    if ((k = at(P.bass)) >= 0) D.pluck('bass', t, tone(k, 33), L === 2 ? 0.26 : 0.5, GAIN.bass * live(), S.bass);
    const kit = P.fill || P.drum || {}, v = (p) => Math.max(0, at(p)) / 9; let q;
    if ((q = v(kit.kick))) D.pluck('drum', t, 46, 0.3, GAIN.kick * q, 'sine', 29, 0.003);
    if ((q = v(kit.tom))) D.pluck('drum', t, 53 - (s > 7 ? 4 : 0), 0.34, GAIN.tom * q * live(), 'sine', 42, 0.003);
    if ((q = v(kit.snare))) { D.pluck('drum', t, 56, 0.16, GAIN.snare * q, 'triangle', 48, 0.002); D.hiss('hat', t, 0.2, GAIN.snap * q, this.rng()); }
    if ((q = v(kit.hat))) { D.hiss('hat', t, 0.06, GAIN.hat * q * live() * 3, this.rng()); if (S.kit !== 'skin' && s % 8 === 6) D.pluck('drum', t, S.kit === 'anvil' ? 80.6 : 86, S.kit === 'anvil' ? 0.12 : 0.4, GAIN.kit * live(), S.kit === 'anvil' ? 'square' : 'sine'); }
    if (this.threat) { if ((k = at(P.threat)) >= 0) D.pluck('threat', t, fold(S.root, 40) + k, 0.42, GAIN.threat * live(), 'sawtooth', 0, 0.02); if (!L && (q = v(PULSEBEAT))) D.pluck('threat', t, 45, 0.3, GAIN.beat * q, 'sine', 29, 0.004); }
    if (L < 2) return;
    if ((k = at(P.strings)) >= 0) D.pluck('strings', t, tone(k, 50), 0.17, GAIN.strings * (s % 4 ? 0.75 : 1) * live(), 'sawtooth');
    if ((q = v(P.stabs[bar % 4]))) this.brass(t, [fold(degree(S, this.root), 45), fold(degree(S, this.root + 4), 50), fold(degree(S, this.root), 45) + 12], 0.16, GAIN.brass * q * 1.1, 0.35);
  }
  // A stab opens the filter for a moment, that makes it sound blown.
  brass(t, notes, dur, gain, release) { const D = this.deck, f = D.set.brass.into.frequency; D.chord('brass', t, notes, dur, gain, 'sawtooth', 0.03, release); f.setTargetAtTime(1500, t, 0.03); f.setTargetAtTime(420, t + dur, release * 0.6); }
  cadence(t, how) {
    const D = this.deck; D.fade('brass', 1, t, 0.02); D.fade('pad', 1, t, 0.02); D.fade('drum', 1, t, 0.02);
    for (const [notes, dur] of CADENCE[how]) { if (how === 'win') this.brass(t, notes, dur * 0.8, GAIN.cadence, dur * 0.4); D.chord('pad', t, notes, dur, GAIN.pad * (how === 'win' ? 0.8 : 1.5), 'sawtooth', how === 'win' ? 0.1 : 0.5, dur * 0.5); D.pluck('drum', t, 43, 1, GAIN.kick * (how === 'lose' ? 1 : 0.8), 'sine', 30, 0.004); t += dur; }
    this.endAt = t + 1;
  }
}
