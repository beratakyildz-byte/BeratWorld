// Tactical map drawing, shared by the minimap and the large map. It shows only what the player's side knows.
import { siteState } from '../sim/capture.js';
import { spottedBy, seenBy } from '../sim/combat.js';
import { whereIs } from '../sim/vision.js';
import { OUTPOST, STRUCTURES, VISION, WATER, HAZARD } from '../config.js';

const COLOR = { neutral: '#ffd27a', player: '#ff5a42', enemy: '#55acff', contested: '#ffffff', disabled: '#8a8a8a' };
export const TEAM_COLOR = ['#ff5a42', '#55acff'];
const DARK = '#1b1613', FONT = 'Bahnschrift, Segoe UI, sans-serif', EDGE = 12;
let ground = null, groundFor = null, mist = null;

// The land in the colours of its map, one pixel per height sample, then everything with a sharp outline on top at three times that size.
function renderGround(w) {
  const t = w.terrain, W = t.nx, H = t.nz, small = document.createElement('canvas'), m = w.map, { land, road, wall } = m.mini, water = [m.colors.water >> 16 & 255, m.colors.water >> 8 & 255, m.colors.water & 255], sea = m.edge && m.edge.sea ? m.edge.level : -1e9; small.width = W; small.height = H;
  const sg = small.getContext('2d'), im = sg.createImageData(W, H), mix = (a, b, k) => a.map((v, q) => v + (b[q] - v) * k), deep = mix(water, [20, 26, 30], 0.3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i * 4 - m.halfX, z = j * 4 - m.halfZ, sl = t.slope(x, z, 4), k = (j * W + i) * 4, wet = t.depth(x, z), y = t.h[j * W + i], hot = wet > 0.05 && t.lavaAt(x, z), off = y < sea;
    const l = wet || off || t.blockAt(x, z, 5) ? 1 : Math.min(1.25, 0.85 + y * 0.014) - sl * 0.25, base = hot ? [236, 92, 30] : off || wet > WATER.deep ? deep : wet > 0.1 ? mix(water, land, 0.55) : t.roadDist(x, z) < 5 ? road : sl > 0.6 && !t.blockAt(x, z, 6) ? wall : land; // light water: shallow enough to drive through
    im.data[k] = base[0] * l; im.data[k + 1] = base[1] * l; im.data[k + 2] = base[2] * l; im.data[k + 3] = 255;
  }
  sg.putImageData(im, 0, 0); const K = 3, c = document.createElement('canvas'), g = c.getContext('2d'), rgb = (q, l = 1) => `rgb(${q.map((v) => Math.min(255, v * l) | 0).join()})`; c.width = W * K; c.height = H * K; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, c.width, c.height);
  g.setTransform(K / 4, 0, 0, K / 4, (m.halfX / 4 + 0.5) * K, (m.halfZ / 4 + 0.5) * K); g.lineCap = g.lineJoin = 'round'; // from here on in metres
  for (const q of t.ice) { g.beginPath(); g.ellipse(q.x, q.z, q.rx, q.rz, 0, 0, 7); g.fillStyle = 'rgba(150,208,232,.75)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); }
  for (const r of t.ridges) for (const [width, color] of [[r.w * 2 + 4, 'rgba(0,0,0,.5)'], [r.w * 2 - 2, rgb(road, 1.25)]]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); r.path.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
  for (const b of t.blocks) { g.fillStyle = rgb(wall, 0.8); g.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); g.strokeStyle = rgb(land, 1.7); g.lineWidth = 1.8; g.strokeRect(b.x - b.w / 2 + 1, b.z - b.d / 2 + 1, b.w - 2, b.d - 2); }
  for (const r of t.rocks) if (r.crater) { g.fillStyle = '#ec5c1e'; g.beginPath(); g.arc(r.x, r.z, 12, 0, 7); g.fill(); }
  return c;
}
// Fog of war: clear where somebody is looking right now, dim where we have been, dark where nobody has looked yet.
function renderFog(w) {
  const f = w.factions[0].fog; if (!mist || mist.width !== f.nx || mist.height !== f.nz) { mist = document.createElement('canvas'); mist.width = f.nx; mist.height = f.nz; }
  const g = mist.getContext('2d'), im = g.createImageData(f.nx, f.nz);
  for (let k = 0; k < f.at.length; k++) { im.data[k * 4] = 14; im.data[k * 4 + 1] = 11; im.data[k * 4 + 2] = 10; im.data[k * 4 + 3] = w.over || w.time - f.at[k] < VISION.fresh ? 0 : f.at[k] < 0 ? 165 : 88; }
  g.putImageData(im, 0, 0); return mist;
}

// World to map and back. v: centre and zoom of the large map.
export function projection(W, H, map, v = { x: 0, z: 0, k: 1 }) {
  const s = Math.min(W / ((map.playX + EDGE) * 2), H / ((map.playZ + EDGE) * 2)) * v.k;
  return { s, X: (x) => W / 2 + (x - v.x) * s, Z: (z) => H / 2 + (z - v.z) * s, x: (px) => v.x + (px - W / 2) / s, z: (py) => v.z + (py - H / 2) / s };
}

// Outline by role: aircraft are arrowheads, artillery squares, repair trucks crosses, tanks discs, the mech a large arrow.
function unitIcon(g, e, x, z, r) {
  g.beginPath();
  if (e.type === 'mech') { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), k = r * 2.1, p = (f, o) => [x + (s * f + c * o) * k, z + (c * f - s * o) * k]; g.moveTo(...p(1.2, 0)); g.lineTo(...p(-0.85, 0.85)); g.lineTo(...p(-0.35, 0)); g.lineTo(...p(-0.85, -0.85)); g.closePath(); } else if (e.cls === 'air') {
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), k = e.type === 'scout' ? r * 1.25 : r * 1.9, p = (f, o) => [x + (s * f + c * o) * k, z + (c * f - s * o) * k];
    g.moveTo(...p(1.2, 0)); g.lineTo(...p(-0.9, 0.85)); g.lineTo(...p(-0.45, 0)); g.lineTo(...p(-0.9, -0.85)); g.closePath();
  } else if (e.type === 'siege') g.rect(x - r * 0.9, z - r * 0.9, r * 1.8, r * 1.8);
  else if (e.type === 'repair') { const a = r * 1.2, b = r * 0.45; for (const [i, q] of [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].entries()) i ? g.lineTo(x + q[0], z + q[1]) : g.moveTo(x + q[0], z + q[1]); g.closePath(); }
  else g.arc(x, z, r * (e.type === 'dreadnought' ? 1.7 : e.type === 'titan' ? 1.3 : 1), 0, 7);
}

// Enemies that were seen a while ago and may have moved since.
export const ghosts = (w) => (w.over ? [] : [...w.factions[0].intel.values()].filter((i) => { const e = w.alive(i.id); return e && !seenBy(w, 0, e) && w.time - i.t < VISION.ghost; }));

// Places where somebody we can see was hit a moment ago.
export function fights(w) {
  const out = [];
  for (const e of w.entities) {
    if (w.time - e.lastHit > 2.5 && !(e.shieldHit && w.time - e.shieldHit < 2.5)) continue;
    if (e.team !== 0 && e.kind !== 'structure' && !seenBy(w, 0, e)) continue;
    const near = out.find((f) => Math.hypot(f.x - e.x, f.z - e.z) < 55); if (near) { near.x += (e.x - near.x) / ++near.n; near.z += (e.z - near.z) / near.n; } else out.push({ x: e.x, z: e.z, n: 1 });
  }
  return out;
}

const HOSTILE = new Set(['attackBase', 'attack', 'sweep', 'capture']);
// The place an order points to, as this side knows it.
export function orderPoint(w, u) {
  const o = u.order, f = w.factions[u.team];
  switch (o.type) {
    case 'capture': return w.byId.get(o.site);
    case 'defend': case 'patrol': case 'sweep': case 'move': return o;
    case 'attackBase': return w.factions[1 - u.team].hq;
    case 'attack': { const e = w.alive(o.target); return e ? whereIs(w, u.team, e) : null; }
    case 'escort': return w.alive(o.unit);
    case 'follow': return w.mechs[u.team].alive ? w.mechs[u.team] : null;
    case 'retreat': return f.rally;
    default: return null;
  }
}
// Bridges, and on the large map the scenery that still stands.
function drawScenery(g, w, { X, Z, s }, u, big, pulse) {
  if (big) for (const p of w.cover) { // houses, fuel and barricades
    const r = Math.max(1.5, p.radius * s * 0.75); g.fillStyle = p.type === 'fuel' ? '#e0762f' : p.type === 'house' ? '#c9a57b' : p.type === 'container' ? '#8fa3b0' : '#a29c90'; g.beginPath(); p.type === 'fuel' ? g.arc(X(p.x), Z(p.z), r, 0, 7) : g.rect(X(p.x) - r, Z(p.z) - r * (p.type === 'house' ? 1 : 0.5), r * 2, r * (p.type === 'house' ? 2 : 1)); g.fill();
  }
  for (const v of w.vents) { // cracks: a dot, and the reach of the eruption while one is announced
    g.fillStyle = v.warned ? '#ffb04a' : '#d8501e'; g.beginPath(); g.arc(X(v.x), Z(v.z), (big ? 3.5 : 2) * u, 0, 7); g.fill(); if (v.warned) { g.strokeStyle = '#ff8a3a'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.x), Z(v.z), HAZARD.vent.radius * s, 0, 7); g.stroke(); }
  }
  for (const b of w.bridges) {
    const x = X(b.x), z = Z(b.z), hw = Math.max(4, b.deck.hw * s), hl = Math.max(6, b.deck.hl * s), k = b.hp / b.maxHp;
    g.lineWidth = 2; g.strokeStyle = b.alive ? (k < 0.4 ? '#ff8a4a' : '#e9dcc4') : '#ff5a42'; g.setLineDash(b.alive ? [] : [3, 3]); g.beginPath(); g.moveTo(x - hw, z - hl); g.lineTo(x - hw, z + hl); g.moveTo(x + hw, z - hl); g.lineTo(x + hw, z + hl); g.stroke(); g.setLineDash([]);
    if (!b.alive) { g.beginPath(); g.moveTo(x - 4 * u, z - 4 * u); g.lineTo(x + 4 * u, z + 4 * u); g.moveTo(x + 4 * u, z - 4 * u); g.lineTo(x - 4 * u, z + 4 * u); g.stroke(); }
    if (b.alive && w.time - b.lastHit < 3 && pulse) { g.strokeStyle = '#fff'; g.strokeRect(x - hw - 4, z - hl - 4, hw * 2 + 8, hl * 2 + 8); }
    if (b.project || b.repair > 0) { g.fillStyle = '#8fd694'; g.beginPath(); g.arc(x + hw + 4 * u, z - hl, 3 * u, 0, 7); g.fill(); }
    if (big && (big.view.k > 1.6 || big.spot === b.id)) label(g, b.name, x, z + hl + 14, '#e9dcc4', 12, 400);
  }
}
// Our orders: the way each vehicle takes, and one sign per destination with the number of vehicles heading there.
function drawOrders(g, w, P, u, picked) {
  const signs = new Map();
  for (const e of w.units(0)) {
    const on = picked && picked.has(e.id), hostile = HOSTILE.has(e.order.type) && e.state !== 'retreat', at = e.state === 'retreat' ? null : orderPoint(w, e);
    if (e.goal && Math.hypot(e.goal.x - e.x, e.goal.z - e.z) > e.stop + 2) {
      g.strokeStyle = on ? '#ffe9c4' : hostile ? 'rgba(255,120,80,.9)' : 'rgba(255,214,170,.55)'; g.lineWidth = on || hostile ? 2 : 1.3; g.setLineDash(hostile ? [] : [5, 4]); g.beginPath(); g.moveTo(P.X(e.x), P.Z(e.z));
      if (e.path && e.path.length > 1) for (let i = e.wp; i < e.path.length; i += i + 2 < e.path.length ? 2 : 1) g.lineTo(P.X(e.path[i][0]), P.Z(e.path[i][1])); else g.lineTo(P.X(e.goal.x), P.Z(e.goal.z));
      g.stroke();
    }
    if (!at) continue; const key = `${e.order.type}:${Math.round(at.x / 4)}:${Math.round(at.z / 4)}`, s = signs.get(key); if (s) { s.n++; s.on ||= on; } else signs.set(key, { type: e.order.type, at, n: 1, on });
  }
  g.setLineDash([]);
  for (const s of signs.values()) {
    const x = P.X(s.at.x), z = P.Z(s.at.z), r = 7 * u, hostile = HOSTILE.has(s.type); if (['escort', 'follow'].includes(s.type)) continue;
    g.strokeStyle = s.on ? '#ffe9c4' : hostile ? '#ff7850' : '#ffd6aa'; g.lineWidth = 2; g.beginPath();
    if (s.type === 'patrol') { g.setLineDash([4, 4]); g.arc(x, z, (s.at.r || 50) * P.s, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); }
    if (hostile) { g.arc(x, z, r * 1.7, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * r * 1.2, z + b * r * 1.2); g.lineTo(x + a * r * 2.3, z + b * r * 2.3); } } // crosshair
    else { g.moveTo(x - r * 0.8, z - r); g.lineTo(x + r * 0.8, z - r); g.lineTo(x + r * 0.8, z); g.lineTo(x, z + r * 1.1); g.lineTo(x - r * 0.8, z); g.closePath(); } // shield
    g.stroke(); if (s.n > 1) label(g, `${s.n}`, x + r * 2.6, z - r * 1.4, '#ffe9c4', 12);
  }
}
// W: width of the map. A name near the edge is pushed inside, the name of a place outside the picture is left out.
function label(g, t, x, y, color, size, weight = 600, W = 0) {
  if (W && (x < 0 || x > W)) return; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; if (W) { const h = g.measureText(t).width / 2 + 5; x = Math.max(h, Math.min(W - h, x)); }
  g.lineWidth = 3; g.strokeStyle = DARK; g.fillStyle = color; g.strokeText(t, x, y); g.fillText(t, x, y);
}

// big: null for the minimap, otherwise { view, q (device pixels per CSS pixel), picked, spot (selected building or bridge), box, tip, pings, cursor }.
export function drawMap(canvas, w, camYaw, big = null) {
  if (groundFor !== w) { ground = renderGround(w); groundFor = w; }
  const q = big ? big.q : 1, g = canvas.getContext('2d'), W = canvas.width / q, H = canvas.height / q, m = w.map, P = projection(W, H, m, big ? big.view : undefined), { X, Z } = P;
  const u = big ? Math.min(W / 440, 1.35) * (1 + (big.view.k - 1) * 0.18) : 1, now = w.time, ms = performance.now(), pulse = Math.sin(ms / 120) > 0, off = (x, z) => x < -40 || z < -40 || x > W + 40 || z > H + 40;
  g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = '#0e0b0a'; g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = true; const area = [X(-m.halfX), Z(-m.halfZ), m.halfX * 2 * P.s, m.halfZ * 2 * P.s]; g.drawImage(ground, ...area); g.drawImage(renderFog(w), ...area);
  drawScenery(g, w, P, u, big, pulse);
  if (big) {
    for (const s of w.sites) if (s.type === 'outpost' && s.team === 0 && !s.disabled) { g.strokeStyle = 'rgba(255,110,85,.4)'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(s.x), Z(s.z), OUTPOST.control * P.s, 0, 7); g.stroke(); } // land controlled by our outposts
    drawOrders(g, w, P, u, big.picked);
  }
  for (const f of fights(w)) { // active combat
    const x = X(f.x), z = Z(f.z), r = (big ? 17 : 12) * u, k = (ms / 900) % 1; g.strokeStyle = '#ffb347'; g.globalAlpha = 1 - k; g.lineWidth = 2; g.beginPath(); g.arc(x, z, r * (0.7 + k), 0, 7); g.stroke(); g.globalAlpha = 1;
    if (big) { g.lineWidth = 2.5; g.beginPath(); for (const a of [1, -1]) { g.moveTo(x - a * 6 * u, z - r - 13 * u); g.lineTo(x + a * 6 * u, z - r - 1 * u); } g.stroke(); }
  }
  for (const e of w.entities) {
    if (e.kind !== 'structure' || w.sites.includes(e)) continue;
    g.globalAlpha = e.alive && !e.disabled ? 1 : 0.35; g.fillStyle = TEAM_COLOR[e.team];
    const s = (e.type === 'hq' ? 9 : e.type === 'factory' ? 6 : 4) * u;
    if (e.type === 'barrier') { g.strokeStyle = TEAM_COLOR[e.team]; g.lineWidth = 1.5; g.beginPath(); g.arc(X(e.x), Z(e.z), Math.max(3, e.radius * P.s), 0, 7); g.stroke(); g.globalAlpha = 1; continue; } // a dome, not a building
    if (e.flat) { g.strokeStyle = TEAM_COLOR[e.team]; g.lineWidth = 1.5; g.strokeRect(X(e.x) - s, Z(e.z) - s, s * 2, s * 2); } else g.fillRect(X(e.x) - s, Z(e.z) - s, s * 2, s * 2);
    if (big && big.view.k > 2.2 && e.type !== 'hq') label(g, e.name, X(e.x), Z(e.z) + s + 14, '#f3ece3', 12, 400);
    if (big && big.spot === e.id) { g.strokeStyle = '#ffe9c4'; g.lineWidth = 2; g.strokeRect(X(e.x) - s - 4, Z(e.z) - s - 4, s * 2 + 8, s * 2 + 8); }
    if (e.type === 'hq') { g.fillStyle = DARK; g.fillRect(X(e.x) - s / 2, Z(e.z) - s / 2, s, s); }
    if (now - e.lastHit < 3 && pulse) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(X(e.x) - s - 3, Z(e.z) - s - 3, s * 2 + 6, s * 2 + 6); }
    g.globalAlpha = 1;
    if (big && e.type === 'hq') label(g, e.team ? 'Düşman karargâhı' : 'Karargâhımız', X(e.x), Z(e.z) + (e.team ? -s - 8 : s + 17), '#f3ece3', 13, 600, W);
  }
  for (const s of w.sites) {
    const st = siteState(s), x = X(s.x), z = Z(s.z), r = (s.type === 'outpost' ? 10 : 8) * u;
    g.fillStyle = COLOR[st]; g.strokeStyle = DARK; g.lineWidth = 2; g.beginPath();
    if (s.type === 'outpost') g.rect(x - r * 0.8, z - r * 0.8, r * 1.6, r * 1.6); else { g.moveTo(x, z - r); g.lineTo(x + r, z); g.lineTo(x, z + r); g.lineTo(x - r, z); g.closePath(); }
    g.fill(); g.stroke();
    if (s.progress > 0) { g.strokeStyle = TEAM_COLOR[s.capTeam] || '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, z, r + 5, -Math.PI / 2, -Math.PI / 2 + s.progress * Math.PI * 2); g.stroke(); }
    if (s.team !== -1 && now - s.lastHit < 3 && pulse) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, z, r + 8, 0, 7); g.stroke(); }
    if (big) { // outposts are named above their icon, towers below, so neighbours never overlap
      const post = s.type === 'outpost'; label(g, s.siteName, x, post ? z - r - 9 : z + r + 17, '#f3ece3', 13, 600, W); if (!post) label(g, STRUCTURES[s.type].short, x, z + r + 31, '#d8cec3', 12, 400, W);
    }
    if (s.project || s.repair > 0) { g.fillStyle = '#8fd694'; g.beginPath(); g.arc(x + r, z - r, 3 * u, 0, 7); g.fill(); } // work in progress
  }
  for (const i of ghosts(w)) { // last known positions
    const x = X(i.x), z = Z(i.z), a = 1 - (now - i.t) / VISION.ghost; g.globalAlpha = 0.3 + a * 0.5; g.strokeStyle = TEAM_COLOR[1]; g.lineWidth = 1.5; g.setLineDash([2.5, 2]); unitIcon(g, i, x, z, 4.4 * u); g.stroke(); g.setLineDash([]);
    if (big) label(g, '?', x + 9 * u, z - 5 * u, '#a9d3ff', 12); g.globalAlpha = 1;
  }
  for (const e of w.entities) {
    if (e.kind === 'structure' || e === w.mech || !e.alive || !seenBy(w, 0, e)) continue;
    const x = X(e.x), z = Z(e.z), mark = e.team === 1 && spottedBy(w, 0, e); if (off(x, z)) continue;
    if (big && e.team === 1 && Math.hypot(e.vx, e.vz) > 2) { const k = 3.5 * P.s, tx = x + e.vx * k, tz = z + e.vz * k; g.strokeStyle = 'rgba(120,190,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, z); g.lineTo(tx, tz); g.stroke(); } // where it is heading
    if (big && big.picked.has(e.id)) { g.strokeStyle = '#ffe9c4'; g.lineWidth = 2; g.beginPath(); g.arc(x, z, (e.type === 'dreadnought' ? 12 : 8.5) * u, 0, 7); g.stroke(); }
    g.fillStyle = TEAM_COLOR[e.team]; g.strokeStyle = mark && pulse ? '#ffe27a' : DARK; g.lineWidth = 1.2; unitIcon(g, e, x, z, 4 * u); g.fill(); g.stroke();
    if (e.type === 'dreadnought' || e.kind === 'mech') { g.lineWidth = 2; g.strokeStyle = TEAM_COLOR[e.team]; g.beginPath(); g.arc(x, z, (e.kind === 'mech' ? 12 : 10) * u, 0, 7); g.stroke(); }
    if (mark) { g.strokeStyle = '#ffe27a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, z, (e.type === 'dreadnought' ? 13 : 7.5) * u, 0, 7); g.stroke(); }
    if (big && e.hp < e.maxHp * 0.98) { const b = 8 * u; g.fillStyle = 'rgba(20,14,10,.8)'; g.fillRect(x - b - 1, z + 6.5 * u, b * 2 + 2, 4); g.fillStyle = e.team ? TEAM_COLOR[1] : '#8fd694'; g.fillRect(x - b, z + 6.5 * u + 1, (b * 2 * e.hp) / e.maxHp, 2); }
  }
  const p = w.mech;
  if (p.alive) { g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(Math.PI - camYaw); g.fillStyle = '#fff'; g.strokeStyle = DARK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10 * u); g.lineTo(7 * u, 7 * u); g.lineTo(0, 3 * u); g.lineTo(-7 * u, 7 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (!big) return;
  for (const o of big.pings) { const k = 1 - o.t; g.globalAlpha = o.t; g.strokeStyle = o.bad ? '#ff9c8c' : '#ffe9c4'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(o.x), Z(o.z), 6 + k * 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
  if (big.box) { const b = big.box; g.strokeStyle = '#ffe9c4'; g.fillStyle = 'rgba(255,233,196,.12)'; g.lineWidth = 1.5; g.beginPath(); g.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); g.fill(); g.stroke(); }
  if (big.cursor) { const { x, y } = big.cursor; g.strokeStyle = '#ffe9c4'; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 5, y + b * 5); g.lineTo(x + a * 15, y + b * 15); } g.stroke(); }
  if (big.tip) drawTip(g, big.tip, W, H);
}

// Lines of text beside the pointer: what is there and what an order would do.
function drawTip(g, { x, y, lines }, W, H) {
  g.font = `600 13px ${FONT}`; const w = Math.max(...lines.map((l) => g.measureText(l.text).width)) + 18, h = lines.length * 18 + 10, tx = x + 18 + w > W ? x - w - 12 : x + 18, ty = Math.max(4, Math.min(H - h - 4, y + 8));
  g.fillStyle = 'rgba(20,17,16,.93)'; g.strokeStyle = 'rgba(255,236,214,.3)'; g.lineWidth = 1; g.beginPath(); g.roundRect(tx, ty, w, h, 3); g.fill(); g.stroke(); g.textAlign = 'left';
  lines.forEach((l, i) => { g.fillStyle = l.color || '#f3ece3'; g.fillText(l.text, tx + 9, ty + 19 + i * 18); });
}
