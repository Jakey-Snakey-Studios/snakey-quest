/* The Y super: a giant cobra bursts out of the ground beside Jakey and fights for him. It bites whoever he faces, throws them, and sweeps its tail when he presses Y again. Out of reach, it dives and comes up next to him. */
import * as THREE from 'three';
import { clamp, wrap, damp, T } from './config.js';
import { pathOpen, openLine, collide } from './arena.js';
import { play } from './audio.js';
import { ST } from './hero.js';
import { thinOut } from './see.js';
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = V(), SIZE = 2.6, NR = 14, HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
/* frames in the one long clip it came with. bite: when the jaws close; reach: how far ahead of its body the head is then, in metres at full size */
const CUT = { rise: [14, 49], sway: [727, 799], long: [236, 288], mid: [364, 402], quick: [436, 474], spin: [505, 577], sink: [199, 224] }, BITE = { long: { hit: 260, reach: 5.3, rate: 1.9 }, mid: { hit: 377, reach: 4.0, rate: 1.55 }, quick: { hit: 451, reach: 4.1, rate: 1.55 } };
/* the gold rings, from the head down: each lies where two of these bones meet, so it goes right round her and bends with her */
const RINGS = ['BN__Neck_02', 'BN__Neck_01', 'BN_Spine_03', 'BN_Spine_02'];
/* the bones that bend when she has to bite lower or more to one side than the clip does (bend), from the ground up, and how much of what is missing each takes over */
const BENDS = [['BN_Spine_01', .3], ['BN_Spine_02', .4], ['BN_Spine_03', .5], ['BN__Neck_01', .8]], B0 = V(), B1 = V(), B2 = V(), BQ = new THREE.Quaternion(), BR = new THREE.Quaternion();
function band(m, ring) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => {
    was?.call(m, sh, r); sh.uniforms.uRingAt = ring.at; sh.uniforms.uRingOn = ring.on;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uRingAt; varying vec4 vRing;').replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vRing = vec4(0.);
      #ifdef USE_SKINNING
      for (int i = 0; i < 4; i++) vRing += skinWeight[i] * vec4(1. - step(.5, abs(vec4(skinIndex[i]) - uRingAt)));
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRingOn; varying vec4 vRing;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 ringS = vRing.xyz + vRing.yzw, ringD = abs(vRing.xyz / max(ringS, vec3(.001)) - .5);
      float ringK = min(1., dot((1. - smoothstep(vec3(.08), vec3(.15), ringD)) * step(vec3(.3), ringS), uRingOn));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .64, .16), ringK);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .28, ringK);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.42, .22, .04), ringK * .8);');
  }; m.customProgramCacheKey = () => (key ? key.call(m) : '') + 'ring';
}
export class Cobra {
  constructor(S, gltf, fx, rock) {
    this.fx = fx; /* how many places she has been through with him (0 to 3, and between while it shows), and how much bigger that makes her. The first number of ring.at is the bone nearest her head */ this.gk = 1; this.gold = 0; this.ring = { at: { value: new THREE.Vector4(-1, -1, -1, -1) }, on: { value: new THREE.Vector3() } }; this.g = new THREE.Group(); const inner = gltf.scene; inner.position.z = -.93; const turn = new THREE.Group(); turn.rotation.y = -Math.PI / 2; turn.scale.setScalar(SIZE); turn.add(inner); this.g.add(turn); S.add(this.g); this.bones = [];
    inner.traverse(o => { if (o.isBone && !/Tongue|_[LR]_|rootJoint/.test(o.name)) this.bones.push(o); if (/^BN_Head/.test(o.name)) this.head = o; if (/^BN_Mouth/.test(o.name)) this.jaw = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.metalness = 0; m.roughness = .5; m.color.setScalar(1.5); m.emissive.set(0xffc27a); m.emissiveMap = m.map; m.emissiveIntensity = .16; thinOut(m, { key: 'snake' }); band(m, this.ring); if (o.skeleton) this.ring.at.value.fromArray(RINGS.map(n => o.skeleton.bones.findIndex(b => b.name.startsWith(n)))); (this.mats ||= []).push(m); } });
    this.bends = BENDS.map(([n, k]) => ({ b: this.bones.find(b => b.name.startsWith(n)), k, q: new THREE.Quaternion() })).filter(o => o.b); this.bent = false; this.mix = new THREE.AnimationMixer(inner); this.a = {}; for (const n in CUT) { const c = THREE.AnimationUtils.subclip(gltf.animations[0], n, CUT[n][0], CUT[n][1], 24), a = this.a[n] = this.mix.clipAction(c); if (n !== 'sway') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    /* where she is to bite when somebody else tells her to: metres, seconds left, and whether the bite has begun */ this.aim = { live: false, on: false, x: 0, z: 0, t: 0 };
    /* broken ground round the hole: real rocks thrown up as it comes out, and the dark of the hole */
    this.rock = new THREE.InstancedMesh(rock.geometry, rock.material, NR * 2); this.rock.frustumCulled = false; this.rock.castShadow = this.rock.receiveShadow = true; S.add(this.rock); this.rs = Array.from({ length: NR * 2 }, () => ({ on: false, p: V(), v: V(), r: 0, w: 0, s: 0, l: 0 })); this.ri = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(8,5,4,.95)'); r.addColorStop(.6, 'rgba(14,9,7,.85)'); r.addColorStop(1, 'rgba(20,14,10,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); this.hole = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.hole.position.y = .02; this.hole.renderOrder = .6; S.add(this.hole); this.clear();
  }
  /* a nip (below) is not a call: he can still call her while it is on */
  get out() { return this.lent ? this.lent !== 'nip' : this.state !== 'off'; }
  get left() { return clamp(this.life / T.snakeTime, 0, 1); }
  size(k) { this.k = k; this.g.scale.setScalar(k * this.gk); this.hole.scale.setScalar(k); }
  /* she grows a little and wears one more gold ring for each place he has saved. Only what is seen: how far she bites and sweeps stays the same (lunge, and the tail in update) */
  grow(n) { if (n === this.gold) return; this.gold = n; this.gk = 1 + .05 * n; this.ring.on.value.set(clamp(n, 0, 1), clamp(n - 1, 0, 1), clamp(n - 2, 0, 1)); this.size(this.k); }
  /* how far the body has to lean for the jaws to close d metres away, never further than she could at her first size */
  lunge(d, reach) { return clamp(d / this.k, reach - 2.4, reach + 1.6) / this.gk - reach; }
  clear() { this.size(1); this.then = null; this.tint(false); this.lent = this.foe = null; this.aim.live = false; if (this.meal) this.meal.carry = null; this.state = 'off'; this.life = 0; this.meal = null; this.g.visible = this.hole.visible = false; for (const r of this.rs) r.on = false; for (let i = 0; i < NR * 2; i++) this.rock.setMatrixAt(i, HIDE); this.rock.instanceMatrix.needsUpdate = true; }
  go(n, fade = .12, rate = 1) { const a = this.a[n]; for (const k in this.a) if (k !== n && this.a[k].enabled && this.a[k].getEffectiveWeight() > 0) fade ? this.a[k].fadeOut(fade) : this.a[k].stop(); a.reset(); a.setEffectiveTimeScale(rate); a.setEffectiveWeight(1); if (fade) a.fadeIn(fade); a.play(); this.clip = n; this.ct = 0; }
  /* free ground for it to come up in, beside and a little ahead of him, never where it would hide him */
  place(P, yaw) { for (const r of [2.3, 1.8, 2.9, 3.5]) for (const w of [-.95, .95, -1.35, 1.35, -.5, .5, -1.9, 1.9, 0, 2.6, -2.6, Math.PI]) { const x = P.pos.x + Math.sin(yaw - w) * r, z = P.pos.z + Math.cos(yaw - w) * r; if (free(x, z, .8) && openLine(P.pos.x, P.pos.z, x, z, .4)) return [x, z]; } return [P.pos.x, P.pos.z]; }
  /* first call, or the end of a dive: up it comes */
  burst(P, H, hit, yaw) {
    if (this.lent === 'nip') this.quit(); const [x, z] = this.place(P, yaw), g = this.g, first = this.state !== 'dive'; g.position.set(x, -3.1, z); this.yaw = yaw; g.rotation.y = yaw; g.visible = this.hole.visible = true; this.hole.position.set(x, .02, z); this.state = 'rise'; this.t = 0; if (first) { this.life = T.snakeTime + ST.cobraT; this.sweeps = 0; } this.wait = .1; this.go('rise', 0, 2.1);
    this.fx.pop(v1.set(x, 1, z), 2.6, 70, 0xffb52e); this.fx.ft = this.fx.fd = .25; play('burst', first ? 1 : .6, { rate: first ? 1 : 1.25 }); play('hiss', .7, { delay: .25 });
    this.spew(x, z, Math.atan2(P.pos.x - x, P.pos.z - z));
    for (const e of H.list) { if (e.state === 'dead' || e.held) continue; const dx = e.pos.x - x, dz = e.pos.z - z, d = Math.hypot(dx, dz) || .01; if (d < 2.9 + e.K.wide) hit(e, first ? T.snakeBurst : T.snakeBurst * .5, dx / d, dz / d, 'snake'); }
  }
  /* ---------- a nip: she comes up small beside a foe, bites once and is gone. An execution or half a storm bar brings it on (Powers, in magic.js). done(e) does the harm, when the jaws close ---------- */
  nip(e, P, secs, done) {
    if (this.out) return false; if (this.lent === 'nip') this.snap(); this.drop(); this.tint(false); this.lent = 'nip'; this.foe = e; this.then = done; this.size(.6); this.rise(e.pos.x, e.pos.z, P, 2.5, Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z)); const a = this.aim; a.live = true; a.on = false; a.x = e.pos.x; a.z = e.pos.z; a.t = secs; play('hiss', .6, { rate: 1.35 }); return true;
  }
  snap() { const f = this.then, e = this.foe; this.then = null; if (f && e) f(e); }
  quit() { this.snap(); this.lent = this.foe = null; this.aim.live = false; this.state = 'off'; this.life = 0; this.g.visible = this.hole.visible = false; this.size(1); }
  /* the ground heaves up a few real stones, where the ground wave runs */
  heave(x, z, n = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = this.rs[this.ri = (this.ri + 1) % this.rs.length], k = .5 + Math.random() * 1.1; r.on = true; r.p.set(x + Math.sin(a) * .4, .05, z + Math.cos(a) * .4); r.v.set(Math.sin(a) * k, 2.4 + Math.random() * 2.6, Math.cos(a) * k); r.r = Math.random() * 6; r.w = (Math.random() - .5) * 12; r.s = .1 + Math.random() * .18; r.l = 2.2; } for (let i = 0; i < 6; i++) { const a = i * 1.047; this.fx.dust(x + Math.sin(a) * .5, .08, z + Math.cos(a) * .5, -Math.sin(a), -Math.cos(a)); } }
  /* rocks, dust and sparks where she breaks through. to: the way he stands, which stays clear */
  spew(x, z, to) {
    for (let i = 0; i < NR; i++) { const a = to + .75 + i / NR * 4.8 + Math.random() * .2, /* none toward him */ r = this.rs[this.ri = (this.ri + 1) % this.rs.length], k = 1.1 + Math.random() * 2.2; r.on = true; r.p.set(x + Math.sin(a) * .7, .1, z + Math.cos(a) * .7); r.v.set(Math.sin(a) * k, 3 + Math.random() * 4.5, Math.cos(a) * k); r.r = Math.random() * 6; r.w = (Math.random() - .5) * 14; r.s = .1 + Math.random() * .2; r.l = 9; }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; this.fx.dust(x + Math.sin(a) * .9, .1, z + Math.cos(a) * .9, -Math.sin(a) * 1.2, -Math.cos(a) * 1.2); this.fx.spark(x + Math.sin(a) * 1, .1, z + Math.cos(a), Math.sin(a) * 2, 4 + Math.random() * 3, Math.cos(a) * 2, .12, 0xffc648, .7, 6); }
  }
  /* ---------- the last fight. enemies.js tells her what to do here. Her own life clock and her own choices wait meanwhile ---------- */
  /* Varkas has her: up she comes on his side, with a cold light in her */
  take(e, P) { this.then = null; this.size(1); this.drop(); this.lent = 'foe'; this.foe = e; this.aim.live = false; this.life = 0; this.tint(true); this.rise(e.pos.x, e.pos.z, P, 3.2); }
  /* bite at this spot when the time is up. Too far off, or nothing clear between: she goes under and comes up beside it */
  strike(x, z, secs) { if (!this.lent) return; const a = this.aim; a.neck = null; const c = this.g.position, d = Math.hypot(x - c.x, z - c.z); a.live = true; a.on = false; a.x = x; a.z = z; a.t = secs; if (d < 2.4 || d > 5.6 || !openLine(c.x, c.z, x, z, 1.6)) this.rise(x, z, null, 4.1); }
  /* he has lost her. She dives, and answers Jakey again */
  loose() { if (!this.lent || this.lent === 'nip') return; this.tint(false); this.lent = this.foe = null; this.aim.live = false; this.life = 0; this.sweeps = 0; this.dive(); }
  /* the finish: she comes up behind the one on his knees and bites after this many seconds. Then she stays a moment, as his own again */
  avenge(e, P, secs) { this.then = null; this.size(1); this.drop(); this.tint(false); this.lent = 'own'; this.foe = e; const a = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z); this.rise(e.pos.x, e.pos.z, null, 3.9, a); this.strike(e.pos.x, e.pos.z, secs); this.aim.neck = e; }
  /* over to where the jaws have to be, by w (0 to 1): the clip bites at one height only, and that is over the head of whoever is on his knees. The clip has its own way again before the next frame */
  bend(w, to) { if (w < .005 || !this.head) return; for (const o of this.bends) o.q.copy(o.b.quaternion); this.bent = true; for (let i = 0; i < 3; i++) for (const o of this.bends) { const b = o.b; this.jaws(B0); b.getWorldPosition(B1); B0.sub(B1).normalize(); B2.copy(to).sub(B1).normalize(); BR.setFromUnitVectors(B0, B2); BQ.identity().slerp(BR, w * o.k); b.parent.getWorldQuaternion(BR); b.quaternion.premultiply(BR).premultiply(BQ).premultiply(BR.invert()); b.updateMatrixWorld(true); } }
  unbend() { if (!this.bent) return; this.bent = false; for (const o of this.bends) o.b.quaternion.copy(o.q); }
  /* up out of the ground r metres from a place, as near to the angle a as there is room for */
  rise(x, z, P, r, a = Math.atan2(this.g.position.x - x, this.g.position.z - z)) {
    let X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, ok = false; for (let k = 0; !ok && k < 3; k++) for (let i = 0; i < 12 && !ok; i++) { const w = a + (i + 1 >> 1) * (i % 2 ? .52 : -.52), q = r * (1 - k * .2), u = x + Math.sin(w) * q, v = z + Math.cos(w) * q; if (!free(u, v, .8) || !openLine(x, z, u, v, 1.6) || (P && Math.hypot(P.pos.x - u, P.pos.z - v) < 2)) continue; X = u; Z = v; ok = true; }
    const g = this.g; g.position.set(X, -3.1, Z); this.yaw = Math.atan2(x - X, z - Z); g.rotation.y = this.yaw; g.visible = this.hole.visible = true; this.hole.position.set(X, .02, Z); this.hole.material.opacity = 1; this.state = 'rise'; this.t = 0; this.lean = this.slip = 0; this.go('rise', 0, 2.1); this.fx.pop(v1.set(X, 1, Z), 2.2, 40, this.lent === 'foe' ? 0x9a5cff : 0xffb52e); play('burst', .6, { rate: 1.2 }); this.spew(X, Z, this.yaw);
  }
  tint(cold) { for (const m of this.mats || []) { m.emissive.set(cold ? 0x8a4cff : 0xffc27a); m.emissiveIntensity = cold ? .6 : .16; } }
  /* while she is lent: she watches her mark, or him, and bites on time. The harm is done by whoever sent her */
  serve(dt, P) {
    const nip = this.lent === 'nip', g = this.g, c = g.position, a = this.aim, b = BITE.quick, rate = nip ? 2.3 : b.rate, lead = (b.hit - CUT.quick[0]) / 24 / rate; this.t += dt;
    if (nip) { if (this.state === 'dive') { c.y = -3.4 * clamp((this.t - .12) / .5, 0, 1) ** 1.6; this.hole.material.opacity = damp(this.hole.material.opacity, this.t > .45 ? 0 : 1, 7, dt); this.mix.update(dt); if (this.t > .66) this.quit(); return; } /* she follows the foe until her head goes out */ if (a.live && !a.on && this.foe) { a.x = this.foe.pos.x; a.z = this.foe.pos.z; } }
    let x = P.pos.x, z = P.pos.z, turn = 4, lean = 0;
    if (this.state === 'rise') { c.y = Math.min(0, -3.1 + 3.1 * (1 - (1 - Math.min(1, this.t / .34)) ** 2)); if (this.t > .78 && !a.on) { this.state = 'idle'; this.go('sway', .2); } } else c.y = damp(c.y, 0, 12, dt);
    if (a.live) { x = a.x; z = a.z; turn = 14; a.t -= dt; if (!a.on && a.t <= lead && this.t > (nip ? .24 : .34)) { a.on = true; if (nip) a.t = lead; this.state = 'bite'; this.go('quick', .08, rate); this.slip = this.lunge(Math.hypot(x - c.x, z - c.z), b.reach); play('hiss', .7, { rate: 1.2 }); }
      if (nip && a.on && a.t <= 0 && this.then) { this.snap(); play('snap', .8, { rate: 1.15 }); this.fx.burst(a.x, .9, a.z, 14, 4, 0xffb52e); }
      if (a.on) lean = (this.slip || 0) * (a.t > 0 ? clamp(1 - a.t / .22, 0, 1) : 1 - clamp((-a.t - .2) / .4, 0, 1)); if (a.t < -.7) { a.live = a.on = false; this.state = 'idle'; this.go('sway', .2); if (nip) { this.state = 'dive'; this.t = 0; this.go('sink', .12, 1.5); } if (this.lent === 'own') { this.lent = this.foe = null; this.life = 3.5; this.wait = .4; this.sweeps = 3; } } }
    this.lean = lean; this.yaw = wrap(this.yaw + wrap(Math.atan2(x - c.x, z - c.z) - this.yaw) * (1 - Math.exp(-turn * dt))); g.rotation.y = this.yaw; g.children[0].position.z = this.lean; this.mix.update(dt); g.updateMatrixWorld(true);
    /* the back of his neck, wherever it is by now */ const n = a.neck; if (a.on && n?.B?.Neck && n.B.Spine2) { const w = a.t > 0 ? clamp(1 - a.t / .3, 0, 1) : 1 - clamp((-a.t - .2) / .4, 0, 1); n.g.updateMatrixWorld(true); n.B.Neck.getWorldPosition(v1).lerp(n.B.Spine2.getWorldPosition(v2), .35); v1.y += n.K.tall * .07; this.bend(w * w * (3 - 2 * w), S1.copy(v1)); }
  }
  /* Y again: one full turn, tail out */
  sweep() { if (this.lent || !/idle|bite/.test(this.state) || this.sweeps >= 3) return false; this.drop(); this.sweeps++; this.state = 'spin'; this.t = 0; this.did = new Set(); this.go('spin', .1, 1.75); play('hiss', .8, { rate: .85 }); play('swish', .9, { rate: .6, delay: .25 }); return true; }
  drop() { if (this.meal) { this.meal.carry = null; this.meal = null; } }
  dive() { this.drop(); this.state = 'dive'; this.t = 0; this.go('sink', .12, 1.5); play('burst', .4, { rate: 1.5 }); }
  /* who to bite: near the way he faces, in reach, not already beaten */
  choose(P, H, yaw) {
    const c = this.g.position; let best = 99, t = null; for (const e of H.list) { if (e.state === 'dead' || e.held || e.air || e.carry) continue; const x = e.pos.x - c.x, z = e.pos.z - c.z, d = Math.hypot(x, z); if (d > 6.6 + e.K.wide || d < .5 || !openLine(c.x, c.z, e.pos.x, e.pos.z, 1.9)) continue; const w = Math.abs(wrap(Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - yaw)), near = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), s = d * .5 + w * 2.6 + near * .25 - (/tell|lunge/.test(e.state) ? 2 : 0) + (e.state === 'down' ? 2 : 0) + (e.state === 'stun' ? 4 : 0) /* those are his to finish */; if (s < best) { best = s; t = e; } } return t;
  }
  update(dt, P, H, hit, yaw) {
    this.stones(dt); this.unbend(); if (this.state === 'off') return; if (this.lent) return this.serve(dt, P); this.t += dt; this.life -= dt; const g = this.g, c = g.position; let face = this.yaw, turn = 5;
    if (this.state === 'rise') { c.y = Math.min(0, -3.1 + 3.1 * (1 - (1 - Math.min(1, this.t / .34)) ** 2)); if (this.t > .78) { this.state = 'idle'; this.go('sway', .2); } }
    else if (this.state === 'dive') { c.y = -3.4 * clamp((this.t - .12) / .5, 0, 1) ** 1.6; if (this.t > .66) { if (this.life > .8 && !P.dead) this.burst(P, H, hit, yaw); else { this.state = 'off'; g.visible = this.hole.visible = false; } } }
    else if (this.state === 'idle') {
      this.wait -= dt; const far = Math.hypot(P.pos.x - c.x, P.pos.z - c.z); face = yaw; if (this.life <= 0 || P.dead) this.dive(); else if (far > 6.5) this.dive();
      else if (this.wait <= 0) { const e = this.choose(P, H, yaw); if (e) { const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z), n = d > 4.7 ? 'long' : Math.random() < .5 ? 'mid' : 'quick'; this.state = 'bite'; this.t = 0; this.prey = e; this.bn = n; this.done = false; this.go(n, .1, BITE[n].rate); this.slip = 0; } else this.wait = .12; }
    } else if (this.state === 'bite') {
      const b = BITE[this.bn], [f0, f1] = CUT[this.bn], fr = f0 + this.t * 24 * b.rate, e = this.prey;
      if (!this.done) { if (e.state !== 'dead') { const x = e.pos.x - c.x, z = e.pos.z - c.z; face = Math.atan2(x, z); turn = 14; this.slip = this.lunge(Math.hypot(x, z), b.reach); }
        if (fr >= b.hit) { this.done = true; this.jaws(v1); play('snap', .9); let n = 0; const sx = Math.sin(this.yaw), sz = Math.cos(this.yaw);
          const near = H.list.filter(q => q.state !== 'dead' && !q.held && Math.hypot(q.pos.x - v1.x, q.pos.z - v1.z) < 1.25 + q.K.wide * .8).sort((p, q) => (q === e) - (p === e)); for (const q of near) { if (n++ > 2) break; hit(q, T.snakeBite, sx, sz, 'snake'); if (n === 1 && !q.K.big && q.state === 'dead') { this.meal = q; q.carry = this; q.air = true; q.y = .1; } } if (n) this.fx.burst(v1.x, v1.y, v1.z, 12, 4, 0xffb52e); } }
      else if (this.meal && fr > b.hit + 10) this.fling(yaw);
      /* the body leans in as the head goes out, so the bite lands where the foe is */ const k = fr < b.hit ? clamp((fr - (b.hit - 7)) / 7, 0, 1) : 1 - clamp((fr - b.hit - 5) / 14, 0, 1); this.lean = (this.slip || 0) * k;
      if (fr >= f1 - 2) { this.fling(yaw); this.state = 'idle'; this.wait = .05; this.go('sway', .16); }
    } else if (this.state === 'spin') {
      const fr = CUT.spin[0] + this.t * 24 * 1.75; if (fr > 509 && fr < 556) { for (const b of this.bones) { v2.setFromMatrixPosition(b.matrixWorld); /* no wider for being bigger */ v2.x = c.x + (v2.x - c.x) / this.gk; v2.z = c.z + (v2.z - c.z) / this.gk; for (const e of H.list) { if (e.state === 'dead' || e.held || this.did.has(e) || Math.hypot(e.pos.x - v2.x, e.pos.z - v2.z) > .95 + e.K.wide) continue; this.did.add(e); const x = e.pos.x - c.x, z = e.pos.z - c.z, l = Math.hypot(x, z) || 1; hit(e, T.snakeTail, x / l, z / l, 'snake'); play('chop', .7, { gap: .05, rate: .8 }); } if (v2.y < .6 && Math.random() < dt * 7) this.fx.dust(v2.x, .08, v2.z, 0, 0); } }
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
