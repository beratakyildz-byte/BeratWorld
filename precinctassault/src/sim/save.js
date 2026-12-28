// Saving and loading a running battle. A loaded battle goes on exactly like the one that was saved: every number, every reference
// two things share and the order of every list survive. What follows from the map alone is built again instead of being stored.
// No storage here: the caller turns the result into JSON and decides where to keep it.
import * as CONFIG from '../config.js';
import { MAPS } from '../maps/index.js';
import { World } from './world.js';
import { Terrain, NavGrid } from './terrain.js';
import { Commander } from './commander.js';
import { Strategist } from './strategist.js';
import { Pilot } from './pilot.js';
import { Fog } from './vision.js';

/** Raise it whenever the state of a battle gains, loses or renames a field: older saves are refused instead of going wrong later. */
export const SAVE_VERSION = 1;

// Classes that may appear in a battle. Any other one, and any function, stops saving with the path that leads to it.
const CLASSES = { World, Commander, Strategist, Pilot, Fog };
// Fields that are not stored. events belong to whoever watches the battle, the others are built again by build().
const REBUILT = { World: ['terrain', 'nav', 'events'], Fog: ['play'] };
// Values JSON cannot write.
const SPECIAL = { '-0': -0, NaN: NaN, Infinity: Infinity, '-Infinity': -Infinity, undefined: undefined };
// Fields of a map that change nothing about a battle.
const LOOKS = new Set(['about', 'flora', 'colors', 'mini', 'sky', 'tint']);

const TEXT = {
  broken: 'Kayıt bozuk, bu savaş yüklenemiyor.',
  version: 'Bu kayıt oyunun başka bir sürümünde yapılmış, yüklenemiyor.',
  map: 'Kayıttaki savaş alanı bu sürümde yok ya da değişmiş, yüklenemiyor.',
};

// FNV-1a. Not a protection against cheating, it only notices data that was damaged on the way.
const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
const seal = (d) => hash(JSON.stringify([d.version, d.map, d.ground, d.difficulty, d.time, d.decks, d.shapes, d.state]));
const groundOf = (map) => hash(JSON.stringify(map, (k, v) => (LOOKS.has(k) ? undefined : v)));

// Things that belong to the game and not to one battle: config.js, the map and the bridge decks of the terrain.
// They are stored by name, so that a loaded commander still uses DIFFICULTY itself. Returns object > name.
function fixtures(map, terrain) {
  const names = new Map(), walk = (o, name) => {
    if (!o || typeof o !== 'object' || names.has(o)) return;
    names.set(o, name); for (const k of Object.keys(o)) walk(o[k], `${name}.${k}`);
  };
  for (const k of Object.keys(CONFIG)) walk(CONFIG[k], k);
  walk(map, 'map'); terrain.decks.forEach((d, i) => names.set(d, 'deck.' + i));
  return names;
}

const toText = (a) => { let s = ''; for (const b of new Uint8Array(a.buffer, a.byteOffset, a.byteLength)) s += String.fromCharCode(b); return btoa(s); };
const toFloats = (text) => new Float32Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
// Rising whole numbers as [first, how many, ...], or null when that is no shorter. The ground a building sees is such a list.
function runsOf(list) {
  const out = []; let next = 0;
  for (const v of list) {
    if (!Number.isInteger(v) || v < next || Object.is(v, -0)) return null;
    if (out.length && v === next) out[out.length - 1]++; else out.push(v, 1);
    next = v + 1;
  }
  return out.length < list.length ? out : null;
}

// --- the tree ---
// Numbers, texts, true, false and null stand for themselves, { n } is one of SPECIAL. Everything else is an array that begins with a tag:
//   [-1 - k, ...values]   object with the class and the fields of shapes[k]        ['a', ...items]  list     ['r', ...runs]  list, see runsOf
//   ['m', key, value, ...] Map     ['s', ...items] Set     ['f', text] Float32Array     ['x', name] fixture
//   [n]                   the same object as the n-th one that was met on the way through the tree
function encode(root, names) {
  const seen = new Map(), shapes = [], index = new Map(), path = [];
  const fail = (what) => { throw new Error(`Savaş kaydedilemiyor, ${path.join('.') || 'world'}: ${what}`); };
  const child = (key, v) => { path.push(key); const r = value(v); path.pop(); return r; };
  const value = (v) => {
    switch (typeof v) {
      case 'number': return Number.isFinite(v) && !Object.is(v, -0) ? v : { n: Object.is(v, -0) ? '-0' : String(v) };
      case 'undefined': return { n: 'undefined' };
      case 'string': case 'boolean': return v;
      case 'object': return v === null ? null : object(v);
      default: return fail(typeof v);
    }
  };
  const object = (o) => {
    if (names.has(o)) return ['x', names.get(o)];
    if (seen.has(o)) return [seen.get(o)];
    seen.set(o, seen.size);
    if (Array.isArray(o)) {
      if (Object.keys(o).length !== o.length) fail('delikli ya da alanı olan liste');
      const r = runsOf(o); return r ? ['r', ...r] : ['a', ...o.map((v, i) => child(i, v))];
    }
    if (o instanceof Map) return ['m', ...[...o].flatMap(([k, v]) => [child('anahtar', k), child(String(k), v)])];
    if (o instanceof Set) return ['s', ...[...o].map((v, i) => child(i, v))];
    if (o instanceof Float32Array) return ['f', toText(o)];
    return shaped(o, classOf(o));
  };
  const classOf = (o) => {
    const p = Object.getPrototypeOf(o); if (p === Object.prototype) return '';
    return Object.keys(CLASSES).find((k) => CLASSES[k].prototype === p) || fail('tanınmayan sınıf ' + (p && p.constructor ? p.constructor.name : ''));
  };
  const shaped = (o, cls) => {
    const keys = Object.keys(o).filter((k) => !(REBUILT[cls] || []).includes(k)), id = [cls, ...keys].join();
    if (!index.has(id)) {
      for (const k of keys) if (Object.getOwnPropertyDescriptor(o, k).get) fail(`${k} hesaplanan bir alan`);
      index.set(id, shapes.length); shapes.push([cls, ...keys]);
    }
    return [-1 - index.get(id), ...keys.map((k) => child(k, o[k]))];
  };
  const state = value(root);
  return { shapes, state };
}

// The way back. things: name > fixture. Throws on anything that encode() cannot have written.
function decode(state, shapes, things) {
  const made = [], keep = (o) => { made.push(o); return o; }; // in the order in which encode() met them
  const fail = (what) => { throw new Error('beklenmeyen veri: ' + what); };
  const value = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (!Array.isArray(v)) return Object.hasOwn(SPECIAL, v.n) ? SPECIAL[v.n] : fail(v.n);
    const [tag] = v;
    if (typeof tag === 'number') {
      if (tag >= 0) return tag < made.length ? made[tag] : fail(tag);
      const [cls, ...keys] = shapes[-1 - tag]; if (keys.length !== v.length - 1) fail(cls);
      const o = keep(cls ? Object.create(CLASSES[cls].prototype) : {}); keys.forEach((k, i) => { o[k] = value(v[i + 1]); }); return o;
    }
    switch (tag) {
      case 'x': return things.get(v[1]) || fail(v[1]);
      case 'a': { const o = keep([]); for (let i = 1; i < v.length; i++) o.push(value(v[i])); return o; }
      case 'r': { const o = keep([]); for (let i = 1; i < v.length; i += 2) for (let k = 0; k < v[i + 1]; k++) o.push(v[i] + k); return o; }
      case 'm': { const o = keep(new Map()); for (let i = 1; i < v.length; i += 2) { const k = value(v[i]); o.set(k, value(v[i + 1])); } return o; }
      case 's': { const o = keep(new Set()); for (let i = 1; i < v.length; i++) o.add(value(v[i])); return o; }
      case 'f': return keep(toFloats(v[1]));
      default: return fail(tag);
    }
  };
  return value(state);
}

/**
 * The whole state of a battle as a plain object that can be written as JSON. Call it between two steps.
 * date: when it was saved, as text; it is shown to the player and changes nothing.
 * Throws when the battle holds something that cannot be saved.
 */
export function saveWorld(world, date = new Date().toISOString()) {
  const { map, terrain, difficulty, time } = world; if (!MAPS.includes(map)) throw new Error('Savaş kaydedilemiyor, bilinmeyen harita: ' + (map && map.id));
  const data = { version: SAVE_VERSION, map: map.id, difficulty, time, date, ground: groundOf(map), decks: terrain.decks.map((d) => (d.up ? 1 : 0)), ...encode(world, fixtures(map, terrain)) };
  data.check = seal(data); return data;
}

// What is wrong with the data as far as it can be told quickly, or an empty text.
function flaw(data) {
  if (!data || typeof data !== 'object') return TEXT.broken;
  if (data.version !== SAVE_VERSION) return Number.isFinite(data.version) ? TEXT.version : TEXT.broken;
  if (typeof data.map !== 'string' || !Object.hasOwn(CONFIG.DIFFICULTY, data.difficulty) || !Number.isFinite(data.time) || ![data.decks, data.shapes, data.state].every(Array.isArray)) return TEXT.broken;
  const map = MAPS.find((m) => m.id === data.map); return map && groundOf(map) === data.ground ? '' : TEXT.map;
}

function build(data) {
  const map = MAPS.find((m) => m.id === data.map), terrain = new Terrain(map); if (terrain.decks.length !== data.decks.length) throw new Error('köprü sayısı');
  const w = decode(data.state, data.shapes, new Map([...fixtures(map, terrain)].map(([o, name]) => [name, o])));
  if (!(w instanceof World) || w.map !== map) throw new Error('savaş yok');
  for (const f of w.factions) { const fresh = new Fog(map); if (f.fog.at.length !== fresh.at.length) throw new Error('sis'); f.fog.play = fresh.play; }
  // Like the constructor of World: the grid is made for the whole bridges first, then it learns what was destroyed.
  w.events = []; w.terrain = terrain; w.nav = new NavGrid(terrain, w.entities.filter((e) => e.kind === 'structure'), () => w.props);
  terrain.decks.forEach((d, i) => { d.up = data.decks[i] === 1; }); w.nav.refresh();
  return w;
}

/**
 * A battle that goes on exactly where saveWorld() left it. data is not changed and shares nothing with the battle.
 * Throws an Error with a text for the player when the data is damaged or comes from another version; there is never half a battle.
 */
export function loadWorld(data) {
  const text = flaw(data); if (text) throw new Error(text);
  try { if (seal(data) !== data.check) throw new Error('toplam tutmuyor'); return build(data); } catch (cause) { throw new Error(TEXT.broken, { cause }); }
}

/** What the menu shows about a save: { map, mapName, difficulty, time, date }. null when it cannot be loaded, whatever was passed. */
export function describeSave(data) {
  if (flaw(data)) return null;
  return { map: data.map, mapName: MAPS.find((m) => m.id === data.map).name, difficulty: data.difficulty, time: data.time, date: typeof data.date === 'string' ? data.date : null };
}
