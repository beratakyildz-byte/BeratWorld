// Combines keyboard, mouse and gamepad into actions. Which key does what lives in bindings.js and gamepad.js.
import { Bindings } from './bindings.js';
import { Gamepad } from './gamepad.js';

export class Input {
  constructor(canvas, bindings, { onAction, onLook, onZoom, onLockLost }) {
    this.canvas = canvas; this.bindings = bindings instanceof Bindings ? bindings : new Bindings(bindings); this.pad = new Gamepad();
    this.keys = new Set(); this.taps = new Set(); this.active = false; this.free = false; this.panel = false; this.device = 'keys'; this.capture = null; this.refused = 0; this.onPanel = null; this.onRelease = null; // onPanel(code): a menu takes a key first, onRelease(action): a key goes up
    navigator.keyboard?.getLayoutMap?.().then((m) => { this.bindings.layout = m; }).catch(() => {});

    const press = (code) => { const a = this.bindings.action(code); if (!a) return false; this.keys.add(a); if (a === 'fire1' || a === 'fire2') this.taps.add(a); onAction(a); return true; };
    addEventListener('keydown', (e) => {
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.captured(e.code === 'Escape' ? null : e.code); return; }
      this.useKeys();
      if (!this.active) return;
      if (e.code === 'Escape') { if (!e.repeat) onAction('pause'); return; }
      if (e.target.closest && e.target.closest('select, input')) return;
      if (this.panel && /^(Enter|Arrow.*)$/.test(e.code)) return; // these operate the open menu or map. The mech can still be driven.
      if (this.panel && this.onPanel && this.onPanel(e.code, e.repeat)) { e.preventDefault(); return; }
      if (!this.bindings.action(e.code)) return;
      e.preventDefault(); if (!e.repeat) press(e.code);
    }, true);
    addEventListener('keyup', (e) => { const a = this.bindings.action(e.code); if (a) { this.keys.delete(a); if (this.active && this.onRelease) this.onRelease(a); } });
    addEventListener('blur', () => this.clear());
    addEventListener('mousedown', (e) => {
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); this.swallow = true; this.captured('Mouse' + e.button); return; }
      this.swallow = false; this.useKeys();
      if (!this.active || this.panel || e.target !== canvas) return;
      if (e.button === 1) e.preventDefault(); // no autoscroll
      if (!this.locked) { const first = !this.free; if (this.refused < 2) this.lock(true); if (first) return; }
      press('Mouse' + e.button);
    }, true);
    // The click that ends a capture must not also press the button below it.
    addEventListener('click', (e) => { if (this.swallow) { this.swallow = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    addEventListener('mouseup', (e) => { const a = this.bindings.action('Mouse' + e.button); if (a) this.keys.delete(a); if (this.active && e.button > 2) e.preventDefault(); });
    addEventListener('mousemove', (e) => { if (this.active && !this.panel && (this.locked || (this.free && e.target === canvas))) { if (e.movementX || e.movementY) this.useKeys(); onLook(e.movementX, e.movementY); } });
    addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { if (this.active) onZoom(Math.sign(e.deltaY)); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { 
      if (this.locked) { this.held = true; this.free = false; this.refused = 0; return; }
      const lost = this.held && !this.releasing; this.held = this.releasing = false; if (lost) { this.clear(); onLockLost(); } // refused requests can also raise this event
    });
  }

  useKeys() { if (this.device !== 'keys') { this.device = 'keys'; document.body.classList.remove('pad'); } }
  usePad() { if (this.device !== 'pad') { this.device = 'pad'; document.body.classList.add('pad'); } }
  // Text for on-screen hints, for whichever device was used last.
  label(action) { return this.device === 'pad' ? this.pad.label(action) : this.bindings.label(action); }

  // Waits for the next key or mouse button. done(code) gets null when cancelled with Escape.
  listen(done) { this.capture = done; }
  captured(code) { const f = this.capture; this.capture = null; f(code); }

  get locked() { return document.pointerLockElement === this.canvas; }
  down(a) { return this.keys.has(a) || this.pad.held.has(a); }
  // Held, or pressed so briefly that it was released before this frame.
  pressed(a) { const v = this.down(a) || this.taps.has(a); this.taps.delete(a); return v; }
  move() {
    const k = (a) => (this.keys.has(a) ? 1 : 0), p = this.pad.move, c = (v) => Math.max(-1, Math.min(1, v));
    return { x: c(k('right') - k('left') + p.x), z: c(k('forward') - k('back') - p.y) };
  }
  clear() { this.keys.clear(); this.taps.clear(); }
  async lock(click = false) { // some embedded browsers refuse pointer lock: fall back to plain mouse movement
    if (this.asking || this.locked) return; this.asking = true;
    try { await this.canvas.requestPointerLock(); } catch { this.free = true; if (click) this.refused++; }
    this.asking = false;
  }
  release() { if (this.locked) { this.releasing = true; document.exitPointerLock(); } }
}
