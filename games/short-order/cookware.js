// The cookware of the burger, pizza and rasam menus. cookware() adds the parts that never move to a station; makeCooker() makes the parts that do.
import * as THREE from 'three';
import * as R from './rules.js';
import * as FX from './fx.js';
import { Model } from './food.js';
import { SOUP, garnish } from './dishes.js';
const TOP = FX.TOP, few = FX.often, rr = FX.rr;
const glow = (geo, color, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, ...o })); m.position.set(x, y, z); return m; };

export function cookware(M, kind) {
  if (kind === R.GRILL) { M.box(0.92, 0.1, 0.84, '#23292c', 0, TOP + 0.03, 0).box(0.82, 0.02, 0.72, '#6b1f12', 0, TOP + 0.085, 0); for (let i = 0; i < 8; i++) M.box(0.035, 0.03, 0.74, '#59646a', -0.36 + i * 0.103, TOP + 0.115, 0); M.box(0.92, 0.2, 0.06, '#39444a', 0, TOP + 0.13, -0.43); for (const x of [-0.28, 0, 0.28]) M.cyl(0.05, 0.05, 0.04, '#e8562f', x, 0.62, 0.5, Math.PI / 2); }
  if (kind === R.FRYER) { M.box(0.9, 0.2, 0.84, '#aebbc0', 0, TOP + 0.1, 0).box(0.72, 0.02, 0.62, '#7a5310', 0, TOP + 0.2, 0.03).box(0.9, 0.22, 0.08, '#8d9ba1', 0, TOP + 0.3, -0.4).cyl(0.05, 0.05, 0.04, '#ffc94a', 0.28, TOP + 0.32, -0.35, Math.PI / 2); }
  if (kind === R.OVEN) {
    M.box(0.98, 0.1, 0.96, '#6d6a66', 0, TOP + 0.03, 0); M.box(0.98, 0.5, 0.1, '#b85a40', 0, TOP + 0.32, -0.42); for (const x of [-0.42, 0.42]) M.box(0.14, 0.44, 0.7, '#b85a40', x, TOP + 0.29, -0.12);
    M.box(0.98, 0.12, 0.7, '#c96a4c', 0, TOP + 0.56, -0.12).box(0.8, 0.1, 0.56, '#d67f60', 0, TOP + 0.65, -0.12).cyl(0.13, 0.15, 0.3, '#8a3f2c', 0.22, TOP + 0.82, -0.24).cyl(0.09, 0.09, 0.02, '#1c1614', 0.22, TOP + 0.975, -0.24).box(0.98, 0.07, 0.05, '#f0d9b8', 0, TOP + 0.54, 0.24);
    for (let i = 0; i < 4; i++) M.box(0.2, 0.03, 0.01, '#8a3f2c', -0.33 + i * 0.22, TOP + 0.58, 0.235);
  }
  if (kind === R.POT) M.box(0.9, 0.06, 0.8, '#23292c', 0, TOP + 0.03, 0).cyl(0.3, 0.3, 0.03, '#14181a', 0, TOP + 0.07, 0).cyl(0.05, 0.05, 0.04, '#e8562f', -0.25, 0.62, 0.5, Math.PI / 2).cyl(0.05, 0.05, 0.04, '#e8562f', 0.25, 0.62, 0.5, Math.PI / 2);
  if (kind === R.ROLLER) M.box(0.88, 0.05, 0.74, '#e4c08c', 0, TOP + 0.025, 0).box(0.7, 0.006, 0.56, '#fbf3e2', 0, TOP + 0.053, 0.02);
  if (kind === R.MORTAR) { M.box(0.7, 0.04, 0.62, '#8a5a36', 0, TOP + 0.02, 0).cyl(0.2, 0.26, 0.08, '#5d646a', 0, TOP + 0.08, 0); M.add(new THREE.CylinderGeometry(0.33, 0.21, 0.26, 20, 1, true), '#747d84', 0, TOP + 0.24, 0).add(new THREE.CylinderGeometry(0.28, 0.17, 0.24, 20, 1, true).scale(-1, 1, 1), '#4c545a', 0, TOP + 0.25, 0).cyl(0.17, 0.17, 0.02, '#4c545a', 0, TOP + 0.14, 0).add(new THREE.TorusGeometry(0.305, 0.03, 8, 24), '#8e989f', 0, TOP + 0.37, 0, Math.PI / 2); }
  if (kind === R.TAP) M.box(0.8, 0.03, 0.72, '#9fb3b8', 0, TOP + 0.01, 0).box(0.68, 0.03, 0.6, '#6d868f', 0, TOP + 0.02, 0).cyl(0.06, 0.07, 0.44, '#d8e0e2', 0, TOP + 0.24, -0.3).cyl(0.05, 0.05, 0.34, '#d8e0e2', 0, TOP + 0.45, -0.15, Math.PI / 2).cyl(0.045, 0.045, 0.12, '#d8e0e2', 0, TOP + 0.4, 0.01).cyl(0.03, 0.03, 0.18, '#2f8fd0', 0, TOP + 0.53, -0.3, 0, 0, Math.PI / 2)
    .cyl(0.15, 0.17, 0.2, '#c3cfd4', 0, TOP + 0.13, 0.08).cyl(0.135, 0.135, 0.02, '#53b7dd', 0, TOP + 0.235, 0.08);
  const tray = c => M.box(0.8, 0.05, 0.7, c, 0, TOP + 0.025, 0);
  const jar = (x, z, r, h, c, lid) => M.cyl(r, r * 0.9, h, c, x, TOP + 0.05 + h / 2, z).cyl(r * 0.82, r * 0.82, 0.02, lid, x, TOP + 0.05 + h, z);
  if (kind === R.MASALABOX) {                 // a masala dabba: a round steel box with seven small bowls
    M.cyl(0.42, 0.4, 0.14, '#c3cfd4', 0, TOP + 0.07, 0).cyl(0.38, 0.38, 0.02, '#8b999f', 0, TOP + 0.14, 0); const C = ['#d02a1e', '#e8a01f', '#7a5a2c', '#2c211a', '#e2b04a', '#b8591d'];
    for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3, r = i < 6 ? 0.25 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r; M.cyl(0.115, 0.1, 0.08, '#dfe6ea', x, TOP + 0.17, z).cyl(0.098, 0.098, 0.02, C[i % 6], x, TOP + 0.21, z).ball(0.07, C[i % 6], x, TOP + 0.21, z, 0, 0, 0, 1, 0.4, 1); }
  }
  if (kind === R.PEPPERBOX) { tray('#f2ede2'); jar(0, 0.02, 0.26, 0.26, '#efe7d6', '#2a201b'); for (let k = 0; k < 20; k++) M.ball(0.032, k % 3 ? '#2a201b' : '#5a4a40', Math.sin(k * 2.4) * 0.2 * Math.sqrt(k / 20), TOP + 0.33, 0.02 + Math.cos(k * 2.4) * 0.2 * Math.sqrt(k / 20)); M.box(0.3, 0.12, 0.01, '#2a201b', 0, TOP + 0.18, 0.275); }
  if (kind === R.GHEEBOX) { tray('#f2ede2'); jar(0, 0, 0.28, 0.34, '#ffc928', '#ffe27a'); M.cyl(0.295, 0.295, 0.05, '#c3cfd4', 0, TOP + 0.4, 0).cyl(0.24, 0.24, 0.02, '#ffe27a', 0, TOP + 0.425, 0).box(0.05, 0.4, 0.04, '#dfe6ea', 0.14, TOP + 0.55, 0, 0, 0, -0.35); }
  if (kind === R.RICEBOX) { M.cyl(0.36, 0.4, 0.34, '#d9c08e', 0, TOP + 0.17, 0).add(new THREE.TorusGeometry(0.34, 0.06, 8, 20), '#c7ab75', 0, TOP + 0.34, 0, Math.PI / 2).ball(0.32, '#fffaf0', 0, TOP + 0.33, 0, 0, 0, 0, 1, 0.36, 1).box(0.3, 0.14, 0.02, '#a5382b', 0, TOP + 0.18, 0.39); for (let k = 0; k < 24; k++) { const r = 0.27 * Math.sqrt(k / 24), a = k * 2.4; M.ball(0.018, '#ffffff', Math.sin(a) * r, TOP + 0.45 - r * r * 1.3, Math.cos(a) * r, 0, k, 0, 2, 0.8, 0.8); } }
}

// Moving parts. set(b, dt, now, at, sound, view, busy) is called every frame; at = { x, z } in the room.
export function makeCooker(kind) {
  const g = new THREE.Group(), mem = { warn: 0, hiss: 0, fire: 0, open: 1, a: 0, soup: 0 };
  const alarm = (b, dt, c, sound) => {        // the same signs on every cooker: steam when it's done, smoke and beeps when it's about to burn, black smoke when it has
    const hot = R.COOKERS[kind].burn && R.cooked(b), warn = hot && b.prog > 0.55; mem.fire = Math.max(0, mem.fire - dt);
    if (hot && few(warn ? 13 : kind === R.POT ? 1.5 : 4, dt)) FX.steam(c.x + rr(-0.2, 0.2), TOP + 0.45, c.z, b.prog < 0.35 ? '#ffffff' : b.prog < 0.65 ? '#a9a39d' : '#4d4744', 0.4 + b.prog * 0.2, 0.28 + b.prog * 0.2);
    if (warn && (mem.warn -= dt) <= 0) { mem.warn = 0.8 - b.prog * 0.5; sound('beep'); }
    if (b.item === R.BURNT) { if (few(12, dt)) FX.steam(c.x + rr(-0.25, 0.25), TOP + 0.42, c.z, '#2a2626', 0.6, 0.42); if (mem.fire > 0 && few(45, dt)) FX.flame(c.x, c.z); }
  };
  const sizzle = (dt, sound) => { if ((mem.hiss -= dt) <= 0) { mem.hiss = 0.38; sound('hiss'); } };
  if (kind === R.GRILL) {
    const bed = glow(new THREE.BoxGeometry(0.8, 0.02, 0.7), '#7a2412', 0, TOP + 0.09, 0); g.add(bed);
    return { g, mem, slot: [0, TOP + 0.125, 0.02], size: 1.3, set(b, dt, now, c, sound) {
      const on = R.cookOf(kind, b.item), k = 0.5 + 0.5 * Math.sin(now / 160); bed.material.color.setRGB(on ? 0.9 + k * 0.1 : 0.42, on ? 0.22 + k * 0.14 : 0.1, 0.05);
      if (on) { sizzle(dt, sound); if (few(16, dt)) FX.emit({ x: c.x + rr(-0.34, 0.34), y: TOP + 0.12, z: c.z + rr(-0.28, 0.32), vy: rr(0.4, 0.9), life: 0.32, s0: 0.12, s1: 0.03, c: Math.random() < 0.5 ? '#ff7a1c' : '#ffc22e', a: 0.8 }); if (few(9, dt)) FX.steam(c.x + rr(-0.2, 0.2), TOP + 0.3, c.z, '#ffffff', 0.4, 0.26); if (few(9, dt)) FX.burst(c.x + rr(-0.2, 0.2), TOP + 0.2, c.z + 0.1, ['#ffc94a', '#ff8a2c'], 1, FX.DROP, 0.9, 0.022); }
      alarm(b, dt, c, sound);
    } };
  }
  if (kind === R.FRYER) {
    const oil = glow(new THREE.BoxGeometry(0.7, 0.02, 0.6), '#d99a1e', 0, TOP + 0.21, 0.03, { transparent: true, opacity: 0.88 }), basket = new THREE.Group(), wire = new Model(); for (let i = 0; i < 6; i++) wire.box(0.015, 0.12, 0.44, '#e4ebee', -0.25 + i * 0.1, 0.06, 0); for (const z of [-0.22, 0.22]) wire.box(0.52, 0.12, 0.015, '#e4ebee', 0, 0.06, z); wire.box(0.05, 0.04, 0.36, '#2b2f33', 0, 0.13, 0.42); basket.add(wire.mesh()); g.add(oil, basket);
    return { g, mem, slot: [0, TOP + 0.26, 0.03], size: 1.2, set(b, dt, now, c, sound, view) {
      const on = !!R.cookOf(kind, b.item), up = on ? 0.09 : 0.26; mem.a += (up - mem.a) * Math.min(1, dt * 10); basket.position.set(on ? Math.sin(now / 60) * 0.008 : 0, TOP + mem.a, 0.03); view.slot.g.position.y = TOP + mem.a + 0.02 + (on ? Math.sin(now / 90) * 0.012 : 0);
      if (on) { sizzle(dt, sound); if (few(26, dt)) FX.emit({ x: c.x + rr(-0.32, 0.32), y: TOP + 0.24, z: c.z + rr(-0.22, 0.3), vy: rr(0.1, 0.35), life: rr(0.25, 0.5), s0: 0.03, s1: rr(0.05, 0.09), c: '#ffe08a', k: FX.BUBBLE }); if (few(8, dt)) FX.burst(c.x + rr(-0.3, 0.3), TOP + 0.26, c.z + 0.1, ['#ffd768', '#ffb02e'], 1, FX.DROP, 0.8, 0.024); if (few(7, dt)) FX.steam(c.x, TOP + 0.4, c.z, '#ffffff', 0.4, 0.28); }
      alarm(b, dt, c, sound);
    } };
  }
  if (kind === R.OVEN) {
    const hole = glow(new THREE.PlaneGeometry(0.7, 0.42), '#2a120c', 0, TOP + 0.28, -0.3), fire = [-0.24, 0, 0.24].map(x => glow(new THREE.ConeGeometry(0.1, 0.26, 8), '#ff8a2c', x, TOP + 0.2, -0.26)); g.add(hole, ...fire);
    return { g, mem, slot: [0, TOP + 0.09, 0], size: 1.15, set(b, dt, now, c, sound, view) {
      const on = !!R.cookOf(kind, b.item), z = on ? -0.02 : 0.2; mem.a += (z - mem.a) * Math.min(1, dt * 7); view.slot.g.position.z = mem.a; hole.material.color.set(on ? '#b8401a' : '#3a170d');
      fire.forEach((f, i) => { const k = (on ? 1 : 0.35) * (0.85 + 0.25 * Math.sin(now / 70 + i * 2.1)); f.scale.set(1, k, 1); f.position.y = TOP + 0.08 + 0.13 * k; f.material.color.set(Math.sin(now / 90 + i) > 0 ? '#ffb02e' : '#ff7a1c'); });
      if (on) { sizzle(dt, sound); if (few(9, dt)) FX.steam(c.x + 0.22, TOP + 1.02, c.z - 0.24, '#d8d2cb', 0.55, 0.3); if (few(7, dt)) FX.emit({ x: c.x + rr(-0.3, 0.3), y: TOP + 0.2, z: c.z + 0.26, vy: rr(0.5, 1), vz: 0.3, life: 0.5, s0: 0.03, s1: 0.015, c: '#ffb02e', k: FX.DROP }); }
      alarm(b, dt, c, sound);
    } };
  }
  if (kind === R.POT) {
    const pot = new Model(); pot.add(new THREE.CylinderGeometry(0.34, 0.31, 0.34, 24, 1, true), '#c3cfd4', 0, 0.17, 0).add(new THREE.CylinderGeometry(0.31, 0.29, 0.33, 24, 1, true).scale(-1, 1, 1), '#87959b', 0, 0.175, 0).cyl(0.3, 0.3, 0.03, '#87959b', 0, 0.02, 0).add(new THREE.TorusGeometry(0.335, 0.022, 8, 28), '#e4ebee', 0, 0.34, 0, Math.PI / 2); for (const x of [-0.4, 0.4]) pot.box(0.1, 0.04, 0.16, '#8b999f', x, 0.25, 0);
    const P = pot.mesh(); P.position.y = TOP + 0.08; const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), new THREE.MeshLambertMaterial({ color: '#53b7dd' })), powder = new Model().add(new THREE.ConeGeometry(0.17, 0.12, 16), '#c96a22', 0, 0, 0).mesh(), ring = [0, 1, 2, 3, 4].map(i => glow(new THREE.ConeGeometry(0.05, 0.12, 6), '#4fa8ff', Math.sin(i * 1.257) * 0.27, TOP + 0.1, Math.cos(i * 1.257) * 0.27)); let bits = null, was = -1; g.add(P, top, powder, ...ring);
    const cold = new THREE.Color('#53b7dd'), mixed = new THREE.Color('#c98a4a'), to = new THREE.Color();
    return { g, mem, set(b, dt, now, c, sound) {
      const on = !!R.cookOf(kind, b.item), wet = b.item & (R.WATER | R.RASAM), done = b.item & R.RASAM, black = b.item === R.BURNT, f = black ? 0 : b.item & R.FLAVOUR, lvl = black ? 0.07 : done ? (b.n > 1 ? 0.27 : 0.17) : wet ? 0.27 : 0.05;
      mem.soup += (lvl - mem.soup) * Math.min(1, dt * 6); top.visible = !!(wet || black); top.position.y = TOP + 0.08 + mem.soup; to.set(black ? '#1c1614' : done ? SOUP(f) : '#53b7dd'); if (on) to.copy(cold).lerp(mixed, Math.min(1, b.prog * 3)).lerp(new THREE.Color(SOUP(f)), b.prog); top.material.color.lerp(to, Math.min(1, dt * 5));
      powder.visible = !wet && !!(b.item & R.GROUND); powder.position.y = TOP + 0.16; const key = b.item && !black ? f : -1; if (key !== was) { was = key; if (bits) g.remove(bits); bits = null; if (key > 0) { const M = new Model(); garnish(M, f, 0, 0, 0, 0.26); bits = M.mesh(); g.add(bits); } } if (bits) { bits.position.y = TOP + 0.09 + (wet ? mem.soup : 0.09); bits.rotation.y = on ? now / 900 : bits.rotation.y; }
      ring.forEach((r, i) => { r.visible = on || !!done; r.scale.y = (on ? 1 : 0.5) * (0.8 + 0.3 * Math.sin(now / 60 + i * 1.8)); }); P.position.x = on ? Math.sin(now / 30) * 0.004 : 0;
      if (on || done) { if (few(on ? 18 : 5, dt)) FX.emit({ x: c.x + rr(-0.22, 0.22), y: TOP + 0.1 + mem.soup, z: c.z + rr(-0.2, 0.2), vy: 0.15, life: rr(0.25, 0.45), s0: 0.03, s1: rr(0.06, 0.1), c: SOUP(f), k: FX.BUBBLE }); if (few(on ? 6 : 2, dt)) FX.steam(c.x + rr(-0.2, 0.2), TOP + 0.6, c.z - 0.15, '#ffffff', 0.38, 0.24); if (on && (mem.hiss -= dt) <= 0) { mem.hiss = 0.3; sound('bubble'); } }
      alarm(b, dt, c, sound);
    } };
  }
  if (kind === R.RICECOOKER) {
    const body = new Model().cyl(0.36, 0.33, 0.32, '#f7f3ea', 0, 0.17, 0).cyl(0.365, 0.365, 0.05, '#c3cfd4', 0, 0.33, 0).cyl(0.3, 0.3, 0.02, '#8b999f', 0, 0.35, 0).box(0.2, 0.12, 0.03, '#e8562f', 0, 0.14, 0.34).mesh(), rice = new Model().ball(0.27, '#ffffff', 0, 0, 0, 0, 0, 0, 1, 0.42, 1); for (let k = 0; k < 20; k++) { const r = 0.24 * Math.sqrt(k / 20), a = k * 2.4; rice.ball(0.022, k % 2 ? '#efebdf' : '#ffffff', Math.sin(a) * r, 0.105 - r * r * 1.1, Math.cos(a) * r, 0, k, 0, 1.7, 0.8, 0.8); }
    const R0 = rice.mesh(), lid = new THREE.Group(); lid.add(new Model().ball(0.36, '#fffaf0', 0, 0, 0.34, 0, 0, 0, 1, 0.42, 1).cyl(0.05, 0.05, 0.05, '#39464c', 0, 0.16, 0.34).mesh()); lid.position.set(0, TOP + 0.36, -0.34); body.position.y = TOP; const lamp = glow(new THREE.SphereGeometry(0.03, 8, 6), '#555555', 0, TOP + 0.14, 0.365); g.add(body, R0, lid, lamp);
    return { g, mem, set(b, dt, now, c, sound) {
      const on = !!R.cookOf(kind, b.item), done = b.item === R.RICE; mem.open += ((on ? 0 : 1) - mem.open) * Math.min(1, dt * 9); lid.rotation.x = -mem.open * 1.35 - (on ? Math.max(0, Math.sin(now / 45)) * 0.05 : 0); lamp.material.color.set(on ? '#ff5a2c' : done ? '#4fe07a' : '#555555');
      R0.visible = !!b.item; const q = done ? 0.55 + 0.15 * b.n : 0.6; R0.scale.set(1, q, 1); R0.position.y = TOP + 0.3 + (done ? 0.03 * b.n : 0);
      if (on && few(9, dt)) FX.steam(c.x + rr(-0.3, 0.3), TOP + 0.45, c.z + 0.2, '#ffffff', 0.5, 0.26); if (on && (mem.hiss -= dt) <= 0) { mem.hiss = 0.5; sound('lid'); } if (done && few(3, dt)) FX.steam(c.x, TOP + 0.5, c.z, '#ffffff', 0.4, 0.3);
    } };
  }
  if (kind === R.MORTAR) {
    const pestle = new THREE.Group(); pestle.add(new Model().cyl(0.045, 0.06, 0.46, '#9aa5ab', 0, 0.27, 0).ball(0.075, '#b4bfc5', 0, 0.05, 0).ball(0.055, '#9aa5ab', 0, 0.5, 0).mesh()); const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.08, 18), new THREE.MeshLambertMaterial({ color: '#c98b3e' })); fill.position.y = TOP + 0.2; g.add(pestle, fill);
    const seeds = new Model(); for (let k = 0; k < 14; k++) { const r = 0.19 * Math.sqrt((k + 0.5) / 14), a = k * 2.4; if (k % 4 === 1) seeds.add(new THREE.CapsuleGeometry(0.024, 0.1, 3, 8), '#d02a1e', Math.sin(a) * r, 0.02, Math.cos(a) * r, Math.PI / 2, 0, k); else seeds.ball(0.024, ['#2c211a', '#e2b04a', '#7a5a2c'][k % 3], Math.sin(a) * r, 0.01, Math.cos(a) * r); } const whole = seeds.mesh(); whole.position.y = TOP + 0.24; g.add(whole);
    return { g, mem, hide: true, set(b, dt, now, c, sound, view, busy) {
      const has = b.item === R.MASALA, fine = b.item === R.GROUND, k = has ? b.prog : 1; fill.visible = has || fine; fill.material.color.set('#c98b3e').lerp(new THREE.Color('#c2571a'), k); whole.visible = has && b.prog < 0.75; whole.scale.setScalar(1 - b.prog * 0.45);
      if (busy) { const was = mem.a % 1; mem.a += dt * 3.2; const t = mem.a % 1, lift = t < 0.6 ? Math.sin(t / 0.6 * Math.PI / 2) : Math.max(0, 1 - (t - 0.6) / 0.14), w = Math.floor(mem.a) * 1.9; pestle.position.set(Math.sin(w) * 0.07, TOP + 0.17 + lift * 0.24, Math.cos(w) * 0.07); pestle.rotation.set(0.12, 0, -0.16);
        if (was < 0.74 && t >= 0.74) { view.hit = 1; FX.burst(c.x, TOP + 0.34, c.z, ['#d02a1e', '#e2b04a', '#c96a22'], 7, FX.BIT, 1.3, 0.04); FX.steam(c.x, TOP + 0.36, c.z, '#d98a45', 0.5, 0.2); sound('pound'); } }
      else { pestle.position.set(0.1, TOP + 0.17, 0); pestle.rotation.set(0, 0, -0.5); }
    } };
  }
  if (kind === R.ROLLER) {
    const pin = new THREE.Group(); pin.add(new Model().cyl(0.065, 0.065, 0.5, '#c98b4e', 0, 0, 0, 0, 0, Math.PI / 2).cyl(0.028, 0.028, 0.74, '#8a5a36', 0, 0, 0, 0, 0, Math.PI / 2).mesh()); g.add(pin);
    return { g, mem, slot: [0, TOP + 0.055, 0.03], set(b, dt, now, c, sound, view, busy) {
      if (busy) { const was = Math.sin(mem.a); mem.a += dt * 9; const k = Math.sin(mem.a); pin.position.set(0, TOP + 0.13 + (1 - b.prog) * 0.1, 0.03 + k * 0.2); pin.rotation.x = k * 3; if (Math.sign(was) !== Math.sign(k)) { sound('roll'); FX.steam(c.x + rr(-0.3, 0.3), TOP + 0.12, c.z + k * 0.2, '#ffffff', 0.5, 0.16, { vy: 0.2, life: 0.45 }); } }
      else { pin.position.set(0, TOP + 0.12, -0.29); pin.rotation.x = 0; }
    } };
  }
  return null;
}
