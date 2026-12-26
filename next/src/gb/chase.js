/* Witcher-style chase camera: behind Jakey's shoulder, mouse or right stick swings it round, pulls back in a fight, never goes inside a block. */
import * as THREE from 'three';
import { T, clamp, wrap, damp } from './config.js';
import { AW, AH, boxes, solids, field } from './arena.js';
import { meltOf } from './light.js';
import { VEIL, veilOf } from './see.js';
import { coat } from './spell.js';
const D = Math.PI / 180, piv = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3();
/* 0 to 1, soft at both ends, as v goes from a to b */ const over = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/* what a piece of a prop or a foe wears when nothing is in the way: a burning or frozen foe keeps his fire or his ice */
const propOf = m => m.solid ||= m.material, skinOf = (m, e) => { const s = m.userData.solid ||= m.material; return e.coat && !Array.isArray(s) ? coat(s, e.coat) : s; };
/* o (a foe or a prop) eases toward having this much of him gone, 0 to 1, and wears the step of the veil that fits. Going is quicker than coming back, and neither is a jump */
const wane = (o, to, dt, meshes, real) => {
  const was = o.veil || 0; let v = damp(was, to, to > was ? 16 : 9, dt); if (Math.abs(v - to) < .015) v = to; o.veil = v; const at = (1 - v) * VEIL; let n = o.veilN ?? VEIL; if (v === to || Math.abs(at - n) > .6) n = Math.max(1, Math.round(at));
  if (n === (o.veilN ?? VEIL) && (n === VEIL || meshes[0]?.material === o.veilM)) return; o.veilN = n; for (const m of meshes) { const s = real(m, o); m.material = n < VEIL ? veilOf(s, n) : s; } o.veilM = meshes[0]?.material;
};
/* how near two straight lines come to each other, one from a to b and one from c to d */
const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), d3 = new THREE.Vector3(), u1 = new THREE.Vector3(), u2 = new THREE.Vector3(), u3 = new THREE.Vector3();
export const apart = (a, b, c, d) => {
  d1.copy(b).sub(a); d2.copy(d).sub(c); d3.copy(a).sub(c); const A = d1.lengthSq() || 1e-9, E = d2.lengthSq() || 1e-9, f = d2.dot(d3), q = d1.dot(d3), g = d1.dot(d2), den = A * E - g * g; let s = den > 1e-9 ? clamp((g * f - q * E) / den, 0, 1) : 0, t = (g * s + f) / E; if (t < 0 || t > 1) { t = clamp(t, 0, 1); s = clamp((g * t - q) / A, 0, 1); }
  return d3.addScaledVector(d1, s).addScaledVector(d2, -t).length();
};
/* does a big one hold one of its arms between the lens (o) and somebody standing at x, z? */
const u4 = new THREE.Vector3(); export const reaches = (e, o, x, z) => { if (!e.B?.LeftHand || !e.B.RightHand || !e.B.Head) return false; e.B.Head.getWorldPosition(u1); u3.set(x, .85, z); for (const q of ['LeftHand', 'RightHand']) { e.B[q].getWorldPosition(u4); if (apart(o, u3, u1, u4) < .12 * e.K.tall) return true; } return false; };
const inBox = p => { for (const b of boxes) if (p.y < b.h + .25 && p.x > b.x0 - .25 && p.x < b.x1 + .25 && p.z > b.z0 - .25 && p.z < b.z1 + .25) return true; return false; };
export const blocked = p => inBox(p) || p.y < .22 || (field !== null && p.y < field.h(p.x, p.z) + .35);
const slide = (v, lim, a) => { const k = clamp(v, -lim, lim), w = clamp((Math.abs(a) - .42) / .3, 0, 1); return k + (v - k) * w * w * (3 - 2 * w); };
export class Chase {
  /* roof = metres up to the roof of the area, 0 = open sky. foe = the boss he is fighting, kept in the picture (cine.js sets it) */
  constructor(cam) { this.cam = cam; this.roof = 0; this.foe = null; /* the one he asked to keep in the picture (pin), and how long he has just been turning the view himself */ this.mark = null; this.own = 0; /* where this camera itself stands, whatever a staged shot does with the lens */ this.at = new THREE.Vector3(); this.reset(); this.ghost = null; }
  reset(x = 0, z = 0, yaw = Math.PI) { this.yaw = yaw; this.pitch = T.camTilt * D; this.mark = null; this.len = T.camDist; this.x = x; this.z = z; this.fight = 0; this.hang = 0; this.wide = 0; this.px = this.pz = 0; this.eye = false; this.flee = 0; this.far = this.up = this.tip = this.open = 0; this.over = null; this.quiet = 1; this.hid = this.rest = this.swung = this.way = this.spin = this.rise = 0; this.at.set(x - Math.sin(yaw) * this.len, T.camHeight, z - Math.cos(yaw) * this.len); }
  get fx() { return Math.sin(this.yaw); } get fz() { return Math.cos(this.yaw); }
  /* stick or keys to world directions, relative to where the camera looks */
  world(I) { const x = I.mx, z = I.mz, s = this.fx, c = this.fz; I.mx = -c * x - s * z; I.mz = s * x - c * z; }
  look(I, dt) {
    this.quiet = Math.abs(I.lx) + Math.abs(I.ly) > 1 || (I.pad && (I.rx || I.ry)) || I.fire || I.charge ? 0 : this.quiet + dt; const k = .0022 * T.look; if (this.foe) { /* how far he has turned away from the boss on purpose */ const turn = -I.lx * k - (I.pad ? I.rx * Math.abs(I.rx) * 3.4 * T.look * dt : 0), off = wrap(this.yaw - Math.atan2(this.foe.pos.x - this.x, this.foe.pos.z - this.z)); this.flee = Math.abs(off) < .3 ? 0 : clamp(this.flee + (turn * off > 0 ? Math.abs(turn) : -Math.abs(turn) - .3 * dt), 0, .6); } this.yaw = wrap(this.yaw - I.lx * k); this.pitch += I.ly * k; if (I.pad) { const q = v => Math.sign(v) * v * v; this.yaw = wrap(this.yaw - q(I.rx) * 3.4 * T.look * dt); this.pitch += q(I.ry) * 2 * T.look * dt; if (!I.rx && !I.ry && !this.mark) this.yaw = wrap(this.yaw - I.sx * .55 * dt); }
    this.pitch = clamp(this.pitch, -10 * D, 58 * D); if (this.mark) this.hold(I, dt);
  }
  /* ---------- the view locked onto one foe, only ever because he asked for it ---------- */
  /* asked again: lets go. who: 1 = a boss or a captain, 2 = anybody. The one nearest to the middle of the view. True when somebody is held now */
  pin(P, H, who) {
    if (this.mark) { this.mark = null; return false; } let best = 9, t = null; for (const e of H.list) { if (e.state === 'dead' || e.state === 'post' || e.held || (who < 2 && !e.K.boss && !e.cap)) continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z); if (d > 15) continue; const s = Math.abs(wrap(Math.atan2(x, z) - this.yaw)) * (e.K.boss || e.cap ? .55 : 1) + d * .03; if (s < best) { best = s; t = e; } } this.mark = t; this.own = 0; return !!t;
  }
  /* the view eases round to him by itself. The mouse and the stick always win, and it waits a moment after them */
  hold(I, dt) {
    if (Math.abs(I.lx) + Math.abs(I.ly) > 1 || (I.pad && (I.rx || I.ry))) { this.own = .6; return; } if ((this.own -= dt) > 0) return; const x = this.mark.pos.x - this.x, z = this.mark.pos.z - this.z; if (Math.hypot(x, z) < .8) return; const off = wrap(Math.atan2(x, z) - this.yaw), over = Math.max(0, Math.abs(off) - .07); this.yaw = wrap(this.yaw + Math.sign(off) * Math.min(over, over * 4.2 * dt, 2.4 * dt));
  }
  /* one foe stands between the lens and him and does not move off: the lens walks round him a little, to the side that clears the view, and rises. Never while the player turns the view or aims, never with a foe he has locked on to, a boss or a staged shot, and never more than 24 degrees until the view has been clear for a while */
  aside(dt, P) {
    const e = this.over, may = e && !this.mark && !this.foe && !this.star && !P.dead && this.quiet > .6; if (e) { this.hid += dt; this.rest = 0; } else { this.hid = 0; if ((this.rest += dt) > 1.5) this.swung = this.way = 0; }
    const go = may && this.hid > .2 && this.swung < .42; if (go && !this.way) this.way = (e.pos.x - P.pos.x) * this.fz - (e.pos.z - P.pos.z) * this.fx < 0 ? -1 : 1; this.spin = this.quiet > 0 ? damp(this.spin, go ? this.way * .95 : 0, go ? 5 : 8, dt) : 0; if (Math.abs(this.spin) < .002) this.spin = 0; this.yaw = wrap(this.yaw + this.spin * dt); this.swung += Math.abs(this.spin) * dt; this.rise = damp(this.rise, may && this.hid > .2 ? .28 : 0, 3, dt);
  }
  /* every foe and prop eases to how thin it should be: clearView says how much, for the lens that was really used */
  veils(dt, H) { for (const e of H.list) { if (e.melt) { e.veil = 0; e.veilN = VEIL; } else wane(e, e.wane || 0, dt, e.meshes, skinOf); } for (const b of solids) wane(b, b.ghost ? .75 : 0, dt, b.meshes, propOf); }
  update(dt, P, H, busy, shake, t) {
    this.veils(dt, H); this.aside(dt, P);
    /* he is down, the foe is down or gone, or too far off: it lets go */ const m = this.mark; if (m && (P.dead || m.state === 'dead' || !H.list.includes(m) || Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) > 16)) this.mark = null;
    let near = 0; for (const e of H.list) if (e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 6) near = 1; this.fight = damp(this.fight, busy ? 1.35 : near, 2.6, dt);
    this.x = damp(this.x, P.pos.x, 16, dt); this.z = damp(this.z, P.pos.z, 16, dt); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), s = this.fx, c = this.fz, roof = field ? this.roof : 0; this.frame(dt, P); let full = T.camDist + this.fight * T.camPull + this.far; const plain = full;
    piv.set(this.x, T.camHeight + this.up + this.rise, this.z); let side = T.camSide; for (; side > 0; side -= .1) { want.set(piv.x - c * side, piv.y, piv.z + s * side); if (!blocked(want) && Math.abs(want.x) < AW / 2 - .3 && Math.abs(want.z) < AH / 2 - .3) break; } this.side = side = damp(this.side ?? side, Math.max(0, side), 5, dt); piv.x -= c * side; piv.z += s * side;
    /* the boom that does not end inside something, nearest to where it is now: a pillar going past is met on whichever side is closer, so the lens never dives in and out. In quickly, out gently and only after a moment's rest. Whatever is then in the way turns see-through */
    const low = roof ? .35 : .8; let top = full + .9; if (roof) { /* the stone itself stops it, a little past the face: the rest is slid off the wall below */ if (sp > .01) top = Math.min(top, Math.max(low, (roof - .4 - piv.y) / sp)); let a = low, b = low; for (; b < top; b += .2) { this.put(b, s, c, cp, sp); if (field.sd(want.x, want.z) > .6) break; a = b; } if (b < top) { for (let i = 0; i < 4; i++) { const m = (a + b) / 2; this.put(m, s, c, cp, sp); if (field.sd(want.x, want.z) > .6) b = m; else a = m; } top = a; } full = Math.min(full, top); }
    let L = full; if (!this.free(full, s, c, cp, sp)) { let a = full, b = full; for (; a > low; a -= .12) if (this.free(a, s, c, cp, sp)) break; if (a > low) a = this.edge(a, a + .12, s, c, cp, sp); else a = low; for (b += .12; b <= top; b += .12) if (this.free(b, s, c, cp, sp)) break; L = b <= top && Math.abs(b - this.len) < Math.abs(this.len - a) ? this.edge(b, b - .12, s, c, cp, sp) : a; }
    /* inside something now: out of it fast, whichever way is nearer */ if (this.len > top + .02 || !this.free(this.len, s, c, cp, sp)) { this.hang = .45; this.len = damp(this.len, L, roof ? 16 : 11, dt); } else if (L < this.len) this.len = damp(this.len, L, 4, dt); else if ((this.hang -= dt) <= 0) this.len = damp(this.len, L, 3.4, dt);
    this.put(this.len, s, c, cp, sp); if (roof) this.offWall(dt); /* hardly any room behind him: the lens rises over his head and looks down a little, and the view opens up */ const lack = clamp((1.25 - want.distanceTo(piv)) / 1.05, 0, 1), tilt = this.pitch + lack * .3 - this.tip, ct = Math.cos(tilt), st = Math.sin(tilt); want.y += lack * .5; if (roof) want.y = Math.min(want.y, roof - .35); this.wide = damp(this.wide, 9 * clamp(((plain - this.len) / plain - .2) / .6, 0, 1) + this.open, 4, dt);
    const n = this.cam, k = shake * .16; n.position.set(want.x + Math.sin(t * 61) * k, Math.max(.2, want.y + Math.sin(t * 53 + 1) * k), want.z + Math.sin(t * 47 + 2) * k); /* beside a wall: slide along it and stay in the square. Back to a wall: go through, and the town leaves out what is in front of him */ if (!field) { n.position.x = slide(n.position.x, AW / 2 - .3, s); n.position.z = slide(n.position.z, AH / 2 - .3, c); } else if (!roof) n.position.y = Math.max(n.position.y, field.h(n.position.x, n.position.z) + .3); dir.set(s * ct, -st, c * ct); n.lookAt(n.position.x + dir.x, n.position.y + dir.y, n.position.z + dir.z); n.updateMatrixWorld(); this.at.copy(n.position); this.piv = piv;
    this.clearView(P, H);
  }
  /* the end of a boom this long goes into want */
  put(L, s, c, cp, sp) { want.set(piv.x - s * cp * L, piv.y + sp * L, piv.z - c * cp * L); }
  free(L, s, c, cp, sp) { this.put(L, s, c, cp, sp); return this.roof && field ? !inBox(want) && want.y >= .22 : !blocked(want); }
  /* between a length that is free and one that is not, to a centimetre: steps would show as a tremble */
  edge(ok, no, s, c, cp, sp) { for (let i = 0; i < 4; i++) { const m = (ok + no) / 2; if (this.free(m, s, c, cp, sp)) ok = m; else no = m; } return ok; }
  /* under a roof the walls are solid: the lens in want slides along the stone, a hand's width off it */
  offWall(dt) {
    const x = want.x, z = want.z; this.push(.2); const tx = want.x - x, tz = want.z - z, k = Math.hypot(tx, tz) >= Math.hypot(this.px, this.pz) ? 40 : 9; this.px = damp(this.px, tx, k, dt); this.pz = damp(this.pz, tz, k, dt); want.x = x + this.px; want.z = z + this.pz; this.push(.14);
  }
  push(gap) { for (let i = 0; i < 3; i++) { const x = want.x, z = want.z, d = field.sd(x, z) + gap; if (d <= .002) return; const a = field.sd(x + .25, z) - field.sd(x - .25, z), b = field.sd(x, z + .25) - field.sd(x, z - .25), l = Math.hypot(a, b); if (l < .001) return; want.x -= a / l * d; want.z -= b / l * d; } }
  /* a boss close by: further back, a little higher and wider, until his head and Jakey's feet both fit. The stick stays with the player, and turning away lets go of it */
  frame(dt, P) {
    const e = this.mark || this.foe; let x = 0, up = 0, tip = 0, open = 0; if (e) {
      const ex = e.pos.x - P.pos.x, ez = e.pos.z - P.pos.z, d = Math.hypot(ex, ez), w = Math.abs(wrap(Math.atan2(ex, ez) - this.yaw)), flee = this.mark ? 0 : this.flee; if (this.eye ? w > 1.1 || d > 18 || flee > .35 : w < .6 && d < 15 && flee < .05) this.eye = !this.eye;
      if (this.eye) { const k = 1 - clamp((this.pitch - .5) / .3, 0, 1), half = (T.camFov + 3) * D / 2 - .05, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), base = T.camDist + this.fight * T.camPull, on = Math.max(0, d * Math.cos(w)); let over = 0; for (; x < 2.4; x += .2) { over = Math.atan2(e.K.tall + .6 - T.camHeight - .2 - sp * (base + x), cp * (base + x) + on) + this.pitch - half; if (over <= 0) break; } if (this.mark) x = Math.max(x, .7); x *= k; up = .2 * k; tip = clamp(over, 0, .09) * k; open = k * (3 + 6 * clamp((w - .4) / .45, 0, 1)); }
    } else this.eye = false;
    const r = this.eye ? 1.8 : 3.5; this.far = damp(this.far, x, r, dt); this.up = damp(this.up, up, r, dt); this.tip = damp(this.tip, tip, r, dt); this.open = damp(this.open, open, r, dt);
  }
  /* these foes in their thin skins, so they can be drawn once while loading and the first use does not stall. Hands back what undoes it */
  thinAll(l) { const back = []; for (const e of l) for (const m of e.meshes) { const was = m.material; back.push(() => { m.material = was; }); m.material = veilOf(was, 4); } return () => back.forEach(f => f()); }
  /* draw every material the game can ever show, solid and see-through, while the loading screen is up: anything first drawn in play stalls the picture */
  warmAll(R, S, H, extra) {
    const undo = [], set = (o, k, v) => { if (o[k] !== v) { const was = o[k]; undo.push(() => { o[k] = was; }); o[k] = v; } }; S.add(extra);
    S.traverse(o => { if (o.isLight) return; set(o, 'visible', true); if (o.isMesh || o.isSprite || o.isLine || o.isPoints) set(o, 'frustumCulled', false); });
    const draw = () => { R.compile(S, this.cam); R.render(S, this.cam); }, flip = m => set(m, 'material', veilOf(m.userData.solid || m.solid || m.material, 4));
    for (const b of solids) for (const m of b.meshes) if (m.solid) set(m, 'material', m.solid); draw();
    for (const b of solids) for (const m of b.meshes) flip(m); for (const e of H.free.concat(H.list)) e.o.traverse(m => { if (m.isMesh) { m.userData.solid ||= m.material; flip(m); } }); draw(); for (const e of H.free.concat(H.list)) e.o.traverse(m => { if (m.isMesh) set(m, 'material', meltOf(m.userData.solid, 1)); }); draw();
    for (const f of undo.reverse()) f(); S.remove(extra);
  }
  /* one as tall as a house bends right over him: is his head and his chest behind its trunk? */
  under(e, P, o) {
    if (!(e.K.tall > 3.5) || !e.B?.Hips || !e.B.Head || e.state === 'dead') return false; e.B.Hips.getWorldPosition(u1); e.B.Head.getWorldPosition(u2); const y = P.pos.y || 0, r = e.K.wide * .62; for (const h of [1.05, .7]) { u3.set(P.pos.x, y + h, P.pos.z); u3.lerp(o, .3 / (u3.distanceTo(o) || 1)); if (apart(o, u3, u1, u2) > r) return false; } return true;
  }
  /* a foe standing between the lens and Jakey turns see-through */
  clearView(P, H, foe) { const o = this.cam.position; for (const b of solids) { let hit = false; for (const q of foe ? [P.pos, foe.pos] : [P.pos]) for (let i = 0, px = q.x - o.x, pz = q.z - o.z; i < 28 && !hit; i++) { const k = i / 28, x = o.x + px * k, z = o.z + pz * k, y = o.y + (.12 - o.y) * k; hit = y < b.h && x > b.x0 - .1 && x < b.x1 + .1 && z > b.z0 - .1 && z < b.z1 + .1; } b.ghost = hit; }
    const dx = P.pos.x - o.x, dz = P.pos.z - o.z, l = Math.hypot(dx, dz) || 1; let n = 0; this.over = null; for (const e of H.list) { if (e.melt) continue; const rx = e.pos.x - o.x, rz = e.pos.z - o.z, a = (rx * dx + rz * dz) / l, b = Math.abs(rx * dz - rz * dx) / l, free = e === this.star || e.state === 'exec' || (e.held && e.state === 'down'), on = !free && ((a > -.4 && a < l - .45 && b < .3 + e.K.wide) || Math.hypot(rx, rz) < .48 + e.K.wide); e.ghost = on;
      /* how much of him goes: all but a tenth of one the lens stands inside, up to seven tenths of one in the way, less the further he is off the line, and none of one who lies on the ground or whose head is under the line to Jakey's belt */
      const flat = !e.air && (e.state === 'dead' || e.state === 'down'), top = (e.y || 0) + (flat ? .5 : e.K.tall), y = o.y + ((P.pos.y || 0) + .5 - o.y) * clamp(a / l, 0, 1), near = Math.hypot(rx, rz), /* foe: a scene is on, and the arms of a big one who has no part in it reach far */ w = free ? 0 : (near < .48 + e.K.wide || (foe && e.K.big && !flat && (near < 1 + e.K.wide * 1.4 || reaches(e, o, P.pos.x, P.pos.z) || reaches(e, o, foe.pos.x, foe.pos.z)))) && o.y < top + .4 ? .9 : !flat && this.under(e, P, o) ? /* a giant keeps half of himself: with less, a grey one was gone while he crouched to leap */ e.K.big ? .5 : .7 : a < -.4 ? 0 : (e.K.big && !foe ? .5 : .7) * over(b - e.K.wide - (e.K.big ? foe ? .35 + e.K.wide * .5 : .35 : 0), .5, .1) * over(a - l, -.35, -.8) * over(y - top, .35, 0); e.wane = w; if (w > .4 && !flat) { n++; this.over = e; } } if (n > 1) this.over = null; }
  /* where the crosshair points on the level, seen from Jakey: the nearest foe in that column of the screen, else a point well ahead. Up and down never cause a miss. Measured from the chase camera even while a staged shot is still handing the view back, so his first bolts go where he faces */
  aim(P, H) { const o = this.at, s = this.fx, c = this.fz, from = (P.pos.x - o.x) * s + (P.pos.z - o.z) * c; let best = 99; for (const e of H.list) { if (e.state === 'dead' || e.state === 'down' || e.state === 'stun') continue; const rx = e.pos.x - o.x, rz = e.pos.z - o.z, a = rx * s + rz * c, b = Math.abs(rx * c - rz * s); if (a > from + .3 && a < best && b < .18 + e.K.wide) best = a; } this.onto = best < 99; if (!this.onto) best = from + 12; return Math.atan2(o.x + s * best - P.pos.x, o.z + c * best - P.pos.z); }
  /* how far round from the middle of the view something is (+ = right) */
  bearing(x, z) { return wrap(this.yaw - Math.atan2(x - this.cam.position.x, z - this.cam.position.z)); }
  /* direction from Jakey himself, for the warning arrows */
  round(P, x, z) { return wrap(this.yaw - Math.atan2(x - P.pos.x, z - P.pos.z)); }
  sees(x, z) { return Math.abs(this.bearing(x, z)) < Math.atan(Math.tan(this.cam.fov * D / 2) * this.cam.aspect) * .96; }
}
