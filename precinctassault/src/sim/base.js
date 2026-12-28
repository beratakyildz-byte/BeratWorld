// Damage stages, and what the buildings of a base do for it. The same rules hold for both sides.
import { DAMAGE, BASE, STRUCTURES } from '../config.js';

// 0 intact, 1..4 damaged, 5 destroyed or switched off.
export function stageOf(e) {
  if (!e.alive || e.disabled) return 5;
  const k = e.hp / e.maxHp, S = DAMAGE.stages; let n = 0; while (n < S.length && k < S[n]) n++;
  return n;
}
export const STAGE_TEXT = ['Sağlam', 'Hafif hasarlı', 'Ağır hasarlı', 'Yanıyor', 'Çökmek üzere', 'Yıkıldı'];
// How well a building does its job, 0..1.
export const work = (e) => DAMAGE.work[stageOf(e)];
// The same for a building of the base by name. A map without that building loses nothing.
export const baseWork = (w, team, key) => { const b = w.factions[team][key]; return b ? work(b) : 1; };
export const powered = (w, team) => baseWork(w, team, 'generator') > 0;
const lost = (w, team, key) => baseWork(w, team, key) === 0;

// Between the worst case and full service.
const share = (low, k) => low + (1 - low) * k;
export const baseIncome = (w, team) => share(1 - BASE.income, baseWork(w, team, 'generator')); // share of the base energy income
export const repairSpeed = (w, team) => share(BASE.repair, baseWork(w, team, 'repairbay')); // repairs at the base
export const shieldSpeed = (w, team) => work(w.factions[team].hq) * (powered(w, team) ? 1 : BASE.shield);
// Seconds of work done per second at a production building.
export const buildSpeed = (w, b) => work(b) * (b.type === 'factory' && lost(w, b.team, 'platform') ? BASE.build : 1);
export const respawnDelay = (w, team) => (lost(w, team, 'platform') ? BASE.respawn : 0);
// Guns get slower with damage. The guns of the base also need the generator.
export const fireDelay = (w, e) => (e.kind === 'structure' ? (1 / Math.max(0.2, work(e))) * (e.siteName || powered(w, e.team) ? 1 : BASE.fire) : 1);
// The missile battery takes its targets from the radar and reaches less far without it.
export const radarRange = (w, e) => (e.type === 'battery' && lost(w, e.team, 'radar') ? BASE.blind : 1);
export const lossOf = (type) => STRUCTURES[type].loss || ''; // for warnings
