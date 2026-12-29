"""The four Short Order menus and voice chat, with a host and a guest pressing real buttons: python3 tools/test_short_order_menus.py"""
import asyncio, sys, party
from playwright.async_api import async_playwright
G, fails = "short-order", []
def check(what, ok, info=""): print("PASS" if ok else "FAIL", what, info); ok or fails.append(what)
async def soon(p, js, t=15000):
    try: await p.wait_for_function(js, timeout=t); return True
    except Exception: return False
OVERLAP = """() => { const box = s => { const e = document.querySelector(s); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [s, r.left, r.top, r.right, r.bottom] };
  const l = ['.pk-banner', '#menus', '.inv [data-copy]', '.inv [data-share]', '#snd', '#hud', '.pk-code'].map(box).filter(Boolean), out = []; for (const [i, a] of l.entries()) { if (a[1] < -1 || a[2] < -1 || a[3] > innerWidth + 1 || a[4] > innerHeight + 1) out.push(a[0] + ' off screen'); for (const b of l.slice(i + 1)) if (a[1] < b[3] - 1 && b[1] < a[3] - 1 && a[2] < b[4] - 1 && b[2] < a[4] - 1) out.push(a[0] + ' over ' + b[0]); } return out }"""
# what the guest does for the first dish of each menu: [where, button]
STEPS = { 1: [("MEATBOX", " "), ("GRILL", " "), ("GRILL", "cook"), ("RACK", " "), ("BUNBOX", " "), ("GRILL", " ")],
  2: [("TOMATOBOX", " "), ("BOARD", " "), ("BOARD", "e"), ("DOUGHBOX", " "), ("ROLLER", " "), ("ROLLER", "e"), ("ROLLER", " "), ("BOARD", " "), ("BOARD", " "), ("CHEESEBOX", " "), ("OVEN", " "), ("OVEN", "cook"), ("RACK", " "), ("OVEN", " ")],
  3: [("RICEBOX", " "), ("RICECOOKER", " "), ("MASALABOX", " "), ("MORTAR", " "), ("MORTAR", "e"), ("MORTAR", " "), ("POT", " "), ("TAP", " "), ("POT", " "), ("POT", "cook"), ("RICECOOKER", "cook"), ("RACK", " "), ("RICECOOKER", " "), ("POT", " ")] }
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as p:
            b = await party.browser(p); host = await party.host(b, G, "Rishad"); nivi = await party.join(b, G, host, "Nivi"); small = await party.join(b, G, host, "Tiny", size=(667, 320)); await asyncio.sleep(.8)
            for pg, n in ((host, "host"), (nivi, "guest"), (small, "small phone")): o = await pg.evaluate(OVERLAP); check(f"nothing covers anything before opening ({n})", not o, str(o))
            await small.screenshot(path="/tmp/m_small.png"); await small.context.close(); await soon(host, "() => game.players.size === 2", 30000)
            check("only the host can choose the menu", await nivi.evaluate("() => [...document.querySelectorAll('#menus button')].length === 4 && [...document.querySelectorAll('#menus button')].every(b => b.disabled)") and await host.evaluate("() => [...document.querySelectorAll('#menus button')].every(b => !b.disabled)"))
            for i, name in ((1, "Burgers"), (2, "Pizza"), (3, "Rasam")):
                await host.click(f"#menus button:nth-child({i + 1})")
                check(f"{name}: the guest sees the host's choice and the new kitchen", await soon(nivi, f"() => game.state.food === {i} && document.querySelector('#menus button:nth-child({i + 1})').getAttribute('aria-checked') === 'true' && game.state.stations.some(b => b.kind === rules.{STEPS[i][0][0]})"))
                await host.click(".pk-banner button"); check(f"{name}: opens, and explains the first dish", await soon(nivi, "() => game.state.phase === 1 && document.querySelector('#menus').hidden && !document.querySelector('#recipe').hidden") , await nivi.inner_text("#recipe"))
                await host.evaluate("() => { const s = game.state; s.toCome = 2; s.arrive = [0, 1e9] }")
                await host.wait_for_function("() => game.state.tables.some(t => t.st === rules.ORDER)", timeout=30000)
                async def stand(kind):
                    xy = await host.evaluate("""k => { const s = game.state, p = [...game.players.values()].find(p => p.name === 'Nivi'), b = k === 'TABLE' ? s.tables.find(t => t.st === rules.ORDER || t.st === rules.FOOD) : s.stations.find(b => b.kind === rules[k]); const up = b.z > 7 ? -.95 : .95;
                      p.x = b.x + .5; p.z = b.z + .5 + up; p.ry = up > 0 ? Math.PI : 0; for (const q of s.parties) q.pat = q.max; return [p.x, p.z, p.ry] }""", kind)
                    await nivi.evaluate("([x, z, ry]) => { Object.assign(game.me, { x, z, ry }) }", xy); await asyncio.sleep(.3)
                async def press(k): await nivi.keyboard.press("Space" if k == " " else k); await asyncio.sleep(.35)
                await stand("TABLE"); await soon(nivi, "() => document.querySelector('#grab span').textContent === 'Take order'", 6000); await press(" "); check(f"{name}: the guest takes the order", await soon(nivi, "() => game.state.wants.length === 1"))
                labels = []
                for kind, k in STEPS[i]:
                    await stand(kind)
                    if k == "cook": await host.wait_for_function(f"() => rules.cooked(game.state.stations.find(b => b.kind === rules.{kind}))", timeout=30000); await asyncio.sleep(.2); continue
                    sel = "#work" if k == "e" else "#grab"; before = await nivi.evaluate("() => game.me.item + '|' + game.me.work")
                    if not await soon(nivi, f"() => !document.querySelector('{sel}').classList.contains('idle')", 6000): check(f"{name}: the button works at {kind}", False, str(labels)); break
                    labels.append(await nivi.inner_text("#work span" if k == "e" else "#grab span")); await press(k)
                    if not await soon(nivi, f"() => game.me.item + '|' + game.me.work !== '{before}'", 6000): check(f"{name}: pressing {labels[-1]} does something", False, kind); break
                    if k == "e":
                        if kind in ("MORTAR", "ROLLER"): await asyncio.sleep(.5); await nivi.screenshot(path=f"/tmp/m_{kind}.png")
                        await nivi.wait_for_function("() => !game.me.work", timeout=15000)
                await soon(nivi, "() => rules.recipeOf(game.me.item) >= 0", 3000); got = await nivi.evaluate("() => rules.RECIPES[rules.recipeOf(game.me.item)]?.name")
                check(f"{name}: the guest cooked the first dish", got == {1: "Burger", 2: "Margherita", 3: "Rasam and rice"}[i], f"{got} · {' > '.join(labels)}")
                await stand("TABLE"); await nivi.screenshot(path=f"/tmp/m_dish{i}.png"); await press(" "); check(f"{name}: and served it", await soon(host, "() => game.state.served === 1"))
                check(f"{name}: the guest sees the tip and the stars", await soon(nivi, "() => /★/.test(document.querySelector('.tip')?.textContent || '') && /tip/i.test(document.querySelector('.tip').textContent) && game.state.tips > 0 && document.querySelector('#tips').textContent === 'Tips ' + game.state.tips && game.state.guests.some(g => g.joy === 4)"), await nivi.evaluate("() => document.querySelector('.tip')?.textContent")); await asyncio.sleep(.3); await nivi.screenshot(path=f"/tmp/m_tip{i}.png")
                await host.evaluate("() => { game.state.hearts = 0 }"); check(f"{name}: after closing, the menus are back", await soon(host, "() => game.state.phase === 3 && !document.querySelector('#menus').hidden"))
            # shop of the last menu
            await host.evaluate("() => { rules.startRun(game.state, game.players, 5); game.state.money = 500 }"); await soon(nivi, "() => game.state.phase === 4"); await host.click("#openShop"); await asyncio.sleep(1.2)
            check("the shop shows pictures of the new cookware", await host.evaluate("() => { const ok = game.state.offers.every(o => { const b = rules.BLUEPRINTS[o.id]; return !b.on || b.on.includes(3) }); return ok && [...document.querySelectorAll('#goods img')].every(i => i.src.startsWith('data:image/png')) }")); await host.screenshot(path="/tmp/m_shop.png")
            check("ghee has joined by day 5", await nivi.evaluate("() => game.state.stations.some(b => b.kind === rules.GHEEBOX)")); await host.click("#shop .x")
            # voice
            talk = "document.querySelectorAll('.nm.talk').length"
            check("microphones start off", await host.get_attribute("#mic", "class") == "off"); await host.click("#mic")
            check("the guest hears the host and sees who is talking", await soon(nivi, f"() => {talk} === 1 && [...document.querySelectorAll('.nm.talk')][0].textContent === 'Rishad' && [...document.querySelectorAll('audio')].some(x => !x.paused && !x.muted)"))
            await nivi.click("#mic"); check("both can talk", await soon(host, "() => [...document.querySelectorAll('.nm.talk')].some(e => e.textContent === 'Nivi')")); await host.screenshot(path="/tmp/m_voice.png")
            await nivi.click("#spk"); check("voices can be muted", await nivi.evaluate("() => [...document.querySelectorAll('audio')].every(x => x.muted)")); await host.click("#mute"); check("the game sound has its own button", await host.get_attribute("#mute", "class") == "off")
            solo = await party.page(b, G, "Solo"); await solo.click("[data-solo]"); await solo.wait_for_selector("#teach"); check("practice has no microphone or menu buttons", not await solo.is_visible("#mic") and not await solo.is_visible("#spk") and await solo.is_visible("#mute") and not await solo.is_visible("#menus"))
            check("no page errors", not party.errors, str(party.errors)[:300]); await b.close()
    finally:
        if srv: srv.terminate()
    print("ALL PASSED" if not fails else f"{len(fails)} FAILED: {fails}"); sys.exit(bool(fails))
asyncio.run(main())
