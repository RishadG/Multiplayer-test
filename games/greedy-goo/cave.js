// Greedy Goo's cave generator. Every device builds the same cave from the same seed.
// A cave is chambers joined by routes of three widths. The wide routes reach every chamber and never close, so there is always a way home.
export function seededRandom(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }      // the kit's, copied so tests can run without a browser

export const WIDE = 0, TUNNEL = 1, CRACK = 2, SHUT = 3;
export const RADIUS = [1.7, 0.765, 0.45, -0.6];                      // half the width of each route, in metres. SHUT is solid rock
export const KINDS = [                                            // each kind of cave feels different
  { name: 'Wormwood', cols: 6, rows: 4, tunnel: 0.5, crack: 0.3, extra: 0.06 },
  { name: 'The Sieve', cols: 6, rows: 4, tunnel: 0.24, crack: 0.62, extra: 0.03 },
  { name: 'Long Drop', cols: 4, rows: 6, tunnel: 0.46, crack: 0.32, extra: 0.05 },
  { name: 'Broadback', cols: 7, rows: 4, tunnel: 0.42, crack: 0.28, extra: 0.14 },
];
const PX = 11.5, PZ = 9.2, q = v => Math.round(v * 64) / 64;      // rounding keeps every phone's cave identical

export function makeCave(seed, players = 2, kind = null) {
  const pick = seededRandom(seed ^ 0x5bd1e995), K = KINDS[kind ?? Math.floor(pick() * KINDS.length)]; let best = null;
  for (let i = 0; i < 150; i++) { if (i > 40 && best) break; const c = attempt(seededRandom(Math.imul(seed + 1, 7919) + i * 104729), K, players); if (!c) continue; if (!best || c.score > best.score) best = c; if (best.score >= 1) break; }
  return best && finish(best, seed);
}

function attempt(rnd, K, players) {
  const cols = K.cols + (players > 4 && K.cols < 7 ? 1 : 0), rows = K.rows, nodes = [], at = new Map(), key = (c, r) => c + ',' + r;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r > 0 && rnd() < 0.09) continue;
    const n = { i: nodes.length, c, row: r, x: q(6.5 + (c + (r % 2 ? 0.5 : 0)) * PX + (rnd() - 0.5) * 3.4), z: q(-7.5 - r * PZ + (rnd() - 0.5) * 2.6), r: q(2.3 + rnd() * 1.1), lobes: [] };
    for (let k = 0; k < 2; k++) { const side = k ? 1 : -1; n.lobes.push([q(n.x + side * (0.9 + rnd() * 1.5)), q(n.z + (rnd() - 0.55) * 1.5), q(n.r * (0.6 + rnd() * 0.25))]); }
    nodes.push(n); at.set(key(c, r), n);
  }
  // neighbours on a honeycomb, so routes never have to cross
  const pairs = []; for (const n of nodes) for (const [dc, dr] of n.row % 2 ? [[1, 0], [0, 1], [1, 1]] : [[1, 0], [-1, 1], [0, 1]]) { const m = at.get(key(n.c + dc, n.row + dr)); if (m) pairs.push({ a: n.i, b: m.i, w: rnd() }); }
  const start = Math.floor(rnd() * cols), entry = at.get(key(start, 0)), inTree = new Set([entry.i]), tree = [], depth = nodes.map(() => 0);
  while (inTree.size < nodes.length) {                            // the wide routes: a winding tree from the entrance to every chamber
    let pickd = null, low = 9; for (const p of pairs) { const A = inTree.has(p.a), B = inTree.has(p.b); if (A === B) continue; const from = A ? p.a : p.b, flat = nodes[p.a].row === nodes[p.b].row, w = p.w - depth[from] * 0.085 + (flat ? -0.12 : 0.1); if (w < low) { low = w; pickd = p; } }
    if (!pickd) return null; const n = inTree.has(pickd.a) ? pickd.b : pickd.a, o = n === pickd.a ? pickd.b : pickd.a; depth[n] = depth[o] + 1; inTree.add(n); tree.push(pickd);
  }
  const edges = [], add = (a, b, k, safe) => { const e = lay(nodes, edges, a, b, k, rnd); if (e) { e.i = edges.length; e.safe = safe; e.base = k; e.k = k; edges.push(e); } return e; };
  for (const p of tree) if (!add(p.a, p.b, WIDE, true)) return null;
  const rest = pairs.filter(p => !tree.includes(p)).sort((a, b) => a.w - b.w);
  for (const p of rest) { const t = rnd(); add(p.a, p.b, t < K.extra ? WIDE : t < K.extra + K.tunnel ? TUNNEL : t < K.extra + K.tunnel + K.crack ? CRACK : rnd() < 0.5 ? TUNNEL : CRACK, false); }
  // ways out to the surface: one wide, one tunnel and one crack, spread along the top
  const top = nodes.filter(n => n.row === 0 && n !== entry).sort((a, b) => Math.abs(b.x - entry.x) - Math.abs(a.x - entry.x)), exits = [];
  const mouth = (n, k, safe) => { const x = q(n.x + (rnd() - 0.5) * 2), e = { a: n.i, b: -1, pts: [], k, base: k, safe, exit: true, i: edges.length, bow: 0 }; for (let s = 0; s <= 12; s++) { const u = s / 12; e.pts.push([q(n.x + (x - n.x) * u + Math.sin(u * 6.28) * 0.35), q(n.z + (2.5 - n.z) * u)]); } measure(e); edges.push(e); exits.push({ x: e.pts[12][0], node: n.i, edge: e.i, k }); };
  mouth(entry, WIDE, true); if (top[0]) mouth(top[0], TUNNEL, false); const mid = top.slice(1).sort((a, b) => Math.min(Math.abs(b.x - entry.x), Math.abs(b.x - top[0].x)) - Math.min(Math.abs(a.x - entry.x), Math.abs(a.x - top[0].x)))[0]; if (mid) mouth(mid, players > 3 ? TUNNEL : CRACK, false);
  const cave = { nodes, edges, exits, entry: entry.i, kind: K, cols, rows, w: q(6.5 * 2 + (cols - 0.5) * PX), h: q(7.5 + rows * PZ + 1) };
  { const dg = nodes.map(() => 0); for (const e of edges) { dg[e.a]++; if (e.b >= 0) dg[e.b]++; } if (Math.min(...dg) < 2) return null; }
  // is this a good cave? Small slimes must save a lot of time over huge ones, and no chamber may be a dead end
  const D = [WIDE, TUNNEL, CRACK].map(k => homeDist(cave, RADIUS[k])), deep = nodes.filter(n => n.row >= rows - 2), deg = nodes.map(() => 0); for (const e of edges) { deg[e.a]++; if (e.b >= 0) deg[e.b]++; }
  const mean = d => deep.reduce((s, n) => s + d[n.i], 0) / deep.length, far = Math.max(...deep.map(n => D[0][n.i])), W = mean(D[0]), T = mean(D[1]), C = mean(D[2]);
  const ok = [Math.min(...deg) >= 3 ? 1 : Math.min(...deg) === 2 ? 0.6 : 0, W >= 62 && W <= 105 ? 1 : 0.4, far <= 140 ? 1 : 0.3, T <= W * 0.86 ? 1 : 0.5, C <= T * 0.93 ? 1 : 0.6];
  cave.score = ok.reduce((a, b) => a * b, 1); cave.stats = { W, T, C, far, deg: Math.min(...deg) }; return cave;
}

function measure(e) { e.at = [0]; for (let i = 1; i < e.pts.length; i++) e.at.push(e.at[i - 1] + Math.hypot(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][1] - e.pts[i - 1][1])); e.len = e.at[e.at.length - 1]; e.mid = e.len / 2; }

// Finds a curve for a route that keeps solid rock between it and everything it doesn't belong to.
function lay(nodes, edges, a, b, k, rnd) {
  const A = nodes[a], B = nodes[b], dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len, r = RADIUS[k], first = (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 1.3), wig = (rnd() - 0.5) * (k === CRACK ? 1.6 : 0.7);
  for (const bow of [first, -first, first * 0.45, -first * 0.45, 0]) {
    const e = { a, b, pts: [], bow }, N = Math.max(8, Math.round(len / 0.9)); for (let i = 0; i <= N; i++) { const u = i / N, off = Math.sin(u * Math.PI) * bow + Math.sin(u * Math.PI * 3) * wig * (bow ? 1 : 0.4); e.pts.push([q(A.x + dx * u + nx * off), q(A.z + dz * u + nz * off)]); }
    let ok = true;
    for (const [x, z] of e.pts) {
      if (Math.hypot(x - A.x, z - A.z) < A.r + 1.3 || Math.hypot(x - B.x, z - B.z) < B.r + 1.3) continue;
      for (const n of nodes) if (n.i !== a && n.i !== b) { if (Math.hypot(x - n.x, z - n.z) < n.r + r + 0.7 || n.lobes.some(l => Math.hypot(x - l[0], z - l[1]) < l[2] + r + 0.7)) { ok = false; break; } }
      if (!ok) break;
      for (const o of edges) { const m = RADIUS[o.k] + r + 0.65; for (const p of o.pts) if (Math.abs(p[0] - x) < m && Math.hypot(p[0] - x, p[1] - z) < m) { const S = o.a === a || o.b === a ? A : o.a === b || o.b === b ? B : null; if (S && Math.hypot(p[0] - S.x, p[1] - S.z) < S.r + 1.3) continue; ok = false; break; } if (!ok) break; }
      if (!ok) break;
    }
    if (ok) { e.k = k; measure(e); return e; }
  }
  return null;
}

function finish(cave, seed) { cave.seed = seed; cave.version = 0; rebuild(cave); return cave; }

// ---------- how much room there is at a point: positive inside the cave, negative in rock ----------
const CELL = 2;
export function rebuild(cave) {
  const grid = cave.grid = new Map(), put = f => { const m = Math.max(f.r1, f.r2) + 1.9; for (let gx = Math.floor((Math.min(f.x1, f.x2) - m) / CELL); gx <= Math.floor((Math.max(f.x1, f.x2) + m) / CELL); gx++) for (let gz = Math.floor((Math.min(f.z1, f.z2) - m) / CELL); gz <= Math.floor((Math.max(f.z1, f.z2) + m) / CELL); gz++) { const k = gx * 4096 + gz; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(f); } };
  for (const n of cave.nodes) { put({ x1: n.x, z1: n.z, x2: n.x, z2: n.z, r1: n.r, r2: n.r, node: n }); for (const l of n.lobes) { put({ x1: n.x, z1: n.z, x2: l[0], z2: l[1], r1: Math.min(n.r, l[2]), r2: l[2], node: n }); } }
  for (const e of cave.edges) { const rad = s => widthAt(e, s); for (let i = 1; i < e.pts.length; i++) { const r1 = rad(e.at[i - 1]), r2 = rad(e.at[i]); if (r1 <= 0 && r2 <= 0) continue; put({ x1: e.pts[i - 1][0], z1: e.pts[i - 1][1], x2: e.pts[i][0], z2: e.pts[i][1], r1, r2, edge: e, s: e.at[i - 1], l: e.at[i] - e.at[i - 1] }); } }
  cave.version++;
}
export const widthAt = (e, s) => e.k === e.base ? RADIUS[e.base] : Math.min(RADIUS[e.base], RADIUS[e.k] + Math.max(0, Math.abs(s - e.mid) - 0.9));
const hit = { room: 0, f: null, u: 0 };
export function look(cave, x, z) {
  const l = cave.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); let best = -1.9, bf = null, bu = 0;
  if (l) for (let i = 0; i < l.length; i++) { const f = l[i], dx = f.x2 - f.x1, dz = f.z2 - f.z1, L2 = dx * dx + dz * dz; let u = L2 ? ((x - f.x1) * dx + (z - f.z1) * dz) / L2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = x - f.x1 - dx * u, ez = z - f.z1 - dz * u, o = f.r1 + (f.r2 - f.r1) * u - Math.sqrt(ex * ex + ez * ez); if (o > best) { best = o; bf = f; bu = u; } }
  hit.room = best; hit.f = bf; hit.u = bu; return hit;
}
export const room = (cave, x, z) => look(cave, x, z).room;

// ---------- finding the way ----------
// Metres to the surface from every chamber, for a slime that needs this much room.
export function homeDist(cave, need) { return spread(cave, need, cave.exits.filter(x => fits(cave.edges[x.edge], need)).map(x => [x.node, cave.edges[x.edge].len])); }
export const capOf = e => RADIUS[e.k], fits = (e, need) => capOf(e) >= need - 1e-6;
export function spread(cave, need, from) {
  const d = cave.nodes.map(() => Infinity), open = []; for (const [n, v] of from) if (v < d[n]) { d[n] = v; open.push(n); }
  while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (d[open[i]] < d[open[k]]) k = i; const n = open.splice(k, 1)[0]; for (const e of cave.edges) { if (e.b < 0 || (e.a !== n && e.b !== n) || !fits(e, need)) continue; const m = e.a === n ? e.b : e.a, v = d[n] + e.len; if (v < d[m] - 1e-9) { d[m] = v; if (!open.includes(m)) open.push(m); } } }
  return d;
}
// Where someone is: in a chamber, or some way along a route.
export function locate(cave, x, z) { const h = look(cave, x, z); if (!h.f) { let n = cave.nodes[0], b = 1e9; for (const m of cave.nodes) { const d = Math.hypot(m.x - x, m.z - z); if (d < b) { b = d; n = m; } } return { node: n }; } for (const n of cave.nodes) if (Math.hypot(n.x - x, n.z - z) < n.r * 0.95 || n.lobes.some(l => Math.hypot(l[0] - x, l[1] - z) < l[2] * 0.85)) return { node: n }; return h.f.node ? { node: h.f.node } : { edge: h.f.edge, s: h.f.s + h.f.l * h.u }; }
// The next stretch of the way to wherever `d` leads (0 = arrived). Returns { dist, path: [[x, z]…] } or null when nothing fits.
export function way(cave, x, z, need, d, exits = true, ahead = 14) {
  const at = locate(cave, x, z), opts = [], path = [[x, z]]; let left = ahead;
  const run = (e, s, toB) => {                                    // along a route, stopping just inside the chamber at its end
    const p = e.pts, end = toB ? e.b : e.a, trim = end < 0 ? 0 : Math.max(0, Math.min(cave.nodes[end].r * 0.6, cave.nodes[end].r - need - 0.05)); for (let i = toB ? 0 : p.length - 1; toB ? i < p.length : i >= 0; i += toB ? 1 : -1) { if ((toB ? e.at[i] <= s + 0.35 : e.at[i] >= s - 0.35) || (toB ? e.len - e.at[i] : e.at[i]) < trim) continue; const l = path[path.length - 1]; left -= Math.hypot(p[i][0] - l[0], p[i][1] - l[1]); path.push(p[i]); if (left < 0) return; }
  };
  if (at.edge) { const e = at.edge, blocked = !fits(e, need), nearA = at.s < e.mid; const da = d[e.a] + at.s, db = e.b < 0 ? (exits ? e.len - at.s : Infinity) : d[e.b] + e.len - at.s; if (!blocked || nearA) opts.push([da, e, at.s, false, e.a]); if (!blocked || !nearA) opts.push([db, e, at.s, true, e.b]); }
  else opts.push([d[at.node.i], null, 0, false, at.node.i]);
  opts.sort((a, b) => a[0] - b[0]); const o = opts[0]; if (!(o[0] < Infinity)) return null;
  let cut = 0, first = !o[1], n = o[4];
  const next = n => { if (exits) { const q2 = cave.exits.find(q2 => q2.node === n && fits(cave.edges[q2.edge], need) && Math.abs(cave.edges[q2.edge].len - d[n]) < 1e-6); if (q2) return cave.edges[q2.edge]; } return cave.edges.find(e => e.b >= 0 && (e.a === n || e.b === n) && fits(e, need) && Math.abs(d[e.a === n ? e.b : e.a] + e.len - d[n]) < 1e-6); };
  const near = (e, fwd) => {                                      // cuts across a chamber to the furthest point of the route it can see, instead of visiting the middle
    const [lx, lz] = path[path.length - 1], lim = Math.min(e.len * 0.45, 4.6); let bs = 0, bd = first ? Math.hypot(cave.nodes[n].x - lx, cave.nodes[n].z - lz) : 0;
    for (let k = 0; k < e.pts.length; k++) { const i = fwd ? k : e.pts.length - 1 - k, s = fwd ? e.at[i] : e.len - e.at[i]; if (s > lim) break; if (clear(cave, lx, lz, e.pts[i][0], e.pts[i][1], need)) { bs = s; if (first) bd = Math.hypot(e.pts[i][0] - lx, e.pts[i][1] - lz); } }
    if (first) cut = bs - bd; first = false; return fwd ? bs - 0.4 : e.len - bs + 0.4;
  };
  if (o[1]) { const e = n >= 0 && (o[3] ? o[1].len - o[2] : o[2]) < cave.nodes[n].r + 2.2 && next(n); let skip = false; if (e && e !== o[1]) { const s = near(e, e.a === n); skip = Math.abs(s - (e.a === n ? 0 : e.len)) > 0.5; path.length = 1; } first = skip; cut = 0; if (!skip) run(o[1], o[2], o[3]); }      // where two routes share a mouth, step straight across
  while (n >= 0 && left > 0) {
    if (d[n] <= 0) { path.push([cave.nodes[n].x, cave.nodes[n].z]); break; }
    const e = next(n); if (!e) break; const fwd = e.a === n; run(e, near(e, fwd), fwd); n = fwd ? e.b : e.a;
  }
  return { dist: Math.max(0.5, o[0] - cut), path };
}
// Can something this big go straight from one point to another?
export function clear(cave, x, z, a, b, need) { const L = Math.hypot(a - x, b - z), k = Math.max(1, Math.ceil(L / 0.12)); let was = room(cave, x, z); for (let i = 1; i <= k; i++) { const r = room(cave, x + (a - x) * i / k, z + (b - z) * i / k); if (r < need + 0.015 && r < was - 1e-4) return false; was = r; } return true; }
