// Party Kit v1: small browser multiplayer games where one player's device is the host. No server code, no build step.
// Full guide: ../KIT.md. Works with any renderer (Three.js, canvas, plain HTML).

const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
import { makeInvite } from './invite.js';
import { canFS, needsIcon, showHowTo, addHowTo } from './homescreen.js';
const KIT_VERSION = 1;
const ICE_SERVERS = [];                 // add TURN servers here if players on mobile or office networks can't connect
const TAU = Math.PI * 2;
export const COLORS = ['#e5383b', '#3a86ff', '#ffbe0b', '#8338ec', '#06d6a0', '#ff70a6', '#fb8500', '#90e0ef'];

// ================= Small helpers =================
export const wrapAngle = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
export const clampVec = (x, z) => { const l = Math.hypot(x, z); return l > 1 ? [x / l, z / l] : [x, z]; };
export function seededRandom(seed) {     // same numbers on every device for the same seed
  let a = seed | 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Push a circle (x, z) out of obstacles: { x, z, r } is a circle, { x, z, hx, hz } a box (half sizes).
export function collide(e, r, obstacles = [], half = Infinity) {
  for (const o of obstacles) {
    if (o.r !== undefined) {
      const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
      if (d < m) { if (d < 1e-4) e.x += m; else { e.x = o.x + dx / d * m; e.z = o.z + dz / d * m; } }
      continue;
    }
    const cx = Math.max(o.x - o.hx, Math.min(o.x + o.hx, e.x)), cz = Math.max(o.z - o.hz, Math.min(o.z + o.hz, e.z));
    const dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-4) { e.x = cx + dx / d * r; e.z = cz + dz / d * r; continue; }
    const px = o.hx - Math.abs(e.x - o.x) + r, pz = o.hz - Math.abs(e.z - o.z) + r;
    if (px < pz) e.x += Math.sign(e.x - o.x || 1) * px; else e.z += Math.sign(e.z - o.z || 1) * pz;
  }
  e.x = Math.max(-half + r, Math.min(half - r, e.x)); e.z = Math.max(-half + r, Math.min(half - r, e.z));
}
// Keeps one visual per item in a synced list: creates, glides and removes them as items come and go. Items need an id.
export function keyed({ add, update, remove }) {
  const live = new Map();
  return {
    get size() { return live.size; },
    sync(list, dt) {
      const k = 1 - Math.exp(-dt * 14), seen = new Set();
      for (const it of list) {
        seen.add(it.id);
        let v = live.get(it.id);
        if (!v) { v = { x: it.x, z: it.z, obj: null }; v.obj = add(it); live.set(it.id, v); }
        if (it.x !== undefined) { v.x += (it.x - v.x) * k; v.z += (it.z - v.z) * k; }
        v.item = it; update?.(v.obj, it, v, dt);
      }
      for (const [id, v] of live) if (!seen.has(id)) { remove?.(v.obj, v.item, v); live.delete(id); }
    },
  };
}

// ================= Packing game state into bytes =================
const TYPES = {   // [bytes, write, read]
  u8:    [1, (v, o, x) => v.setUint8(o, Math.max(0, Math.min(255, Math.round(x)))), (v, o) => v.getUint8(o)],
  u16:   [2, (v, o, x) => v.setUint16(o, Math.max(0, Math.min(65535, Math.round(x))), true), (v, o) => v.getUint16(o, true)],
  u32:   [4, (v, o, x) => v.setUint32(o, Math.max(0, Math.min(4294967295, Math.round(x))), true), (v, o) => v.getUint32(o, true)],
  f32:   [4, (v, o, x) => v.setFloat32(o, x, true), (v, o) => v.getFloat32(o, true)],
  pos:   [2, (v, o, x) => v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(x * 100))), true), (v, o) => v.getInt16(o, true) / 100],   // metres, ±327, to the centimetre
  angle: [1, (v, o, x) => v.setUint8(o, Math.round(((x % TAU) + TAU) % TAU / TAU * 256) & 255), (v, o) => v.getUint8(o) / 256 * TAU],
  unit:  [1, (v, o, x) => v.setUint8(o, Math.round(Math.max(0, Math.min(1, x)) * 255)), (v, o) => v.getUint8(o) / 255],                       // 0 to 1
  bool:  [1, (v, o, x) => v.setUint8(o, x ? 1 : 0), (v, o) => !!v.getUint8(o)],
};
export function makeCodec(sync) {
  const compile = fields => Object.entries(fields || {}).map(([name, t]) => {
    if (!TYPES[t]) throw new Error(`Party Kit: unknown type "${t}" for "${name}". Use one of: ${Object.keys(TYPES).join(', ')}`);
    return [name, ...TYPES[t]];
  });
  const size = f => f.reduce((n, x) => n + x[1], 0);
  const world = compile(sync.world), player = compile({ slot: 'u8', x: 'pos', z: 'pos', ry: 'angle', ...sync.player });
  const lists = Object.entries(sync.lists || {}).map(([name, f]) => [name, compile(f)]);
  return {
    encode(seq, state, players) {
      let n = 4 + size(world) + players.length * size(player);
      for (const [name, f] of lists) n += 2 + state[name].length * size(f);
      const buf = new ArrayBuffer(n), v = new DataView(buf); let o = 0;
      const put = (f, src) => { for (const [k, b, w] of f) { w(v, o, +src[k] || 0); o += b; } };
      v.setUint8(o++, KIT_VERSION); v.setUint16(o, seq, true); o += 2;
      put(world, state);
      v.setUint8(o++, players.length); for (const p of players) put(player, p);
      for (const [name, f] of lists) { v.setUint16(o, state[name].length, true); o += 2; for (const it of state[name]) put(f, it); }
      return buf;
    },
    decode(buf) {
      const v = new DataView(buf); let o = 0;
      const take = f => { const out = {}; for (const [k, b, , r] of f) { out[k] = r(v, o); o += b; } return out; };
      if (v.getUint8(o++) !== KIT_VERSION) return null;
      const seq = v.getUint16(o, true); o += 2;
      const state = take(world), players = [];
      for (let i = v.getUint8(o++); i > 0; i--) players.push(take(player));
      for (const [name, f] of lists) { const c = v.getUint16(o, true); o += 2; state[name] = Array.from({ length: c }, () => take(f)); }
      return { seq, state, players };
    },
  };
}

// ================= The game runner =================
export function createGame(def) {
  const cfg = { maxPlayers: 6, tickRate: 30, sendRate: 20, version: 1, snapDistance: 2.5, orientation: 'any', sync: {}, actions: {}, events: {}, ...def };
  if (!/^[a-z0-9-]+$/.test(cfg.id || '')) throw new Error('Party Kit: give the game an id with lowercase letters, digits and dashes.');
  if (cfg.maxPlayers > 255) throw new Error('Party Kit: too many players.');
  const prefix = `${cfg.id}-v${cfg.version}-k${KIT_VERSION}-`;      // keeps rooms apart from other games and old versions
  const codec = makeCodec(cfg.sync), q = new URLSearchParams(location.search);
  const players = new Map(), conns = new Map();                     // id -> player, id -> connection (host only)
  const input = { x: 0, z: 0 }, dt1 = 1 / cfg.tickRate;
  let alone = false, role = null, peer = null, hostConn = null, myId = null, code = '', state = null, started = false, ended = false;
  let seq = 0, lastSeq = null, lastRecv = 0, evN = 0, actN = 0, ping = null, tickAt = 0, acc = 0, lastFrame = 0;
  const slots = new Map(), seenEv = new Set(), ui = buildUI(cfg);

  const api = {
    get state() { return state; }, players, input,
    get isHost() { return role === 'host'; }, get solo() { return alone; }, get role() { return role; }, get code() { return code; }, get myId() { return myId; }, get peer() { return peer; },      // peer: the PeerJS connection, for voice.js
    get me() { return players.get(myId); }, get ping() { return ping; },
    get seed() { return +code; },
    act(name, data) {                    // a one-off request from this player, such as "dash" or "pick card 2"
      if (!cfg.actions[name]) throw new Error(`Party Kit: no action called "${name}"`);
      if (role === 'host') cfg.actions[name](api.me, data, api);
      else if (role === 'client') { const m = { t: 'a', n: ++actN, k: name, d: data }; repeat(() => send(hostConn, m)); }
    },
    event(name, data) {                  // host only: something that happened once, shown on every device
      if (role !== 'host') return;
      const msg = { t: 'e', n: ++evN, k: name, d: data };
      repeat(() => { for (const c of conns.values()) send(c, msg); });
      cfg.events[name]?.(data, api);
    },
    banner: ui.banner, toast: ui.toast,
    leave() { try { peer?.destroy(); } catch {} location.reload(); },          // back to the start screen; a code in the link stays filled in
  };

  // ---------- messages ----------
  const send = (c, m) => { if (c?.open) try { c.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); } catch {} };
  const repeat = f => { for (const ms of [0, 120, 350, 800]) setTimeout(f, ms); };   // the channel is fast but can lose messages
  const sendRoster = () => { const m = { t: 'r', p: [...players.values()].map(p => [p.slot, p.id, p.name, p.look]) }; for (const c of conns.values()) send(c, m); };
  function peerOptions() {
    const o = { debug: 1 };
    if (q.get('peerHost')) Object.assign(o, { host: q.get('peerHost'), port: +(q.get('peerPort') || 443), path: q.get('peerPath') || '/', secure: q.get('secure') !== '0' });
    if (ICE_SERVERS.length) o.config = { iceServers: ICE_SERVERS };
    return o;
  }
  const errText = e => ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) ? "Can't reach the matchmaking server. Check your internet connection."
    : e.type === 'browser-incompatible' ? "This browser doesn't support WebRTC." : e.message || String(e);

  // ---------- host ----------
  const cleanLook = n => Number.isInteger(n) && n >= 0 && n < 256 ? n : 0;       // guests can send anything
  function addPlayer(id, name, slot, look) {
    const p = { id, name, slot, look: cleanLook(look), color: COLORS[slot % COLORS.length], x: 0, z: 0, ry: 0, drawX: 0, drawZ: 0, input: { x: 0, z: 0 }, seenAt: performance.now(), seenAct: new Set() };
    cfg.newPlayer?.(p, api);
    p.drawX = p.x; p.drawZ = p.z;
    players.set(id, p); return p;
  }
  function removePlayer(id) {
    const p = players.get(id); if (!p) return;
    conns.get(id)?.close(); conns.delete(id); players.delete(id); sendRoster(); cfg.playerLeft?.(p, api);
  }
  function open(id) {                    // this device now runs the game
    role = 'host'; myId = id; state = cfg.state?.() ?? {};
    cfg.setup?.(api);
    addPlayer(id, ui.name(), 0, cfg.look?.());
    tickAt = performance.now();
    setInterval(hostTick, 1000 / cfg.tickRate);
  }
  function solo() {                      // practice: the same game on one device, with no room and no connection
    if (role) return; alone = true; code = '000000'; open('solo'); begin();
  }
  async function host(attempt = 0) {
    ui.busy(true); ui.status('Opening a room…');
    if (!await loadPeer()) { ui.busy(false); return ui.status("Couldn't load the connection library. Check your internet connection.", true); }
    code = String(Math.floor(100000 + Math.random() * 900000));
    peer = new Peer(prefix + code, peerOptions());
    peer.on('open', id => {
      if (role) return;                  // reconnected to the matchmaking server
      open(id);
      peer.on('connection', onGuest);
      setInterval(() => { if (conns.size) { const s = codec.encode(seq = seq + 1 & 65535, state, [...players.values()]); for (const c of conns.values()) send(c, s); } }, 1000 / cfg.sendRate);
      setInterval(() => { sendRoster(); for (const [gid] of conns) if (performance.now() - players.get(gid).seenAt > 20000) removePlayer(gid); }, 1000);
      begin();
    });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && attempt < 5) { peer.destroy(); host(attempt + 1); }
      else if (!role) { ui.busy(false); ui.status(errText(e), true); }
      else console.warn('Party Kit:', e.type, e.message);
    });
    peer.on('disconnected', () => { if (role === 'host' && !peer.destroyed) setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 1000); });
  }
  function onGuest(conn) {
    conn.on('open', () => {
      if (players.size >= cfg.maxPlayers) { repeat(() => send(conn, { t: 'full' })); setTimeout(() => conn.close(), 1500); return; }
      const used = new Set([...players.values()].map(p => p.slot)); let slot = 0; while (used.has(slot)) slot++;
      conns.set(conn.peer, conn); addPlayer(conn.peer, String(conn.metadata?.name || 'Player').slice(0, 12), slot, conn.metadata?.look); sendRoster();
    });
    conn.on('data', d => {
      const p = players.get(conn.peer); if (!p || typeof d !== 'string') return;
      let m; try { m = JSON.parse(d); } catch { return; }
      if (!m) return;
      p.seenAt = performance.now();
      if (m.t === 'i') { const [x, z] = clampVec(+m.x || 0, +m.z || 0); p.input.x = x; p.input.z = z; if (cfg.ownMove && Array.isArray(m.o)) cfg.ownMove.read(p, m.o, api); }
      else if (m.t === 'p') send(conn, { t: 'p', c: m.c });
      else if (m.t === 'a' && Object.hasOwn(cfg.actions, m.k) && !p.seenAct.has(m.n)) {   // repeats arrive with the same number
        p.seenAct.add(m.n); if (p.seenAct.size > 200) p.seenAct.delete(p.seenAct.values().next().value);
        cfg.actions[m.k](p, m.d, api);
      }
    });
    const drop = () => removePlayer(conn.peer);
    conn.on('close', drop); conn.on('error', drop);
  }
  function hostTick() {                  // fixed steps, so the game runs the same on fast and slow devices
    const now = performance.now();
    acc += Math.min(0.5, (now - tickAt) / 1000); tickAt = now;
    for (; acc >= dt1; acc -= dt1) {
      for (const p of players.values()) if (p.id !== myId && !cfg.ownMove) cfg.move?.(p, p.input, dt1, api);   // the host's own player moves every frame instead
      cfg.step?.(dt1, api);
    }
  }

  // ---------- guest ----------
  async function join() {
    const c = ui.code(); if (!/^\d{6}$/.test(c)) return ui.status('Enter the 6-digit code from the host.', true);
    ui.busy(true); ui.status('Connecting…');
    if (!await loadPeer()) { ui.busy(false); return ui.status("Couldn't load the connection library. Check your internet connection.", true); }
    let failed = false;
    const fail = t => { if (started || failed) return; failed = true; clearTimeout(timer); ui.busy(false); ui.status(t, true); try { peer.destroy(); } catch {} };
    const timer = setTimeout(() => fail("Couldn't reach that game. Check the code or the host's connection."), 15000);
    peer = new Peer(peerOptions());
    peer.on('open', id => {
      if (hostConn) return;
      myId = id; code = c;
      hostConn = peer.connect(prefix + c, { reliable: false, serialization: 'raw', metadata: { name: ui.name(), look: cleanLook(cfg.look?.()) } });
      hostConn.on('open', () => {
        ui.status('Joining…');
        setInterval(() => { const me = players.get(myId), m = { t: 'i', x: +input.x.toFixed(2), z: +input.z.toFixed(2) }; if (cfg.ownMove && me?.known) m.o = cfg.ownMove.write(me, api); send(hostConn, m); }, cfg.ownMove ? 40 : 66);
        setInterval(() => send(hostConn, { t: 'p', c: performance.now() }), 1000);
      });
      hostConn.on('data', d => {
        if (typeof d === 'string') return onMessage(JSON.parse(d), fail);
        if (d instanceof ArrayBuffer) onSnapshot(d, timer);
        else if (ArrayBuffer.isView(d)) onSnapshot(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), timer);
        else if (d instanceof Blob) d.arrayBuffer().then(b => onSnapshot(b, timer));
      });
      hostConn.on('close', () => started ? endGame() : fail('The host closed the connection.'));
    });
    peer.on('error', e => e.type === 'peer-unavailable' ? fail(`No game found with code ${c}.`) : started ? console.warn('Party Kit:', e.type) : fail(errText(e)));
  }
  function onMessage(m, fail) {
    if (m.t === 'full') fail(`That room already has ${cfg.maxPlayers} players.`);
    else if (m.t === 'p') ping = Math.round(performance.now() - m.c);
    else if (m.t === 'e') { if (started && !seenEv.has(m.n)) { seenEv.add(m.n); if (seenEv.size > 300) seenEv.delete(seenEv.values().next().value); cfg.events[m.k]?.(m.d, api); } }
    else if (m.t === 'r') {
      slots.clear(); const ids = new Set();
      for (const [slot, id, name, look] of m.p) {
        slots.set(slot, id); ids.add(id);
        if (!players.has(id)) players.set(id, { id, x: 0, z: 0, ry: 0, drawX: 0, drawZ: 0, known: false, input: { x: 0, z: 0 } });
        Object.assign(players.get(id), { slot, name, look, color: COLORS[slot % COLORS.length] });
      }
      for (const [id, p] of [...players]) if (!ids.has(id)) { players.delete(id); cfg.playerLeft?.(p, api); }
    }
  }
  function onSnapshot(buf, timer) {
    const s = codec.decode(buf); if (!s) return;
    if (lastSeq !== null && ((s.seq - lastSeq) & 65535) > 32768) return;      // arrived late, a newer one is already in use
    lastSeq = s.seq; lastRecv = performance.now(); state = s.state;
    for (const sp of s.players) {
      const p = players.get(slots.get(sp.slot)); if (!p) continue;
      const { x, z, ry, ...rest } = sp;
      if (cfg.ownMove && p.id === myId && p.known) {                           // I decide where my own player is, unless the host moved it (warp changed)
        const moved = rest.warp !== p.warp; for (const k of cfg.ownMove.keep || []) delete rest[k]; Object.assign(p, rest); if (moved) Object.assign(p, { x, z, drawX: x, drawZ: z }, cfg.ownMove.warped?.(p)); continue;
      }
      Object.assign(p, rest);
      if (!p.known) { Object.assign(p, { x, z, ry, drawX: x, drawZ: z, known: true }); continue; }
      if (p.id !== myId) { p.x = x; p.z = z; p.ry = ry; continue; }
      const err = Math.hypot(x - p.x, z - p.z);                                // my own player: gently correct the prediction
      if (err > cfg.snapDistance) { p.x = x; p.z = z; }
      else if (!(input.x || input.z) || err > 1) { p.x += (x - p.x) * 0.25; p.z += (z - p.z) * 0.25; }
    }
    if (!started && players.get(myId)?.known) { role = 'client'; clearTimeout(timer); cfg.setup?.(api); begin(); }
  }
  function endGame() {
    if (ended) return; ended = true; role = 'ended';
    ui.notice('Host left', 'The host device runs the game, so when it leaves or loses connection, the match ends.');
  }

  // ---------- running ----------
  function begin() {
    started = true; ui.enter(code, alone && api.leave); keepAwake(); cfg.start?.(api);
    lastFrame = performance.now(); requestAnimationFrame(frame);
  }
  function frame(now) {
    if (ended) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000)); lastFrame = now;
    ui.read(input);
    const me = players.get(myId);
    if (me) { me.input.x = input.x; me.input.z = input.z; cfg.move?.(me, input, dt, api); }   // my own player answers instantly
    const k = 1 - Math.exp(-dt * 12);
    for (const p of players.values()) {
      if (p === me) { const jump = Math.hypot(p.x - p.drawX, p.z - p.drawZ) > 3, s = jump ? 1 : Math.min(1, dt * 30); p.drawX += (p.x - p.drawX) * s; p.drawZ += (p.z - p.drawZ) * s; }
      else { p.drawX += (p.x - p.drawX) * k; p.drawZ += (p.z - p.drawZ) * k; }
    }
    if (role === 'client') {
      const quiet = now - lastRecv;
      ui.net(quiet > 2500 ? 'Connection lost. Trying again…' : `${ping ?? '–'} ms`, quiet > 2500);
      if (quiet > 15000) return endGame();
    } else ui.net(alone ? cfg.soloName || 'Practice' : 'Hosting');
    cfg.frame?.(dt, api);
    requestAnimationFrame(frame);
  }
  let wake; const keepAwake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && started) keepAwake(); });
  addEventListener('pagehide', () => { try { peer?.destroy(); } catch {} });
  ui.onHost(host); ui.onJoin(join); ui.onSolo(solo);
  return api;
}
let peerLoad;
function loadPeer() {
  if (window.Peer) return Promise.resolve(true);
  return peerLoad ||= new Promise(res => { const s = document.createElement('script'); s.src = PEERJS; s.onload = () => res(true); s.onerror = () => { peerLoad = null; s.remove(); res(false); }; document.head.append(s); });
}

// ================= Lobby, joystick and shared screens =================
function buildUI(cfg) {
  const css = document.createElement('style');
  css.textContent = `
:root{--pk-bg:#17202b;--pk-panel:#212d3b;--pk-line:#3a4a5d;--pk-ink:#f3f5f7;--pk-muted:#a9b6c4;--pk-main:#e5383b;--pk-accent:#ffd23f}
.pk,.pk *{box-sizing:border-box}
[hidden]{display:none!important}
html,body{margin:0;height:100%;overflow:hidden;background:var(--pk-bg);color:var(--pk-ink);font:16px/1.5 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}
.pk button,.pk input{font:inherit;color:inherit}
.pk button{height:48px;padding:0 18px;border:0;border-radius:12px;background:var(--pk-line);font-weight:600;cursor:pointer;pointer-events:auto}
.pk button:disabled{opacity:.5}.pk button.main{background:var(--pk-main);color:#fff;width:100%}
.pk input{height:48px;width:100%;padding:0 14px;border-radius:12px;border:2px solid var(--pk-line);background:var(--pk-bg);-webkit-user-select:text;user-select:text}
.pk :focus-visible{outline:3px solid var(--pk-accent);outline-offset:2px}
.pk-over{position:fixed;inset:0;z-index:20;display:grid;place-items:center;overflow:auto;padding:16px max(16px,var(--sr)) max(16px,var(--sb)) max(16px,var(--sl));background:var(--pk-bg);touch-action:auto}
.pk-card{width:min(420px,100%);padding:24px;border-radius:20px;background:var(--pk-panel)}
.pk-card h1{margin:0 0 4px;font-size:36px;line-height:1.1;color:var(--pk-accent)}
.pk-card p{margin:0 0 16px;color:var(--pk-muted)}.pk-card label{display:block;margin:0 0 6px;font-weight:600}
.pk-row{display:flex;gap:10px}.pk-code{font-size:22px!important;letter-spacing:.3em;text-align:center;font-weight:600}
.pk-or{margin:14px 0 10px;text-align:center;color:var(--pk-muted);font-size:14px}
.pk [data-solo]{width:100%;margin-top:10px;background:none;border:2px solid var(--pk-line)}.pk [data-leave]{height:44px;padding:0 14px;background:var(--pk-panel);font-size:15px}
.pk-status{min-height:24px;margin:12px 0 0!important}.pk-status.bad{color:#ff9d96}
.pk-top{position:fixed;z-index:10;top:calc(10px + var(--st));left:max(10px,var(--sl));right:max(10px,var(--sr));display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none}
.pk-chip{display:flex;align-items:center;gap:8px;height:40px;padding:0 6px 0 12px;border-radius:12px;background:rgba(15,22,30,.78);white-space:nowrap}
.pk-chip button{height:30px;padding:0 10px;font-size:13px;border-radius:8px}
.pk-net{font-size:13px;color:var(--pk-muted);padding-right:6px}.pk-net.bad{color:#ff9d96}
.pk-banner{position:fixed;z-index:9;left:50%;top:36%;transform:translate(-50%,-50%);width:min(420px,88vw);padding:16px 20px;border-radius:16px;background:rgba(15,22,30,.86);text-align:center;pointer-events:none}
.pk-banner h2{margin:0;font-size:26px;line-height:1.15;color:var(--pk-accent)}.pk-banner p{margin:4px 0 0;white-space:pre-line}.pk-banner button{margin-top:14px}
.pk-toast{position:fixed;z-index:9;left:50%;top:64px;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:rgba(15,22,30,.86);font-weight:600;pointer-events:none}
.pk-rotate{z-index:30}
.pk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}.pk-head h1{margin:0}
@media (orientation:landscape) and (max-height:520px){.pk-banner{top:56px;transform:translateX(-50%);width:min(420px,calc(100vw - 320px))}}
@media (max-height:480px) and (orientation:landscape){[data-lobby] .pk-card{width:min(720px,100%);padding:18px 22px;display:grid;grid-template-columns:1fr 1fr;column-gap:28px;align-items:start}
[data-lobby] .pk-title{grid-column:1;grid-row:1}[data-lobby] .pk-form{grid-column:2;grid-row:1}.pk-or{margin:8px 0 6px}.pk-card label{margin:0 0 2px}.pk [data-lobby] button,.pk [data-lobby] input{height:44px}.pk-status{margin:6px 0 0!important}}
.pk-touch{position:fixed;inset:0;z-index:5;touch-action:none}
.pk-stick{position:fixed;z-index:6;left:0;top:0;width:130px;height:130px;margin:-65px 0 0 -65px;border-radius:50%;display:grid;place-items:center;pointer-events:none;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.35)}
.pk-stick i{width:56px;height:56px;border-radius:50%;background:var(--pk-main)}`;
  document.head.prepend(css);              // first, so a game's own styles win
  const root = document.createElement('div'); root.className = 'pk';
  root.innerHTML = `
<div class="pk-touch" hidden></div><div class="pk-stick" hidden><i></i></div>
<div class="pk-top" hidden><div data-invite></div><button data-leave hidden>Leave</button><div class="pk-chip"><span class="pk-net"></span><button data-fs aria-label="Full screen">⛶</button></div></div>
<div class="pk-banner" hidden><h2></h2><p></p><button class="main"></button></div><div class="pk-toast" role="status" hidden></div>
<div class="pk-over" data-lobby><div class="pk-card"><div class="pk-title"><div class="pk-head"><h1></h1></div><p data-tag></p><div data-extra></div></div><div class="pk-form">
<label for="pk-name">Your name</label><input id="pk-name" maxlength="12" placeholder="Player" autocomplete="off"><button class="main" data-host style="margin-top:14px">Host a game</button>
<div class="pk-or">or join one</div><div class="pk-row"><input class="pk-code" id="pk-code" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="off" aria-label="6-digit room code"><button data-join>Join</button></div>
<button data-solo hidden></button><p class="pk-status" role="status"></p></div></div></div>
<div class="pk-over pk-rotate" hidden><div class="pk-card" style="text-align:center"><svg width="96" height="72" viewBox="0 0 96 72" fill="none" stroke="var(--pk-accent)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="10" y="6" width="26" height="46" rx="5" opacity=".45"/><rect x="42" y="38" width="46" height="26" rx="5"/><path d="M46 14c12 0 18 6 18 16m-6-5 6 6 6-6"/></svg><h1>Turn your phone sideways</h1><p>This game is played in landscape.</p><button class="main">Go full screen</button></div></div>
<div class="pk-over" data-notice hidden><div class="pk-card"><h1></h1><p></p><button class="main">Back to lobby</button></div></div>`;
  document.body.append(root);
  const $ = s => root.querySelector(s), nameEl = $('#pk-name'), codeEl = $('#pk-code'), statusEl = $('.pk-status');
  $('[data-lobby] h1').textContent = cfg.title || cfg.id; $('[data-tag]').textContent = cfg.tagline || ''; cfg.lobby?.($('[data-extra]'));
  try { nameEl.value = localStorage.getItem('pk-name') || ''; } catch {}
  const linked = new URLSearchParams(location.search).get('code'); if (/^\d{6}$/.test(linked || '')) codeEl.value = linked;
  codeEl.oninput = () => { codeEl.value = codeEl.value.replace(/\D/g, '').slice(0, 6); };

  // full screen: only allowed straight from a tap, and never pushed on someone who left it
  const de = document.documentElement, icon = needsIcon(), title = cfg.title || cfg.id, isFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let leftFS = false;
  const wide = cfg.orientation === 'landscape', phone = matchMedia('(pointer:coarse)').matches;
  const turn = () => { if (wide) try { screen.orientation.lock('landscape').catch(() => {}); } catch {} };       // Android turns the screen by itself; elsewhere the player does
  const enterFS = () => { if (canFS && !isFS()) try { const r = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' }); r?.then ? r.then(turn, () => {}) : turn(); } catch {} };
  const stayFS = () => { if (wide && phone ? true : !leftFS) enterFS(); };       // landscape games go back to full screen on the next touch
  if (wide) {                                       // cover the game while the phone is upright
    const el = $('.pk-rotate'), upright = () => { el.hidden = innerWidth >= innerHeight; };
    $('.pk-rotate button').hidden = !canFS && !icon; $('.pk-rotate button').onclick = () => { if (icon) return showHowTo(title, wide); leftFS = false; enterFS(); turn(); };
    addEventListener('resize', upright); upright();
  }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { if (!isFS()) leftFS = true; });
  addHowTo($('.pk-head'), title, wide); $('[data-fs]').hidden = !canFS && !icon;       // iPhones get the Home Screen steps instead
  $('[data-fs]').onclick = () => { if (icon) return showHowTo(title, wide); if (isFS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { leftFS = false; enterFS(); } };

  // floating joystick: put a finger down anywhere and drag; the base follows if you drag past its edge
  const R = 56, st = { id: null, cx: 0, cy: 0, x: 0, z: 0 }, touch = $('.pk-touch'), stick = $('.pk-stick'), knob = $('.pk-stick i'), keys = new Set();
  const place = () => { stick.style.transform = `translate(${st.cx}px,${st.cy}px)`; };
  touch.onpointerdown = e => { if (st.id !== null) return; st.id = e.pointerId; try { touch.setPointerCapture(e.pointerId); } catch {} st.cx = e.clientX; st.cy = e.clientY; knob.style.transform = ''; place(); stick.hidden = false; };
  touch.onpointermove = e => {
    if (e.pointerId !== st.id) return;
    let dx = e.clientX - st.cx, dy = e.clientY - st.cy; const l = Math.hypot(dx, dy);
    if (l > R) { st.cx += dx * (1 - R / l); st.cy += dy * (1 - R / l); place(); dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; const live = l > 6; st.x = live ? dx / R : 0; st.z = live ? dy / R : 0;
  };
  touch.onpointerup = touch.onpointercancel = e => { if (e.pointerId !== st.id) return; st.id = null; st.x = st.z = 0; stick.hidden = true; if (e.pointerType === 'touch') stayFS(); };      // browsers only allow full screen when a touch ends
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

  let toastT = 0, bannerKey = ''; const invite = makeInvite($('[data-invite]'), cfg.title || cfg.id);
  $('[data-notice] button').onclick = () => { const u = new URL(location.href); u.searchParams.delete('code'); location.href = u.href; };
  return {
    name() { const n = (nameEl.value.trim() || 'Player').slice(0, 12); try { localStorage.setItem('pk-name', n); } catch {} return n; },
    code: () => codeEl.value,
    status(t, bad) { statusEl.textContent = t; statusEl.classList.toggle('bad', !!bad); },
    busy(b) { $('[data-host]').disabled = $('[data-join]').disabled = $('[data-solo]').disabled = b; $('[data-extra]').inert = b; },
    onHost(f) { $('[data-host]').onclick = () => { enterFS(); f(); }; },
    onJoin(f) { $('[data-join]').onclick = () => { enterFS(); f(); }; codeEl.onkeydown = e => { if (e.key === 'Enter') { enterFS(); f(); } }; },
    onSolo(f) { const b = $('[data-solo]'); b.hidden = !cfg.practice; b.textContent = cfg.practice || ''; b.onclick = () => { enterFS(); f(); }; },
    enter(c, leave) { invite.code(c); $('[data-invite]').hidden = !!leave; $('[data-leave]').hidden = !leave; $('[data-leave]').onclick = leave || null; $('[data-lobby]').hidden = true; $('.pk-top').hidden = touch.hidden = false; document.activeElement?.blur(); },
    net(t, bad) { const n = $('.pk-net'); if (n.textContent !== t) n.textContent = t; n.classList.toggle('bad', !!bad); },
    read(input) {
      let x = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), z = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
      if (st.id !== null) { x = st.x; z = st.z; }
      [input.x, input.z] = clampVec(x, z);
    },
    // Call every frame with { title, text, button, onClick }, or null to hide it.
    banner(b) {
      const key = b ? `${b.title}|${b.text}|${b.button}` : ''; const el = $('.pk-banner');
      if (b) el.querySelector('button').onclick = b.onClick || null;
      if (key === bannerKey) return; bannerKey = key; el.hidden = !b; invite.open(b && b.invite !== false);       // big invite buttons while people wait, icons during play
      if (!b) return;
      el.querySelector('h2').textContent = b.title || ''; el.querySelector('p').textContent = b.text || '';
      const btn = el.querySelector('button'); btn.hidden = !b.button; btn.textContent = b.button || '';
    },
    toast(text, ms = 2200) { const t = $('.pk-toast'); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms); },
    notice(title, text) { $('[data-notice]').hidden = false; $('[data-notice] h1').textContent = title; $('[data-notice] p').textContent = text; },
  };
}
