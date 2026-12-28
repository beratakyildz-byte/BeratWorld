// Destructible scenery and bridges: neutral things that stand in the way, give cover, burn and explode.
// They live outside world.entities, so armies never mistake them for enemies.
import { PROPS, SCENERY, REBUILD, UNITS, NEUTRAL, MECH } from '../config.js';
import { mirror, SOLID, ALL } from './terrain.js';
import { damage, hitRadius, centerY, isAircraft, enters } from './combat.js';
import { stageOf } from './base.js';

export const isProp = (e) => !!e && e.kind === 'prop';
const create = (w, type, x, z, yaw, extra) => {
  const d = PROPS[type], e = { kind: 'prop', type, team: NEUTRAL, cls: 'structure', x, y: w.terrain.land(x, z), z, yaw, vx: 0, vz: 0, name: d.name, hp: d.hp, maxHp: d.hp, armor: d.armor, radius: d.radius, height: d.height, alive: true, lastHit: -99, ...extra };
  e.id = w.nextId++; w.byId.set(e.id, e); return e;
};
const sort = (w) => { w.cover = w.props.filter((p) => !PROPS[p.type].thin); w.thin = w.props.filter((p) => PROPS[p.type].thin); }; // cover stops shots, thin things do not
export function buildScenery(w) {
  w.props = mirror(w.map.props).map((p) => create(w, p.type, p.x, p.z, (p.yaw || 0) * (p.z < 0 ? -1 : 1), {})); sort(w);
  w.bridges = w.terrain.decks.map((d) => create(w, 'bridge', d.x, d.z, 0, { y: 0, deck: d, name: d.name, repair: 0, project: null }));
}

// Weight class of a vehicle, see PROPS.crush. passes: which navigation cells are closed to it.
export const weightOf = (type) => { const d = UNITS[type]; return d.cls !== 'heavy' ? 1 : d.limit ? 3 : 2; };
export const passes = (type) => (weightOf(type) >= PROPS.barricade.crush ? SOLID : ALL);
const crushes = (weight, p) => weight >= (PROPS[p.type].crush || 99);

// Distance from a point to the surface of a prop. A bridge is as large as its deck.
export function propGap(p, x, y, z) {
  if (p.deck) return Math.hypot(Math.max(0, Math.abs(x - p.x) - p.deck.hw), Math.max(0, Math.abs(y - 0.5) - 1), Math.max(0, Math.abs(z - p.z) - p.deck.hl));
  return Math.max(0, Math.hypot(p.x - x, centerY(p) - y, p.z - z) - Math.max(p.radius, p.height * 0.5));
}
export function bridgeAt(w, x, z) { const d = w.terrain.deckAt(x, z); return d ? w.bridges.find((b) => b.deck === d) : null; }
export const bridgeNear = (w, p, r) => w.bridges.find((b) => propGap(b, p.x, 0.5, p.z) < r) || null;

export function hurtProp(w, p, amount, d, srcId, team) {
  if (!p.alive || w.over) return 0;
  const was = stageOf(p), src = w.byId.get(srcId), dmg = Math.min(p.hp, amount * ((d.vs && d.vs.structure) ?? 1) * (1 - p.armor * (1 - (d.pen || 0))));
  p.hp -= dmg; p.lastHit = w.time;
  if (src && src.kind === 'mech') w.emit('hitmark', { team: src.team, kill: p.hp <= 0.001 });
  if (p.hp <= 0.001) wreckProp(w, p, srcId, team);
  else if (p.deck && stageOf(p) > was) w.emit('stage', { id: p.id, unit: p.type, team: NEUTRAL, stage: stageOf(p), name: p.name, x: p.x, y: p.y, z: p.z });
  return dmg;
}
export function wreckProp(w, p, srcId, team, crushed = false) {
  if (!p.alive) return;
  const d = PROPS[p.type]; p.alive = false; p.hp = 0;
  w.emit('propDestroyed', { id: p.id, prop: p.type, team, x: p.x, y: p.y, z: p.z, name: p.name, crushed });
  if (d.blast) w.blasts.push({ at: w.time + SCENERY.fuse, x: p.x, y: p.y + 1.5, z: p.z, ...d.blast, src: srcId, team });
  if (p.deck) return collapse(w, p, srcId, team);
  w.props = w.props.filter((q) => q !== p); sort(w); w.byId.delete(p.id);
  if (!d.thin) w.nav.refresh(p, p.radius + 6);
}

const onDeck = (d, e) => Math.abs(e.x - d.x) < d.hw && Math.abs(e.z - d.z) < d.hl;
// Everybody on the bridge falls with it, the others look for a new way.
function collapse(w, b, srcId, team) {
  const d = b.deck, down = w.entities.filter((e) => e.alive && !isAircraft(e) && (e.kind === 'unit' || (e.kind === 'mech' && e.grounded && e.morph < 0.5)) && onDeck(d, e));
  d.up = false; b.project = null; b.repair = 0; reroute(w, b);
  for (const e of down) { e.y = w.terrain.height(e.x, e.z); damage(w, e, SCENERY.fall, { pen: 1, vs: { mech: 0.2 } }, srcId, team); }
}
function reroute(w, b) {
  w.nav.refresh(b, b.deck.hl + 8);
  for (const u of w.entities) if (u.kind === 'unit' && !isAircraft(u)) { u.path = null; u.repath = 0; }
}

// A bridge belongs to nobody. Whoever pays and has a vehicle on the spot may repair or rebuild it.
export const crewNear = (w, team, b) => w.entities.some((e) => e.alive && e.team === team && (e.kind === 'unit' || e.kind === 'mech') && !isAircraft(e) && Math.hypot(e.x - b.x, e.z - b.z) < REBUILD.near);
export function raiseBridge(w, b) { b.alive = true; b.hp = b.maxHp * REBUILD.hp; b.repair = 0; b.lastHit = -99; b.deck.up = true; reroute(w, b); }

// Explosions of fuel and generators. They hurt everybody near them, whoever set them off.
export function updateBlasts(w) {
  for (const b of w.blasts.filter((q) => q.at <= w.time)) {
    w.blasts.splice(w.blasts.indexOf(b), 1); w.emit('blast', { x: b.x, y: b.y, z: b.z, radius: b.radius });
    const d = { pen: SCENERY.blastPen, vs: { structure: 0.8, heavy: 0.9, mech: 0.7 } };
    for (const e of [...w.entities]) {
      if (!e.alive || e.team === NEUTRAL || e.disabled) continue;
      const r = Math.max(0, Math.hypot(e.x - b.x, centerY(e) - b.y, e.z - b.z) - Math.max(hitRadius(e), e.height * 0.5));
      if (r < b.radius) damage(w, e, b.dmg * (1 - (r / b.radius) * 0.7), d, b.src, b.team);
    }
    splashProps(w, b.x, b.y, b.z, b.radius, b.dmg, d, b.src, b.team);
  }
}
export function splashProps(w, x, y, z, radius, dmg, d, src, team, skip = 0) {
  for (const p of [...w.props, ...w.bridges]) {
    if (p.id === skip || !p.alive || Math.abs(p.x - x) > radius + 9) continue;
    const r = propGap(p, x, y, z); if (r < radius) hurtProp(w, p, dmg * (1 - (r / radius) * 0.7), d, src, team);
  }
}
// Shots go through fences and tear them on the way.
export function sliceProps(w, ax, ay, az, bx, by, bz, d, src, team) {
  const x0 = Math.min(ax, bx) - 2, x1 = Math.max(ax, bx) + 2, z0 = Math.min(az, bz) - 2, z1 = Math.max(az, bz) + 2;
  for (const p of w.thin) if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && enters(p, p.radius, ax, ay, az, bx - ax, by - ay, bz - az) >= 0) hurtProp(w, p, d.dmg, d, src, team);
}

// Vehicle against scenery: breaks what is light enough and is held up by the rest. Returns the push as [x, z] or null.
export function bump(w, e, weight) {
  let px = 0, pz = 0;
  for (const p of w.props) {
    const dx = e.x - p.x, r = p.radius + e.radius; if (dx > r || dx < -r) continue;
    const dz = e.z - p.z, q = Math.hypot(dx, dz); if (q >= r || q < 1e-4 || e.y > p.y + p.height) continue;
    if (crushes(weight, p)) { wreckProp(w, p, e.id, e.team, true); if (!PROPS[p.type].thin) e.speed *= 0.6; continue; }
    px += (dx / q) * (r - q); pz += (dz / q) * (r - q);
  }
  return px || pz ? [px, pz] : null;
}
// The mech runs down fences and, when it is fast enough, rams its way through the rest.
export function ram(w, m) {
  for (const p of w.props) {
    const dx = m.x - p.x, r = p.radius + m.radius; if (dx > r || dx < -r) continue;
    const dz = m.z - p.z, q = Math.hypot(dx, dz); if (q >= r || q < 1e-4 || m.y > p.y + p.height || p.y > m.y + MECH.height) continue;
    if (PROPS[p.type].thin) { wreckProp(w, p, m.id, m.team, true); continue; }
    const nx = dx / q, nz = dz / q, into = -(m.vx * nx + m.vz * nz);
    if (into > SCENERY.ram.speed) { hurtProp(w, p, into * SCENERY.ram.dmg, { pen: 0.5 }, m.id, m.team); if (!p.alive) { m.vx *= 0.55; m.vz *= 0.55; continue; } }
    m.x = p.x + nx * r; m.z = p.z + nz * r; if (into > 0) { m.vx += into * nx; m.vz += into * nz; }
  }
}
