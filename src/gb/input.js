/* Mouse and keyboard plus controller. `I` holds this frame's intent. */
export const I = { lx: 0, ly: 0, rx: 0, ry: 0, sx: 0, mx: 0, mz: 0, fire: false, melee: false, heavy: false, block: false, charge: false, roll: false, kick: false, start: false, pause: false, pad: false, ax: 0, az: 0, mouseX: innerWidth / 2, mouseY: innerHeight / 2 };
const K = new Set(); let mvx = 0, mvy = 0, click = false, edge = {}, prev = {}, firstShot = false, swing = false, boot = false;
addEventListener('keydown', e => { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; K.add(e.code); edge[e.code] = true; I.pad = false; });
addEventListener('keyup', e => K.delete(e.code));
addEventListener('blur', () => { K.clear(); click = false; });
addEventListener('mousemove', e => { I.mouseX = e.clientX; I.mouseY = e.clientY; if (Math.abs(e.movementX) < 400) { mvx += e.movementX; mvy += e.movementY; } if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) I.pad = false; });
addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('#tune,button')) { click = true; firstShot = true; I.pad = false; } if (e.button === 1) { e.preventDefault(); boot = true; I.pad = false; } if (e.button === 2) { swing = true; I.pad = false; } });
addEventListener('mouseup', e => { if (e.button === 0) click = false; });
addEventListener('contextmenu', e => e.preventDefault());
const dz = (x, y, d) => { const l = Math.hypot(x, y); if (l < d) return [0, 0, 0]; const k = Math.min(1, (l - d) / (1 - d - .04)) / l; return [x * k, y * k, l]; };
export function poll() {
  const d = (...c) => c.some(k => K.has(k)); let x = (d('KeyD', 'ArrowRight') ? 1 : 0) - (d('KeyA', 'ArrowLeft') ? 1 : 0), z = (d('KeyS', 'ArrowDown') ? 1 : 0) - (d('KeyW', 'ArrowUp') ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  let fire = click || firstShot, melee = swing || !!edge.KeyF, heavy = !!edge.KeyR, block = d('ShiftLeft', 'KeyC'), charge = d('KeyE'), roll = !!edge.Space, kick = boot || !!edge.KeyQ, start = !!edge.Enter, pause = !!edge.Escape; I.tab = !!edge.Tab; edge = {}; firstShot = swing = boot = false;
  for (const g of navigator.getGamepads?.() || []) {
    if (!g || g.mapping !== 'standard') continue; const b = i => g.buttons[i]?.pressed, hit = i => b(i) && !prev[i]; const [lx, ly, ll] = dz(g.axes[0], g.axes[1], .18), [rx, ry, rl] = dz(g.axes[2], g.axes[3], .24);
    if (ll || rl || g.buttons.some(q => q.pressed)) I.pad = true;
    if (I.pad) { x = lx; z = ly; I.rx = rx; I.ry = ry; if (rl) { const n = Math.hypot(rx, ry); I.ax = rx / n; I.az = ry / n; I.aiming = true; } else I.aiming = false; fire = (g.buttons[7]?.value || 0) > .25; charge = (g.buttons[6]?.value || 0) > .25; block = b(4); }
    melee ||= hit(5); heavy ||= hit(2); roll ||= hit(1); kick ||= hit(3); start ||= hit(0); pause ||= hit(9); prev = Object.fromEntries(g.buttons.map((q, i) => [i, q.pressed])); break;
  }
  I.lx = mvx; I.ly = mvy; mvx = mvy = 0; I.sx = I.pad ? x : 0; if (!I.pad) I.rx = I.ry = 0;
  Object.assign(I, { mx: x, mz: z, fire, melee, heavy, block, charge, roll, kick, start, pause });
}
