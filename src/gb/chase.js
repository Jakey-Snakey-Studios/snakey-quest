/* Witcher-style chase camera: behind Jakey's shoulder, mouse or right stick swings it round, pulls back in a fight, never goes inside a block. */
import * as THREE from 'three';
import { T, clamp, wrap, damp } from './config.js';
import { AW, AH, boxes, solids, field } from './arena.js';
import { meltOf } from './light.js';
const D = Math.PI / 180, piv = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3();
const GH = new Map(), ghostOf = (m, a) => { let g = GH.get(m); if (!g) { g = m.clone(); g.transparent = true; g.opacity = a; g.depthWrite = a > .25; if (a > .25) { g.opacity = .2; g.side = THREE.FrontSide; } /* props keep only their nearest surface, or they turn to mud */ GH.set(m, g); } return g; };
export const blocked = p => { for (const b of boxes) if (p.y < b.h + .25 && p.x > b.x0 - .25 && p.x < b.x1 + .25 && p.z > b.z0 - .25 && p.z < b.z1 + .25) return true; return p.y < .22 || (field !== null && p.y < field.h(p.x, p.z) + .35); };
const slide = (v, lim, a) => { const k = clamp(v, -lim, lim), w = clamp((Math.abs(a) - .42) / .3, 0, 1); return k + (v - k) * w * w * (3 - 2 * w); };
export class Chase {
  constructor(cam) { this.cam = cam; this.reset(); this.ghost = null; }
  reset(x = 0, z = 0, yaw = Math.PI) { this.yaw = yaw; this.pitch = T.camTilt * D; this.len = T.camDist; this.x = x; this.z = z; this.fight = 0; }
  get fx() { return Math.sin(this.yaw); } get fz() { return Math.cos(this.yaw); }
  /* stick or keys to world directions, relative to where the camera looks */
  world(I) { const x = I.mx, z = I.mz, s = this.fx, c = this.fz; I.mx = -c * x - s * z; I.mz = s * x - c * z; }
  look(I, dt) {
    const k = .0022 * T.look; this.yaw = wrap(this.yaw - I.lx * k); this.pitch += I.ly * k; if (I.pad) { const q = v => Math.sign(v) * v * v; this.yaw = wrap(this.yaw - q(I.rx) * 3.4 * T.look * dt); this.pitch += q(I.ry) * 2 * T.look * dt; if (!I.rx && !I.ry) this.yaw = wrap(this.yaw - I.sx * .55 * dt); }
    this.pitch = clamp(this.pitch, -10 * D, 58 * D);
  }
  update(dt, P, H, busy, shake, t) {
    let near = 0; for (const e of H.list) if (e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 6) near = 1; this.fight = damp(this.fight, busy ? 1.35 : near, 2.6, dt);
    this.x = damp(this.x, P.pos.x, 16, dt); this.z = damp(this.z, P.pos.z, 16, dt); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), s = this.fx, c = this.fz, full = T.camDist + this.fight * T.camPull;
    piv.set(this.x, T.camHeight, this.z); let side = T.camSide; for (; side > 0; side -= .1) { want.set(piv.x - c * side, piv.y, piv.z + s * side); if (!blocked(want) && Math.abs(want.x) < AW / 2 - .3 && Math.abs(want.z) < AH / 2 - .3) break; } this.side = side = damp(this.side ?? side, Math.max(0, side), 5, dt); piv.x -= c * side; piv.z += s * side;
    /* the longest boom that does not end inside something: in at once, out gently. Whatever is then in the way turns see-through */
    let L = full; for (; L > .8; L -= .12) { want.set(piv.x - s * cp * L, piv.y + sp * L, piv.z - c * cp * L); if (!blocked(want)) break; } this.len = L < this.len ? damp(this.len, L, 11, dt) : damp(this.len, L, 4, dt);
    const n = this.cam, k = shake * .16; n.position.set(piv.x - s * cp * this.len + Math.sin(t * 61) * k, Math.max(.2, piv.y + sp * this.len + Math.sin(t * 53 + 1) * k), piv.z - c * cp * this.len + Math.sin(t * 47 + 2) * k); /* beside a wall: slide along it and stay in the square. Back to a wall: go through, and the town leaves out what is in front of him */ if (!field) { n.position.x = slide(n.position.x, AW / 2 - .3, s); n.position.z = slide(n.position.z, AH / 2 - .3, c); } else n.position.y = Math.max(n.position.y, field.h(n.position.x, n.position.z) + .3); dir.set(s * cp, -sp, c * cp); n.lookAt(n.position.x + dir.x, n.position.y + dir.y, n.position.z + dir.z); n.updateMatrixWorld(); this.piv = piv;
    this.clearView(P, H);
  }
  /* draw the see-through materials once while loading, so the first use does not stall */
  warm() { for (const b of solids) { b.meshes.forEach(m => { m.solid = m.material; m.material = ghostOf(m.solid, .3); }); b.ghost = true; } }
  /* draw every material the game can ever show, solid and see-through, while the loading screen is up: anything first drawn in play stalls the picture */
  warmAll(R, S, H, extra) {
    const undo = [], set = (o, k, v) => { if (o[k] !== v) { const was = o[k]; undo.push(() => { o[k] = was; }); o[k] = v; } }; S.add(extra);
    S.traverse(o => { if (o.isLight) return; set(o, 'visible', true); if (o.isMesh || o.isSprite || o.isLine || o.isPoints) set(o, 'frustumCulled', false); });
    const draw = () => { R.compile(S, this.cam); R.render(S, this.cam); }, flip = (m, a) => set(m, 'material', ghostOf(m.userData.solid || m.solid || m.material, a));
    for (const b of solids) for (const m of b.meshes) if (m.solid) set(m, 'material', m.solid); draw();
    for (const b of solids) for (const m of b.meshes) flip(m, .3); for (const e of H.free.concat(H.list)) e.o.traverse(m => { if (m.isMesh) { m.userData.solid ||= m.material; flip(m, .2); } }); draw(); for (const e of H.free.concat(H.list)) e.o.traverse(m => { if (m.isMesh) set(m, 'material', meltOf(m.userData.solid, 1)); }); draw();
    for (const f of undo.reverse()) f(); S.remove(extra);
  }
  /* a foe standing between the lens and Jakey turns see-through */
  clearView(P, H, foe) { const o = this.cam.position; for (const b of solids) { let hit = false; for (const q of foe ? [P.pos, foe.pos] : [P.pos]) for (let i = 0, px = q.x - o.x, pz = q.z - o.z; i < 28 && !hit; i++) { const k = i / 28, x = o.x + px * k, z = o.z + pz * k, y = o.y + (.12 - o.y) * k; hit = y < b.h && x > b.x0 - .1 && x < b.x1 + .1 && z > b.z0 - .1 && z < b.z1 + .1; } if (hit !== !!b.ghost) { b.ghost = hit; for (const m of b.meshes) { m.solid ||= m.material; m.material = hit ? ghostOf(m.solid, .3) : m.solid; } } }
    const dx = P.pos.x - o.x, dz = P.pos.z - o.z, l = Math.hypot(dx, dz) || 1; for (const e of H.list) { if (e.melt) continue; const rx = e.pos.x - o.x, rz = e.pos.z - o.z, a = (rx * dx + rz * dz) / l, b = Math.abs(rx * dz - rz * dx) / l, on = e.state !== 'exec' && !(e.held && e.state === 'down') && ((a > -.4 && a < l - .45 && b < .3 + e.K.wide) || Math.hypot(rx, rz) < .48 + e.K.wide); if (on === !!e.ghost) continue; e.ghost = on; e.o.traverse(m => { if (!m.isMesh) return; m.userData.solid ||= m.material; m.material = on ? ghostOf(m.userData.solid, .2) : m.userData.solid; }); } }
  /* where the crosshair points on the level, seen from Jakey: the nearest foe in that column of the screen, else a point well ahead. Up and down never cause a miss */
  aim(P, H) { const o = this.cam.position, s = this.fx, c = this.fz, from = (P.pos.x - o.x) * s + (P.pos.z - o.z) * c; let best = 99; for (const e of H.list) { if (e.state === 'dead' || e.state === 'down' || e.state === 'stun') continue; const rx = e.pos.x - o.x, rz = e.pos.z - o.z, a = rx * s + rz * c, b = Math.abs(rx * c - rz * s); if (a > from + .3 && a < best && b < .18 + e.K.wide) best = a; } this.onto = best < 99; if (!this.onto) best = from + 12; return Math.atan2(o.x + s * best - P.pos.x, o.z + c * best - P.pos.z); }
  /* how far round from the middle of the view something is (+ = right) */
  bearing(x, z) { return wrap(this.yaw - Math.atan2(x - this.cam.position.x, z - this.cam.position.z)); }
  /* direction from Jakey himself, for the warning arrows */
  round(P, x, z) { return wrap(this.yaw - Math.atan2(x - P.pos.x, z - P.pos.z)); }
  sees(x, z) { return Math.abs(this.bearing(x, z)) < Math.atan(Math.tan(this.cam.fov * D / 2) * this.cam.aspect) * .96; }
}
