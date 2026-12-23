// The cel-shaded look: hard-edged coloured shadows, rim light, hair shine and tinted line art. Also the tools that shape the characters.
import * as THREE from 'three';

// ================= Shader =================
// `cel` on each point: x = what it is made of (see MAT), y = pushes the shadow edge (minus is darker, for creases), z = line thickness.
export const MAT = { CLOTH: 0, SKIN: 1, HAIR: 2, SHINY: 3, GLOW: 4, LOCK: 5 };
const LIGHT = new THREE.Vector3(.45, .72, .62).normalize();
const VERT = `
attribute vec3 cel; varying vec3 vN, vV, vC, vCel; varying vec2 vUv2; uniform float uLine;
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position + (uLine > 0. ? normalize(normal) * uLine * (cel.z > 0. ? cel.z : 1.) : vec3(0.));
  #include <skinning_vertex>
  #include <project_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vV = cameraPosition - w.xyz; vN = mat3(modelMatrix) * objectNormal; vCel = cel; vUv2 = uv;
  #ifdef USE_COLOR
    vC = color;
  #else
    vC = vec3(1.);
  #endif
  #include <fog_vertex>
}`;
const FRAG = `
varying vec3 vN, vV, vC, vCel; varying vec2 vUv2; uniform vec3 uFlash, uL; uniform float uFlashA, uLine, uFrame; uniform sampler2D uFace;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 base = vC; float alpha = 1.;
  #ifdef FACE
    vec4 t = texture2D(uFace, vec2((vUv2.x + uFrame) / 5., vUv2.y)); if (t.a < .04) discard; base = t.rgb / max(t.a, .001); alpha = t.a;
  #endif
  if (uLine > 0.) {          // line art: a dark, tinted version of the colour it goes around
    vec3 ink = mix(base * .16, vec3(.012, .009, .03), .5); gl_FragColor = vec4(mix(ink, uFlash * .75, uFlashA * .5), 1.);
  } else {
    vec3 N = normalize(vN), V = normalize(vV); float kind = floor(vCel.x + .5), nl = dot(N, uL) + vCel.y, soft = fwidth(nl) * .7 + .006;
    float lit = smoothstep(-soft, soft, nl - .12), deep = smoothstep(-soft, soft, nl + .5);
    vec3 shade = kind == 1. ? vec3(.70, .36, .36) : kind == 2. || kind == 5. ? vec3(.40, .34, .60) : vec3(.42, .37, .62);
    #ifdef FACE
      shade = vec3(.72, .42, .46);
    #endif
    vec3 c = base * mix(shade * mix(.68, 1., deep), vec3(1.05), lit);
    float nh = dot(N, normalize(uL + V * 1.1));
    if (kind == 2.) { float band = smoothstep(.80, .815, nh) * (1. - smoothstep(.90, .915, nh)); c = mix(c, base * 1.7 + vec3(.05, .055, .09), band * lit * .8); }       // a ring of shine around the hair
    if (kind == 3.) c = mix(c, vec3(1.), smoothstep(.955, .965, nh) * .85);
    #ifndef FACE
      float rim = 1. - max(dot(N, V), 0.); rim = smoothstep(.66, .70, rim * (.72 + .5 * dot(N, normalize(vec3(-uL.x, .55, -.35))))); c = mix(c, c * 1.35 + vec3(.10, .20, .34), rim * .85);      // light from the street behind
    #endif
    if (kind == 4.) c = base;
    gl_FragColor = vec4(mix(c, uFlash, uFlashA), alpha);
  }
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
function material(line, o = {}) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, fog: true, side: line ? THREE.BackSide : THREE.FrontSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashA: { value: 0 }, uL: { value: LIGHT.clone() }, uLine: { value: line }, uFrame: { value: 0 }, uFace: { value: null } }, ...o });
}
export const cel = () => material(0), line = (w = .017) => material(w);
export const faceMaterial = tex => { const m = material(0, { vertexColors: false, transparent: true, depthWrite: false, defines: { FACE: 1 }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.uniforms.uFace.value = tex; return m; };
export const light = (m, way) => m.uniforms.uL.value.set(LIGHT.x * way, LIGHT.y, LIGHT.z);      // the light always comes from in front of the fighter, so faces stay bright

// ================= Shapes =================
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pw = (v, k) => Math.sign(v) * Math.abs(v) ** k, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
// Any smooth surface from f(u, v) -> [x, y, z]; u goes around, v goes up. Normals come from the surface itself, so there are no seams.
let detail = .8; export const setDetail = q => { detail = q; };      // heroes get more points than the gang
const thin = n => n >= 14 ? Math.round(n * detail) : n >= 9 ? Math.max(8, Math.round(n * (detail + .1))) : n;
export function surf(f, nu, nv, u0 = 0, u1 = 1, vs) {
  nu = thin(nu); if (!vs) nv = thin(nv);
  const pos = [], nor = [], uv = [], idx = [], e = 1e-3; vs ||= Array.from({ length: nv + 1 }, (_, j) => j / nv); nv = vs.length - 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = u0 + (u1 - u0) * i / nu, v = vs[j], w = clamp(v, .012, .988), n = unit(cross(sub(f(u, w + e), f(u, w - e)), sub(f(u + e, w), f(u - e, w)))); pos.push(...f(u, v)); nor.push(...n); uv.push(i / nu, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; idx.push(a, c, b, b, c, c + 1); }
  return { pos, nor, uv, idx };
}
// An egg or soft box. e: 1 round, .5 boxier. warp bends it.
export const blob = (rx, ry, rz, e = 1, warp, nu = 14, nv = 10) => surf((u, v) => { const a = u * TAU, l = (v - .5) * Math.PI, c = pw(Math.cos(l), e), p = [rx * c * pw(Math.cos(a), e), ry * pw(Math.sin(l), e), rz * c * pw(Math.sin(a), e)]; return warp ? warp(p) : p; }, nu, nv);
const spline = (k, t) => { const n = k.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(n, i + 2)]; return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)); };
// A limb or body: rings [height, forward, outward, depth, width] joined smoothly and rounded off at both ends. u0/u1 keep only a strip (0 is the front).
export function loft(rings, { nu = 14, nv = 12, u0 = 0, u1 = 1, e = 1, puff = 0, cap = .07 } = {}) {
  nv = Math.max(2, nv > 5 ? Math.round(nv * detail) : nv); const k = [...rings].sort((a, b) => a[0] - b[0]), c = Math.max(cap, .001), vs = [0, c * .12, c * .45, c, ...Array.from({ length: nv - 1 }, (_, i) => c + (1 - 2 * c) * (i + 1) / nv), 1 - c, 1 - c * .45, 1 - c * .12, 1];
  return surf((u, v) => { const r = spline(k, clamp(v, 0, 1)), a = u * TAU, q = v < c ? Math.sqrt(Math.max(0, 1 - (1 - v / c) ** 2)) : v > 1 - c ? Math.sqrt(Math.max(0, 1 - (1 - (1 - v) / c) ** 2)) : 1; return [r[1] + (r[3] + puff) * q * pw(Math.cos(a), e), r[0], r[2] + (r[4] + puff) * q * pw(Math.sin(a), e)]; }, nu, nv, u0, u1, vs);
}
// A lock of hair: follows points, wide near the root and pointed at the tip. mid is what it curves around.
export function lock(pts, w, th, { mid = [0, .2, 0], nu = 8, nv = 9, blunt = 0 } = {}) {
  return surf((u, v) => { const c = spline(pts, clamp(v, 0, 1)), T = unit(sub(spline(pts, clamp(v + .02, 0, 1)), spline(pts, clamp(v - .02, 0, 1)))), O = sub(c, mid), S = unit(cross(T, O)), Q = unit(cross(S, T)), r = blunt ? (v < .8 ? 1 : Math.sqrt(1 - ((v - .8) / .2) ** 2)) : v < .22 ? .8 + .2 * Math.sin(v / .22 * Math.PI / 2) : (1 - (v - .22) / .78) ** .82, a = u * TAU; return [0, 1, 2].map(i => c[i] + S[i] * w * r * Math.cos(a) + Q[i] * th * r * Math.sin(a)); }, nu, nv);
}
export const move = (g, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), t = new THREE.Vector3(), out = { ...g, pos: [], nor: [] }; for (let i = 0; i < g.pos.length; i += 3) { t.fromArray(g.pos, i).applyMatrix4(m); out.pos.push(t.x + p[0], t.y + p[1], t.z + p[2]); t.fromArray(g.nor, i).applyMatrix4(m); out.nor.push(t.x, t.y, t.z); } return out; };

// ================= Putting a body together =================
export function builder(rest) {       // rest: where each bone sits when standing straight, so joints can bend smoothly
  const P = [], N = [], C = [], L = [], SI = [], SW = [], I = [], col = new THREE.Color();
  return {
    // bone: a number, or a function of the point that returns [bone, other bone, share of the other]
    add(home, g, color, { mat = 0, at, rot, bias = 0, ink = 1, bend } = {}) {
      if (at || rot) g = move(g, at, rot); const base = P.length / 3, o = rest[home]; col.set(color); for (const i of g.idx) I.push(base + i);
      for (let i = 0; i < g.pos.length; i += 3) { const p = [g.pos[i], g.pos[i + 1], g.pos[i + 2]], b = bend ? bend(p) : [home, 0, 0]; P.push(p[0] + o[0], p[1] + o[1], p[2] + o[2]); N.push(g.nor[i], g.nor[i + 1], g.nor[i + 2]); C.push(col.r, col.g, col.b); L.push(mat, typeof bias === 'function' ? bias(p) : bias, ink); SI.push(b[0], b[1], 0, 0); SW.push(1 - b[2], b[2], 0, 0); }
    },
    done() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', P, 3); f('normal', N, 3); f('color', C, 3); f('cel', L, 3); f('skinWeight', SW, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setIndex(I); return g; },
  };
}
export function plain(list) {        // the same for things that don't bend: [shape, colour, options]
  const b = builder([[0, 0, 0]]); for (const [g, c, o] of list) b.add(0, g, c, o); const g = b.done(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}

// ================= Drawn faces =================
// Five drawings side by side: calm, blink, attack, hurt, dazed.
export const LOOK = { CALM: 0, BLINK: 1, ATTACK: 2, HURT: 3, DAZED: 4 };
export function drawFace(o) {
  const S = 256, c = document.createElement('canvas'); c.width = S * 5; c.height = S; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  const ink = o.ink || '#1a1024', css = n => '#' + new THREE.Color(n).getHexString(), iris = css(o.iris ?? 0x6b3f22), brow = css(o.brow ?? 0x1a1024), ex = o.ex ?? 45, ey = o.ey ?? 112, ew = o.ew ?? 27, eh = o.eh ?? 27, tilt = o.tilt ?? .16;
  for (let f = 0; f < 5; f++) for (const s of [-1, 1]) {
    x.save(); x.beginPath(); x.rect(f * S, 0, S, S); x.clip(); x.translate(f * S + S / 2 + s * ex, ey); x.scale(s, 1);         // drawn for one side, mirrored for the other; +x is away from the nose
    const fierce = f === 2 ? .1 : 0, h = f === 2 ? eh * .82 : eh;
    if (f === 1 || f === 3) { x.strokeStyle = ink; x.lineWidth = 8; x.beginPath(); if (f === 1) { x.moveTo(-ew, 4); x.quadraticCurveTo(0, 16, ew + 3, 0); } else { x.moveTo(ew * .85, -15); x.lineTo(-ew * .7, 3); x.lineTo(ew * .85, 17); } x.stroke(); }
    else {
      x.save(); x.rotate(-tilt - fierce); const eye = () => { x.beginPath(); x.moveTo(-ew, h * .1); x.quadraticCurveTo(-ew * .55, -h * 1.02, ew * .3, -h * .98); x.quadraticCurveTo(ew * .95, -h * .75, ew, -h * .05); x.quadraticCurveTo(ew * .7, h * .88, -ew * .1, h * .8); x.quadraticCurveTo(-ew * .8, h * .7, -ew, h * .1); x.closePath(); };
      eye(); x.fillStyle = '#fbfbff'; x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(120,110,170,.45)'; x.fillRect(-60, -h * 1.1, 120, h * .55);
      if (f === 4) { x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); for (let a = 0; a < 15; a += .3) { const r = a * 1.35; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }
      else { const ix = -ew * .16, r = h * (f === 2 ? .6 : .72); x.fillStyle = ink; x.beginPath(); x.ellipse(ix, 0, r * .86, r * 1.05, 0, 0, 7); x.fill(); x.fillStyle = iris; x.beginPath(); x.ellipse(ix, 2, r * .68, r * .86, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(ix, r * .5, r * .5, r * .32, 0, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.ellipse(ix, 0, r * .34, r * .5, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ix + s * 6, -r * .42, r * .26, 0, 7); x.fill(); }
      x.restore(); x.strokeStyle = ink; x.lineWidth = o.lash ? 11 : 9; x.beginPath(); x.moveTo(-ew, h * .1); x.quadraticCurveTo(-ew * .55, -h * 1.02, ew * .3, -h * .98); x.quadraticCurveTo(ew * .95, -h * .75, ew * 1.02, -h * .02); x.stroke();
      if (o.lash) { x.lineWidth = 7; x.beginPath(); x.moveTo(ew * .8, -h * .55); x.lineTo(ew * 1.28, -h * .86); x.moveTo(ew * .98, -h * .2); x.lineTo(ew * 1.26, -h * .38); x.stroke(); } x.lineWidth = 3.5; x.beginPath(); x.moveTo(ew * .55, h * .68); x.quadraticCurveTo(0, h * .98, -ew * .5, h * .66); x.stroke(); x.restore();
    }
    const m = (o.mean ?? .3) + (f === 2 ? .32 : f === 3 ? -.75 : f === 4 ? -.6 : 0), by = -eh * 1.45 - (f === 3 || f === 4 ? 6 : 0) + (f === 2 ? 9 : 0), bw = o.browW ?? 11;       // brows
    x.fillStyle = brow; x.strokeStyle = ink; x.save(); x.translate(0, by); x.rotate(-m); x.beginPath(); x.moveTo(-ew * 1.05, bw * .55); x.quadraticCurveTo(0, -bw * .9, ew * 1.35, -bw * .1); x.quadraticCurveTo(ew * .4, bw * .2, -ew, bw * 1.15); x.closePath(); x.fill(); x.lineWidth = 2.5; x.stroke(); x.restore();
    if (o.blush && f !== 2) { x.strokeStyle = 'rgba(200,60,70,.5)'; x.lineWidth = 3; for (const q of [2, 11, 20]) { x.beginPath(); x.moveTo(q + 3, eh * 1.3); x.lineTo(q - 2, eh * 1.55); x.stroke(); } }
    x.restore();
  }
  for (let f = 0; f < 5; f++) { x.save(); x.translate(f * S + S / 2, 0); x.strokeStyle = ink;       // nose and mouth
    if (o.nose !== 0) { x.lineWidth = 4; x.strokeStyle = 'rgba(70,20,30,.65)'; x.beginPath(); x.moveTo(-5, 151); x.lineTo(5, 152); x.stroke(); } const my = o.my ?? 182, mw = o.mw ?? 17; x.strokeStyle = ink;
    if (!o.noMouth) { if (f === 2) { x.fillStyle = '#5b1220'; x.beginPath(); x.moveTo(-mw * 1.25, my - 9); x.quadraticCurveTo(0, my - 15, mw * 1.25, my - 9); x.quadraticCurveTo(mw * 1.15, my + 17, 0, my + 18); x.quadraticCurveTo(-mw * 1.15, my + 17, -mw * 1.25, my - 9); x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(-40, my - 18, 80, 13); x.fillStyle = '#e0566a'; x.beginPath(); x.ellipse(0, my + 18, 14, 9, 0, 0, 7); x.fill(); x.restore(); x.lineWidth = 4; x.stroke(); }
      else if (f === 3) { x.fillStyle = '#5b1220'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, my + 2, mw * .85, 12, 0, 0, 7); x.fill(); x.stroke(); } else if (f === 4) { x.lineWidth = 5; x.beginPath(); for (let i = -3; i <= 3; i++) x.lineTo(i * 7, my + (i % 2 ? 5 : -4)); x.stroke(); }
      else { x.lineWidth = 5; const q = o.smile ?? 0; x.beginPath(); x.moveTo(-mw, my + (q > 0 ? -2 : 3)); x.quadraticCurveTo(0, my + q * 9, mw, my - 3 - q * 3); x.stroke(); x.lineWidth = 3; x.globalAlpha = .5; x.beginPath(); x.moveTo(-6, my + 13); x.lineTo(6, my + 13); x.stroke(); x.globalAlpha = 1; } }
    o.draw?.(x, f); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; return t;
}
export function faceMesh(g) { const o = new THREE.BufferGeometry(), f = (k, a, n) => o.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', g.pos, 3); f('normal', g.nor, 3); f('uv', g.uv.map((n, i) => i % 2 ? n : 1 - n), 2); o.setIndex(g.idx); return o; }
