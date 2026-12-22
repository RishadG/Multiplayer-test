// The stages. x runs left to right and z is height, both in metres. Everything is built left to right with a small builder.
export const GRUNT = 0, RIFLE = 1, SNIPER = 2, GRENADE = 3, SHIELD = 4, BLADE = 5, DRONE = 6, TURRET = 7, HATCH = 8, CAPSULE = 9, DUMMY = 10, CRAB = 11, GENERAL = 12, TITAN = 13, FIST = 14;
export const BLASTER = 0, RAPID = 1, SPREAD = 2, LASER = 3, HOMING = 4, HEART = 9;

function build(meta, make) {
  const s = { ...meta, boxes: [], plats: [], spawns: [], streams: [], cps: [2], arena: null, w: 0 }; let x = 0, top = 0, o = 0;
  const b = {
    g(len, z = top) { o = x; top = z; s.boxes.push([x, x + len, -14, z]); x += len; return b; },                        // ground
    gap(len) { o = x; x += len; return b; },                                                                            // a hole; platforms placed after it count from its left edge
    p(dx, len, z) { s.plats.push([o + dx, o + dx + len, top + z]); return b; },                                         // a thin platform you can jump up through
    box(dx, len, z0, z1) { s.boxes.push([o + dx, o + dx + len, top + z0, top + z1]); return b; },                        // a solid block
    e(t, dx, z = 0, more = {}) { s.spawns.push({ t, x: o + dx, z: top + z, ...more }); return b; },                      // an enemy
    st(dx, len, every, side = 1, more = {}) { s.streams.push({ x0: o + dx, x1: o + dx + len, every, side, max: 3, t: GRUNT, ...more }); return b; },   // soldiers keep coming while you are in this stretch
    cp(dx = 1) { s.cps.push(o + dx); return b; },                                                                       // checkpoint
    arena(len = 21) { s.arena = { x0: x, x1: x + len }; b.g(len); s.cps.push(x - len - 3); return b; },
  };
  make(b); s.w = x; s.spawns.forEach((e, i) => { e.i = i; }); return s;
}

export const STAGES = [
  build({ name: 'Emerald Front', jp: '翠緑の戦線', theme: 'jungle', boss: CRAB }, b => {
    b.g(22).e(GRUNT, 15).e(GRUNT, 18).p(14, 5, 2.3).e(RIFLE, 17, 2.3).st(8, 14, 2.6, 1, { max: 2 })
      .gap(3)
      .g(15).e(RIFLE, 7).p(3, 5, 2.3).p(9, 5, 4.4).e(CAPSULE, 4, 5, { w: RAPID }).e(SNIPER, 12, 4.4)
      .g(8, 1.4).e(TURRET, 5, 0)
      .gap(3.2)
      .g(16, 0).cp().e(GRUNT, 6).e(RIFLE, 11).e(GRUNT, 14).p(5, 4, 2.3).e(HATCH, 9).st(2, 14, 2.4, 0)
      .gap(9).p(1.5, 2.6, 0.2).p(5.6, 2.6, 0.9).e(DRONE, 5, 4.5)
      .g(14, 0.6).e(TURRET, 9.2, 2.1).box(8.3, 1.8, 0, 2.1).e(GRENADE, 12).p(3, 4, 2.3)
      .g(10, 2.6).e(RIFLE, 6).e(CAPSULE, 3, 5.4, { w: SPREAD })
      .gap(3)
      .g(18, 0.4).cp().e(SHIELD, 9).e(GRUNT, 12).e(DRONE, 14, 5).p(6, 5, 2.4).e(SNIPER, 9, 2.4).p(12, 5, 4.4).e(RIFLE, 14, 4.4).st(2, 15, 2.6, 1)
      .gap(3)
      .g(15, 0.4).e(HATCH, 6).e(GRENADE, 11).e(TURRET, 13.5, 0).p(3, 4, 2.3)
      .g(8, 0).arena();
  }),
  build({ name: 'Iron Works', jp: '鋼鉄工場', theme: 'factory', boss: GENERAL }, b => {
    b.g(18).e(SHIELD, 13).e(RIFLE, 16).e(CAPSULE, 10, 5, { w: LASER }).st(6, 12, 2.4, 1, { max: 2 })
      .g(7, 1.6).e(TURRET, 4.5, 0)
      .g(8, 3.4).e(RIFLE, 4).e(GRENADE, 6.5)
      .gap(10).p(1.2, 2.4, -1).p(4.4, 2.4, 0.4).p(7.4, 2.2, -0.8).e(DRONE, 3, 3.5).e(DRONE, 7, 4.2)
      .g(17, 1.2).cp().e(BLADE, 9).e(GRUNT, 12).p(4, 5, 2.3).e(SNIPER, 7, 2.3).p(10, 6, 4.4).e(RIFLE, 12, 4.4).e(HATCH, 14).st(2, 14, 2.3, 0)
      .box(17, 1.6, -3, 1.3)
      .g(16, 0).e(TURRET, 4, 2.1).box(3.2, 1.7, 0, 2.1).e(SHIELD, 9).e(BLADE, 13).e(CAPSULE, 6, 6, { w: HOMING }).p(7, 5, 2.3)
      .gap(8).p(0.8, 2.6, 0.6).p(4.6, 2.6, 1.6).e(DRONE, 4, 5.4)
      .g(18, 0.8).cp().e(HATCH, 5).e(HATCH, 11).e(GRENADE, 15).e(RIFLE, 9, 2.4).p(6, 6, 2.4).e(SNIPER, 15, 4.6).p(12.5, 5, 4.6).st(2, 15, 2.2, 0)
      .g(9, 2.8).e(BLADE, 5).e(TURRET, 7, 0)
      .gap(3.2)
      .g(15, 1).e(SHIELD, 6).e(SHIELD, 10).e(RIFLE, 13).e(DRONE, 8, 5).p(4, 5, 2.3).e(CAPSULE, 3, 5.4, { w: SPREAD })
      .g(8, 0).arena();
  }),
  build({ name: 'Crimson Citadel', jp: '紅蓮の要塞', theme: 'citadel', boss: TITAN }, b => {
    b.g(16).e(BLADE, 11).e(BLADE, 14).e(CAPSULE, 8, 5, { w: SPREAD }).st(6, 10, 2.2, 0, { max: 2 })
      .gap(3.2)
      .g(14, 1).e(TURRET, 5, 2.1).box(4.2, 1.7, 0, 2.1).e(SHIELD, 9).e(GRENADE, 12).p(8, 5, 2.4).e(SNIPER, 11, 2.4)
      .gap(12).p(1, 2.4, 0.4).p(4.4, 2.2, 1.8).p(7.8, 2.6, 0.6).e(DRONE, 3, 4.6).e(DRONE, 7, 5.6).e(DRONE, 10, 4.4)
      .g(18, 0.6).cp().e(HATCH, 5).e(TURRET, 9, 0).e(BLADE, 13).e(RIFLE, 16).p(3, 5, 2.3).e(RIFLE, 6, 2.3).p(10, 6, 2.4).p(7, 4, 4.6).e(GRENADE, 9, 4.6).e(CAPSULE, 7, 7, { w: LASER }).st(2, 15, 2, 0)
      .g(8, 2.6).e(SHIELD, 5)
      .g(8, 4.8).e(BLADE, 4).e(SNIPER, 7)
      .gap(3)
      .g(15, 2).e(TURRET, 5, 2.1).box(4.2, 1.7, 0, 2.1).e(HATCH, 9).e(RIFLE, 12).e(BLADE, 14).p(8, 5, 2.4).e(DRONE, 8, 5.6)
      .gap(9).p(1.4, 2.4, -0.6).p(5.2, 2.6, -1).e(DRONE, 4, 3.6)
      .g(20, 0).cp().e(SHIELD, 7).e(SHIELD, 12).e(TURRET, 16, 0).e(SNIPER, 9, 2.4).p(5, 7, 2.4).e(GRENADE, 16, 4.6).p(13, 5, 4.6).e(BLADE, 18).e(CAPSULE, 6, 6, { w: HOMING }).st(2, 16, 2, 0)
      .gap(3)
      .g(12, 0).e(HATCH, 5).e(HATCH, 8.5).e(BLADE, 10)
      .g(6, 0).arena(22);
  }),
];
// Boss rooms get two platforms to escape to.
for (const s of STAGES) { const a = s.arena; if (s.boss !== TITAN) s.plats.push([a.x0 + 3, a.x0 + 7.5, 2.4], [a.x1 - 7.5, a.x1 - 3, 2.4]); else s.plats.push([a.x0 + 2, a.x0 + 6, 2.4], [a.x0 + 9, a.x0 + 13, 2.4]); }

// Practice: one stretch per lesson. Nothing here can hurt you.
export const TRAINING = build({ name: 'Training Ground', jp: '修行の地', theme: 'jungle', boss: -1 }, b => {
  b.g(16).g(8, 1.5).gap(2.6).g(12, 0).e(DUMMY, 8)          // walk, jump, shoot
    .g(12, 0).p(6.6, 2.8, 3.55).e(DUMMY, 8, 3.6, { hang: 1 }) // aim up
    .g(12, 0).e(DUMMY, 9)                                   // duck
    .g(12, 0).p(3, 6, 2.3).e(CAPSULE, 7, 5, { w: SPREAD })  // platforms, weapon
    .g(14, 0)                                               // burst
    .g(24, 0);                                              // revive, goal
});
