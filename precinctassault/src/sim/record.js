// The history of a battle for the results screen: how both sides stood over time and what decided it.
// It only watches. No rule reads it, and it never rolls the dice of the world.
import { UNITS, STRUCTURES } from '../config.js';
import { computeIncome } from './economy.js';
import { sum } from './tactics.js';

// every: seconds between two samples at first. samples: with more than this many, every second one is dropped. log: longest list of events.
const EVERY = 10, SAMPLES = 180, LOG = 60;
const CURVES = ['sites', 'army', 'income', 'damage', 'hq'];

/**
 * An empty record. Every curve holds one list per side, and sample i was taken at i * every seconds.
 * sites: owned sites. army: fielded population. income: energy and alloy per minute. damage: dealt so far. hq: health of the headquarters in percent.
 * log: { t, type, team, name }, see NOTES.
 */
export function createRecord() { return { every: EVERY, ...Object.fromEntries(CURVES.map((k) => [k, [[], []]])), log: [] }; }

/** Called at the beginning of every step, so that the first sample shows the start of the battle. */
export function updateRecord(world, dt) {
  const r = world.record, n = r.hq[0].length; if (world.over || world.time + dt / 2 < n * r.every) return;
  for (const f of world.factions) {
    const t = f.team, income = computeIncome(world, t);
    r.sites[t].push(world.ownedSites(t).length); r.army[t].push(sum(world.units(t))); r.income[t].push(Math.round(income.energy + income.alloy));
    r.damage[t].push(Math.round(f.stats.damage)); r.hq[t].push(Math.round((f.hq.hp / f.hq.maxHp) * 100));
  }
  if (n < SAMPLES) return;
  for (const k of CURVES) r[k] = r[k].map((list) => list.filter((_, i) => i % 2 === 0));
  r.every *= 2;
}

// What decides a battle, as [type, team, name], or something false for everything else. team: who took the site, who brought down the bridge or
// who won (-1: a draw), otherwise the side that lost or owns the thing. Barriers go off and on all the time and do not count.
const NOTES = {
  captured: (w, e) => ['captured', e.team, e.name],
  shieldDown: (w, e) => ['shieldDown', e.team, STRUCTURES.hq.name],
  deployed: (w, e) => UNITS[e.unit].limit && ['megaDeployed', e.team, UNITS[e.unit].name],
  destroyed: (w, e) => (e.kind === 'mech' ? ['mechDestroyed', e.team, e.name] : e.kind === 'unit' ? UNITS[e.unit].limit && ['megaDestroyed', e.team, e.name] : e.unit !== 'barrier' && !w.sites.some((s) => s.id === e.id) && ['buildingDestroyed', e.team, e.name]),
  propDestroyed: (w, e) => e.prop === 'bridge' && ['bridgeDestroyed', e.team, e.name],
  over: (w, e) => ['end', e.winner, e.reason], // reason: hq or time
};

/** Hears every event of the world the moment it happens and writes down the decisive ones. */
export function noteEvent(world, type, data) {
  const f = NOTES[type], note = f && f(world, data); if (!note) return;
  const log = world.record.log; log.push({ t: Math.round(world.time), type: note[0], team: note[1], name: note[2] });
  if (log.length > LOG) log.splice(Math.max(0, log.findIndex((e) => e.type === 'captured')), 1); // sites change hands most often, so the oldest of those goes first
}
