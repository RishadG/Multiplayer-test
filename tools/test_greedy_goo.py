"""Plays Greedy Goo in several headless browsers: python3 tools/test_greedy_goo.py"""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import party
from playwright.async_api import async_playwright
G, failed, n = "greedy-goo", [], [0]
def check(name, ok, info=""):
    n[0] += 1; print("PASS" if ok else "FAIL", name, info, flush=True)
    if not ok: failed.append(name)
P = "(n) => { const p = [...game.players.values()].find(p => p.name === n); return p && { x: p.x, z: p.z, m: rules.sizeOf(p), v: rules.worthOf(p), out: p.out, score: p.score, won: p.won, look: p.look, stuck: !!p.stuck, buried: p.buried, place: p.place, rumbles: p.rumbles } }"
async def until(pg, js, ms=6000, arg=None):
    try: await pg.wait_for_function(js, arg=arg, timeout=ms); return True
    except Exception: return False
# Presses W A S D along the dotted trail and leaps when it stops moving, like a person would.
PILOT = """() => { const keys = new Set(), set = (k, on) => { if (on === keys.has(k)) return; on ? keys.add(k) : keys.delete(k); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); }; let lx = 0, lz = 0, still = 0;
  window.pilot = setInterval(() => { const p = game.me, w = goo.way, P = w?.path; if (!p || p.out || !P || P.length < 2 || window.parked) { for (const k of 'wasd') set(k, false); return; } let i = 0, b = 1e9; P.forEach(([x, z], k) => { const d = Math.hypot(x - p.x, z - p.z); if (d < b - .01) { b = d; i = k; } }); const t = P[Math.min(P.length - 1, i + 1)], dx = t[0] - p.x, dz = t[1] - p.z, l = Math.hypot(dx, dz); if (l < .5 && i >= P.length - 2) { for (const k of 'wasd') set(k, false); return; } set('d', dx / l > .38); set('a', dx / l < -.38); set('w', dz / l > .38); set('s', dz / l < -.38);
    still = Math.hypot(p.x - lx, p.z - lz) < .1 ? still + 1 : 0; lx = p.x; lz = p.z; if (still > 5) { still = 0; dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); } }, 50); }"""
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as pw:
            b = await party.browser(pw)
            for f in ("manifest.json", "icon-180.png", "icon-512.png"):
                g = await b.new_page(); r = await g.goto(f"http://127.0.0.1:8080/games/{G}/{f}"); check(f"{f} is there", r.status == 200); await g.close()
            # practice, start to finish, with ordinary key presses
            g = await party.page(b, G, "Solo"); await g.click("text=Practice"); await until(g, "() => goo.coach", 8000); await g.evaluate(PILOT); steps = []; last = None
            for _ in range(900):
                r = await g.evaluate("() => { const e = document.querySelector('#lesson b'); return [e?.textContent, goo.coach.over, rules.sizeOf(game.me)] }")
                if r[0] != last: steps.append(r[0]); last = r[0]
                if r[1]: break
                if r[0] == "Leap!": await g.evaluate("() => { window.parked = false }"); await g.keyboard.press(" "); await asyncio.sleep(.5)
                if r[0] == "Too big!": await g.keyboard.press("j")
                await asyncio.sleep(.1)
            check("practice can be finished", r[1], steps); check("practice says you're ready", await until(g, "() => document.querySelector('#result h2')?.textContent.includes('ready')", 3000)); await g.context.close()
            # three players in one room
            h = await party.page(b, G, "Rishad"); await h.click("#pick button:nth-child(1)"); await h.click("[data-host]"); await until(h, "() => window.game?.role === 'host'", 30000)
            a = await party.page(b, G, "Priya"); await a.click("#pick button:nth-child(4)"); await a.fill("#pk-code", await h.evaluate("() => game.code")); await a.click("[data-join]"); await until(a, "() => window.game?.role === 'client'", 40000)
            c = await party.join(b, G, h, "Sam"); await asyncio.sleep(1); pages = [h, a, c]
            check("everyone sees three slimes", [await x.evaluate("() => game.players.size") for x in pages] == [3, 3, 3]); check("the chosen slime reaches everyone", [(await x.evaluate(P, "Priya"))["look"] for x in pages] == [3, 3, 3])
            check("copy and share buttons show", await a.is_visible("text=Copy code") and await a.is_visible("text=Share code")); check("guests get no start button", not await a.is_visible(".pk-banner button"))
            x0 = (await a.evaluate(P, "Priya"))["x"]; far = 0
            for k in "dasw": await a.keyboard.down(k); await asyncio.sleep(.4); await a.keyboard.up(k); far = max(far, abs((await a.evaluate(P, "Priya"))["x"] - x0))
            check("you can crawl around while waiting", far > .3, far)
            await h.click(".pk-banner button"); check("the map shows first, for everyone", all([await until(x, "() => game.state.phase === 1") for x in pages])); await asyncio.sleep(.6)
            SUM = "() => { const c = rules.caveOf(game.state); return [c.kind.name, c.nodes.length, c.edges.length, c.nodes.reduce((s, n) => s + n.x * 3 + n.z, 0), c.edges.map(e => e.k).join('')].join() }"
            sums = [await x.evaluate(SUM) for x in pages]; check("every device builds the same cave", len(set(sums)) == 1, sums[0][:40]); sums0 = sums[0]
            check("everyone starts at the entrance", all([await x.evaluate("() => { const c = rules.caveOf(game.state); return [...game.players.values()].every(p => Math.hypot(p.x - c.exits[0].x, p.z) < 9) }") for x in pages]))
            check("the round starts for all", all([await until(x, "() => game.state.phase === 2", 9000) for x in pages]))
            await h.evaluate("() => { window.hold = setInterval(() => { game.state.left = 60; game.state.next = 99 }, 50); game.state.gems.length = 0 }"); await asyncio.sleep(.4)
            PUT = """([name, where, k]) => { const c = rules.caveOf(game.state), p = [...game.players.values()].find(p => p.name === name); let x, z; if (where === 'chamber') { const n = c.nodes.filter(n => n.row === 1)[k]; x = n.x; z = n.z; } else { const e = c.edges.filter(e => e.k === where && e.b >= 0)[k], q = rules.pointAt(e, e.mid); x = q[0]; z = q[1]; } p.x = x; p.z = z; p.vx = p.vz = 0; p.warp = (p.warp + 1) & 255; return [x, z]; }"""
            async def put(name, where, k=0): r = await h.evaluate(PUT, [name, where, k]); await asyncio.sleep(.4); return r
            bag = lambda name, g0, g1, g2: h.evaluate("([n, a, b, c]) => { const p = [...game.players.values()].find(p => p.name === n); p.g0 = a; p.g1 = b; p.g2 = c }", [name, g0, g1, g2])
            at = await put("Priya", "chamber"); await asyncio.sleep(.5); ps = [await x.evaluate(P, "Priya") for x in pages]; check("the host can move a guest, and all agree", max(abs(p["x"] - ps[0]["x"]) for p in ps) < .2 and abs(ps[1]["x"] - at[0]) < 1.5, [round(p["x"], 2) for p in ps])
            # eating
            await h.evaluate("() => { const p = [...game.players.values()].find(p => p.name === 'Priya'); game.state.gems.push({ id: 7001, k: 1, x: p.x + .3, z: p.z, vx: 0, vz: 0, rest: false, hold: 0, by: null, t: 0 }) }"); check("a guest eats a ruby and everyone sees it", all([await until(x, "() => rules.worthOf([...game.players.values()].find(p => p.name === 'Priya')) === 3") for x in pages]))
            # size decides which routes fit
            await bag("Priya", 1, 0, 0); q0 = await put("Priya", 2); await asyncio.sleep(.3); s = await a.evaluate(P, "Priya"); check("a small slime sits in a crack without trouble", not s["stuck"] and abs(s["x"] - q0[0]) < .6, s)
            await bag("Priya", 0, 6, 0); check("fed in a crack, it gets stuck", await until(a, "() => game.me.stuck", 3000) and await until(h, "() => [...game.players.values()].find(p => p.name === 'Priya').stuck", 3000))
            for _ in range(5): await a.keyboard.press("j"); await asyncio.sleep(.28)
            check("spitting frees it", await until(a, "() => !game.me.stuck && rules.sizeOf(game.me) <= 2", 4000), await a.evaluate(P, "Priya"))
            big = await a.evaluate("""async () => { const c = rules.caveOf(game.state), R = rules, e = c.edges.find(e => e.k === 2 && e.b >= 0), p = { g0: 0, g1: 9, g2: 0, x: c.nodes[e.a].x, z: c.nodes[e.a].z }, need = R.coreOf(9); let worst = 9; for (let i = 0; i < 900; i++) { const t = R.pointAt(e, e.mid), dx = t[0] - p.x, dz = t[1] - p.z, l = Math.hypot(dx, dz) || 1; R.moveSlime(p, { x: dx / l, z: dz / l, leap: i % 40 === 0 }, 1 / 60, c); worst = Math.min(worst, R.room(c, p.x, p.z)); } return [worst, need, Math.hypot(R.pointAt(e, e.mid)[0] - p.x, R.pointAt(e, e.mid)[1] - p.z)]; }"""); check("a big slime can't force its way into a crack", big[0] > big[1] - .07 and big[2] > .8, [round(v, 2) for v in big])
            # knocking and feeding
            await h.evaluate("() => { game.state.gems.length = 0 }"); await bag("Sam", 5, 0, 0); await bag("Priya", 0, 0, 0); await h.evaluate("""() => { const c = rules.caveOf(game.state), f = n => [...game.players.values()].find(p => p.name === n), e = c.edges.filter(e => e.k === 1 && e.b >= 0).sort((a, b) => b.len - a.len)[0], A = rules.pointAt(e, e.mid + .9), B = rules.pointAt(e, e.mid - 1.1), s = f('Sam'), p = f('Priya'); s.x = A[0]; s.z = A[1]; p.x = B[0]; p.z = B[1]; for (const q of [s, p]) { q.warp = (q.warp + 1) & 255; q.safe = 0; } }"""); await asyncio.sleep(.35); v0 = (await h.evaluate(P, "Sam"))["m"]
            await a.evaluate("() => { const s = [...game.players.values()].find(p => p.name === 'Sam'), p = game.me, d = Math.hypot(s.x - p.x, s.z - p.z); p.leapT = .24; p.vx = (s.x - p.x) / d * 14; p.vz = (s.z - p.z) / d * 14; p.touch = false }"); check("leaping into a rival knocks loot out", await until(h, "(m) => rules.sizeOf([...game.players.values()].find(p => p.name === 'Sam')) < m", 2500, v0)); await asyncio.sleep(1.5)
            await h.evaluate("() => { game.state.gems.length = 0 }"); await bag("Priya", 3, 0, 0); await bag("Sam", 0, 0, 0); await h.evaluate("""() => { const c = rules.caveOf(game.state), f = n => [...game.players.values()].find(p => p.name === n), e = c.edges.filter(e => e.k === 1 && e.b >= 0).sort((a, b) => b.len - a.len)[0], A = rules.pointAt(e, e.mid + .9), B = rules.pointAt(e, e.mid - 1.1), s = f('Sam'), p = f('Priya'); s.x = A[0]; s.z = A[1]; p.x = B[0]; p.z = B[1]; for (const q of [s, p]) { q.warp = (q.warp + 1) & 255; q.safe = 0; } }"""); await asyncio.sleep(.3)
            fed = False
            for _ in range(3): await a.evaluate("() => { const s = [...game.players.values()].find(p => p.name === 'Sam'); game.act('spit', Math.atan2(s.z - game.me.z, s.x - game.me.x)) }"); fed = fed or await until(c, "() => rules.sizeOf(game.me) >= 1", 700)
            check("spat loot makes a rival grow", fed)
            # cave-ins
            e0 = await h.evaluate("() => { const c = rules.caveOf(game.state), e = c.edges.find(e => e.k === 1 && !e.safe && e.b >= 0); rules.cave_in(game.state, e, 1); return e.i }"); check("everyone sees the warning", all([await until(x, "(i) => game.state.falls.some(f => f.e === i)", 1500, e0) for x in pages]))
            check("the tunnel narrows on every device", all([await until(x, "(i) => rules.caveOf(game.state).edges[i].k === 2", 4000, e0) for x in pages])); r = [await x.evaluate("(i) => { const c = rules.caveOf(game.state), q = rules.pointAt(c.edges[i], c.edges[i].mid); return +rules.room(c, ...q).toFixed(2) }", e0) for x in pages]; check("it really is narrower", r == [.45, .45, .45], r)
            d = await party.join(b, G, h, "Late"); await asyncio.sleep(1); check("a late player gets the same cave, cave-ins included", await d.evaluate(SUM) == await h.evaluate(SUM)); check("and watches until the next cave", (await d.evaluate(P, "Late"))["out"] or (await h.evaluate("() => rules.T.time - game.state.left")) < 14)
            # getting home
            await h.evaluate("() => { for (const p of game.players.values()) if (p.name === 'Late') p.out = true; }"); await bag("Priya", 1, 2, 0); await a.evaluate(PILOT); check("a guest follows the dots to the surface", await until(a, "() => game.me.out", 40000), await a.evaluate(P, "Priya")); await a.evaluate("() => clearInterval(pilot)"); s = await h.evaluate(P, "Priya"); check("its loot is banked", s["score"] == 7 and s["place"] == 1, s)
            check("it can watch and rumble", await a.is_visible("text=Rumble 3")); before = await h.evaluate("() => game.state.falls.length + game.state.cuts.length"); await put("Sam", "chamber", 0); await asyncio.sleep(1.2); await a.keyboard.press("j"); check("a rumble starts a cave-in", await until(h, "(k) => game.state.falls.length + game.state.cuts.length > k", 3000, before)); check("rumbles run out", await until(a, "() => game.me.rumbles === 2", 2000))
            await bag("Sam", 4, 0, 0); await h.evaluate("() => { clearInterval(window.hold); game.me.x = rules.caveOf(game.state).exits[0].x; game.me.z = 1.3; game.me.g0 = 2; game.state.left = 5 }"); check("whoever is still inside is buried", await until(c, "() => game.me.buried", 9000)); check("scores show for everyone", all([await until(x, "() => document.querySelectorAll('#result li').length === 4", 6000) for x in [h, a, c, d]]))
            check("the last one out gets a bonus", (await h.evaluate(P, "Rishad"))["score"] == 7, await h.evaluate(P, "Rishad")); await h.click("#next"); check("a new cave opens", all([await until(x, "() => game.state.phase === 1 && game.state.cave === 1", 6000) for x in [h, a, c, d]])); await asyncio.sleep(.5); sums = [await x.evaluate(SUM) for x in [h, a, c, d]]; check("it is a different cave, the same for all four", len(set(sums)) == 1 and sums[0] != sums0); check("the late player is in this time", not (await d.evaluate(P, "Late"))["out"])
            await d.context.close(); check("leaving frees the place", await until(h, "() => game.players.size === 3", 20000))
            await h.evaluate("() => { game.state.cave = game.state.caves - 1; game.state.phase = 4; game.state.left = .1 }"); check("the match ends with a winner for all", all([await until(x, "() => document.querySelector('#result h2')?.textContent.match(/wins|tie/)", 6000) for x in pages])); await h.click("#next"); check("play again starts from cave one with no score", all([await until(x, "() => game.state.phase === 1 && game.state.cave === 0 && game.me.score === 0", 6000) for x in pages]))
            await h.context.close(); check("guests are told when the host leaves", await until(a, "() => /host/i.test(document.body.innerText)", 20000)); check("no page errors", not party.errors, party.errors); await b.close()
    finally:
        if srv: srv.terminate()
    print(f"\n{n[0] - len(failed)}/{n[0]} passed", failed or ""); sys.exit(bool(failed))
asyncio.run(main())
