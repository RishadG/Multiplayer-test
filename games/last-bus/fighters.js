// How the people move: every pose they strike, and the things they hold and break. Their bodies are in people.js, the shading in cel.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { A, ACT, M, isAirAct } from './rules.js';
import { cel, line, light, faceMaterial, LOOK } from './cel.js';
import { build, PARENT } from './people.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const toon = cel; const outline = line(.02), inkBody = line(.011);

// ================= Shapes =================
export function soft(x, y, z, e = .45, seg = 10) {        // a box with soft corners; e = 1 is an egg, .2 is nearly a box
  const g = new THREE.SphereGeometry(1, seg + 4, seg), p = g.attributes.position, n = g.attributes.normal, w = (v, k) => Math.sign(v) * Math.abs(v) ** k, t = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); p.setXYZ(i, w(a, e) * x / 2, w(b, e) * y / 2, w(c, e) * z / 2); t.set(w(a, 2 - e) / x, w(b, 2 - e) / y, w(c, 2 - e) / z).normalize(); n.setXYZ(i, t.x, t.y, t.z); }
  return g;
}
const ball = (r, sx = 1, sy = 1, sz = 1) => soft(r * 2 * sx, r * 2 * sy, r * 2 * sz, 1), limb = (r, len, r2 = r) => { const g = new THREE.CapsuleGeometry(1, 1, 4, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), up = y > 0, R = up ? r : r2; p.setXYZ(i, p.getX(i) * R, (up ? (y - .5) * R : (y + .5) * R - len), p.getZ(i) * R); } return g; };
const cyl = (r, h, r2 = r, n = 12) => new THREE.CylinderGeometry(r, r2, h, n), ring = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, 16, arc);
export function paint(g, color, pos = [0, 0, 0], rot = [0, 0, 0], bone) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1)));
  const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (bone !== undefined) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  return g;
}
export const merge = list => mergeGeometries(list);

const SCALE = { p0: .95, p1: 1.03, p2: .9, p3: .93, m0: .92, m1: .9, m2: .92, m3: .95, m4: .84, m5: 1.13, m6: 1.24 };

// ================= Poses =================
// r: hips [forward, up, lean, twist], t: chest [lean, twist], h: head lean, R and L: arms [forward, outward, elbow], p and q: right and left leg [forward, outward, knee]
const ORDER = { r: [0, 4], t: [4, 2], h: [6, 1], R: [7, 3], L: [10, 3], p: [13, 3], q: [16, 3] }, SIZE = 19;
const pose = (o, base) => { const a = base ? base.slice() : new Float32Array(SIZE); for (const k in o) { const [i] = ORDER[k], v = Array.isArray(o[k]) ? o[k] : [o[k]]; v.forEach((n, j) => { a[i + j] = n; }); } return a; };
const STAND = pose({ r: [0, -.03, .02, 0], t: [.12, .25], h: -.08, R: [.55, .3, 1.75], L: [1, .25, 1.55], p: [-.25, .14, .3], q: [.38, .14, .4] });
const LOOSE = pose({ r: [0, -.01, 0, 0], t: [.04, .1], h: 0, R: [.1, .22, .5], L: [.05, .22, .55], p: [-.08, .1, .1], q: [.12, .1, .14] });
const BIG = pose({ t: [.22, .1], R: [.25, .55, .9], L: [.3, .55, .95], h: -.12 }, STAND);
const K = (...keys) => keys.map(([t, o]) => [t, o]), kick = (t0, t1, o = {}) => K([0, { t: [-.1, 0], p: [.6, .1, 1.6] }], [t0, { r: [.1, .02, -.25, .3], t: [-.25, -.2], p: [1.75, .1, .05], q: [-.1, .1, .1], R: [-.4, .5, .8], L: [.9, .4, 1.4], ...o }], [t1, { p: [1.6, .1, .15], r: [.1, .02, -.2, .3] }], [t1 + .14, {}]);
const punchR = (a, b, y = 1.8, o = {}) => K([0, { t: [.05, -.5], R: [-.3, .35, 2.1] }], [a, { r: [.12, -.05, .06, .2], t: [.2, .95], R: [y, .05, .02], L: [.5, .3, 1.9], p: [-.85, .12, .1], q: [.85, .12, .7], ...o }], [b, { t: [.2, .9], R: [y, .05, .12] }], [b + .14, {}]);
const punchL = (a, b, y = 1.8, o = {}) => K([0, { t: [.05, .5], L: [.1, .3, 2.1] }], [a, { r: [.12, -.05, .06, -.1], t: [.2, -.65], L: [y, .05, .02], R: [.4, .3, 2], p: [-.8, .12, .1], q: [.8, .12, .7], ...o }], [b, { t: [.2, -.6], L: [y, .05, .12] }], [b + .14, {}]);
const upper = (a, b) => K([0, { r: [0, -.18, .2, 0], t: [.45, -.6], R: [-.5, .3, 1], p: [-.3, .15, 1], q: [.6, .15, 1.1] }], [a, { r: [.12, .06, -.15, .3], t: [-.25, .8], R: [2.6, .1, .5], L: [.2, .5, 1.4], p: [-.45, .1, .05], q: [.2, .1, .15], h: -.3 }], [b, { R: [2.7, .1, .4], t: [-.25, .7] }], [b + .2, {}]);
const overhead = (a, b, w = 0) => K([0, { t: [-.3, -.5], R: [2.6, .3, .7], L: [2.2, .2, .9] }], [Math.max(w, a - .09), { t: [-.4, -.6], R: [3, .3, .6], L: [2.6, .2, .8] }], [a, { r: [.15, -.16, .2, .2], t: [.65, .6], R: [.9, .1, .1], L: [.8, .1, .4], p: [-.7, .15, .3], q: [.8, .15, 1] }], [b, { t: [.6, .5], R: [.75, .1, .1] }], [b + .2, {}]);
const wide = (a, b, w = .1) => K([0, { t: [0, -1], R: [.8, .9, .7], r: [0, -.06, 0, -.4] }], [Math.max(w, a - .08), { t: [0, -1.2], R: [.9, 1.1, .5], r: [0, -.06, 0, -.6] }], [a, { t: [.15, .9], R: [1.7, .2, .1], r: [.1, -.06, .05, .5], p: [-.5, .15, .2], q: [.6, .15, .6] }], [b, { t: [.15, 1.3], R: [1.55, -.4, .3], r: [.1, -.06, .05, .7] }], [b + .2, {}]);
const LIE = { r: [0, -.46, -1.52, 0], t: [-.02, 0], h: -.1, R: [.5, 1.1, .3], L: [.3, 1, .4], p: [.15, .2, .15], q: [.35, .2, .5] };
const ANIM = {
  J1: punchL(.06, .14), J2: punchR(.06, .14), J3: punchR(.1, .2, 1.35, { t: [.35, 1.1], r: [.2, -.12, .1, .3] }), FIN: punchR(.13, .28, 2, { r: [.32, -.14, .16, .35], t: [.3, 1.2], q: [1, .12, .95], p: [-.95, .12, .1] }), HEAVY: upper(.17, .3),
  ELBOW: K([0, { t: [.2, .6], R: [.9, .2, 2] }], [.08, { t: [-.2, -.9], R: [-1.3, .4, 2.1], h: .1, r: [-.12, -.05, -.1, -.3] }], [.2, { t: [-.2, -.9], R: [-1.3, .4, 2.1] }], [.32, {}]),
  STOMP: K([0, { p: [1.2, .1, 1.7], t: [.1, 0] }], [.14, { p: [.55, .1, .1], r: [.1, -.06, .1, 0], t: [.3, 0] }], [.26, { p: [.5, .1, .1], t: [.3, 0] }], [.38, {}]),
  RUSH: K([0, { r: [.1, -.1, .35, .4], t: [.35, .9], R: [.7, .25, 2.2], L: [-.5, .4, 1], p: [-1, .1, .3], q: [.9, .1, .9] }], [.32, { r: [.15, -.08, .3, .4], t: [.3, .9], R: [.8, .25, 2.2] }], [.56, {}]),
  JUMP: K([0, { r: [0, 0, .05, 0], R: [2.2, .5, .5], L: [2, .5, .5], p: [.2, .1, .4], q: [1.1, .1, 1.5] }], [.3, { R: [.8, .9, .8], L: [.8, .9, .8], p: [.6, .1, 1.2], q: [1, .1, 1.4] }], [.7, { R: [1.8, .8, .4], L: [1.8, .8, .4], p: [.1, .1, .4], q: [.5, .1, .7] }]),
  AIRKICK: K([0, { p: [.5, .1, 1.4] }], [.07, { r: [0, .05, -.35, .2], t: [-.1, 0], p: [1.75, .05, .02], q: [.6, .1, 1.8], R: [-.3, .6, .8], L: [1, .5, 1.2] }]),
  SLAM: K([0, { t: [-.4, 0], R: [3, .25, .4], L: [3, .25, .4], p: [.4, .1, 1.4], q: [.6, .1, 1.5], r: [0, 0, -.1, 0] }], [.22, { t: [.5, 0], R: [1.2, .2, .2], L: [1.2, .2, .2], r: [0, 0, .4, 0] }]), SLAMMED: K([0, { r: [.1, -.34, .4, 0], t: [.7, 0], R: [.7, .15, .1], L: [.7, .15, .1], p: [.4, .3, 1.8], q: [1.3, .3, 1.7], h: -.3 }], [.28, { r: [.1, -.32, .4, 0], t: [.65, 0], R: [.7, .15, .1], L: [.7, .15, .1], p: [.4, .3, 1.8], q: [1.3, .3, 1.7] }], [.45, {}]),
  DIVE: K([0, { r: [0, 0, -.75, .1], t: [0, 0], p: [1.6, .05, .02], q: [.9, .1, 1.7], R: [-.2, .8, .4], L: [.2, .8, .4] }]),
  HOLD: K([0, { t: [.15, .1], R: [1.35, .1, .6], L: [1.35, .1, .6] }]), KNEE: K([0, { t: [.3, 0], R: [1.2, .1, .9], L: [1.2, .1, .9], p: [-.6, .1, .8] }], [.08, { t: [.35, .3], r: [.1, .03, -.1, .3], R: [1, .1, 1.2], L: [1, .1, 1.2], p: [1.7, .1, 2.1], q: [0, .1, .05] }], [.2, { p: [1.2, .1, 1.8], R: [1.2, .1, .9], L: [1.2, .1, .9] }]),
  THROW: K([0, { r: [-.1, -.12, -.1, -.5], t: [0, -.9], R: [.9, .4, .6], L: [.9, .4, .6] }], [.15, { r: [.2, -.1, .2, .5], t: [.4, .8], R: [1.6, .2, .1], L: [1.6, .2, .1], p: [-.8, .1, .1], q: [.8, .1, .8] }], [.3, { t: [.4, .8], R: [1.5, .2, .1], L: [1.5, .2, .1] }], [.44, {}]),
  PILE: K([0, { t: [-.1, 0], R: [1.2, .2, 1], L: [1.2, .2, 1], p: [.3, .1, .8], q: [.5, .1, 1] }], [.5, { t: [-.2, 0], R: [1.3, .2, 1], L: [1.3, .2, 1], p: [1, .2, 1.4], q: [1, .2, 1.4] }], [.62, { r: [0, -.4, 0, 0], t: [.3, 0], R: [1, .3, .6], L: [1, .3, .6], p: [1.5, .4, 1], q: [1.5, .4, 1] }], [.88, { r: [0, -.4, 0, 0], p: [1.5, .4, 1], q: [1.5, .4, 1] }], [1.04, {}]),
  SWING: wide(.14, .22, .04), BIGSWING: overhead(.27, .42, .16), TOSS: overhead(.12, .2), PICK: K([0, { r: [.05, -.3, .4, 0], t: [.6, .3], R: [.6, .1, .1], p: [.2, .2, 1.5], q: [1.2, .2, 1.6] }], [.2, {}]),
  RISE: K([0, { r: [0, -.3, .2, 0], t: [.5, -.6], R: [-.4, .3, 1.2], p: [.2, .15, 1.6], q: [1, .15, 1.6] }], [.1, { r: [.1, .75, -.12, .5], t: [-.2, .9], R: [2.95, .05, .1], L: [0, .4, 1.6], p: [-.1, .1, .2], q: [1.2, .1, 1.9], h: -.4 }], [.4, { r: [.1, .85, -.1, 1], t: [-.2, .9], R: [2.95, .05, .1], L: [0, .4, 1.6], q: [1, .1, 1.7], h: -.4 }], [.66, { r: [0, 0, 0, 0] }], [.75, {}]),
  FIREBALL: K([0, { t: [0, -1.1], R: [-.3, .3, 1.7], L: [-.1, .3, 1.7], r: [-.08, -.1, 0, -.3] }], [.16, { r: [.2, -.12, .12, .3], t: [.25, .5], R: [1.5, .02, .05], L: [1.5, .02, .05], p: [-.8, .1, .1], q: [.8, .1, .8] }], [.36, { t: [.25, .5], R: [1.5, .02, .05], L: [1.5, .02, .05] }], [.5, {}]),
  LARIAT: K([0, { r: [0, -.05, .05, 0], t: [.05, 0], R: [.1, 1.5, .1], L: [.1, 1.5, .1], p: [-.15, .3, .3], q: [.2, .3, .3] }], [.85, { t: [.05, 0], R: [.1, 1.5, .1], L: [.1, 1.5, .1] }], [1, {}]),
  CYCLONE: K([0, { r: [0, .2, .1, 0], t: [0, 0], p: [.2, 1.45, .05], q: [-.05, .05, .2], R: [.4, .9, 1.2], L: [.4, .9, 1.2] }], [.6, { r: [0, .3, .1, 0], p: [.2, 1.45, .05], R: [.4, .9, 1.2], L: [.4, .9, 1.2] }], [.72, {}]),
  BLAST: K([0, { t: [0, -.6], L: [.2, .3, 1.5], r: [-.1, -.1, 0, -.4] }], [.17, { r: [-.05, -.12, -.1, -.35], t: [-.05, -.5], L: [1.55, .02, .1], R: [1.2, .1, .9], p: [-.7, .2, .2], q: [.7, .2, .7] }], [.4, { t: [0, -.45], L: [1.5, .02, .15], R: [1.2, .1, .9] }], [.52, {}]),
  LEVEL: K([0, { t: [-.15, .2], R: [3, .15, .15], L: [.3, .5, 1.8], h: -.3, r: [0, .04, 0, .3] }]), WIN: K([0, { t: [-.12, .2], R: [2.9, .3, .3], L: [2.9, .3, .3], h: -.25, r: [0, .02, 0, .3] }]),
  HURT: K([0, { r: [-.18, -.06, -.28, 0], t: [-.55, -.45], h: -.6, R: [.7, 1, .5], L: [.8, 1, .4] }], [.16, { r: [-.08, -.06, -.05, 0], t: [.2, -.2], h: .2, R: [.4, .5, 1.2], L: [.4, .5, 1.2] }], [.32, {}]),
  DAZED: K([0, { r: [0, -.12, .1, 0], t: [.75, .1], h: .35, R: [.2, .15, .3], L: [.25, .15, .3], p: [-.2, .15, .7], q: [.45, .15, .9] }]),
  FLY: K([0, { r: [0, .1, -.6, 0], t: [-.4, 0], h: -.4, R: [1.7, .6, .3], L: [1.5, .6, .3], p: [.9, .15, .4], q: [1.2, .15, .6] }], [.3, { r: [0, 0, -1.15, 0], t: [-.2, 0], R: [2.2, .8, .2], L: [2, .8, .2], p: [.6, .2, .3], q: [.9, .2, .5] }]),
  DOWN: K([0, LIE]), KO: K([0, LIE]), RISEUP: K([0, { r: [0, -.42, -.7, 0], t: [.5, .4], R: [-.6, .4, .5], L: [.4, .3, 1], p: [1, .2, 1.6], q: [1.4, .2, 1.8] }], [.2, { r: [0, -.28, .2, 0], t: [.5, .2], p: [.1, .2, 1.6], q: [1.3, .2, 1.5] }], [.36, {}]),
  HELD: K([0, { t: [.25, 0], h: .3, R: [1.4, .3, 1.2], L: [1.3, .3, 1.2], p: [-.1, .15, .5], q: [.2, .15, .6] }]),
  E_JAB: K([0, { t: [0, -.7], R: [-.4, .4, 2.1] }], [.36, { t: [-.05, -.85], R: [-.5, .4, 2.2], r: [-.08, -.06, 0, -.2] }], [.42, { t: [.2, .9], R: [1.75, .05, .05], r: [.12, -.06, .06, .2] }], [.54, { t: [.1, .6], L: [.1, .3, 2.1] }], [.62, { t: [.2, -.7], L: [1.75, .05, .05], R: [.4, .3, 1.9] }], [.76, { L: [1.4, .05, .15], t: [.2, -.6] }], [.92, {}]),
  E_BAT: overhead(.55, .75, .15), E_SLIDE: K([0, { r: [0, -.2, .3, 0], t: [.4, 0], p: [-.6, .1, 1.2], q: [1.1, .1, 1.6] }], [.46, { r: [-.05, -.24, .3, 0], t: [.4, 0], p: [-.7, .1, 1.3], q: [1.1, .1, 1.7] }], [.54, { r: [0, -.44, -.95, .1], t: [.3, 0], p: [1.35, .1, .05], q: [1.5, .2, 1.5], R: [-.9, .5, .3], L: [-.6, .5, .4] }], [1, { r: [0, -.44, -.95, .1], t: [.3, 0], p: [1.35, .1, .05], q: [1.5, .2, 1.5], R: [-.9, .5, .3], L: [-.6, .5, .4] }], [1.3, {}]),
  E_THROW: overhead(.5, .64, .12), E_WHIP: K([0, { t: [-.15, -.6], R: [2.7, .4, 1.1] }], [.44, { t: [-.25, -.8], R: [3, .4, 1.2], r: [-.08, -.03, -.05, -.2] }], [.53, { t: [.3, .7], R: [1.4, .1, .02], r: [.12, -.08, .08, .2] }], [.72, { t: [.3, .6], R: [1.2, .1, .1] }], [.98, {}]),
  E_CROUCH: K([0, { r: [0, -.34, .25, 0], t: [.5, 0], R: [-.8, .4, .4], L: [-.8, .4, .4], p: [.6, .2, 1.9], q: [1.3, .2, 2] }]), E_LEAP: K([0, { r: [0, 0, .1, 0], R: [1, .9, .6], L: [1, .9, .6], p: [1.3, .2, 2], q: [1.5, .2, 2.1], t: [.4, 0] }]), E_KICK: kick(.18, .3),
  E_SLAP: K([0, { t: [-.1, -.9], R: [.9, 1, .6] }], [.5, { t: [-.1, -1.2], R: [1, 1.3, .5], r: [-.05, -.05, 0, -.4] }], [.58, { t: [.2, 1], R: [1.45, .1, .15], r: [.15, -.08, .1, .5] }], [.8, { t: [.2, 1.2], R: [1.3, -.4, .4], r: [.15, -.08, .1, .5] }], [1.1, {}]),
  E_REACH: K([0, { t: [-.1, 0], R: [1.6, .8, .4], L: [1.6, .8, .4] }], [.42, { t: [-.2, 0], R: [1.7, 1, .4], L: [1.7, 1, .4], h: -.2 }], [.5, { t: [.4, 0], R: [1.5, .1, .4], L: [1.5, .1, .4], r: [.2, -.1, .15, 0] }], [.8, { t: [.35, 0], R: [1.5, .1, .5], L: [1.5, .1, .5] }], [1.05, {}]), E_HOLD: K([0, { t: [-.05, 0], R: [1.7, .1, .5], L: [1.7, .1, .5] }]), E_HURL: K([0, { t: [.4, .8], R: [1.7, .1, .1], L: [1.7, .1, .1], r: [.2, -.1, .2, .4] }], [.3, { t: [.4, .8], R: [1.4, .1, .1], L: [1.4, .1, .1] }], [.55, {}]),
  E_CHARGE: K([0, { r: [-.1, -.2, .3, .2], t: [.5, .4], R: [.5, .3, 2], L: [-.4, .4, 1], h: -.4 }], [.62, { r: [-.14, -.24, .35, .2], t: [.55, .4], R: [.5, .3, 2], h: -.4 }], [.7, { r: [.1, -.12, .4, .4], t: [.45, .8], R: [.8, .3, 2.1], h: -.4 }], [1.35, { r: [.1, -.12, .4, .4], t: [.45, .8], R: [.8, .3, 2.1], h: -.4 }], [1.7, {}]),
  B_PUNCH: K([0, { t: [0, -.8], R: [-.3, .5, 2] }], [.36, { t: [0, -1], R: [-.5, .5, 2.1] }], [.42, { t: [.25, .9], R: [1.5, .05, .05], r: [.15, -.06, .08, .2] }], [.6, { t: [-.2, .4], L: [2.8, .3, .8] }], [.7, { t: [-.3, .5], L: [3, .3, .8] }], [.77, { t: [.55, -.4], L: [.9, .1, .1], r: [.2, -.14, .2, 0] }], [.95, { t: [.5, -.4], L: [.8, .1, .1] }], [1.12, {}]),
  B_SWEEP: K([0, { t: [.1, -.9], R: [.6, 1.2, .3], L: [.6, 1.2, .3], r: [0, -.16, .05, 0] }], [.6, { t: [.1, -1.3], R: [.6, 1.4, .3], L: [.6, 1.4, .3], r: [0, -.2, .05, 0] }], [.7, { t: [.05, 0], R: [.2, 1.5, .05], L: [.2, 1.5, .05] }], [1.05, { t: [.05, 0], R: [.2, 1.5, .05], L: [.2, 1.5, .05] }], [1.3, {}]),
  B_CROUCH: K([0, { r: [0, -.36, .2, 0], t: [.45, 0], R: [-.7, .5, .4], L: [-.7, .5, .4], p: [.6, .3, 1.9], q: [1.3, .3, 2] }]), B_LEAP: K([0, { t: [-.2, 0], R: [2.8, .5, .3], L: [2.8, .5, .3], p: [.8, .3, 1.6], q: [1, .3, 1.7] }]), B_CALL: K([0, { t: [-.15, .2], R: [1.9, .1, 2.1], L: [.2, .7, 1.7], h: -.25 }]), B_INTRO: K([0, { t: [-.05, .1], R: [.3, .6, 1.9], L: [.3, .6, 1.9] }], [1.1, { t: [.1, .5], R: [1.5, .1, .1], L: [.3, .6, 1.9], h: -.1 }], [2.2, { t: [.1, .5], R: [1.5, .1, .1], L: [.3, .6, 1.9] }], [2.6, {}]),
};
ANIM.B_LAND = ANIM.SLAMMED; ANIM.B_CHARGE = ANIM.E_CHARGE.map(([t, o]) => [t > 1.3 ? t + 1 : t, o]);
// Stances. Jo keeps a high boxing guard, Moose crouches with open hands, Kiko stands side-on with a light bounce, Vee sways from side to side (ginga).
const STANCE = {
  p0: pose({ r: [0, -.05, .08, .1], t: [.2, .4], h: -.12, R: [.85, .1, 2.25], L: [1.25, .1, 1.75], p: [-.38, .14, .5], q: [.42, .14, .5] }),
  p1: pose({ r: [0, -.13, .12, 0], t: [.36, .1], h: -.32, R: [.8, .55, .85], L: [.95, .55, .8], p: [-.35, .28, .65], q: [.5, .28, .75] }),
  p2: pose({ r: [0, 0, -.03, .5], t: [0, .15], h: -.04, R: [.15, .2, 1.75], L: [.75, .2, 1.35], p: [-.3, .12, .2], q: [.42, .1, .25] }),
  p3: pose({ r: [0, -.15, .1, .15], t: [.26, .3], h: -.2, R: [1.2, .3, 1.5], L: [-.3, .5, .5], p: [-.75, .2, .3], q: [.6, .2, .95] }),
};
const GINGA = pose({ r: [0, -.15, .1, -.15], t: [.26, -.3], R: [-.3, .5, .5], L: [1.2, .3, 1.5], p: [.6, .2, .95], q: [-.75, .2, .3] }, STANCE.p3);
const kickL = (t0, t1, o = {}) => K([0, { t: [-.05, 0], q: [.7, .1, 1.7] }], [t0, { r: [.1, .02, -.22, -.2], t: [-.2, .2], q: [1.6, .06, .03], p: [-.12, .1, .1], R: [.8, .3, 1.5], L: [-.4, .5, .8], ...o }], [t1, { q: [1.5, .06, .12] }], [t1 + .14, {}]);
const still = (o, a, b, ...more) => K([0, o], [a, o], [b, o], ...more);
const SPLIT = { r: [0, .06, 0, 0], t: [0, 0], h: -.1, R: [2.95, .18, .05], L: [2.95, .18, .05], p: [1.2, .2, .05], q: [-1.2, .2, .05] };
const TUCK = { r: [0, -.22, .15, 0], t: [.95, 0], h: .6, R: [1.4, .2, 1.5], L: [1.4, .2, 1.5], p: [1.9, .12, 2.3], q: [1.9, .12, 2.3] };
Object.assign(ANIM, {
  ROLL: K([0, TUCK], [.34, TUCK], [.44, {}]),
  // Boxing
  JO0: K([0, { t: [0, -1], R: [.2, 1, 1.2], r: [-.08, -.08, -.05, -.5] }], [.12, { t: [-.1, -1.2], R: [.3, 1.3, 1], r: [-.12, -.1, -.08, -.6] }], [.2, { r: [.3, -.12, .22, .6], t: [.35, 1.15], R: [2.05, .1, .02], L: [.9, .2, 2], p: [-1, .12, .1], q: [.9, .12, .8] }], [.36, { r: [.3, -.12, .22, .7], t: [.4, 1.3], R: [1.8, -.3, .2] }], [.56, {}]),
  JO1: K([0, { r: [0, -.22, .2, .3], t: [.4, .9], L: [-.2, .4, 1.7] }], [.13, { r: [.15, -.24, .25, -.4], t: [.45, -1], L: [1.05, .05, .75], R: [1.1, .1, 2.3], p: [-.5, .2, .9], q: [.95, .2, 1.3], h: -.4 }], [.28, { r: [.15, -.22, .25, -.4], t: [.4, -1], L: [1.1, .05, .8] }], [.44, {}]),
  JO2: upper(.16, .32),
  JO3: K([0, { r: [0, -.2, .15, .3], t: [.4, .9], h: -.2, L: [.6, .9, 1.2] }], [.1, { r: [.05, -.2, .15, -.3], t: [.35, -1.1], L: [1.85, .05, .6], R: [.7, .8, 1.5] }], [.24, { r: [.05, -.12, .1, .4], t: [.3, 1.1], R: [1.85, .05, .5], L: [.7, .8, 1.5] }], [.38, { r: [.05, -.2, .15, -.3], t: [.35, -1.1], L: [1.85, .05, .6], R: [.1, .9, 1.3] }], [.48, { r: [-.05, -.24, .1, -.6], t: [.3, -1.3], R: [-.4, .8, 1.3], L: [.9, .2, 1.8] }], [.58, { r: [.35, -.06, .1, .7], t: [.1, 1.2], R: [1.9, .1, .02], L: [.4, .3, 1.9], p: [-1, .12, .1], q: [.85, .12, .7] }], [.74, { r: [.35, -.06, .1, .8], t: [.1, 1.3], R: [1.7, -.1, .1] }], [.93, {}]),
  // Wrestling
  MO0: kick(.17, .34, { p: [1.4, .08, 0], q: [-.42, .1, .1], r: [.22, .02, -.42, .3], t: [-.1, -.2], R: [-.3, .8, .7], L: [.6, .8, .9] }),
  MO1: K([0, { t: [-.5, 0], h: -.4, r: [-.1, 0, -.1, 0], R: [1.5, .4, .6], L: [1.5, .4, .6] }], [.11, { t: [-.6, 0], h: -.5, r: [-.12, 0, -.15, 0], R: [1.5, .4, .6], L: [1.5, .4, .6] }], [.17, { r: [.28, -.1, .32, 0], t: [.6, 0], h: .4, R: [1.1, .5, 1.3], L: [1.1, .5, 1.3], q: [.9, .15, .9], p: [-.8, .15, .1] }], [.32, { r: [.28, -.1, .3, 0], t: [.55, 0], h: .35 }], [.48, {}]),
  MO2: K([0, { r: [.1, -.2, .3, 0], t: [.5, 0], R: [1.2, .3, .3], L: [1.2, .3, .3], p: [-.4, .25, .9], q: [.7, .25, 1.1] }], [.16, { r: [.15, -.3, .2, 0], t: [.4, 0], R: [1.4, .1, .7], L: [1.4, .1, .7], p: [.2, .3, 1.4], q: [.9, .3, 1.5] }], [.3, { r: [-.1, -.02, -.5, 0], t: [-.7, 0], h: -.5, R: [2.8, .2, .2], L: [2.8, .2, .2], p: [.3, .25, .4], q: [.5, .25, .5] }], [.42, { r: [-.2, -.2, -.95, 0], t: [-.8, 0], h: -.6, R: [3.1, .2, .1], L: [3.1, .2, .1], p: [.7, .25, 1.4], q: [.9, .25, 1.4] }], [.62, { r: [-.2, -.2, -.95, 0], t: [-.75, 0], h: -.6, R: [3.1, .2, .1], L: [3.1, .2, .1], p: [.7, .25, 1.4], q: [.9, .25, 1.4] }], [.83, {}]),
  MO3: K([0, { r: [0, -.25, .3, 0], t: [.4, 0], R: [-.6, .4, .4], L: [-.6, .4, .4], p: [.5, .15, 1.6], q: [.9, .15, 1.7] }], [.16, { r: [.2, .5, -1.25, .1], t: [.1, 0], h: .4, R: [.2, .9, .3], L: [.2, .9, .3], p: [.4, .06, 0], q: [.3, .06, 0] }], [.36, { r: [.25, .35, -1.35, .1], t: [.1, 0], h: .4, R: [.2, .9, .3], L: [.2, .9, .3], p: [.4, .06, 0], q: [.3, .06, 0] }], [.5, { r: [0, -.44, -1.2, 0], p: [1.2, .2, .6], q: [1.3, .2, .8], R: [-.4, .8, .3], L: [-.4, .8, .3] }], [.64, { r: [0, -.35, -.1, 0], t: [.4, 0], p: [.6, .2, 1.8], q: [1.4, .2, 1.7] }], [.84, {}]),
  // Taekwondo
  KI0: K([0, { r: [0, .02, -.1, 1.1], t: [0, 0], p: [1.3, .1, 2.2], L: [.6, .2, 1.6], R: [.3, .3, 1.8] }], [.14, { r: [.3, .04, -.72, 1.2], t: [-.1, 0], h: .3, p: [1, .04, 0], q: [-.72, .08, .05], L: [.5, .3, 1.6], R: [-.2, .4, 1.2] }], [.3, { r: [.3, .04, -.72, 1.2], h: .3, p: [1, .04, .02], q: [-.72, .08, .05] }], [.48, {}]),
  KI1: K([0, { r: [0, 0, -.1, .2], p: [1.2, .06, .8], t: [-.1, 0] }], [.14, { r: [.05, .06, -.3, .2], t: [-.15, 0], h: .2, p: [2.85, .04, 0], q: [0, .08, .02], R: [-.4, .5, .9], L: [.5, .4, 1.3] }], [.19, { p: [2.85, .04, 0], r: [.05, .06, -.3, .2], q: [0, .08, .02] }], [.25, { r: [.2, -.12, .15, .2], t: [.35, 0], p: [1, .04, 0], q: [-.4, .1, .5], R: [-.6, .5, .6], L: [.3, .5, 1] }], [.4, { r: [.2, -.12, .15, .2], t: [.35, 0], p: [.85, .04, .05], q: [-.4, .1, .5] }], [.56, {}]),
  KI2: K([0, { r: [0, -.24, .2, .2], t: [.3, 0], p: [-.2, .1, 1.2], q: [.8, .1, 1.5] }], [.14, { r: [.1, .42, -.4, .3], t: [-.2, 0], h: .1, p: [2.75, .04, 0], q: [.9, .1, 1.9], R: [-.5, .5, .7], L: [.5, .5, 1.2] }], [.32, { r: [.1, .4, -.35, .3], p: [2.6, .04, .05], q: [.9, .1, 1.9], R: [-.5, .5, .7] }], [.53, {}]),
  KI3: still({ r: [0, .28, -.32, .4], t: [-.05, 0], h: .15, p: [1.5, .06, 0], q: [.5, .1, 1.5], R: [-.2, .7, .8], L: [.4, .6, 1] }, .1, .62, [.74, { r: [0, -.1, .1, .3], p: [.4, .15, .5] }], [.88, {}]),
  // Capoeira
  VE0: K([0, { r: [0, -.2, .3, 0], t: [.5, 0], R: [1.2, .2, .2], p: [-.6, .2, .4] }], [.09, { r: [.05, -.12, .75, 0], t: [.65, 0], h: -.3, R: [1.15, .15, .05], L: [.7, .3, .4], p: [-1.75, .08, 0], q: [.75, .12, .25] }], [.36, { r: [.05, -.12, .75, 0], t: [.65, 0], h: -.3, R: [1.15, .15, .05], L: [.7, .3, .4], p: [-1.75, .08, 0], q: [.75, .12, .25] }], [.6, {}]),
  VE1: still({ r: [0, -.4, -.35, 0], t: [.1, 0], h: .2, R: [-.9, .4, .1], L: [.6, .7, .5], p: [1.75, .06, 0], q: [1.7, .3, 2.3] }, .05, .32, [.53, {}]),
  VE2: still(SPLIT, .05, .42, [.5, { r: [0, -.2, .15, 0], p: [-.5, .2, .8], q: [.8, .2, 1.1] }], [.66, {}]),
  VE3: still({ r: [0, .02, 0, 0], t: [0, 0], h: -.1, R: [3.05, .28, .1], L: [3.05, .28, .1], p: [1.35, .25, .1], q: [-1.35, .25, .1] }, .08, .82, [.92, { r: [0, -.25, .2, 0], t: [.4, 0], p: [-.3, .2, 1], q: [.9, .2, 1.4] }], [1.06, {}]),
});
const OWN = {       // the shared moves in each fighter's own style
  p0: { J3: K([0, { t: [.05, .9], L: [.7, 1.1, 1.3], r: [0, -.08, 0, .2] }], [.11, { r: [.18, -.1, .08, -.4], t: [.15, -1.15], L: [1.75, .05, .5], R: [.85, .15, 2.3], p: [-.7, .15, .3], q: [.8, .12, .7] }], [.22, { r: [.18, -.1, .08, -.4], t: [.15, -1.3], L: [1.7, -.2, .65] }], [.36, {}]), AIRKICK: K([0, { t: [0, -.8], R: [-.2, .5, 2] }], [.08, { r: [.05, .05, .5, .3], t: [.15, 1], R: [2.15, .05, 0], L: [-.4, .4, 1], p: [-.9, .1, .3], q: [.5, .1, 1.7], h: -.4 }]) },
  p1: { J1: wide(.08, .15, 0), J2: K([0, { t: [0, .8], L: [.8, .9, .7] }], [.08, { t: [.15, -.9], L: [1.75, .1, .1], r: [.1, -.06, .05, -.4] }], [.17, { L: [1.6, -.3, .3], t: [.15, -1] }], [.3, {}]), J3: overhead(.11, .22), RUSH: K([0, { r: [.1, -.14, .5, .7], t: [.3, 1], h: -.4, R: [.3, .35, 2.1], L: [-.5, .4, 1], p: [-1, .12, .3], q: [.95, .12, 1] }], [.34, { r: [.18, -.12, .5, .7], t: [.3, 1], h: -.4, R: [.3, .35, 2.1], p: [-1, .12, .3], q: [.95, .12, 1] }], [.56, {}]), AIRKICK: K([0, { r: [0, .1, .7, 0], R: [2.4, .8, .2], L: [2.4, .8, .2] }], [.09, { r: [0, .15, 1.35, 0], t: [-.15, 0], h: -.5, R: [2.3, 1, .1], L: [2.3, 1, .1], p: [-.15, .3, .15], q: [-.05, .3, .15] }]) },
  p2: { J1: kick(.06, .14, { p: [1.5, .06, .03], r: [.08, .02, -.14, .3], q: [-.15, .1, .15] }), J2: kickL(.06, .14, { q: [1.8, .06, .02], r: [.1, .03, -.3, -.5] }), J3: still({ r: [.1, .06, -.42, .4], t: [-.1, 0], h: .2, p: [1.75, .05, 0], q: [-.42, .08, .08], R: [-.3, .5, .9], L: [.4, .5, 1.2] }, .1, .22, [.36, {}]), FIN: kick(.13, .28, { r: [.3, .3, -.6, .6], p: [1.2, .05, 0], q: [.8, .1, 1.9] }), RUSH: K([0, { r: [.1, .3, -.75, 1], p: [.95, .05, 0], q: [1, .1, 2], R: [-.3, .7, .5], L: [.4, .7, .8], h: .3 }], [.32, { r: [.1, .16, -.75, 1], p: [.95, .05, 0], q: [1, .1, 2], h: .3 }], [.55, {}]) },
  p3: { J1: kick(.06, .14, { p: [1.4, .06, .05], r: [.1, -.06, -.3, .1], t: [-.1, -.2], R: [-.6, .5, .5], L: [1.1, .3, 1.5] }), J2: kickL(.06, .14, { q: [1.85, .1, .03], r: [.05, -.02, -.5, -.3], t: [-.1, .3], L: [-.8, .5, .3], R: [1.1, .4, 1.5] }), J3: still({ r: [.05, -.02, -.3, 0], t: [.1, 0], p: [1.75, .12, 0], q: [.05, .12, .3], R: [.2, 1.1, .3], L: [.3, 1.1, .3] }, .1, .22, [.36, {}]), FIN: K([0, { t: [-.3, 0], L: [2.9, .2, .4], R: [2.7, .2, .6] }], [.14, { t: [.6, 0], L: [.95, .1, .1], R: [.9, .1, .5], r: [.15, -.2, .2, 0], q: [.9, .15, 1.2] }], [.3, { t: [.55, 0], L: [.9, .1, .1], R: [.9, .1, .5], r: [.15, -.2, .2, 0] }], [.48, {}]), RUSH: still(SPLIT, .04, .4, [.56, {}]), AIRKICK: K([0, { r: [0, .1, -.2, 0], p: [1.65, .1, 0], q: [.3, .15, 1.6], R: [.2, 1.1, .3], L: [.3, 1.1, .3] }]) },
};
// Whole-body turns. SPIN: [from, to, turns] about the upright axis. FLIP: [from, to, turns, height of the middle] head over heels. HANDSTAND: [upside down by, stays until, back up by, height].
const SPIN = { LARIAT: [.02, .86, 5], CYCLONE: [.02, .62, 4], B_SWEEP: [.66, 1.02, 2], KI3: [.03, .6, 3], VE0: [.06, .4, 1], VE1: [.03, .32, 1], VE3: [.1, .84, 4], p2J3: [0, .13, 1], p3J3: [0, .13, 1], p3AIRKICK: [0, .36, 1] };
const FLIP = { E_LEAP: [.05, .66, 1, .9], ROLL: [0, .36, 1, .74], VE2: [.02, .48, 1, 1.02], p3RUSH: [.02, .42, 1, 1.02] }, HANDSTAND = { VE3: [.14, .84, .98, 1.02] };
const compiled = {}; function keysFor(kind, name, stance) { const id = kind + name; return compiled[id] ||= (OWN[kind]?.[name] || ANIM[name] || [[0, {}]]).map(([t, o]) => [t, pose(o, stance)]); }

// ================= One person on screen =================
const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k;
export function makePerson(kind) {      // 'p0' to 'p3' for players, 'm0' to 'm6' for enemies
  const mdl = build(kind), { body, face: faceGeo, tex, rest, thigh, shin, ankle, drop } = mdl, HIP = mdl.hip, big = kind === 'm5' || kind === 'm6' || kind === 'p1', g = new THREE.Group(), tilt = new THREE.Group(), bones = PARENT.map(() => new THREE.Bone());
  bones.forEach((o, i) => { (PARENT[i] < 0 ? tilt : bones[PARENT[i]]).add(o); o.position.copy(rest[i]); if (i > 2 && i < 11) o.rotation.order = 'ZXY'; }); g.add(tilt);
  const sk = new THREE.Skeleton(bones, mdl.inverse), mat = cel(), U = mat.uniforms, skin = faceMaterial(tex);
  for (const m of [mat, inkBody]) { const s = new THREE.SkinnedMesh(body, m); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; g.add(s); }
  for (const k of ['uFlash', 'uFlashA', 'uL']) skin.uniforms[k] = U[k]; { const f = new THREE.Mesh(faceGeo, skin); f.renderOrder = 2; f.frustumCulled = false; bones[2].add(f); }
  const size = SCALE[kind], fit = 1.93 * size / (mdl.tall + .07), legs = HIP / .77, foot = [0, 0]; g.scale.setScalar(fit);      // fit: everyone keeps the height the rules expect
  const stance = STANCE[kind] || (big ? BIG : STAND), cur = Float32Array.from(LOOSE), goal = new Float32Array(SIZE);
  let phase = Math.random() * 6, face = 1, squash = 0, flash = 0, glowT = 0, reachR = 0, reachL = 0, kickR = 0, kickQ = 0, calm = 0, t = 0, tail = 0, tailV = 0, ground = 0, blink = 1 + Math.random() * 3, lastTurn = 0;
  const box = kind === 'p3' ? makeBoombox() : null;      // rides on her back until she plays it
  const me = {
    g, bones, kind, size, hand: bones[11], height: 1.93 * size,
    hit(n = 1, hold = .07) { flash = 1; squash = n; glowT = hold; U.uFlash.value.set(0xffffff); }, tint(col, n) { U.uFlash.value.set(col); flash = Math.max(flash, n); },
    dispose() { mat.dispose(); skin.dispose(); sk.dispose(); },
    // act and at say which pose; vx and vz are how fast they are moving; way is 1 for right, -1 for left
    update(dt, { act = 0, at = 0, way = 1, vx = 0, vz = 0, run = false, high = false, cheer = false, idle = false, frozen = false }) {
      t += dt; const name = cheer && !act ? 'WIN' : ACT[act], v = Math.hypot(vx, vz); let k = 26;
      if (act || cheer) {
        const keys = keysFor(kind, name, stance); let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= at) i++;
        const a = keys[i], n = keys[i + 1]; if (n) { let u = clamp((at - a[0]) / (n[0] - a[0]), 0, 1); u = u * u * (3 - 2 * u); for (let j = 0; j < SIZE; j++) goal[j] = lerp(a[1][j], n[1][j], u); } else goal.set(a[1]);
        k = isAirAct(act) ? 18 : 42; if (name === 'DAZED') { goal[4] += Math.sin(t * 5) * .08; goal[6] += Math.sin(t * 5 + 1) * .15; goal[3] += Math.sin(t * 2.5) * .25; } if (name === 'HELD') { goal[13] += Math.sin(t * 22) * .3; goal[16] -= Math.sin(t * 22) * .3; } if (cheer && !act) goal[1] += Math.abs(Math.sin(t * 7)) * .12;
      } else if (v > .35) {
        const s = clamp(v / (run ? 6 : 3.4), .35, 1.1), w = run ? 1.15 : .75 * s + .15; phase += dt * (run ? 13 : 5 + 6.5 * s); const q = Math.sin(phase), co = Math.cos(phase), back = vx * way < -.2 ? -1 : 1;
        goal.set(stance); goal[13] = q * w * back; goal[16] = -q * w * back; goal[15] = Math.max(0, co * back) * w * 1.3 + .15; goal[18] = Math.max(0, -co * back) * w * 1.3 + .15; goal[1] = -.03 + Math.abs(co) * (run ? .09 : .045); goal[14] = goal[17] = .07;
        if (run) { goal[2] = .3; goal[4] = .2; goal[5] = q * -.5; goal[7] = -q * 1.2; goal[9] = 1.5; goal[10] = q * 1.2; goal[12] = 1.5; goal[6] = -.25; } else { goal[5] = .2 - q * .22; goal[7] = stance[7] - q * .3; goal[10] = stance[10] + q * .3; }
      } else { calm = Math.min(1, calm + dt); goal.set(idle ? LOOSE : stance); const w = Math.sin(t * (idle ? 2.6 : 5.2)); goal[1] += w * .018 - .01; goal[7] += w * .06; goal[10] -= w * .05; goal[4] += w * .02; if (!idle && kind === 'p3') { const u = .5 - .5 * Math.cos(t * 3.6); for (let j = 0; j < SIZE; j++) goal[j] = lerp(stance[j], GINGA[j], u); goal[1] -= Math.sin(t * 7.2) * .025; } if (!idle && kind === 'p2') goal[1] += Math.abs(Math.sin(t * 6.5)) * .06; if (!idle && kind === 'p0') { goal[4] += Math.sin(t * 3.1) * .06; goal[5] += Math.sin(t * 6.2) * .08; } }
      if (!frozen) { const u = 1 - Math.exp(-dt * k); for (let j = 0; j < SIZE; j++) cur[j] += (goal[j] - cur[j]) * u; }
      let turn = 0, flip = 0; const sp = SPIN[kind + name] || SPIN[name], fl = FLIP[kind + name] || FLIP[name], hs = HANDSTAND[name]; let mid = .95; if (sp) turn = clamp((at - sp[0]) / (sp[1] - sp[0]), 0, 1) * TAU * sp[2]; if (fl) { flip = clamp((at - fl[0]) / (fl[1] - fl[0]), 0, 1) * TAU; mid = fl[3]; } if (hs) { flip = at < hs[1] ? clamp(at / hs[0], 0, 1) * Math.PI : Math.PI * (1 + clamp((at - hs[1]) / (hs[2] - hs[1]), 0, 1)); mid = hs[3]; } if (high) flip = Math.PI;
      const B = bones; // keep the lower foot on the ground: never through it, and always touching it while standing or walking
      const sole = (sw, kn, k) => { const a = sw - cur[2], b = a - kn, over = Math.abs(b) - .75, up = drop + (1 + k * .35) * (thigh * Math.cos(a) + shin * Math.cos(b) + ankle); return -up - (over > 0 ? Math.sin(Math.min(over, 1.2)) * (b < 0 ? .19 : .08) : 0); }, sR = sole(cur[13], cur[15], kickR), sL = sole(cur[16], cur[18], kickQ), low = Math.min(sR, sL), y = HIP + cur[1] * legs * (cur[1] < 0 ? 1.1 : 1), dip = flip ? 0 : !act && !cheer && !run ? -(y + low) : Math.max(0, -(y + low)); ground += (dip - ground) * (1 - Math.exp(-dt * 30));
      // feet stay flat near the ground and point when they are off it
      [[sR, cur[13] - cur[15], 0], [sL, cur[16] - cur[18], 1]].forEach(([s, way2, n]) => { const gap = Math.max(0, s + y + ground), lift = flip || high ? 1 : clamp((gap - .2) / .2, 0, act || run ? 1 : .2), want = lerp(clamp(cur[2] - way2 - Math.min(.9, gap / .2), -1, .75), -.45, lift); foot[n] += (want - foot[n]) * (1 - Math.exp(-dt * 30)); });
      B[13].rotation.z = foot[0]; B[14].rotation.z = foot[1]; B[0].position.set(cur[0] * legs, y + ground, 0); B[0].rotation.set(0, cur[3], -cur[2]); B[1].rotation.set(0, cur[5], -cur[4]); B[2].rotation.set(0, -cur[5] * .75 - cur[3] * .7, -cur[6] + cur[4] * .5);
      B[3].rotation.set(-cur[8], 0, cur[7]); B[4].rotation.z = cur[9]; B[5].rotation.set(cur[11], 0, cur[10]); B[6].rotation.z = cur[12]; B[7].rotation.set(-cur[14], 0, cur[13]); B[8].rotation.z = -cur[15]; B[9].rotation.set(cur[17], 0, cur[16]); B[10].rotation.z = -cur[18];
      // a straight arm or leg stretches at the end of a blow, so you can see how far it goes
      const blow = act && M[act].hits, sr = 1 - Math.exp(-dt * 38), far = (swing, bend) => blow ? clamp((swing - .7) * 1.6, 0, 1) * clamp(1.25 - bend * 1.6, 0, 1) : 0, grow = (o, k) => o.scale.set(1 + k * .3, 1 + k * .5, 1 + k * .3);
      reachR += (far(cur[7], cur[9]) - reachR) * sr; reachL += (far(cur[10], cur[12]) - reachL) * sr; kickR += (far(Math.abs(cur[13]), cur[15]) - kickR) * sr; kickQ += (far(Math.abs(cur[16]), cur[18]) - kickQ) * sr; grow(B[3], reachR); grow(B[5], reachL); grow(B[7], kickR * .7); grow(B[9], kickQ * .7);
      if (box) { const out = name === 'BLAST' || name === 'FIN'; if (out !== box.out) { box.out = out; bones[out ? 6 : 1].add(box); box.scale.setScalar(.86); box.position.set(out ? .02 : -.27, out ? -.40 : .15, 0); box.rotation.set(0, out ? 0 : Math.PI / 2, out ? 0 : .12); } }
      face += (way - face) * (1 - Math.exp(-dt * 24)); g.rotation.y = (1 - face) / 2 * Math.PI - (name === 'ROLL' && v > .5 ? Math.atan2(vz, Math.abs(vx)) : .58) * face - turn * way;
      tilt.rotation.z = flip ? -flip : 0; mid *= size / fit; tilt.position.y = flip ? mid * (1 - Math.cos(flip)) : 0; if (flip) tilt.position.x = -mid * Math.sin(flip); else tilt.position.x = 0;
      squash *= Math.exp(-dt * 13); const q = squash * .16; g.scale.set(fit * (1 + q), fit * (1 - q), fit * (1 + q)); if ((glowT -= dt) <= 0) flash *= Math.exp(-dt * 13); U.uFlashA.value = glowT > 0 ? 1 : flash * .75; if (flash < .03) U.uFlash.value.set(0xffffff); light(mat, way);
      { if ((blink -= dt) < -.11) blink = 1.6 + Math.random() * 3; skin.uniforms.uFrame.value = name === 'DAZED' ? LOOK.DAZED : act >= A.HURT && act <= A.HELD ? LOOK.HURT : act && (M[act].hits || name === 'THROW' || name === 'PILE' || name === 'BLAST') ? LOOK.ATTACK : blink < 0 ? LOOK.BLINK : LOOK.CALM; }
      // hair and headband tails hang down, trail behind and fly out in a spin
      const pitch = B[0].rotation.z + B[1].rotation.z + B[2].rotation.z, spin = Math.min(1.3, Math.abs(turn - lastTurn) / Math.max(dt, .004) * .05); lastTurn = turn; const hang = clamp(-vx * way * .11 - pitch * .75 - spin + Math.sin(t * 2.3) * .05, -1.7, .7), step = Math.min(dt, .033); tailV += ((hang - tail) * 130 - tailV * 13) * step; tail += tailV * step; B[12].rotation.z = clamp(tail, -1.9, .8);
    },
  };
  return me;
}

// ================= Things people hold, throw and break =================
const propM = cel(), thing = list => { const geo = merge(list), g = new THREE.Group(), m = new THREE.Mesh(geo, propM), o = new THREE.Mesh(geo, outline); g.add(m, o); return g; }, once = {}, copy = (k, f) => (once[k] ||= thing(f())).clone();
export const makeBoombox = () => copy('box', () => [paint(soft(.62, .34, .2, .3), 0xd9d7e6), paint(ring(.1, .025, Math.PI), 0x35344e, [0, .17, 0]), ...[-.19, .19].flatMap(x => [.1, -.1].flatMap(z => [paint(cyl(.115, .03), 0x35344e, [x, -.02, z], [Math.PI / 2, 0, 0]), paint(cyl(.055, .045), 0xff5d5d, [x, -.02, z], [Math.PI / 2, 0, 0])]))]);
export const makeBat = () => copy('bat', () => [paint(limb(.055, .62, .035), 0xd99a4e, [0, .7, 0]), paint(limb(.04, .16), 0x2a2740, [0, .12, 0]), paint(soft(.11, .05, .11), 0x2a2740, [0, -.06, 0])]);
export const makeSign = () => copy('sign', () => [paint(cyl(.03, 1.15), 0xb9bdd0, [0, .48, 0]), paint(cyl(.33, .05, .33, 20), 0xd8322a, [0, 1.12, 0], [Math.PI / 2, 0, 0]), paint(soft(.42, .13, .09, .3), 0xf4efe2, [0, 1.12, 0]), paint(soft(.05, .05, .07), 0xb9bdd0, [0, 1.12, 0])]);
export const makeBottle = () => copy('bottle', () => [paint(cyl(.07, .22), 0x4fae6a), paint(cyl(.03, .12), 0x4fae6a, [0, .16, 0]), paint(cyl(.074, .09), 0xf4efe2, [0, -.02, 0])]);
export const makeSnack = () => copy('snack', () => [paint(soft(.36, .16, .18, .7), 0xe8a24c, [0, .12, 0]), paint(limb(.06, .34), 0xc4452f, [.17, .2, 0], [0, 0, -Math.PI / 2]), paint(soft(.32, .03, .04, .7), 0xffd23f, [0, .26, 0])]);
export const makeMeal = () => copy('meal', () => [paint(cyl(.2, .2, .13, 16), 0xd8322a, [0, .12, 0]), paint(cyl(.205, .04, .205, 16), 0xf4efe2, [0, .19, 0]), paint(soft(.34, .12, .34, .9), 0xffd98a, [0, .24, 0]), paint(soft(.12, .08, .12, .9), 0xfff6dc, [.05, .31, .05]), paint(ball(.035), 0xffa726, [.05, .35, .05]), paint(cyl(.012, .34), 0x8a4b2a, [-.05, .38, .02], [0, 0, .4]), paint(cyl(.012, .34), 0x8a4b2a, [-.05, .38, -.04], [0, 0, .4])]);
export const makeProp = k => copy('prop' + k, () => k === 0 ? [paint(soft(.8, .72, .7, .22), 0xb8803f, [0, .37, 0]), ...[.1, .37, .64].map(y => paint(soft(.84, .1, .74, .2), 0x8f5d29, [0, y, 0])), paint(soft(.1, .74, .75, .2), 0x8f5d29, [.33, .37, 0]), paint(soft(.1, .74, .75, .2), 0x8f5d29, [-.33, .37, 0])]
  : k === 1 ? [paint(cyl(.34, .78, .28, 14), 0x5d7f8c, [0, .4, 0]), paint(cyl(.38, .08, .38, 14), 0x43606c, [0, .82, 0]), paint(soft(.2, .07, .08), 0x2a3c46, [0, .89, 0]), ...[.25, .55].map(y => paint(cyl(.345, .05, .335, 14), 0x43606c, [0, y, 0]))]
  : [paint(soft(1.05, 1.95, .7, .14), 0xd8322a, [0, .98, 0]), paint(soft(.62, 1.2, .06, .2), 0xbdf0ff, [-.13, 1.18, .35]), ...[.75, 1.05, 1.35, 1.6].flatMap(y => [-.33, -.13, .07].map((x, i) => paint(cyl(.055, .17), [0xffc53d, 0x4fae6a, 0xf05fa0, 0x3e86b8][(i + Math.round(y * 4)) % 4], [x, y, .39]))), paint(soft(.2, .5, .06, .3), 0x3a1a26, [.36, 1.25, .35]), paint(soft(.6, .16, .06, .3), 0x3a1a26, [-.1, .32, .35])]);
export function makeWhip() {       // stretches out when it cracks
  const pts = Array.from({ length: 9 }, (_, i) => V(i / 8, Math.sin(i / 8 * 5) * .06, 0)), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, .022, 5), new THREE.MeshBasicMaterial({ color: 0xffd7ea })); m.visible = false; m.frustumCulled = false; return m;
}
