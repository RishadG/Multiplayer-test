// Models built from simple coloured shapes, and everything that can be carried.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as R from './rules.js';
import { isNew, addDish } from './dishes.js';
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export class Model {                          // collects shapes and merges them into one mesh
  constructor() { this.list = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.list.push(g); return this;
  }
  box(w, h, d, c, x, y, z, ...r) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, ...r); }
  cyl(r1, r2, h, c, x, y, z, ...r) { return this.add(new THREE.CylinderGeometry(r1, r2, h, 18), c, x, y, z, ...r); }
  ball(rad, c, x, y, z, ...r) { return this.add(new THREE.SphereGeometry(rad, 14, 10), c, x, y, z, ...r); }
  mesh(shadow = true) { const m = new THREE.Mesh(mergeGeometries(this.list), MAT); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const cache = new Map();
export function itemModel(item, n = 0, stage = 0) {      // stage: how far something has been cut, 0 to 6
  const key = item + ':' + (item & R.DIRTY ? n : 0) + ':' + stage; let m = cache.get(key); if (m) return m.clone();
  const M = new Model(), crust = '#b26a2c', crumb = '#ffe3ae', red = '#e23a2e', cut = stage / 6; let y = 0;
  const plate = (yy, c = '#ffffff') => { M.cyl(0.3, 0.2, 0.05, c, 0, yy + 0.03, 0); M.cyl(0.2, 0.2, 0.02, '#dfe9ea', 0, yy + 0.056, 0); };
  const slice = (yy, a = crust, b = crumb) => { M.box(0.36, 0.07, 0.34, a, 0, yy + 0.035, 0); M.box(0.31, 0.075, 0.29, b, 0, yy + 0.038, 0); M.cyl(0.18, 0.18, 0.07, a, 0, yy + 0.035, -0.15, 0, 0, 0, 1, 1, 0.5); };
  const round = (x, yy, z, r = 0.14, rz = 0) => { M.cyl(r, r, 0.035, red, x, yy, z, 0, 0, rz); M.cyl(r * 0.78, r * 0.78, 0.04, '#f4776a', x, yy, z, 0, 0, rz); if (!rz) for (let k = 0; k < 4; k++) M.ball(0.014, '#ffe08a', x + Math.sin(k * 1.57 + 0.6) * r * 0.45, yy + 0.02, z + Math.cos(k * 1.57 + 0.6) * r * 0.45); };
  if (item & R.DIRTY) { const t = Math.max(1, n); for (let i = 0; i < t; i++) plate(i * 0.07, '#e6e2d6'); const h = (t - 1) * 0.07 + 0.065; M.ball(0.07, '#8a5a2c', 0.05, h, 0.04, 0, 0, 0, 1, 0.3, 1); M.ball(0.05, '#d9a521', -0.09, h, -0.05, 0, 0, 0, 1, 0.3, 1); M.ball(0.035, '#8a5a2c', -0.03, h, 0.11, 0, 0, 0, 1, 0.3, 1); }
  if (item & R.PLATE) { plate(0); y = 0.07; }
  if (isNew(item)) { addDish(M, item, y, stage); m = M.mesh(); cache.set(key, m); return m.clone(); }
  if (item === R.BURNT && !stage) { for (const [x, z, r] of [[-0.09, 0.03, 0.13], [0.09, 0.05, 0.11], [0.01, -0.09, 0.12], [0, 0.02, 0.1]]) M.ball(r, r > 0.115 ? '#2a2322' : '#191514', x, r * 0.7 + (r === 0.1 ? 0.1 : 0), z, 0, x * 20, 0, 1, 0.75, 1); m = M.mesh(); cache.set(key, m); return m.clone(); }
  if (item & R.BREAD) {                       // the loaf gets shorter as slices fall off its right side
    M.add(new THREE.CapsuleGeometry(0.17, 0.32, 5, 14), '#cf8138', -0.29 * cut, 0.16, 0, 0, 0, Math.PI / 2, 1, 1 - cut * 0.84, 1.05);
    for (const x of [-0.14, 0, 0.14]) if (x < 0.2 - cut * 0.6) M.box(0.03, 0.03, 0.2, '#f3c27c', x * (1 - cut) - 0.29 * cut, 0.325, 0, 0, 0.5, 0);
    for (let k = 0; k < stage; k++) { const x = 0.36 - k * 0.095; M.cyl(0.17, 0.17, 0.045, crust, x, 0.13, 0.01, 0, 0, 0.95); M.cyl(0.145, 0.145, 0.052, crumb, x, 0.13, 0.01, 0, 0, 0.95); }
  }
  if (item & R.TOMATO) {
    M.ball(0.2, red, -0.2 * cut, 0.19, 0, 0, 0, 0, 1 - cut * 0.8, 0.9, 1);
    if (stage < 3) for (let k = 0; k < 5; k++) M.box(0.035, 0.02, 0.13, '#3f8f3a', -0.2 * cut + Math.sin(k * 1.257) * 0.055, 0.375, Math.cos(k * 1.257) * 0.055, 0.25, k * 1.257, 0);
    for (let k = 0; k < stage; k++) round(0.33 - k * 0.09, 0.11, 0.02, 0.15, 1);
  }
  const S = item & R.SLICED, C = item & R.CHEESE, T = item & R.CUT_TOMATO;
  const toast = item & (R.TOASTIE | R.BURNT);
  if (toast) ; else if (S && (C || T)) {
    slice(y); let h = y + 0.075;
    if (C) { M.box(0.42, 0.04, 0.4, '#ffc21f', 0, h + 0.018, 0.02, 0, 0.18, 0); h += 0.04; }
    if (T) { for (const [x, z] of [[-0.11, 0.13], [0.12, 0.13], [0.11, -0.09], [-0.12, -0.08]]) M.cyl(0.12, 0.12, 0.05, red, x, h + 0.022, z); h += 0.048; }
    slice(h);
  } else if (S) { slice(y); const L = M.list.length; slice(y + 0.07); for (const g of M.list.slice(L)) g.applyMatrix4(new THREE.Matrix4().makeRotationY(0.35).setPosition(0.07, 0, 0.05)); }
  else {
    if (C) { const o = T ? -0.08 : 0; M.add(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 10, 1, false, 0, 1.05), '#ffc21f', -0.12 + o, y + 0.1, -0.16); M.ball(0.045, '#e79a0c', 0.02 + o, y + 0.2, 0.05, 0, 0, 0, 1, 0.3, 1); M.ball(0.03, '#e79a0c', 0.09 + o, y + 0.2, -0.02, 0, 0, 0, 1, 0.3, 1); }
    if (T) { round(-0.1, y + 0.02, 0.06); round(0.09, y + 0.045, 0.02); round(-0.01, y + 0.07, -0.07); }
  }
  if (toast) {
    const b = item & R.BURNT, a = b ? '#2a2322' : '#a85a1c', c = b ? '#1c1817' : '#e39a45', ooze = b ? '#4a3420' : '#ffb71a';
    slice(y, a, c); M.box(0.43, 0.05, 0.4, ooze, 0, y + 0.085, 0.01, 0, 0.1, 0); if (!b) for (const x of [-0.14, 0.05, 0.16]) M.box(0.05, 0.07, 0.03, ooze, x, y + 0.055, 0.2);
    const up = T ? 0.045 : 0; if (T) for (const [x, z] of [[-0.11, 0.13], [0.12, 0.13], [0.11, -0.09], [-0.12, -0.08]]) M.cyl(0.12, 0.12, 0.05, red, x, y + 0.13, z);
    slice(y + 0.1 + up, a, c); for (const x of [-0.11, 0, 0.11]) M.box(0.028, 0.012, 0.33, b ? '#0e0c0c' : '#6e3710', x, y + 0.178 + up, 0, 0, 0.5, 0);
  }
  m = M.mesh(); cache.set(key, m); return m.clone();
}
export function slot(parent, x, y, z, scale = 1.25) {     // shows whatever item is in one place
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); parent.add(g); let key = '', was = 0, t = 0;
  const me = { g, scale, set(item, n = 0, dt = 0, stage = 0) {
    const k = item ? item + ':' + n + ':' + stage : '';
    if (k !== key) { key = k; g.clear(); if (item) { g.add(itemModel(item, n, stage)); if (item !== was) t = 1; } was = item; }
    if (t > 0) { t = Math.max(0, t - dt * 6); g.scale.setScalar(me.scale * (1 + 0.28 * Math.sin(t * Math.PI))); }
  } }; return me;
}
// ---------- the sandwich press ----------
export function makePress(color = '#dd4e36') {
  const g = new THREE.Group(), base = new Model().box(0.88, 0.14, 0.76, new THREE.Color(color).multiplyScalar(0.85), 0, 0.09, 0).box(0.74, 0.04, 0.6, '#30373b', 0, 0.17, 0); for (const x of [-0.24, -0.08, 0.08, 0.24]) base.box(0.05, 0.02, 0.56, '#4b555a', x, 0.195, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.2, -0.37);
  lid.add(new Model().box(0.88, 0.13, 0.74, color, 0, 0.12, 0.37).box(0.74, 0.05, 0.6, '#30373b', 0, 0.035, 0.37).box(0.5, 0.05, 0.4, new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3), 0, 0.19, 0.36).box(0.5, 0.06, 0.07, '#2b2f33', 0, 0.15, 0.84).box(0.06, 0.06, 0.12, '#2b2f33', -0.2, 0.15, 0.77).box(0.06, 0.06, 0.12, '#2b2f33', 0.2, 0.15, 0.77).mesh());
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#555555' })); lamp.position.set(0.33, 0.1, 0.39); g.add(base.mesh(), lid, lamp);
  return { g, lid, lamp, ang: -1.25, vel: 0, fire: 0, beep: 0, hiss: 0 };
}
export const tomatoCrate = () => {
  const M = new Model().box(0.84, 0.2, 0.74, '#a86f3c', 0, 0.1, 0).box(0.74, 0.21, 0.64, '#5a2a1c', 0, 0.105, 0);
  for (const [x, z, y] of [[-0.22, -0.12, 0], [0.04, -0.14, 0.02], [0.24, 0.04, 0], [-0.1, 0.14, 0.01], [0.15, 0.2, -0.02], [0.02, 0, 0.14]]) { M.ball(0.135, '#e23a2e', x, 0.26 + y, z, 0, 0, 0, 1, 0.9, 1); for (const a of [0, 1.57]) M.box(0.1, 0.02, 0.03, '#3f8f3a', x, 0.385 + y, z, 0, x * 9 + a, 0); }
  return M.mesh();
};
