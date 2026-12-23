// The people: twelve-bone models made of simple shapes, and every pose they strike. No files to load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { A, ACT, M, isAirAct } from './rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), INK = 0x14132b, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const steps = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
export const toon = o => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, ...o });
const outline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.021;'); };

// ================= Shapes =================
export function soft(x, y, z, e = .45, seg = 10) {        // a box with soft corners; e = 1 is an egg, .2 is nearly a box
  const g = new THREE.SphereGeometry(1, seg + 4, seg), p = g.attributes.position, n = g.attributes.normal, w = (v, k) => Math.sign(v) * Math.abs(v) ** k, t = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); p.setXYZ(i, w(a, e) * x / 2, w(b, e) * y / 2, w(c, e) * z / 2); t.set(w(a, 2 - e) / x, w(b, 2 - e) / y, w(c, 2 - e) / z).normalize(); n.setXYZ(i, t.x, t.y, t.z); }
  return g;
}
const ball = (r, sx = 1, sy = 1, sz = 1) => soft(r * 2 * sx, r * 2 * sy, r * 2 * sz, 1), limb = (r, len, r2 = r) => { const g = new THREE.CapsuleGeometry(1, 1, 4, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), up = y > 0, R = up ? r : r2; p.setXYZ(i, p.getX(i) * R, (up ? (y - .5) * R : (y + .5) * R - len), p.getZ(i) * R); } return g; };
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), cyl = (r, h, r2 = r, n = 12) => new THREE.CylinderGeometry(r, r2, h, n), ring = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, 16, arc);
export function paint(g, color, pos = [0, 0, 0], rot = [0, 0, 0], bone) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1)));
  const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (bone !== undefined) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  return g;
}
export const merge = list => mergeGeometries(list);

// ================= Bodies =================
// Bones: 0 hips, 1 chest, 2 head, 3-4 right arm, 5-6 left arm, 7-8 right leg, 9-10 left leg, 11 right hand. Everyone faces +x; the right side is nearest the camera.
const HIPS = 0, CHEST = 1, HEAD = 2, RU = 3, RF = 4, LU = 5, LF = 6, RT = 7, RS = 8, LT = 9, LS = 10;
function person(c) {
  const b = c.bulk || 1, out = [], add = (bone, g, col, pos, rot) => out.push(paint(g, col, pos, rot, bone)), skin = c.skin, sl = c.sleeve ?? c.top, H = .3;
  add(HIPS, soft(.3 * b, .24, .4 * b, .6), c.legs, [0, .02, 0]); add(HIPS, soft(.31 * b, .07, .41 * b, .5), c.belt || INK, [0, .12, 0]);
  add(CHEST, soft(.33 * b, .46, .5 * b, .62), c.top, [0, .27, 0]); if (c.stripe) add(CHEST, soft(.345 * b, .1, .512 * b, .6), c.stripe, [0, .27, 0]);
  add(CHEST, limb(.09, .06), skin, [0, .53, 0]);
  for (const [u, f, z] of [[RU, RF, 1], [LU, LF, -1]]) { add(u, limb(.105 * b, .24, .085 * b), sl); add(u, ball(.12 * b), sl, [0, 0, 0]); add(f, limb(.08 * b, .18, .075 * b), c.cuff ?? (c.long ? sl : skin)); add(f, ball(c.fist || .115), c.glove || skin, [0, -.25, 0]); }
  for (const [t, s] of [[RT, RS], [LT, LS]]) { add(t, limb(.125 * b, .26, .1 * b), c.legs); add(s, limb(.1 * b, .2, .085 * b), c.shin ?? c.legs); add(s, soft(.31, .15, .18 * Math.min(1.2, b), .55), c.shoe, [.06, -.265, 0]); add(s, soft(.32, .05, .19 * Math.min(1.2, b), .5), c.sole || 0xf4efe2, [.06, -.325, 0]); }
  add(HEAD, soft(.6, .62, .62, .82, 14), skin, [0, H, 0]); add(HEAD, ball(.075), skin, [-.01, H - .04, .31]); add(HEAD, ball(.075), skin, [-.01, H - .04, -.31]);
  if (!c.noFace) for (const z of [.135, -.135]) { add(HEAD, soft(.05, .15, .09, .9), 0xffffff, [.272, H + .005, z]); add(HEAD, soft(.04, .105, .058, .9), INK, [.29, H - .008, z * .9]); add(HEAD, soft(.05, .035, .15, .6), c.brow || c.hair || INK, [.288, H + .115, z], [z > 0 ? -.32 * (c.mean ?? .6) : .32 * (c.mean ?? .6), 0, 0]); }
  add(HEAD, ball(.035), skin, [.315, H - .07, 0]); if (!c.noMouth) add(HEAD, soft(.03, .025, c.grin || .1, .5), 0x7c2433, [.272, H - .155, .02], [.12, 0, 0]);
  c.extra?.(add, H, b); return merge(out);
}
const bangs = (add, H, col, n = 5) => { for (let i = 0; i < n; i++) { const z = (i / (n - 1) - .5) * .46; add(HEAD, soft(.13, .17, .14, .8), col, [.24, H + .2 - Math.abs(z) * .1, z], [0, 0, .5]); } };
const cap = (add, H, col, brim, y = .15) => { add(HEAD, soft(.66, .4, .68, .85), col, [-.01, H + y, 0]); add(HEAD, soft(.34, .05, .46, .6), brim || col, [.36, H + y - .02, 0], [0, 0, -.12]); };
const LOOKS = {
  p0: { skin: 0xc98a5e, top: 0xe23b34, legs: 0x2d4a86, shoe: 0xffffff, glove: 0xffc53d, fist: .135, hair: 0x2a1b22, long: 1, stripe: 0xfff4dc,      // Jo: red hoodie, yellow boxing wraps
    extra(add, H) { add(HEAD, soft(.64, .42, .66, .8), 0x2a1b22, [-.05, H + .14, 0]); bangs(add, H, 0x2a1b22); add(HEAD, soft(.66, .075, .665, .75), 0xffc53d, [-.005, H + .125, 0]); add(CHEST, soft(.2, .24, .42, .7), 0xb82a2a, [-.17, .45, 0]); add(CHEST, cyl(.012, .16), 0xfff4dc, [.17, .38, .06]); add(CHEST, cyl(.012, .16), 0xfff4dc, [.17, .38, -.06]); } },
  p1: { skin: 0xf0c39c, top: 0xf2ead8, legs: 0x3f7d58, shoe: 0x7a4a2b, hair: 0xb5602a, bulk: 1.38, fist: .16, belt: 0x3f7d58, grin: .16,      // Moose: green dungarees, ginger beard
    extra(add, H) { add(CHEST, soft(.2, .3, .44, .5), 0x3f7d58, [.16, .22, 0]); for (const z of [.17, -.17]) { add(CHEST, soft(.5, .06, .09, .6), 0x3f7d58, [0, .47, z]); add(CHEST, ball(.035), 0xffd257, [.245, .34, z]); } add(HEAD, soft(.42, .36, .6, .8), 0xb5602a, [.11, H - .2, 0]); add(HEAD, soft(.12, .08, .3, .7), 0xc9713a, [.3, H - .1, 0]); add(HEAD, soft(.62, .3, .64, .8), 0xb5602a, [-.05, H + .19, 0]); add(HEAD, soft(.3, .2, .2, .8), 0xb5602a, [.12, H + .34, 0], [0, 0, .3]); } },
  p2: { skin: 0xf3cfa6, top: 0x18b5a4, legs: 0x23274f, shoe: 0xff5d8f, hair: 0x1f2140, bulk: .86, long: 1, stripe: 0xffffff, sleeve: 0x18b5a4, shin: 0x23274f,      // Kiko: teal track top, pink shoes, long ponytail
    extra(add, H) { add(HEAD, soft(.64, .46, .67, .82), 0x1f2140, [-.06, H + .12, 0]); bangs(add, H, 0x1f2140); add(HEAD, ring(.07, .035), 0xff5d8f, [-.32, H + .24, 0], [0, Math.PI / 2, 0]); add(HEAD, soft(.22, .24, .22, .9), 0x1f2140, [-.44, H + .22, 0]); add(HEAD, soft(.17, .44, .17, .9), 0x1f2140, [-.56, H - .02, 0], [0, 0, -.35]); add(HEAD, cone(.075, .24), 0x1f2140, [-.67, H - .27, 0], [Math.PI, 0, .35]); } },
  p3: { skin: 0x7d4c34, top: 0x6b3fc0, legs: 0x2b2b38, shoe: 0xffb52e, hair: 0x2b1622, bulk: .95, stripe: 0xffb52e, shin: 0x7d4c34,      // Vee: purple jersey, big curls, headphones, boombox
    extra(add, H) { for (const [x, y, z, r] of [[-.12, .24, 0, .3], [-.24, .06, .15, .24], [-.24, .06, -.15, .24], [.06, .3, .16, .19], [.06, .3, -.16, .19], [-.1, .2, .27, .19], [-.1, .2, -.27, .19], [-.26, -.12, 0, .2]]) add(HEAD, ball(r), 0x2b1622, [x, H + y, z]);
      add(HEAD, ring(.37, .03, Math.PI), 0xffb52e, [-.02, H + .05, 0], [0, Math.PI / 2, 0]); for (const z of [.37, -.37]) add(HEAD, cyl(.12, .09), 0xffb52e, [-.02, H - .01, z], [Math.PI / 2, 0, 0]);
      add(LF, soft(.62, .34, .2, .3), 0xd9d7e6, [.02, -.42, 0]); add(LF, ring(.1, .025, Math.PI), 0x35344e, [.02, -.25, 0]); for (const x of [-.17, .21]) for (const z of [.1, -.1]) { add(LF, cyl(.115, .03), 0x35344e, [x, -.44, z], [Math.PI / 2, 0, 0]); add(LF, cyl(.055, .045), 0xff5d5d, [x, -.44, z], [Math.PI / 2, 0, 0]); } } },
  m0: { skin: 0xe0b083, top: 0x5a7f3c, legs: 0x4c4358, shoe: 0x2f2a3a, hair: 0x3a2a20, long: 1, mean: 1, extra(add, H) { add(HEAD, soft(.66, .4, .68, .8), 0xe0912e, [-.02, H + .18, 0]); add(HEAD, soft(.69, .11, .7, .6), 0xc4761f, [-.01, H + .1, 0]); add(HEAD, ball(.07), 0xc4761f, [-.03, H + .4, 0]); add(CHEST, soft(.18, .2, .4, .7), 0x47662e, [-.16, .46, 0]); } },
  m1: { skin: 0xc58a63, top: 0xf0c22e, legs: 0x28456e, shoe: 0xe8453c, hair: 0x20222e, bulk: .92, stripe: 0x28456e, long: 1, mean: 1, extra(add, H) { add(HEAD, soft(.64, .4, .66, .8), 0xe8453c, [-.03, H + .17, 0]); add(HEAD, soft(.14, .15, .54, .5), 0x20222e, [.265, H + .01, 0]); add(HEAD, soft(.1, .09, .46, .5), 0x7fe0ff, [.31, H + .015, 0]); for (const s of [RS, LS]) add(s, ball(.12), 0xe8453c, [.05, 0, 0]); } },
  m2: { skin: 0xf0cfae, top: 0x3e86b8, legs: 0x7a6248, shoe: 0x3a2f3a, hair: 0xd9b45a, stripe: 0xf4efe2, mean: .8, extra(add, H) { add(HEAD, soft(.64, .36, .66, .8), 0xf4efe2, [-.01, H + .2, 0]); add(HEAD, cyl(.36, .13, .47, 16), 0xe6dcc4, [0, H + .11, 0]); add(CHEST, soft(.26, .3, .3, .5), 0x9b5a36, [-.24, .22, 0]); for (const z of [.07, -.07]) add(CHEST, cyl(.035, .18), 0x4fae6a, [-.26, .43, z]); } },
  m3: { skin: 0xf2c4ae, top: 0x2c2a3e, legs: 0x8a2f5b, shoe: 0x2c2a3e, hair: 0xf05fa0, bulk: .9, long: 1, belt: 0xd9d7e6, mean: .9, grin: .07, extra(add, H) { add(HEAD, soft(.64, .46, .67, .82), 0xf05fa0, [-.06, H + .12, 0]); bangs(add, H, 0xf05fa0, 4); for (const z of [.36, -.36]) { add(HEAD, ball(.13), 0xf05fa0, [-.12, H + .16, z]); add(HEAD, soft(.15, .42, .15, .9), 0xf05fa0, [-.18, H - .1, z * 1.12]); } add(CHEST, soft(.2, .16, .5, .6), 0xd9d7e6, [-.02, .47, 0]); } },
  m4: { skin: 0xb9784f, top: 0xd9572b, legs: 0x33305a, shoe: 0xf4efe2, hair: 0x53d66a, bulk: .84, mean: 1, noMouth: 1, extra(add, H) { for (let i = 0; i < 6; i++) add(HEAD, cone(.12, .36), 0x53d66a, [.2 - i * .1, H + .34 - Math.abs(i - 2) * .045, 0], [0, 0, .5 - i * .3]); add(HEAD, soft(.62, .3, .635, .75), 0x33305a, [.012, H - .17, 0]); } },
  m5: { skin: 0xd49a72, top: 0x24233a, legs: 0x3d3a52, shoe: 0x1b1a2a, hair: 0x24233a, bulk: 1.62, fist: .185, noFace: 1, grin: .18, extra(add, H, b) { add(HEAD, soft(.12, .13, .56, .4), 0x111019, [.27, H + .03, 0]); add(HEAD, soft(.3, .3, .56, .8), 0x4b2f26, [.13, H - .2, 0]); add(HEAD, soft(.05, .03, .2, .6), 0x7c2433, [.29, H - .16, 0]); add(CHEST, soft(.05, .08, .34, .4), 0xffc53d, [.27, .36, 0]); for (const f of [RF, LF]) add(f, cyl(.135, .1), 0xffc53d, [0, -.12, 0]); } },
  m6: { skin: 0xecc09a, top: 0x1f3d7a, legs: 0x1a2747, shoe: 0x14132b, hair: 0x8d8fa3, bulk: 1.6, fist: .18, long: 1, glove: 0xf4efe2, belt: 0xffc53d, mean: 1.2, noMouth: 1, extra(add, H) {      // the Conductor: peaked cap, huge moustache, money bag
    add(HEAD, soft(.6, .3, .62, .7), 0x1a2747, [-.02, H + .2, 0]); add(HEAD, cyl(.45, .13, .36, 18), 0x1f3d7a, [-.02, H + .37, 0], [0, 0, -.08]); add(HEAD, cyl(.365, .09, .365, 18), 0xd8322a, [-.01, H + .26, 0]); add(HEAD, soft(.3, .05, .5, .6), 0x14132b, [.33, H + .21, 0], [0, 0, -.35]); add(HEAD, ball(.07), 0xffc53d, [.36, H + .34, 0]);
    for (const z of [.15, -.15]) { add(HEAD, soft(.13, .13, .3, .85), 0x8d8fa3, [.3, H - .13, z], [z > 0 ? .35 : -.35, 0, 0]); add(HEAD, ball(.055), 0x8d8fa3, [.28, H - .07, z * 2.15]); } for (let i = 0; i < 3; i++) add(CHEST, ball(.035), 0xffc53d, [.275, .12 + i * .13, .05]); add(CHEST, soft(.62, .07, .84, .5), 0x7a4a2b, [0, .3, 0], [.75, 0, 0]); add(CHEST, soft(.3, .34, .2, .4), 0x9b5a36, [.05, .02, -.44]); for (const z of [.4, -.4]) add(CHEST, soft(.2, .07, .2, .5), 0xffc53d, [0, .47, z]); add(HIPS, soft(.52, .34, .68, .6), 0x1f3d7a, [-.02, -.1, 0]); } },
};
const SCALE = { p0: 1, p1: 1.12, p2: .95, p3: 1, m0: .97, m1: .95, m2: .97, m3: 1.02, m4: .88, m5: 1.24, m6: 1.36 };

// ================= Poses =================
// r: hips [forward, up, lean, twist], t: chest [lean, twist], h: head lean, R and L: arms [forward, outward, elbow], p and q: right and left leg [forward, outward, knee]
const ORDER = { r: [0, 4], t: [4, 2], h: [6, 1], R: [7, 3], L: [10, 3], p: [13, 3], q: [16, 3] }, SIZE = 19;
const pose = (o, base) => { const a = base ? base.slice() : new Float32Array(SIZE); for (const k in o) { const [i] = ORDER[k], v = Array.isArray(o[k]) ? o[k] : [o[k]]; v.forEach((n, j) => { a[i + j] = n; }); } return a; };
const STAND = pose({ r: [0, -.03, .02, 0], t: [.12, .25], h: -.08, R: [.55, .3, 1.75], L: [1, .25, 1.55], p: [-.25, .14, .3], q: [.38, .14, .4] });
const LOOSE = pose({ r: [0, -.01, 0, 0], t: [.04, .1], h: 0, R: [.1, .22, .5], L: [.05, .22, .55], p: [-.08, .1, .1], q: [.12, .1, .14] });
const VEE = pose({ L: [-.1, .2, .5] }, STAND), BIG = pose({ t: [.22, .1], R: [.25, .55, .9], L: [.3, .55, .95], h: -.12 }, STAND);
const K = (...keys) => keys.map(([t, o]) => [t, o]), kick = (t0, t1, o = {}) => K([0, { t: [-.1, 0], p: [.6, .1, 1.6] }], [t0, { r: [.1, .02, -.25, .3], t: [-.25, -.2], p: [1.75, .1, .05], q: [-.1, .1, .1], R: [-.4, .5, .8], L: [.9, .4, 1.4], ...o }], [t1, { p: [1.6, .1, .15], r: [.1, .02, -.2, .3] }], [t1 + .14, {}]);
const punchR = (a, b, y = 1.5, o = {}) => K([0, { t: [.05, -.5], R: [-.3, .35, 2.1] }], [a, { r: [.12, -.05, .06, .2], t: [.2, .95], R: [y, .05, .02], L: [.5, .3, 1.9], p: [-.85, .12, .1], q: [.85, .12, .7], ...o }], [b, { t: [.2, .9], R: [y, .05, .12] }], [b + .14, {}]);
const punchL = (a, b, y = 1.5, o = {}) => K([0, { t: [.05, .5], L: [.1, .3, 2.1] }], [a, { r: [.12, -.05, .06, -.1], t: [.2, -.65], L: [y, .05, .02], R: [.4, .3, 2], p: [-.8, .12, .1], q: [.8, .12, .7], ...o }], [b, { t: [.2, -.6], L: [y, .05, .12] }], [b + .14, {}]);
const upper = (a, b) => K([0, { r: [0, -.18, .2, 0], t: [.45, -.6], R: [-.5, .3, 1], p: [-.3, .15, 1], q: [.6, .15, 1.1] }], [a, { r: [.12, .06, -.15, .3], t: [-.25, .8], R: [2.6, .1, .5], L: [.2, .5, 1.4], p: [-.45, .1, .05], q: [.2, .1, .15], h: -.3 }], [b, { R: [2.7, .1, .4], t: [-.25, .7] }], [b + .2, {}]);
const overhead = (a, b, w = 0) => K([0, { t: [-.3, -.5], R: [2.6, .3, .7], L: [2.2, .2, .9] }], [Math.max(w, a - .09), { t: [-.4, -.6], R: [3, .3, .6], L: [2.6, .2, .8] }], [a, { r: [.15, -.16, .2, .2], t: [.65, .6], R: [.9, .1, .1], L: [.8, .1, .4], p: [-.7, .15, .3], q: [.8, .15, 1] }], [b, { t: [.6, .5], R: [.75, .1, .1] }], [b + .2, {}]);
const wide = (a, b, w = .1) => K([0, { t: [0, -1], R: [.8, .9, .7], r: [0, -.06, 0, -.4] }], [Math.max(w, a - .08), { t: [0, -1.2], R: [.9, 1.1, .5], r: [0, -.06, 0, -.6] }], [a, { t: [.15, .9], R: [1.45, .2, .1], r: [.1, -.06, .05, .5], p: [-.5, .15, .2], q: [.6, .15, .6] }], [b, { t: [.15, 1.3], R: [1.3, -.4, .3], r: [.1, -.06, .05, .7] }], [b + .2, {}]);
const LIE = { r: [0, -.46, -1.52, 0], t: [-.02, 0], h: -.1, R: [.5, 1.1, .3], L: [.3, 1, .4], p: [.15, .2, .15], q: [.35, .2, .5] };
const ANIM = {
  J1: punchL(.06, .14), J2: punchR(.06, .14), J3: punchR(.1, .2, 1.35, { t: [.35, 1.1], r: [.2, -.12, .1, .3] }), FIN: punchR(.13, .28, 1.55, { r: [.32, -.14, .16, .35], t: [.3, 1.2], q: [1, .12, .95], p: [-.95, .12, .1] }), HEAVY: upper(.17, .3),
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
  E_JAB: K([0, { t: [0, -.7], R: [-.4, .4, 2.1] }], [.36, { t: [-.05, -.85], R: [-.5, .4, 2.2], r: [-.08, -.06, 0, -.2] }], [.42, { t: [.2, .9], R: [1.5, .05, .05], r: [.12, -.06, .06, .2] }], [.54, { t: [.1, .6], L: [.1, .3, 2.1] }], [.62, { t: [.2, -.7], L: [1.5, .05, .05], R: [.4, .3, 1.9] }], [.76, { L: [1.4, .05, .15], t: [.2, -.6] }], [.92, {}]),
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
const OWN = {       // moves that look different on one fighter
  p1: { J1: wide(.08, .15, 0), J2: K([0, { t: [0, .8], L: [.8, .9, .7] }], [.08, { t: [.15, -.9], L: [1.45, .1, .1], r: [.1, -.06, .05, -.4] }], [.17, { L: [1.3, -.3, .3], t: [.15, -1] }], [.3, {}]), J3: overhead(.11, .22), HEAVY: K([0, { t: [-.5, 0], h: -.4, r: [-.1, 0, -.1, 0] }], [.12, { t: [-.6, 0], h: -.5, r: [-.12, 0, -.15, 0] }], [.19, { r: [.28, -.1, .3, 0], t: [.55, 0], h: .35, R: [-.5, .5, .6], L: [-.5, .5, .6], q: [.9, .15, .9], p: [-.7, .15, .1] }], [.34, { r: [.28, -.1, .3, 0], t: [.5, 0], h: .3 }], [.52, {}]) },
  p2: { J2: kick(.06, .14, { p: [1.3, .1, .05], r: [.05, .02, -.1, .2] }), J3: kick(.1, .2, { p: [2, .1, .05], r: [.05, .05, -.4, .3] }), FIN: kick(.13, .28, { r: [.3, .12, -.5, .5], p: [1.7, .05, 0], q: [.6, .1, 1.6] }), HEAVY: kick(.17, .3, { p: [2.7, .1, .05], r: [.1, .1, -.6, .3], t: [-.4, 0] }), RUSH: K([0, { r: [.1, .1, -.7, .2], p: [1.6, .05, 0], q: [.8, .1, 1.6], R: [-.3, .7, .5], L: [.4, .7, .8] }], [.32, { r: [.1, .06, -.7, .2], p: [1.6, .05, 0], q: [.8, .1, 1.6] }], [.55, {}]) },
  p3: { J1: punchR(.06, .14), J2: kick(.06, .14, { p: [1.35, .1, .1], r: [.05, .02, -.1, .2] }), J3: K([0, { t: [0, .7], L: [-.8, .5, .3] }], [.1, { t: [.25, -.8], L: [1.5, .05, .1], r: [.15, -.08, .08, -.3] }], [.2, { t: [.25, -.8], L: [1.6, .05, .1] }], [.36, {}]), FIN: K([0, { t: [-.3, 0], L: [2.9, .2, .4], R: [2.7, .2, .6] }], [.14, { t: [.6, 0], L: [.95, .1, .1], R: [.9, .1, .5], r: [.15, -.2, .2, 0], q: [.9, .15, 1.2] }], [.3, { t: [.55, 0], L: [.9, .1, .1], R: [.9, .1, .5], r: [.15, -.2, .2, 0] }], [.48, {}]), HEAVY: K([0, { r: [0, -.18, .2, 0], t: [.45, .5], L: [-.7, .3, .3] }], [.17, { r: [.1, .05, -.15, -.2], t: [-.25, -.7], L: [2.5, .1, .1], h: -.3 }], [.3, { L: [2.7, .1, .1], t: [-.25, -.7] }], [.5, {}]) },
};
const SPIN = { LARIAT: [.02, .86, 5], CYCLONE: [.02, .62, 4], B_SWEEP: [.66, 1.02, 2] }, FLIP = { E_LEAP: [.05, .66, 1] };
const compiled = {}; function keysFor(kind, name, stance) { const id = kind + name; return compiled[id] ||= (OWN[kind]?.[name] || ANIM[name] || [[0, {}]]).map(([t, o]) => [t, pose(o, stance)]); }

// ================= One person on screen =================
const geos = {}, geo = k => geos[k] ||= person(LOOKS[k]), TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k;
export function makePerson(kind) {      // 'p0' to 'p3' for players, 'm0' to 'm6' for enemies
  const c = LOOKS[kind], b = c.bulk || 1, g = new THREE.Group(), tilt = new THREE.Group(), bones = Array.from({ length: 12 }, () => new THREE.Bone()), par = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 4];
  bones.forEach((o, i) => { if (par[i] < 0) tilt.add(o); else bones[par[i]].add(o); if (i > 2) o.rotation.order = 'ZXY'; }); g.add(tilt);
  bones[1].position.set(0, .08, 0); bones[2].position.set(.02, .55, 0); bones[3].position.set(0, .42, .26 * b); bones[5].position.set(0, .42, -.26 * b); bones[4].position.y = bones[6].position.y = -.25;
  bones[7].position.set(0, -.02, .11 * b); bones[9].position.set(0, -.02, -.11 * b); bones[8].position.y = bones[10].position.y = -.28; bones[11].position.y = -.25;
  const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), mat = toon({ emissive: 0xffffff, emissiveIntensity: 0 });
  for (const m of [mat, outline]) { const s = new THREE.SkinnedMesh(geo(kind), m); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; g.add(s); }
  const size = SCALE[kind]; g.scale.setScalar(size);
  const stance = kind === 'p3' ? VEE : b > 1.3 ? BIG : STAND, cur = Float32Array.from(LOOSE), goal = new Float32Array(SIZE);
  let phase = Math.random() * 6, face = 1, squash = 0, flash = 0, glowT = 0, reachR = 0, reachL = 0, kickR = 0, calm = 0, t = 0;
  const me = {
    g, bones, kind, size, hand: bones[11], height: 1.72 * size,
    hit(n = 1, hold = .07) { flash = 1; squash = n; glowT = hold; mat.emissive.set(0xffffff); }, tint(col, n) { mat.emissive.set(col); flash = Math.max(flash, n); },
    dispose() { mat.dispose(); sk.dispose(); },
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
      } else { calm = Math.min(1, calm + dt); goal.set(idle ? LOOSE : stance); const w = Math.sin(t * (idle ? 2.6 : 5.2)); goal[1] += w * .018 - .01; goal[7] += w * .06; goal[10] -= w * .05; goal[4] += w * .02; if (idle && kind === 'p3') goal[10] = -.1; }
      if (!frozen) { const u = 1 - Math.exp(-dt * k); for (let j = 0; j < SIZE; j++) cur[j] += (goal[j] - cur[j]) * u; }
      let turn = 0, flip = 0; const sp = SPIN[name], fl = FLIP[name]; if (sp) turn = clamp((at - sp[0]) / (sp[1] - sp[0]), 0, 1) * TAU * sp[2]; if (fl) flip = clamp((at - fl[0]) / (fl[1] - fl[0]), 0, 1) * TAU; if (high) flip = Math.PI;
      const B = bones; B[0].position.set(cur[0], .64 + cur[1], 0); B[0].rotation.set(0, cur[3], -cur[2]); B[1].rotation.set(0, cur[5], -cur[4]); B[2].rotation.set(0, -cur[5] * .75 - cur[3] * .7, -cur[6] + cur[4] * .5);
      B[3].rotation.set(-cur[8], 0, cur[7]); B[4].rotation.z = cur[9]; B[5].rotation.set(cur[11], 0, cur[10]); B[6].rotation.z = cur[12]; B[7].rotation.set(-cur[14], 0, cur[13]); B[8].rotation.z = -cur[15]; B[9].rotation.set(cur[17], 0, cur[16]); B[10].rotation.z = -cur[18];
      // a straight arm or leg stretches at the end of a blow, so you can see how far it goes
      const blow = act && M[act].hits, sr = 1 - Math.exp(-dt * 38), far = (swing, bend) => blow ? clamp((swing - .7) * 1.6, 0, 1) * clamp(1.25 - bend * 1.6, 0, 1) : 0, grow = (o, k) => o.scale.set(1 + k * .3, 1 + k * .5, 1 + k * .3);
      reachR += (far(cur[7], cur[9]) - reachR) * sr; reachL += (far(cur[10], cur[12]) - reachL) * sr; kickR += (far(cur[13], cur[15]) - kickR) * sr; grow(B[3], reachR); grow(B[5], kind === 'p3' ? reachL * .3 : reachL); grow(B[7], kickR * .7);
      face += (way - face) * (1 - Math.exp(-dt * 24)); g.rotation.y = (1 - face) / 2 * Math.PI - .58 * face - turn * way;
      tilt.rotation.z = flip ? -flip : 0; tilt.position.y = flip ? .8 * (1 - Math.cos(flip)) : 0; if (flip) tilt.position.x = -.8 * Math.sin(flip); else tilt.position.x = 0;
      squash *= Math.exp(-dt * 13); const q = squash * .16; g.scale.set(size * (1 + q), size * (1 - q), size * (1 + q)); if ((glowT -= dt) <= 0) flash *= Math.exp(-dt * 13); mat.emissiveIntensity = glowT > 0 ? 1.7 : flash * .8; if (flash < .03) mat.emissive.set(0xffffff);
    },
  };
  return me;
}

// ================= Things people hold, throw and break =================
const thing = list => { const geo = merge(list), g = new THREE.Group(), m = new THREE.Mesh(geo, toon()), o = new THREE.Mesh(geo, outline); g.add(m, o); return g; }, once = {}, copy = (k, f) => (once[k] ||= thing(f())).clone();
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
