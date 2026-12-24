/* The Y super: a giant cobra bursts out of the ground beside Jakey and fights for him. It bites whoever he faces, throws them, and sweeps its tail when he presses Y again. Out of reach, it dives and comes up next to him. */
import * as THREE from 'three';
import { clamp, wrap, damp, T } from './config.js';
import { pathOpen, openLine, collide } from './arena.js';
import { play } from './audio.js';
import { thinOut } from './see.js';
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = V(), SIZE = 2.6, NR = 14, HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
/* frames in the one long clip it came with. bite: when the jaws close; reach: how far ahead of its body the head is then, in metres at full size */
const CUT = { rise: [14, 49], sway: [727, 799], long: [236, 288], mid: [364, 402], quick: [436, 474], spin: [505, 577], sink: [199, 224] }, BITE = { long: { hit: 260, reach: 5.3, rate: 1.9 }, mid: { hit: 377, reach: 4.0, rate: 1.55 }, quick: { hit: 451, reach: 4.1, rate: 1.55 } };
export class Cobra {
  constructor(S, gltf, fx, rock) {
    this.fx = fx; this.g = new THREE.Group(); const inner = gltf.scene; inner.position.z = -.93; const turn = new THREE.Group(); turn.rotation.y = -Math.PI / 2; turn.scale.setScalar(SIZE); turn.add(inner); this.g.add(turn); S.add(this.g); this.bones = [];
    inner.traverse(o => { if (o.isBone && !/Tongue|_[LR]_|rootJoint/.test(o.name)) this.bones.push(o); if (/^BN_Head/.test(o.name)) this.head = o; if (/^BN_Mouth/.test(o.name)) this.jaw = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.metalness = 0; m.roughness = .5; m.color.setScalar(1.5); m.emissive.set(0xffc27a); m.emissiveMap = m.map; m.emissiveIntensity = .16; thinOut(m, { key: 'snake' }); } });
    this.mix = new THREE.AnimationMixer(inner); this.a = {}; for (const n in CUT) { const c = THREE.AnimationUtils.subclip(gltf.animations[0], n, CUT[n][0], CUT[n][1], 24), a = this.a[n] = this.mix.clipAction(c); if (n !== 'sway') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    /* broken ground round the hole: real rocks thrown up as it comes out, and the dark of the hole */
    this.rock = new THREE.InstancedMesh(rock.geometry, rock.material, NR * 2); this.rock.frustumCulled = false; this.rock.castShadow = this.rock.receiveShadow = true; S.add(this.rock); this.rs = Array.from({ length: NR * 2 }, () => ({ on: false, p: V(), v: V(), r: 0, w: 0, s: 0, l: 0 })); this.ri = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(8,5,4,.95)'); r.addColorStop(.6, 'rgba(14,9,7,.85)'); r.addColorStop(1, 'rgba(20,14,10,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); this.hole = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.hole.position.y = .02; this.hole.renderOrder = .6; S.add(this.hole); this.clear();
  }
  get out() { return this.state !== 'off'; }
  get left() { return clamp(this.life / T.snakeTime, 0, 1); }
  clear() { if (this.meal) this.meal.carry = null; this.state = 'off'; this.life = 0; this.meal = null; this.g.visible = this.hole.visible = false; for (const r of this.rs) r.on = false; for (let i = 0; i < NR * 2; i++) this.rock.setMatrixAt(i, HIDE); this.rock.instanceMatrix.needsUpdate = true; }
  go(n, fade = .12, rate = 1) { const a = this.a[n]; for (const k in this.a) if (k !== n && this.a[k].enabled && this.a[k].getEffectiveWeight() > 0) fade ? this.a[k].fadeOut(fade) : this.a[k].stop(); a.reset(); a.setEffectiveTimeScale(rate); a.setEffectiveWeight(1); if (fade) a.fadeIn(fade); a.play(); this.clip = n; this.ct = 0; }
  /* free ground for it to come up in, beside and a little ahead of him, never where it would hide him */
  place(P, yaw) { for (const r of [2.3, 1.8, 2.9, 3.5]) for (const w of [-.95, .95, -1.35, 1.35, -.5, .5, -1.9, 1.9, 0, 2.6, -2.6, Math.PI]) { const x = P.pos.x + Math.sin(yaw - w) * r, z = P.pos.z + Math.cos(yaw - w) * r; if (free(x, z, .8) && openLine(P.pos.x, P.pos.z, x, z, .4)) return [x, z]; } return [P.pos.x, P.pos.z]; }
  /* first call, or the end of a dive: up it comes */
  burst(P, H, hit, yaw) {
    const [x, z] = this.place(P, yaw), g = this.g, first = this.state !== 'dive'; g.position.set(x, -3.1, z); this.yaw = yaw; g.rotation.y = yaw; g.visible = this.hole.visible = true; this.hole.position.set(x, .02, z); this.state = 'rise'; this.t = 0; if (first) { this.life = T.snakeTime; this.sweeps = 0; } this.wait = .1; this.go('rise', 0, 2.1);
    this.fx.pop(v1.set(x, 1, z), 2.6, 70, 0xffb52e); this.fx.ft = this.fx.fd = .25; play('burst', first ? 1 : .6, { rate: first ? 1 : 1.25 }); play('hiss', .7, { delay: .25 });
    const to = Math.atan2(P.pos.x - x, P.pos.z - z); for (let i = 0; i < NR; i++) { const a = to + .75 + i / NR * 4.8 + Math.random() * .2, /* none toward him */ r = this.rs[this.ri = (this.ri + 1) % this.rs.length], k = 1.1 + Math.random() * 2.2; r.on = true; r.p.set(x + Math.sin(a) * .7, .1, z + Math.cos(a) * .7); r.v.set(Math.sin(a) * k, 3 + Math.random() * 4.5, Math.cos(a) * k); r.r = Math.random() * 6; r.w = (Math.random() - .5) * 14; r.s = .1 + Math.random() * .2; r.l = 9; }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; this.fx.dust(x + Math.sin(a) * .9, .1, z + Math.cos(a) * .9, -Math.sin(a) * 1.2, -Math.cos(a) * 1.2); this.fx.spark(x + Math.sin(a) * 1, .1, z + Math.cos(a), Math.sin(a) * 2, 4 + Math.random() * 3, Math.cos(a) * 2, .12, 0xffc648, .7, 6); }
    for (const e of H.list) { if (e.state === 'dead' || e.held) continue; const dx = e.pos.x - x, dz = e.pos.z - z, d = Math.hypot(dx, dz) || .01; if (d < 2.9 + e.K.wide) hit(e, first ? T.snakeBurst : T.snakeBurst * .5, dx / d, dz / d, 'snake'); }
  }
  /* Y again: one full turn, tail out */
  sweep() { if (!/idle|bite/.test(this.state) || this.sweeps >= 3) return false; this.drop(); this.sweeps++; this.state = 'spin'; this.t = 0; this.did = new Set(); this.go('spin', .1, 1.75); play('hiss', .8, { rate: .85 }); play('swish', .9, { rate: .6, delay: .25 }); return true; }
  drop() { if (this.meal) { this.meal.carry = null; this.meal = null; } }
  dive() { this.drop(); this.state = 'dive'; this.t = 0; this.go('sink', .12, 1.5); play('burst', .4, { rate: 1.5 }); }
  /* who to bite: near the way he faces, in reach, not already beaten */
  choose(P, H, yaw) {
    const c = this.g.position; let best = 99, t = null; for (const e of H.list) { if (e.state === 'dead' || e.held || e.air || e.carry) continue; const x = e.pos.x - c.x, z = e.pos.z - c.z, d = Math.hypot(x, z); if (d > 6.6 + e.K.wide || d < .5 || !openLine(c.x, c.z, e.pos.x, e.pos.z, 1.9)) continue; const w = Math.abs(wrap(Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - yaw)), near = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), s = d * .5 + w * 2.6 + near * .25 - (/tell|lunge/.test(e.state) ? 2 : 0) + (e.state === 'down' ? 2 : 0) + (e.state === 'stun' ? 4 : 0) /* those are his to finish */; if (s < best) { best = s; t = e; } } return t;
  }
  update(dt, P, H, hit, yaw) {
    this.stones(dt); if (this.state === 'off') return; this.t += dt; this.life -= dt; const g = this.g, c = g.position; let face = this.yaw, turn = 5;
    if (this.state === 'rise') { c.y = Math.min(0, -3.1 + 3.1 * (1 - (1 - Math.min(1, this.t / .34)) ** 2)); if (this.t > .78) { this.state = 'idle'; this.go('sway', .2); } }
    else if (this.state === 'dive') { c.y = -3.4 * clamp((this.t - .12) / .5, 0, 1) ** 1.6; if (this.t > .66) { if (this.life > .8 && !P.dead) this.burst(P, H, hit, yaw); else { this.state = 'off'; g.visible = this.hole.visible = false; } } }
    else if (this.state === 'idle') {
      this.wait -= dt; const far = Math.hypot(P.pos.x - c.x, P.pos.z - c.z); face = yaw; if (this.life <= 0 || P.dead) this.dive(); else if (far > 6.5) this.dive();
      else if (this.wait <= 0) { const e = this.choose(P, H, yaw); if (e) { const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z), n = d > 4.7 ? 'long' : Math.random() < .5 ? 'mid' : 'quick'; this.state = 'bite'; this.t = 0; this.prey = e; this.bn = n; this.done = false; this.go(n, .1, BITE[n].rate); this.slip = 0; } else this.wait = .12; }
    } else if (this.state === 'bite') {
      const b = BITE[this.bn], [f0, f1] = CUT[this.bn], fr = f0 + this.t * 24 * b.rate, e = this.prey;
      if (!this.done) { if (e.state !== 'dead') { const x = e.pos.x - c.x, z = e.pos.z - c.z; face = Math.atan2(x, z); turn = 14; this.slip = clamp(Math.hypot(x, z) - b.reach, -2.4, 1.6); }
        if (fr >= b.hit) { this.done = true; this.jaws(v1); play('snap', .9); let n = 0; const sx = Math.sin(this.yaw), sz = Math.cos(this.yaw);
          const near = H.list.filter(q => q.state !== 'dead' && !q.held && Math.hypot(q.pos.x - v1.x, q.pos.z - v1.z) < 1.25 + q.K.wide * .8).sort((p, q) => (q === e) - (p === e)); for (const q of near) { if (n++ > 2) break; hit(q, T.snakeBite, sx, sz, 'snake'); if (n === 1 && !q.K.big && q.state === 'dead') { this.meal = q; q.carry = this; q.air = true; q.y = .1; } } if (n) this.fx.burst(v1.x, v1.y, v1.z, 12, 4, 0xffb52e); } }
      else if (this.meal && fr > b.hit + 10) this.fling(yaw);
      /* the body leans in as the head goes out, so the bite lands where the foe is */ const k = fr < b.hit ? clamp((fr - (b.hit - 7)) / 7, 0, 1) : 1 - clamp((fr - b.hit - 5) / 14, 0, 1); this.lean = (this.slip || 0) * k;
      if (fr >= f1 - 2) { this.fling(yaw); this.state = 'idle'; this.wait = .05; this.go('sway', .16); }
    } else if (this.state === 'spin') {
      const fr = CUT.spin[0] + this.t * 24 * 1.75; if (fr > 509 && fr < 556) { for (const b of this.bones) { v2.setFromMatrixPosition(b.matrixWorld); for (const e of H.list) { if (e.state === 'dead' || e.held || this.did.has(e) || Math.hypot(e.pos.x - v2.x, e.pos.z - v2.z) > .95 + e.K.wide) continue; this.did.add(e); const x = e.pos.x - c.x, z = e.pos.z - c.z, l = Math.hypot(x, z) || 1; hit(e, T.snakeTail, x / l, z / l, 'snake'); play('chop', .7, { gap: .05, rate: .8 }); } if (v2.y < .6 && Math.random() < dt * 7) this.fx.dust(v2.x, .08, v2.z, 0, 0); } }
      if (fr >= CUT.spin[1] - 2) { this.state = 'idle'; this.wait = .1; this.go('sway', .18); }
    }
    this.yaw = wrap(this.yaw + wrap(face - this.yaw) * (1 - Math.exp(-turn * dt))); g.rotation.y = this.yaw; if (this.state !== 'bite') this.lean = damp(this.lean || 0, 0, 10, dt); g.children[0].position.z = this.lean; this.mix.update(dt); g.updateMatrixWorld(true);
    if (this.meal) { const e = this.meal; this.jaws(v1); e.pos.x = v1.x; e.pos.z = v1.z; e.y = Math.max(0, v1.y - e.K.tall * .55); e.o.position.y = e.y; e.t = Math.min(e.t, .3); }
    this.hole.material.opacity = damp(this.hole.material.opacity, this.state === 'dive' && this.t > .45 ? 0 : 1, 7, dt);
  }
  fling(yaw) { const e = this.meal; if (!e) return; this.meal = null; e.carry = null; const a = yaw + (Math.random() - .5) * .8; H_launch(e, Math.sin(a), Math.cos(a)); play('swish', .7, { rate: .8 }); }
  jaws(out) { this.head.getWorldPosition(out); this.jaw?.getWorldPosition(v2); if (this.jaw) out.lerp(v2, .7); out.x += Math.sin(this.yaw) * .35; out.z += Math.cos(this.yaw) * .35; return out; }
  stones(dt) { let any = false; for (let i = 0; i < this.rs.length; i++) { const r = this.rs[i]; if (!r.on) continue; any = true; r.l -= dt; r.v.y -= 15 * dt; r.p.addScaledVector(r.v, dt); r.r += r.w * dt; if (r.p.y < r.s * .1) { r.p.y = r.s * .1; r.v.set(0, 0, 0); r.w = 0; } const k = r.s * clamp(r.l * 2, 0, 1); if (r.l <= 0) { r.on = false; this.rock.setMatrixAt(i, HIDE); } else this.rock.setMatrixAt(i, M.compose(r.p, Q.setFromEuler(E.set(r.r, r.r * .7, 0)), S1.setScalar(k))); } if (any) this.rock.instanceMatrix.needsUpdate = true; }
}
/* a bitten foe leaves its jaws high and fast; walls, fires and other foes do the rest */
function H_launch(e, x, z) { e.kx = x * 9; e.kz = z * 9; e.vy = 3.4; e.y = Math.max(e.y, .3); e.air = true; e.bowl = 0; collide(e.pos, e.K.r); }
const free = (x, z, r) => pathOpen(x, z, x, z, r);
