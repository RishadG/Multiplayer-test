// Full screen on iPhone. Safari there refuses full screen for web pages, so the game has to be opened from a Home Screen icon.
// This shows how, and only on phones that need it. It also gives every game --sl, --sr, --st and --sb: the space taken by the notch and home bar.
const de = document.documentElement;
export const canFS = !!(de.requestFullscreen || de.webkitRequestFullscreen);
export const isApp = () => navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
export const needsIcon = () => !canFS && !isApp() && /iPhone|iPod|iPad/.test(navigator.userAgent);
export const notch = side => parseFloat(getComputedStyle(de).getPropertyValue('--s' + side)) || 0;      // 'l', 'r', 't' or 'b'

const css = document.createElement('style');
css.textContent = `
:root{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)}
.hs{position:fixed;inset:0;z-index:60;display:grid;place-items:center;overflow:auto;padding:12px calc(12px + var(--sr)) calc(12px + var(--sb)) calc(12px + var(--sl));background:rgba(8,14,18,.82);touch-action:auto;color:#f6f4ec;font-size:16px;line-height:1.35}
.hs *{box-sizing:border-box}.hs-in{width:min(560px,100%);padding:18px 20px;border-radius:18px;background:#1b2a30}
.hs h2{margin:0 0 4px;font-size:22px;line-height:1.2;color:#ffd23f}.hs p{margin:0;color:#b9c6c6;font-size:15px}
.hs ol{margin:12px 0;padding:0;list-style:none;display:grid;gap:10px}.hs li{display:flex;gap:12px;align-items:center}.hs li svg{flex:none;width:34px;height:34px;padding:6px;border-radius:9px;background:#2d424a;color:#fff}
.hs .hs-x{display:block;width:100%;height:48px;margin-top:14px;border:0;border-radius:12px;background:#ffd23f;color:#1b1b16;font:inherit;font-weight:700}
.hs-open{display:inline-flex;align-items:center;gap:7px;height:44px!important;padding:0 14px!important;border:0;border-radius:12px;background:#ffd23f!important;color:#1b1b16!important;font:inherit;font-size:15px!important;font-weight:700!important;white-space:nowrap}.hs-open svg{flex:none;width:18px!important;height:18px!important;margin:0!important;border-radius:0!important}
@media (max-height:430px) and (orientation:landscape){.hs-in{padding:12px 18px;width:min(640px,100%)}.hs ol{margin:8px 0;gap:6px}.hs li svg{width:28px;height:28px;padding:5px}.hs li{font-size:15px}.hs .hs-x{height:44px;margin-top:8px}}`;
document.head.prepend(css);
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const FS_ICON = svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');

export function showHowTo(title, wide) {
  if (document.querySelector('.hs')) return;
  const code = new URLSearchParams(location.search).get('code'), el = document.createElement('div'); el.className = 'hs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'hs-t');
  el.innerHTML = `<div class="hs-in"><h2 id="hs-t">Full screen on iPhone</h2><p>iPhones only allow this from a Home Screen icon. You do it once.</p><ol>
<li>${svg('<path d="M12 15V3m0 0L8 7m4-4 4 4"/><path d="M8 11H6v10h12V11h-2"/>')}<span>Tap <b>Share</b> in your browser. If you can't see it, tap <b>•••</b> first.</span></li>
<li>${svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>')}<span>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</span></li>
<li>${svg('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>')}<span>Open <b class="hs-n"></b> from the new icon${wide ? ' while holding the phone <b>upright</b>, then turn it sideways' : ''}.</span></li></ol>
<p class="hs-c" hidden></p><button type="button" class="hs-x">Got it</button></div>`;
  el.querySelector('.hs-n').textContent = title; if (/^\d{6}$/.test(code || '')) { const c = el.querySelector('.hs-c'); c.hidden = false; c.textContent = `To join your friend, type ${code.slice(0, 3)} ${code.slice(3)} there.`; }
  const close = () => { el.remove(); removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') close(); }; addEventListener('keydown', esc);
  el.onclick = e => { if (e.target === el) close(); }; el.querySelector('.hs-x').onclick = close; document.body.append(el); el.querySelector('.hs-x').focus({ preventScroll: true });
}
// Puts a "Full screen" button in box, on iPhones that need the icon and nowhere else.
export function addHowTo(box, title, wide) {
  if (!needsIcon()) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'hs-open'; b.innerHTML = FS_ICON.replace('<svg', '<svg width="18" height="18"') + 'Full screen'; b.onclick = () => showHowTo(title, wide); box.append(b);
}
