// Short Order: all the rules, with no drawing, so the same code runs in the game and in the balance tests.
// Units are metres; one kitchen tile is 1 x 1. x runs left to right, z from the back wall towards the camera.

// ================= Tuning =================
export const T = {
  hearts: 3, maxHearts: 5,
  speed: 4.3, reach: 0.72, tableReach: 1.15,
  chop: 2.0, wash: 1.9,                       // seconds of work
  toast: 5.5, burn: 8,                        // the press: seconds to toast, then seconds until it burns
  plates: 4, tables: 3,                       // at the start of a run; teams of 3 or 4 get one more of each per extra player over 2
  patience: { queue: 64, order: 30, food: 52 },   // seconds a party waits: for a table, to order, for food
  patDay: 0.035, patMin: 0.6,                 // patience shrinks by 3.5% a day, down to 60%
  servedBonus: 0.3,                           // patience given back when one of several dishes arrives
  eat: 5,
  parties: 3.6, partiesDay: 0.8,              // parties on a day: start, and added per day…
  perPlayer: 0.25,                            // …times 1 + this for every extra player
  dayS: 60, dayPlus: 5, dayMax: 110,          // seconds over which a day's customers arrive
  pairDay: 3, pairMax: 0.85,                  // parties of two start on this day; largest share of them
  doubleDay: 6, doubleMax: 0.35,              // from this day a person may order two dishes
  pickS: 20,
};
export const LOBBY = 0, DAY = 1, PICK = 2, OVER = 3;

// ================= Food =================
// Anything you can carry is a set of flags, so a dish is simply its parts added together.
export const BREAD = 1, SLICED = 2, CHEESE = 4, TOMATO = 8, CUT_TOMATO = 16, TOASTIE = 32, BURNT = 64, PLATE = 256, DIRTY = 512;
// from: the day a dish joins the menu. slow: how much longer customers wait for it.
export const RECIPES = [
  { name: 'Cheese sandwich', parts: SLICED | CHEESE, price: 12, from: 1, slow: 1, how: 'chop bread, add cheese, put it on a plate' },
  { name: 'Tomato sandwich', parts: SLICED | CHEESE | CUT_TOMATO, price: 17, from: 2, slow: 1.3, how: 'chop bread, add cheese, add chopped tomato, put it on a plate' },
  { name: 'Toastie', parts: TOASTIE, price: 18, from: 3, slow: 1.4, how: 'put a cheese sandwich in the press, take it out before it burns, put it on a plate' },
];
export const PROCESS = { [BREAD]: { to: SLICED, verb: 'Chop' }, [TOMATO]: { to: CUT_TOMATO, verb: 'Chop', time: 0.7 } };     // what the process button does on a board
export const TOAST = { [SLICED | CHEESE]: TOASTIE };                     // what the press does by itself
export const menu = day => RECIPES.map((r, i) => i).filter(i => RECIPES[i].from <= day);
const RAW = BREAD | TOMATO | BURNT | DIRTY;                             // never part of a dish
const fits = food => RECIPES.some(r => (food & ~r.parts) === 0);
export const canMerge = (a, b) => !!a && !!b && !(a & b) && !((a | b) & RAW) && fits((a | b) & ~PLATE);
export const recipeOf = item => item & PLATE ? RECIPES.findIndex(r => r.parts === (item & ~PLATE)) : -1;

// ================= The room =================
export const W = 16, H = 9;
export const COUNTER = 0, BREADBOX = 1, CHEESEBOX = 2, BOARD = 3, SINK = 4, RACK = 5, BIN = 6, TOMATOBOX = 7, PRESS = 8;
const CRATES = { [BREADBOX]: [BREAD, 'bread'], [CHEESEBOX]: [CHEESE, 'cheese'], [TOMATOBOX]: [TOMATO, 'tomato'] };
const st = (kind, ...cells) => cells.map(([x, z]) => ({ kind, x: x + 0.5, z: z + 0.5 }));
export const STATIONS = [
  ...st(BREADBOX, [0, 0]), ...st(CHEESEBOX, [1, 0]), ...st(COUNTER, [2, 0]), ...st(BOARD, [3, 0]), ...st(COUNTER, [4, 0], [5, 0]),
  ...st(COUNTER, [2, 4], [3, 4]),                                       // island
  ...st(BIN, [0, 8]), ...st(COUNTER, [1, 8]), ...st(SINK, [2, 8]), ...st(RACK, [3, 8]), ...st(COUNTER, [4, 8], [5, 8]),
  ...st(COUNTER, [6, 0], [6, 3], [6, 4], [6, 5], [6, 8]),               // pass between kitchen and dining room
];
export const EXTRA_BOARDS = [4, 6], TOMATO_AT = 2, PRESSES = [5, 7];    // counters that turn into something else later in a run
const RACK_I = STATIONS.findIndex(s => s.kind === RACK), SINK_I = STATIONS.findIndex(s => s.kind === SINK);
export const TABLES = [[9.5, 4.5], [13.2, 1.5], [9.5, 7.5], [13.2, 4.5], [9.5, 1.5], [13.2, 7.5]].map(([x, z]) => ({ x, z }));
export const SEAT = 0.95, DOOR = { x: W, z: 4.5 }, TABLE = 100;         // tables are targets 100, 101, …
export const FREE = 0, COMING = 1, ORDER = 2, FOOD = 3, EAT = 4, CLEAR = 5;
const spot = i => ({ x: W + 1.15, z: 4.4 - i * 1.0 }), QUEUE = 5;
export function obstacles(tables) {
  const o = STATIONS.map(s => ({ x: s.x, z: s.z, hx: 0.5, hz: 0.5 }));
  for (let i = 0; i < tables; i++) { const t = TABLES[i]; o.push({ x: t.x, z: t.z, hx: 0.5, hz: 0.5 }, { x: t.x - SEAT, z: t.z, r: 0.27 }, { x: t.x + SEAT, z: t.z, r: 0.27 }); }
  return o;
}

// ================= Upgrades =================
export const UPGRADES = [
  { id: 'table',  name: 'Another table',   text: 'Seat one more group',                  max: 3 },
  { id: 'knife',  name: 'Sharper knives',  text: 'Chop 30% faster',                      max: 3 },
  { id: 'sponge', name: 'Better sponge',   text: 'Wash 30% faster',                      max: 3 },
  { id: 'chairs', name: 'Comfy chairs',    text: 'Customers wait 15% longer',            max: 3 },
  { id: 'plates', name: 'More plates',     text: 'Two extra plates',                     max: 3 },
  { id: 'shoes',  name: 'Running shoes',   text: 'Everyone moves 10% faster',            max: 3 },
  { id: 'board',  name: 'Extra board',     text: 'One more chopping board',              max: 2 },
  { id: 'heart',  name: 'Good reviews',    text: 'Get one heart back',                   max: 99 },
  { id: 'washer', name: 'Dishwasher',      text: 'The sink slowly washes by itself',     max: 1 },
  { id: 'press',  name: 'Second press',    text: 'Toast two at once',                    max: 1, from: 3 },
  { id: 'timer',  name: 'Press timer',     text: 'Toasties take twice as long to burn',  max: 1, from: 3 },
];
const up = (s, id) => s.ups[UPGRADES.findIndex(u => u.id === id)].n;

// ================= A run =================
export const newState = () => ({ phase: LOBBY, day: 1, hearts: T.hearts, money: 0, left: 0, toCome: 0, spd: T.speed, tableN: T.tables, news: 0,
  stations: STATIONS.map((s, id) => ({ id, kind: s.kind, item: 0, n: 0, prog: 0 })),
  tables: TABLES.map((t, id) => ({ id, st: FREE, pat: 0, dirty: 0 })),
  wants: [], guests: [], offers: [], ups: UPGRADES.map((u, id) => ({ id, n: 0 })),
  parties: [], nextId: 1, spawnT: 0, gap: 0, endT: 0, bothered: false, served: 0, lost: 0 });
export const resetPlayer = p => Object.assign(p, { x: 1.5 + p.slot * 1.1, z: 2.4, ry: 0, item: 0, n: 0, work: 0, vote: 0 });

export function partiesOn(day, players) { return Math.round((T.parties + T.partiesDay * (day - 1)) * (1 + T.perPlayer * (players - 1))); }
export function startRun(s, players, day = 1) { Object.assign(s, newState(), { day }); startDay(s, players); }
const extraBoards = (s, players) => Math.min(EXTRA_BOARDS.length, (players > 2 ? 1 : 0) + up(s, 'board'));     // teams of 3 or 4 start with two boards
function startDay(s, players) {
  const list = [...players.values()];
  s.phase = DAY; s.wants = []; s.guests = []; s.parties = []; s.offers = []; s.endT = 0;
  s.pairFrom = Math.max(1, T.pairDay - (list.length - 1));               // bigger teams see groups sooner
  s.toCome = partiesOn(s.day, list.length); s.gap = Math.min(T.dayMax, T.dayS + T.dayPlus * (s.day - 1)) / s.toCome; s.spawnT = 2;
  s.spd = T.speed * (1 + 0.1 * up(s, 'shoes')); s.tableN = Math.min(TABLES.length, T.tables + Math.max(0, list.length - 2) + up(s, 'table'));
  s.stations.forEach((x, i) => { x.item = x.n = x.prog = 0; x.kind = STATIONS[i].kind; });
  for (let i = 0; i < extraBoards(s, list.length); i++) s.stations[EXTRA_BOARDS[i]].kind = BOARD;
  if (RECIPES[1].from <= s.day) s.stations[TOMATO_AT].kind = TOMATOBOX;
  if (RECIPES[2].from <= s.day) for (let i = 0; i <= up(s, 'press'); i++) s.stations[PRESSES[i]].kind = PRESS;
  s.stations[RACK_I].n = T.plates + Math.max(0, list.length - 2) + 2 * up(s, 'plates');
  for (const t of s.tables) Object.assign(t, { st: FREE, pat: 0, dirty: 0 });
  for (const p of list) resetPlayer(p);
}

// ================= What a player is facing =================
const boxDist = (p, c) => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - 0.5), Math.max(0, Math.abs(p.z - c.z) - 0.5));
export const targetPos = id => id >= TABLE ? TABLES[id - TABLE] : STATIONS[id];
export function target(p, s) {               // the station or table in front of a player, or -1
  let best = -1, score = 1e9;
  const look = (id, c, reach) => {
    const d = boxDist(p, c); if (d > reach) return;
    const l = Math.hypot(c.x - p.x, c.z - p.z) || 1, facing = ((c.x - p.x) * Math.sin(p.ry) + (c.z - p.z) * Math.cos(p.ry)) / l;
    const v = d + (1 - facing) * 0.45 + l * 0.15; if (v < score) { score = v; best = id; }
  };
  STATIONS.forEach((c, i) => look(i, c, T.reach));
  for (let i = 0; i < s.tableN; i++) look(TABLE + i, TABLES[i], T.tableReach);
  return best;
}
const near = (p, id, extra = 0) => boxDist(p, targetPos(id)) <= (id >= TABLE ? T.tableReach : T.reach) + extra;

// ================= The two buttons =================
// Works out what the pick-up button would do. Every device calls it to label the button; the host also calls run().
export function grabPlan(p, id, s) {
  const plan = (label, run) => ({ label, run });
  if (id < 0) return null;
  const hold = p.item;
  if (id >= TABLE) {
    const t = s.tables[id - TABLE];
    if (!t || t.id >= s.tableN) return null;
    if (t.st === ORDER) return plan('Take order', e => takeOrder(s, t, p, e));
    if (t.st === FOOD && recipeOf(hold) >= 0) {
      const w = s.wants.find(w => w.t === t.id && !w.done && w.r === recipeOf(hold));
      if (w) return plan('Serve', e => serve(s, t, w, p, e));
    }
    if (t.st === CLEAR && t.dirty && (!hold || (hold === DIRTY && p.n < 4))) return plan('Clear', e => {
      const n = Math.min(t.dirty, 4 - (hold ? p.n : 0)); p.item = DIRTY; p.n = (hold ? p.n : 0) + n; t.dirty -= n; if (!t.dirty) t.st = FREE; e('pick', t.id + TABLE);
    });
    return null;
  }
  const b = s.stations[id], put = (item, n = 0) => { p.item = item; p.n = n; };
  if (CRATES[b.kind]) {
    const [it, name] = CRATES[b.kind];
    if (!hold) return plan(`Take ${name}`, e => { put(it); e('pick', id); });
    if (canMerge(hold, it)) return plan(`Add ${name}`, e => { put(hold | it); e('add', id); });
    return hold === it ? plan('Put back', e => { put(0); e('put', id); }) : null;
  }
  if (b.kind === RACK) {
    if (b.n < 1) return null;
    if (!hold) return plan('Take plate', e => { b.n--; put(PLATE); e('pick', id); });
    if (canMerge(hold, PLATE)) return plan('Plate it', e => { b.n--; put(hold | PLATE); e('add', id); });
    return hold === PLATE ? plan('Put back', e => { b.n++; put(0); e('put', id); }) : null;
  }
  if (b.kind === SINK) return hold === DIRTY ? plan('Put in sink', e => { b.n += p.n; put(0); e('put', id); }) : null;
  if (b.kind === BIN) return hold && hold !== PLATE && hold !== DIRTY ? plan('Throw away', e => { put(hold & PLATE); e('bin', id); }) : null;
  if (b.kind === PRESS) {
    if (!b.item) return TOAST[hold] ? plan('Toast it', e => { b.item = hold; b.prog = 0; put(0); e('press', id); }) : null;
    if (TOAST[b.item]) return null;                                      // still toasting
    if (!hold) return plan('Take out', e => { put(b.item); b.item = b.prog = 0; e('pick', id); });
    return hold === PLATE && b.item === TOASTIE ? plan('Plate it', e => { put(hold | b.item); b.item = b.prog = 0; e('add', id); }) : null;
  }
  // counters and boards hold one thing
  if (!hold) return b.item ? plan('Pick up', e => { put(b.item, b.n); b.item = b.n = b.prog = 0; e('pick', id); }) : null;
  if (!b.item) return plan('Put down', e => { b.item = hold; b.n = p.n; b.prog = 0; put(0); e('put', id); });
  if (!canMerge(hold, b.item)) return null;
  return hold & PLATE ? plan('Plate it', e => { put(hold | b.item); b.item = b.prog = 0; e('add', id); })
                      : plan('Add', e => { b.item |= hold; b.prog = 0; put(0); e('add', id); });
}
export function workPlan(p, id, s) {         // what the process button would do
  const b = id >= 0 && id < TABLE ? s.stations[id] : null;
  if (!b) return null;
  if (b.kind === BOARD && PROCESS[b.item]) return PROCESS[b.item].verb;
  if (b.kind === SINK && b.n > 0) return 'Wash';
  return null;
}
export function grab(p, id, s, emit) {
  if (s.phase !== DAY || !near(p, id, 0.9)) return;
  const plan = grabPlan(p, id, s); if (!plan) return;
  p.work = 0; plan.run(emit);
}
export function work(p, id, s) { if (s.phase === DAY && near(p, id, 0.9) && workPlan(p, id, s)) p.work = id + 1; }

// ================= Customers =================
const patience = (s, kind) => T.patience[kind] * Math.max(T.patMin, 1 - T.patDay * (s.day - 1)) * (1 + 0.15 * up(s, 'chairs'));
function pickDish(s) {                        // a dish that is new today comes up twice as often
  const list = menu(s.day).flatMap(i => RECIPES[i].from === s.day ? [i, i] : [i]); return list[Math.floor(Math.random() * list.length)];
}
function takeOrder(s, t, p, emit) {
  const party = s.parties.find(x => x.table === t.id); if (!party) return;
  for (const g of party.members) for (let k = party.dishes[party.members.indexOf(g)]; k > 0; k--) s.wants.push({ id: s.nextId = s.nextId % 65535 + 1, t: t.id, r: pickDish(s), done: false });
  t.st = FOOD; const mine = s.wants.filter(w => w.t === t.id);
  party.max = party.pat = patience(s, 'food') * Math.max(...mine.map(w => RECIPES[w.r].slow)) * (1 + 0.2 * (mine.length - 1)); emit('order', t.id + TABLE);
}
function serve(s, t, w, p, emit) {
  const party = s.parties.find(x => x.table === t.id);
  w.done = true; p.item = p.n = 0; s.served++;
  const pay = RECIPES[w.r].price + Math.round(6 * party.pat / party.max); party.bill += pay;
  party.pat = Math.min(party.max, party.pat + party.max * T.servedBonus); emit('serve', t.id + TABLE);
  if (s.wants.every(x => x.t !== t.id || x.done)) { t.st = EAT; party.eat = T.eat; }
}
const pairChance = s => s.day < s.pairFrom ? 0 : Math.min(T.pairMax, 0.3 + 0.08 * (s.day - s.pairFrom));
function spawnParty(s) {
  const d = s.day, two = Math.random() < pairChance(s);
  const party = { members: [], table: -1, st: 'queue', bill: 0, eat: 0, dishes: [] };
  party.max = party.pat = patience(s, 'queue');
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const g = { id: s.nextId = s.nextId % 65535 + 1, x: W + 1.15 + i * 0.7, z: -2.2, ry: 0, look: Math.floor(Math.random() * 64), sit: false, eat: false, mad: false, pat: 0, path: [] };
    party.members.push(g); s.guests.push(g);
    party.dishes.push(d >= T.doubleDay && Math.random() < Math.min(T.doubleMax, 0.12 + 0.05 * (d - T.doubleDay)) ? 2 : 1);
  }
  s.parties.push(party); s.toCome--;
}
const lane = z => z > 6 ? 6 : 3;             // the free row customers walk along to reach a table
function walk(g, dt) {
  const w = g.path[0]; if (!w) return true;
  const dx = w[0] - g.x, dz = w[1] - g.z, d = Math.hypot(dx, dz), v = 2.7 * dt;
  if (d <= v) { g.x = w[0]; g.z = w[1]; g.path.shift(); return !g.path.length; }
  g.x += dx / d * v; g.z += dz / d * v; g.ry = Math.atan2(dx, dz); return false;
}
function leave(s, party, mad, emit) {
  const t = s.tables[party.table];
  if (t) {
    const plates = s.wants.filter(w => w.t === t.id && w.done).length; s.wants = s.wants.filter(w => w.t !== t.id);
    t.dirty = plates; t.st = plates ? CLEAR : FREE; t.pat = 0;
  }
  for (const g of party.members) {
    Object.assign(g, { sit: false, eat: false, mad, pat: 0 });
    g.path = t ? [[g.x, lane(TABLES[t.id].z)], [15.3, lane(TABLES[t.id].z)], [15.3, 4.5], [W + 1.9, 4.5], [W + 1.9, 11]] : [[W + 1.9, g.z], [W + 1.9, 11]];
  }
  party.st = 'gone';
  if (mad) { s.hearts--; s.lost++; emit('mad', t ? t.id + TABLE : -2); }
  else { s.money += party.bill; emit('paid', t.id + TABLE, party.bill); }
}

// ================= One step (host only) =================
export function step(s, players, dt, emit) {
  if (s.phase === PICK) return stepPick(s, players, dt, emit);
  if (s.phase !== DAY) return;
  // work at boards and the sink; two people at one board are twice as fast
  for (const p of players.values()) {
    if (!p.work) continue;
    const id = p.work - 1, b = s.stations[id];
    if (!near(p, id, 0.15) || !workPlan(p, id, s)) { p.work = 0; continue; }
    if (b.kind === BOARD) {
      b.prog += dt / T.chop / (PROCESS[b.item].time || 1) * (1 + 0.3 * up(s, 'knife'));
      if (b.prog >= 1) { b.item = PROCESS[b.item].to; b.prog = 0; p.work = 0; emit('chopped', id); }
    } else washing(s, b, dt / T.wash * (1 + 0.3 * up(s, 'sponge')), emit);
  }
  for (const b of s.stations) {                // presses work by themselves: first it toasts, then it burns
    if (b.kind !== PRESS || !b.item || b.item === BURNT) continue;
    const done = TOAST[b.item]; b.prog += dt / (done ? T.toast : T.burn * (1 + up(s, 'timer')));
    if (b.prog >= 1) { b.prog = 0; b.item = done || BURNT; emit(done ? 'toasted' : 'burnt', b.id); }
  }
  const sink = s.stations[SINK_I]; if (sink.n && up(s, 'washer')) washing(s, sink, dt / 6, emit);

  // new customers
  const queue = s.parties.filter(p => p.st === 'queue');
  s.spawnT -= dt;
  if (s.toCome > 0 && s.spawnT <= 0) { if (queue.length < QUEUE) { spawnParty(s); s.spawnT = s.gap * (0.75 + Math.random() * 0.5); } else s.spawnT = 1; }
  // the first in line takes a free, clean table
  if (queue.length && queue[0].members.every(g => g.z > 0)) {
    const free = s.tables.filter(t => t.id < s.tableN && t.st === FREE);
    if (free.length) {
      const t = free[Math.floor(Math.random() * free.length)], party = queue.shift(), c = TABLES[t.id];
      Object.assign(t, { st: COMING, pat: 0 }); Object.assign(party, { st: 'walk', table: t.id });
      party.members.forEach((g, i) => { const sx = c.x + (i ? SEAT : -SEAT); g.pat = 0; g.path = [[W + 1.15, 4.5], [15.3, 4.5], [15.3, lane(c.z)], [sx, lane(c.z)], [sx, c.z]]; });
    }
  }
  queue.forEach((party, i) => party.members.forEach((g, k) => { const q = spot(i); g.path = [[q.x + k * 0.7, q.z]]; }));
  for (const party of [...s.parties]) {
    let there = true; for (const g of party.members) { if (!walk(g, dt)) there = false; }
    if (party.st === 'gone') { if (there) { s.guests = s.guests.filter(g => !party.members.includes(g)); s.parties.splice(s.parties.indexOf(party), 1); } continue; }
    if (party.st === 'queue') {
      party.pat -= dt; party.members[0].pat = Math.max(0.004, party.pat / party.max);
      for (const g of party.members) if (!g.path.length) g.ry = -Math.PI / 2;
    } else if (party.st === 'walk') {
      if (there) { party.st = 'seated'; party.members.forEach((g, i) => { g.sit = true; g.ry = i ? -Math.PI / 2 : Math.PI / 2; }); s.tables[party.table].st = ORDER; party.max = party.pat = patience(s, 'order'); emit('sat', party.table + TABLE); }
      continue;
    } else {
      const t = s.tables[party.table];
      if (t.st === EAT) { t.pat = 0; for (const g of party.members) g.eat = true; if ((party.eat -= dt) <= 0) leave(s, party, false, emit); continue; }
      party.pat -= dt; t.pat = Math.max(0, party.pat / party.max);
    }
    if (party.pat <= 0) leave(s, party, true, emit);
  }
  if (s.hearts <= 0) { s.hearts = 0; s.phase = OVER; emit('over', -2); return; }
  if (!s.toCome && s.parties.every(p => p.st === 'gone') && (s.endT += dt) > 1.6) endDay(s, players, emit);
}
function washing(s, b, amount, emit) { b.prog += amount; if (b.prog >= 1) { b.prog = 0; b.n--; s.stations[RACK_I].n++; emit('washed', RACK_I); } }
function endDay(s, players, emit) {
  s.phase = PICK; s.left = T.pickS;
  const pool = UPGRADES.map((u, id) => id).filter(id => (UPGRADES[id].id !== 'table' || s.tableN < TABLES.length) && (UPGRADES[id].id !== 'board' || extraBoards(s, players.size) < EXTRA_BOARDS.length) && s.day + 1 >= (UPGRADES[id].from || 0)).filter(id => UPGRADES[id].id === 'heart' ? s.hearts < T.maxHearts : s.ups[id].n < UPGRADES[id].max);
  s.offers = []; while (s.offers.length < 3 && pool.length) s.offers.push({ id: pool.splice(Math.floor(Math.random() * pool.length), 1)[0] });
  for (const p of players.values()) Object.assign(p, { vote: 0, work: 0 });
  emit('dayend', -2);
}
export function vote(p, n, s) { if (s.phase === PICK && Number.isInteger(n) && n >= 1 && n <= s.offers.length) p.vote = n; }
function stepPick(s, players, dt, emit) {
  s.left = Math.max(0, s.left - dt);
  const list = [...players.values()];
  if (list.every(p => p.vote) && s.left > 1.2) s.left = 1.2;            // everyone chose: a moment to see the result
  if (s.left > 0) return;
  const votes = s.offers.map((o, i) => list.filter(p => p.vote === i + 1).length), top = Math.max(...votes);
  const win = s.offers.filter((o, i) => votes[i] === top), id = win[Math.floor(Math.random() * win.length)].id;   // ties are settled by chance
  s.ups[id].n++; if (UPGRADES[id].id === 'heart') s.hearts = Math.min(T.maxHearts, s.hearts + 1);
  s.day++; startDay(s, players); emit('upgrade', id);
}
