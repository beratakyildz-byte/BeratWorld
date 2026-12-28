// Structure services: repair, rebuild, refit, target priority. Used by the player and the commander alike.
import { STRUCTURES, REPAIR, REBUILD, REFIT, OUTPOST, PRIORITY } from '../config.js';
import { missing, missingText, KEYS } from './economy.js';
import { setOwner } from './capture.js';
import { isProp, crewNear, raiseBridge } from './props.js';

export const isTower = (type) => STRUCTURES[type].family === 'tower';
export const isSite = (w, b) => w.sites.includes(b);
const no = (reason) => ({ ok: false, reason });
const pay = (f, cost) => { for (const k of KEYS) f[k] -= cost[k] || 0; };
const afford = (f, cost) => { const m = missing(f, cost); return m ? { ...no(missingText(m)), missing: m, cost } : { ok: true, cost }; };

// An active outpost controls the land around it: ruins there can be rebuilt and towers use less energy.
export const outpostNear = (w, team, p) => w.sites.find((s) => s.type === 'outpost' && s.team === team && s !== p && !s.disabled && Math.hypot(s.x - p.x, s.z - p.z) < OUTPOST.control) || null;
const enemyNear = (w, team, p, r) => w.entities.some((e) => e.alive && e.team === 1 - team && (e.kind === 'unit' || e.kind === 'mech') && e.cls !== 'air' && Math.hypot(e.x - p.x, e.z - p.z) < r);

export function repairCost(b) { const n = b.maxHp - b.hp; return { energy: Math.ceil(n * REPAIR.energyPerHp), alloy: Math.ceil(n * REPAIR.alloyPerHp) }; }
export function canRepair(w, f, b) {
  if (isProp(b) && b.deck) {
    if (!b.alive) return no('Köprü yıkık, önce yeniden kurulmalı');
    if (b.repair > 0) return no('Onarım sürüyor');
    if (b.hp > b.maxHp * 0.99) return no('Köprü sağlam');
    return crewNear(w, f.team, b) ? afford(f, repairCost(b)) : no('Köprünün yanında bir aracın olmalı');
  }
  if (!b || b.kind !== 'structure' || b.team !== f.team || !b.alive) return no('Bu yapı senin değil');
  if (b.type === 'hq') return no('Karargâh savaş sırasında onarılamaz');
  if (b.disabled) return no('Yapı devre dışı');
  if (b.repair > 0) return no('Onarım sürüyor');
  if (b.hp > b.maxHp * 0.99) return no('Yapı sağlam');
  return afford(f, repairCost(b));
}
export function repair(w, f, b) {
  const r = canRepair(w, f, b); if (!r.ok) return r;
  pay(f, r.cost); b.repair = b.maxHp - b.hp;
  w.emit('repairStart', { id: b.id, team: f.team });
  return r;
}

const ruined = (w, b) => (isSite(w, b) ? b.disabled : !b.alive);
export function canRebuild(w, f, b) {
  if (isProp(b) && b.deck) {
    if (b.alive) return no('Köprü ayakta');
    if (b.project) return no('Çalışma sürüyor');
    if (!crewNear(w, f.team, b)) return no('Köprünün yanında bir aracın olmalı');
    return enemyNear(w, f.team, b, REBUILD.clear) ? no('Çevrede düşman var') : { ...afford(f, REBUILD.bridge.cost), time: REBUILD.bridge.time };
  }
  if (!b || b.kind !== 'structure' || !ruined(w, b)) return no('Yeniden kurulacak bir yıkıntı değil');
  if (!isSite(w, b) && b.team !== f.team) return no('Bu yapı senin değil');
  const d = REBUILD[isSite(w, b) ? (b.type === 'outpost' ? 'outpost' : 'tower') : b.type];
  if (!d) return no('Bu yapı yeniden kurulamaz');
  if (b.project) return no('Çalışma sürüyor');
  if (isSite(w, b) && !outpostNear(w, f.team, b)) return no('Yakında bir ileri üssün yok');
  if (enemyNear(w, f.team, b, REBUILD.clear)) return no('Çevrede düşman var');
  return { ...afford(f, d.cost), time: d.time };
}
export function rebuild(w, f, b) {
  const r = canRebuild(w, f, b); if (!r.ok) return r;
  pay(f, r.cost); b.project = { kind: 'rebuild', team: f.team, t: 0, total: r.time, cost: r.cost };
  w.emit('projectStart', { id: b.id, team: f.team });
  return r;
}

export function canRefit(w, f, b, to) {
  if (!b || !isSite(w, b) || !isTower(b.type) || b.team !== f.team) return no('Bu kule senin değil');
  if (!STRUCTURES[to] || !isTower(to) || to === b.type) return no('Geçersiz kule türü');
  if (b.project) return no('Çalışma sürüyor');
  return afford(f, REFIT[to]);
}
export function refit(w, f, b, to) {
  const r = canRefit(w, f, b, to); if (!r.ok) return r;
  pay(f, r.cost); b.project = { kind: 'refit', team: f.team, to, t: 0, total: REFIT.time, cost: r.cost };
  w.emit('projectStart', { id: b.id, team: f.team });
  return r;
}
export function applyType(b, type) {
  const d = STRUCTURES[type], k = b.hp / b.maxHp;
  Object.assign(b, { type, name: d.name, maxHp: d.hp, hp: d.hp * k, armor: d.armor, target: 0, cooldown: 0 });
}

// Without a building the choice applies to every armed structure, including ones captured later.
export function setPriority(w, f, b, value) {
  if (!PRIORITY[value]) return no('Bilinmeyen öncelik');
  if (b) { if (b.team !== f.team || !STRUCTURES[b.type].weapon) return no('Bu yapı senin değil'); b.priority = value; return { ok: true }; }
  f.priority = value;
  for (const e of w.entities) if (e.kind === 'structure' && e.team === f.team && STRUCTURES[e.type].weapon) e.priority = value;
  return { ok: true };
}

export function updateServices(w, b, dt) {
  if (b.repair > 0 && b.alive && !b.disabled && w.time - b.lastHit > REPAIR.structureDelay) { // work stops under fire
    const n = Math.min(b.repair, REPAIR.structureRate * dt, b.maxHp - b.hp);
    b.hp += n; b.repair -= n; if (b.hp >= b.maxHp - 0.01) b.repair = 0;
  }
  const p = b.project;
  if (!p || (p.kind === 'rebuild' && enemyNear(w, p.team, b, REBUILD.clear))) return;
  if ((p.t += dt) < p.total) return;
  b.project = null;
  if (p.kind === 'refit') { applyType(b, p.to); w.emit('refitted', { id: b.id, team: b.team, x: b.x, y: b.y, z: b.z, name: b.siteName, to: b.name }); return; }
  w.factions[p.team].stats.rebuilt++;
  if (isProp(b)) raiseBridge(w, b);
  else if (isSite(w, b)) setOwner(w, b, p.team);
  else { b.alive = true; b.hp = b.maxHp * REBUILD.hp; b.repair = 0; b.lastHit = -99; if (b.type === 'shieldgen') { const hq = w.factions[b.team].hq; hq.shieldMax = hq.shieldFull; hq.shieldDown = 5; } }
  w.emit('rebuilt', { id: b.id, team: p.team, x: b.x, y: b.y, z: b.z, name: b.siteName || b.name });
}
