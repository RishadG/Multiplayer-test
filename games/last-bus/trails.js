// The streak a fist, foot or weapon leaves behind. Each one follows the real path of that limb: the move is played once on a hidden
// double in tiny steps, and the path becomes a ribbon. Drawing it by the move's own clock means it looks the same at any frame rate and hangs in the air while a blow is frozen.
import * as THREE from 'three';
import { makePerson, spun } from './fighters.js';
import { ACT, MOVES } from './rules.js';

const NAMES = 'J1 J2 J3 FIN JO0 JO1 JO2 JO3 MO0 MO1 MO2 MO3 KI0 KI1 KI2 KI3 VE0 VE1 VE2 VE3 ELBOW STOMP RUSH SWING BIGSWING SMASH TOSS THROW RISE LARIAT CYCLONE AIRKICK KNEE'.split(' ');
const BIG = { m5: ['E_SLAP'], m6: ['B_PUNCH', 'B_SWEEP'], m8: ['E_LEGS'], m9: ['R_CANE'] }, HUE = { m5: 0x9fe8dc, m6: 0xff5a48, m8: 0xffc53a, m9: 0xff5fd0 };      // the big enemies' own swings
const TINT = [0xff8a2b, 0xffa53a, 0x38c8ff, 0xc56bff], doubles = {}, made = {}, VIEW = new THREE.Vector3(0, -.44, -.9), UP = new THREE.Vector3(0, 1, 0);
const vert = 'attribute vec2 way; varying vec2 vW; void main(){ vW = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// way.x runs from the tail (0) to the fist (1), way.y from the inside edge (0) to the outside (1). Hard steps instead of soft fades keep it looking drawn.
const frag = `uniform vec3 tint; uniform float head, tail, fade; varying vec2 vW;
float rag(float n){ return fract(sin(floor(n) * 91.7) * 437.6); }
void main(){ float u = vW.x, v = vW.y; if (u > head || u < tail + rag(v * 7.) * .3 * min(1. - u, head - tail)) discard; float core = step(.5 - .18 * u, v) * step(v, .93); vec3 c = mix(tint, vec3(1.), core * step(.3 + rag(v * 5.) * .25, u)); gl_FragColor = vec4(c, (v > .93 || v < .05 ? .75 : .95) * fade); #include <colorspace_fragment>
}`.replace('; #include', ';\n#include');

function build(kind, name, way) {
  const id = kind + name + way; if (made[id] !== undefined) return made[id];
  const act = ACT.indexOf(name), m = MOVES[name], who = doubles[kind] ||= makePerson(kind), limbs = who.lead(name); if (!limbs) return made[id] = null;
  const turn = spun(kind, name), big = kind[0] === 'm' || m.as === 'heavy' || m.as === 'weapon' || m.as === 'special', T = m.strike, tint = name.endsWith('SWING') || name === 'SMASH' ? 0xffe2a0 : HUE[kind] || TINT[+kind[1]] || 0xffffff, out = [];
  const cuts = name === 'B_PUNCH' || name === 'R_CANE' ? m.hits.map((h, i) => [h.t - .075, h.t + .02, i && name === 'B_PUNCH' ? 'L' : 'R']) : name === 'E_SLAP' ? [[T - .09, T + .16]] : name === 'E_LEGS' ? [[T - .11, T]] : name === 'JO3' ? m.hits.map((h, i) => [h.t - (i ? .1 : .062), h.t + .012, i % 2 ? 'R' : 'L']) : [turn || (name === 'MO2' ? [T, T + .3] : [Math.max(0, T - .062), T + (name === 'RISE' ? .12 : .012)])];
  for (const [from, to, only] of cuts) {
    for (let i = 0; i < 40; i++) who.update(.03, { way }); for (let at = 0; at < from; at += 1 / 240) who.update(1 / 240, { act, at, way });
    const use = only ? [only] : limbs, paths = use.map(() => []), N = turn ? 200 : 90, dt = (to - from) / N; for (let i = 0; i <= N; i++) { who.update(dt, { act, at: from + i * dt, way }); who.g.updateMatrixWorld(true); use.forEach((l, j) => paths[j].push([who.tip(l, new THREE.Vector3()), who.joint(l, new THREE.Vector3())])); }
    use.forEach((l, i) => { const [path, long] = even(paths[i], turn ? 90 : 26), g = ribbon(path, long, (big ? .15 : .1) * (l === 'W' ? .8 : l === 'H' ? 1.6 : 1), big ? .62 : .4, !!turn); if (g) out.push({ g, from, to, big, tint, trail: turn ? Math.min(.6, 3 / long) : 9 }); });
  }
  return made[id] = out.length ? out : null;
}
// Spaces the points evenly along the path, however fast the limb moved, and notes how far along it was at each moment.
function even(path, STEPS) {
  const far = [0]; for (let i = 1; i < path.length; i++) far.push(far[i - 1] + path[i][0].distanceTo(path[i - 1][0])); const all = far.at(-1) || 1, out = []; let j = 0;
  for (let i = 0; i <= STEPS; i++) { const d = all * i / STEPS; while (j < path.length - 2 && far[j + 1] < d) j++; const u = Math.min(1, (d - far[j]) / Math.max(1e-6, far[j + 1] - far[j])); out.push([0, 1].map(k => path[j][k].clone().lerp(path[j + 1][k], u))); }
  for (let k = 0; k < 2; k++) for (let i = 1; i < STEPS; i++) for (const n of [0, 1]) out[i][n].lerp(out[i - 1][n].clone().lerp(out[i + 1][n], .5), .5); out.when = far.map(d => d / all); return [out, all];
}
function ribbon(path, long, wide, sweep, round) {
  const p = [], w = [], ix = [], d = new THREE.Vector3(), n = new THREE.Vector3(), arm = new THREE.Vector3(), a = new THREE.Vector3(), N = path.length, last = new THREE.Vector3(1, 0, 0), flip = new THREE.Vector3();
  if (long < .25) return null;
  path.forEach(([tip, joint], i) => {
    const u = i / (N - 1); d.subVectors(path[Math.min(N - 1, i + 1)][0], path[Math.max(0, i - 1)][0]); if (d.lengthSq() < 1e-6) d.copy(last); d.normalize(); last.copy(d);
    n.crossVectors(d, VIEW); if (n.lengthSq() < .02) n.copy(UP); n.normalize(); arm.subVectors(joint, tip); if (i ? n.dot(flip) < 0 : n.dot(arm) > 0) n.negate(); flip.copy(n); const inward = Math.min(0, arm.dot(n));      // n points away from the body, and never flips half way
    const k = round ? Math.min(1, u * 5) : u ** .8; a.copy(tip).addScaledVector(n, wide * k); p.push(a.x, a.y, a.z); w.push(u, 1); a.copy(tip).addScaledVector(n, (inward * sweep - wide) * k); p.push(a.x, a.y, a.z); w.push(u, 0); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(ix); g.when = path.when; return g;
}
const warmed = new Set(); export function warmTrails(kind) { if (warmed.has(kind)) return; warmed.add(kind); const jobs = (BIG[kind] || NAMES).flatMap(n => [[n, 1], [n, -1]]), next = () => { const j = jobs.shift(); if (!j) return; build(kind, ...j); setTimeout(next, 40); }; setTimeout(next, 400); }      // works them out one at a time in the lobby, so nothing hitches mid-fight
export function makeTrails(root) {      // one per player
  const pool = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tint: { value: new THREE.Color() }, head: { value: 0 }, tail: { value: 0 }, fade: { value: 1 } } })); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; root.add(m); return m; }); let i = 0;
  return {
    start(kind, act, way) { const t = (BIG[kind] || NAMES).includes(ACT[act]) && build(kind, ACT[act], way); if (t) for (const c of t) { const m = pool[i = (i + 1) % pool.length]; m.geometry = c.g; m.material.uniforms.tint.value.set(c.tint); m.d = { t: c, act, at: 0, live: true }; m.visible = false; } },
    update(dt, act, at) { for (const m of pool) { const d = m.d; if (!d) continue; if (d.live && d.act === act && at >= d.at - .1) d.at = at; else { d.live = false; d.at += dt; } const { from, to, big, trail } = d.t, T = to, out = big ? .17 : .11, u = m.material.uniforms; if (d.at > T + out || !d.live && d.at < from) { m.visible = false; m.d = null; continue; } m.visible = d.at >= from; { const w = m.geometry.when; u.head.value = w[Math.max(0, Math.min(w.length - 1, Math.round((d.at - from) / (to - from) * (w.length - 1))))] + .02; } u.tail.value = Math.max(d.at > T ? (d.at - T) / out * 1.1 : 0, u.head.value - trail) ; u.fade.value = 1; } },
    dispose() { for (const m of pool) m.material.dispose(); },
  };
}
