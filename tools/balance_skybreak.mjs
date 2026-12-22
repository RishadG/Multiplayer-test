// Bots play Skybreak Squad from start to finish: node tools/balance_skybreak.mjs [runs] [casual|good] [playerCounts] [stage]
import * as R from '../games/skybreak/rules.js';
const runs = +(process.argv[2] || 4), skill = process.argv[3] || 'casual', counts = (process.argv[4] || '1,2,4').split(',').map(Number), only = process.argv[5] === undefined ? -1 : +process.argv[5];
Object.assign(R.T, JSON.parse(process.env.T || '{}'));
const SK = { casual: { react: 0.3, ahead: 0.42, slip: 0.2, see: 5 }, good: { react: 0.12, ahead: 0.55, slip: 0.04, see: 9 } }[skill], dt = 1 / 30;
const MOVES = []; for (const jump of [0, 1]) for (const [x, z] of [[1, 0], [0.71, -0.71], [0.71, 0.71], [0, 0], [0, -1], [0, 1], [-1, 0], [-0.71, -0.71], [-0.71, 0.71]]) MOVES.push({ x, z, jump, fire: true });
function decide(p, s, players) {
  const L = R.stageOf(s), boss = s.phase === R.BOSS && s.foes.find(f => R.FOES[f.t].boss), hurtMate = [...players.values()].find(q => q !== p && q.down && Math.abs(q.x - p.x) < 25); let best = null, bs = -1e9;
  const foes = s.foes.filter(f => !R.closed(f) && !R.FOES[f.t].hard && Math.abs(f.x - p.x) < 12), goal = hurtMate ? hurtMate.x : boss ? boss.x - Math.sign(boss.x - p.x) * 7 : p.x + (foes.some(f => f.t !== R.CAPSULE && f.x > p.x - 1 && f.x - p.x < 6.5) ? 0 : 5), eb = s.eb.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < SK.see);
  for (const m of MOVES) {
    if (Math.random() < SK.slip) continue; const q = { ...p, inv: 0, jumpT: m.jump ? 0.1 : 0 }; let score = Math.random() * 0.4, was = q.x, bad = 0;
    for (let t = 0; t < SK.ahead; t += 0.05) {
      const fell = R.moveHero(q, { ...m, jump: m.jump }, 0.05, s); if (fell) { bad += 5; break; } if (!q.ground && q.vz < -11 && R.groundAt(L, q.x) < -9 && !L.plats.some(b => q.x > b[0] - 0.3 && q.x < b[1] + 0.3 && b[2] < q.z)) { bad += 4; break; }
      const eb2 = eb.map(b => ({ ...b, x: b.x + b.vx * t, z: b.z + b.vz * t - (b.g ? 9 * t * t : 0) })), tele = s.tele.map(k => k.on || k.tm < t + 0.1 ? { ...k, on: !k.quiet || k.tm < t } : k), foes2 = s.foes.map(f => ({ ...f, x: f.x + (f.t === R.GRUNT ? 4.6 * f.dir * t : (f.vx || 0) * t) }));
      if (R.danger(q, { ...s, foes: foes2, tele }, eb2)) { bad += 2.2; break; }
    }
    score -= bad * 3; if (Math.abs(goal - p.x) > 1) score += (q.x - was) * Math.sign(goal - p.x) * 0.55; if (hurtMate && Math.hypot(hurtMate.x - q.x, hurtMate.z - q.z) < 1.2) score += 3;
    const d = R.DIR8[q.aim], mz = R.muzzle(q); let hit = 0; for (const f of foes) { const F = R.FOES[f.t], dx = f.x - mz.x, dz = f.z + F.h / 2 - mz.z, a = dx * d[0] + dz * d[1], off = Math.abs(-dx * d[1] + dz * d[0]); if (a > -0.6 && a < 12 && off < F.w / 2 + F.h * 0.3) hit = Math.max(hit, f.t === R.CAPSULE ? 1.2 : F.boss ? 2 : 1.8 - a * 0.05); } score += hit;
    if (m.jump) score -= 0.35; if (score > bs) { bs = score; best = m; }
  }
  return best || MOVES[0];
}
export function run(n, stage0, one, log) {
  const s = R.newState(), players = new Map(), brain = new Map(); let t = 0, res = []; const emit = (k, d) => { if (k === 'cp' || k === 'retry' || k === 'bossin' || k === 'bossdead') marks.push([k, +t.toFixed(0)]); }; let marks = [], stageT = 0, d0 = 0, r0 = 0, bossT = 0;
  for (let i = 0; i < n; i++) players.set('p' + i, { id: 'p' + i, slot: i, look: i, x: 0, z: 0 }); R.startRun(s, players, emit, stage0);
  while (t < 60 * 30) {
    t += dt; stageT += dt; if (s.phase === R.BOSS) bossT += dt; const st = s.stage, ph = s.phase;
    if (!(s.froze > 0)) for (const p of players.values()) {
      const b = brain.get(p) || { at: 0, m: MOVES[0] }; brain.set(p, b); if (t >= b.at) { b.at = t + SK.react * (0.7 + Math.random() * 0.6); b.m = p.down ? { x: 0, z: 0 } : decide(p, s, players); if (b.m.jump) p.jumpT = 0.13; }
      const fell = R.moveHero(p, b.m, dt, s); if (fell) { p.inv = 0; R.hurt(p, 1, s, emit); p.falls = (p.falls || 0) + 1; } const h = !p.down && p.inv <= 0 && R.danger(p, s); if (h) { R.hurt(p, h.d, s, emit); (p.src ||= {})[s.phase === R.BOSS ? 'boss' : 'stage'] = ((p.src || {})[s.phase === R.BOSS ? 'boss' : 'stage'] || 0) + 1; }
      if (p.g >= 1 && s.foes.filter(f => Math.abs(f.x - p.x) < 9 && f.t !== R.CAPSULE).length > (s.phase === R.BOSS ? 0 : 2)) R.burst(p, s, emit, players);
    }
    R.step(s, players, dt, emit);
    if (ph !== R.CLEAR && s.phase === R.CLEAR) { res.push({ st, t: stageT, boss: bossT, downs: s.downs - d0, retries: s.retries - r0, falls: [...players.values()].reduce((a, p) => a + (p.falls || 0), 0), hits: [...players.values()].reduce((a, p) => a + (p.src?.stage || 0), 0), bhits: [...players.values()].reduce((a, p) => a + (p.src?.boss || 0), 0), marks }); marks = []; stageT = bossT = 0; d0 = s.downs; r0 = s.retries; for (const p of players.values()) { p.falls = 0; p.src = {}; } if (one) break; }
    if (s.phase === R.WIN) break;
  }
  if (s.phase !== R.WIN && !(one && res.length)) res.push({ st: s.stage, stuck: true, x: [...players.values()].map(p => +p.x.toFixed(1)), z: [...players.values()].map(p => +p.z.toFixed(1)), phase: s.phase, retries: s.retries - r0, foes: s.foes.map(f => [f.t, +f.x.toFixed(1), +f.z.toFixed(1), +f.h.toFixed(1)]), marks: marks.slice(-6) });
  return res;
}
const med = v => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
for (const n of counts) {
  const by = [[], [], []]; for (let i = 0; i < runs; i++) for (const r of only >= 0 ? run(n, only, true) : run(n, 0, false)) by[r.st].push(r);
  by.forEach((l, st) => { if (!l.length) return; const ok = l.filter(r => !r.stuck), bad = l.filter(r => r.stuck); console.log(`${skill} ${n}p stage ${st + 1} ${R.STAGES[st].name}: cleared ${ok.length}/${l.length}` + (ok.length ? `, ${med(ok.map(r => r.t / 60)).toFixed(1)} min (boss ${med(ok.map(r => r.boss)).toFixed(0)}s), restarts ${med(ok.map(r => r.retries))}, downs ${med(ok.map(r => r.downs))}, hits/player: stage ${(med(ok.map(r => r.hits)) / n).toFixed(1)} boss ${(med(ok.map(r => r.bhits)) / n).toFixed(1)}, falls ${med(ok.map(r => r.falls))}` : '')); for (const b of bad.slice(0, 2)) console.log('   STUCK', JSON.stringify(b)); });
}
