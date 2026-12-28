// Weather of a battle: calm spells and storms take turns. It only shortens how far everybody sees, the same for both sides.
import { WEATHER } from '../config.js';

// A chain of numbers of its own, so the weather never changes how a battle rolls its dice.
const roll = (q, [a, b]) => { q.dice = (Math.imul(q.dice, 1103515245) + 12345) & 0x7fffffff; return a + ((q.dice >>> 8) % 1000) / 1000 * (b - a); };

export function createWeather(w) {
  const kind = w.rules.weather === 'clear' ? null : w.map.weather || null, always = w.rules.weather === 'storm' && !!kind, base = w.map.sight || 1, q = { kind, always, on: always, level: always ? 1 : 0, dice: (w.seed >>> 0) % 0x7fffffff, base, next: 0, sight: base };
  q.next = roll(q, WEATHER.calm); q.sight = sight(q); return q;
}
// In steps, so that whatever is worked out from it does not have to be done again all the time.
const sight = (q) => q.base * (q.kind ? 1 - (1 - WEATHER[q.kind].sight) * Math.round(q.level * 4) / 4 : 1);

export function updateWeather(w, dt) {
  const q = w.weather; if (!q.kind || q.always) return;
  q.next -= dt;
  if (q.next <= 0) { q.on = !q.on; q.next = roll(q, q.on ? WEATHER.last : WEATHER.calm); w.emit('weather', { kind: q.kind, on: q.on }); }
  q.level = Math.max(0, Math.min(1, q.level + (q.on ? dt : -dt) / WEATHER.fade)); q.sight = sight(q);
}
