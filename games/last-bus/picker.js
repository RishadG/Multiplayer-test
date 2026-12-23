// The lobby's fighter select: a moving model of your choice, its strengths and what it learns.
import * as THREE from 'three';
import { FIGHTERS, MOVES, STAGES, MODES, A } from './rules.js';
import { makePerson } from './fighters.js';

export const lights = s => { s.add(new THREE.HemisphereLight(0xc6d0ff, 0x5a4470, 1.75)); const d = new THREE.DirectionalLight(0xfff0d8, 2.3); d.position.set(3, 6, 8); s.add(d); };
export const FACES = [];      // small portraits, also used beside the health bars
export function makePicker(el) {
  let pick = 0, live = true; try { pick = Math.min(3, Math.max(0, +localStorage.getItem('lb-pick') || 0)); } catch {}
  el.innerHTML = '<div id="sel"><canvas id="stage" width="300" height="380"></canvas><div class="info"><div id="who" role="radiogroup" aria-label="Choose your fighter"></div><h2></h2><p></p><dl></dl><div class="spx"></div></div></div><div id="opt"><div id="dif" role="radiogroup" aria-label="Difficulty"></div><div id="stg" role="radiogroup" aria-label="Stage to start at">Stage</div></div>';
  const $ = s => el.querySelector(s), cv = $('#stage'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 300 / 380, .1, 50); r.setSize(300, 380, false); lights(s);
  const people = FIGHTERS.map((_, i) => makePerson('p' + i)); for (const p of people) { s.add(p.g); p.g.visible = false; }
  cam.position.set(1.1, 1.55, 3); cam.lookAt(.05, 1.42, 0); const small = document.createElement('canvas'); small.width = small.height = 96;
  people.forEach((p, i) => { p.g.visible = true; for (let k = 0; k < 20; k++) p.update(.05, { idle: true }); const y = p.size * 1.67; cam.position.set(1.35, y + .04, 1.65); cam.lookAt(0, y, 0); r.render(s, cam); const x = small.getContext('2d'); x.clearRect(0, 0, 96, 96); x.drawImage(cv, 0, 40, 300, 300, 0, 0, 96, 96); FACES[i] = small.toDataURL(); p.g.visible = false; });
  FIGHTERS.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.innerHTML = `<img alt="" src="${FACES[i]}">`; b.onclick = () => { pick = i; try { localStorage.setItem('lb-pick', i); } catch {} show(); }; $('#who').append(b); });
  const bar = (n, v, hi) => `<dt>${n}</dt><dd><i style="width:${Math.round(v / hi * 100)}%"></i></dd>`;
  function show() { const f = FIGHTERS[pick]; [...$('#who').children].forEach((b, i) => b.setAttribute('aria-checked', i === pick)); people.forEach((p, i) => { p.g.visible = i === pick; }); $('h2').innerHTML = `${f.name} <small>${f.style}</small>`; $('p').textContent = f.about; $('dl').innerHTML = bar('Health', f.hp, 130) + bar('Power', f.atk, 12) + bar('Speed', f.spd, 4.6); $('.spx').innerHTML = `Special: <b>${f.special}</b>`; t = 0; }
  let diff = 1; try { const n = localStorage.getItem('lb-diff'); if (n !== null && MODES[+n]) diff = +n; } catch {}
  MODES.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.title = g.about; b.setAttribute('aria-label', `${g.name}: ${g.about}`); b.setAttribute('aria-checked', i === diff); b.textContent = g.name; b.onclick = () => { diff = i; try { localStorage.setItem('lb-diff', i); } catch {} [...$('#dif').children].forEach((o, j) => o.setAttribute('aria-checked', j === i)); }; $('#dif').append(b); });
  let stage = 0; STAGES.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `Stage ${i + 1}: ${g.name}`); b.setAttribute('aria-checked', i === 0); b.textContent = i + 1; b.onclick = () => { stage = i; [...$('#stg').children].forEach((o, j) => o.setAttribute('aria-checked', j === i)); }; $('#stg').append(b); });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function show2(u) {        // the fighter shows off: three hits into the big finish, then the other heavies
    if (u < 0) return null; const h = FIGHTERS[pick].heavy, list = ['J1', 'J2', 'J3', h[3], 0, h[0], 0, h[1], 0, h[2], 0, 0], len = k => k ? k.startsWith('J') && k.length === 2 ? .27 : MOVES[k].dur : .9; let n = u % list.reduce((a, k) => a + len(k), 0);
    for (const k of list) { if (n < len(k)) return k ? [k, n] : null; n -= len(k); } return null;
  }
  let t = 0, prev = performance.now(); cam.position.set(1.75, 1.5, 6.5); cam.lookAt(.08, 1.05, 0); show();
  (function loop(now) { if (!live) return; const dt = Math.min(.05, Math.max(0, (now || prev) - prev) / 1000); prev = now || prev; t += dt; const demo = calm ? null : show2(t - 1.4); people[pick].update(dt, demo ? { act: A[demo[0]], at: demo[1], way: 1 } : { cheer: t < .9, way: 1 }); r.render(s, cam); requestAnimationFrame(loop); })();
  return { get value() { return pick; }, get stage() { return stage; }, get diff() { return diff; }, stop() { live = false; for (const p of people) p.dispose(); r.dispose(); r.forceContextLoss?.(); } };
}
