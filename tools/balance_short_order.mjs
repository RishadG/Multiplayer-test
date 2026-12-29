// Bots play Short Order to check the difficulty: node tools/balance_short_order.mjs [runs] [casual|good] [playerCounts] [menu 0-3]
import * as R from '../games/short-order/rules.js';
import { readFileSync } from 'fs';
const src = readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8'), from = src.indexOf('export function collide'), collide = new Function(src.slice(from + 7, src.indexOf('\n}\n', from) + 3) + 'return collide')();      // the kit itself needs a browser
const runs = +(process.argv[2] || 20), skill = process.argv[3] || 'casual', counts = (process.argv[4] || '1,2,3,4').split(',').map(Number), food = +(process.argv[5] || 0);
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
const same = { [R.BOARD]: k => R.does(k, R.BOARD), [R.PRESS]: k => R.PRESSES[k], [R.SINK]: k => R.WASH[k] };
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
// ---------- the other menus: gather what a dish needs on a plate, and keep the slow parts coming ----------
const FL = [0, R.PEPPER, R.LEMON, R.COCONUT], CRATE = Object.fromEntries(Object.entries(R.CRATES).map(([k, v]) => [v[0], +k])), PLAIN = [R.BUN, R.CHEESE, R.LETTUCE, R.GHEE], TOPS = [R.CHEESE, R.CORN];
const MADE = [[R.PATTY, R.RAW_PATTY, R.GRILL], [R.FRIES, R.CHIPS, R.FRYER], [R.CHIPS, R.POTATO, R.BOARD], [R.CUT_TOMATO, R.TOMATO, R.BOARD], [R.CUT_MUSHROOM, R.MUSHROOM, R.BOARD], [R.RICE, R.RAW_RICE, R.RICECOOKER], [R.BASE, R.DOUGH, R.ROLLER], [R.GROUND, R.MASALA, R.MORTAR]];
function decide2(p, s, bots) {
  const h = p.item, T = s.tables, taken = new Set(bots.filter(b => b !== p && b.task).map(b => b.task[0] + b.task[1])), pizza = s.food === R.PIZZA;
  const go = (a, ids, any) => { const i = ids.filter(i => any || !taken.has(a + i)).sort((x, y) => dist(p, x, s) - dist(p, y, s))[0]; return i === undefined ? null : [a, i]; };
  const at = f => s.stations.filter(f).map(b => b.id), hold = b => !R.COOKERS[b.kind] && !R.CRATES[b.kind], spare = at(b => b.kind === R.COUNTER && !b.item), rack = s.stations.find(b => b.kind === R.RACK).n, empty = k => at(b => R.does(b.kind, k) && !b.item);
  const wants = s.wants.filter(w => !w.done).sort((a, b) => T.find(t => t.id === a.t).pat - T.find(t => t.id === b.t).pat), claimed = new Set(bots.filter(b => b !== p && b.want).map(b => b.want));
  if (p.want && !wants.some(w => w.id === p.want)) p.want = 0;
  const parts = w => R.RECIPES[w.r].parts, order = go('g', T.filter(t => t.st === R.ORDER).map(t => t.id + 100));
  // where can the missing parts of this plate come from?
  const source = (have, w, mine) => {
    const miss = parts(w) & ~have, out = []; let wait = false; if (!miss) return { out };
    if (pizza && miss & R.BAKED) { const ids = at(b => (b.item & ~P) === parts(w) && (hold(b) || R.cooked(b))); return ids.length ? { out: ids } : { out, wait: true }; }
    if (miss & R.RASAM) { const ids = at(b => b.kind === R.POT && R.cooked(b) && b.item === (parts(w) & (R.RASAM | R.FLAVOUR))); if (ids.length) out.push(...ids); else wait = true; }
    for (const x of PLAIN) if (miss & x && (x !== R.GHEE || have & R.RICE)) out.push(...at(b => b.kind === CRATE[x]));
    for (const x of [R.PATTY, R.FRIES, R.CUT_TOMATO, R.RICE]) if (miss & x) { const ids = at(b => b.item === x && (hold(b) || R.cooked(b))); if (ids.length) out.push(...ids); else wait = true; }
    return { out, wait };
  };
  const finish = have => wants.filter(w => !claimed.has(w.id) && !(have & ~P & ~parts(w))).map(w => ({ w, ...source(have & ~P, w) })).filter(o => !o.wait)[0];
  if (h & P) {
    let w = wants.find(w => w.id === p.want && !(h & ~P & ~parts(w))); if (w && source(h & ~P, w).wait) w = null; if (!w) w = finish(h)?.w; p.want = w?.id || 0;
    if (w) { if ((h & ~P) === parts(w)) return ['s', w.t + 100, 1]; const o = source(h & ~P, w), g = go('a', o.out, true); if (g) return g; }
    if (p.dump && h !== P) return ['k', kind(s, R.BIN)[0], 1]; if (h === P) p.dump = 0;
    if (order && dist(p, order[1], s) < 40) return order;
    return h === P ? ['r', kind(s, R.RACK)[0], 1] : go('d', spare) || ['k', kind(s, R.BIN)[0], 1];
  }
  p.want = 0; p.dump = 0;
  if (h === R.BURNT) return ['k', kind(s, R.BIN)[0], 1];
  if (order && dist(p, order[1], s) < 40) return order;
  if (h === R.DIRTY) return ['k', kind(s, R.SINK)[0], 1];
  const pots = s.stations.filter(b => b.kind === R.POT), all = [...bots.filter(b => b !== p).map(b => b.item), ...s.stations.map(b => b.item)], per = k => R.COOKERS[k]?.serves || 1;
  const count = x => all.filter(i => i & x && !(x & 1 << 26) && !(i & 1 << 26)).length, portions = x => s.stations.reduce((n, b) => n + (b.item === x ? Math.max(1, b.n) : 0), 0) + bots.reduce((n, b) => n + (b !== p && b.item === x ? 1 : 0), 0);
  // flavours: how many portions of each rasam are still missing
  const lack = {}; for (const f of FL) lack[f] = wants.filter(w => parts(w) & R.RASAM && (parts(w) & R.FLAVOUR) === f).length - all.filter(i => i & P && i & R.RASAM && (i & R.FLAVOUR) === f).length - pots.reduce((n, b) => n + ((b.item & R.FLAVOUR) === f && b.item !== R.BURNT && (b.item & R.RASAM || (f && b.item)) ? b.n || 2 : 0), 0) - (f ? bots.filter(b => b !== p && b.item === f).length * 2 : 0);
  const top = FL.slice(1).sort((a, b) => lack[b] - lack[a])[0], plainPot = at(b => b.kind === R.POT && b.item !== R.BURNT && b.item & (R.GROUND | R.RASAM) && !(b.item & R.FLAVOUR) && (!(b.item & R.RASAM) || lack[0] < 0 || lack[0] + b.n <= 0 || b.n > 0 && wants.every(w => parts(w) & R.FLAVOUR)));
  if (h & R.FLAVOUR) return go('f', plainPot, true) || (lack[h] > 0 ? null : ['k', kind(s, CRATE[h])[0], 1]);
  if (h === R.GROUND || h === R.WATER) return go('f', at(b => b.kind === R.POT && b.item !== R.BURNT && !(b.item & (h | R.RASAM))), true) || go('d', spare);
  const next = MADE.find(m => m[1] === h); if (next) return go('b', empty(next[2])) || go('d', spare) || ['k', kind(s, R.BIN)[0], 1];
  if (pizza && h & (R.BASE | R.CUT_TOMATO | R.CUT_MUSHROOM)) {
    const kinds = wants.map(w => parts(w) & ~R.BAKED).filter(x => x & R.BASE); for (const b of [...bots.filter(b => b !== p).map(b => b.item), ...s.stations.filter(b => b.kind !== R.OVEN || true).map(b => b.item)]) if (b & R.BASE && (b & R.CHEESE)) { const i = kinds.indexOf(b & ~P & ~R.BAKED); if (i >= 0) kinds.splice(i, 1); }
    if (h & R.BAKED) return go('d', spare) || ['k', kind(s, R.BIN)[0], 1];
    if (h & R.BASE) {
      const goal = kinds.find(k => !(h & ~k)) || (R.RECIPES.some(r => r.parts === (h | R.BAKED)) ? h : R.BASE | R.CHEESE | R.CUT_TOMATO | h), miss = goal & ~h; if (!miss) return go('b', empty(R.OVEN)) || go('d', spare);
      const g = go('a', [...TOPS.filter(x => miss & x).flatMap(x => kind(s, CRATE[x])), ...at(b => hold(b) && b.item && !(b.item & ~miss))], true); return g || go('d', spare);
    }
    return go('a', at(b => hold(b) && b.item & R.BASE && !(b.item & (h | R.BAKED | P)) && (h === R.CUT_TOMATO || kinds.some(k => k & h)))) || go('d', spare);
  }
  if (h) return go('d', spare) || ['k', kind(s, R.BIN)[0], 1];
  // empty hands
  const sink = kind(s, R.SINK, b => b.n > 0), clear = T.filter(t => t.st === R.CLEAR).map(t => t.id + 100), washIt = () => go('w', sink);
  const black = go('h', at(b => b.item === R.BURNT)); if (black) return black;
  if (rack < 1) { const w = washIt() || go('g', clear); if (w) return w; }
  const started = go('u', at(b => hold(b) && b.kind !== R.RACK && b.item & P && b.item !== R.DIRTY && finish(b.item))); if (started) return started;
  if (rack > bots.filter(b => b !== p && b.task?.[0] === 'p').length) { const f = finish(0); if (f) { p.want = f.w.id; return ['p', kind(s, R.RACK)[0], 1]; } }
  const save = go('h', at(b => R.cooked(b) && R.COOKERS[b.kind].burn && !R.COOKERS[b.kind].plate && b.prog > 0.45)); if (save && spare.length) return save;
  if (pizza) { const u = go('u', at(b => hold(b) && b.item & R.BASE && !(b.item & (R.BAKED | P)) && (!(b.item & R.CHEESE) || !(b.item & R.CUT_TOMATO) || (empty(R.OVEN).length && R.cookOf(R.OVEN, b.item))) && (b.item & R.CUT_TOMATO || at(c => hold(c) && c.item === R.CUT_TOMATO).length))); if (u) return u; }
  const job = go('w', at(b => R.CHOP[b.kind] && R.worksOn(b.kind, b.item))); if (job) return job;
  const lift = (f, ok) => ok ? go('u', at(b => hold(b) && f(b.item))) : null;
  for (const [, raw, where] of MADE) { const u = empty(where).length && go('u', at(b => hold(b) && b.item === raw && !R.does(b.kind, where))); if (u) return u; }
  const move = lift(i => i === R.GROUND, pots.some(b => b.item !== R.BURNT && !(b.item & (R.GROUND | R.RASAM)))) || lift(i => i === R.WATER, pots.some(b => b.item !== R.BURNT && !(b.item & (R.WATER | R.RASAM)))); if (move) return move;
  const take = k => ['c' + k, kind(s, k)[0], 1];
  if (s.food === R.RASAM_MENU) {
    if (lack[top] > 0 && plainPot.length && kind(s, CRATE[top]).length && !bots.some(b => b !== p && b.item === top)) return take(CRATE[top]);
    const short = FL.reduce((n, f) => n + Math.max(0, lack[f]), 0);
    if (short && !pots.some(b => !(b.item & R.RASAM)) && !plainPot.length && rack) { const d = pots.find(b => R.cooked(b) && lack[b.item & R.FLAVOUR] < 0); if (d && !bots.some(b => b !== p && b.dump)) { p.dump = 1; return null; } }
    const todo = pots.filter(b => b.item !== R.BURNT && !(b.item & R.RASAM)), live = short > 0 || SK.prep || s.toCome;
    if (live && todo.filter(b => !(b.item & R.GROUND)).length > all.filter(i => i === R.GROUND || i === R.MASALA).length && empty(R.MORTAR).length) return take(R.MASALABOX);
    if (live && todo.filter(b => !(b.item & R.WATER)).length > all.filter(i => i === R.WATER).length) return take(R.TAP);
    if (live && portions(R.RICE) + 3 * portions(R.RAW_RICE) < Math.max(1, wants.length) && empty(R.RICECOOKER).length) return take(R.RICEBOX);
  } else {
    const need = x => wants.filter(w => parts(w) & x).length - all.filter(i => i & x && i & (P | R.BAKED | R.BASE)).length, room = {};
    for (const [out, raw, where] of MADE) { if (!s.stations.some(b => R.does(b.kind, where)) || !kind(s, CRATE[raw] ?? CRATE[R.POTATO]).length || out === R.CHIPS) continue;
      const base = out === R.BASE ? wants.filter(w => parts(w) & R.BASE).length - all.filter(i => i & R.BASE && !(i & 1 << 26)).length - all.filter(i => i === R.DOUGH).length + SK.prep : need(out) - portions(out) - portions(raw) * per(where) - (out === R.FRIES ? portions(R.POTATO) * 2 : 0) + (SK.prep && out !== R.CUT_MUSHROOM ? 1 : 0);
      const pl = out === R.FRIES ? empty(R.BOARD) : empty(where), first = out === R.FRIES ? R.POTATO : raw; if (base > 0 && pl.length > bots.filter(b => b !== p && (b.item === first || b.task?.[0] === 'c' + CRATE[first])).length) return take(CRATE[first]); }
    const stuck = go('u', at(b => R.does(b.kind, R.BOARD) && b.item && !R.PROCESS[b.item] && !(b.item & P))); if (stuck && spare.length > 1 && wants.length) return stuck;
  }
  return go('g', clear) || washIt() || order;
}
const PLAN = { good: ['Table', 'Chopping board', 'Workstation', 'Good reviews', 'Extra plates', 'Press', 'Safety press', 'Turbo press', 'Dishwasher', 'Grill', 'Oven', 'Rasam pot', 'Fryer', 'Mortar and pestle', 'Rolling board', 'Rice cooker', 'Power sink', 'Fancy table', 'Running shoes', 'Sharp knives', 'Waiting bench', 'Rapid chopper', 'Chopper'], casual: null }[skill];
function shopping(s, p, bought) {            // spend the coins; one bot does it for the team
  const limit = { Table: 6, 'Chopping board': 3, 'Extra plates': 2, Press: 2, Grill: 3, Oven: 3, 'Rasam pot': 3, Fryer: 2, 'Mortar and pestle': 2, 'Rolling board': 2, 'Rice cooker': 2 }, count = n => R.isTable(R.BLUEPRINTS.find(b => b.name === n).kind) ? s.tables.length : n === 'Extra plates' ? s.plateN : n === 'Chopping board' ? kind(s, R.BOARD).length : n === 'Press' ? kind(s, R.PRESS).length : kind(s, R.BLUEPRINTS.find(b => b.name === n).kind).length;
  for (let tries = 0; tries < 12; tries++) {
    const can = s.offers.map((o, i) => [R.BLUEPRINTS[o.id].name, i, o]).filter(([n, , o]) => !o.sold && o.price <= s.money && !(limit[n] && count(n) >= limit[n]) && !['Grabber', 'Research desk', 'Counter', 'Sink'].includes(n) && !R.CRATES[R.BLUEPRINTS[o.id].kind] && !(n === 'Good reviews' && s.hearts >= 3 && skill === 'good'));
    if (PLAN) can.sort((a, b) => (PLAN.indexOf(a[0]) + 99) % 99 - (PLAN.indexOf(b[0]) + 99) % 99); else can.sort(() => Math.random() - 0.5);
    if (!can.length) { if (skill === 'good' && s.money > s.reroll + 60 && s.reroll <= 30) { R.shop(p, 'reroll', 0, s, () => {}); continue; } return; }
    R.shop(p, 'buy', can[0][1], s, () => {}); bought[can[0][0]] = (bought[can[0][0]] || 0) + 1; if (p.carry) R.dropCarry(Object.assign(p, R.isTable(p.carry - 1) ? { x: 11.5, z: 4.5 } : { x: 3.5, z: 2.5 }), s);
  }
}
function play(n) {
  const s = R.newState(food), PL = new Map(), bots = []; for (let i = 0; i < n; i++) { const p = { id: i, slot: i }; PL.set(i, p); bots.push(p); R.resetPlayer(p); p.next = 0; }
  R.startRun(s, PL); let t = 0, obs = R.obstacles(s), rev = s.rev, idle = 0, burnt = 0, bill = 0, tips = 0, stars = [0, 0, 0, 0], m0 = 0; const dt = 1 / 30, emit = () => {}, why = {}, bought = {}, coins = [];
  while (s.phase !== R.OVER && t < 5400) {
    if (s.phase === R.CARD) { for (const b of bots) if (!b.vote) R.vote(b, 1 + Math.floor(Math.random() * s.choices.length), s); R.step(s, PL, 1, emit); continue; }
    if (s.phase === R.PREP) { coins.push(s.money - m0); shopping(s, bots[0], bought); m0 = s.money; for (const b of bots) { b.task = null; { let x = 1 + b.slot, z = 2; while (!R.isFree(s, x, z)) { if (++x > 14) { x = 0; z++; } } Object.assign(b, { x: x + 0.5, z: z + 0.5 }); } R.ready(b, true, s, (k, i, v) => { throw new Error(v); }); } R.step(s, PL, dt, emit); continue; }
    t += dt; if (rev !== s.rev) { rev = s.rev; obs = R.obstacles(s); }
    for (const p of bots) {
      if (p.work) continue;
      if (t >= p.next) { p.task = (food ? decide2 : decide)(p, s, bots); p.next = t + SK.think * (0.5 + Math.random()); }
      const k = p.task; if (!k) { idle += dt; continue; }
      const f = field(k[1], s), i = Math.floor(p.x * C), j = Math.floor(p.z * C); let b = f[j * GW + i], to = null; if (b < 0) b = 1e6;
      if (b === 0) { if (Math.random() > SK.slip) { if (k[0] === 'w') R.work(p, k[1], s, emit); else R.grab(p, k[1], s, emit); } p.task = null; p.next = t + SK.think * (0.3 + Math.random() * 0.5); continue; }
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const v = f[(j + c) * GW + i + a]; if (v >= 0 && (v < b)) { b = v; to = [(i + a + .5) / C, (j + c + .5) / C]; } }
      if (to) { const d = Math.hypot(to[0] - p.x, to[1] - p.z) || 1; p.x += (to[0] - p.x) / d * s.spd * dt; p.z += (to[1] - p.z) / d * s.spd * dt; collide(p, 0.3, obs); }
    }
    const before = new Map(s.tables.map(x => [x.id, x.st])); R.step(s, PL, dt, (k, id, v) => { if (k === 'burnt') burnt++; if (k === 'paid') { bill += v[0]; tips += v[1]; stars[v[2]]++; } if (k === 'mad') { const w = id < 0 ? 'queue' : before.get(id - 100) === R.ORDER ? 'order' : 'food'; why[w] = (why[w] || 0) + 1; } });
  }
  return { day: s.day, t, idle: idle / t / n, burnt, why, served: s.served, coins, bought, bill, tips, stars };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const n of counts) {
  const L = Array.from({ length: runs }, () => play(n)), w = {}, b = {}; for (const r of L) { for (const k in r.why) w[k] = (w[k] || 0) + r.why[k]; for (const k in r.bought) b[k] = (b[k] || 0) + r.bought[k]; }
  const d = L.map(r => r.day).sort((a, b) => a - b), c = [0, 2, 4, 6, 9].map(i => { const v = L.map(r => r.coins[i]).filter(x => x !== undefined); return v.length ? med(v) : '-'; });
  console.log(`${R.MENUS[food].name}, ${skill} ${n}p: reached day ${med([...d])} (${d[Math.floor(runs * .2)]}-${d[Math.floor(runs * .8)]}), ${(med(L.map(r => r.t)) / 60).toFixed(1)} min, served ${med(L.map(r => r.served))}, idle ${Math.round(100 * med(L.map(r => r.idle)))}%, coins on days 1/3/5/7/10: ${c.join('/')}, left because of`, w, `· tips ${Math.round(100 * L.reduce((n, r) => n + r.tips, 0) / L.reduce((n, r) => n + r.bill, 0))}% of the bill, groups giving 0/1/2/3 stars: ${[0, 1, 2, 3].map(i => Math.round(100 * L.reduce((n, r) => n + r.stars[i], 0) / L.reduce((n, r) => n + r.stars[0] + r.stars[1] + r.stars[2] + r.stars[3], 0)) + '%').join(' ')}`);
  if (process.env.SHOP) console.log('   bought per run:', Object.entries(b).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / runs).toFixed(1)}`).join(', '));
}
