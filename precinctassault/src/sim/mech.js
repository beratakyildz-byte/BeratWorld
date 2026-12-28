// The transforming mech of a commander, one for each side. Reads an input struct, so a person, a pilot (pilot.js) or a network player can drive it.
import { MECH, WEAPONS, ABILITY, MELEE, WATER, ICE } from '../config.js';
import { fire, splash, damage, gap, turnTo, wrap } from './combat.js';
import { ram } from './props.js';
import { slopeFactor } from './ground.js';

export const createMechInput = () => ({ mx: 0, mz: 0, yaw: Math.PI, fire1: false, fire2: false, boost: false, brake: false, aim: null, lock: 0 });
const MAGS = [...MECH.weapons, 'missile'], who = (m) => ({ id: m.id, team: m.team, x: m.x, y: m.y, z: m.z });

function resetAmmo(m) { for (const k of MAGS) m.ammo[k] = { n: WEAPONS[k].mag, reload: 0, cd: 0 }; }

export function mechAction(w, m, c) {
  if (!m.alive) return { ok: false, reason: 'Mech devre dışı' };
  if (c.type === 'transform') {
    if (m.morph > 0 && m.morph < 1) return { ok: false, reason: 'Dönüşüm sürüyor' };
    m.mode = m.mode === 'walker' ? 'hover' : 'walker';
    w.emit('transform', { ...who(m), mode: m.mode });
  } else if (c.type === 'jump') {
    if (m.mode !== 'walker' || !m.grounded) return { ok: false };
    m.vy = MECH.jump; m.grounded = false; w.emit('jump', who(m));
  } else if (c.type === 'weapon') {
    if (!MECH.weapons.includes(c.weapon) || c.weapon === m.weapon) return { ok: false };
    m.weapon = c.weapon; m.swap = MECH.swapDelay; w.emit('weapon', { ...who(m), weapon: c.weapon });
  } else if (c.type === 'melee') {
    if (m.mode !== 'walker' || m.morph > 0) return { ok: false, reason: 'Yakın dövüş yalnızca yürüyüş modunda' };
    if (m.meleeCd > 0) return { ok: false };
    m.meleeCd = MELEE.cooldown; m.meleeT = MELEE.time; m.struck = false;
    if (m.grounded) { m.vx += Math.sin(m.turretYaw) * MELEE.lunge; m.vz += Math.cos(m.turretYaw) * MELEE.lunge; }
    w.emit('melee', who(m));
  } else if (c.type === 'ability') {
    if (m.abilityCd > 0) return { ok: false, reason: `Hazır olmasına ${Math.ceil(m.abilityCd)} sn` };
    m.abilityCd = ABILITY.cooldown;
    w.emit('ability', who(m));
    splash(w, m.x, m.y + 2, m.z, ABILITY.radius, ABILITY.dmg, ABILITY, m.id, m.team);
  }
  return { ok: true };
}

export function updateMech(w, m, inp, dt) {
  if (!m.ammo.autocannon) resetAmmo(m);
  m.pmorph = m.morph; if (m.benched) return;
  if (!m.alive) {
    m.respawn += dt;
    const s = w.respawnPoint(m.team);
    if (m.respawn < s.time) return;
    Object.assign(m, { alive: true, respawn: 0, hp: MECH.hp, energy: MECH.energy, x: s.x, z: s.z, y: w.terrain.height(s.x, s.z), vx: 0, vy: 0, vz: 0, mode: 'walker', morph: 0, yaw: s.yaw, lastHit: -99, meleeT: 0, meleeCd: 0 });
    m.px = m.x; m.py = m.y; m.pz = m.z;
    resetAmmo(m); w.emit('respawn', who(m));
  }
  const hover = m.mode === 'hover', goal = hover ? 1 : 0, morphing = m.morph !== goal;
  if (morphing) m.morph = goal ? Math.min(1, m.morph + dt / MECH.transformTime) : Math.max(0, m.morph - dt / MECH.transformTime);

  // movement
  const len = Math.hypot(inp.mx, inp.mz), k = len > 1 ? 1 / len : 1;
  const s = Math.sin(inp.yaw), c = Math.cos(inp.yaw), mz = inp.mz * k, mx = inp.mx * k;
  const wx = s * mz - c * mx, wz = c * mz + s * mx, moving = len > 0.05;
  const cost = hover ? MECH.boostCost : MECH.sprintCost;
  m.boosting = inp.boost && moving && !morphing && m.energy > (m.boosting ? 0 : 12);
  m.energy = Math.max(0, Math.min(MECH.energy, m.energy + (m.boosting ? -cost : MECH.energyRegen) * dt));
  let speed = hover ? (m.boosting ? MECH.boost : MECH.hover) : m.boosting ? MECH.sprint : MECH.walk;
  if (morphing) speed *= 0.45;
  if (!hover) speed *= wade(w, m) * (moving ? slopeFactor(w, m, wx, wz) : 1); // hovering glides over water and slopes
  const braking = hover && inp.brake;
  const rate = braking ? MECH.brake : hover ? MECH.accelHover : m.grounded ? MECH.accelWalk * (w.terrain.iceAt(m.x, m.z) ? ICE.mech : 1) : 1.5;
  const a = 1 - Math.exp(-rate * dt);
  m.vx += ((braking ? 0 : wx * speed) - m.vx) * a;
  m.vz += ((braking ? 0 : wz * speed) - m.vz) * a;
  tryMove(w, m, m.vx * dt, m.vz * dt);

  const ground = footing(w, m, m.x, m.z);
  if (m.grounded && ground > m.y - 0.6) m.y = ground;
  else {
    m.grounded = false; m.vy -= MECH.gravity * dt; m.y += m.vy * dt;
    if (m.y <= ground) { if (m.vy < -8) w.emit('land', { ...who(m), y: ground }); m.y = ground; m.vy = 0; m.grounded = true; }
  }
  if (hover) m.yaw = turnTo(m.yaw, inp.yaw, 4 * dt);
  else if (moving) {
    // Legs face travel direction, but walk backwards instead of spinning around.
    let want = Math.atan2(wx, wz);
    if (Math.abs(wrap(want - inp.yaw)) > 1.9) want = wrap(want + Math.PI);
    m.yaw = turnTo(m.yaw, want, 5 * dt);
  } else if (Math.abs(wrap(inp.yaw - m.yaw)) > 0.9) m.yaw = turnTo(m.yaw, inp.yaw, 3 * dt);

  // aiming
  const aim = inp.aim || { x: m.x + s * 80, y: m.y + 4, z: m.z + c * 80 };
  m.aimYaw = Math.atan2(aim.x - m.x, aim.z - m.z);
  m.aimPitch = Math.atan2(aim.y - m.y - 4.2, Math.hypot(aim.x - m.x, aim.z - m.z));
  m.turretYaw = turnTo(m.turretYaw, m.aimYaw, 9 * dt);

  // weapons
  for (const key of MAGS) {
    const am = m.ammo[key], d = WEAPONS[key];
    am.cd -= dt;
    if (d.recharge) { if (am.n < d.mag && (am.reload += dt) >= d.recharge) { am.reload = 0; am.n++; } }
    else if (am.reload > 0 && (am.reload -= dt) <= 0) { am.reload = 0; am.n = d.mag; }
  }
  m.swap = Math.max(0, m.swap - dt); m.meleeCd = Math.max(0, m.meleeCd - dt);
  if (m.meleeT > 0) {
    m.meleeT = Math.max(0, m.meleeT - dt);
    if (!m.struck && MELEE.time - m.meleeT >= MELEE.windup) { m.struck = true; strike(w, m); }
  } else if (!morphing) {
    if (inp.fire1 && m.swap <= 0) shoot(w, m, m.weapon, aim, 0);
    if (inp.fire2) shoot(w, m, 'missile', aim, inp.lock);
  }
  if (inp.reload) { const am = m.ammo[m.weapon], d = WEAPONS[m.weapon]; if (!am.reload && am.n < d.mag) am.reload = d.reload; inp.reload = false; }
  m.abilityCd = Math.max(0, m.abilityCd - dt);
  const calm = w.time - m.lastHit > 4;
  if (calm && m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + (w.repairZone(m) ? Math.max(MECH.passiveRegen, MECH.repairRegen * w.repairShare(m)) : MECH.passiveRegen) * dt);
}

function strike(w, m) { // the blade cuts everything in the arc
  for (const e of [...w.entities, ...w.props]) {
    if (!(e.kind === 'prop' ? e.alive : w.hostile(m.team, e)) || m.y > e.y + e.height + 2 || e.y > m.y + MECH.height + 2) continue;
    const g = e.kind === 'structure' ? gap(m, e) : Math.hypot(e.x - m.x, e.z - m.z) - e.radius;
    if (g > m.radius + MELEE.reach) continue;
    const a = Math.atan2(e.x - m.x, e.z - m.z);
    if (g > 0 && Math.abs(wrap(a - m.turretYaw)) > MELEE.arc) continue;
    const r = m.radius + Math.max(0, Math.min(g, 2));
    w.emit('meleeHit', { ...who(m), x: m.x + Math.sin(a) * r, y: m.y + 3, z: m.z + Math.cos(a) * r });
    damage(w, e, MELEE.dmg, MELEE, m.id, m.team);
  }
}

function shoot(w, m, weapon, aim, lock) {
  const am = m.ammo[weapon], d = WEAPONS[weapon];
  if (am.cd > 0 || am.n <= 0 || (!d.recharge && am.reload > 0)) return;
  am.cd = d.interval; am.n--; m.arm = -m.arm;
  if (am.n <= 0 && !d.recharge) am.reload = d.reload;
  const s = Math.sin(m.turretYaw), c = Math.cos(m.turretYaw), pod = weapon === 'missile' || weapon === 'mortar', up = (pod ? 5.9 : 4.2) - m.morph * 1.9, side = m.arm * (pod ? 1.25 : 1.9), fwd = pod ? 0.8 : 2.6;
  fire(w, weapon, m, m.x + s * fwd - c * side, m.y + up, m.z + c * fwd + s * side, aim.x, aim.y, aim.z, lock);
}

// The walker stands on the river bed, the hover mode floats on the water.
const footing = (w, m, x, z) => (m.morph > 0.5 ? w.terrain.surface(x, z) : w.terrain.height(x, z));
function wade(w, m) { if (!m.grounded || w.terrain.deckAt(m.x, m.z)) return 1; const d = w.terrain.depth(m.x, m.z); return d < WATER.wet ? 1 : d < WATER.deep ? WATER.wade : WATER.deepWade; }

function tryMove(w, m, dx, dz) {
  const ok = (x, z) => {
    if (Math.abs(x) > w.map.playX || Math.abs(z) > w.map.playZ) return false;
    const b = w.terrain.blockAt(x, z, m.radius * 0.8); if (b && m.y < b.h - 1 && w.terrain.blockAt(m.x, m.z, m.radius * 0.8) !== b) return false; // walls
    const h = footing(w, m, x, z);
    return h <= m.y + 0.05 || h - m.y < MECH.maxClimb * Math.hypot(x - m.x, z - m.z);
  };
  if (ok(m.x + dx, m.z + dz)) { m.x += dx; m.z += dz; }
  else if (ok(m.x + dx, m.z)) { m.x += dx; m.vz *= 0.6; }
  else if (ok(m.x, m.z + dz)) { m.z += dz; m.vx *= 0.6; }
  else { m.vx *= 0.5; m.vz *= 0.5; }
  for (const e of w.entities) {
    if (e === m || !e.alive || e.flat || m.y > e.y + e.height || e.y > m.y + MECH.height) continue;
    const r = e.radius + m.radius, ox = m.x - e.x, oz = m.z - e.z, d = Math.hypot(ox, oz);
    if (d >= r || d < 1e-4) continue;
    const nx = ox / d, nz = oz / d;
    m.x = e.x + nx * r; m.z = e.z + nz * r;
    const into = m.vx * nx + m.vz * nz;
    if (into < 0) { m.vx -= into * nx; m.vz -= into * nz; }
  }
  ram(w, m);
}
