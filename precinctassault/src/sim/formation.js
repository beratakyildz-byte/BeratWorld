// Formations: where each vehicle of a group stands relative to an anchor and a heading.
import { UNITS, FORMATION } from '../config.js';

const REAR = { siege: 2, repair: 1 }; // support vehicles stay behind the armour
const same = (a, b) => a.type === b.type && a.x === b.x && a.z === b.z && a.unit === b.unit;

// Ground vehicles that share an order, heaviest first. A damaged unit on its way to repairs leaves its place.
export function groupOf(w, u) {
  return w.units(u.team).filter((o) => !UNITS[o.type].air && o.state !== 'retreat' && same(o.order, u.order))
    .sort((a, b) => (REAR[a.type] || 0) - (REAR[b.type] || 0) || UNITS[b.type].hp - UNITS[a.type].hp || a.id - b.id);
}

// Slot i of the front line as [right, forward] in metres.
function frontSlot(kind, i, n, s) {
  const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
  switch (kind) {
    case 'line': { const c = i % 6, kc = Math.ceil(c / 2); return [(c % 2 ? 1 : -1) * kc * s, -Math.floor(i / 6) * s * 1.2]; }
    case 'assault': return [side * k * s * 0.85, -k * s * 0.8];
    case 'defensive': { const a = side * k * Math.min(0.9, 5 / Math.max(1, n)), r = s * 1.2 + n * 1.3; return [Math.sin(a) * r, Math.cos(a) * r]; } // arc towards the enemy
    case 'escort': { const a = (i / Math.max(1, n)) * Math.PI * 2, r = s * 1.2 + n * 1.2; return [Math.sin(a) * r, Math.cos(a) * r]; }
    default: { const a = i * 2.39996, r = FORMATION.wide * Math.sqrt(i + 0.6) * 0.85; return [Math.sin(a) * r, Math.cos(a) * r]; } // dispersed
  }
}

export function slotOf(kind, list, u) {
  const front = list.filter((o) => !REAR[o.type]), i = front.indexOf(u), s = FORMATION.spacing;
  if (i >= 0) return frontSlot(kind, i, front.length, s);
  const j = list.filter((o) => REAR[o.type]).indexOf(u), side = j % 2 ? 1 : -1, back = kind === 'assault' ? Math.ceil((front.length - 1) / 2) * s * 0.8 + s : kind === 'line' ? Math.ceil(front.length / 6) * s * 1.2 : 0;
  return [side * (Math.ceil(j / 2) * s + (j ? 0 : 0.01)), -back - 4];
}

// World position of a slot, moved to the nearest drivable ground.
export function formationPoint(w, kind, list, u, anchor, heading) {
  const [r, f] = slotOf(kind, list, u), s = Math.sin(heading), c = Math.cos(heading);
  return w.nav.snap(anchor.x + s * f - c * r, anchor.z + c * f + s * r);
}
