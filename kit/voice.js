// Voice chat for Party Kit games. Voices go straight from player to player, never through a server, and nothing is connected until somebody turns their mic on.
// Whoever turns a mic on calls everyone else in the room; the others only listen on that call. So two people talking is two calls, one each way.
//   const voice = makeVoice(game);  voice.setMic(true)  voice.setSpeaker(false)  voice.talking(playerId)
const REST = 20000;              // a muted mic is let go completely after this long, so the phone's recording light goes out
const TALK = .012, HANG = 350;   // how loud counts as talking, and how long the sign stays lit between words

export function makeVoice(game, { onChange = () => {}, onProblem = () => {} } = {}) {
  const out = new Map(), inn = new Map(), heard = new Map(), waiting = new Set();      // calls I make, calls I answer, when each player last spoke, calls from people not on the list yet
  let peer = null, mic = null, want = false, asking = false, speaker = true, restT = 0, ears = null, level = null;
  try { speaker = localStorage.getItem('pk-voice') !== '0'; } catch {}
  const track = () => mic?.getAudioTracks()[0], live = () => game.role === 'host' || game.role === 'client', sender = c => c.peerConnection?.getSenders?.().find(s => s.pkVoice || s.track?.kind === 'audio');

  // ---------- my mic ----------
  async function open() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotSupportedError' });
    const got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (!want || !live()) { got.getTracks().forEach(t => t.stop()); return; }      // changed their mind while the phone was asking
    mic = got; const t = track(); t.onended = () => { if (mic === got) { mic = null; want = false; quiet(); onChange(); } };      // unplugged, or taken away by the phone
    for (const c of out.values()) sender(c)?.replaceTrack(t).catch(() => {});
    try { ears ||= new (window.AudioContext || window.webkitAudioContext)(); ears.resume?.(); const a = ears.createAnalyser(), src = ears.createMediaStreamSource(got); a.fftSize = 512; src.connect(a); level = { a, src, buf: new Float32Array(512) }; } catch { level = null; }
  }
  function quiet() { level?.src.disconnect(); level = null; heard.delete(game.myId); }
  function release() { clearTimeout(restT); if (!mic) return; const m = mic; mic = null; quiet(); for (const c of out.values()) { const s = sender(c); if (s) { s.pkVoice = true; s.replaceTrack(null).catch(() => {}); } } m.getTracks().forEach(t => t.stop()); }
  async function setMic(on) {
    want = !!on; clearTimeout(restT);
    if (!want) { if (track()) track().enabled = false; heard.delete(game.myId); restT = setTimeout(release, REST); return onChange(); }
    if (track()) { track().enabled = true; onChange(); return sync(); }
    if (asking) return; asking = true; onChange();
    try { await open(); } catch (e) { want = false; onProblem({ NotAllowedError: 'blocked', SecurityError: 'blocked', NotFoundError: 'none', NotReadableError: 'busy' }[e.name] || 'unsupported'); }
    asking = false; onChange(); sync();
  }

  // ---------- calls ----------
  function hang(map, id) { const c = map.get(id); if (!c) return; map.delete(id); try { c.close(); } catch {} if (c.pkAudio) { c.pkAudio.srcObject = null; c.pkAudio.remove(); } if (map === inn) heard.delete(id); }
  function answer(c) {
    hang(inn, c.peer); inn.set(c.peer, c);
    c.on('stream', s => { if (c.pkAudio) return; const a = c.pkAudio = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.muted = !speaker; a.srcObject = s; a.hidden = true; document.body.append(a); a.play().catch(() => {}); });
    const gone = () => { if (inn.get(c.peer) === c) hang(inn, c.peer); }; c.on('close', gone); c.on('error', gone); c.answer();      // answers without sending anything back
  }
  function attach(p) {
    peer = p; peer.on('call', c => {      // only people in this room get through
      if (game.players.has(c.peer)) return answer(c); waiting.add(c); setTimeout(() => { if (waiting.delete(c)) try { c.close(); } catch {} }, 6000);
    });
  }
  function call(id) {
    const c = peer.call(id, mic, { metadata: { voice: 1 } }); if (!c) return; c.pkAt = performance.now(); out.set(id, c);
    const gone = () => { if (out.get(id) === c) { hang(out, id); } }; c.on('close', gone); c.on('error', gone);
  }
  function sync() {
    if (game.peer && game.peer !== peer) attach(game.peer);
    if (!live()) { if (mic || out.size || inn.size) { want = false; release(); for (const m of [out, inn]) for (const id of [...m.keys()]) hang(m, id); onChange(); } return; }
    if (!peer || game.solo) return;
    if (peer.disconnected && !peer.destroyed && game.role === 'client') { try { peer.reconnect(); } catch {} return; }      // a guest must stay reachable for new calls; the kit already does this for the host
    for (const c of waiting) if (game.players.has(c.peer)) { waiting.delete(c); answer(c); }
    for (const m of [out, inn]) for (const id of [...m.keys()]) if (!game.players.has(id)) hang(m, id);
    for (const [id, c] of out) if (c.peerConnection?.connectionState === 'failed' || !['connected', 'connecting'].includes(c.peerConnection?.connectionState) && performance.now() - c.pkAt > 10000) hang(out, id);      // never got through: try again
    if (mic) for (const id of game.players.keys()) if (id !== game.myId && !out.has(id)) call(id);
  }
  function listen() {
    const now = performance.now();
    if (level && want) { level.a.getFloatTimeDomainData(level.buf); let s = 0; for (const v of level.buf) s += v * v; if (Math.sqrt(s / 512) > TALK) heard.set(game.myId, now); }
    for (const [id, c] of inn) { const r = c.peerConnection?.getReceivers?.().find(x => x.track?.kind === 'audio'), l = r?.getSynchronizationSources?.()[0]; if (l && l.rtpTimestamp !== c.pkLast) { c.pkLast = l.rtpTimestamp; if (l.audioLevel > TALK) heard.set(id, now); } }
  }
  setInterval(sync, 1000); setInterval(listen, 100);
  addEventListener('pointerup', () => { ears?.resume?.(); for (const c of inn.values()) if (c.pkAudio?.paused) c.pkAudio.play().catch(() => {}); });      // some phones only start sound on a touch
  addEventListener('pagehide', release);
  return {
    get mic() { return want && !!mic; }, get asking() { return asking; }, get speaker() { return speaker; }, setMic,
    setSpeaker(on) { speaker = !!on; try { localStorage.setItem('pk-voice', on ? '1' : '0'); } catch {} for (const c of inn.values()) if (c.pkAudio) c.pkAudio.muted = !on; onChange(); },
    talking: id => performance.now() - (heard.get(id) ?? -1e9) < HANG,
    get links() { return { out: [...out.values()].filter(c => c.peerConnection?.connectionState === 'connected').length, inn: [...inn.values()].filter(c => c.pkAudio && !c.pkAudio.paused).length }; },      // for tests
  };
}
