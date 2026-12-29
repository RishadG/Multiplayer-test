# Party Kit guide

## The idea

- **The host runs the game.** Only the host's device decides what happens: scores, damage, spawns, who wins.
- **Guests send wishes, not facts.** They send a move direction and one-off requests such as "dash". They never send positions or scores, so a guest can't cheat by sending false values.
- **The host sends the whole visible state 20 times a second.** If one message is lost, the next replaces it.
- **Your own player moves instantly.** Each guest predicts their own movement, and the host's answer gently corrects it.

## A game in one call

```js
import { createGame, collide, keyed, seededRandom } from '../../kit/kit.js';

const game = createGame({
  id: 'my-game', version: 1, title: 'My Game', tagline: 'One line about it.', maxPlayers: 6,

  sync: {                                    // what guests can see
    world:  { phase: 'u8', left: 'f32' },
    player: { score: 'u16' },                // x, z and ry are always included
    lists:  { coins: { id: 'u16', x: 'pos', z: 'pos' } },
  },

  lobby(el) {},                              // optional, every device: add your own choices to the lobby
  look: () => 0,                             // optional, every device: the choice as a whole number, 0 to 255

  setup(api) {},                             // every device: build the map from api.seed
  state: () => ({ phase: 0, left: 60, coins: [] }),   // host
  newPlayer(p, api) { p.score = 0; },        // host
  step(dt, api) {},                          // host, 30 times a second: the rules
  actions: { dash(p, data, api) {} },        // host: requests from players
  move(p, input, dt, api) {},                // every device: how a player moves
  events: { boom(data, api) {} },            // every device: one-off effects
  start(api) {},                             // every device: create the scene
  frame(dt, api) {},                         // every device, every frame: draw
  playerLeft(p, api) {},                     // every device
});
```

### Where code runs

| Function | Runs on | Use it for |
|---|---|---|
| `state`, `newPlayer`, `step`, `actions` | Host only | Rules, scores, spawns, randomness |
| `setup`, `move`, `events`, `start`, `frame`, `playerLeft` | Every device | Map, movement, effects, drawing |

Order at the start: `state` (host), `setup`, `newPlayer` (host), `start`, then `frame` repeatedly.

### The `api`

| | |
|---|---|
| `api.state` | The game state. Full on the host. On guests, only what `sync` lists |
| `api.players` | Map of id → player |
| `api.me`, `api.myId` | This device's player |
| `api.isHost` | True on the host |
| `api.seed`, `api.code` | The room code, as a number and as text |
| `api.act(name, data)` | Ask the host to do something |
| `api.event(name, data)` | Host only: play an effect on every device |
| `api.banner({ title, text, button, onClick })` | Centre message. Call it every frame, or with `null` to hide it |
| `api.toast(text)` | Short message at the top |

Each player has `id`, `slot` (0 to 5), `name`, `color`, `look`, `x`, `z`, `ry` (facing), and `drawX`, `drawZ`. **Draw players at `drawX`, `drawZ`:** those are smoothed.

### Inviting people (standard in every game)

The kit always puts the room code at the top left with **Copy code** and **Share code**. Copy code copies the six digits. Share code opens the phone's share menu with a link that fills in the code, or copies that link where there is no share menu. Both are large with labels while a centre message is up (waiting, results) and shrink to icons during play.

- Keep the top left free: about 220 px wide and 54 px high during play, and 160 px high while waiting.
- For a centre message shown in the middle of play, pass `invite: false` to `api.banner` so the buttons stay small.
- Colours: set `--inv-bg` and `--inv-main` on `.inv`.
- A game without the kit can use the same buttons: `makeInvite(box, title)` from `kit/invite.js`.

### Full screen (standard in every game)

Android and computers go full screen from a tap. Safari on iPhone never allows it, so there the kit shows a **Full screen** button with the steps for a Home Screen icon, which opens the game without Safari's bars. `kit/homescreen.js` does this by itself, but each game needs these in its `<head>`, plus its own `manifest.json`, `icon-180.png` and `icon-512.png` (copy Coin Rush's and change the name):

```html
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="My Game">
<meta name="theme-color" content="#17202b"><link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-180.png">
```

- Keep buttons and text off the notch and home bar with `var(--sl)`, `var(--sr)`, `var(--st)` and `var(--sb)` in CSS (left, right, top, bottom).
- Don't add `apple-mobile-web-app-status-bar-style`: on recent iOS versions it can leave a strip of the screen unpainted.
- Links open in the browser, not in the icon. Someone using the icon joins by typing the code.

### Practice mode

Set `practice: 'Practice (learn to play)'` and the start screen gets a button with that text. `soloName: 'Solo'` changes the word shown at the top right. It starts the same game on one device, with no room, no code and no internet needed for the connection. `api.solo` is true, and the top left shows **Leave** in place of the code. In `start(api)`, begin your lesson if `api.solo`.

- Make failing impossible: a flag in the state that stops timers and losses works well (`startPractice` in Short Order's rules).
- Work out each hint from the state as it is now, not from a fixed script. `games/short-order/practice.js` does this, and `tools/test_practice.mjs` checks that a player who does random things first can still finish.

### Choosing a character before joining

`lobby(el)` gets an empty box under the game's title to fill with buttons or pictures. `look()` is read once, when the player hosts or joins, and everyone then sees it as `p.look`. Check it's in range before using it. `games/short-order/picker.js` is a full example.

### When every device moves its own player

By default the host moves everyone and guests predict. For a platformer, where a jump must never be corrected, set `ownMove` and each device moves its own player:

- `ownMove.write(me)` returns a short array (position, aim, flags) that is sent to the host 25 times a second, and `ownMove.read(p, array)` applies it there. Check the values: guests can send anything.
- `ownMove.keep` lists synced player fields that belong to the owner, so snapshots don't overwrite them.
- Sync a `warp` counter (`u8`). When the host raises it, the owner jumps to the host's position (respawns, new stage).

It trusts players not to cheat, which is fine among friends. `games/skybreak/` is the example.

## What to sync

| Type | Holds | Bytes |
|---|---|---|
| `u8` | Whole number, 0–255 | 1 |
| `u16` | Whole number, 0–65,535 | 2 |
| `u32` | Whole number, 0–4,294,967,295, or up to 32 yes/no flags | 4 |
| `f32` | Any number, such as a timer | 4 |
| `pos` | Metres, from −327 to 327, to the centimetre | 2 |
| `angle` | Direction in radians | 1 |
| `unit` | 0 to 1, such as a health bar | 1 |
| `bool` | True or false | 1 |

- Text isn't supported here. Send a number and look the text up, or use an event.
- Give list items an `id` that isn't reused soon, so `keyed` can follow them.
- Keep one snapshot under about 16 KB. A thousand items of 6 bytes is fine.

## State, action or event?

| Use | For | Example |
|---|---|---|
| **State** (`sync`) | Anything still true a moment later | Score, position, phase, who is frozen |
| **Action** (`api.act`) | A player asks for something | Dash, jump, pick a card, buy |
| **Event** (`api.event`) | It happened, show it once | Explosion, sound, "Nivi scored" |

Actions and events are each sent four times to survive message loss, and run only once. They can arrive slightly out of order, and someone who joins later won't see old events. So never keep important facts only in an event.

Always check in the action whether it's allowed (cooldown, alive, right phase), and treat `data` as untrusted.

## Landscape games

Add `orientation: 'landscape'` to `createGame`. The kit then goes full screen and turns the screen sideways where the phone allows it (Android does, iPhone browsers don't), asks the player to turn an upright phone, and returns to full screen on the next touch. See `games/short-order`.

## Voice chat

```js
import { makeVoice } from '../../kit/voice.js';
const voice = makeVoice(game, { onChange: redrawButtons, onProblem: why => game.toast(why) });
micButton.onclick = () => voice.setMic(!voice.mic);
speakerButton.onclick = () => voice.setSpeaker(!voice.speaker);
```

- Voices go directly between players and are not recorded. Everyone starts with the mic off, and the browser asks for permission on the first tap.
- `voice.talking(playerId)` is true while that player is speaking. `voice.asking` is true while the browser is asking.
- `onProblem` gets `'blocked'`, `'none'`, `'busy'` or `'unsupported'`.
- Hide the buttons when `api.solo` is true. The page must be on `https` (GitHub Pages is) or `localhost`.
- `games/last-bus` and `games/short-order` use it. `python3 tools/test_voice.py` tests it with three browsers and pretend microphones.

## Helpers

- `collide(entity, radius, obstacles, halfSize)` pushes a round thing out of circles `{ x, z, r }` and boxes `{ x, z, hx, hz }`, and keeps it inside the field.
- `keyed({ add, update, remove })` keeps one visual per list item and glides it between updates. Call `.sync(list, dt)` every frame.
- `seededRandom(api.seed)` gives the same random numbers on every device. Use it in `setup` for the map.
- `wrapAngle(a)` keeps an angle between −π and π, for smooth turning.
- `COLORS` is the list of player colours.

## Mistakes to avoid

- **Changing rules in `frame` or `events`.** Guests would each decide for themselves and drift apart. Rules go in `step` and `actions`.
- **Using `Math.random()` in `setup` or `move`.** Each device gets a different answer. Use `seededRandom`, or decide on the host.
- **Using something in `move` that isn't synced.** The guest predicts wrongly and the player jitters. In Coin Rush, `dash` is synced for this reason.
- **Reusing an `id`.** Two games with the same id could land in each other's rooms. When you change `sync` or the rules, raise `version`, so an old cached page can't join a new game.
- **Many moving things as separate meshes.** Over about 50 of the same thing, use `THREE.InstancedMesh` and set `frustumCulled = false`. Otherwise the whole batch can vanish at the screen edge.
- **Trusting one device's look.** Check phone landscape, phone portrait and desktop.

## Limits

- If the host leaves, the game ends for everyone.
- The host's page must stay visible. Browsers slow down hidden tabs.
- Devices on the same Wi-Fi should connect. Some mobile and office networks block direct connections; that needs a TURN relay server in `ICE_SERVERS`.
- PeerJS's free public server introduces the devices, so starting a game needs internet.
- It suits 2–8 players. The host sends to each guest separately, so its upload grows with every player.
- Movement is top-down (`x`, `z`). For a side-view game, use `z` as height.
