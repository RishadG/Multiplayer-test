// Practice: one small lesson after another on a training ground where nothing can hurt you. A light barrier opens when a lesson is done.
import * as R from './rules.js';
const alive = (s, x0, x1) => s.foes.some(f => f.t === R.DUMMY && f.x > x0 && f.x < x1);
export const LESSONS = [
  { gate: 15.4, say: ['Run!', 'Drag your left thumb sideways to run.', 'Run with A and D, or the arrow keys.'], done: (s, p) => p.x > 9 },
  { gate: 30, say: ['Jump!', 'Tap <b>Jump</b>. Hold it to jump higher.', 'Press <b>Space</b> to jump. Hold it to jump higher.'], glow: 'jump', done: (s, p) => p.x > 27.3 && p.ground },
  { gate: 37.5, say: ['Fire!', 'Hold <b>Fire</b> and break the target.', 'Hold <b>J</b> to fire. Break the target.'], glow: 'fire', done: (s, p, m) => (m.saw1 ||= alive(s, 27, 38)) && !alive(s, 27, 38) },
  { gate: 49.5, say: ['Aim up!', 'You shoot where you push your thumb. Push <b>up</b>, or up and sideways, and break the high target.', 'You shoot where you steer. Hold <b>W</b>, or W and D, and break the high target.'], glow: 'fire', done: (s, p, m) => (m.saw2 ||= alive(s, 40, 50)) && !alive(s, 40, 50) },
  { gate: 61.5, say: ['Duck!', 'Pull your thumb straight <b>down</b> and let the shots fly over you.', 'Hold <b>S</b> to duck, and let the shots fly over you.'], tick(s, p, dt, m) { m.shot = (m.shot ?? 0.4) - dt; if (m.shot < 0) { m.shot = 1.1; s.eb.push({ id: (m.id = (m.id || 60000) + 1), k: R.SHOT, x: Math.min(p.x + 11, 62), z: 1.35, vx: -7, vz: 0, life: 3 }); } if (p.crouch) m.low = (m.low || 0) + dt; }, done: (s, p, m) => m.low > 1.8 },
  { gate: 72.5, say: ['Up and through', 'Jump up onto the platform. Then pull <b>down</b> and tap <b>Jump</b> to drop through it.', 'Jump up onto the platform. Then hold <b>S</b> and press <b>Space</b> to drop through it.'], glow: 'jump', tick(s, p, dt, m) { if (p.thin && p.ground && p.x > 62) m.on = true; if (m.on && p.dropT > 0) m.off = true; }, done: (s, p, m) => m.off },
  { gate: 74, say: ['New weapon', 'Shoot the winged capsule, then touch what falls out.', 'Shoot the winged capsule, then touch what falls out.'], glow: 'fire', tick(s, p, dt, m) { m.t = (m.t || 0) - dt; if (p.wep === 0 && m.t < 0 && !s.foes.some(f => f.t === R.CAPSULE) && !s.items.length) { m.t = 2; R.spawn(s, R.CAPSULE, 69.5, 5, { wep: R.SPREAD, dir: 1 }); } }, done: (s, p) => p.wep > 0 },
  { gate: 87.8, say: ['BURST!', 'Your gauge is full. Face the targets and tap <b>Burst</b>!', 'Your gauge is full. Face the targets and press <b>K</b>!'], glow: 'burst', tick(s, p, dt, m) { if (!m.set) { m.set = 1; for (let i = 0; i < 5; i++) R.spawn(s, R.DUMMY, 79.5 + i * 1.7, 0.02); } if (!m.used) { p.g = 1; if (p.burst > 0) { m.used = 1; p.g = 0; } } else m.after = (m.after || 0) + dt; }, done: (s, p, m) => m.after > 2.4 },
  { gate: 101, say: ['Save your friend', 'A teammate is down! Stand next to them until the ring is full.', 'A teammate is down! Stand next to them until the ring is full.'], tick(s, p, dt) { s.npc ||= { x: 95, z: 0, rev: 0, up: false }; const n = s.npc; if (!n.up) { n.rev = Math.max(0, Math.min(1, n.rev + (Math.abs(p.x - n.x) < R.T.reviveR ? dt / R.T.revive : -dt * 0.5))); if (n.rev >= 1) n.up = true; } }, done: s => s.npc?.up },
  { gate: 0, say: ['Ready!', 'Run to the end.', 'Run to the end.'], done: (s, p) => p.x > 107 },
];
export function makePractice(api, { touch, play, onDone }) {
  let i = 0, m = {}, over = false; const s = api.state; R.startPractice(s, api.players, () => {});
  const el = document.createElement('div'); el.id = 'lesson'; document.body.append(el); const show = () => { const [t, a, b] = LESSONS[i].say; el.innerHTML = `<b role="status"></b><span>${touch ? a : b}</span><i style="width:${i / (LESSONS.length - 1) * 100}%"></i>`; el.firstChild.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); s.gate = LESSONS[i].gate; }; show();
  return {
    get glow() { return over ? '' : LESSONS[i].glow; }, get index() { return i; }, get over() { return over; },
    step(dt) { const p = api.me; if (over || !p) return; const l = LESSONS[i]; l.tick?.(s, p, dt, m); if (!l.done(s, p, m)) return; play('cp'); if (++i < LESSONS.length) show(); else { over = true; i--; el.hidden = true; onDone(); } },
  };
}
