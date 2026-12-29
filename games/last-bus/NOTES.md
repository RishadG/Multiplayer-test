# Last Bus Home

Two stages, nine enemy types and two bosses.

1. **The Last Stop:** eight areas from Corner Street to the Bus Depot, and the Conductor.
2. **The Night Route:** the roof of the runaway bus, then a closed funfair (gates, dodgems, gallopers, ghost train, helter-skelter), and the Ringmaster in the big top.

Levels carry over from stage 1. The lobby can also start at stage 2, where everyone begins at `T.startLevel`.

## Files

- `rules.js`: everything that decides the game. `T` holds the tuning numbers, `FIGHTERS` the four characters and what they learn at levels 2 to 6, `MOBS` the enemies, `STAGES` the areas, waves and crates, `RIG` the moving hazards, `MOVES` the timing, reach and damage of every attack.
- `cel.js`: the cel shader, line art and drawn faces. `models/`: the sculpted people, one file each. `people.js`: loads them. `fighters.js`: how they move, plus props. `street.js`: stage 1 and the shared building tools. `funfair.js`: stage 2. `tutorial.js`: the ten lessons. `aura.js`: wind, sparks and smoke around the big enemies, and the warning shapes on the ground. `trails.js`: the streak each fist, foot or weapon leaves. `fx.js`: hits, dust, words. `sound.js`: effects and music. `picker.js`: fighter select. `index.html`: controls, bars and drawing.

## Where the ideas come from

| Idea | From | Here |
|---|---|---|
| Stronger finishing moves give more XP | Mighty Final Fight | Light 1x, heavy, special and weapon 1.5x, throw 2x, Pile Driver 3x |
| Levels raise health and attack and unlock moves, up to level 6 | Mighty Final Fight | Fixed to each fighter |
| Moves unlock one at a time; an elbow for people behind you | Double Dragon (NES) | One new move per level; Jo's Back Elbow |
| Several hits stagger an enemy, who can then be grabbed | Double Dragon | Three punches daze; walk in to grab, knee or throw |
| Enemies drop their weapons | Double Dragon | Bats and bus stop signs, which break |
| Light, heavy, jump and special buttons; special meter | River City Girls | Same four buttons |
| Special without meter costs health you can win back | Streets of Rage 4 | Pale part of the health bar |

Changed on purpose: teammates share 70% of the XP so nobody falls behind, there are no purchases, and every fighter has a special from the start.

## Special meter

One special costs `T.spCost` and you can save `T.spStore` of them. `T.spHit`, `T.spIdle` and `T.spLevel` set how fast it fills. The ring on the button has a part for each: green is ready, amber is filling.

## Tutorial

- Started from the lobby, on one device. `LESSONS` in `tutorial.js` holds the words, the goals and how each lesson is set up. Add one by adding an entry.
- While `state.coach` is set, damage stops at 20% health, nothing gives XP and the stage doesn't move on. Practice partners have `calm`: 1 stands close, 2 also swings a bat.
- `node tools/test_last_bus_moves.mjs` has a scripted player finish every lesson with all four fighters.

## Stage 2

- **Ring-outs:** on the roof, an enemy launched past either end is gone, for double XP (`roof` on the area, `off` in `body`). Players can't fall.
- **Hazards** (`RIG`): the low bridge (roll under it), dodgems and the ghost train. Each marks its lane in red first, and hits enemies for `T.rigFoe` too.
- **Fireworks crates** launch every enemy nearby. The **high striker** drops a mallet.
- **Pins** lobs juggling pins at marked spots. **Stilts** ignores light hits until his poise breaks, then topples onto others (`topple`). Low moves such as Floor Sweep topple him at once.
- **The Ringmaster:** long whip, vanishes and reappears behind you, drops stage weights below 62% health, sends dodgems below 34%.
- **Levels 7 and 8** each teach a new ability.
- `node tools/balance_last_bus.mjs 10 casual 2 6` plays stage 2 with bots starting at level 6.

## Fighting styles

| Fighter | Style | Heavy | Punch, Heavy | 2 punches, Heavy | 3 punches, Heavy |
|---|---|---|---|---|---|
| Jo | Boxing | Haymaker | Liver Shot | Uppercut | Dempsey Roll |
| Moose | Karate | Front Kick | Hammer Fist | Roundhouse | Stepping Side Kick |
| Kiko | Taekwondo | Side Kick | Axe Kick | Rising Kick | Butterfly Kick |
| Vee | Breakdance | Butterfly Twist | Floor Sweep | Cartwheel Kick | Handstand Spin |

- Each fighter's `heavy` list in `FIGHTERS` names the four moves; their numbers, names and tips are in `MOVES` (`JO0` to `VE3`). Poses are in `fighters.js`: `STANCE`, `OWN` (shared moves in each style), and `SPIN`, `FLIP` and `HANDSTAND` for whole-body turns.
- Quick taps are remembered: Heavy waits until the punches you tapped have come out.
- **Dodge roll:** the second tap of Jump within `T.tapTwice` seconds, or Shift. `T.roll` and `T.rollTime` set its speed and length, `inv` on `ROLL` how long it is safe.
- `node tools/test_last_bus_moves.mjs` checks every combo at four tapping speeds, and the roll.

## The cel-shaded look

- **Shadows, rim light, hair shine:** the fragment shader in `cel.js`. `shade` holds the shadow colours for skin, hair and cloth; the number after `nl -` moves the shadow edge.
- **Line art:** each model is drawn twice, the second time slightly fattened and dark. `line(.011)` in `fighters.js` sets the thickness.
- **A person** is a file in `models/`, sculpted by a script. See the next section.
- **Faces** are five drawings: calm, blink, attack, hurt and dazed. `drawFace` draws them from the options each character's function returns (`iris`, `brow`, `mean`, `smile` and so on).

## The models

The people are made by Python scripts in `tools/models`, not drawn by hand, so any detail can be changed and rebuilt.

- `cast.py`: one function per character. Colours, build, clothes, hair and accessories are all here, so this is usually the only file to edit.
- `body.py`: blends an anatomical body from MakeHuman's base mesh (male or female, muscle, weight), sets proportions and closes the fists.
- `wear.py`: clothes. Each one is the body's surface moved outwards, cut at the hems, with creases drawn by `mark`.
- `sculpt.py`: heads, hair and shoes. `forge.py`: the shared tools, bone weights and hiding what clothes cover.
- `export.py`: writes `games/last-bus/models/`. `python3 export.py p0` rebuilds Jo, with no name it rebuilds everyone (about 4 minutes).

To set up: `pip install numpy scipy scikit-image libigl pyfqmr`, clone github.com/makehumancommunity/makehuman, and set `MAKEHUMAN` to its `makehuman/data` folder. That data (mesh, shapes, skeleton) is CC0, so the finished models are free to use.

`m7` Pins, `m8` Stilts and `m9` the Ringmaster were made the same way. Fighters are 15,000 to 17,000 triangles and enemies 10,000 to 13,000. `forge.Q` in `export.py` scales everyone: lower it if phones struggle.

## How a punch feels

- **Reach:** `reach` on each move, plus a step towards the enemy you are facing (`T.stepIn`, stopping `T.gap` away).
- **Weight of a blow:** `PACE` in `rules.js` sets three numbers per move: extra build-up, how long the finished pose is held, and how long both fighters freeze when it lands. Raise them for heavier, lower them for snappier. Everything else (poses, trails, sounds, damage) follows these.
- **Four beats (moves without a recording):** `WIND` in `fighters.js` holds the build-up poses; `phased` turns each attack into load, snap (3 frames), hold, recover. Fighters facing left are mirrored, so a pose only has to look right facing right.
- **Idles:** one short loop each, with nothing big in it. `IDLE` in `fighters.js` sets how long it takes (`beat`), how far they rock and dip, and how much the shoulders and hands drift. Feet stay planted (`plant`).
- **Moves from recordings:** `mocap.js` holds real movement from the Carnegie Mellon library (mocap.cs.cmu.edu), fitted to our bodies frame by frame: all of Jo's, Kiko's and Vee's main moves except Kiko's Axe Kick. Moose's are four fitted poses each, in `KEYED` in `fighters.js`; his jab, chop and hammer fist were reshaped by hand, and the Axe Kick was posed from published measurements. `python3 tools/mocap/convert.py p2 KI3` rebuilds one move; `tools/mocap/moves.py` says which stretch of which clip it uses. Timing still comes from `MOVES` and `PACE`, so the recordings stretch to fit.
- **Where hits land:** `TOUCH` in `rules.js` is how far away the enemy stands when each fist or foot reaches them, one number per blow. A fighter steps in before every blow and arrives as it lands. The real reach is always at least `T.spare` more than that, so the last blow's knock-back can't push them out of range. Measure again after changing a move, then run `node tools/test_last_bus_reach.mjs`, which plays every combo from five distances and four tapping speeds.
- **Jo's uppercut** follows the recording up to the hit, then carries on straight up with a hop (`rise` in `tools/mocap/moves.py`). The hop is only for show; the rules keep Jo on the ground.
- **Squash and stretch:** in `update` in `fighters.js`, on a spring: coil, stretch into the blow, squeezed when hit, stretched in flight, flattened on landing. `tx` is front to back, `ty` is height.
- **Aiming:** `AIM` lists the punches whose arm is pointed at the target automatically, however far the body turns. `contact` in `rules.js` decides how far away the enemy is when a blow lands.
- **Hit stop:** `s` on each move freezes both fighters. Nobody can hurt you while your own blow freezes you.
- **Stuns:** bosses are never stunned by a hit, only for a second when the Conductor charges into the edge of the screen. `poise`, `guard` and `firm` in `MOBS` decide how much a big enemy shrugs off, how long before he can be stunned again, and how much of each second hits may freeze him.
- **Warnings:** `WARN` in `aura.js` lists the attacks that get a shape on the ground. Its size and timing are read from that attack's hit box in `rules.js`, so change them there. Red is a blow, purple a grab. `LOOKS` holds each big enemy's particles. The exclamation mark lasts for the whole wind-up. To give more or less time to dodge, change the first number of that attack in `PACE`.
- **Difficulty:** `MODES` in `rules.js` (damage dealt, enemy health, damage taken). `node tools/balance_last_bus.mjs 12 good 1 0 hard` plays it. Aim: casual bots always clear Easy and mostly clear Medium; Hard beats them, but `good` bots clear it on the first try about 9 times in 10.
- **Breaking off attacks:** jump and roll cut a build-up short; jump, roll and special come out as soon as the last blow has landed (`out` in `plan`, `rules.js`). Any other press waits for its turn and rings its button in yellow.
- **Touch:** in `index.html`, a touch within `REACH` pixels of a button presses the closest one, and sliding onto another button presses that.
- **Health bars:** `gauge` in `index.html`. Lost health stays white for 0.4 s after the last hit, then drains.
- **Flash, burst and shake:** `hit` in `fighters.js` (white flash) and `hit` in `fx.js` (burst, shake, zoom). Teammates' blows shake your screen at 40%.
- **Heavy blows** also darken the street behind the fighters while they are frozen (`burst` in `fx.js`), at most twice a second, and never for people who ask their device for reduced motion.
- **Voice chat:** `kit/voice.js`. The three buttons under the full-screen button are your mic (also the V key), other players' voices, and the game's own sound (`SOUND` in `index.html`). A player's card gets a green ring while they talk.
- **Walking up and down:** `T.depthRun`. It is above 1 because the camera flattens depth.

## Adding to it

- **New area:** add `{ x, waves }` to a stage in `STAGES`, at least 11 m after the last one, and build the scenery there. `rig` adds a hazard, `z` narrows the ground, `roof` opens the ends, `from` cuts to a new place.
- **New stage:** add it to `STAGES`, its titles to `AREAS` and boss lines to `LINES` in `index.html`, its scenery beside `funfair.js`, and choose it in `setStage`.
- **New enemy:** add it to `MOB` and `MOBS`, a function in `tools/models/cast.py` with its name in `WHO` in `export.py`, `'m7'` in `KINDS` in `people.js`, its size in `SCALE` in `fighters.js`, attacks in `MOVES`, and when to use them in `think`.
- Raise `version` in `index.html` after changing `sync` or the rules.

Fonts: Dela Gothic One and Barlow Condensed, both under the SIL Open Font License.
