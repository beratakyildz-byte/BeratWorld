// Battle setup: which battlefield, how good the enemy decides and by which rules. Also draws the small pictures of the battlefields.
import { RULES, DIFFICULTY, WEATHER } from '../config.js';
import { MAPS, mapById } from '../maps/index.js';
import { Terrain, CELL, mirror } from '../sim/terrain.js';
import { navigate } from '../gamepad.js';
import { TEAM_COLOR } from './map.js';

/** Kinds of battle. In a quick one the rules marked custom in RULES stay as they are. */
export const MODES = { skirmish: { name: 'Hızlı savaş', about: 'Temel kurallar' }, custom: { name: 'Özel savaş', about: 'Bütün kurallar' } };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); // 'constructor' is no difficulty
const lower = (t) => t.toLocaleLowerCase('tr');
const minutes = (k) => Math.round(DIFFICULTY[k].patience / 60);
// What each commander really does, see DIFFICULTY, PLAN and PILOT in config.js.
const LEVELS = {
  easy: () => `Yavaş düşünür, çoğu fırsatı kaçırır. Üssüne ilk büyük saldırı için ${minutes('easy')} dakika hazırlanır.`,
  normal: () => `Her birlikten kurar, noktalar için savaşır. İlk büyük saldırıya ${minutes('normal')} dakika hazırlanır.`,
  hard: () => `Birliklerine göre ordu kurar, boşluk görürse erken saldırır, kaybettiği saldırıdan çekilir.`,
  expert: () => `Alışkanlıklarını öğrenir, ateşini tek hedefte toplar ve iki koldan birden saldırır.`,
};

/** Settings of somebody who has never changed anything. */
export const defaults = () => ({ mode: 'skirmish', map: 'desert', difficulty: 'normal', rules: {} });
/** The same battle with everything unknown replaced by its default. Rules at their default value are left out. Never throws. */
export function clean(battle) {
  const b = battle && typeof battle === 'object' ? battle : {}, d = defaults(), r = b.rules && typeof b.rules === 'object' ? b.rules : {};
  return {
    mode: has(MODES, b.mode) ? b.mode : d.mode, map: MAPS.some((m) => m.id === b.map) ? b.map : d.map, difficulty: has(DIFFICULTY, b.difficulty) ? b.difficulty : d.difficulty,
    rules: Object.fromEntries(Object.entries(RULES).filter(([k, q]) => has(r, k) && r[k] !== q.def && q.values.some(([v]) => v === r[k])).map(([k]) => [k, r[k]])),
  };
}
/** What new World() needs: { map, difficulty, rules }. rules holds only what differs from a normal battle. */
export function configOf(battle) {
  const b = clean(battle);
  return { map: mapById(b.map), difficulty: b.difficulty, rules: Object.fromEntries(Object.entries(b.rules).filter(([k]) => b.mode === 'custom' || !RULES[k].custom)) };
}
/** Changed rules in words: [{ name, text }]. Unknown rules and values are skipped. */
export const ruleTexts = (rules) => Object.entries(clean({ rules }).rules).map(([k, v]) => ({ name: RULES[k].name, text: RULES[k].values.find(([x]) => x === v)[1] }));

// --- Pictures of the battlefields ---
const MARGIN = 10, SCALE = 0.8; // metres shown beyond the playable ground, pixels per metre
const rgb = ([r, g, b], k = 1, a = 1) => `rgba(${[r, g, b].map((v) => Math.min(255, Math.round(v * k))).join()},${a})`;
const hex = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const LAVA = [255, 98, 28], DARK = '#1b1613', GOLD = '#ffd27a';
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Ground with light from the north west, one pixel per height sample.
function relief(t) {
  const { nx, nz, h, map: { mini, edge, colors } } = t, c = sheet(nx, nz), g = c.getContext('2d'), im = g.createImageData(nx, nz), sea = edge && edge.sea ? hex(colors.water) : null;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, dx = h[k + (i < nx - 1 ? 1 : 0)] - h[k - (i ? 1 : 0)], dz = h[k + (j < nz - 1 ? nx : 0)] - h[k - (j ? nx : 0)], wet = sea && h[k] < edge.level;
    const base = wet ? sea : Math.hypot(dx, dz) / (2 * CELL) > 0.6 ? mini.wall : mini.land, l = wet ? 0.92 : Math.max(0.55, Math.min(1.75, 1.05 + (dx + dz) * 0.045 + Math.max(0, h[k]) * 0.01));
    im.data.set([base[0] * l, base[1] * l, base[2] * l, 255], k * 4);
  }
  g.putImageData(im, 0, 0); return c;
}
function paint(map) {
  const t = new Terrain(map), w = Math.round((map.playX + MARGIN) * 2 * SCALE), h = Math.round((map.playZ + MARGIN) * 2 * SCALE), c = sheet(w, h), g = c.getContext('2d'), { land, road } = map.mini;
  const line = (path, width, color) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); path.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
  const disc = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  const river = (path, k, more, color) => path.forEach(([x, z, r], i) => { // the bed gets wider and narrower along the way
    disc(x, z, r * k + more, color); if (!i) return; const [px, pz, pr] = path[i - 1], l = Math.hypot(x - px, z - pz), nx = -(z - pz) / l, nz = (x - px) / l, a = pr * k + more, b = r * k + more;
    g.beginPath(); g.moveTo(px + nx * a, pz + nz * a); g.lineTo(x + nx * b, z + nz * b); g.lineTo(x - nx * b, z - nz * b); g.lineTo(px - nx * a, pz - nz * a); g.fill();
  });
  g.imageSmoothingQuality = 'high'; g.setTransform(SCALE, 0, 0, SCALE, w / 2, h / 2); g.lineJoin = g.lineCap = 'round'; // from here on in metres, our base at the bottom as on every map of the game
  g.drawImage(relief(t), -map.halfX - CELL / 2, -map.halfZ - CELL / 2, t.nx * CELL, t.nz * CELL);
  for (const [team, z] of [[0, 1], [1, -1]]) disc(0, map.base.hq.z * z - 22 * z, 66, TEAM_COLOR[team] + '38');
  for (const r of t.roads) line(r, map.roadWidth * 1.7, rgb(road, 1.05, 0.85));
  for (const q of t.ice) { g.beginPath(); g.ellipse(q.x, q.z, q.rx, q.rz, 0, 0, 7); g.fillStyle = 'rgba(168,220,242,.88)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); }
  for (const r of t.rivers) {
    const flow = r.lava ? LAVA : hex(map.colors.water); river(r.path, 1, 6, r.lava ? 'rgb(74,24,14)' : rgb(land, 0.62)); river(r.path, 1, 2, rgb(flow, r.lava ? 1 : 1.12)); if (r.lava) river(r.path, 0.35, 0, '#ffc04a');
    for (const f of r.fords) disc(f.x, f.z, f.r * 0.95, rgb(land, 0.95, 0.75)); // shallow enough to drive through
  }
  for (const r of t.ridges) { line(r.path, r.w * 2 + 5, 'rgba(0,0,0,.55)'); line(r.path, r.w * 2 - 2, rgb(road, 1.35)); }
  for (const p of mirror(map.props)) if (p.type === 'house' || p.type === 'container') { g.fillStyle = rgb(land, 1.55); g.fillRect(p.x - 4, p.z - 4, 8, p.type === 'house' ? 8 : 4); }
  for (const b of t.blocks) { // buildings throw a shadow as long as they are high
    const s = new Path2D(); for (let d = 0; d <= b.h * 0.7; d += 1.5) s.rect(b.x - b.w / 2 + d, b.z - b.d / 2 + d, b.w, b.d);
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fill(s); g.fillStyle = rgb(land, b.kind === 'ruin' ? 1.05 : 1.75); g.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); g.lineWidth = 1.6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  }
  for (const b of t.decks) { g.fillStyle = '#e2d2b2'; g.strokeStyle = DARK; g.lineWidth = 2.5; g.fillRect(b.x - b.hw, b.z - b.hl, b.hw * 2, b.hl * 2); g.strokeRect(b.x - b.hw, b.z - b.hl, b.hw * 2, b.hl * 2); }
  for (const r of t.rocks) if (r.crater) { disc(r.x, r.z, 13, '#4a180e'); disc(r.x, r.z, 9, rgb(LAVA)); }
  for (const v of mirror(map.vents)) { disc(v.x, v.z, 7, '#4a180e'); disc(v.x, v.z, 4, '#ff9a3c'); }
  g.lineJoin = 'miter';
  for (const [team, z] of [[0, 1], [1, -1]]) { const s = 17, y = map.base.hq.z * z; g.fillStyle = TEAM_COLOR[team]; g.strokeStyle = DARK; g.lineWidth = 4; g.strokeRect(-s, y - s, s * 2, s * 2); g.fillRect(-s, y - s, s * 2, s * 2); g.fillStyle = DARK; g.fillRect(-s / 2, y - s / 2, s, s); }
  for (const s of map.sites) { // the same signs as on the tactical map: outposts are squares, towers diamonds
    g.fillStyle = GOLD; g.strokeStyle = DARK; g.lineWidth = 5; g.beginPath(); if (s.type === 'outpost') g.rect(s.x - 12, s.z - 12, 24, 24); else { g.moveTo(s.x, s.z - 16); g.lineTo(s.x + 16, s.z); g.lineTo(s.x, s.z + 16); g.lineTo(s.x - 16, s.z); g.closePath(); } g.stroke(); g.fill();
  }
  return c;
}
const art = new Map();
/**
 * Fills the canvases with pictures of their maps, one after another so that the page is never held up. A picture is drawn only once.
 * jobs: [[canvas, map]]. Returns a function that stops it.
 */
export function drawMaps(jobs) {
  let timer = 0; const todo = [...jobs], put = ([c, map]) => { const p = art.get(map.id); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); c.classList.add('drawn'); };
  const next = () => { while (todo.length && art.has(todo[0][1].id)) put(todo.shift()); if (!todo.length) return; timer = setTimeout(() => { const m = todo[0][1]; if (!art.has(m.id)) art.set(m.id, paint(m)); next(); }, 16); };
  next(); return () => clearTimeout(timer);
}

/** Arrow keys move the focus between buttons like the stick of a gamepad does. An open list keeps its own keys. */
export function arrowKeys(box) {
  box.addEventListener('keydown', (e) => {
    const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.tagName === 'SELECT') { let open = true; try { open = e.target.matches(':open'); } catch { /* older browsers cannot tell */ } if (open || dir === 'left' || dir === 'right') return; }
    e.preventDefault(); navigate(box, dir);
  });
}

// --- The screen ---
const count = (map, post) => map.sites.filter((s) => (s.type === 'outpost') === post).length;
function weatherText(map, rule) {
  const q = WEATHER[map.weather]; if (!q || rule === 'clear') return 'Hava hep açık';
  const less = `görüş %${Math.round((1 - q.sight) * 100)} azalır`; return rule === 'storm' ? `Savaş boyunca ${lower(q.name)}, ${less}` : `${q.name} çıkınca ${less}`;
}

/**
 * Draws the setup of a battle into el. battle: { mode, map, difficulty, rules }, may be old or damaged.
 * onChange(battle) after every change, onStart(battle), onBack(). Returns { cancel } to stop work that is still going on.
 */
export function setupScreen(el, { battle, onChange = () => {}, onStart = () => {}, onBack = () => {} }) {
  const b = clean(battle), copy = () => ({ ...b, rules: { ...b.rules } }), pressed = (on) => `aria-pressed="${on}"`;
  el.innerHTML = `<div class="pa pa-setup"><div class="stage-left"><h1>Savaş hazırlığı</h1>
      <section class="place" aria-live="polite"></section>
      <div class="maps" role="group" aria-label="Savaş alanı">${MAPS.map((m) => `<button data-map="${m.id}" style="--land:${rgb(m.mini.land)}"><canvas width="42" height="70" aria-hidden="true"></canvas><b>${m.name}</b><small>${WEATHER[m.weather] ? WEATHER[m.weather].name : 'Açık hava'}</small><small>${count(m, false)} kule, ${count(m, true)} ileri üs</small></button>`).join('')}</div></div>
    <aside><div class="modes" role="group" aria-label="Savaş türü">${Object.entries(MODES).map(([k, m]) => `<button data-mode="${k}"><b>${m.name}</b><small>${m.about}</small></button>`).join('')}</div>
      <section><h2>Zorluk</h2><div class="levels" role="group" aria-label="Zorluk">${Object.entries(DIFFICULTY).map(([k, d]) => `<button data-level="${k}">${d.name}</button>`).join('')}</div><p class="level" role="status"></p><p class="fair">Can, hasar ve gelir her zorlukta iki tarafta aynıdır.</p></section>
      <section class="rules"><div class="top"><h2>Kurallar</h2><button data-reset>Varsayılana dön</button></div><div class="list"></div></section>
      <footer><p class="sum" role="status"></p><button id="back">Geri</button><button id="start" class="primary">Savaşa başla</button></footer></aside></div>`;
  const box = el.firstElementChild, $ = (s) => box.querySelector(s), all = (s) => [...box.querySelectorAll(s)], own = (k) => (k in b.rules ? b.rules[k] : RULES[k].def);

  function place() {
    const m = mapById(b.map), extra = [['deck', (m.bridges || []).length * 2, 'köprü'], ['vent', mirror(m.vents).length, 'patlayan çatlak'], ['lake', mirror(m.ice).length, 'buz tutmuş göl']];
    $('.place').innerHTML = `<h2>${m.name}</h2><p>${m.about}</p><ul><li class="tower">${count(m, false)} savunma kulesi</li><li class="post">${count(m, true)} ileri üs</li>${extra.map(([c, n, t]) => (n ? `<li class="${c}">${n} ${t}</li>` : '')).join('')}<li class="sky">${weatherText(m, own('weather'))}</li></ul>`;
  }
  function rules() {
    const list = Object.entries(RULES).filter(([, d]) => b.mode === 'custom' || !d.custom);
    $('.list').innerHTML = list.map(([k, d], i) => `<div class="rule${d.custom && !list[i - 1][1].custom ? ' more' : ''}"><label for="r-${k}">${d.name}</label><select id="r-${k}" data-rule="${k}">${d.values.map(([v, t], q) => `<option value="${q}" ${v === own(k) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('');
  }
  function show() { // everything that depends on the choices, without redrawing what has the focus
    all('[data-map]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.map === b.map)); all('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.mode === b.mode)); all('[data-level]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.level === b.difficulty));
    $('.level').textContent = LEVELS[b.difficulty] ? LEVELS[b.difficulty]() : '';
    const list = ruleTexts(configOf(b).rules); all('.rule').forEach((x) => x.classList.toggle('changed', x.lastChild.dataset.rule in b.rules)); $('[data-reset]').disabled = !list.length;
    $('.sum').textContent = list.length ? `Normalden farklı: ${list.slice(0, 3).map((r) => `${r.name} ${r.text}`).join(', ')}${list.length > 3 ? ` ve ${list.length - 3} kural daha` : ''}.` : 'Bütün kurallar normal.';
  }
  const changed = () => { show(); onChange(copy()); };

  box.addEventListener('click', (e) => {
    const x = e.target.closest('button'); if (!x) return; const { map, mode, level, reset } = x.dataset;
    if (map && map !== b.map) { b.map = map; place(); changed(); } else if (mode && mode !== b.mode) { b.mode = mode; rules(); changed(); } else if (level && level !== b.difficulty) { b.difficulty = level; changed(); }
    else if (reset !== undefined) { b.rules = {}; rules(); place(); changed(); $('select').focus(); } // the button has just been switched off
    else if (x.id === 'start') onStart(copy()); else if (x.id === 'back') onBack();
  });
  box.addEventListener('change', (e) => {
    const k = e.target.dataset.rule; if (!k) return; const v = RULES[k].values[e.target.value][0];
    if (v === RULES[k].def) delete b.rules[k]; else b.rules[k] = v; if (k === 'weather') place(); changed();
  });
  arrowKeys(box); place(); rules(); show(); el.scrollTop = 0; $('#start').focus({ preventScroll: true });
  const stop = drawMaps(all('[data-map]').sort((p, q) => (q.dataset.map === b.map) - (p.dataset.map === b.map)).map((x) => [x.firstChild, mapById(x.dataset.map)])); // the chosen one first
  return { cancel: stop };
}
