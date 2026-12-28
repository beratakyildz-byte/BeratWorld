// Battle menu (Tab): one screen of pictures. Top: what to build (1 to 8). Below: what the army does (Z X C V B).
// The battle goes on behind it and the mech can still be driven. Every button goes through world.exec.
import { UNITS, ECONOMY, PRODUCERS } from '../config.js';
import { producersOf, producerFor } from '../sim/economy.js';
import { UnitPictures } from '../view/preview.js';
import { icon, cost } from './icons.js';

export const BUILD = PRODUCERS.factory.units; // the number keys follow this order
export const ORDERS = [ // the lower letter row, right below the hand that drives
  { code: 'KeyZ', id: 'auto', name: 'Serbest' }, { code: 'KeyX', id: 'attack', name: 'Saldır' }, { code: 'KeyC', id: 'defend', name: 'Savun' },
  { code: 'KeyV', id: 'follow', name: 'Takip et' }, { code: 'KeyB', id: 'retreat', name: 'Geri çekil' },
];
const SHOWN = 6; // pictures in the queue strip, the rest is a number

export class CommandPanel {
  /** onClose, onMap: leave this screen. onNote(text, kind), onOrder(count, type): feedback. label(action), keyName(code): keys as text. target(): the enemy in the crosshair. */
  constructor({ onClose, onNote, onOrder = () => {}, onMap, label, keyName = (c) => c.replace(/^(Key|Digit)/, ''), target }) {
    Object.assign(this, { onClose, onNote, onOrder, onMap, label, keyName, target, picked: new Set(), html: '', used: false, flash: null, pictures: new UnitPictures(0) });
    this.el = document.getElementById('command');
    // pointerdown instead of click: the menu redraws while the battle runs, which would swallow clicks.
    this.el.addEventListener('pointerdown', (e) => { if (e.button === 0) this.press(e); });
    this.el.addEventListener('click', (e) => { if (e.detail === 0) this.press(e); }); // gamepad and keyboard activation
  }
  get open() { return !this.el.hidden; }
  toggle(w, on = !this.open) { this.w = w; this.el.hidden = !on; this.html = ''; this.used = false; this.flash = null; if (on) { this.pictures.make(BUILD); this.update(); } }
  reset() { this.picked.clear(); this.flash = null; this.el.hidden = true; this.pictures.make(BUILD); }

  /** A key while the menu is open. Returns true when the menu used it. */
  key(code) {
    const n = /^(Digit|Numpad)([1-9])$/.exec(code), o = ORDERS.find((q) => q.code === code);
    if (n && BUILD[n[2] - 1]) this.do('build', BUILD[n[2] - 1]); else if (o) this.do('order', o.id); else return false;
    return true;
  }
  press(e) { const b = e.target.closest('[data-act]'); if (b) this.do(b.dataset.act, b.dataset.arg); }

  do(act, arg) {
    const w = this.w, f = w.factions[0]; let r = { ok: true };
    if (act === 'close') return this.onClose();
    if (act === 'map') return this.onMap();
    if (act === 'build') { r = producerFor(w, f, arg); if (r.ok) r = w.exec({ team: 0, type: 'produce', building: r.building.id, unit: arg }); }
    else if (act === 'cancel') { const [id, i] = arg.split(':'); r = w.exec({ team: 0, type: 'cancel', building: +id, index: +i }); }
    else if (act === 'rush') r = w.exec({ team: 0, type: 'rush', building: +arg });
    else if (act === 'order') r = this.order(arg);
    this.used = true; this.flash = { id: `${act}:${arg}`, bad: !r.ok, until: performance.now() + 350 };
    if (!r.ok) this.onNote(r.reason, 'bad');
    this.update();
  }

  // Orders go to everyone, also to units built later. An enemy in the crosshair becomes the target of an attack.
  order(id) {
    const w = this.w, f = w.factions[0], t = id === 'attack' && this.target();
    const order = t ? { type: 'attack', target: t.id } : id === 'attack' ? { type: 'attackBase' } : id === 'defend' ? { type: 'defend', x: f.rally.x, z: f.rally.z } : { type: id };
    const r = w.exec({ type: 'orderAll', team: 0, order }); if (r.ok) this.onOrder(r.count, order.type); return r;
  }
  // The order most of the army follows, to light its button.
  current(w, f) {
    const l = w.units(0), n = {}; for (const u of l) { const k = u.order.type === 'attackBase' ? 'attack' : u.order.type; n[k] = (n[k] || 0) + 1; }
    const d = f.defaultOrder.type === 'attackBase' ? 'attack' : f.defaultOrder.type; return l.length ? Object.keys(n).sort((a, b) => n[b] - n[a])[0] : d;
  }

  update() {
    if (!this.open) return;
    const w = this.w, f = w.factions[0], hot = this.flash && performance.now() < this.flash.until ? this.flash : null, lit = (k) => (hot && hot.id === k ? (hot.bad ? ' no' : ' yes') : ''), now = this.current(w, f), us = w.units(0), making = producersOf(w, 0);
    const tile = (k, i) => {
      const d = UNITS[k], r = producerFor(w, f, k), n = us.filter((u) => u.type === k).length;
      return `<button data-act="build" data-arg="${k}" class="tile${r.ok ? '' : ' off'}${lit(`build:${k}`)}" title="${d.role}"><kbd>${i + 1}</kbd>${n ? `<em>${n}</em>` : ''}<i class="thumb t-${k}"></i><b>${d.short}</b><span class="cost">${cost(d.cost, f)}</span></button>`;
    };
    const act = (o) => `<button data-act="order" data-arg="${o.id}" class="cmd${o.id === now ? ' on' : ''}${lit(`order:${o.id}`)}"><kbd>${this.keyName(o.code)}</kbd>${icon(o.id)}<b>${o.name}</b></button>`;
    const list = making.flatMap((b) => b.queue.map((q, i) => ({ b, q, i }))).sort((a, b) => a.i - b.i), first = list[0];
    const queue = list.slice(0, SHOWN).map(({ b, q, i }) => `<button data-act="cancel" data-arg="${b.id}:${i}" class="made" title="Vazgeç"><i class="thumb t-${q.unit}"></i>${i ? '' : `<span class="bar"><i data-p="${b.id}"></i></span>`}</button>`).join('');
    const h = `<div class="tiles">${BUILD.map(tile).join('')}</div>
      <div class="cmds">${ORDERS.map(act).join('')}<button data-act="map" data-arg="" class="cmd"><kbd>${this.label('map')}</kbd>${icon('map')}<b>Harita</b></button></div>
      <div class="queue">${queue}${list.length > SHOWN ? `<b>+${list.length - SHOWN}</b>` : ''}${first && !first.q.rush && f.cp >= ECONOMY.rushCost ? `<button data-act="rush" data-arg="${first.b.id}" class="fast" title="Hızlandır">${icon('rush')}${cost({ cp: ECONOMY.rushCost })}</button>` : ''}</div>`;
    if (h !== this.html) {
      const a = document.activeElement, key = this.el.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"][data-arg="${a.dataset.arg}"]` : null;
      this.html = h; this.el.innerHTML = h; if (key) this.el.querySelector(key)?.focus({ preventScroll: true });
    }
    for (const p of this.el.querySelectorAll('[data-p]')) { const q = w.byId.get(+p.dataset.p).queue[0]; if (q) p.style.transform = `scaleX(${(q.t / q.total).toFixed(3)})`; } // bars move without a redraw
  }
}
