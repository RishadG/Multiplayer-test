"""Opens a game in several headless browsers and joins them to one room. Needs: pip install playwright, Chrome, and `npm install` in this folder.
   Use it from a test script; see test_coin_rush.py."""
import os, shutil, subprocess, time, urllib.request
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); NM = HERE + "/node_modules/"
CDN = {"peerjs.min.js": "peerjs/dist/peerjs.min.js", "three.module.js": "three/build/three.module.js", "BufferGeometryUtils.js": "three/examples/jsm/utils/BufferGeometryUtils.js"}
QUERY = "?peerHost=127.0.0.1&peerPort=9000&peerPath=/myapp&secure=0"
errors = []
# Set window.dropRate in a page (0 to 1) to lose that share of the messages it sends. Must be in place before the page connects.
DROP = "window.dropRate = 0; window.lost = 0; const s = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (m) { if (Math.random() < window.dropRate) { window.lost++; return; } return s.call(this, m); };"

def serve():
    try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open("http://127.0.0.1:8080/kit/kit.js", timeout=1); return None
    except Exception: pass
    p = subprocess.Popen(["node", HERE + "/serve.js"], stdout=subprocess.DEVNULL); time.sleep(1.5); return p

async def _route(r):
    u = r.request.url
    for name, path in CDN.items():
        if name in u: return await r.fulfill(path=NM + path, content_type="text/javascript")
    if "127.0.0.1" in u: return await r.continue_()
    await r.abort()

async def browser(p):
    exe = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
    return await p.chromium.launch(executable_path=exe, args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-proxy-server", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"])

async def page(b, game, name, size=(844, 390)):
    pg = await (await b.new_context(viewport={"width": size[0], "height": size[1]})).new_page(); await pg.route("**/*", _route); await pg.add_init_script(DROP)
    pg.on("pageerror", lambda e: (errors.append(f"{name}: {e}"), print("PAGE ERROR", name, e, (e.stack or "")[:400])))
    await pg.goto(f"http://127.0.0.1:8080/games/{game}/" + QUERY); await pg.fill("#pk-name", name); return pg

async def host(b, game, name="Host", **kw):
    pg = await page(b, game, name, **kw); await pg.click("[data-host]"); await pg.wait_for_function("() => window.game?.role === 'host'", timeout=30000); return pg

async def join(b, game, host_page, name, wait=True, **kw):
    pg = await page(b, game, name, **kw); await pg.fill("#pk-code", await host_page.evaluate("() => game.code")); await pg.click("[data-join]")
    if wait: await pg.wait_for_function("() => window.game?.role === 'client'", timeout=40000)
    return pg
