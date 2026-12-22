// Skybreak Squad: all the rules, with no drawing, so the same code runs on every device and in the bot tests.
// Each device moves its own hero and checks its own hits; the host runs enemies, bosses and damage to enemies.
import { STAGES, TRAINING, GRUNT, RIFLE, SNIPER, GRENADE, SHIELD, BLADE, DRONE, TURRET, HATCH, CAPSULE, DUMMY, CRAB, GENERAL, TITAN, FIST, BLASTER, RAPID, SPREAD, LASER, HOMING, HEART } from './levels.js';
export * from './levels.js';

// ================= Tuning =================
export const T = {
  speed: 6.3, jump: 13.4, grav: 35, coyote: 0.09, buffer: 0.13,
  hp: 5, inv: 1.5, revive: 1.7, reviveR: 1.5, revivedHp: 3,
  see: 14.5, forget: 26,                       // metres: an enemy wakes up this close ahead of a player, and is forgotten this far away
  teamHp: 0.4, bossTeam: 0.7, teamFire: 0.12, teamStream: 0.35,     // for every player after the first: tougher armoured enemies and bosses, enemies firing more often, more soldiers
  killG: 0.035, dmgG: 0.006, hurtG: 0.06,      // how fast the burst gauge fills
  mercy: 0.15, mercyMax: 0.6,                  // a boss starts with this much less health for every time it beat the team
  retry: 3, clear: 7, intro: 3.2, heart: 0.09,
};
export const LOBBY = 0, PLAY = 1, INTRO = 2, BOSS = 3, CLEAR = 4, RETRY = 5, WIN = 6;
export const DIR8 = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return [Math.round(Math.cos(a) * 1e4) / 1e4, Math.round(Math.sin(a) * 1e4) / 1e4]; });      // aim: 0 right, 2 up, 4 left, 6 down
export const HW = 0.32, TALL = 1.7, LOW = 0.85;
export const stageOf = s => s.practice ? TRAINING : STAGES[s.stage] || STAGES[0];

// cd: seconds between shots
export const WEAPONS = [
  { name: 'Blaster', cd: 0.15, dmg: 1, v: 21, life: 0.62 },
  { name: 'Rapid', cd: 0.085, dmg: 0.85, v: 24, life: 0.6 },
  { name: 'Spread', cd: 0.24, dmg: 0.75, v: 19, life: 0.55, n: 5, fan: 0.17 },
  { name: 'Laser', cd: 0.3, dmg: 2.6, v: 36, life: 0.45, pierce: 1 },
  { name: 'Homing', cd: 0.2, dmg: 1, v: 14, life: 1.2, seek: 7 },
];
export const HEROES = [
  { name: 'Ren', role: 'Comet Breaker', dmg: 13 }, { name: 'Aoi', role: 'Glacier Lance', dmg: 9 }, { name: 'Taiga', role: 'Thunder Quake', dmg: 11 }, { name: 'Yuna', role: 'Spirit Swarm', dmg: 10 },
];
// w, h: size. arm: gets tougher with more players. fly: no gravity. pts: gauge
export const FOES = [];
FOES[GRUNT] = { name: 'Grunt', w: 0.7, h: 1.7, hp: 1 }; FOES[RIFLE] = { name: 'Rifleman', w: 0.7, h: 1.7, hp: 2 }; FOES[SNIPER] = { name: 'Sniper', w: 0.8, h: 1.2, hp: 2 }; FOES[GRENADE] = { name: 'Grenadier', w: 0.8, h: 1.75, hp: 4, arm: 1 };
FOES[SHIELD] = { name: 'Shield trooper', w: 0.9, h: 1.75, hp: 5, arm: 1 }; FOES[BLADE] = { name: 'Blade trooper', w: 0.7, h: 1.75, hp: 4, arm: 1 }; FOES[DRONE] = { name: 'Drone', w: 1.1, h: 0.8, hp: 3, fly: 1 }; FOES[TURRET] = { name: 'Turret', w: 1.2, h: 1.2, hp: 9, arm: 1, fly: 1 };
FOES[HATCH] = { name: 'Hatch gun', w: 1.3, h: 1, hp: 7, arm: 1, fly: 1 }; FOES[CAPSULE] = { name: 'Capsule', w: 1, h: 0.7, hp: 1, fly: 1 }; FOES[DUMMY] = { name: 'Target', w: 1.5, h: 1.6, hp: 4, fly: 1 };
FOES[CRAB] = { name: 'IRONCLAW', jp: '鉄爪', w: 4.6, h: 3.3, hp: 95, boss: 1 }; FOES[GENERAL] = { name: 'GENERAL VOLT', jp: '雷将ヴォルト', w: 1.1, h: 2.4, hp: 95, boss: 1 }; FOES[TITAN] = { name: 'TITAN OMEGA', jp: '巨神オメガ', w: 4.4, h: 6.6, hp: 115, boss: 1, fly: 1 }; FOES[FIST] = { name: 'Fist', w: 2, h: 1.7, hp: 1e6, fly: 1, hard: 1 };
// enemy shots. r: hit radius
export const SHOT = 0, FAST = 1, LOB = 2, SHELL = 3, WAVE = 4, BLADEWAVE = 5, ORB = 6;
export const EB = [{ r: 0.17, v: 6.2 }, { r: 0.15, v: 17 }, { r: 0.24, v: 0 }, { r: 0.36, v: 8.5 }, { r: 0.5, v: 7.5, h: 0.95 }, { r: 0.55, v: 10 }, { r: 0.26, v: 4.6 }];
// danger zones. 0 blast marker (circle), 1 column of lightning, 2 dash line, 3 laser from (x, z) at angle a, 4 explosion
export const MARK = 0, COLUMN = 1, LINE = 2, BEAM = 3, BOOM = 4;

// ================= Moving =================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Moves o with walls, ground and platforms. hw: half width, h: height.
export function body(o, hw, h, vx, dt, L, lo = -99, hi = 999) {
  o.x = clamp(o.x + vx * dt, lo + hw, hi - hw); o.wall = 0;
  for (const b of L.boxes) if (o.x + hw > b[0] && o.x - hw < b[1] && o.z + 0.3 < b[3] && o.z + h > b[2]) { const l = o.x + hw - b[0], r = b[1] - o.x + hw; if (l < r) { o.x = b[0] - hw; o.wall = 1; } else { o.x = b[1] + hw; o.wall = -1; } }
  o.vz = Math.max(-19, (o.vz || 0) - T.grav * dt); let nz = o.z + o.vz * dt; o.ground = false; o.thin = false;
  if (o.vz <= 0) {
    let best = -99; const on = b => o.x + hw * 0.75 > b[0] && o.x - hw * 0.75 < b[1];
    for (const b of L.boxes) if (on(b) && o.z >= b[3] - 0.31 && nz <= b[3] && b[3] > best) { best = b[3]; o.thin = false; }
    if (!(o.dropT > 0)) for (const b of L.plats) if (on(b) && o.z >= b[2] - 0.05 && nz <= b[2] && b[2] > best) { best = b[2]; o.thin = true; }
    if (best > -99) { nz = best; o.vz = 0; o.ground = true; }
  } else for (const b of L.boxes) if (o.x + hw > b[0] && o.x - hw < b[1] && o.z + h <= b[2] + 0.05 && nz + h > b[2]) { nz = b[2] - h; o.vz = 0; }
  o.z = nz; o.dropT = Math.max(0, (o.dropT || 0) - dt);
}
export const groundAt = (L, x, below = 99) => { let t = -99; for (const b of L.boxes) if (x > b[0] && x < b[1] && b[3] <= below && b[3] > t) t = b[3]; return t; };
const solid = (L, x, z) => L.boxes.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]);

// My own hero. inp: { x, z (down is positive), fire, jump (held) }. p.jumpT is set when jump is pressed.
export function moveHero(p, inp, dt, s) {
  const L = stageOf(s), A = s.lock && L.arena; p.jumpT = Math.max(0, (p.jumpT || 0) - dt); p.coy = p.ground ? T.coyote : Math.max(0, (p.coy || 0) - dt);
  const still = p.down || p.bursting > 0 || s.phase === INTRO || s.phase === RETRY; p.bursting = Math.max(0, (p.bursting || 0) - dt);
  const ix = still ? 0 : inp.x, up = still ? 0 : -inp.z, sx = Math.abs(ix) > 0.36 ? Math.sign(ix) : 0;
  p.crouch = !!(p.ground && !sx && up < -0.6 && !still);
  if (sx) p.face = sx;
  if (!still) {
    const m = Math.hypot(ix, up);
    if (m < 0.36) p.aim = p.face > 0 ? 0 : 4; else if (p.crouch) p.aim = p.face > 0 ? 0 : 4; else p.aim = (Math.round(Math.atan2(up, ix) / (Math.PI / 4)) + 8) % 8;
  }
  p.firing = !!inp.fire && !still && s.phase !== CLEAR && s.phase !== WIN && s.phase !== LOBBY;
  if (!still && p.jumpT > 0 && p.coy > 0) {
    p.jumpT = p.coy = 0;
    if (p.crouch && p.thin) { p.dropT = 0.22; p.vz = -3; } else { p.vz = T.jump; p.spin = 1; p.cut = false; }
  }
  if (p.vz > 5 && !inp.jump && !p.cut && p.spin) { p.vz *= 0.55; p.cut = true; }        // let go early for a small hop
  body(p, HW, p.crouch || p.down ? LOW : TALL, sx * T.speed, dt, L, A ? A.x0 : 0.2, A ? A.x1 : s.practice && s.gate ? s.gate : L.w - 0.2);
  p.run = p.ground && sx !== 0; p.vx = sx * T.speed; if (p.ground) p.spin = 0; if (p.firing && p.spin) p.spin = 0.5;       // shooting stops the somersault
  if (p.ground && !p.thin && solid(L, p.x - 0.6, p.z - 0.3) && solid(L, p.x + 0.6, p.z - 0.3)) { p.safeX = p.x; p.safeZ = p.z; }
  p.ry = p.face > 0 ? 0 : Math.PI; p.known2 = true;
  if (p.z < -5) { p.x = p.safeX ?? 2; p.z = (p.safeZ ?? 0) + 0.1; p.vz = 0; return 'fell'; }
  return null;
}
export const muzzle = p => { const d = DIR8[p.aim]; return { x: p.x + d[0] * 1.02, z: p.z + (p.crouch ? 0.52 : 1.16) + d[1] * 1.02 }; };

// ================= Heroes' shots: every device flies its own copy; only the host's copy does damage =================
export function fireHero(p, dt, shots, key = 'cd') {       // key: the host keeps one clock for damage and one for what it shows
  p[key] = Math.max(0, (p[key] || 0) - dt); if (!p.firing || p.down || p[key] > 0) return 0;
  const W = WEAPONS[p.wep] || WEAPONS[0], d = DIR8[p.aim] || DIR8[0], m = muzzle(p), a0 = Math.atan2(d[1], d[0]), n = W.n || 1; p[key] = W.cd;
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * (W.fan || 0) + (W.n || W.pierce ? 0 : (Math.random() - 0.5) * 0.035); shots.push({ x: m.x, z: m.z, vx: Math.cos(a) * W.v, vz: Math.sin(a) * W.v, w: p.wep, life: W.life, slot: p.slot, hit: null }); }
  return n;
}
const inFoe = (f, x, z, r = 0) => { const F = FOES[f.t]; return Math.abs(x - f.x) < F.w / 2 + r && z > f.z - r && z < f.z + F.h + r; };
export const closed = f => f.t === HATCH && f.st === 0;                         // a closed hatch can't be hurt
export const blocks = (f, sh) => f.t === SHIELD && f.st !== 2 && Math.sign(sh.vx) === -f.dir && Math.abs(sh.vx) > Math.abs(sh.vz) * 0.5;      // the shield stops what comes from the front
export function stepShots(shots, foes, dt, L, onHit, onWall) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const h = shots[i], W = WEAPONS[h.w]; let dead = (h.life -= dt) <= 0;
    if (W.seek && !dead) { let best = null, bd = 9; for (const f of foes) { if (closed(f) || FOES[f.t].hard) continue; const d = Math.hypot(f.x - h.x, f.z + FOES[f.t].h / 2 - h.z); if (d < bd) { bd = d; best = f; } } if (best) { const a = Math.atan2(best.z + FOES[best.t].h / 2 - h.z, best.x - h.x), c = Math.atan2(h.vz, h.vx); let k = ((a - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI; k = clamp(k, -W.seek * dt, W.seek * dt); h.vx = Math.cos(c + k) * W.v; h.vz = Math.sin(c + k) * W.v; } }
    const n = Math.ceil(W.v * dt / 0.4);
    for (let k = 0; k < n && !dead; k++) {
      h.x += h.vx * dt / n; h.z += h.vz * dt / n;
      if (solid(L, h.x, h.z)) { onWall?.(h); dead = true; break; }
      for (const f of foes) if (!closed(f) && inFoe(f, h.x, h.z, 0.12) && !h.hit?.includes(f.id)) {
        const stop = FOES[f.t].hard || blocks(f, h); onHit(f, h, stop ? 0 : W.dmg); if (W.pierce && !stop) (h.hit ||= []).push(f.id); else { dead = true; break; }
      }
    }
    if (dead) shots.splice(i, 1);
  }
}

// ================= What hurts me (each device asks this for its own hero) =================
export function danger(p, s, eb = s.eb) {
  const h = p.crouch || p.down ? LOW : TALL, x0 = p.x - 0.24, x1 = p.x + 0.24, z0 = p.z + 0.08, z1 = p.z + h - 0.12;      // a bit smaller than drawn
  const hit = (x, z, r) => { const dx = x - clamp(x, x0, x1), dz = z - clamp(z, z0, z1); return dx * dx + dz * dz < r * r; };
  for (const b of eb) { const B = EB[b.k]; if (b.k === WAVE ? Math.abs(b.x - p.x) < 0.24 + B.r * 0.7 && p.z < b.z + B.h * 0.75 && p.z + h > b.z : hit(b.x, b.z, B.r)) return { d: 1, id: b.id }; }
  // touching an enemy; charging bosses duck low enough to jump over
  for (const f of s.foes) { const F = FOES[f.t]; if (f.t === CAPSULE || f.t === DUMMY || f.t === HATCH || (f.t === FIST && f.st !== 2) || f.froz) continue; const w = F.w * 0.36, top = F.h * (f.t === CRAB ? (f.st > 4 ? 0.5 : 0.75) : f.t === GENERAL && f.st === 2 ? 0.5 : 0.85); if (x1 > f.x - w && x0 < f.x + w && z1 > f.z + 0.1 && z0 < f.z + top) return { d: 1 }; }
  for (const k of s.tele) {
    if (!k.on) continue;
    if ((k.k === MARK || k.k === BOOM) && hit(k.x, k.z, k.w)) return { d: 1 };
    if (k.k === COLUMN && Math.abs(p.x - k.x) < k.w + 0.2) return { d: 1 };
    if (k.k === LINE && x1 > Math.min(k.x, k.x + k.w) && x0 < Math.max(k.x, k.x + k.w) && z0 < k.z + 1.3 && z1 > k.z) return { d: 1 };
    if (k.k === BEAM) { const c = Math.cos(k.a), n = Math.sin(k.a), px = p.x - k.x, pz = p.z + h / 2 - k.z, t = px * c + pz * n; if (t > 0 && t < k.w && Math.abs(-px * n + pz * c) < 0.5 + h * 0.22) return { d: 1 }; }
  }
  return null;
}

// ================= A run (host only from here on) =================
export const newState = () => ({ phase: LOBBY, stage: 0, cp: 0, lock: false, t: 0, wait: 0, bossHp: 0, bossMax: 0, bossT: 0, kills: 0, retries: 0, tries: 0, downs: 0, rev: 0, foes: [], eb: [], tele: [], items: [], once: new Set(), str: [], nextId: 1, shots: [], practice: 0, gate: 0, npc: null, script: null });
const id = s => s.nextId = s.nextId % 65535 + 1;
const up = players => [...players.values()].filter(p => !p.down), team = players => Math.max(0, players.size - 1);
export function resetHero(p) { Object.assign(p, { hp: T.hp, down: false, inv: 2, g: p.g || 0, rev: 0, wep: BLASTER, aim: 0, face: 1, vz: 0, burst: 0, firing: false, crouch: false, ground: true, run: false, spin: 0 }); }
export function place(p, x, L) { p.x = x; p.z = Math.max(0, groundAt(L, x)) + 0.02; p.warp = ((p.warp || 0) + 1) & 255; p.vz = 0; p.safeX = p.x; p.safeZ = p.z; }
function toCheckpoint(s, players) {
  const L = stageOf(s), x = L.cps[s.cp]; Object.assign(s, { foes: [], eb: [], tele: [], items: [], shots: [], lock: false, script: null, bossHp: 0 }); s.once = new Set([...s.once].filter(i => L.spawns[i].x < x - 2)); s.str = L.streams.map(() => 1); let i = 0;
  for (const p of players.values()) { const g = p.g; resetHero(p); p.g = g; place(p, x + 0.4 + i++ * 0.9, L); }
}
export function startStage(s, players, stage, emit) {
  Object.assign(s, { phase: PLAY, stage, cp: 0, t: 0, wait: 0, tries: 0, rev: (s.rev + 1) & 255, once: new Set() }); toCheckpoint(s, players); emit('stage', stage);
}
export function startRun(s, players, emit, stage = 0) { Object.assign(s, newState(), { rev: s.rev }); for (const p of players.values()) { p.g = 0; p.kills = 0; p.downs = 0; p.saves = 0; } startStage(s, players, stage, emit); }
export function startPractice(s, players, emit) { Object.assign(s, newState(), { practice: 1 }); startStage(s, players, 0, emit); }
export function joinRun(s, p, players) { resetHero(p); const L = stageOf(s), mate = up(players).find(q => q !== p); place(p, s.phase === LOBBY || !mate ? L.cps[s.cp] + 0.4 + (p.slot || 0) * 0.9 : mate.safeX ?? mate.x, L); if (mate && s.lock) p.z = Math.max(p.z, 0); }

export function hurt(p, d, s, emit) {
  if (p.down || p.inv > 0 || p.burst > 0 || (s.phase !== PLAY && s.phase !== BOSS)) return;
  if (s.practice) { p.inv = T.inv; emit('hurt', p.slot); return; }
  p.hp -= d; p.inv = T.inv; p.g = Math.min(1, p.g + T.hurtG); emit('hurt', p.slot);
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.rev = 0; p.wep = BLASTER; p.downs = (p.downs || 0) + 1; s.downs++; emit('down', p.slot); }
}
export function spawn(s, t, x, z, o = {}, players) {
  const F = FOES[t], n = players ? team(players) : 0, hp = F.hp * (F.boss ? 1 + T.bossTeam * n : F.arm ? 1 + T.teamHp * n : 1);
  const f = { id: id(s), t, x, z, dir: -1, a: Math.PI, st: 0, hp: 1, h: hp, max: hp, vz: 0, tm: 0.4 + Math.random() * 0.6, w: 0, froz: false, ...o }; s.foes.push(f); return f;
}
const shoot = (s, k, x, z, a, v = EB[k].v, o = {}) => { if (s.eb.length < 90) s.eb.push({ id: id(s), k, x, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, life: 5, ...o }); };
const mark = (s, k, x, z, w, wind, o = {}) => { const m = { id: id(s), k, x, z, w, a: 0, on: false, u: 0, wind, tm: wind, last: 0.22, ...o }; s.tele.push(m); return m; };
export function damage(s, f, d, p, emit, players) {
  if (f.dead || !(d > 0)) return; f.h -= d; f.hp = Math.max(0, f.h / f.max); if (p) p.g = Math.min(1, (p.g || 0) + d * T.dmgG);
  if (FOES[f.t].boss && f.h > 0) for (const at of [0.66, 0.33]) if (f.hp < at && !(f.gave <= at)) { f.gave = at; for (let i = 0; i < Math.ceil((players?.size || 1) / 2); i++) s.items.push({ id: id(s), k: HEART, x: stageOf(s).arena.x0 + 4 + Math.random() * 9, z: 7, vz: 0, life: 14 }); }      // two hearts fall during every boss fight
  if (f.h > 0) return;
  f.dead = true; const F = FOES[f.t]; if (p) { p.kills = (p.kills || 0) + 1; p.g = Math.min(1, p.g + T.killG); } if (f.t !== CAPSULE && f.t !== DUMMY) s.kills++;
  if (f.t === CAPSULE) s.items.push({ id: id(s), k: f.wep ?? RAPID, x: f.x, z: f.z, vz: 5, life: 14 });
  else if (!F.boss && f.t !== DUMMY && Math.random() < T.heart && players && [...players.values()].some(q => q.hp < T.hp)) s.items.push({ id: id(s), k: HEART, x: f.x, z: f.z + 0.5, vz: 5, life: 12 });
  if (F.boss) { s.eb = []; s.tele = []; s.script = null; for (const q of s.foes) q.dead = true; Object.assign(s, { phase: CLEAR, wait: T.clear, bossHp: 0 }); emit('bossdead', { x: f.x, z: f.z + F.h / 2 }); for (const q of players.values()) { q.inv = 9; if (q.down) { q.down = false; q.hp = T.revivedHp; } } }
}

// ---------- bursts: every hero's finishing move ----------
export function burst(p, s, emit, players) {
  if (p.down || p.g < 1 || p.burst > 0 || (s.phase !== PLAY && s.phase !== BOSS)) return;
  p.g = 0; p.burst = 1.9; p.inv = Math.max(p.inv, 2.6); const H = p.look % 4, dir = p.face; s.froze = 0.85; emit('burst', { slot: p.slot, h: H, x: p.x, z: p.z, dir });
  p.hits = Array.from({ length: 6 }, (_, i) => 0.95 + i * 0.14);
}
function stepBurst(p, s, dt, emit, players) {
  p.burst = Math.max(0, p.burst - dt); const H = p.look % 4, D = HEROES[H].dmg / 6, t = 1.9 - p.burst;
  while (p.hits?.length && t >= p.hits[0]) {
    p.hits.shift(); const reach = f => { const F = FOES[f.t], dx = f.x - p.x, dz = f.z + F.h / 2 - p.z - 0.9; return H === 0 ? dx * p.face > -F.w / 2 - 0.5 && Math.abs(dx) < 17 && Math.abs(dz) < 1.7 + F.h / 2 : H === 2 ? Math.abs(dx) < 9 + F.w / 2 && Math.abs(dz) < 5 + F.h / 2 : Math.abs(dx) < 12 && Math.abs(dz) < 8; };
    for (const f of s.foes) if (!f.dead && !FOES[f.t].hard && f.t !== CAPSULE && reach(f)) { if (H === 1 && !FOES[f.t].boss) f.freeze = 2.5; damage(s, f, D * (closed(f) ? 0 : 1), p, emit, players); }
    s.eb = s.eb.filter(b => !(H === 0 ? (b.x - p.x) * p.face > 0 && Math.abs(b.z - p.z - 1) < 2.4 : Math.hypot(b.x - p.x, b.z - p.z) < 9));
    if (H === 3 && p.hits.length === 0) for (const q of players.values()) { if (!q.down) q.hp = Math.min(T.hp, q.hp + 1); }      // Yuna's spirits also heal a little
  }
}

// ---------- soldiers and machines ----------
const aimAt = (f, p, z = 1.1, step = 0) => { const a = Math.atan2(p.z + (p.crouch ? 0.5 : 0.95) - f.z - z, p.x - f.x); return step ? Math.round(a / step) * step : a; };
function near(f, list) { let b = null, d = 1e9; for (const p of list) { const v = Math.abs(p.x - f.x) + Math.abs(p.z - f.z) * 0.6; if (v < d) { d = v; b = p; } } return b; }
function walk(f, v, dt, L, s) {                // runs, hops up steps and over holes, and falls
  const F = FOES[f.t], A = s.lock && L.arena; if (f.ground) { const ahead = f.x + f.dir * 0.7, g = Math.max(groundAt(L, ahead, f.z + 0.4), ...L.plats.filter(b => ahead > b[0] && ahead < b[1] && b[2] <= f.z + 0.1).map(b => b[2])); if (v && (f.wall === f.dir || (g < f.z - 3 && !f.brave))) { f.vz = 12.6; f.brave = Math.random() < 0.3; } }
  f.st2 = f.ground ? 0 : 1; body(f, F.w / 2, F.h, v * f.dir, dt, L, A ? A.x0 : -99, A ? A.x1 : 999); if (f.z < -6) f.dead = f.gone = true;
}
function think(f, s, dt, players, emit) {
  const L = stageOf(s), list = up(players), F = FOES[f.t]; if (f.freeze > 0) { f.freeze -= dt; f.froz = f.freeze > 0; if (!F.fly) walk(f, 0, dt, L, s); return; }
  const p = near(f, list); if (!p) { if (!F.fly) walk(f, 0, dt, L, s); return; }
  const dx = p.x - f.x, adx = Math.abs(dx), quick = 1 / (1 + T.teamFire * team(players)), seen = adx < 12; f.tm -= dt;
  switch (f.t) {
    case GRUNT: if (f.ground && adx > 3 && Math.sign(dx) !== f.dir && f.turn !== 1) { f.dir = Math.sign(dx); f.turn = 1; } if (f.ground && Math.random() < dt * 0.25) f.vz = 11; walk(f, 4.6, dt, L, s); break;
    case RIFLE: {
      if (f.st === 0) { f.dir = Math.sign(dx) || 1; walk(f, adx > (f.keep ||= 5 + Math.random() * 3.5) || !seen ? 3.4 : 0, dt, L, s); if (f.tm <= 0 && f.ground && seen) { f.st = 1; f.tm = 0.5; f.n = Math.random() < 0.4 ? 3 : 2; } if (f.ground && adx <= f.keep) f.a = aimAt(f, p, 1.1, Math.PI / 4); }
      else { walk(f, 0, dt, L, s); f.dir = Math.sign(dx) || 1; if (f.st === 1) { f.a = aimAt(f, p, 1.1, Math.PI / 4); if (f.tm <= 0) { f.st = 2; f.tm = 0; } } else if (f.tm <= 0) { shoot(s, SHOT, f.x + Math.cos(f.a) * 0.9, f.z + 1.1 + Math.sin(f.a) * 0.9, f.a); f.tm = 0.22; if (--f.n <= 0) { f.st = 0; f.tm = (1.3 + Math.random() * 1.2) * quick; } } }
      break; }
    case SNIPER: walk(f, 0, dt, L, s); f.dir = Math.sign(dx) || 1; if (f.st === 0) { if (f.tm <= 0 && seen) { f.st = 4; f.tm = 1.05; } } else if (f.st === 4) { if (f.tm > 0.3) f.a = aimAt(f, p, 0.8); if (f.tm <= 0) { shoot(s, FAST, f.x + Math.cos(f.a) * 1.1, f.z + 0.8 + Math.sin(f.a) * 1.1, f.a); f.st = 2; f.tm = 0.3; } } else if (f.tm <= 0) { f.st = 0; f.tm = 1.7 * quick; } break;
    case GRENADE: walk(f, 0, dt, L, s); f.dir = Math.sign(dx) || 1; if (f.st === 0) { if (f.tm <= 0 && seen) { f.st = 4; f.tm = 0.45; } else if (f.ground && adx < 3.2 && f.tm > 0.4) { f.vz = 9; f.tm = 0.4; } } else if (f.tm <= 0) { const t = 0.95, x = f.x + f.dir * 0.4, z = f.z + 1.7; s.eb.push({ id: id(s), k: LOB, x, z, vx: clamp(dx / t, -10, 10), vz: (p.z - z + 9 * t * t) / t, g: 18, life: 4 }); f.st = 0; f.tm = 2.2 * quick; } break;
    case SHIELD: if (f.st === 0) { f.dir = Math.sign(dx) || 1; walk(f, adx > 2.5 ? 1.7 : 0, dt, L, s); if (f.tm <= 0 && seen && f.ground) { f.st = 4; f.tm = 0.4; } } else { walk(f, 0, dt, L, s); if (f.st === 4 && f.tm <= 0) { f.st = 2; f.tm = 1; f.n = 2; } else if (f.st === 2) { if (f.n && f.tm < f.n * 0.35) { f.n--; f.a = f.dir > 0 ? 0 : Math.PI; shoot(s, SHOT, f.x + f.dir * 0.9, f.z + 1.05, f.a, 7); } if (f.tm <= 0) { f.st = 0; f.tm = 1.8 * quick; } } } break;
    case BLADE: if (f.st === 0) { f.dir = Math.sign(dx) || 1; walk(f, 5.6, dt, L, s); if (f.ground && Math.abs(p.z - f.z) > 1.6 && p.z > f.z && adx < 4 && Math.random() < dt * 3) f.vz = 13.5; if (adx < 4.6 && Math.abs(p.z - f.z) < 1.2 && f.tm <= 0 && f.ground) { f.st = 4; f.tm = 0.42; } } else if (f.st === 4) { walk(f, 0, dt, L, s); if (f.tm <= 0) { f.st = 2; f.tm = 0.36; } } else if (f.st === 2) { walk(f, 15, dt, L, s); if (f.tm <= 0) { f.st = 1; f.tm = 0.7; } } else { walk(f, 0, dt, L, s); if (f.tm <= 0) { f.st = 0; f.tm = 0.5; } } break;
    case DRONE: { f.w += dt; const tx = p.x + Math.sin(f.w * 0.8 + f.id) * 4, tz = Math.max(p.z + 3.6, f.z0 ??= f.z) + Math.sin(f.w * 2.3) * 0.4; f.x += clamp(tx - f.x, -3.4 * dt, 3.4 * dt); f.z += clamp(tz - f.z, -2 * dt, 2 * dt); f.dir = Math.sign(dx) || 1; f.a = aimAt(f, p, 0.2); if (f.tm <= 0 && seen) { shoot(s, SHOT, f.x, f.z, f.a, 5.4); f.tm = (1.9 + Math.random() * 0.6) * quick; } break; }
    case TURRET: { const a = aimAt(f, p, 0.6), c = ((a - f.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; f.a += clamp(c, -2.6 * dt, 2.6 * dt); if (f.st === 0) { if (f.tm <= 0 && seen && Math.abs(c) < 0.3) { f.st = 4; f.tm = 0.35; f.n = 3; } } else if (f.tm <= 0) { shoot(s, SHOT, f.x + Math.cos(f.a) * 0.95, f.z + 0.6 + Math.sin(f.a) * 0.95, f.a, 6.6); f.tm = 0.24; if (--f.n <= 0) { f.st = 0; f.tm = 1.9 * quick; } } break; }
    case HATCH: if (f.st === 0) { if (f.tm <= 0 && adx < 10) { f.st = 1; f.tm = 0.55; } } else if (f.st === 1) { if (f.tm <= 0) { f.st = 2; f.n = 2; f.tm = 0.25; } } else if (f.tm <= 0) { if (f.n-- > 0) { const a = aimAt(f, p, 0.7); for (const o of [-0.28, 0, 0.28]) shoot(s, SHOT, f.x + Math.cos(a + o) * 0.6, f.z + 0.75 + Math.sin(a + o) * 0.5, a + o, 5.8); f.tm = 0.75; } else { f.st = 0; f.tm = 1.7 * quick; } } break;
    case CAPSULE: f.w += dt; f.z0 ??= f.z; f.x += 2.4 * dt * (s.practice ? 0 : 1); f.z = f.z0 + Math.sin(f.w * 3) * 0.6; break;
  }
}

// ---------- bosses: each attack is a short script; "yield t" waits t seconds ----------
const LOWEST = (L, x) => Math.max(0, groundAt(L, x));
const waves = (s, x, z, both = true) => { shoot(s, WAVE, x + 0.8, z, 0, EB[WAVE].v, { life: 4 }); if (both) shoot(s, WAVE, x - 0.8, z, Math.PI, EB[WAVE].v, { life: 4 }); };
const SCRIPTS = {
  *[CRAB](b, s, players) {
    const L = stageOf(s), A = L.arena, target = () => near(b, up(players)) || { x: A.x0 + 5, z: 0 }; let k = 0; yield 0.8;
    for (;;) {
      const mad = b.hp < 0.45, r = mad ? 0.95 : 1.2, move = ['cannon', 'stomp', 'missiles', 'cannon', 'charge', 'missiles', 'stomp'][k++ % 7]; b.dir = Math.sign(target().x - b.x) || -1;
      if (move === 'cannon') { b.st = 1; for (let i = 0; i < (mad ? 5 : 3); i++) { const a = aimAt(b, target(), 2.9); b.a = a; yield 0.42 * r; shoot(s, SHELL, b.x + Math.cos(a) * 1.6, b.z + 2.9 + Math.sin(a) * 1.6, a); } }
      if (move === 'stomp') { for (let i = 0; i < (mad ? 2 : 1); i++) { b.st = 2; yield 0.7 * r; b.vz = 8; b.st = 3; yield 0.5; b.st = 0; waves(s, b.x, b.z); yield 0.5; } }
      if (move === 'missiles') { b.st = 4; yield 0.6 * r; for (let i = 0; i < (mad ? 7 : 5) + team(players); i++) { const p = [...up(players)][i % Math.max(1, up(players).length)] || target(), x = clamp(p.x + (Math.random() - 0.5) * (i ? 5 : 0.5), A.x0 + 1, A.x1 - 1); mark(s, MARK, x, LOWEST(L, x) + 0.6, 1.25, 1.05, { fall: 1 }); yield 0.16; } yield 0.8; }
      if (move === 'charge') { b.st = 5; mark(s, LINE, b.dir > 0 ? A.x0 : A.x1, b.z, (A.x1 - A.x0) * b.dir, 0.95 * r, { last: 0, quiet: 1 }); yield 0.95 * r; b.vx = 15 * b.dir; b.st = 6; while ((b.dir > 0 ? A.x1 - b.x : b.x - A.x0) > 2.8) yield 0.03; b.vx = 0; b.st = 0; }
      b.st = 0; const home = b.x > (A.x0 + A.x1) / 2 ? A.x1 - 3 : A.x0 + 3; b.vx = clamp((home - b.x) * 2, -3, 3); yield 0.9 * r; b.vx = 0;
    }
  },
  *[GENERAL](b, s, players) {
    const L = stageOf(s), A = L.arena, target = () => near(b, up(players)) || { x: A.x0 + 5, z: 0 }; let k = 0; yield 0.8;
    for (;;) {
      const mad = b.hp < 0.45, r = mad ? 0.95 : 1.25, move = ['dash', 'waves', 'dive', 'storm', 'dash', 'dive', 'waves'][k++ % 7]; b.dir = Math.sign(target().x - b.x) || -1;
      if (move === 'dash') for (let i = 0; i < (mad ? 2 : 1); i++) { b.dir = b.x > (A.x0 + A.x1) / 2 ? -1 : 1; b.st = 1; mark(s, LINE, b.x, b.z, ((b.dir > 0 ? A.x1 : A.x0) - b.x), 0.7 * r, { last: 0.3 }); yield 0.7 * r; b.st = 2; b.vx = 34 * b.dir; while ((b.dir > 0 ? A.x1 - b.x : b.x - A.x0) > 1.6) yield 0.03; b.vx = 0; b.st = 0; yield 0.45 * r; }
      if (move === 'waves') { for (const z of mad ? [0.45, 1.5, 0.45, 1.5] : [0.45, 1.5, 0.45]) { b.dir = Math.sign(target().x - b.x) || -1; b.st = 3; yield 0.45 * r; b.st = 4; shoot(s, BLADEWAVE, b.x + b.dir * 1.2, b.z + z, b.dir > 0 ? 0 : Math.PI); yield 0.28; } }
      if (move === 'dive') for (let i = 0; i < (mad ? 2 : 1); i++) { b.st = 5; b.hover = 1; const p = target(); for (let t = 0; t < 0.45; t += 0.03) { b.x += clamp(p.x - b.x, -0.55, 0.55); b.z += (5.4 - b.z) * 0.18; yield 0.03; } mark(s, MARK, b.x, LOWEST(L, b.x) + 0.5, 1.2, 0.42 * r, { last: 0.18 }); yield 0.42 * r; b.hover = 0; b.vz = -30; b.st = 6; while (!b.ground) yield 0.03; waves(s, b.x, b.z); b.st = 0; yield 0.6 * r; }
      if (move === 'storm') { b.st = 7; for (let j = 0; j < (mad ? 3 : 2); j++) { const off = Math.random() * 3; for (let x = A.x0 + 0.5 + off; x < A.x1; x += 3.6) mark(s, COLUMN, x, 0, 0.55, 0.95, { last: 0.28 }); yield 0.95 * r + 0.2; } }
      b.st = 0; yield 0.8 * r;
    }
  },
  *[TITAN](b, s, players) {
    const L = stageOf(s), A = L.arena, fists = [0, 1].map(i => spawn(s, FIST, A.x1 - 6 + i * 2.5, 3 + i, { dir: i ? 1 : -1 })), target = () => near(b, up(players)) || { x: A.x0 + 5, z: 0 }; let k = 0; yield 1;
    const rest = function* (t) { for (; t > 0; t -= 0.03) { fists.forEach((f, i) => { f.st = 0; f.x += (A.x1 - 6.2 + i * 2.6 - f.x) * 0.08; f.z += (3 + i * 0.8 + Math.sin(s.t * 2 + i) * 0.3 - f.z) * 0.08; }); yield 0.03; } };
    for (;;) {
      const mad = b.hp < 0.45, r = mad ? 0.95 : 1.2, move = ['slam', 'ring', 'laser', 'slam', 'call', 'ring', 'laser'][k++ % 7];
      if (move === 'slam') for (let i = 0; i < (mad ? 4 : 2); i++) { const f = fists[i % 2], p = target(); f.st = 1; for (let t = 0; t < 0.65 * r; t += 0.03) { f.x += clamp(clamp(p.x, A.x0 + 1, A.x1 - 5) - f.x, -0.7, 0.7); f.z += (5.2 - f.z) * 0.2; yield 0.03; } mark(s, MARK, f.x, 0.6, 1.2, 0.4 * r, { last: 0.15 }); yield 0.4 * r; f.st = 2; while (f.z > 0.05) { f.z = Math.max(0, f.z - 0.75); yield 0.03; } waves(s, f.x, 0); yield 0.45 * r; f.st = 0; }
      if (move === 'ring') { b.st = 1; yield 0.6 * r; for (let j = 0; j < (mad ? 4 : 3); j++) { const n = 9, o = j * 0.17; for (let i = 0; i < n; i++) shoot(s, ORB, b.x - 1.6, b.z + 3.4, Math.PI * (0.62 + i / (n - 1) * 0.76) + o * 0.5 - 0.1); yield 0.62 * r; } }
      if (move === 'laser') { b.st = 2; for (let i = 0; i < (mad ? 4 : 3); i++) { const p = target(), z = p.z > 1.8 && Math.random() < 0.6 ? p.z + 0.95 : [0.5, 1.6][Math.random() < 0.5 ? 0 : 1]; mark(s, BEAM, b.x - 1.4, z, 26, 0.85 * r, { a: Math.PI, last: 0.32 }); yield 0.85 * r + 0.42; } }      // low: jump, high: duck
      if (move === 'call') { b.st = 3; yield 0.5; for (let i = 0; i < 2 + team(players); i++) { spawn(s, GRUNT, A.x0 + 0.8, 0.1, { dir: 1, turn: 1 }); yield 0.5; } if (mad) spawn(s, DRONE, A.x0 + 6, 6); }
      b.st = 0; yield* rest(0.8 * r);
    }
  },
};
function startBoss(s, players, emit) {
  const L = stageOf(s), A = L.arena, b = spawn(s, L.boss, L.boss === TITAN ? A.x1 - 2 : A.x1 - 3.5, L.boss === TITAN ? -0.4 : 0.1, {}, players); b.h *= 1 - Math.min(T.mercyMax, T.mercy * s.tries); b.hp = b.h / b.max; b.script = SCRIPTS[L.boss](b, s, players); s.phase = BOSS; s.bossT = L.boss; s.bossHp = b.hp; emit('fight');
}
function stepBoss(b, s, dt, L) {
  if (!FOES[b.t].fly && !b.hover) { const vx = b.vx || 0; body(b, FOES[b.t].w / 2, FOES[b.t].h, vx, dt, L, L.arena.x0, L.arena.x1); }
  b.y = (b.y || 0) - dt; let n = 0; while (b.y <= 0 && !b.dead && n++ < 9) { const r = b.script.next(); b.y += r.done ? 99 : r.value; } s.bossHp = b.hp;
}

// ================= One step =================
export function step(s, players, dt, emit) {
  if (s.phase === LOBBY || s.phase === WIN) return;
  const L = stageOf(s), list = [...players.values()], alive = up(players);
  for (const p of list) { p.inv = Math.max(0, p.inv - dt); if (p.burst > 0) stepBurst(p, s, dt, emit, players); }
  if (s.froze > 0) { s.froze -= dt; return; }                                  // the world holds its breath during a burst's opening
  if (s.phase === RETRY) { if ((s.wait -= dt) <= 0) { s.phase = PLAY; toCheckpoint(s, players); s.retries++; emit('go'); } return; }
  s.t += dt;
  if (s.phase === CLEAR) { s.foes = s.foes.filter(f => !f.dead); stepItems(s, alive, dt, L, emit); if ((s.wait -= dt) <= 0) { if (s.stage + 1 < STAGES.length) startStage(s, players, s.stage + 1, emit); else { s.phase = WIN; emit('win'); } } return; }
  // the team moves on: checkpoints, waking enemies, soldiers pouring in
  const lead = alive.reduce((m, p) => Math.max(m, p.x), 0);
  if (s.phase === PLAY && alive.length) {
    while (s.cp + 1 < L.cps.length && lead > L.cps[s.cp + 1]) { s.cp++; if (L.cps[s.cp] > 3) emit('cp'); }
    for (const e of L.spawns) if (!s.once.has(e.i) && alive.some(p => e.x - p.x < T.see && e.x - p.x > -16)) { s.once.add(e.i); if (e.t === CAPSULE) spawn(s, CAPSULE, s.practice ? e.x : e.x - 12, e.z, { wep: e.w, dir: 1 }); else { spawn(s, e.t, e.x, e.z + 0.02, { i: e.i }, players); if (e.t === GRUNT && players.size > 2) spawn(s, GRUNT, e.x + 1.3, e.z + 0.02, {}, players); } }
    L.streams.forEach((r, i) => {
      const p = alive.find(p => p.x > r.x0 && p.x < r.x1); if (!p) return; s.str[i] = (s.str[i] ?? 1) - dt * (1 + T.teamStream * team(players)); if (s.str[i] > 0) return; s.str[i] = r.every * (0.8 + Math.random() * 0.5);
      if (s.foes.filter(f => f.t === GRUNT).length >= r.max + team(players)) return; const side = r.side || (Math.random() < 0.6 ? 1 : -1), x = clamp(p.x + side * 13.5, 1, L.w - 1), z = groundAt(L, x); if (z > -9) spawn(s, r.t, x, z + 0.02, { dir: -side, turn: 1 }, players);
    });
    if (L.arena && lead > L.arena.x0 + 1.6) {
      Object.assign(s, { phase: INTRO, wait: T.intro, lock: true, eb: [], tele: [], bossT: L.boss }); s.foes = []; let i = 0;
      for (const p of list) { if (p.down) { p.down = false; p.hp = 2; } p.inv = T.intro + 1; if (p.x < L.arena.x0 + 0.5) place(p, L.arena.x0 + 1 + i++ * 0.6, L); } emit('bossin', L.boss);
    }
  }
  if (s.phase === INTRO) { if ((s.wait -= dt) <= 0) startBoss(s, players, emit); return; }
  for (const f of s.foes) { if (f.dead) continue; if (f.script) { if (alive.length) stepBoss(f, s, dt, L); } else if (f.t !== FIST && f.t !== DUMMY) think(f, s, dt, players, emit); if (!f.script && f.t !== FIST && list.every(p => Math.abs(p.x - f.x) > T.forget || p.x - f.x > 19)) f.dead = f.gone = true; }
  // the heroes' shots that count
  for (const p of list) fireHero(p, dt, s.shots);
  stepShots(s.shots, s.foes.filter(f => !f.dead), dt, L, (f, h, d) => damage(s, f, d, list.find(p => p.slot === h.slot), emit, players));
  if (s.phase === CLEAR) return;
  s.foes = s.foes.filter(f => !f.dead);
  // enemy shots
  for (const b of s.eb) {
    b.life -= dt; if (b.g) b.vz -= b.g * dt; b.x += b.vx * dt; b.z += b.vz * dt;
    if (b.k === WAVE) { const g = groundAt(L, b.x, b.z + 0.6); if (g < b.z - 0.5 || (L.arena && s.lock && (b.x < L.arena.x0 || b.x > L.arena.x1))) b.life = 0; else b.z = g; }
    else if (b.k === LOB) { const pl = b.vz < 0 && L.plats.some(q => b.x > q[0] && b.x < q[1] && b.z <= q[2] + 0.1 && b.z > q[2] - 0.35); if (solid(L, b.x, b.z - 0.15) || pl) { b.life = 0; s.tele.push({ id: id(s), k: BOOM, x: b.x, z: b.z + 0.2, w: 1.15, a: 0, on: true, u: 1, wind: 0, tm: 0, last: 0.2 }); } }
    else if (b.k !== BLADEWAVE && b.k !== ORB && solid(L, b.x, b.z)) b.life = 0;
    if (list.every(p => Math.abs(b.x - p.x) > 16)) b.life = 0;
  }
  s.eb = s.eb.filter(b => b.life > 0);
  for (const k of s.tele) { if (!k.on) { k.tm -= dt; k.u = 1 - Math.max(0, k.tm / k.wind); if (k.tm <= 0) { k.on = !k.quiet; k.done = !!k.quiet; } } else k.last -= dt; }
  s.tele = s.tele.filter(k => !k.done && (!k.on || k.last > 0));
  stepItems(s, alive, dt, L, emit);
  // reviving
  for (const p of list) if (p.down) {
    const mate = alive.find(q => Math.hypot(q.x - p.x, q.z - p.z) < T.reviveR && !(q.burst > 0)); p.rev = clamp(p.rev + (mate ? dt / T.revive : -dt * 0.5), 0, 1);
    if (p.rev >= 1) { Object.assign(p, { down: false, hp: T.revivedHp, inv: 2.2, rev: 0 }); mate.saves = (mate.saves || 0) + 1; mate.g = Math.min(1, mate.g + 0.2); emit('revived', p.slot); }
  }
  if (list.length && list.every(p => p.down)) { if (s.lock) s.tries++; s.phase = RETRY; s.wait = T.retry; s.eb = []; s.tele = []; emit('retry'); }
}
function stepItems(s, alive, dt, L, emit) {
  for (const it of s.items) {
    it.life -= dt; it.dropT = 0; const o = { x: it.x, z: it.z, vz: it.vz }; body(o, 0.3, 0.5, 0, dt, L); it.z = Math.max(o.z, -9); it.vz = o.vz; if (it.z < -4) it.life = 0;
    for (const p of alive) if (Math.abs(p.x - it.x) < 0.85 && it.z + 0.4 > p.z - 0.3 && it.z < p.z + 1.9 && it.life > 0) { if (it.k === HEART) { if (p.hp >= T.hp && !s.practice) continue; p.hp = Math.min(T.hp, p.hp + 1); } else p.wep = it.k; it.life = 0; emit('item', { slot: p.slot, k: it.k, x: it.x, z: it.z }); break; }
  }
  s.items = s.items.filter(i => i.life > 0);
}
// Someone's own device says where its hero is.
export function report(p) { return [+p.x.toFixed(2), +p.z.toFixed(2), p.aim, (p.ground ? 1 : 0) | (p.crouch ? 2 : 0) | (p.firing ? 4 : 0) | (p.run ? 8 : 0) | (p.face > 0 ? 16 : 0) | (p.spin === 1 ? 32 : 0), p.warp || 0]; }
export function readReport(p, a, s) {
  const [x, z, aim, fl, warp] = a.map(Number); if (![x, z, aim, fl].every(Number.isFinite) || warp !== (p.warp || 0)) return;           // still on its way back from a respawn
  const L = stageOf(s); p.x = clamp(x, 0, L.w); p.z = clamp(z, -9, 30); p.aim = (aim | 0) & 7; p.ground = !!(fl & 1); p.crouch = !!(fl & 2); p.firing = !!(fl & 4) && !p.down; p.run = !!(fl & 8); p.face = fl & 16 ? 1 : -1; p.spin = fl & 32 ? 1 : 0; if (p.ground) { p.safeX = p.x; p.safeZ = p.z; }
}
