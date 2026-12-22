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
            b = await party.browser(p); host = await party.page(b, G, "Rishad"); nivi = await party.page(b, G, "Nivi")
            for pg, n in ((host, 3), (nivi, 8)): await pg.click(f"#pets button:nth-child({n})")
            check("lobby shows the chosen chef", await nivi.inner_text("#pet figcaption") == "Shiba")
            await nivi.wait_for_function("() => document.querySelectorAll('#pets img').length === 12", timeout=30000)
            box = await nivi.evaluate("() => { const o = document.querySelector('[data-lobby]'), j = document.querySelector('[data-join]').getBoundingClientRect(); return o.scrollHeight <= innerHeight && j.bottom < innerHeight && j.right < innerWidth }")
            check("lobby fits on a phone without scrolling", box)
            await host.click("[data-host]"); await host.wait_for_function("() => window.game?.role === 'host'", timeout=30000)
            await nivi.fill("#pk-code", await host.evaluate("() => game.code")); await nivi.click("[data-join]"); await nivi.wait_for_function("() => window.game?.role === 'client'", timeout=40000); await asyncio.sleep(.6)
            looks = "() => [...game.players.values()].sort((a, b) => a.slot - b.slot).map(p => p.look)"
            check("both screens show the same chefs", await host.evaluate(looks) == [2, 7] and await nivi.evaluate(looks) == [2, 7], str(await nivi.evaluate(looks)))
            await host.evaluate("() => { window.shared = []; window.copied = []; Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { shared.push(d) } }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { copied.push(t) } } }) }")
            check("invite buttons are large while waiting", await host.inner_text(".inv [data-copy]") == "Copy code" and await host.inner_text(".inv [data-share]") == "Share code" and await nivi.is_visible(".inv [data-share]"))
            await host.click(".inv [data-copy]"); await host.click(".inv [data-share]")
            check("copies the code and shares a link", await host.evaluate("() => copied[0] === game.code && shared[0].text.includes(game.code) && new URL(shared[0].url).searchParams.get('code') === game.code"))
            phone = await (await b.new_context(viewport={"width": 390, "height": 664}, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1")).new_page(); await phone.route("**/*", party._route)
            await phone.add_init_script("delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen;"); await phone.goto("http://127.0.0.1:8080/games/short-order/" + party.QUERY); await phone.click(".pk-rotate button")
            check("iPhone gets the Home Screen steps", "Add to Home Screen" in await phone.inner_text(".hs-in")); await phone.click(".hs-x"); await phone.context.close()
            check("other browsers don't", await host.locator(".hs-open").count() == 0)
            solo = await party.page(b, G, "Solo"); await solo.route("**/peerjs*", lambda r: r.abort()); await solo.click("[data-solo]"); await solo.wait_for_selector("#teach")
            check("practice starts without a room or a connection", await solo.evaluate("() => game.solo && game.state.practice === 1 && !window.Peer") and not await solo.is_visible(".inv") and "Walk" in await solo.inner_text("#teach b"))
            await solo.keyboard.down("ArrowRight"); await solo.wait_for_function("() => document.querySelector('#teach b').textContent.includes('customer')", timeout=20000); await solo.keyboard.up("ArrowRight"); check("walking to the spot brings the first customer", True)
            for _ in range(150):
                if await solo.locator("#learned").count(): break
                l = await solo.evaluate("async () => { const m = await import('/games/short-order/practice.js'), l = m.lesson(game.state, game.me); if (l?.id === undefined || game.me.work) return null; const t = rules.targetPos(l.id, game.state), p = game.me; p.x = t.x; p.z = t.z + (l.id >= 100 ? 1.1 : t.z > 4 ? -.95 : .95); p.ry = Math.atan2(t.x - p.x, t.z - p.z); return l }")
                await asyncio.sleep(.35)
                if l: await solo.keyboard.press("e" if l["b"] == "work" else "Space")
                await asyncio.sleep(.25)
            check("the lesson can be finished", await solo.locator("#learned").count() == 1 and await solo.evaluate("() => game.state.served === 1 && game.state.hearts === 3"))
            await solo.click("[data-more]"); await solo.click("[data-leave]"); await solo.wait_for_selector("[data-host]"); check("leaving practice goes back to the start", True); await solo.context.close()
            guest = await party.page(b, G, "Late"); await guest.goto(await host.evaluate("() => shared[0].url")); check("shared link fills in the code", await guest.input_value("#pk-code") == await host.evaluate("() => game.code")); await guest.context.close()
            await host.click(".pk-banner button"); await asyncio.sleep(.5)
            await asyncio.sleep(2); near = "() => { const t = [...document.querySelectorAll('.nm')].find(e => e.offsetWidth && e.textContent === '%s'); if (!t) return null; const r = t.getBoundingClientRect(); return [r.x + r.width / 2, r.y] }"
            spots = [(await pg.evaluate(near % n)) for pg, n in ((host, "Rishad"), (nivi, "Nivi"))]
            check("the camera keeps each player's own chef in view", all(p and 20 < p[0] < 824 and 40 < p[1] < 380 for p in spots), str(spots))
            check("invite buttons shrink to icons during play", await host.is_visible(".inv [data-copy]") and not await host.is_visible(".inv [data-copy] span"))
            check("day 1 opens on the guest", await nivi.evaluate("() => game.state.phase === 1 && game.state.day === 1 && !document.querySelector('#grab').hidden"))
            quiet = "() => { const s = game.state; s.arrive = s.arrive.map(() => 1e9) }"
            await host.evaluate("() => { const s = game.state; s.toCome = 1; s.arrive = [0] }")
            # stands in front of a station or table; the host moves the player, the guest's screen follows
            async def stand(kind, name="Nivi", dz=0.95):
                await host.evaluate("""([kind, name, dz]) => { const R = rules, s = game.state, p = [...game.players.values()].find(p => p.name === name), b = kind >= 100 ? s.tables.find(t => t.id === kind - 100) : s.stations.find(b => b.kind === kind);
                  const at = { x: b.x + .5, z: b.z + .5 }, up = at.z > 7.9 ? -dz : dz; p.x = at.x; p.z = at.z + up; p.ry = up > 0 ? Math.PI : 0; }""", [kind, name, dz])
                await follow(name)
            async def follow(name="Nivi"):
                xy = await host.evaluate("(n) => { const p = [...game.players.values()].find(p => p.name === n); return [p.x, p.z, p.ry] }", name)
                await nivi.evaluate("([x, z, ry]) => { Object.assign(game.me, { x, z, ry }) }", xy); await asyncio.sleep(.35)
            async def place(x, z, ry):
                await host.evaluate("([x, z, ry]) => { Object.assign([...game.players.values()][1], { x, z, ry }) }", [x, z, ry]); await follow()
            async def label(i="grab"): return (await nivi.inner_text(f"#{i} span")).strip()
            async def says(want, i="grab"):               # allows a slow screen two seconds to catch up
                for _ in range(20):
                    if await label(i) == want: return True
                    await asyncio.sleep(.1)
                return False
            async def soon(js):
                try: await nivi.wait_for_function(js, timeout=2000); return True
                except Exception: return False
            async def tap(i="grab"): await nivi.click(f"#{i}"); await asyncio.sleep(.4)
            item = "() => game.me.item"
            await host.wait_for_function("() => game.state.tables.some(t => t.st === 2)", timeout=30000); t = await host.evaluate("() => game.state.tables.find(t => t.st === 2).id")
            check("customer sits down by itself", True, f"table {t}")
            await stand(100 + t); check("button says Take order", await label() == "Take order", await label()); await tap()
            check("order taken", await nivi.evaluate("(t) => game.state.tables[t].st === 3 && game.state.wants.length === 1", t))
            await stand(1); await tap(); check("took bread", await nivi.evaluate(item) == 1)
            await stand(3); await tap(); check("bread is on the board", await nivi.evaluate("() => game.state.stations.some(b => b.kind === 3 && b.item === 1)")); check("process button says Chop", await label("work") == "Chop")
            await tap("work"); check("chopping shows progress", await soon("() => game.me.work > 0 && game.state.stations.some(b => b.prog > 0)")); await nivi.screenshot(path="/tmp/chop.png")
            await host.wait_for_function("() => game.state.stations.some(b => b.kind === 3 && b.item === 2)", timeout=8000)
            await asyncio.sleep(.2); await tap(); await stand(2); check("can add cheese in the hand", await label() == "Add cheese", await label()); await tap()
            await stand(5); check("can plate from the rack", await label() == "Plate it", await label()); await tap(); check("sandwich is ready", await nivi.evaluate(item) == 262)
            m0 = await host.evaluate("() => game.state.money"); await stand(100 + t); check("button says Serve", await label() == "Serve"); await tap(); check("served, customer eats", await nivi.evaluate("(t) => game.state.tables[t].st === 4 && game.state.served === 1", t)); await nivi.screenshot(path="/tmp/eat.png")
            await host.evaluate("() => { const s = game.state; s.toCome = 5; s.arrive = [1e9, 1e9, 1e9, 1e9, 1e9] }")
            await host.wait_for_function("(t) => game.state.tables[t].st === 5", arg=t, timeout=20000); check("paid, dirty plate left", await host.evaluate("() => game.state.money") > m0, await host.evaluate("() => game.state.money"))
            check("button says Clear", await says("Clear"), await label()); await tap(); check("table is free again", await nivi.evaluate("(t) => game.state.tables[t].st === 0", t) and await nivi.evaluate(item) == 512)
            plates = "() => game.state.stations.find(b => b.kind === 5).n"; n0 = await nivi.evaluate(plates)
            await stand(4); await tap(); check("process button says Wash", await label("work") == "Wash", await label("work")); await tap("work")
            await host.wait_for_function("(n) => game.state.stations.find(b => b.kind === 5).n === n + 1", arg=n0, timeout=9000); check("plate is clean again", True)
            # tomato sandwich and toastie, on day 4
            await host.evaluate("() => { rules.startRun(game.state, game.players, 4); for (const p of game.players.values()) p.ready = true }"); await asyncio.sleep(.5); await host.evaluate(quiet)
            check("new stations appear", await nivi.evaluate("() => [7, 8].every(k => game.state.stations.some(b => b.kind === k))"))
            await stand(7); check("button says Take tomato", await label() == "Take tomato", await label()); await tap(); await stand(3); await tap(); await tap("work"); await asyncio.sleep(.5); await nivi.screenshot(path="/tmp/tomato.png")
            await host.wait_for_function("() => game.state.stations[3].item === 16", timeout=8000)
            await host.evaluate("() => { [...game.players.values()][1].item = 262 }"); await asyncio.sleep(.2); await stand(3); check("tomato goes onto a plated sandwich", await label() == "Plate it", await label()); await tap(); check("tomato sandwich is ready", await nivi.evaluate("() => rules.recipeOf(game.me.item) === 1"), await nivi.evaluate(item))
            serve = "() => { const s = game.state; s.tables[0].st = 3; s.parties = [{ members: [], table: 0, st: 'seated', bill: 0, eat: 0, dishes: [], pat: 50, max: 50 }]; s.wants = [{ id: 9, t: 0, r: 2, done: false }] }"
            await host.evaluate(serve); await stand(100); check("wrong dish can't be served", await nivi.evaluate("() => rules.grabPlan(game.me, 100, game.state)") is None)
            await host.evaluate("() => { game.state.wants[0].r = 1 }"); await asyncio.sleep(.2); check("right dish can", await says("Serve"), await label()); await tap(); check("tomato sandwich served", await nivi.evaluate("() => game.state.wants[0].done"))
            await host.evaluate("() => { game.state.parties = []; game.state.wants = []; [...game.players.values()][1].item = 6 }"); await stand(8); check("button says Toast it", await label() == "Toast it", await label()); await tap()
            check("nothing to take while it toasts", await nivi.evaluate("() => game.state.stations[5].item === 6 && rules.grabPlan(game.me, 5, game.state) === null")); await host.wait_for_function("() => game.state.stations[5].item === 32", timeout=12000); await asyncio.sleep(.3)
            await tap(); check("toastie taken out", await nivi.evaluate(item) == 32); await stand(5); await tap(); check("toastie is ready to serve", await nivi.evaluate("() => rules.recipeOf(game.me.item) === 2"))
            await host.evaluate("() => { Object.assign(game.state.stations[5], { item: 32, prog: .95 }); [...game.players.values()][1].item = 0 }"); await asyncio.sleep(1.2); check("left too long, it burns", await nivi.evaluate("() => game.state.stations[5].item") == 64); await stand(8); await tap(); await stand(100); check("burnt can't be served", await nivi.evaluate("() => rules.recipeOf(game.me.item)") == -1)
            await stand(6); check("burnt goes in the bin", await label() == "Throw away", await label()); await tap(); check("hands are empty", await nivi.evaluate(item) == 0)
            # walking away stops the work
            await stand(3); await host.evaluate("() => { Object.assign(game.state.stations[3], { item: 1, prog: 0 }) }"); await asyncio.sleep(.2); await tap("work"); await nivi.keyboard.down("s"); await asyncio.sleep(.6); await nivi.keyboard.up("s"); await asyncio.sleep(.3)
            check("walking away stops chopping", await host.evaluate("() => [...game.players.values()][1].work === 0 && game.state.stations[3].item === 1"))
            # each kind of patience running out costs a heart
            for kind, prep in (("queue", "s.tables.forEach(t => { t.st = 5; t.dirty = 1 })"), ("order", "s.tables.forEach(t => { t.st = 0; t.dirty = 0 })"), ("food", "")):
                h0 = await host.evaluate("() => game.state.hearts")
                await host.evaluate("() => { const s = game.state; " + prep + "; s.toCome = 2; s.arrive = [0, 1e9] }")
                want = {"queue": "queue", "order": "seated", "food": "seated"}[kind]
                await host.wait_for_function("(w) => game.state.parties.some(p => p.st === w)", arg=want, timeout=20000)
                if kind == "food": await host.evaluate("() => { const s = game.state, t = s.tables.find(t => t.st === 2); rules.grab({ x: t.x + .5, z: t.z + 1.5, item: 0 }, 100 + t.id, s, () => {}) }")
                await host.evaluate("(w) => { game.state.parties.find(p => p.st === w).pat = .3 }", want); await asyncio.sleep(1.2)
                check(f"patience: {kind}", await nivi.evaluate("() => game.state.hearts") == h0 - 1 or await nivi.evaluate("() => game.state.phase") == 3)
            check("no hearts left ends the run", await nivi.evaluate("() => game.state.phase === 3") and "Closed on day" in await nivi.inner_text(".pk-banner")); await nivi.screenshot(path="/tmp/over.png")
            await host.click(".pk-banner button"); await asyncio.sleep(.5); check("play again resets", await nivi.evaluate("() => game.state.phase === 1 && game.state.hearts === 3 && game.state.money === 0"))
            # between days: money, moving things, the shop
            await host.evaluate("() => { const s = game.state; s.toCome = 0; s.parties = []; s.guests = []; s.money = 200 }"); await nivi.wait_for_function("() => game.state.phase === 4 && game.state.day === 2", timeout=9000)
            check("getting ready for day 2", await nivi.is_visible("#go") and await nivi.evaluate("() => game.state.offers.length === 4 && game.state.stations.some(b => b.kind === 7)")); G2 = "([x, z]) => game.state.stations.find(b => b.x === x && b.z === z)?.kind ?? -1"
            await place(3.5, 1.45, 3.1416); check("button says Pick up", await label() == "Pick up", await label()); await tap(); check("board is in the hands", await nivi.evaluate("() => game.me.carry") == 4 and await nivi.evaluate(G2, [3, 0]) == -1); await nivi.screenshot(path="/tmp/carry.png")
            await place(9.5, 3.4, 0); await tap(); check("can't place it on a table", await nivi.evaluate("() => game.me.carry") == 4)
            await place(3.5, 6.5, -1.5708); check("button says Place", await label() == "Place", await label()); await tap(); check("board moved on both screens", await nivi.evaluate(G2, [2, 6]) == 3 and await host.evaluate(G2, [2, 6]) == 3)
            await nivi.keyboard.down("a"); await asyncio.sleep(.7); await nivi.keyboard.up("a"); await asyncio.sleep(.3); check("it is solid in its new place", await nivi.evaluate("() => game.me.x") > 3.2, await nivi.evaluate("() => game.me.x"))
            await place(1.5, 1.45, 3.1416); await tap(); await place(0.5, 1.45, 3.1416); check("button says Swap", await label() == "Swap", await label()); await tap(); check("swapped", await nivi.evaluate(G2, [0, 0]) == 2 and await nivi.evaluate("() => game.me.carry") == 2)
            await nivi.click("#go"); await asyncio.sleep(.5); check("not ready while carrying", not await nivi.evaluate("() => game.me.ready") and "Put down" in await nivi.inner_text(".pk-toast")); await place(1.5, 1.45, 3.1416); await tap()
            await place(9.5, 5.5, 3.1416); await tap(); check("can carry a table", await nivi.evaluate("() => game.me.carry") == 31 and await nivi.evaluate("() => game.state.tables.length") == 2); await place(9.5, 3.4, 0); await tap(); check("table placed", await nivi.evaluate("() => game.state.tables.length === 3 && game.state.tables.some(t => t.x === 9 && t.z === 4)"))
            await host.evaluate("() => { const o = game.state.offers; Object.assign(o[0], { id: 17, price: 50, sold: false }); Object.assign(o[1], { id: 19, price: 25, sold: false }); Object.assign(o[2], { id: 1, price: 30, sold: false }) }"); await asyncio.sleep(.2)
            await nivi.click("#openShop"); await asyncio.sleep(1.2); await nivi.screenshot(path="/tmp/shop.png"); await nivi.click("#goods > div:nth-child(2) .buy"); await asyncio.sleep(.4); check("bought plates", await host.evaluate("() => game.state.plateN === 1 && game.state.money === 175"))
            await nivi.click("#goods > div:nth-child(3) .keep"); await asyncio.sleep(.4); await nivi.click("#again"); await asyncio.sleep(.5); check("new blueprints, but the kept one stays", await nivi.evaluate("() => { const s = game.state; return s.money === 165 && s.reroll === 20 && s.offers.length === 5 && s.offers[0].id === 1 && s.offers[0].kept }"))
            await host.evaluate("() => { Object.assign(game.state.offers[1], { id: 17, price: 50, sold: false }) }"); await asyncio.sleep(.3); await nivi.click("#goods > div:nth-child(2) .buy"); await asyncio.sleep(.4); check("bought a grabber, shop closed", await nivi.evaluate("() => game.me.carry") == 18 and not await nivi.is_visible("#shop"))
            await place(5.5, 6.5, 3.1416); check("button says Turn", await label("work") == "Turn", await label("work")); await tap("work"); d = await nivi.evaluate("() => game.me.dir"); check("grabber turned", d == 3, d); await tap(); check("grabber placed with its direction", await nivi.evaluate("() => game.state.stations.find(b => b.kind === 17).dir") == 3)
            await nivi.click("#openShop"); await asyncio.sleep(.2); await host.evaluate("() => { [...game.players.values()][1].carry = 1 }"); await asyncio.sleep(.3); m = await nivi.evaluate("() => game.state.money"); await nivi.click("#sell"); await asyncio.sleep(.3); check("sold a counter", await nivi.evaluate("() => game.state.money") == m + 7 and await nivi.evaluate("() => game.me.carry") == 0); await nivi.click("#shop .x")
            # a layout nobody can walk through is refused
            await host.evaluate("() => { const s = game.state; window.saved = s.stations.slice(); for (const z of [1, 2, 6, 7]) if (!s.stations.some(b => b.x === 6 && b.z === z)) s.stations.push({ id: 60 + z, kind: 0, x: 6, z, dir: 2, item: 0, n: 0, prog: 0 }); s.rev++ }"); await nivi.click("#go"); await asyncio.sleep(.5); check("blocked layout is refused", not await nivi.evaluate("() => game.me.ready") and "Nobody can reach" in await nivi.inner_text(".pk-toast"), await nivi.inner_text(".pk-toast")); await host.evaluate("() => { game.state.stations = saved; game.state.rev++ }"); await asyncio.sleep(.2)
            # someone leaves while carrying: it isn't lost
            sam = await party.join(b, G, host, "Sam"); await host.evaluate("() => { const s = game.state, p = [...game.players.values()][2], i = s.stations.findIndex(b => b.kind === 4); s.stations.splice(i, 1); p.carry = 5; s.rev++ }"); await sam.context.close()
            for _ in range(60):
                if await host.evaluate("() => game.players.size") == 2: break
                await asyncio.sleep(.5)
            check("what a leaver carried is put back", await host.evaluate("() => game.state.stations.some(b => b.kind === 4)"))
            await nivi.click("#go"); await asyncio.sleep(.5); check("one ready starts a countdown", await host.evaluate("() => game.state.left > 0 && game.state.phase === 4")); await host.click("#go"); await asyncio.sleep(.5); check("everyone ready opens day 2", await nivi.evaluate("() => game.state.phase === 1 && game.state.day === 2 && game.state.stations.find(b => b.x === 2 && b.z === 6).kind === 3"))
            # cards after every third day
            sam = await party.join(b, G, host, "Sam"); await host.evaluate("() => { const s = game.state; s.day = 3; s.toCome = 0; s.parties = []; s.guests = [] }"); await nivi.wait_for_function("() => game.state.phase === 2", timeout=9000); choices = await nivi.evaluate("() => game.state.choices.map(o => o.id)"); await asyncio.sleep(.2)
            await nivi.click("#cards button:nth-child(2)"); await sam.click("#cards button:nth-child(2)"); await asyncio.sleep(.4); await nivi.screenshot(path="/tmp/vote.png"); await host.click("#cards button:nth-child(1)")
            await nivi.wait_for_function("() => game.state.phase === 4 && game.state.day === 4", timeout=6000); c = await nivi.evaluate("() => game.state.cards.map(c => c.id)"); check("most votes wins the card", c == [choices[1]], (choices, c))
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
            await ph.evaluate("() => { Object.assign(game.me, { x: .5, z: 1.6 }); game.state.arrive = game.state.arrive.map(() => 1e9) }"); c = await ctx.new_cdp_session(ph); fs = await ph.evaluate("() => !!document.fullscreenElement"); check("full screen after pressing Host", fs)
            box = await ph.locator("#grab").bounding_box(); bx, by = box["x"] + 40, box["y"] + 40; J = {"x": 150, "y": 250, "id": 1}
            await c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [J]}); await c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{**J, "y": 215}]}); await asyncio.sleep(.25)
            await c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{**J, "y": 215}, {"x": bx, "y": by, "id": 2}]}); await asyncio.sleep(.2); r = await ph.evaluate("() => [game.me.item, game.input.z]"); await ph.screenshot(path="/tmp/touch.png")
            check("joystick and button at the same time", r[0] == 1 and r[1] < -.4, r); await c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            await b.close()
    finally:
        if srv: srv.terminate()
    check("no page errors", not party.errors, party.errors); print("ALL GOOD" if not failed else f"{len(failed)} FAILED: {failed}"); sys.exit(bool(failed))
asyncio.run(main())
