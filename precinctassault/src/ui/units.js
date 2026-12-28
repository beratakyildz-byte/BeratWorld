// Unit names, states and numbers in the words the player reads. Shared by HUD, command panel and map.
import { UNITS, WEAPONS } from '../config.js';
import { powered } from '../sim/base.js';

export const UNIT_STATE = {
  advance: 'İlerliyor', engage: 'Savaşıyor', capture: 'Ele geçiriyor', hold: 'Mevzide', retreat: 'Onarıma dönüyor',
  patrol: 'Devriyede', escort: 'Eşlik ediyor', mend: 'Onarım yapıyor', relocate: 'Mevzi değiştiriyor', scout: 'Keşifte',
};
export const stateText = (u) => (u.type === 'siege' && u.state === 'engage' && u.braced < 1 ? 'Mevzi kuruyor' : UNIT_STATE[u.state] || UNIT_STATE.advance);

const guns = (d) => [d.weapon, d.second && d.second.weapon].filter(Boolean).map((k) => WEAPONS[k]);
export const attackPower = (d) => Math.round(guns(d).reduce((n, g) => n + g.dmg / g.interval, 0)); // damage per second before armour
export const reach = (d) => Math.max(...guns(d).map((g) => g.range));
export const gunNames = (d) => guns(d).map((g) => g.name).join(', ');

export function orderText(w, o) {
  const site = o.site && w.byId.get(o.site), who = o.unit && w.byId.get(o.unit), foe = o.target && w.byId.get(o.target), near = ['defend', 'patrol', 'sweep', 'move'].includes(o.type) && w.sites.find((s) => Math.hypot(s.x - o.x, s.z - o.z) < 12);
  switch (o.type) {
    case 'auto': return 'Otonom';
    case 'attackBase': return 'Üsse saldırı';
    case 'capture': return site ? site.siteName : 'Ele geçirme';
    case 'defend': return near ? `${near.siteName} savunması` : 'Savunma';
    case 'patrol': return near ? `${near.siteName} devriyesi` : 'Devriye';
    case 'sweep': return near ? `${near.siteName} taarruzu` : 'Taarruz';
    case 'move': return near ? `${near.siteName} intikali` : 'İntikal';
    case 'attack': return foe ? `Hedef: ${foe.siteName || (UNITS[foe.type] ? UNITS[foe.type].short : foe.name)}` : 'Hedefe saldırı';
    case 'follow': return 'Mechi takip';
    case 'escort': return who && who.type in UNITS ? `${UNITS[who.type].short} eşliği` : 'Eşlik';
    case 'hold': return 'Mevzi';
    case 'retreat': return 'Geri çekilme';
    default: return '';
  }
}
// The current stage of a unit that is built in announced phases.
export const phaseOf = (q) => { const p = UNITS[q.unit].phases; return p ? p[Math.min(p.length - 1, Math.floor((q.t / q.total) * p.length))] : ''; };
// A building that is switched off for a while. Barriers need the power plant to come back.
export const offText = (w, b) => (b.type === 'barrier' && !powered(w, b.team) ? 'Devre dışı, santral olmadan dönmez' : 'Devre dışı, kendiliğinden dönecek');
export const price =(c) => [['energy', 'enerji'], ['alloy', 'alaşım'], ['cp', 'KP']].filter(([k]) => c[k]).map(([k, n]) => `${c[k]} ${n}`).join(', ');
