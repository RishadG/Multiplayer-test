"""Plays Last Bus Home in four browsers in one room: python3 tools/test_last_bus.py [folder for screenshots]"""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import party
from playwright.async_api import async_playwright
G, OUT, failed = "last-bus", (sys.argv[1] if len(sys.argv) > 1 else "/tmp"), []
def check(name, ok, info=""):
    print("PASS" if ok else "FAIL", name, info)
    if not ok: failed.append(name)
ONE = "(o) => { const s = game.state; s.mobs = []; s.spawn = []; s.fight = true; s.wave = 0; const p = [...game.players.values()].find(p => p.name === o.who); p.x = s.cam; p.z = 2.5; p.face = 1; p.act = 0; p.inv = 0; p.sp = 100; p.hp = p.max; p.wpn = 0; const m = rules.spawn(s, o.kind || 0, 'R', 0, 1); m.x = p.x + (o.dx || .8); m.z = 2.5; m.enter = false; m.cd = 99; m.hp = m.max = o.hp || 500; m.tgt = p.id; m.tgtT = 99; m.think = 99; m.ox = o.dx || .8; m.oz = 0; window.foe = m; }"
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as p:
            b = await party.browser(p); pages = []
            for i, n in enumerate(("Rishad", "Nivi", "Third", "Fourth")):
                g = await party.page(b, G, n, size=(844, 390) if i < 3 else (1280, 720)); await g.wait_for_selector("#who button", timeout=30000); await g.click(f"#who button:nth-child({i + 1})"); pages.append(g)
                if i == 0:
                    check("lobby fits on a phone", await g.evaluate("() => { const o = document.querySelector('[data-lobby]'); return o.scrollHeight <= innerHeight && document.querySelector('[data-solo]').getBoundingClientRect().bottom < innerHeight }"))
                    await g.click("#dif button:nth-child(1)"); await g.click("[data-host]"); await g.wait_for_function("() => window.game?.role === 'host'", timeout=30000)
                else: await g.fill("#pk-code", await pages[0].evaluate("() => game.code")); await g.click("[data-join]"); await g.wait_for_function("() => window.game?.role === 'client'", timeout=60000)
            host, nivi, third, wide = pages; await asyncio.sleep(1)
            for g in (third, wide): await g.evaluate("() => { for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of ['drawElements', 'drawArrays']) { const o = C.prototype[k]; C.prototype[k] = function (...a) { if (window.DRAW) o.apply(this, a) } } }")      # four games drawing at once is too slow without a graphics card, and late frames miss combos
            check("everyone sees the same four fighters", all([await g.evaluate("() => [...game.players.values()].sort((a, b) => a.slot - b.slot).map(p => p.look).join()") == "0,1,2,3" for g in pages]))
            check("invite buttons at the top left", await host.is_visible(".inv [data-copy] span"))
            await host.click(".pk-banner button"); await nivi.wait_for_function("() => game.state.phase === 1", timeout=8000); check("host starts for everyone", True); check("everyone is on the difficulty the host picked", all([await g.evaluate("() => game.state.diff") == 0 for g in pages]) and "Easy" in await nivi.inner_text("#tix"), await nivi.inner_text("#tix"))
            async def soon(g, js, t=5000):
                try: await g.wait_for_function(js, timeout=t); return True
                except Exception: return False
            # a guest's own punches, daze, grab and throw, all through the network
            await host.evaluate(ONE, {"who": "Nivi"}); await asyncio.sleep(.6)
            for _ in range(10):
                await nivi.keyboard.press("j")
                if await soon(host, "() => foe.act === rules.A.DAZED && (foe.at = -4)", 400): break
            check("three punches daze an enemy", await host.evaluate("() => foe.act === rules.A.DAZED"), await host.evaluate("() => rules.ACT[foe.act]"))
            await host.evaluate("() => { foe.at = -4 }"); await nivi.keyboard.down("d"); got = await soon(nivi, "() => rules.ACT[game.me.act] === 'HOLD'"); await host.evaluate("() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); if (p.held) p.at = -30 }"); await nivi.keyboard.up("d"); check("walking into them grabs", got)      # a hold ends after 2.4 s, and the pictures below can take longer than that
            check("buttons say Knee and Throw", await soon(nivi, "() => document.querySelector('#bA span').textContent === 'Knee' && document.querySelector('#bH span').textContent === 'Throw'")); await nivi.screenshot(path=OUT + "/hold.png")
            await nivi.keyboard.press("k"); check("heavy throws them", await soon(host, "() => foe.act === rules.A.FLY || foe.act === rules.A.DOWN")); await nivi.screenshot(path=OUT + "/throw.png")
            # levels: fixed abilities per fighter, and the finishing move decides the XP
            await host.evaluate(ONE, {"who": "Rishad", "hp": 1}); x0 = await host.evaluate("() => game.me.xp"); await host.keyboard.press("j"); await soon(host, "() => foe.hp <= 0"); light = await host.evaluate("() => game.me.xp") - x0
            await asyncio.sleep(.8); await host.evaluate(ONE, {"who": "Rishad", "hp": 1}); x0 = await host.evaluate("() => game.me.xp"); await host.keyboard.press("k"); await soon(host, "() => foe.hp <= 0"); heavy = await host.evaluate("() => game.me.xp") - x0
            check("a heavy finish pays more XP", heavy > light > 0, f"{light} and {heavy}"); check("teammates share XP", await nivi.evaluate("() => game.me.xp") > 0)
            await host.evaluate("() => { game.me.xp = rules.T.xp[1] - 1 }"); await asyncio.sleep(.8); hp0 = await host.evaluate("() => game.me.max"); await host.evaluate(ONE, {"who": "Rishad", "hp": 1}); await host.keyboard.press("j")
            check("levelling up raises stats and teaches the next move", await soon(host, "() => game.me.lvl === 2 && rules.has(game.me, 'finish')") and await host.evaluate("() => game.me.max") > hp0 and "Straight Finish" in await host.inner_text("#learn")); await asyncio.sleep(.3); await host.screenshot(path=OUT + "/level.png")
            # every special and every weapon hits
            for g, n in zip(pages, ("Rishad", "Nivi", "Third", "Fourth")):
                await host.evaluate(ONE, {"who": n}); await asyncio.sleep(.5); await g.keyboard.press("l"); check(f"special hits: {n}", await soon(host, "() => foe.hp < 500", 3000))
            for g, n, i in zip(pages, ("Rishad", "Nivi", "Third", "Fourth"), range(4)):
                await host.evaluate(ONE, {"who": n}); await host.evaluate("([n, i]) => { const p = [...game.players.values()].find(p => p.name === n); p.step = i; p.stepT = 60 }", [n, i]); await asyncio.sleep(.6); await g.keyboard.press("k")
                check(f"heavy combo hits, with its name on screen: {n}", await soon(host, "() => foe.hp < 500", 3000) and await soon(g, "(i) => document.querySelector('#mv').textContent === rules.MOVES[rules.FIGHTERS[i].heavy[i]].name".replace("(i) =>", "() =>").replace("[i]", f"[{i}]"), 3000), await g.inner_text("#mv"))
            await host.evaluate("() => { game.state.mobs = [] ; for (const p of game.players.values()) { p.act = 0; p.x = game.state.cam; p.z = 2 } }"); await asyncio.sleep(.5); x0 = await host.evaluate("() => [...game.players.values()].find(p => p.name === 'Nivi').x"); await nivi.keyboard.down("d"); await nivi.keyboard.press("Space"); await nivi.keyboard.press("Space"); rolled = await soon(host, "() => [...game.players.values()].find(p => p.name === 'Nivi').rollX === 1", 3000); await nivi.keyboard.up("d"); await asyncio.sleep(1)
            check("a guest's double tap on Jump rolls", rolled and await host.evaluate("() => [...game.players.values()].find(p => p.name === 'Nivi').x") > x0 + 1.5); check("and both screens agree where they ended up", await soon(nivi, "() => Math.abs(game.me.x - game.me.hx) < .4"))
            await host.evaluate(ONE, {"who": "Third"}); await host.evaluate("() => { const p = [...game.players.values()].find(p => p.name === 'Third'); p.wpn = 4; p.uses = 6 }"); await asyncio.sleep(.5); await third.keyboard.press("j"); check("weapon hits", await soon(host, "() => foe.hp < 490", 3000)); await asyncio.sleep(1.2); await third.keyboard.press("k"); check("weapon can be thrown", await soon(third, "() => game.me.wpn === 0"))
            # each enemy's attack lands on someone who stands still
            for kind, act, dx in ((0, "E_JAB", .8), (0, "E_BAT", 1), (1, "E_SLIDE", 3), (2, "E_THROW", 4), (3, "E_WHIP", 2), (4, "E_CROUCH", 2.5), (5, "E_REACH", 1), (5, "E_CHARGE", 3), (6, "B_SWEEP", 1.4), (6, "B_CROUCH", 3)):
                await host.evaluate("() => { for (const p of game.players.values()) if (p.name !== 'Nivi') { p.x = game.state.cam - 5.5; p.z = .3; p.inv = 9 } }"); await host.evaluate(ONE, {"who": "Nivi", "kind": kind, "dx": dx}); await host.evaluate("(a) => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); foe.face = -1; foe.act = rules.A[a]; foe.at = 0; foe.hitSet = new Map(); foe.did = false; foe.tgt = p.id; foe.tgtT = 9 }", act)
                hurt = await soon(host, "() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); return p.hp < p.max }", 5000); check(f"enemy attack lands: {rulesname(kind)} {act}", hurt)
                await host.evaluate("() => { game.state.mobs = []; game.state.shots = [] }"); await asyncio.sleep(1.3)
            # falling, getting back up, losing and carrying on
            t0 = await host.evaluate("() => { const p = game.me; game.state.fight = false; game.state.area = 0; p.act = rules.A.KO; p.hp = 0; p.out = .3; return game.state.tickets }"); check("a spare life brings you back", await soon(host, "() => game.me.act === 0 && game.me.hp > 0") and await host.evaluate("() => game.state.tickets") == t0 - 1)
            await host.evaluate("() => { game.state.tickets = 0; for (const p of game.players.values()) { p.act = rules.A.KO; p.hp = 0; p.out = 1 } }"); check("everyone down ends the run", await soon(nivi, "() => game.state.phase === 3 && document.querySelector('.pk-banner h2').textContent === 'Missed the bus'")); await host.screenshot(path=OUT + "/over.png")
            await host.click(".pk-banner button"); check("carry on with levels kept", await soon(host, "() => game.state.phase === 1 && game.me.lvl === 2 && game.me.hp > 0"))
            # the boss
            await host.evaluate("() => { const s = game.state; s.mobs = []; s.spawn = []; s.area = 7; s.fight = false; s.cam = 102.5; for (const p of game.players.values()) { p.x = 104; p.inv = 60 } }"); check("the Conductor steps off the bus", await soon(wide, "() => game.state.mobs.some(m => m.kind === 6) && document.querySelector('#foe.boss span')?.textContent === 'The Conductor'", 9000)); await asyncio.sleep(2.2); await wide.screenshot(path=OUT + "/boss.png")
            info = await wide.evaluate("() => new Promise(r => requestAnimationFrame(() => r(performance.now())))")
            await host.evaluate("() => { const m = game.state.mobs.find(m => m.kind === 6); m.hp = m.max * .6; m.inv = 0; m.act = 0 }"); check("he whistles for help", await soon(host, "() => game.state.mobs.length >= 3", 9000))
            for _ in range(8):       # one real heavy hit finishes him
                if await host.evaluate("() => { const s = game.state, m = s.mobs.find(m => m.kind === 6 && m.hp > 0); if (!m) return true; m.inv = 0; m.y = 0; m.hp = 1; m.act = 0; m.stop = 1; m.cd = 9; const p = game.me; p.x = m.x - 1; p.z = m.z; p.face = 1; p.act = 0; p.y = 0; p.runT = 0; return false }"): break
                await host.keyboard.press("k"); await asyncio.sleep(.8)
            won = await soon(nivi, "() => game.state.phase === 2 && !document.querySelector('#res').hidden", 40000); check("beating him clears the stage, with results", won); await nivi.screenshot(path=OUT + "/results.png")
            # stage 2: levels carry over, and every new thing in it
            lv = await nivi.evaluate("() => game.me.lvl"); await host.click("#res button"); check("on to stage 2 with levels kept", await soon(nivi, f"() => game.state.phase === 1 && game.state.stage === 1 && game.state.area === 0 && game.me.lvl === {lv} && document.querySelector('#res').hidden"))
            await host.evaluate("() => { game.state.spawn = [] }"); await asyncio.sleep(1); await host.screenshot(path=OUT + "/roof.png")
            SAFE = "() => { const s = game.state; s.mobs = []; s.spawn = []; s.shots = []; s.rigs = []; s.rigT = 99; s.wave = 0; for (const p of game.players.values()) { p.act = 0; p.at = 0; p.y = 0; p.inv = 0; p.hp = p.max; p.x = s.cam - 5; p.z = 4.3; p.held = null; p.wpn = 0 } }"
            await host.evaluate(SAFE); await host.evaluate(ONE, {"who": "Rishad", "hp": 5}); await host.evaluate("() => { const p = game.me; p.x = game.state.cam + 4.9; foe.x = p.x + .9; foe.hp = 500; foe.max = 500 }"); n0 = await host.evaluate("() => game.me.kos"); await asyncio.sleep(.4); await host.keyboard.press("k"); check("a heavy hit knocks people off the roof", await soon(host, f"() => game.me.kos > {n0} && !game.state.mobs.some(m => m.id === foe.id)", 6000))
            await host.evaluate(SAFE); await host.evaluate("() => { const s = game.state, p = [...game.players.values()].find(p => p.name === 'Nivi'); p.x = s.cam; p.z = 2.5; s.rigs.push({ id: 201, kind: 1, x: s.cam + 6, z: 2.6, vx: -13, t: .8, hit: new Set() }) }"); check("the low bridge reaches a guest's screen", await soon(nivi, "() => game.state.rigs.length === 1")); check("and knocks down whoever is standing", await soon(host, "() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); return p.hp < p.max }"))
            await host.evaluate(SAFE); await asyncio.sleep(1.2); await host.evaluate("() => { const s = game.state, p = [...game.players.values()].find(p => p.name === 'Nivi'); p.act = 0; p.y = 0; p.hp = p.max; p.x = s.cam; p.z = 2.5; p.inv = .9; s.rigs.push({ id: 202, kind: 1, x: s.cam + 3, z: 2.6, vx: -13, t: 0, hit: new Set() }) }"); await asyncio.sleep(1.3); check("being mid-roll gets you under it", await host.evaluate("() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); return p.hp === p.max }"))
            await host.evaluate(SAFE); await host.evaluate("() => { const s = game.state; if (s.area === 0) { s.mobs = []; s.spawn = []; s.wave = 9; s.fight = true } }"); check("clearing the roof cuts to the funfair, for everyone", all([await soon(g, "() => game.state.area === 1 && Math.abs(game.state.cam - 27) < 6 && Math.abs(game.me.x - game.state.cam) < 6.5", 9000) for g in (host, nivi)])); await asyncio.sleep(1.5); check("and the screen comes back", await nivi.evaluate("() => document.querySelector('#cut').hidden")); await nivi.screenshot(path=OUT + "/fair.png")
            await host.evaluate("() => { const s = game.state; s.cutT = 0; s.area = 5; s.cam = 93; s.fight = true; s.wave = 0; s.spawn = [] }")
            for kind, act, dx in ((7, "E_JUGGLE", 3), (8, "E_LEGS", 1.5), (9, "R_WHIP", 3.4), (9, "R_CANE", 1), (9, "R_VANISH", 3), (9, "R_DROP", 3)):
                await host.evaluate("() => { for (const p of game.players.values()) if (p.name !== 'Nivi') { p.x = game.state.cam - 5.5; p.z = .3; p.inv = 9 } }"); await host.evaluate(ONE, {"who": "Nivi", "kind": kind, "dx": dx}); await host.evaluate("(a) => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); foe.face = -1; foe.act = rules.A[a]; foe.at = 0; foe.inv = 0; foe.hitSet = new Map(); foe.did = false; foe.tgt = p.id; foe.tgtT = 9 }", act)
                hurt = await soon(host, "() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); return p.hp < p.max }", 6000); check(f"enemy attack lands: {rulesname(kind)} {act}", hurt); await host.evaluate("() => { game.state.mobs = []; game.state.shots = [] }"); await asyncio.sleep(1.3)
            for kind, name in ((2, "dodgem"), (3, "ghost train")):
                await host.evaluate(SAFE); await host.evaluate("(k) => { const s = game.state, p = [...game.players.values()].find(p => p.name === 'Nivi'); p.x = s.cam; p.z = .9; const m = rules.spawn(s, 0, 'R', 0, 1); Object.assign(m, { x: s.cam + 1.5, z: .9, enter: false, cd: 99, think: 99, stop: 9 }); window.foe = m; s.rigs.push({ id: 203, kind: k, x: s.cam - 5, z: .9, vx: 9, t: .2, hit: new Set() }) }", kind); check(f"the {name} hits players and enemies", await soon(host, "() => { const p = [...game.players.values()].find(p => p.name === 'Nivi'); return p.hp < p.max && foe.hp < foe.max }")); await asyncio.sleep(1)
            await host.evaluate(SAFE); await host.evaluate("() => { const s = game.state, p = game.me; p.x = s.cam; p.z = 2.5; p.face = 1; s.props.push({ id: 250, kind: 5, x: s.cam + 1, z: 2.5, loot: 0, hp: 1 }); const m = rules.spawn(s, 0, 'R', 0, 1); Object.assign(m, { x: s.cam + 2.6, z: 2.6, enter: false, cd: 99, think: 99, stop: 9, hp: 500, max: 500 }); window.foe = m }"); await asyncio.sleep(.4); await host.keyboard.press("j"); check("fireworks go off and hit enemies nearby", await soon(host, "() => foe.hp < 480"))
            await host.evaluate(SAFE); await host.evaluate("() => { const s = game.state; s.fight = false; s.area = 6; s.cam = 109; for (const p of game.players.values()) { p.x = 108; p.inv = 60 } }"); check("the Ringmaster takes the stage", await soon(nivi, "() => game.state.mobs.some(m => m.kind === 9) && document.querySelector('#foe.boss span')?.textContent === 'The Ringmaster'", 9000)); await asyncio.sleep(3)
            for _ in range(8):
                if await host.evaluate("() => { const s = game.state, m = s.mobs.find(m => m.kind === 9 && m.hp > 0); if (!m) return true; m.inv = 0; m.y = 0; m.hp = 1; m.act = 0; m.stop = 1; m.cd = 9; const p = game.me; p.x = m.x - 1; p.z = m.z; p.face = 1; p.act = 0; p.y = 0; p.runT = 0; return false }"): break
                await host.keyboard.press("k"); await asyncio.sleep(.8)
            check("beating him clears stage 2", await soon(nivi, "() => game.state.phase === 2 && game.state.stage === 1 && document.querySelector('#res h2')?.textContent.includes('stole the show')", 40000)); await nivi.screenshot(path=OUT + "/results2.png")
            await host.click("#res button"); check("play again starts from the beginning", await soon(nivi, "() => game.state.phase === 1 && game.state.stage === 0 && game.state.area === 0 && game.me.lvl === 1 && document.querySelector('#res').hidden"))
            got = await host.evaluate("""() => { const q = document.getElementById('bA').getBoundingClientRect(), t = document.elementFromPoint(q.right + 8, q.top + q.height / 2) || document.body, seen = [], act = game.act, at = { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', button: 0, clientX: q.right + 8, clientY: q.top + q.height / 2 };
              game.act = (k, d) => { if (k === 'press') seen.push(d.b); return act(k, d); }; t.dispatchEvent(new PointerEvent('pointerdown', at)); const lit = document.getElementById('bA').classList.contains('down'); t.dispatchEvent(new PointerEvent('pointerup', at)); game.act = act; return [seen.join(), lit, document.querySelector('.pk-stick').hidden]; }"""); check("a touch just outside Punch still punches, and lights it", got == ["a", True, True], str(got))
            await host.evaluate("() => { const p = game.me; p.hp = p.max; p.back = 0 }"); await asyncio.sleep(1.5); await host.evaluate("() => { game.me.hp = game.me.max * .5 }");
            check("health just lost shows white", await soon(host, "() => { const f = c => +document.querySelector('.pc.me .hp ' + c).style.transform.slice(7, -1); return f('.l') - f('.v') > .1 }")); check("and then drains away", await soon(host, "() => { const f = c => +document.querySelector('.pc.me .hp ' + c).style.transform.slice(7, -1); return f('.l') - f('.v') < .01 }"))
            await host.click(".pc.me"); check("tapping your bar lists your moves", await host.locator("#book li").count() == 13); await host.screenshot(path=OUT + "/moves.png"); await host.click("#book button")
            await wide.context.close(); check("a player leaving doesn't stop the game", await soon(host, "() => game.players.size === 3", 25000))
            # phone buttons
            box = await host.evaluate("() => ['bA', 'bH', 'bJ', 'bS'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width / 2] })"); check("buttons don't overlap", all(((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2) ** .5 > a[2] + c[2] - 4 for i, a in enumerate(box) for c in box[i + 1:]), str([[round(v) for v in a] for a in box]))
            # the special meter, and the tutorial on its own
            await host.evaluate("() => { game.me.sp = rules.cost(game.me) * 2 + 5 }"); check("the special button shows two saved", await soon(host, "() => document.querySelector('#bS b').textContent === '2' && !document.querySelector('#bS b').hidden"))
            for g in (host, nivi, third): await g.context.close()
            g = await party.page(b, G, "Learner", size=(844, 390)); await g.wait_for_selector("#tut", timeout=30000); await g.click("#tut"); check("the tutorial starts at lesson one", await soon(g, "() => game.state.coach?.lesson.id === 'move' && document.querySelector('#les h3').textContent.startsWith('Walk')", 20000))
            await g.keyboard.down("s"); await soon(g, "() => game.me.z > 2.2"); await g.keyboard.up("s"); await g.keyboard.down("d"); check("walking to the ring counts", await soon(g, "() => game.state.coach.met('walk')", 15000)); await g.keyboard.up("d"); await g.click("#les button"); await soon(g, "() => game.state.coach.lesson.id === 'punch'")
            for _ in range(12):
                await g.keyboard.press("j")
                if await soon(g, "() => game.state.coach.met('daze')", 350): break
            check("three real punches finish the punch lesson", await soon(g, "() => game.state.coach.lesson.id === 'grab'", 8000)); await g.screenshot(path=OUT + "/tutorial.png")
            await g.evaluate("() => { for (let i = 0; i < 40; i++) rules.STAGES[0].hurt = 50 }"); await g.evaluate("() => { while (game.state.coach.lesson.id !== 'fight') game.state.coach.skip() }"); hit = await soon(g, "() => game.me.hp < game.me.max * .6", 25000); await asyncio.sleep(2.5); check("huge hits still can't knock you out there", hit and await g.evaluate("() => game.state.phase === 1 && game.me.hp >= game.me.max * .19 && game.me.act !== rules.A.KO"))
            await g.click("#les button"); check("and it ends with a way into stage 1", await soon(g, "() => document.querySelector('#res h2')?.textContent === \"You're ready\" && !document.querySelector('#res').hidden", 9000)); await g.click("#res button"); check("which starts a normal run", await soon(g, "() => game.state.phase === 1 && !game.state.coach && game.state.props.length > 10 && document.querySelector('#les').hidden"))
            check("no page errors", not party.errors, str(party.errors[:3])); await b.close()
    finally:
        if srv: srv.terminate()
    print("ALL PASSED" if not failed else f"{len(failed)} FAILED: {failed}"); sys.exit(bool(failed))
def rulesname(k): return ("Skiver", "Skid", "Pitch", "Lash", "Hopper", "Bouncer", "Conductor", "Pins", "Stilts", "Ringmaster")[k]
asyncio.run(main())
