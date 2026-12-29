// Checks every heavy combo and the dodge roll at real button timing, without a browser: node tools/test_last_bus_moves.mjs
import * as R from '../games/last-bus/rules.js';
import { LESSONS, startTutorial } from '../games/last-bus/tutorial.js';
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
R.FIGHTERS.forEach((f, look) => { let ok = true; for (const lvl of [1, 8]) for (let late = 0; late < .5; late += 1 / 30) { const g = ring(look, [[1, 0]], lvl); for (let i = 0; i < 3; i++) { g.press('a'); for (let n = 0; n < 60 && ACT[g.p.act] !== 'J' + (i + 1); n++) g.tick(dt); } g.tick(late); if (ACT[g.p.act] !== 'J3') continue; g.press('h'); g.tick(1); ok &&= g.seen.has(f.heavy[3]); } check(`${f.name}: Heavy pressed at any moment of the third hit always comes out`, ok); });
// Bosses are never stunned, thrown or grabbed, whatever hits them. A Bouncer is stunned now and then, never twice in a row.
const STUN = [A.HURT, A.DAZED, A.FLY, A.DOWN, A.RISEUP, A.HELD];
for (const kind of [6, 9]) { const bad = []; let hits = 0; for (let look = 0; look < 4; look++) for (const k of ['J1', 'J2', 'J3', 'FIN', ...R.FIGHTERS[look].heavy, 'RUSH', 'AIRKICK', 'SLAM', 'SWING', 'BIGSWING', 'SMASH', 'TOSS', 'RISE', 'FIREBALL', 'LARIAT', 'CYCLONE', 'BLAST']) { const g = ring(look, [[1, 0]], 8), m = R.spawn(g.s, kind, 'R', 0, 1); g.s.mobs = [m]; Object.assign(m, { x: 1, z: 2.5, hp: 9e4, max: 9e4, act: 0, cd: 99, enter: false, calls: 2 }); g.p.wpn = /SWING|SMASH|TOSS/.test(k) ? 4 : 0;
  for (let i = 0; i < 4; i++) { Object.assign(g.p, { act: A[k], at: 0, hitSet: new Map(), did: false, boomed: false, x: m.x - 1, z: m.z, y: k === 'AIRKICK' || k === 'SLAM' ? .5 : 0, vy: 0, face: 1, stop: 0, hp: 999, max: 999 }); for (let n = 0; n < 36; n++) { g.tick(dt); m.cd = 99; if (STUN.includes(m.act)) bad.push(k); } } if (m.hp < 9e4) hits++; }
  check(`${R.MOBS[kind].name}: nothing the players do stuns him`, !bad.length && hits > 60, `${hits} of 88 moves landed ${[...new Set(bad)].join(' ')}`); }
{ const g = ring(0, [[1, 0]], 6), m = R.spawn(g.s, 5, 'R', 0, 1), at = []; g.s.mobs = [m]; Object.assign(m, { x: 1, z: 2.5, hp: 9e4, max: 9e4, act: 0, cd: 99, enter: false }); let was = 0, t = 0; for (; t < 60; t += dt) { g.p.x = m.x - 1; g.p.z = m.z; g.p.face = 1; g.p.hp = 999; m.cd = 99; if (g.p.act === 0) g.press(Math.round(t * 3) % 4 ? 'a' : 'h'); g.tick(dt); if (m.act === A.DAZED && was !== A.DAZED) at.push(t); was = m.act; } check('Bouncer: at least 7 seconds between stuns, under constant attack', at.length > 1 && at.every((v, i) => !i || v - at[i - 1] >= 7), at.map(v => v.toFixed(0)).join(' ')); }
// Difficulty
{ const got = R.MODES.map((_, diff) => { const g = ring(0); g.s.diff = diff; const m = R.spawn(g.s, 0, 'R', 0, 1); let d = 0; for (let i = 0; i < 40; i++) { const h = ring(0); h.s.diff = diff; h.press('a'); h.tick(.4); d += 9999 - h.mobs[0].hp; } return [m.max, d / 40]; }); check('Easy, Medium, Hard: enemies get tougher and blows weaker', got[0][0] < got[1][0] && got[1][0] < got[2][0] && got[0][1] > got[1][1] && got[1][1] > got[2][1], got.map(v => v.map(n => n.toFixed(1)).join('/')).join('  '));
  const s = Object.assign(R.newState(), { diff: 2 }), p = { id: 'a', slot: 0, look: 0, input: { x: 0, z: 0 } }; s.others = []; R.newPlayer(p, { ...s, others: [] }); R.startRun(s, new Map([['a', p]]), () => {}, 1, true); check('the difficulty carries over to the next stage', s.diff === 2 && s.stage === 1); }
// Getting out of a heavy: during the build-up, and once it has landed, but never between.
R.FIGHTERS.forEach((f, look) => { const M = R.MOVES[f.heavy[0]], go = (b, at) => { const g = ring(look, [[1, 0]]); g.press('h'); while (ACT[g.p.act] === f.heavy[0] && g.p.at < at) g.tick(dt); const hp = g.mobs[0].hp; g.press(b); let n = 0; while (ACT[g.p.act] === f.heavy[0] && n < 60) { g.tick(dt); n++; } return { act: ACT[g.p.act], wait: n * dt, hit: g.mobs[0].hp < 9999 }; };
  const early = go('j', .05), late = go('j', M.land + .02), mid = go('j', M.strike - .05);
  check(`${f.name}: jump breaks off a heavy before it is thrown`, early.act === 'JUMP' && early.wait === 0 && !early.hit); check(`${f.name}: jump comes out right after a heavy lands`, late.act === 'JUMP' && late.hit && late.wait < .42, late.wait.toFixed(2) + ' s, most of it the freeze'); check(`${f.name}: a heavy on its way always lands`, mid.hit); });
for (const [look, k] of [[0, 2], [2, 2], [3, 2]]) { const g = ring(look); g.press('a'); g.tick(.25); g.press('a'); g.tick(.25); g.press('h'); g.tick(1.4); check(`${R.MOVES[R.FIGHTERS[look].heavy[k]].name} launches high`, g.top > 1, g.top.toFixed(2) + ' m'); }
for (const look of [0, 1, 2]) { const g = ring(look); g.press('a'); g.tick(.25); g.press('h'); let d = false; for (let i = 0; i < 30; i++) { g.tick(dt); d ||= g.mobs[0].act === A.DAZED; } check(`${R.MOVES[R.FIGHTERS[look].heavy[1]].name} dazes`, d); }
{ const g = ring(1); g.press('a'); g.tick(.3); g.press('a'); g.tick(.3); g.press('h'); let top = 0; for (let t = 0; t < 1.4; t += .05) { g.tick(.05); top = Math.max(top, g.mobs[0].y || 0); } check('Roundhouse launches them', top > .8, top.toFixed(1)); }
{ const g = ring(3, [[1, 0], [-1, .2]]); g.press('h'); g.tick(.6); check('Butterfly Twist hits front and back', g.mobs.every(m => m.hp < 9999)); }
for (const [n, x, z] of [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1], ['no direction', 0, 0]]) { const g = ring(2, []); const a = [g.p.x, g.p.z]; g.press('j', x, z); g.tick(.13); g.press('j', x, z); const safe = g.p.inv > .3; g.tick(.6); check(`double-tap Jump rolls: ${n}`, g.seen.has('ROLL') && safe && g.p.y === 0 && g.p.act === 0, `${(g.p.x - a[0]).toFixed(1)}, ${(g.p.z - a[1]).toFixed(1)}`); }
{ const g = ring(0, []); g.press('j'); g.tick(.9); check('one tap still jumps', !g.seen.has('ROLL') && g.p.y === 0); }
{ const g = ring(0, []); g.press('j'); g.tick(.45); g.press('j'); g.tick(.4); check('a late second tap does not roll', !g.seen.has('ROLL')); }
{ const g = ring(0); g.press('a'); g.tick(.03); g.press('j'); g.tick(.06); g.press('j'); g.tick(.5); check('double tap mid-punch rolls out of it', g.seen.has('ROLL')); }
{ const g = ring(0); const m = g.mobs[0]; Object.assign(m, { x: 1, face: -1, act: A.E_JAB, at: .36, hitSet: new Map() }); g.press('r', 0, 1); g.tick(.3); check('nothing hits you mid-roll', g.p.hp === g.p.max); }
{ const a = ring(2), b = ring(2, [[1, 0]], 4); for (const g of [a, b]) { g.p.inv = 0; g.press('r', -1, 0); g.tick(.5); g.p.x = 0; g.p.z = 2.5; g.p.face = 1; g.press('h'); g.tick(.5); } const A1 = R.attack(a.p), B1 = R.attack(b.p), ra = (9999 - a.mobs[0].hp) / A1, rb = (9999 - b.mobs[0].hp) / B1; check('Counter Step makes attacks out of a roll hit harder', rb / ra > 1.35, (rb / ra).toFixed(2) + 'x'); }
{ const g = ring(0); for (let i = 0; i < 5; i++) { g.press('a'); g.tick(.1); } g.mobs[0].act = A.DAZED; g.mobs[0].at = -5; g.mobs[0].x = g.p.x + .6; g.mobs[0].z = g.p.z; g.p.act = 0; g.p.buf = null; g.p.stop = 0; g.p.step = 1; g.p.input.x = 1; g.tick(.07); const held = g.p.act === A.HOLD; g.press('h'); g.tick(.1); check('Heavy throws at once after a quick combo and grab', held && g.seen.has('THROW')); }
{ const g = ring(0); let n = 0, last = 0; for (let i = 0; i < 10; i++) { g.press('a'); g.tick(.1); } for (let i = 0; i < 40; i++) { g.tick(dt); if (g.p.act !== last && g.p.act) n++; last = g.p.act; } check('punching stops soon after you stop tapping', n <= 2, n + ' more'); }
// The special meter: three can be saved, and they come back slowly
{ const g = ring(0); g.p.sp = 0; for (let i = 0; i < 400; i++) { g.press('a'); g.tick(.1); } check('the meter stops at three specials', R.stored(g.p) === 3 && g.p.sp === 3 * R.cost(g.p)); let n = 0; for (let i = 0; i < 5; i++) { g.p.act = 0; g.p.stop = 0; const was = g.p.sp; g.press('s'); if (g.p.sp < was - 30) n++; } check('three in a row can be spent', n === 3, n + ''); }
{ const g = ring(0, []); g.p.sp = 0; g.tick(30); check('waiting alone does not fill one in half a minute', R.stored(g.p) === 0, g.p.sp.toFixed(0) + ' of ' + R.cost(g.p)); }
// The tutorial: a scripted player finishes every lesson with every fighter, and nothing can knock anyone out
R.FIGHTERS.forEach((f, look) => {
  const s = R.newState(), p = { id: 'a', slot: 0, look, input: { x: 0, z: 0 } }, P = new Map([['a', p]]), emit = k => { if (k === 'ko') kos++; }; let kos = 0, low = 1, t = 0, wait = 0; const times = []; s.others = []; startTutorial(s, P, emit); let on = -1;
  const press = (b, x = 0, z = 0) => R.press(p, b, { x, z }, s, emit), go = (x, z) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1; p.input = { x: dx / l, z: dz / l }; };
  while (s.phase === R.PLAY && t < 400) {
    const c = s.coach, L = c.lesson, g = c.next(), m = s.mobs.filter(o => o.hp > 0 && o.act !== A.DOWN && o.act !== A.FLY).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (c.n !== on) { on = c.n; times.push(t); } p.input = { x: 0, z: 0 }; wait -= dt;
    if (g && c.rest <= 0) {
      const dx = m ? m.x - p.x : 0, way = Math.sign(dx) || 1, close = m && Math.abs(dx) < 1.3 && Math.abs(m.z - p.z) < .4, face = () => { if (p.face !== way && !p.act) p.input = { x: way * .3, z: 0 }; };
      if (c.spot) { go(c.spot.x, c.spot.z); if (g.id === 'run' && Math.abs(p.z - c.spot.z) > .5) p.input.z *= .6; if (g.id === 'run') p.input.x = Math.sign(c.spot.x - p.x); }
      else if (L.id === 'food') { const o = s.props[0], i = s.items[0]; if (i) go(i.x, i.z); else if (o) { if (Math.abs(o.x - p.x) < 1.1 && Math.abs(o.z - p.z) < .5) { if (wait <= 0) { press('a', Math.sign(o.x - p.x)); wait = .3; } } else go(o.x - Math.sign(o.x - p.x) * .7, o.z); } }
      else if (g.id === 'pick') { const i = s.items[0]; if (i) { if (Math.abs(i.x - p.x) < .5 && Math.abs(i.z - p.z) < .4) { if (wait <= 0) { press('a'); wait = .3; } } else go(i.x, i.z); } }
      else if (L.id === 'roll') { if (g.id === 'roll' ? wait <= 0 : m && m.act === A.E_BAT && m.at > .2 && m.at < .5 && wait <= 0) { press('r', 0, p.z > 2.5 ? -1 : 1); wait = 1; } }
      else if (g.id === 'special') { if (wait <= 0) { press('s', way); wait = 1.6; } }
      else if (p.act === A.HOLD) { if (wait <= 0) { press(g.id === 'throw' ? 'h' : 'a'); wait = .4; } }
      else if (L.id === 'grab' && m?.act === A.DAZED) go(m.x, m.z);
      else if (!close && m && L.id !== 'grab' || !close && m) go(m.x - way * .9, m.z);
      else if (g.combo !== undefined) { face(); if (wait <= 0 && !p.act && p.stepT <= 0) { for (let i = 0; i < g.combo; i++) press('a', way * .5); press('h', way * .5); wait = 1.5; } }
      else if (g.id === 'kick') { face(); if (wait <= 0) { if (p.act === A.JUMP) { press('a'); wait = .8; } else { press('j'); wait = .1; } } }
      else if (g.id === 'toss') { if (wait <= 0) { press('h', way); wait = .5; } }
      else if (m) { face(); if (wait <= 0) { press('a', way * .5); wait = .18; } }
    }
    R.move(p, p.input, dt, s); R.step(s, P, dt, emit); low = Math.min(low, p.hp / p.max); t += dt;
  }
  check(`tutorial: ${f.name} can finish all ${LESSONS.length} lessons`, s.phase === R.CLEAR && kos === 0 && p.lvl === 1, `${t.toFixed(0)} s, starts at ${times.map(n => n.toFixed(0)).join(' ')}` + (s.phase === R.CLEAR ? '' : ` stuck in ${s.coach.lesson.id}: ${s.coach.next()?.id}`));
});
{ const s = R.newState(), p = { id: 'a', slot: 0, look: 2, input: { x: 0, z: 0 } }, P = new Map([['a', p]]); let kos = 0, low = 9; s.others = []; const e = k => { if (k === 'ko') kos++; }; startTutorial(s, P, e); while (s.coach.lesson.id !== 'fight') s.coach.skip(); for (let i = 0; i < 120 / dt; i++) { R.move(p, p.input, dt, s); R.step(s, P, dt, e); low = Math.min(low, p.hp / p.max); } check('tutorial: standing still for two minutes in the last fight never knocks you out', kos === 0 && low >= .19 && low < .6 && s.phase === R.PLAY, 'lowest ' + Math.round(low * 100) + '%'); }
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
