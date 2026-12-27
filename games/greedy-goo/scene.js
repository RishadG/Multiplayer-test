// The cave. Rock is drawn in square pieces straight from the generated shape, so a cave-in only redraws the pieces it touches.
import { look, seededRandom, pointAt, SHUT } from './rules.js';
const TAU = Math.PI * 2, STEP = 0.25, SIZE = 12, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const THEMES = [
  { rock: ['#16302f', '#1f4643', '#2f6a5c'], rim: '#a6e35c', ink: '#0b1a1c', far: ['#4f8f86', '#2f6166'], deco: '#6fb7a4', glow: '#d9ff8f', plant: 'moss' },
  { rock: ['#3b1a1c', '#59282a', '#8a3f38'], rim: '#ffb27a', ink: '#1f0c10', far: ['#c07a5c', '#8a4a48'], deco: '#dc9a74', glow: '#ffe0a0', plant: 'stone' },
  { rock: ['#17213f', '#22335f', '#365290'], rim: '#a9e6ff', ink: '#0c1226', far: ['#6d8fc4', '#3f5a95'], deco: '#8fb2e0', glow: '#e0f6ff', plant: 'crystal' },
  { rock: ['#2c1838', '#432452', '#6a3a78'], rim: '#ff9ed0', ink: '#170b20', far: ['#a372ad', '#6b4680'], deco: '#c495cc', glow: '#ffd6f2', plant: 'shroom' },
];
const hash = (x, y) => { const h = Math.imul(x * 374761393 + y * 668265263 ^ 0x5bf03635, 1274126177); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t; };
export function makeScene(cave, kind) {
  const Th = THEMES[kind % 4], parts = new Map(); let px = 48, tick = 0;
  const open = (x, z) => Math.max(look(cave, x, z).room, z);                 // above the ground is open air
  function build(gx, gz) {
    const n = SIZE / STEP, F = new Float32Array((n + 1) * (n + 1)), x0 = gx * SIZE, z0 = gz * SIZE; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * STEP, z = z0 + j * STEP; F[j * (n + 1) + i] = open(x, z); }
    const k = document.createElement('canvas'), w = k.width = k.height = Math.round(SIZE * px) + 2, c = k.getContext('2d'); c.fillStyle = Th.rock[0]; c.fillRect(0, 0, w, w); const u = STEP * px;
    for (let i = 0; i < 9; i++) { const a = hash(gx * 31 + i, gz * 17) * SIZE, b = hash(gx * 13, gz * 29 + i) * SIZE, r = 0.25 + hash(i, gx + gz) * 0.5; c.fillStyle = Th.rock[1]; c.globalAlpha = 0.4; c.beginPath(); c.ellipse(a * px, b * px, r * px, r * 0.6 * px, i, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const band = (level, amp, freq) => {                                     // fills everywhere with more room than `level`
      c.beginPath(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, f = (q, a, b) => F[q] - level + (amp ? (noise((x0 + a * STEP) * freq, (z0 + b * STEP) * freq) - 0.5) * amp : 0), A = f(o, i, j), B = f(o + 1, i + 1, j), C = f(o + n + 2, i + 1, j + 1), D = f(o + n + 1, i, j + 1); if (A <= 0 && B <= 0 && C <= 0 && D <= 0) continue; const X = i * u, Y = w - 2 - j * u;
        if (A > 0 && B > 0 && C > 0 && D > 0) { let e = i; while (e + 1 < n && [0, 1, n + 1, n + 2].every(q => F[j * (n + 1) + e + 1 + q] - level - amp > 0)) e++; const q = (e - i + 1) * u; c.moveTo(X, Y); c.lineTo(X + q, Y); c.lineTo(X + q, Y - u); c.lineTo(X, Y - u); c.closePath(); i = e; continue; }
        const P = [[X, Y, A], [X + u, Y, B], [X + u, Y - u, C], [X, Y - u, D]]; let first = true; for (let q = 0; q < 4; q++) { const [ax, ay, a] = P[q], [bx, by, b] = P[(q + 1) % 4], add = (x, y) => { first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }; if (a > 0) add(ax, ay); if (a > 0 !== b > 0) { const t = a / (a - b); add(ax + (bx - ax) * t, ay + (by - ay) * t); } } c.closePath(); }
      c.fill(); };
    c.fillStyle = Th.rock[1]; band(-1.25, 0.8, 0.8); c.fillStyle = Th.rock[2]; band(-0.5, 0.36, 1.3); c.fillStyle = Th.rim; band(-0.17, 0.12, 1.9); c.fillStyle = Th.ink; band(-0.055, 0.05, 2.3);
    c.globalCompositeOperation = 'destination-out'; band(0, 0.05, 2.3); c.globalCompositeOperation = 'source-over';
    grow(c, x0, z0, F, n, w); return k;
  }
  function grow(c, x0, z0, F, n, w) {                                         // small things on floors and ceilings
    const at = (i, j) => F[j * (n + 1) + i]; for (let i = 2; i < n - 1; i += 2) for (let j = 1; j < n; j++) {
      const a = at(i, j), b = at(i, j + 1), X = i * STEP * px, wx = Math.round((x0 + i * STEP) * 4), wz = Math.round((z0 + j * STEP) * 4), h = hash(wx, wz); if (a <= 0 === b <= 0) continue; const Y = w - 2 - (j + a / (a - b)) * STEP * px, floor = b > 0, z = z0 + j * STEP; c.save(); c.translate(X, Y); if (!floor) c.scale(1, -1);
      if (z > -0.6 && floor) { if (h < 0.5) { c.strokeStyle = '#8fd34a'; c.lineWidth = px * 0.07; c.lineCap = 'round'; for (const q of [-0.12, 0, 0.13]) { c.beginPath(); c.moveTo(q * px, 0); c.quadraticCurveTo(q * px, -px * 0.2, q * 2 * px, -px * (0.25 + h * 0.3)); c.stroke(); } } }
      else if (h < 0.17) plant(c, floor, h / 0.17); c.restore(); } }
  function plant(c, floor, h) { const s = px * (0.2 + h * 0.24); c.lineJoin = 'round'; c.strokeStyle = Th.ink; c.lineWidth = px * 0.06; const tri = (x, a, b, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - a, px * 0.08); c.lineTo(x + a * 0.2, -b); c.lineTo(x + a, px * 0.08); c.closePath(); c.stroke(); c.fill(); };
    if (Th.plant === 'crystal') { tri(-s * 0.3, s * 0.22, s * 0.7, '#7fc4f0'); tri(s * 0.12, s * 0.28, s * 1.15, '#b9ecff'); tri(s * 0.45, s * 0.18, s * 0.6, '#8fd0f5'); }
    else if (Th.plant === 'shroom' && floor) { c.fillStyle = '#ffe6f4'; c.beginPath(); c.roundRect(-s * 0.13, -s * 0.6, s * 0.26, s * 0.7, s * 0.1); c.stroke(); c.fill(); c.fillStyle = h > 0.5 ? '#ff7fc0' : '#8fe0d0'; c.beginPath(); c.arc(0, -s * 0.55, s * 0.5, Math.PI, 0); c.closePath(); c.stroke(); c.fill(); }
    else if (Th.plant === 'moss') { c.strokeStyle = floor ? '#a6e35c' : '#6fae4a'; c.lineCap = 'round'; c.lineWidth = px * 0.075; for (const q of floor ? [-0.3, 0, 0.3] : [-0.15, 0.2]) { c.beginPath(); c.moveTo(q * s, 0); c.quadraticCurveTo(q * s * 1.2, -s * 0.5, q * s * (floor ? 2.2 : 0.8), -s * (floor ? 0.8 : 1.5) * (0.7 + h * 0.5)); c.stroke(); } }
    else { tri(0, s * 0.3, s * (floor ? 0.6 : 1.1), Th.rock[2]); tri(s * 0.4, s * 0.2, s * 0.5, Th.rock[2]); } }
  return {
    theme: Th, setScale(S) { const p = clamp(Math.round(S), 24, 64); if (Math.abs(p - px) > 5) { px = p; parts.clear(); } },
    dirty(x, z, r = 4) { for (const [k, p] of parts) if (x > p.gx * SIZE - r && x < (p.gx + 1) * SIZE + r && z > p.gz * SIZE - r && z < (p.gz + 1) * SIZE + r) parts.delete(k); },
    draw(c, sx, sy, S, x0, x1, z0, z1) { tick++; for (let gx = Math.floor(x0 / SIZE); gx <= Math.floor(x1 / SIZE); gx++) for (let gz = Math.floor(z0 / SIZE); gz <= Math.floor(z1 / SIZE); gz++) { const k = gx * 1000 + gz; let p = parts.get(k); if (!p) parts.set(k, p = { gx, gz, img: build(gx, gz) }); p.used = tick; const X = Math.floor(sx(gx * SIZE)), Y = Math.floor(sy((gz + 1) * SIZE)); c.drawImage(p.img, 0, 0, p.img.width - 2, p.img.height - 2, X, Y, Math.floor(sx((gx + 1) * SIZE)) - X, Math.floor(sy(gz * SIZE)) - Y); } if (parts.size > 14) for (const [k, p] of parts) if (tick - p.used > 90) { parts.delete(k); break; } },
    back(c, W, H, cam, S, t, dark) {                                          // the hollow behind: two hazy layers that slide at their own speed
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, Th.far[0]); g.addColorStop(1, Th.far[1]); c.fillStyle = g; c.fillRect(0, 0, W, H); const top = H / 2 + cam.z * S; if (top > 0) { const q = c.createLinearGradient(0, top - 6 * S, 0, top); q.addColorStop(0, '#8fd8ff'); q.addColorStop(1, '#fff2c4'); c.fillStyle = q; c.fillRect(0, 0, W, top); }
      c.save(); c.beginPath(); c.rect(0, Math.max(0, top), W, H); c.clip(); for (const [par, tall, a] of [[0.25, 5.5, 0.2], [0.5, 4, 0.3]]) { const w = 3.6 * S, off = -cam.x * par * S, i0 = Math.floor(-off / w) - 1; c.fillStyle = Th.deco; for (let i = i0; i < i0 + W / w + 3; i++) for (const row of [0, 1]) { const h = hash(i, row + par * 40), y = ((row * 8 + h * 5) * S + cam.z * par * S) % (H * 1.6), X = off + (i + h * 0.6) * w, yy = (y + H * 1.6) % (H * 1.6) - H * 0.2, r = S * (0.7 + h * 1.1); c.globalAlpha = a * 0.5; c.beginPath(); c.moveTo(X - r, yy + r * tall * 0.5); c.quadraticCurveTo(X - r * 0.2, yy, X, yy - r * tall * 0.4); c.quadraticCurveTo(X + r * 0.2, yy, X + r, yy + r * tall * 0.5); c.quadraticCurveTo(X, yy + r * tall * 0.62, X - r, yy + r * tall * 0.5); c.fill(); } } c.restore(); c.globalAlpha = 1; },
  };
}
// Boulders jammed where a route has fallen in, drawn on top so it reads as rubble.
export function rubble(c, e, sx, sy, S, Th) { if (e.k === e.base) return; const rnd = seededRandom(e.i * 977 + 5), [x, z] = pointAt(e, e.mid), [x2, z2] = pointAt(e, e.mid + 0.4), a = Math.atan2(z2 - z, x2 - x), R = [1.7, 0.765, 0.45][e.base], gap = Math.max(0, [1.7, 0.765, 0.45, 0][e.k]); c.lineJoin = 'round'; for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) { const d = e.k === SHUT ? side * R * 0.4 : side * (gap + 0.34), px = x + Math.cos(a) * i * 0.55 - Math.sin(a) * d, pz = z + Math.sin(a) * i * 0.55 + Math.cos(a) * d, r = (0.3 + rnd() * 0.22) * Math.max(0.85, Math.min(1.5, R)); c.save(); c.translate(sx(px), sy(pz)); c.rotate(rnd() * 6); c.beginPath(); for (let q = 0; q < 6; q++) { const b = q / 6 * TAU, l = r * S * (0.82 + rnd() * 0.3); c.lineTo(Math.cos(b) * l, Math.sin(b) * l); } c.closePath(); c.strokeStyle = Th.ink; c.lineWidth = S * 0.09; c.stroke(); c.fillStyle = Th.rock[2]; c.fill(); c.fillStyle = Th.rock[1]; c.beginPath(); c.ellipse(r * S * 0.2, r * S * 0.25, r * S * 0.55, r * S * 0.4, 0, 0, TAU); c.fill(); c.restore(); } }
