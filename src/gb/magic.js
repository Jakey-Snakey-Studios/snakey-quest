/* Magic bolts (moving, dodge nothing, pass through one foe) and the charged blast around Jakey. Below them the Powers: what each boss leaves him, and the marks his bolts leave on a foe. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { T, clamp, wrap } from './config.js';
import { rayWorld, openLine, collide, field } from './arena.js';
import { play } from './audio.js';
import * as HERO from './hero.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), S1 = V(), P1 = V(), a0 = V(), a1 = V(), N = 30;
/* things that are no foe and still catch a bolt: { x, z, hit }. finds.js puts the cold braziers of a sealed chest here and reads hit */
export const LAMPS = [];
/* ---------- the three elements. Fire spreads, frost stops, storm jumps. Every number is here.
   tap: speed in metres a second, how hard (1 = a full bolt), how many at once. great: the spell he holds the button for. chain: how many more a spark jumps to, how far, and what is left of it each time ---------- */
export const SPELL = {
  fire: { speed: 24, k: 1, splash: 1.3, side: .27, burn: 3, great: { speed: 18, k: 2.4, r: 3, patch: 3 } },
  frost: { speed: 32, k: .4, shots: 3, gap: .07, great: { k: 1.7, far: 9, wide: .85, step: .034 } },
  storm: { k: .8, chain: 1, jump: 5, keep: .6, great: { speed: 5.2, k: .34, t: 2.5, r: 3.4, gap: .28 } },
  greatCost: 20, greatFrom: .22, greatFull: .55
};
export const ELS = ['storm', 'fire', 'frost'];
export class Magic {
  constructor(S, fx, cam) { Object.assign(this, { S, fx, cam }); /* the pictures: spell.js. main.js puts it here once the ice has loaded */ this.sp = null; this.b = Array.from({ length: N }, () => ({ on: false, off: V(), hit: [], p: V() })); this.zaps = []; this.rows = []; this.orbs = []; this.patches = []; }
  clear() { for (const b of this.b) this.end(b); this.zaps.length = this.rows.length = this.orbs.length = this.patches.length = 0; this.sp?.clear(); }
  /* a film shot is on and the fight stands still: whatever was in the air goes out, and its smoke, sparks and light die away as they should */
  fade(dt) { for (const b of this.b) if (b.on) this.end(b); this.zaps.length = this.rows.length = this.orbs.length = 0; this.sp?.step(dt, this.cam); }
  end(b) { b.on = false; if (b.ice) { b.ice.t = b.ice.life; b.ice = null; } if (b.tail) { b.tail.on = false; b.tail = null; } }
  /* the bolt is judged along the aim line from his body, and only drawn from his hand, so nothing close is missed */
  /* k: how much of a full bolt it is. The two at the sides of a split one are less */
  cast(pos, hand, yaw, k = 1, el = 'storm') {
    const s = Math.sin(yaw), c = Math.cos(yaw), Z = SPELL[el]; if (el === 'storm') { this.zaps.push({ x: pos.x, z: pos.z, yaw, k, hand: hand.clone(), jump: 0 }); if (k === 1) this.sp?.release(el, hand, a0.set(s, 0, c)); return; } if (k === 1) this.sp?.release(el, hand, a0.set(s, 0, c));
    const shots = Z.shots || 1; for (let i = 0; i < shots; i++) this.fly(pos, hand, yaw + (shots > 1 ? (i - 1) * .035 : 0), k * Z.k, el, Z.speed, i * (Z.gap || 0), i === 0 && k === 1);
  }
  fly(pos, hand, yaw, k, el, speed, wait, first, big = 0) {
    const b = this.b.find(q => !q.on); if (!b) return null; const w = rayWorld(pos.x, pos.z, Math.sin(yaw), Math.cos(yaw), T.boltRange, .8); if (first) this.last = b; Object.assign(b, { on: true, k, el, speed, wait, first, big, x: pos.x, z: pos.z, dx: Math.sin(yaw), dz: Math.cos(yaw), yaw, t: 0, end: w.t, wall: !!w.n, left: big ? 1 : el === 'frost' ? 2 : 1, shed: 0, spin: Math.random() * 6 }); b.hit.length = 0; b.off.set(hand.x - pos.x, hand.y - .95, hand.z - pos.z); b.p.copy(hand);
    if (this.sp) { b.tail = this.sp.trail(el, big ? .42 : el === 'frost' ? .13 : .2, big ? .3 : .2); if (el === 'frost') { b.ice = this.sp.ice.held(); b.ice.s.set(.15, .62, .15); } } return b;
  }
  /* the great one: a ball of fire that bursts, a row of ice out of the ground, or a slow ball of lightning that strikes at whoever is near */
  great(pos, hand, yaw, el, k) { const G = SPELL[el].great, s = Math.sin(yaw), c = Math.cos(yaw); this.sp?.release(el, hand, a0.set(s, 0, c)); if (el === 'fire') this.fly(pos, hand, yaw, G.k * k, el, G.speed, 0, true, 1.9); else if (el === 'frost') { const w = rayWorld(pos.x, pos.z, s, c, G.far, .5); this.rows.push({ x: pos.x, z: pos.z, dx: s, dz: c, at: .7, end: w.t, t: 0, i: 0, k: G.k * k, hit: new Set() }); } else { /* never on the far side of a thin wall */ const d = clamp(rayWorld(pos.x, pos.z, s, c, 1, .8).t - .3, 0, .7); this.orbs.push({ x: pos.x + s * d, z: pos.z + c * d, dx: s, dz: c, t: 0, zap: .12, k: G.k * k, y: hand.y }); } }
  /* his arm is still coming up on the first frames: keep the bolt at the hand */
  follow(P) { const b = this.last; if (!b?.on) return; b.off.set(P.hand.x - b.x, P.hand.y - .95, P.hand.z - b.z); }
  at(b, out) { const k = 1 - clamp(b.t / 2.2, 0, 1), s = k * k * (3 - 2 * k), h = field ? field.h(b.x + b.dx * b.t, b.z + b.dz * b.t) : 0; return out.set(b.x + b.dx * b.t + b.off.x * s, h + .95 + b.off.y * s, b.z + b.dz * b.t + b.off.z * s); }
  /* r metres round a place, but never through a wall */
  near(H, x, z, r, not) { return H.list.filter(e => e.state !== 'dead' && !e.up && !e.held && e !== not && Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.K.wide && (Math.hypot(e.pos.x - x, e.pos.z - z) < .3 || openLine(x, z, e.pos.x, e.pos.z))); }
  /* a round burst: everyone in it is hurt, less toward the edge */
  pop(H, onHit, el, x, z, r, k, how, not) { for (const e of this.near(H, x, z, r, not)) { const dx = e.pos.x - x, dz = e.pos.z - z, l = Math.hypot(dx, dz) || 1; onHit(e, dx / l, dz / l, V(e.pos.x, 1, e.pos.z), k * (1 - .35 * Math.min(1, l / r)), el, how); } }
  /* lightning: straight to the first one in front of him, then on from body to body. One that is chilled or frozen passes all of it on, and further */
  zap(z, H, onHit) {
    const Z = SPELL.storm, sp = this.sp, s = Math.sin(z.yaw), c = Math.cos(z.yaw); let best = 1e9, hit = null; const w = rayWorld(z.x, z.z, s, c, T.boltRange, .8); for (const e of H.list) { if (e.state === 'dead' || (e.state === 'down' && e.t > .3) || (e.state === 'stun' && !(e.ice > 0)) || e.up || e.held) continue; const x = e.pos.x - z.x, y = e.pos.z - z.z, al = x * s + y * c, si = Math.abs(x * c - y * s); if (al > -.45 && al < w.t + .1 + e.K.wide && si < .2 + e.K.wide && al < best) { best = al; hit = e; } }
    const h = e => V(e.pos.x, e.K.tall * .6 + (e.y || 0) + (field ? field.h(e.pos.x, e.pos.z) : 0), e.pos.z); if (!hit) { P1.set(z.x + s * w.t, .95 + (field ? field.h(z.x + s * w.t, z.z + c * w.t) : 0), z.z + c * w.t); sp?.arc(z.hand, P1, 'storm', { wide: .035, forks: 2, life: .16, sway: .09, bits: 18 }); if (w.n) { sp?.hit('storm', P1, a0.set(s, 0, c), .7); onHit(null, s, c, P1); } this.lamps({ x: z.x, z: z.z, dx: s, dz: c }, -.45, w.t); return; }
    let from = z.hand.clone(), a = hit, k = z.k * Z.k, left = Z.chain + (z.more || 0); const seen = new Set(); for (let i = 0; a && i < 8; i++) { const to = h(a), wet = a.ice > 0 || a.chill > 0; seen.add(a); sp?.arc(from, to, 'storm', { wide: i ? .03 : .042, forks: i ? 1 : 3, sway: .09, bits: 18, keep: true }); a1.subVectors(to, from).setY(0).normalize(); sp?.hit('storm', to, a1, i ? .7 : 1); onHit(a, a1.x || s, a1.z || c, to.clone().setY(1), k, 'storm', i ? 'jump' : 'bolt'); if (wet) left += 2; else k *= Z.keep; if (left-- <= 0) break; let d = Z.jump, n = null; for (const q of H.list) { if (seen.has(q) || q.state === 'dead' || q.up || q.held || (q.state === 'stun' && !(q.ice > 0))) continue; const l = Math.hypot(q.pos.x - a.pos.x, q.pos.z - a.pos.z); if (l < d && openLine(a.pos.x, a.pos.z, q.pos.x, q.pos.z)) { d = l; n = q; } } from = to; a = n; }
    this.lamps({ x: z.x, z: z.z, dx: s, dz: c }, -.45, best);
  }
  lamps(b, t0, t1) { for (const l of LAMPS) { if (l.hit) continue; const rx = l.x - b.x, rz = l.z - b.z, al = rx * b.dx + rz * b.dz; if (al > t0 - .45 && al < t1 + .7 && Math.abs(rx * b.dz - rz * b.dx) < .7) { l.hit = 1; this.fx.burst(l.x, 1.1, l.z, 16, 4, 0xffb04a); } } }
  update(dt, H, onHit) {
    const sp = this.sp; sp?.soon(dt); while (this.zaps.length) this.zap(this.zaps.shift(), H, onHit);
    for (const b of this.b) {
      if (!b.on) continue; if (b.wait > 0) { b.wait -= dt; if (b.ice) b.ice.s.set(0, 0, 0); continue; } if (b.ice) b.ice.s.set(.15, .62, .15);
      const t0 = b.t, t1 = Math.min(b.end, b.t + b.speed * dt), c = []; a0.set(b.dx, 0, b.dz);
      for (const e of H.list) { if (e.state === 'dead' || (e.state === 'down' && e.t > .3) || (e.state === 'stun' && !b.big) /* a dazed foe is kept for the sword */ || e.up /* in the air, over everything */ || e.held || b.hit.includes(e)) continue; const rx = e.pos.x - b.x, rz = e.pos.z - b.z, al = rx * b.dx + rz * b.dz, si = Math.abs(rx * b.dz - rz * b.dx); if (si < .18 + (b.big ? .25 : 0) + e.K.wide && al > t0 - .45 && al < t1 + .03 + e.K.wide) c.push([al, e]); }
      c.sort((p, q) => p[0] - q[0]); b.t = t1; let gone = false;
      for (const [al, e] of c) { if (!b.left) break; b.left--; b.hit.push(e); this.at(b, P1); P1.x = b.x + b.dx * (al - e.K.wide * .6); P1.z = b.z + b.dz * (al - e.K.wide * .6); P1.y = Math.min(P1.y, e.K.tall * .8 + (field ? field.h(P1.x, P1.z) : 0)); if (b.big) { gone = true; break; } sp?.hit(b.el, P1, a0, b.el === 'frost' ? .75 : 1); onHit(e, b.dx, b.dz, V(P1.x, 1, P1.z), b.k, b.el, 'bolt', b.first); b.first = false; if (b.el === 'fire') this.pop(H, onHit, 'fire', P1.x, P1.z, SPELL.fire.splash, SPELL.fire.side * b.k, 'splash', e); }
      this.lamps(b, t0, t1); if (!gone) this.at(b, P1); const out = !b.left || b.t >= b.end;
      if (gone || (b.big && out)) { const G = SPELL.fire.great; /* on a wall: it goes off a little in front of it, or the wall would shield everybody */ if (!gone && b.wall) { P1.x -= b.dx * .3; P1.z -= b.dz * .3; } sp?.hit('fire', P1, a0, 2.6, G.patch); if (sp) for (let i = 0; i < 7; i++) sp.card('smoke', { x: P1.x, y: P1.y, z: P1.z, vx: (Math.random() - .5) * 4, vy: 1 + Math.random(), vz: (Math.random() - .5) * 4, life: 1.4, s0: .7, s1: 2.2, c: [.1, .075, .065], a0: .45, drag: 2, fade: .15 }); this.pop(H, onHit, 'fire', P1.x, P1.z, G.r, b.k, 'great'); this.patches.push({ x: P1.x, z: P1.z, t: G.patch, r: 1.5, tick: .3 }); this.onBoom?.(P1); }
      else if (out && b.left) { if (b.wall) { sp?.hit(b.el, P1, a0, b.el === 'frost' ? .5 : .85); this.fx.dust(P1.x, P1.y, P1.z, b.dx, b.dz); onHit(null, b.dx, b.dz, P1); } }
      b.p.copy(P1); if (b.tail) b.tail.pts.push(Object.assign(P1.clone(), { t: 0 })); if (sp) sp.fly(b.el, P1, a0, b.big || 1, dt, b); if (b.ice) { b.ice.p.copy(P1); b.ice.r.set(Math.PI / 2, b.yaw, b.spin += dt * 9); } if (gone || out) this.end(b);
    }
    /* the row of ice runs along the ground */ for (let i = this.rows.length - 1; i >= 0; i--) { const r = this.rows[i], G = SPELL.frost.great; r.t -= dt; while (r.t <= 0 && r.at < r.end) { r.t += G.step; const x = r.x + r.dx * r.at, z = r.z + r.dz * r.at; sp?.spikes(x, z, a0.set(r.dx, 0, r.dz), r.i++); if (r.i % 3 === 1) this.onRow?.(x, z, r.i); for (const e of this.near(H, x, z, G.wide)) { if (r.hit.has(e)) continue; r.hit.add(e); onHit(e, r.dx, r.dz, V(e.pos.x, 1, e.pos.z), r.k, 'frost', 'great'); } r.at += .42; } if (r.at >= r.end) this.rows.splice(i, 1); }
    for (let i = this.orbs.length - 1; i >= 0; i--) { const o = this.orbs[i], G = SPELL.storm.great; o.t += dt; const nx = o.x + o.dx * G.speed * dt, nz = o.z + o.dz * G.speed * dt; if (openLine(o.x, o.z, nx + o.dx * .4, nz + o.dz * .4)) { o.x = nx; o.z = nz; } P1.set(o.x, (field ? field.h(o.x, o.z) : 0) + 1.05 + Math.sin(o.t * 5) * .07, o.z); sp?.fly('storm', P1, a0.set(o.dx, 0, o.dz), 1.5, dt, o); if ((o.zap -= dt) <= 0) { o.zap = G.gap; const l = this.near(H, o.x, o.z, G.r).sort((a, b) => Math.hypot(a.pos.x - o.x, a.pos.z - o.z) - Math.hypot(b.pos.x - o.x, b.pos.z - o.z)).slice(0, 3); for (const e of l) { const to = V(e.pos.x, e.K.tall * .6 + (field ? field.h(e.pos.x, e.pos.z) : 0), e.pos.z), dx = e.pos.x - o.x, dz = e.pos.z - o.z, d = Math.hypot(dx, dz) || 1; sp?.arc(P1, to, 'storm', { wide: .03, forks: 1, keep: true }); sp?.hit('storm', to, a1.set(dx / d, 0, dz / d), .5); onHit(e, dx / d, dz / d, to.setY(1), o.k, 'storm', 'orb'); } if (l.length) this.onZap?.(o); } if (o.t > G.t) { sp?.hit('storm', P1, a0, 1.6); this.pop(H, onHit, 'storm', o.x, o.z, 2.2, o.k * 2.4, 'orb'); this.onZap?.(o, true); this.orbs.splice(i, 1); } }
    /* burning ground lights what is round it, evenly, on every frame. There is one lamp, so it stays with his hand or with what is in the air whenever either wants it */ let lamp = !sp || sp.gath > 0 || this.orbs.length > 0; for (const b of this.b) if (b.on) lamp = true;
    for (let i = this.patches.length - 1; i >= 0; i--) { const p = this.patches[i], left = clamp(p.t / .6, 0, 1); p.t -= dt; if (!lamp) { lamp = true; sp.carry('fire', P1.set(p.x, (field ? field.h(p.x, p.z) : 0) + .7, p.z), (9 + Math.sin(p.t * 9) * .8) * left); } if (sp && (p.due = (p.due || 0) - dt) <= 0) { p.due += .05; sp.patch(p.x, p.z, p.r, left); } if ((p.tick -= dt) <= 0) { p.tick = .5; this.pop(H, onHit, 'fire', p.x, p.z, p.r, .16, 'patch'); } if (p.t <= 0) this.patches.splice(i, 1); }
    sp?.step(dt, this.cam);
  }
  /* the old charge, still there for the tuning panel */
  charging(P, k) { if (k > 0) this.sp?.gather('storm', P.hand, k, 1 / 60); }
  /* the blast round him. The hurt goes out with the front of it, so nobody is struck before it reaches them. Returns how many are in it */
  nova(P, H, onHit, R = T.novaR, el = 'storm') {
    const c = { x: P.pos.x, z: P.pos.z }, sp = this.sp, got = H.list.filter(e => e.state !== 'dead' && !e.up && !e.held && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R + e.K.wide && openLine(c.x, c.z, e.pos.x, e.pos.z)); sp?.blast(el, c.x, c.z, R); got.sort((a, b) => Math.hypot(a.pos.x - c.x, a.pos.z - c.z) - Math.hypot(b.pos.x - c.x, b.pos.z - c.z));
    /* where a bolt sits on a body. link: a spark from one struck foe to the next, while both are still up */ const mid = e => V(e.pos.x, (field ? field.h(e.pos.x, e.pos.z) : 0) + (e.y || 0) + e.K.tall * (.45 + Math.random() * .3), e.pos.z), link = (a, b, ia, ib, wide, forks) => { if (a.id === ia && b.id === ib && Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 7 && openLine(a.pos.x, a.pos.z, b.pos.x, b.pos.z)) sp.arc(mid(a), mid(b), 'storm', { wide, forks, life: .16, sway: .16 }); };
    got.forEach((e, i) => { const id = e.id, was = got[i - 1], wid = was?.id, dx = e.pos.x - c.x, dz = e.pos.z - c.z, l = Math.hypot(dx, dz) || 1, go = () => { if (e.id !== id || e.state === 'dead') return; if (el === 'storm' && sp) { sp.strike(e.pos.x, field ? field.h(e.pos.x, e.pos.z) : 0, e.pos.z); if (was) { link(was, e, wid, id, .034, 2); for (const s of [.14, .27, .45]) sp.after(s, () => link(was, e, wid, id, .022, 1)); } } onHit(e, dx / l, dz / l, V(e.pos.x, 1, e.pos.z)); }, wait = !sp ? 0 : el === 'storm' ? .03 + i * .055 : sp.reach(el, l, R); if (wait > .012) sp.after(wait, go); else go(); }); return got.length;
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
    const { P, Dn, fx } = this, L = this.lure; this.slowT -= dt; this.skinT -= dt; this.waveT -= dt; this.saidT -= dt; if (this.told && !Dn.sc && !Dn.cine?.shot && (this.toldT -= dt) <= 0) { this.toast(this.told.name, this.told.text); play('charge', .6, { rate: 1.4 }); this.told = null; }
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
    if (!this.able || this.G.storm < T.stormFull * GIFT.half) return false; if (!this.ready) { this.no('Ring Nearly Full. Fill It To Call Her'); return false; } const { G, P, H, C } = this, e = this.pick(); if (!e) { this.no('Nobody To Pull'); return false; }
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
