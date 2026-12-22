// Can everyone finish the practice lesson, whatever they do first? node tools/test_practice.mjs [runs]
import * as R from '../games/short-order/rules.js';
import { lesson } from '../games/short-order/practice.js';
const runs = +(process.argv[2] || 3000), dt = 1 / 30, none = () => {}; let bad = 0, longest = 0, steps = new Set(), detours = 0;
const face = (p, s, id) => { const t = R.targetPos(id, s); p.x = t.x; p.z = t.z + (id >= R.TABLE ? 1 : t.z > 4 ? -0.95 : 0.95); p.ry = Math.atan2(t.x - p.x, t.z - p.z); };
for (let run = 0; run < runs; run++) {
  const p = { slot: 0, id: 'solo' }, players = new Map([['solo', p]]), s = R.newState(); R.resetPlayer(p); R.startPractice(s, players); R.callCustomer(s);
  const tick = n => { for (let i = 0; i < n; i++) R.step(s, players, dt, none); }, mess = run % 4 ? Math.floor(Math.random() * 60) : 0; let hints = 0, l;
  const any = () => { const ids = [...s.stations.map(b => b.id), ...s.tables.map(t => t.id + R.TABLE)], id = ids[Math.floor(Math.random() * ids.length)]; face(p, s, id); (Math.random() < 0.7 ? R.grab : R.work)(p, id, s, none); tick(Math.floor(Math.random() * 60)); };
  for (let i = 0; i < mess; i++) any();
  for (; hints < 400; hints++) {
    l = lesson(s, p); if (!l) break; steps.add(l.n + ' ' + l.say);
    if (l.id === undefined) { tick(15); continue; }
    if (run % 4 === 3 && Math.random() < 0.15) { any(); detours++; continue; }                       // and wander off now and then
    face(p, s, l.id); const plan = l.b === 'work' ? R.workPlan(p, l.id, s) : R.grabPlan(p, l.id, s); if (!plan) { bad++; console.log('FAIL hint does nothing:', l, 'holding', p.item); break; }
    (l.b === 'work' ? R.work : R.grab)(p, l.id, s, none); tick(l.b === 'work' ? 65 : 3);
  }
  if (l) { bad++; if (bad < 6) console.log('FAIL not finished', run, l, p.item, s.stations.filter(b => b.item || b.n)); } longest = Math.max(longest, hints);
  if (s.hearts !== 3 || s.lost || s.phase !== R.DAY || !s.served) { bad++; console.log('FAIL lost something', s.hearts, s.lost, s.phase, s.served); }
}
// nobody ever gives up, even after ten minutes, and free practice keeps bringing customers
{ const p = { slot: 0 }, players = new Map([['a', p]]), s = R.newState(); R.resetPlayer(p); R.startPractice(s, players); s.practice = 2; for (let i = 0; i < 30 * 600; i++) R.step(s, players, dt, none);
  if (s.hearts !== 3 || s.lost || s.phase !== R.DAY || s.guests.length !== 2) { bad++; console.log('FAIL free practice', s.hearts, s.lost, s.phase, s.guests.length); } }
{ const p = { slot: 0 }, players = new Map([['a', p]]), s = R.newState(); R.resetPlayer(p); R.startRun(s, players); if (s.practice) { bad++; console.log('FAIL a real game must not be practice'); } for (let i = 0; i < 30 * 400 && s.phase === R.DAY; i++) R.step(s, players, dt, none); if (s.phase !== R.OVER) { bad++; console.log('FAIL a real game must still be losable', s.phase); } }
console.log(bad ? `${bad} FAILED` : 'ALL GOOD', `· ${runs} lessons, longest ${longest} hints, ${detours} detours, ${steps.size} different hints`); if (process.argv[3]) console.log([...steps].sort((a, b) => parseInt(a) - parseInt(b)).join('\n')); process.exit(bad ? 1 : 0);
