/* Joins one move to the next without a cross-fade. At a change the new pose is taken at once, and what is left between it and the pose that was on screen (and how fast each bone was turning) is let go of by a spring that never swings past.
   After Bollo (Gears Of War, 2018) and Daniel Holden (spring.h, MIT). Order, every step:
     back()       puts back the pose the mixer left, so that what was added last time never piles up (three.js only writes a bone when its value changed)
     mixer.update(dt), then raw(), then whatever else bends the body (spine, sword, feet that follow the clip)
     apply(dt)    the pose is final: the leftovers are laid over it. Feet that must stand still and a blade that must land are solved AFTER this
   cut(half)      call when the clip changes; half = seconds until half of what is left is gone: .05 to .07 into a blow or a hit, .1 to .12 for walking and coming to rest */
import * as THREE from 'three';
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), MOST = 14;
/* a turn as one arrow: its axis, as long as its angle. The short way round */
const log = (q, o) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); if (l < 1e-8) return o.set(0, 0, 0); return o.set(q.x, q.y, q.z).multiplyScalar(s * 2 * Math.atan2(l, q.w * s) / l); };
const exp = (v, o) => { const a = v.length(); return a < 1e-8 ? o.set(0, 0, 0, 1) : o.set(v.x, v.y, v.z, 0).multiplyScalar(Math.sin(a / 2) / a).set(o.x, o.y, o.z, Math.cos(a / 2)); };
THREE.Quaternion.prototype.multiplyScalar ||= function (k) { this.x *= k; this.y *= k; this.z *= k; this.w *= k; return this; };
export class Inert {
  /* bones: those that are turned. hips: the one whose place is carried over too, or null */
  constructor(bones, hips = null) { this.hips = hips; this.b = bones.map(b => ({ b, raw: b.quaternion.clone(), out: b.quaternion.clone(), was: b.quaternion.clone(), aim: b.quaternion.clone(), off: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3() })); if (hips) this.p = { raw: hips.position.clone(), out: hips.position.clone(), aim: hips.position.clone(), off: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3() }; this.half = .1; this.want = 0; this.late = false; this.fresh = true; this.on = false; }
  cut(half = .1) { this.want = half; }
  /* legs that were put on the ground after apply(): seen() notes what was really on screen, and take() starts the next join from there */
  seen(legs, dt) { this.legs ||= legs.map(b => { const o = this.b.find(x => x.b === b); return { o, q: b.quaternion.clone(), w: new THREE.Vector3() }; }); for (const l of this.legs) { if (dt > 1e-5) { q0.copy(l.q).invert().premultiply(l.o.b.quaternion); log(q0, l.w).divideScalar(dt); } l.q.copy(l.o.b.quaternion); } }
  take() { if (this.legs && !this.fresh) for (const l of this.legs) { l.o.out.copy(l.q); l.o.w.copy(l.w); } }
  /* a new scene, a teleport: nothing is carried over */
  reset() { this.fresh = true; this.want = 0; this.on = false; }
  back() { if (this.fresh) return; for (const o of this.b) o.b.quaternion.copy(o.raw); if (this.p) this.hips.position.copy(this.p.raw); }
  raw() { for (const o of this.b) o.raw.copy(o.b.quaternion); if (this.p) this.p.raw.copy(this.hips.position); }
  apply(dt) {
    const P = this.p; if (this.fresh) { this.fresh = false; this.want = 0; this.on = false; for (const o of this.b) { o.out.copy(o.b.quaternion); o.aim.copy(o.out); o.off.set(0, 0, 0); o.v.set(0, 0, 0); o.w.set(0, 0, 0); } if (P) { P.out.copy(this.hips.position); P.aim.copy(P.out); P.off.set(0, 0, 0); P.v.set(0, 0, 0); P.w.set(0, 0, 0); } return; }
    if (dt < 1e-5) { for (const o of this.b) o.b.quaternion.copy(o.out); if (P) this.hips.position.copy(P.out); return; }
    if (this.want) { this.half = this.want; this.want = 0; this.on = this.late = true; for (const o of this.b) { q0.copy(o.b.quaternion).invert().premultiply(o.out); log(q0, o.off); o.v.copy(o.w); } if (P) { P.off.copy(P.out).sub(this.hips.position); P.v.copy(P.w); } }
    else if (this.late) { /* one step later it is known how fast the new clip itself moves: only the difference has to be let go of */ this.late = false; for (const o of this.b) { q0.copy(o.aim).invert().premultiply(o.b.quaternion); log(q0, v0).divideScalar(dt); if (v0.length() < MOST * 3) o.v.sub(v0); } if (P) { v0.copy(this.hips.position).sub(P.aim).divideScalar(dt); P.v.sub(v0); } }
    for (const o of this.b) o.aim.copy(o.b.quaternion); if (P) P.aim.copy(this.hips.position);
    if (this.on) { const y = 2 * Math.LN2 / this.half, e = Math.exp(-y * dt); let left = 0; const ease = o => { v0.copy(o.v).addScaledVector(o.off, y); v1.copy(v0).multiplyScalar(dt).add(o.off); o.v.addScaledVector(v0, -y * dt).multiplyScalar(e); o.off.copy(v1).multiplyScalar(e); };
      for (const o of this.b) { if (o.v.length() > MOST) o.v.setLength(MOST); ease(o); o.b.quaternion.premultiply(exp(o.off, q0)).normalize(); left = Math.max(left, o.off.length()); } if (P) { ease(P); this.hips.position.add(P.off); } if (left < .002 && !this.late) this.on = false; }
    for (const o of this.b) { q0.copy(o.out).invert().premultiply(o.b.quaternion); log(q0, o.w).divideScalar(dt); o.was.copy(o.out); o.out.copy(o.b.quaternion); } if (P) { P.w.copy(this.hips.position).sub(P.out).divideScalar(dt); P.out.copy(this.hips.position); }
  }
}
