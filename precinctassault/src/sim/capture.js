// Ownership of towers and outposts.
import { CAPTURE, STRUCTURES, NEUTRAL } from '../config.js';
import { gain } from './economy.js';
import { refundQueue } from './combat.js';

const inZone = (s, e) => Math.hypot(e.x - s.x, e.z - s.z) < STRUCTURES[s.type].zone;
export const siteAt = (w, e) => w.sites.find((s) => inZone(s, e)) || null;
export const captureTime = (w, s) => (s.team === NEUTRAL ? CAPTURE.neutralTime : CAPTURE.enemyTime) * w.rules.capture;

// The mech must ask for it (E). Walking past a tower never captures it.
export function startCapture(w, m) {
  const s = m.alive && siteAt(w, m);
  if (!s) return { ok: false, reason: 'Ele geçirme alanında değilsin' };
  if (s.team === m.team) return { ok: false, reason: 'Bu yapı zaten senin' };
  if (m.mode !== 'walker') return { ok: false, reason: 'Önce yürüyüş moduna geç' };
  s.mechCap[m.team] = true;
  w.emit('captureStart', { site: s.id, team: m.team });
  return { ok: true };
}

export function siteState(s) {
  if (s.contested) return 'contested';
  if (s.disabled) return 'disabled';
  return s.team === NEUTRAL ? 'neutral' : s.team === 0 ? 'player' : 'enemy';
}

export function setOwner(w, s, team) {
  const prev = s.team, f = w.factions[team];
  refundQueue(w, s);
  s.team = team; s.progress = 0; s.capTeam = NEUTRAL; s.mechCap = [false, false]; s.contested = false; s.target = 0;
  s.hp = Math.max(s.hp, s.maxHp * CAPTURE.rebuildHp); s.disabled = false; s.lastHit = -99; s.repair = 0; s.priority = f.priority;
  f.stats[s.type === 'outpost' ? 'outposts' : 'towers']++;
  if (!s.firstCap[team]) { s.firstCap[team] = true; gain(f, CAPTURE.reward); }
  w.emit('captured', { site: s.id, team, prev, name: s.siteName, x: s.x, y: s.y, z: s.z });
}

export function updateSites(w, dt) {
  for (const s of w.sites) {
    const present = [0, 0], cap = [0, 0];
    for (const e of w.entities) {
      if (!e.alive || (e.kind !== 'unit' && e.kind !== 'mech') || e.cls === 'air' || !inZone(s, e)) continue; // aircraft neither take nor hold ground
      present[e.team]++;
      if (e.kind === 'unit' ? e.capSite === s.id : s.mechCap[e.team] && e.mode === 'walker') cap[e.team]++;
    }
    const was = s.contested;
    s.contested = present[0] > 0 && present[1] > 0 && (s.progress > 0 || cap[0] + cap[1] > 0);
    if (s.contested) { s.idle = 0; if (!was) w.emit('contested', { site: s.id, name: s.siteName }); continue; }
    const team = cap[0] && s.team !== 0 ? 0 : cap[1] && s.team !== 1 ? 1 : -1;
    if (team >= 0) {
      s.idle = 0;
      if (s.capTeam !== team && s.progress > 0) { s.progress = Math.max(0, s.progress - dt / 3); continue; }
      if (s.capTeam !== team) { s.capTeam = team; if (s.team !== NEUTRAL) w.emit('underCapture', { site: s.id, team: s.team, name: s.siteName }); }
      s.progress += (dt / captureTime(w, s)) * (1 + CAPTURE.extraUnitBonus * (Math.min(cap[team], CAPTURE.maxBonusUnits) - 1));
      if (s.progress >= 1) setOwner(w, s, team);
    } else {
      s.idle += dt;
      if (s.idle > CAPTURE.decayDelay) s.progress = Math.max(0, s.progress - dt / CAPTURE.decayTime);
      if (s.progress <= 0) { s.capTeam = NEUTRAL; for (const m of w.mechs) if (s.mechCap[m.team] && !(m.alive && inZone(s, m))) s.mechCap[m.team] = false; }
    }
  }
}
