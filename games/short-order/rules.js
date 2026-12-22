// Short Order: all the rules, with no drawing, so the same code runs in the game and in the balance tests.
// The room is a grid of 1 m tiles: x runs left to right, z from the back wall towards the camera. A tile's middle is at +0.5.

// ================= Tuning =================
export const T = {
  hearts: 3, maxHearts: 5,
  speed: 4.3, reach: 0.72, tableReach: 1.35,
  chop: 2.0, wash: 1.9, research: 12,         // seconds of work
  toast: 5.5, burn: 8,                        // a press: seconds to toast, then seconds until it burns
  grab: 0.8,                                  // seconds a grabber needs per move
  plates: 4,                                  // at the start of a run; one more for each player over 2
  patience: { queue: 64, order: 30, food: 52 },   // seconds a party waits: for a table, to order, for food
  patDay: 0.035, patMin: 0.6,                 // patience shrinks by 3.5% a day, down to 60%
  servedBonus: 0.3,                           // patience given back when one of several dishes arrives
  eat: 5,
  parties: 3.6, partiesDay: 1.0, partiesLate: 0.05,   // parties on a day: start, added per day, and extra growth later on…
  perPlayer: 0.25,                            // …times 1 + this for every extra player
  dayS: 60, dayPlus: 5, dayMax: 110,          // seconds over which a day's customers arrive
  pairDay: 3, pairMax: 0.85,                  // parties of two start on this day; largest share of them
  doubleDay: 6, doubleMax: 0.35,              // from this day a person may order two dishes
  offers: 4, reroll: 10,                      // blueprints a day; price of new ones, which goes up by the same amount each time
  upgraded: 0.04,                             // chance per day that a blueprint in the shop is already an upgraded one
  cardEvery: 3, voteS: 25, readyS: 20,        // a card after every 3rd day; seconds to vote; countdown once half the team is ready
};
export const LOBBY = 0, DAY = 1, CARD = 2, OVER = 3, PREP = 4;

// ================= Food =================
// Anything you can carry is a set of flags, so a dish is simply its parts added together.
export const BREAD = 1, SLICED = 2, CHEESE = 4, TOMATO = 8, CUT_TOMATO = 16, TOASTIE = 32, BURNT = 64, PLATE = 256, DIRTY = 512;
// from: the day a dish joins the menu (99: only through a card). slow: how much longer customers wait for it.
export const RECIPES = [
  { name: 'Cheese sandwich', parts: SLICED | CHEESE, price: 12, from: 1, slow: 1, how: 'chop bread, add cheese, put it on a plate' },
  { name: 'Tomato sandwich', parts: SLICED | CHEESE | CUT_TOMATO, price: 17, from: 2, slow: 1.3, how: 'chop bread, add cheese, add chopped tomato, put it on a plate' },
  { name: 'Toastie', parts: TOASTIE, price: 18, from: 3, slow: 1.4, how: 'put a cheese sandwich in the press, take it out before it burns, put it on a plate' },
  { name: 'Tomato salad', parts: CUT_TOMATO, price: 9, from: 99, slow: 1, how: 'put chopped tomato on a plate' },
  { name: 'Caprese', parts: CHEESE | CUT_TOMATO, price: 14, from: 99, slow: 1.1, how: 'put cheese and chopped tomato on a plate' },
  { name: 'Tomato toastie', parts: TOASTIE | CUT_TOMATO, price: 25, from: 99, slow: 1.6, how: 'put a tomato sandwich in the press, then on a plate' },
];
export const PROCESS = { [BREAD]: { to: SLICED, time: 1 }, [TOMATO]: { to: CUT_TOMATO, time: 0.7 } };     // what chopping does
export const TOAST = { [SLICED | CHEESE]: TOASTIE, [SLICED | CHEESE | CUT_TOMATO]: TOASTIE | CUT_TOMATO };  // what a press does
const RAW = BREAD | TOMATO | BURNT | DIRTY;                             // never part of a dish
const fits = food => RECIPES.some(r => (food & ~r.parts) === 0);
export const canMerge = (a, b) => !!a && !!b && !(a & b) && !((a | b) & RAW) && fits((a | b) & ~PLATE);
export const recipeOf = item => item & PLATE ? RECIPES.findIndex(r => r.parts === (item & ~PLATE)) : -1;

// ================= Furniture =================
export const W = 16, H = 9, DOOR = { x: 15, z: 4 };                     // the door mat stays free
export const COUNTER = 0, BREADBOX = 1, CHEESEBOX = 2, BOARD = 3, SINK = 4, RACK = 5, BIN = 6, TOMATOBOX = 7, PRESS = 8, FASTBOARD = 9, CHOPPER = 10, RAPID = 11,
  POWERSINK = 12, WASHER = 13, SAFEPRESS = 14, TURBOPRESS = 15, BENCH = 16, GRABBER = 17, DESK = 18, TABLE_KIND = 30, FANCY_KIND = 31;
export const CRATES = { [BREADBOX]: [BREAD, 'bread'], [CHEESEBOX]: [CHEESE, 'cheese'], [TOMATOBOX]: [TOMATO, 'tomato'] };
export const CHOP = { [BOARD]: 1, [FASTBOARD]: 2 }, AUTOCHOP = { [CHOPPER]: 0.5, [RAPID]: 1 };          // chopping speed: by hand, and by itself
export const WASH = { [SINK]: 1, [POWERSINK]: 2, [WASHER]: 1 }, AUTOWASH = { [WASHER]: 0.45 };
export const PRESSES = { [PRESS]: { fast: 1, burn: 1 }, [SAFEPRESS]: { fast: 0.75, burn: 0 }, [TURBOPRESS]: { fast: 2, burn: 1.4 } };
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];                 // a grabber's output side: back, right, front, left
export const isTable = kind => kind === TABLE_KIND || kind === FANCY_KIND;
export const TABLE = 100, TILE = 200;                                   // targets: 0-99 appliances, 100-199 tables, 200+ a floor tile
export const FREE = 0, COMING = 1, ORDER = 2, FOOD = 3, EAT = 4, CLEAR = 5;
const START = [[BREADBOX, 0, 0], [CHEESEBOX, 1, 0], [COUNTER, 2, 0], [BOARD, 3, 0], [COUNTER, 4, 0], [COUNTER, 5, 0], [COUNTER, 2, 4], [COUNTER, 3, 4], [BIN, 0, 8], [COUNTER, 1, 8],
  [SINK, 2, 8], [RACK, 3, 8], [COUNTER, 4, 8], [COUNTER, 5, 8], [COUNTER, 6, 0], [COUNTER, 6, 3], [COUNTER, 6, 4], [COUNTER, 6, 5], [COUNTER, 6, 8]];
const START_TABLES = [[9, 4], [13, 1], [9, 7], [13, 4], [9, 1]];

// ================= Blueprints =================
// kind: furniture you place. fx: works at once. up: what research can turn it into. staple: the shop always has one or two of these.
export const BLUEPRINTS = [
  { name: 'Counter',        kind: COUNTER,    price: 15, staple: 1, text: 'Room to put things down' },
  { name: 'Chopping board', kind: BOARD,      price: 30, staple: 1, up: [2, 3], text: 'One more place to chop' },
  { name: 'Workstation',    kind: FASTBOARD,  price: 60, rare: 1, text: 'Chops twice as fast' },
  { name: 'Chopper',        kind: CHOPPER,    price: 60, up: [4], text: 'Chops by itself, at half speed' },
  { name: 'Rapid chopper',  kind: RAPID,      price: 90, rare: 1, text: 'Chops by itself, at full speed' },
  { name: 'Sink',           kind: SINK,       price: 30, up: [6, 7], text: 'One more place to wash' },
  { name: 'Power sink',     kind: POWERSINK,  price: 60, rare: 1, text: 'Washes twice as fast' },
  { name: 'Dishwasher',     kind: WASHER,     price: 60, rare: 1, text: 'Washes by itself, slowly' },
  { name: 'Press',          kind: PRESS,      price: 40, from: 3, up: [9, 10], text: 'Toast one more at a time' },
  { name: 'Safety press',   kind: SAFEPRESS,  price: 60, rare: 1, from: 3, text: 'Never burns, but a bit slower' },
  { name: 'Turbo press',    kind: TURBOPRESS, price: 60, rare: 1, from: 3, text: 'Twice as fast, but burns sooner' },
  { name: 'Table',          kind: TABLE_KIND, price: 40, staple: 1, up: [12], text: 'Seats one more group' },
  { name: 'Fancy table',    kind: FANCY_KIND, price: 80, rare: 1, text: 'Guests here pay 50% more' },
  { name: 'Waiting bench',  kind: BENCH,      price: 40, max: 2, text: 'The queue waits 35% longer' },
  { name: 'Bread crate',    kind: BREADBOX,   price: 20, text: 'Bread closer to where you need it' },
  { name: 'Cheese crate',   kind: CHEESEBOX,  price: 20, text: 'Cheese closer to where you need it' },
  { name: 'Tomato crate',   kind: TOMATOBOX,  price: 20, from: 2, text: 'Tomatoes closer to where you need them' },
  { name: 'Grabber',        kind: GRABBER,    price: 50, text: 'Moves food from the tile behind it to the tile in front' },
  { name: 'Research desk',  kind: DESK,       price: 50, max: 1, text: 'Work here during the day to upgrade the blueprint you kept' },
  { name: 'Extra plates',   fx: 'plateN',     price: 25, max: 5, staple: 1, text: 'Two more plates' },
  { name: 'Sharp knives',   fx: 'knifeN',     price: 40, max: 3, text: 'Everyone chops 30% faster' },
  { name: 'Running shoes',  fx: 'shoesN',     price: 60, max: 3, text: 'Everyone moves 10% faster' },
  { name: 'Good reviews',   fx: 'heart',      price: 70, text: 'Get one heart back' },
];
const priceOfKind = kind => BLUEPRINTS.find(b => b.kind === kind)?.price ?? 10;
export const nameOf = kind => kind === RACK ? 'Plate rack' : kind === BIN ? 'Bin' : BLUEPRINTS.find(b => b.kind === kind)?.name;

// ================= Cards =================
// good and bad are what the players read. dish: adds that recipe, and like in PlateUp a longer menu brings fewer customers.
export const CARDS = [
  { name: 'Tomato salad',     dish: 3, good: '15% fewer customers', bad: 'New dish: chopped tomato on a plate', from: 2, crowd: 0.85 },
  { name: 'Caprese',          dish: 4, good: '15% fewer customers', bad: 'New dish: cheese and chopped tomato', from: 2, crowd: 0.85 },
  { name: 'Tomato toastie',   dish: 5, good: '15% fewer customers', bad: 'New dish: a tomato sandwich, toasted', from: 3, crowd: 0.85 },
  { name: 'Lunch rush',       good: 'Everyone pays 25% more', bad: 'Half the customers arrive at the same time', pay: 1.25, rush: 1 },
  { name: 'Table for two',    good: '15% fewer groups', bad: 'Many more groups of two', crowd: 0.85, pairs: 0.35 },
  { name: 'Table for one',    good: 'Everyone eats alone', bad: '30% more customers', crowd: 1.3, solo: 1 },
  { name: 'City crowd',       good: 'Everyone pays 40% more', bad: 'Customers are 15% less patient', pay: 1.4, patience: 0.85 },
  { name: 'Regulars',         good: 'Customers are 25% more patient', bad: '20% more customers', crowd: 1.2, patience: 1.25 },
  { name: 'Big appetites',    good: 'Everyone pays 20% more', bad: 'More people order two dishes', pay: 1.2, doubles: 0.25 },
  { name: 'Long lunches',     good: 'Customers are 20% more patient', bad: 'They take twice as long to eat', patience: 1.2, eat: 2 },
];
const cardMul = (s, key) => s.cards.reduce((m, c) => m * (CARDS[c.id][key] ?? 1), 1), cardAdd = (s, key) => s.cards.reduce((m, c) => m + (CARDS[c.id][key] ?? 0), 0);
export const menu = (s, day = s.day) => RECIPES.map((r, i) => i).filter(i => RECIPES[i].from <= day || s.cards.some(c => CARDS[c.id].dish === i));

// ================= A run =================
export const newState = () => ({ phase: LOBBY, day: 1, hearts: T.hearts, money: 0, left: 0, toCome: 0, spd: T.speed, rev: 0, practice: 0, served: 0, lost: 0, reroll: T.reroll, plateN: 0, knifeN: 0, shoesN: 0,
  stations: START.map(([kind, x, z], id) => ({ id, kind, x, z, dir: 2, item: 0, n: 0, prog: 0 })),
  tables: START_TABLES.slice(0, 3).map(([x, z], id) => ({ id, x, z, fancy: false, st: FREE, pat: 0, dirty: 0 })),
  wants: [], guests: [], offers: [], choices: [], cards: [],
  parties: [], nextId: 1, arrive: [], clock: 0, endT: 0, researched: false });
export const resetPlayer = p => Object.assign(p, { x: 1.5 + p.slot * 1.1, z: 2.4, ry: 0, item: 0, n: 0, work: 0, vote: 0, carry: 0, dir: 2, ready: false });
export function startRun(s, players, day = 1) {
  const n = players.size, rev = s.rev; Object.assign(s, newState(), { day, rev: (rev + 1) & 255 });
  for (const p of players.values()) resetPlayer(p);
  if (n > 2) { at(s, 4, 0).kind = BOARD; for (let i = 3; i < Math.min(5, n + 1); i++) s.tables.push({ id: i, x: START_TABLES[i][0], z: START_TABLES[i][1], fancy: false, st: FREE, pat: 0, dirty: 0 }); }     // bigger teams start with more
  for (let d = 2; d <= day; d++) newDishes(s, d);
  if (day > 1) { s.money = 80 * (day - 1); startPrep(s, players); } else startDay(s, players);
}
// Practice: a day with no clock and no patience. Customers come when callCustomer asks, or by themselves once practice is 2 (free practice).
export function startPractice(s, players) { startRun(s, players); Object.assign(s, { practice: 1, toCome: 0, arrive: [], pairFrom: 99 }); }
export function callCustomer(s) { s.toCome = 1; s.arrive = [0]; }
function stepPractice(s, players) {
  if (s.practice === 2 && !s.toCome && s.parties.filter(p => p.st !== 'gone').length < 2) { s.toCome = 1; s.arrive = [s.clock + 3]; }
  const rack = s.stations.find(b => b.kind === RACK); const spare = i => i === PLATE || i === DIRTY;
  if (!rack.n && !s.stations.some(b => spare(b.item) || (WASH[b.kind] && b.n)) && !s.tables.some(t => t.dirty) && ![...players.values()].some(p => p.item & (PLATE | DIRTY))) rack.n = 1;      // never stuck without a plate
}
export const crowd = (s, day = s.day) => (T.parties + T.partiesDay * (day - 1) + T.partiesLate * (day - 1) ** 2) * cardMul(s, 'crowd');
export const partiesOn = (s, players, day = s.day) => Math.max(2, Math.round(crowd(s, day) * (1 + T.perPlayer * (players - 1))));
function startDay(s, players) {
  const list = [...players.values()], n = partiesOn(s, list.length), len = Math.min(T.dayMax, T.dayS + T.dayPlus * (s.day - 1)), rush = cardAdd(s, 'rush');
  Object.assign(s, { phase: DAY, wants: [], guests: [], parties: [], endT: 0, clock: 0, researched: false, toCome: n, spd: T.speed * (1 + 0.1 * s.shoesN), pairFrom: Math.max(1, T.pairDay - (list.length - 1)) });   // bigger teams see groups sooner
  s.arrive = Array.from({ length: n }, (_, i) => rush && i % 2 ? len * (0.42 + 0.16 * Math.random()) : 2 + len * (i + Math.random() * 0.5) / n).sort((a, b) => a - b);
  clean(s); s.stations.find(b => b.kind === RACK).n = T.plates + Math.max(0, list.length - 2) + 2 * s.plateN;
  for (const p of list) Object.assign(p, { item: 0, n: 0, work: 0, vote: 0, ready: false });
}
function clean(s) { for (const b of s.stations) b.item = b.n = b.prog = 0; for (const t of s.tables) Object.assign(t, { st: FREE, pat: 0, dirty: 0 }); }

// ================= The grid =================
export const at = (s, x, z) => s.stations.find(b => b.x === x && b.z === z);
export const tableAt = (s, x, z) => s.tables.find(t => t.z === z && Math.abs(t.x - x) <= 1);          // a table is three tiles: chair, table, chair
const inRoom = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
export const isFree = (s, x, z) => inRoom(x, z) && !at(s, x, z) && !tableAt(s, x, z);
export const canPlace = (s, kind, x, z) => (isTable(kind) ? [x - 1, x, x + 1] : [x]).every(i => isFree(s, i, z) && !(i === DOOR.x && z === DOOR.z));
export const obstacles = s => [...s.stations.map(b => ({ x: b.x + 0.5, z: b.z + 0.5, hx: 0.5, hz: 0.5 })),
  ...s.tables.flatMap(t => [{ x: t.x + 0.5, z: t.z + 0.5, hx: 0.5, hz: 0.5 }, { x: t.x - 0.5, z: t.z + 0.5, r: 0.27 }, { x: t.x + 1.5, z: t.z + 0.5, r: 0.27 }])];
function flood(s) {                           // walking routes from the door: for every free tile, the tile to come from
  const from = new Map([[DOOR.z * W + DOOR.x, -1]]), q = [DOOR.z * W + DOOR.x];
  for (let i = 0; i < q.length; i++) { const x = q[i] % W, z = (q[i] / W) | 0; for (const [a, b] of DIRS) { const k = (z + b) * W + x + a; if (!from.has(k) && isFree(s, x + a, z + b)) { from.set(k, q[i]); q.push(k); } } }
  return from;
}
const beside = (from, x, z) => DIRS.map(([a, b]) => [x + a, z + b]).filter(([a, b]) => inRoom(a, b) && from.has(b * W + a));
export function blocked(s) {                  // what is wrong with this layout, or null
  const from = flood(s), open = f => s.stations.some(b => f(b.kind) && beside(from, b.x, b.z).length);
  for (const t of s.tables) if (!beside(from, t.x - 1, t.z).length || !beside(from, t.x + 1, t.z).length) return { text: "Customers can't reach both chairs of a table", id: t.id + TABLE };
  if (!s.tables.length) return { text: 'You need at least one table', id: -1 };
  const dishes = menu(s), parts = dishes.reduce((a, i) => a | RECIPES[i].parts, 0);
  for (const [f, name, need] of [[k => k === BREADBOX, 'the bread', 1], [k => k === CHEESEBOX, 'the cheese', 1], [k => k === TOMATOBOX, 'the tomatoes', parts & CUT_TOMATO], [k => CHOP[k] || AUTOCHOP[k], 'a chopping board', 1],
    [k => PRESSES[k], 'the press', parts & TOASTIE], [k => k === RACK, 'the plates', 1], [k => WASH[k], 'the sink', 1]]) if (need && !open(f)) { const b = s.stations.find(b => f(b.kind)); return { text: b ? `Nobody can reach ${name}` : `The kitchen is missing ${name}`, id: b ? b.id : -1 }; }
  return null;
}
function route(s, t, side) {                  // a customer's way from the door to a chair
  const from = flood(s), sx = t.x + side; let best = null;
  for (const [x, z] of beside(from, sx, t.z)) { const way = []; for (let k = z * W + x; k >= 0; k = from.get(k)) way.unshift([k % W + 0.5, ((k / W) | 0) + 0.5]); if (!best || way.length < best.length) best = way; }
  return [...(best || [[DOOR.x + 0.5, DOOR.z + 0.5]]), [sx + 0.5, t.z + 0.5]];
}
const newId = list => { for (let i = 0; ; i++) if (!list.some(b => b.id === i)) return i; };
function build(s, kind, x, z, dir = 2) {
  if (isTable(kind)) s.tables.push({ id: newId(s.tables), x, z, fancy: kind === FANCY_KIND, st: FREE, pat: 0, dirty: 0 });
  else s.stations.push({ id: newId(s.stations), kind, x, z, dir, item: 0, n: 0, prog: 0 });
  s.rev = (s.rev + 1) & 255;
}
export function autoPlace(s, kind, near = { x: 4, z: 3 }) {      // put something in the nearest spot that blocks nothing
  const tiles = [], solid = (x, z) => !inRoom(x, z) || at(s, x, z) ? 1 : 0;       // appliances like to stand against a wall or each other; tables like space
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (canPlace(s, kind, x, z)) {
    const touch = DIRS.reduce((n, [a, b]) => n + solid(x + a, z + b), 0), crowd = isTable(kind) ? s.tables.filter(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 3).length * 4 + (x < 8 ? 9 : 0) : touch ? -Math.min(2, touch) * 1.5 : 5; tiles.push([Math.hypot(x - near.x, z - near.z) + crowd, x, z]);
  }
  // how many tiles and appliances nobody can get to; a good spot never adds to that
  const lost = () => { const from = flood(s); let n = 0; for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (isFree(s, x, z) && !from.has(z * W + x)) n++; return n + s.stations.filter(b => !beside(from, b.x, b.z).length).length; };
  tiles.sort((a, b) => a[0] - b[0]); const bad = blocked(s), was = lost();
  for (const [, x, z] of tiles) { build(s, kind, x, z); if ((bad || !blocked(s)) && lost() <= was) return true; (isTable(kind) ? s.tables : s.stations).pop(); }
  s.money += Math.floor(priceOfKind(kind) / 2); return false;       // really no room: sold
}
function newDishes(s, day) {                  // a dish that joins the menu brings what it needs; it takes the place of a counter
  const need = menu(s, day).reduce((a, i) => a | RECIPES[i].parts, 0);
  for (const [kind, on, x] of [[TOMATOBOX, need & CUT_TOMATO, 2], [PRESS, need & TOASTIE, 5]]) {
    if (!on || s.stations.some(b => b.kind === kind || (kind === PRESS && PRESSES[b.kind]))) continue;
    const c = at(s, x, 0)?.kind === COUNTER ? at(s, x, 0) : s.stations.find(b => b.kind === COUNTER); if (c) { c.kind = kind; s.rev = (s.rev + 1) & 255; } else autoPlace(s, kind);
  }
}

// ================= What a player is facing =================
export const targetPos = (id, s) => { const b = id >= TILE ? { x: (id - TILE) % W, z: ((id - TILE) / W) | 0 } : id >= TABLE ? s.tables.find(t => t.id === id - TABLE) : s.stations.find(b => b.id === id); return b && { x: b.x + 0.5, z: b.z + 0.5 }; };
const boxDist = (p, c) => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - 0.5), Math.max(0, Math.abs(p.z - c.z) - 0.5));
export function target(p, s) {               // the appliance, table or floor tile in front of a player, or -1
  if (s.phase === PREP && p.carry) { const x = Math.floor(p.x + Math.sin(p.ry) * 0.95), z = Math.floor(p.z + Math.cos(p.ry) * 0.95); return inRoom(x, z) ? TILE + z * W + x : -1; }
  let best = -1, score = 1e9;
  const look = (id, b, reach) => {
    const c = { x: b.x + 0.5, z: b.z + 0.5 }, d = boxDist(p, c); if (d > reach) return;
    const l = Math.hypot(c.x - p.x, c.z - p.z) || 1, facing = ((c.x - p.x) * Math.sin(p.ry) + (c.z - p.z) * Math.cos(p.ry)) / l;
    const v = d + (1 - facing) * 0.45 + l * 0.15; if (v < score) { score = v; best = id; }
  };
  for (const b of s.stations) look(b.id, b, T.reach); for (const t of s.tables) look(TABLE + t.id, t, T.tableReach);
  return best;
}
function near(p, id, s, extra = 0) { const c = targetPos(id, s); return !!c && boxDist(p, c) <= (id >= TILE ? 1.1 : id >= TABLE ? T.tableReach : T.reach) + extra; }

// ================= The two buttons =================
const plan = (label, run) => ({ label, run });
function prepPlan(p, id, s) {                 // between days: pick furniture up and put it somewhere else
  if (!p.carry) {
    if (id >= TILE) return null;
    if (id >= TABLE) { const t = s.tables.find(t => t.id === id - TABLE); return t ? plan('Pick up', e => { p.carry = (t.fancy ? FANCY_KIND : TABLE_KIND) + 1; s.tables.splice(s.tables.indexOf(t), 1); s.rev = (s.rev + 1) & 255; e('lift', TILE + t.z * W + t.x); }) : null; }
    const b = s.stations.find(b => b.id === id); return b ? plan('Pick up', e => { p.carry = b.kind + 1; p.dir = b.dir; s.stations.splice(s.stations.indexOf(b), 1); s.rev = (s.rev + 1) & 255; e('lift', TILE + b.z * W + b.x); }) : null;
  }
  if (id < TILE) return null;
  const x = (id - TILE) % W, z = ((id - TILE) / W) | 0, kind = p.carry - 1;
  if (canPlace(s, kind, x, z)) return plan('Place', e => { build(s, kind, x, z, p.dir); p.carry = 0; e('drop', id); });
  const b = at(s, x, z); if (b && !isTable(kind)) return plan('Swap', e => { p.carry = b.kind + 1; const d = b.dir; b.kind = kind; b.dir = p.dir; p.dir = d; s.rev = (s.rev + 1) & 255; e('drop', id); });
  return null;
}
// Works out what the pick-up button would do. Every device calls it to label the button; the host also calls run().
export function grabPlan(p, id, s) {
  if (id < 0) return null;
  if (s.phase === PREP) return prepPlan(p, id, s);
  const hold = p.item, put = (item, n = 0) => { p.item = item; p.n = n; };
  if (id >= TABLE) {
    const t = s.tables.find(t => t.id === id - TABLE); if (!t) return null;
    if (t.st === ORDER) return plan('Take order', e => takeOrder(s, t, e));
    if (t.st === FOOD && recipeOf(hold) >= 0) { const w = s.wants.find(w => w.t === t.id && !w.done && w.r === recipeOf(hold)); if (w) return plan('Serve', e => serve(s, t, w, p, e)); }
    if (t.st === CLEAR && t.dirty && (!hold || (hold === DIRTY && p.n < 4))) return plan('Clear', e => { const n = Math.min(t.dirty, 4 - (hold ? p.n : 0)); put(DIRTY, (hold ? p.n : 0) + n); t.dirty -= n; if (!t.dirty) t.st = FREE; e('pick', id); });
    return null;
  }
  const b = s.stations.find(b => b.id === id); if (!b) return null;
  if (CRATES[b.kind]) {
    const [it, name] = CRATES[b.kind];
    if (!hold) return plan(`Take ${name}`, e => { put(it); e('pick', id); });
    if (canMerge(hold, it)) return plan(`Add ${name}`, e => { put(hold | it); e('add', id); });
    return hold === it ? plan('Put back', e => { put(0); e('put', id); }) : null;
  }
  if (b.kind === RACK) {
    if (hold === PLATE) return plan('Put back', e => { b.n++; put(0); e('put', id); });
    if (b.n < 1) return null;
    if (!hold) return plan('Take plate', e => { b.n--; put(PLATE); e('pick', id); });
    return canMerge(hold, PLATE) ? plan('Plate it', e => { b.n--; put(hold | PLATE); e('add', id); }) : null;
  }
  if (WASH[b.kind]) return hold === DIRTY ? plan('Put in sink', e => { b.n += p.n; put(0); e('put', id); }) : null;
  if (b.kind === BIN) return hold && hold !== PLATE && hold !== DIRTY ? plan('Throw away', e => { put(hold & PLATE); e('bin', id); }) : null;
  if (b.kind === BENCH || b.kind === DESK) return null;
  if (PRESSES[b.kind]) {
    if (!b.item) return TOAST[hold] ? plan('Toast it', e => { b.item = hold; b.prog = 0; put(0); e('press', id); }) : null;
    if (TOAST[b.item]) return null;                                      // still toasting
    if (!hold) return plan('Take out', e => { put(b.item); b.item = b.prog = 0; e('pick', id); });
    return hold === PLATE && b.item !== BURNT ? plan('Plate it', e => { put(hold | b.item); b.item = b.prog = 0; e('add', id); }) : null;
  }
  // counters, boards, choppers and grabbers hold one thing
  if (!hold) return b.item ? plan('Pick up', e => { put(b.item, b.n); b.item = b.n = b.prog = 0; e('pick', id); }) : null;
  if (!b.item) return plan('Put down', e => { b.item = hold; b.n = p.n; b.prog = 0; put(0); e('put', id); });
  if (!canMerge(hold, b.item)) return null;
  return hold & PLATE ? plan('Plate it', e => { put(hold | b.item); b.item = b.prog = 0; e('add', id); })
                      : plan('Add', e => { b.item |= hold; b.prog = 0; put(0); e('add', id); });
}
export const keptUp = s => { const o = s.offers.find(o => o.kept); return o && BLUEPRINTS[o.id].up ? o : null; };
export function workPlan(p, id, s) {         // what the process button would do
  if (s.phase === PREP) return p.carry - 1 === GRABBER || (!p.carry && s.stations.find(b => b.id === id)?.kind === GRABBER) ? 'Turn' : null;
  const b = id >= 0 && id < TABLE ? s.stations.find(b => b.id === id) : null; if (!b) return null;
  if (CHOP[b.kind] && PROCESS[b.item]) return 'Chop';
  if (WASH[b.kind] && b.n > 0) return 'Wash';
  if (b.kind === DESK && !s.researched && keptUp(s)) return 'Research';
  return null;
}
export function grab(p, id, s, emit) {
  if ((s.phase !== DAY && s.phase !== PREP) || !near(p, id, s, 0.9)) return;
  const what = grabPlan(p, id, s); if (!what) return;
  p.work = 0; if (s.phase === PREP) p.ready = false; what.run(emit);
}
export function work(p, id, s, emit) {
  if (s.phase === PREP) { if (p.carry - 1 === GRABBER) p.dir = (p.dir + 1) % 4; else { const b = s.stations.find(b => b.id === id); if (b?.kind === GRABBER && near(p, id, s, 0.9)) { b.dir = (b.dir + 1) % 4; emit('turn', id); } } return; }
  if (s.phase === DAY && near(p, id, s, 0.9) && workPlan(p, id, s)) p.work = id + 1;
}

// ================= Between days =================
const owned = (s, kind) => isTable(kind) ? s.tables.filter(t => t.fancy === (kind === FANCY_KIND)).length : s.stations.filter(b => b.kind === kind).length;
function forSale(s) {
  return BLUEPRINTS.map((b, i) => i).filter(i => { const b = BLUEPRINTS[i]; return !b.rare && (b.from || 0) <= s.day && (b.fx === 'heart' ? s.hearts < T.maxHearts : b.fx ? s[b.fx] < b.max : !b.max || owned(s, b.kind) < b.max) && !s.offers.some(o => o.id === i); });
}
function stock(s) {                           // fill the shop: first something basic, then anything
  const kept = s.offers.filter(o => o.kept); s.offers = kept;
  for (let i = 0; i < T.offers; i++) {
    let pool = forSale(s); if (i < 2) pool = pool.filter(i => BLUEPRINTS[i].staple); if (!pool.length) pool = forSale(s); if (!pool.length) break;
    let id = pool[Math.floor(Math.random() * pool.length)]; const u = BLUEPRINTS[id].up;
    if (u && Math.random() < T.upgraded * s.day) id = u[Math.floor(Math.random() * u.length)];
    s.offers.push({ id, price: BLUEPRINTS[id].price, kept: false, sold: false });
  }
}
function startPrep(s, players) {
  Object.assign(s, { phase: PREP, left: 0, reroll: T.reroll, guests: [], parties: [], wants: [] }); clean(s); s.spd = T.speed * (1 + 0.1 * s.shoesN);
  stock(s); for (const p of players.values()) Object.assign(p, { item: 0, n: 0, work: 0, vote: 0, ready: false });
}
// shop(p, what, i): buy or keep blueprint i, get new ones, or sell what you are carrying. Returns the name of an effect, or null.
export const sellPrice = carry => Math.floor(priceOfKind(carry - 1) / 2);
export const canSell = (s, carry) => carry > 0 && carry - 1 !== RACK && (isTable(carry - 1) ? s.tables.length > 0 : true);
export function shop(p, what, i, s, emit) {
  if (s.phase !== PREP) return;
  const o = s.offers[i], b = o && BLUEPRINTS[o.id];
  if (what === 'buy' && b && !o.sold && s.money >= o.price && (b.fx || !p.carry)) {
    s.money -= o.price; o.sold = true; o.kept = false; p.ready = false;
    if (b.fx === 'heart') s.hearts = Math.min(T.maxHearts, s.hearts + 1); else if (b.fx) s[b.fx]++; else { p.carry = b.kind + 1; p.dir = 2; }
    s.spd = T.speed * (1 + 0.1 * s.shoesN); emit('bought', -2, o.id);
  } else if (what === 'keep' && b && !o.sold) { const on = !o.kept; for (const x of s.offers) x.kept = false; o.kept = on; }
  else if (what === 'reroll' && s.money >= s.reroll) { s.money -= s.reroll; s.reroll += T.reroll; stock(s); emit('reroll', -2); }
  else if (what === 'sell' && canSell(s, p.carry)) { s.money += sellPrice(p.carry); p.carry = 0; emit('sold', -2); }
}
export function ready(p, on, s, emit) {
  if (s.phase !== PREP) return;
  if (on && p.carry) return emit('say', -2, 'Put down what you are carrying first');
  const bad = on && blocked(s); if (bad) return emit('say', bad.id, bad.text);
  p.ready = !!on;
}
export function standFree(s, p) {             // someone who joins appears on a free tile people can reach, not inside a counter
  const from = flood(s); let best = 1e9, spot = null; for (const k of from.keys()) { const x = k % W, z = (k / W) | 0, d = Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z); if (d < best && !(x === DOOR.x && z === DOOR.z)) { best = d; spot = [x + 0.5, z + 0.5]; } }
  if (spot) [p.x, p.z] = spot;
}
export function dropCarry(p, s) { if (p.carry) { autoPlace(s, p.carry - 1, { x: Math.floor(p.x), z: Math.floor(p.z) }); p.carry = 0; } }     // also when someone leaves mid-move
function stepPrep(s, players, dt, emit) {
  const list = [...players.values()], yes = list.filter(p => p.ready).length;
  if (!yes || yes < list.length / 2) { s.left = 0; return; }
  if (yes < list.length) { if (!s.left) s.left = T.readyS; s.left -= dt; if (s.left > 0) return; for (const p of list) dropCarry(p, s); }
  const from = flood(s), stuck = list.find(p => { const x = Math.floor(p.x), z = Math.floor(p.z); return isFree(s, x, z) && !from.has(z * W + x); });
  const bad = blocked(s) || (stuck && { text: `${stuck.name || 'Someone'} is walled in`, id: -1 }); if (bad) { for (const p of list) p.ready = false; s.left = 0; return emit('say', bad.id, bad.text); }
  startDay(s, players); emit('open', -2);
}
function endDay(s, players, emit) {
  for (const p of players.values()) Object.assign(p, { vote: 0, work: 0, item: 0, n: 0 });
  emit('dayend', -2); const free = f => CARDS.map((c, i) => i).filter(i => f(CARDS[i]) && !s.cards.some(c => c.id === i) && (CARDS[i].from || 0) <= s.day), pick = a => a.length ? [{ id: a[Math.floor(Math.random() * a.length)] }] : [];
  if (s.day % T.cardEvery === 0) { s.choices = [...pick(free(c => c.dish)), ...pick(free(c => !c.dish))]; if (s.choices.length < 2) s.choices.push(...pick(free(c => !c.dish).filter(i => !s.choices.some(o => o.id === i)))); }
  if (s.day % T.cardEvery === 0 && s.choices.length) { s.phase = CARD; s.left = T.voteS; clean(s); } else nextDay(s, players);
}
function nextDay(s, players) { s.day++; s.choices = []; newDishes(s, s.day); startPrep(s, players); }
export function vote(p, n, s) { if (s.phase === CARD && Number.isInteger(n) && n >= 1 && n <= s.choices.length) p.vote = n; }
function stepCard(s, players, dt, emit) {
  s.left = Math.max(0, s.left - dt);
  const list = [...players.values()];
  if (list.every(p => p.vote) && s.left > 1.2) s.left = 1.2;            // everyone chose: a moment to see the result
  if (s.left > 0) return;
  const votes = s.choices.map((o, i) => list.filter(p => p.vote === i + 1).length), top = Math.max(...votes), win = s.choices.filter((o, i) => votes[i] === top), c = win[Math.floor(Math.random() * win.length)];   // ties are settled by chance
  s.cards.push({ id: c.id }); emit('card', -2, c.id); nextDay(s, players);
}

// ================= Customers =================
const patience = (s, kind) => T.patience[kind] * Math.max(T.patMin, 1 - T.patDay * (s.day - 1)) * cardMul(s, 'patience') * (kind === 'queue' ? 1 + 0.35 * owned(s, BENCH) : 1);
function pickDish(s) {                        // a dish that is new today comes up twice as often
  const list = menu(s).flatMap(i => RECIPES[i].from === s.day ? [i, i] : [i]); return list[Math.floor(Math.random() * list.length)];
}
function takeOrder(s, t, emit) {
  const party = s.parties.find(x => x.table === t.id && x.st === 'seated'); if (!party) return;
  for (const d of party.dishes) for (let k = d; k > 0; k--) s.wants.push({ id: s.nextId = s.nextId % 65535 + 1, t: t.id, r: pickDish(s), done: false });
  t.st = FOOD; const mine = s.wants.filter(w => w.t === t.id);
  party.max = party.pat = patience(s, 'food') * Math.max(...mine.map(w => RECIPES[w.r].slow)) * (1 + 0.2 * (mine.length - 1)); emit('order', t.id + TABLE);
}
function serve(s, t, w, p, emit) {
  const party = s.parties.find(x => x.table === t.id && x.st === 'seated'); w.done = true; p.item = p.n = 0; s.served++;
  party.bill += (RECIPES[w.r].price + 6 * party.pat / party.max) * cardMul(s, 'pay') * (t.fancy ? 1.5 : 1);
  party.pat = Math.min(party.max, party.pat + party.max * T.servedBonus); emit('serve', t.id + TABLE);
  if (s.wants.every(x => x.t !== t.id || x.done)) { t.st = EAT; party.eat = T.eat * cardMul(s, 'eat'); }
}
const pairChance = s => cardAdd(s, 'solo') ? 0 : Math.min(T.pairMax, (s.day < s.pairFrom ? 0 : 0.3 + 0.08 * (s.day - s.pairFrom)) + cardAdd(s, 'pairs'));
const spot = i => ({ x: W + 1.15, z: 4.4 - i * 1.0 }), QUEUE = 5;
function spawnParty(s) {
  const d = s.day, two = Math.random() < pairChance(s), twice = Math.min(T.doubleMax, d >= T.doubleDay ? 0.12 + 0.05 * (d - T.doubleDay) : 0) + cardAdd(s, 'doubles');
  const party = { members: [], table: -1, st: 'queue', bill: 0, eat: 0, dishes: [] }; party.max = party.pat = patience(s, 'queue');
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const g = { id: s.nextId = s.nextId % 65535 + 1, x: W + 1.15 + i * 0.7, z: -2.2, ry: 0, look: Math.floor(Math.random() * 64), sit: false, eat: false, mad: false, pat: 0, path: [] };
    party.members.push(g); s.guests.push(g); party.dishes.push(Math.random() < twice ? 2 : 1);
  }
  s.parties.push(party); s.toCome--;
}
function walk(g, dt) {
  let v = 2.7 * dt;
  while (g.path.length) {
    const w = g.path[0], dx = w[0] - g.x, dz = w[1] - g.z, d = Math.hypot(dx, dz);
    if (d > v) { g.x += dx / d * v; g.z += dz / d * v; g.ry = Math.atan2(dx, dz); return false; }
    g.x = w[0]; g.z = w[1]; v -= d; g.path.shift();
  }
  return true;
}
function leave(s, party, mad, emit) {
  const t = s.tables.find(t => t.id === party.table);
  if (t) { const plates = s.wants.filter(w => w.t === t.id && w.done).length; s.wants = s.wants.filter(w => w.t !== t.id); t.dirty = plates; t.st = plates ? CLEAR : FREE; t.pat = 0; }
  party.members.forEach((g, i) => { Object.assign(g, { sit: false, eat: false, mad, pat: 0 }); g.path = t ? [...route(s, t, i ? 1 : -1).slice(0, -1).reverse(), [W + 1.9, 4.5], [W + 1.9, 11]] : [[W + 1.9, g.z], [W + 1.9, 11]]; });
  party.st = 'gone';
  if (mad) { s.hearts--; s.lost++; emit('mad', t ? t.id + TABLE : -2); }
  else { const pay = Math.round(party.bill); s.money = Math.min(65000, s.money + pay); emit('paid', t.id + TABLE, pay); }
}

// ================= Machines =================
function accepts(b, item) {                   // could a grabber push this item into b right now?
  if (!b || !item) return false;
  if (WASH[b.kind]) return item === DIRTY; if (b.kind === BIN) return !!(item & BURNT); if (PRESSES[b.kind]) return !b.item && !!TOAST[item];
  if (CHOP[b.kind] || AUTOCHOP[b.kind] || b.kind === COUNTER) return !b.item || canMerge(item, b.item);
  return b.kind === GRABBER && !b.item;
}
function stepGrabber(s, b, dt, emit) {
  const [dx, dz] = DIRS[b.dir], to = at(s, b.x + dx, b.z + dz), src = at(s, b.x - dx, b.z - dz);
  if (b.item) {
    if (!accepts(to, b.item)) { b.prog = Math.min(b.prog + dt / T.grab, 0.5); return; }
    b.prog += dt / T.grab; if (b.prog < 1) return;
    if (WASH[to.kind]) to.n += b.n; else if (to.kind !== BIN) { to.item |= b.item; to.prog = 0; if (PRESSES[to.kind]) emit('press', to.id); }
    b.item = b.n = b.prog = 0; return;
  }
  b.prog = 0; if (!src) return;
  const it = CRATES[src.kind] ? CRATES[src.kind][0] : src.kind === RACK ? (src.n > 0 ? PLATE : 0) : PRESSES[src.kind] ? (TOAST[src.item] ? 0 : src.item) : CHOP[src.kind] || AUTOCHOP[src.kind] ? (PROCESS[src.item] ? 0 : src.item) : src.kind === COUNTER ? src.item : 0;
  if (!it || (!accepts(to, it) && (CRATES[src.kind] || src.kind === RACK || !to))) return;       // never takes from a crate without somewhere to put it
  b.item = it; b.n = it === DIRTY ? src.n : 0; if (src.kind === RACK) src.n--; else if (!CRATES[src.kind]) src.item = src.n = src.prog = 0;
}
const washing = (s, b, amount, emit) => { b.prog += amount; if (b.prog >= 1) { b.prog = 0; b.n--; const r = s.stations.find(x => x.kind === RACK); r.n++; emit('washed', b.id, r.id); } };
const chopping = (b, amount, emit) => { b.prog += amount / PROCESS[b.item].time; if (b.prog < 1) return false; b.item = PROCESS[b.item].to; b.prog = 0; emit('chopped', b.id); return true; };

// ================= One step (host only) =================
export function step(s, players, dt, emit) {
  if (s.phase === CARD) return stepCard(s, players, dt, emit);
  if (s.phase === PREP) return stepPrep(s, players, dt, emit);
  if (s.phase !== DAY) return;
  s.clock += dt; if (s.practice) stepPractice(s, players); const wait = s.practice ? 0 : dt, knife = 1 + 0.3 * s.knifeN;
  for (const p of players.values()) {          // two people at one board are twice as fast
    if (!p.work) continue;
    const id = p.work - 1, b = s.stations.find(b => b.id === id);
    if (!b || !near(p, id, s, 0.15) || !workPlan(p, id, s)) { p.work = 0; continue; }
    if (CHOP[b.kind]) { if (chopping(b, dt / T.chop * CHOP[b.kind] * knife, emit)) p.work = 0; }
    else if (b.kind === DESK) { b.prog += dt / T.research; if (b.prog >= 1) { const o = keptUp(s), u = BLUEPRINTS[o.id].up; o.id = u[Math.floor(Math.random() * u.length)]; o.price = BLUEPRINTS[o.id].price; b.prog = 0; p.work = 0; s.researched = true; emit('researched', id, o.id); } }
    else washing(s, b, dt / T.wash * WASH[b.kind], emit);
  }
  for (const b of s.stations) {                // machines work by themselves
    const press = PRESSES[b.kind];
    if (press && b.item && b.item !== BURNT) {
      const done = TOAST[b.item]; b.prog += done ? dt / T.toast * press.fast : dt / T.burn * press.burn;
      if (b.prog >= 1) { b.prog = 0; b.item = done || BURNT; emit(done ? 'toasted' : 'burnt', b.id); }
    } else if (AUTOCHOP[b.kind] && PROCESS[b.item]) chopping(b, dt / T.chop * AUTOCHOP[b.kind] * knife, emit);
    else if (AUTOWASH[b.kind] && b.n > 0) washing(s, b, dt / T.wash * AUTOWASH[b.kind], emit);
    else if (b.kind === GRABBER) stepGrabber(s, b, dt, emit);
  }
  // new customers
  const queue = s.parties.filter(p => p.st === 'queue');
  if (s.toCome > 0 && s.clock >= s.arrive[s.arrive.length - s.toCome] && queue.length < QUEUE) spawnParty(s);
  if (queue.length && queue[0].members.every(g => g.z > 0)) {            // the first in line takes a free, clean table
    const free = s.tables.filter(t => t.st === FREE);
    if (free.length) {
      const t = free.find(t => t.fancy) || free[s.practice ? 0 : Math.floor(Math.random() * free.length)], party = queue.shift(); t.st = COMING; t.pat = 0; Object.assign(party, { st: 'walk', table: t.id });
      party.members.forEach((g, i) => { g.pat = 0; g.path = [[W + 1.15, 4.5], ...route(s, t, i ? 1 : -1)]; });
    }
  }
  queue.forEach((party, i) => party.members.forEach((g, k) => { const q = spot(i); g.path = [[q.x + k * 0.7, q.z]]; }));
  for (const party of [...s.parties]) {
    let there = true; for (const g of party.members) if (!walk(g, dt)) there = false;
    if (party.st === 'gone') { if (there) { s.guests = s.guests.filter(g => !party.members.includes(g)); s.parties.splice(s.parties.indexOf(party), 1); } continue; }
    if (party.st === 'queue') { party.pat -= wait; party.members[0].pat = Math.max(0.004, party.pat / party.max); for (const g of party.members) if (!g.path.length) g.ry = -Math.PI / 2; }
    else {
      const t = s.tables.find(t => t.id === party.table);
      if (party.st === 'walk') { if (there) { party.st = 'seated'; party.members.forEach((g, i) => { g.sit = true; g.ry = i ? -Math.PI / 2 : Math.PI / 2; }); t.st = ORDER; party.max = party.pat = patience(s, 'order'); emit('sat', t.id + TABLE); } continue; }
      if (t.st === EAT) { t.pat = 0; for (const g of party.members) g.eat = true; if ((party.eat -= dt) <= 0) leave(s, party, false, emit); continue; }
      party.pat -= wait; t.pat = Math.max(0, party.pat / party.max);
    }
    if (party.pat <= 0) leave(s, party, true, emit);
  }
  if (s.hearts <= 0) { s.hearts = 0; s.phase = OVER; emit('over', -2); return; }
  if (!s.practice && !s.toCome && s.parties.every(p => p.st === 'gone') && (s.endT += dt) > 1.6) endDay(s, players, emit);
}
