// Height field, water, bridge decks and navigation grid. No rendering code here.
import { WATER, PROPS, HAZARD } from '../config.js';

export const CELL = 4;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function hash(ix, iz) { const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(0, 1, x - ix), fz = smooth(0, 1, z - iz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
}
// Everything off the centre line exists twice, once for each half.
export const mirror = (list = []) => list.flatMap((o) => (o.z ? [o, { ...o, z: -o.z }] : [o]));

const mirrorPaths = (list = []) => list.flatMap((r) => (r.path.some(([, z]) => z > 0) && r.path.some(([, z]) => z < 0) ? [r] : [r, { ...r, path: r.path.map(([x, z]) => [x, -z]) }])); // a path that crosses the middle is its own mirror image
// Distance to a building outline, 0 inside.
export const blockGap = (b, x, z) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(z - b.z) - b.d / 2));
const ICE_LEVEL = -0.5;

export class Terrain {
  constructor(map) {
    this.map = map;
    this.rocks = mirror(map.rocks);
    this.pads = mirror(map.pads);
    this.roads = map.roads.flatMap((r) => [r, r.map(([x, z]) => [x, -z])]);
    this.rivers = (map.rivers || []).flatMap((r) => [{ ...r }, { ...r, path: r.path.map(([x, z, w]) => [x, -z, w]), fords: r.fords.map((f) => ({ ...f, z: -f.z })) }]);
    for (const r of this.rivers) {
      const xs = r.path.map((p) => p[0]), zs = r.path.map((p) => p[1]), pad = Math.max(...r.path.map((p) => p[2])) + 6;
      r.box = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...zs) - pad, Math.max(...zs) + pad];
    }
    this.lava = this.rivers.some((r) => r.lava);
    this.ice = mirror(map.ice); this.blocks = mirror(map.blocks);
    this.ridges = mirrorPaths(map.ridges).map((r) => ({ ...r, len: r.path.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - r.path[i][0], p[1] - r.path[i][1]), 0) }));
    // Bridge decks. A deck counts as ground only while its bridge stands.
    this.decks = (map.bridges || []).flatMap((b) => [{ ...b, up: true }, { ...b, name: b.mirror, z: -b.z, up: true }]);
    this.deckFrom = Math.min(1e9, ...this.decks.map((d) => Math.abs(d.z) - d.hl)); this.deckTo = Math.max(-1, ...this.decks.map((d) => Math.abs(d.z) + d.hl));
    this.nx = (map.halfX * 2) / CELL + 1;
    this.nz = (map.halfZ * 2) / CELL + 1;
    this.h = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      this.h[j * this.nx + i] = this.generate(i * CELL - map.halfX, j * CELL - map.halfZ);
    }
  }

  generate(x, z) {
    const m = this.map;
    // Adding the mirrored sample keeps the noise symmetric for both factions.
    const n = (s) => (noise(x * s + 50, z * s + 50) + noise(x * s + 50, -z * s + 50)) / 2 - 0.5;
    let h = m.noise * (n(0.022) * 2 + n(0.07) * 0.6);
    if (m.edge && m.edge.sea) h = Math.max(h, m.edge.level + 0.6); // no hollow lies below the sea
    for (const r of this.rocks) {
      const d = Math.hypot((x - r.x) / r.rx, (z - r.z) / r.rz) + n(0.11) * 0.16;
      if (d < 1) h += r.h * (1 - smooth(0.62, 1, d)) * (0.9 + n(0.09) * 0.5);
    }
    for (const p of this.pads) h *= smooth(p.r, p.r + 14, Math.hypot(x - p.x, z - p.z));
    for (const q of this.ice) { const d = Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz); if (d < 1.4) h = h * smooth(0.95, 1.4, d) + ICE_LEVEL * (1 - smooth(0.98, 1.2, d)); }
    for (const b of this.blocks) { const d = blockGap(b, x, z); if (d < 14) h *= smooth(2, 14, d); }
    for (const r of this.rivers) { // level banks, then the bed. Fords stay shallow.
      const d = this.shore(r, x, z); if (d > 14) continue;
      let depth = r.depth; for (const f of r.fords) depth = f.depth + (depth - f.depth) * smooth(f.r, f.r + 6, Math.hypot(x - f.x, z - f.z));
      h = h * smooth(3, 14, d) - depth * (1 - smooth(-2, 5, d));
    }
    const edge = Math.max(Math.abs(x) - m.playX, Math.abs(z) - m.playZ);
    if (edge > 0) h = m.edge && m.edge.sea ? h + (-9 - h) * smooth(0, 30, edge) : h + smooth(0, 26, edge) * ((m.edge ? m.edge.h : 30) + n(0.05) * (m.edge ? m.edge.noise : 34));
    for (const r of this.ridges) h = Math.max(h, this.ridgeTop(r, x, z));
    for (const b of this.blocks) if (Math.abs(x - b.x) < b.w / 2 - 0.5 && Math.abs(z - b.z) < b.d / 2 - 0.5) h = b.h; // walls fall off inside the outline, hidden by the model of the building
    return h;
  }

  // Embankments and elevated roads: flat on top, steep on the sides, with a ramp at both ends.
  ridgeTop(r, x, z) { const { gap, h } = this.along(r, x, z); return gap < r.w ? h : -1e9; }
  // The steep side of an elevated road, where nobody drives up or down.
  ridgeSide(x, z) { return this.ridges.some((r) => { const { gap, h } = this.along(r, x, z); return h > 1.2 && gap > r.w - 2 && gap < r.w + 5; }); }
  along(r, x, z) { // distance to the middle of the road and its height there
    let best = 1e9, at = 0, run = 0;
    for (let i = 0; i < r.path.length - 1; i++) {
      const [ax, az] = r.path[i], [bx, bz] = r.path[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; at = run + t * l; } run += l;
    }
    return { gap: best, h: r.h * smooth(0, r.ramp, Math.min(at, r.len - at)) };
  }
  // The bare ground, without bridges.
  land(x, z) {
    const m = this.map;
    const gx = Math.min(this.nx - 1.001, Math.max(0, (x + m.halfX) / CELL));
    const gz = Math.min(this.nz - 1.001, Math.max(0, (z + m.halfZ) / CELL));
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * this.nx + i, h = this.h;
    const a = h[k], d = h[k + 1], b = h[k + this.nx], c = h[k + this.nx + 1];
    // Same triangle split as the rendered mesh, so nothing floats or sinks.
    // The split is flipped in the northern half to keep both sides identical.
    if (j < (this.nz - 1) / 2) return fx + 1 - fz < 1 ? b + (c - b) * fx + (a - b) * (1 - fz) : d + (a - d) * (1 - fx) + (c - d) * fz;
    return fx + fz < 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }
  deckAt(x, z) {
    const a = Math.abs(z); if (a < this.deckFrom || a > this.deckTo) return null;
    for (const d of this.decks) if (d.up && Math.abs(x - d.x) < d.hw && Math.abs(z - d.z) < d.hl) return d;
    return null;
  }
  // Beside a standing bridge. Nobody drives over the railing.
  railAt(x, z) {
    const a = Math.abs(z); if (a < this.deckFrom || a > this.deckTo) return false;
    return this.decks.some((d) => d.up && Math.abs(x - d.x) >= d.hw && Math.abs(x - d.x) < d.hw + NCELL && Math.abs(z - d.z) < d.hl);
  }
  // What a vehicle stands on: the ground or the deck of a bridge.
  height(x, z) { const g = this.land(x, z), d = this.deckAt(x, z); return d ? Math.max(g, d.rise * (1 - ((z - d.z) / d.hl) ** 2)) : g; }

  // Distance to the edge of a river, negative over the water.
  shore(r, x, z) {
    let best = 1e9;
    for (let i = 0; i < r.path.length - 1; i++) {
      const [ax, az, aw] = r.path[i], [bx, bz, bw] = r.path[i + 1], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - aw - (bw - aw) * t; if (d < best) best = d;
    }
    return best;
  }
  riverAt(x, z) { for (const r of this.rivers) { const b = r.box; if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && this.shore(r, x, z) < 5) return r; } return null; }
  // Depth of the water at this place, 0 on dry land. A bridge above does not change it.
  depth(x, z) { const r = this.riverAt(x, z); return r ? Math.max(0, r.level - this.land(x, z)) : 0; }
  // Highest solid or liquid surface: what a shell hits and what a hovering mech floats on.
  surface(x, z) { const g = this.height(x, z), r = this.riverAt(x, z); return r && g < r.level ? r.level : g; }

  lavaAt(x, z) { const r = this.lava && this.riverAt(x, z); return !!r && !!r.lava && r.level - this.land(x, z) > 0.03; }
  iceAt(x, z) { return this.ice.some((q) => Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) < 1.02) && !this.deckAt(x, z); }
  // Building at this place, or null. pad: room to keep around it.
  blockAt(x, z, pad = 0) { return this.blocks.find((b) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) || null; }

  slope(x, z, e = 2.5) {
    return Math.hypot(this.land(x + e, z) - this.land(x - e, z), this.land(x, z + e) - this.land(x, z - e)) / (2 * e);
  }

  roadDist(x, z) {
    let best = 1e9;
    for (const r of this.roads) for (let i = 0; i < r.length - 1; i++) {
      const [ax, az] = r[i], dx = r[i + 1][0] - ax, dz = r[i + 1][1] - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) best = d;
    }
    return best;
  }

  // True when the straight line between two points clears the ground.
  los(ax, ay, az, bx, by, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (this.land(ax + (bx - ax) * t, az + (bz - az) * t) > ay + (by - ay) * t) return false;
    }
    return true;
  }
}

const NCELL = 5;
// blocked holds two flags: SOLID stops everybody, LOW (barricades) only light vehicles. mask: the flags that matter to whoever asks.
export const SOLID = 1, LOW = 2, ALL = 3;
export class NavGrid {
  // props: function that returns the scenery still standing.
  constructor(terrain, structures, props = () => []) {
    const m = terrain.map, vents = mirror(m.vents); this.terrain = terrain; this.props = props;
    this.hx = m.halfX; this.hz = m.halfZ;
    this.nx = (m.halfX * 2) / NCELL; this.nz = (m.halfZ * 2) / NCELL;
    const n = this.nx * this.nz;
    this.fixed = new Uint8Array(n); // 1: always closed (map edge, building). 2: closed unless a bridge leads across (cliff, deep water)
    this.base = new Float32Array(n);
    this.blocked = new Uint8Array(n);
    this.cost = new Float32Array(n);
    this.edge = new Uint8Array(n); // free cells that touch a wall
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.cx(i), z = this.cz(j), k = j * this.nx + i, wet = terrain.depth(x, z);
      const shut = Math.abs(x) > m.playX - 3 || Math.abs(z) > m.playZ - 3 || !!terrain.blockAt(x, z, 2.4) || terrain.ridgeSide(x, z) || structures.some((s) => !s.flat && Math.hypot(x - s.x, z - s.z) < s.radius + 3.6);
      this.fixed[k] = shut ? 1 : terrain.slope(x, z) > 0.72 || wet > WATER.deep || terrain.lavaAt(x, z) ? 2 : 0;
      this.base[k] = (terrain.roadDist(x, z) < m.roadWidth ? 0.65 : 1) + (wet > WATER.wet ? 1.2 : 0) + (terrain.iceAt(x, z) ? 0.2 : 0) + (vents.some((v) => Math.hypot(x - v.x, z - v.z) < HAZARD.vent.radius + 2) ? 2.5 : 0); // cracks that erupt are avoided where possible
    }
    this.refresh();
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.stamp = new Int32Array(n); this.closed = new Int32Array(n);
    this.run = 0;
  }
  // Works out again what is open: the whole map, or only around a place where something was destroyed or built.
  refresh(p = null, r = 0) {
    const { nx, nz, blocked, terrain } = this, solid = this.props().filter((q) => !PROPS[q.type].thin && (!p || Math.hypot(q.x - p.x, q.z - p.z) < r + 20));
    const cell = (v, h, max) => Math.min(max, Math.max(0, Math.floor((v + h) / NCELL)));
    const i0 = p ? cell(p.x - r, this.hx, nx - 1) : 0, i1 = p ? cell(p.x + r, this.hx, nx - 1) : nx - 1, j0 = p ? cell(p.z - r, this.hz, nz - 1) : 0, j1 = p ? cell(p.z + r, this.hz, nz - 1) : nz - 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = this.cx(i), z = this.cz(j), k = j * nx + i, f = this.fixed[k];
      let b = f === 1 || (f === 2 && !terrain.deckAt(x, z)) || terrain.railAt(x, z) ? SOLID : 0;
      for (const q of solid) if (Math.hypot(x - q.x, z - q.z) < q.radius + 3.6) b |= PROPS[q.type].low ? LOW : SOLID;
      blocked[k] = b;
    }
    // Keep vehicles from scraping along walls.
    for (let j = Math.max(1, j0 - 1); j <= Math.min(nz - 2, j1 + 1); j++) for (let i = Math.max(1, i0 - 1); i <= Math.min(nx - 2, i1 + 1); i++) {
      const k = j * nx + i, wall = !blocked[k] && (blocked[k - 1] || blocked[k + 1] || blocked[k - nx] || blocked[k + nx]);
      this.cost[k] = (terrain.deckAt(this.cx(i), this.cz(j)) ? 0.65 : this.base[k]) + (wall ? 1.6 : 0); this.edge[k] = wall ? 1 : 0;
    }
  }
  cx(i) { return (i + 0.5) * NCELL - this.hx; }
  cz(j) { return (j + 0.5) * NCELL - this.hz; }
  // A place exactly between two cells belongs to the outer one on both halves, on the centre line to the one on the side it is seen from.
  index(x, z, side = z) {
    const i = Math.min(this.nx - 1, Math.max(0, Math.floor((x + this.hx) / NCELL))), v = (z + this.hz) / NCELL;
    const j = Math.min(this.nz - 1, Math.max(0, (z || side) < 0 ? Math.ceil(v) - 1 : Math.floor(v)));
    return j * this.nx + i;
  }
  isBlocked(x, z, mask = ALL) { return (this.blocked[this.index(x, z)] & mask) !== 0; }
  // Of several equally close cells the one towards the cell to counts, or towards the middle: never simply the northern one.
  nearestFree(k, mask = ALL, to = -1) {
    if (!(this.blocked[k] & mask)) return k;
    const ci = k % this.nx, cj = (k / this.nx) | 0, ti = to < 0 ? ci : to % this.nx, tj = to < 0 ? (this.nz - 1) / 2 : (to / this.nx) | 0;
    for (let r = 1; r < 14; r++) {
      let best = -1, bd = 1e9;
      for (let j = Math.max(0, cj - r); j <= Math.min(this.nz - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(this.nx - 1, ci + r); i++) {
        const q = j * this.nx + i, d = (i - ci) ** 2 + (j - cj) ** 2 + ((i - ti) ** 2 + (j - tj) ** 2) * 1e-6;
        if (!(this.blocked[q] & mask) && d < bd) { bd = d; best = q; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  clear(ax, az, bx, bz, mask = ALL) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
    for (let i = 1; i <= n; i++) if (this.isBlocked(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, mask)) return false;
    return true;
  }
  // The point itself, or the closest drivable one when it lies inside a rock or a building.
  snap(x, z) {
    const k = this.index(x, z); if (!this.blocked[k]) return { x, z };
    const q = this.nearestFree(k); return q < 0 ? { x, z } : { x: this.cx(q % this.nx), z: this.cz((q / this.nx) | 0) };
  }
  // A* over the grid. Returns [[x,z],...] or null. wide: large vehicles keep one more cell away from walls.
  path(ax, az, bx, bz, wide = false, mask = ALL) {
    const a = this.index(ax, az, bz), b = this.index(bx, bz, az), s = this.nearestFree(a, mask, b), t = this.nearestFree(b, mask, a);
    if (s < 0 || t < 0) return null;
    const { nx, nz, g, from, stamp, closed, blocked, cost } = this, run = ++this.run;
    const ti = t % nx, tj = (t / nx) | 0;
    const heur = (k) => { const dx = Math.abs((k % nx) - ti), dz = Math.abs(((k / nx) | 0) - tj); return 0.65 * (dx + dz - 0.5858 * Math.min(dx, dz)); };
    const hk = [s], hf = [heur(s)];
    g[s] = 0; from[s] = -1; stamp[s] = run;
    while (hk.length) {
      const k = hk[0], lk = hk.pop(), lf = hf.pop();
      if (hk.length) { // sift down
        let p = 0; const len = hk.length;
        for (;;) {
          let c = 2 * p + 1; if (c >= len) break;
          if (c + 1 < len && hf[c + 1] < hf[c]) c++;
          if (hf[c] >= lf) break;
          hk[p] = hk[c]; hf[p] = hf[c]; p = c;
        }
        hk[p] = lk; hf[p] = lf;
      }
      if (closed[k] === run) continue;
      closed[k] = run;
      if (k === t) {
        const out = [];
        for (let q = t; q >= 0; q = from[q]) out.push([this.cx(q % nx), this.cz((q / nx) | 0)]);
        return out.reverse();
      }
      const i = k % nx, j = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        const q = nj * nx + ni;
        if ((blocked[q] & mask) || closed[q] === run) continue;
        if (di && dj && ((blocked[j * nx + ni] & mask) || (blocked[nj * nx + i] & mask))) continue;
        const ng = g[k] + (cost[q] + (wide && this.edge[q] ? 5 : 0)) * (di && dj ? 1.4142 : 1);
        if (stamp[q] === run && ng >= g[q]) continue;
        g[q] = ng; from[q] = k; stamp[q] = run;
        const f = ng + heur(q);
        let p = hk.length; hk.push(q); hf.push(f);
        while (p) { const u = (p - 1) >> 1; if (hf[u] <= f) break; hk[p] = hk[u]; hf[p] = hf[u]; p = u; }
        hk[p] = q; hf[p] = f;
      }
    }
    return null;
  }
}
