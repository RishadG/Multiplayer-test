// Greedy Goo's rules. No drawing and no browser code here, so tools/balance_greedy_goo.mjs can play thousands of rounds.
// z is height: 0 is the surface and the cave goes down from there.
import { makeCave, rebuild, look, room, locate, homeDist, way, RADIUS, WIDE, TUNNEL, CRACK, SHUT, seededRandom, KINDS, clear } from './cave.js';
export { makeCave, rebuild, look, room, locate, homeDist, way, RADIUS, WIDE, TUNNEL, CRACK, SHUT, KINDS, seededRandom, clear };

export const T = {                    // ---- everything worth tuning ----
  caves: 10, mult: [1, 1, 1, 1, 2, 2, 2, 3, 3, 3], map: 6, time: 70, score: 10,       // caves in a match, what loot is worth in each, seconds of map, play and scores
  full: 22,                           // most loot (by size) a slime can hold
  core: 0.24, grow: 0.078, growBig: 0.045,           // how much room a slime needs, and how much more for each piece of loot
  speed: 8, heavy: 0.085, cling: 2.3, climb: 0.78, tight: 0.85, wedged: 0.9,              // crawl speed, how loot slows it, going up, in a narrow gap, stuck fast
  gravity: 24, leap: 13.2, leapHeavy: 0.27, leapWait: 0.45,
  spit: 16, spitWait: 0.2, safe: 1.1,
  quiet: 26, warn: 3, first: 2.4, last: 1.0,                                   // seconds before cave-ins start, warning time, gap between them early and late
  rumbles: 3, rumbleWait: 4, lastOut: 5, noExit: 8,
};
export const LOBBY = 0, MAP = 1, PLAY = 2, CRASH = 3, SCORE = 4, WIN = 5;
export const GEMS = [{ name: 'Amber', size: 1, worth: 1, r: 0.2 }, { name: 'Ruby', size: 1, worth: 3, r: 0.24 }, { name: 'Moonstone', size: 3, worth: 12, r: 0.42 }];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sizeOf = p => (p.g0 || 0) + (p.g1 || 0) + (p.g2 || 0) * 3, worthOf = p => (p.g0 || 0) + (p.g1 || 0) * 3 + (p.g2 || 0) * 12;
export const coreOf = m => T.core + T.grow * Math.min(m, 7) + T.growBig * Math.max(0, m - 7), bodyOf = m => 0.42 + 0.085 * Math.min(m, 7) + 0.05 * Math.max(0, m - 7), speedOf = m => T.speed / (1 + T.heavy * m);
export const tier = m => { const c = coreOf(m); return c <= RADIUS[CRACK] ? CRACK : c <= RADIUS[TUNNEL] ? TUNNEL : WIDE; };      // the narrowest route this size fits

// ================= Moving. Every device moves its own slime =================
const G = { x: 0, z: 0, l: 0 }; function grad(cave, x, z) { const e = 0.07; G.x = (room(cave, x + e, z) - room(cave, x - e, z)) / (2 * e); G.z = (room(cave, x, z + e) - room(cave, x, z - e)) / (2 * e); G.l = Math.hypot(G.x, G.z); return G; }
function ease(cave, p, need) { for (let i = 0; i < 6; i++) { const o = room(cave, p.x, p.z); if (o >= need - 0.004) return true; const g = grad(cave, p.x, p.z); if (g.l < 0.15) return false; const d = Math.min(0.3, need - o + 0.004); p.x += g.x / g.l * d; p.z += g.z / g.l * d; } return room(cave, p.x, p.z) >= need - 0.03; }
export function moveSlime(p, input, dt, cave, others) {
  const m = sizeOf(p), need = coreOf(m), n = Math.max(1, Math.ceil(dt / 0.012)); let ix = input.x || 0, iz = input.z || 0; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  p.vx ||= 0; p.vz ||= 0; p.leapCd = Math.max(0, (p.leapCd || 0) - dt); p.leapT = Math.max(0, (p.leapT || 0) - dt); p.want = input.leap ? 0.14 : Math.max(0, (p.want || 0) - dt); p.leapt = false;
  if (Math.abs(ix) + Math.abs(iz) > 0.25) p.face = Math.atan2(iz, ix);
  for (let k = 0; k < n; k++) step1(p, ix, iz, dt / n, cave, need, m);
  p.dash = p.leapT > 0; if (others) shove(p, dt, cave, others); return p;
}
export function shove(p, dt, cave, others) {      // slimes push each other, so a big one plugs a tunnel
  const m = sizeOf(p), need = coreOf(m);
  for (const q of others) { if (q === p || q.out || q.gone) continue; const x = q.drawX ?? q.x, z = q.drawZ ?? q.z, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), mq = sizeOf(q), r = (bodyOf(m) + bodyOf(mq)) * 0.72; if (d >= r || d < 1e-4) continue; const w = (mq + 2) / (m + mq + 4), push = Math.min((r - d) * w, 9 * dt), ox = p.x, oz = p.z; p.x += dx / d * push; p.z += dz / d * push; if (!ease(cave, p, Math.min(need, room(cave, ox, oz)))) { p.x = ox; p.z = oz; } const into = p.vx * dx / d + p.vz * dz / d; if (into < 0 && mq + 3 > m * 0.7) { p.vx -= into * dx / d * w * 1.6; p.vz -= into * dz / d * w * 1.6; } }
}
function step1(p, ix, iz, dt, cave, need, m) {
  const o = room(cave, p.x, p.z), stick = Math.hypot(ix, iz), top = speedOf(m);
  if (o < need - 0.05) {                                                      // it grew, or the roof came down, while it was in a narrow place
    if (!ease(cave, p, need)) { const at = room(cave, p.x, p.z); if (!p.stuck) { p.stuck = true; p.lane = at; } p.lane = Math.max(p.lane, at); const v = Math.min(1, T.wedged / top) * top; p.vx = ix * v; p.vz = iz * v; const x = p.x + p.vx * dt, z = p.z + p.vz * dt, r = room(cave, x, z); if (r >= Math.min(at, p.lane * 0.92) - 0.002) { p.x = x; p.z = z; } else for (const [a, b] of [[x, p.z], [p.x, z]]) if (room(cave, a, b) >= Math.min(at, p.lane * 0.92) - 0.002) { p.x = a; p.z = b; break; } p.touch = true; p.tube = true; return; }
  }
  p.stuck = false; const g = grad(cave, p.x, p.z), gl = g.l || 1, nx = g.x / gl, nz = g.z / gl, touch = o < need + 0.17 && p.leapT <= 0, tube = touch && g.l < 0.62; p.touch = touch; p.tube = tube || (touch && o < need + 0.05 && need > 0.5 && g.l < 0.8);
  if (touch) p.airLeap = true;
  if (p.want > 0 && p.leapCd <= 0 && (touch || p.airLeap)) {
    let dx = ix, dz = iz; if (stick < 0.25) { dx = touch && !tube ? nx : 0; dz = touch && !tube ? nz + 0.5 : 1; } else if (touch && !tube && dx * nx + dz * nz < 0.35 * stick) { dx += nx * 0.55; dz += nz * 0.55; } const l = Math.hypot(dx, dz) || 1, v = T.leap - T.leapHeavy * m;
    p.vx = dx / l * v; p.vz = dz / l * v; if (!touch) p.airLeap = false; p.leapT = 0.24; p.leapCd = T.leapWait + 0.02 * m; p.want = 0; p.leapt = true;
  }
  if (p.leapT > 0) p.vz -= T.gravity * 0.35 * dt;
  else if (stick > 0.2 && o < need + T.cling) {                               // clinging: it goes where the stick points
    const sq = o < need + 0.08 && tube ? T.tight : 1, e = 1 - Math.exp(-dt * 13); let vx = ix * top * sq, vz = iz * top * sq * (iz > 0 ? T.climb : 1);
    if (touch && !tube) { const into = vx * nx + vz * nz; if (into < 0) { const keep = Math.hypot(vx, vz); vx -= into * nx; vz -= into * nz; const l = Math.hypot(vx, vz); if (l > keep * 0.25) { const f = Math.min(keep, l * 1.5) / l; vx *= f; vz *= f; } } }      // slides along a wall instead of stopping
    p.vx += (vx - p.vx) * e; p.vz += (vz - p.vz) * e; p.airLeap = true;
  } else if (touch) {
    const tx = -nz, tz = nx, e = 1 - Math.exp(-dt * 15);
    if (tube || nz > 0.45) { p.vx *= 1 - e; p.vz = p.vz * (1 - e) - (tube ? 0 : 0.4); }                                                  // rests on a floor, or plugs a tunnel
    else { const slide = -Math.min(2.6, 1.1 + m * 0.11) * tz; p.vx += (tx * slide - nx - p.vx) * e * 0.4; p.vz += (tz * slide - nz - p.vz) * e * 0.4; if (nz < -0.75) p.vz -= T.gravity * 0.4 * dt; }      // slips down walls
  } else { p.vz -= T.gravity * dt; p.vx += (ix * top * 1.05 - p.vx) * (1 - Math.exp(-dt * (stick > 0.2 ? 5 : 1.2))); if (p.vz < -17) p.vz = -17; }
  const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; const r = room(cave, p.x, p.z); if (r >= need) return;
  if (ease(cave, p, need) && Math.hypot(p.x - ox, p.z - oz) < 0.35) { const h = grad(cave, p.x, p.z), l = h.l || 1, into = (p.vx * h.x + p.vz * h.z) / l; if (into < 0) { p.vx -= into * h.x / l; p.vz -= into * h.z / l; } return; }
  p.x = ox; p.z = oz; p.vx *= 0.4; p.vz *= 0.4;                               // the gap is too small
}
export const report = p => [p.x, p.z, p.vx || 0, p.vz || 0, (p.face || 0), (p.dash ? 1 : 0) | (p.touch ? 2 : 0) | (p.tube ? 4 : 0) | (p.stuck ? 8 : 0), p.warp || 0];
export function readReport(p, a) { if (!Array.isArray(a) || a.length < 7 || !a.every(Number.isFinite) || a[6] !== (p.warp || 0)) return;      // a report from before the host moved them is out of date
  p.x = clamp(a[0], -5, 110); p.z = clamp(a[1], -80, 6); p.vx = clamp(a[2], -30, 30); p.vz = clamp(a[3], -30, 30); p.face = a[4]; p.dash = !!(a[5] & 1); p.touch = !!(a[5] & 2); p.tube = !!(a[5] & 4); p.stuck = !!(a[5] & 8); }

// ================= The match (host only) =================
let ids = 1; const id = () => (ids = ids % 65000 + 1);
export const newState = () => ({ phase: LOBBY, cave: 0, caves: T.caves, seed: 0, size: 2, left: 0, gems: [], falls: [], cuts: [], practice: 0, places: 0, next: 0, waited: 0 });
export const newSlime = p => Object.assign(p, { g0: 0, g1: 0, g2: 0, out: true, buried: false, score: 0, won: 0, place: 0, rumbles: 0, warp: 0, vx: 0, vz: 0, safe: 0, spitCd: 0, best: 0 });
let cur = null;
export function caveOf(s) {                      // the cave as it is now, with its cave-ins. Works on every device
  if (!s.seed) return null; const k = s.seed + ':' + s.size + ':' + (s.practice ? 1 : 0); if (!cur || cur.key !== k || s.cuts.length < cur.n) cur = { key: k, cave: s.practice ? trainingCave() : makeCave(s.seed, s.size), n: 0 };
  if (s.cuts.length !== cur.n) { let ch = false; for (const q of s.cuts) { const e = cur.cave.edges[q.e]; if (e && e.k < q.k) { e.k = q.k; ch = true; } } cur.n = s.cuts.length; if (ch) rebuild(cur.cave); }
  return cur.cave;
}
export function startMatch(s, players, seed) { s.cave = 0; for (const p of players.values()) { p.score = 0; p.best = 0; } newCave(s, players, seed); }
export function newCave(s, players, seed) {
  s.seed = seed & 65535 || 1; s.size = clamp(players.size, 2, 6); s.cuts = []; s.falls = []; s.gems = []; s.phase = MAP; s.left = T.map; s.places = 0; s.next = T.quiet; cur = null;
  const c = caveOf(s), rnd = seededRandom(s.seed * 31 + 7); hoard(s, c, rnd, players.size); let i = 0; for (const p of players.values()) enter(p, c, i++);
}
export function enter(p, c, i) { const x = c.exits[0], n = c.nodes[c.entry], e = c.edges[x.edge], at = e.pts[Math.max(2, 9 - i)]; Object.assign(p, { g0: 0, g1: 0, g2: 0, out: false, buried: false, won: 0, place: 0, rumbles: 0, safe: 0, vx: 0, vz: 0, x: at[0], z: at[1], warp: ((p.warp || 0) + 1) & 255 }); return n; }
export const spot = (c, n, rnd) => { for (let i = 0; i < 30; i++) { const o = i % 3 ? n.lobes[i % 2] : [n.x, n.z, n.r], a = -Math.PI * (0.12 + rnd() * 0.76); let x = o[0], z = o[1]; for (let k = 0; k < 60 && room(c, x, z) > 0.42; k++) { x += Math.cos(a) * 0.12; z += Math.sin(a) * 0.12; } if (room(c, x, z) > 0.3) return [x, z]; } return [n.x, n.z]; };
function hoard(s, c, rnd, players) {              // small change near the top, moonstones at the bottom
  const deep = Math.max(...c.nodes.map(n => n.row)), need = 0.72 + players * 0.13;
  for (const n of c.nodes) { const d = n.row / deep; if (n.i === c.entry) continue; const count = Math.round((2 + rnd() * 2.6) * need + (d > 0.6 ? 1.2 : 0)); for (let i = 0; i < count; i++) { const v = rnd(), k = v < d * 0.62 ? 1 : 0, [x, z] = spot(c, n, rnd); s.gems.push({ id: id(), k, x, z, vx: 0, vz: 0, rest: true, hold: 0, by: null }); } }
  const low = c.nodes.filter(n => n.row >= deep - 1).sort(() => rnd() - 0.5).sort((a, b) => b.row - a.row), big = 1 + Math.round(players * 0.75); for (let i = 0; i < big; i++) { const n = low[i % low.length], [x, z] = spot(c, n, rnd); s.gems.push({ id: id(), k: 2, x, z, vx: 0, vz: 0, rest: true, hold: 0, by: null }); }
}
const drop = (s, p, k, vx, vz, hold, by) => { const g = { id: id(), k, x: p.x, z: p.z, vx, vz, rest: false, hold, by, t: 0 }; s.gems.push(g); return g; };
export function lowest(p) { return p.g0 > 0 ? 0 : p.g1 > 0 ? 1 : p.g2 > 0 ? 2 : -1; }
export function spit(p, a, s, emit) {
  if (s.phase !== PLAY || p.out || p.spitCd > 0) return false; const k = lowest(p); if (k < 0) return false; p['g' + k]--; p.spitCd = T.spitWait; if (!Number.isFinite(a)) a = 0;
  const r = bodyOf(sizeOf(p)) * 0.6, g = drop(s, p, k, Math.cos(a) * T.spit + (p.vx || 0) * 0.3, Math.sin(a) * T.spit + 1.5, 2.4, p.id); g.shot = 0.7; const c = caveOf(s), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (room(c, x, z) > 0.2) { g.x = x; g.z = z; } emit('spit', { s: p.slot, k, a }); return true;
}
function loosen(s, p, n, emit) { let lost = 0; for (; lost < n; lost++) { const k = lowest(p); if (k < 0) break; p['g' + k]--; const a = Math.PI * (0.15 + Math.random() * 0.7), g = drop(s, p, k, Math.cos(a) * (3 + Math.random() * 5), Math.sin(a) * (3 + Math.random() * 4), 0.4, null); g.from = p.id; g.fromT = 1.3; } return lost; }
// Who a leaping slime has just run into. The attacker's own device asks this too, because by the time the host hears of it the leap may be over.
export function slammed(p, list) { const m = sizeOf(p); for (const q of list) { if (q === p || q.out || q.safe > 0) continue; const x = q.drawX !== undefined && p.mine ? q.drawX : q.x, z = q.drawZ !== undefined && p.mine ? q.drawZ : q.z, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; if (d > (bodyOf(m) + bodyOf(sizeOf(q))) * 0.95 + 0.25) continue; if (((p.vx - (q.vx || 0)) * dx + (p.vz - (q.vz || 0)) * dz) / d >= 3) return q; } return null; }
function knock(s, p, q, emit) { const m = sizeOf(p), mq = sizeOf(q), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, f = clamp(10 * Math.sqrt((m + 4) / (mq + 4)), 4, 15), n = loosen(s, q, clamp(1 + Math.floor(m / 5), 1, 3), emit); q.safe = T.safe; p.hitCd = 0.35; emit('hit', { s: q.slot, b: p.slot, n, vx: dx / d * f, vz: dz / d * f + 3 }); }
export function slam(p, id, s, players, emit) { const q = players.get(id); if (s.phase !== PLAY || !q || q === p || p.out || q.out || q.safe > 0 || p.hitCd > 0 || Math.hypot(q.x - p.x, q.z - p.z) > bodyOf(sizeOf(p)) + bodyOf(sizeOf(q)) + 1.6) return false; knock(s, p, q, emit); return true; }
const canFall = (s, e) => !e.safe && e.k < SHUT && !s.falls.some(f => f.e === e.i);
export function cave_in(s, e, t = T.warn) { s.falls.push({ id: id(), e: e.i, t, u: 1 }); }
export function rumble(p, x, z, s, emit) {
  if (s.phase !== PLAY || !p.out || p.buried || p.rumbles <= 0 || p.rumbleCd > 0 || !Number.isFinite(x) || !Number.isFinite(z)) return false; const c = caveOf(s); let best = null, bd = 16; for (const e of c.edges) if (canFall(s, e)) { const m = e.pts[Math.floor(e.pts.length / 2)], d = Math.hypot(m[0] - x, m[1] - z); if (d < bd) { bd = d; best = e; } }
  if (!best) return false; p.rumbles--; p.rumbleCd = T.rumbleWait; cave_in(s, best); emit('rumble', { s: p.slot, e: best.i }); return true;
}
export function step(s, players, dt, emit) {
  const list = [...players.values()]; if (s.phase === LOBBY || s.phase === WIN) return; s.left -= dt; const c = caveOf(s);
  if (s.phase === MAP) { if (s.left <= 0) { s.phase = PLAY; s.left = T.time; emit('go'); } return; }
  if (s.phase === CRASH) { if (s.left <= 0) { s.phase = SCORE; s.left = T.score; } return; }
  if (s.phase === SCORE) { if (s.left <= 0) advance(s, players, emit); return; }
  if (s.practice) s.left = T.time;
  const gone = T.time - s.left;
  // loot flies, bounces, comes to rest and gets eaten
  for (const g of s.gems) { g.hold = Math.max(0, g.hold - dt); if (g.fromT) g.fromT = Math.max(0, g.fromT - dt); if (g.shot) g.shot = Math.max(0, g.shot - dt); if (g.rest) continue; const r = 0.2; g.t += dt; for (let k = 0; k < 3; k++) { g.vz -= (g.shot > 0.35 ? 5 : 20) * dt / 3; const x = g.x + g.vx * dt / 3, z = g.z + g.vz * dt / 3; if (room(c, x, z) >= r) { g.x = x; g.z = z; continue; } const h = grad(c, g.x, g.z), l = h.l || 1, into = (g.vx * h.x + g.vz * h.z) / l; if (into < 0) { g.vx -= into * 1.45 * h.x / l; g.vz -= into * 1.45 * h.z / l; } g.vx *= 0.82; g.vz *= 0.82; g.shot = 0; const o = room(c, g.x, g.z); if (o < r) { g.x += h.x / l * (r - o); g.z += h.z / l * (r - o); } if (Math.hypot(g.vx, g.vz) < 1.1 && h.z / l > 0.3) { g.rest = true; break; } } if (g.t > 6) g.rest = true; }
  for (const p of list) {
    p.spitCd = Math.max(0, (p.spitCd || 0) - dt); p.rumbleCd = Math.max(0, (p.rumbleCd || 0) - dt); p.safe = Math.max(0, (p.safe || 0) - dt); if (p.out) continue; let m = sizeOf(p); const reach = bodyOf(m) * 0.85 + 0.18;
    for (const g of s.gems) { if (g.gone || Math.abs(g.x - p.x) > reach + 0.6 || Math.hypot(g.x - p.x, g.z - p.z) > reach + GEMS[g.k].r || (g.by === p.id && g.hold > 0) || (g.hold > 0 && !g.by) || (g.from === p.id && g.fromT > 0)) continue; const fed = g.by && g.by !== p.id && g.shot > 0; if (m + GEMS[g.k].size > T.full) { if (fed) { g.vx *= -0.4; g.vz = 3; g.shot = 0; } continue; } g.gone = true; p['g' + g.k]++; m += GEMS[g.k].size; emit(fed ? 'fed' : 'eat', { s: p.slot, k: g.k, b: fed ? players.get(g.by)?.slot : undefined, vx: fed ? g.vx * 0.35 : 0, vz: fed ? g.vz * 0.35 : 0 }); }
    if (p.z > 0.9 && gone >= (s.practice ? 0 : T.noExit)) { bank(s, p, list, emit); continue; }
    if (p.dash && !(p.hitCd > 0)) { const q = slammed(p, list); if (q) knock(s, p, q, emit); }
    p.hitCd = Math.max(0, (p.hitCd || 0) - dt);
  }
  if (s.gems.some(g => g.gone)) s.gems = s.gems.filter(g => !g.gone);
  // the cave falls in, shortcuts first
  if (!s.practice && gone >= s.next && s.left > 4) { const late = 1 - clamp((s.left - 6) / (T.time - T.quiet - 6), 0, 1), can = c.edges.filter(e => canFall(s, e) && (!e.exit || s.left < 24) && (e.k < CRACK || late > 0.35)); if (can.length) { const w = can.map(e => (e.k === CRACK ? 0.7 : 1) * (e.k > e.base ? 0.7 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < can.length - 1) i++; cave_in(s, can[i]); } s.next = gone + T.first + (T.last - T.first) * late; }
  for (const f of s.falls) { f.t -= dt; f.u = clamp(f.t / T.warn, 0, 1); if (f.t > 0) continue; f.gone = true; const e = c.edges[f.e], k = Math.min(SHUT, e.k + 1); s.cuts.push({ e: e.i, k }); caveOf(s); const at = pointAt(e, e.mid); emit('fall', { e: e.i, k, x: at[0], z: at[1] }); for (const p of list) if (!p.out && Math.hypot(p.x - at[0], p.z - at[1]) < 1.7) { loosen(s, p, 2, emit); p.safe = T.safe; emit('crush', { s: p.slot }); } for (const g of s.gems) if (Math.hypot(g.x - at[0], g.z - at[1]) < 2) { g.rest = false; g.t = 0; } }
  if (s.falls.some(f => f.gone)) s.falls = s.falls.filter(f => !f.gone);
  if (s.practice) return;
  if (list.every(p => p.out)) { finishCave(s, list, emit); return; }
  if (s.left <= 0) { for (const p of list) if (!p.out) { p.out = true; p.buried = true; p.won = sizeOf(p) ? 1 : 0; p.score += p.won; emit('buried', { s: p.slot }); } finishCave(s, list, emit, true); }
}
export const pointAt = (e, d) => { let i = 1; while (i < e.pts.length - 1 && e.at[i] < d) i++; const u = clamp((d - e.at[i - 1]) / (e.at[i] - e.at[i - 1] || 1), 0, 1); return [e.pts[i - 1][0] + (e.pts[i][0] - e.pts[i - 1][0]) * u, e.pts[i - 1][1] + (e.pts[i][1] - e.pts[i - 1][1]) * u]; };
function bank(s, p, list, emit) { p.out = true; p.place = ++s.places; p.rumbles = T.rumbles; p.rumbleCd = 1; const v = worthOf(p) * (T.mult[s.cave] || 1); p.won = v; p.score += v; p.best = Math.max(p.best || 0, v); emit('out', { s: p.slot, v }); }
function finishCave(s, list, emit, crash) { const got = list.filter(p => p.place > 0 && !p.buried); if (got.length > 1 && !s.practice) { const l = got.reduce((a, b) => a.place > b.place ? a : b); if (l.won > 0) { const b = T.lastOut * (T.mult[s.cave] || 1); l.won += b; l.score += b; l.lastOut = s.cave + 1; } } s.phase = CRASH; s.left = crash ? 3 : 1.6; s.falls = []; emit(crash ? 'crash' : 'allout'); }
export function advance(s, players, emit) { if (s.cave + 1 >= s.caves) { s.phase = WIN; s.left = 0; emit('win'); return; } s.cave++; newCave(s, players, 1 + Math.floor(Math.random() * 65000)); emit('cave'); }
export function join(s, p, players) { newSlime(p); if (s.phase === MAP || (s.phase === PLAY && T.time - s.left < 14)) enter(p, caveOf(s), p.slot || 0); else if (s.phase === LOBBY && s.seed) enter(p, caveOf(s), p.slot || 0); }

// Seconds to get out from here at this size, for the arrow that points home. `cost` is measured from bots: crawling is never a straight line.
export const cost = 1.22;
export function home(cave, p, m = sizeOf(p)) { const need = coreOf(m), w = way(cave, p.x, p.z, need, homeDist(cave, need)); return w && { t: w.dist / speedOf(m) * cost, path: w.path }; }

// ================= Practice: a small cave that never changes =================
export function trainingCave() { return makeCave(4242, 2, 0); }
