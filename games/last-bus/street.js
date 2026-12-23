// Stage 1: corner shops, a night market, an underpass and the bus depot. Built once from boxes; signs share one drawn picture. The building tools are shared with funfair.js.
import * as THREE from 'three';
import { paint, merge, toon, soft } from './fighters.js';

const WALL = -1.3, C = { path: 0x5f6894, tile: 0x525a84, kerb: 0x9aa3c6, road: 0x343a5c, dash: 0xc9b26a, dark: 0x1b1d38, wood: 0x8a5a34 };
const SIGNS = ['NOODLES', 'LAUNDRY 24H', 'ARCADE', 'FRIED CHICKEN', 'PHONE FIX', 'BARBER', 'TEA', 'DUMPLINGS', 'FRUIT', 'SOCKS', 'BUS DEPOT', 'LAST BUS', 'BAY 1', 'BAY 2', 'BAY 3', 'NO WAITING', 'MIND YOUR HEAD', 'SKIVERS', 'WE RUN LATE', 'KARAOKE'];
const HUES = ['#ffd23f', '#7fe0ff', '#ff5fa8', '#ff7a45', '#8dff9a', '#ff5d5d', '#b6ff6b', '#ffd23f', '#ffb14a', '#7fe0ff', '#ffffff', '#ffb000', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#1b1d38', '#ff5fa8', '#7fe0ff', '#d58bff'];

const STYLE = SIGNS.map((t, i) => [t, HUES[i], i < 10 || i === 19 ? 'glow' : i === 16 ? 'plate' : i === 17 || i === 18 ? 'spray' : '']);
// Boxes and soft shapes are collected in 14 m pieces, then joined, so a whole stage draws in a handful of calls.
export function builder() {
  const lit = new Map(), glow = new Map(), signs = [], pools = [], chunk = (m, x) => { const k = Math.floor(x / 14); if (!m.has(k)) m.set(k, []); return m.get(k); };
  return { lit, glow, chunk, signs, pools,
    box: (x, y, z, w, h, d, col, rot) => chunk(lit, x).push(paint(new THREE.BoxGeometry(w, h, d), col, [x, y, z], rot)), shine: (x, y, z, w, h, d, col, rot) => chunk(glow, x).push(paint(new THREE.BoxGeometry(w, h, d), col, [x, y, z], rot)),
    round: (x, y, z, w, h, d, col, e = .4) => chunk(lit, x).push(paint(soft(w, h, d, e, 6), col, [x, y, z])), put: (g, x, y, z, col, rot, on) => chunk(on ? glow : lit, x).push(paint(g, col, [x, y, z], rot)), sign: (i, x, y, z, w, h) => signs.push([i, x, y, z, w, h]), pool: (x, z, r, col, a) => pools.push([x, z, r, col, a]),
    done(scene, style) { const litM = new THREE.MeshLambertMaterial({ vertexColors: true }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true }); for (const [m, mat] of [[lit, litM], [glow, glowM]]) for (const list of m.values()) { const o = new THREE.Mesh(merge(list), mat); o.matrixAutoUpdate = false; scene.add(o); } if (signs.length) signMesh(scene, signs, style); if (pools.length) poolMesh(scene, pools); },
  };
}
export function buildStreet(scene) {
  const { lit, glow, chunk, box, shine, round, sign, pool, done } = builder();
  // ground
  for (let x = -14; x < 126; x += 14) {
    box(x + 7, -.1, .3, 14, .2, 3.6, C.path); box(x + 7, -.1, 2.2, 14, .22, .24, C.kerb); box(x + 7, -.13, 9.3, 14, .2, 14, C.road);
    for (let i = 0; i < 7; i++) { box(x + 1 + i * 2, .003, .35, .05, .004, 3.4, C.tile); if (i % 2) box(x + 1 + i * 2, -.028, 6.4, 1.9, .004, .16, C.dash); } for (const z of [-.6, .5, 1.5]) box(x + 7, .003, z, 14, .004, .05, C.tile);
    round(x + 4, -.05, 3.4, .8, .05, .5, 0x292e4c, .3); round(x + 11, -.04, 4.7, 1, .03, .7, 0x3b4266, 1);
  }
  const lamp = x => { box(x, 2, -.75, .1, 4.4, .1, 0x2a2d4e); round(x, .15, -.75, .34, .3, .34, 0x2a2d4e); box(x, 4.1, -.4, .1, .09, .8, 0x2a2d4e); shine(x, 4.02, -.1, .34, .07, .3, 0xfff0b8); pool(x, .5, 2.9, 0xffc46b, .22); };
  const awning = (x, y, w, a, b, z = WALL) => { const n = Math.round(w / .5), s = w / n; for (let i = 0; i < n; i++) { box(x - w / 2 + s * (i + .5), y, z + .5, s, .06, 1.1, i % 2 ? a : b, [.38, 0, 0]); box(x - w / 2 + s * (i + .5), y - .28, z + 1.0, s, .2, .04, i % 2 ? a : b); } };
  const upper = (x, w, seed) => { const n = Math.max(2, Math.floor(w / 1.7)); for (let i = 0; i < n; i++) { const u = x - w / 2 + w / n * (i + .5), on = (i * 7 + seed * 5) % 3; box(u, 4.9, WALL + .02, 1.05, 1.4, .1, 0x2a2648); (on ? shine : box)(u, 4.9, WALL + .06, .88, 1.22, .06, on ? (on === 1 ? 0xf2b866 : 0x6d7fc4) : 0x2d3358); box(u, 4.15, WALL + .14, 1.2, .1, .28, 0x8b90b8); } };
  // corner shops
  let x = -13; const shops = [[6, 0x6a4a78, 5, 0xffe2a0, 0xd8322a, 0xf4efe2], [6.4, 0x7d5350, 0, 0xffc56e, 0xd8322a, 0xf4efe2], [5.4, 0x45658a, 1, 0xbfeaff, 0x2f8fc4, 0xf4efe2], [6.6, 0x584a86, 2, 0xff8fd0, 0x5b35b8, 0xffd23f], [6.4, 0x8a5a44, 3, 0xffd07a, 0xe8562f, 0xf4efe2], [5.2, 0x3f6f6a, 4, 0xa6ffd8, 0x17887c, 0xf4efe2], [6.2, 0x6a4a78, 5, 0xffe2a0, 0xd8322a, 0x3e86b8], [5.6, 0x7d5350, 19, 0xd58bff, 0x5b35b8, 0xff5fa8]];
  shops.forEach(([w, wall, s, light, a, b], i) => {
    const m = x + w / 2; box(m, 3, WALL - .5, w, 6.4, 1, wall); for (const e of [-w / 2 + .14, w / 2 - .14]) box(m + e, 3, WALL + .06, .28, 6.4, .16, 0x3a335e); box(m, .28, WALL + .05, w - .5, .56, .14, 0x37315a);
    const gw = w - 2.3, gx = m - .75; box(gx, 1.5, WALL + .03, gw + .2, 2, .1, 0x2a2648); shine(gx, 1.5, WALL + .06, gw, 1.8, .08, light); box(gx, 1.5, WALL + .12, .07, 1.8, .05, 0x2a2648);
    for (let j = 0; j < 5; j++) { const u = gx - gw / 2 + gw * (j + .5) / 5, h = .3 + ((j * 5 + i * 3) % 4) * .14; round(u, .62 + h / 2, WALL + .12, .34, h, .08, [0x7a4a5e, 0x4a5a8e, 0x9a6a3e][(i + j) % 3], .6); }
    const dx = m + w / 2 - .95; box(dx, 1.15, WALL + .05, 1.16, 2.3, .12, 0x2a2648); box(dx, 1.12, WALL + .1, .96, 2.14, .06, a); shine(dx, 1.5, WALL + .14, .62, .95, .03, light); round(dx + .33, 1, WALL + .17, .07, .2, .07, 0xffd23f);
    awning(gx, 2.72, gw + .5, a, b); box(m, 3.5, WALL + .12, w - .7, .74, .14, C.dark); sign(s, m, 3.5, WALL + .21, w - 1, .62); upper(m, w, i); pool(gx, .2, 2, light, .26); x += w;
  });
  // night market: stalls in front of a fence, with the city behind
  const m0 = x, m1 = 65; for (let u = m0; u < m1 + 6; u += 2.7) { const h = 3 + ((u * 7.3) % 5), w = 2.5; box(u, h / 2 - 1, -13, w, h + 2, 2, [0x252a50, 0x2c2f5c, 0x222747][Math.round(u) % 3]); for (let j = 0; j < 9; j++) if ((j * 13 + Math.round(u * 3)) % 3) shine(u - .8 + (j % 3) * .8, h - 1.6 - Math.floor(j / 3) * .85, -11.95, .34, .42, .04, [0xf2b866, 0x8ea2f0, 0xffdf9a][(j + Math.round(u)) % 3]); }
  box((m0 + m1) / 2, -.1, -6, m1 - m0, .2, 10, 0x2b3056); for (let u = m0 + .4; u < m1; u += .42) box(u, .75, WALL - .7, .1, 1.5, .06, 0x3d4474); for (const y of [.35, 1.35]) box((m0 + m1) / 2, y, WALL - .68, m1 - m0, .1, .08, 0x4a5288);
  [[6, 0xd8322a, 0xf4efe2, 0xffb14a], [7, 0x2f8fc4, 0xf4efe2, 0x8dff9a], [8, 0xe8a12c, 0xf4efe2, 0xff7a45], [9, 0x17887c, 0xffd23f, 0x7fe0ff], [7, 0xb8327a, 0xf4efe2, 0xffd23f]].forEach(([s, a, b, light], i) => {
    const u = m0 + 2.7 + i * ((m1 - m0 - 1) / 5), w = 3.7; for (const e of [-w / 2, w / 2]) for (const z of [WALL - .5, WALL + .7]) box(u + e, 1.35, z, .09, 2.7, .09, 0x3a335e); awning(u, 2.85, w + .4, a, b, WALL - .1); awning(u, 2.85, w + .4, a, b, WALL - .6);
    box(u, .48, WALL + .35, w, .96, .8, C.wood); for (let j = 0; j < 6; j++) box(u - w / 2 + .32 + j * .61, .48, WALL + .76, .07, .9, .03, 0x6b4224); box(u, 1, WALL + .35, w + .2, .09, .95, 0xc48a52); shine(u, 2.42, WALL + .3, w - .5, .07, .1, 0xfff2c4); shine(u, 1.8, WALL - .42, w - .2, 1.4, .04, new THREE.Color(light).multiplyScalar(.5));
    for (let j = 0; j < 8; j++) round(u - w / 2 + .35 + j * .43, 1.16 + (j % 2) * .04, WALL + .35 + (j % 2) * .22, .3, .26, .3, [0xff7a45, 0xffd23f, 0x8ecf5a, 0xf05fa0][(i + j) % 4], .9); box(u, 3.24, WALL + .95, 2.7, .5, .08, C.dark); sign(s, u, 3.24, WALL + 1.01, 2.6, .44); pool(u, .4, 2.3, 0xffc46b, .3);
  });
  for (let u = m0; u < m1; u += .8) { const q = ((u - m0) % 6.4) / 6.4, y = 4.35 - Math.sin(q * Math.PI) * .75, col = [0xff6a4a, 0xffd23f, 0x7fe0ff, 0xff8fd0][Math.round(u / .8) % 4]; box(u, y + .16, -.2, .8, .02, .02, C.dark); chunk(glow, u).push(paint(soft(.24, .28, .24, .9, 6), col, [u, y - .02, -.2])); }
  // underpass
  const u0 = m1, u1 = 83; box((u0 + u1) / 2, 2.6, WALL - .5, u1 - u0, 5.4, 1, 0x4d5474); box((u0 + u1) / 2, .5, WALL + .03, u1 - u0, 1, .1, 0x3d4364); box((u0 + u1) / 2, 4.5, -.6, u1 - u0, .8, 2.4, 0x2f3454); for (let u = u0; u <= u1; u += .55) box(u, 4.08, .61, .3, .3, .05, Math.round(u / .55) % 2 ? 0xffc53d : C.dark, [0, 0, .5]);
  for (let u = u0 + .6; u <= u1; u += 4.35) { box(u, 2.1, WALL + .35, .9, 4.2, .8, 0x646c92); box(u, .3, WALL + .38, 1.1, .6, .9, 0x545b80); box(u, 1.35, WALL + .77, .92, .22, .03, 0xffc53d); } for (let u = u0 + 2.8; u < u1; u += 4.35) { shine(u, 3.95, -.3, 2, .08, .2, 0xeaf6ff); pool(u, .6, 2.6, 0xbfdcff, .24); }
  sign(17, u0 + 7.1, 1.95, WALL + .08, 3.2, 1.1); sign(18, u0 + 11.5, 1.9, WALL + .08, 3.2, .9); sign(16, u0 + 2.8, 4.5, .62, 3, .4);
  // depot
  const d0 = u1, d1 = 122; box((d0 + d1) / 2, 3.2, -6.4, d1 - d0, 7, 1, 0x3b3f6b); box((d0 + d1) / 2, -.09, -3.6, d1 - d0, .2, 5, 0x454b72); for (let u = d0 + 3; u < d1; u += 6.2) { box(u, 2, -5.85, 4.6, 4, .1, 0x565d92); for (let j = 0; j < 9; j++) box(u, .4 + j * .43, -5.78, 4.6, .05, .04, 0x434977); sign(12 + Math.round((u - d0) / 6.2) % 3, u, 4.5, -5.8, 1.9, .5); }
  for (let u = d0 + .2; u < d1; u += 6.2) { box(u, 2.6, WALL - .3, .36, 5.4, .36, 0xd8322a); box(u, .35, WALL - .3, .5, .7, .5, 0xffc53d); } box((d0 + d1) / 2, 4.9, WALL - .3, d1 - d0, .5, .4, 0xb0261f); box(d0 + 4.6, 4.1, WALL - .1, 4.6, .95, .16, C.dark); sign(10, d0 + 4.6, 4.1, WALL + .01, 4.3, .8);
  bus(d0 + 9.6, -3.4, 0x2f8fc4, 15); bus(105.5, -2.75, 0xd8322a, 11);
  function bus(u, z, col, s) { const L = 10.4; round(u, 1.65, z, L, 2.75, 2.3, col, .16); box(u, .62, z + .02, L - .25, .5, 2.3, 0xf4efe2); box(u, 3.05, z, L - .6, .16, 2, 0xf4efe2); for (let j = 0; j < 6; j++) { const a = u - L / 2 + 1.1 + j * 1.42; if (j === 5) continue; box(a, 2, z + 1.13, 1.26, 1.02, .08, C.dark); shine(a, 2, z + 1.16, 1.12, .88, .06, 0xffe9ae); if (j % 2) round(a + .1, 1.85, z + 1.19, .36, .56, .04, 0xb98a4e, .8); }
    const dx = u + 1.05 + 1.3 * 1.42; box(dx + .55, 1.4, z + 1.13, 1.3, 2.25, .1, C.dark); shine(dx + .55, 1.45, z + 1.17, 1.06, 2.05, .06, 0xffe9ae); box(dx + .55, 1.45, z + 1.21, .06, 2.05, .04, C.dark);
    for (const a of [-3.2, 2.1]) { for (const [r, c2, o] of [[.56, C.dark, 0], [.28, 0x9aa3c6, .05]]) chunk(lit, u + a).push(paint(new THREE.CylinderGeometry(r, r, .3, 18), c2, [u + a, .54, z + 1.06 + o], [Math.PI / 2, 0, 0])); } shine(u + L / 2 - .3, .85, z + 1.13, .34, .26, .08, 0xfff6cf); box(u - 1.6, 2.83, z + 1.14, 3.3, .44, .08, C.dark); sign(s, u - 1.6, 2.83, z + 1.2, 3.1, .38); pool(u, .2, 4, 0xffe0a0, .22); }
  for (const a of [2, 15, 28, 41, 54]) lamp(a - .4); for (const a of [88.6, 101, 113]) lamp(a + .2);
  for (const [a, z] of [[14, 6], [31.5, 6.2], [48, 6], [70, 6.1], [90, 6], [96.5, 6.2]]) { chunk(lit, a).push(paint(new THREE.ConeGeometry(.2, .55, 10), 0xff6a2b, [a, .22, z]), paint(new THREE.CylinderGeometry(.12, .15, .12, 10), 0xffffff, [a, .24, z])); box(a, -.02, z, .46, .06, .46, 0xff6a2b); }

  done(scene, STYLE);
}
function signMesh(scene, list, style) {
  const rows = Math.ceil(style.length / 2), c = document.createElement('canvas'), W = 1024, H = 128 * rows; c.width = W; c.height = H; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  style.forEach(([t, hue, how], i) => { const X = (i % 2) * 512 + 256, Y = Math.floor(i / 2) * 128 + 66; let s = 78; do x.font = `${s -= 2}px "LB Title", Impact, sans-serif`; while (x.measureText(t).width > 470); x.fillStyle = hue; if (how === 'glow') { x.shadowColor = hue; x.shadowBlur = 20; } if (how === 'plate') { x.fillStyle = '#ffc53d'; x.fillRect(X - 250, Y - 60, 500, 120); x.fillStyle = hue; } if (how === 'spray') { x.lineWidth = 12; x.strokeStyle = '#1b1d38'; x.lineJoin = 'round'; x.strokeText(t, X, Y); } x.fillText(t, X, Y); if (how === 'glow') x.fillText(t, X, Y); x.shadowBlur = 0; });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const pos = [], uv = [];
  for (const [i, a, y, z, w, h] of list) { const u = (i % 2) / 2, v = 1 - (Math.floor(i / 2) + 1) / rows, tall = Math.min(1, h / w * 4), ww = Math.min(w, h * 4) / 2, hh = ww / 4; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(a + p * ww, y + q * hh, z); uv.push(u + (p + 1) / 4, v + (q + 1) / 2 / rows); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.frustumCulled = false; scene.add(m);
}
export function softDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function poolMesh(scene, list) {      // light lying on the ground
  const pos = [], uv = [], col = [], c = new THREE.Color(); for (const [x, z, r, h, a] of list) { c.set(h).multiplyScalar(a); for (const [p, q] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) { pos.push(x + p * r, .012, z + .7 + q * r * .75); uv.push((p + 1) / 2, (q + 1) / 2); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: softDot(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; scene.add(m);
}
