// Every puff, bubble, spark, crumb and droplet is one small picture facing the camera, all drawn together in a single batch.
import * as THREE from 'three';
export const PUFF = 0, BUBBLE = 1, STAR = 2, RING = 3, DROP = 4, BIT = 5, SLASH = 6;
export const TOP = 0.86;                      // height of counters and tables
const N = 480, TAU = Math.PI * 2, few = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.5 : 1, cache = {};
export const rr = (a, b) => a + Math.random() * (b - a);
const col = h => cache[h] ||= [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const all = Array.from({ length: N }, () => ({ life: 0 })); let next = 0, geo;

export function initFx(scene) {
  geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(2, 2); geo.index = q.index; geo.setAttribute('position', q.attributes.position);
  for (const [n, k] of [['aPos', 4], ['aCol', 4], ['aInf', 2]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); }
  geo.instanceCount = 0;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aPos, aCol; attribute vec2 aInf; varying vec2 u; varying vec4 c; varying float k;
      void main(){ u = position.xy; c = aCol; k = aInf.x; float s = sin(aInf.y), o = cos(aInf.y); vec4 p = modelViewMatrix * vec4(aPos.xyz, 1.0); p.xy += mat2(o, s, -s, o) * position.xy * aPos.w; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 u; varying vec4 c; varying float k;
      void main(){
        float r = length(u), a = 0.0; vec3 col = c.rgb;
        if (k < 0.5) { a = 1.0 - smoothstep(0.1, 1.0, r); col *= 1.0 + 0.12 * u.y; }                                   // puff
        else if (k < 1.5) { a = (1.0 - smoothstep(0.9, 1.0, r)) * (0.22 + 0.7 * smoothstep(0.62, 0.95, r)); a = max(a, 1.0 - smoothstep(0.12, 0.24, length(u - vec2(-0.38, 0.4)))); }   // bubble
        else if (k < 2.5) { a = 1.0 - smoothstep(0.72, 0.98, sqrt(abs(u.x)) + sqrt(abs(u.y))); }                        // sparkle
        else if (k < 3.5) { a = smoothstep(0.62, 0.86, r) * (1.0 - smoothstep(0.9, 1.0, r)); }                          // ring
        else if (k < 4.5) { a = 1.0 - smoothstep(0.8, 1.0, r); col += 0.35 * (1.0 - smoothstep(0.1, 0.4, length(u - vec2(-0.3, 0.35)))); }    // droplet
        else if (k < 5.5) { vec2 q = abs(u); a = 1.0 - smoothstep(0.68, 0.78, max(q.x, q.y)); col *= 0.86 + 0.24 * step(0.0, u.x + u.y); }     // crumb
        else { a = (1.0 - smoothstep(0.93, 1.0, r)) * smoothstep(0.98, 1.12, length(u - vec2(-0.45, 0.0))) * (1.0 - abs(u.y) * 0.8); }          // knife slash
        a *= c.a; if (a < 0.004) discard; gl_FragColor = vec4(col * a, a);
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}
const BASE = { vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 0.5, s0: 0.1, s1: 0.1, c: '#ffffff', a: 1, k: PUFF, rot: 0, vr: 0, floor: -1, wob: 0, fin: 0.12 };
export function emit(o) { const p = Object.assign(all[next = (next + 1) % N], BASE, o); p.max = p.life; }
export function stepFx(dt) {
  const P = geo.attributes.aPos.array, C = geo.attributes.aCol.array, I = geo.attributes.aInf.array; let n = 0;
  for (const p of all) {
    if (p.life <= 0 || (p.life -= dt) <= 0) continue;
    const d = Math.exp(-p.drag * dt), t = 1 - p.life / p.max; p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
    p.x += (p.vx + (p.wob ? Math.sin(p.life * 9 + p.rot) * p.wob : 0)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
    if (p.floor >= 0 && p.y < p.floor && p.vy < 0) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.5; p.vz *= 0.5; p.vr *= 0.4; }
    const c = col(p.c), solid = p.k === BIT || p.k === DROP || p.k === BUBBLE, i = n * 4;
    P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = p.s0 + (p.s1 - p.s0) * (1 - (1 - t) ** 2);
    C[i] = c[0]; C[i + 1] = c[1]; C[i + 2] = c[2]; C[i + 3] = p.a * Math.min(1, t / p.fin) * (solid ? Math.min(1, (1 - t) * 5) : 1 - t);
    I[n * 2] = p.k; I[n * 2 + 1] = p.rot; n++;
  }
  geo.instanceCount = n; for (const k of ['aPos', 'aCol', 'aInf']) geo.attributes[k].needsUpdate = true;
}
export const often = (rate, dt) => Math.random() < rate * few * dt;       // true about `rate` times a second

// ================= Ready-made effects =================
export function burst(x, y, z, colors, n, k = BIT, v = 1.7, s = 0.06) {
  for (let i = 0; i < n * few; i++) { const a = Math.random() * TAU, w = rr(0.4, 1) * v; emit({ x, y, z, vx: Math.sin(a) * w, vz: Math.cos(a) * w, vy: rr(1.6, 3.4), g: 9, life: rr(0.45, 0.8), s0: s * rr(0.7, 1.3), s1: s * 0.6, c: colors[i % colors.length], k, rot: rr(0, 6), vr: rr(-9, 9), floor: TOP + 0.03 }); }
}
export function pop(x, y, z, c = '#ffe08a', r = 0.7) {
  emit({ x, y, z, life: 0.35, s0: r * 0.3, s1: r, c, k: RING, a: 0.9 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; emit({ x: x + Math.sin(a) * 0.15, y: y + 0.05, z, vx: Math.sin(a) * 1.5, vy: Math.cos(a) * 1.5 + 0.4, drag: 4, life: rr(0.35, 0.6), s0: 0.17, s1: 0.03, c: i % 2 ? '#ffffff' : c, k: STAR, rot: rr(0, 1), vr: 3 }); }
}
export function steam(x, y, z, c = '#ffffff', a = 0.42, s = 0.3, o = {}) { emit({ x: x + rr(-0.08, 0.08), y, z: z + rr(-0.06, 0.06), vx: rr(-0.12, 0.12), vy: rr(0.55, 0.95), life: rr(0.8, 1.35), s0: s * 0.4, s1: s * 1.5, c, a, rot: rr(0, 6), wob: 0.35, ...o }); }
export function chopHit(x, z, tomato) {       // one stroke of the knife
  emit({ x: x + 0.05, y: TOP + 0.42, z: z + 0.05, life: 0.13, s0: 0.42, s1: 0.5, k: SLASH, a: 0.95, rot: -0.9, fin: 0.01 });
  emit({ x, y: TOP + 0.12, z: z + 0.1, life: 0.2, s0: 0.14, s1: 0.55, c: tomato ? '#ffb3a6' : '#fff0cf', k: RING, a: 0.75, fin: 0.01 });
  burst(x, TOP + 0.16, z, tomato ? ['#e23a2e', '#f4776a', '#ffe08a'] : ['#ffe3ae', '#d9964a', '#fff3d6'], 8, tomato ? DROP : BIT, 1.9, 0.065);
}
export function scrub(x, z, dt) {             // someone washing at (x, z)
  if (often(20, dt)) emit({ x, y: 1.2, z, vx: rr(-1.3, 1.3), vy: rr(1, 2.4), vz: rr(-1, 1), g: 9, life: 0.6, s0: rr(0.03, 0.06), s1: 0.025, c: Math.random() < 0.5 ? '#e9faff' : '#7fd0ea', k: DROP, floor: TOP + 0.03 });
  if (often(14, dt)) bubble(x + rr(-0.28, 0.28), 1.1, z + rr(-0.15, 0.15));
  if (often(6, dt)) steam(x, 1, z, '#ffffff', 0.5, 0.14, { vy: 0.2, life: 0.5 });
}
export const bubble = (x, y, z) => emit({ x, y, z, vy: rr(0.35, 0.85), life: rr(0.8, 1.7), s0: rr(0.03, 0.06), s1: rr(0.07, 0.15), c: '#eafaff', k: BUBBLE, wob: 0.5, rot: rr(0, 0.4) });
export const drip = (x, y, z) => emit({ x, y, z, vx: rr(-0.7, 0.7), vy: rr(0.4, 1), vz: rr(-0.5, 0.5), g: 7, life: 0.35, s0: 0.03, s1: 0.015, c: '#d9f4fc', k: DROP });
export function pressDown(x, z) {             // the lid closes: steam shoots out at the sides
  for (let i = 0; i < 12 * few; i++) { const s = i % 2 ? 1 : -1; steam(x + s * 0.4, TOP + 0.25, z + rr(-0.2, 0.3), '#ffffff', 0.6, 0.3, { vx: s * rr(0.6, 1.3), vy: rr(0.1, 0.5), drag: 2 }); }
  burst(x, TOP + 0.25, z + 0.3, ['#ffc94a', '#ff8a2c'], 6, DROP, 1.4, 0.03);
}
export function toasted(x, z) { for (let i = 0; i < 12 * few; i++) steam(x + rr(-0.3, 0.3), TOP + 0.3, z + rr(-0.1, 0.3), '#ffffff', 0.6, 0.42, { vy: rr(0.9, 1.7) }); pop(x, TOP + 0.45, z + 0.1, '#ffc94a', 1); }
export function burnt(x, z) { for (let i = 0; i < 14 * few; i++) steam(x + rr(-0.35, 0.35), TOP + 0.3, z, '#2a2626', 0.75, 0.55, { vy: rr(0.7, 1.9), life: rr(1, 1.9) }); }
export const flame = (x, z) => emit({ x: x + rr(-0.3, 0.3), y: TOP + 0.28, z: z + rr(-0.05, 0.25), vy: rr(0.8, 1.6), life: rr(0.25, 0.45), s0: rr(0.14, 0.22), s1: 0.03, c: Math.random() < 0.5 ? '#ff7a1c' : '#ffc22e', a: 0.95, fin: 0.05 });
