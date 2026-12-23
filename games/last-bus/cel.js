// The cel-shaded look: hard-edged coloured shadows, rim light, hair shine, tinted line art and the drawn faces.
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
    if (kind == 5.) { float band = smoothstep(.86, .875, nh) * (1. - smoothstep(.935, .95, nh)); c = mix(c, base * 1.3 + vec3(.035, .04, .06), band * lit * .8); }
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

// ================= Drawn faces =================
// Five drawings side by side: calm, blink, attack, hurt, dazed.
export const LOOK = { CALM: 0, BLINK: 1, ATTACK: 2, HURT: 3, DAZED: 4 };
export function drawFace(o) {
  const S = 256, Q = 1.5, c = document.createElement('canvas'); c.width = S * 5 * Q; c.height = S * Q; const x = c.getContext('2d'); x.scale(Q, Q); x.lineCap = x.lineJoin = 'round';
  const ink = o.ink || '#1a1024', css = n => '#' + new THREE.Color(n).getHexString(), iris = css(o.iris ?? 0x6b3f22), dark = '#' + new THREE.Color(o.iris ?? 0x6b3f22).multiplyScalar(.28).getHexString(), brow = css(o.brow ?? 0x1a1024), ex = o.ex ?? 47, ey = o.ey ?? 106, ew = o.ew ?? 27, eh = o.eh ?? 24, tilt = o.tilt ?? .1, L = o.lash ? 1 : 0;
  const path = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) x.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); };
  for (let f = 0; f < 5; f++) for (const s of [-1, 1]) {
    x.save(); x.beginPath(); x.rect(f * S, 0, S, S); x.clip(); x.translate(f * S + S / 2 + s * ex, ey); x.scale(s, 1);         // drawn for one side, mirrored for the other; +x is away from the nose
    if (o.blush && f !== 2) { const g = x.createRadialGradient(14, eh * 1.9, 2, 14, eh * 1.9, 26); g.addColorStop(0, 'rgba(255,60,90,.24)'); g.addColorStop(1, 'rgba(255,60,90,0)'); x.fillStyle = g; x.fillRect(-30, 0, 90, 90); }
    const w = ew, h = f === 2 ? eh * .8 : eh, drop = f === 2 ? eh * .22 : (o.lid ?? 0) * eh;
    if (f === 1 || f === 3) { x.strokeStyle = ink; x.lineWidth = 7.5; if (f === 1) { path(-w * .95, h * .3, -w * .4, h * .72, w * .5, h * .7, w * 1.1, h * .12); x.stroke(); if (L) { x.lineWidth = 5; path(w * .9, h * .3, w, h * .4, w * 1.15, h * .45, w * 1.35, h * .4); x.stroke(); } } else { x.beginPath(); x.moveTo(w, -h * .62); x.lineTo(-w * .75, h * .12); x.lineTo(w, h * .72); x.stroke(); } }
    else {
      x.save(); x.rotate(-tilt); const eye = () => { path(-w, h * .32, -w * .72, -h * .8 + drop, w * .25, -h * 1.12 + drop, w, -h * .22 + drop * .5, w * .98, h * .55, w * .2, h * .98, -w * .35, h * .82, -w * .7, h * .72, -w * .9, h * .55, -w, h * .32); };
      eye(); x.fillStyle = '#fffdf8'; x.fill(); x.save(); x.clip();
      if (f === 4) { x.strokeStyle = ink; x.lineWidth = 4.5; x.beginPath(); for (let a = 0; a < 15; a += .3) { const r = a * 1.25; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }
      else {
        const ix = -w * .14, iy = h * .02, r = eh * (o.big ?? .74) * (f === 2 ? .82 : 1), g = x.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(.1, dark); g.addColorStop(.62, iris); g.addColorStop(1, iris);
        x.fillStyle = ink; x.beginPath(); x.ellipse(ix, iy, r * .9, r * 1.12, 0, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.ellipse(ix, iy + 1, r * .75, r * .97, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,.38)'; x.beginPath(); x.ellipse(ix + 1, iy + r * .62, r * .48, r * .26, 0, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.ellipse(ix, iy, r * .34, r * .46, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(70,55,110,.34)'; x.beginPath(); x.rect(-w * 1.2, -h * 1.4, w * 2.6, h * .86 + drop); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ix + s * r * .38, iy - r * .42, r * .27, r * .33, 0, 0, 7); x.fill(); x.beginPath(); x.arc(ix - s * r * .34, iy + r * .42, r * .12, 0, 7); x.fill();
      }
      x.restore(); const t = L ? 11 : 9;           // the upper lid: a brush stroke that thickens outwards and flicks past the corner
      path(-w * 1.06, h * .40, -w * .76, -h * .84 + drop, w * .22, -h * 1.16 + drop, w * .92, -h * .24 + drop * .5, w * 1.0, -h * .2, w * 1.06, -h * .2, w * 1.1, -h * .1, w * (L ? 1.28 : 1.14), -h * .3, w * (L ? 1.42 : 1.2), -h * .62, w * (L ? 1.52 : 1.2), -h * .86, w * 1.15, -h * .62 + drop * .5, w * .9, -h * 1.05 - t * .5 + drop, w * .1, -h * .98 - t + drop, -w * .62, -h * .86 - t * .5 + drop, -w * .98, -h * .28, -w * 1.06, h * .40); x.fillStyle = ink; x.fill();
      if (L) { path(w * .62, -h * .98 + drop, w * .8, -h * 1.15, w * 1.0, -h * 1.32, w * 1.22, -h * 1.36, w * 1.08, -h * 1.12, w * .98, -h * .95, w * .92, -h * .74); x.fill(); }
      x.strokeStyle = ink; x.lineWidth = 3; path(w * .92, h * .34, w * .62, h * .78, w * .1, h * .98, -w * .35, h * .84); x.stroke();
      if (f !== 2) { x.lineWidth = 2.6; x.globalAlpha = .55; path(-w * .55, -h * .98 - t * .75 + drop * .6, 0, -h * 1.32 - t * .6 + drop * .6, w * .55, -h * 1.22 - t * .5 + drop * .6, w * .95, -h * .82 - t * .4 + drop * .6); x.stroke(); x.globalAlpha = 1; } x.restore();
    }
    const m = (o.mean ?? .3) + (f === 2 ? .26 : f === 3 ? -.75 : f === 4 ? -.6 : 0), by = -eh * 1.62 - 3 - (f === 3 || f === 4 ? 5 : 0) + (f === 2 ? 9 : 0) + (o.by ?? 0), bw = o.browW ?? 11;       // brows: thick near the nose, a point at the end
    x.fillStyle = brow; x.strokeStyle = ink; x.save(); x.translate(0, by); x.rotate(-m); path(-w * 1.12, bw * .62, -w * 1.14, bw * .1, -w * 1.08, -bw * .25, -w * .92, -bw * .38, -w * .2, -bw * .72, w * .6, -bw * .78, w * 1.42, bw * .28, w * .7, -bw * .02, 0, bw * .1, -w * 1.12, bw * .62); x.fill(); x.lineWidth = 2; x.stroke(); x.restore();
    x.restore();
  }
  for (let f = 0; f < 5; f++) { x.save(); x.translate(f * S + S / 2, 0); const my = o.my ?? 199, mw = o.mw ?? 19;       // nose and mouth
    if (o.nose !== 0) { x.fillStyle = 'rgba(80,22,30,.55)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 7.5, 164, 4.2, 2, s * .35, 0, 7); x.fill(); } } x.strokeStyle = ink;
    if (!o.noMouth) {
      if (f === 2) { const mouth = () => path(-mw * 1.2, my - 12, -mw * .5, my - 18, mw * .5, my - 18, mw * 1.2, my - 12, mw * 1.25, my + 8, mw * .7, my + 16, 0, my + 16, -mw * .7, my + 16, -mw * 1.25, my + 8, -mw * 1.2, my - 12); mouth(); x.fillStyle = '#5b1220'; x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(-40, my - 22, 80, 14); x.fillStyle = '#e0566a'; x.beginPath(); x.ellipse(0, my + 16, 15, 9, 0, 0, 7); x.fill(); x.restore(); mouth(); x.lineWidth = 4; x.stroke(); }
      else if (f === 3) { x.fillStyle = '#5b1220'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, my - 1, mw * .75, 10, 0, 0, 7); x.fill(); x.stroke(); }
      else if (f === 4) { x.lineWidth = 4.5; x.beginPath(); for (let i = -3; i <= 3; i++) x.lineTo(i * 7, my + (i % 2 ? 4 : -4)); x.stroke(); }
      else { const q = o.smile ?? 0; if (o.lips !== undefined) { x.fillStyle = css(o.lips); x.globalAlpha = .75; path(-mw * .8, my, -mw * .3, my - 7, mw * .3, my - 7, mw * .8, my, mw * .4, my + 11, -mw * .4, my + 11, -mw * .8, my); x.fill(); x.globalAlpha = 1; } x.lineWidth = 4.2; path(-mw, my + (q > 0 ? -2 : 3), -mw * .4, my + q * 7, mw * .4, my + q * 7, mw * 1.05, my - 1 - q * 5); x.stroke(); x.fillStyle = 'rgba(80,22,30,.3)'; x.beginPath(); x.ellipse(0, my + 13, 7, 1.8, 0, 0, 7); x.fill(); } }
    o.draw?.(x, f); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; return t;
}
