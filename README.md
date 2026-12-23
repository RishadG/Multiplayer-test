# Browser multiplayer games

One device hosts and the others join with a 6-digit code. No server and no build step.

| Game | Play | Players |
|---|---|---|
| **Dead Acre:** co-op zombie survival | https://rishadg.github.io/Multiplayer-test/ | 1–6 |
| **Short Order:** run a sandwich shop together (landscape) | https://rishadg.github.io/Multiplayer-test/games/short-order/ | 1–4 |
| **Skybreak Squad:** side-view anime run and gun (landscape) | https://rishadg.github.io/Multiplayer-test/games/skybreak/ | 1–4 |
| **Last Bus Home:** side-scrolling co-op street brawler (landscape) | https://rishadg.github.io/Multiplayer-test/games/last-bus/ | 1–4 |

## Files

- `index.html`: Dead Acre. Its systems are described in [GAME.md](GAME.md).
- `games/short-order/rules.js`: every rule and number in Short Order. Tuning values are in `T` at the top, food in `RECIPES`, the shop in `BLUEPRINTS`, cards in `CARDS`, and the starting layout in `START`.
- `games/short-order/index.html`: Short Order's screen, animation, buttons and sound.
- `games/short-order/food.js` and `furniture.js`: models for food and for everything you can place. `fx.js`: particles such as crumbs, bubbles, steam and smoke.
- `games/short-order/practice.js`: the practice lesson. `node tools/test_practice.mjs` checks that everyone can finish it.
- `games/short-order/animals.js`: the twelve cat and dog chefs. `picker.js` is the lobby screen where players choose one.
- Add `?day=5` to the address before hosting to start Short Order just before a later day, with coins to spend.
- `games/skybreak/rules.js`: every rule in Skybreak Squad: movement, weapons, enemies, bosses and bursts. Tuning values are in `T` at the top, enemies in `FOES`, heroes in `HEROES`.
- `games/skybreak/levels.js`: the three stages and the training ground, built from short lines such as `.g(12)` (ground), `.gap(3)`, `.p(3, 6, 2.3)` (platform) and `.e(RIFLE, 8)` (enemy).
- `games/skybreak/art.js`, `scene.js`, `fx.js`, `sound.js`: characters, backgrounds, effects and sound, all drawn or made in code. `practice.js` is the training lesson.
- Add `?stage=2` or `?stage=3` to the address before hosting to start Skybreak at a later stage.
- `games/last-bus/`: see [its notes](games/last-bus/NOTES.md). `python3 tools/test_last_bus.py` plays it in four browsers; `node tools/test_last_bus_moves.mjs` checks every combo; `node tools/balance_last_bus.mjs 24 casual` lets bots play the stage.
- `dead-acre/icons.js`: the power-up pictures for Dead Acre.
- `kit/homescreen.js`: full screen on iPhone through a Home Screen icon, and the space around the notch.
- `kit/invite.js`: the room code with Copy code and Share code, the same in every game.
- `kit/kit.js`: the shared multiplayer code used by Short Order and Skybreak Squad. See [KIT.md](KIT.md).
- `tools/`: tests. Run `npm install` in that folder first.
  - `python3 tools/test_short_order.py` plays the game in several browsers.
  - `node tools/balance_short_order.mjs 40 casual` lets bots play 40 runs for each team size.
  - `python3 tools/test_skybreak.py` plays Skybreak in several browsers. `node tools/balance_skybreak.mjs 12 casual` lets bots play it.
