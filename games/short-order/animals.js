// The chefs: cats and dogs. Each is a body, a head and a tail, so heads can nod and tails can wag.
import * as THREE from 'three';
import { Model } from './food.js';
const H = 0.3, PINK = '#f59aa6', DARK = '#231d1c';
// Colours the points of a finely divided shape, so markings have clean edges. marks: [test(x, y, z) -> 0 to 1, colour]
function painted(geo, base, marks) {
  const g = geo.toNonIndexed(), P = g.attributes.position, a = new Float32Array(P.count * 3), c = new THREE.Color(), list = marks.map(([f, k]) => [f, new THREE.Color(k)]);
  for (let i = 0; i < P.count; i++) { c.set(base); for (const [f, k] of list) { const t = f(P.getX(i), P.getY(i), P.getZ(i)); if (t > 0) c.lerp(k, Math.min(1, t)); } c.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const spot = (cx, cy, cz, r) => (x, y, z) => (r - Math.hypot(x - cx, y - cy, z - cz)) / 0.012 + 0.5;
let fine = false;                              // detailed for the lobby's close-up, light for the kitchen, where chefs are small
class Part extends Model { ball(rad, c, x, y, z, ...r) { return fine ? super.ball(rad, c, x, y, z, ...r) : this.add(rad < 0.06 ? new THREE.SphereGeometry(rad, 7, 5) : new THREE.SphereGeometry(rad, 10, 7), c, x, y, z, ...r); } }
class Head extends Part {
  constructor() { super(); this.marks = []; }
  // a coloured patch hugging the head, pointing towards (x, y, z). r sets its size: 0.12 is a spot, 0.28 covers half the head
  patch(x, y, z, r, c, out = 0.007) { const l = Math.hypot(x, y, z), d = H + out - r, a = Math.acos(Math.min(1, (H * H + d * d - r * r) / (2 * H * d))); this.marks.push([(px, py, pz) => (a - Math.acos(Math.max(-1, Math.min(1, (px * x + py * y + pz * z) / l / H)))) / 0.05 + 0.5, c]); return this; }
  eyes(c = DARK, x = 0.115, y = 0.03) { for (const s of [-1, 1]) { this.ball(0.05, c, s * x, y, 0.262, 0, 0, 0, 0.9, 1.2, 0.6); this.ball(0.018, '#ffffff', s * x + 0.014, y + 0.025, 0.292); } return this; }
  blush(c = '#f7a8a0') { for (const s of [-1, 1]) this.ball(0.045, c, s * 0.19, -0.055, 0.225, 0, s * 0.6, 0, 1, 0.65, 0.3); return this; }
  // stripes that run over the top of the head from the forehead
  stripes(c, xs = [-0.085, 0, 0.085]) { for (const x of xs) this.add(new THREE.TorusGeometry(Math.sqrt(H * H - x * x), 0.017, 5, 12, x ? 0.6 : 0.85), c, x, 0, 0, 0, -Math.PI / 2, 0).list.at(-1).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.55)); return this; }
  catFace(muzzle, nose = '#ef7f8f') { for (const s of [-1, 1]) { this.ball(0.068, muzzle, s * 0.043, -0.075, 0.262, 0, 0, 0, 1, 0.8, 0.8); for (const k of [0, 1]) this.box(0.15, 0.007, 0.007, '#ffffff', s * 0.2, -0.06 - k * 0.04, 0.262, 0, s * -0.35, s * (0.12 - k * 0.24)); } return this.ball(0.026, nose, 0, -0.035, 0.32, 0, 0, 0, 1.2, 0.8, 0.8); }
  catEars(c, inner = PINK, tip) { for (const s of [-1, 1]) { this.add(new THREE.ConeGeometry(0.145, 0.3, 14), c, s * 0.2, 0.285, -0.01, 0, 0, -s * 0.46, 1, 1, 0.55); this.add(new THREE.ConeGeometry(0.095, 0.21, 12), inner, s * 0.197, 0.27, 0.042, 0.06, 0, -s * 0.46, 1, 1, 0.4); if (tip) this.add(new THREE.ConeGeometry(0.05, 0.1, 10), tip, s * 0.205, 0.362, -0.01, 0, 0, -s * 0.38, 1.05, 1.05, 0.62); } return this; }
  dogFace(muzzle, o = {}) { const { w = 1, len = 1, tongue = 1, nose = DARK } = o; this.ball(0.125, muzzle, 0, -0.085, 0.24, 0, 0, 0, 1.05 * w, 0.78, 0.95 * len); this.ball(0.042, nose, 0, -0.035, 0.27 + 0.085 * len, 0, 0, 0, 1.25, 0.85, 0.8); if (tongue) this.ball(0.042, '#f0788a', 0.0, -0.165, 0.25 + 0.07 * len, 0.5, 0, 0, 0.9, 1.2, 0.35); return this; }
  pointEars(c, inner = '#f7c9b6', k = 1) { for (const s of [-1, 1]) { this.add(new THREE.ConeGeometry(0.132 * k, 0.29 * k, 14), c, s * 0.2, 0.27 + 0.02 * k, -0.02, 0, 0, -s * 0.38, 1, 1, 0.6); this.add(new THREE.ConeGeometry(0.084 * k, 0.21 * k, 12), inner, s * 0.198, 0.262 + 0.015 * k, 0.034, 0.05, 0, -s * 0.38, 1, 1, 0.45); } return this; }
  flopEars(c, k = 1) { for (const s of [-1, 1]) this.ball(0.125, c, s * 0.3, 0.03 - 0.05 * k, -0.02, 0, 0, s * 0.3, 0.5, 1.45 * k, 0.95); return this; }
  hat() { return this.cyl(0.1, 0.095, 0.09, '#ffffff', 0, 0.325, -0.01, -0.08).ball(0.125, '#ffffff', 0, 0.39, -0.015, -0.08, 0, 0, 1, 0.68, 1).cyl(0.106, 0.106, 0.026, '#e9e4d8', 0, 0.29, -0.008, -0.08); }
}
const curve = (pts, r, c, tip) => M => {
  const path = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(path, fine ? 26 : 14, r, fine ? 10 : 6), e = path.getPoint(1), near = path.getPoint(0.74);
  M.list.push(painted(geo, c, tip ? [[(x, y, z) => (Math.hypot(near.x - e.x, near.y - e.y, near.z - e.z) - Math.hypot(x - e.x, y - e.y, z - e.z)) / 0.012, tip]] : [])); M.ball(r, tip || c, e.x, e.y, e.z).ball(r, c, ...pts[0]);
};
const catTail = (c, tip) => curve([[0, 0, 0], [0, 0.02, -0.16], [0.04, 0.16, -0.27], [0.03, 0.36, -0.25], [-0.03, 0.46, -0.19]], 0.045, c, tip);
const curl = (c, tip, r = 0.062) => curve([[0, 0.02, 0.03], [0, 0.12, -0.09], [0, 0.27, -0.11], [0, 0.34, 0.0], [0.05, 0.27, 0.06], [0.09, 0.19, 0.0]], r, c, tip);
const bands = c => [-0.1, 0.03, 0.15].map(k => [(x, y, z) => z < 0.06 ? (0.02 - Math.abs(y - k)) / 0.01 : 0, c]);      // stripes across the back
// fur: main colour. paw: feet and hands. front: chest. head, body and tail add the markings.
export const ANIMALS = [
  { name: 'Ginger tabby', kind: 'cat', fur: '#f0963c', paw: '#fff3e0', front: '#fff3e0', head: h => h.stripes('#c9651c').patch(0.9, -0.1, -0.5, 0.13, '#c9651c').patch(-0.9, -0.1, -0.5, 0.13, '#c9651c').catEars('#f0963c').catFace('#fff3e0').eyes().blush(), body: bands('#c9651c'), tail: catTail('#f0963c', '#c9651c') },
  { name: 'Tuxedo', kind: 'cat', fur: '#34343c', paw: '#ffffff', front: '#ffffff', head: h => h.patch(0, -0.55, 1, 0.24, '#ffffff', 0.004).patch(0, 0.1, 1, 0.13, '#ffffff').catEars('#34343c').catFace('#ffffff').eyes('#9ed04b').eyePupils(), tail: catTail('#34343c', '#ffffff') },
  { name: 'Calico', kind: 'cat', fur: '#fff6ea', paw: '#fff6ea', front: '#fff6ea', head: h => h.patch(0.75, 0.75, 0.35, 0.265, '#ee9440').patch(-0.8, 0.65, 0.1, 0.262, '#4a3b38').patch(0.1, 0.2, -1, 0.25, '#ee9440').catEars('#ee9440', PINK).catFace('#fff6ea').eyes().blush(), body: [[spot(0.16, 0.13, -0.16, 0.16), '#ee9440'], [spot(-0.16, -0.06, -0.15, 0.15), '#4a3b38']], tail: catTail('#4a3b38', '#ee9440'), leftEar: '#4a3b38' },
  { name: 'Siamese', kind: 'cat', fur: '#f3e3c8', paw: '#5d4238', front: '#fbf1de', head: h => h.patch(0, -0.25, 1, 0.235, '#5d4238', 0.004).catEars('#5d4238', '#b98a86').catFace('#6d5046', '#3a2925').eyes('#3f9be8').eyePupils(), tail: catTail('#5d4238') },
  { name: 'Grey tabby', kind: 'cat', fur: '#8f9aa6', paw: '#f3f5f7', front: '#f3f5f7', head: h => h.stripes('#5a6571').patch(0.9, -0.1, -0.5, 0.13, '#5a6571').patch(-0.9, -0.1, -0.5, 0.13, '#5a6571').catEars('#8f9aa6').catFace('#f3f5f7').eyes('#f2b632').eyePupils(), body: bands('#5a6571'), tail: catTail('#8f9aa6', '#5a6571') },
  { name: 'White cat', kind: 'cat', fur: '#fffdf8', paw: '#fffdf8', front: '#fffdf8', head: h => h.catEars('#fffdf8').catFace('#fffdf8').eyes('#4aa7d8').eyePupils().blush(), tail: catTail('#fffdf8') },
  { name: 'Corgi', kind: 'dog', fur: '#e8964a', paw: '#ffffff', front: '#ffffff', head: h => h.patch(0, 0.25, 1, 0.12, '#ffffff').patch(0, -0.6, 1, 0.24, '#ffffff', 0.004).pointEars('#e8964a', '#f7c9b6', 1.2).dogFace('#ffffff').eyes().blush(), tail: M => M.ball(0.085, '#ffffff', 0, 0.03, -0.05) },
  { name: 'Shiba', kind: 'dog', fur: '#d9833a', paw: '#fff3e0', front: '#fff3e0', head: h => h.patch(0.7, -0.45, 0.75, 0.215, '#fff3e0', 0.005).patch(-0.7, -0.45, 0.75, 0.215, '#fff3e0', 0.005).pointEars('#d9833a', '#fff3e0', 0.92).dogFace('#fff3e0', { w: 0.95 }).eyes().brows('#fff3e0').blush(), tail: curl('#d9833a', '#fff3e0') },
  { name: 'Beagle', kind: 'dog', fur: '#fff8ee', paw: '#fff8ee', front: '#ffffff', head: h => h.patch(0.85, 0.35, 0.25, 0.27, '#a8602c').patch(-0.85, 0.35, 0.25, 0.27, '#a8602c').patch(0, 0.5, -1, 0.275, '#a8602c').flopEars('#8a4a20', 1.15).dogFace('#ffffff').eyes(), body: [[spot(0, 0.09, -0.22, 0.24), '#3a2f2c']], tail: curve([[0, 0, 0], [0, 0.1, -0.12], [0, 0.26, -0.17], [0.01, 0.38, -0.14]], 0.045, '#3a2f2c', '#ffffff') },
  { name: 'Dalmatian', kind: 'dog', fur: '#ffffff', paw: '#ffffff', front: '#ffffff', head: h => { for (const [x, y, z, r] of [[0.75, 0.6, 0.5, 0.15], [-0.35, 0.9, 0.35, 0.12], [0.3, 0.7, -0.8, 0.15], [-0.7, 0.35, -0.7, 0.16], [0.9, -0.25, -0.35, 0.13], [-0.85, 0.1, 0.55, 0.11], [0.05, 0.1, -1, 0.13]]) h.patch(x, y, z, r, '#2b2828'); return h.flopEars('#2b2828').dogFace('#ffffff').eyes(); }, body: [[0.17, 0.16, -0.16], [-0.13, 0.08, -0.2], [0.07, -0.06, -0.23], [-0.2, -0.1, -0.11], [0.23, -0.03, -0.04], [-0.02, 0.2, -0.22]].map(([x, y, z], i) => [spot(x, y, z, 0.048 + i % 3 * 0.009), '#2b2828']), tail: curve([[0, 0, 0], [0, 0.08, -0.14], [0.02, 0.22, -0.22], [0.02, 0.36, -0.22]], 0.038, '#ffffff', '#2b2828') },
  { name: 'Husky', kind: 'dog', fur: '#6f7f8f', paw: '#ffffff', front: '#ffffff', head: h => h.patch(0.5, -0.3, 0.9, 0.24, '#ffffff', 0.005).patch(-0.5, -0.3, 0.9, 0.24, '#ffffff', 0.005).pointEars('#6f7f8f', '#ffffff', 1).dogFace('#ffffff').eyes('#4db4f0').eyePupils().brows('#ffffff'), tail: curl('#6f7f8f', '#ffffff', 0.07) },
  { name: 'Pug', kind: 'dog', fur: '#e6c391', paw: '#e6c391', front: '#f0d5aa', head: h => { h.ball(0.03, '#a98455', 0, 0.12, 0.275, 0, 0, 0, 1.9, 0.45, 0.5).ball(0.028, '#a98455', 0, 0.175, 0.25, 0, 0, 0, 1.5, 0.45, 0.5); for (const s of [-1, 1]) h.ball(0.1, '#3a2d2a', s * 0.235, 0.19, 0.02, 0.3, 0, s * -0.7, 0.55, 1.05, 0.9); return h.dogFace('#4a3a35', { w: 1.2, len: 0.72 }).eyes(DARK, 0.135, 0.045); }, tail: curl('#e6c391', null, 0.045) },
];
Head.prototype.eyePupils = function () { for (const s of [-1, 1]) { this.ball(0.03, DARK, s * 0.112, 0.03, 0.282, 0, 0, 0, 0.75, 1.35, 0.6); this.ball(0.015, '#ffffff', s * 0.112 + 0.014, 0.056, 0.298); } return this; };
Head.prototype.brows = function (c) { for (const s of [-1, 1]) this.ball(0.032, c, s * 0.1, 0.125, 0.262, 0, 0, s * -0.3, 1.2, 0.75, 0.5); return this; };

// The apron and scarf are in the player's colour, and the scarf also shows from behind.
export function makeAnimal(i, color, detailed = false) {
  fine = detailed;
  const a = ANIMALS[i] || ANIMALS[0], g = new THREE.Group(), B = new Part(), tied = new THREE.Color(color).multiplyScalar(0.78);
  for (const x of [-0.115, 0.115]) B.cyl(0.08, 0.075, 0.24, a.fur, x, 0.18, 0).ball(0.095, a.paw, x, 0.055, 0.045, 0, 0, 0, 1, 0.62, 1.25);
  { const side = [], n = fine ? 34 : 20; for (let k = 0; k <= n; k++) { const t = k / n * (Math.PI * 0.235 + 0.2), q = Math.PI * 0.1175, e = t < q ? t / 0.235 : t > q + 0.2 ? (t - 0.2) / 0.235 : Math.PI / 2; side.push(new THREE.Vector2(Math.max(1e-4, 0.235 * Math.sin(e)), -0.235 * Math.cos(e) + (t < q ? -0.1 : t > q + 0.2 ? 0.1 : -0.1 + t - q))); }      // a capsule with points all the way up, so markings stay sharp
    B.list.push(painted(new THREE.LatheGeometry(side, fine ? 44 : 24), a.fur, [[(x, y, z) => z > 0.05 ? (0.135 - Math.abs(x)) / 0.015 : 0, a.front], ...(a.body || [])]).translate(0, 0.5, 0)); }
  B.add(new THREE.CylinderGeometry(0.246, 0.262, 0.32, 18, 1, true, -1.25, 2.5), color, 0, 0.45, 0.004).ball(0.05, tied, 0, 0.44, 0.245, 0, 0, 0, 1.7, 1.1, 0.4);            // apron with a pocket
  B.add(new THREE.TorusGeometry(0.245, 0.02, fine ? 5 : 4, 16), tied, 0, 0.6, 0, Math.PI / 2); for (const s of [-1, 1]) B.ball(0.06, tied, s * 0.065, 0.6, -0.26, 0, 0, s * 0.5, 1.15, 0.65, 0.5);   // strings tied in a bow
  B.add(new THREE.TorusGeometry(0.165, 0.052, fine ? 7 : 5, fine ? 20 : 14), color, 0, 0.75, 0, Math.PI / 2).add(new THREE.ConeGeometry(0.1, 0.17, 4), color, 0, 0.68, 0.185, Math.PI - 0.25, 0, 0, 1.1, 1, 0.4);
  const body = B.mesh(); g.add(body);
  const h = new Head(); a.head(h); h.list.push(painted(new THREE.SphereGeometry(H, fine ? 56 : 32, fine ? 40 : 22), a.fur, h.marks)); if (a.leftEar) { h.add(new THREE.ConeGeometry(0.149, 0.306, 14), a.leftEar, -0.2, 0.285, -0.016, 0, 0, 0.46, 1, 1, 0.55); } h.hat();
  const head = h.mesh(); head.position.y = 1.0; head.scale.set(1.08, 0.97, 1); g.add(head);
  const T = new Part(); a.tail(T); const tail = T.mesh(); tail.position.set(0, 0.4, -0.2); g.add(tail);
  const hand = x => { const m = new Part().add(new THREE.CapsuleGeometry(0.066, 0.18, fine ? 4 : 2, fine ? 8 : 6), a.fur, 0, 0, 0.1, Math.PI / 2).ball(0.082, a.paw, 0, 0, 0.24).mesh(); m.position.set(x, 0.66, 0.1); g.add(m); return m; };
  return { g, body, head, tail, L: hand(-0.25), R: hand(0.25) };
}
