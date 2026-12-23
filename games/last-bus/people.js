// The bodies of the four fighters, the gang and the Conductor. They are sculpted by tools/models (see NOTES.md) and stored in models/, one small file each.
import * as THREE from 'three';
import { drawFace } from './cel.js';

export const KINDS = ['p0', 'p1', 'p2', 'p3', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
// Bones: hips, chest, head, right upper and lower arm, left arm, right thigh and shin, left leg, right hand (for props), hair or headband tail, right foot, left foot
export const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 4, 2, 8, 10];
const HIPS = 0, RU = 3, RF = 4, RT = 7, RS = 8, RFT = 13;

function read(buf) {
  const len = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))); let at = 4 + len;
  const take = (T, n) => { const a = new T(buf, at, n); at += Math.ceil(a.byteLength / 4) * 4; return a; }, f = h.face;
  const P = take(Uint16Array, h.n * 3), I = take(Uint16Array, h.f * 3), fP = take(Float32Array, f.n * 3), fI = take(Uint16Array, f.f * 3), fU = take(Float32Array, f.n * 2), N = take(Int8Array, h.n * 3), fN = take(Int8Array, f.n * 3), part = take(Uint8Array, h.n), bias = take(Int8Array, h.n), bone = take(Uint8Array, h.n * 4), share = take(Uint8Array, h.n * 4);
  const pos = new Float32Array(h.n * 3), nor = new Float32Array(h.n * 3), col = new Float32Array(h.n * 3), cel = new Float32Array(h.n * 3), mats = h.mats.map(([c, m, ink]) => [new THREE.Color(c), m, ink]);
  for (let i = 0; i < h.n; i++) { const [c, m, ink] = mats[part[i]]; for (let k = 0; k < 3; k++) { const j = i * 3 + k; pos[j] = h.lo[k] + (h.hi[k] - h.lo[k]) * P[j] / 65535; nor[j] = N[j] / 127; } c.toArray(col, i * 3); cel[i * 3] = m; cel[i * 3 + 1] = bias[i] / 127 * 1.5; cel[i * 3 + 2] = ink; }
  const body = new THREE.BufferGeometry(), set = (g, k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)); set(body, 'position', pos, 3); set(body, 'normal', nor, 3); set(body, 'color', col, 3); set(body, 'cel', cel, 3); set(body, 'skinIndex', bone, 4); set(body, 'skinWeight', share, 4, true); body.setIndex(new THREE.BufferAttribute(I, 1));
  const face = new THREE.BufferGeometry(); set(face, 'position', fP, 3); set(face, 'normal', Float32Array.from(fN, n => n / 127), 3); set(face, 'uv', fU, 2); face.setIndex(new THREE.BufferAttribute(fI, 1));
  // The body is sculpted with its arms held out. Each bone remembers how it was turned then, so that with no turn at all the limbs hang straight down.
  const where = h.at.map(p => new THREE.Vector3(...p)), turn = h.rot.map(q => new THREE.Quaternion(...q)), one = new THREE.Vector3(1, 1, 1), inverse = where.map((p, i) => new THREE.Matrix4().compose(p, turn[i], one).invert());
  const rest = where.map((p, i) => PARENT[i] < 0 ? p.clone() : p.clone().sub(where[PARENT[i]]).applyQuaternion(turn[PARENT[i]].clone().invert())), far = (a, b) => where[a].distanceTo(where[b]);
  return { body, face, rest, inverse, tall: h.tall, hip: where[HIPS].y, drop: where[HIPS].y - where[RT].y, thigh: far(RT, RS), shin: far(RS, RFT), ankle: where[RFT].y, arm: far(RU, RF), draw: h.draw, tex: null };
}
const all = {}; await Promise.all(KINDS.map(async k => { const r = await fetch(new URL(`models/${k}.bin`, import.meta.url)); if (!r.ok) throw new Error(`Could not load models/${k}.bin`); all[k] = read(await r.arrayBuffer()); }));
export function build(kind) { const b = all[kind]; b.tex ||= drawFace(b.draw); return b; }
