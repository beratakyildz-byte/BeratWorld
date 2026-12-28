// Resources and the production queue. Both factions go through exactly this code.
import { ECONOMY, UNITS, PRODUCERS } from '../config.js';

import { baseIncome, buildSpeed } from './base.js';

export const KEYS = ['energy', 'alloy', 'cp'];
const LABEL = { energy: 'enerji', alloy: 'alaşım', cp: 'KP' };

export function createFaction(team, rules = {}) {
  const k = rules.start || 1, start = Object.fromEntries(KEYS.map((q) => [q, Math.min(ECONOMY.cap[q], ECONOMY.start[q] * k)]));
  return {
    team, ...start, income: { energy: 0, alloy: 0, cp: 0 }, cap: { ...ECONOMY.cap }, bonuses: [], spent: 0, drain: 0, priority: 'near', respawnAt: 0, tick: 0, defaultOrder: { type: 'auto' }, formation: 'none', scouted: {}, intel: new Map(),
    stats: { produced: 0, kills: 0, lost: 0, mechLost: 0, towers: 0, outposts: 0, structures: 0, damage: 0, received: 0, collected: 0, upkeep: 0, rebuilt: 0, healed: 0, built: {} },
  };
}

export function gain(f, r, count = true) {
  for (const k of KEYS) {
    const v = Math.max(0, Math.min(r[k] || 0, f.cap[k] - f[k])); // losing storage never destroys what is already stored
    f[k] += v; if (count) f.stats.collected += v;
  }
}
export function missing(f, cost) {
  const m = {};
  for (const k of KEYS) if (f[k] + 1e-6 < (cost[k] || 0)) m[k] = Math.ceil(cost[k] - f[k]);
  return Object.keys(m).length ? m : null;
}
export const missingText = (m) => Object.entries(m).map(([k, v]) => `${v} ${LABEL[k]}`).join(', ') + ' eksik';

/** Where the income of a side comes from, per minute: [{ kind: 'base' | 'comeback' | 'front' | 'site', name, site, share, energy, alloy, cp }]. */
export function incomeParts(w, team) {
  const B = ECONOMY.bonus, K = w.rules.economy, f = w.factions[team], mine = w.ownedSites(team), theirs = w.ownedSites(1 - team).length, out = [];
  const add = (kind, name, r, k = 1, more = {}) => out.push({ kind, name, ...more, energy: (r.energy || 0) * k * K, alloy: (r.alloy || 0) * k * K, cp: (r.cp || 0) * k * K });
  const base = { ...ECONOMY.base, energy: ECONOMY.base.energy * baseIncome(w, team) }; add('base', f.hq.name, base);
  if (theirs >= B.comeback.min && mine.length <= theirs * B.comeback.share) add('comeback', B.comeback.name, base, B.comeback.k);
  if (mine.filter((s) => w.isFront(s)).length >= B.front.sites) add('front', B.front.name, { cp: B.front.cp });
  // Best sites count first, each extra one is worth less: no runaway snowball.
  mine.map((site) => ({ site, r: site.type === 'outpost' ? ECONOMY.outpost : ECONOMY.tower })).sort((a, b) => b.r.energy + b.r.alloy - a.r.energy - a.r.alloy)
    .forEach(({ site, r }, i) => { const share = ECONOMY.siteFalloff[Math.min(i, ECONOMY.siteFalloff.length - 1)]; add('site', site.siteName, r, share, { site: site.id, share }); });
  return out;
}
export function computeIncome(w, team) { // per minute
  const parts = incomeParts(w, team), out = { energy: 0, alloy: 0, cp: 0 }; for (const p of parts) for (const k of KEYS) out[k] += p[k];
  w.factions[team].bonuses = parts.filter((p) => p.kind === 'comeback' || p.kind === 'front').map((p) => p.name); return out;
}

export function updateEconomy(w, dt) {
  for (const f of w.factions) {
    f.income = computeIncome(w, f.team);
    const n = w.sites.filter((s) => s.type === 'outpost' && s.team === f.team).length;
    for (const k of KEYS) f.cap[k] = ECONOMY.cap[k] + ECONOMY.capOutpost[k] * n;
    f.tick += dt;
    if (f.tick < 1) continue;
    f.tick -= 1; f.drain += (f.spent * 60 - f.drain) * 0.3; f.spent = 0; // smoothed defence cost per minute
    gain(f, { energy: f.income.energy / 60, alloy: f.income.alloy / 60, cp: f.income.cp / 60 });
  }
}

// Pays for one shot of a defensive gun. False = not enough energy, the gun drops to emergency power.
export function drawPower(w, f, amount) {
  if (f.energy < amount) { if (w.time - (f.lowAt ?? -99) > 20) { f.lowAt = w.time; w.emit('lowPower', { team: f.team }); } return false; }
  f.energy -= amount; f.spent += amount; f.stats.upkeep += amount; return true;
}

export const producersOf = (w, team) => [w.factions[team].factory, ...w.sites.filter((s) => s.type === 'outpost' && s.team === team)];

export function population(w, team) { // fielded and queued
  let n = 0;
  for (const u of w.units(team)) n += UNITS[u.type].pop;
  for (const b of producersOf(w, team)) for (const q of b.queue) n += UNITS[q.unit].pop;
  return n;
}

// Fielded and queued units of one type. Some types are limited per side.
export const countOf = (w, team, unit) => w.units(team).filter((u) => u.type === unit).length + producersOf(w, team).reduce((n, b) => n + b.queue.filter((q) => q.unit === unit).length, 0);

export function canProduce(w, f, b, unit) {
  const d = UNITS[unit], p = b && PRODUCERS[b.type];
  if (!d || !p || !p.units.includes(unit)) return { ok: false, reason: 'Bu tesis bu birliği üretemez' };
  if (b.team !== f.team) return { ok: false, reason: 'Tesis kontrolünde değil' };
  if (b.disabled) return { ok: false, reason: 'Tesis devre dışı' };
  if (d.limit && countOf(w, f.team, unit) >= d.limit) return { ok: false, reason: `Aynı anda en çok ${d.limit} ${d.short}` };
  if (b.queue.length >= ECONOMY.queueMax) return { ok: false, reason: 'Kuyruk dolu' };
  if (population(w, f.team) + d.pop > w.rules.popCap) return { ok: false, reason: `Birlik sınırı: ${d.pop} yer gerekli, ${Math.max(0, w.rules.popCap - population(w, f.team))} yer var` };
  const m = missing(f, d.cost);
  if (m) return { ok: false, reason: missingText(m), missing: m };
  return { ok: true };
}

/** The building that has a unit ready first: the factory or an outpost. { ok, building } or { ok: false, reason }. */
export function producerFor(w, f, unit) {
  let best = null, wait = Infinity, no = null;
  for (const b of producersOf(w, f.team)) {
    const r = canProduce(w, f, b, unit); if (!r.ok) { no ||= r; continue; }
    const t = b.queue.reduce((n, q) => n + q.total - q.t, 0) + UNITS[unit].time / PRODUCERS[b.type].speed; if (t < wait) { wait = t; best = b; }
  }
  return best ? { ok: true, building: best } : no;
}

export function enqueue(w, f, b, unit) {
  const r = canProduce(w, f, b, unit);
  if (!r.ok) return r;
  for (const k of KEYS) f[k] -= UNITS[unit].cost[k] || 0;
  b.queue.push({ unit, t: 0, total: UNITS[unit].time / PRODUCERS[b.type].speed, rush: false, blocked: false });
  w.emit('queued', { team: f.team, unit });
  return { ok: true };
}

const owns = (f, b) => b && b.queue && b.team === f.team;
export function cancel(w, f, b, i) {
  if (!owns(f, b) || !b.queue[i]) return { ok: false, reason: 'Kuyrukta böyle bir birlik yok' };
  const [q] = b.queue.splice(i, 1), k = q.t > 0 ? ECONOMY.refundActive : 1, c = UNITS[q.unit].cost;
  gain(f, { energy: c.energy * k, alloy: c.alloy * k, cp: c.cp * k }, false);
  return { ok: true };
}
export function moveUp(f, b, i) {
  // Slot 0 is already on the assembly line, so only waiting items can be reordered.
  if (!owns(f, b) || !(i > 1) || !b.queue[i]) return { ok: false, reason: 'Sıra değiştirilemez' };
  [b.queue[i - 1], b.queue[i]] = [b.queue[i], b.queue[i - 1]];
  return { ok: true };
}
export function rush(w, f, b) {
  if (!owns(f, b) || !b.queue[0] || b.queue[0].rush) return { ok: false, reason: 'Hızlandırılacak üretim yok' };
  const m = missing(f, { cp: ECONOMY.rushCost });
  if (m) return { ok: false, reason: missingText(m) };
  f.cp -= ECONOMY.rushCost; b.queue[0].rush = true;
  return { ok: true };
}

export function updateProduction(w, dt) {
  for (const f of w.factions) for (const b of producersOf(w, f.team)) {
    const q = b.queue[0];
    if (!q || b.disabled) continue;
    if (!q.t && UNITS[q.unit].limit) w.emit('megaStart', { team: f.team, unit: q.unit }); // both sides learn about it
    q.t = Math.min(q.total, q.t + dt * buildSpeed(w, b) * w.rules.production * (q.rush ? ECONOMY.rushSpeed : 1));
    if (q.t < q.total) continue;
    const u = w.deploy(b, q.unit);
    q.blocked = !u; // exits are full: keep it in the bay and retry next step
    if (u) b.queue.shift();
  }
}
