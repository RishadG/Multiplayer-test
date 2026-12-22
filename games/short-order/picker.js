// The lobby's character picker: a turning model of your choice next to the twelve faces.
import * as THREE from 'three';
import { ANIMALS, makeAnimal } from './animals.js';

const KEY = 'so-pet', APRON = '#5fd0b5';                       // the real apron colour comes with your place in the room
export function makePicker(el) {
  let value = parseInt((() => { try { return localStorage.getItem(KEY); } catch {} })());
  if (!ANIMALS[value]) value = Math.floor(Math.random() * ANIMALS.length);          // so friends who don't choose still look different
  el.innerHTML = '<div id="pet"><figure><canvas></canvas><figcaption aria-live="polite"></figcaption></figure><div><div id="who">Choose your chef</div><div id="pets" role="radiogroup" aria-labelledby="who"></div></div></div>';
  const caption = el.querySelector('figcaption'), grid = el.querySelector('#pets'), models = [], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const buttons = ANIMALS.map((a, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', a.name); b.onclick = () => choose(i);
    b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]; if (d) { choose((i + d + ANIMALS.length) % ANIMALS.length); buttons[value].focus(); } };
    grid.append(b); return b;
  });

  let r = null, turn = 0.35, wait = 1.5, last = 0, hop = 0, face = 0, shown = null, raf = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 0.8, 0.1, 20), faceCam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  cam.position.set(0, 1.65, 4.0); cam.lookAt(0, 0.74, 0); faceCam.position.set(0, 1.4, 2.3); faceCam.lookAt(0, 1.12, 0);
  scene.add(new THREE.HemisphereLight('#fff6e6', '#8a7a68', 2)); const sun = new THREE.DirectionalLight('#ffe9c4', 2); sun.position.set(2, 4, 4); scene.add(sun);
  const model = i => models[i] ||= makeAnimal(i, APRON, true);
  try { r = new THREE.WebGLRenderer({ canvas: el.querySelector('canvas'), antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch {}       // no 3D, no picture; the names still work

  function choose(i) { value = i; hop = 1; turn = 0.35; wait = 1.5; try { localStorage.setItem(KEY, i); } catch {} mark(); }
  function mark() { caption.textContent = ANIMALS[value].name; buttons.forEach((b, i) => { b.setAttribute('aria-checked', i === value); b.tabIndex = i === value ? 0 : -1; }); }
  function show(m) { if (shown !== m) { if (shown) scene.remove(shown.g); scene.add(m.g); shown = m; } }
  function draw(now) {
    raf = requestAnimationFrame(draw); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (face < ANIMALS.length) {                               // one portrait per frame, so the lobby opens at once
      const i = face++, m = model(i); show(m); m.g.rotation.y = 0.28; m.g.position.y = 0; r.setPixelRatio(1); r.setSize(128, 128, false); r.render(scene, faceCam);
      const img = new Image(); img.alt = ''; img.src = r.domElement.toDataURL(); buttons[i].append(img);
      if (face === ANIMALS.length) { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(160, 200, false); }
      else return;
    }
    const m = model(value); show(m); hop = Math.max(0, hop - dt * 2.6); wait -= dt; if (!calm && wait < 0) turn += dt * 0.8;      // looks at you first, then shows its back and tail
    m.g.rotation.y = turn; m.g.position.y = calm ? 0 : Math.sin(hop * Math.PI) * 0.16; m.tail.rotation.y = calm ? 0 : Math.sin(now / (hop ? 45 : 130)) * 0.35; r.render(scene, cam);
  }
  mark(); if (r) raf = requestAnimationFrame(draw); else buttons.forEach((b, i) => { b.textContent = ANIMALS[i].name; b.style.fontSize = '11px'; });
  return {
    get value() { return value; },
    stop() { cancelAnimationFrame(raf); for (const m of models) m?.g.traverse(o => o.geometry?.dispose()); if (r) { r.dispose(); r.forceContextLoss(); r = null; } },
  };
}
