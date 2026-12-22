// Impact frames, cel explosions, speed lines and shouted sound effects. Positions are world metres, y up.
import { INK, poly, oval, LW } from './art.js';
const TAU = Math.PI * 2, rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)]; const list = []; export let quality = 1; export const setQuality = q => { quality = q; };
const add = o => { if (list.length < 320) list.push(Object.assign({ t: 0, life: 0.3, vx: 0, vy: 0, g: 0, drag: 0, rot: 0, vr: 0 }, o)); }; const n = k => Math.max(1, Math.round(k * quality));
export const clear = () => { list.length = 0; };
const starPath = (r, q, k, o = 0) => poly(Array.from({ length: k * 2 }, (_, i) => { const a = i / k / 2 * TAU + o, l = i % 2 ? r * q : r * (i % 4 ? 0.8 : 1); return [Math.cos(a) * l, Math.sin(a) * l]; })); const STARS = [0, 1, 2, 3].map(i => starPath(1, 0.42, 7 + i, i)), SPIKE = [0, 1].map(i => starPath(1, 0.2, 4 + i * 2, i));
export const star = (x, y, r, cols, life = 0.12, o = {}) => add({ k: 'star', x, y, r, cols, life, rot: rr(0, 6), p: pick(STARS), ...o });
export const puff = (x, y, r, col, o = {}) => add({ k: 'puff', x, y, r, col, life: rr(0.35, 0.7), vx: rr(-1, 1), vy: rr(0.5, 2), drag: 2, ...o });
export const ring = (x, y, r, col, life = 0.3, w = 0.16) => add({ k: 'ring', x, y, r, col, life, w });
export const spark = (x, y, a, v, col, o = {}) => add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col, life: rr(0.14, 0.3), drag: 3, l: 0.06, ...o });
export const word = (x, y, text, col, size = 0.8) => add({ k: 'word', x, y, text, col, size, life: 0.6, rot: rr(-0.25, 0.1), vy: 1.2 });
export const bit = (x, y, draw, o = {}) => add({ k: 'bit', x, y, draw, life: 1, g: 26, vr: rr(-12, 12), ...o });
export function hit(x, y, a, col = '#ffe14a', big = 1) { star(x, y, 0.42 * big, ['#fff', col], 0.08, { p: pick(SPIKE) }); for (let i = n(3 * big); i > 0; i--) spark(x, y, a + Math.PI + rr(-0.8, 0.8), rr(4, 11), col); }
export function clang(x, y, a) { star(x, y, 0.34, ['#fff', '#8fd0ff'], 0.07, { p: SPIKE[0] }); for (let i = n(4); i > 0; i--) spark(x, y, a + Math.PI + rr(-1.1, 1.1), rr(5, 10), '#cfe8ff'); }
export function boom(x, y, s = 1, words) {
  star(x, y, 1.5 * s, ['#fff', '#ffe14a', '#ff7a1c'], 0.15); ring(x, y, 2 * s, '#fff', 0.26, 0.2 * s); for (let i = n(8 * s + 3); i > 0; i--) { const a = rr(0, TAU), v = rr(1.5, 6) * s; puff(x + Math.cos(a) * 0.3 * s, y + Math.sin(a) * 0.3 * s, rr(0.24, 0.52) * s, pick(['fire', 'fire', 'ash']), { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, drag: 4, life: rr(0.35, 0.75) }); } for (let i = n(7); i > 0; i--) spark(x, y, rr(0, TAU), rr(7, 16), '#ffd23f', { life: rr(0.2, 0.4) }); if (words) word(x, y + s, pick(words), '#ffe14a', 0.9 * s);
}
export const dust = (x, y, d = 0, k = 2) => { for (let i = n(k); i > 0; i--) puff(x + rr(-0.15, 0.15), y + 0.08, rr(0.09, 0.18), 'dust', { vx: -d * rr(0.5, 2) + rr(-0.5, 0.5), vy: rr(0.3, 1), life: rr(0.25, 0.4) }); };
export const muzzle = (x, y, a, col) => add({ k: 'flash', x, y, rot: a, col, life: 0.055, r: rr(0.42, 0.62) });
export const bolt = (x, y0, y1, col = '#ffe14a', w = 0.3) => add({ k: 'bolt', x, y: y0, y1, col, w, life: 0.24, pts: Array.from({ length: 9 }, (_, i) => i && i < 8 ? rr(-0.45, 0.45) : 0) });
export const shard = (x, y, s) => add({ k: 'shard', x, y, r: s, life: 0.75, vy: -26, stop: y - 7 });
const PUFF = { fire: ['#ffb02c', '#f0561c', '#6a3a4c'], ash: ['#8c7f94', '#564a66', '#40364e'], dust: ['#f4ead0', '#c9b896', '#c9b896'], ice: ['#e6fbff', '#8fd8ff', '#8fd8ff'], soul: ['#c8ffe6', '#58d8a8', '#8a5cd8'], smoke: ['#e8e4f0', '#a9a2bd', '#a9a2bd'] };
export function draw(c, dt, sx, sy, S) {         // sx(x), sy(y): world to screen
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]; p.t += dt; if (p.t >= p.life) { list.splice(i, 1); continue; } const f = p.t / p.life, d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const X = sx(p.x), Y = sy(p.y); if (X < -200 || X > c.canvas.width + 200) continue;
    if (p.k === 'spark') { c.strokeStyle = p.col; c.lineWidth = S * 0.07 * (1 - f * 0.6); c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - p.vx * p.l * S, Y + p.vy * p.l * S); c.stroke(); continue; }
    if (p.k === 'ring') { c.strokeStyle = p.col; c.lineWidth = S * p.w * (1 - f); c.beginPath(); c.arc(X, Y, S * p.r * (0.25 + 0.75 * (1 - (1 - f) ** 3)), 0, TAU); c.stroke(); continue; }
    if (p.k === 'bolt') { const y1 = sy(p.y1), P2 = new Path2D(); p.pts.forEach((o, j) => { const yy = Y + (y1 - Y) * j / 8, xx = X + o * S; j ? P2.lineTo(xx, yy) : P2.moveTo(xx, yy); }); c.lineJoin = 'miter'; for (const [w, q] of [[2.4, INK], [1.7, p.col], [0.7, '#fff']]) { c.strokeStyle = q; c.lineWidth = S * p.w * w * (1 - f * 0.7); c.stroke(P2); } continue; }
    c.save(); c.translate(X, Y); c.rotate(p.k === 'flash' ? -p.rot : p.rot);
    if (p.k === 'star') { const g = 0.7 + f * 0.5; p.cols.slice().reverse().forEach((q, j, a) => { c.save(); const r = p.r * S * g * (1 - (a.length - 1 - (a.length - 1 - j)) * 0.24); c.scale(r, r); if (!j) { c.strokeStyle = INK; c.lineWidth = LW * 1.8 / (p.r * g); c.lineJoin = 'round'; c.stroke(p.p); } c.fillStyle = q; c.fill(p.p); c.restore(); }); }
    else if (p.k === 'puff') { const [a, b, e] = PUFF[p.col], r = p.r * S * (f < 0.25 ? 0.6 + f * 1.6 : 1 - (f - 0.25) * 1.15); if (r > 0.5) { const late = f > 0.45; c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r + S * LW * 0.75, 0, TAU); c.fill(); c.fillStyle = late ? e : b; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.rotate(-p.rot); c.fillStyle = late ? b : a; c.beginPath(); c.arc(r * 0.16, -r * 0.2, r * 0.74, 0, TAU); c.fill(); } }
    else if (p.k === 'flash') { const r = p.r * S; c.lineJoin = 'round'; const q = new Path2D(`M0 0L${r * 0.3} ${-r * 0.34}L${r * 0.5} ${-r * 0.14}L${r * 1.25} 0L${r * 0.5} ${r * 0.14}L${r * 0.3} ${r * 0.34}Z`); c.strokeStyle = INK; c.lineWidth = S * LW * 1.5; c.stroke(q); c.fillStyle = p.col; c.fill(q); c.scale(0.6, 0.6); c.fillStyle = '#fff'; c.fill(q); }
    else if (p.k === 'word') { const g = f < 0.15 ? 0.4 + f * 5 : f > 0.8 ? 1 - (f - 0.8) * 4 : 1.1; c.scale(g, g); c.font = `900 ${p.size * S}px 'Dela Gothic One',system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = S * p.size * 0.26; c.strokeText(p.text, 0, 0); c.strokeStyle = '#fff'; c.lineWidth = S * p.size * 0.12; c.strokeText(p.text, 0, 0); c.fillStyle = p.col; c.fillText(p.text, 0, 0); }
    else if (p.k === 'shard') { if (p.y < p.stop) { p.vy = 0; p.y = p.stop; } const r = p.r * S * (f > 0.75 ? 1 - (f - 0.75) * 4 : 1); const q = poly([[0, r], [-r * 0.26, -r * 0.2], [0, -r * 0.9], [r * 0.26, -r * 0.2]]); c.strokeStyle = INK; c.lineWidth = S * 0.09; c.lineJoin = 'round'; c.stroke(q); c.fillStyle = '#5fc8ff'; c.fill(q); c.fillStyle = '#e6fbff'; c.fill(poly([[0, r], [0, -r * 0.9], [r * 0.26, -r * 0.2]])); }
    else if (p.k === 'bit') { c.scale(S, S); if (f > 0.7 && Math.floor(p.t * 20) % 2) { c.restore(); continue; } p.draw(c); }
    c.restore();
  }
}
// Speed lines rushing in from the screen's edge, as in a big panel.
export function speedLines(c, W, H, t, a, col = '#fff', cx = W / 2, cy = H / 2) { c.save(); c.globalAlpha = a; c.fillStyle = col; const R = Math.hypot(W, H), s = Math.floor(t * 24); for (let i = 0; i < 46; i++) { const h = Math.sin((i * 127.1 + s * 311.7)) * 43758.5, r = h - Math.floor(h), q = i / 46 * TAU + r * 0.13, r0 = R * (0.3 + r * 0.16), w = 0.006 + r * 0.02; c.beginPath(); c.moveTo(cx + Math.cos(q) * r0, cy + Math.sin(q) * r0); c.lineTo(cx + Math.cos(q - w) * R, cy + Math.sin(q - w) * R); c.lineTo(cx + Math.cos(q + w) * R, cy + Math.sin(q + w) * R); c.fill(); } c.restore(); }
