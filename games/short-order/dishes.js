// How the food of the burger, pizza and rasam menus looks. Each part is added to a Model from food.js; nothing here moves.
import * as THREE from 'three';
import * as R from './rules.js';
const RAW = new Set([R.RAW_PATTY, R.POTATO, R.CHIPS, R.DOUGH, R.MUSHROOM, R.MASALA, R.RAW_RICE]), TAU = Math.PI * 2;
const OWN = R.BUN | R.PATTY | R.LETTUCE | R.FRIES | R.BASE | R.CUT_MUSHROOM | R.CORN | R.GROUND | R.WATER | R.RASAM | R.FLAVOUR | R.RICE | R.GHEE;
export const isNew = item => RAW.has(item) || !!(item & OWN);
const spread = (n, r, f) => { for (let k = 0; k < n; k++) { const a = k * 2.4 + 0.5, d = r * Math.sqrt((k + 0.5) / n); f(Math.sin(a) * d, Math.cos(a) * d, k); } };      // n things spread evenly over a disc

const halfNut = (M, x, y, z, r) => M.add(new THREE.SphereGeometry(r, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#6d4526', x, y, z, 0.3, 0, 0, 1, 0.85, 1).cyl(r, r, 0.02, '#ffffff', x, y, z, 0.3).cyl(r * 0.66, r * 0.66, 0.026, '#dfe8ec', x, y, z, 0.3);
const bowl = (M, x, y, z, r, inside, c = '#c3cfd4') => { M.cyl(r, r * 0.68, r * 0.62, c, x, y + r * 0.31, z).cyl(r * 0.88, r * 0.88, 0.02, inside, x, y + r * 0.62, z); return y + r * 0.63; };
const fries = (M, x, y, z, c, n = 13, s = 1) => { for (let k = 0; k < n; k++) { const a = k * 2.4, up = k % 3; M.box(0.045 * s, 0.045 * s, 0.24 * s, k % 4 ? c : '#fff0a8', x + Math.sin(a) * 0.06 * s, y + 0.03 + up * 0.05 * s, z + Math.cos(a) * 0.07 * s, (k % 5 - 2) * 0.13, k * 0.9, 0); } };
const patty = (M, x, y, z, c = '#7a4022', d = '#5c2d17', s = 1) => { M.cyl(0.2 * s, 0.19 * s, 0.07, c, x, y + 0.035, z); for (const a of [-0.09, 0, 0.09]) M.box(0.022, 0.012, 0.3 * s, d, x + a, y + 0.072, z, 0, 0.4, 0); };
const leaf = (M, x, y, z, s = 1) => { for (let k = 0; k < 6; k++) M.ball(0.1 * s, k % 2 ? '#6fbf45' : '#8ad35c', x + Math.sin(k * 1.05) * 0.12 * s, y + 0.02, z + Math.cos(k * 1.05) * 0.12 * s, 0, 0, 0, 1, 0.28, 1); M.cyl(0.14 * s, 0.14 * s, 0.03, '#7cc850', x, y + 0.015, z); };
const discs = (M, x, y, z, s = 1) => { for (const [a, b] of [[-0.08, 0.07], [0.09, 0.06], [0, -0.09]]) M.cyl(0.1 * s, 0.1 * s, 0.035, '#e23a2e', x + a * s, y + 0.018, z + b * s); };
const mushroom = (M, x, y, z, s = 1, ry = 0) => { M.box(0.05 * s, 0.022, 0.09 * s, '#f3e6d2', x + Math.sin(ry) * 0.05 * s, y, z + Math.cos(ry) * 0.05 * s, 0, ry, 0).cyl(0.075 * s, 0.075 * s, 0.024, '#c9a27c', x, y, z, 0, 0, 0, 1.15, 1, 0.75); M.cyl(0.05 * s, 0.05 * s, 0.028, '#fbf1e0', x, y, z, 0, 0, 0, 1.15, 1, 0.75); };

function burger(M, item, y) {                 // also a half-built one
  const side = item & R.FRIES && item & (R.BUN | R.PATTY), x = side ? -0.1 : 0, s = side ? 0.86 : 1, bun = item & R.BUN, wide = 0.21 * s; let h = y;
  if (item & R.FRIES) fries(M, side ? 0.17 : 0, y, side ? 0.03 : 0, '#ffc83d', side ? 11 : 15, side ? 0.8 : 1);
  if (bun) { M.cyl(wide, wide * 0.9, 0.07, '#d98f3f', x, h + 0.035, 0).cyl(wide * 0.95, wide * 0.95, 0.012, '#ffe0a6', x, h + 0.072, 0); h += 0.075; }
  if (item & R.LETTUCE) { leaf(M, x, h, 0, s * (bun ? 1 : 1.2)); h += 0.035; }
  if (item & R.PATTY) { patty(M, x, h, 0, '#7a4022', '#5c2d17', s); h += 0.072; }
  if (item & R.CHEESE) { M.box(0.37 * s, 0.025, 0.37 * s, '#ffc21f', x, h + 0.012, 0, 0, 0.6, 0); for (const a of [0.6, 0.6 + Math.PI / 2, 0.6 + Math.PI]) M.box(0.12 * s, 0.07, 0.02, '#ffc21f', x + Math.sin(a) * 0.19 * s, h - 0.02, Math.cos(a) * 0.19 * s, 0.25, a, 0); h += 0.026; }
  if (item & R.CUT_TOMATO) { discs(M, x, h, 0, s); h += 0.036; }
  if (bun) { if (h < y + 0.09) h += 0.01; M.ball(wide * 1.04, '#d98f3f', x, h + 0.005, 0, 0, 0, 0, 1, 0.68, 1); spread(9, 0.13 * s, (a, b) => M.ball(0.013, '#fff3d0', x + a, h + 0.145 * s - (a * a + b * b) * 2.4, b, 0, 0, 0, 1, 0.6, 1.5)); }
}
function pizza(M, item, y) {
  const done = item & R.BAKED, crust = done ? '#cf8a3a' : '#f4e2bd', top = done ? '#ffca45' : '#ffe58a'; y += 0.01;
  M.cyl(0.33, 0.31, 0.035, crust, 0, y + 0.018, 0); M.add(new THREE.TorusGeometry(0.3, 0.035, 8, 26), done ? '#dc9a48' : '#f8ead0', 0, y + 0.04, 0, Math.PI / 2);
  if (item & R.CUT_TOMATO) M.cyl(0.275, 0.275, 0.02, '#d93a28', 0, y + 0.043, 0);
  if (item & R.CHEESE) { if (done) { M.cyl(0.245, 0.255, 0.024, top, 0, y + 0.053, 0); spread(9, 0.2, (a, b, k) => M.ball(0.045 + (k % 3) * 0.012, k % 2 ? '#f3ab34' : '#ffdc78', a, y + 0.062, b, 0, 0, 0, 1, 0.25, 1)); } else spread(18, 0.23, (a, b, k) => M.box(0.1, 0.022, 0.026, k % 2 ? top : '#ffd34d', a, y + 0.062 + (k % 3) * 0.008, b, 0, k * 1.3, 0)); }
  if (item & R.CORN) spread(17, 0.23, (a, b) => M.ball(0.027, '#ffe11f', a, y + 0.085, b, 0, 0, 0, 1, 0.8, 1));
  if (item & R.CUT_MUSHROOM) spread(6, 0.2, (a, b, k) => mushroom(M, a, y + 0.092, b, 0.95, k * 1.9));
  if (done && item & R.CUT_TOMATO) spread(4, 0.17, (a, b, k) => M.ball(0.04, '#3f9a3a', a * 0.9 + 0.03, y + 0.09, b * 0.9 - 0.02, 0, k * 1.7, 0, 1.3, 0.2, 0.7));      // basil
}
export const SOUP = f => f & R.LEMON ? '#eda11f' : f & R.COCONUT ? '#e9a562' : f & R.PEPPER ? '#a8481c' : '#d4571c';
export function garnish(M, f, x, y, z, r) {      // floats on the rasam: curry leaves and the flavour
  for (const a of [0.5, 2.7]) M.ball(0.034, '#2f7d32', x + Math.sin(a) * r * 0.5, y + 0.008, z + Math.cos(a) * r * 0.5, 0, a, 0, 1.4, 0.2, 0.65);
  if (f & R.PEPPER) spread(12, r * 0.85, (a, b) => M.ball(0.015, '#221a16', x + a, y + 0.012, z + b));
  if (f & R.LEMON) M.cyl(r * 0.5, r * 0.5, 0.018, '#ffe23d', x + r * 0.1, y + 0.014, z).cyl(r * 0.4, r * 0.4, 0.022, '#fff6a6', x + r * 0.1, y + 0.014, z);
  if (f & R.COCONUT) spread(9, r * 0.8, (a, b, k) => M.box(0.05, 0.012, 0.018, '#ffffff', x + a, y + 0.014, z + b, 0, k * 1.1, 0));
}
function thali(M, item, y) {
  const both = item & R.RASAM && item & R.RICE;
  if (item & R.RICE) {
    const x = both ? 0.12 : 0; M.ball(0.17, '#ffffff', x, y, 0.03, 0, 0, 0, 1, 0.75, 1); spread(16, 0.15, (a, b, k) => M.ball(0.02, k % 2 ? '#f1eee4' : '#ffffff', x + a, y + 0.125 - (a * a + b * b) * 3.6, 0.03 + b, 0, k, 0, 1.7, 0.8, 0.8));
    if (item & R.GHEE) { for (let k = 0; k < 7; k++) { const a = k * 0.9, l = 0.1 + (k % 3) * 0.025; for (let q = 0; q < 4; q++) { const d = l * q / 3 + 0.01, h = 0.128 - d * d * 4.3; M.ball(0.024 - q * 0.002, '#f5b81c', x + Math.sin(a) * d, y + h, 0.03 + Math.cos(a) * d, 0, a, 0, 1, 0.55, 1.5); } } M.ball(0.03, '#ffe27a', x - 0.01, y + 0.13, 0.025, 0, 0, 0, 1.3, 0.4, 1); }      // melted, running down the rice
  }
  if (item & R.RASAM) { const x = both ? -0.12 : 0, h = bowl(M, x, y, -0.03, 0.155, SOUP(item)); garnish(M, item, x, h, -0.03, 0.13); }
}
export function addDish(M, item, y, stage) {
  const cut = stage / 6;
  if (item === R.RAW_PATTY) return patty(M, 0, 0, 0, '#e58a80', '#f3b0a4');
  if (item === R.CHIPS) return fries(M, 0, 0, 0, '#f6e7a6', 14);
  if (item === R.POTATO) { M.ball(0.19, '#c39455', -0.18 * cut, 0.15, 0, 0, 0.3, 0, (1 - cut * 0.8) * 1.2, 0.8, 0.9); if (stage < 3) for (const [a, b] of [[-0.1, 0.06], [0.08, -0.04], [0.02, 0.1]]) M.ball(0.018, '#8d6533', a, 0.28, b); for (let k = 0; k < stage * 2; k++) M.box(0.05, 0.05, 0.24, k % 2 ? '#fff2bd' : '#f6e7a6', 0.34 - (k >> 1) * 0.075, 0.03 + (k % 2) * 0.05, 0.01, 0, 0.08 * (k % 3 - 1), 0); return; }
  if (item === R.DOUGH) { const w = 1 + cut * 0.75; M.ball(0.18, '#f6e6c4', 0, 0.13 * (1 - cut * 0.8) + 0.01, 0, 0, 0, 0, w, 0.75 * (1 - cut * 0.82), w); if (stage < 2) M.ball(0.05, '#fff6e2', -0.05, 0.25, 0.03, 0, 0, 0, 1, 0.3, 1); return; }
  if (item === R.MUSHROOM) { if (stage < 5) for (const [x, z, s] of [[-0.13, 0.05, 1], [0.12, 0.07, 0.85], [0.01, -0.1, 1.1]].slice(0, stage < 2 ? 3 : stage < 4 ? 2 : 1)) M.cyl(0.05 * s, 0.06 * s, 0.13 * s, '#f6ecd9', x - 0.12 * cut, 0.065 * s, z).ball(0.12 * s, '#c39a72', x - 0.12 * cut, 0.13 * s, z, 0, 0, 0, 1, 0.7, 1); for (let k = 0; k < stage; k++) mushroom(M, 0.3 - (k % 3) * 0.12, 0.02 + (k > 2 ? 0.02 : 0), -0.08 + (k > 2 ? 0.17 : 0), 1.1, k); return; }
  if (item === R.MASALA) { const h = bowl(M, 0, 0, 0, 0.22, '#c98b3e'); for (const [x, z, a] of [[-0.08, 0.03, 0.5], [0.06, -0.05, 2.2], [0.04, 0.09, 1.3]]) M.add(new THREE.CapsuleGeometry(0.026, 0.13, 3, 8), '#d02a1e', x, h + 0.02, z, Math.PI / 2, 0, a).box(0.02, 0.02, 0.04, '#3f8f3a', x + Math.sin(a) * 0.09, h + 0.03, z + 0.05); spread(16, 0.16, (a, b, k) => M.ball(0.018, ['#2c211a', '#e2b04a', '#7a5a2c'][k % 3], a, h + 0.008, b)); return; }
  if (item === R.RAW_RICE) { const h = bowl(M, 0, 0, 0, 0.22, '#f3ead2', '#a8643a'); M.ball(0.17, '#f7f0dc', 0, h, 0, 0, 0, 0, 1, 0.35, 1); spread(18, 0.15, (a, b, k) => M.ball(0.014, '#ffffff', a, h + 0.06 - (a * a + b * b) * 1.6, b, 0, k, 0, 2, 0.8, 0.8)); return; }
  if (item & R.BASE) return pizza(M, item, y);
  if (item & (R.RASAM | R.RICE)) return thali(M, item, y);
  if (item === R.GROUND) { const h = bowl(M, 0, 0, 0, 0.2, '#b8591d'); return M.add(new THREE.ConeGeometry(0.15, 0.1, 16), '#c96a22', 0, h + 0.05, 0).ball(0.05, '#dd8430', 0.02, h + 0.075, 0.02, 0, 0, 0, 1, 0.5, 1); }
  if (item === R.WATER) return M.cyl(0.15, 0.17, 0.3, '#c3cfd4', 0, 0.15, 0).cyl(0.165, 0.15, 0.03, '#e4ebee', 0, 0.31, 0).cyl(0.135, 0.135, 0.02, '#53b7dd', 0, 0.322, 0).box(0.05, 0.2, 0.04, '#9fb0b7', 0.2, 0.18, 0).box(0.09, 0.035, 0.04, '#9fb0b7', 0.17, 0.27, 0).box(0.09, 0.035, 0.04, '#9fb0b7', 0.18, 0.09, 0);
  if (item === R.COCONUT) return halfNut(M, 0, 0.19, 0, 0.21);
  if (item === R.PEPPER) { const h = bowl(M, 0, 0, 0, 0.2, '#2e2520', '#f2ede2'); return spread(24, 0.15, (a, b, k) => M.ball(0.026, k % 3 ? '#2a201b' : '#54443a', a, h + 0.02, b)); }
  if (item === R.LEMON) return M.ball(0.15, '#ffd91f', -0.08, 0.13, -0.04, 0, 0.5, 0, 1.25, 0.95, 0.95).ball(0.13, '#ffd91f', 0.13, 0.07, 0.09, 0, 0, 0, 1, 0.7, 1).cyl(0.128, 0.128, 0.02, '#fff7b0', 0.13, 0.08, 0.09, 0.25).cyl(0.03, 0.03, 0.024, '#fffbe0', 0.13, 0.082, 0.09, 0.25);
  if (item === R.GHEE) return M.cyl(0.15, 0.13, 0.22, '#ffc928', 0, 0.12, 0).cyl(0.16, 0.16, 0.05, '#c3cfd4', 0, 0.25, 0).cyl(0.13, 0.13, 0.02, '#ffe27a', 0, 0.272, 0).box(0.03, 0.3, 0.03, '#dfe6ea', 0.07, 0.36, 0, 0, 0, -0.35);
  if (item === R.CORN) { spread(26, 0.17, (a, b, k) => M.ball(0.042, k % 3 ? '#ffd91f' : '#ffea70', a, 0.035 + 0.09 * (1 - Math.hypot(a, b) / 0.17), b)); return; }
  if (item & R.CUT_MUSHROOM) return spread(7, 0.15, (a, b, k) => mushroom(M, a, 0.02 + (k % 3) * 0.022, b, 1.15, k * 1.7));
  burger(M, item, y);
}
// Piles that show what is in a crate.
export function heap(M, item, y) {
  const at = [[-0.19, -0.13], [0.17, -0.14], [-0.02, 0.13], [0.24, 0.13], [-0.25, 0.13], [0, -0.02]];
  if (item === R.BUN) for (const [i, [x, z]] of at.entries()) M.ball(0.15, '#d98f3f', x * 0.95, y + (i === 5 ? 0.17 : 0.05), z, 0, 0, 0, 1, 0.72, 1), M.ball(0.012, '#fff3d0', x, y + (i === 5 ? 0.28 : 0.16), z), M.ball(0.012, '#fff3d0', x + 0.05, y + (i === 5 ? 0.27 : 0.15), z + 0.03);
  if (item === R.RAW_PATTY) for (const [x, z] of at.slice(0, 5)) for (const k of [0, 1]) M.cyl(0.13, 0.13, 0.05, k ? '#ec9a90' : '#d9776c', x, y + 0.02 + k * 0.055, z);
  if (item === R.LETTUCE) for (const [i, [x, z]] of at.entries()) if (i !== 3 && i !== 4) { M.ball(0.18, '#7cc850', x, y + 0.06 + (i === 5 ? 0.1 : 0), z, 0, 0, 0, 1, 0.8, 1); for (let k = 0; k < 5; k++) M.ball(0.09, k % 2 ? '#5fae3c' : '#98dc6c', x + Math.sin(k * 1.26) * 0.12, y + 0.09 + (i === 5 ? 0.1 : 0), z + Math.cos(k * 1.26) * 0.12, 0, 0, 0, 1, 0.7, 1); }
  if (item === R.POTATO) for (const [i, [x, z]] of at.entries()) M.ball(0.14, i % 2 ? '#c39455' : '#b38345', x, y + 0.05 + (i === 5 ? 0.12 : 0), z, 0, i, 0, 1.25, 0.85, 0.95);
  if (item === R.DOUGH) for (const [x, z] of [[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.17], [0.2, 0.17]]) M.ball(0.15, '#f6e6c4', x, y + 0.02, z, 0, 0, 0, 1, 0.75, 1);
  if (item === R.MUSHROOM) for (const [i, [x, z]] of at.entries()) M.cyl(0.05, 0.06, 0.12, '#f6ecd9', x, y + 0.03, z).ball(0.14, i % 2 ? '#c39a72' : '#d3ad86', x, y + 0.1 + (i === 5 ? 0.07 : 0), z, 0, 0, 0, 1, 0.7, 1);
  if (item === R.CORN) for (const [i, x] of [-0.25, -0.08, 0.09, 0.26].entries()) { M.add(new THREE.CapsuleGeometry(0.075, 0.34, 4, 10), i % 2 ? '#ffd91f' : '#ffe04d', x, y + 0.09, 0, Math.PI / 2, 0, 0).ball(0.085, '#6fbf45', x, y + 0.06, 0.2, 0, 0, 0, 1, 0.8, 1.6); for (let k = 0; k < 5; k++) M.box(0.12, 0.012, 0.012, '#e0a800', x, y + 0.16, -0.18 + k * 0.07); }
  if (item === R.LEMON) for (const [i, [x, z]] of at.entries()) M.ball(0.12, i % 2 ? '#ffd91f' : '#ffe34d', x, y + 0.06 + (i === 5 ? 0.12 : 0), z, 0, i * 1.3, 0, 1.3, 0.95, 0.95);
  if (item === R.COCONUT) { M.ball(0.19, '#6d4526', -0.17, y + 0.08, -0.08).ball(0.18, '#7a5030', 0.2, y + 0.07, -0.1); halfNut(M, 0.03, y + 0.16, 0.16, 0.19); }
}
