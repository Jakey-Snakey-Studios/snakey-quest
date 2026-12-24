/* Magic bolts (moving, dodge nothing, pass through one foe) and the charged blast around Jakey. */
import * as THREE from 'three';
import { T, clamp } from './config.js';
import { rayWorld, openLine } from './arena.js';
import { spellRing, bolt as arc } from '../fx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), S1 = V(), P1 = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), N = 24;
export class Magic {
  constructor(S, fx, cam) {
    this.S = S; this.fx = fx; this.cam = cam; const mk = (c, o) => { const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.5, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), N); m.frustumCulled = false; m.renderOrder = 20; for (let i = 0; i < N; i++) m.setMatrixAt(i, HIDE); S.add(m); return m; };
    this.outer = mk(0x7a2cff, .8); this.core = mk(0xffffff, 1); this.b = Array.from({ length: N }, () => ({ on: false, off: V(), hit: [] })); this.arcs = [];
    this.ring = spellRing(0, 0, 1); this.ring.visible = false; S.add(this.ring); this.wave = spellRing(0, 0, 1); this.wave.visible = false; S.add(this.wave); this.waveT = 9;
    /* magic gathers over his raised hand while charging */
    this.orb = new THREE.Sprite(fx.spr.material.clone()); this.orb.visible = false; S.add(this.orb);
  }
  clear() { for (const b of this.b) b.on = false; for (const a of this.arcs) this.drop(a); this.arcs.length = 0; this.ring.visible = this.wave.visible = this.orb.visible = false; this.waveT = 9; for (const m of [this.outer, this.core]) { for (let i = 0; i < N; i++) m.setMatrixAt(i, HIDE); m.instanceMatrix.needsUpdate = true; } }
  drop(a) { this.S.remove(a.g); a.g.traverse(o => o.geometry?.dispose()); }
  /* the bolt is judged along the aim line from his body, and only drawn from his hand, so nothing close is missed */
  cast(pos, hand, yaw) { const b = this.b.find(q => !q.on); if (!b) return; const w = rayWorld(pos.x, pos.z, Math.sin(yaw), Math.cos(yaw), T.boltRange, .8); this.last = b; Object.assign(b, { on: true, x: pos.x, z: pos.z, dx: Math.sin(yaw), dz: Math.cos(yaw), yaw, t: 0, end: w.t, wall: !!w.n, left: 2, tr: 0 }); b.hit.length = 0; b.off.set(hand.x - pos.x, hand.y - .95, hand.z - pos.z); this.fx.pop(hand, .8, 24); this.fx.burst(hand.x, hand.y, hand.z, 5, 2.5); }
  /* his arm is still coming up on the first frames: keep the flash and the bolt at the hand */
  follow(P) { const b = this.last; if (!b?.on) return; b.off.set(P.hand.x - b.x, P.hand.y - .95, P.hand.z - b.z); this.fx.spr.position.copy(P.hand); this.fx.flash.position.copy(P.hand).y += .3; }
  at(b, out) { const k = 1 - clamp(b.t / 2.2, 0, 1), s = k * k * (3 - 2 * k); return out.set(b.x + b.dx * b.t + b.off.x * s, .95 + b.off.y * s, b.z + b.dz * b.t + b.off.z * s); }
  update(dt, H, onHit) {
    this.b.forEach((b, i) => {
      if (!b.on) { if (b.drawn) { b.drawn = false; this.outer.setMatrixAt(i, HIDE); this.core.setMatrixAt(i, HIDE); } return; }
      const t0 = b.t, t1 = Math.min(b.end, b.t + T.boltSpeed * dt), c = [];
      for (const e of H.list) { if (e.state === 'dead' || (e.state === 'down' && e.t > .3) || e.state === 'stun' /* a dazed foe is kept for the sword */ || b.hit.includes(e)) continue; const rx = e.pos.x - b.x, rz = e.pos.z - b.z, al = rx * b.dx + rz * b.dz, si = Math.abs(rx * b.dz - rz * b.dx); if (si < .18 + e.K.wide && al > t0 - .45 && al < t1 + .03 + e.K.wide) c.push([al, e]); }
      c.sort((p, q) => p[0] - q[0]); b.t = t1; for (const [al, e] of c) { if (!b.left) break; b.left--; b.hit.push(e); P1.set(b.x + b.dx * al, 1, b.z + b.dz * al); this.fx.burst(P1.x, 1, P1.z, 10, 4); onHit(e, b.dx, b.dz, P1); }
      this.at(b, P1); if (!b.left || b.t >= b.end) { b.on = false; if (b.left && b.wall) { this.fx.burst(P1.x, P1.y, P1.z, 10, 3); this.fx.dust(P1.x, P1.y, P1.z, b.dx, b.dz); onHit(null, b.dx, b.dz, P1); } }
      if ((b.tr += dt) > .012) { b.tr = 0; this.fx.spark(P1.x, P1.y, P1.z, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, .11, 0x7a2cff, .22); }
      Q.setFromAxisAngle(UP, b.yaw); b.drawn = true; this.outer.setMatrixAt(i, M.compose(P1, Q, S1.set(.3, .3, .95))); this.core.setMatrixAt(i, M.compose(P1, Q, S1.set(.12, .12, .6)));
    }); this.outer.instanceMatrix.needsUpdate = this.core.instanceMatrix.needsUpdate = true;
    for (let i = this.arcs.length - 1; i >= 0; i--) { const a = this.arcs[i]; a.t -= dt; a.g.visible = a.t > .1 || (a.t * 60 | 0) % 2 === 0; if (a.t <= 0) { this.drop(a); this.arcs.splice(i, 1); } }
    this.waveT += dt; this.wave.visible = this.waveT < .3; if (this.wave.visible) this.wave.scale.setScalar(this.waveR * (.45 + .55 * Math.min(1, this.waveT / .09)));
  }
  /* the ring always shows the true blast size; it fills in as the charge builds */
  charging(P, k) { const on = k > 0; this.ring.visible = this.orb.visible = on; if (!on) return; const full = k >= 1; this.ring.position.set(P.pos.x, .03, P.pos.z); this.ring.scale.setScalar(T.novaR * (full ? 1 + Math.sin(performance.now() * .03) * .012 : .15 + .85 * (1 - (1 - k) ** 2))); this.orb.position.copy(P.hilt).lerp(P.tip, .5); this.orb.scale.setScalar(.35 + .5 * k + (full ? Math.random() * .12 : 0)); if (Math.random() < .5) { const a = Math.random() * 6.283, r = T.novaR * k; this.fx.spark(P.pos.x + Math.cos(a) * r, .1, P.pos.z + Math.sin(a) * r, -Math.cos(a) * 3, 2.5, -Math.sin(a) * 3, .1, 0x9a4dff, .4); } }
  nova(P, H, onHit, R = T.novaR) {
    const c = P.pos, got = H.list.filter(e => e.state !== 'dead' && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R + e.K.wide && openLine(c.x, c.z, e.pos.x, e.pos.z)); const from = V(c.x, .9, c.z);
    const add = (to, fork) => { const g = arc(from, to, this.cam, Math.random, { fork, scale: 1.1 }); this.S.add(g); this.arcs.push({ g, t: .16 + Math.random() * .1 }); };
    got.slice(0, 9).forEach(e => add(V(e.pos.x, 1, e.pos.z), 1)); const a0 = Math.random() * 6; for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * 6.283, r = R * (.8 + Math.random() * .2); add(V(c.x + Math.cos(a) * r, .05, c.z + Math.sin(a) * r), 0); this.fx.burst(c.x + Math.cos(a) * r, .1, c.z + Math.sin(a) * r, 8, 4); }
    this.waveT = 0; this.waveR = R; this.wave.position.set(c.x, .035, c.z); this.fx.pop(from, 1.9, 60); this.fx.ft = this.fx.fd = .22; for (const e of got) { const dx = e.pos.x - c.x, dz = e.pos.z - c.z, l = Math.hypot(dx, dz) || 1; onHit(e, dx / l, dz / l, V(e.pos.x, 1, e.pos.z)); } return got.length;
  }
}
