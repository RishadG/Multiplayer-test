// Bots play Short Order to check the difficulty: node tools/balance_short_order.mjs [runs] [casual|good] [playerCounts]
import * as R from '../games/short-order/rules.js';
import { collide } from '../kit/kit.js';
const runs = +(process.argv[2] || 20), skill = process.argv[3] || 'casual', counts = (process.argv[4] || '1,2,3,4').split(',').map(Number);
Object.assign(R.T, JSON.parse(process.env.T || '{}'));
const SK = { casual: { think: 1.1, slip: 0.12, prep: 0 }, good: { think: 0.3, slip: 0, prep: 1 } }[skill];
const C = 4, GW = R.W * C, GH = R.H * C, PR = 0.33, maps = new Map();
let mapRev = null;
function field(id, s) {                      // walking distance from every spot to a target, for the layout as it is now
  if (mapRev !== s.rev + '/' + s.tables.length + '/' + s.stations.length) { maps.clear(); mapRev = s.rev + '/' + s.tables.length + '/' + s.stations.length; } if (maps.has(id)) return maps.get(id);
  const obs = R.obstacles(s), f = new Int32Array(GW * GH).fill(-1), q = [], t = R.targetPos(id, s), reach = id >= R.TABLE ? 1.25 : 0.5;
  const open = (i, j) => { const x = (i + .5) / C, z = (j + .5) / C; return x > PR && z > PR && x < R.W - PR && z < R.H - PR && !obs.some(o => o.r ? Math.hypot(x - o.x, z - o.z) < o.r + PR : Math.hypot(Math.max(0, Math.abs(x - o.x) - o.hx), Math.max(0, Math.abs(z - o.z) - o.hz)) < PR); };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = (i + .5) / C, z = (j + .5) / C; if (open(i, j) && Math.hypot(Math.max(0, Math.abs(x - t.x) - .5), Math.max(0, Math.abs(z - t.z) - .5)) < reach) { f[j * GW + i] = 0; q.push([i, j]); } }
  for (let h = 0; h < q.length; h++) { const [i, j] = q[h]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= GW || z >= GH || f[z * GW + x] >= 0 || !open(x, z)) continue; f[z * GW + x] = f[j * GW + i] + 1; q.push([x, z]); } }
  maps.set(id, f); return f;
}
const dist = (p, id, s) => { const f = field(id, s), i = Math.floor(p.x * C), j = Math.floor(p.z * C); let b = 1e6; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const v = f[(j + c) * GW + i + a]; if (v >= 0 && v < b) b = v; } return b; };
const same = { [R.BOARD]: k => R.CHOP[k] || R.AUTOCHOP[k], [R.PRESS]: k => R.PRESSES[k], [R.SINK]: k => R.WASH[k] };
const kind = (s, k, f = () => true) => s.stations.filter(b => (same[k] ? same[k](b.kind) : b.kind === k) && f(b)).map(b => b.id);
const isPress = b => !!R.PRESSES[b.kind];
const SC = R.SLICED | R.CHEESE, TOM = SC | R.CUT_TOMATO, TT = R.TOASTIE | R.CUT_TOMATO, P = R.PLATE;
function decide(p, s, bots) {
  const taken = new Set(bots.filter(b => b !== p && b.task).map(b => b.task[0] + b.task[1])), free = (a, ids) => ids.filter(i => !taken.has(a + i));
  const best = ids => [...ids].sort((a, b) => dist(p, a, s) - dist(p, b, s))[0];
  const go = (a, ids) => { const i = best(free(a, ids)); return i === undefined ? null : [a, i]; }, at = f => s.stations.filter(f).map(b => b.id);
  const T = s.tables, h = p.item, rack = s.stations.find(b => b.kind === R.RACK).n, spare = kind(s, R.COUNTER, b => !b.item), press = kind(s, R.PRESS, b => !b.item);
  const all = [...bots.map(b => b.item), ...s.stations.map(b => b.item)], n = f => all.filter(f).length, open = r => s.wants.filter(w => !w.done && w.r === r).length;
  const made = [n(i => i === (SC | P)), n(i => (i & ~P) === TOM), n(i => (i & ~P) === R.TOASTIE) + s.stations.filter(b => isPress(b) && b.item === SC).length, n(i => i === (R.CUT_TOMATO | P)), n(i => (i & ~P) === (R.CHEESE | R.CUT_TOMATO)), n(i => (i & ~P) === TT) + s.stations.filter(b => isPress(b) && b.item === TOM).length];
  const need = [0, 1, 2, 3, 4, 5].map(r => Math.max(0, open(r) - made[r])); need[1] += need[5]; const total = need[0] + need[1] + need[2], cuts = need[1] + need[3] + need[4];
  const order = go('g', T.filter(t => t.st === R.ORDER).map(t => t.id + 100)), dish = R.recipeOf(h);
  if (dish >= 0) {
    if (h === (SC | P) && !open(0) && need[1]) { const c = go('a', at(b => !isPress(b) && b.item === R.CUT_TOMATO)); if (c) return c; }
    const t = T.filter(t => s.wants.some(w => w.t === t.id && !w.done && w.r === dish)).sort((a, b) => a.pat - b.pat).find(t => bots.filter(b => b !== p && b.item === h && b.task?.[1] === t.id + 100).length < s.wants.filter(w => w.t === t.id && !w.done && w.r === dish).length);
    return t ? ['s', t.id + 100, 1] : order || go('d', spare);
  }
  if (h === R.BURNT) return ['k', kind(s, R.BIN)[0], 1];
  if (order && dist(p, order[1], s) < 40) return order;
  if (h === R.DIRTY) return ['k', kind(s, R.SINK)[0], 1];
  const empty = kind(s, R.BOARD, b => !b.item), base = f => at(b => !isPress(b) && f(b.item));
  if (h === R.BREAD || h === R.TOMATO) return go('b', empty) || null;
  if (h === R.SLICED) return ['c', kind(s, R.CHEESEBOX)[0], 1];
  if (h === TOM && need[5] && press.length) return go('t', press);
  if (h === R.TOASTIE || h === TOM || h === TT || h === (R.CHEESE | R.CUT_TOMATO)) return rack ? ['p', kind(s, R.RACK)[0], 1] : go('d', spare);
  if (h === SC) {
    if (need[2] && press.length) return go('t', press);
    if (need[0] && rack) return ['p', kind(s, R.RACK)[0], 1];
    if (need[1]) { const c = go('a', base(i => i === R.CUT_TOMATO)); if (c) return c; }
    return go('d', spare);
  }
  if (h === R.CUT_TOMATO && need[4]) return ['c', kind(s, R.CHEESEBOX)[0], 1];
  if (h === R.CUT_TOMATO && need[3] && rack) return ['p', kind(s, R.RACK)[0], 1];
  if (h === R.CUT_TOMATO) return go('a', base(i => i === SC)) || go('d', spare);
  if (h) return go('d', spare);
  const sink = kind(s, R.SINK, b => b.n > 0), clear = T.filter(t => t.st === R.CLEAR).map(t => t.id + 100), queue = s.parties.some(q => q.st === 'queue');
  const washIt = () => { const i = free('w', sink)[0]; return i === undefined ? null : ['w', i]; };
  const hot = go('h', kind(s, R.PRESS, b => b.item === R.TOASTIE || b.item === TT || b.item === R.BURNT)); if (hot) return hot;
  if (rack < 1) { const w = washIt() || go('g', clear); if (w) return w; }
  const ready = go('u', at(b => !isPress(b) && ((R.recipeOf(b.item) >= 0 && open(R.recipeOf(b.item))) || (b.item === TOM && open(1) && rack) || (b.item === R.TOASTIE && open(2) && rack) || (b.item === TT && open(5) && rack) || (b.item === TOM && need[5] && press.length) || (b.item === R.CUT_TOMATO && (need[4] || (need[3] && rack))) || (b.item === (R.CHEESE | R.CUT_TOMATO) && open(4) && rack) || (b.item === R.SLICED && total) || (b.item === SC && ((need[0] && rack) || (need[2] && press.length)))))); if (ready) return ready;
  const boardFull = go('u', kind(s, R.BOARD, b => b.item === R.CUT_TOMATO)); if (boardFull && spare.length) return boardFull;
  if (need[1]) { const c = go('u', base(i => i === SC)), d = base(i => i === R.CUT_TOMATO); if (c && d.length) return c; }
  const chop = go('w', kind(s, R.BOARD, b => R.CHOP[b.kind] && R.PROCESS[b.item])); if (chop) return chop;
  const slot = empty.length > bots.filter(b => b.item & (R.BREAD | R.TOMATO)).length;
  const bases = n(i => (i & (R.BREAD | R.SLICED)) && i !== TOM && i !== (TOM | P) && i !== (SC | P)) - s.stations.filter(b => isPress(b) && b.item === SC).length;
  const crate = (k, a) => [a, kind(s, k)[0], 1];
  if (slot && cuts > n(i => i === R.TOMATO || i === R.CUT_TOMATO) && (bases || !total)) return crate(R.TOMATOBOX, 'T');
  if (slot && total + SK.prep > bases) return crate(R.BREADBOX, 'B');
  if (slot && cuts > n(i => i === R.TOMATO || i === R.CUT_TOMATO)) return crate(R.TOMATOBOX, 'T');
  if (queue || SK.prep) { const c = go('g', clear); if (c) return c; }
  return washIt() || go('g', clear) || order;
}
const PLAN = { good: ['Table', 'Chopping board', 'Workstation', 'Good reviews', 'Extra plates', 'Press', 'Safety press', 'Turbo press', 'Dishwasher', 'Power sink', 'Fancy table', 'Running shoes', 'Sharp knives', 'Waiting bench', 'Rapid chopper', 'Chopper'], casual: null }[skill];
function shopping(s, p, bought) {            // spend the coins; one bot does it for the team
  const limit = { Table: 6, 'Chopping board': 3, 'Extra plates': 2, Press: 2 }, count = n => R.isTable(R.BLUEPRINTS.find(b => b.name === n).kind) ? s.tables.length : n === 'Extra plates' ? s.plateN : n === 'Chopping board' ? kind(s, R.BOARD).length : n === 'Press' ? kind(s, R.PRESS).length : 0;
  for (let tries = 0; tries < 12; tries++) {
    const can = s.offers.map((o, i) => [R.BLUEPRINTS[o.id].name, i, o]).filter(([n, , o]) => !o.sold && o.price <= s.money && !(limit[n] && count(n) >= limit[n]) && !['Grabber', 'Research desk', 'Counter', 'Bread crate', 'Cheese crate', 'Tomato crate', 'Sink'].includes(n) && !(n === 'Good reviews' && s.hearts >= 3 && skill === 'good'));
    if (PLAN) can.sort((a, b) => (PLAN.indexOf(a[0]) + 99) % 99 - (PLAN.indexOf(b[0]) + 99) % 99); else can.sort(() => Math.random() - 0.5);
    if (!can.length) { if (skill === 'good' && s.money > s.reroll + 60 && s.reroll <= 30) { R.shop(p, 'reroll', 0, s, () => {}); continue; } return; }
    R.shop(p, 'buy', can[0][1], s, () => {}); bought[can[0][0]] = (bought[can[0][0]] || 0) + 1; if (p.carry) R.dropCarry(Object.assign(p, R.isTable(p.carry - 1) ? { x: 11.5, z: 4.5 } : { x: 3.5, z: 2.5 }), s);
  }
}
function play(n) {
  const s = R.newState(), PL = new Map(), bots = []; for (let i = 0; i < n; i++) { const p = { id: i, slot: i }; PL.set(i, p); bots.push(p); R.resetPlayer(p); p.next = 0; }
  R.startRun(s, PL); let t = 0, obs = R.obstacles(s), rev = s.rev, idle = 0, burnt = 0, earned = 0, m0 = 0; const dt = 1 / 30, emit = () => {}, why = {}, bought = {}, coins = [];
  while (s.phase !== R.OVER && t < 5400) {
    if (s.phase === R.CARD) { for (const b of bots) if (!b.vote) R.vote(b, 1 + Math.floor(Math.random() * s.choices.length), s); R.step(s, PL, 1, emit); continue; }
    if (s.phase === R.PREP) { coins.push(s.money - m0); shopping(s, bots[0], bought); m0 = s.money; for (const b of bots) { b.task = null; { let x = 1 + b.slot, z = 2; while (!R.isFree(s, x, z)) { if (++x > 14) { x = 0; z++; } } Object.assign(b, { x: x + 0.5, z: z + 0.5 }); } R.ready(b, true, s, (k, i, v) => { throw new Error(v); }); } R.step(s, PL, dt, emit); continue; }
    t += dt; if (rev !== s.rev) { rev = s.rev; obs = R.obstacles(s); }
    for (const p of bots) {
      if (p.work) continue;
      if (t >= p.next) { p.task = decide(p, s, bots); p.next = t + SK.think * (0.5 + Math.random()); }
      const k = p.task; if (!k) { idle += dt; continue; }
      const f = field(k[1], s), i = Math.floor(p.x * C), j = Math.floor(p.z * C); let b = f[j * GW + i], to = null; if (b < 0) b = 1e6;
      if (b === 0) { if (Math.random() > SK.slip) { if (k[0] === 'w') R.work(p, k[1], s, emit); else R.grab(p, k[1], s, emit); } p.task = null; p.next = t + SK.think * (0.3 + Math.random() * 0.5); continue; }
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const v = f[(j + c) * GW + i + a]; if (v >= 0 && (v < b)) { b = v; to = [(i + a + .5) / C, (j + c + .5) / C]; } }
      if (to) { const d = Math.hypot(to[0] - p.x, to[1] - p.z) || 1; p.x += (to[0] - p.x) / d * s.spd * dt; p.z += (to[1] - p.z) / d * s.spd * dt; collide(p, 0.3, obs); }
    }
    const before = new Map(s.tables.map(x => [x.id, x.st])); R.step(s, PL, dt, (k, id) => { if (k === 'burnt') burnt++; if (k === 'mad') { const w = id < 0 ? 'queue' : before.get(id - 100) === R.ORDER ? 'order' : 'food'; why[w] = (why[w] || 0) + 1; } });
  }
  return { day: s.day, t, idle: idle / t / n, burnt, why, served: s.served, coins, bought };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const n of counts) {
  const L = Array.from({ length: runs }, () => play(n)), w = {}, b = {}; for (const r of L) { for (const k in r.why) w[k] = (w[k] || 0) + r.why[k]; for (const k in r.bought) b[k] = (b[k] || 0) + r.bought[k]; }
  const d = L.map(r => r.day).sort((a, b) => a - b), c = [0, 2, 4, 6, 9].map(i => { const v = L.map(r => r.coins[i]).filter(x => x !== undefined); return v.length ? med(v) : '-'; });
  console.log(`${skill} ${n}p: reached day ${med([...d])} (${d[Math.floor(runs * .2)]}-${d[Math.floor(runs * .8)]}), ${(med(L.map(r => r.t)) / 60).toFixed(1)} min, served ${med(L.map(r => r.served))}, idle ${Math.round(100 * med(L.map(r => r.idle)))}%, coins on days 1/3/5/7/10: ${c.join('/')}, left because of`, w);
  if (process.env.SHOP) console.log('   bought per run:', Object.entries(b).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / runs).toFixed(1)}`).join(', '));
}
