/* Magic bolts (moving, dodge nothing, pass through one foe) and the charged blast around Jakey. Below them the Powers: what each boss leaves him, and the marks his bolts leave on a foe. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { T, clamp, wrap } from './config.js';
import { rayWorld, openLine, collide } from './arena.js';
import { spellRing, bolt as arc } from '../fx.js';
import { play } from './audio.js';
import * as HERO from './hero.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), S1 = V(), P1 = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), N = 24;
/* things that are no foe and still catch a bolt: { x, z, hit }. finds.js puts the cold braziers of a sealed chest here and reads hit */
export const LAMPS = [];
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
  /* k: how much of a full bolt it is. The two at the sides of a split one are less */
  cast(pos, hand, yaw, k = 1) { const b = this.b.find(q => !q.on); if (!b) return; const w = rayWorld(pos.x, pos.z, Math.sin(yaw), Math.cos(yaw), T.boltRange, .8); if (k === 1) this.last = b; Object.assign(b, { on: true, k, x: pos.x, z: pos.z, dx: Math.sin(yaw), dz: Math.cos(yaw), yaw, t: 0, end: w.t, wall: !!w.n, left: 2, tr: 0 }); b.hit.length = 0; b.off.set(hand.x - pos.x, hand.y - .95, hand.z - pos.z); if (k === 1) this.fx.pop(hand, .8, 24); this.fx.burst(hand.x, hand.y, hand.z, 5, 2.5); }
  /* his arm is still coming up on the first frames: keep the flash and the bolt at the hand */
  follow(P) { const b = this.last; if (!b?.on) return; b.off.set(P.hand.x - b.x, P.hand.y - .95, P.hand.z - b.z); this.fx.spr.position.copy(P.hand); this.fx.flash.position.copy(P.hand).y += .3; }
  at(b, out) { const k = 1 - clamp(b.t / 2.2, 0, 1), s = k * k * (3 - 2 * k); return out.set(b.x + b.dx * b.t + b.off.x * s, .95 + b.off.y * s, b.z + b.dz * b.t + b.off.z * s); }
  update(dt, H, onHit) {
    this.b.forEach((b, i) => {
      if (!b.on) { if (b.drawn) { b.drawn = false; this.outer.setMatrixAt(i, HIDE); this.core.setMatrixAt(i, HIDE); } return; }
      const t0 = b.t, t1 = Math.min(b.end, b.t + T.boltSpeed * dt), c = [];
      for (const e of H.list) { if (e.state === 'dead' || (e.state === 'down' && e.t > .3) || e.state === 'stun' /* a dazed foe is kept for the sword */ || e.up /* in the air, over everything */ || b.hit.includes(e)) continue; const rx = e.pos.x - b.x, rz = e.pos.z - b.z, al = rx * b.dx + rz * b.dz, si = Math.abs(rx * b.dz - rz * b.dx); if (si < .18 + e.K.wide && al > t0 - .45 && al < t1 + .03 + e.K.wide) c.push([al, e]); }
      c.sort((p, q) => p[0] - q[0]); b.t = t1; for (const [al, e] of c) { if (!b.left) break; b.left--; b.hit.push(e); P1.set(b.x + b.dx * al, 1, b.z + b.dz * al); this.fx.burst(P1.x, 1, P1.z, 10, 4); onHit(e, b.dx, b.dz, P1, b.k); }
      for (let k = 0; k < LAMPS.length; k++) { const l = LAMPS[k]; if (l.hit) continue; const rx = l.x - b.x, rz = l.z - b.z, al = rx * b.dx + rz * b.dz; if (al > t0 - .45 && al < t1 + .7 && Math.abs(rx * b.dz - rz * b.dx) < .7) { l.hit = 1; this.fx.burst(l.x, 1.1, l.z, 16, 4, 0xffb04a); } }
      this.at(b, P1); if (!b.left || b.t >= b.end) { b.on = false; if (b.left && b.wall) { this.fx.burst(P1.x, P1.y, P1.z, 10, 3); this.fx.dust(P1.x, P1.y, P1.z, b.dx, b.dz); onHit(null, b.dx, b.dz, P1); } }
      if ((b.tr += dt) > .012) { b.tr = 0; this.fx.spark(P1.x, P1.y, P1.z, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, .11, 0x7a2cff, .22); }
      Q.setFromAxisAngle(UP, b.yaw); b.drawn = true; this.outer.setMatrixAt(i, M.compose(P1, Q, S1.set(.3, .3, .95))); this.core.setMatrixAt(i, M.compose(P1, Q, S1.set(.12, .12, .6)));
    }); this.outer.instanceMatrix.needsUpdate = this.core.instanceMatrix.needsUpdate = true;
    for (let i = this.arcs.length - 1; i >= 0; i--) { const a = this.arcs[i]; a.t -= dt; a.g.visible = a.t > .1 || this.fx.mild || (a.t * 60 | 0) % 2 === 0; if (a.t <= 0) { this.drop(a); this.arcs.splice(i, 1); } }
    this.waveT += dt; this.wave.visible = this.waveT < .3; if (this.wave.visible) this.wave.scale.setScalar(this.waveR * (.45 + .55 * Math.min(1, this.waveT / .09)));
  }
  /* the ring always shows the true blast size; it fills in as the charge builds */
  charging(P, k) { const on = k > 0; this.ring.visible = this.orb.visible = on; if (!on) return; const full = k >= 1; this.ring.position.set(P.pos.x, .03, P.pos.z); this.ring.scale.setScalar(T.novaR * (full ? 1 + Math.sin(performance.now() * .03) * .012 : .15 + .85 * (1 - (1 - k) ** 2))); this.orb.position.copy(P.hilt).lerp(P.tip, .5); this.orb.scale.setScalar(.35 + .5 * k + (full ? Math.random() * .12 : 0)); if (Math.random() < .5) { const a = Math.random() * 6.283, r = T.novaR * k; this.fx.spark(P.pos.x + Math.cos(a) * r, .1, P.pos.z + Math.sin(a) * r, -Math.cos(a) * 3, 2.5, -Math.sin(a) * 3, .1, 0x9a4dff, .4); } }
  nova(P, H, onHit, R = T.novaR) {
    const c = P.pos, got = H.list.filter(e => e.state !== 'dead' && !e.up && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R + e.K.wide && openLine(c.x, c.z, e.pos.x, e.pos.z)); const from = V(c.x, .9, c.z);
    const add = (to, fork) => { const g = arc(from, to, this.cam, Math.random, { fork, scale: 1.1 }); this.S.add(g); this.arcs.push({ g, t: .16 + Math.random() * .1 }); };
    got.slice(0, 9).forEach(e => add(V(e.pos.x, 1, e.pos.z), 1)); const a0 = Math.random() * 6; for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * 6.283, r = R * (.8 + Math.random() * .2); add(V(c.x + Math.cos(a) * r, .05, c.z + Math.sin(a) * r), 0); this.fx.burst(c.x + Math.cos(a) * r, .1, c.z + Math.sin(a) * r, 8, 4); }
    this.waveT = 0; this.waveR = R; this.wave.position.set(c.x, .035, c.z); this.fx.pop(from, 1.9, 60); this.fx.ft = this.fx.fd = .22; for (const e of got) { const dx = e.pos.x - c.x, dz = e.pos.z - c.z, l = Math.hypot(dx, dz) || 1; onHit(e, dx / l, dz / l, V(e.pos.x, 1, e.pos.z)); } return got.length;
  }
}
/* Seconds, metres and damage of the powers and the marks, in one place.
   late: a roll that begins this long before a blow lands counts as the last moment. slowFor, slowTo, slowGap: how long the world slows then, how far, and how often at most.
   skin, skinBoss, skinGap: how long foes and a boss go for the skin, and the wait before the next one. hold, wave, waveW, waveDmg, waveGap: the ground wave. half, near: the Lash works from half a bar, and not from here up, so a nearly full bar is never spent.
   bite: what the head does after an execution. markDmg: what one mark adds to a heavy strike. markFor: how long a mark lasts */
export const GIFT = { late: .24, slowFor: .22, slowTo: .4, slowGap: 2, skin: 2, skinBoss: 1.2, skinGap: 5, hold: 1, wave: 4, waveW: .8, waveDmg: 40, waveGap: 2.5, half: .5, near: .8, lashDmg: 35, bite: 100, markDmg: 16, markFor: 10 };
const { EL } = HERO;
export class Powers {
  /* c: { G, P, H, C, Q, Dn, CH, S3, fx, I, strike, toast }. n counts every use: the prompts and the Sergeant's drills read it */
  constructor(c) {
    Object.assign(this, c); this.n = { skin: 0, grave: 0, wave: 0, lash: 0, late: 0, marks: 0, full: 0, rise: 0, lunge: 0, smash: 0, ctr: 0 }; this.told = null; this.toldT = 0;
    /* what the foes take for him. enemies.js reads H.lure: while it is on, whoever it fools sees this in his place, and their blows land here */
    const L = this.lure = { on: false, t: 0, age: 0, pos: V(), dead: 0, scene: null, rolling: false, rollT: 0, rollD: 0, fools: e => L.on && !e.held && (!e.K.parts || (L.age < GIFT.skinBoss && e.theft !== 1)) && Math.hypot(e.pos.x - L.pos.x, e.pos.z - L.pos.z) < 9, hurt: () => { this.fx.burst(L.pos.x, 1, L.pos.z, 14, 4, 0x9fe8b0); play('flesh', .4, { rate: .8, gap: .05 }); } }; this.H.lure = L;
    this.w = { on: false, t: 0, x: 0, z: 0, dx: 0, dz: 0, far: 0, n: 0, hit: new Set() }; this.pull = { e: null, t: 0 }; this.clear(); this.body();
  }
  clear() { const L = this.lure; L.on = false; if (this.g) this.g.visible = false; this.w.on = false; this.pull.e = null; this.grave = 0; this.held = 0; this.rung = false; this.slowT = this.skinT = this.waveT = this.dotT = this.saidT = 0; }
  /* gifted is for the tests: a power without a story */
  has(id) { return !!(this.G.gifted?.[id] || (this.Q?.on && HERO.S.gifts?.[id])); }
  /* a boss is dead: his power, said a little later, when his name has gone from the screen */
  win(kind) { const g = HERO.give(kind); if (g) { this.told = g; this.toldT = 6; } }
  update(dt) {
    const { P, Dn, fx } = this, L = this.lure; this.slowT -= dt; this.skinT -= dt; this.waveT -= dt; this.saidT -= dt; if (this.told && !Dn.sc && !Dn.cine?.shot && (this.toldT -= dt) <= 0) { this.toast(this.told.name, 'A New Power. Read About It In The Journal'); play('charge', .6, { rate: 1.4 }); this.told = null; }
    if (L.on) { L.t -= dt; L.age += dt; if (this.mats) for (const m of this.mats) m.opacity = .6 * clamp(L.t * 2.2, 0, 1); if (Math.random() < dt * 26) { const a = Math.random() * 6.283; fx.spark(L.pos.x + Math.sin(a) * .35, Math.random() * 1.5, L.pos.z + Math.cos(a) * .35, 0, .7, 0, .08, 0x9fe8b0, .5); } if (L.t <= 0) { L.on = false; if (this.g) this.g.visible = false; fx.burst(L.pos.x, .8, L.pos.z, 20, 3, 0x9fe8b0); } }
    if (this.grave > 0 && !Dn.sc) this.call(dt); this.guard(P); if (this.w.on) this.roll(dt); if (this.pull.e) this.drag(dt); this.dots(dt);
  }

  /* ---------- a dodge at the last moment. main.js calls this as a roll begins ---------- */
  dodge() {
    if (!this.danger()) return false; const { G, P, H, Dn, fx } = this, ST = HERO.ST; this.n.late++; if (T.combat && this.slowT <= 0) { this.slowT = GIFT.slowGap; Dn.punch(GIFT.slowFor, GIFT.slowTo); } if (ST.late && !H.thief) { G.storm = Math.min(T.stormFull, G.storm + ST.late); fx.burst(P.pos.x, .9, P.pos.z, 12, 3, 0xffc648); }
    if (this.skinT <= 0 && this.has('skin')) this.shed(); return true;
  }
  /* is a blow, a mark on the ground, a thrown weapon or a shot about to land on him? */
  danger() {
    const { P, H, Q } = this, x = P.pos.x, z = P.pos.z, s = GIFT.late;
    for (const e of H.list) {
      if (e.held || (e.state !== 'tell' && !(e.state === 'lunge' && !e.done))) continue; const A = e.A || e.K, dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz) || .01;
      if (e.state === 'lunge') { if (A.charge ? d < A.hit + A.rush * s * .5 && (e.lx * dx + e.lz * dz) / d > .5 : d < A.hit + 1.2) return true; continue; }
      if (A.feint || A.shots || A.leap || A.fling || A.charge || (!e.A && e.K.shot) || H.tell(e) - e.t > s || d > A.ring + .1) continue; return true;
    }
    if (H.spots) for (const q of H.spots) if (q.on && q.d - q.t < s && Math.hypot(x - q.x, z - q.z) < q.r) return true;
    const h = H.thrown; if (h?.on && h.s === 0 && !h.hit && this.nears(h, 15, s)) return true;
    if (Q?.shots) for (const q of Q.shots) if (this.nears(q, q.v, s)) return true; return false;
  }
  /* something in the air, at speed v along dx, dz: does it reach him within s seconds? */
  nears(q, v, s) { const x = this.P.pos.x - q.x, z = this.P.pos.z - q.z, al = x * q.dx + z * q.dz; return al > 0 && al < v * s + .5 && Math.abs(x * q.dz - z * q.dx) < .8; }

  /* ---------- the Ruin King's: a skin stays behind, and foes attack it ---------- */
  /* the skin is his own body, pale and hollow. Made once, at the start, so nothing is built in a fight */
  body() {
    const from = this.P.root.children?.[0], sil = new Set(this.P.sil || []); if (!from?.isObject3D || !this.S3) return; const b = clone(from), a = [], c = [], off = []; from.traverse(o => a.push(o)); b.traverse(o => c.push(o)); if (a.length !== c.length) return;
    const made = new Map(), pale = o => { const k = o.material.map || null; if (!made.has(k)) made.set(k, new THREE.MeshBasicMaterial({ map: k, color: 0xa8f0b8, transparent: true, opacity: 0 })); return made.get(k); }; a.forEach((o, i) => { const m = c[i]; if (sil.has(o)) { off.push(m); return; } if (!m.isMesh) return; m.material = pale(o); m.castShadow = m.receiveShadow = false; m.renderOrder = 3; m.frustumCulled = false; });
    this.mats = [...made.values()]; this.pose = a.map((o, i) => [o, c[i]]).filter(([o]) => !sil.has(o)); for (const m of off) m.removeFromParent(); this.g = new THREE.Group(); this.g.add(b); this.g.visible = false; this.S3.add(this.g);
  }
  shed() {
    const { P, fx } = this, L = this.lure; this.n.skin++; this.skinT = GIFT.skinGap; L.on = true; L.t = GIFT.skin; L.age = 0; L.pos.set(P.pos.x, 0, P.pos.z); if (this.g) { for (const [o, c] of this.pose) { c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); } this.g.position.copy(L.pos); this.g.rotation.y = P.root.rotation.y; this.g.visible = true; for (const m of this.mats) m.opacity = .6; }
    fx.burst(L.pos.x, 1, L.pos.z, 26, 3, 0x9fe8b0); play('hiss', .5, { rate: 1.5 });
  }
  /* what a foe throws goes at the skin too, while it is fooled */
  shoot(e, k, a) { const Q = this.Q, P = Q.P; if (this.lure.on && this.lure.fools(e)) Q.P = this.lure; Q.shoot(e, k, a); Q.P = P; }

  /* ---------- the Gravelord's: after an execution a cobra bites the next foe. main.js calls fin() ---------- */
  fin() { if (this.has('grave')) this.grave = 5; }
  call(dt) {
    this.grave -= dt; const { P, H, C } = this; if (C.out || H.thief || H.begs) return; let best = 7, t = null; for (const e of H.list) { if (e.held || e.up || e.air || e.carry || !/chase|tell|recover|lunge|roar/.test(e.state)) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < best && openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z)) { best = d; t = e; } }
    if (!t) return; this.grave = 0; this.n.grave++; C.nip(t, P, .7, e => this.bite(e, GIFT.bite));
  }
  /* her jaws close on it. Nothing here breaks off a boss's blow */
  bite(e, dmg) { if (e.state === 'dead' || e.held || e.up || !this.H.list.includes(e) /* gone from the field before her jaws closed */) return false; const P = this.P, x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, l = Math.hypot(x, z) || 1; this.strike(e, dmg, x / l, z / l, P1.set(e.pos.x, 1, e.pos.z), .4, !e.K.boss, 'byMagic', 'snake'); this.fx.stain(e.pos.x, e.pos.z, 1, false); return e.state !== 'dead'; }

  /* ---------- the Bridge Keeper's: guard held for a second and let go breaks the ground ahead ---------- */
  guard(P) {
    if (P.blocking) { this.held = P.blockT; if (!this.rung && this.held >= GIFT.hold && this.waveT <= 0 && this.has('wave')) { this.rung = true; play('hitstone', .5, { rate: .6 }); play('charge', .35, { rate: 1.8 }); this.C.heave?.(P.pos.x + Math.sin(P.aim) * .7, P.pos.z + Math.cos(P.aim) * .7, 3); this.buzz?.(.3, .5, 110); } return; }
    const ok = this.rung; this.held = 0; this.rung = false; /* a guard that was beaten down, or left for a roll or a blast with the button still held, sends nothing */ if (!ok || this.I.block || this.Dn.cine?.locked || P.blockCool > .5 || P.dead || P.scene || P.rolling) return; this.wave(P);
  }
  wave(P) {
    const w = this.w, G = this.G; this.n.wave++; this.waveT = GIFT.waveGap; w.on = true; w.t = 0; w.n = 0; w.x = P.pos.x; w.z = P.pos.z; w.dx = Math.sin(P.aim); w.dz = Math.cos(P.aim); w.far = Math.min(GIFT.wave, rayWorld(w.x, w.z, w.dx, w.dz, GIFT.wave, .5).t); w.hit.clear(); if (!P.sw) P.castT = 0;
    play('burst', .6, { rate: 1.2 }); play('thump', .8, { rate: .8 }); G.trauma = Math.min(.7, G.trauma + .4); this.buzz?.(.8, .4, 200);
  }
  roll(dt) {
    const w = this.w, { H, C, fx } = this; w.t += dt; const f = Math.min(w.far, w.t * 14); while (w.n * .9 + .8 <= f) { const r = w.n++ * .9 + .8, x = w.x + w.dx * r, z = w.z + w.dz * r; C.heave?.(x, z, 5); for (let i = 0; i < 5; i++) fx.spark(x + (Math.random() - .5), .1, z + (Math.random() - .5), w.dx * 2, 2 + Math.random() * 2, w.dz * 2, .12, 0xffb52e, .45, 5); play('hitstone', .5, { gap: .04, rate: .8 }); }
    for (const e of H.list) {
      if (w.hit.has(e) || e.state === 'dead' || e.held || e.up) continue; const x = e.pos.x - w.x, z = e.pos.z - w.z, al = x * w.dx + z * w.dz; if (al < -.2 || al > f + e.K.wide || Math.abs(x * w.dz - z * w.dx) > GIFT.waveW + e.K.wide || !openLine(w.x, w.z, e.pos.x, e.pos.z)) continue; w.hit.add(e); const big = e.K.big;
      this.strike(e, GIFT.waveDmg, w.dx, w.dz, P1.set(e.pos.x, 1, e.pos.z), 1, !big, 'bySword', 'wave'); if (!big && e.state !== 'dead' && e.state !== 'post') { H.launch(e, w.dx, w.dz, 4, 5); H.lay(e); }
    }
    if (f >= w.far) w.on = false;
  }

  /* ---------- the Queen's: the cobra button at half a bar pulls one foe into reach ---------- */
  get ready() { const s = this.G.storm / T.stormFull; return s >= GIFT.half && s < GIFT.near && this.able; }
  get able() { return !!T.combat && this.has('lash') && !this.C.out && !this.H.thief && !this.H.begs; }
  lash() {
    if (!this.able || this.G.storm < T.stormFull * GIFT.half) return false; if (!this.ready) { this.no('Nearly Full. She Is Waiting For The Rest'); return false; } const { G, P, H, C } = this, e = this.pick(); if (!e) { this.no('Nobody To Pull'); return false; }
    G.storm -= T.stormFull * GIFT.half; this.n.lash++; if (!P.sw) P.castT = 0; C.nip(e, P, .55, t => { if (!this.bite(t, GIFT.lashDmg)) return; H.daze(t, true); t.wise = T.stun + 3; t.kx = t.kz = 0; this.pull.e = t; this.pull.t = .3; play('pull', .7); play('swish', .6, { rate: .8 }); }); return true;
  }
  no(words) { play('click', .5); if (this.saidT > 0) return; this.saidT = 3; this.Q?.feed(words); }
  /* the one he pushes toward, or the camera faces. Big ones are too heavy */
  pick() {
    const { P, H, I, CH } = this, d0 = Math.hypot(I.mx, I.mz) > .3 ? Math.atan2(I.mx, I.mz) : CH ? CH.yaw : P.aim; let best = 99, t = null; for (const e of H.list) { if (e.K.big || e.held || e.up || e.air || e.carry || !/chase|tell|recover|lunge|stun/.test(e.state)) continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z), w = Math.abs(wrap(Math.atan2(x, z) - d0)); if (d < 2.4 || d > 11 || w > .9 || !openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z, 1)) continue; const s = d * .25 + w * 4 - (e.K.range ? 1.5 : 0); if (s < best) { best = s; t = e; } } return t;
  }
  drag(dt) {
    const q = this.pull, e = q.e, p = this.P.pos, x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z) || .01, left = d - (1.15 + e.K.wide); q.t -= dt; if (e.state !== 'stun' || e.held || q.t <= -.1 || left < .05) { q.e = null; return; }
    const go = Math.min(left, left * dt / Math.max(dt, q.t)); e.pos.x -= x / d * go; e.pos.z -= z / d * go; collide(e.pos, e.K.r); this.fx.spark(e.pos.x, .6, e.pos.z, x / d * 2, .6, z / d * 2, .12, 0xffc648, .35);
  }

  /* ---------- marks: main.js counts the bolts (hexed), and each one that lands leaves a mark here, three at most. A heavy strike or a counter spends them. e.id is new for every foe, so a body used again carries none over ---------- */
  marks(e) { return e.markId === e.id && e.markT > (this.H.now || 0) ? e.marks : 0; }
  mark(e, n = 1) { if (e.state === 'dead' || e.held) return; e.marks = Math.min(3, this.marks(e) + n); e.markId = e.id; e.markT = (this.H.now || 0) + GIFT.markFor; }
  most() { let n = 0; for (const e of this.H.list) if (e.state !== 'dead') n = Math.max(n, this.marks(e)); return n; }
  /* as many small lights circle over its head as it has marks */
  dots(dt) {
    if ((this.dotT -= dt) > 0) return; this.dotT = .045; const { H, fx } = this, t = (H.now || 0) * 3; for (const e of H.list) { const m = e.state === 'dead' || e.held ? 0 : this.marks(e); if (!m) continue; const y = (e.state === 'down' ? .7 : e.K.tall + .3) + (e.y || 0), r = .2 + e.K.wide * .3; for (let i = 0; i < m; i++) { const a = t + i * 2.094; fx.spark(e.pos.x + Math.sin(a) * r, y, e.pos.z + Math.cos(a) * r, 0, 0, 0, .1, 0xc8a0ff, .12); } }
  }
  /* the blow has landed: the marks burst, and the sword's own nature goes with them */
  spend(e, m) {
    const { H, P, Q, fx } = this, ST = HERO.ST, el = ST.el, c = EL[el]?.[3] || 0xb48cff, x = e.pos.x, z = e.pos.z, h = e.K.tall * .6, D = GIFT.markDmg * m * ST.sword; e.marks = 0; this.n.marks++; if (m > 2) this.n.full++; fx.pop(P1.set(x, h, z), .6 + .35 * m, 26, c); fx.burst(x, h, z, 8 + m * 7, 5, c); play('burst', .25 + .1 * m, { rate: 1.6, gap: .05 });
    if (el === 'fire') { for (const q of H.list) if (q.state !== 'dead' && !q.held && Math.hypot(q.pos.x - x, q.pos.z - z) < 2.6) { q.burnD = Math.max(q.burn > 0 ? q.burnD || 0 : 0, D * .1); q.burn = 3; } }
    else if (el === 'frost') { e.chill = e.shock = 5; /* and it stays down longer */ if (e.state === 'down' && !e.K.big) e.t = Math.min(e.t, -.35 * m); }
    else if (el === 'blood') P.hp = Math.min(P.max, P.hp + 3 * m);
    else if (el === 'storm') { let a = null; for (let i = 0; i < 2; i++) { let b = 5, t = null; for (const q of H.list) { if (q === e || q === a || q.state === 'dead' || q.held) continue; const d = Math.hypot(q.pos.x - x, q.pos.z - z); if (d < b) { b = d; t = q; } } if (!t) break; Q?.arc(e, t, c); a = t; H.knock(t, D * .5, 0, 0, 'bolt'); } }
  }
}
