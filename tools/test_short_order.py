"""Plays Short Order with real button presses in several browsers: python3 tools/test_short_order.py"""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import party
from playwright.async_api import async_playwright
G, failed = "short-order", []
def check(name, ok, info=""):
    print("PASS" if ok else "FAIL", name, info)
    if not ok: failed.append(name)
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as p:
            b = await party.browser(p); host = await party.host(b, G, "Rishad"); nivi = await party.join(b, G, host, "Nivi"); await asyncio.sleep(.6)
            await host.click(".pk-banner button"); await asyncio.sleep(.5)
            check("day 1 opens on the guest", await nivi.evaluate("() => game.state.phase === 1 && game.state.day === 1 && !document.querySelector('#grab').hidden"))
            await host.evaluate("() => { game.state.toCome = 1; game.state.spawnT = 0 }")
            # stands in front of a station or table; the host moves the player, the guest's screen follows
            async def stand(kind, name="Nivi", dz=0.95):
                await host.evaluate("""([kind, name, dz]) => { const R = rules, s = game.state, p = [...game.players.values()].find(p => p.name === name); window.at = kind >= 100 ? R.TABLES[kind - 100] : s.stations.filter(b => b.kind === kind).map(b => R.STATIONS[b.id])[0];
                  const up = at.z > 7.9 ? -dz : dz; p.x = at.x; p.z = at.z + up; p.ry = up > 0 ? Math.PI : 0; }""", [kind, name, dz])
                xy = await host.evaluate("(n) => { const p = [...game.players.values()].find(p => p.name === n); return [p.x, p.z, p.ry] }", name)
                await nivi.evaluate("([x, z, ry]) => { Object.assign(game.me, { x, z, ry }) }", xy); await asyncio.sleep(.35)
            async def label(i="grab"): return (await nivi.inner_text(f"#{i} span")).strip()
            async def tap(i="grab"): await nivi.click(f"#{i}"); await asyncio.sleep(.4)
            item = "() => game.me.item"
            await host.wait_for_function("() => game.state.tables.some(t => t.st === 2)", timeout=30000); t = await host.evaluate("() => game.state.tables.find(t => t.st === 2).id")
            check("customer sits down by itself", True, f"table {t}")
            await stand(100 + t); check("button says Take order", await label() == "Take order", await label()); await tap()
            check("order taken", await nivi.evaluate("(t) => game.state.tables[t].st === 3 && game.state.wants.length === 1", t))
            await stand(1); await tap(); check("took bread", await nivi.evaluate(item) == 1)
            await stand(3); await tap(); check("bread is on the board", await nivi.evaluate("() => game.state.stations.some(b => b.kind === 3 && b.item === 1)")); check("process button says Chop", await label("work") == "Chop")
            await tap("work"); check("chopping shows progress", await nivi.evaluate("() => game.me.work > 0 && game.state.stations.some(b => b.prog > 0)")); await nivi.screenshot(path="/tmp/chop.png")
            await host.wait_for_function("() => game.state.stations.some(b => b.kind === 3 && b.item === 2)", timeout=8000)
            await asyncio.sleep(.2); await tap(); await stand(2); check("can add cheese in the hand", await label() == "Add cheese", await label()); await tap()
            await stand(5); check("can plate from the rack", await label() == "Plate it", await label()); await tap(); check("sandwich is ready", await nivi.evaluate(item) == 262)
            m0 = await host.evaluate("() => game.state.money"); await stand(100 + t); check("button says Serve", await label() == "Serve"); await tap(); check("served, customer eats", await nivi.evaluate("(t) => game.state.tables[t].st === 4 && game.state.served === 1", t)); await nivi.screenshot(path="/tmp/eat.png")
            await host.evaluate("() => { game.state.toCome = 5; game.state.spawnT = 999 }")
            await host.wait_for_function("(t) => game.state.tables[t].st === 5", arg=t, timeout=20000); check("paid, dirty plate left", await host.evaluate("() => game.state.money") > m0, await host.evaluate("() => game.state.money"))
            check("button says Clear", await label() == "Clear", await label()); await tap(); check("table is free again", await nivi.evaluate("(t) => game.state.tables[t].st === 0", t) and await nivi.evaluate(item) == 512)
            plates = "() => game.state.stations.find(b => b.kind === 5).n"; n0 = await nivi.evaluate(plates)
            await stand(4); await tap(); check("process button says Wash", await label("work") == "Wash", await label("work")); await tap("work")
            await host.wait_for_function("(n) => game.state.stations.find(b => b.kind === 5).n === n + 1", arg=n0, timeout=9000); check("plate is clean again", True)
            # walking away stops the work
            await stand(3); await host.evaluate("() => { game.state.stations[3].item = 1 }"); await asyncio.sleep(.2); await tap("work"); await nivi.keyboard.down("s"); await asyncio.sleep(.6); await nivi.keyboard.up("s"); await asyncio.sleep(.3)
            check("walking away stops chopping", await host.evaluate("() => [...game.players.values()][1].work === 0 && game.state.stations[3].item === 1"))
            # each kind of patience running out costs a heart
            for kind, prep in (("queue", "s.tables.forEach(t => { t.st = 5; t.dirty = 1 })"), ("order", "s.tables.forEach(t => { t.st = 0; t.dirty = 0 })"), ("food", "")):
                h0 = await host.evaluate("() => game.state.hearts")
                await host.evaluate("() => { const s = game.state; " + prep + "; s.toCome = 3; s.spawnT = 0; s.gap = 999 }")
                want = {"queue": "queue", "order": "seated", "food": "seated"}[kind]
                await host.wait_for_function("(w) => game.state.parties.some(p => p.st === w)", arg=want, timeout=20000)
                if kind == "food": await host.evaluate("() => { const s = game.state, t = s.tables.find(t => t.st === 2), T = rules.TABLES[t.id]; rules.grab({ x: T.x, z: T.z + 1, item: 0 }, 100 + t.id, s, () => {}) }")
                await host.evaluate("(w) => { game.state.parties.find(p => p.st === w).pat = .3 }", want); await asyncio.sleep(1.2)
                check(f"patience: {kind}", await nivi.evaluate("() => game.state.hearts") == h0 - 1 or await nivi.evaluate("() => game.state.phase") == 3)
            check("no hearts left ends the run", await nivi.evaluate("() => game.state.phase === 3") and "Closed on day" in await nivi.inner_text(".pk-banner")); await nivi.screenshot(path="/tmp/over.png")
            await host.click(".pk-banner button"); await asyncio.sleep(.5); check("play again resets", await nivi.evaluate("() => game.state.phase === 1 && game.state.hearts === 3 && game.state.money === 0"))
            # upgrades: everyone votes, most votes wins
            sam = await party.join(b, G, host, "Sam"); await host.evaluate("() => { game.state.toCome = 0; game.state.parties = []; game.state.guests = [] }")
            await nivi.wait_for_function("() => game.state.phase === 2", timeout=9000); offers = await nivi.evaluate("() => game.state.offers.map(o => o.id)"); await asyncio.sleep(.2)
            await nivi.click("#cards button:nth-child(3)"); await sam.click("#cards button:nth-child(3)"); await asyncio.sleep(.4); await nivi.screenshot(path="/tmp/vote.png"); await host.click("#cards button:nth-child(1)")
            await nivi.wait_for_function("() => game.state.phase === 1 && game.state.day === 2", timeout=6000); u = await nivi.evaluate("() => game.state.ups.filter(u => u.n).map(u => u.id)"); check("most votes wins", u == [offers[2]], (offers, u))
            await party.join(b, G, host, "P4"); full = await party.join(b, G, host, "P5", wait=False)
            try: await full.wait_for_function("() => document.querySelector('.pk-status').textContent.includes('already has 4')", timeout=20000); ok = True
            except Exception: ok = False
            check("fifth player is turned away", ok); await asyncio.sleep(1); await host.screenshot(path="/tmp/four.png")
            await full.context.close()
            # touch: joystick with one finger, buttons with another, and the upright-phone screen
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2); ph = await ctx.new_page(); await ph.route("**/*", party._route); ph.on("pageerror", lambda e: party.errors.append(str(e)))
            await ph.goto(f"http://127.0.0.1:8080/games/{G}/" + party.QUERY); check("upright phone is asked to turn", await ph.is_visible(".pk-rotate")); await ph.set_viewport_size({"width": 844, "height": 390}); await asyncio.sleep(.4); check("sideways phone shows the lobby", not await ph.is_visible(".pk-rotate") and await ph.is_visible("[data-host]"))
            await ph.screenshot(path="/tmp/lobby.png")
            await ph.click("[data-host]"); await ph.wait_for_function("() => window.game?.role === 'host'", timeout=30000); await ph.click(".pk-banner button"); await asyncio.sleep(.5)
            await ph.evaluate("() => { Object.assign(game.me, { x: .5, z: 1.6 }); game.state.spawnT = 99 }"); c = await ctx.new_cdp_session(ph); fs = await ph.evaluate("() => !!document.fullscreenElement"); check("full screen after pressing Host", fs)
            box = await ph.locator("#grab").bounding_box(); bx, by = box["x"] + 40, box["y"] + 40; J = {"x": 150, "y": 250, "id": 1}
            await c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [J]}); await c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{**J, "y": 215}]}); await asyncio.sleep(.25)
            await c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{**J, "y": 215}, {"x": bx, "y": by, "id": 2}]}); await asyncio.sleep(.2); r = await ph.evaluate("() => [game.me.item, game.input.z]"); await ph.screenshot(path="/tmp/touch.png")
            check("joystick and button at the same time", r[0] == 1 and r[1] < -.4, r); await c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            await b.close()
    finally:
        if srv: srv.terminate()
    check("no page errors", not party.errors, party.errors); print("ALL GOOD" if not failed else f"{len(failed)} FAILED: {failed}"); sys.exit(bool(failed))
asyncio.run(main())
