/* What is solid in the area being played: boxes, the edge of the open ground, and the flow field for the horde. One area at a time; setArea swaps it. */
import * as THREE from 'three';
export let AW = 44, AH = 30;                                            /* metres, x and z */
/* null in the square (four straight walls). In open country: sd(x, z) = metres past the edge of the open ground, minus inside; h(x, z) = height of the bank there */
export let field = null;
/* what stands in the square. box = [cx, cz, w, d, height] for collision; models = [name, x, z, turn, lift, scale, tilt]; fire = [x, y, z, size, width] */
const B = 'wine_barrel_01', C = 'wooden_crate_01', H = Math.PI / 2, pit = (x, z, s) => ({ b: [x, z, 1.4 * s, 1.4 * s, .45 * s], models: [['stone_fire_pit', x, z, x, 0, s]], fire: [[x, .14 * s, z, .95 * s, .85], [x - .24 * s, .12 * s, z + .1, .62 * s, .8], [x + .26 * s, .12 * s, z + .06, .7 * s, .75], [x + .03, .1 * s, z + .16, .45 * s, 1.2]] });
const D = [
  { b: [-8.6, -4.9, 3.6, 2.1, 1.5], models: [['cart', -8.6, -4.9, .06]] }, { b: [-11.3, -3.6, 1.5, 1.5, .87], models: [[B, -11.68, -3.95, .3], [B, -10.9, -3.9, 1.7], [B, -11.4, -3.2, 2.6]] },
  { b: [8.6, 4.9, 3.6, 2.1, 1.5], models: [['cart', 8.6, 4.9, 3.2]] }, { b: [11.3, 3.6, 1.5, 1.5, .87], models: [[B, 11.68, 3.95, .8], [B, 10.9, 3.9, 2.2], [B, 11.4, 3.2, .1]] },
  pit(0, -7.5, 1.6), { b: [0, 7.6, 2.1, 2.2, 2.6], models: [['gothic_statue', 0, 7.6, Math.PI, 0, 1.5]] },
  { b: [-14, 4.5, 1.9, 2.4, 2.4], models: [['well', -14, 4.5, 0]] }, { b: [14, -4.5, 1.7, 2.6, 1.3], models: [[B, 13.6, -5.3, .4], [B, 14.4, -5.25, 1.9], [B, 13.62, -4.45, 2.2], [B, 14.42, -4.4, .9], [C, 14, -3.55, .1, 0, 1.6], [B, 14, -4.85, 1.2, .87], ['wooden_lantern_01', 14, -3.55, .4, .55, 1.2]], fire: [[14, .68, -3.55, .22]] },
  { b: [7, -8, 3.6, .85, 1.1], models: [[C, 5.95, -8, .06, 0, 1.7], [C, 7.4, -8.05, -.08, 0, 1.7], [C, 6.7, -8, .12, .58, 1.6], [B, 8.45, -7.95, .5]] }, { b: [-7, 8.6, 3.6, .85, 1.1], models: [[C, -5.95, 8.6, .1, 0, 1.7], [C, -7.4, 8.65, -.05, 0, 1.7], [C, -6.7, 8.6, .02, .58, 1.6], [B, -8.45, 8.55, 1.5]] },
  { b: [-3.2, 1.6, .76, .76, .87], models: [[B, -3.2, 1.6, .7], ['wooden_lantern_01', -3.2, 1.6, .3, .87]], fire: [[-3.2, .97, 1.6, .2]] }, { b: [3.2, -1.6, .76, .76, .87], models: [[B, 3.2, -1.6, 2.7], ['wooden_lantern_01', 3.2, -1.6, 1.3, .87]], fire: [[3.2, .97, -1.6, .2]] },
  pit(16.5, 8, 1.15), pit(-16.5, -8, 1.15),
];
export const PROPS = D.map(p => { const [x, z, w, d, h] = p.b; return { ...p, box: { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h } }; });
export const TOWN = { AW: 44, AH: 30, field: null, props: PROPS, solids: [] };
export let boxes = PROPS.map(p => p.box); let all = boxes;
const pits = list => list.filter(p => p.models.some(m => m[0] === 'stone_fire_pit')).map(p => ({ x: p.b[0], z: p.b[1], r: p.b[2] / 2 + .3 })); export let PITS = pits(PROPS);
export let solids = TOWN.solids;
const E = .15, gx = (x, z) => field.sd(x + E, z) - field.sd(x - E, z), gz = (x, z) => field.sd(x, z + E) - field.sd(x, z - E);
/* push a circle out of every block and keep it inside the walls */
export function collide(p, r) {
  for (let k = 0; k < 2; k++) for (const b of boxes) {
    const cx = p.x < b.x0 ? b.x0 : p.x > b.x1 ? b.x1 : p.x, cz = p.z < b.z0 ? b.z0 : p.z > b.z1 ? b.z1 : p.z, dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), m = (r - d) / d; p.x += dx * m; p.z += dz * m; }
    else { const l = p.x - b.x0, t = b.x1 - p.x, u = p.z - b.z0, v = b.z1 - p.z, m = Math.min(l, t, u, v); if (m === l) p.x = b.x0 - r; else if (m === t) p.x = b.x1 + r; else if (m === u) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  if (field) for (let k = 0; k < 3; k++) { const d = field.sd(p.x, p.z) + r; if (d <= 0) break; const a = gx(p.x, p.z), b = gz(p.x, p.z), l = Math.hypot(a, b) || 1; p.x -= a / l * (d + .002); p.z -= b / l * (d + .002); }
  const X = AW / 2 - r, Z = AH / 2 - r; p.x = p.x < -X ? -X : p.x > X ? X : p.x; p.z = p.z < -Z ? -Z : p.z > Z ? Z : p.z;
}
/* can a body of this width walk straight there, over nothing, and stand at the end? */
export function pathOpen(ax, az, bx, bz, r = .28) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / .12)); if (Math.abs(bx) > AW / 2 - r || Math.abs(bz) > AH / 2 - r) return false; for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (field && field.sd(x, z) > -r) return false; for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false; } return true; }
/* a low prop is in the way: the one or two corners to run round, whichever makes the shortest trip. None: null */
export function wayRound(ax, az, bx, bz, r = .28) { let best = 9, at = null; const m = r + .09; for (const b of boxes) { if (b.h > 1.6 || Math.max(ax, bx) < b.x0 - m || Math.min(ax, bx) > b.x1 + m || Math.max(az, bz) < b.z0 - m || Math.min(az, bz) > b.z1 + m) continue; const c = [[b.x0 - m, b.z0 - m], [b.x1 + m, b.z0 - m], [b.x1 + m, b.z1 + m], [b.x0 - m, b.z1 + m]]; for (let i = 0; i < 4; i++) for (const j of [i, (i + 1) % 4, (i + 3) % 4]) { const [x, z] = c[i], [u, v] = c[j], d = Math.hypot(x - ax, z - az) + Math.hypot(u - x, v - z) + Math.hypot(bx - u, bz - v); if (d < best && pathOpen(ax, az, x, z, r) && (i === j || pathOpen(x, z, u, v, r)) && pathOpen(u, v, bx, bz, r)) { best = d; at = i === j ? [{ x, z }] : [{ x, z }, { x: u, z: v }]; } } } return at; }
/* distance along a ray to the first block or wall that is taller than the shot height */
export function rayWorld(ox, oz, dx, dz, max, y = .8) {
  let t = max, n = null;
  const X = AW / 2, Z = AH / 2, tx = dx > 0 ? (X - ox) / dx : dx < 0 ? (-X - ox) / dx : 1e9, tz = dz > 0 ? (Z - oz) / dz : dz < 0 ? (-Z - oz) / dz : 1e9, tw = Math.min(tx, tz); if (tw < t) { t = tw; n = 'wall'; }
  for (const b of boxes) { if (b.h < y) continue; const ax = (b.x0 - ox) / dx, bx = (b.x1 - ox) / dx, az = (b.z0 - oz) / dz, bz = (b.z1 - oz) / dz, a = Math.max(Math.min(ax, bx), Math.min(az, bz)), c = Math.min(Math.max(ax, bx), Math.max(az, bz)); if (c >= Math.max(a, 0) && a < t) { t = Math.max(a, 0); n = 'block'; } }
  if (field) for (let s = 0; s < t;) { const d = -field.sd(ox + dx * s, oz + dz * s); if (d < .04) { t = s; n = 'wall'; break; } s += Math.max(.12, d * .7); }
  return { t, n };
}
/* flow field: breadth-first distance to Jakey on a half-metre grid */
const G = .5; let GW, GH, dist, solid, Q, last = -1;
function grid() {
  GW = AW / G; GH = AH / G; dist = new Uint16Array(GW * GH); solid = new Uint8Array(GW * GH); Q = new Int32Array(GW * GH); last = -1;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = (i + .5) * G - AW / 2, z = (j + .5) * G - AH / 2; solid[j * GW + i] = (field && field.sd(x, z) > -.43) || all.some(b => x > b.x0 - .43 && x < b.x1 + .43 && z > b.z0 - .43 && z < b.z1 + .43) ? 1 : 0; }
}
/* a = { AW, AH, field, props, solids } */
export function setArea(a) { AW = a.AW; AH = a.AH; field = a.field; all = boxes = a.props.map(p => p.box); PITS = pits(a.props); solids = a.solids; if (a.grid) { ({ GW, GH, dist, solid, Q } = a.grid); last = -1; } else { grid(); a.grid = { GW, GH, dist, solid, Q }; } }
setArea(TOWN);
const cell = (x, z) => { const i = Math.max(0, Math.min(GW - 1, ((x + AW / 2) / G) | 0)), j = Math.max(0, Math.min(GH - 1, ((z + AH / 2) / G) | 0)); return j * GW + i; };
export function flowTo(x, z) {
  const c = cell(x, z); if (c === last) return; last = c; if (all.length > 20) boxes = all.filter(b => Math.abs((b.x0 + b.x1) / 2 - x) < 34 && Math.abs((b.z0 + b.z1) / 2 - z) < 34); /* only what is near can matter */ dist.fill(65535); let h = 0, t = 0; dist[c] = 0; Q[t++] = c;
  /* he is tight in a corner, where every cell round him counts as solid: start the map from the open cells he could step to, nearest first */
  if (solid[c]) { const ci = c % GW, cj = (c / GW) | 0, l = []; /* pressed right up against something not even a slim body fits past: then whatever is in plain sight, and at last simply what is near, or nobody could find him at all */ for (let how = 0; how < 3 && !l.length; how++) { const r = 3 + how; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const I = ci + a, J = cj + b; if (I < 0 || J < 0 || I >= GW || J >= GH) continue; const w = J * GW + I, X = (I + .5) * G - AW / 2, Z = (J + .5) * G - AH / 2; if (!solid[w] && (how > 1 || (how ? openLine(x, z, X, Z, 0) : pathOpen(x, z, X, Z, .25)))) l.push([Math.max(1, Math.round(Math.hypot(X - x, Z - z) / G)), w]); } } l.sort((p, q) => p[0] - q[0]); for (const [d, w] of l) { dist[w] = d; Q[t++] = w; } }
  while (h < t) { const k = Q[h++], i = k % GW, j = (k / GW) | 0, d = dist[k] + 1; if (d > 170) break; if (i > 0 && !solid[k - 1] && dist[k - 1] > d) { dist[k - 1] = d; Q[t++] = k - 1; } if (i < GW - 1 && !solid[k + 1] && dist[k + 1] > d) { dist[k + 1] = d; Q[t++] = k + 1; } if (j > 0 && !solid[k - GW] && dist[k - GW] > d) { dist[k - GW] = d; Q[t++] = k - GW; } if (j < GH - 1 && !solid[k + GW] && dist[k + GW] > d) { dist[k + GW] = d; Q[t++] = k + GW; } }
}
/* walk the downhill path a few cells ahead and head for the farthest one in a clear line: no averaging, so nobody freezes at a corner */
const path = new Int32Array(9);
export function flowDir(x, z, out) {
  let k = cell(x, z), n = 0;
  /* pressed against a trunk or a corner: its cell counts as solid. Take the best open cell near by that is in plain sight, so the step never points through the trunk */
  if (solid[k]) { const i = k % GW, j = (k / GW) | 0; /* first only ways a body fits through, or it would push into a crack between two props for ever; a thin line of sight will do if there are none */ for (const fit of [true, false]) { let best = 1e9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= GW || J >= GH) continue; const w = J * GW + I; if (solid[w] || dist[w] === 65535) continue; const tx = (I + .5) * G - AW / 2, tz = (J + .5) * G - AH / 2, l = Math.hypot(tx - x, tz - z), c = dist[w] * G + l; if (l < .05 || c >= best || !(fit ? pathOpen(x, z, tx, tz, .25) : openLine(x, z, tx, tz, 0))) continue; best = c; out.x = (tx - x) / l; out.z = (tz - z) / l; out.tx = tx; out.tz = tz; } if (best < 1e9) return true; } }
  for (; n < 9; n++) { const i = k % GW, j = (k / GW) | 0; let best = dist[k], q = -1; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= GW || J >= GH) continue; const w = J * GW + I; if (dist[w] >= best || (solid[w] && dist[w])) continue; if (a && b && !solid[k] && (solid[j * GW + I] || solid[J * GW + i])) continue; best = dist[w]; q = w; } if (q < 0) break; path[n] = k = q; }
  if (!n) return false;
  for (let m = n - 1; m >= 0; m = m > 3 ? m - 2 : m - 1) { const tx = (path[m] % GW + .5) * G - AW / 2, tz = ((path[m] / GW | 0) + .5) * G - AH / 2, l = Math.hypot(tx - x, tz - z); if (l < .05 || (m && !clearLine(x, z, tx, tz))) continue; out.x = (tx - x) / l; out.z = (tz - z) / l; out.tx = tx; out.tz = tz; return true; }
  return false;
}
/* can a hit pass between two bodies: one thin ray, so standing against a wall does not hide anyone */
export const openLine = (ax, az, bx, bz, y = .8) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1; return rayWorld(ax, az, dx / l, dz / l, l, y).t >= l - .05; };
/* three rays, a body wide: with only the outer two, a thin trunk fits between them and is never noticed */
export const clearLine = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * .32, nz = dx / l * .32; return rayWorld(ax, az, dx / l, dz / l, l, 0).t >= l - .01 && rayWorld(ax + nx, az + nz, dx / l, dz / l, l, 0).t >= l - .01 && rayWorld(ax - nx, az - nz, dx / l, dz / l, l, 0).t >= l - .01; };
/* metres he would have to walk to get there. Behind a shut door, or somewhere never worked out: very far */
export const farBy = (x, z) => { const d = dist[cell(x, z)]; return d === 65535 ? 1e9 : d * G; };
