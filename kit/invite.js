// Room code with "Copy code" and "Share code", for the top left of every game.
// Large, labelled buttons while people are gathering (open), small icons during play. Works without the rest of the kit.
const icon = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const COPY = icon('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>'), SHARE = icon('<path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/>'), DONE = icon('<path d="m4.5 12.5 5 5 10-11"/>');
const CSS = `
.inv{position:relative;display:inline-flex;align-items:center;gap:6px;pointer-events:none;font-size:16px;white-space:nowrap}
.inv-code{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border-radius:12px;background:var(--inv-bg,rgba(15,22,30,.82));font-weight:500}.inv-code b{font-size:18px;letter-spacing:.08em}
.inv-bs{display:flex;gap:6px}
.inv .inv-b{display:flex;align-items:center;justify-content:center;gap:8px;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:12px;background:var(--inv-bg,rgba(15,22,30,.82));color:inherit;font:inherit;font-size:15px;font-weight:700;line-height:1;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.inv .inv-b:active{transform:scale(.95)}.inv .inv-b:focus-visible{outline:3px solid var(--inv-main,#ffd23f);outline-offset:2px}.inv-b svg{flex:none}
.inv-b span{display:none}.inv-say{position:absolute;left:0;top:50px;padding:5px 12px;border-radius:10px;background:var(--inv-main,#ffd23f);color:#1b1b16;font-size:14px;font-weight:700}.inv-say:empty{display:none}
.inv.open .inv-bs{position:absolute;left:0;top:50px}.inv.open .inv-b{width:auto;padding:0 14px 0 11px;background:var(--inv-main,#ffd23f);color:#1b1b16}.inv.open .inv-b span{display:block}
.inv.open .inv-say{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%)}
@media (max-width:900px){.inv:not(.open) .inv-w{display:none}}
@media (orientation:landscape) and (max-height:520px){.inv.open .inv-bs{flex-direction:column}.inv.open .inv-b{justify-content:flex-start}}
@media (max-width:560px){.inv-w{display:none}.inv:not(.open){gap:4px}.inv:not(.open) .inv-bs{gap:4px}.inv:not(.open) .inv-code{padding:0 9px;height:40px}.inv:not(.open) .inv-code b{font-size:16px;letter-spacing:.04em}.inv:not(.open) .inv-b{width:40px;height:40px}}`;

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;user-select:text;-webkit-user-select:text';       // older browsers, and pages without https
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
}

// makeInvite(box, 'My Game') adds it to box. Then call .code('123456') once and .open(true or false) as often as you like.
export function makeInvite(box, title) {
  if (!document.getElementById('inv-css')) { const s = document.createElement('style'); s.id = 'inv-css'; s.textContent = CSS; document.head.prepend(s); }
  const el = document.createElement('div'); el.className = 'inv'; let code = '', timer = 0;
  el.innerHTML = '<div class="inv-code"><span class="inv-w">Room</span><b></b></div><div class="inv-bs"><button type="button" class="inv-b" data-copy></button><button type="button" class="inv-b" data-share></button></div><div class="inv-say" role="status"></div>';
  box.append(el);
  const say = el.querySelector('.inv-say'), cb = el.querySelector('[data-copy]'), sb = el.querySelector('[data-share]');
  const set = (b, ic, text) => { b.innerHTML = `${ic}<span></span>`; b.lastChild.textContent = text; b.setAttribute('aria-label', text); };
  const reset = () => { set(cb, COPY, 'Copy code'); set(sb, SHARE, 'Share code'); say.textContent = ''; }; reset();
  const tell = (b, ok, text) => { reset(); set(b, ok ? DONE : b === cb ? COPY : SHARE, text); say.textContent = text; clearTimeout(timer); timer = setTimeout(reset, 1800); };
  const link = () => { const u = new URL(location.href); u.searchParams.set('code', code); u.searchParams.delete('day'); u.hash = ''; return u.href; };
  const drop = e => { if (e.detail) e.currentTarget.blur(); };              // so the space bar goes back to the game after a click
  cb.onclick = async e => { drop(e); const ok = await copy(code); tell(cb, ok, ok ? 'Code copied' : "Couldn't copy"); };
  sb.onclick = async e => {
    drop(e);
    if (navigator.share) try { await navigator.share({ title, text: `Join my ${title} game! Room code: ${code}`, url: link() }); return; } catch (x) { if (x.name === 'AbortError') return; }       // closed the share menu: nothing to do
    const ok = await copy(link()); tell(sb, ok, ok ? 'Link copied' : "Couldn't share");
  };
  return { el, code(c) { code = String(c); el.querySelector('b').textContent = `${code.slice(0, 3)} ${code.slice(3)}`; }, open(on) { el.classList.toggle('open', !!on); } };
}
