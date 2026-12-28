// Behaviour of autonomous vehicles. Each ground class has its own way of thinking and shares the driving code.
// Aircraft are in flight.js.
import { UNITS, UNIT_AI, WEAPONS, STRUCTURES, NEUTRAL, FORMATION, SPOT, WATER } from '../config.js';
import { pickTarget, aimAndFire, gap, turnTo, wrap, spottedBy, seenBy, SECOND } from './combat.js';
import { dist, isLine, isGun, nearest, around, lineOf, groundFoes, repairPoint, patrolPoint, charge, quarry } from './tactics.js';
import { sees } from './vision.js';
import { groupOf, slotOf, formationPoint } from './formation.js';
import { airThink, fly } from './flight.js';
import { bump, weightOf, passes } from './props.js';
import { slopeFactor, fordFactor, grip } from './ground.js';

export function updateUnit(w, u, dt) {
  const d = UNITS[u.type], s = d.second;
  u.think -= dt; u.repath -= dt;
  if (u.think <= 0) {
    u.think = UNIT_AI.think * (0.9 + w.rng() * 0.2); u.pace = 1;
    if (d.air) airThink(w, u, d); else THINK[d.ai](w, u, d);
    if (s && s.own) { const wp = WEAPONS[s.weapon], t = pickTarget(w, u, wp.range, s.muzzle, (e) => (e.cls === 'air' ? -30 : 0) + (e.kind === 'structure' ? 40 : 0), { gun: wp, reach: true }); u.target2 = t ? t.id : 0; }
    if (d.spot) spot(w, u);
  }
  if (d.air) fly(w, u, d, dt); else drive(w, u, d, dt);
  if (d.deploy) { // stabilisers must be down to fire and up to drive
    const move = u.goal && dist(u, u.goal) > u.stop;
    u.braced = Math.max(0, Math.min(1, u.braced + (move ? -dt / 0.8 : Math.abs(u.speed) < 0.4 ? dt / d.deploy : 0)));
  }
  const ready = d.air ? u.lift > 0.5 : !d.deploy || u.braced >= 1;
  aimAndFire(w, u, d, w.alive(u.target), dt, undefined, ready);
  if (s) aimAndFire(w, u, s, w.alive(s.own ? u.target2 : u.target), dt, SECOND, ready);
  if (d.heal) mend(w, u, d, dt);
}

// Scout: everything in sight is marked for the whole team.
function spot(w, u) {
  for (const e of w.entities) {
    if (!w.hostile(u.team, e) || !sees(w, u, e)) continue;
    const old = w.time - e.spotted[u.team]; e.spotted[u.team] = w.time + SPOT.time;
    if (e.kind === 'unit' && old > 45 && (e.type === 'dreadnought' || e.type === 'siege')) w.emit('spotted', { team: u.team, unit: e.type, x: e.x, z: e.z });
  }
}

function autoSite(w, u) {
  const cur = w.byId.get(u.autoSite);
  if (cur && cur.team !== u.team) return cur;
  let best = null, bs = 1e9;
  for (const s of w.sites) {
    if (s.team === u.team) continue;
    const taken = w.entities.filter((o) => o.kind === 'unit' && o.alive && o.team === u.team && o !== u && o.autoSite === s.id).length;
    const score = dist(u, s) + taken * 70 + (s.team !== NEUTRAL ? 60 : 0);
    if (score < bs) { bs = score; best = s; }
  }
  u.autoSite = best ? best.id : 0;
  return best;
}

function setCaptureGoal(w, u, s) {
  const zone = STRUCTURES[s.type].zone;
  u.goal = around(u, s, s.radius + u.radius + 3); u.stop = 3.5;
  if (!isLine(u)) return;
  if (dist(u, s) < zone - 1) { u.capSite = s.id; if (s.team !== u.team) u.state = 'capture'; }
}

// Take a place around a point: in formation when one is chosen, otherwise loosely spread.
function station(w, u, p, loose, heading) {
  const kind = w.factions[u.team].formation;
  if (kind !== 'none') { const g = groupOf(w, u); if (g.length > 1) { u.goal = formationPoint(w, kind, g, u, p, heading); u.stop = 3; return; } }
  u.goal = around(u, p, loose); u.stop = 5;
}

// Advance on the enemy headquarters. In formation the heaviest vehicle leads and waits for stragglers.
function assault(w, u, hq, range) {
  const kind = w.factions[u.team].formation;
  u.goal = { x: hq.x, z: hq.z }; u.stop = range * 0.8 + hq.radius;
  if (kind === 'none' || dist(u, hq) < FORMATION.dissolve) return;
  const g = groupOf(w, u), lead = g[0];
  if (g.length < 2 || !lead) return;
  if (u === lead) { const late = g.filter((o) => dist(o, u) > 45 && dist(o, u) < 200).length; if (late > (g.length - 1) * 0.34) u.pace = 0.35; return; }
  if (dist(u, lead) > 170) return; // too far away to join, take the road
  const [r, f] = slotOf(kind, g, lead), s = Math.sin(lead.yaw), c = Math.cos(lead.yaw), ahead = lead.speed; // the anchor is where the leader's own slot meets the leader
  u.goal = formationPoint(w, kind, g, u, { x: lead.x - s * (f - ahead) + c * r, z: lead.z - c * (f - ahead) - s * r }, lead.yaw); u.stop = 3;
}

function objective(w, u) {
  const o = u.order, f = w.factions[u.team], hq = w.factions[1 - u.team].hq, range = WEAPONS[UNITS[u.type].weapon].range, facing = f.hq.z > 0 ? Math.PI : 0;
  u.state = 'advance';
  switch (o.type) {
    case 'auto': {
      const s = autoSite(w, u);
      if (s) return setCaptureGoal(w, u, s);
      // Everything is ours: guard the front until the group is strong enough, then attack together.
      if (!u.commit) {
        const ready = w.units(u.team).filter((q) => isLine(q) && !q.commit && q.order.type === 'auto' && q.state !== 'retreat' && w.isFront(q));
        if (ready.reduce((n, q) => n + UNITS[q.type].pop, 0) >= UNIT_AI.autoGroup) ready.forEach((q) => { q.commit = true; });
      }
      if (u.commit) return assault(w, u, hq, range);
      const line = w.sites.filter((q) => w.isFront(q)), front = line[u.num % line.length];
      u.goal = around(u, front, front.radius + 8); u.stop = 5; return;
    }
    case 'capture': return setCaptureGoal(w, u, w.byId.get(o.site));
    case 'attackBase': return assault(w, u, hq, range);
    case 'defend': case 'sweep': case 'move': return station(w, u, o, 12, facing); // they differ in how a fight on the way is handled
    case 'patrol': { u.state = 'patrol'; const p = patrolPoint(u, o); u.goal = w.nav.snap(p.x + (u.num % 3) * 7 - 7, p.z); u.stop = 5; return; }
    case 'follow': case 'escort': {
      const e = charge(w, u); if (o.type === 'escort') u.state = 'escort';
      return e ? station(w, u, e, e.radius + 11, e.yaw) : station(w, u, f.rally, 12, facing);
    }
    case 'hold': u.goal = null; u.state = 'hold'; return;
    case 'retreat': return station(w, u, f.rally, 14, facing);
    default: u.goal = null;
  }
}

// Survival first: pull back for repairs when badly hurt and under fire. True while the vehicle is out of the fight.
function fallBack(w, u, target, share) {
  if (u.state === 'retreat') {
    if (u.hp / u.maxHp < UNIT_AI.returnHp && u.retreatGoal) { u.goal = u.retreatGoal; u.stop = 5; return true; }
    u.state = 'advance'; return false;
  }
  if (u.hp / u.maxHp >= share || w.time - u.lastHit >= 3 || w.time - u.retreatAt <= UNIT_AI.retreatCooldown || u.order.type === 'hold' || w.repairZone(u)) return false;
  let friends = 0, foes = 0;
  for (const e of w.entities) {
    if (!e.alive || e.kind === 'structure' || dist(u, e) > 70 || !seenBy(w, u.team, e)) continue;
    const n = e.kind === 'mech' ? 2 : UNITS[e.type].pop; if (e.team === u.team) friends += n; else foes += n;
  }
  if (foes < friends && !(target && target.kind === 'structure')) return false;
  u.state = 'retreat'; u.commit = false; u.retreatAt = w.time; u.retreatGoal = repairPoint(w, u); u.goal = u.retreatGoal; u.stop = 5;
  return true;
}

// Front line classes. bias: lower means attacked first.
const LINE = {
  assault: { chase: UNIT_AI.chaseTime, retreat: UNIT_AI.retreatHp, bias: () => (e) => (isGun(e) ? -10 : e.cls === 'heavy' ? 8 : 0) },
  // Heavy targets and defences first, then whoever is shooting at a light vehicle close by.
  breaker: { chase: 1.5, retreat: 0.22, bias: (w, u) => (e) => { const v = w.byId.get(e.target); return (isGun(e) ? -24 : e.cls === 'heavy' ? -24 : 0) + (v && v.kind === 'unit' && v.team === u.team && v.cls === 'light' && dist(u, v) < 45 ? -16 : 0); } },
  dreadnought: { chase: 0, retreat: 0.22, bias: () => (e) => (isGun(e) ? -34 : e.cls === 'heavy' ? -22 : 0) },
};

function lineThink(w, u, d) {
  const p = LINE[d.ai], gun = WEAPONS[d.weapon], range = gun.range, goalSite = u.autoSite || (u.order.type === 'capture' ? u.order.site : 0), prefer = p.bias(w, u), prey = u.order.type === 'attack' ? quarry(w, u) : null;
  const target = pickTarget(w, u, d.detect, d.muzzle, (e) => (e.id === goalSite ? -26 : 0) + prefer(e) - (prey && prey.e === e ? 400 : 0), { gun });
  u.target = target ? target.id : 0; u.capSite = 0;
  if (fallBack(w, u, target, p.retreat)) return;
  if (prey) { // close in until the target is in range and in view, shooting at others on the way
    u.chase = 0; u.state = prey.seen ? 'engage' : 'advance';
    if (target === prey.e && gap(u, target) < range * 0.92) u.goal = null; else { u.goal = { x: prey.at.x, z: prey.at.z }; u.stop = 8 + (prey.at.radius || 0); }
    return;
  }

  if (d.ai === 'dreadnought' && u.order.type === 'auto') { // straight for their headquarters, slowing down when the escort is missing
    const f = w.factions, away = dist(u, f[u.team].hq) > 200;
    u.state = 'advance'; assault(w, u, f[1 - u.team].hq, range);
    if (away && lineOf(w, u.team, u).filter((o) => dist(o, u) < 90).length < 2) u.pace = 0.55;
  } else objective(w, u);
  if (!target || u.order.type === 'follow' || u.order.type === 'retreat' || u.state === 'hold' || u.state === 'capture') { u.chase = 0; return; }
  const g = gap(u, target), o = u.order;
  if (o.type === 'move' && dist(u, u.goal) > u.stop + 2) { u.chase = 0; return; } // keeps driving until it is there, the turret fires on the move
  if (o.type === 'escort') { const c = w.alive(u.order.unit); if (g < range * 0.92 && c && dist(u, c) < 40) { u.goal = null; u.chase = 0; } return; } // never leaves its charge
  if (target.kind === 'structure' && STRUCTURES[target.type].minor && u.goal && dist(u, u.goal) > u.stop) { u.chase = 0; return; } // minor buildings are shot at in passing
  if (g < range * 0.92) { u.goal = null; u.state = 'engage'; u.chase = 0; return; }
  // Out of range: close in on it, but give up quickly on things that keep running away.
  if (u.chase < p.chase && target.cls !== 'air' && (target.kind !== 'structure' || target.id === goalSite) && (o.type !== 'defend' || dist(target, o) < 80)) {
    u.chase += UNIT_AI.think; u.state = 'engage';
    u.goal = { x: target.x, z: target.z }; u.stop = range * 0.85;
  }
}

// Structure the artillery should work on next.
function siegeTarget(w, u) {
  const foe = 1 - u.team, o = u.order, F = w.factions[foe], base = [...F.turrets, F.battery, F.shieldgen, F.hq].filter((e) => e && e.alive), sites = w.sites.filter((s) => s.team === foe && !s.disabled);
  if (o.type === 'capture') { const s = w.byId.get(o.site); return s.team === foe ? s : null; }
  if (o.type === 'attackBase' || !sites.length || w.ownedSites(u.team).length > w.sites.length / 2) return nearest(o.type === 'attackBase' ? base : [...base, ...sites], u);
  return nearest(sites, u);
}

function siegeThink(w, u, d) {
  const gun = WEAPONS[d.weapon], home = Math.sign(w.factions[u.team].hq.z), prey = u.order.type === 'attack' ? quarry(w, u) : null;
  const t = pickTarget(w, u, gun.range * 0.97, d.muzzle, (e) => (e.kind === 'structure' ? -62 : 0) + (isGun(e) ? -25 : 0) - (prey && prey.e === e ? 400 : 0), { gun, indirect: (e, g) => e.kind === 'structure' || g <= d.detect || spottedBy(w, u.team, e) });
  u.target = t ? t.id : 0; u.capSite = 0;
  if (fallBack(w, u, null, 0.5)) return;
  // Threatened: give up the position and set up again further back.
  const foe = nearest(groundFoes(w, u.team), u), close = foe && dist(foe, u) < gun.minRange + 4;
  if (u.order.type !== 'hold') {
    if (close || (w.time - u.lastHit < 1.5 && w.time > u.moveUntil)) {
      const a = close ? Math.atan2(u.x - foe.x, u.z - foe.z) : (u.num % 2 ? 1 : -1) * 1.2 + (home > 0 ? 0 : Math.PI);
      u.moveUntil = w.time + 5; u.escape = w.nav.snap(u.x + Math.sin(a) * 26, u.z + Math.cos(a) * 26 + home * 18);
    }
    if (w.time < u.moveUntil && u.escape && dist(u, u.escape) > 5) { u.goal = u.escape; u.stop = 4; u.state = 'relocate'; return; }
  }
  if (!['auto', 'attackBase', 'capture', 'attack'].includes(u.order.type)) { objective(w, u); if (t && u.state === 'patrol') { u.goal = null; u.state = 'engage'; } else if (t && u.state === 'advance' && (!u.goal || dist(u, u.goal) <= u.stop)) u.state = 'engage'; return; }
  const aim = prey ? prey.at : siegeTarget(w, u), line = lineOf(w, u.team, u);
  if (aim) {
    const g = gap(u, aim);
    if (g < gun.range * 0.94 && g > gun.minRange && (t || !prey || prey.seen)) { u.goal = null; u.state = 'engage'; if (!t && aim.kind === 'structure') u.target = aim.id; return; }
    if (prey || line.some((o) => dist(o, aim) < dist(u, aim) - 8)) { u.goal = { x: aim.x, z: aim.z }; u.stop = prey && !prey.seen ? 8 : gun.range * 0.88 + (aim.radius || 0); u.state = 'advance'; return; }
  }
  const lead = nearest(line, aim || w.factions[1 - u.team].hq); // never in front of the front line
  u.goal = lead ? w.nav.snap(lead.x + (u.num % 2 ? 9 : -9), lead.z + home * 24) : w.factions[u.team].rally; u.stop = 8; u.state = t ? 'engage' : 'advance';
}

function repairThink(w, u, d) {
  const gun = WEAPONS[d.weapon], t = pickTarget(w, u, gun.range, d.muzzle, null, { gun, reach: true }), o = u.order;
  u.target = t ? t.id : 0; u.capSite = 0;
  let patient = null, bs = 1e9; const reach = o.type === 'hold' ? d.healRange + 6 : o.type === 'auto' || o.type === 'attackBase' ? 160 : 60;
  for (const e of w.entities) {
    if (e === u || !e.alive || e.team !== u.team || e.kind === 'structure' || e.hp > e.maxHp * 0.96) continue;
    const g = dist(u, e); if (g > reach || (e.cls === 'air' && e.state !== 'retreat' && g > d.healRange)) continue; // does not chase aircraft
    const taken = w.entities.some((q) => q !== u && q.alive && q.patient === e.id && q.team === u.team);
    const s = g - (1 - e.hp / e.maxHp) * 70 - (e.kind === 'mech' ? 25 : UNITS[e.type].pop * 6) + (taken ? 25 : 0) - (u.patient === e.id ? 12 : 0);
    if (s < bs) { bs = s; patient = e; }
  }
  u.patient = patient ? patient.id : 0;
  if (fallBack(w, u, null, 0.45)) return;
  const foe = nearest(groundFoes(w, u.team), u), line = lineOf(w, u.team, u);
  if (foe && dist(foe, u) < 44 && o.type !== 'hold' && !line.some((q) => dist(q, foe) < dist(u, foe))) { u.goal = repairPoint(w, u); u.stop = 5; u.state = 'relocate'; return; } // nobody between us and the enemy
  if (o.type === 'hold') { u.goal = null; u.state = patient ? 'mend' : 'hold'; return; }
  if (patient) { u.goal = { x: patient.x, z: patient.z }; u.stop = d.healRange * 0.7 + patient.radius; u.state = 'mend'; return; }
  if (o.type === 'attack') quarry(w, u); // ends the order together with the tanks it follows
  if (!['auto', 'attackBase', 'capture', 'attack', 'sweep'].includes(o.type)) return objective(w, u);
  let lead = null, ls = 1e9; for (const q of line) { const s = dist(q, u) * 0.3 - UNITS[q.type].pop * 14 - (q.order.type === u.order.type ? 40 : 0); if (s < ls) { ls = s; lead = q; } }
  const p = lead || w.factions[u.team].rally, back = Math.sign(w.factions[u.team].hq.z);
  u.goal = w.nav.snap(p.x + (u.num % 2 ? 6 : -6), p.z + (lead ? back * (lead.radius + 11) : 0)); u.stop = 6; u.state = 'escort';
}

function mend(w, u, d, dt) {
  const p = w.alive(u.patient); u.mending = !!p && p.hp < p.maxHp && dist(u, p) - p.radius < d.healRange;
  if (u.mending) { const n = Math.min(d.heal * dt, p.maxHp - p.hp); p.hp += n; w.factions[u.team].stats.healed += n; }
}

const THINK = { assault: lineThink, breaker: lineThink, dreadnought: lineThink, siege: siegeThink, repair: repairThink };

function drive(w, u, d, dt) {
  let throttle = 0, want = u.yaw; const mask = passes(u.type);
  if (u.goal && dist(u, u.goal) > u.stop) {
    const moved = u.pathGoal && dist(u.pathGoal, u.goal) > 9;
    if (!u.path || moved || u.repath <= 0) {
      if (dist(u, u.goal) < 45 && w.nav.clear(u.x, u.z, u.goal.x, u.goal.z, mask)) { u.path = [[u.goal.x, u.goal.z]]; u.wp = 0; u.repath = 3; u.pathGoal = { ...u.goal }; } // open ground
      else if (w.pathBudget > 0) {
        w.pathBudget--;
        u.path = w.nav.path(u.x, u.z, u.goal.x, u.goal.z, d.radius > 5, mask); u.wp = 0; u.repath = 7 + w.rng() * 3; u.pathGoal = { ...u.goal };
        if (!u.path) u.repath = 2;
      }
    }
    if (u.path && u.path.length) {
      const p = u.path, away = (i) => Math.hypot(p[i][0] - u.x, p[i][1] - u.z);
      while (u.wp < p.length - 1 && (away(u.wp) < 6 || away(u.wp + 1) < away(u.wp))) u.wp++; // reached, or passed at some distance while cutting a corner
      let ahead = u.wp;
      for (let i = Math.min(p.length - 1, u.wp + 3); i > u.wp; i--) if (w.nav.clear(u.x, u.z, p[i][0], p[i][1], mask)) { ahead = i; break; }
      let dx = p[ahead][0] - u.x, dz = p[ahead][1] - u.z;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      // Steer around vehicles in front of us, always passing on the same side to avoid standoffs.
      for (const e of w.entities) {
        if (e === u || !e.alive || e.kind === 'structure' || e.cls === 'air') continue;
        const ox = e.x - u.x, oz = e.z - u.z, r = Math.hypot(ox, oz), reach = u.radius + e.radius + 6;
        if (r > reach || r < 1e-3) continue;
        const front = (ox * dx + oz * dz) / r, push = 1 - r / reach;
        dx -= (ox / r) * push * 0.9; dz -= (oz / r) * push * 0.9;
        if (front > 0.3) { dx += -oz / r * push * 1.2; dz += ox / r * push * 1.2; }
      }
      want = Math.atan2(dx, dz); throttle = u.pace;
      if (u.unstick > 0) { u.unstick -= dt; want = u.yaw + 0.7; throttle = -0.7; }
      if (d.deploy && u.braced > 0) { throttle = 0; want = u.yaw; } // stabilisers still down
    }
  } else u.path = null;

  const off = wrap(want - u.yaw), G = grip(w, u);
  u.yaw = turnTo(u.yaw, want, d.turn * G.turn * dt);
  const goalSpeed = throttle * d.speed * (throttle > 0 ? Math.max(0.12, Math.cos(Math.min(Math.abs(off), 1.5))) : 1) * (throttle ? slopeFactor(w, u, Math.sin(u.yaw) * Math.sign(throttle), Math.cos(u.yaw) * Math.sign(throttle)) * fordFactor(w, u) : 1);
  u.speed += Math.max(-d.accel * 2 * G.accel * dt, Math.min(d.accel * G.accel * dt, goalSpeed - u.speed));
  const nx = u.x + Math.sin(u.yaw) * u.speed * dt, nz = u.z + Math.cos(u.yaw) * u.speed * dt, ox = u.x, oz = u.z;
  place(w, u, nx, nz, mask);
  for (const e of w.entities) {
    if (e === u || !e.alive || e.cls === 'air' || e.flat) continue;
    const r = e.radius + u.radius, ex = u.x - e.x, ez = u.z - e.z, q = Math.hypot(ex, ez);
    if (q >= r || q < 1e-4) continue;
    const push = (r - q) * (e.kind === 'unit' ? e.radius ** 2 / (e.radius ** 2 + u.radius ** 2) : 1); // the heavier one gives way less
    place(w, u, u.x + (ex / q) * push, u.z + (ez / q) * push, mask);
  }
  const side = bump(w, u, weightOf(u.type)); if (side) place(w, u, u.x + side[0], u.z + side[1], mask);
  u.vx = (u.x - ox) / dt; u.vz = (u.z - oz) / dt;
  u.y = w.terrain.height(u.x, u.z);

  if (throttle > 0) {
    u.stuck += dt;
    if (u.stuck > 1.6) {
      const sunk = w.terrain.depth(u.x, u.z) > WATER.deep && !w.terrain.deckAt(u.x, u.z); // fell off a bridge: crawls up the bank slowly, backing off would only lose ground
      if (!sunk && Math.hypot(u.x - u.lx, u.z - u.lz) < Math.min(1.6, d.speed * 0.13 * u.pace)) { u.unstick = 0.9; u.path = null; u.repath = 0; }
      u.stuck = 0; u.lx = u.x; u.lz = u.z;
    }
  } else { u.stuck = 0; u.lx = u.x; u.lz = u.z; }
}

// Move unless that would enter blocked ground. A unit already inside may always drive out.
function place(w, u, x, z, mask) {
  const n = w.nav;
  if (!n.isBlocked(x, z, mask) || n.isBlocked(u.x, u.z, mask)) { u.x = x; u.z = z; }
  else if (!n.isBlocked(x, u.z, mask)) u.x = x;
  else if (!n.isBlocked(u.x, z, mask)) u.z = z;
  u.x = Math.max(-w.map.playX, Math.min(w.map.playX, u.x)); u.z = Math.max(-w.map.playZ, Math.min(w.map.playZ, u.z));
}
