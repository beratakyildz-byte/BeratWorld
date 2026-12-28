// Crosshair ray, missile target and the lock-on camera.
import { WEAPONS } from './config.js';
import { centerY, sweep, flightTime, wrap, seenBy } from './sim/combat.js';

export const LOCK = { range: 220, pick: 0.6, lose: 2.5, flick: 170 };

export class Targeting {
  constructor(view, onLock) { this.view = view; this.onLock = onLock; this.reset(); }
  reset() { this.locked = null; this.candidate = null; this.lost = 0; this.flick = 0; this.outOfRange = false; }

  visible(w, t) { const m = w.mech; return (t.kind === 'structure' || seenBy(w, 0, t)) && w.terrain.los(m.x, m.y + 5, m.z, t.x, centerY(t) + 1, t.z); }
  yawTo(w, t) { return Math.atan2(t.x - w.mech.x, t.z - w.mech.z); }

  // Visible hostile with the smallest score. score(target, distance) returns null to skip.
  best(w, score) {
    let best = null, bs = 1e9; const m = w.mech;
    for (const t of w.entities) {
      if (!w.hostile(0, t)) continue;
      const d = Math.hypot(t.x - m.x, t.z - m.z); if (d > LOCK.range * 0.9) continue;
      const s = score(t, d); if (s === null || s >= bs || !this.visible(w, t)) continue;
      bs = s; best = t;
    }
    return best;
  }
  // Whatever is closest to where the player is looking.
  ahead(w, skip) { return this.best(w, (t, d) => { const a = Math.abs(wrap(this.yawTo(w, t) - this.view.cam.yaw)); return t === skip || a > LOCK.pick ? null : a * 60 + d * 0.3; }); }

  set(t) { if (!!t !== !!this.locked || t !== this.locked) this.onLock(!!t); this.locked = t; this.lost = 0; this.flick = 0; }
  toggle(w) { // false when there is nothing to lock on to
    if (this.locked) { this.set(null); return true; }
    const t = this.candidate || this.ahead(w, null); if (!t) return false;
    this.set(t); return true;
  }
  switchTo(w, dir) { // dir: -1 left, 1 right
    const from = this.yawTo(w, this.locked);
    const t = this.best(w, (o, d) => { const a = -wrap(this.yawTo(w, o) - from) * dir; return o === this.locked || a <= 0.01 || a > 1.6 ? null : a * 60 + d * 0.2; });
    if (t) this.set(t);
  }
  // While locked the mouse no longer turns the camera; a quick sideways flick changes target.
  look(w, dx) { this.flick += dx; if (Math.abs(this.flick) > LOCK.flick) { const d = Math.sign(this.flick); this.flick = 0; this.switchTo(w, d); } }

  update(w, dt) {
    const m = w.mech; this.flick *= Math.exp(-4 * dt);
    // Seen from above, climb with distance so that mech and target both stay in frame.
    const c = this.view.cam, far = this.locked && c.top ? Math.hypot(this.locked.x - m.x, this.locked.z - m.z) * 0.55 : 0; c.lift += (far - c.lift) * Math.min(1, dt * 4);
    if (this.locked) {
      const t = this.locked, gone = !w.hostile(0, t);
      this.lost = this.visible(w, t) ? 0 : this.lost + dt;
      if (!m.alive) this.set(null);
      else if (gone) this.set(this.ahead(w, t)); // destroyed: move on to the next one in view
      else if (this.lost > LOCK.lose || Math.hypot(t.x - m.x, t.z - m.z) > LOCK.range) this.set(null);
      if (this.locked) this.steer(dt);
    }
    this.aim(w);
  }

  // Turn so that the crosshair, which sits beside the shoulder, passes through the target.
  steer(dt) {
    const c = this.view.cam, a = this.view.anchor, t = this.locked, dx = t.x - a.x, dz = t.z - a.z, r = Math.max(4, Math.hypot(dx, dz)), k = Math.min(1, dt * 10);
    const side = c.top ? 0 : Math.asin(Math.min(0.9, a.side / r));
    c.yaw += wrap(Math.atan2(dx, dz) + side - c.yaw) * k;
    if (c.top) c.reach += (Math.min(110, r / 2) - c.reach) * k; // keep mech and target both in frame
    else c.pitch += (Math.max(-0.55, Math.min(0.5, Math.atan2(a.y - centerY(t), r))) - c.pitch) * k;
  }

  aim(w) {
    const cam = this.view.camera, m = w.mech, e = cam.matrixWorld.elements, dx = -e[8], dy = -e[9], dz = -e[10], o = cam.position, top = this.view.cam.topK > 0.3;
    const skip = top ? 4 : Math.max(4, this.view.cam.d), ax = o.x + dx * skip, ay = o.y + dy * skip, az = o.z + dz * skip; let end = 260;
    for (let d = 0; d < 260; d += 2) if (w.terrain.height(ax + dx * d, az + dz * d) > ay + dy * d) { end = d; break; }
    const hit = sweep(w, 0, ax, ay, az, ax + dx * end, ay + dy * end, az + dz * end), d = hit ? hit.t * end : end;
    const p = { x: ax + dx * d, y: ay + dy * d, z: az + dz * d };

    let best = null, bs = 0.115;
    for (const t of w.entities) {
      if (!w.hostile(0, t)) continue;
      const x = t.x - o.x, y = centerY(t) - o.y, z = t.z - o.z, l = Math.hypot(x, y, z); if (l > 200 || l < skip) continue;
      const a = Math.acos(Math.min(1, (x * dx + y * dy + z * dz) / l)) - Math.atan(t.radius / l) * 0.6;
      if (a < bs && this.visible(w, t)) { bs = a; best = t; }
    }
    this.candidate = best;
    const t = this.locked;
    if (t) { // aim at the target itself and lead it
      const s = flightTime(m.weapon, Math.hypot(t.x - m.x, t.z - m.z), centerY(t) - m.y - 5);
      p.x = t.x + t.vx * s; p.y = centerY(t); p.z = t.z + t.vz * s;
    }
    w.input.aim = p; w.input.lock = t ? t.id : best ? best.id : 0;
    this.outOfRange = Math.hypot(p.x - m.x, p.z - m.z) - (t && t.kind === 'structure' ? t.radius : 0) > WEAPONS[m.weapon].range;
  }
}
