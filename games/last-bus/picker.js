// The lobby's fighter select: a moving model of your choice, its strengths and what it learns.
import * as THREE from 'three';
import { FIGHTERS } from './rules.js';
import { makePerson } from './fighters.js';

export const lights = s => { s.add(new THREE.HemisphereLight(0xc6d0ff, 0x5a4470, 1.75)); const d = new THREE.DirectionalLight(0xfff0d8, 2.3); d.position.set(3, 6, 8); s.add(d); };
export const FACES = [];      // small portraits, also used beside the health bars
export function makePicker(el) {
  let pick = 0, live = true; try { pick = Math.min(3, Math.max(0, +localStorage.getItem('lb-pick') || 0)); } catch {}
  el.innerHTML = '<div id="sel"><canvas id="stage" width="300" height="380"></canvas><div class="info"><div id="who" role="radiogroup" aria-label="Choose your fighter"></div><h2></h2><p></p><dl></dl><div class="spx"></div></div></div>';
  const $ = s => el.querySelector(s), cv = $('#stage'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 300 / 380, .1, 50); r.setSize(300, 380, false); lights(s);
  const people = FIGHTERS.map((_, i) => makePerson('p' + i)); for (const p of people) { s.add(p.g); p.g.visible = false; }
  cam.position.set(1.1, 1.55, 3); cam.lookAt(.05, 1.42, 0); const small = document.createElement('canvas'); small.width = small.height = 96;
  people.forEach((p, i) => { p.g.visible = true; for (let k = 0; k < 20; k++) p.update(.05, { idle: true }); const y = p.size * 1.32; cam.position.set(1.5, y + .1, 2.9); cam.lookAt(.02, y, 0); r.render(s, cam); const x = small.getContext('2d'); x.clearRect(0, 0, 96, 96); x.drawImage(cv, 0, 40, 300, 300, 0, 0, 96, 96); FACES[i] = small.toDataURL(); p.g.visible = false; });
  FIGHTERS.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.innerHTML = `<img alt="" src="${FACES[i]}">`; b.onclick = () => { pick = i; try { localStorage.setItem('lb-pick', i); } catch {} show(); }; $('#who').append(b); });
  const bar = (n, v, hi) => `<dt>${n}</dt><dd><i style="width:${Math.round(v / hi * 100)}%"></i></dd>`;
  function show() { const f = FIGHTERS[pick]; [...$('#who').children].forEach((b, i) => b.setAttribute('aria-checked', i === pick)); people.forEach((p, i) => { p.g.visible = i === pick; }); $('h2').innerHTML = `${f.name} <small>${f.style}</small>`; $('p').textContent = f.about; $('dl').innerHTML = bar('Health', f.hp, 130) + bar('Power', f.atk, 12) + bar('Speed', f.spd, 4.6); $('.spx').innerHTML = `Special: <b>${f.special}</b>`; t = 0; }
  let t = 0, prev = performance.now(); cam.position.set(1.3, 1.5, 5.4); cam.lookAt(.03, .98, 0); show();
  (function loop(now) { if (!live) return; const dt = Math.min(.05, Math.max(0, (now || prev) - prev) / 1000); prev = now || prev; t += dt; people[pick].update(dt, { cheer: t < .9, way: 1 }); r.render(s, cam); requestAnimationFrame(loop); })();
  return { get value() { return pick; }, stop() { live = false; for (const p of people) p.dispose(); r.dispose(); r.forceContextLoss?.(); } };
}
