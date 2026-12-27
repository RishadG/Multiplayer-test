// Checks thousands of Greedy Goo caves: node tools/test_caves.mjs [how many]
import { makeCave, homeDist, RADIUS, room, KINDS, WIDE, TUNNEL, CRACK, rebuild, way, SHUT } from '../games/greedy-goo/cave.js';
const N = +process.argv[2] || 3000, bad = [], seen = new Set(), st = {}; let slow = 0, score1 = 0; const fail = (s, why) => bad.push([s, why]);
for (let s = 0; s < N; s++) {
  const t0 = performance.now(), players = 2 + s % 5, c = makeCave(s * 7717 + 13, players); slow = Math.max(slow, performance.now() - t0); if (!c) { fail(s, 'no cave'); continue; }
  if (c.score >= 1) score1++; seen.add(c.nodes.map(n => n.x + ',' + n.z).join()); const k = st[c.kind.name] ||= { n: 0, W: 0, T: 0, C: 0, e: 0, nodes: 0 }; k.n++; for (const f of 'WTC') k[f] += c.stats[f]; k.e += c.edges.length; k.nodes += c.nodes.length;
  const wide = homeDist(c, RADIUS[WIDE]); if (wide.some(d => d === Infinity)) fail(s, 'a chamber with no wide way home');
  const deg = c.nodes.map(() => 0); for (const e of c.edges) { deg[e.a]++; if (e.b >= 0) deg[e.b]++; } if (Math.min(...deg) < 2) fail(s, 'dead end');
  for (const e of c.edges) for (const p of e.pts) if (room(c, ...p) < RADIUS[e.k] - 0.01) { fail(s, 'route narrower than promised'); break; }
  if (s % 10 === 0) { // the worst possible cave-ins: everything that may close is closed. The wide way home must still be there, along a path that really has the room
    for (const e of c.edges) if (!e.safe) e.k = SHUT; rebuild(c); const d = homeDist(c, 1.46); if (d.some(v => v === Infinity)) fail(s, 'cave-ins cut off a chamber');
    for (const n of c.nodes) { const w = way(c, n.x, n.z, 1.46, d, true, 999); if (!w) { fail(s, 'no way'); break; } let [x, z] = w.path[0]; for (const [a, b] of w.path) { const L = Math.hypot(a - x, b - z); for (let u = 0; u <= L; u += 0.2) if (room(c, x + (a - x) * u / (L || 1), z + (b - z) * u / (L || 1)) < 1.42 && z < 0) { fail(s, `way home pinches at ${x},${z}`); u = 1e9; } x = a; z = b; } if (z < 1) { fail(s, 'way stops short'); break; } }
  }
}
console.log(`${N} caves, ${seen.size} different, ${score1} ideal, slowest ${slow.toFixed(0)} ms`); for (const [n, k] of Object.entries(st)) console.log(n.padEnd(10), k.n, 'chambers', (k.nodes / k.n).toFixed(1), 'routes', (k.e / k.n).toFixed(1), '| home from the deep: wide', (k.W / k.n).toFixed(0), 'tunnel', (k.T / k.n).toFixed(0), 'crack', (k.C / k.n).toFixed(0), 'm');
console.log(bad.length ? `FAILED ${bad.length}` : 'ALL GOOD', bad.slice(0, 6)); process.exit(bad.length ? 1 : 0);
