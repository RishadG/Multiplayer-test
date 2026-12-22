"""Plays Skybreak Squad in several headless browsers: python3 tools/test_skybreak.py"""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import party
from playwright.async_api import async_playwright
G, failed, n = "skybreak", [], [0]
def check(name, ok, info=""):
    n[0] += 1; print("PASS" if ok else "FAIL", name, info, flush=True)
    if not ok: failed.append(name)
P = "(n) => { const p = [...game.players.values()].find(p => p.name === n); return p && { x: p.x, z: p.z, hp: p.hp, down: p.down, look: p.look, aim: p.aim, warp: p.warp, wep: p.wep, g: p.g } }"
async def until(pg, js, ms=6000, arg=None):
    try: await pg.wait_for_function(js, arg=arg, timeout=ms); return True
    except Exception: return False
async def pick(pg, h): await pg.click(f"#heroes button:nth-child({h + 1})")
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as pw:
            b = await party.browser(pw)
            for f in ("manifest.json", "icon-180.png", "icon-512.png"):
                g = await b.new_page(); r = await g.goto(f"http://127.0.0.1:8080/games/{G}/{f}"); check(f"{f} is there", r.status == 200); await g.close()
            h = await party.page(b, G, "Rishad"); await pick(h, 0); await h.click("[data-host]"); await until(h, "() => window.game?.role === 'host'", 30000)
            a = await party.page(b, G, "Priya"); await pick(a, 1); await a.fill("#pk-code", await h.evaluate("() => game.code")); await a.click("[data-join]"); await until(a, "() => window.game?.role === 'client'", 40000)
            c = await party.join(b, G, h, "Sam"); await asyncio.sleep(1); pages = [h, a, c]
            check("everyone sees three players", [await x.evaluate("() => game.players.size") for x in pages] == [3, 3, 3])
            check("the guest's chosen hero reaches everyone", [(await x.evaluate(P, "Priya"))["look"] for x in pages] == [1, 1, 1])
            xs = await h.evaluate("() => [...game.players.values()].map(p => +p.x.toFixed(1))"); check("nobody starts on top of a friend", len(set(xs)) == 3, xs)
            check("copy and share buttons show", await a.is_visible("text=Copy code") and await a.is_visible("text=Share code"))
            # only the host can start
            check("guests get no start button", not await a.is_visible(".pk-banner button")); await h.click(".pk-banner button")
            check("the stage starts for all", all([await until(x, "() => game.state.phase === 1") for x in pages])); await asyncio.sleep(3)
            await h.evaluate("() => { window.calm = setInterval(() => { const s = game.state; if (!window.war) { s.foes = s.foes.filter(f => f.keep); s.eb.length = 0; } }, 15) }"); await asyncio.sleep(.4)
            # moving, jumping, aiming
            p0 = await a.evaluate(P, "Priya"); await a.keyboard.down("d"); await asyncio.sleep(.7); await a.keyboard.up("d"); await asyncio.sleep(.5)
            p1, ph, pc = await a.evaluate(P, "Priya"), await h.evaluate(P, "Priya"), await c.evaluate(P, "Priya")
            check("a guest runs and both others agree", p1["x"] - p0["x"] > 1.2 and abs(p1["x"] - ph["x"]) < .1 and abs(p1["x"] - pc["x"]) < .1, (p0["x"], p1["x"], ph["x"], pc["x"]))
            await h.evaluate("() => { window.peak = 0; setInterval(() => { const p = [...game.players.values()].find(p => p.name === 'Priya'); if (p) window.peak = Math.max(window.peak, p.z) }, 10) }")
            await a.keyboard.down(" "); await asyncio.sleep(.6); await a.keyboard.up(" "); await asyncio.sleep(.6); t = await h.evaluate("() => window.peak"); check("the host sees the jump", t > 2, t)
            await a.keyboard.down("w"); await asyncio.sleep(.4); q = (await h.evaluate(P, "Priya"))["aim"]; await a.keyboard.up("w"); await asyncio.sleep(.3); check("the host sees the guest aim up", q != (await h.evaluate(P, "Priya"))["aim"], q)
            # a guest's shots count
            await h.evaluate("() => { const p = [...game.players.values()].find(p => p.name === 'Priya'), s = game.state; import('./rules.js').then(R => { const L = R.stageOf(s); const f = R.spawn(s, R.DUMMY, p.x + 5, 0, {}, game.players); f.keep = 1; window.dummy = f; window.k0 = p.kills || 0 }) }"); await asyncio.sleep(.6)
            await a.keyboard.down("d"); await asyncio.sleep(.06); await a.keyboard.up("d"); await a.keyboard.down("j"); ok = await until(h, "() => window.dummy.dead", 6000); await a.keyboard.up("j"); check("a guest shoots a target and the host counts it", ok)
            # damage and reviving
            await h.evaluate("() => { for (const p of game.players.values()) { p.inv = 0; p.hp = 5 } }"); await a.evaluate("() => { game.act('hurt', 1) }"); await asyncio.sleep(.5); hp = [(await x.evaluate(P, "Priya"))["hp"] for x in pages]; check("a hit costs one health everywhere", hp == [4, 4, 4], hp)
            await h.evaluate("() => { const L = [...game.players.values()]; import('./rules.js').then(R => { const s = game.state, L0 = R.stageOf(s); for (const p of L) R.place(p, p.name === 'Priya' ? 9 : 4, L0) }) }"); await asyncio.sleep(.6)
            check("the host can move a guest's hero", abs((await a.evaluate(P, "Priya"))["x"] - 9) < .2, (await a.evaluate(P, "Priya"))["x"])
            for _ in range(6): await h.evaluate("() => { for (const p of game.players.values()) p.inv = 0 }"); await a.evaluate("() => game.act('hurt', 1)"); await asyncio.sleep(.35)
            check("no health left means down, not out", all([(await x.evaluate(P, "Priya"))["down"] for x in pages]))
            x0 = (await a.evaluate(P, "Priya"))["x"]; await a.keyboard.down("d"); await asyncio.sleep(.4); await a.keyboard.up("d"); check("a fallen hero cannot run", abs((await a.evaluate(P, "Priya"))["x"] - x0) < .1)
            await c.keyboard.down("d"); await until(c, "() => game.me.x > 8.3", 4000); await c.keyboard.up("d");  check("a friend standing close revives them", await until(a, "() => !game.me.down", 5000), await a.evaluate(P, "Priya"))
            # falling into a pit
            await h.evaluate("() => { for (const p of game.players.values()) { p.inv = 0; p.hp = 5 } }"); await a.evaluate("() => { game.me.x = 0; game.me.z = 1 }"); pit = await a.evaluate("() => import('./rules.js').then(R => { const L = R.stageOf(game.state); for (let x = 1; x < L.w; x += .25) if (R.groundAt(L, x) < -8 && R.groundAt(L, x + .8) < -8) return x + .4 })")
            await a.evaluate("x => { game.me.x = x; game.me.z = -.2 }", pit); ok = await until(h, "() => [...game.players.values()].find(p => p.name === 'Priya').hp === 4", 6000); await asyncio.sleep(.5); q = await a.evaluate(P, "Priya")
            check("falling costs a heart and brings them back to solid ground", ok and q["hp"] == 4 and q["z"] > -.3, q)
            # burst
            await h.evaluate("() => { for (const p of game.players.values()) p.g = 1; game.state.foes.length = 0 }"); await asyncio.sleep(.3); await a.keyboard.press("k"); check("a guest's burst uses the gauge", await until(h, "() => [...game.players.values()].find(p => p.name === 'Priya').g < .5", 3000)); await asyncio.sleep(2.5)
            # everyone falls: back to the checkpoint together
            await h.evaluate("() => { for (const p of game.players.values()) { p.down = true; p.hp = 0 } }"); check("all down: the team tries again", all([await until(x, "() => game.state.phase === 5", 3000) for x in pages]))
            check("everyone is back on their feet", all([await until(x, "() => game.state.phase === 1 && !game.me.down && game.me.hp === 5", 9000) for x in pages])); 
            # joining late, and a full room
            d = await party.join(b, G, h, "Lee"); await asyncio.sleep(1); check("a fourth player can join halfway", await d.evaluate("() => game.players.size === 4 && game.state.phase === 1 && game.me.hp === 5"))
            late = await party.join(b, G, h, "Five", wait=False); check("a fifth is told the room is full", await until(late, "() => document.querySelector('.pk-status').textContent.includes('already has')", 20000)); await late.context.close()
            await d.keyboard.down("d"); await asyncio.sleep(.5); await d.keyboard.up("d"); await asyncio.sleep(.5); e, f = await d.evaluate(P, "Lee"), await h.evaluate(P, "Lee"); check("the late player moves for everyone", abs(e["x"] - f["x"]) < .1 and e["x"] > 1, (e["x"], f["x"]))
            await d.context.close(); check("leaving frees the place", await until(h, "() => game.players.size === 3", 20000)); check("the others see them go", await until(c, "() => game.players.size === 3", 8000))
            # every boss: its room, the fight, the next stage
            for st in range(3):
                await h.evaluate("() => { window.war = 1; clearInterval(window.g); window.g = setInterval(() => { for (const p of game.players.values()) p.inv = 2 }, 30); import('./rules.js').then(R => { const s = game.state, L = R.stageOf(s); let i = 0; for (const p of game.players.values()) R.place(p, i++ ? L.arena.x0 - 6 : L.arena.x0 + 3, L) }) }")
                check(f"stage {st + 1}: boss fight starts for all", all([await until(x, "() => game.state.phase === 3 && game.state.bossHp > 0", 12000) for x in pages]))
                r = await a.evaluate("() => import('./rules.js').then(R => { const A = R.stageOf(game.state).arena; return [game.me.x, A.x0, A.x1] })"); check("friends left behind are brought into the room", r[1] - .1 <= r[0] <= r[2] + .1, r)
                await asyncio.sleep(5 if st == 2 else 3); await a.keyboard.down("d"); await a.keyboard.down("j"); await asyncio.sleep(1.5); await a.keyboard.up("d"); await a.keyboard.up("j")
                err = len(party.errors); same = [await x.evaluate("() => +game.state.bossHp.toFixed(1)") for x in (h, a)]; check("both see the same boss health", abs(same[0] - same[1]) < .12, same)
                await h.evaluate("() => import('./rules.js').then(R => { const s = game.state, f = s.foes.find(f => R.FOES[f.t].boss); f.h = .1; window.bs = setInterval(() => { const f = game.state.foes.find(f => R.FOES[f.t].boss); if (!f) return clearInterval(window.bs); const p = game.me; p.x = Math.max(R.stageOf(s).arena.x0 + 1, f.x - 3); p.g = 1; game.act('burst'); f.h = Math.min(f.h, .1) }, 300) })")
                want = f"() => game.state.stage === {st + 1} && game.state.phase === 1" if st < 2 else "() => game.state.phase === 6"
                check(f"stage {st + 1} cleared for all" if st < 2 else "the mission is won for all", all([await until(x, want, 25000) for x in pages]))
            check("guests see the ending", "Legion has fallen" in await a.inner_text(".pk-banner")); await asyncio.sleep(.5)
            await h.evaluate("() => { clearInterval(window.g); window.war = 0 }"); await h.click(".pk-banner button"); check("play again starts from stage one", all([await until(x, "() => game.state.phase === 1 && game.state.stage === 0 && game.me.hp === 5", 6000) for x in pages]))
            await h.context.close(); check("guests are told when the host leaves", await until(a, "() => /host/i.test(document.querySelector('.pk-over:not([hidden])')?.textContent || document.body.innerText)", 20000))
            # practice, start to finish
            g = await party.page(b, G, "Solo"); await g.click("text=Practice"); check("practice opens", await until(g, "() => game.state.practice === 1", 8000)); await asyncio.sleep(.5)
            check("nothing can hurt you there", await g.evaluate("async () => { for (let i = 0; i < 8; i++) { game.act('hurt', 1); await new Promise(r => setTimeout(r, 60)) } return game.me.hp > 0 && !game.me.down }"))
            check("no page errors", not party.errors, party.errors); await b.close()
    finally:
        if srv: srv.terminate()
    print(f"\n{n[0] - len(failed)}/{n[0]} passed", failed or ""); sys.exit(bool(failed))
asyncio.run(main())
