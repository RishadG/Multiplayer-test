# Browser multiplayer games

One device hosts and the others join with a 6-digit code. No server and no build step.

| Game | Play | Players |
|---|---|---|
| **Dead Acre:** co-op zombie survival | https://rishadg.github.io/Multiplayer-test/ | 1–6 |
| **Short Order:** run a sandwich shop together (landscape) | https://rishadg.github.io/Multiplayer-test/games/short-order/ | 1–4 |

## Files

- `index.html`: Dead Acre, all in one file. Its systems are described in [GAME.md](GAME.md).
- `games/short-order/rules.js`: every rule and number in Short Order. Tuning values are in `T` at the top, food in `RECIPES`, upgrades in `UPGRADES`.
- `games/short-order/index.html`: Short Order's screen, animation, buttons and sound.
- `games/short-order/food.js`: models for food and equipment. `fx.js`: particles such as crumbs, bubbles, steam and smoke.
- Add `?day=3` to the address before hosting to start Short Order on a later day.
- `kit/kit.js`: the shared multiplayer code used by Short Order. See [KIT.md](KIT.md).
- `tools/`: tests. Run `npm install` in that folder first.
  - `python3 tools/test_short_order.py` plays the game in several browsers.
  - `node tools/balance_short_order.mjs 40 casual` lets bots play 40 runs for each team size.
