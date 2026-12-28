// Strategic AI. It only acts through world.exec / world.setOrder and pays the same prices as the player.
import { DIFFICULTY, ECONOMY, NEUTRAL, MATCH, REFIT, COMMANDER, UNITS, PRODUCERS, REBUILD, PILOT_WEIGHT } from '../config.js';
import { canRepair, canRebuild, isTower, isSite } from './structures.js';
import { population, producersOf, countOf, canProduce, KEYS } from './economy.js';
import { dist, isLine, aaGuns, popOf, sum, strength } from './tactics.js';
import { recall, confidence } from './vision.js';
import { Strategist, laneOf } from './strategist.js';
import { Pilot } from './pilot.js';

// Rule of a custom battle: an aggressive commander attacks earlier and with smaller groups. Its means stay the same.
const temper = (d, k) => (k === 1 ? d : { ...d, patience: d.patience / k, wave: Math.max(2, Math.round(d.wave / Math.sqrt(k))), baseWave: Math.max(4, Math.round(d.baseWave / Math.sqrt(k))) });

export class Commander {
  constructor(world, team, difficulty) {
    this.w = world; this.team = team; this.d = temper(DIFFICULTY[difficulty], world.rules.aggression);
    this.state = 'EXPANSION'; this.timer = 1.5; this.strike = null; this.lostSite = 0; this.lostAt = -99;
    this.owned = new Set(); this.log = []; this.air = 0; this.want = null; this.scoutAt = -999;
    this.pilot = new Pilot(this); this.last = null; // the mech of this side and what the commander knew when it last thought
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = this.d.think;
    const mind = (this.mind = this.d.plan ? this.mind || new Strategist(this) : null);
    const s = (this.last = this.evaluate());
    const next = this.decide(s);
    if (next !== this.state) { this.state = next; this.log.push({ t: Math.round(this.w.time), state: next }); }
    this.act(s);
    if (mind) mind.focus(s);
    this.manage(s);
    this.produce(s);
  }

  // The battlefield as this side knows it: vehicles in sight or remembered, buildings, sites and its own forces.
  evaluate() {
    const { w, team, mind } = this, me = w.factions[team], foe = w.factions[1 - team];
    const all = w.units(team), units = all.filter(isLine), support = all.filter((u) => !isLine(u)), foes = recall(w, team, this.d.memory), fresh = foes.filter((e) => w.time - e.t < 10);
    const sure = confidence(w, team), power = strength(units), known = strength(foes.filter((u) => u.type !== 'scout')), line = sum(units);
    const foePower = known + Math.max(0, COMMANDER.assume * power - known) * (1 - sure); // what nobody has looked at may hide an army
    if (mind) mind.observe({ me, foe, fresh });
    const now = w.ownedSites(team), open = this.d.focus && w.time > this.d.patience && power >= this.d.baseWave * 0.6 && power > foePower * COMMANDER.open; // the best commander strikes while the other side is weak
    const rival = w.mechs[1 - team], down = !rival.alive && !rival.benched; // everybody hears about a mech that was destroyed
    for (const id of this.owned) if (!now.some((s) => s.id === id)) { this.lostSite = id; this.lostAt = w.time; }
    this.owned = new Set(now.map((s) => s.id));
    const nearBase = fresh.filter((e) => dist(e, me.hq) < 125);
    const s = { me, foe, units, support, line, foes, fresh, sure, power, foePower, open, down, now, nearBase, targets: w.sites.filter((q) => q.team !== team) };
    s.threatened = now.filter((q) => (q.capTeam === 1 - team && q.progress > 0) || w.time - q.lastHit < 6 || (mind && mind.incoming(s, q)))
      .sort((a, b) => (b.type === 'outpost') - (a.type === 'outpost')); // outposts matter most
    return s;
  }

  decide(s) {
    const { w } = this;
    this.updateStrike(s);
    if (s.nearBase.length || w.time - Math.max(s.me.hq.lastHit, s.me.hq.shieldHit) < 6) return 'DEFENSE';
    if (this.strike) return this.strike.base ? 'FINAL_ASSAULT' : 'OFFENSIVE';
    if (s.threatened.length) return 'REINFORCEMENT';
    if (w.time - this.lostAt < 30 && s.units.length >= 2 && s.power > s.foePower * 0.7) return 'COUNTERATTACK';
    if (s.targets.some((t) => t.team === NEUTRAL)) return 'EXPANSION';
    return 'OFFENSIVE';
  }

  // A strike group is committed together. New tanks gather for the next one instead of trickling in.
  updateStrike(s) {
    const k = this.strike;
    if (!k) return;
    k.units = k.units.filter((u) => u.alive);
    const done = !k.base && this.w.byId.get(k.site).team === this.team;
    // A raid that drags on is called off, and it never holds back a full assault.
    const stale = !k.base && (this.w.time - k.at > COMMANDER.raidTime || s.power >= this.siege(s));
    if (done || stale || k.units.length <= k.size * (k.base ? 0.25 : 0.5)) this.strike = null;
    else if (this.mind && this.mind.losing(s, k)) { this.mind.fallBack(k); this.strike = null; }
  }

  // Army for an assault on their base. Every gun that is down there makes it easier, and buildings are known to everybody.
  siege(s) {
    const guns = [...s.foe.turrets, s.foe.battery].filter(Boolean), up = guns.filter((e) => e.alive).length / Math.max(1, guns.length);
    const m = this.w.mechs[this.team], own = m.alive && this.d.pilot.storm ? PILOT_WEIGHT * (m.hp / m.maxHp) : 0; // the mech takes part
    return Math.max(3, Math.ceil(this.d.baseWave * (COMMANDER.bare + (1 - COMMANDER.bare) * up) * (s.down ? COMMANDER.strike : 1) - own));
  }

  nearest(units, p) { return [...units].sort((a, b) => dist(a, p) - dist(b, p)); }

  act(s) {
    const { w, mind } = this, set = (u, o) => { if (!mind || !mind.busy(u)) w.setOrder(u, o); };
    // An attack on their base continues while the rest defends; a raid on a tower is called back.
    if (this.state === 'DEFENSE' && this.strike && !this.strike.base) this.strike = null;
    const k = this.strike;
    if (k) k.units.forEach((u) => set(u, mind && mind.waits(s, k, u) ? { type: 'sweep', x: k.flank.at.x, z: k.flank.at.z } : k.base ? { type: 'attackBase' } : { type: 'capture', site: k.site }));
    const rest = k ? s.units.filter((u) => !k.units.includes(u)) : s.units;
    // Artillery, helicopters and repair vehicles think for themselves and join a full assault.
    s.support.forEach((u) => set(u, { type: k && k.base && u.type !== 'scout' && u.type !== 'phantom' ? 'attackBase' : 'auto' }));
    switch (this.state) {
      case 'DEFENSE': {
        const p = s.nearBase[0] || s.me.rally, near = this.nearest(rest, p), need = mind ? mind.enough(s, near, p, true) + 1 : Math.ceil(s.nearBase.length * 1.5) + 1;
        if (mind) this.advance(s, near.slice(need), set); // the rest keeps up the pressure
        near.slice(0, need).forEach((u) => set(u, { type: 'defend', x: Math.round(p.x / 10) * 10, z: Math.round(p.z / 10) * 10 }));
        break;
      }
      case 'REINFORCEMENT': {
        // Send what the raid needs, the rest keeps working: with many sites something is always under attack.
        const p = s.threatened[0], near = this.nearest(rest, p), need = mind ? mind.enough(s, near, p) : this.answer(s, p);
        near.slice(0, need).forEach((u) => set(u, { type: 'defend', x: p.x, z: p.z }));
        this.advance(s, near.slice(need), set); break;
      }
      case 'COUNTERATTACK': {
        const p = w.byId.get(this.lostSite), near = this.nearest(rest, p), need = this.answer(s, p) + 1;
        near.slice(0, need).forEach((u) => set(u, { type: 'capture', site: p.id }));
        this.advance(s, near.slice(need), set); break;
      }
      case 'EXPANSION': this.advance(s, rest, set); break;
      default: this.gather(s, rest, set);
    }
  }
  answer(s, p) { return Math.max(2, s.foes.filter((e) => dist(e, p) < 70).length + 1); }
  // Neutral ground first. Once most of the map is ours two tanks collect the remains and the others prepare the attack.
  advance(s, units, set) {
    if (!units.length) return;
    const free = s.targets.filter((t) => t.team === NEUTRAL), most = s.now.length > this.w.sites.length / 2;
    if (free.length && !most) return this.expand(s, units, set);
    const near = free.length ? this.nearest(units, free[0]) : units, n = free.length ? 2 : 0;
    if (n) this.expand(s, near.slice(0, n), set);
    this.gather(s, near.slice(n), set);
  }
  value(s, t) { // lower is better
    const guard = this.mind ? this.mind.guard(s, t) : s.foes.filter((e) => dist(e, t) < 60).length;
    return dist(t, s.me.hq) + (t.team === NEUTRAL ? 0 : 60) + guard * 35 - (t.type === 'outpost' ? (this.d.focus ? 60 : 30) : 0);
  }

  expand(s, units, set) {
    const list = s.targets.filter((t) => t.team === NEUTRAL).sort((a, b) => this.value(s, a) - this.value(s, b));
    const free = [...units];
    // Send the closest unit to each site; extra units double up on the best ones.
    for (let i = 0; free.length; i++) {
      const t = list[i % list.length], u = this.nearest(free, t)[0];
      free.splice(free.indexOf(u), 1);
      set(u, { type: 'capture', site: t.id });
    }
  }

  gather(s, units, set) {
    const target = [...s.targets].sort((a, b) => this.value(s, a) - this.value(s, b))[0];
    const weak = s.foe.hq.hp / s.foe.hq.maxHp < 0.5;
    const full = this.siege(s), late = this.w.left < MATCH.late, base = (late || this.w.time > this.d.patience) && (!target || s.power >= full || weak || s.open || late); // the last minutes of a limited battle
    const need = !base ? (target ? this.d.wave : Infinity) : weak || s.open || late ? Math.min(full, Math.ceil(this.d.baseWave * 0.6)) : full;
    // Gather close to the goal, but on the side where the army already is: the way across their front costs tanks.
    const mid = { x: units.reduce((n, u) => n + u.x, 0) / (units.length || 1), z: units.reduce((n, u) => n + u.z, 0) / (units.length || 1) }, goal = base || !target ? s.foe.hq : target, far = (q) => dist(q, goal) + dist(q, mid) * 0.3;
    const spot = s.now.length ? [...s.now].sort((a, b) => far(a) - far(b))[0] : s.me.rally, rally = this.mind && !base ? this.mind.post(s, spot) : spot;
    const ready = units.filter((u) => dist(u, rally) < 60 && u.state !== 'retreat' && u.hp > u.maxHp * 0.4);
    if (!this.strike && sum(ready) >= need) this.strike = { base, site: target ? target.id : 0, units: ready, size: ready.length, at: this.w.time, flank: this.mind && base ? this.mind.flank(s, ready) : null };
    else if (this.strike && this.strike.base && this.d.reinforce && sum(ready) >= this.d.reinforce) this.strike.units.push(...ready); // keep the siege supplied
    units.forEach((u) => { if (!this.strike || !this.strike.units.includes(u)) set(u, { type: 'defend', x: rally.x, z: rally.z }); });
  }

  // Upkeep of the territory: repairs, reconstruction and, for the best commander, better guns.
  manage(s) {
    const { w, team, d } = this, f = s.me;
    if (w.rng() < d.skip) return;
    const run = (type, b, extra) => w.exec({ type, team, building: b.id, ...extra });
    const mine = w.entities.filter((e) => e.kind === 'structure' && e.team === team);
    const hurt = mine.filter((b) => b.hp < b.maxHp * 0.6 && w.time - b.lastHit > 5 && canRepair(w, f, b).ok).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) run('repair', hurt);
    const rank = (e) => COMMANDER.rebuild.indexOf(e.type) + 1 || 9, ruin = w.entities.filter((e) => e.kind === 'structure' && (e.disabled || !e.alive) && canRebuild(w, f, e).ok).sort((a, b) => rank(a) - rank(b))[0];
    if (ruin && f.alloy > REBUILD[isSite(w, ruin) ? 'tower' : ruin.type].cost.alloy + COMMANDER.spare) run('rebuild', ruin);
    // A broken bridge costs detours: whoever is close by puts it up again, unless the army is needed at home.
    const gap = this.state !== 'DEFENSE' && w.bridges.find((b) => (b.alive ? b.hp < b.maxHp * 0.35 && w.time - b.lastHit > 8 && canRepair(w, f, b).ok : canRebuild(w, f, b).ok));
    if (gap && f.alloy > REBUILD.bridge.cost.alloy + COMMANDER.spare * 2) run(gap.alive ? 'repair' : 'rebuild', gap);
    if (d.manage < 2) return;
    if (f.priority !== 'capture') w.exec({ type: 'priority', team, value: 'capture' });
    if (f.formation !== 'assault') w.exec({ type: 'formation', team, value: 'assault' });
    // Learns from the player's habits: aircraft and a hovering mech are answered with guided missiles.
    const foe = s.fresh.find((e) => e.kind === 'mech');
    if (foe) this.air += ((foe.hover ? 1 : 0) - this.air) * 0.1;
    const wings = sum(s.foes.filter((u) => u.cls === 'air' && u.type !== 'scout')), covered = mine.some((b) => ['missileTower', 'aaTower'].includes(b.type) && w.isFront(b));
    const want = this.air > 0.6 || (wings >= 4 && !covered) ? 'missileTower' : 'plasmaTower', cost = REFIT[want];
    if (f.energy < cost.energy + COMMANDER.reserve.energy || f.alloy < cost.alloy + COMMANDER.reserve.alloy || mine.some((b) => b.project)) return;
    const list = mine.filter((b) => isSite(w, b) && isTower(b.type) && w.isFront(b) && b.type !== want && b.type !== 'plasmaTower' && w.time - b.lastHit > 10);
    const t = (this.mind && list.find((b) => laneOf(b) === this.mind.axis())) || list[0]; // the lane they attack through comes first
    if (t) run('refit', t, { to: want });
  }

  // Share of the army each type should have. The best commander shifts it to counter what the other side fields.
  shares(s) {
    const m = { ...this.d.mix };
    if (s.line < 4) { delete m.repair; delete m.siege; } // support comes after a front line
    if (!this.d.adapt) return m;
    const total = s.foes.reduce((n, u) => n + popOf(u), 0) || 1, part = (f) => s.foes.filter(f).reduce((n, u) => n + popOf(u), 0) / total;
    const air = part((u) => u.cls === 'air'), heavy = part((u) => u.cls === 'heavy'), aa = aaGuns(this.w, this.team).filter((e) => e.type !== 'battery').length; // the battery every base has guards only that base
    if (air > 0.12) { m.phantom = (m.phantom || 0) + 8 * air; m.raptor *= 1 + air; m.titan *= 1 - air * 0.7; }
    if (heavy > 0.3) { m.titan *= 1.5; m.viper *= 1.3; }
    if (aa) m.viper *= Math.max(0.2, 1 - aa * 0.35);
    if (s.targets.filter((t) => t.team === 1 - this.team).length >= 3) m.siege = (m.siege || 0) * 1.6;
    return m;
  }

  // Types that still make sense for this building.
  choices(s, b) {
    const { w, team } = this, m = this.shares(s);
    return PRODUCERS[b.type].units.filter((k) => {
      const d = UNITS[k]; if (!m[k] || countOf(w, team, k) >= (d.limit || COMMANDER.most[k] || 99)) return false;
      if (k === 'scout' && w.time - this.scoutAt < (s.sure < 0.4 ? COMMANDER.blindEvery : COMMANDER.scoutEvery)) return false;
      return !d.limit || canProduce(w, s.me, b, k).ok; // the limited one only once it is affordable
    });
  }
  // Whatever the army is shortest of.
  choose(s, b) {
    const { w, team } = this, f = s.me, m = this.shares(s), can = PRODUCERS[b.type].units;
    if (this.state === 'DEFENSE') return can.filter((k) => UNITS[k].captures && !UNITS[k].limit && canProduce(w, f, b, k).ok).sort((p, q) => UNITS[q].hp - UNITS[p].hp)[0] || 'raptor';
    let best = null, bs = -1; // like handing out seats by votes: small shares get their turn too
    for (const k of this.choices(s, b)) {
      const d = UNITS[k], n = Math.max(countOf(w, team, k), (f.stats.built[k] || 0) * COMMANDER.lost); // what was lost counts in part: an army that never lives long would otherwise only ever be Raptors
      const score = m[k] / (2 * n * d.pop + d.pop) + (d.limit ? 20 : 0); if (score > bs) { bs = score; best = k; }
    }
    return best;
  }

  produce(s) {
    const { w, team, d } = this, f = s.me;
    if (w.rng() < d.skip) return;
    const list = producersOf(w, team).filter((b) => !b.disabled);
    list.sort((a, b) => a.queue.length - b.queue.length);
    // With a solid front line and enough ground the next goal is a Dreadnought: everything is saved for it until it is on the assembly line.
    const M = COMMANDER.mega, big = d.mix.dreadnought && !s.open && !countOf(w, team, 'dreadnought') && w.time > M.time && this.state !== 'DEFENSE' && s.now.length >= M.sites && s.line >= (this.want === 'dreadnought' ? M.line * 0.6 : Math.max(M.line, Math.min(M.enough, this.siege(s))));
    // The main factory decides what the army needs next and sticks to it. Outposts only spend what that leaves over.
    const main = f.factory, busy = main.disabled || main.queue.length >= d.queue;
    if (big) this.want = 'dreadnought';
    else if (busy || this.state === 'DEFENSE' || (this.want && !this.choices(s, main).includes(this.want))) this.want = null;
    if (!busy && !this.want) this.want = this.choose(s, main);
    for (const b of list) {
      if (b.queue.length < d.queue) {
        const unit = b === main ? this.want : this.choose(s, b), keep = b !== main && this.want ? UNITS[this.want].cost : null;
        if (unit && keep && KEYS.some((k) => f[k] < (keep[k] || 0) + (UNITS[unit].cost[k] || 0))) continue;
        if (unit && (!big || unit === 'dreadnought')) {
          const r = w.exec({ type: 'produce', team, building: b.id, unit });
          if (r.ok && b === main) this.want = null;
          if (r.ok && unit === 'scout') this.scoutAt = w.time;
        }
      }
      if (d.rush && b.queue[0] && f.cp > ECONOMY.rushCost * 2 + (big ? UNITS.dreadnought.cost.cp : 0)) w.exec({ type: 'rush', team, building: b.id });
    }
  }
}
