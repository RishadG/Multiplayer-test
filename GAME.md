# Dead Acre: game and systems

Dead Acre is a co-op zombie survival game that runs in the browser. One device hosts and up to 5 more join with a 6-digit code. Guns fire by themselves; players only move, pick power-ups and stay alive for as many waves as they can.

- **Play:** https://rishadg.github.io/Multiplayer-test/
- **Code:** everything is in `index.html`, except the power-up pictures (`dead-acre/icons.js`) and two parts every game shares: the Copy code and Share code buttons (`kit/invite.js`) and full screen on iPhone (`kit/homescreen.js`)
- **Built with:** Three.js 0.170 (graphics) and PeerJS 1.5.4 (device-to-device connection), both loaded from a CDN. There is no build step.

All numbers below come from the code as of 22 December 2026. If the two ever disagree, trust the code.

## Contents

1. [How a run works](#1-how-a-run-works)
2. [Controls and screen](#2-controls-and-screen)
3. [Players](#3-players)
4. [Levels and power-ups](#4-levels-and-power-ups)
5. [Chests and special weapons](#5-chests-and-special-weapons)
6. [Enemies](#6-enemies)
7. [Bosses](#7-bosses)
8. [Difficulty](#8-difficulty)
9. [The map](#9-the-map)
10. [Multiplayer](#10-multiplayer)
11. [Graphics and effects](#11-graphics-and-effects)
12. [Code map](#12-code-map)
13. [Changing the game](#13-changing-the-game)
14. [Testing and debugging](#14-testing-and-debugging)
15. [Known limits](#15-known-limits)

## 1. How a run works

1. The host opens a room and shares the code. Everyone can walk around while waiting.
2. The host presses **Start the night**. Zombies start coming from every side.
3. Zombies drop gems. Walking over gems fills one XP bar shared by the whole team.
4. When the bar fills, the game pauses, everyone gets a short level-up celebration, and each player picks one of three power-ups.
5. A new wave starts every 30 seconds. Every 10th wave brings a boss.
6. A player who goes down comes back after a delay. The run ends only when **everyone is down at the same time**.

There is no final wave. The end screen shows survival time, level and kills. **Play again** restarts with everything reset.

### What arrives when

| Wave | New |
|---|---|
| 1 | Walkers |
| 2 | Runners |
| 4 | Brutes |
| 5 | Bombers |
| 10 | Boss: The Butcher |
| 11 | Leapers |
| 15 | Toxics |
| 20 | Boss: Plague Mother |
| 21 | Splitters |
| 30 | Boss: The Colossus |
| 40+ | The three bosses repeat, with more health |

## 2. Controls and screen

| Action | Phone | Keyboard |
|---|---|---|
| Move | Put a finger down anywhere and drag (floating joystick) | WASD or arrow keys |
| Shoot | Automatic | Automatic |
| Pick a power-up | Tap a card | Click, or press 1, 2 or 3 |

- The game asks for full screen when you host, join or start. If a player leaves full screen, it stops asking.
- Buttons at the top right turn screen shake and full screen on or off.
- Red arrows at the screen edge point to zombies, gold arrows to unopened chests, and a large red arrow marked BOSS to the arena.

## 3. Players

| Stat | Base value |
|---|---|
| Health | 100 |
| Move speed | 5.2 m/s |
| Gun | 1 damage, one shot every 0.26 s, 10.5 m range |
| Spawn protection | 2.5 s, shown as a ring |
| Respawn delay | 10 s, plus 1.5 s for each extra player |

- The gun aims at the nearest zombie in range that isn't behind a building.
- A respawning player returns at full health next to a random living teammate.
- Someone who joins mid-run appears next to the team, but starts with no power-ups.

## 4. Levels and power-ups

### XP

| Source | XP |
|---|---|
| Walker, Runner | 1 |
| Bomber, Leaper, Toxic, Splitter | 2 |
| Brute | 5 |
| Mini, boss | 0 (a boss drops its own reward) |

Players must walk over a gem to collect it, unless they have Magnet. At most 200 gems lie on the ground; beyond that, new XP is added to an existing gem.

XP needed to finish a level (`L` = current level, `n` = players):

```
(7 + 9 × (L − 1) + 0.7 × (L − 1)²) × (1 + 0.42 × (n − 1)^0.85)
```

| Level | 1 player | 2 players | 4 players | 6 players |
|---|---|---|---|---|
| 1 | 7 | 10 | 14 | 19 |
| 5 | 54 | 77 | 112 | 144 |
| 10 | 145 | 205 | 299 | 383 |
| 20 | 431 | 612 | 891 | 1141 |

This is tuned for a power-up about every 30 seconds, roughly one per wave (the first ones come a little sooner). At least 12 seconds of play (`D.gap`) always pass between two level-ups. XP collected in the meantime isn't lost: it waits in a full bar.

### Picking a card

- The game freezes the moment the bar fills. A beam of light and LEVEL UP! appear over every player for 1.75 seconds (`LEVEL_S`), then the cards slide in. The 20-second timer (`PICK_S`) starts with the cards. After the last choice, it stays on screen for 0.45 seconds (`PICKED_S`) before play resumes.
- Taps are ignored for the first half second, while the cards slide in, so a thumb that was steering can't choose by accident.
- Each player gets their own three random cards. There is no limit on how many different power-ups you can hold.
- The world is frozen until everyone has picked.
- After 20 seconds, anyone still choosing gets one of their three cards at random.
- One of the three cards is always an upgrade to something the player already has, if anything can still be upgraded.
- If an evolution is available, one is always offered.
- If a player has fewer than three upgrades left, the gaps are filled with Field Ration (heal 40).

### Gun upgrades

| Card | Max level | Effect per level |
|---|---|---|
| Twin Barrel | 3 | +1 parallel bullet |
| Double Tap | 2 | +1 quick follow-up volley |
| Spread Shot | 2 | +2 angled bullets |
| Rear Guard | 2 | +1 bullet fired backwards |
| Ricochet | 3 | Bullets bounce to 1 more zombie |
| Piercing | 3 | Bullets pass through 1 more zombie |
| Rapid Fire | 5 | +20% fire rate |
| Hollow Points | 5 | +25% bullet damage |
| Long Barrel | 3 | +15% range and bullet speed |
| Incendiary Rounds | 3 | Burns for 1.2 / 1.8 / 2.4 damage per second |
| Cryo Rounds | 3 | Slows by 30% / 40% / 50% |

### Extra weapons

| Card | Level 1 | Level 5 |
|---|---|---|
| Orbiting Blades | 2 blades | 6 blades |
| Lightning Strike | 1 zombie every 3.0 s | 3 zombies every 1.6 s |
| Static Field | 1.9 m aura | 3.1 m aura |
| Molotov | Every 4.5 s | Every 2.8 s |
| Helper Drone | Shoots every 0.98 s | Shoots every 0.50 s |

### Survival

| Card | Max level | Effect per level |
|---|---|---|
| Vitality | 5 | +20 max health, and heal 20 |
| Regeneration | 5 | +1 health per second |
| Kevlar Vest | 5 | 10% less damage taken |
| Sprinter | 5 | +8% move speed |
| Magnet | 5 | Pulls in gems from 2.5 m, up to 7.7 m |
| Bloodthirst | 3 | +1 health per kill |
| Second Wind | 2 | Respawn 3 s sooner |

### Evolutions

A weapon at level 5 can evolve if the player also has its partner card, at any level.

| Weapon | Partner | Becomes | Effect |
|---|---|---|---|
| Orbiting Blades | Kevlar Vest | Aegis Blades | 8 heavy blades on a wider orbit that knock zombies back |
| Lightning Strike | Rapid Fire | Thunderstorm | Hits 4 zombies every second |
| Static Field | Regeneration | Pulse Field | 4 m aura that blasts zombies away every 3 s |
| Molotov | Incendiary Rounds | Inferno | Bigger, longer fires every 2 s |
| Helper Drone | Hollow Points | Gunship | Two drones with rapid, heavy fire |

## 5. Chests and special weapons

Six chests are placed at the start of a run. Every 40 seconds another appears, as long as fewer than six are unopened. Touching a chest gives **that player** a random special weapon for the rest of the run. Finding one you already have upgrades it, up to level III.

| Weapon | Level I | Level III |
|---|---|---|
| Rocket Launcher | 6 damage, 2.4 m blast, every 2.6 s | 12 damage, 3.2 m blast, every 1.8 s |
| Sawed-off Shotgun | 6 pellets of 1.2, every 1.3 s | 10 pellets of 2.0, every 0.9 s |
| Flamethrower | 4 damage/s, 4.2 m | 9 damage/s, 5.4 m |
| Railgun | 8 damage to everything in an 18 m line, every 2.2 s | 16 damage, every 1.6 s |
| Boomerang | 1 thrown, 2 damage | 3 thrown, 4 damage |
| Mine Layer | 8 damage, every 2.2 s, up to 6 mines | 16 damage, every 1.4 s, up to 10 mines |

Once a player has everything at level III, a chest gives a full heal and 10 XP instead.

## 6. Enemies

These are wave 1 values. Health, damage and speed all grow with the waves (see [Difficulty](#8-difficulty)).

| Enemy | Health | Speed (m/s) | Damage | Behaviour |
|---|---|---|---|---|
| Walker | 3 | 2.1 | 8 | Walks at you |
| Runner | 2 | 3.6 | 6 | Fast and fragile |
| Brute | 14 | 1.5 | 20 | Slow, tough, drops 5 XP |
| Leaper | 4 | 2.9 | 9 | Crouches for 0.55 s, then lunges. The lunge does 1.6× damage |
| Bomber | 5 | 2.5 | 22 (blast) | Stops within 2 m, then explodes after 0.85 s. Also explodes when killed |
| Toxic | 6 | 2.2 | 9 | Leaves poison puddles that last 4.2 s |
| Splitter | 9 | 1.9 | 11 | Splits into three Minis when it dies |
| Mini | 1.5 | 4.0 | 5 | Small and fast |

- **Bomber blasts** reach 2.7 m, do less damage towards the edge, and hurt other zombies. They can set each other off.
- **Poison** does 6 damage every 0.45 s, scaled by wave. At most 45 puddles exist at once.
- **Touch damage** can repeat every 0.9 s per zombie.
- **Special zombies are rarer in small teams:** half as common solo, 75% with two players, and the full share with three or more.

### Spawning and movement

- Zombies appear 19–27 m from a random living player, and never within 15 m of anyone.
- At most 120 zombies are alive at once.
- With a clear path they walk straight at the nearest player. Otherwise they follow a 1 m grid map of the town that points along the shortest route. The map is rebuilt every 0.4 s.

## 7. Bosses

### Flow

1. **Waiting:** on waves 10, 20, 30 and so on, a boss appears at the old ballpark. It can't be hurt yet, and the wave clock stops.
2. **Locked in:** a player who steps into the arena can't leave until the boss dies. Others can still enter and get locked in too. Ordinary zombies pass through freely.
3. **Fight:** only players inside can damage the boss. Other zombies spawn at 30% of the normal rate.
4. **Enraged:** below half health it walks 25% faster, attacks more often, and most of its attacks get an upgrade.
5. **Defeated:** the barrier drops and the next wave starts at once.

A player who respawns next to a locked-in teammate lands inside the fight. If nobody inside is alive, the boss goes back to waiting and slowly heals.

If the team stays away for more than 45 seconds in total, ordinary zombies start getting tougher.

### The bosses

| Boss | Waves | Base health | Attacks |
|---|---|---|---|
| The Butcher | 10, 40, … | 320 | Slam, charge, sweep |
| Plague Mother | 20, 50, … | 320 | Poison bombs, summon, shockwave, slam |
| The Colossus | 30, 60, … | 380 | Charge, shockwave, sweep, slam, poison bombs |

Health is the base value × the wave's health growth × players^0.9:

| Wave | 1 player | 2 players | 4 players | 6 players |
|---|---|---|---|---|
| 10 | 1,432 | 2,672 | 4,985 | 7,181 |
| 20 | 4,126 | 7,700 | 14,368 | 20,695 |
| 30 | 9,923 | 18,518 | 34,555 | 49,773 |

### Attacks

Every attack that deals damage is drawn on the ground in red first. The red fills up, and the attack lands when it's full. The hit area is slightly smaller than the drawing, so near misses favour the player.

| Attack | Warning | Damage | Shape | When enraged |
|---|---|---|---|---|
| Slam | 1.25 s | 30 | 3 m circle under each player inside | A second circle lands nearby |
| Charge | 1.15 s | 34 | Lane, up to 21 m long | Charges again straight away |
| Sweep | 1.1 s | 30 | 9.5 m cone | Three cones at once |
| Shockwave | 2 s | 34 | 14 m around the boss, except a green 4.4 m safe ring next to it | A slam then hits the safe ring |
| Poison bombs | 1.1 s and up | 20 each | 4 circles, plus 2 per player inside. Each leaves a puddle | 3 more circles |
| Summon | 0.9 s (no ground marking) | – | 3 zombies, plus 2 per player inside: mostly Minis, some Toxics | No change |

Touching a boss also hurts: 18 damage, or 22 for The Colossus, up to once a second.

All boss damage grows with the waves. Marked attacks also hurt ordinary zombies standing in them.

### Reward

- Everyone is healed to full, and downed players are revived.
- 12 gems worth about 1.1 levels in total (`D.bossXp`).
- One chest per player plus one extra, up to four.

## 8. Difficulty

Every tuning value sits in one table called `D`, near the top of the script. In the formulas, `w` is waves survived so far (0 in wave 1) and `n` is the number of players in the room, including anyone who is down.

| What | Formula | Cap |
|---|---|---|
| Zombies per second | (0.85 + 0.28w + 0.012w²) × (1 + 0.5 × (n − 1)^0.85) | – |
| Health | (1 + 0.1w + 0.01w²) × (1 + 0.07 × (n − 1)^0.85) | – |
| Damage | 1 + 0.045w | 3× |
| Speed | 1 + 0.013w | 1.4× |

Worked out for some waves:

| Wave | Zombies/s: 1p | 2p | 4p | 6p | Health: 1p | 4p | Damage | Speed |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.8 | 1.3 | 1.9 | 2.5 | 1× | 1.2× | 1× | 1× |
| 5 | 2.2 | 3.2 | 4.9 | 6.4 | 1.6× | 1.8× | 1.18× | 1.05× |
| 10 | 4.3 | 6.5 | 9.9 | 12.9 | 2.7× | 3.2× | 1.41× | 1.12× |
| 15 | 7.1 | 10.7 | 16.2 | 21.1 | 4.4× | 5.1× | 1.63× | 1.18× |
| 20 | 10.5 | 15.8 | 23.9 | 31.1 | 6.5× | 7.7× | 1.85× | 1.25× |
| 30 | 19.1 | 28.6 | 43.3 | 56.5 | 12.3× | 14.5× | 2.3× | 1.38× |

**Surge:** once 120 zombies are alive, no more can spawn. Instead of letting the difficulty stall, the zombies that don't fit build up a "surge" value that raises health and damage for the rest of the run.

**Players joining or leaving** changes spawn rate, new zombies' health and XP needs from then on. A boss's health is fixed when it appears.

### Balance check

These are typical (median) run lengths from simulated games played by bots, at two skill levels. They are a guide for tuning, not measurements of real players.

| Players | Casual bot | Skilled bot |
|---|---|---|
| 1 | 4.8 min (wave 10) | 7.6 min (wave 15) |
| 2 | 5.1 min (wave 10) | 10.1 min (wave 20) |
| 4 | Not run | 9.5 min (wave 18) |

Based on 26 runs per row (9 for four players). Bots took a power-up about every 30 seconds, for 8 to 15 in a typical run. Typical wave 10 boss fights took about 20–55 seconds, longer with four players. Most runs end before Splitters appear on wave 21.

## 9. The map

- The field is 88 × 88 m, fenced in, with a forest around it as decoration.
- A main street runs east–west and a cross street north–south. Players start at the crossroads.
- **Landmarks:** a gas station south-east of the crossroads, a water tower in the north-west and the old ballpark (the boss arena, 12.5 m radius) in the south-east corner.
- Abandoned buildings line both streets. Cars, barricades, dumpsters, trees, rocks, crates and barrels are scattered around.
- **The room code is the map seed.** Every device builds the same town from the code, so the map never has to be sent.
- All obstacles block movement and most shots. For aiming, only buildings count as cover.

## 10. Multiplayer

### Who does what

| | Host | Guests |
|---|---|---|
| Runs the game (zombies, damage, drops) | Yes, 30 steps per second | No |
| Sends | The full game state, 20 times per second | Move direction about 15 times per second, card picks and pings |
| Own movement | Instant | Predicted on the device, then gently corrected by the host |

Guests never send positions, damage or health, so a guest can't cheat by sending false values. The host device is trusted.

### Connection

- PeerJS's free public server introduces the devices to each other. Game data then goes directly between them over WebRTC.
- The room's ID is `dead-acre-v2-` followed by the 6-digit code.
- The channel is fast but can lose messages. Game state is sent whole every time, so a lost one is replaced 50 ms later. Important one-off messages are repeated.
- `?code=123456` in the link fills in the room code. **Share code** creates such a link, and **Copy code** copies only the six digits.
- To use your own PeerServer, add `?peerHost=…&peerPort=…&peerPath=…&secure=0`.

### Messages

| Message | From | Content |
|---|---|---|
| Snapshot (binary, version 4) | Host | Phase, time, wave, XP, players, zombies, bullets, gems, effects, chests, arena state |
| `r` | Host | Player list: names, kills, deaths, cards, special weapons |
| `offer` | Host | A player's three cards and the time left |
| `loot` | Host | Who found what in a chest |
| `full` | Host | The room already has 6 players |
| `pong` | Host | Reply to a ping |
| `i` | Guest | Move direction |
| `pick` | Guest | Chosen card |
| `ping` | Guest | Measures delay |

A zombie takes 10 bytes in a snapshot, a player 9 and a bullet 9.

## 11. Graphics and effects

- **Zombies** are drawn in batches (instancing), so 120 of them stay cheap. Bosses are separate models with their own animation.
- **The town** is merged into two meshes.
- **Fire, smoke, lightning, tracers and glows** are drawn in two batches.
- **Boss warnings** use a shader. A fainter second pass shows them through a crowd standing on top.
- **Automatic detail:** particles are reduced when the frame rate drops below about 42 fps and return above about 54 fps.
- **Impact effects** such as screen shake, hit stop and flashes only affect the picture on each device. They never slow the game itself.
- **Accessibility:** if the device asks for reduced motion, shake starts switched off and flashes are weaker.

## 12. Code map

`index.html` is split by comment headers. Search for these names:

| Section | Contains |
|---|---|
| Config | Core constants and the enemy table `ZTYPES` |
| Difficulty | The table `D`, the scaling formulas and `rollType` |
| Power-ups | `CARDS`, `stats` and weapon numbers `W` |
| Chest weapons | `SPECIALS` and `SP` |
| World | Town generation, collision and movement |
| Lobby | Name, room code and full screen |
| Host | Rooms, rounds, level-ups, combat and `simStep` |
| Special zombies, telegraphed attacks and bosses | `trait`, `ATTACKS`, `bossAI` and `updateArena` |
| Pathfinding | Grid, flow field and line of sight |
| Client | Joining, `decode` and prediction |
| Input | Keyboard and joystick |
| 3D scene | Everything drawn: town, players, zombies, effects and bosses |
| Frame | Per-frame loop and camera |
| Power-up picker, HUD | The interface |

### One host step (`simStep`)

1. If players are picking cards, wait and do nothing else.
2. Move guests, heal and respawn.
3. Advance the clock and wave, spawn a boss if one is due, and spawn zombies.
4. Update zombies, guns, weapons, special weapons, chests, bullets and ground effects.
5. Update the arena (locking players in, handling the boss's death).
6. Resolve explosions and splits, and remove dead zombies.
7. Collect gems, then check for game over and level-ups.

## 13. Changing the game

| To change | Edit |
|---|---|
| Overall difficulty | `D` |
| Which wave an enemy first appears in | `D.bomber`, `D.leaper`, `D.toxic`, `D.splitter` |
| How often bosses come | `BOSS_EVERY` |
| Enemy or boss stats | `ZTYPES` |
| Which attacks a boss uses | `atks` in its `ZTYPES` entry |
| Wave length | `WAVE_S` |
| Time to pick a card | `PICK_S` |

**Add a power-up**

1. Add an entry to `CARDS`.
2. If it changes a player stat, use it in `stats`. If it's a weapon, add its logic to `updateWeapons`.
3. Weapons also need drawing code in the power-up visuals section.
4. Add a picture with the same id to `ART` in `dead-acre/icons.js`. Without one, the card shows a star.

**Add an enemy**

1. Add it at the **end** of `ZTYPES`. Enemies are referred to by position, and the bosses start at position 8 (`BOSS0`).
2. Add its first wave to `D` and its type to the list in `rollType`.
3. For special behaviour, give it a `trait` and handle it in the `trait` function.
4. Add its announcement to `WAVE_NEWS`.

**Add a boss attack**

1. Add a function to `ATTACKS`. Call `tele(...)` for the ground warning and set `z.wind` to the wind-up time.
2. Add its name to a boss's `atks`.

**If you change the snapshot format**

1. Change `encode` and `decode` together, and raise the version number in both.
2. Change `ID_PREFIX`, so a phone with an old cached page can't half-join a new game.

## 14. Testing and debugging

Host on a computer, start the night and open the browser console:

| Command | Does |
|---|---|
| `arena.boss(0)` | Brings a boss now: 0 Butcher, 1 Plague Mother, 2 Colossus |
| `arena.give('blades', 5)` | Gives yourself a power-up at a level |
| `arena.loot('rocket')` | Gives yourself a special weapon, or upgrades it |
| `arena.difficulty` | Shows current spawn rate, health, damage and speed |
| `arena.D.hpW = 0.3` | Changes a difficulty value live |
| `arena.fxInfo` | Shows effect counts and detail level |
| `arena.G` | The host's full game state |

Changes made this way are lost when the page reloads.

**Publishing:** push `index.html` (and anything in `kit/` that changed) to `main`, wait for GitHub Pages to update, then reload the page on every device.

## 15. Known limits

- **The host is the game.** If the host leaves or loses connection, the run ends for everyone.
- **The host's page must stay open on screen.** Browsers slow down hidden tabs, which slows the game for everyone.
- **No relay server (TURN) is set up.** Devices on the same Wi-Fi should connect. Some mobile and office networks block direct connections. Servers can be added in `ICE_SERVERS`.
- **Internet is needed to start,** to load the libraries and connect the players.
- **Nothing is saved between runs** except the player's name and the screen shake setting.
- **There is no sound yet.**
