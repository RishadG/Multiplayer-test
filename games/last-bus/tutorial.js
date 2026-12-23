// The tutorial: ten short lessons on one street corner. Nobody can be knocked out here, and nothing you do is saved.
// Each lesson sets the scene (set), listens to what happens (on) and can check every tick. It ends when all its goals are met. No drawing in this file.
import * as R from './rules.js';
const { A, ACT, M, MOB, ITEM, T, FIGHTERS } = R, near = (p, x, z, r = .75) => Math.hypot(p.x - x, p.z - z) < r;

// say(k): the words, where k.a, k.h, k.j and k.s name the buttons for this device, k.roll and k.walk describe those moves, and k.f is the fighter
export const LESSONS = [
  { id: 'move', title: 'Walk and run', say: k => `${k.walk} to the yellow ring. Keep going the same way to run.`,
    goals: [{ id: 'walk', text: 'Walk to the ring' }, { id: 'run', text: 'Run to the next one' }],
    tick(c, dt) { const p = c.p, second = c.met('walk'); c.spot = second ? { x: p.x > 0 || c.far ? -4.6 : 4.6, z: 2 } : { x: 2.6, z: 2.5 }; if (second) { if (c.goal === undefined) c.goal = p.x > 0 ? -4.6 : 4.6; c.spot.x = c.goal; } c.ran = R.running(p) ? .6 : Math.max(0, (c.ran || 0) - dt); if (near(p, c.spot.x, c.spot.z, second ? 1 : .75)) { if (!second) c.got('walk'); else if (c.ran > 0) c.got('run'); } } },
  { id: 'punch', title: 'Punch', say: k => `Tap ${k.a} three times in a row. The third one dazes them.`, goals: [{ id: 'daze', text: 'Daze him', btn: 'a' }],
    set(c) { c.dummy(1.6); }, on(c, k) { if (k === 'daze') c.got('daze'); } },
  { id: 'grab', title: 'Grab and throw', say: k => `Daze him, then walk into him to grab. ${k.a} knees him, ${k.h} throws him.`, goals: [{ id: 'knee', text: 'Knee him', btn: 'a' }, { id: 'throw', text: 'Throw him', btn: 'h' }],
    on(c, k) { if (k === 'hit' && c.p.act === A.KNEE) c.got('knee'); if (k === 'throw') c.got('throw'); } },
  { id: 'heavy', title: 'Heavy combos', say: k => `Punch first, then press ${k.h}. The number of punches changes the move.`, goals: f => f.heavy.map((m, i) => ({ id: m, text: R.MOVES[m].name, combo: i, btn: 'h' })),
    on(c, k) { if (k === 'hit') { const n = ACT[c.p.act]; if (c.f.heavy.includes(n)) c.got(n); } } },
  { id: 'air', title: 'Jump attack', say: k => `Press ${k.j}, then ${k.a} in the air. Hold a direction to fly towards him.`, goals: [{ id: 'kick', text: 'Hit him from the air', btn: 'j' }],
    set(c) { for (const m of c.s.mobs) m.keep = .9; },
    on(c, k) { if (k === 'hit' && c.p.act === A.AIRKICK) c.got('kick'); } },
  { id: 'roll', title: 'Dodge roll', say: k => `He flashes red before he swings. ${k.roll} to roll out of the way.`, goals: [{ id: 'roll', text: 'Roll', btn: 'j' }, { id: 'dodge', text: 'Dodge his swing', n: 2, btn: 'j' }],
    set(c) { c.s.mobs = []; const m = c.dummy(3); m.calm = 2; m.wpn = ITEM.BAT; m.cd = 1.5; },
    on(c, k) { if (k === 'roll') { c.got('roll'); c.rolled = c.s.mobs.some(m => m.act === A.E_BAT && m.at < .62) ? 1 : 0; } if (k === 'ouch') c.rolled = 0; },
    tick(c, dt) { if (c.rolled > 0 && (c.rolled -= dt) <= 0) c.got('dodge'); } },
  { id: 'special', title: 'Special', say: k => `${k.s} clears everyone around you. You can save up three, and landing hits fills the ring.`, goals: [{ id: 'special', text: 'Use two specials', n: 2, btn: 's' }],
    set(c) { c.s.mobs = []; c.dummy(1.3); c.dummy(-1.3); c.dummy(2.3, .7); c.p.sp = R.cost(c.p) * T.spStore; },
    on(c, k, d) { if (k === 'swing' && [A.RISE, A.FIREBALL, A.LARIAT, A.CYCLONE, A.BLAST].includes(d.a)) c.got('special'); }, tick(c) { c.p.sp = Math.max(c.p.sp, R.cost(c.p)); } },
  { id: 'weapon', title: 'Weapons', say: k => `Stand on the bat and press ${k.a} to pick it up. ${k.a} swings it, ${k.h} throws it.`, goals: [{ id: 'pick', text: 'Pick it up', btn: 'a' }, { id: 'swing', text: 'Hit him with it', btn: 'a' }, { id: 'toss', text: 'Throw it', btn: 'h' }],
    set(c) { c.s.mobs = []; c.dummy(4).keep = 2.7; c.t2 = 9; }, on(c, k, d) { if (k === 'pick') { c.got('pick'); for (const m of c.s.mobs) m.keep = 1.5; } if (k === 'hit' && c.p.act === A.SWING) c.got('swing'); if (k === 'swing' && d.a === A.TOSS) c.got('toss'); },
    tick(c, dt) { if (c.p.wpn || c.s.items.some(i => i.kind === ITEM.BAT)) c.t2 = 0; else if ((c.t2 += dt) > 1.2) { c.s.items.push({ id: c.s.next++ & 65535, kind: ITEM.BAT, x: c.at(-1.2), z: 2.8 }); for (const m of c.s.mobs) m.keep = 2.7; } } },
  { id: 'food', title: 'Smash and eat', say: () => 'Crates and bins hide things. Smash this one, then walk over the food to heal.', goals: [{ id: 'smash', text: 'Smash the crate', btn: 'a' }, { id: 'eat', text: 'Eat the food' }],
    set(c) { c.s.mobs = []; c.s.items = []; c.p.wpn = 0; c.p.hp = c.p.max * .35; c.s.props.push({ id: 230, kind: 0, x: c.at(2.6), z: 2.4, loot: ITEM.MEAL, hp: 1 }); }, on(c, k) { if (k === 'smash') c.got('smash'); if (k === 'eat') c.got('eat'); } },
  { id: 'fight', title: 'Put it together', say: () => "These three hit back, but you can't be knocked out. Take them all down.", goals: [{ id: 'ko', text: 'Knock them out', n: 3 }],
    set(c) { const s = c.s; s.mobs = []; c.kos = c.p.kos; for (const [k, side] of [[MOB.SKIVER, 'R'], [MOB.SKIVER, 'L'], [MOB.SKID, 'R']]) R.spawn(s, k, side, 0, 1); }, tick(c) { while (c.count.ko === undefined ? c.p.kos > c.kos : c.p.kos - c.kos > c.count.ko) c.got('ko'); } },
];

export function startTutorial(s, players, emit) {
  R.startRun(s, players, emit, 0, false, true); const p = [...players.values()][0], f = FIGHTERS[p.look];
  const c = s.coach = {
    s, p, f, n: -1, count: {}, rest: 0, spot: null, get lesson() { return LESSONS[c.n]; }, goals: [],
    met: id => (c.count[id] || 0) >= (c.goals.find(g => g.id === id)?.n || 1), next: () => c.goals.find(g => !c.met(g.id)),
    got(id) { if (c.rest > 0 || c.met(id)) return; c.count[id] = (c.count[id] || 0) + 1; emit('tick', { id: p.id }); },
    at: dx => { const way = Math.abs(p.x + Math.abs(dx) * p.face) > 5.2 ? -p.face : p.face; return Math.max(-5.2, Math.min(5.2, p.x + dx * way)); },      // in front of you, unless that is off the screen
    dummy(dx, dz = 0) { const m = R.spawn(s, MOB.SKIVER, 'R', 0, 1); Object.assign(m, { x: c.at(dx), z: Math.max(.6, Math.min(4.6, p.z + dz)), enter: false, hp: 9999, max: 9999, calm: 1, keep: 1.5 }); m.side = m.x > p.x ? 1 : -1; if (dx > 0 && !dz && !p.act) p.face = m.side; emit('poof', { x: m.x, z: m.z }); return m; },
    begin(n) { c.n = n; c.count = {}; c.spot = null; for (const k of ['goal', 'ran', 'rolled', 't2']) delete c[k]; const L = LESSONS[n]; if (!L) { s.mobs = []; s.phase = R.CLEAR; emit('clear', {}); return; } c.goals = typeof L.goals === 'function' ? L.goals(f) : L.goals; L.set?.(c); },
    skip() { if (c.rest <= 0 && LESSONS[c.n]) { s.mobs = []; s.items = []; s.props = []; c.begin(c.n + 1); if (s.phase === R.PLAY && !s.mobs.length && ['grab', 'heavy', 'air'].includes(c.lesson?.id)) c.dummy(1.6).keep = c.lesson.id === 'air' ? .9 : 1.5; } },
    hear: out => (k, d) => { if (LESSONS[c.n] && !(c.rest > 0)) c.lesson.on?.(c, k, d); out(k, d); },
    step(dt) {
      if (c.lesson?.id !== 'food') p.hp = Math.min(p.max, p.hp + p.max * .12 * dt); for (const m of s.mobs) if (m.calm) m.hp = m.max;
      if (c.rest > 0) { if ((c.rest -= dt) <= 0) c.begin(c.n + 1); return; }
      c.lesson?.tick?.(c, dt); if (c.lesson && !c.next()) { c.rest = 1.5; c.spot = null; emit('praise', { id: p.id }); }
    },
  };
  c.begin(0);
}
