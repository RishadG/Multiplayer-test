// What makes the big enemies feel big: wind, sparks or smoke circling them, streaks behind a charge, and a red shape on the ground before their bigger attacks.
// The shapes come straight from the hit boxes in rules.js and fill up on the attack's own clock, so what you see is exactly what will hit, and when.
import * as THREE from 'three';
import { A, M, T, MOBS } from './rules.js';

// rib: circling ribbons [height, radius, turns a second, thickness]. col, rage: colours, and the ones used in the last third of a boss's health.
const LOOKS = {
  5: { col: 0xbdf3ea, rage: 0xbdf3ea, rib: [[.2, .95, 1.1, .07], [.75, .8, -1.5, .1], [1.3, .92, 1.3, .12], [1.8, .7, -1.8, .07]], every: .1, bit(fx, x, y, z, u) { if (u < .5) fx.put('puff', x + rnd(.9), .12, z + rnd(.4), { life: .5, s0: .12, s1: .4, vx: rnd(2.2), vy: .7, a: .55 }); else fx.put('leaf', x + rnd(1), .3 + Math.random() * 1.6, z + rnd(.5), { life: .7, s0: .2, s1: .16, vx: rnd(3), vy: .8 + Math.random(), g: 1, color: [0x9bd86a, 0xe0c04a, 0xcfeee8][Math.floor(Math.random() * 3)] }); } },      // wind, dust and leaves
  8: { col: 0xffd84a, rage: 0xffd84a, rib: [[.35, .5, 1.4, .05], [1, .55, -1.2, .06]], every: .16, bit(fx, x, y, z) { fx.put('scrap', x + rnd(.6), .4 + Math.random() * 2, z + rnd(.3), { life: .9, s0: .16, s1: .13, vx: rnd(1.4), vy: .9, g: 2.4, color: PARTY[Math.floor(Math.random() * 4)] }); } },      // confetti
  6: { col: 0x6fd6ff, rage: 0xff5238, rib: [[.25, 1, 1.2, .06], [1, .9, -1.6, .08], [1.75, .95, 1.4, .06]], every: .11, bit(fx, x, y, z, u, hot) { if (u < .3) fx.put('scrap', x + rnd(1), .2, z + rnd(.5), { life: 1, s0: .22, s1: .18, vx: rnd(1.6), vy: 2.2, g: 1.4, color: 0xffe9a8 }); else fx.put('bolt', x + rnd(.75), .3 + Math.random() * 1.7, z + .25, { add: 1, life: .12, s0: .5, s1: .62, color: hot ? 0xff7a4a : 0x9ae4ff }); } },      // sparks and old tickets
  9: { col: 0xff6ad5, rage: 0xff7a2a, rib: [[.2, .85, -1.3, .06], [.95, .75, 1.5, .09], [1.6, .85, -1.5, .06]], every: .11, bit(fx, x, y, z, u, hot) { if (u < .45) fx.put('puff', x + rnd(.8), .15, z + rnd(.3), { life: .8, s0: .2, s1: .65, vx: rnd(.8), vy: .9, a: .5, color: hot ? 0xff8a4a : 0xb06aff }); else fx.put('star', x + rnd(.9), .4 + Math.random() * 1.6, z + .2, { life: .55, s0: .08, s1: .24, vy: .8 }); } },      // coloured smoke and stars
}, PARTY = [0xff5a8a, 0x5fd4ff, 0xffd23f, 0x8dff9a], clamp01 = n => Math.max(0, Math.min(1, n)), rnd = n => (Math.random() - .5) * 2 * n;

const swirlG = (() => { const p = [], w = [], ix = [], n = 40; for (let i = 0; i <= n; i++) { const u = i / n, a = u * 4.6, r = 1 + .1 * Math.sin(a * 2), y = Math.sin(a * 1.3) * .14, h = Math.sin(u * Math.PI) ** .7; p.push(Math.cos(a) * r, y + h, Math.sin(a) * r, Math.cos(a) * r, y - h, Math.sin(a) * r); w.push(u, 1, u, 0); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(ix); return g; })();
const swirlM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tint: { value: new THREE.Color() }, t: { value: 0 }, amt: { value: 1 } },
  vertexShader: 'attribute vec2 way; varying vec2 w; uniform float amt; void main(){ w = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 w; uniform vec3 tint; uniform float t, amt; float h(float n){ return fract(sin(floor(n) * 71.3) * 913.7); }
void main(){ float s = fract(w.x * 2.2 + h(w.y * 4.) - t); if (s > .35 + .45 * amt) discard; float core = step(.32, w.y) * step(w.y, .72); gl_FragColor = vec4(mix(tint, vec3(1.), core * .75), (.35 + .5 * amt) * sin(3.1416 * w.x));
#include <colorspace_fragment>
}` });

// Attacks that get a shape on the ground. Lanes run ahead of them, rings go all round. far: how far a lane reaches, if the attack also carries them forward.
const WARN = { E_SLAP: {}, E_REACH: { grab: 1 }, E_CHARGE: { far: 5.6 }, E_LEGS: {}, B_SWEEP: { ring: 1 }, B_CHARGE: { far: 9 }, B_PUNCH: { twice: 1 }, R_CANE: { twice: 1 }, R_WHIP: {}, B_CROUCH: { none: .85 }, R_DROP: { none: .45 }, R_RIDE: { none: .5 } }, plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
for (const k in WARN) { const w = WARN[k], m = M[A[k]], time = n => Array.isArray(n) ? n[0] : n; if (w.none) { w.at = w.end = w.none; continue; } const h = m.hits[w.twice || 0]; Object.assign(w, { at: time(m.hits[0].t), end: time(h.t), len: w.far || h.reach + .15, wide: h.dz || .55 }); }
const byAct = Object.fromEntries(Object.entries(WARN).map(([k, w]) => [A[k], w])), RED = 0xff3b3b, GRAB = 0xb45cff;
const warnM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color() }, fill: { value: 0 }, ring: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, a: { value: 1 }, hot: { value: 0 } },
  vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 q; uniform vec3 tint; uniform float fill, ring, a, hot; uniform vec2 size;
void main(){ vec2 p = (q - .5) * size; float edge, run; if (ring > .5) { float d = length(p / (size * .5)); if (d > 1.) discard; edge = 1. - d; edge *= size.y * .5; run = d; } else { edge = min(size.x * .5 - abs(p.x), size.y * .5 - abs(p.y)); run = q.x; }
float line = step(edge, .07), full = step(run, fill), arrow = ring > .5 ? 0. : step(fract((p.x - abs(p.y) * .8) * 1.1 - fill * 2.), .28) * step(.16, edge); gl_FragColor = vec4(mix(tint, vec3(1., .82, .42), max(hot * .22, line * .5)), a * max(max(line, full * (.46 + hot * .3)), max(.2, arrow * .6)));
#include <colorspace_fragment>
}` });

const badge = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), blob = (r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 - 1.57, q = i % 2 ? r * .74 : r; x.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } x.closePath(); x.fill(); }; blob(63, '#14132b'); blob(54, '#fff'); x.fillStyle = '#14132b'; x.beginPath(); x.moveTo(51, 27); x.lineTo(77, 27); x.lineTo(71, 76); x.lineTo(57, 76); x.fill(); x.beginPath(); x.arc(64, 91, 9.5, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const grand = kind => !!LOOKS[kind];
export function makeAura(kind, size, scene, fx) {
  const L = LOOKS[kind], g = new THREE.Group(), boss = MOBS[kind].boss; scene.add(g); let next = 0, amt = 1, spin = 0, was = 0, wx = 0, wz = 0, ww = 1, done = 9, last = null, streak = 0;
  const ribs = L.rib.map(([y, r, turn, w]) => { const m = new THREE.Mesh(swirlG, swirlM()); m.renderOrder = 4; m.position.y = y * size; m.scale.set(r * size, w * size, r * size * .8); m.material.uniforms.tint.value.set(L.col); g.add(m); return { m, turn, r: r * size }; });
  const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: badge, transparent: true, depthTest: false, depthWrite: false })); bang.renderOrder = 8; bang.visible = false; scene.add(bang);
  const mark = new THREE.Mesh(plane, warnM()), U = mark.material.uniforms; mark.renderOrder = 1; mark.visible = false; scene.add(mark);
  return {
    // v: the enemy as drawn (x, y, z, way, act, at). share: health left. cam: middle of the screen.
    update(dt, v, share, cam, sound) {
      const out = v.act >= A.FLY && v.act <= A.HELD || v.act === A.KO, hot = boss && share < .34, w = byAct[v.act], load = w && v.at < w.at, rush = (v.act === A.E_CHARGE || v.act === A.B_CHARGE) && v.at >= w.at && v.at < M[v.act].go[1] || v.act === A.B_LEAP;
      // the exclamation mark: pops up at once, stays over their head, and throbs faster as the blow gets closer
      bang.visible = !!load; if (load) { const n = v.at / w.at, pop = v.at < .12 ? .4 + v.at / .12 * .85 : 1.25 - Math.min(.25, (v.at - .12) * 2.5), q = pop * (1 + .13 * Math.sin(v.at * (14 + 26 * n))) * .85, want = v.y + 2.02 * size + .42, room = 1.24 + v.z * .49; bang.scale.set(q, q, 1); bang.position.set(v.x - v.way * clamp01((want - room) * 1.6) * .5, Math.min(want, room), v.z + .3);      // room: how high it can sit before the health bar covers it. Then it slips behind their head instead
        bang.material.color.set(w.grab ? 0xc98aff : n > .72 ? 0xff3b2f : 0xffd23f); bang.material.rotation = Math.sin(v.at * 30) * .12 * n; }
      amt += ((out ? 0 : load ? 1.5 : rush ? 1.2 : hot ? 1.15 : .8) - amt) * (1 - Math.exp(-dt * 8)); spin += dt * (load ? 2.6 : rush ? 2.2 : hot ? 1.5 : 1); g.position.set(v.x, v.y, v.z); g.visible = amt > .05;
      ribs.forEach(({ m, turn, r }, i) => { m.rotation.y = spin * turn * 6.28 * .55 + i * 2; const k = load ? 1.25 - .4 * v.at / w.at : 1; m.scale.x = r * k; m.scale.z = r * k * .8; m.material.uniforms.t.value = spin * .9; m.material.uniforms.amt.value = Math.min(1, amt); m.material.uniforms.tint.value.set(hot ? L.rage : L.col); });
      if (!out && (next -= dt) <= 0) { next = L.every * (hot || load ? .55 : 1); L.bit(fx, v.x, v.y, v.z, Math.random(), hot); }
      if (load && Math.random() < dt * 26) { const a = Math.random() * 6.28, r = 1.3; fx.put('streak', v.x + Math.cos(a) * r, 1 + Math.sin(a) * r * .8, v.z + .2, { rot: a, s0: .6, s1: .25, ar: .1, vx: -Math.cos(a) * r * 5, vy: -Math.sin(a) * r * 4, life: .16, color: hot ? L.rage : L.col }); }      // air rushing in while they load up
      if (rush && (streak -= dt) <= 0) { streak = .022; fx.put('streak', v.x - v.way * .5, v.y + .25 + Math.random() * 1.7 * size, v.z + rnd(.25), { rot: v.act === A.B_LEAP ? 1.2 : 0, s0: 1.7, s1: .7, ar: .09, vx: -v.way * 1.5, life: .26, a: .85, color: Math.random() < .5 ? 0xffffff : hot ? L.rage : L.col }); if (Math.random() < .5 && v.y < .1) fx.dust(v.x - v.way * .5, v.z, 1, 1.3); }
      // the shape on the ground
      if (w && v.act !== was && v.at < w.at) { sound?.(w.grab ? 'grabwarn' : 'warn'); if (!w.none) { last = w; wx = v.x; wz = v.z; ww = v.way; done = 9; mark.material.uniforms.tint.value.set(w.grab ? GRAB : RED); } }
      if (last) {
        if (v.act !== was && byAct[v.act] !== last) { last = null; mark.visible = false; } else {
          if (!last.far) { wx = v.x; wz = v.z; } let len = last.len, mid = len / 2 - .2; if (last === byAct[A.B_CHARGE]) { len = Math.max(1, T.view + ww * (cam - wx)); mid = len / 2; }
          const sx = last.ring ? last.len * 2 : len + .2, sz = last.wide * 2; mark.position.set(last.ring ? wx : wx + ww * mid, .022, wz); mark.scale.set(sx, 1, sz); mark.rotation.y = ww < 0 && !last.ring ? Math.PI : 0; U.size.value.set(sx, sz); U.ring.value = last.ring ? 1 : 0;
          const n = v.at / last.at; U.fill.value = Math.min(1, n); U.hot.value = n > .78 ? 1 : 0; mark.visible = true; if (v.at >= last.end) { done = done > 1 ? 0 : done + dt; U.a.value = Math.max(0, 1 - done / (last.far ? .3 : .14)); if (U.a.value <= 0) { mark.visible = false; } } else U.a.value = Math.min(1, .35 + n * 2.5);
        }
      }
      if (v.act !== was && !byAct[v.act]) last = null, mark.visible = false; was = v.act;
    },
    dispose() { scene.remove(g, mark, bang); bang.material.dispose(); for (const { m } of ribs) m.material.dispose(); mark.material.dispose(); },
  };
}
