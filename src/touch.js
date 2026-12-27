/* Snakey Quest touch controls.
   The screen acts as a controller: this file hands the game a standard gamepad driven by an on-screen stick, a look area and buttons,
   so no game code changes. Load it before src/gb/main.js. Button numbers follow the new combat's controller layout: one strike button, counter, stun, dodge. */
(() => {
  const ua = navigator.userAgent, touch = /iPhone|iPad|iPod|Android/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) || matchMedia('(pointer:coarse)').matches;
  if (!touch || /showcase/.test(location.hash)) return;
  const real = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [], N = 17;
  const P = { id: 'Touch Controls', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: N }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null };
  const press = (i, on) => { const b = P.buttons[i]; b.pressed = b.touched = on; b.value = on ? 1 : 0; P.timestamp = performance.now() };
  const taps = {}; /* a tap shorter than a frame is held for 60 ms, so the game always sees it */
  const down = i => { clearTimeout(taps[i]); press(i, true); P.buttons[i].t = performance.now() }, up = i => { const left = 60 - (performance.now() - (P.buttons[i].t || 0)); taps[i] = setTimeout(() => press(i, false), Math.max(0, left)) };
  /* a real controller wins while one is in use */
  let padT = -1e9; navigator.getGamepads = () => { const g = [...real()].filter(q => q && q.connected && q.mapping === 'standard'); if (g.some(q => q.buttons.some(b => b.pressed) || q.axes.some(v => Math.abs(v) > .4))) padT = performance.now(); const on = performance.now() - padT < 5000; root.classList.toggle('off', on); return on ? g : [P] };
  const css = document.createElement('style'); css.textContent = `
#tc{position:fixed;inset:0;z-index:4;display:none;touch-action:none;-webkit-user-select:none;user-select:none}body.play #tc{display:block}#tc.off{display:none!important}
#tc .s{position:absolute;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;border:2px solid #e9c98a88;background:#120c1866;pointer-events:none;opacity:.7}#tc .s.on{opacity:1}
#tc .s i{position:absolute;left:36px;top:36px;width:48px;height:48px;border-radius:50%;background:#e9c98acc}
#tc .b{position:absolute;width:66px;height:66px;border-radius:50%;border:2px solid #e9c98aaa;background:#120c18b8;color:#f6e6c4;font:700 13px/1.05 Cinzel,Georgia,serif;display:grid;place-items:center;text-align:center;padding:0}
#tc .b.on{background:#e9c98a;color:#1a1020}#tc .sm{font-size:10px}#tc .big{width:86px;height:86px;font-size:15px}#tc .p{width:46px;height:46px;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));border-radius:10px;font-size:10px}#tc .k{margin-right:56px}#tc .h{margin-right:112px}
body:has(#els[style*="none"]) #tc [data-i="15"]{display:none} /* until he knows a second kind of magic */
/* menus: the key and controller table does not fit a phone and is no help on touch */
html:not(.x) body:has(#tc:not(.off)) #life{top:max(12px,env(safe-area-inset-top))!important;bottom:auto!important;left:max(14px,env(safe-area-inset-left))!important;transform:scale(.62);transform-origin:0 0} /* off the thumb stick */
#mb table{display:none!important}#mb:has(table)::before{content:'Left thumb moves. Drag on the right side to look and aim. Tap Strike to hit, hold it for a heavy blow. Press Counter when the sign shows over a foe. Tap Strike by a glowing foe for an execution.';display:block;max-width:560px;margin:0 auto 10px;padding:0 16px}body.pad #go::before,body.pad #go2::before{content:none!important}`;
  const root = document.createElement('div'); root.id = 'tc'; root.innerHTML = '<div class="s"><i></i></div>';
  /* [button, label, right, bottom, class]: the thumb rests on Strike, everything else is an arc round it */
  const B = [[2, 'Strike', 20, 20, 'big'], [0, 'Dodge / Use', 116, 14, ''], [7, 'Bolt', 190, 14, ''], [15, 'Element', 182, 86, 'sm'], [3, 'Counter', 108, 88, ''], [1, 'Stun', 22, 116, ''], [6, 'Explosion', 96, 162, 'sm'], [5, 'Cobra', 22, 190, ''], [9, 'II', 0, 0, 'p'], [8, 'Book', 0, 0, 'p k'], [12, 'Potion', 0, 0, 'p h']];
  for (const [i, t, r, b, c] of B) { const e = document.createElement('div'); e.className = 'b ' + c; e.dataset.i = i; e.textContent = t; if (c[0] !== 'p') { e.style.right = `calc(max(0px,env(safe-area-inset-right)) + ${r}px)`; e.style.bottom = `calc(max(0px,env(safe-area-inset-bottom)) + ${b}px)` } root.append(e) }
  const st = root.firstChild, kn = st.firstChild, F = new Map(), home = () => { st.style.left = 'calc(max(0px,env(safe-area-inset-left)) + 100px)'; st.style.top = 'calc(100% - 96px)'; st.classList.remove('on'); kn.style.transform = '' }; home();
  root.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const b = t.target.closest('.b'); if (b) { F.set(t.identifier, { b }); b.classList.add('on'); down(+b.dataset.i); continue }
    const left = t.clientX < innerWidth * .42, used = [...F.values()].some(f => !f.b && f.left === left); if (used) continue; F.set(t.identifier, { left, x: t.clientX, y: t.clientY }); if (left) { st.style.left = t.clientX + 'px'; st.style.top = t.clientY + 'px'; st.classList.add('on') } } }, { passive: false });
  root.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const f = F.get(t.identifier); if (!f || f.b) continue; let dx = (t.clientX - f.x) / (f.left ? 50 : 70), dy = (t.clientY - f.y) / (f.left ? 50 : 70); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l } const k = f.left ? 0 : 2; P.axes[k] = dx; P.axes[k + 1] = dy; P.timestamp = performance.now(); if (f.left) kn.style.transform = `translate(${dx * 40}px,${dy * 40}px)` } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { const f = F.get(t.identifier); if (!f) continue; F.delete(t.identifier); if (f.b) { f.b.classList.remove('on'); up(+f.b.dataset.i) } else { const k = f.left ? 0 : 2; P.axes[k] = P.axes[k + 1] = 0; if (f.left) home() } } }; root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
  press(16, true); /* the unused Home button stays down, so the game keeps its controller aim help and never asks for the mouse */
  const add = () => { document.head.append(css); document.body.append(root); new MutationObserver(() => { if (document.body.classList.contains('play')) return; F.clear(); P.axes.fill(0); for (let i = 0; i < 16; i++) press(i, false); root.querySelectorAll('.on').forEach(x => x.classList.remove('on')); home() }).observe(document.body, { attributes: true, attributeFilter: ['class'] }) };
  document.body ? add() : addEventListener('DOMContentLoaded', add);
})();
