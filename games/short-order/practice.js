// Practice: a solo lesson in walking, taking an order, making a cheese sandwich, serving it and washing up. Nobody gets impatient and nothing can be lost.
import * as R from './rules.js';

export const SPOT = { x: 4.5, z: 2.5 }, STEPS = 11;                 // where the first step asks you to walk
const SANDWICH = R.SLICED | R.CHEESE, DONE = SANDWICH | R.PLATE;

// What to do next, worked out from the kitchen as it is now, so a detour or a mistake never breaks the lesson.
// Returns { n: step number, say, id: what to walk to, or undefined, b: 'grab' or 'work' }.
export function lesson(s, p) {
  const kind = k => s.stations.find(b => b.kind === k), board = kind(R.BOARD), sink = kind(R.SINK), rack = kind(R.RACK), bread = kind(R.BREADBOX), cheese = kind(R.CHEESEBOX), hold = p.item;
  const lying = f => s.stations.find(b => b.item && f(b.item)), table = st => s.tables.find(t => t.st === st), go = (n, say, at, b = 'grab') => ({ n, say, id: at?.id, b }), atTable = (n, say, t) => ({ n, say, id: R.TABLE + t.id, b: 'grab' });
  // things that are in the way
  const tidy = () => hold === R.BREAD ? go(3, 'Put the bread back in its crate', bread) : hold === R.CHEESE ? go(7, 'Put the cheese back for now', cheese) : hold === R.PLATE ? go(8, 'Put the plate back for now', rack) : go(3, 'Throw this in the bin', kind(R.BIN));
  // washing up
  if (hold === R.DIRTY) return go(10, 'Carry the plate to the sink', sink);
  const eaten = table(R.CLEAR); if (eaten) return hold ? tidy() : atTable(10, 'Collect the dirty plate', eaten);
  const order = table(R.ORDER); if (order) return atTable(2, 'Take the order', order);
  const food = table(R.FOOD);
  if (!food) {
    if (sink.n) return go(11, 'Wash the plate', sink, 'work');
    const left = lying(i => i === R.DIRTY); if (left && !hold) return go(10, 'Pick the dirty plate up again', left);
    return s.served ? table(R.EAT) ? { n: 9, say: 'Delicious! Let them eat' } : null : { n: 2, say: 'Here comes your first customer' };
  }
  // making the sandwich: first with what I hold…
  if (R.recipeOf(hold) === 0) return atTable(9, 'Serve the sandwich', food);
  if (hold === SANDWICH) { const plate = rack.n ? rack : lying(i => i === R.PLATE); return go(8, 'Put it on a plate', plate); }
  if (hold === R.SLICED || hold === (R.SLICED | R.PLATE)) return go(7, 'Add some cheese', cheese);
  const sliced = lying(i => i === R.SLICED || i === (R.SLICED | R.PLATE));
  if (hold === R.BREAD) return board.item ? tidy() : go(4, 'Put the bread on the chopping board', board);
  if (hold === R.CHEESE && sliced) return go(7, 'Add the cheese to the bread', sliced);
  if (hold === R.PLATE) { const b = lying(i => i === SANDWICH || i === R.SLICED); return b ? go(8, 'Pick it up with the plate', b) : tidy(); }
  if (hold === (R.PLATE | R.CHEESE)) { const b = lying(i => i === R.SLICED); return b ? go(8, 'Pick the bread up with the plate', b) : tidy(); }
  if (hold) return tidy();
  // …then with empty hands
  const ready = lying(i => i === DONE); if (ready) return go(9, 'Pick up the finished sandwich', ready);
  const made = lying(i => i === SANDWICH); if (made) return go(8, 'Pick up the sandwich', made);
  if (sliced) return go(6, 'Pick up the sliced bread', sliced);
  if (board.item === R.BREAD) return go(5, 'Chop the bread', board, 'work');
  if (board.item) return go(4, 'Clear the chopping board', board);
  const loaf = lying(i => i === R.BREAD); if (loaf) return go(3, 'Pick up the bread', loaf);
  return go(3, 'Take some bread', bread);
}

const CSS = `
.practice #hud,.lesson #recipe{display:none}
#teach{position:fixed;z-index:8;top:calc(8px + var(--st));left:calc(50% + 34px + var(--sl)*.5);transform:translateX(-50%);width:min(470px,calc(100vw - 352px - var(--sl) - var(--sr)));min-height:58px;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:14px;background:var(--cream);color:var(--dark);line-height:1.15;pointer-events:none;box-shadow:0 3px 0 rgba(0,0,0,.25);overflow:hidden}
#teach .ico{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#f0a91b;color:#fff}#teach .ico svg{width:25px;height:25px}#teach .ico.grab{background:#1f9d6b}#teach .ico.work{background:#e8562f}
#teach .tx{flex:1;min-width:0}#teach b{display:block;font-size:18px;font-weight:800}#teach .how{font-size:14px;font-weight:600;color:#4c6965}#teach .how em{font-style:normal;font-weight:800;color:#157a50}#teach .how em.work{color:#b83d19}
#teach .pr{position:absolute;left:0;bottom:0;height:4px;background:#1f9d6b;transition:width .3s}
#teach.pop{animation:teach .3s ease-out}@keyframes teach{40%{transform:translateX(-50%) scale(1.05)}}
#arrow{position:fixed;left:0;top:0;z-index:5;width:44px;height:44px;margin:-44px 0 0 -22px;pointer-events:none}#arrow svg{display:block;width:44px;height:44px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35));animation:nudge .5s infinite alternate ease-in-out}@keyframes nudge{to{transform:translateY(9px)}}
#arrow i{display:block;transform-origin:22px 22px}
.btn.teach{opacity:1;animation:teachb .55s infinite alternate}@keyframes teachb{to{box-shadow:0 5px 0 rgba(0,0,0,.3),0 0 0 9px rgba(255,201,74,.85)}}
#drag{position:fixed;z-index:6;left:calc(24vw + var(--sl)*.5);bottom:15vh;width:120px;height:120px;border-radius:50%;border:3px solid rgba(255,248,234,.85);background:rgba(23,57,58,.4);pointer-events:none}#drag i{position:absolute;left:33px;top:33px;width:48px;height:48px;border:3px solid #fff;border-radius:50%;background:#ffc94a;animation:drag 1.5s infinite ease-in-out}@keyframes drag{0%,15%{transform:none}60%,85%{transform:translateX(38px)}100%{transform:none}}
#drag.keys{display:none}
#learned{position:fixed;inset:0;z-index:13;display:grid;place-items:center;overflow:auto;padding:10px calc(12px + var(--sr)) max(10px,var(--sb)) calc(12px + var(--sl));background:rgba(15,38,39,.82);touch-action:auto}
#learned>div{width:min(560px,100%);box-sizing:border-box;padding:18px 22px;border-radius:18px;background:var(--cream);color:var(--dark)}#learned h2{margin:0;font-size:28px;line-height:1.1;color:#157a50}#learned p{margin:4px 0 0;font-size:16px;line-height:1.3;font-weight:600}
#learned ul{margin:10px 0 14px;padding:0;list-style:none;display:grid;gap:7px}#learned li{display:flex;gap:10px;align-items:center;font-size:16px;line-height:1.25;font-weight:600}#learned li svg{flex:none;width:28px;height:28px}
#learned .row{display:flex;gap:10px}#learned button{flex:1;height:50px;border:0;border-radius:13px;font:800 17px/1 'Baloo 2',system-ui,sans-serif;color:#fff;background:#2f6fae}#learned button.main{background:#1f9d6b}
@media (max-width:760px){#teach b{font-size:16px}#teach .how{font-size:13px}#teach .ico{width:34px;height:34px}}
@media (prefers-reduced-motion:reduce){#arrow svg,.btn.teach,#drag i,#teach.pop{animation:none}.btn.teach{box-shadow:0 0 0 7px #ffc94a}}`;
const FOOT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v24M4 16h24M12 8l4-4 4 4M12 24l4 4 4-4M8 12l-4 4 4 4M24 12l4 4-4 4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// project(x, y, z) gives screen pixels; ring(pos) marks a place on the floor, or hides the mark.
export function makePractice(api, { ICON, project, ring, sound }) {
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css); document.body.classList.add('practice', 'lesson');
  const add = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.append(e); return e; }, touch = matchMedia('(pointer:coarse)').matches;
  const card = add('teach', '<span class="ico"></span><div class="tx"><b role="status"></b><span class="how"></span></div><i class="pr"></i>'), arrow = add('arrow', '<i><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 38 5 19h10V5h14v14h10z" fill="#ffc94a" stroke="#17393a" stroke-width="3" stroke-linejoin="round"/></svg></i>'), drag = add('drag', '<i></i>');
  const ico = card.querySelector('.ico'), title = card.querySelector('b'), how = card.querySelector('.how'), bar = card.querySelector('.pr'); card.append(document.getElementById('mute')); document.getElementById('mute').style.pointerEvents = 'auto'; if (!touch) drag.classList.add('keys');
  let stage = 'walk', most = 1, last = '', lastIco = '', praise = 0;
  R.startPractice(api.state, api.players);
  const put = (el, html) => { if (el.html !== html) { el.html = html; el.innerHTML = html; } };
  const show = (say, sub, icon, cls, n) => { if (title.textContent !== say) { title.textContent = say; card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); } put(how, sub); if (lastIco !== icon + cls) { lastIco = icon + cls; ico.className = 'ico ' + cls; ico.innerHTML = icon; } most = Math.max(most, n); bar.style.width = `${(most - 1) / STEPS * 100}%`; };
  function finish() {
    stage = 'done'; bar.style.width = '100%'; sound('dayend'); card.hidden = true;
    const box = add('learned', `<div role="dialog" aria-modal="true" aria-labelledby="ln-t"><h2 id="ln-t">You're ready to cook!</h2><p>That's the whole job: order, chop, plate, serve, wash. In a real game:</p><ul>
<li>${ICON.call}<span>The bar over each customer runs down. Reach them before it empties.</span></li><li>${ICON.heart}<span>A customer who gives up costs a heart. You start with three.</span></li><li>${ICON.people}<span>Between days, spend your coins on new gear and move the kitchen around.</span></li></ul>
<div class="row"><button type="button" data-more>Keep practising</button><button type="button" class="main" data-back>Back to start</button></div></div>`);
    box.querySelector('[data-back]').onclick = () => api.leave(); box.querySelector('[data-more]').onclick = () => { box.remove(); card.hidden = false; stage = 'free'; api.state.practice = 2; document.body.classList.remove('lesson'); sound('open'); };
  }
  function point(at, y, side) {                  // an arrow over the place to go, or at the edge of the screen pointing towards it
    arrow.hidden = !at; ring(at); if (!at) return;
    const [x, z] = project(at.x, y, at.z), W = innerWidth, H = innerHeight, l = 40, px = Math.max(l, Math.min(W - 150, x)), py = Math.max(120, Math.min(H - 14, z)), off = x < l - 25 || x > W - 40 || z > H + 30 || z < 40;
    arrow.style.transform = `translate(${Math.round(px - (side && !off ? 50 : 0))}px,${Math.round(py)}px)`; arrow.firstChild.style.transform = off ? `rotate(${Math.atan2(z - py, x - px) - Math.PI / 2}rad)` : side ? 'rotate(-45deg)' : '';       // beside a table, so the customer's bubble stays visible
  }
  return {
    get stage() { return stage; }, get busy() { return stage === 'done'; },
    frame(aim) {
      const s = api.state, p = api.me, grabB = document.getElementById('grab'), workB = document.getElementById('work'); let glow = '';
      if (!p) return;
      drag.hidden = stage !== 'walk' || !!(api.input.x || api.input.z);
      if (stage === 'walk') {
        show('Walk to the glowing spot', touch ? 'Put your thumb anywhere on the screen and drag.' : 'Use the arrow keys or W, A, S, D.', FOOT, '', 1); point(SPOT, 0.5);
        if (Math.hypot(p.x - SPOT.x, p.z - SPOT.z) < 0.65) { stage = 'cook'; sound('sat'); R.callCustomer(s); }
      } else if (stage === 'cook') {
        const l = lesson(s, p); if (!l) { point(null); finish(); return; }
        if (last !== l.say) { if (last && l.n > most) sound('sat'); last = l.say; }
        const at = l.id === undefined ? null : R.targetPos(l.id, s), btn = l.b === 'work' ? 'orange' : 'green', key = l.b === 'work' ? 'E' : 'the space bar', c = l.b === 'work' ? ' class="work"' : '';
        const what = at && aim === l.id ? l.b === 'work' ? R.workPlan(p, aim, s) : R.grabPlan(p, aim, s)?.label : null, close = at && Math.hypot(at.x - p.x, at.z - p.z) < (l.id >= R.TABLE ? 1.9 : 1.25);
        const sub = !at ? l.n === 2 ? 'They will sit down and wave when ready to order.' : 'Pick up the plate when they have gone.' : p.work ? 'Stand still until the ring is full.' : what ? `${touch ? 'Tap the' : 'Press'} <em${c}>${touch ? `${btn} ${what}` : key}</em>${touch ? ' button' : ''}${l.b === 'work' ? ' once' : ''}.` : close ? 'Walk right up to it, so it lights up.' : 'Follow the yellow arrow.';
        show(l.say, sub, l.b === 'work' ? (l.n === 11 ? ICON.wash : ICON.knife) : at ? ICON.hand : ICON.seat, at ? l.b : '', l.n);
        point(p.work ? null : at, l.id >= R.TABLE ? 1.5 : 1.75, l.id >= R.TABLE); if (what) arrow.hidden = true; if (what && !p.work) glow = l.b;
      } else if (stage === 'free') { show('Free practice', `Nobody gets impatient here. Served so far: ${s.served}`, ICON.people.replace('#17393a', '#fff'), '', STEPS + 1); point(null); }
      grabB.classList.toggle('teach', glow === 'grab'); workB.classList.toggle('teach', glow === 'work');
    },
  };
}
