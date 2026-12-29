// Last Bus Home: every rule and number. No drawing here, so tools/balance_last_bus.mjs can play it without a browser.
// Distances are metres and times are seconds. x runs along the street, z from the wall (0) to the camera (DEPTH), y is height.

// ================= Tuning =================
export const T = {
  depth: 5.2, view: 6.4,                 // walkable depth; half the width of the shared screen
  depthRun: 1.25,                        // walking up and down, against sideways: faster, because the camera flattens depth
  stepIn: 1.2, gap: 0.85, spare: .42,                // punches step up to this far towards an enemy, and stop this close
  roll: 8.5, rollTime: 0.36, tapTwice: 0.32,             // dodge roll: speed, length, and how soon the second tap of Jump must come
  stagger: 0.5,                          // how long a light hit keeps an enemy reeling: long enough for the next blow to wind up
  gravity: 22, jump: 8.2, run: 1.6, runAfter: 0.45,      // hold a direction this long to start running
  hp: 0.11, atk: 0.12, spd: 0.015,       // gained per level, as a share of the fighter's starting value
  xp: [0, 60, 170, 340, 580, 880, 1550, 2300],       // total XP needed for levels 1 to 8. Stage 1 gets you to 6
  share: 0.7,                            // XP teammates get when you finish an enemy
  finish: { light: 1, heavy: 1.5, throw: 2, special: 1.5, weapon: 1.5, slam: 3 },     // XP multiplier by finishing move
  spCost: 60, spStore: 3,                // special meter: what one special costs, and how many you can save up
  spHit: 2.4, spIdle: 0.75, spLevel: 30, // gained per hit landed, per second, and for levelling up
  hpCost: 0.1, winBack: 0.35,            // special on an empty meter costs health, won back by landing hits
  tickets: 2,                            // spare lives shared by the team: one more than this, and another for three or four players
  tokens: [1, 2, 2, 2, 3, 3, 3, 3],      // enemies allowed to attack one player at once, by area
  growth: 0.1,                          // enemy health per area
  hurt: 1.2,                             // all enemy damage
  crowdHit: 0.2,                         // extra enemy damage per extra player
  crowd: 0.8,                           // extra enemies per extra player
  startLevel: 5,                         // everyone's level when a run starts at stage 2
  rigFoe: 24,                            // damage to enemies from cars, trains and signs
};
// Difficulty. deal: damage players do. hp: enemy health. take: damage players receive.
export const MODES = [{ name: 'Easy', about: 'You hit harder and enemies are weaker', deal: 1.2, hp: .75, take: .6 }, { name: 'Medium', about: 'The way it was made to be played', deal: 1, hp: 1, take: 1 }, { name: 'Hard', about: 'Enemies are tougher and hurt more', deal: .95, hp: 1.35, take: 1.35 }];
const mode = s => MODES[s.coach ? 1 : s.diff ?? 1];
export const WAIT = 0, PLAY = 1, CLEAR = 2, OVER = 3;
export const MAX_LEVEL = T.xp.length;

// ================= Fighters: abilities are fixed to the character and unlock by level =================
export const FIGHTERS = [
  { name: 'Jo', style: 'Boxing', about: 'Tight guard, fast hands, one big punch.', heavy: ['JO0', 'JO1', 'JO2', 'JO3'], hp: 100, atk: 10, spd: 3.7, haste: 1, special: 'Rising Upper', sp: 'RISE',
    learn: [['finish', 'Straight Finish', 'A 4th punch sends them flying into their friends'], ['elbow', 'Back Elbow', 'Punch also hits someone sneaking up behind you'], ['fire', 'Hot Shot', 'Push a direction with Special to throw a fireball'], ['slam', 'Meteor Fist', 'Jump, then Heavy: slam the ground'], ['wind', 'Second Wind', 'Every enemy you finish restores health'], ['flurry', 'Speed Bag', 'Your punches come out 20% faster'], ['twin', 'Double Shot', 'Hot Shot throws two fireballs']] },
  { name: 'Moose', style: 'Karate', about: 'Slow and tough. Heavy kicks, chops and throws.', heavy: ['MO0', 'MO1', 'MO2', 'MO3'], hp: 115, atk: 11.5, spd: 3.1, haste: 0.88, special: 'Lariat', sp: 'LARIAT',
    learn: [['grab', 'Bear Grab', 'Walk into anyone to grab them, dazed or not'], ['pile', 'Pile Driver', 'While holding someone, Jump: slam them for triple XP'], ['tough', 'Thick Skin', "Light hits don't interrupt your attacks"], ['bowl', 'Bowling', 'Thrown enemies hit twice as hard'], ['quake', 'Earthshaker', 'Lariat ends with a shockwave'], ['mail', 'Air Mail', 'Thrown enemies land with a shockwave'], ['feast', 'Big Appetite', 'Food heals you twice as much, and your team a little']] },
  { name: 'Kiko', style: 'Taekwondo', about: 'All kicks. Quick, long reach, light hits.', heavy: ['KI0', 'KI1', 'KI2', 'KI3'], hp: 88, atk: 8.4, spd: 4.4, haste: 1.25, special: 'Cyclone Kick', sp: 'CYCLONE',
    learn: [['chain', 'Quick Six', 'Your combo grows to six hits and ends in a launch'], ['dive', 'Dive Kick', 'Jump, then Heavy: dive, and bounce off whoever you hit'], ['slip', 'Counter Step', 'Attacks straight out of a dodge roll hit 60% harder'], ['air', 'Sky Cyclone', 'Use Cyclone Kick in the air'], ['blur', 'Blur', 'Run 20% faster, and running attacks launch'], ['comet', 'Comet Kick', 'Dive Kick lands with a shockwave'], ['cheap', 'Light Step', 'Cyclone Kick costs half as much']] },
  { name: 'Vee', style: 'Breakdance', about: 'Spins and floor moves hit both sides. Boombox for range.', heavy: ['VE0', 'VE1', 'VE2', 'VE3'], hp: 99, atk: 9, spd: 3.6, haste: 1, special: 'Bass Blast', sp: 'BLAST',
    learn: [['wave', 'Feedback', 'A 4th hit blasts everyone in front of you'], ['pierce', 'Full Volume', 'Bass Blast goes through everyone and dazes them'], ['heal', 'Good Vibes', 'Bass Blast also heals you and nearby teammates'], ['slam', 'Drop the Beat', 'Jump, then Heavy: slam the ground'], ['cheap', 'Amplifier', 'Bass Blast costs half as much'], ['encore', 'Encore', 'Bass Blast fires both ways'], ['hype', 'Hype', 'Every enemy you finish charges your special']] },
];
export const has = (p, a) => { const i = FIGHTERS[p.look].learn.findIndex(l => l[0] === a); return i >= 0 && p.lvl >= i + 2; };
export const attack = p => FIGHTERS[p.look].atk * (1 + T.atk * (p.lvl - 1));
export const maxHp = p => Math.round(FIGHTERS[p.look].hp * (1 + T.hp * (p.lvl - 1)));
export const haste = p => FIGHTERS[p.look].haste * (has(p, 'flurry') && (CHAIN.includes(p.act) || p.act === A.FIN) ? 1.2 : 1);
export const speed = p => FIGHTERS[p.look].spd * (1 + T.spd * (p.lvl - 1));

// ================= Enemies =================
export const MOB = { SKIVER: 0, SKID: 1, PITCH: 2, LASH: 3, HOPPER: 4, BOUNCER: 5, BOSS: 6, PINS: 7, STILTS: 8, RINGMASTER: 9 };
// poise: damage they shrug off before they are stunned. guard: seconds after that when nothing stuns them, and each time takes half as much again.
// firm: how much of each second hits may freeze them for. Everyone else freezes for the full length of every hit, which is what makes combos stick. Bosses are never stunned by a hit.
export const MOBS = [
  { name: 'Skiver', hp: 36, dmg: 9, spd: 2.3, xp: 9, r: 0.35 },                   // walks up and punches; sometimes brings a bat
  { name: 'Skid', hp: 28, dmg: 12, spd: 2.9, xp: 11, r: 0.35 },                    // lines up, then slides in from a distance
  { name: 'Pitch', hp: 26, dmg: 11, spd: 2.6, xp: 12, r: 0.35 },                   // keeps away and throws bottles
  { name: 'Lash', hp: 38, dmg: 12, spd: 2.5, xp: 14, r: 0.35 },                    // whip outranges your fists
  { name: 'Hopper', hp: 30, dmg: 11, spd: 3.1, xp: 14, r: 0.35 },                  // leaps over you and kicks from behind
  { name: 'Bouncer', hp: 125, dmg: 18, spd: 1.7, xp: 40, r: 0.5, poise: 80, guard: 7, firm: .2, big: 1 },      // shrugs off light hits, grabs and charges
  { name: 'The Conductor', hp: 450, dmg: 16, spd: 2.2, xp: 150, r: 0.6, firm: .1, big: 1, boss: 1 },
  { name: 'Pins', hp: 32, dmg: 11, spd: 2.7, xp: 15, r: 0.35 },                    // keeps away and lobs juggling pins at your feet
  { name: 'Stilts', hp: 62, dmg: 15, spd: 2.4, xp: 24, r: 0.4, poise: 26, guard: 3, firm: .4, topple: 1 },       // long kicks; shrugs off light hits until you topple him
  { name: 'The Ringmaster', hp: 470, dmg: 15, spd: 2.6, xp: 220, r: 0.5, firm: .1, big: 1, boss: 1 },
];

// ================= Items and things to smash =================
export const ITEM = { SNACK: 1, MEAL: 2, BAT: 3, SIGN: 4, MALLET: 5 };
export const PROPS = [{ name: 'crate', hp: 1 }, { name: 'bin', hp: 1 }, { name: 'vending', hp: 4 }, { name: 'popcorn cart', hp: 2 }, { name: 'high striker', hp: 3 }, { name: 'fireworks', hp: 1 }];
const WEAPONS = { 3: { uses: 9, act: 'SWING' }, 4: { uses: 6, act: 'BIGSWING' }, 5: { uses: 5, act: 'SMASH' } };

// ================= The stages =================
// Each area stops the screen at x until its waves are beaten. A wave entry is [who, from, weapon]: from R/L (screen edges), D (a doorway), T (drops in) or C (climbs onto the roof).
// z: a narrower strip to walk on. roof: enemies can be knocked off both ends. from: the screen cuts to here. rig: something that sweeps through every so often.
const { SKIVER, SKID, PITCH, LASH, HOPPER, BOUNCER, BOSS, PINS, STILTS, RINGMASTER } = MOB;
export const RIG = [null,
  { name: 'low sign', hx: .4, hz: 9, hy: 9, spd: 13, dmg: 13, warn: 1.5 },          // fills the whole roof: roll under it
  { name: 'dodgem', hx: .8, hz: .55, hy: .95, spd: 9, dmg: 13, warn: 1.05 },
  { name: 'ghost train', hx: 2.7, hz: .62, hy: 1.4, spd: 8, dmg: 16, warn: 1.3 },
];
const STREET = [
  { x: 9, waves: [[[SKIVER, 'R'], [SKIVER, 'R']], [[SKIVER, 'L'], [SKIVER, 'R', 3]]] },
  { x: 21, waves: [[[SKID, 'R'], [SKIVER, 'R']], [[SKID, 'L'], [SKID, 'R'], [SKIVER, 'D']]] },
  { x: 34, waves: [[[PITCH, 'R'], [SKIVER, 'R'], [SKIVER, 'D']], [[PITCH, 'L'], [PITCH, 'R'], [SKID, 'R'], [SKIVER, 'L']]] },
  { x: 47, waves: [[[LASH, 'R'], [SKIVER, 'D', 3], [SKIVER, 'L']], [[HOPPER, 'T'], [LASH, 'L'], [SKIVER, 'R'], [SKID, 'R']]] },
  { x: 60, waves: [[[HOPPER, 'T'], [HOPPER, 'T'], [PITCH, 'R']], [[LASH, 'R'], [SKID, 'L'], [SKIVER, 'D'], [SKIVER, 'D']], [[PITCH, 'L'], [SKIVER, 'R', 3], [HOPPER, 'T']]] },
  { x: 73, waves: [[[BOUNCER, 'R'], [SKIVER, 'L'], [SKIVER, 'L']], [[SKID, 'R'], [SKID, 'L'], [HOPPER, 'T'], [LASH, 'R']]] },
  { x: 87, waves: [[[LASH, 'L'], [LASH, 'R'], [PITCH, 'R'], [SKIVER, 'D']], [[BOUNCER, 'R'], [HOPPER, 'T'], [SKIVER, 'L', 3], [PITCH, 'L']], [[BOUNCER, 'L'], [SKID, 'R'], [SKID, 'R']]] },
  { x: 103, waves: [[[BOSS, 'D']]] },
];
const FAIR = [
  { x: 0, z: [1, 4.5], roof: 1, rig: { kind: 1, first: 9, every: [7, 10] }, waves: [[[SKIVER, 'C'], [SKIVER, 'C'], [HOPPER, 'T']], [[SKID, 'C'], [LASH, 'C'], [HOPPER, 'T'], [SKIVER, 'C', 3]], [[BOUNCER, 'T'], [HOPPER, 'T'], [SKIVER, 'C']]] },
  { x: 36, from: 27, waves: [[[PINS, 'R'], [SKIVER, 'R'], [SKIVER, 'L', 3]], [[PINS, 'L'], [PINS, 'R'], [SKID, 'R'], [LASH, 'D']]] },
  { x: 50, rig: { kind: 2, first: 3, every: [3.4, 5] }, waves: [[[SKID, 'R'], [SKID, 'L'], [HOPPER, 'T'], [SKIVER, 'R']], [[LASH, 'R'], [PINS, 'L'], [SKID, 'R'], [HOPPER, 'T']]] },
  { x: 64, waves: [[[STILTS, 'R'], [SKIVER, 'L'], [SKIVER, 'L']], [[STILTS, 'R'], [STILTS, 'L'], [PINS, 'R'], [PITCH, 'L']]] },
  { x: 78, rig: { kind: 3, first: 5, every: [7, 9.5] }, waves: [[[LASH, 'D'], [HOPPER, 'T'], [HOPPER, 'T'], [PINS, 'R']], [[BOUNCER, 'R'], [LASH, 'L'], [SKIVER, 'D', 3], [HOPPER, 'T']]] },
  { x: 93, waves: [[[STILTS, 'L'], [PINS, 'R'], [LASH, 'R'], [SKID, 'L']], [[BOUNCER, 'R'], [STILTS, 'L'], [PINS, 'L']], [[BOUNCER, 'R'], [BOUNCER, 'L'], [HOPPER, 'T'], [PINS, 'R']]] },
  { x: 109, waves: [[[RINGMASTER, 'D']]] },
];
export const STAGES = [
  { name: 'The Last Stop', crowd: 1, tough: 0, hurt: 1, areas: STREET, calls: [[[SKIVER, 'L'], [SKID, 'R']], [[HOPPER, 'T'], [SKIVER, 'R', 3], [PITCH, 'L']]], quick: [5.5, 8], layout: [  [0, 5.5, .8, ITEM.SNACK], [1, 12.6, .7, ITEM.BAT], [0, 16.4, 4.4, 0], [0, 17.2, .9, 0], [2, 24, .5, ITEM.MEAL], [1, 28.6, 4.5, ITEM.SIGN], [0, 30, .8, ITEM.SNACK],
  [0, 38.2, .7, 0], [1, 41, 4.4, ITEM.BAT], [0, 43, .8, ITEM.SNACK], [0, 50.8, 4.5, 0], [0, 54.4, .8, ITEM.SIGN], [2, 63.5, .5, ITEM.MEAL], [1, 67, 4.5, ITEM.BAT], [0, 69.4, .8, ITEM.SNACK],
  [1, 77.5, .7, 0], [0, 80.4, 4.4, ITEM.MEAL], [0, 83, .8, ITEM.SIGN], [1, 92, .7, ITEM.SNACK], [2, 95.6, .5, ITEM.SNACK], [0, 98.4, 4.5, ITEM.BAT], [0, 98.6, .8, ITEM.MEAL],
] },
  { name: 'The Night Route', crowd: .36, tough: 4, hurt: .76, areas: FAIR, calls: [[[PINS, 'L'], [HOPPER, 'T'], [SKIVER, 'R']], [[STILTS, 'R'], [LASH, 'L'], [SKID, 'R']]], quick: [6, 8.5], layout: [
  [3, 29.5, .7, ITEM.SNACK], [5, 32, 4.5, 0], [4, 40.8, .7, ITEM.MALLET], [3, 43, 4.5, ITEM.MEAL], [0, 45.2, .8, ITEM.BAT], [5, 56.6, .8, 0], [3, 58.4, .6, ITEM.SNACK], [4, 61.2, .7, ITEM.MALLET], [5, 66.8, 4.5, 0],
  [3, 71.4, .7, ITEM.MEAL], [0, 73, 4.5, ITEM.SIGN], [5, 74.2, .8, 0], [3, 85.6, .7, ITEM.SNACK], [4, 87.6, .7, ITEM.MALLET], [5, 89.4, 4.4, 0], [5, 96, .9, 0], [3, 99.4, .7, ITEM.MEAL], [0, 101.6, 4.5, ITEM.SIGN], [4, 103.2, .7, ITEM.MALLET], [3, 104.6, 4.5, ITEM.SNACK],
  ] },
];      // crowd: extra enemies per extra player, against T.crowd. tough: areas' worth of extra enemy health. hurt: enemy damage. calls: who the boss whistles for. layout: [prop, x, z, what is inside]
export const areaOf = s => STAGES[s.stage].areas[s.area];
const LANE = [.15, T.depth], lane = s => areaOf(s)?.z || LANE;

// ================= Moves =================
// hits: t = when (or [from, to] while it stays dangerous), reach in front, back behind, dz sideways, hy height, d damage,
//       kind f (flinch), l (launch), z (daze); push and up = how they fly; s = freeze on contact; ram = the body hits others; low = also hits people lying down
// next: when the following attack may start. inv: safe until. go: [from, to, speed] slides forward. as: counts as this finishing move.
const f = (t, d, o) => ({ t, d, kind: 'f', reach: 1.05, push: 1.2, s: .05, ...o }), l = (t, d, o) => ({ t, d, kind: 'l', reach: 1.15, push: 5, up: 4.6, s: .1, ...o });
const JAB = { reach: 1.4, dz: .7, s: .09, push: 1.7 };
export const MOVES = {
  IDLE: { dur: 0 },
  J1: { dur: .3, next: .17, hits: [f(.08, .6, JAB)], go: [0, .1, 2.6] }, J2: { dur: .3, next: .17, hits: [f(.08, .6, JAB)], go: [0, .1, 2.6] }, J3: { dur: .38, next: .24, hits: [f(.12, .8, { ...JAB, kind: 'z', reach: 1.5, s: .13, push: 1.4 })], go: [0, .14, 3] },
  FIN: { dur: .5, next: .4, as: 'heavy', hits: [l(.16, 1.5, { push: 7.5, up: 4.2, s: .2, ram: 1, reach: 1.65, dz: .75 })], go: [.06, .18, 4] },
  HEAVY: { dur: .55, next: .42, as: 'heavy', hits: [l(.2, 1.3, { push: 4.6, up: 5.6, s: .18, reach: 1.5, dz: .8, ram: .6 })], go: [.08, .22, 3] },
  // Heavy moves: which one comes out depends on how many punches came first (none, one, two, three). `daze` dazes at once, `flip` throws them behind you, `one` hits one person.
  JO0: { name: 'Haymaker', tip: 'Knocks them into their friends', dur: .6, next: .46, as: 'heavy', hits: [l(.2, 1.5, { push: 8, up: 3.4, s: .2, reach: 1.6, dz: .75, ram: .9 })], go: [.08, .2, 4] },
  JO1: { name: 'Liver Shot', tip: 'Dazes at once', dur: .48, next: .32, as: 'heavy', hits: [f(.14, 1.2, { kind: 'z', daze: 1, s: .2, reach: 1.4, dz: .7, push: .5 })], go: [0, .12, 3] },
  JO2: { name: 'Uppercut', tip: 'Leaps up and launches them. Keep punching', dur: .68, next: .38, as: 'heavy', hits: [l(.18, 1.3, { push: 1.3, up: 7.4, s: .18, reach: 1.4, dz: .8, hy: 2 })], go: [.06, .18, 3] },
  JO3: { name: 'Dempsey Roll', tip: 'A flurry of hooks, then a knockout blow', dur: .95, next: .78, as: 'heavy', hits: [.1, .24, .38].map(t => f(t, .45, { ...JAB, hard: 1, s: .07, push: .7, reach: 1.5 })).concat(l(.58, 1.5, { push: 8.5, up: 4.2, s: .22, reach: 1.7, dz: .8, ram: 1 })), go: [0, .58, 1.4] },
  MO0: { name: 'Front Kick', tip: 'Shoves them across the street', dur: .6, next: .46, as: 'heavy', hits: [l(.2, 1.4, { push: 8, up: 3, s: .2, reach: 1.6, dz: .75, ram: .9 })], go: [.08, .2, 3] },
  MO1: { name: 'Hammer Fist', tip: 'Dazes at once, ready to grab', dur: .55, next: .36, as: 'heavy', hits: [f(.17, 1.2, { kind: 'z', daze: 1, s: .22, reach: 1.35, dz: .75, push: .3 })], go: [.05, .17, 3] },
  MO2: { name: 'Roundhouse', tip: 'Launches them. Keep punching', dur: .62, next: .44, as: 'heavy', hits: [l(.2, 1.35, { push: 1.4, up: 7.3, s: .18, reach: 1.6, dz: .85, hy: 2 })], go: [.06, .2, 3] },
  MO3: { name: 'Stepping Side Kick', tip: 'Hits hardest and flies furthest', dur: .78, next: .62, as: 'heavy', hits: [l(.24, 2.1, { reach: 1.7, dz: .85, hy: 1.6, push: 10, up: 3.8, s: .24, ram: 1.4 })], go: [.04, .24, 4] },
  KI0: { name: 'Side Kick', tip: 'The longest reach of all', dur: .5, next: .36, as: 'heavy', hits: [l(.16, 1.3, { push: 7.5, up: 3, s: .18, reach: 1.95, dz: .7, ram: .8 })], go: [.05, .16, 4] },
  KI1: { name: 'Axe Kick', tip: 'Dazes, and hits people on the ground', dur: .58, next: .4, as: 'heavy', hits: [f(.25, 1.4, { kind: 'z', daze: 1, low: 1, s: .2, reach: 1.45, dz: .75, push: .3 })], go: [0, .2, 2] },
  KI2: { name: 'Rising Kick', tip: 'Launches them. Keep kicking', dur: .55, next: .38, as: 'heavy', hits: [l(.15, 1.2, { push: 1.3, up: 7.4, s: .16, reach: 1.45, dz: .8, hy: 2 })], go: [.05, .15, 3] },
  KI3: { name: 'Butterfly Kick', tip: 'A flying spin: both legs hit all around you', dur: .9, next: .72, as: 'heavy', hits: [f(.24, 1, { reach: 1.7, back: 1.5, dz: 1, hy: 1.8, hard: 1, s: .09, push: .5 }), l(.46, 1.7, { reach: 1.85, back: 1.5, dz: 1, hy: 1.8, push: 7.5, up: 4.4, s: .2, ram: .8 })], go: [.05, .46, 2.6] },
  VE0: { name: 'Butterfly Twist', tip: 'A spinning leap that hits front and back', dur: .62, next: .46, as: 'heavy', hits: [l(.23, 1.3, { reach: 1.65, back: 1.55, dz: 1, push: 6, up: 3.8, s: .18, ram: .6 })], go: [0, .2, 2] },
  VE1: { name: 'Floor Sweep', tip: 'Trips everyone around you', dur: .55, next: .36, as: 'heavy', hits: [l(.16, .9, { low: 1, reach: 1.55, back: 1.55, dz: 1.05, push: 1, up: 3, s: .13 })], go: [0, .14, 2] },
  VE2: { name: 'Cartwheel Kick', tip: 'Rolls right through and launches them', dur: .68, next: .5, as: 'heavy', hits: [l([.13, .42], 1.3, { reach: 1.55, dz: .8, hy: 2, push: 1.6, up: 7.2, s: .16 })], go: [.04, .44, 4.5] },
  VE3: { name: 'Handstand Spin', tip: 'Kicks all round her and clears the crowd', dur: 1.08, next: .88, as: 'heavy', hits: [.22, .4, .58].map(t => f(t, .45, { reach: 1.6, back: 1.6, dz: 1.1, hard: 1, s: .06, push: .4 })).concat(l(.76, 1.3, { reach: 1.8, back: 1.8, dz: 1.2, push: 7, up: 4.6, s: .2, ram: .7 })), go: [0, .1, 2] },
  ROLL: { dur: .46, next: .34, inv: .34 },
  ELBOW: { dur: .34, next: .24, hits: [l(.09, 1, { reach: .1, back: 1.4, push: -5, s: .15 })] },
  STOMP: { dur: .4, next: .3, hits: [f(.16, .9, { reach: 1.1, low: 1, s: .07 })] },
  RUSH: { dur: .6, next: .5, as: 'heavy', hits: [l([.05, .3], 1, { reach: 1.2, dz: .7, push: 5.5, up: 3.6, s: .16 })], go: [0, .3, 8] },
  JUMP: { dur: 9, air: 1 }, AIRKICK: { dur: 9, air: 1, hits: [f([.05, .5], 1, { reach: 1.25, dz: .7, hy: 1.7, push: 3, s: .12, kind: 'l', up: 3 })] },
  SLAM: { dur: 9, air: 1, as: 'heavy' }, SLAMMED: { dur: .45, as: 'heavy', inv: .3, hits: [l(.01, 1.7, { reach: 1.9, back: 1.9, dz: 1.3, push: 3.5, up: 5.8, s: .12, low: 1 })] },
  DIVE: { dur: 9, air: 1, hits: [f([.02, 2], 1.1, { reach: .8, hy: 1.4, push: 2.5, s: .07 })] },
  HOLD: { dur: 2.4 }, KNEE: { dur: .28, next: .2, hits: [] }, THROW: { dur: .45, as: 'throw', inv: .45 }, PILE: { dur: 1.05, as: 'slam', inv: 1.05 },
  SWING: { dur: .42, next: .32, as: 'weapon', hits: [l(.15, 1.7, { reach: 1.75, dz: .8, push: 6, up: 4.2, s: .18, ram: .6 })], go: [0, .14, 2] },
  BIGSWING: { dur: .68, next: .56, as: 'weapon', hits: [l(.28, 2.4, { reach: 1.9, back: 1.1, dz: 1.1, push: 6.5, up: 5, s: .22, ram: .8 })] },
  SMASH: { dur: .74, next: .6, as: 'weapon', hits: [l(.3, 2.6, { reach: 1.8, dz: 1, push: 4, up: 6.4, s: .24, low: 1 })] },
  TOSS: { dur: .36, as: 'weapon' }, PICK: { dur: .22 },
  RISE: { dur: .75, as: 'special', inv: .5, hits: [l(.1, 1.5, { reach: 1.2, back: .5, dz: .85, push: 2.4, up: 7.4, s: .13, hy: 2 }), l(.26, .9, { reach: 1.2, back: .5, dz: .85, push: 4, up: 5.5, s: .06, hy: 3 })], go: [.05, .2, 3] },
  FIREBALL: { dur: .5, as: 'special', inv: .2 },
  LARIAT: { dur: 1, as: 'special', inv: .6, hits: [.12, .34, .56].map(t => f(t, .5, { reach: 1.7, back: 1.7, dz: 1.2, s: .04, push: .5, kind: 'f', hard: 1 })).concat(l(.78, 1.1, { reach: 1.8, back: 1.8, dz: 1.3, push: 6, up: 4.8, s: .12, ram: .6 })) },
  CYCLONE: { dur: .72, as: 'special', inv: .6, hits: [.1, .25, .4].map(t => f(t, .6, { reach: 1.2, back: .8, dz: .85, hy: 1.8, s: .035, push: 5.5, hard: 1 })).concat(l(.56, 1, { reach: 1.3, back: .8, dz: .9, hy: 1.8, push: 5, up: 5 })), go: [.06, .6, 6.6] },
  BLAST: { dur: .52, as: 'special', inv: .3 },
  LEVEL: { dur: .7, inv: .9 },
  // hurt states, shared by everyone
  HURT: { dur: .34 }, DAZED: { dur: 1.5 }, FLY: { dur: 9 }, DOWN: { dur: .75 }, RISEUP: { dur: .38, inv: .7 }, KO: { dur: 9 }, HELD: { dur: 9 },
  // enemies: the time before the hit is the warning
  E_JAB: { dur: .95, hits: [f(.42, 1, { reach: 1.05 }), f(.62, 1, { reach: 1.1 })], go: [.36, .62, 1.6] },
  E_BAT: { dur: 1.1, hits: [l(.55, 1.6, { reach: 1.6, dz: .65, push: 4, up: 3.6 })] },
  E_SLIDE: { dur: 1.35, hits: [l([.5, .9], 1, { reach: .7, hy: .5, push: 3.5, up: 3.4 })], go: [.5, .92, 9.5] },
  E_THROW: { dur: .95 }, E_WHIP: { dur: 1.05, hits: [f(.52, 1.1, { reach: 2.7, dz: .42, push: 2.4 })] },
  E_CROUCH: { dur: .32 }, E_LEAP: { dur: 9 }, E_KICK: { dur: .62, hits: [l(.2, 1, { reach: 1.15, push: 4, up: 3.4 })] },
  E_SLAP: { dur: 1.15, hits: [l(.58, 1.1, { reach: 1.35, dz: .75, push: 5.5, up: 4 })] }, E_REACH: { dur: 1.1, hits: [f(.5, .3, { reach: 1.05, grab: 1 })], go: [.4, .52, 3] }, E_HOLD: { dur: 1.3 }, E_HURL: { dur: .6 },
  E_CHARGE: { dur: 1.75, hits: [l([.65, 1.35], 1.2, { reach: .85, dz: .6, push: 6, up: 4.4 })], go: [.65, 1.35, 7.5] },
  B_PUNCH: { dur: 1.15, hits: [f(.42, .8, { reach: 1.35, dz: .7 }), l(.76, 1.1, { reach: 1.5, dz: .7, push: 5, up: 4 })], go: [.36, .8, 2] },
  B_SWEEP: { dur: 1.35, hits: [l(.68, 1.2, { reach: 2.2, back: 2.2, dz: 1.5, push: 5.5, up: 4.4 })] },
  B_CHARGE: { dur: 2.6, hits: [l([.75, 2.4], 1.3, { reach: 1, dz: .7, push: 6, up: 4.8 })], go: [.75, 2.4, 8.5] },
  B_CROUCH: { dur: .85 }, B_LEAP: { dur: 9 }, B_LAND: { dur: .8, hits: [l(.01, 1.4, { reach: 2.5, back: 2.5, dz: 1.8, hy: .45, push: 5, up: 5 })] },
  B_CALL: { dur: 1.3, inv: 1.3 }, B_INTRO: { dur: 2.6, inv: 2.6 },
  E_JUGGLE: { dur: 1.45 }, E_LEGS: { dur: 1.1, hits: [l(.52, 1, { reach: 1.95, dz: .6, push: 5.5, up: 4 })] },
  R_WHIP: { dur: 1.3, hits: [l(.62, 1, { reach: 4.4, dz: .42, push: 5, up: 3.8 })] },
  R_CANE: { dur: 1, hits: [f(.34, .7, { reach: 1.4, dz: .7 }), l(.62, 1, { reach: 1.6, dz: .75, push: 5, up: 4 })], go: [.28, .62, 2] },
  R_VANISH: { dur: .5, inv: .55 }, R_DROP: { dur: 1.7 }, R_RIDE: { dur: 1.7 },
};
// ================= Pacing =================
// How heavy each blow feels: [extra build-up before it lands, extra time holding the finished pose, freeze when it lands], in seconds.
// A long build-up also earns 20% more damage. The times in MOVES are the bare move; this is added on top. Light attacks stay quick so buttons feel instant, heavy ones wind up, land and hang.
const PACE = {
  J1: [.02, .03, .1], J2: [.02, .03, .1], J3: [.05, .06, .16], FIN: [.12, .1, .25], ELBOW: [.03, .04, .16], STOMP: [.06, .04, .12], RUSH: [.03, .05, .18],
  JO0: [.13, .1, .25], JO1: [.12, .1, .25], JO2: [.13, .1, .24], JO3: [.06, .1, .27], MO0: [.16, .1, .25], MO1: [.16, .1, .26], MO2: [.15, .1, .24], MO3: [.18, .1, .27],
  KI0: [.13, .1, .24], KI1: [.12, .1, .25], KI2: [.13, .1, .23], KI3: [.13, .08, .24], VE0: [.12, .1, .23], VE1: [.12, .08, .19], VE2: [.1, .08, .22], VE3: [.12, .06, .24],
  // the big enemies: this much extra time to get out of the way
  E_SLAP: [.34, .05], E_REACH: [.34, 0], E_CHARGE: [.4, 0], E_LEGS: [.38, .05], B_PUNCH: [.38, 0], B_SWEEP: [.36, 0], B_CHARGE: [.4, 0], R_WHIP: [.36, 0], R_CANE: [.38, 0],
  SWING: [.08, .06, .22], BIGSWING: [.08, .08, .26], SMASH: [.12, .1, .28], TOSS: [.05, .05], THROW: [.08, .06], RISE: [.06, .06, .2], FIREBALL: [.08, .08], LARIAT: [.12, .06, .2], CYCLONE: [.09, .06, .18], BLAST: [.1, .08],
};
const RELEASE = { THROW: .16, TOSS: .12, FIREBALL: .18, BLAST: .2, KNEE: .05, PILE: .62 };        // when these let go or land, since they have no hits of their own
for (const [k, m] of Object.entries(MOVES)) {
  const [wind = 0, hold = 0, stop] = PACE[k] || []; m.wind = wind; m.hold = hold; const later = t => Array.isArray(t) ? t.map(n => n + wind) : t + wind;
  if (m.hits) m.hits = m.hits.map((h, i) => ({ ...h, t: later(h.t), d: h.d * (wind > .07 && !/^[EBR]_/.test(k) ? 1.2 : 1), s: stop && i === m.hits.length - 1 ? stop : h.s }));
  if (wind || hold) { m.dur += wind + hold; if (m.next) m.next += wind + hold * .4; if (m.go) m.go = [m.go[0] ? m.go[0] + wind : Math.max(0, wind - .02), m.go[1] + wind, m.go[2]]; if (m.inv) m.inv += wind; }
  const first = m.hits?.[0]?.t; m.strike = first !== undefined ? (Array.isArray(first) ? first[0] : first) : RELEASE[k] !== undefined ? RELEASE[k] + wind : 0; m.lunge = Math.max(0, m.strike - .13);
  const end = m.hits?.at(-1)?.t; m.land = end !== undefined ? (Array.isArray(end) ? end[0] : end) : m.strike; if (m.hits?.length) m.hitAt = m.hits.map(h => Array.isArray(h.t) ? h.t[0] : h.t);
}
export const ACT = Object.keys(MOVES), A = Object.fromEntries(ACT.map((k, i) => [k, i])), M = ACT.map(k => MOVES[k]);
const CHAIN = [A.J1, A.J2, A.J3], isAir = a => !!M[a].air, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
export const isAirAct = isAir;
export const free = p => p.act === A.IDLE;

// ================= State =================
const makeState = stage => ({ phase: WAIT, stage, coach: null, area: 0, wave: 0, fight: false, cam: 0, tickets: 0, time: 0, bossHp: 0, next: 1, over: 0, spawn: [], mobs: [], shots: [], rigs: [], rigT: 0, cutT: 0, moved: false, items: [], props: STAGES[stage].layout.map(([kind, x, z, loot], i) => ({ id: i + stage * 60, kind, x, z, loot, hp: PROPS[kind].hp })) });
export const newState = () => ({ ...makeState(0), diff: 1 });      // diff: which of MODES. Kept from one stage to the next
export function newPlayer(p, s) {
  if (!FIGHTERS[p.look]) p.look = 0;
  const others = s.others || [];
  Object.assign(p, { lvl: others.length ? Math.max(1, Math.min(...others.map(o => o.lvl))) : 1, xp: 0, kos: 0, best: 0, dealt: 0, chain: 0, chainT: 0, sp: T.spCost, back: 0, act: 0, at: 0, face: 1, y: 0, vy: 0, vx: 0, vz: 0, step: 0, stepT: 0, stop: 0, inv: 1.5, held: null, wpn: 0, uses: 0, runT: 0, buf: null, jumps: 0, sore: 0, soreT: 0, out: 0, hitSet: null, dir: { x: 0, z: 0 } });
  p.xp = T.xp[p.lvl - 1]; p.hp = p.max = maxHp(p);
  p.x = s.cam - 3 + p.slot * .5; p.z = 1.4 + p.slot * .85; sync(p);
}
export function startRun(s, players, emit, stage = 0, keep = false, quiet = false) {      // keep: carry levels over from the stage before. quiet: an empty street, for the tutorial
  stage = STAGES[stage] ? stage : 0; Object.assign(s, makeState(stage), { phase: PLAY, tries: 0, bossHp: 0, tickets: 1 + T.tickets + stage + (players.size > 2 ? 1 + stage : 0) });
  for (const p of players.values()) { const lvl = keep ? p.lvl : stage ? T.startLevel : 1, xp = keep ? p.xp : T.xp[lvl - 1]; newPlayer(p, { ...s, others: [] }); p.lvl = lvl; p.xp = xp; p.hp = p.max = maxHp(p); }
  if (quiet) { s.props = []; return; } emit('area', { n: 0, s: stage });
}
export function retry(s, players, emit) {      // carry on from the area where everyone went down, with levels kept
  Object.assign(s, { phase: PLAY, tickets: 1 + T.tickets + s.stage + (players.size > 2 ? 1 + s.stage : 0), mobs: [], shots: [], rigs: [], rigT: 0, spawn: [], wave: 0, fight: false, over: 0, tries: (s.tries || 0) + 1 });
  for (const p of players.values()) { revive(p, 1, emit); p.x = s.cam - 2 + p.slot * .6; p.sp = Math.max(p.sp, cost(p)); p.wpn = 0; }
}
const sync = e => { e.t8 = clamp(e.at * 50, 0, 255); e.hf = e.face > 0; e.hx = e.x; e.hz = e.z; e.ice = e.stop > 0; e.safe = e.inv > 0; e.runs = e.runT > T.runAfter; };      // the copies guests receive

// ================= Walking: runs on every device =================
// Guests follow the host (hx, hz) whenever their fighter isn't free to walk.
export function move(p, input, dt, s, guest) {
  if (s.phase === OVER || p.stop > 0) return;
  if (p.rollT > 0) {       // a dodge roll carries on by itself, and starts at once on a guest's own screen
    if (p.act >= A.HURT && p.act <= A.HELD) p.rollT = 0; else { const v = T.roll * (.6 + .8 * p.rollT / T.rollTime) * dt; p.rollT -= dt; p.x += p.rollX * v; p.z += p.rollZ * v * .85; fence(p, s); return; }
  }
  if (guest && (p.pred > 0 || !(free(p) || isAir(p.act) || p.act === A.LARIAT))) { if (p.hx !== undefined && !free(p)) { const k = Math.min(1, dt * 14); p.x += (p.hx - p.x) * k; p.z += (p.hz - p.z) * k; } p.runT = 0; return; }
  const v = speed(p); let sx = 0, sz = 0;
  if (free(p)) {
    const way = Math.abs(input.x) > .75 ? Math.sign(input.x) : 0;
    p.runT = way && way === p.runWay ? p.runT + dt : 0; p.runWay = way;
    const k = running(p) ? T.run * (has(p, 'blur') ? 1.2 : 1) : 1;
    sx = input.x * v * k; sz = input.z * v * T.depthRun; if (Math.abs(input.x) > .15) p.face = Math.sign(input.x);
  } else if (isAir(p.act) && p.act !== A.DIVE && p.act !== A.SLAM) { sx = input.x * v * (p.fast ? T.run : 1.1); sz = input.z * v * T.depthRun * .75; }
  else if (p.act === A.LARIAT) { sx = input.x * v * .8; sz = input.z * v; }
  p.x += sx * dt; p.z += sz * dt; fence(p, s);
}
export const running = p => p.runT > T.runAfter;
const fence = (p, s) => { p.x = clamp(p.x, s.cam - T.view + .4, s.cam + T.view - .4); const [a, b] = lane(s); p.z = clamp(p.z, a, b); };

// ================= Buttons =================
// a punch, h heavy, j jump, s special. Returns the move that would start now, or null. Guests use it to answer instantly.
export function plan(p, b, dir, s) {
  const m = M[p.act], me = FIGHTERS[p.look]; if (b === 'r' && (p.act === A.HOLD || p.act === A.KNEE)) return null;
  if (p.act === A.HOLD) return b === 'a' ? A.KNEE : b === 'h' ? A.THROW : b === 'j' ? (has(p, 'pile') ? A.PILE : A.THROW) : canSpecial(p) ? A[me.sp] : null;
  if (p.act === A.KNEE) return null;
  if (isAir(p.act)) {
    if (b === 'j' || b === 'r') return p.act === A.JUMP && p.jumps < 2 && p.at < T.tapTwice ? A.ROLL : null;      // the second tap turns the jump into a roll
    if (p.act !== A.JUMP) return null;
    if (b === 's') return has(p, 'air') && canSpecial(p) ? A.CYCLONE : null;
    return b === 'h' ? (has(p, 'slam') ? A.SLAM : has(p, 'dive') ? A.DIVE : A.AIRKICK) : A.AIRKICK;
  }
  // Attacks can be broken off so the buttons never feel dead: jump and roll during the build-up, and jump, roll or special as soon as the last blow has landed. Heavy follows a light hit at once.
  const blow = m.strike > 0 && p.act < A.HURT && m.as !== 'special' && m.as !== 'throw', out = blow && (p.at >= m.land + .07 && 'jrs'.includes(b) || p.at < m.strike - .06 && 'jr'.includes(b) || CHAIN.includes(p.act) && b === 'h' && p.at >= m.strike + .03);
  const chain = m.next && p.at >= m.next || out;
  if (!free(p) && !chain) return null;
  if (b === 's') return canSpecial(p) ? (me.sp === 'RISE' && has(p, 'fire') && Math.abs(dir.x) > .4 ? A.FIREBALL : A[me.sp]) : null;
  if (b === 'j') return A.JUMP; if (b === 'r') return A.ROLL;
  if (p.wpn) return b === 'h' ? A.TOSS : A[WEAPONS[p.wpn].act];
  if (running(p) && free(p)) return A.RUSH;
  if (b === 'h') return A[me.heavy[p.stepT > 0 ? Math.min(3, p.step) : 0]];
  if (s.items.some(i => i.kind >= ITEM.BAT && near(p, i, .95, .75)) && !s.mobs.some(o => up(o) && near(p, o, 1.4, .7))) return A.PICK;
  const face = Math.abs(dir.x) > .3 ? Math.sign(dir.x) : p.face, ahead = o => { const d = (o.x - p.x) * face; return d > -.2 && d < (o.act === A.DOWN ? 1.4 : 2.4) && Math.abs(o.z - p.z) < .85; };
  if (!s.mobs.some(o => up(o) && ahead(o))) {
    if (has(p, 'elbow') && s.mobs.some(o => up(o) && (p.x - o.x) * p.face > .1 && (p.x - o.x) * p.face < 1.3 && Math.abs(o.z - p.z) < .6)) return A.ELBOW;
    if (s.mobs.some(o => o.act === A.DOWN && o.hp > 0 && ahead(o))) return A.STOMP;
  }
  const seq = has(p, 'chain') ? [...CHAIN, A.J1, A.J2, A.FIN] : has(p, 'finish') || has(p, 'wave') ? [...CHAIN, A.FIN] : CHAIN;
  return seq[p.stepT > 0 ? p.step % seq.length : 0];
}
const near = (p, o, dx, dz) => Math.abs(p.x - o.x) < dx && Math.abs(p.z - o.z) < dz;
const up = o => o.hp > 0 && o.act !== A.DOWN && o.act !== A.FLY;
export const cost = p => T.spCost * (has(p, 'cheap') ? .5 : 1);
export const stored = p => Math.min(T.spStore, Math.floor(p.sp / cost(p) + 1e-6));
const charge = (p, n) => { p.sp = Math.min(cost(p) * T.spStore, p.sp + n); };
const canSpecial = p => p.sp >= cost(p) || p.hp > p.max * T.hpCost + 1;

export function press(p, b, dir, s, emit) {      // host: a button was pressed
  if (!'ahjsr'.includes(b) || b.length !== 1 || s.phase === OVER) return; if (s.coach) emit = s.coach.hear(emit);
  p.dir = { x: clamp(+dir?.x || 0, -1, 1), z: clamp(+dir?.z || 0, -1, 1) };
  if (p.act === A.HELD && p.grabber) { p.grabber.grip -= .13; return; }
  if (b === 'j' && p.buf?.b === 'j') b = 'r';
  // Quick fingers: Heavy waits until every punch you tapped has come out, so the combo you pressed is the one you get.
  if (b === 'a') { p.taps = s.time - (p.tapAt ?? -9) < .6 ? (p.taps || 0) + 1 : 1; p.tapAt = s.time; }
  const owed = b === 'h' && p.stepT > 0 && s.time - p.tapAt < .6 && CHAIN.includes(p.act) ? clamp(Math.min(3, p.taps || 0) - p.step, 0, 2) : 0;
  p.buf = owed ? { b: 'a', then: 'a'.repeat(owed - 1) + 'h', t: .5 } : { b, t: .32 };
  tryBuf(p, s, emit);
}
function tryBuf(p, s, emit) {
  if (!p.buf || p.stop > 0) return;
  const a = plan(p, p.buf.b, p.dir, s); if (a === null) return;
  const b = p.buf.b; p.buf = p.buf.then ? { b: p.buf.then[0], then: p.buf.then.slice(1), t: .5 } : null; const held = p.held;
  if (Math.abs(p.dir.x) > .3 && !isAir(p.act) && a !== A.KNEE && a !== A.ELBOW) p.face = Math.sign(p.dir.x);
  if (a === A.JUMP) { p.jumps = isAir(p.act) ? p.jumps + 1 : 1; p.fast = running(p); p.vy = T.jump; begin(p, a); emit('jump', { x: p.x, z: p.z }); return; }
  if (a === A.ROLL) { startRoll(p, p.dir); p.vy = -9; p.lean = p.stride = 0; p.slip = .95; p.step = 0; p.stepT = 0; begin(p, a); emit('roll', { id: p.id }); return; }
  p.power = p.slip > 0 && has(p, 'slip') ? 1.6 : 1;
  if (b === 's') {
    if (p.sp >= cost(p)) p.sp -= cost(p); else { const c = p.max * T.hpCost; p.hp -= c; p.back = Math.min(p.max - p.hp, p.back + c); }
    if (held) drop(p, s);
  }
  if (a === A.PICK) { const i = s.items.find(i => i.kind >= ITEM.BAT && near(p, i, .95, .75)); s.items.splice(s.items.indexOf(i), 1); p.wpn = i.kind; p.uses = i.uses ?? WEAPONS[i.kind].uses; emit('pick', { x: p.x, z: p.z, k: i.kind }); }
  if (a === A.SLAM) p.vy = 3; if (a === A.DIVE) { p.vy = -9; p.vx = p.face * 8; }
  if (a === A.KNEE) return knee(p, s, emit);
  if ([A.J1, A.J2, A.J3, A.FIN].includes(a)) { p.step = p.stepT > 0 ? p.step + 1 : 1; p.stepT = .75; if (a === A.FIN) { p.step = 0; p.taps = 0; } } else { p.step = 0; p.stepT = 0; p.taps = 0; }
  begin(p, a); aimAssist(p, s); emit('swing', { x: p.x, z: p.z, a, id: p.id });
}
export function startRoll(p, dir) { const n = Math.hypot(dir.x, dir.z); p.rollX = n > .3 ? dir.x / n : p.face; p.rollZ = n > .3 ? dir.z / n : 0; if (Math.abs(p.rollX) > .3) p.face = Math.sign(p.rollX); p.rollT = T.rollTime; }
function begin(e, a) { e.act = a; e.at = 0; e.hitSet = new Map(); e.did = e.boomed = false; e.aimed = -1; e.inv = Math.max(e.inv || 0, M[a].inv || 0); if (e.runT) e.runT = 0; }
// How far away someone is when the fist or foot visibly reaches them, measured from each fighter's own animation. Moves that hit all round, and any not listed, stop near the end of their reach.
const TOUCH = [{ J1: [1.15], J2: [1.23], J3: [1.06], FIN: [1.37], JO0: [1.17], JO1: [1.29], JO2: [1.33], JO3: [1.04, .88, 1.02, 1.15] }, { J1: [1.33], J2: [1.15], J3: [1.42], FIN: [1.55], MO0: [1.41], MO1: [1.3], MO2: [1.35], MO3: [1.25] }, { J1: [1.33], J2: [1.33], J3: [1.24], FIN: [1.33], KI0: [1.49], KI1: [1.38], KI2: [1.02], KI3: [1.47, 1.19] }, { J1: [.98], J2: [1.26], J3: [1.29], FIN: [1.28], VE0: [1.46], VE1: [1.26], VE2: [1.2], VE3: [1.03, .9, .92, .88] }];
const contact = (p, i = 0) => { const own = TOUCH[p.look]?.[ACT[p.act]], h = M[p.act].hits?.[i]; return own ? own[Math.min(i, own.length - 1)] : h && h.reach > 1 && !(h.back > .5) && !h.flip && !h.low ? h.reach * .92 : 0; };
const reachOf = (p, h, i) => TOUCH[p.look]?.[ACT[p.act]] ? Math.max(h.reach, contact(p, i) + T.spare) : h.reach;      // always enough left over for the last blow's push
function aimAssist(p, s, i = 0) {      // lines you up with the person you are clearly aiming at
  let best = null, bd = 9; for (const o of s.mobs) if (up(o)) { const d = (o.x - p.x) * p.face, dz = Math.abs(o.z - p.z); if (d > -.1 && d < 2.5 && dz < 1.15 && d + dz * 2 < bd) { bd = d + dz * 2; best = o; } }
  const steps = !!M[p.act].go || p.act === A.STOMP; p.lean = best ? clamp((best.z - p.z), -.8, .8) : 0; p.aim = !!best && steps && p.act !== A.RUSH; p.stride = p.aim ? clamp(Math.abs(best.x - p.x) - (contact(p, i) || T.gap) - (MOBS[best.kind].r - .35), 0, T.stepIn) : 0;
}

// ================= Hitting =================
function swing(e, s, team, emit) {
  const m = M[e.act]; if (!m.hits) return;
  m.hits.forEach((h, i) => {
    const on = Array.isArray(h.t) ? e.at >= h.t[0] && e.at <= h.t[1] : e.at >= h.t && !e.hitSet.has('x' + i);
    if (!on) return; if (!Array.isArray(h.t)) e.hitSet.set('x' + i, 1);
    const who = team ? s.mobs : s.crew;
    for (const o of who) {
      if (e.hitSet.has(i + ':' + o.id) || (h.one && e.hitSet.has('one')) || o.inv > 0 || o.act === A.KO || (o.hp <= 0 && !team)) continue;
      if (o.act === A.DOWN && !h.low) continue; if (o.act === A.RISEUP) continue;
      const d = (o.x - e.x) * e.face, r = o.kind !== undefined ? MOBS[o.kind].r - .35 : 0;
      if (d < -(h.back || .25) - r || d > (team ? reachOf(e, h, i) : h.reach) + r || Math.abs(o.z - e.z) > (h.dz || .55) + r || Math.abs(o.y - e.y) > (h.hy || 1.35)) continue;
      if (o.act === A.HELD && !team) continue;
      e.hitSet.set(i + ':' + o.id, 1); if (h.one) e.hitSet.set('one', 1);
      const hit = h.back > .5 ? { ...h, i, way: Math.sign(o.x - e.x) || e.face } : { ...h, i };       // all-round attacks push people away from you
      if (team) hurtMob(o, e, e.act === A.RUSH && !has(e, 'blur') && o.kind === BOUNCER ? { ...hit, kind: 'f' } : hit, s, emit, m.as || 'light'); else hurtPlayer(o, e, hit, s, emit);
      if (team && e.act === A.DIVE) { e.vy = 7; e.act = A.JUMP; e.at = 0; e.jumps = 2; }
    }
    if (team) for (const o of s.props) { const d = (o.x - e.x) * e.face; if (o.hp > 0 && !e.hitSet.has('p' + o.id) && d > -(h.back || .3) - .3 && d < h.reach + .35 && Math.abs(o.z - e.z) < (h.dz || .55) + .35) { e.hitSet.set('p' + o.id, 1); smash(o, s, emit, e); } }
  });
}
function smash(o, s, emit, by) {
  o.hp--; if (by) by.stop = .05; emit('smash', { x: o.x, z: o.z, k: o.kind, dead: o.hp <= 0 });
  if (o.hp <= 0) { s.props.splice(s.props.indexOf(o), 1); if (o.kind === 5) { emit('bang', { x: o.x, z: o.z }); if (by) boom({ x: o.x, z: o.z, ref: by }, 2.7, 2.2, s, emit); } if (o.loot) s.items.push({ id: s.next++ & 65535, kind: o.loot, x: o.x, z: clamp(o.z + (o.z < 2 ? .7 : -.3), .3, T.depth) }); }
}
function hurtMob(o, p, h, s, emit, as) {
  const kind = MOBS[o.kind], airborne = o.act === A.FLY; if (airborne && o.jug >= 4) return;
  let d = h.d * attack(p) * mode(s).deal * (p.power || 1) * (airborne ? .7 : 1) * (o.act === A.HELD ? 1.4 : 1) * rnd(.94, 1.06); if (airborne) o.jug++;
  o.hp -= d; o.lastBy = p; p.dealt += d; if (h.low && kind.topple) o.poise = 0; if (!h.quiet) { p.stop = Math.max(p.stop, h.s); p.inv = Math.max(p.inv, .1); } if (kind.firm) { o.stop = Math.min(h.s, o.give); o.give -= o.stop; } else o.stop = h.s;      // nobody can hit you while your own blow freezes you
  if (!h.quiet && o.act !== A.HELD) { const far = contact(p, h.i) + kind.r - .35, d = (o.x - p.x) * p.face; if (far > .5 && d > 0 && d < far) { if (kind.firm) p.x -= p.face * Math.min(.3, far - d); else o.x += p.face * Math.min(.6, far - d); } }      // hit from too close: they are knocked out to the end of the fist or foot (big ones shove you back instead)
  if (as !== 'special') charge(p, T.spHit); if (p.back > 0) { const b = Math.min(p.back, d * T.winBack); p.back -= b; p.hp = Math.min(p.max, p.hp + b); }
  p.chain++; p.chainT = 2.2; p.best = Math.max(p.best, p.chain);
  const way = h.flip ? -p.face : h.way || p.face, dead = o.hp <= 0; let type = h.kind; if (!kind.firm || dead) o.face = -way;
  if (dead) { type = 'l'; o.stop = Math.max(o.stop, .2); if (!h.quiet) p.stop = Math.max(p.stop, .17); }
  else if (kind.boss) type = null;
  else if (kind.poise) { if (!(o.guard > 0)) o.poise -= d * (h.kind === 'l' ? 1.4 : 1); if (o.poise > 0 || o.guard > 0) type = null; else { o.broke = (o.broke || 0) + 1; o.poise = kind.poise * o.tough * (1 + .5 * o.broke); o.guard = kind.guard; type = kind.topple ? 'l' : 'z'; o.daze = 9; if (kind.topple) { h = { ...h, push: Math.max(4.5, Math.abs(h.push)), up: 4.5, ram: 1 }; emit('timber', { x: o.x, z: o.z }); } } }
  emit('hit', { x: o.x - way * .2, y: o.y + (h.low ? .3 : 1), z: Math.max(p.z, o.z), d: Math.round(d), h: type === 'l' || h.kind === 'l' || h.daze ? 2 : h.s > .1 ? 1 : 0, s: Math.round((h.quiet ? 0 : o.stop) * 100), w: way, dead: dead ? 1 : 0, id: o.id, by: p.id, a: type ? 0 : 1 });
  if (dead) finish(o, p, as, s, emit);
  if (o.act === A.HELD && type !== 'l') return;
  if (o.act === A.HELD || o.hold) letGo(o, s);
  if (type === 'l') { launch(o, way * Math.abs(h.push) * (dead ? 1.15 : 1) * (kind.firm ? .7 : 1), Math.max(h.up || 0, dead ? 4 : 0)); if (h.ram) o.ram = { by: p, d: h.ram * attack(p), hit: new Set([o.id]), as }; }
  else if (type === 'f' || type === 'z') {
    if (airborne) { o.vy = Math.max(o.vy, 3); o.vx = way * 1.5; return; }
    o.daze = (o.daze || 0) + (h.daze ? 9 : type === 'z' ? 2 : 1); o.dazeT = 1.4; o.vx = way * h.push * 1.6; o.tok = false;
    if (o.daze >= 4 && !(h.hard && type === 'f')) { o.daze = 0; begin(o, A.DAZED); if (kind.big) o.at = .5; emit('daze', { id: o.id }); } else if (o.act !== A.DAZED || type === 'f' && o.at > 1) begin(o, A.HURT);
  }
}
const launch = (o, vx, vy) => { if (o.act !== A.FLY) o.jug = 0; begin(o, A.FLY); o.inv = 0; o.y = Math.max(o.y, .05); o.vx = vx; o.vy = vy; o.vz = 0; o.bounced = false; o.tok = false; };
function finish(o, p, as, s, emit) {
  if (o.done) return; o.done = true; p.kos++;
  if (s.coach) return;      // no XP in the tutorial
  const xp = MOBS[o.kind].xp * (T.finish[as] || 1); gain(p, xp, s, emit); for (const q of s.crew) if (q !== p) gain(q, MOBS[o.kind].xp * T.share, s, emit);
  emit('xp', { x: o.x, z: o.z, n: Math.round(xp), id: p.id, as });
  if (has(p, 'hype')) charge(p, 8);
  if (has(p, 'wind')) p.hp = Math.min(p.max, p.hp + 5);
  if (o.wpn) { s.items.push({ id: s.next++ & 65535, kind: o.wpn, x: o.x, z: o.z, uses: 6 }); o.wpn = 0; }
  if (MOBS[o.kind].boss) { s.spawn = []; s.rigs = []; }      // nobody else shows up once he is beaten
  if (MOBS[o.kind].boss) for (const m of s.mobs) if (m !== o && m.hp > 0) { m.hp = 0; finish(m, p, 'light', s, emit); launch(m, rnd(-4, 4), 5); }
}
function gain(p, n, s, emit) {
  p.xp += n; while (p.lvl < MAX_LEVEL && p.xp >= T.xp[p.lvl]) {
    p.lvl++; const old = p.max; p.max = maxHp(p); if (p.act !== A.KO) { p.hp = Math.min(p.max, p.hp + p.max - old + p.max * .2); p.back = 0; } charge(p, T.spLevel);
    if (p.act !== A.KO) p.cheer = true; emit('level', { id: p.id, n: p.lvl });
  }
}
function hurtPlayer(p, o, h, s, emit) {
  if (p.inv > 0 || s.phase !== PLAY) return;
  if (h.grab) { if (!free(p) && p.act !== A.HURT && !M[p.act].next) return; o.hold = p; o.grip = 1; begin(o, A.E_HOLD); if (p.held) drop(p, s); begin(p, A.HELD); p.grabber = o; p.y = 0; emit('grab', { x: p.x, z: p.z }); return; }
  const d = h.d * (MOBS[o.kind]?.dmg ?? o.dmg) * mode(s).take * T.hurt * STAGES[s.stage].hurt * (1 + T.crowdHit * (s.crew.length - 1)) * rnd(.92, 1.08); p.hp = s.coach ? Math.max(p.hp - d, p.max * .2) : p.hp - d; p.back = 0; p.stop = h.s; if (o.stop !== undefined) o.stop = h.s; p.chain = 0; p.buf = null;
  const way = h.way || o.face; if (p.y < .1) p.face = -way; p.sore = p.soreT > 0 ? p.sore + 1 : 1; p.soreT = 1.3;
  const fall = h.kind === 'l' || p.y > .1 || p.sore >= 4 || p.hp <= 0;
  emit('ouch', { x: p.x, y: p.y + 1, z: p.z, d: Math.round(d), h: fall ? 1 : 0, w: way, id: p.id });
  if (!fall && has(p, 'tough') && !free(p) && p.act !== A.HURT) return;
  if (p.held) drop(p, s);
  if (fall) { if (p.wpn) { s.items.push({ id: s.next++ & 65535, kind: p.wpn, x: p.x, z: p.z, uses: p.uses }); p.wpn = 0; } p.hp = Math.max(0, p.hp); launch(p, way * h.push, h.up || 4); p.sore = 0; } else { begin(p, A.HURT); p.vx = way * h.push * 1.4; }
}

// ================= Grabs =================
const drop = (p, s) => { const o = p.held; p.held = null; if (o && o.act === A.HELD) begin(o, A.HURT); };
function letGo(o, s) { if (o.hold) { const p = o.hold; o.hold = null; if (p.act === A.HELD) { p.act = 0; p.at = 0; p.inv = .5; p.grabber = null; } } for (const p of s.crew) if (p.held === o) { p.held = null; if (p.act === A.HOLD || p.act === A.KNEE) { p.act = 0; p.at = 0; } } }
function tryGrab(p, s, input, emit) {
  if (!free(p) || p.wpn || running(p) || !(input.x || input.z) || p.noGrab > 0) return;
  const any = has(p, 'grab');
  for (const o of s.mobs) {
    const d = (o.x - p.x) * p.face; if (MOBS[o.kind].boss || MOBS[o.kind].topple || o.hp <= 0 || o.y > .1 || d < .05 || d > .85 || Math.abs(o.z - p.z) > .45 || input.x * p.face < .1) continue;
    if (!(o.act === A.DAZED || (any && o.kind !== BOUNCER && (o.act === A.HURT || o.act === A.IDLE)))) continue;
    p.held = o; p.knees = 0; begin(p, A.HOLD); begin(o, A.HELD); o.tok = false; o.face = -p.face; emit('grab', { x: p.x, z: p.z }); return;
  }
}
function knee(p, s, emit) {
  const o = p.held; if (!o) { p.act = 0; return; } p.knees++; begin(p, A.KNEE);
  hurtMob(o, p, p.knees >= 3 ? { ...MOVES.HEAVY.hits[0], d: 1.1 } : { d: .75, s: .11, kind: 'f', push: 0 }, s, emit, p.knees >= 3 ? 'heavy' : 'light');
  if (p.knees >= 3) p.held = null;
}
function throwHeld(p, s, emit) {
  const o = p.held; p.held = null; if (!o) return; const k = has(p, 'bowl') ? 2 : 1;
  o.act = A.HURT; o.y = .6; o.x = p.x + p.face * .5;
  hurtMob(o, p, { d: 1.7, kind: 'l', push: 9, up: 4.4, s: .06, ram: 1.3 * k, way: p.face }, s, emit, 'throw'); if (o.act !== A.FLY) launch(o, p.face * 7, 4); o.ram = { by: p, d: 1.3 * k * attack(p), hit: new Set([o.id]), as: 'throw' };
  emit('throw', { x: p.x, z: p.z });
}
function ram(o, s, emit) {       // a flying body knocks down whoever it hits
  for (const m of s.mobs) if (!o.ram.hit.has(m.id) && m.hp > 0 && up(m) && !(m.inv > 0) && Math.abs(m.x - o.x) < .85 && Math.abs(m.z - o.z) < .8 && Math.abs(m.y - o.y) < 1.6) {
    o.ram.hit.add(m.id); hurtMob(m, o.ram.by, { d: o.ram.d / attack(o.ram.by), kind: 'l', push: 4.5, up: 4, s: .07, way: Math.sign(o.vx) || 1, quiet: 1 }, s, emit, o.ram.as);
  }
}

export function leave(p, s) { s.crew = (s.crew || []).filter(q => q !== p); if (p.held) drop(p, s); if (p.grabber) { p.grabber.hold = null; } }

// ================= One tick of the game =================
export function step(s, players, dt, emit) {
  if (s.coach) emit = s.coach.hear(emit);
  s.crew = [...players.values()]; s.others = s.crew;
  if (s.phase === PLAY) { s.time += dt; if (s.coach) s.coach.step(dt); else stage(s, dt, emit); }
  if (s.phase !== OVER) for (const p of s.crew) stepPlayer(p, s, dt, emit);
  for (const m of [...s.mobs]) stepMob(m, s, dt, emit);
  for (const b of [...s.shots]) stepShot(b, s, dt, emit);
  for (const g of [...s.rigs]) stepRig(g, s, dt, emit);
  camera(s, dt); for (const p of s.crew) { if (p.act !== A.HELD) fence(p, s); sync(p); } for (const m of s.mobs) { sync(m); m.pct = Math.max(0, m.hp / m.max); }
  if (s.phase === PLAY && s.crew.length && s.tickets <= 0 && s.crew.every(p => p.act === A.KO)) { s.over += dt; if (s.over > 1.5) { s.phase = OVER; emit('over', {}); } } else s.over = 0;
}
function body(e, s, dt, emit) {   // flying, sliding and landing, the same for everyone
  const m = M[e.act];
  if (m.go && !(e.aim && e.act < A.HURT) && e.at >= m.go[0] && e.at < m.go[1]) e.x += e.face * m.go[2] * dt;
  if (e.act === A.FLY) {
    e.vy -= T.gravity * dt; e.y += e.vy * dt; e.x += e.vx * dt;
    const lo = s.cam - T.view, hi = s.cam + T.view; if (e.off) return false; if (areaOf(s)?.roof && e.kind !== undefined && !MOBS[e.kind].boss && s.fight && (e.x < lo - .3 || e.x > hi + .3)) { e.off = true; e.ram = null; if (e.hp > 0) { e.hp = 0; if (e.lastBy) finish(e, e.lastBy, 'throw', s, emit); } emit('off', { x: e.x, z: e.z }); return false; } if (areaOf(s)?.roof && e.kind !== undefined && !MOBS[e.kind].boss) {} else if ((e.x < lo && e.vx < 0) || (e.x > hi && e.vx > 0)) { e.x = clamp(e.x, lo, hi); if (Math.abs(e.vx) > 3) emit('wall', { x: e.x, y: e.y + .6, z: e.z }); e.vx *= -.4; }
    if (e.y <= 0) { e.y = 0; if (!e.bounced && Math.abs(e.vy) > 3) { e.bounced = true; e.vy = 2.8; e.y = .02; e.vx *= .5; emit('thud', { x: e.x, z: e.z }); } else { e.vx = 0; e.ram = null; return true; } }
  } else if (e.act === A.HURT || e.act === A.DAZED) { e.x += e.vx * dt; e.vx *= Math.exp(-dt * 11); }
  return false;
}
function stepPlayer(p, s, dt, emit) {
  if (p.stop > 0) { p.stop -= dt; return; } p.inv = Math.max(0, p.inv - dt);
  p.slip = Math.max(0, (p.slip || 0) - dt); p.stepT = Math.max(0, p.stepT - dt); p.soreT = Math.max(0, p.soreT - dt); p.noGrab = Math.max(0, (p.noGrab || 0) - dt); p.chainT -= dt; if (p.chainT <= 0) p.chain = 0;
  charge(p, T.spIdle * dt); if (p.buf && !(M[p.act].next && p.at < M[p.act].next) && (p.buf.t -= dt) <= 0) p.buf = null;      // a button pressed during an attack always waits for its turn
  const m = M[p.act], quick = m.hits && p.act < A.RISE ? haste(p) : 1; p.at += dt * quick;
  if (p.act === A.KO) { p.out -= dt; if (p.out <= 0 && s.tickets > 0 && s.phase === PLAY) { s.tickets--; revive(p, 1, emit); } return; }
  if (body(p, s, dt, emit)) { if (p.hp <= 0) { begin(p, A.KO); p.out = 2.5; emit('ko', { id: p.id, left: s.tickets }); return; } begin(p, A.DOWN); p.at = .3; }
  if (p.act === A.HELD) { const o = p.grabber; if (!o || o.hold !== p || o.hp <= 0) { p.act = 0; p.grabber = null; } else { p.x = o.x + o.face * .75; p.z = o.z + .02; p.y = .35; } return; }
  // step in before every blow, arriving just as it lands. People move and get knocked back, so aim again shortly before each one
  { const own = TOUCH[p.look]?.[ACT[p.act]], n = p.act && !free(p) && m.hitAt ? m.hitAt.findIndex((t, i) => t > p.at - 1e-6 && (i === 0 || own)) : -1, step = dt * quick;
    if (n >= 0) { const left = m.hitAt[n] - p.at; if (left <= .14) { if (p.aimed !== n) { p.aimed = n; if (p.aim) aimAssist(p, s, n); } const k = Math.min(1, step * 1.7 / Math.max(left, step)), a = p.lean * k || 0, b = p.stride * k || 0; p.z += a; p.lean -= a; p.x += p.face * b; p.stride -= b; } }
    else if (m.strike > 0 && !m.hits?.length && p.at >= m.lunge && p.at < m.lunge + .15 && !free(p)) { const k = Math.min(1, dt * 16), a = p.lean * k || 0, b = p.stride * k || 0; p.z += a; p.lean -= a; p.x += p.face * b; p.stride -= b; } }
  swing(p, s, true, emit);
  if (isAir(p.act) || p.y > 0) {
    if (p.act !== A.CYCLONE) { p.vy -= (p.act === A.SLAM && p.at > .15 ? 60 : T.gravity) * dt; p.y += p.vy * dt; } if (p.act === A.DIVE) p.x += p.vx * dt;
    if (p.act === A.CYCLONE && p.at > m.dur - .04) { p.act = A.JUMP; p.at = 0; p.vy = 0; p.jumps = 2; }
    if (p.y <= 0 && p.act !== A.CYCLONE && p.act !== A.FLY) { p.y = 0; p.vy = 0; if (p.act === A.SLAM) { begin(p, A.SLAMMED); emit('quake', { x: p.x, z: p.z, r: 1.9 }); } else if (isAir(p.act)) { if (p.act === A.DIVE && has(p, 'comet')) boom(p, 1.8, 1, s, emit); p.act = 0; p.at = 0; p.jumps = 0; } }
  }
  if (p.act === A.HOLD || p.act === A.KNEE) { const o = p.held; if (!o || o.act !== A.HELD) { if (p.act === A.HOLD) { p.act = 0; p.held = null; } } else { o.x = p.x + p.face * .62; o.z = p.z - .01; o.face = -p.face; if (p.act === A.HOLD && p.at > m.dur) { drop(p, s); p.act = 0; p.noGrab = .6; } } }
  const w = m.wind || 0, f = p.face, sh = (kind, o) => s.shots.push({ id: s.next++ & 65535, kind, x: p.x + f * .7, z: p.z, y: .95, vx: f * 11, vy: 0, by: p, life: 1.1, hit: new Set(), ...o });
  if (!p.did) {
    if (p.act === A.THROW && p.at > .16 + w) { p.did = true; throwHeld(p, s, emit); }
    if (p.act === A.PILE) { const o = p.held; if (o) { o.x = p.x + f * .15; o.y = p.y = Math.sin(Math.min(1, p.at / .62) * Math.PI) * 1.9; } if (p.at > .62) { p.did = true; p.y = 0; if (o) { p.held = null; o.y = 0; o.act = A.HURT; hurtMob(o, p, { d: 3.6, kind: 'l', push: 2, up: 4.6, s: .16, way: f }, s, emit, 'slam'); } boom(p, 1.8, .9, s, emit, o); } }
    if (p.act === A.TOSS && p.at > .12 + w) { p.did = true; sh([2, 3, 6][p.wpn - 3], { d: [1.8, 2.6, 3][p.wpn - 3], vx: f * 13, as: 'weapon' }); p.wpn = 0; }
    if (p.act === A.FIREBALL && p.at > .18 + w) { p.did = true; if (has(p, 'twin')) for (const o of [-.6, .6]) sh(4, { d: 1.6, as: 'special', vx: f * 10, z: p.z + o }); else sh(4, { d: 2, as: 'special', vx: f * 10 }); }
    if (p.act === A.BLAST && p.at > .2 + w) { p.did = true; const all = has(p, 'pierce'); for (const w of has(p, 'encore') ? [f, -f] : [f]) sh(5, { d: all ? 1.6 : 1.9, pierce: all ? 9 : 2, as: 'special', x: p.x + w * .7, vx: w * 8.5, wide: 1.1, life: .85 }); if (has(p, 'heal')) for (const q of s.crew) if (q.act !== A.KO && Math.hypot(q.x - p.x, q.z - p.z) < 5) { q.hp = Math.min(q.max, q.hp + q.max * .06); emit('heal', { id: q.id }); } }
    if (p.act === A.FIN && has(p, 'wave') && p.at > .16 + w) { p.did = true; boom({ ...p, x: p.x + f * 1.1, ref: p }, 1.5, .9, s, emit); }
    if (p.act === A.SMASH && p.at > .31 + w && !p.boomed) { p.boomed = true; boom({ x: p.x + f * 1.1, z: p.z, ref: p }, 1.9, .9, s, emit); }
    if ((p.act === A.SWING || p.act === A.BIGSWING || p.act === A.SMASH) && p.at > .3 + w) { p.did = true; if ([...p.hitSet.keys()].some(k => !k.startsWith('x')) && --p.uses <= 0) { p.wpn = 0; emit('break', { x: p.x + f, z: p.z }); } }
    if (p.act === A.LARIAT && has(p, 'quake') && p.at > .78 + w) { p.did = true; boom(p, 3, 1.3, s, emit); }
  }
  if (p.act !== A.HOLD && !isAir(p.act) && p.act !== A.FLY && p.at >= m.dur && !free(p)) {
    if (p.act === A.KNEE && p.held) { p.act = A.HOLD; p.at = Math.min(1.6, p.knees * .3); } else if (p.act === A.DOWN) begin(p, A.RISEUP); else { p.act = 0; p.at = 0; }
  }
  if (p.cheer && free(p)) { p.cheer = false; begin(p, A.LEVEL); p.at = .25; for (const o of s.mobs) if (o.hp > 0 && up(o) && !MOBS[o.kind].firm && !(o.inv > 0) && Math.hypot(o.x - p.x, o.z - p.z) < 2.2) launch(o, Math.sign(o.x - p.x || 1) * 5, 4); }
  if (p.act === A.LEVEL && p.at > .45) p.act = 0;
  tryBuf(p, s, emit); tryGrab(p, s, p.input, emit);
  for (const i of s.items) if (i.kind <= ITEM.MEAL && near(p, i, .7, .6) && p.hp < p.max && p.y < .6) { s.items.splice(s.items.indexOf(i), 1); const big = has(p, 'feast'), n = i.kind === ITEM.MEAL ? .6 : .25; p.hp = Math.min(p.max, p.hp + p.max * n * (big ? 2 : 1)); emit('eat', { id: p.id, k: i.kind }); if (big) for (const q of s.crew) if (q !== p && q.act !== A.KO) { q.hp = Math.min(q.max, q.hp + q.max * n * .4); emit('heal', { id: q.id }); } break; }
}
function boom(p, r, d, s, emit, skip) { const by = p.ref || p; emit('quake', { x: p.x, z: p.z, r }); for (const o of s.mobs) if (o !== skip && o.hp > 0 && !(o.inv > 0) && o.act !== A.HELD && Math.hypot(o.x - p.x, (o.z - p.z) * 1.2) < r) hurtMob(o, by, { d, kind: 'l', push: 4, up: 5, s: .08, low: 1, quiet: 1, way: Math.sign(o.x - by.x) || 1 }, s, emit, M[by.act].as || 'heavy'); }
function revive(p, share, emit) { Object.assign(p, { act: 0, at: 0, y: 0, vy: 0, hp: maxHp(p) * share, max: maxHp(p), back: 0, inv: 2.5, held: null, grabber: null, stop: 0, buf: null, cheer: false }); emit('back', { id: p.id }); }

function lob(s, m, kind, tx, tz, t, r, d, emit) {      // thrown high, lands on a marked spot
  const y = kind === 8 ? 9 : 1.6, g = 12; s.shots.push({ id: s.next++ & 65535, kind, foe: 1, lob: 1, g, r, x: kind === 8 ? tx : m.x + m.face * .3, z: kind === 8 ? tz : m.z, y, vx: kind === 8 ? 0 : (tx - m.x - m.face * .3) / t, vz: kind === 8 ? 0 : (tz - m.z) / t, vy: (g * t * t / 2 - y) / t, dmg: MOBS[m.kind].dmg * d, life: t + 1 }); emit('mark', { x: tx, z: tz, t, r });
}
function stepShot(b, s, dt, emit) {
  if (b.lob) {
    b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y > 0) return; s.shots.splice(s.shots.indexOf(b), 1); emit(b.kind === 8 ? 'quake' : 'shatter', { x: b.x, y: .1, z: b.z, r: b.r, foe: 1 });
    for (const p of s.crew) if (p.hp > 0 && Math.hypot(p.x - b.x, (p.z - b.z) * 1.1) < b.r && p.y < .7) hurtPlayer(p, { dmg: b.dmg, face: Math.sign(p.x - b.x) || 1, stop: 0 }, { d: 1, kind: b.kind === 8 ? 'l' : 'f', push: 3, up: 4.4, s: .08 }, s, emit);
    return;
  }
  b.x += b.vx * dt; b.life -= dt; if (b.foe) { b.vy -= 5 * dt; b.y += b.vy * dt; }
  let gone = b.life <= 0 || b.y < 0 || Math.abs(b.x - s.cam) > T.view + 1.5;
  if (b.foe) {
    for (const p of s.crew) if (p.hp > 0 && !gone && Math.abs(p.x - b.x) < .45 && Math.abs(p.z - b.z) < .5 && p.y < b.y + .1 && p.y > b.y - 1.6) {
      if (M[p.act].hits && !isAir(p.act) && Math.sign(-b.vx) === p.face && p.at < .3) { emit('hit', { x: b.x, y: b.y, z: b.z, d: 0, h: 0, w: 1, dead: 0 }); gone = true; }     // punch it out of the air
      else if (!(p.inv > 0)) { hurtPlayer(p, { dmg: b.dmg, face: Math.sign(b.vx), stop: 0 }, { d: 1, kind: 'f', push: 2, s: .06 }, s, emit); gone = true; }
    }
    if (gone) emit('shatter', { x: b.x, y: Math.max(.1, b.y), z: b.z });
  } else {
    for (const o of s.mobs) if (!gone && !b.hit.has(o.id) && o.hp > 0 && !(o.inv > 0) && o.act !== A.DOWN && o.act !== A.RISEUP && Math.abs(o.x - b.x) < .6 && Math.abs(o.z - b.z) < (b.wide || .55) && o.y < 2) {
      b.hit.add(o.id); const daze = b.kind === 5 && b.pierce > 5 && b.hit.size > 0;
      hurtMob(o, b.by, { d: b.d, kind: daze ? 'z' : 'l', push: b.kind === 5 ? 6 : 5, up: 4, s: .08, way: Math.sign(b.vx), quiet: 1 }, s, emit, b.as); if (daze && o.hp > 0 && o.act === A.HURT) { begin(o, A.DAZED); }
      if (b.pierce === undefined || b.hit.size >= b.pierce) gone = true;
    }
    for (const o of s.props) if (!gone && Math.abs(o.x - b.x) < .5 && Math.abs(o.z - b.z) < .7) { smash(o, s, emit, b.by); gone = b.pierce === undefined; break; }
    if (gone && (b.kind < 4 || b.kind === 6) && b.life > 0) emit('break', { x: b.x, z: b.z });
  }
  if (gone) s.shots.splice(s.shots.indexOf(b), 1);
}

// ================= Enemies =================
export function spawn(s, kind, from, wpn, n = 1) {
  const k = MOBS[kind], hp = k.hp * mode(s).hp * (1 + T.growth * (k.boss ? 7 : s.area + STAGES[s.stage].tough)) * (k.firm ? 1 + .45 * (n - 1) : 1 + .2 * (n - 1)), v = T.view;
  const m = { id: s.next++ & 65535, kind, hp, max: hp, x: from === 'L' ? s.cam - v - 1.2 : from === 'R' ? s.cam + v + 1.2 : s.cam + rnd(-3, 4), z: from === 'D' ? -.5 : rnd(.8, T.depth - .6), y: from === 'T' ? 6 : 0, vx: 0, vy: 0, vz: 0, face: from === 'L' ? 1 : -1, act: 0, at: 0, stop: 0, inv: 0, wpn: wpn || 0, cd: rnd(.5, 1.3), side: from === 'L' ? -1 : 1, think: 0, tok: false, tokT: 0, poise: (k.poise || 0) * (1 + .55 * (n - 1)), tough: 1 + .55 * (n - 1), guard: 0, broke: 0, give: k.firm || 0, daze: 0, jug: 0, enter: true, t8: 0 };
  const [a, b] = lane(s); m.z = from === 'D' ? -.5 : clamp(m.z, a, b); if (from === 'T') begin(m, A.E_LEAP); if (from === 'C') { m.x = s.cam + rnd(2.2, 5.4) * (Math.random() < .5 ? 1 : -1); m.z = a - .35; m.y = -1.9; begin(m, A.E_LEAP); m.vy = 10.4; m.vz = 1.6; }
  if (k.boss) { m.x = s.cam + 4.9; begin(m, A.B_INTRO); m.calls = 0; m.last = ''; } s.mobs.push(m); return m;
}
function stepMob(m, s, dt, emit) {
  const k = MOBS[m.kind]; m.inv = Math.max(0, m.inv - dt); if (k.firm) { m.guard -= dt; m.give = Math.min(k.firm, m.give + k.firm * dt); } if (m.stop > 0) { m.stop -= dt; return; }
  m.at += dt; m.cd -= dt; if (m.dazeT > 0 && (m.dazeT -= dt) <= 0) m.daze = 0;
  if (m.off) { m.vy -= T.gravity * dt; m.y += m.vy * dt; m.x += m.vx * dt; if (m.y < -5) s.mobs.splice(s.mobs.indexOf(m), 1); return; }
  const sent = m.act === A.FLY && m.ram?.as === 'throw' && has(m.ram.by, 'mail') ? m.ram.by : null, landed = body(m, s, dt, emit); if (landed && sent) boom({ x: m.x, z: m.z, ref: sent }, 1.9, 1, s, emit, m); if (m.act === A.FLY && m.ram && !landed) ram(m, s, emit);
  if (landed) { begin(m, A.DOWN); m.wait = m.hp <= 0 ? .9 : k.firm ? .35 : rnd(.5, .9); }
  if (m.act === A.DOWN) { if (m.at > m.wait) { if (m.hp <= 0) s.mobs.splice(s.mobs.indexOf(m), 1); else begin(m, A.RISEUP); } return; }
  if (m.hp <= 0 && m.act !== A.FLY) { launch(m, -m.face * 3, 4); return; }
  if (m.act === A.HELD) { if (!s.crew.some(p => p.held === m)) begin(m, A.HURT); return; }
  if (m.act === A.FLY) return;
  if (m.act === A.E_LEAP || m.act === A.B_LEAP) {
    m.vy -= 20 * dt; m.y += m.vy * dt; m.x += m.vx * dt; m.z = m.y < 0 ? m.z : clamp(m.z + m.vz * dt, ...lane(s));
    if (m.y <= 0 && m.vy < 0) { m.y = 0; m.vx = m.vz = 0; m.enter = false; const t = target(m, s); if (m.act === A.B_LEAP) { begin(m, A.B_LAND); emit('quake', { x: m.x, z: m.z, r: 2.5, foe: 1 }); } else { emit('thud', { x: m.x, z: m.z }); if (t) m.face = Math.sign(t.x - m.x) || 1; if (m.kick) { m.kick = false; begin(m, A.E_KICK); } else { m.act = 0; m.cd = rnd(.4, 1); } } }
    return;
  }
  swing(m, s, false, emit); specials(m, s, emit);
  if (m.act && m.at >= (m.act === A.HURT ? T.stagger : M[m.act].dur)) {
    const a = m.act; m.act = 0; m.at = 0;
    if (a === A.E_CROUCH) return leapAt(m, s, emit, A.E_LEAP); if (a === A.B_CROUCH) return leapAt(m, s, emit, A.B_LEAP);
    if (a > A.HELD || a === A.DAZED || a === A.HURT) { m.tok = false; m.cd = k.boss ? (m.hp < m.max * .34 ? .8 : 1.25) + (a === A.R_DROP || a === A.R_RIDE ? .9 : 0) : a > A.HELD ? rnd(1.1, 2.4) : .5; }
  }
  if (m.act === 0 && s.phase !== OVER) (m.kind === BOSS ? boss : m.kind === RINGMASTER ? ringmaster : think)(m, k, s, dt, emit);
  if (m.enter) { if (Math.abs(m.x - s.cam) < T.view - .3 && m.z >= .15) m.enter = false; } else { m.x = clamp(m.x, s.cam - T.view + .2, s.cam + T.view - .2); m.z = clamp(m.z, ...lane(s)); }
}
function specials(m, s, emit) {
  if (m.act === A.E_JUGGLE) { const n = m.did || 0, t = target(m, s); if (t && n < 3 && m.at > .5 + n * .2) { m.did = n + 1; lob(s, m, 7, t.x + (n - 1) * .75, clamp(t.z + (n === 1 ? 0 : rnd(-.7, .7)), ...lane(s)), .95, .62, 1, emit); emit('swing', { x: m.x, z: m.z, a: 0 }); } }
  if (m.act === A.R_VANISH && !m.did && m.at > .25) { m.did = true; const t = target(m, s); emit('poof', { x: m.x, z: m.z }); if (t) { m.x = clamp(t.x - t.face * 1.25, s.cam - T.view + .4, s.cam + T.view - .4); m.z = clamp(t.z, ...lane(s)); m.face = Math.sign(t.x - m.x) || 1; } emit('poof', { x: m.x, z: m.z }); }
  if (m.act === A.R_VANISH && m.at > M[m.act].dur - .03) { begin(m, A.R_CANE); return; }
  if (m.act === A.R_DROP) { const n = m.did || 0, all = m.hp < m.max * .34 ? 4 : 3; if (n < all && m.at > .45 + n * .28) { m.did = n + 1; for (const p of s.crew) if (p.act !== A.KO && p.hp > 0) lob(s, m, 8, clamp(p.x + rnd(-.3, .3) * n, s.cam - T.view + .5, s.cam + T.view - .5), p.z, 1.05, 1.1, 1.1, emit); } }
  if (m.act === A.R_RIDE && !m.did && m.at > .5) { m.did = true; const gap = Math.floor(rnd(0, 4)); [0, 1, 2, 3].forEach(i => { if (i !== gap) addRig(s, 2, .75 + i * 1.25, i % 2 ? 1 : -1, emit, i * .3); }); }
  if (m.act === A.E_THROW && !m.did && m.at > .5) { m.did = true; s.shots.push({ id: s.next++ & 65535, kind: 1, foe: 1, x: m.x + m.face * .5, z: m.z, y: 1.3, vx: m.face * 7.5, vy: 1.6, life: 2, dmg: MOBS[m.kind].dmg }); emit('swing', { x: m.x, z: m.z, a: 0 }); }
  if (m.act === A.E_HOLD) { const p = m.hold; if (!p || p.act !== A.HELD) { m.act = 0; m.hold = null; m.cd = 1; } else if (m.grip <= 0) { letGo(m, s); begin(m, A.HURT); emit('free', { id: p.id }); } else if (m.at > 1.05) { m.hold = null; p.grabber = null; begin(m, A.E_HURL); p.inv = 0; p.act = 0; hurtPlayer(p, m, { d: 1.35, kind: 'l', push: 8, up: 4.5, s: .1, way: m.face }, s, emit); } }
  if (m.act === A.B_CHARGE && m.at > MOVES.B_CHARGE.strike + .05 && (m.x - s.cam) * m.face > T.view - .5) { begin(m, A.DAZED); m.at = .5; emit('quake', { x: m.x, z: m.z, r: 1.2 }); }      // dodge his charge and he runs into the edge: the only opening he gives, and hits don't make it longer
  if (m.act === A.B_CALL && !m.did && m.at > .5) { m.did = true; const list = STAGES[s.stage].calls[m.calls - 1] || []; crowd(list, s).forEach((w, i) => s.spawn.push({ t: .3 + i * .5, w })); emit('say', { id: m.id, n: 1 + m.calls + s.stage * 3 }); }
}
function leapAt(m, s, emit, a) {
  const t = target(m, s); if (!t) return; const boss = a === A.B_LEAP, dir = Math.sign(t.x - m.x) || 1, T2 = boss ? .85 : .72;
  const tx = clamp(boss ? t.x : t.x + dir * .95, s.cam - T.view + .5, s.cam + T.view - .5); begin(m, a); m.vy = 10 * T2; m.vx = (tx - m.x) / T2; m.vz = (t.z - m.z) / T2; m.y = .01; m.kick = !boss; m.face = dir; if (boss) emit('mark', { x: tx, z: t.z, t: T2 });
}
function target(m, s) {
  const ok = s.crew.filter(p => p.act !== A.KO && p.hp > 0); if (!ok.length) return null;
  let b = ok.find(p => p.id === m.tgt); if (b && m.tgtT > 0) return b;
  b = ok.map(p => [p, Math.hypot(p.x - m.x, p.z - m.z) + s.mobs.filter(o => o !== m && o.tgt === p.id && o.hp > 0).length * 1.6]).sort((x, y) => x[1] - y[1])[0][0]; m.tgt = b.id; m.tgtT = rnd(2, 4); return b;
}
function walk(m, tx, tz, v, dt) {
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < .06) return true;
  const st = Math.min(d, v * dt); m.x += dx / d * st; m.z += dz / d * st * 1.1; return d < .12;
}
function think(m, k, s, dt, emit) {
  m.tgtT -= dt; const t = target(m, s); if (!t) { walk(m, m.x + m.side * .5, m.z, k.spd * .3, dt); return; }
  if (m.enter) { m.face = Math.sign(s.cam - m.x) || 1; walk(m, m.z < .15 ? m.x : clamp(m.x, s.cam - T.view + .8, s.cam + T.view - .8), Math.max(m.z, .6), k.spd * 1.2, dt); return; }
  if (m.calm) {       // tutorial partners: 1 just stands close, 2 also swings his bat now and then
    m.enter = false; m.face = Math.sign(t.x - m.x) || 1; if (m.calm > 1 && m.cd <= 0 && Math.abs(t.x - m.x) < 1.45 && Math.abs(t.z - m.z) < .32 && free(t)) return begin(m, A.E_BAT);
    let x = t.x + m.side * (m.calm > 1 ? 1.2 : m.keep); if (Math.abs(x - s.cam) > T.view - .5) { m.side *= -1; x = t.x + m.side * m.keep; } if (m.calm > 1 || Math.abs(x - m.x) > (m.keep < 1 ? .15 : .5) || Math.abs(t.z - m.z) > .3) walk(m, x, t.z, k.spd * .85, dt); return;
  }
  m.face = Math.sign(t.x - m.x) || 1; const dx = Math.abs(t.x - m.x), dz = Math.abs(t.z - m.z), far = m.kind === PITCH || m.kind === PINS;
  for (const o of s.mobs) if (o !== m && o.hp > 0 && o.y < .5) { const ex = m.x - o.x, ez = m.z - o.z, d = Math.hypot(ex, ez); if (d < .75 && d > .001) { m.x += ex / d * dt * 1.4; m.z += ez / d * dt * 1.4; } }
  if (!m.tok && m.cd <= 0 && t.act !== A.FLY && t.act !== A.DOWN && t.act !== A.HELD) {
    const n = s.mobs.filter(o => o.tok && o.tgt === t.id).length; if (n < T.tokens[Math.min(s.area + s.stage, T.tokens.length - 1)]) { m.tok = true; m.tokT = 3.2; m.side = m.x > t.x ? 1 : -1; if (s.mobs.some(o => o !== m && o.tok && o.tgt === t.id && o.side === m.side)) m.side *= -1; }
  }
  if (m.tok) {
    if ((m.tokT -= dt) < 0) { m.tok = false; m.cd = rnd(.6, 1.2); return; }
    const lined = dz < .32, go = a => begin(m, a);
    if (m.wpn) { if (dx < 1.45 && lined) return go(A.E_BAT); walk(m, t.x + m.side * 1.25, t.z, k.spd, dt); return; }
    switch (m.kind) {
      case SKIVER: if (dx < 1.05 && lined) return go(A.E_JAB); walk(m, t.x + m.side * .85, t.z, k.spd, dt); return;
      case SKID: if (dx > 2.4 && dx < 4.6 && lined) return go(A.E_SLIDE); walk(m, clamp(t.x + m.side * 3.5, s.cam - T.view + .4, s.cam + T.view - .4), t.z, k.spd, dt); if (dx < 2.4 && m.tokT < 1.4 && lined) go(A.E_SLIDE); return;
      case PITCH: if (dx > 2.6 && lined) return go(A.E_THROW); walk(m, clamp(t.x + m.side * 5, s.cam - T.view + .4, s.cam + T.view - .4), t.z, k.spd, dt); if (lined && m.tokT < 1.6) go(A.E_THROW); return;
      case PINS: if (dx > 2.4) return go(A.E_JUGGLE); walk(m, clamp(t.x + m.side * 4.6, s.cam - T.view + .4, s.cam + T.view - .4), t.z, k.spd, dt); if (m.tokT < 1.6) go(A.E_JUGGLE); return;
      case STILTS: if (dx < 1.8 && dz < .4) return go(A.E_LEGS); walk(m, t.x + m.side * 1.5, t.z, k.spd, dt); return;
      case LASH: if (dx > 1.3 && dx < 2.6 && dz < .28) return go(A.E_WHIP); walk(m, t.x + m.side * 2.1, t.z, k.spd, dt); return;
      case HOPPER: if (dx < 4.2) return go(A.E_CROUCH); walk(m, t.x + m.side * 3, t.z, k.spd, dt); return;
      case BOUNCER: if (dx < 1.2 && dz < .5) return go(Math.random() < .5 ? A.E_REACH : A.E_SLAP); if (dx > 3 && lined && Math.random() < dt * 1.5) return go(A.E_CHARGE); walk(m, t.x + m.side * .95, t.z, k.spd, dt); return;
    }
  }
  if ((m.think -= dt) <= 0) { m.think = rnd(.8, 2); m.ox = m.side * (far ? rnd(4.2, 5.6) : m.kind === LASH ? rnd(2.8, 4) : rnd(2, 3.6)); m.oz = rnd(-1.8, 1.8); if (Math.random() < .2) m.side *= -1; }
  walk(m, clamp(t.x + (m.ox || 3), s.cam - T.view + .4, s.cam + T.view - .4), clamp(t.z + (m.oz || 0), lane(s)[0] + .1, lane(s)[1] - .1), k.spd * (far && dx < 2.4 ? 1.15 : .6), dt);
}
function boss(m, k, s, dt, emit) {
  m.tgtT -= dt; const t = target(m, s); if (!t) return; const rage = m.hp < m.max * .34, dx = Math.abs(t.x - m.x), dz = Math.abs(t.z - m.z); m.face = Math.sign(t.x - m.x) || 1; m.enter = false;
  if (m.calls < 2 && m.hp < m.max * (m.calls ? .34 : .67)) { m.calls++; return begin(m, A.B_CALL); }
  if (m.cd <= 0) {
    const close = s.crew.filter(p => p.hp > 0 && Math.hypot(p.x - m.x, p.z - m.z) < 2).length, pick = a => { m.last = a; m.tgtT = 0; begin(m, a); };
    if (close >= 2 && m.last !== A.B_SWEEP) return pick(A.B_SWEEP);
    if (dx < 1.4 && dz < .5) return pick(m.last === A.B_PUNCH && Math.random() < .6 ? A.B_SWEEP : A.B_PUNCH);
    if (dx > 3 && dz < .4 && m.last !== A.B_CHARGE) return pick(A.B_CHARGE);
    if (dx > 2 && m.last !== A.B_CROUCH && Math.random() < dt * (rage ? 1.8 : .9)) return pick(A.B_CROUCH);
  }
  walk(m, t.x - m.face * 1.1, t.z, k.spd * (rage ? 1.45 : 1), dt);
}

function ringmaster(m, k, s, dt, emit) {
  m.tgtT -= dt; const t = target(m, s); if (!t) return; const share = m.hp / m.max, rage = share < .34, dx = Math.abs(t.x - m.x), dz = Math.abs(t.z - m.z); m.face = Math.sign(t.x - m.x) || 1; m.enter = false;
  if (m.calls < 2 && share < (m.calls ? .36 : .7)) { m.calls++; return begin(m, A.B_CALL); }
  if (m.cd <= 0) {
    const pick = a => { m.last = a; m.tgtT = 0; begin(m, a); };
    if (share < .62 && m.last !== A.R_DROP && m.last !== A.R_RIDE && Math.random() < dt * (rage ? 2.4 : 1.4)) return pick(rage && Math.random() < .6 ? A.R_RIDE : A.R_DROP);
    if (dx < 1.5 && dz < .5) return pick(m.last === A.R_CANE ? A.R_VANISH : A.R_CANE);
    if (dx > 1.7 && dx < 4.4 && dz < .3 && m.last !== A.R_WHIP) return pick(A.R_WHIP);
    if (m.last !== A.R_VANISH && Math.random() < dt * (rage ? 1.6 : .8)) return pick(A.R_VANISH);
  }
  walk(m, t.x - m.face * (m.last === A.R_WHIP ? 1.2 : 3), t.z, k.spd * (rage ? 1.35 : 1), dt);
}

// ================= Things that sweep through: signs, dodgems and the ghost train =================
function addRig(s, kind, z, way, emit, wait = 0) {
  const k = RIG[kind], t = k.warn + wait, mid = (LANE[0] + T.depth) / 2; if (kind === 1) { z = mid; way = -1; } s.rigs.push({ id: s.next++ & 255, kind, x: s.cam - way * (T.view + 1.6 + k.hx), z, vx: way * k.spd, t, hit: new Set() });
  emit('lane', { x: s.cam, z, l: T.view + 1, w: Math.min(k.hz, 2.3), t, k: kind, d: way });
}
function stepRig(g, s, dt, emit) {
  const k = RIG[g.kind]; if (g.t > 0) { if ((g.t -= dt) <= 0) emit('rig', { x: g.x, z: g.z, k: g.kind }); return; } g.x += g.vx * dt; const way = Math.sign(g.vx);
  if ((g.x - s.cam) * way > T.view + 3 + k.hx) { s.rigs.splice(s.rigs.indexOf(g), 1); return; }
  const over = (e, r) => Math.abs(e.x - g.x) < k.hx + r && Math.abs(e.z - g.z) < k.hz && e.y < k.hy && !g.hit.has(e.id) && !(e.inv > 0) && e.act !== A.KO && e.act !== A.DOWN && e.act !== A.RISEUP && e.act !== A.HELD;
  for (const p of s.crew) if (over(p, .3) && p.hp > 0) { g.hit.add(p.id); hurtPlayer(p, { dmg: k.dmg, face: way, stop: 0 }, { d: 1, kind: 'l', push: 6, up: 5, s: .1 }, s, emit); }
  for (const o of s.mobs) if (over(o, .3) && o.hp > 0 && !o.enter && !MOBS[o.kind].boss) {
    g.hit.add(o.id); o.hp -= T.rigFoe; const by = o.lastBy || s.crew[0], dead = o.hp <= 0; emit('hit', { x: o.x, y: o.y + 1, z: o.z, d: T.rigFoe, h: 2, w: way, dead: dead ? 1 : 0, id: o.id, by: 'rig' });
    if (o.hold) letGo(o, s); if (dead && by) finish(o, by, 'heavy', s, emit); if (MOBS[o.kind].big && !dead) { if (!(o.guard > 0)) { o.daze = 0; o.guard = MOBS[o.kind].guard; begin(o, A.DAZED); } } else launch(o, way * 7, 5);
  }
  for (const o of [...s.props]) if (g.kind > 1 && Math.abs(o.x - g.x) < k.hx + .3 && Math.abs(o.z - g.z) < k.hz + .2 && !g.hit.has('p' + o.id)) { g.hit.add('p' + o.id); o.hp = 1; smash(o, s, emit, s.crew[0]); }
}

// ================= The street: moving the screen, waves and the finish =================
const crowd = (list, s) => { const n = s.crew.length, out = [...list], extra = list.filter(w => !MOBS[w[0]].big), from = areaOf(s)?.roof ? 'CT' : 'RLDT'; for (let i = 0; i < Math.round(list.length * T.crowd * STAGES[s.stage].crowd * (n - 1)) && extra.length; i++) out.push([extra[i % extra.length][0], from[i % from.length], 0]); return out; };
function camera(s, dt) {
  if (s.phase === WAIT || s.coach) { s.cam = 0; return; }
  const live = s.crew.filter(p => p.act !== A.KO), a = areaOf(s); if (!live.length || !a || s.cutT > 0) return;
  const want = Math.min(a.x, Math.max(live.reduce((n, p) => n + p.x, 0) / live.length + 1, Math.max(...live.map(p => p.x)) - 2.5));
  if (want > s.cam) s.cam += Math.min((want - s.cam) * Math.min(1, dt * 5), 9 * dt); if (a.x - s.cam < .03) s.cam = a.x;
}
function stage(s, dt, emit) {
  const n = s.crew.length, a = areaOf(s); if (!a) return;
  if (s.cutT > 0) {       // the screen goes dark and everyone turns up somewhere else
    s.cutT -= dt; for (const p of s.crew) p.inv = Math.max(p.inv, 1.2);
    if (!s.moved && s.cutT < 1) { s.moved = true; s.cam = a.from; s.shots = []; s.items = []; s.rigs = []; for (const p of s.crew) Object.assign(p, { x: s.cam - 3 + p.slot * .6, z: 1.4 + p.slot * .85, y: 0, vy: 0, act: 0, at: 0, buf: null, rollT: 0, runT: 0 }); emit('go', { n: s.area, s: s.stage }); } return;
  }
  for (const q of [...s.spawn]) if ((q.t -= dt) <= 0) { s.spawn.splice(s.spawn.indexOf(q), 1); const m = spawn(s, q.w[0], q.w[1], q.w[2], n); if (MOBS[m.kind].boss) emit('say', { id: m.id, n: 1 + s.stage * 3 }); }
  const b = s.mobs.find(m => MOBS[m.kind].boss); s.bossHp = b ? Math.max(0, b.hp / b.max) : 0;
  if (!s.fight) { if (s.cam >= a.x) { s.fight = true; s.wave = 0; s.rigT = a.rig?.first || 0; queue(s, n); emit('fight', { n: s.area }); } return; }
  if (a.rig && s.mobs.length && (s.rigT -= dt) <= 0) { s.rigT = rnd(...a.rig.every); const t = s.crew.filter(p => p.act !== A.KO); addRig(s, a.rig.kind, a.rig.kind === 3 ? .85 : clamp(t.length ? t[Math.floor(Math.random() * t.length)].z : 2.5, .6, T.depth - .5), Math.random() < .5 ? 1 : -1, emit); }
  if (s.spawn.length || s.mobs.some(m => m.hp > 0)) return;
  if (++s.wave < a.waves.length) return queue(s, n);
  if (s.mobs.length) { s.wave--; return; }       // let the last one hit the ground first
  s.fight = false; s.area++; s.wave = 0; s.rigs = [];
  for (const p of s.crew) if (p.act === A.KO) revive(p, .5, emit);
  if (!areaOf(s)) { s.phase = CLEAR; emit('clear', {}); } else if (areaOf(s).from !== undefined) { s.cutT = 1.9; s.moved = false; emit('cut', { n: s.area }); } else emit('go', { n: s.area, s: s.stage });
}
const queue = (s, n) => crowd(areaOf(s).waves[s.wave], s).forEach((w, i) => s.spawn.push({ t: (s.cam === 0 && s.time < 2 ? 1.6 : .2) + i * .55, w }));
export const rank = (s, players) => { const m = s.time / 60, t = s.tries || 0, [a, b] = STAGES[s.stage].quick; return t === 0 && m < a ? 'S' : t === 0 && m < b ? 'A' : t < 2 ? 'B' : 'C'; };
