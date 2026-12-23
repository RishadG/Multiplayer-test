// Bots play Last Bus Home without a browser: node tools/balance_last_bus.mjs [runs] [casual|good] [stage 1 or 2] [starting level] [easy|medium|hard]
import * as R from '../games/last-bus/rules.js';
const runs = +process.argv[2] || 20, skill = process.argv[3] || 'casual', stage = (+process.argv[4] || 1) - 1, from = +process.argv[5] || 0, diff = Math.max(0, ['easy', 'medium', 'hard'].indexOf(process.argv[6] || 'medium')), S = skill === 'good' ? { react: .12, dodge: .75, idle: .05 } : { react: .3, dodge: .3, idle: .3 }, dt = 1 / 30, { A, M } = R;
function play(looks, seedStats) {
  const s = Object.assign(R.newState(), { diff }), P = new Map(); s.others = [];
  looks.forEach((look, i) => { const p = { id: 'p' + i, slot: i, look, input: { x: 0, z: 0 } }; R.newPlayer(p, { ...s, others: [] }); P.set(p.id, p); });
  const acts = {}, by = {}, lv = []; let last = 0;
  let kos = 0; const emit = (k, d) => { if (k === 'ko') kos++; if (k === 'go') lv.push(Math.max(...[...P.values()].map(p => p.lvl)) + '@' + Math.round(s.time)); };
  if (from) for (const p of P.values()) { p.lvl = from; p.xp = R.T.xp[from - 1]; } R.startRun(s, P, emit, stage, !!from); let falls = 0, stuck = 0, lastArea = 0;
  for (let t = 0; t < 60 * 25 / dt; t++) {
    for (const p of P.values()) {
      p.w = (p.w || 0) - dt;
      if (p.w <= 0) {
        p.w = S.react * (.6 + Math.random() * .8); const c = s.mobs.filter(m => m.hp > 0 && m.act !== A.DOWN && !(m.inv > 0)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), m = c[0]; p.input = { x: 0, z: 0 };
        const go = (x, z) => { const l = Math.hypot(x, z) || 1; p.input = { x: x / l, z: z / l }; }, b = k => { R.press(p, k, p.input, s, emit); acts[R.ACT[p.act]] = (acts[R.ACT[p.act]] || 0) + 1; };
        const food = p.hp < p.max * .5 && s.items.find(i => i.kind < 3 && Math.abs(i.x - s.cam) < 6), box = !m && s.props.find(o => o.x > p.x - 1 && o.x < s.cam + 5 && o.loot);
        if (p.act === A.HELD) { b('a'); p.w = .12; } else if (Math.random() < S.idle * .3) {} else if (food) go(food.x - p.x, food.z - p.z);
        else if (box) { if (Math.abs(box.x - p.x) < 1 && Math.abs(box.z - p.z) < .6) { p.input = { x: Math.sign(box.x - p.x) * .5, z: 0 }; b('a'); } else go(box.x - p.x - Math.sign(box.x - p.x) * .7, box.z - p.z); }
        else if (!m) go(1, 0);
        else {
          const dx = m.x - p.x, dz = m.z - p.z, danger = c.find(o => o.act > A.HELD && M[o.act].hits && o.at < (M[o.act].strike || .5) && Math.abs(o.x - p.x) < 3.5 && Math.abs(o.z - p.z) < .7), close = c.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 1.8).length;
          if (s.rigs.some(g => g.t <= 0 && Math.abs(g.x - p.x) < 2.4 && (g.x - p.x) * g.vx < 0 && Math.abs(g.z - p.z) < R.RIG[g.kind].hz) && Math.random() < S.dodge) { if (s.rigs[0].kind > 1) go(0, p.z > 2.6 ? -1 : 1); b('r'); p.w = .3; }
          else if (danger && Math.random() < S.dodge) { go(-Math.sign(danger.x - p.x) * .3, p.z > 2.6 ? -1 : 1); if (Math.random() < .4) b('r'); p.w = .3; }
          else if (p.act === A.HOLD) b(Math.random() < .5 ? 'a' : R.has(p, 'pile') ? 'j' : 'h');
          else if (close >= 2 && p.sp >= R.cost(p) || (R.FIGHTERS[p.look].sp === 'BLAST' && R.stored(p) >= 2 && Math.abs(dz) < .7)) { p.input = { x: Math.sign(dx), z: 0 }; b('s'); }
          else if (Math.abs(dx) < 1.6 && Math.abs(dz) < .5) { p.input = { x: Math.sign(dx) * .5, z: 0 }; if (!(p.stepT > 0)) p.plan = Math.floor(Math.random() * 6); b((p.stepT > 0 ? p.step : 0) >= p.plan ? 'h' : Math.random() < .08 ? 'j' : 'a'); p.w = Math.max(.12, S.react * .6); p.input = { x: 0, z: 0 }; }
          else if (R.running(p) && Math.abs(dx) < 2 && Math.abs(dz) < .5) b('a'); else go(dx - Math.sign(dx) * .8, dz * 1.5);
        }
      }
      R.move(p, p.input, dt, s);
    }
    R.step(s, P, dt, emit);
    for (const e of [...P.values(), ...s.mobs]) if (![e.x, e.y, e.z, e.hp].every(Number.isFinite)) throw new Error('bad number ' + JSON.stringify({ act: R.ACT[e.act], x: e.x, y: e.y, z: e.z, hp: e.hp }));
    if (s.area !== lastArea) { lastArea = s.area; stuck = 0; } else if ((stuck += dt) > 900 && s.phase === R.PLAY) throw new Error('stuck in area ' + s.area + ' ' + JSON.stringify({ cam: s.cam, q: s.spawn.length, m: s.mobs.map(m => [m.kind, R.ACT[m.act], +m.x.toFixed(1), +m.z.toFixed(1), Math.round(m.hp), m.enter]) }));
    if (s.phase === R.OVER) { falls++; R.retry(s, P, emit); if (falls > 12) break; }
    if (s.phase === R.CLEAR) break;
  }
  return { kos, win: s.phase === R.CLEAR, time: s.time, falls, lvl: [...P.values()].map(p => p.lvl), lv, acts, best: Math.max(...[...P.values()].map(p => p.best)) };
}
const teams = [[0], [1], [2], [3], [0, 1], [2, 3], [0, 1, 2], [0, 1, 2, 3]], all = {};
for (const t of teams) {
  const r = Array.from({ length: runs }, () => play(t)), avg = f => r.reduce((n, x) => n + f(x), 0) / r.length; for (const x of r) for (const k in x.acts) all[k] = (all[k] || 0) + x.acts[k];
  console.log(t.map(i => R.FIGHTERS[i].name).join('+').padEnd(22), `cleared ${Math.round(avg(x => x.win) * 100)}%  first try ${Math.round(avg(x => !x.falls) * 100)}%  KOs ${avg(x => x.kos).toFixed(1)}  retries ${avg(x => x.falls).toFixed(1)}  ${(avg(x => x.time) / 60).toFixed(1)} min  level ${avg(x => Math.min(...x.lvl)).toFixed(1)}  combo ${avg(x => x.best).toFixed(0)}`, r[0].lv.join(' '));
}
console.log(Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
