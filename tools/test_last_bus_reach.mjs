// Plays every punch and heavy combo of all four fighters from five distances and four speeds of tapping, and checks that every blow lands, knock-back included.
// Run: node tools/test_last_bus_reach.mjs
import * as R from '../games/last-bus/rules.js';
const { A, ACT } = R, dt = 1 / 60, S = {}; 
function run(look, foe, start, gap, keys, lvl, log) {
  const s = R.newState(), p = { id: 'a', slot: 0, look, input: { x: 0, z: 0 } }; Object.assign(s, { phase: 1, fight: true, tickets: 3 }); R.newPlayer(p, { ...s, others: [] }); Object.assign(p, { lvl, x: 0, z: 2.5, inv: 0, sp: 0 }); s.props = [];
  const P = new Map([['a', p]]); s.crew = [p]; s.mobs = []; const m = Object.assign(R.spawn(s, foe, 'R', 0, 1), { x: start, z: 2.7, enter: false, cd: 99, hp: 99999, max: 99999, tgt: 'a', tgtT: 99, think: 99, ox: start, oz: .2 }); s.cam = 0;
  let next = 0, t = 0, seen = new Map(), n = 0, prev = null;
  for (let k = 0; k < 60 * 5; k++) {
    if (n < keys.length && t >= next) { R.press(p, keys[n], { x: 0, z: 0 }, s, () => {}); n++; next = t + gap; }
    const act0 = p.act; R.move(p, p.input, dt, s); R.step(s, P, dt, () => {}); t += dt; m.think = 99; m.cd = 99;
    const name = ACT[p.act], mv = R.MOVES[name]; if (!mv?.hits || !p.hitSet) continue; if (prev !== p.hitSet) { prev = p.hitSet; seen = new Map(); }
    mv.hits.forEach((h, i) => { const arr = Array.isArray(h.t); if (seen.has(i)) return; const got = p.hitSet.has(i + ':' + m.id); if (got || (arr ? p.at > h.t[1] : p.hitSet.has('x' + i))) { seen.set(i, 1); log(name, i, got, (m.x - p.x) * p.face, m.y, ACT[m.act]); } });
  }
}
const names = ['Jo', 'Moose', 'Kiko', 'Vee'];
for (let look = 0; look < 4; look++) for (const foe of [0, 5]) for (const [seq, keys] of [['chain', 'aaaa'], ['1+H', 'ah'], ['2+H', 'aah'], ['3+H', 'aaah'], ['H', 'h']]) for (const start of [.7, 1, 1.4, 1.9, 2.4]) for (const gap of [.12, .22, .32, .42]) run(look, foe, start, gap, keys, 1, (name, i, got, d, y, st) => {
  const k = `${names[look]} ${foe ? 'Bouncer' : 'Skiver '} ${seq.padEnd(5)} ${name}#${i}`, o = S[k] ||= { n: 0, hit: 0, miss: [] }; o.n++; if (got) o.hit++; else o.miss.push([start, gap, +d.toFixed(2), +y.toFixed(1), st]); });
let bad = 0; for (const [k, o] of Object.entries(S)) if (o.hit < o.n) { bad++; console.log('FAIL', k, `lands ${o.hit}/${o.n}`, 'misses [start, timing, distance, height, state]', JSON.stringify(o.miss.slice(0, 3))); }
const n = Object.keys(S).length; console.log(bad || n < 100 ? `${bad} OF ${n} FAILED` : `ALL PASSED (${n} blows)`); process.exit(bad || n < 100 ? 1 : 0);
