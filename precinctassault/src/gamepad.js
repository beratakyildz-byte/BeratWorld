// Gamepad reading. Uses the browser's "standard" layout, which covers Xbox, PlayStation and most PC pads.
export const PAD = {
  0: 'jump', 1: 'melee', 2: 'interact', 3: 'transform', 4: 'ability', 5: 'weaponNext', 6: 'fire2', 7: 'fire1', 8: 'command', 9: 'pause',
  10: 'boost', 11: 'lockOn', 12: 'topView', 13: 'reload', 14: 'weaponPrev', 15: 'map',
};
const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '✚ yukarı', '✚ aşağı', '✚ sol', '✚ sağ'];
const SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '✚ yukarı', '✚ aşağı', '✚ sol', '✚ sağ'];
const DEAD = 0.18, TRIGGER = 0.35;
const DIR = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

function stick(x = 0, y = 0) { // round dead zone, rescaled so movement starts from zero
  const l = Math.hypot(x, y); if (l < DEAD) return { x: 0, y: 0 };
  const k = Math.min(1, (l - DEAD) / (1 - DEAD)) / l; return { x: x * k, y: y * k };
}

export class Gamepad {
  constructor() { this.index = -1; this.down = new Set(); this.names = XBOX; this.idle(); }
  idle() { this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.held = new Set(); this.edges = []; this.nav = null; this.repeat = 0; this.flicked = false; this.boost = false; }
  get connected() { return this.index >= 0; }

  // Returns 'connected', 'lost' or null. Fills move, look, held (actions), edges (buttons pressed now) and nav (menu direction).
  poll(dt) {
    const list = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    const p = list.find((q) => q.index === this.index) || list.find((q) => q.mapping === 'standard') || list[0];
    if (!p) { const was = this.connected; this.index = -1; this.down.clear(); this.idle(); return was ? 'lost' : null; }
    const fresh = p.index !== this.index; this.index = p.index; this.pad = p;
    if (fresh) this.names = /054c|dualsense|dualshock|playstation/i.test(p.id) ? SONY : XBOX;
    const now = new Set(); p.buttons.forEach((b, i) => { if (b.pressed || b.value > (i === 6 || i === 7 ? TRIGGER : 0.5)) now.add(i); });
    this.edges = fresh ? [] : [...now].filter((i) => !this.down.has(i)); this.down = now;
    this.move = stick(p.axes[0], p.axes[1]); this.look = stick(p.axes[2], p.axes[3]);
    this.held = new Set([...now].map((i) => PAD[i]).filter((a) => a && a !== 'boost'));
    // L3 starts a sprint that lasts until the stick is released.
    if (this.edges.includes(10)) this.boost = !this.boost;
    if (Math.hypot(this.move.x, this.move.y) < 0.3) this.boost = false;
    if (this.boost) this.held.add('boost');
    this.used = now.size > 0 || Math.hypot(this.move.x, this.move.y) + Math.hypot(this.look.x, this.look.y) > 0.25;

    let dir = Object.keys(DIR).map(Number).find((i) => now.has(i)); dir = dir ? DIR[dir] : null;
    if (!dir && Math.hypot(this.move.x, this.move.y) > 0.6) dir = Math.abs(this.move.x) > Math.abs(this.move.y) ? (this.move.x > 0 ? 'right' : 'left') : this.move.y > 0 ? 'down' : 'up';
    this.nav = null;
    if (!dir) this.repeat = 0;
    else if (dir !== this.lastDir || this.repeat === 0) { this.nav = dir; this.repeat = 0.4; }
    else if ((this.repeat -= dt) <= 0) { this.nav = dir; this.repeat = 0.13; }
    this.lastDir = dir;
    return fresh ? 'connected' : null;
  }
  // -1 or 1 once per push of the right stick
  flick() { const x = this.look.x; if (Math.abs(x) < 0.3) this.flicked = false; if (Math.abs(x) < 0.7 || this.flicked) return 0; this.flicked = true; return Math.sign(x); }
  label(action) { const i = Object.keys(PAD).find((k) => PAD[k] === action); return i === undefined ? '' : this.names[i]; }
  rumble(strong, ms) { this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: Math.min(1, strong * 1.3) })?.catch?.(() => {}); }
}

// Move keyboard focus inside a panel with the stick or d-pad.
export function navigate(root, dir) {
  const list = [...root.querySelectorAll('button:not(:disabled), select, input')].filter((e) => e.offsetParent !== null), cur = document.activeElement;
  if (!list.length) return;
  if (!list.includes(cur)) { list[0].focus(); return; }
  const side = dir === 'left' || dir === 'right', step = dir === 'right' ? 1 : -1;
  if (side && cur.tagName === 'SELECT') { const i = cur.selectedIndex + step; if (cur.options[i]) { cur.selectedIndex = i; cur.dispatchEvent(new Event('change', { bubbles: true })); } return; }
  if (side && cur.type === 'range') { step > 0 ? cur.stepUp() : cur.stepDown(); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
  for (const e of list) {
    if (e === cur) continue;
    const b = e.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay, main = side ? dx * step : dir === 'down' ? dy : -dy, cross = Math.abs(side ? dy : dx);
    if (main < 4) continue; const s = main + cross * (side ? 4 : 0.35); if (s < bs) { bs = s; best = e; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}
