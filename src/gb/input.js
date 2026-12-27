/* Mouse and keyboard plus controller. `I` holds this frame's intent. */
import { T } from './config.js';
let wheel = 0; addEventListener('wheel', e => { wheel += e.deltaY; }, { passive: true });
export const I = { el: 0, lx: 0, ly: 0, rx: 0, ry: 0, sx: 0, mx: 0, mz: 0, fire: false, melee: false, heavy: false, block: false, charge: false, roll: false, kick: false, hold: false, counter: false, cobra: false, back: false, start: false, pause: false, any: false, nx: 0, ny: 0, pad: false, lost: false, /* pressed: keep one foe in the picture (chase.js). 1 = a boss or a captain, 2 = anybody, 0 = not pressed, -1 = turned off in the settings */ lock: 0, ax: 0, az: 0, mouseX: innerWidth / 2, mouseY: innerHeight / 2 };
/* the settings kept here and not in the tuning list: look upside down (0 or 1), how fast the right stick turns the view (1 = as built), picture quality (0 best, 1 balanced, 2 fast) */
export const OPT_DEF = { invert: 0, stick: 1, quality: 0, /* text: 1 = large words. flash: 1 = fewer flashes. calm: 1 = still shots and no shake, on from the start when the computer itself asks for less motion */ /* lock: who the view may be locked onto when he asks for it. 0 = nobody, 1 = bosses and captains, 2 = anybody */ lock: 1, /* hud: 1 = always on the screen. 0 = it goes when nothing is happening. side: 0 = in the corner at the left, 1 = in the middle */ hud: 0, side: 0, text: 0, flash: 0, calm: +!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches }, OPT = { ...OPT_DEF };
/* an older build on the same site writes sq-options back with only the settings it knows. Those it does not know are kept a second time under a name of their own */
const YOUNG = ['hud', 'side'], stored = n => { try { return JSON.parse(localStorage.getItem(n)) || {}; } catch { return {}; /* first run, or a private window */ } }; { const s = { ...stored('sq-options'), ...stored('sq-options-2') }; for (const k in OPT) if (typeof s[k] === 'number') OPT[k] = s[k]; }
export const saveOpt = () => { try { localStorage.setItem('sq-options', JSON.stringify({ ...stored('sq-options'), ...OPT })); localStorage.setItem('sq-options-2', JSON.stringify(Object.fromEntries(YOUNG.map(k => [k, OPT[k]])))); } catch { /* private window */ } };
/* the tuning panel is for making the game, not for playing it: it opens only with ?tune in the address */
const TUNE = new URLSearchParams(location.search).has('tune');
/* the controller he was using went away (flat battery, pulled cable): the next frame asks for a pause, and the pause page says why */
let gone = false; addEventListener('gamepaddisconnected', e => { if (I.pad && e.gamepad?.mapping === 'standard') gone = true; });
const K = new Set(); let mvx = 0, mvy = 0, click = false, edge = {}, prev = {}, firstShot = false, swing = false, boot = false, right = false;
addEventListener('keydown', e => { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; K.add(e.code); edge[e.code] = true; I.pad = false; });
addEventListener('keyup', e => K.delete(e.code));
addEventListener('blur', () => { K.clear(); click = right = false; });
addEventListener('mousemove', e => { I.mouseX = e.clientX; I.mouseY = e.clientY; if (Math.abs(e.movementX) < 400) { mvx += e.movementX; mvy += e.movementY; } if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) I.pad = false; });
addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('#tune,button')) { click = true; firstShot = true; I.pad = false; } if (e.button === 1) { e.preventDefault(); boot = true; I.pad = false; } if (e.button === 2) { swing = right = true; I.pad = false; } });
addEventListener('mouseup', e => { if (e.button === 0) click = false; if (e.button === 2) right = false; });
addEventListener('contextmenu', e => e.preventDefault());
const dz = (x, y, d) => { const l = Math.hypot(x, y); if (l < d) return [0, 0, 0]; const k = Math.min(1, (l - d) / (1 - d - .04)) / l; return [x * k, y * k, l]; };
export function poll() {
  const d = (...c) => c.some(k => K.has(k)); let x = (d('KeyD', 'ArrowRight') ? 1 : 0) - (d('KeyA', 'ArrowLeft') ? 1 : 0), z = (d('KeyS', 'ArrowDown') ? 1 : 0) - (d('KeyW', 'ArrowUp') ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  let fire = click || firstShot, melee = swing || !!edge.KeyF, heavy = !!edge.KeyR, block = d('ShiftLeft', 'KeyC'), charge = d('KeyE'), roll = !!edge.Space, kick = boot || !!edge.KeyQ, start = !!edge.Enter, pause = !!edge.Escape, hold = false, counter = false, cobra = false, back = false; const N = T.combat;
  /* new layout: left click strikes (hold for a heavy), right click counters (hold to guard), F stuns, E bolt, R blast, Q cobra */ if (N) { melee = firstShot; hold = click; counter = swing; block ||= right; kick = boot || !!edge.KeyF; cobra = !!edge.KeyQ; fire = d('KeyE'); charge = d('KeyR'); heavy = false; } I.tab = TUNE && !!edge.F2; I.use = !!edge.KeyE; I.potion = !!edge.Digit1; /* which magic: 2, 3 and 4 pick one (10, 11, 12), the wheel steps through them */ I.el = edge.Digit2 ? 10 : edge.Digit3 ? 11 : edge.Digit4 ? 12 : Math.sign(wheel); wheel = 0; let lock = !!edge.KeyT; I.book = !!(edge.KeyI || edge.Tab); I.tabL = !!edge.KeyQ; I.tabR = !!edge.KeyE; let any = Object.keys(edge).length > 0 || firstShot || swing || boot, nx = Math.sign(Math.round(x)), ny = Math.sign(Math.round(z)); edge = {}; firstShot = swing = boot = false;
  if (gone) { gone = false; I.pad = I.aiming = false; prev = {}; /* not while a menu or the journal is up: there, pause means back */ if (['menu', 'book'].every(n => document.getElementById(n)?.hidden !== false)) pause = I.lost = true; }
  for (const g of navigator.getGamepads?.() || []) {
    if (!g || g.mapping !== 'standard') continue; const b = i => g.buttons[i]?.pressed, hit = i => b(i) && !prev[i]; const [lx, ly, ll] = dz(g.axes[0], g.axes[1], .18), [rx, ry, rl] = dz(g.axes[2], g.axes[3], .24);
    if (ll || rl || g.buttons.some(q => q.pressed)) I.pad = true;
    if (I.pad) { x = lx; z = ly; I.rx = rx; I.ry = ry; if (rl) { const n = Math.hypot(rx, ry); I.ax = rx / n; I.az = ry / n; I.aiming = true; } else I.aiming = false; fire = (g.buttons[7]?.value || 0) > .25; charge = (g.buttons[6]?.value || 0) > .25; block = b(4) || (N && b(3)); hold = N && b(2); }
    any ||= g.buttons.some((q, n) => q.pressed && !prev[n]); ny = (b(13) || ly > .55 ? 1 : 0) - (b(12) || ly < -.55 ? 1 : 0) || ny; nx = (b(15) || lx > .55 ? 1 : 0) - (b(14) || lx < -.55 ? 1 : 0) || nx;
    if (N) { melee ||= hit(2); counter ||= hit(3); kick ||= hit(1); roll ||= hit(0); cobra ||= hit(5); } else { melee ||= hit(5); heavy ||= hit(2); roll ||= hit(1); kick ||= hit(3); }
    I.use ||= hit(0); I.potion ||= hit(12); I.el = hit(15) ? 1 : hit(14) ? -1 : I.el; /* a click of the right stick: nothing else uses it */ lock ||= hit(11); I.book ||= hit(8); I.tabL ||= hit(4); I.tabR ||= hit(5); back ||= hit(1); start ||= hit(0); pause ||= hit(9); prev = Object.fromEntries(g.buttons.map((q, i) => [i, q.pressed])); break;
  }
  I.lock = OPT.lock > 0 ? lock ? OPT.lock : 0 : -1; I.lx = mvx; I.ly = mvy; mvx = mvy = 0; I.sx = I.pad ? x : 0; if (!I.pad) I.rx = I.ry = 0;
  /* the camera squares the stick, so the square root here makes the setting plain: 200% turns twice as fast */ if (OPT.stick !== 1) { const k = Math.sqrt(OPT.stick); I.rx *= k; I.ry *= k; } if (OPT.invert) { I.ly = -I.ly; I.ry = -I.ry; }
  Object.assign(I, { mx: x, mz: z, fire, melee, heavy, block, charge, roll, kick, hold, counter, cobra, back, start, pause, any, nx, ny });
}
/* the controller shakes: heavy is the deep motor, light the fast one, 0 to 1. Only for whoever is playing on a controller, and off when the setting is 0 */
let shakeEnd = 0, shakeBig = 0;
export function rumble(heavy, light, ms) {
  if (!I.pad || !(T.rumble > 0)) return; const now = performance.now(), big = heavy + light; if (now < shakeEnd && big < shakeBig) return; shakeEnd = now + ms; shakeBig = big;
  for (const g of navigator.getGamepads?.() || []) { const v = g?.connected && g.vibrationActuator; if (v?.playEffect) { v.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, heavy * T.rumble), weakMagnitude: Math.min(1, light * T.rumble) })?.catch?.(() => {}); return; } }
}
