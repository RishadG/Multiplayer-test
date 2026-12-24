"""Voice chat between three browsers with pretend microphones that beep. Run: python3 tools/test_voice.py"""
import asyncio, sys, party
from playwright.async_api import async_playwright
fails = []
def check(what, ok, info=""): print("PASS" if ok else "FAIL", what, info); ok or fails.append(what)
async def soon(p, js, t=15000):
    try: await p.wait_for_function(js, timeout=t); return True
    except Exception: return False
STUDY = """() => { const G = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.asked = 0; window.live = []; navigator.mediaDevices.getUserMedia = async o => { window.asked++; if (window.deny) throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); const s = await G(o); live.push(...s.getTracks()); return s; }; }"""
TALK = "document.querySelectorAll('.pc:not(.me).talk').length"
async def main():
    srv = party.serve()
    try:
        async with async_playwright() as p:
            b = await party.browser(p); a = await party.host(b, "last-bus", "Rishad"); c = await party.join(b, "last-bus", a, "Nivi")
            for g in (a, c): await g.evaluate(STUDY)
            check("nobody is asked for a microphone until they tap the button", await a.evaluate("() => asked") == 0 and await a.evaluate("() => document.getElementById('mic').className") == "off")
            await a.evaluate("() => { window.deny = true }"); await a.click("#mic"); check("a blocked microphone is explained", await soon(a, "() => /blocked/.test(document.querySelector('.pk-toast').textContent) && document.getElementById('mic').className === 'off'"))
            await c.evaluate("() => game.peer.disconnect()")      # the introduction server drops a guest mid-game
            await a.evaluate("() => { window.deny = false }"); await a.click("#mic"); check("tapping the mic turns it on", await soon(a, "() => document.getElementById('mic').className.includes('on')"))
            check("the other player hears the host, and sees who is talking", await soon(c, f"() => {TALK} === 1 && [...document.querySelectorAll('audio')].some(x => !x.paused && !x.muted)"))
            check("listening doesn't need a microphone", await c.evaluate("() => asked") == 0)
            await c.click("#mic"); check("both can talk at once", await soon(a, f"() => {TALK} === 1"))
            d = await party.join(b, "last-bus", a, "Dev"); check("someone who joins later hears everyone already talking", await soon(d, "() => [...document.querySelectorAll('audio')].filter(x => !x.paused).length === 2 && document.querySelectorAll('.pc:not(.me).talk').length > 0"))
            await a.click("#mic"); await c.click("#mic"); await asyncio.sleep(1); quiet = True
            for _ in range(25): quiet = quiet and await d.evaluate(f"() => {TALK}") == 0; await asyncio.sleep(.1)
            check("muting the mic silences it at once for everyone", quiet and await a.evaluate("() => live.every(t => !t.enabled)"))
            await a.click("#mic"); check("and it comes straight back", await soon(d, f"() => {TALK} === 1") and await a.evaluate("() => asked") == 2)
            await d.click("#spk"); check("muting the speaker silences voices only for you", await d.evaluate("() => [...document.querySelectorAll('audio')].every(x => x.muted) && document.querySelectorAll('.pc.talk').length === 0 || document.querySelectorAll('audio').length > 0 && [...document.querySelectorAll('audio')].every(x => x.muted)") and await soon(c, f"() => {TALK} === 1"))
            await d.click("#spk"); check("and turns them back on", await d.evaluate("() => [...document.querySelectorAll('audio')].every(x => !x.muted)"))
            await a.click("#mic"); check("a mic left muted is switched off completely", await soon(a, "() => live.every(t => t.readyState === 'ended')", 26000))
            await a.click("#mic"); check("and still works when turned back on", await soon(d, f"() => {TALK} === 1"))
            await a.screenshot(path="/tmp/voice_host.png"); await d.screenshot(path="/tmp/voice_guest.png")
            await d.context.close(); check("someone leaving ends their calls", await soon(a, "() => game.players.size === 2", 30000)); await asyncio.sleep(2); check("the others can still talk", await soon(c, f"() => {TALK} === 1"))
            s = await party.page(b, "last-bus", "Solo"); await s.click("[data-solo]"); await asyncio.sleep(2); check("no voice buttons when playing alone", await s.evaluate("() => document.getElementById('mic').hidden && document.getElementById('spk').hidden && !document.getElementById('mute').hidden"))
            check("no page errors", not party.errors, str(party.errors)[:300]); await b.close()
    finally:
        if srv: srv.terminate()
    print("ALL PASSED" if not fails else f"{len(fails)} FAILED: {fails}"); sys.exit(bool(fails))
asyncio.run(main())
