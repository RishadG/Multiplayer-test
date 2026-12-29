// Everything that can stand in the restaurant: how it looks, and its moving parts.
import * as THREE from 'three';
import * as R from './rules.js';
import * as FX from './fx.js';
import { Model, itemModel, slot, makePress, tomatoCrate } from './food.js';
import { heap } from './dishes.js';
import { cookware, makeCooker } from './cookware.js';
const TOP = FX.TOP, FOAM = new THREE.SphereGeometry(1, 10, 8), FOAM_MAT = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8fb4bd', emissiveIntensity: 0.35 }), cache = new Map();
const BODY = { [R.FASTBOARD]: '#c9682a', [R.POWERSINK]: '#3f78ad', [R.WASHER]: '#e6ebec', [R.CHOPPER]: '#59666c', [R.RAPID]: '#a8382c', [R.DESK]: '#8a5a36', [R.GRILL]: '#4a5358', [R.FRYER]: '#8d9ba1', [R.OVEN]: '#9a4a35', [R.POT]: '#4a5358', [R.RICECOOKER]: '#b8733f', [R.MORTAR]: '#b8733f', [R.TAP]: '#3f78ad' }, PRESS_COLOR = { [R.PRESS]: '#dd4e36', [R.SAFEPRESS]: '#3f86c0', [R.TURBOPRESS]: '#e8a01f' };
const board = (M, y = TOP) => M.box(0.8, 0.05, 0.62, '#d9a263', 0, y + 0.025, 0).box(0.8, 0.052, 0.05, '#b57d42', 0, y + 0.026, 0.28);
const knife = (M, x, z = 0.02) => M.box(0.05, 0.03, 0.3, '#dfe6ea', x, TOP + 0.07, z).box(0.06, 0.05, 0.14, '#4a2f22', x, TOP + 0.07, z + 0.2);
const HEAPS = new Set([R.BUNBOX, R.MEATBOX, R.LETTUCEBOX, R.POTATOBOX, R.DOUGHBOX, R.MUSHROOMBOX, R.CORNBOX, R.LEMONBOX, R.COCONUTBOX]);
function shape(kind) {                        // the parts that never move, merged into one mesh
  const M = new Model();
  if (R.isTable(kind)) {
    const f = kind === R.FANCY_KIND, wood = f ? '#5b2f3f' : '#a8643a', leg = f ? '#43212e' : '#7c4526';
    M.cyl(0.07, 0.07, TOP - 0.08, '#6b3f26', 0, TOP / 2 - 0.04, 0).cyl(0.3, 0.34, 0.06, '#6b3f26', 0, 0.03, 0).box(0.98, 0.08, 0.98, '#fff8ea', 0, TOP - 0.04, 0);
    if (f) { M.box(1, 0.3, 1, '#7d2443', 0, TOP - 0.17, 0).box(0.8, 0.012, 0.8, '#fff8ea', 0, TOP + 0.004, 0).cyl(0.05, 0.07, 0.05, '#e8b53a', 0, TOP + 0.03, 0).cyl(0.025, 0.025, 0.16, '#fff3d6', 0, TOP + 0.12, 0).ball(0.03, '#ffb02e', 0, TOP + 0.23, 0, 0, 0, 0, 0.8, 1.6, 0.8); } else M.box(1, 0.05, 0.3, '#d8573c', 0, TOP - 0.022, 0);
    for (const s of [-1, 1]) { M.box(0.5, 0.07, 0.5, wood, s, 0.42, 0); M.box(0.07, 0.5, 0.5, wood, s * 1.24, 0.68, 0); if (f) M.box(0.42, 0.05, 0.42, '#e8b53a', s, 0.47, 0); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) M.box(0.06, 0.4, 0.06, leg, s + a, 0.2, b); }
    return M;
  }
  if (kind === R.BIN) return M.cyl(0.36, 0.3, 0.72, '#5b676b', 0, 0.36, 0).cyl(0.39, 0.39, 0.07, '#3e484b', 0, 0.75, 0).cyl(0.24, 0.24, 0.02, '#22292b', 0, 0.79, 0);
  if (kind === R.BENCH) { M.box(0.94, 0.08, 0.5, '#a8643a', 0, 0.4, 0.05).box(0.86, 0.07, 0.42, '#d8573c', 0, 0.47, 0.06).box(0.94, 0.42, 0.07, '#a8643a', 0, 0.68, -0.22); for (const x of [-0.4, 0.4]) M.box(0.08, 0.4, 0.44, '#7c4526', x, 0.2, 0.04); return M; }
  if (kind === R.GRABBER) { M.box(0.9, TOP - 0.18, 0.9, '#4a565b', 0, (TOP - 0.18) / 2, 0).box(0.96, 0.08, 0.96, '#e8a01f', 0, TOP - 0.14, 0).box(0.6, 0.07, 1, '#30383b', 0, TOP - 0.07, 0); for (const z of [-0.28, 0, 0.28]) for (const s of [-1, 1]) M.box(0.24, 0.015, 0.07, '#ffd23f', s * 0.08, TOP - 0.03, z, 0, s * 0.75, 0); return M; }
  const body = BODY[kind] || '#4f8a86';
  M.box(0.98, TOP - 0.1, 0.96, body, 0, (TOP - 0.1) / 2, 0).box(1, 0.1, 1, kind === R.DESK ? '#c08a55' : '#f2ede2', 0, TOP - 0.05, 0);
  if (kind === R.WASHER) M.cyl(0.25, 0.25, 0.04, '#8fa3ab', 0, 0.42, 0.48, Math.PI / 2).cyl(0.19, 0.19, 0.05, '#4aa7c4', 0, 0.42, 0.485, Math.PI / 2).box(0.3, 0.05, 0.03, '#39464c', -0.2, 0.7, 0.49); else M.box(0.3, 0.04, 0.03, '#e8dcc0', 0, 0.58, 0.49);
  if (kind === R.BREADBOX || kind === R.CHEESEBOX) {
    const b = kind === R.BREADBOX; M.box(0.84, 0.2, 0.74, '#a86f3c', 0, TOP + 0.1, 0).box(0.74, 0.21, 0.64, b ? '#6e4524' : '#7a5a1e', 0, TOP + 0.105, 0);
    if (b) for (const [x, z, y] of [[-0.18, -0.12, 0], [0.18, -0.1, 0], [0, 0.14, 0], [0.02, -0.04, 0.16]]) M.add(new THREE.CapsuleGeometry(0.12, 0.2, 4, 10), '#cf8138', x, TOP + 0.26 + y, z, Math.PI / 2, 0, 0.2);
    else for (const [x, z, y, a] of [[-0.16, 0.06, 0, 0.3], [0.18, 0, 0, 2], [0, -0.08, 0.13, 4]]) M.add(new THREE.CylinderGeometry(0.26, 0.26, 0.15, 8, 1, false, 0, 1.2), '#ffc21f', x, TOP + 0.26 + y, z, 0, a, 0);
  }
  cookware(M, kind);
  const pile = R.CRATES[kind]?.[0]; if (HEAPS.has(kind)) { M.box(0.84, 0.2, 0.74, '#a86f3c', 0, TOP + 0.1, 0).box(0.74, 0.21, 0.64, '#5a3a22', 0, TOP + 0.105, 0); heap(M, pile, TOP + 0.2); }
  if (kind === R.BOARD) knife(board(M), 0.3);
  if (kind === R.FASTBOARD) { board(M); knife(M, 0.32); knife(M, -0.34); M.box(0.14, 0.12, 0.12, '#39464c', 0.4, TOP + 0.06, -0.4).box(0.03, 0.1, 0.03, '#dfe6ea', 0.37, TOP + 0.16, -0.4).box(0.03, 0.1, 0.03, '#dfe6ea', 0.43, TOP + 0.16, -0.4); }
  if (R.AUTOCHOP[kind]) { board(M); const c = kind === R.RAPID ? '#d8432f' : '#7d8c92'; M.box(0.9, 0.12, 0.16, c, 0, TOP + 0.06, -0.4).box(0.14, 0.62, 0.14, c, -0.36, TOP + 0.31, -0.4).box(0.14, 0.62, 0.14, c, 0.36, TOP + 0.31, -0.4).box(0.9, 0.14, 0.2, c, 0, TOP + 0.66, -0.38); if (kind === R.RAPID) M.box(0.5, 0.05, 0.02, '#ffd23f', 0, TOP + 0.66, -0.27); }
  if (R.WASH[kind]) { M.box(0.74, 0.03, 0.66, '#9fb3b8', 0, TOP + 0.01, 0).box(0.62, 0.03, 0.54, '#5fb6cf', 0, TOP + 0.02, 0); for (const x of kind === R.POWERSINK ? [-0.14, 0.14] : [0]) M.cyl(0.04, 0.04, 0.4, '#d8e0e2', x, TOP + 0.2, -0.4).cyl(0.035, 0.035, 0.28, '#d8e0e2', x, TOP + 0.4, -0.27, Math.PI / 2); }
  if (kind === R.RACK) { M.box(0.8, 0.04, 0.7, '#8a5a36', 0, TOP + 0.02, 0); for (const x of [-0.36, 0.36]) M.box(0.04, 0.2, 0.7, '#8a5a36', x, TOP + 0.1, 0); }
  if (kind === R.DESK) M.box(0.62, 0.02, 0.46, '#2f6fae', -0.08, TOP + 0.01, 0.08, 0, 0.15, 0).box(0.4, 0.024, 0.02, '#bfe0ff', -0.08, TOP + 0.013, 0.02, 0, 0.15, 0).box(0.02, 0.024, 0.28, '#bfe0ff', -0.16, TOP + 0.013, 0.1, 0, 0.15, 0).cyl(0.1, 0.12, 0.03, '#39464c', 0.34, TOP + 0.015, -0.3).cyl(0.02, 0.02, 0.42, '#39464c', 0.34, TOP + 0.21, -0.3).add(new THREE.ConeGeometry(0.15, 0.16, 14), '#ffc94a', 0.3, TOP + 0.45, -0.24, 0.3);
  return M;
}
export function still(kind) {                 // a complete copy to carry around, preview or photograph
  const g = new THREE.Group(); let m = cache.get(kind); if (!m) cache.set(kind, m = shape(kind).mesh()); g.add(m.clone());
  if (PRESS_COLOR[kind]) { const p = makePress(PRESS_COLOR[kind]); p.g.position.y = TOP; p.lid.rotation.x = -0.6; g.add(p.g); } if (kind === R.TOMATOBOX) { const c = tomatoCrate(); c.position.y = TOP; g.add(c); }
  const c = makeCooker(kind); if (c) g.add(c.g);
  if (R.AUTOCHOP[kind]) { const b = blade(); b.position.set(0, TOP + 0.34, -0.1); g.add(b); }
  return g;
}
const blade = () => new Model().box(0.62, 0.26, 0.03, '#eef3f5', 0, 0, 0).box(0.62, 0.03, 0.032, '#a9b6bb', 0, -0.125, 0).cyl(0.035, 0.035, 0.36, '#aeb9bd', 0, 0.26, 0).mesh();
export function stationView(b, scene) {       // the working version, with a place for food and all moving parts
  const g = still(b.kind); g.position.set(b.x + 0.5, 0, b.z + 0.5); scene.add(g); const v = { kind: b.kind, g, hit: 0, beat: 0, quiet: 0, drop: 1, press: null, sink: null, blade: null, stack: null };
  v.slot = slot(g, 0, TOP + (R.CHOP[b.kind] || R.AUTOCHOP[b.kind] ? 0.05 : R.PRESSES[b.kind] ? 0.21 : b.kind === R.GRABBER ? -0.03 : 0), 0);
  if (R.PRESSES[b.kind]) { g.remove(g.children[1]); v.press = makePress(PRESS_COLOR[b.kind]); v.press.g.position.y = TOP; g.add(v.press.g); }
  v.cook = makeCooker(b.kind); if (v.cook) { g.remove(g.children[1]); g.add(v.cook.g); if (v.cook.slot) { v.slot.g.position.set(...v.cook.slot); v.slot.scale = v.cook.size || 1.25; v.slot.g.scale.setScalar(v.slot.scale); } }
  if (R.AUTOCHOP[b.kind]) v.blade = g.children[1];
  if (b.kind === R.RACK || R.WASH[b.kind]) v.stack = Array.from({ length: 6 }, (_, k) => { const m = itemModel(b.kind === R.RACK ? R.PLATE : R.DIRTY, 1); m.position.set(b.kind === R.RACK ? 0 : (k % 2 - 0.5) * 0.12, TOP + 0.04 + k * 0.065, 0); m.visible = false; g.add(m); return m; });
  if (R.WASH[b.kind]) {
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.36, 8), new THREE.MeshBasicMaterial({ color: '#bfeaf7', transparent: true, opacity: 0.75 })); water.position.set(0, TOP + 0.2, -0.13); g.add(water);
    v.sink = { on: 0, water, foam: Array.from({ length: 13 }, (_, k) => { const m = new THREE.Mesh(FOAM, FOAM_MAT), r = Math.sqrt(k / 13); m.position.set(Math.sin(k * 2.4) * 0.26 * r, 0, Math.cos(k * 2.4) * 0.22 * r); m.userData.r = 0.08 + (k * 7 % 5) * 0.015; g.add(m); return m; }) };
  }
  return v;
}
export function tableView(t, scene) {
  const g = still(t.fancy ? R.FANCY_KIND : R.TABLE_KIND); g.position.set(t.x + 0.5, 0, t.z + 0.5); scene.add(g); const k = t.fancy ? 0.3 : 0.27;
  return { fancy: t.fancy, g, drop: 1, dishes: [[-k, 0.2], [k, 0.2], [-k, -0.24], [k, -0.24]].map(([x, z]) => slot(g, x, TOP, z, 0.95)) };
}
export function removeView(v, scene) { scene.remove(v.g); }
// ---------- pictures for the shop ----------
const photos = {};
export function photo(kind) {
  if (photos[kind]) return photos[kind];
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 30); r.setSize(144, 144);
  s.add(new THREE.HemisphereLight('#ffffff', '#a59a88', 2.2)); const sun = new THREE.DirectionalLight('#fff0d0', 2); sun.position.set(2, 5, 4); s.add(sun);
  for (const k of [...new Set(R.BLUEPRINTS.map(b => b.kind).filter(k => k !== undefined))]) { const g = still(k), w = R.isTable(k) ? 1.75 : k === R.OVEN || k === R.TAP ? 1.3 : R.AUTOCHOP[k] || R.PRESSES[k] ? 1.25 : 1.08; s.add(g); c.position.set(1.5 * w, 2.6 * w, 3.4 * w); c.lookAt(0, w > 1.2 && w < 1.5 ? 0.78 : 0.55, 0); r.render(s, c); photos[k] = r.domElement.toDataURL(); s.remove(g); }
  r.dispose(); r.forceContextLoss(); return photos[kind];
}
