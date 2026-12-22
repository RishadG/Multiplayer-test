// Everything alive, drawn like cel animation: flat colour, one hard shadow, a rim of light and a bold ink line.
// Units are metres; (0, 0) is between the feet, up is negative, and everyone is drawn facing right.
import { DIR8, GRUNT, RIFLE, SNIPER, GRENADE, SHIELD, BLADE, DRONE, TURRET, HATCH, CAPSULE, DUMMY, CRAB, GENERAL, TITAN, FIST } from './rules.js';
export const INK = '#1b1026', LW = 0.05; const TAU = Math.PI * 2, RES = 120;
const P = d => new Path2D(d), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const poly = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
export const oval = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
export const rrect = (x, y, w, h, r) => { const p = new Path2D(); r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };
// The cel look: base colour, a hard shadow left where the shape slid up-right doesn't cover it, a thin light edge, then ink.
export function cel(c, path, base, shade, o = {}) {
  const { dx = 0.05, dy = -0.06, hi, lw = LW, ink = INK } = o; c.save(); c.clip(path); c.fillStyle = shade || base; c.fill(path); if (shade) { c.translate(dx, dy); c.fillStyle = base; c.fill(path); c.translate(-dx, -dy); } if (hi) { c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = hi; c.lineWidth = 0.05; c.translate(-0.012, 0.03); c.stroke(path); c.restore(); } c.restore();
  if (lw) { c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(path); }
}
const line = (c, d, w = 0.03, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? P(d) : d); };
const fill = (c, d, col) => { c.fillStyle = col; c.fill(typeof d === 'string' ? P(d) : d); };

// ---------- parts are painted once and reused; every part also has an all-white copy for hit flashes ----------
const cache = new Map();
function sprite(key, w, h, ox, oy, paint, res = RES) {
  let s = cache.get(key); if (s) return s; const mk = () => { const k = document.createElement('canvas'); k.width = Math.ceil(w * res); k.height = Math.ceil(h * res); return k; };
  const a = mk(), c = a.getContext('2d'); c.scale(res, res); c.translate(ox, oy); paint(c); const b = mk(), d = b.getContext('2d'); d.drawImage(a, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#fff'; d.fillRect(0, 0, b.width, b.height);
  s = { a, b, w, h, ox, oy }; cache.set(key, s); return s;
}
let white = false;                               // drawing a hit flash right now
export const flash = on => { white = on; };
function put(c, s, x = 0, y = 0, rot = 0, sx = 1, sy = sx) { if (x || y || rot || sx !== 1 || sy !== 1) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(white ? s.b : s.a, -s.ox, -s.oy, s.w, s.h); c.restore(); } else c.drawImage(white ? s.b : s.a, -s.ox, -s.oy, s.w, s.h); }
// A bending arm or leg: ink, colour, then a stripe of shadow along its lower side.
function limb(c, pts, w, base, shade, w2 = w) {
  c.lineCap = c.lineJoin = 'round'; const path = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
  path(); c.strokeStyle = white ? '#fff' : INK; c.lineWidth = w + LW * 1.9; c.stroke(); if (white) return; path(); c.strokeStyle = shade; c.lineWidth = w; c.stroke(); c.save(); c.translate(w * 0.13, -w * 0.13); path(); c.strokeStyle = base; c.lineWidth = w * 0.72; c.stroke(); c.restore();
}
function joint(ax, ay, bx, by, l1, l2, bend) {   // where the knee or elbow goes
  const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), 0.02, l1 + l2 - 0.001), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [ax + Math.cos(a + k * bend) * l1, ay + Math.sin(a + k * bend) * l1];
}

// ================= Heroes =================
const SK = ['#ffd9b8', '#e79a7a'];
export const LOOKS = [
  { name: 'Ren', hair: ['#e8253a', '#96123a', '#ff7a5c'], eye: '#ffb020', skin: SK, coat: ['#f04438', '#a51f3c'], shirt: ['#2c2740', '#191428'], trim: '#ffd23f', arm: ['#f04438', '#a51f3c'], fore: ['#2c2740', '#191428'], leg: ['#3a3f63', '#23264a'], boot: ['#f0f0f5', '#a9a6c4'], cloth: ['#ffd23f', '#e08a14'], glow: '#ff7a2c' },
  { name: 'Aoi', hair: ['#3a7bff', '#1f3fb0', '#8fd0ff'], eye: '#35d0ff', skin: ['#ffe3cf', '#eba58c'], coat: ['#f4f7ff', '#a8b4e0'], shirt: ['#2146b8', '#14276e'], trim: '#35d0ff', arm: ['#f4f7ff', '#a8b4e0'], fore: ['#ffe3cf', '#eba58c'], leg: ['#24356e', '#141e48'], boot: ['#35b6f0', '#1a6fb0'], cloth: ['#3a7bff', '#1f3fb0'], glow: '#6fe0ff' },
  { name: 'Taiga', hair: ['#ffd84a', '#d98f1a', '#fff3a8'], eye: '#3fd36a', skin: ['#d99567', '#9c5a40'], coat: ['#2f9e5a', '#176040'], shirt: ['#f3ead2', '#bfa98a'], trim: '#ffb020', arm: ['#d99567', '#9c5a40'], fore: ['#f3ead2', '#c7b699'], leg: ['#6b5238', '#42301f'], boot: ['#3b3340', '#221c28'], cloth: ['#2f9e5a', '#176040'], glow: '#ffe14a', big: 1.12 },
  { name: 'Yuna', hair: ['#59e0b0', '#209a86', '#c8ffe6'], eye: '#ff5aa8', skin: ['#ffe2d2', '#eda394'], coat: ['#8a4fe0', '#54279e'], shirt: ['#ffe9f4', '#d9a8cc'], trim: '#ff8ac8', arm: ['#8a4fe0', '#54279e'], fore: ['#ffe2d2', '#eda394'], leg: ['#33284e', '#1d1532'], boot: ['#ff8ac8', '#b84c8e'], cloth: ['#59e0b0', '#209a86'], glow: '#c58bff' },
];
const FACE = P('M-.17-.13C-.2.05-.13.17 0 .26C.05.295.09.29.12.255C.19.17.225.08.225.0L.245-.05L.22-.15C.15-.27-.1-.28-.17-.13Z'), JAW = P('M-.18-.13C-.2.06-.15.2-.02.29C.05.32.12.31.16.265C.22.19.24.08.235.0L.255-.05L.23-.15C.15-.27-.11-.28-.18-.13Z');
function eyes(c, col, mood, soft) {             // mood: 0 calm, 1 shouting, 2 hurt, 3 closed
  if (mood === 2) { line(c, 'M.04-.05L.12 0L.04.04M.24-.05L.18 0L.23.035', 0.026); }
  else if (mood === 3) { line(c, 'M.02.0C.05.03.1.03.125.0M.175.0C.19.02.215.02.225.0', 0.026); }
  else for (const [x, w, h] of [[0.07, 0.058, 0.084], [0.198, 0.032, 0.075]]) {
    c.save(); const e = P(`M${x - w} ${-0.035}C${x - w * 0.6} ${-h} ${x + w * 0.7} ${-h} ${x + w} ${-0.03}C${x + w} ${h * 0.6} ${x + w * 0.4} ${h * 0.75} ${x} ${h * 0.72}C${x - w * 0.6} ${h * 0.7} ${x - w} ${h * 0.3} ${x - w} -.035Z`); fill(c, e, '#fff'); c.clip(e); const ix = x + w * 0.22; fill(c, oval(ix, 0.004, w * 0.66, h * 0.72), col); fill(c, oval(ix, -0.02, w * 0.66, h * 0.4), 'rgba(20,8,40,.5)'); fill(c, oval(ix, 0.005, w * 0.3, h * 0.36), '#160a22'); fill(c, oval(ix - w * 0.22, -h * 0.28, w * 0.24, h * 0.2), '#fff'); fill(c, oval(ix + w * 0.22, h * 0.3, w * 0.14, h * 0.12), '#fff'); c.restore();
    line(c, `M${x - w * 1.12} ${soft ? -0.03 : -0.052}Q${x} ${-h * 1.08} ${x + w * 1.1} ${-0.022}`, 0.03);
  }
  if (mood !== 3) line(c, soft ? 'M.02-.115Q.08-.14.13-.105M.175-.105Q.2-.125.232-.11' : mood === 1 ? 'M.0-.135L.13-.075M.17-.078L.245-.125' : 'M.005-.125L.13-.085M.172-.088L.24-.12', 0.034);
  if (mood === 1) { cel(c, P('M.07.125C.12.115.17.115.19.12C.2.17.17.215.13.215C.09.215.07.17.07.125Z'), '#8c1f38', '#5a1030', { lw: 0.022 }); fill(c, 'M.085.128L.185.124L.18.143L.09.146Z', '#fff'); } else line(c, mood === 2 ? 'M.09.18Q.13.15.17.18' : 'M.1.17Q.14.185.175.16', 0.022);
  line(c, 'M.236.06L.248.082L.232.088', 0.018);
}
// Hair: points go valley, tip, valley, tip; the edges curve so every lock sweeps the same way.
const locks = (pts, k = 0.17) => { const p = new Path2D(); p.moveTo(...pts[0]); for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], q = i % 2 ? -k : k; p.quadraticCurveTo((ax + bx) / 2 + (by - ay) * -q, (ay + by) / 2 + (bx - ax) * q, bx, by); } p.closePath(); return p; };
const HAIR = [
  { back: [[.17, -.17], [.33, -.44], [.12, -.37], [.12, -.68], [-.04, -.43], [-.2, -.74], [-.2, -.42], [-.52, -.62], [-.32, -.29], [-.66, -.3], [-.35, -.1], [-.58, .1], [-.27, .06], [-.33, .27], [-.12, .1], [-.08, -.1]], front: [[-.21, -.17], [-.18, .07], [-.1, -.1], [-.03, .03], [.02, -.13], [.1, -.02], [.13, -.15], [.235, -.04], [.25, -.2], [.16, -.31], [-.04, -.35], [-.18, -.29]] },
  { back: [[.2, -.14], [.25, -.3], [.12, -.42], [-.1, -.44], [-.29, -.35], [-.35, -.15], [-.31, .06], [-.3, .33], [-.2, .12], [-.14, .3], [-.1, .02]], front: [[-.22, -.14], [-.21, .2], [-.12, -.02], [-.07, -.13], [.0, -.02], [.05, -.16], [.13, -.05], [.165, -.17], [.245, -.02], [.265, -.2], [.15, -.33], [-.08, -.35], [-.22, -.27]] },
  { back: [[.2, -.19], [.42, -.42], [.24, -.41], [.33, -.66], [.1, -.5], [.08, -.77], [-.05, -.51], [-.2, -.73], [-.18, -.46], [-.42, -.54], [-.26, -.3], [-.33, -.14], [-.22, -.12], [-.08, -.16]], front: [[-.25, -.22], [-.2, -.15], [-.08, -.22], [.03, -.16], [.1, -.23], [.2, -.16], [.27, -.24], [.36, -.44], [.17, -.38], [-.02, -.45], [-.16, -.38], [-.27, -.36]] },
  { back: [[.2, -.16], [.26, -.31], [.1, -.43], [-.12, -.43], [-.3, -.33], [-.35, -.12], [-.3, .08], [-.25, .2], [-.12, .1], [-.1, -.1]], front: [[-.23, -.14], [-.24, .22], [-.13, .0], [-.09, -.12], [-.01, -.04], [.04, -.17], [.11, -.05], [.16, -.16], [.23, .03], [.275, -.18], [.16, -.34], [-.08, -.36], [-.23, -.27]] },
];
function hairShape(c, pts, col, o) { cel(c, locks(pts), col[0], col[1], { dx: 0.045, dy: -0.055, ...o }); }
const head = (h, mood, big) => sprite(`head${h}${mood}${big || ''}`, 1.4, 1.35, 0.82, 0.88, c => {
  const L = LOOKS[h], H = HAIR[h]; hairShape(c, H.back, L.hair);
  
  cel(c, h === 2 ? JAW : FACE, L.skin[0], L.skin[1], { dx: 0.055, dy: -0.03 }); cel(c, oval(-0.085, 0.04, 0.038, 0.055), L.skin[0], L.skin[1], { dx: 0.02, dy: -0.02, lw: 0.028 });
  eyes(c, L.eye, mood, h === 3 && mood === 0);
  if (h === 2) { c.save(); c.clip(JAW); line(c, 'M.15.075L.27.06', 0.05, '#fff'); c.restore(); line(c, 'M-.02.1L.05.17', 0.018, L.skin[1]); }
  if (h === 3) { fill(c, oval(0.04, 0.09, 0.035, 0.016), 'rgba(255,90,140,.45)'); fill(c, oval(0.2, 0.085, 0.02, 0.014), 'rgba(255,90,140,.45)'); }
  hairShape(c, H.front, L.hair); c.save(); c.clip(locks(H.front)); line(c, h === 2 ? 'M-.15-.32Q.05-.38.22-.28' : 'M-.17-.22Q-.02-.29.2-.21', 0.035, L.hair[2]); c.restore();
  if (h === 0) { cel(c, poly([[.03, -.35], [.09, -.04], [.13, -.15], [.15, -.31]]), '#fff5ea', '#e8b8b0', { lw: 0.03 }); }
  if (h === 1) { cel(c, P('M-.26-.29C-.1-.24.12-.23.27-.27L.27-.2C.12-.16-.1-.17-.26-.21Z'), '#2b2f4e', '#171a30', { lw: 0.03 }); cel(c, rrect(0.0, -0.31, 0.12, 0.12, 0.04), '#5fe6ff', '#1f94c8', { lw: 0.03 }); cel(c, rrect(0.15, -0.3, 0.1, 0.11, 0.04), '#5fe6ff', '#1f94c8', { lw: 0.03 }); line(c, 'M.025-.28L.06-.29M.17-.275L.2-.28', 0.02, '#fff'); }
  if (h === 3) { c.save(); c.translate(-0.2, -0.29); c.rotate(-0.35); cel(c, poly([[-.17, .05], [-.2, -.2], [-.07, -.1], [.05, -.1], [.16, -.22], [.15, .04], [.0, .2]]), '#fffaf2', '#cbb8d4', { lw: 0.035 }); line(c, 'M-.11.0L-.04.03M.1-.01L.04.03', 0.024, '#e0304a'); line(c, 'M-.16-.13L-.12-.08M.12-.14L.09-.09', 0.03, '#e0304a'); fill(c, oval(0, 0.12, 0.022), '#e0304a'); c.restore(); }
}, big || RES);
const torso = h => sprite(`torso${h}`, 0.9, 0.95, 0.45, 0.75, c => {        // hip at (0, 0), neck at (0, -.55)
  const L = LOOKS[h];
  if (h === 0) { cel(c, P('M-.15-.52L.15-.52L.19-.02L-.17-.02Z'), ...L.shirt); cel(c, P('M-.05-.58L-.2-.53L-.23.1L-.02.06L-.03-.3Z'), ...L.coat, { hi: '#ff9a7a' }); cel(c, P('M.1-.56L.2-.5L.23.06L.11.08L.09-.3Z'), ...L.coat); line(c, 'M-.03-.5L-.03.05M.1-.5L.11.06', 0.026, L.trim); cel(c, P('M-.13-.64L.13-.64L.19-.5L.02-.44L-.19-.5Z'), ...L.cloth); }
  if (h === 1) { cel(c, P('M-.13-.52L.14-.52C.18-.35.12-.24.13-.16L.17.02L-.16.02L-.12-.16C-.12-.26-.17-.36-.13-.52Z'), ...L.shirt); cel(c, P('M-.04-.57L-.18-.52L-.2-.22L-.03-.24L-.03-.42Z'), ...L.coat, { hi: '#fff' }); cel(c, P('M.08-.56L.18-.5L.2-.24L.1-.24Z'), ...L.coat); line(c, 'M-.19-.27L-.04-.29M.1-.29L.19-.29', 0.028, L.trim); cel(c, P('M-.17-.06L.17-.06L.18.03L-.17.03Z'), '#f4f7ff', '#a8b4e0', { lw: 0.034 }); fill(c, oval(0.02, -0.015, 0.03), L.trim); }
  if (h === 2) { cel(c, P('M-.22-.54L.2-.54L.19-.02L-.18-.02Z'), ...L.shirt); cel(c, P('M-.06-.58L-.27-.52L-.24.04L-.05.02L-.02-.3Z'), ...L.coat, { hi: '#6fd68e' }); cel(c, P('M.12-.57L.25-.5L.22.02L.13.02L.12-.3Z'), ...L.coat); line(c, 'M.03-.4L.09-.36L.03-.32', 0.03, '#ffb020'); cel(c, P('M-.2-.07L.2-.07L.2.03L-.2.03Z'), '#4a3550', '#2b1d30', { lw: 0.034 }); cel(c, rrect(-0.02, -0.08, 0.1, 0.12, 0.02), '#ffd23f', '#d98f1a', { lw: 0.028 }); }
  if (h === 3) { cel(c, P('M-.13-.53L.13-.53L.15-.12L.24.12L-.24.12L-.15-.12Z'), ...L.coat, { hi: '#b98aff' }); cel(c, P('M-.02-.54L.1-.54L.05-.3Z'), ...L.shirt, { lw: 0.028 }); line(c, 'M-.04-.52L.05-.29L.13-.52', 0.028, L.trim); cel(c, P('M-.16-.2L.16-.2L.17-.08L-.17-.08Z'), '#ff8ac8', '#b84c8e', { lw: 0.034 }); line(c, 'M-.22.07L.22.07', 0.026, L.trim); }
});
const boot = (key, a, b, s = 1) => sprite(`boot${key}`, 0.55, 0.42, 0.2, 0.2, c => { cel(c, P('M-.1-.15L.08-.15L.1-.03C.19-.02.25.03.25.09L.25.13L-.11.13L-.12-.02Z'), a, b, { dx: 0.03, dy: -0.045 }); line(c, 'M-.11.1L.25.1', 0.03, INK); });
const fist = (key, a, b) => sprite(`fist${key}`, 0.3, 0.3, 0.15, 0.15, c => { cel(c, rrect(-0.075, -0.07, 0.15, 0.14, 0.05), a, b, { dx: 0.025, dy: -0.03, lw: 0.036 }); line(c, 'M.0-.03L.06-.03M.0.01L.06.01', 0.014, b); });
export const GUNC = [['#e9edf5', '#8d93b5', '#ffd23f'], ['#ff9a3c', '#b8501c', '#fff1a0'], ['#ff5a6e', '#a3203f', '#ffd0d6'], ['#4fd8ff', '#1f7fc0', '#eaffff'], ['#b46bff', '#6526b0', '#f2d9ff']];
const gun = w => sprite(`gun${w}`, 1.2, 0.6, 0.25, 0.3, c => {
  const [a, b, g] = GUNC[w] || GUNC[0]; cel(c, P('M-.14-.03L.02-.08L.02.06L-.13.12Z'), '#3a3550', '#221d34', { lw: 0.04 }); cel(c, P('M.08.03L.17.03L.14.17L.05.17Z'), '#3a3550', '#221d34', { lw: 0.036 }); cel(c, rrect(0.42, -0.055, w === 3 ? 0.42 : 0.34, w === 2 ? 0.13 : 0.075, 0.02), '#4d4868', '#2c2742', { lw: 0.04 }); if (w === 2) line(c, 'M.76-.06L.76.08', 0.05);
  cel(c, P('M-.02-.11L.44-.11L.5-.06L.46.06L.02.06Z'), a, b, { dx: 0.02, dy: -0.05 }); fill(c, rrect(0.08, -0.05, 0.2, 0.04, 0.02), g); if (w === 1) for (const x of [0.5, 0.58, 0.66]) line(c, `M${x}-.07L${x}.04`, 0.022); if (w === 4) cel(c, rrect(0.4, -0.13, 0.26, 0.09, 0.03), a, b, { lw: 0.034 }); if (w === 3) fill(c, rrect(0.52, -0.03, 0.26, 0.03, 0.01), g);
});

// ---------- cloth: scarves, ponytails and coat tails swing on their own ----------
export function cloth(n, seg) { return { p: Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })), seg, on: false }; }
export function swing(k, x, y, dt, wind = 0, t = 0, weight = 5) {          // world metres, y up
  if (!k.on || Math.hypot(k.p[0].x - x, k.p[0].y - y) > 3) { k.p.forEach((q, i) => Object.assign(q, { x: x - i * k.seg * 0.7, y: y - i * k.seg * 0.7, vx: 0, vy: 0 })); k.on = true; } dt = Math.min(dt, 0.033);
  k.p[0].x = x; k.p[0].y = y; for (let i = 1; i < k.p.length; i++) { const q = k.p[i], a = k.p[i - 1]; q.vx += (wind + Math.sin(t * 7 - i * 0.9) * 2.2) * dt; q.vy += (-weight + Math.cos(t * 6 - i * 1.1) * 2.6) * dt; q.vx *= 1 - 4 * dt; q.vy *= 1 - 4 * dt; const ox = q.x, oy = q.y; q.x += q.vx * dt; q.y += q.vy * dt; const dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > k.seg) { q.x = a.x + dx / d * k.seg; q.y = a.y + dy / d * k.seg; } q.vx = lerp(q.vx, (q.x - ox) / dt, 0.6); q.vy = lerp(q.vy, (q.y - oy) / dt, 0.6); }
}
export function drawCloth(c, k, w0, w1, base, shade, ox, oy, S, split) {          // c in screen pixels; (ox, oy) maps world to screen
  const q = k.p.map(p => [(p.x - ox) * S, (oy - p.y) * S]), n = q.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = lerp(w0, w1, i / (n - 1)) * S / 2, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; L.push([q[i][0] + nx, q[i][1] + ny]); R.push([q[i][0] - nx, q[i][1] - ny]); }
  const e = q[n - 1], f = q[n - 2], ex = e[0] + (e[0] - f[0]) * 0.7, ey = e[1] + (e[1] - f[1]) * 0.7, tip = split ? [L[n - 1], e, R[n - 1]] : [[ex, ey]], sm = (p, a, start) => { a.forEach(([x, y], i) => { if (!i) start ? p.moveTo(x, y) : p.lineTo(x, y); else { const [px, py] = a[i - 1]; p.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); } }); p.lineTo(...a[a.length - 1]); };
  const p = new Path2D(); sm(p, L, true); for (const t of tip) p.lineTo(...t); sm(p, R.slice().reverse(), false); p.closePath(); c.lineJoin = 'round'; if (white) { c.fillStyle = '#fff'; c.fill(p); return; }
  c.strokeStyle = INK; c.lineWidth = LW * 1.9 * S; c.stroke(p); c.fillStyle = base; c.fill(p); const h = new Path2D(); sm(h, q, true); if (!split) h.lineTo(ex, ey); sm(h, R.slice().reverse(), false); h.closePath(); c.fillStyle = shade; c.fill(h);
}

// ---------- posing a person ----------
// o: { run, ground, crouch, spin, down, aim: [x, y up] seen from the front, ph: step phase, kick, mood, t, hp }
function pose(o) {
  const b = o.ground && !o.run ? Math.sin(o.t * 3.2) * 0.012 : 0, hip = [0, 0], F = [], K = []; let lean = 0;
  if (o.crouch) { hip[1] = -0.4; hip[0] = -0.05; lean = 0.24; F.push([0.24, 0], [-0.36, 0]); }
  else if (!o.ground) { hip[1] = -0.88; lean = 0.08; const up = clamp((o.vz || 0) / 10, -1, 1); F.push([0.24, -0.3 - up * 0.1], [-0.26, -0.06 - up * 0.08]); }
  else if (o.run) { const w = o.ph; hip[1] = -0.8 + Math.abs(Math.sin(w)) * -0.07; lean = o.aim[1] > 0.5 ? 0.02 : 0.2; for (const a of [w, w + Math.PI]) { const s = Math.sin(a), k = Math.cos(a); F.push([s * 0.5 + 0.02, k > 0 ? -k * 0.32 : 0]); } }
  else { hip[1] = -0.83 + b; lean = o.aim[1] < -0.5 ? 0.16 : o.aim[1] > 0.5 ? -0.08 : 0.06; F.push([0.24, 0], [-0.24, 0]); }
  return { hip, F, lean };
}
export function person(c, L, o) {                // L: colours and part painters
  const { hip, F, lean } = pose(o), [hx, hy] = hip, cs = Math.cos(lean), sn = Math.sin(lean), at = (x, y) => [hx + x * cs - y * sn, hy + x * sn + y * cs], sh = at(0.0, -0.45), nk = at(0.02, -0.6);
  const ax = o.aim[0], ay = -o.aim[1], ga = Math.atan2(ay, ax), kick = (o.kick || 0) * 0.09, fw = Math.max(0, -ay) * (1 - Math.abs(ax)) * 0.2, gp = [sh[0] + 0.04 + fw + ax * (0.17 - kick), sh[1] + 0.09 + ay * (0.17 - kick)], g = d => [gp[0] + ax * d, gp[1] + ay * d], leg = L.legW || 0.17, arm = L.armW || 0.14;
  const drawLeg = (f, shade) => { const h = [hx + (shade ? -0.05 : 0.05), hy + 0.02], ank = [f[0], f[1] - 0.12], k = joint(...h, ...ank, 0.4, 0.4, -1); if (o.ground) k[1] = Math.min(k[1], -0.12); limb(c, [h, k, ank], leg, shade ? L.leg[1] : L.leg[0], L.leg[1]); put(c, L.boot, f[0], f[1] - 0.12, o.ground ? (f[1] < -0.05 ? 0.5 + f[1] * -0.6 : 0) : 0.45); };
  const drawArm = (h, shade) => { const s = [sh[0] + (shade ? 0.07 : -0.06), sh[1] + 0.03], e = joint(...s, ...h, 0.26, 0.26, o.sword ? -1 : 1); limb(c, [s, e], arm, shade ? L.arm[1] : L.arm[0], L.arm[1]); limb(c, [e, h], arm * 0.86, shade ? L.fore[1] : L.fore[0], L.fore[1]); };
  if (L.back) L.back(c, at, lean, o);
  if (!o.sword && !o.noGun) { drawArm(g(0.42), true); }
  drawLeg(F[1], true); drawLeg(F[0], false); put(c, L.torso, hx, hy, lean, L.wide || 1, 1); if (L.mid) L.mid(c, at, lean, o);
  const hr = clamp(ga * 0.4, -0.5, 0.35); if (L.neck) limb(c, [at(0.01, -0.5), nk], 0.1, L.neck[0], L.neck[1]); put(c, L.head(o.mood || 0), nk[0] + 0.02, nk[1] - 0.2, hr + lean * 0.3, L.headS || 1.1);
  if (!o.noGun && !o.sword) { put(c, L.gun, gp[0], gp[1], ga); put(c, L.fist, ...g(0.42), ga); drawArm(g(0.12), false); put(c, L.fist, ...g(0.12), ga); }
  if (o.sword) o.sword(c, sh, drawArm);
  return { neck: nk, sh, hip, tip: g(0.86) };
}
const heroParts = LOOKS.map((L, h) => null);
function heroLook(h, wep) { const L = LOOKS[h]; heroParts[h] ||= { ...L, torso: torso(h), boot: boot('h' + h, ...L.boot), fist: fist('h' + h, ...(h === 0 || h === 2 ? L.fore : L.skin)), head: m => head(h, m), neck: L.skin, legW: h === 2 ? 0.2 : h % 2 ? 0.15 : 0.17, armW: h === 2 ? 0.17 : h % 2 ? 0.12 : 0.14 }; heroParts[h].gun = gun(wep); return heroParts[h]; }
export function hero(c, h, wep, o) {             // returns where cloth attaches, in local metres
  const L = heroLook(h, wep), big = L.big || 1; c.save(); c.scale(big, big); let r;
  if (o.down) { c.translate(-0.1, -0.13); c.rotate(-Math.PI / 2 + 0.06); c.translate(0, 0.75); r = person(c, L, { ...o, ground: true, run: false, crouch: false, aim: [0.35, -0.9], mood: 3, noGun: true }); r = { neck: [-0.75, -0.15], hip: [0, -0.1] }; }
  else if (o.spin) { c.translate(0, -0.85); c.rotate(o.spin); const ball = (x, y) => [x, y]; limb(c, [[-0.05, 0.12], [0.3, 0.0], [0.12, 0.28]], L.legW, L.leg[1], L.leg[1]); put(c, L.boot, 0.12, 0.3, 0.6); limb(c, [[0, 0.14], [0.33, -0.08], [0.2, 0.22]], L.legW, ...L.leg); put(c, L.boot, 0.22, 0.24, 0.4); put(c, L.torso, -0.08, 0.2, 0.5); put(c, L.head(1), 0.2, -0.38, 0.55); limb(c, [[0.02, -0.18], [0.28, -0.05], [0.3, 0.12]], L.armW, ...L.arm); put(c, L.fist, 0.3, 0.12); r = { neck: [0, -1.1], hip: [0, -0.8], spun: true }; }
  else r = person(c, L, o);
  c.restore(); for (const k of ['neck', 'hip', 'tip']) if (r[k]) r[k] = [r[k][0] * big, r[k][1] * big]; return r;
}
export const portrait = (c, h, mood = 0, big = 0) => put(c, head(h, mood, big));       // big: pixels per metre, for close-ups
export function bust(c, h, mood = 0) { put(c, torso(h), 0, 0.72, 0.05); put(c, head(h, mood, 240), 0.03, -0.04); }

// ================= The Iron Legion =================
const MAG = '#ff3d8b', helm = (key, a, b, v = MAG, extra) => sprite(`helm${key}`, 1, 1, 0.5, 0.55, c => {
  cel(c, P('M-.22.08C-.27-.2-.12-.33.05-.32C.21-.31.27-.17.26-.02L.24.12L.13.24L-.06.24L-.18.18Z'), a, b, { hi: '#ffffff55' }); cel(c, P('M.0-.08L.27-.05L.255.06L.02.05Z'), '#1c1230', '#1c1230', { lw: 0.035 }); fill(c, 'M.05-.045L.25-.025L.243.02L.06.01Z', v); fill(c, 'M.16-.035L.2-.03L.19.01L.15.008Z', '#fff'); line(c, 'M.09.12L.2.11M.09.17L.17.165', 0.022, b); cel(c, P('M-.13.0L-.02.0L-.03.13L-.13.13Z'), b, b, { lw: 0.03 }); extra?.(c);
});
const armor = (key, a, b, t = '#ffd23f') => sprite(`armor${key}`, 0.9, 0.95, 0.45, 0.75, c => { cel(c, P('M-.15-.5L.15-.5L.16.02L-.16.02Z'), '#3b3450', '#241e36'); cel(c, P('M-.19-.55L.18-.55L.21-.34L.13-.2L-.14-.2L-.22-.34Z'), a, b, { hi: '#ffffff50' }); line(c, 'M.03-.53L.05-.22', 0.022, b); fill(c, oval(0.11, -0.4, 0.032), t); cel(c, P('M-.17-.06L.17-.06L.18.05L-.18.05Z'), '#5b5470', '#383050', { lw: 0.034 }); });
const pad = (key, a, b) => sprite(`pad${key}`, 0.5, 0.45, 0.25, 0.22, c => cel(c, P('M-.14.1C-.18-.1-.02-.17.08-.12C.16-.08.17.04.14.12Z'), a, b, { dx: 0.03, dy: -0.05, hi: '#ffffff50' }));
const rifle = sprite.bind(null, 'efgun', 1.2, 0.5, 0.25, 0.25, c => { cel(c, P('M-.18-.04L.0-.07L.0.05L-.17.09Z'), '#4b4460', '#2c263e', { lw: 0.04 }); cel(c, P('M-.02-.09L.36-.09L.36.05L-.02.05Z'), '#6d6686', '#403958', { lw: 0.04 }); cel(c, rrect(0.36, -0.05, 0.36, 0.06, 0.01), '#37304a', '#221c32', { lw: 0.036 }); cel(c, P('M.12.05L.21.05L.18.19L.1.19Z'), '#37304a', '#221c32', { lw: 0.034 }); fill(c, rrect(0.04, -0.05, 0.12, 0.03, 0.01), MAG); });
const lgun = sprite.bind(null, 'elgun', 1.7, 0.5, 0.3, 0.25, c => { cel(c, P('M-.24-.05L.0-.08L.0.05L-.22.11Z'), '#4b4460', '#2c263e', { lw: 0.04 }); cel(c, P('M-.02-.08L.42-.08L.42.04L-.02.04Z'), '#4f7466', '#2c463e', { lw: 0.04 }); cel(c, rrect(0.42, -0.045, 0.74, 0.05, 0.01), '#37304a', '#221c32', { lw: 0.036 }); cel(c, rrect(0.06, -0.19, 0.28, 0.09, 0.03), '#37304a', '#221c32', { lw: 0.034 }); fill(c, oval(0.33, -0.145, 0.03), MAG); });
const tube = sprite.bind(null, 'etube', 1, 0.6, 0.3, 0.3, c => { cel(c, rrect(-0.2, -0.13, 0.62, 0.24, 0.05), '#c58a3c', '#7d4f22', { lw: 0.045 }); cel(c, rrect(0.36, -0.16, 0.12, 0.3, 0.03), '#4b4460', '#2c263e', { lw: 0.04 }); line(c, 'M-.06-.11L-.06.09M.1-.11L.1.09', 0.024, '#7d4f22'); });
const SUIT = {
  [GRUNT]: ['#93a0b8', '#56607e'], [RIFLE]: ['#d85a5a', '#8a2c48'], [SNIPER]: ['#5f9a7c', '#2f5a50'], [GRENADE]: ['#e0a045', '#94602a'], [SHIELD]: ['#6f86d8', '#3c4a94'], [BLADE]: ['#4a4568', '#29243f'],
};
const suits = {};
function suit(t) {
  const [a, b] = SUIT[t]; return suits[t] ||= { leg: ['#4a4360', '#2c263e'], arm: ['#4a4360', '#2c263e'], fore: [a, b], torso: armor(t, a, b), boot: boot('e' + t, '#3a3450', '#221d34'), fist: fist('e', '#2f2942', '#1d1830'), gun: t === SNIPER ? lgun() : t === GRENADE ? tube() : rifle(), legW: 0.17, armW: 0.13, wide: t === GRENADE || t === SHIELD ? 1.18 : 1,
    head: () => t === BLADE ? helm(t, a, b, '#ff3030', c => { cel(c, poly([[-.05, -.3], [-.18, -.55], [.02, -.42], [.1, -.62], [.14, -.31]]), '#e0304a', '#8c1836', { lw: 0.036 }); }) : t === SNIPER ? helm(t, a, b, '#7dff9a', c => { cel(c, P('M-.28.2C-.36-.2-.18-.42.06-.41C.2-.4.26-.3.27-.22L.1-.24C-.05-.24-.12-.1-.1.26Z'), '#4f7466', '#2c463e', { lw: 0.04 }); }) : t === GRUNT ? helm(t, a, b) : helm(t, a, b, MAG, c => { cel(c, poly([[-.16, -.26], [-.22, -.42], [.06, -.4], [.12, -.3]]), b, b, { lw: 0.034 }); }),
    mid: (c, at, lean) => put(c, pad(t, a, b), ...at(-0.09, -0.46), lean), back: t === GRENADE ? (c, at, lean) => { c.save(); c.translate(...at(-0.24, -0.3)); c.rotate(lean); put(c, sprite('pack', 0.6, 0.7, 0.3, 0.35, k => { cel(k, rrect(-0.17, -0.25, 0.28, 0.46, 0.06), '#7d5a34', '#4c341e'); for (const x of [-0.1, 0.02]) cel(k, oval(x, -0.27, 0.06, 0.07), '#c23b4e', '#7a1c38', { lw: 0.03 }); })); c.restore(); } : null };
}
const shieldS = () => sprite('shield', 0.7, 1.7, 0.3, 0.85, c => { cel(c, P('M-.1-.72L.14-.66C.24-.3.24.3.14.66L-.1.72Z'), '#7f97ea', '#4453a6', { hi: '#cfe0ff', dx: 0.03 }); cel(c, rrect(-0.03, -0.42, 0.15, 0.13, 0.03), '#1c1230', '#1c1230', { lw: 0.03 }); fill(c, rrect(0, -0.39, 0.09, 0.05, 0.01), MAG); line(c, 'M-.02-.1L.12-.02L-.02.06M-.02.12L.12.2L-.02.28', 0.045, '#ffd23f'); });
export const blade = (len, col, k = 1) => (c, sh, arm, a) => { };
function katana(c, x, y, a, len, glow) { c.save(); c.translate(x, y); c.rotate(a); if (!white) { c.strokeStyle = glow; c.globalAlpha = 0.45; c.lineWidth = 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.16, 0); c.lineTo(len, 0); c.stroke(); c.globalAlpha = 1; } cel(c, P(`M.12-.035L${len - 0.12}-.04L${len} .02L.12.04Z`), white ? '#fff' : '#f4f8ff', white ? '#fff' : '#a9b6e0', { dx: 0, dy: -0.03, lw: 0.036 }); cel(c, rrect(-0.12, -0.03, 0.24, 0.065, 0.02), '#3a2440', '#22142a', { lw: 0.034 }); cel(c, rrect(0.1, -0.075, 0.04, 0.15, 0.02), '#ffd23f', '#c98b10', { lw: 0.028 }); c.restore(); }

export function soldier(c, f, v, t) {            // f: enemy, v: its view { ph, run, kick }
  const a = v.a, aim = [Math.cos(a), Math.sin(a)], S = suit(f.t), o = { run: v.run, ground: v.ground, vz: v.vz, ph: v.ph, aim, kick: v.kick, t: t + f.id };
  if (f.t === SNIPER) { o.crouch = true; o.run = false; }
  if (f.t === GRENADE) { o.aim = f.st === 4 ? [0.2, 0.98] : [0.62, 0.78]; }
  if (f.t === GRUNT) o.aim = v.run ? [0.82, -0.57] : [1, 0];
  if (f.t === BLADE) { const st = f.st; o.aim = [1, 0]; o.sword = (c, sh, arm) => { const h = st === 2 ? [sh[0] + 0.5, sh[1] + 0.1] : st === 4 ? [sh[0] - 0.22, sh[1] - 0.3] : [sh[0] - 0.12, sh[1] + 0.36]; const g = st === 2 ? 0.05 : st === 4 ? -2.4 : 2.75 + Math.sin(v.ph) * 0.1; arm(h, false); katana(c, h[0], h[1], g, 1.15, '#ff4060'); put(c, S.fist, ...h); }; if (st === 2) { o.run = false; o.ground = false; o.vz = 0; } }
  const r = person(c, S, o);
  if (f.t === SHIELD) { const open = f.st === 2; put(c, shieldS(), open ? -0.1 : 0.42, open ? -0.62 : -0.86, open ? -0.35 : f.st === 4 ? -0.12 : 0); }
  return r;
}
// ---------- machines ----------
const M1 = ['#8f8aa8', '#565074'], M2 = ['#5b5478', '#372f52'];
export function machine(c, f, v, t) {
  const a = v.a;
  if (f.t === TURRET) {
    c.save(); c.translate(0, -0.6); put(c, sprite('tbase', 1.6, 1.6, 0.8, 0.8, k => { cel(k, poly([[-.62, .6], [-.5, .1], [.5, .1], [.62, .6]]), ...M2); cel(k, oval(0, 0, 0.52), ...M1, { hi: '#d8d4f0', dx: 0.09, dy: -0.1 }); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + 0.3; fill(k, oval(Math.cos(b) * 0.41, Math.sin(b) * 0.41, 0.035), INK); } }));
    c.rotate(-a); c.translate(-(v.kick || 0) * 0.13, 0); put(c, sprite('tgun', 1.7, 0.9, 0.4, 0.45, k => { cel(k, rrect(0.2, -0.13, 0.72, 0.26, 0.05), ...M2); cel(k, rrect(0.82, -0.18, 0.2, 0.36, 0.05), '#d8465e', '#8c1f40'); cel(k, oval(0, 0, 0.3), '#d8465e', '#8c1f40', { hi: '#ff9aa8' }); })); c.restore();
    put(c, sprite('teye', 0.5, 0.5, 0.25, 0.25, k => { cel(k, oval(0, 0, 0.12), '#fff', '#ffb3d0', { lw: 0.04 }); fill(k, oval(0.02, 0, 0.06), MAG); }), 0, -0.6, 0, f.st === 4 ? 1.3 : 1); return;
  }
  if (f.t === HATCH) {
    const up = v.open; if (up > 0.03) { c.save(); c.beginPath(); c.rect(-1, -2, 2, 1.86); c.clip(); c.translate(0, (1 - up) * 0.9); c.save(); c.translate(0, -0.62); c.rotate(-a); put(c, sprite('hgun', 1.5, 0.9, 0.4, 0.45, k => { for (const y of [-0.15, 0.08]) cel(k, rrect(0.15, y, 0.62, 0.12, 0.03), ...M2, { lw: 0.045 }); cel(k, oval(0, 0, 0.32), '#e09a3c', '#94562a', { hi: '#ffd890' }); fill(k, oval(0.06, 0, 0.1), INK); fill(k, oval(0.08, -0.01, 0.055), MAG); })); c.restore(); put(c, sprite('hpost', 0.8, 0.7, 0.4, 0.4, k => cel(k, poly([[-.2, -.3], [.2, -.3], [.3, .25], [-.3, .25]]), ...M2)), 0, -0.18); c.restore(); }
    put(c, sprite('hbase', 1.8, 0.5, 0.9, 0.35, k => { cel(k, poly([[-.75, .08], [-.6, -.14], [.6, -.14], [.75, .08]]), ...M1, { hi: '#d8d4f0' }); for (const x of [-0.5, -0.25, 0, 0.25]) fill(k, poly([[x, -.1], [x + .12, -.1], [x + .2, .04], [x + .08, .04]]), '#ffc94a'); })); for (const s of [-1, 1]) { c.save(); c.translate(s * 0.55, -0.16); c.rotate(s * up * 1.9); put(c, sprite('hlid', 0.8, 0.4, 0.1, 0.2, k => cel(k, rrect(0, -0.07, 0.56, 0.12, 0.03), ...M1, { lw: 0.045 })), 0, 0, 0, -s, 1); c.restore(); } return;
  }
  if (f.t === DRONE) {
    c.save(); c.translate(0, -0.4); c.rotate(clamp((v.vx || 0) * 0.06, -0.3, 0.3)); const w = Math.sin(t * 40) * 0.5; for (const s of [-1, 1]) { c.save(); c.translate(s * 0.42, -0.16); c.scale(s, 1); c.rotate(-0.3 + w * 0.5); put(c, sprite('dwing', 0.9, 0.5, 0.05, 0.3, k => cel(k, P('M0 .04C.2-.25.55-.28.75-.2C.6-.05.35.1.03.12Z'), '#bfe8ff', '#6f9ad8', { lw: 0.04 }))); c.restore(); }
    put(c, sprite('dbody', 1.1, 1, 0.55, 0.5, k => { cel(k, poly([[-.1, .2], [-.18, .42], [0, .32], [.16, .42], [.12, .2]]), ...M2, { lw: 0.04 }); cel(k, oval(0, 0, 0.36, 0.31), '#d8465e', '#8c1f40', { hi: '#ff9aa8', dx: 0.08, dy: -0.08 }); cel(k, oval(0.1, 0.02, 0.18, 0.17), '#1c1230', '#1c1230', { lw: 0.04 }); })); fill(c, oval(0.1 + Math.cos(a) * 0.06, 0.02 - Math.sin(a) * 0.06, 0.075), white ? '#fff' : '#ffe14a'); c.restore(); return;
  }
  if (f.t === CAPSULE) {
    c.save(); c.translate(0, -0.35); for (const s of [-1, 1]) { c.save(); c.translate(-0.1, -0.12); c.rotate(-0.5 + Math.sin(t * 14) * 0.45 + (s > 0 ? 0.35 : 0)); put(c, sprite('cwing', 0.9, 0.5, 0.75, 0.3, k => cel(k, P('M0 0C-.2-.25-.5-.28-.7-.2C-.55-.08-.4-.02-.45.04C-.3.06-.15.1 0 .1Z'), '#fff', '#b9c4ee', { lw: 0.04 }))); c.restore(); } put(c, sprite('cap', 1.2, 0.8, 0.6, 0.4, k => { cel(k, rrect(-0.46, -0.24, 0.92, 0.48, 0.24), '#fff6e0', '#d6b48c', { hi: '#fff' }); k.save(); k.clip(rrect(-0.46, -0.24, 0.92, 0.48, 0.24)); cel(k, rrect(-0.5, -0.3, 0.42, 0.6, 0), '#e8253a', '#96123a', { lw: 0.04 }); k.restore(); line(k, rrect(-0.46, -0.24, 0.92, 0.48, 0.24), LW); })); put(c, badge(f.wep ?? v.wep ?? 1), 0.14, 0, 0, 0.62); c.restore(); return;
  }
  if (f.t === DUMMY) { put(c, sprite('dummy', 1.3, 2.2, 0.65, 1.95, k => { cel(k, rrect(-0.06, -0.9, 0.12, 0.9, 0.02), '#a5733f', '#6b4524'); cel(k, rrect(-0.3, -0.06, 0.6, 0.1, 0.02), '#a5733f', '#6b4524'); cel(k, oval(0, -1.05, 0.46, 0.56), '#e9c98a', '#b98a4c', { dx: 0.09, dy: -0.08 }); for (const [r, q] of [[0.3, '#e8253a'], [0.2, '#fff'], [0.1, '#e8253a']]) fill(k, oval(0.03, -1.05, r, r * 1.15), q); line(k, 'M-.2-1.5L-.1-1.38M.2-1.5L.1-1.38', 0.03, '#6b4524'); }), 0, 0, Math.sin(t * 2 + f.id) * 0.03); }
}
const LET = ['', 'R', 'S', 'L', 'H'];
export const badge = w => sprite(`badge${w}`, 0.9, 0.9, 0.45, 0.45, c => {
  if (w === 9) { cel(c, P('M0 .3C-.45 0-.3-.34-.08-.26C-.03-.24 0-.2 0-.14C0-.2.03-.24.08-.26C.3-.34.45 0 0 .3Z'), '#ff4d6d', '#b01c48', { hi: '#ffb3c0', dx: 0.07, dy: -0.06 }); return; }
  const [a, b, g] = GUNC[w] || GUNC[0]; cel(c, poly([[0, -.38], [.35, -.18], [.35, .18], [0, .38], [-.35, .18], [-.35, -.18]]), a, b, { hi: g, dx: 0.08, dy: -0.08 }); c.font = "900 .46px 'Dela Gothic One',system-ui,sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 0.11; c.strokeText(LET[w], 0, 0.02); c.fillStyle = '#fff'; c.fillText(LET[w], 0, 0.02);
});

// ================= Bosses =================
export function crab(c, f, v, t) {               // facing right
  const st = f.st, low = st === 5 || st === 6 ? 0.75 : st === 2 ? -0.25 : 0, by = -1.55 + low + Math.sin(t * 2.4) * 0.05, walk = v.ph;
  for (const [i, s] of [[0, 1], [1, 1], [2, 1], [0, 0], [1, 0], [2, 0]]) {   // six legs, far side first
    const x0 = -1.1 + i * 1.0, k = Math.sin(walk * 1.4 + i * 2.1 + s * Math.PI), fx = x0 * 1.55 + k * 0.28 + (s ? 0.2 : -0.1), fy = -Math.max(0, Math.cos(walk * 1.4 + i * 2.1 + s * Math.PI)) * 0.25 * (v.run ? 1 : 0) - (v.air || 0), kx = x0 * 1.6 + (x0 < 0 ? -0.35 : 0.35), ky = by - 0.45; limb(c, [[x0, by + 0.25], [kx, ky], [fx, fy - 0.2]], 0.26, s ? '#4a4368' : '#7a7398', '#3b3458'); limb(c, [[fx, fy - 0.35], [fx, fy - 0.08]], 0.34, s ? '#8c2f45' : '#d8465e', '#8c1f40');
  }
  c.save(); c.translate(0, by); put(c, sprite('crabbody', 5.4, 3.2, 2.7, 1.9, k => {
    cel(k, P('M-2.1 .35C-2.3-.5-1.5-1.15 0-1.15C1.4-1.15 2.2-.6 2.15.2L1.7.62L-1.6.66Z'), '#c93a54', '#7c1c40', { dx: 0.16, dy: -0.2, lw: 0.075, hi: '#ff8a96' }); cel(k, P('M-1.9.3L2.05.2L1.65.62L-1.6.66Z'), '#5b5478', '#372f52', { lw: 0.06 }); cel(k, P('M-1.3-.86C-.9-1.35-.2-1.4.1-1.12L-.1-.5L-1.2-.4Z'), '#e8e4f4', '#a49cc4', { lw: 0.06 }); for (const x of [-1.5, -1.1, 1.2, 1.6]) fill(k, oval(x, 0.1, 0.06), INK); line(k, 'M-.1-.5L.5-1.1M.2-.2L1.7-.35', 0.04, '#7c1c40');
    cel(k, P('M1.0-.55C1.5-.62 1.95-.4 2.02-.02L1.3.12L.86-.14Z'), '#1c1230', '#1c1230', { lw: 0.06 }); for (const [x, y] of [[1.25, -0.28], [1.6, -0.2]]) { fill(k, oval(x, y, 0.13, 0.1, 0.2), '#ffe14a'); fill(k, oval(x + 0.03, y, 0.05), '#fff'); } line(k, 'M1.08-.5L1.42-.4M1.52-.38L1.84-.26', 0.06, '#e8e4f4');
  })); const pulse = 1 + Math.sin(t * 6) * 0.1; put(c, sprite('core', 1, 1, 0.5, 0.5, k => { cel(k, oval(0, 0, 0.36), '#5fe6ff', '#1f7fc0', { hi: '#fff', lw: 0.07 }); fill(k, oval(0.05, -0.06, 0.14), '#fff'); }), -0.2, -0.15, 0, pulse);
  c.save(); c.translate(-0.5, -1.15); c.rotate(-(st === 1 ? v.a : 0.35)); c.translate(-(v.kick || 0) * 0.25, 0); put(c, sprite('cannon', 3, 1.4, 0.8, 0.7, k => { cel(k, rrect(0.1, -0.26, 1.5, 0.52, 0.08), '#5b5478', '#372f52', { lw: 0.065 }); cel(k, rrect(1.4, -0.36, 0.4, 0.72, 0.08), '#d8465e', '#8c1f40', { lw: 0.065 }); cel(k, oval(0, 0, 0.52), '#8f8aa8', '#565074', { lw: 0.07, hi: '#d8d4f0', dx: 0.1, dy: -0.12 }); line(k, 'M.5-.24L.5.24M.8-.24L.8.24', 0.04); })); c.restore();
  if (st === 4) for (const x of [-1.3, -0.95, -0.6]) put(c, sprite('pod', 0.5, 0.6, 0.25, 0.5, k => cel(k, P('M-.13.05L-.13-.25L0-.42L.13-.25L.13.05Z'), '#ffb020', '#b8661a', { lw: 0.045 })), x, -1.1);
  c.restore(); const cl = st === 2 ? -0.9 : st === 6 ? 0.35 : Math.sin(t * 2) * 0.12; for (const s of [0, 1]) { c.save(); c.translate(1.55 + s * 0.25, by + 0.15); c.rotate(cl + s * 0.2 - 0.1); limb(c, [[0, 0], [0.55, 0.2]], 0.3, '#7a7398', '#3b3458'); put(c, sprite('claw', 1.6, 1.3, 0.3, 0.65, k => { cel(k, P('M0-.25C.4-.55 1-.4 1.15.02C.8-.1.6-.08.45.05Z'), '#e84c62', '#8c1f40', { lw: 0.06, hi: '#ff9aa8' }); cel(k, P('M0 .22C.3.42.8.4 1.02.12C.75.12.55.1.4.0L.02-.05Z'), '#c93a54', '#7c1c40', { lw: 0.06 }); }), 0.6, 0.2, 0); c.restore(); }
}
const VL = { leg: ['#e8eaf6', '#9aa0c8'], arm: ['#e8eaf6', '#9aa0c8'], fore: ['#2b2f58', '#181a38'], legW: 0.17, armW: 0.14, neck: ['#f2d3c4', '#b88a8a'] };
function voltParts() {
  if (VL.torso) return VL; VL.boot = boot('v', '#2b2f58', '#181a38'); VL.fist = fist('v', '#ffd23f', '#c98b10'); VL.gun = null;
  VL.torso = sprite('vt', 0.95, 1.1, 0.48, 0.75, c => { cel(c, P('M-.18-.54L.18-.54L.2.2L.06.05L-.02.24L-.22.2Z'), '#f4f6ff', '#a2a8d4', { hi: '#fff' }); cel(c, P('M-.02-.54L.12-.54L.1-.1L.0-.1Z'), '#2b2f58', '#181a38', { lw: 0.034 }); line(c, 'M.05-.48L.02-.36L.08-.36L.04-.2', 0.034, '#ffe14a'); line(c, 'M-.16-.5L-.18.16M.17-.5L.18.14', 0.026, '#ffd23f'); cel(c, P('M-.18-.08L.18-.08L.18.0L-.18.0Z'), '#ffd23f', '#c98b10', { lw: 0.03 }); });
  VL.head = m => sprite(`vh${m}`, 1.5, 1.3, 0.92, 0.85, c => { hairShape(c, [[.2, -.18], [.32, -.42], [.12, -.38], [.06, -.62], [-.08, -.42], [-.3, -.6], [-.26, -.38], [-.58, -.44], [-.38, -.24], [-.7, -.14], [-.38, -.06], [-.6, .16], [-.28, .08], [-.34, .3], [-.12, .12], [-.1, -.1]], ['#eef2ff', '#9aa6e0']); cel(c, FACE, '#f2d3c4', '#b88a8a', { dx: 0.055, dy: -0.03 }); eyes(c, '#ffe14a', m); cel(c, P('M-.02-.13L.13-.13L.15.05L.05.17L-.06.1Z'), '#ffd23f', '#b87f12', { lw: 0.034 }); fill(c, 'M.02-.04L.12-.02L.1.03L.03.02Z', '#ff3030'); hairShape(c, [[-.21, -.16], [-.14, .02], [-.07, -.12], [.05, -.2], [.12, -.08], [.17, -.2], [.25, -.04], [.27, -.22], [.12, -.36], [-.12, -.34]], ['#eef2ff', '#9aa6e0']); });
  return VL;
}
export function general(c, f, v, t) {
  const st = f.st, L = voltParts(), o = { run: v.run && st === 0, ground: !v.air && st !== 2 && st !== 5 && st !== 6, vz: st === 6 ? -10 : 2, ph: v.ph, aim: [1, 0], t, mood: st ? 1 : 0, noGun: true, crouch: st === 1 };
  const g = st === 1 ? -2.7 : st === 2 ? 0.02 : st === 3 ? -2.2 : st === 4 ? 0.5 : st === 5 ? -1.5 : st === 6 ? 1.5 : st === 7 ? -1.57 : 2.6 + Math.sin(t * 2) * 0.06, off = st === 1 ? [-0.3, -0.05] : st === 2 ? [0.5, 0.05] : st === 3 ? [-0.2, -0.32] : st === 4 ? [0.42, 0.2] : st === 5 || st === 7 ? [0.14, -0.5] : st === 6 ? [0.3, 0.3] : [-0.16, 0.38];
  o.sword = (c, sh, arm) => { const h = [sh[0] + off[0], sh[1] + off[1]]; arm(h, false); katana(c, h[0], h[1], g, 1.5, '#ffe14a'); put(c, L.fist, ...h); }; c.save(); c.scale(1.36, 1.36); const r = person(c, L, o); c.restore(); r.neck = r.neck.map(q => q * 1.36); r.hip = r.hip.map(q => q * 1.36); return r;
}
export function titan(c, f, v, t) {              // faces left; drawn unmirrored
  const st = f.st, b = Math.sin(t * 1.3) * 0.08, open = st === 1 || st === 2; c.save(); c.translate(0.2, b);
  put(c, sprite('tibody', 7, 8.5, 3.4, 8, k => {
    cel(k, P('M-1.9 .4L-2.3-2.2L-1.3-3.6L2.8-3.9L3.4.4Z'), '#4a4368', '#2b2444', { lw: 0.09, dx: -0.2, dy: -0.25 }); cel(k, P('M-2.2-3.1C-2.6-4.4-1.4-5.1-.4-4.9L3-4.7L3.3-2.6L-.6-2.4Z'), '#b83a5a', '#6e1a40', { lw: 0.09, dx: -0.2, dy: -0.25, hi: '#ff7f96' }); cel(k, P('M-1.9-2.2L-.4-2.1L-.2-.6L-1.7-.7Z'), '#8f8aa8', '#565074', { lw: 0.07, dx: -0.1 }); cel(k, oval(1.5, -4.5, 1.35, 1.2), '#c94468', '#74203f', { lw: 0.09, dx: -0.2, dy: -0.25, hi: '#ff9ab0' }); for (const [x, y] of [[0.8, -3.5], [2.6, -3.4], [0.2, -1.2], [2.2, -1]]) fill(k, oval(x, y, 0.1), INK); line(k, 'M.3-2.4L.6.3M1.8-2.5L2 .3', 0.05, '#2b2444'); for (const y of [-1.9, -1.55, -1.2]) line(k, `M-1.6 ${y}L-.5 ${y + 0.05}`, 0.06, '#372f52');
  })); put(c, sprite('ticore', 1.8, 1.8, 0.9, 0.9, k => { cel(k, oval(0, 0, 0.66), '#2b2444', '#1a1430', { lw: 0.08 }); cel(k, oval(0, 0, 0.48), '#ffb020', '#d8441c', { lw: 0.05, hi: '#fff3a8' }); fill(k, oval(-0.08, -0.08, 0.2), '#fff3c8'); }), -1.35, -3.4, 0, open ? 1.15 + Math.sin(t * 22) * 0.05 : 0.95);
  c.save(); c.translate(-0.75, -4.75); c.rotate(st === 2 ? 0.14 : Math.sin(t * 0.9) * 0.04); put(c, sprite('tihead', 2.6, 2.8, 1.4, 2.2, k => {
    cel(k, poly([[-.2, -1.1], [.1, -2.05], [.4, -1.15]]), '#ffd23f', '#c98b10', { lw: 0.07 }); cel(k, P('M-.95-.35C-1.05-1.05-.5-1.4.1-1.35C.75-1.3.95-.8.85-.1L.4.35L-.6.4L-.85.05Z'), '#e8e4f4', '#9a92c0', { lw: 0.085, dx: -0.12, dy: -0.16, hi: '#fff' }); cel(k, P('M-1.0-.62L-.1-.55L-.12-.2L-.9-.22Z'), '#1c1230', '#1c1230', { lw: 0.05 }); fill(k, 'M-.92-.5L-.5-.46L-.55-.3L-.84-.3Z', '#ff3d5e'); fill(k, 'M-.38-.45L-.18-.44L-.2-.3L-.42-.3Z', '#ff3d5e'); fill(k, 'M-.8-.45L-.7-.44L-.72-.36L-.79-.36Z', '#fff'); line(k, 'M-1.02-.68L-.5-.58L-.1-.62', 0.08); cel(k, P('M-.75.0L-.2.02L-.25.38L-.6.38Z'), '#8f8aa8', '#565074', { lw: 0.05 }); line(k, 'M-.6.05L-.57.34M-.45.05L-.44.35M-.32.05L-.33.35', 0.035);
  })); if (st === 2) { fill(c, oval(-0.75, -0.4, 0.3 + Math.sin(t * 40) * 0.05), 'rgba(255,90,120,.5)'); } c.restore(); c.restore();
}
export const bigFist = (c, f, t) => put(c, sprite('bigfist', 2.8, 2.6, 1.4, 1.75, k => { cel(k, P('M-.95-.9C-.9-1.5.8-1.55.95-.95L1.02-.2C1 .5-.95.55-1.02-.15Z'), '#c94468', '#74203f', { lw: 0.085, dx: 0.12, dy: -0.18, hi: '#ff9ab0' }); for (const x of [-0.72, -0.24, 0.24, 0.7]) cel(k, rrect(x - 0.24, -0.28, 0.47, 0.72, 0.16), '#e8e4f4', '#9a92c0', { lw: 0.065 }); cel(k, rrect(-0.6, -1.55, 1.2, 0.4, 0.08), '#5b5478', '#372f52', { lw: 0.065 }); }), 0, -0.45, f.st === 1 ? Math.sin(t * 50) * 0.05 : 0);
export const flames = (c, t, k = 1) => { for (const [s, q] of [[1, '#ff5a2c'], [0.65, '#ffd23f'], [0.32, '#fff']]) { const l = (0.7 + Math.sin(t * 40) * 0.15) * s * k; fill(c, P(`M${-0.18 * s} 0Q${-0.2 * s} ${l * 0.5} 0 ${l}Q${0.2 * s} ${l * 0.5} ${0.18 * s} 0Z`), q); } };
