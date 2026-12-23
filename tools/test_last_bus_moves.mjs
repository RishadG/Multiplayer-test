// Checks every heavy combo and the dodge roll at real button timing, without a browser: node tools/test_last_bus_moves.mjs
import * as R from '../games/last-bus/rules.js';
const { A, ACT } = R, dt = 1 / 30; let bad = 0;
const check = (name, ok, info = '') => { console.log(ok ? 'PASS' : 'FAIL', name, info); if (!ok) bad++; };
function ring(look, foes = [[1, 0]], lvl = 1) {
  const s = R.newState(), p = { id: 'a', slot: 0, look, input: { x: 0, z: 0 } }; Object.assign(s, { phase: 1, fight: true, tickets: 3 }); R.newPlayer(p, { ...s, others: [] }); Object.assign(p, { lvl, x: 0, z: 2.5, inv: 0, sp: 0 }); s.props = [];
  const P = new Map([['a', p]]); s.crew = [p]; s.mobs = []; const mobs = foes.map(([dx, dz]) => { const m = R.spawn(s, 0, 'R', 0, 1); return Object.assign(m, { x: dx, z: 2.5 + dz, enter: false, cd: 99, hp: 9999, max: 9999, tgt: 'a', tgtT: 99, think: 99, ox: dx, oz: dz }); });
  const seen = new Set(), g = { s, p, mobs, seen, top: 0, tick(t) { for (let i = 0; i < Math.round(t / dt); i++) { R.move(p, p.input, dt, s); R.step(s, P, dt, () => {}); seen.add(ACT[p.act]); g.top = Math.max(g.top, mobs[0]?.y || 0); } }, press(b, x = 0, z = 0) { R.press(p, b, { x, z }, s, () => {}); seen.add(ACT[p.act]); } }; return g;
}
R.FIGHTERS.forEach((f, look) => f.heavy.forEach((k, n) => {
  for (const gap of [.1, .14, .2, .28, .36]) { const g = ring(look); for (let i = 0; i < n; i++) { g.press('a'); g.tick(gap); } const hp = g.mobs[0].hp; g.press('h'); g.tick(1.3); check(`${f.name}: ${n} punches then Heavy is ${R.MOVES[k].name} (${gap}s apart)`, g.seen.has(k) && g.mobs[0].hp < hp && f.heavy.filter(q => g.seen.has(q)).length === 1, `${Math.round(hp - g.mobs[0].hp)} damage`); }
}));
for (const [look, k] of [[0, 2], [2, 2], [3, 2]]) { const g = ring(look); g.press('a'); g.tick(.25); g.press('a'); g.tick(.25); g.press('h'); g.tick(.9); check(`${R.MOVES[R.FIGHTERS[look].heavy[k]].name} launches high`, g.top > 1, g.top.toFixed(2) + ' m'); }
for (const look of [0, 1, 2]) { const g = ring(look); g.press('a'); g.tick(.25); g.press('h'); let d = false; for (let i = 0; i < 30; i++) { g.tick(dt); d ||= g.mobs[0].act === A.DAZED; } check(`${R.MOVES[R.FIGHTERS[look].heavy[1]].name} dazes`, d); }
{ const g = ring(1); g.press('a'); g.tick(.3); g.press('a'); g.tick(.3); g.press('h'); g.tick(1.2); check('Suplex throws them behind you', g.mobs[0].x < g.p.x - .8, (g.mobs[0].x - g.p.x).toFixed(1)); }
{ const g = ring(3, [[1, 0], [-1, .2]]); g.press('h'); g.tick(.6); check('Meia Lua hits front and back', g.mobs.every(m => m.hp < 9999)); }
for (const [n, x, z] of [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1], ['no direction', 0, 0]]) { const g = ring(2, []); const a = [g.p.x, g.p.z]; g.press('j', x, z); g.tick(.13); g.press('j', x, z); const safe = g.p.inv > .3; g.tick(.6); check(`double-tap Jump rolls: ${n}`, g.seen.has('ROLL') && safe && g.p.y === 0 && g.p.act === 0, `${(g.p.x - a[0]).toFixed(1)}, ${(g.p.z - a[1]).toFixed(1)}`); }
{ const g = ring(0, []); g.press('j'); g.tick(.9); check('one tap still jumps', !g.seen.has('ROLL') && g.p.y === 0); }
{ const g = ring(0, []); g.press('j'); g.tick(.45); g.press('j'); g.tick(.4); check('a late second tap does not roll', !g.seen.has('ROLL')); }
{ const g = ring(0); g.press('a'); g.tick(.03); g.press('j'); g.tick(.06); g.press('j'); g.tick(.5); check('double tap mid-punch rolls out of it', g.seen.has('ROLL')); }
{ const g = ring(0); const m = g.mobs[0]; Object.assign(m, { x: 1, face: -1, act: A.E_JAB, at: .36, hitSet: new Map() }); g.press('r', 0, 1); g.tick(.3); check('nothing hits you mid-roll', g.p.hp === g.p.max); }
{ const a = ring(2), b = ring(2, [[1, 0]], 4); for (const g of [a, b]) { g.p.inv = 0; g.press('r', -1, 0); g.tick(.5); g.p.x = 0; g.p.z = 2.5; g.p.face = 1; g.press('h'); g.tick(.5); } const A1 = R.attack(a.p), B1 = R.attack(b.p), ra = (9999 - a.mobs[0].hp) / A1, rb = (9999 - b.mobs[0].hp) / B1; check('Counter Step makes attacks out of a roll hit harder', rb / ra > 1.35, (rb / ra).toFixed(2) + 'x'); }
{ const g = ring(0); for (let i = 0; i < 5; i++) { g.press('a'); g.tick(.1); } g.mobs[0].act = A.DAZED; g.mobs[0].at = -5; g.mobs[0].x = g.p.x + .6; g.mobs[0].z = g.p.z; g.p.act = 0; g.p.buf = null; g.p.stop = 0; g.p.step = 1; g.p.input.x = 1; g.tick(.07); const held = g.p.act === A.HOLD; g.press('h'); g.tick(.1); check('Heavy throws at once after a quick combo and grab', held && g.seen.has('THROW')); }
{ const g = ring(0); let n = 0, last = 0; for (let i = 0; i < 10; i++) { g.press('a'); g.tick(.1); } for (let i = 0; i < 40; i++) { g.tick(dt); if (g.p.act !== last && g.p.act) n++; last = g.p.act; } check('punching stops soon after you stop tapping', n <= 2, n + ' more'); }
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
