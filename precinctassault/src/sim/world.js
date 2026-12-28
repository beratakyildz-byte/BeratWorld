// Authoritative game state. Knows nothing about rendering, input devices or the DOM.
// The outside world talks to it through exec(command) and reads events.
import { NEUTRAL, PLAYER, ENEMY, MECH, UNITS, WEAPONS, STRUCTURES, SHIELD, ECONOMY, UNIT_AI, REPAIR, FORMATIONS, MATCH, BASE, RULES } from '../config.js';
import { Terrain, NavGrid } from './terrain.js';
import { updateProjectiles, updateGun, canHit } from './combat.js';
import { updateMech, mechAction, createMechInput } from './mech.js';
import { updateUnit } from './unitAI.js';
import { updateSites, startCapture } from './capture.js';
import { createFaction, updateEconomy, updateProduction, enqueue, cancel, moveUp, rush } from './economy.js';
import { Commander } from './commander.js';
import { repair, rebuild, refit, setPriority, updateServices } from './structures.js';
import { Fog, updateVision, whereIs } from './vision.js';
import { stageOf, powered, shieldSpeed, repairSpeed, respawnDelay, baseWork } from './base.js';
import { buildScenery, updateBlasts } from './props.js';
import { createWeather, updateWeather } from './weather.js';
import { createVents, updateHazards } from './hazards.js';
import { createRecord, updateRecord, noteEvent } from './record.js';

// Orders and what they need. sweep: fight the way to a place. move: go there without stopping for fights.
const ORDERS = { auto: 0, attackBase: 0, hold: 0, follow: 0, retreat: 0, defend: 'point', patrol: 'point', sweep: 'point', move: 'point', capture: 'site', escort: 'unit', attack: 'target' };

export class World {
  // aiTeams: which factions are run by a Commander. Tests use [0, 1] for AI against AI.
  // rules: values that differ from the usual ones, see RULES in config.js.
  constructor({ map, difficulty = 'normal', seed = 1, aiTeams = [ENEMY], rules = {}, mechs = [true, rules.rival !== 0] }) {
    this.map = map; this.difficulty = difficulty; this.time = 0; this.over = null; this.seed = seed;
    this.rules = Object.fromEntries(Object.entries(RULES).map(([k, d]) => [k, d.values.some(([v]) => v === rules[k]) ? rules[k] : d.def])); this.limit = this.rules.duration * 60; // 0: no limit
    this.rngState = seed >>> 0 || 1; this.nextId = 1;
    this.lookIn = 0; this.looks = 0; this.events = []; this.projectiles = []; this.entities = []; this.byId = new Map();
    this.pathBudget = 0; this.props = []; this.cover = []; this.thin = []; this.bridges = []; this.blasts = []; this.fallen = []; this.stepping = false; this.record = createRecord();
    this.terrain = new Terrain(map);
    this.weather = createWeather(this); this.vents = createVents(this);
    this.factions = [createFaction(PLAYER, this.rules), createFaction(ENEMY, this.rules)]; for (const f of this.factions) f.fog = new Fog(map);
    this.buildBase(PLAYER); this.buildBase(ENEMY);
    this.sites = map.sites.map((s) => this.addStructure(s.type, NEUTRAL, s.x, s.z, 0, {
      siteName: s.name, exits: s.exits || [], capTeam: NEUTRAL, progress: 0, idle: 0, contested: false,
      mechCap: [false, false], firstCap: [false, false], disabled: false, queue: [],
    }));
    buildScenery(this);
    this.nav = new NavGrid(this.terrain, this.entities, () => this.props);
    // One mech for each side, driven through its own input. mech and input are those of the person at this screen.
    this.mechs = [PLAYER, ENEMY].map((t) => this.addMech(t)); this.inputs = this.mechs.map(createMechInput); this.mech = this.mechs[PLAYER]; this.input = this.inputs[PLAYER];
    this.mechs.forEach((m, t) => { if (!mechs[t]) this.bench(m); });
    for (const f of this.factions) for (let i = 0; i < this.rules.startUnits; i++) if (!this.deploy(f.factory, 'raptor')) f.factory.queue.push({ unit: 'raptor', t: 0, total: 0.1, rush: false, blocked: false }); // more than fit in front of the factory drive out one after another
    this.commanders = aiTeams.map((t) => new Commander(this, t, difficulty));
  }

  rng() { // mulberry32: repeatable matches for tests
    let t = (this.rngState = (this.rngState + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  emit(type, data = {}) { noteEvent(this, type, data); if (this.events.length < 3000) this.events.push({ type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }
  add(e) { e.id = this.nextId++; this.entities.push(e); this.byId.set(e.id, e); return e; }

  baseEntity(kind, type, team, x, z, yaw, d) {
    const y = this.terrain.height(x, z);
    return {
      kind, type, team, x, y, z, yaw, px: x, py: y, pz: z, pyaw: yaw, turretYaw: yaw, pturretYaw: yaw, vx: 0, vz: 0,
      name: d.name, cls: d.cls, hp: d.hp, maxHp: d.hp, armor: d.armor, radius: d.radius, height: d.height,
      alive: true, lastHit: -99, attacker: 0, cooldown: 0, think: this.rng() * 0.25, target: 0, bornAt: this.time, spotted: [-99, -99], seen: [-99, -99],
    };
  }
  addStructure(type, team, x, z, yaw, extra = {}) {
    return this.add(Object.assign(this.baseEntity('structure', type, team, x, z, yaw, STRUCTURES[type]), { repair: 0, project: null, priority: 'near', lowPower: false, flat: !!STRUCTURES[type].flat }, extra)); // flat: driven over
  }
  buildBase(team) {
    const b = this.map.base, s = team === PLAYER ? 1 : -1, yaw = team === PLAYER ? Math.PI : 0, f = this.factions[team];
    const put = (type, p, extra) => { const e = this.addStructure(type, team, p.x, p.z * s, yaw, extra); e.hp = e.maxHp = e.maxHp * this.rules.baseHp; return e; };
    f.hq = put('hq', b.hq, { shield: SHIELD.max, shieldMax: SHIELD.max, shieldFull: SHIELD.max, shieldDown: 0, shieldHit: -99 });
    f.factory = put('factory', b.factory, { queue: [], offline: 0, exits: b.exits.map((e) => ({ x: e.x, z: e.z * s })) });
    f.shieldgen = put('shieldgen', b.shieldgen);
    f.turrets = b.turrets.map((t) => put('turret', t));
    f.barriers = (b.barriers || []).map((t) => put('barrier', t, { offline: 0 }));
    for (const k of ['battery', 'radar', 'generator', 'repairbay', 'platform']) f[k] = b[k] ? put(k, b[k]) : null;
    f.service = b.service ? { x: b.service.x, z: b.service.z * s } : { x: b.spawn.x, z: b.spawn.z * s }; // where damaged vehicles stop for repairs
    f.spawn = { x: b.spawn.x, z: b.spawn.z * s, yaw };
    f.rally = { x: b.rally.x, z: b.rally.z * s };
  }
  addMech(team) {
    const s = this.factions[team].spawn;
    return this.add(Object.assign(this.baseEntity('mech', 'mech', team, s.x, s.z, s.yaw, MECH), {
      vy: 0, grounded: true, mode: 'walker', morph: 0, pmorph: 0, energy: MECH.energy, weapon: 'autocannon', arm: 1,
      ammo: {}, abilityCd: 0, meleeT: 0, meleeCd: 0, struck: false, swap: 0, respawn: 0, aimYaw: s.yaw, aimPitch: 0, boosting: false,
    }));
  }
  bench(m) { Object.assign(m, { alive: false, benched: true, hp: 0 }); } // a battle without this mech
  addUnit(type, team, x, z, yaw) {
    const f = this.factions[team];
    const u = this.add(Object.assign(this.baseEntity('unit', type, team, x, z, yaw, UNITS[type]), {
      order: { ...f.defaultOrder }, state: 'advance', goal: null, stop: 0, path: null, wp: 0, repath: 0, speed: 0,
      stuck: 0, unstick: 0, lx: x, lz: z, capSite: 0, autoSite: 0, chase: 0, retreatAt: -99, num: ++f.stats.produced, pace: 1,
      gunYaw: yaw, pgunYaw: yaw, cooldown2: 0, target2: 0, arm: 1, braced: 0, moveUntil: -99, patient: 0, mending: false, lift: 0, bank: 0, orbit: 0, run: 'in', brave: false, post: null, leg: 0,
    }));
    f.stats.built[type] = (f.stats.built[type] || 0) + 1;
    return u;
  }

  alive(id) { const e = this.byId.get(id); return e && e.alive ? e : null; }
  units(team) { return this.entities.filter((e) => e.kind === 'unit' && e.alive && e.team === team); }
  // Contested ground: about as far from one headquarters as from the other.
  isFront(p) { const d = (f) => Math.hypot(f.hq.x - p.x, f.hq.z - p.z); return Math.abs(d(this.factions[0]) - d(this.factions[1])) < 140; }
  // Where a destroyed mech returns. Falls back to the base when the chosen outpost is lost or under attack.
  respawnPoint(team) {
    const f = this.factions[team], s = this.byId.get(f.respawnAt), late = Math.min(MECH.respawnMax, (MECH.respawnGrow * Math.max(0, this.time - MECH.respawnFrom)) / 60), home = { ...f.spawn, time: MECH.respawn + late + respawnDelay(this, team), site: null };
    if (!s || s.team !== team || s.disabled || s.contested) return home;
    // The exit on our own side of the outpost comes first.
    const p = this.freeSpot([...s.exits].sort((a, b) => Math.abs(a.z - f.hq.z) - Math.abs(b.z - f.hq.z)), MECH.radius);
    return p ? { x: p.x, z: p.z, yaw: f.spawn.yaw, time: MECH.outpostRespawn + late, site: s } : home;
  }
  respawnOptions(team) { return [null, ...this.sites.filter((s) => s.type === 'outpost' && s.team === team && !s.disabled)]; } // null = headquarters
  setRespawn(f, b) {
    if (b && (b.type !== 'outpost' || b.team !== f.team)) return { ok: false, reason: 'Bu nokta kontrolünde değil' };
    f.respawnAt = b ? b.id : 0; return { ok: true };
  }
  ownedSites(team) { return this.sites.filter((s) => s.team === team); }
  hostile(team, e) { return e.alive && e.team !== NEUTRAL && e.team !== team && !e.disabled; }

  // Free = inside the map, not in a wall and no vehicle standing there.
  freeSpot(spots, radius) {
    return spots.find((p) => !this.nav.isBlocked(p.x, p.z) && !this.entities.some((e) => e.alive && !e.flat && !(e.cls === 'air' && e.y > this.terrain.height(e.x, e.z) + 9) && Math.hypot(e.x - p.x, e.z - p.z) < e.radius + radius + 0.6));
  }
  deploy(building, type) {
    const p = this.freeSpot(building.exits, UNITS[type].radius);
    if (!p) return null;
    const u = this.addUnit(type, building.team, p.x, p.z, Math.atan2(p.x - building.x, p.z - building.z));
    this.emit('deployed', { id: u.id, team: u.team, x: u.x, y: u.y, z: u.z, unit: type });
    return u;
  }

  setOrder(u, order) {
    if (JSON.stringify(u.order) === JSON.stringify(order)) return;
    u.order = { ...order }; u.path = null; u.repath = 0; u.autoSite = 0; u.chase = 0; u.commit = false; u.post = null; u.leg = 0;
    if (u.state === 'retreat') return; // damaged units finish repairs first
    u.state = 'advance';
  }

  // Checks an order and returns a clean copy of it. Nobody can order an attack on something their side does not know about.
  checkOrder(team, o) {
    const no = (reason) => ({ ok: false, reason }), need = ORDERS[o && o.type], P = this.map;
    if (need === undefined) return no('Bilinmeyen emir');
    if (need === 'point') {
      if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) return no('Emir için bir yer seç');
      return { ok: true, order: { ...o, x: Math.max(-P.playX, Math.min(P.playX, o.x)), z: Math.max(-P.playZ, Math.min(P.playZ, o.z)) } };
    }
    if (need === 'site' && !this.sites.some((s) => s.id === o.site)) return no('Burası ele geçirilebilir bir nokta değil');
    if (need === 'unit') { const e = this.alive(o.unit); if (!e || e.team !== team || e.kind !== 'unit') return no('Eşlik edilecek birlik yok'); }
    if (need === 'target') { const e = this.alive(o.target); if (!e || !this.hostile(team, e)) return no('Bu bir düşman hedefi değil'); if (!whereIs(this, team, e)) return no('Hedefin yeri bilinmiyor'); }
    return { ok: true, order: { ...o } };
  }
  // Vehicles of this side that can carry out the order.
  fitFor(team, o, units) {
    const e = o.type === 'attack' ? this.byId.get(o.target) : null;
    return this.units(team).filter((u) => (!units || units.includes(u.id)) && u.id !== o.unit && (!e || [UNITS[u.type], UNITS[u.type].second].some((g) => g && canHit(WEAPONS[g.weapon], e))));
  }

  // Single entry point for player and commander actions. Every rule is checked here, never in the UI.
  exec(c) {
    if (this.over) return { ok: false, reason: 'Savaş bitti' };
    const f = this.factions[c.team];
    const b = c.building !== undefined ? this.byId.get(c.building) : null;
    switch (c.type) {
      case 'produce': return enqueue(this, f, b, c.unit);
      case 'cancel': return cancel(this, f, b, c.index);
      case 'moveUp': return moveUp(f, b, c.index);
      case 'rush': return rush(this, f, b);
      case 'capture': return startCapture(this, this.mechs[c.team]);
      case 'repair': return repair(this, f, b);
      case 'rebuild': return rebuild(this, f, b);
      case 'refit': return refit(this, f, b, c.to);
      case 'priority': return setPriority(this, f, b, c.value);
      case 'respawnAt': return this.setRespawn(f, b);
      case 'orderAll': {
        const r = this.checkOrder(c.team, c.order); if (!r.ok) return r;
        if (!['attack', 'escort'].includes(r.order.type)) f.defaultOrder = { ...r.order }; // those two are tied to one vehicle and mean nothing to units built later
        const list = this.fitFor(c.team, r.order);
        list.forEach((u) => this.setOrder(u, r.order));
        return { ok: true, count: list.length };
      }
      case 'order': { // selected units only
        const r = this.checkOrder(c.team, c.order); if (!r.ok) return r;
        const list = this.fitFor(c.team, r.order, c.units);
        if (!list.length) return { ok: false, reason: r.order.type === 'attack' && c.units.length ? 'Seçili birlikler bu hedefi vuramaz' : 'Emir verilecek birlik yok' };
        list.forEach((u) => this.setOrder(u, r.order));
        return { ok: true, count: list.length };
      }
      case 'formation':
        if (!FORMATIONS[c.value]) return { ok: false, reason: 'Bilinmeyen düzen' };
        f.formation = c.value; return { ok: true };
      case 'transform': case 'jump': case 'ability': case 'weapon': case 'melee': return mechAction(this, this.mechs[c.team], c);
      default: return { ok: false, reason: 'Bilinmeyen komut' };
    }
  }

  repairZone(e) { // friendly ground that repairs e, or null
    const hq = this.factions[e.team].hq;
    if (hq.alive && Math.hypot(hq.x - e.x, hq.z - e.z) < REPAIR.hqRadius) return hq;
    return this.sites.find((s) => s.type === 'outpost' && s.team === e.team && Math.hypot(s.x - e.x, s.z - e.z) < REPAIR.outpostRadius) || null;
  }

  // Speed of field repairs at this place: 0 outside friendly ground, slow at a base without its repair bay.
  repairShare(e) { const z = this.repairZone(e); return !z ? 0 : z.type === 'hq' ? repairSpeed(this, e.team) : 1; }

  step(dt) {
    updateRecord(this, dt); this.time += dt;
    for (const e of this.entities) { e.px = e.x; e.py = e.y; e.pz = e.z; e.pyaw = e.yaw; e.pturretYaw = e.turretYaw; if (e.kind === 'unit') e.pgunYaw = e.gunYaw; }
    this.stepping = true; updateProjectiles(this, dt); updateBlasts(this); this.stepping = false; this.settle();
    if (this.over) return;
    updateWeather(this, dt); updateVision(this, dt); updateHazards(this, dt); if (this.over) return;
    this.pathBudget = 3;
    updateEconomy(this, dt);
    updateProduction(this, dt);
    this.flip = !this.flip; // alternate the update order so neither side always acts first
    this.stepping = true; for (const c of this.commanders) c.pilot.update(dt);
    for (const t of this.flip ? [0, 1] : [1, 0]) updateMech(this, this.mechs[t], this.inputs[t], dt);
    const order = this.flip ? this.entities : [...this.entities].reverse(); for (const b of this.bridges) updateServices(this, b, dt);
    for (const e of order) {
      if (e.kind === 'structure') updateServices(this, e, dt); // ruins can be under reconstruction
      if (!e.alive) continue;
      if (e.kind === 'unit') {
        updateUnit(this, e, dt);
        if (this.time - e.lastHit > REPAIR.delay && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + UNIT_AI.repairRate * this.repairShare(e) * dt);
      } else if (e.kind === 'structure') this.updateStructure(e, dt);
    }
    this.stepping = false; this.settle(); if (this.over || this.clock(dt)) return;
    updateSites(this, dt);
    for (const c of this.commanders) c.update(dt);
    if (this.entities.some((e) => e.kind === 'unit' && !e.alive)) {
      this.entities = this.entities.filter((e) => e.kind !== 'unit' || e.alive || (this.byId.delete(e.id), false));
    }
  }

  updateStructure(e, dt) {
    const d = STRUCTURES[e.type], power = e.team === NEUTRAL || powered(this, e.team);
    if (e.type === 'hq') {
      const gen = this.factions[e.team].shieldgen.alive;
      if (!gen) { e.shield = 0; e.shieldMax = 0; }
      else if (e.shieldDown > 0) {
        e.shieldDown -= dt * (power ? 1 : BASE.shield);
        if (e.shieldDown <= 0) { e.shield = e.shieldMax * 0.35; this.emit('shieldUp', { team: e.team }); }
      } else if (this.time - e.shieldHit > SHIELD.regenDelay) e.shield = Math.min(e.shieldMax, e.shield + SHIELD.regen * shieldSpeed(this, e.team) * dt);
    } else if (e.type === 'barrier') {
      if (!power && !e.disabled) { e.disabled = true; e.offline = d.offline * 0.5; e.hp = 0; this.emit('barrierDown', { id: e.id, team: e.team, x: e.x, y: e.y, z: e.z }); } // no power, no barrier
      else if (!e.disabled && this.time - e.lastHit > SHIELD.regenDelay) e.hp = Math.min(e.maxHp, e.hp + d.regen * dt);
    }
    if (e.offline > 0 && (power || e.type !== 'barrier')) {
      e.offline -= dt; e.hp = e.maxHp * 0.6 * (1 - Math.max(0, e.offline) / d.offline);
      if (e.offline <= 0) { e.disabled = false; e.hp = e.maxHp * 0.6; this.emit('backOnline', { id: e.id, unit: e.type, team: e.team, x: e.x, y: e.y, z: e.z }); }
    }
    if (d.weapon && e.team !== NEUTRAL && !e.disabled && !e.project) updateGun(this, e, d, dt);
    // Slow self repair out of combat, not for the headquarters. A building that is about to collapse needs real repairs.
    const M = BASE.mend;
    if (e.type !== 'hq' && !e.disabled && e.team !== NEUTRAL && this.time - e.lastHit > M.delay && e.hp < e.maxHp && stageOf(e) < 4) e.hp = Math.min(e.maxHp, e.hp + (M.rate + (e.siteName ? 0 : M.bay * baseWork(this, e.team, 'repairbay'))) * dt);
  }

  // Time limit. Both sides are warned, then the state of the headquarters decides, then territory, then damage.
  get left() { return this.limit ? Math.max(0, this.limit - this.time) : Infinity; }
  clock(dt) {
    if (!this.limit) return false;
    for (const s of MATCH.warn) if (this.left <= s && this.left + dt > s && this.limit > s) this.emit('timeLeft', { seconds: s });
    if (this.left > 0) return false;
    const F = this.factions, diff = (...v) => { for (const [a, b, min] of v) if (Math.abs(a - b) > min) return a > b ? 0 : 1; return NEUTRAL; };
    this.end(diff([F[0].hq.hp / F[0].hq.maxHp, F[1].hq.hp / F[1].hq.maxHp, MATCH.margin], [this.ownedSites(0).length, this.ownedSites(1).length, 0], [F[0].stats.damage, F[1].stats.damage, 1]), 'time');
    return true;
  }
  end(winner, reason) {
    this.over = { winner, draw: winner === NEUTRAL, time: this.time, reason };
    this.projectiles.length = 0; this.blasts.length = 0;
    this.emit('over', { winner, reason });
  }
  // A headquarters has fallen. The battle is decided once everything that happens at this moment is counted.
  finish(loser) { if (!this.fallen.includes(loser)) this.fallen.push(loser); if (!this.stepping) this.settle(); }
  settle() {
    if (this.over || !this.fallen.length) return;
    const both = this.fallen.length > 1, S = this.factions.map((f) => f.stats.damage);
    const winner = !both ? 1 - this.fallen[0] : MATCH.bothFall === 'damage' && S[0] !== S[1] ? (S[0] > S[1] ? 0 : 1) : NEUTRAL; // NEUTRAL: a draw
    this.end(winner, 'hq');
  }
}