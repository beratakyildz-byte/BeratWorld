// The large tactical map: zoom, pan, select units and send them somewhere. The battle goes on while it is open.
// Every order goes through world.exec, so the vehicles in the field carry out exactly what is drawn here.
import { UNITS, STRUCTURES } from '../config.js';
import { seenBy } from '../sim/combat.js';
import { drawMap, projection, ghosts } from './map.js';
import { stateText, orderText, price, offText } from './units.js';
import { STAGE_TEXT, stageOf } from '../sim/base.js';
import { canRepair, canRebuild } from '../sim/structures.js';

const ZOOM = { min: 1, max: 6 }, DRAG = 5, REACH = 15;
// Orders that need no place, and orders that wait for a click on the map.
const NOW = { auto: 'Otonom', attackBase: 'Düşman üssüne saldır', follow: 'Beni takip et', hold: 'Mevziyi koru', retreat: 'Üsse çekil' };
const AIMED = { sweep: 'Saldırarak ilerle', move: 'Durmadan git', defend: 'Bu yeri savun', patrol: 'Devriye gez' };
const SAY = { sweep: 'Buraya kadar savaşarak ilerle', move: 'Durmadan buraya git', defend: 'Burayı savun', patrol: 'Burada devriye gez' };
const LEGEND = [['Beyaz ok', 'mechin'], ['Halkalı mavi ok', 'düşman mech\'i'], ['Daire', 'tank'], ['Ok ucu', 'hava aracı'], ['Küçük kare', 'topçu'], ['Artı', 'onarım aracı'], ['Baklava', 'kule'], ['Büyük kare', 'ileri üs ve üs yapıları'], ['İki paralel çizgi', 'köprü (kesik ve çarpılı: yıkık)'], ['Koyu mavi', 'derin su'], ['Açık mavi', 'sığ geçit'], ['Turuncu nokta', 'yakıt tankı'], ['Düz çizgi', 'taarruz rotası'], ['Kesik çizgi', 'diğer rotalar'], ['Nişangâh', 'saldırı hedefi'], ['Kalkan', 'savunma yeri'], ['Turuncu dalga', 'çatışma'], ['Soluk simge ve soru işareti', 'düşmanın son görüldüğü yer'], ['Sarı halka', 'drone işareti'], ['Koyu alan', 'şu an görülmüyor']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pct = (e) => `%${Math.ceil((e.hp / e.maxHp) * 100)}`;
const btn = (act, arg, text, cls = '') => `<button data-act="${act}" data-arg="${arg}" class="${cls}">${text}</button>`;

export class TacticalMap {
  // picked: the hand-picked units, shared with the command panel.
  constructor({ picked, onClose, onOrder = () => {}, input }) {
    this.el = document.getElementById('bigmap'); this.canvas = document.getElementById('bigcanvas'); this.side = document.getElementById('mapside');
    this.picked = picked; this.onClose = onClose; this.onOrder = onOrder; this.input = input; this.pings = []; this.html = ''; this.reset();
    const c = this.canvas, at = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); this.cursor = null; this.drag = { ...at(e), from: at(e), button: e.button, view: { ...this.view }, moved: false }; try { c.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
    c.addEventListener('pointermove', (e) => { this.pointer = at(e); if (e.movementX || e.movementY) this.cursor = null; this.dragTo(this.pointer); });
    c.addEventListener('pointerup', (e) => this.drop(at(e), e.shiftKey));
    c.addEventListener('pointercancel', () => { this.drag = this.box = null; });
    c.addEventListener('pointerleave', () => { if (!this.drag) this.pointer = null; });
    c.addEventListener('dblclick', (e) => { const h = this.hit(at(e)); if (h && h.kind === 'unit') this.group(h.e.type); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.25 : 0.8, at(e)); }, { passive: false });
    // pointerdown instead of click: the list redraws while the battle runs, which would swallow clicks.
    this.side.addEventListener('pointerdown', (e) => { if (e.button === 0) { this.press(e); e.preventDefault(); } });
    this.side.addEventListener('click', (e) => { if (e.detail === 0) this.press(e); }); // keyboard activation
    addEventListener('keydown', (e) => { if (this.open) this.key(e); });
  }
  get open() { return !this.el.hidden; }
  reset() { this.view = { x: 0, z: 0, k: 1 }; this.tool = null; this.spot = 0; this.drag = this.box = this.pointer = this.cursor = null; this.pings = []; this.message = ''; this.slow = 0; this.el.hidden = true; }
  toggle(w, on = !this.open) { this.w = w; this.el.hidden = !on; this.tool = null; this.drag = this.box = this.pointer = this.cursor = null; this.message = ''; this.slow = 0; if (on) this.frame(0); }

  // --- picture ---
  size() {
    const m = this.w.map, q = Math.min(2, devicePixelRatio || 1), H = Math.round(Math.min(innerHeight * 0.88 - 24, (innerWidth - 330) * (m.playZ + 12) / m.halfX)), W = Math.round((H * m.halfX) / (m.playZ + 12)), c = this.canvas;
    if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); c.style.width = W + 'px'; c.style.height = H + 'px'; this.side.style.maxHeight = H + 'px'; }
    this.W = W; this.H = H; this.q = q;
  }
  get P() { return projection(this.W, this.H, this.w.map, this.view); }
  frame(dt) {
    if (!this.open) return; this.size(); const w = this.w;
    for (const id of [...this.picked]) if (!w.alive(id)) this.picked.delete(id);
    this.pings = this.pings.filter((p) => (p.t -= dt * 1.1) > 0);
    drawMap(this.canvas, w, this.camYaw || Math.PI, { view: this.view, q: this.q, picked: this.picked, spot: this.spot, box: this.box, pings: this.pings, cursor: this.cursor, tip: this.tip() });
    this.canvas.style.cursor = this.drag && this.drag.moved && this.drag.button ? 'grabbing' : this.tool ? 'crosshair' : 'default';
    if ((this.slow -= dt) <= 0) { this.slow = 0.1; this.panel(); }
  }
  keepInside() {
    const v = this.view, m = this.w.map, s = this.P.s, hx = m.halfX - this.W / 2 / s, hz = m.playZ + 12 - this.H / 2 / s;
    v.x = clamp(v.x, -Math.max(0, hx), Math.max(0, hx)); v.z = clamp(v.z, -Math.max(0, hz), Math.max(0, hz));
  }
  zoom(f, at = { x: this.W / 2, y: this.H / 2 }) { // the place under the pointer stays where it is
    const v = this.view, a = this.P, x = a.x(at.x), z = a.z(at.y); v.k = clamp(v.k * f, ZOOM.min, ZOOM.max); if (v.k < 1.02) { this.view = { x: 0, z: 0, k: 1 }; return; }
    const b = this.P; v.x += x - b.x(at.x); v.z += z - b.z(at.y); this.keepInside();
  }
  pan(px, py) { const s = this.P.s; this.view.x += px / s; this.view.z += py / s; this.keepInside(); }

  // --- what is under the pointer ---
  hit({ x, y }) {
    const w = this.w, P = this.P; let best = null, bs = 1e9; // prefer: vehicles win over the building they stand next to
    const see = (kind, e, extra, prefer, ghost) => { const at = ghost || e, d = Math.hypot(P.X(at.x) - x, P.Z(at.z) - y) - extra; if (d < REACH && d - prefer < bs) { bs = d - prefer; best = { kind, e, ghost }; } };
    for (const e of w.entities) {
      if (e.kind === 'unit' && e.alive && (e.team === 0 || seenBy(w, 0, e))) see(e.team ? 'foe' : 'unit', e, 0, 12);
      else if (e.kind === 'mech' && e.team === 1 && e.alive && seenBy(w, 0, e)) see('foe', e, 2, 12);
      else if (e.kind === 'structure' && !w.sites.includes(e)) see('base', e, e.type === 'hq' ? 6 : 0, 0);
    }
    for (const b of w.bridges) see('bridge', b, -5, 0); // only right on it, the ground beside it belongs to ordinary orders
    for (const i of ghosts(w)) see('foe', w.byId.get(i.id), 0, 10, i);
    for (const s of w.sites) see('site', s, 4, 2);
    if (w.mech.alive) see('mech', w.mech, 0, 6);
    return best;
  }
  // The order a click at p would give.
  plan(p, h) {
    const x = Math.round(this.P.x(p.x)), z = Math.round(this.P.z(p.y)), name = (e) => (e.siteName || (e.kind === 'unit' ? UNITS[e.type].name : e.name));
    if (this.tool) { const at = h && (h.kind === 'site' || h.kind === 'base') ? h.e : { x, z }; return { order: { type: this.tool, x: at.x, z: at.z }, text: at === (h && h.e) ? `${AIMED[this.tool]}: ${name(h.e)}` : SAY[this.tool] }; }
    if (h && h.kind === 'foe') return { order: { type: 'attack', target: h.e.id }, text: `Saldır: ${name(h.e)}` };
    if (h && h.kind === 'site') return h.e.team === 0 ? { order: { type: 'defend', x: h.e.x, z: h.e.z }, text: `Savun: ${h.e.siteName}` } : { order: { type: 'capture', site: h.e.id }, text: `Ele geçir: ${h.e.siteName}` };
    if (h && h.kind === 'base') {
      if (h.e.team === 1) return h.e.type === 'hq' ? { order: { type: 'attackBase' }, text: 'Düşman üssüne saldır' } : h.e.disabled || !h.e.alive ? null : { order: { type: 'attack', target: h.e.id }, text: `Saldır: ${h.e.name}` };
      return { order: { type: 'defend', x: h.e.x, z: h.e.z }, text: `Savun: ${h.e.name}` };
    }
    if (h && h.kind === 'bridge') { const south = this.w.mech.z > h.e.z ? 1 : -1; return { order: { type: 'defend', x: h.e.x, z: h.e.z + south * (h.e.deck.hl + 8) }, text: `Köprü başını tut: ${h.e.name}` }; } // the bank on our side, not the deck itself
    if (h && h.kind === 'mech') return { order: { type: 'follow' }, text: 'Mechini takip et' };
    if (h && h.kind === 'unit' && !(this.picked.size === 1 && this.picked.has(h.e.id))) return { order: { type: 'escort', unit: h.e.id }, text: `Eşlik et: ${name(h.e)}` };
    return { order: { type: 'sweep', x, z }, text: SAY.sweep };
  }
  tip() {
    const p = this.cursor || this.pointer, w = this.w; if (!p || this.drag && this.drag.moved || !w || w.over) return null;
    const h = this.hit(p), plan = this.plan(p, h), lines = [];
    if (h) {
      const e = h.e, side = ['Bizim', 'Düşman'][e.team] || 'Tarafsız';
      if (h.kind === 'unit') lines.push({ text: `${UNITS[e.type].name}, ${pct(e)}` }, { text: `${stateText(e)}, emir: ${orderText(w, e.order).toLocaleLowerCase('tr')}`, color: '#b9aea2' });
      else if (h.kind === 'foe') lines.push({ text: `Düşman: ${e.name}${h.ghost ? '' : ', ' + pct(e)}`, color: '#8cc6ff' }, ...(h.ghost ? [{ text: `${Math.ceil(w.time - h.ghost.t)} sn önce burada görüldü`, color: '#b9aea2' }] : []));
      else if (h.kind === 'mech') lines.push({ text: `Mechin, ${pct(e)}` });
      else if (h.kind === 'bridge' || (h.kind === 'base' && !e.siteName)) lines.push({ text: `${e.name}, ${pct(e)}` }, { text: `${h.kind === 'bridge' ? 'Köprü' : side}, ${STAGE_TEXT[stageOf(e)].toLocaleLowerCase('tr')}`, color: '#b9aea2' }, ...(h.kind === 'bridge' || e.team === 0 ? [{ text: 'Sol tık: ayrıntı ve onarım', color: '#b9aea2' }] : []));
      else lines.push({ text: `${e.siteName || e.name}, ${pct(e)}` }, { text: `${side}${e.disabled ? ', yıkıntı' : e.siteName ? ', ' + STRUCTURES[e.type].name.toLocaleLowerCase('tr') : ''}`, color: '#b9aea2' });
    }
    const key = this.cursor ? this.input.pad.label('interact') : this.tool ? 'Sol tık' : 'Sağ tık';
    if (plan) lines.push({ text: `${key}: ${plan.text}`, color: '#ffcf78' });
    return lines.length ? { x: p.x, y: p.y, lines } : null;
  }

  // --- pointer ---
  dragTo(p) {
    const d = this.drag; if (!d) return; if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < DRAG) return; d.moved = true;
    if (d.button === 0 && !this.tool) this.box = { x0: d.from.x, y0: d.from.y, x1: p.x, y1: p.y };
    else { this.view = { ...d.view }; this.pan(d.from.x - p.x, d.from.y - p.y); } // right or middle button moves the map
  }
  drop(p, add) {
    const d = this.drag, b = this.box; this.drag = this.box = null; if (!d) return;
    if (b) { const P = this.P, inside = (u) => { const x = P.X(u.x), y = P.Z(u.z); return x > Math.min(b.x0, b.x1) - 4 && x < Math.max(b.x0, b.x1) + 4 && y > Math.min(b.y0, b.y1) - 4 && y < Math.max(b.y0, b.y1) + 4; }; this.pick(this.w.units(0).filter(inside), add); return; }
    if (d.moved) return;
    if (d.button === 2 || (d.button === 0 && this.tool)) this.issue(p); else if (d.button === 0) this.select(p, add);
  }
  select(p, add) { const h = this.hit(p); this.spot = h && ['base', 'site', 'bridge'].includes(h.kind) ? h.e.id : 0; if (this.spot) { this.message = ''; this.slow = 0; return; } if (h && h.kind === 'unit') { if (add && this.picked.has(h.e.id)) { this.picked.delete(h.e.id); this.slow = 0; } else this.pick([h.e], add); } else if (!add) this.pick([], false); }
  pick(units, add) { if (!add) this.picked.clear(); units.forEach((u) => this.picked.add(u.id)); this.message = ''; this.slow = 0; }
  group(k) { this.pick(k === 'all' ? [] : this.w.units(0).filter((u) => (k === 'air' ? u.cls === 'air' : k === 'ground' ? u.cls !== 'air' : u.type === k)), false); }

  // --- orders ---
  // Nobody picked: the order goes to everyone, including units built later.
  give(order, at) {
    const w = this.w, r = this.picked.size ? w.exec({ type: 'order', team: 0, order, units: [...this.picked] }) : w.exec({ type: 'orderAll', team: 0, order });
    this.message = !r.ok ? r.reason : r.count ? `Emir ${r.count} birliğe iletildi` : ['attack', 'escort'].includes(order.type) ? 'Emir verilecek birlik yok' : 'Emir yeni üretilecek birlikler için kaydedildi'; this.bad = !r.ok; this.slow = 0;
    if (r.ok) this.onOrder(r.count, order.type);
    if (at) this.pings.push({ x: at.x, z: at.z, t: 1, bad: !r.ok }); return r;
  }
  issue(p) { const h = this.hit(p), plan = this.plan(p, h); if (!plan) return; this.tool = null; this.give(plan.order, h ? h.ghost || h.e : { x: this.P.x(p.x), z: this.P.z(p.y) }); }

  press(e) {
    const b = e.target.closest('[data-act]'); if (!b) return; const { act, arg } = b.dataset;
    if (act === 'close') return this.onClose();
    if (act === 'zoom') arg === '0' ? (this.view = { x: 0, z: 0, k: 1 }) : this.zoom(+arg);
    else if (act === 'group') this.group(arg);
    else if (act === 'unit') { if (!this.picked.delete(+arg)) this.picked.add(+arg); }
    else if (act === 'repair' || act === 'rebuild') { const r = this.w.exec({ type: act, team: 0, building: +arg }); this.message = r.ok ? (act === 'repair' ? 'Onarım başladı' : 'Yeniden kurma başladı') : r.reason; this.bad = !r.ok; }
    else if (act === 'now') { this.tool = null; this.give({ type: arg }); }
    else if (act === 'aim') this.tool = this.tool === arg ? null : arg;
    this.slow = 0;
  }
  key(e) {
    const step = 60, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.code];
    if (k) { this.pan(...k); e.preventDefault(); } else if (e.code === 'Equal' || e.code === 'NumpadAdd') this.zoom(1.25); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.zoom(0.8); else if (e.code === 'Home') this.view = { x: 0, z: 0, k: 1 };
  }
  // Gamepad: the right stick moves a cursor, the map follows at the edge. The left stick keeps driving the mech.
  pad(p, dt) {
    const c = (this.cursor ||= { x: this.W / 2, y: this.H / 2 }), v = 420 * dt, x = c.x + p.look.x * v, y = c.y + p.look.y * v; this.pointer = null;
    c.x = clamp(x, 0, this.W); c.y = clamp(y, 0, this.H); if (x !== c.x || y !== c.y) this.pan((x - c.x) * 1.4, (y - c.y) * 1.4);
    const tools = [null, ...Object.keys(AIMED)], turn = (n) => { this.tool = tools[(tools.indexOf(this.tool) + n + tools.length) % tools.length]; this.slow = 0; };
    for (const b of p.edges) {
      if (b === 0) { if (this.hit(c)?.kind === 'unit') this.select(c, true); else { const P = this.P; this.pick(this.w.units(0).filter((u) => Math.hypot(P.X(u.x) - c.x, P.Z(u.z) - c.y) < 45), false); } }
      else if (b === 2) this.issue(c); else if (b === 3) this.group('all'); else if (b === 4) turn(-1); else if (b === 5) turn(1);
      else if (b === 12) this.zoom(1.25, c); else if (b === 13) this.zoom(0.8, c); else if ([1, 8, 9, 15].includes(b)) return this.onClose();
    }
  }

  // --- side panel ---
  // The building or bridge that was clicked: its state, what it is good for and the work it needs.
  place() {
    const w = this.w, e = this.spot && w.byId.get(this.spot); if (!e) return '';
    const f = w.factions[0], deck = !!e.deck, ours = deck || e.team === 0, ruin = e.siteName ? e.disabled : !e.alive, d = STRUCTURES[e.type], side = deck ? 'Köprü' : ['Bizim', 'Düşman'][e.team] || 'Tarafsız', p = e.project;
    const state = p ? `${p.kind === 'refit' ? 'Dönüştürülüyor' : 'Yeniden kuruluyor'}, ${Math.ceil(p.total - p.t)} sn` : e.disabled && !ruin ? offText(w, e) : `${STAGE_TEXT[stageOf(e)]}, ${pct(e)}${e.repair > 0 ? ', onarılıyor' : ''}`;
    let act = '', why = '';
    if (!p && (ours || ruin)) {
      const r = ruin ? canRebuild(w, f, e) : canRepair(w, f, e); why = r.ok || (!ruin && e.hp > e.maxHp * 0.99) ? '' : r.reason;
      if (r.cost) act = btn(ruin ? 'rebuild' : 'repair', e.id, `${ruin ? 'Yeniden kur' : 'Onar'} (${price(r.cost)})`, r.ok ? 'primary' : '');
    }
    const hint = deck ? 'Kara araçları nehri köprülerden ve sığ geçitten aşar. Yıkılırsa üstündekiler düşer, herkes başka yol arar.' : d.hint || '';
    return `<h3>${e.siteName || e.name}</h3><p class="tip">${side}. ${state}${hint ? `<br>${hint}.` : ''}${why ? `<br><span class="why">${why}</span>` : ''}</p>${act ? `<div class="orders">${act}</div>` : ''}`.replace('..', '.');
  }
  panel() {
    const w = this.w, us = w.units(0), n = (f) => us.filter(f).length, air = n((u) => u.cls === 'air'), sel = us.filter((u) => this.picked.has(u.id)), pad = this.input.device === 'pad', L = (a) => this.input.pad.label(a);
    const same = (list) => sel.length && sel.length === us.filter(list).length && sel.every(list), who = sel.length ? `${sel.length} seçili birlik` : `Tüm birlikler (${us.length}) ve yeni üretilenler`;
    const groups = [['all', `Tümü (${us.length})`, !sel.length], ['ground', `Kara (${us.length - air})`, same((u) => u.cls !== 'air')], ['air', `Hava (${air})`, same((u) => u.cls === 'air')], ...Object.keys(UNITS).filter((k) => n((u) => u.type === k)).map((k) => [k, `${UNITS[k].short} (${n((u) => u.type === k)})`, same((u) => u.type === k)])];
    const seen = [...w.units(1), w.mechs[1]].filter((e) => e.alive && seenBy(w, 0, e)).length, lost = ghosts(w).length;
    const h = `<div class="row"><h2>Taktik harita</h2>${btn('close', '', 'Kapat')}</div>
      <div class="orders">${btn('zoom', 1.4, 'Yaklaş')}${btn('zoom', 0.7, 'Uzaklaş')}${btn('zoom', 0, 'Tüm harita')}</div>
      <p class="tip">Görünen düşman: ${seen}, izi kaybolan: ${lost}. Keşfedilen alan: %${Math.round(w.factions[0].fog.explored() * 100)}</p>
      ${this.place()}<h3>Kime: ${who}</h3><div class="orders">${groups.map(([k, t, on]) => btn('group', k, t, on ? 'on' : '')).join('')}</div>
      <h3>Emir</h3><div class="orders">${Object.entries(NOW).map(([k, t]) => btn('now', k, t)).join('')}</div>
      <h3>Haritada yer seçerek</h3><div class="orders">${Object.entries(AIMED).map(([k, t]) => btn('aim', k, t, this.tool === k ? 'on' : '')).join('')}</div>
      <p class="say ${this.bad ? 'bad' : ''}">${this.message || (this.tool ? `${pad ? L('interact') : 'Haritaya tıkla'}: ${SAY[this.tool].toLocaleLowerCase('tr')}` : '&nbsp;')}</p>
      <h3>Birlikler</h3>
      <div class="who">${us.map((u) => `<button data-act="unit" data-arg="${u.id}" class="${this.picked.has(u.id) ? 'on' : ''}"><b>${UNITS[u.type].short}</b><small>${stateText(u)}</small><span class="bar"><i style="transform:scaleX(${(u.hp / u.maxHp).toFixed(2)})"></i></span></button>`).join('') || '<p class="tip">Sahada birliğin yok.</p>'}</div>
      <p class="tip">${pad ? `Sağ çubuk: imleç. ${L('jump')}: seç, ${L('interact')}: emir ver, ${L('transform')}: tümü, ${L('ability')} ve ${L('weaponNext')}: emir türü, ✚ yukarı ve aşağı: yakınlık, ${L('melee')}: kapat.` : 'Sol tık: seç, sürükle: grup seç, çift tık: aynı türden hepsi. Sağ tık: düşmana saldır, noktayı ele geçir, birliğe eşlik et ya da oraya ilerle. Tekerlek: yakınlık. Sağ tuşla sürükle: haritayı kaydır.'}</p>
      <details><summary>Simgeler</summary><dl>${LEGEND.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>`;
    if (h === this.html) return; const open = this.side.querySelector('details')?.open, a = document.activeElement, key = this.side.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"][data-arg="${a.dataset.arg}"]` : null;
    this.html = h; this.side.innerHTML = h; if (open) this.side.querySelector('details').open = true; if (key) this.side.querySelector(key)?.focus({ preventScroll: true });
  }
}
