// Can every dish on every menu really be cooked and served, and does the kitchen always have what it needs? node tools/test_menus.mjs
import * as R from '../games/short-order/rules.js';
let bad = 0; const none = () => {}, fail = (...a) => { bad++; if (bad < 12) console.log('FAIL', ...a); }, dt = 1 / 30;
const team = n => new Map(Array.from({ length: n }, (_, i) => [i, { id: i, slot: i }]));
const need = (item, kind) => ({ [R.SLICED]: [R.BREADBOX, R.BOARD], [R.CUT_TOMATO]: [R.TOMATOBOX, R.BOARD], [R.CUT_MUSHROOM]: [R.MUSHROOMBOX, R.BOARD], [R.BASE]: [R.DOUGHBOX, R.ROLLER], [R.GROUND]: [R.MASALABOX, R.MORTAR] })[item];
function kitchen(food, day, n = 1, cards = []) { const s = R.newState(food), P = team(n); R.startRun(s, P, 1, food); s.cards = cards.map(id => ({ id })); s.day = day - 1; if (day > 1 || cards.length) { s.phase = R.CARD; s.left = 0; s.choices = []; } return { s, P, p: P.get(0) }; }
function cook(food, r) {                       // one player makes recipe r with nothing but the two buttons
  const s = R.newState(food), P = team(1), p = P.get(0); R.startRun(s, P, 8, food); s.phase = R.DAY; s.stations.find(b => b.kind === R.RACK).n = 4; s.toCome = 1; s.arrive = [1e9];
  const parts = R.RECIPES[r].parts, C = Object.fromEntries(Object.entries(R.CRATES).map(([k, v]) => [v[0], +k])), tick = t => { for (let i = 0; i < t * 30; i++) R.step(s, P, dt, none); };
  const go = (f, b) => { const st = typeof f === 'object' ? f : s.stations.find(x => R.does(x.kind, f) && x.kind === f) || s.stations.find(x => R.does(x.kind, f)); if (!st) throw Error('no station ' + f); p.x = st.x + 0.5; p.z = st.z + (st.z > 4 ? -0.45 : 1.45); (b === 'w' ? R.work : R.grab)(p, st.id, s, none); return st; };
  const free = () => s.stations.find(b => b.kind === R.COUNTER && !b.item), grab = f => { const h = p.item; const st = go(f); if (p.item === h) throw Error('nothing happened at ' + R.nameOf(st.kind)); return st; };
  const prep = (raw, where) => { grab(C[raw]); const b = grab(where); go(b, 'w'); tick(3.2); grab(b); const c = free(); grab(c); return c; };
  const heat = (item, where) => { const b = grab(where); for (let i = 0; i < 600 && !R.cooked(b); i++) R.step(s, P, dt, none); return b; };
  let last;
  if (parts & R.TOASTIE || parts & R.SLICED) {
    const t = parts & R.CUT_TOMATO ? prep(R.TOMATO, R.BOARD) : 0; const b = prep(R.BREAD, R.BOARD); grab(b); grab(R.CHEESEBOX); if (t) { grab(t); grab(t); }
    if (parts & R.TOASTIE) { const o = heat(0, R.PRESS); grab(o); } grab(R.RACK);
  } else if (parts & R.BASE) {
    const t = prep(R.TOMATO, R.BOARD), m = parts & R.CUT_MUSHROOM ? prep(R.MUSHROOM, R.BOARD) : 0, b = prep(R.DOUGH, R.ROLLER); grab(b); grab(t); grab(t); if (m) { grab(m); grab(m); } grab(R.CHEESEBOX); if (parts & R.CORN) grab(R.CORNBOX); const o = heat(0, R.OVEN); grab(R.RACK); grab(o);
  } else if (parts & R.RASAM) {
    const g = prep(R.MASALA, R.MORTAR), f = parts & R.FLAVOUR; grab(R.RICEBOX); const c = grab(R.RICECOOKER); grab(g); const pot = grab(R.POT); if (f) { grab(C[f]); grab(pot); } grab(R.TAP); heat(0, R.POT); for (let i = 0; i < 600 && !R.cooked(c); i++) R.step(s, P, dt, none);
    grab(R.RACK); grab(c); grab(pot); if (parts & R.GHEE) grab(R.GHEEBOX); if (pot.n !== 1 || c.n !== 2) fail('portions left', pot.n, c.n);
  } else {
    const t = parts & R.CUT_TOMATO ? prep(R.TOMATO, R.BOARD) : 0, ch = parts & R.FRIES ? prep(R.POTATO, R.BOARD) : 0; let fr, gr; if (parts & R.PATTY) { grab(R.MEATBOX); gr = heat(0, R.GRILL); if (parts & R.FRIES) { grab(gr); gr = free(); grab(gr); } } if (ch) { grab(ch); fr = heat(0, R.FRYER); }
    grab(R.RACK); if (parts & R.BUN) grab(R.BUNBOX); if (gr) grab(gr); if (parts & R.CHEESE) grab(R.CHEESEBOX); if (parts & R.LETTUCE) grab(R.LETTUCEBOX); if (t) grab(t); if (fr) grab(fr);
  }
  if (R.recipeOf(p.item) !== R.RECIPES.findIndex(x => x.parts === parts)) return fail(R.RECIPES[r].name, 'ended up as', p.item, 'not', parts | R.PLATE);
  const t = s.tables[0]; t.st = R.FOOD; s.parties.push({ members: [], table: t.id, st: 'seated', bill: 0, dishes: [1], pat: 30, max: 30, eat: 0 }); s.wants.push({ id: 1, t: t.id, r, done: false }); p.x = t.x + 0.5; p.z = t.z + 1.5; R.grab(p, t.id + R.TABLE, s, none); if (!s.wants[0].done) fail(R.RECIPES[r].name, 'was not accepted at the table');
}
R.RECIPES.forEach((r, i) => { for (const food of r.on) try { cook(food, i); } catch (e) { fail(R.MENUS[food].name, r.name, e.message); } });
// what must not work
const no = (a, b, why) => { if (R.canMerge(a, b)) fail('should not combine:', why); }, ALL = R.BASE | R.CUT_TOMATO | R.CHEESE;
no(R.PLATE, ALL, 'raw pizza on a plate'); no(ALL | R.BAKED, R.CORN, 'corn on a baked pizza'); no(R.PLATE, R.PEPPER, 'pepper on a plate'); no(R.PLATE | R.RICE, R.LEMON, 'lemon on rice'); no(R.PLATE, R.GHEE, 'ghee without rice'); no(R.RAW_PATTY, R.BUN, 'raw patty in a bun'); no(R.RICE, R.GHEE, 'ghee without a plate'); no(R.BUN, R.SLICED, 'bread in a bun'); no(R.CHIPS, R.PLATE, 'raw chips on a plate');
if (R.worksOn(R.BOARD, R.MASALA) || R.worksOn(R.MORTAR, R.TOMATO) || R.worksOn(R.BOARD, R.DOUGH) || !R.worksOn(R.MORTAR, R.MASALA) || !R.worksOn(R.ROLLER, R.DOUGH)) fail('wrong tool for the job');
// the kitchen always has everything, on every day, with every card, for every team; each menu only sells and offers its own things
for (let food = 0; food < 4; food++) for (let n = 1; n <= 4; n++) for (let run = 0; run < 12; run++) {
  const s = R.newState(food), P = team(n); R.startRun(s, P, 1, food); if (R.blocked(s)) fail(R.MENUS[food].name, n, 'day 1', R.blocked(s).text);
  for (let d = 1; d < 10; d++) {
    s.phase = R.DAY; s.toCome = 0; s.parties = []; s.guests = []; s.endT = 9; s.hearts = 3; R.step(s, P, dt, none);
    if (s.phase === R.CARD) { for (const o of s.choices) { const c = R.CARDS[o.id]; if (c.dish && !R.RECIPES[c.dish].on.includes(food)) fail('card from another menu', c.name); } for (const p of P.values()) R.vote(p, 1 + run % s.choices.length, s); for (let i = 0; i < 90; i++) R.step(s, P, dt, none); }
    if (s.phase !== R.PREP) fail('no preparation time', s.phase); if (R.blocked(s)) fail(R.MENUS[food].name, n, 'day', s.day, R.blocked(s).text);
    for (const o of s.offers) if (R.BLUEPRINTS[o.id].on && !R.BLUEPRINTS[o.id].on.includes(food)) fail('shop sells for another menu', R.BLUEPRINTS[o.id].name);
  }
}
// tips: faster service is never worth less, slow service gets nothing, and what customers pay really arrives
{
  const at = v => ({ wait: { queue: v, order: v, food: v * 2, n: 2 } }); let was = -1; for (let v = 0; v <= 1.0001; v += 0.05) { const t = R.tipShare(R.service(at(v))); if (t < was) fail('tip went down with better service', v); was = t; }
  if (R.tipShare(R.service(at(0.2))) !== 0 || Math.abs(was - R.T.tip.max) > 1e-9 || R.starsOf(1) !== 3 || R.starsOf(0.1) !== 0 || Math.abs(R.T.tip.queue + R.T.tip.order + R.T.tip.food - 1) > 1e-9) fail('tip limits');
  const run = left => { const s = R.newState(0), P = team(1), p = P.get(0), seen = []; R.startRun(s, P); s.toCome = 1; s.arrive = [0]; const e = (k, id, v) => { if (k === 'paid') seen.push(v); }, t = () => s.tables.find(t => t.st !== R.FREE), use = () => { const q = s.parties[0]; q.pat = q.max * left; p.x = t().x + 0.5; p.z = t().z + 1.5; R.grab(p, t().id + R.TABLE, s, e); };
    for (let i = 0; i < 1500 && t()?.st !== R.ORDER; i++) R.step(s, P, dt, e); use(); p.item = R.RECIPES[s.wants[0].r].parts | R.PLATE; use(); for (let i = 0; i < 600 && !seen.length; i++) R.step(s, P, dt, e); if (s.money !== seen[0][0] + seen[0][1] || s.tips !== seen[0][1]) fail('money and tips do not add up', s.money, s.tips, seen[0]); return seen[0]; };
  const quick = run(1), slow = run(0.1); if (quick[0] !== slow[0] || quick[1] <= slow[1] || slow[1] !== 0 || quick[2] !== 3) fail('quick and slow service', quick, slow);
}
// pressing anything anywhere never breaks the game
for (let run = 0; run < 400; run++) {
  const s = R.newState(run % 4), P = team(2); R.startRun(s, P, 1 + run % 7, run % 4); s.hearts = 99; for (const p of P.values()) R.ready(p, true, s, none);
  for (let i = 0; i < 500; i++) { for (const p of P.values()) { const l = [...s.stations.map(b => b.id), ...s.tables.map(t => t.id + 100)], id = l[Math.floor(Math.random() * l.length)], c = R.targetPos(id, s); if (!p.work && c) { p.x = c.x; p.z = c.z + 0.95; (Math.random() < 0.75 ? R.grab : R.work)(p, id, s, none); R.why(p, id, s); if (p.item < 0 || !Number.isInteger(p.item)) fail('strange item', p.item); } } for (let k = 0; k < 6; k++) R.step(s, P, dt, none); }
}
console.log(bad ? `${bad} FAILED` : `ALL GOOD · ${R.RECIPES.length} dishes on ${R.MENUS.length} menus`); process.exit(bad ? 1 : 0);
