/* The fantasy foes: clawed ghouls in numbers, small quick goblins, and two brutes: a dragonkin and a troll. All find a way round blocks, show a red ring, then strike. */
import { ball, detail, lightShadow, meltOf } from './light.js';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { T, clamp, wrap, damp } from './config.js';
import { AW, AH, PITS, field, collide, flowDir, clearLine, openLine, boxes } from './arena.js';
import { play } from './audio.js';
/* sizes in metres, times in seconds. hp, dmg and tell multiply the tuning-panel values. from = where in the attack clip the wind-up starts; ring = warning ring size, and leaving it before the strike is always safe; hit = how near the body must get to land it */
export const KINDS = {
  ghoul: { file: 'f_ghoul', n: 30, tall: 1.8, r: .32, wide: .32, sep: .45, hp: 1, dmg: 1, tell: 1, near: 1.6, ring: 1.7, hold: 2.3, hit: .95, from: .35, rush: 6.2, rushT: .24, rest: .75, knock: 1, amble: [.33, .6, .85], run: [3.08, 1], deaths: ['death', 'dying'], dieRate: 1.7, tints: [0xffffff, 0xb9c7a4, 0xc9b6d8], cry: 'zmoan', die: 'zdie' },
  goblin: { file: 'f_goblin', n: 16, tall: 1.2, r: .28, wide: .3, sep: .4, hp: .5, dmg: .6, tell: .85, near: 1.5, ring: 1.6, hold: 2.1, hit: .9, from: .45, rush: 6.8, rushT: .22, rest: .6, knock: 1.5, amble: [.57, .9, 1.2], run: [1.52, 1.3], deaths: ['death', 'dying'], dieRate: 1.9, tints: [0xffffff], cry: 'zmoan', die: 'zdie', pitch: 1.55, lift: 1.9 },
  troll: { file: 'f_troll', n: 2, tall: 2.9, r: .42, wide: .72, sep: .95, hp: 9, dmg: 3.5, tell: 2.5, near: 2.35, ring: 2.45, hold: 3.6, hit: 1.9, atk: 'smash', from: 0, rush: 2.4, rushT: .3, rest: 1.5, knock: .12, big: true, hide: .5, walk: [1.5, .62], amble: [1.5, 1.6, 2], run: [2.73, 1.1], deaths: ['death'], dieRate: 1.2, tints: [0xffffff], cry: 'dgrowl', die: 'ddie', pitch: .75, lift: 2.1 },
  dragonkin: { file: 'f_dragonkin', n: 3, tall: 2.5, r: .42, wide: .62, sep: .85, hp: 6, dmg: 2.5, tell: 2.1, near: 2.5, ring: 2.6, hold: 3.4, hit: 1.75, from: .3, rush: 3.6, rushT: .3, rest: 1.15, knock: .22, big: true, hide: .5, walk: [1.62, .8], amble: [1.62, 1.9, 2.3], run: [2.97, 1.4], deaths: ['death'], dieRate: 1.35, tints: [0xffffff], cry: 'dgrowl', die: 'ddie' },
};
const D = { x: 0, z: 0 }, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
/* the game moves them, so clips may only lift and lower the hips. Which stored axis is "up" depends on the model */
function inPlace(c, up) { for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) for (let i = 0; i < t.values.length; i++) if (i % 3 !== up) t.values[i] = t.values[i % 3]; return c; }
const RED = 0xff2a1c, GOLD = 0xffb52e;
export class Horde {
  /* models: { ghoul: gltf, dragonkin: gltf } */
  constructor(S, models, fx) {
    this.S = S; this.fx = fx; this.list = []; this.free = []; const rg = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2);
    for (const name in KINDS) {
      const K = KINDS[name], gltf = models[name]; gltf.scene.updateMatrixWorld(true); const hips = gltf.scene.getObjectByName('mixamorig_Hips'); hips.parent.getWorldQuaternion(q0).invert(); v0.set(0, 1, 0).applyQuaternion(q0); const up = [v0.x, v0.y, v0.z].reduce((b, v, i, a) => Math.abs(v) > Math.abs(a[b]) ? i : b, 0);
      const clips = Object.fromEntries(gltf.animations.map(c => [c.name, inPlace(c, up)])), box = new THREE.Box3().setFromObject(gltf.scene, true), k = K.tall / (box.max.y - box.min.y), skins = K.tints.map(() => new Map());
      const skin = (m, t) => { let g = skins[t].get(m); if (!g) { g = m.clone(); g.metalness = 0; g.transparent = false; g.depthWrite = true; g.alphaTest = m.transparent || m.alphaTest ? .45 : 0; g.color.multiply(new THREE.Color(K.tints[t])).multiplyScalar(K.lift || 1); skins[t].set(m, g); } return g; };
      for (let i = 0; i < K.n; i++) {
        const o = clone(gltf.scene), g = new THREE.Group(), meshes = [], size = .96 + Math.random() * .08; o.scale.multiplyScalar(k * size); g.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material = Array.isArray(m.material) ? m.material.map(q => skin(q, i % K.tints.length)) : skin(m.material, i % K.tints.length); lightShadow(m); meshes.push(m); } }); g.visible = false; S.add(g); ball(o, K.tall);
        const mix = new THREE.AnimationMixer(o), a = {}; for (const n in clips) { a[n] = mix.clipAction(clips[n]); if (!/^(run|walk|idle|stun)$/.test(n)) { a[n].setLoop(THREE.LoopOnce); a[n].clampWhenFinished = true; } }
        const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xff2a1c, transparent: true, opacity: 0, depthWrite: false })); ring.position.y = .1; /* clear of the grass */ g.add(ring);
        const e = { kind: name, K, g, o, meshes, mix, a, ring, pos: g.position, kx: 0, kz: 0, dir: new THREE.Vector3(), tail: [0, 1, 2, 3].map(n => o.getObjectByName('Tail' + n)).filter(Boolean) }; e.tail.forEach(b => { b.rest = b.quaternion.clone(); });
        e.head = o.getObjectByName('mixamorig_Head'); if (K.big) { const bar = (c, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, depthWrite: false, fog: false })); s.center.set(0, .5); s.renderOrder = order; s.visible = false; S.add(s); return s; }; e.barBack = bar(0x140d0d, 30); e.bar = bar(0xe8433a, 31); }
        this.free.push(e);
      }
    }
  }
  get alive() { let n = 0; for (const z of this.list) if (z.state !== 'dead') n++; return n; }
  get brutes() { let n = 0; for (const z of this.list) if (z.state !== 'dead' && z.K.big) n++; return n; }
  spawn(x, z, kind = 'ghoul') {
    let i = this.free.findLastIndex(q => q.kind === kind), e; if (i >= 0) e = this.free.splice(i, 1)[0]; else { let far = -1; this.list.forEach((q, k) => { const d = Math.hypot(q.pos.x - this.cx, q.pos.z - this.cz); if (q.kind === kind && q.state === 'dead' && q.t > 2 && !(d <= far)) { far = d; i = k; } }); if (i < 0) return null; e = this.list.splice(i, 1)[0]; }
    this.whole(e); e.pos.set(x, 0, z); e.max = e.hp = T.zHealth * e.K.hp; e.state = 'chase'; e.t = 0; e.kx = e.kz = 0; e.sp = e.K.big ? 1 : .88 + Math.random() * .26; e.yaw = Math.atan2((this.cx || 0) - x, (this.cz || 0) - z); e.carry = null; e.vx = e.vz = 0; e.g.visible = true; e.o.position.y = 0; e.o.rotation.set(0, 0, 0); e.ring.material.opacity = 0; e.moan = 1 + Math.random() * 5; e.flinch = 0; e.see = 0; e.plan = 0; e.id = Math.random(); e.pool = false; e.poise = 0; e.roared = false; e.stepT = 0; e.barT = 0; e.y = e.vy = 0; e.air = false; e.room = 0; e.knelt = false; e.held = false; e.shock = 0; e.guard = 0; e.exit = null; e.ring.material.color.set(RED);
    e.mix.stopAllAction(); e.loco = 'run'; e.a.run.reset().setEffectiveWeight(1).play(); e.a.run.time = Math.random() * .8; this.list.push(e); return e;
  }
  /* foes further off than this use their lighter bodies */
  lighter(cam) { const c = cam.position; for (const e of this.list) detail(e, e.meshes, Math.hypot(e.pos.x - c.x, e.pos.z - c.z), 6.5); }
  melt(e, n) { if (e.melt === n) return; e.melt = n; for (const m of e.meshes) { m.userData.solid ||= m.material; m.material = meltOf(m.userData.solid, n); } }
  whole(e) { if (!e.melt) return; e.melt = 0; e.ghost = false; for (const m of e.meshes) m.material = m.userData.solid; }
  hide(e) { this.whole(e); e.g.visible = false; e.pool = false; if (e.bar) e.bar.visible = e.barBack.visible = false; this.free.push(e); }
  clear() { this.dazeT = 0; for (const e of this.list) this.hide(e); this.list.length = 0; }
  go(e, n, fade, scale = 1) { const a = e.a[n]; for (const k in e.a) if (k !== n && e.a[k].enabled && e.a[k].getEffectiveWeight() > 0) e.a[k].fadeOut(fade); /* finished clips hold their last pose, so they must be faded too */ a.reset(); a.setEffectiveTimeScale(scale); a.setEffectiveWeight(1); a.fadeIn(fade).play(); }
  /* legs: run, walk or stand, whichever fits how fast it is really moving */
  gait(e, n, fade = .22, dt = 0) { e.kept = (e.kept || 0) + dt; if (e.loco === n && e.a[n].isRunning()) return; if (e.kept < .45 && e.a[e.loco].isRunning()) return; e.kept = 0; e.loco = n; this.go(e, n, fade); }
  /* heavy hits (third sword swing, blast) also break an attack that is winding up. The dragonkin shrugs off light hits, and heavy ones for a moment after a stagger */
  /* via says how the hit was made, which picks the fall: swing0 and swing1 throw him sideways, swing2, kick, blast, slam and crash send him flying, bolt drops him where he stands, fin is a finisher */
  hit(e, dmg, dx, dz, at, push = 1, heavy = false, via = '') {
    if (e.state === 'dead' || ((e.state === 'exec' || e.held) && via !== 'fin')) return false; const K = e.K; e.hp -= dmg; e.barT = 5; const k = T.zKnock * push * K.knock; e.kx += dx * k; e.kz += dz * k; const h = K.tall * .58; this.fx.spray(at.x, h, at.z, dx, dz, 7); play(heavy ? 'chop' : 'flesh', heavy ? .7 : .5, { gap: .04 });
    const was = e.state; if (e.hp <= 0) { e.state = 'dead'; e.held = false; e.t = 0; e.ring.material.opacity = 0; e.kx += dx * 2.4 * K.knock; e.kz += dz * 2.4 * K.knock; if (was !== 'down') e.yaw = Math.atan2(-dx, -dz); this.fall(e, dx, dz, via, was); this.fx.spray(at.x, h, at.z, dx, dz, via === 'fin' ? 30 : 16); this.fx.stain(at.x + dx * .8, at.z + dz * .8, (1.3 + Math.random() * .7) * (K.big ? 1.5 : 1), false); play(K.die, K.big ? .9 : .5, { gap: .12, rate: .95 * (K.pitch || 1) }); return true; }
    if (was === 'down' && e.air && /swing/.test(via)) { e.vy = 3.2; e.kx = dx * 1.2; e.kz = dz * 1.2; return false; } /* juggled: each cut keeps it up */ if (was === 'down' || was === 'stun') return false;
    if (!K.big && via === 'rise') { this.launch(e, dx, dz, 1.1, 6.6); this.lay(e); return false; }
    if (!K.big && (via === 'kick' || (/swing2|smash/.test(via) && !e.air))) { this.launch(e, dx, dz, via === 'kick' ? 10.5 : 6, via === 'kick' ? 3.2 : via === 'smash' ? 4.2 : 2.8); this.lay(e); return false; }
    /* badly hurt: now and then a small foe is left dazed and open to a finisher. A brute always drops to its knees once */
    if (K.big ? e.hp <= e.max * .3 && (!e.knelt || (heavy && e.poise <= 0)) : e.hp <= e.max * .55 && !(this.dazeT > 0) && this.dazed < 1) { this.daze(e); return false; }
    const stagger = heavy && (!K.big || e.poise <= 0); if (stagger && (e.state === 'tell' || e.state === 'roar')) { e.state = 'chase'; e.t = 0; e.ring.material.opacity = 0; }
    if (K.big ? stagger && e.state !== 'lunge' : e.state === 'chase' || e.state === 'recover') { if (e.flinch <= 0) this.go(e, 'hit', .05, K.big ? 1.5 : 2.6); e.flinch = K.big ? .7 : .26; if (K.big) { e.poise = 3.5; e.state = 'chase'; } } return false;
  }
  get dazed() { let n = 0; for (const z of this.list) if (z.state === 'stun' && !z.K.big) n++; return n; }
  daze(e) { e.state = 'stun'; e.t = 0; e.flinch = 0; e.knelt = true; e.spark = 0; this.dazeT = e.K.big ? this.dazeT : 11; if (e.K.big) this.go(e, 'death', .2, 1.3); /* a brute doubles over: the start of its own fall, held */ else this.go(e, 'stun', .14, 1); if (!e.K.big) e.a.stun.time = .5; e.ring.material.color.set(GOLD); play(e.K.cry, .5, { rate: .8 * (e.K.pitch || 1) }); }
  /* flat on his back, then up again */
  lay(e) { e.state = 'down'; e.t = 0; e.flinch = 0; e.ring.material.opacity = 0; this.go(e, 'down', .07, 1.7); e.a.down.time = .18; }
  launch(e, dx, dz, v, up) { e.kx = dx * v * Math.min(1.15, e.K.knock); e.kz = dz * v * Math.min(1.15, e.K.knock); e.vx = e.vz = 0; e.vy = up; e.y = Math.max(e.y, .01); e.air = true; e.bowl = 0; e.yaw = Math.atan2(-dx, -dz); }
  fall(e, dx, dz, via, was) {
    const K = e.K; if (e.exit && !K.big) { const x = e.exit; e.exit = null; if (x === 'stay') { e.y = .01; e.vy = 1.2; e.air = true; e.kx = e.kz = 0; return; } this.launch(e, dx, dz, x === 'blast' ? 10 : 9, x === 'blast' ? 3.4 : 3.8); this.go(e, 'down', .05, 1.7); e.a.down.time = .18; return; } e.exit = null;
    if (K.big) { if (was === 'exec') { e.a.death.setEffectiveTimeScale(K.dieRate); return; } if (was === 'stun') e.a.death.setEffectiveTimeScale(K.dieRate); else this.go(e, 'death', .08, K.dieRate); return; }
    if (was === 'down') { if (via === 'fin') { e.y = .01; e.vy = 1.6; e.air = true; e.kx = e.kz = 0; } return; }
    if (/swing2|smash|rise|kick|blast|slam|crash|snake/.test(via)) { this.launch(e, dx, dz, via === 'rise' ? 1.5 : via === 'swing2' ? 6.5 : via === 'crash' ? 3 : 8, via === 'rise' ? 6.4 : via === 'swing2' ? 2.6 : via === 'crash' ? 1.4 : 3.6); this.go(e, 'down', .05, 1.7); e.a.down.time = .18; return; }
    if (/swing/.test(via)) { const n = via === 'swing0' ? 'deathl' : 'deathr'; this.go(e, n, .1, 1.9); e.a[n].time = 1.15; return; }
    if (via === 'fin') { this.go(e, 'dying', .08, 1.6); e.a.dying.time = .25; return; } this.go(e, K.deaths[Math.random() * K.deaths.length | 0], .08, K.dieRate);
  }
  /* a hit made by a wall, a fire or a flying body: main.js counts the kill */
  knock(e, dmg, dx, dz, via) { if (this.hit(e, dmg, dx, dz, e.pos, .5, false, via)) this.onKill?.(e, 'bySword', via); }
  /* a parry: small foes are left wide open, brutes lose their swing and go down to a knee on the second one */
  parried(e) { e.ring.material.opacity = 0; if (!e.K.big) { this.daze(e); return true; } e.guard = (e.guard || 0) + 1; if (e.guard >= 2) { e.guard = 0; this.daze(e); return true; } e.state = 'recover'; e.t = -.7; this.go(e, 'hit', .05, 1.1); return false; }
  /* everyone near a finisher jumps back, which buys a breath */
  startle(p, r) { for (const e of this.list) { if (e.K.big || !/chase|tell|recover/.test(e.state)) continue; const x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z) || 1; if (d > r) continue; e.kx += x / d * 5; e.kz += z / d * 5; e.state = 'chase'; e.t = 0; e.ring.material.opacity = 0; this.go(e, 'hit', .05, 2); e.flinch = .45; } }
  /* thrown bodies: gravity, walls, fire pits, and whoever is in the way */
  fly(e, dt, bump) {
    const v = Math.hypot(e.kx, e.kz), p = e.pos; e.vy -= 15 * dt; e.y += e.vy * dt; if (v > 2) for (const f of PITS) if (Math.hypot(p.x - f.x, p.z - f.z) < f.r + .25) { this.fx.burst(p.x, .8, p.z, 40, 5, 0xff8a2a); this.fx.pop(v1.set(f.x, .9, f.z), 2.2, 60, 0xff8a2a); play('nova', .35, { rate: 1.6 }); e.kx *= .1; e.kz *= .1; this.onBurn?.(e); if (e.state !== 'dead') this.knock(e, 999, -e.kx / v, -e.kz / v, 'crash'); break; }
    if (bump > .015 && v > 3.5) { const x = e.kx / v, z = e.kz / v; this.fx.dust(p.x + x * .3, 1, p.z + z * .3, x, z); this.fx.dust(p.x + x * .3, .6, p.z + z * .3, x, z); this.fx.spray(p.x, 1, p.z, -x, -z, 10); play('hitstone', .7, { gap: .05 }); play('chop', .5, { gap: .05 }); e.kx = -x * 1.2; e.kz = -z * 1.2; this.onCrash?.(e); if (e.state !== 'dead') this.knock(e, 40, -x, -z, 'crash'); }
    else if (v > 3.5 && e.bowl < 3 && e.y < 1.1) for (const q of this.list) { if (q === e || q.K.big || q.air || !/chase|tell|recover|lunge/.test(q.state)) continue; const x = q.pos.x - p.x, z = q.pos.z - p.z, d = Math.hypot(x, z) || .01; if (d > .75 || x * e.kx + z * e.kz < 0) continue; e.bowl++; e.kx *= .75; e.kz *= .75; const s = q.hp; this.launch(q, x / d, z / d, 5, 2.2); if (s > 20) this.lay(q); this.knock(q, 20, x / d, z / d, 'crash'); if (e.bowl > 2) break; }
    if (e.y <= 0 && e.vy < 0) { e.y = 0; e.vy = 0; e.air = false; this.fx.dust(p.x, .06, p.z, 0, 0); play('bstep', .4, { rate: .7, gap: .05 }); }
    e.o.position.y = e.y;
  }
  update(dt, P, hurt, pan, sees) {
    this.dazeT = Math.max(0, (this.dazeT || 0) - dt);
    /* only a few may attack at once; the rest hold a ring around him, so a crowd stays readable */
    const L = this.list; let busy = 0, behind = 0; for (const e of L) if (e.state === 'tell' || e.state === 'lunge') { busy++; if (e.ghost || !sees(e.pos.x, e.pos.z)) behind++; }
    for (let i = 0; i < L.length; i++) {
      const e = L[i], K = e.K, p = e.pos; e.t += dt; const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz) || .001; let wx = 0, wz = 0, sp = 0;
      if (e.state === 'dead') {
        if (e.t > .55 * (K.big ? 2 : 1) && !e.pool) { e.pool = true; this.fx.stain(p.x, p.z, (1.7 + Math.random() * .5) * (K.big ? 1.6 : 1), true); } if (e.t > 7 && !e.air) { const end = K.big ? 10.5 : 9.4, u = (e.t - 7) / (end - 7); e.o.position.y -= dt * (K.big ? .34 : .22); if (u > .2) this.melt(e, Math.min(4, 1 + ((u - .2) / .8 * 4 | 0))); if (Math.random() < dt * 9) { const a = Math.random() * 6.283, r = Math.random() * .7; this.fx.spark(p.x + Math.cos(a) * r, .08, p.z + Math.sin(a) * r, 0, .5 + Math.random() * .5, 0, .06, 0x7a5cff, .9); } if (e.t > end) { L.splice(i--, 1); this.hide(e); continue; } }
      } else {
        if ((e.see -= dt) <= 0) { e.see = .18 + e.id * .1; e.clear = clearLine(p.x, p.z, P.pos.x, P.pos.z) || (d < 2.4 && openLine(p.x, p.z, P.pos.x, P.pos.z)); } if ((e.moan -= dt) <= 0) { e.moan = 4 + Math.random() * 7; play(K.cry, (K.big ? .6 : .3) * clamp(1.3 - d / 16, .15, 1), { gap: .5, rate: K.pitch || 1, pan: pan(p.x, p.z), vary: .12 }); } if (e.poise > 0) e.poise -= dt;
        const unseen = e.ghost || !sees(p.x, p.z);
        if (e.flinch > 0) { e.flinch -= dt; if (e.flinch <= 0) this.go(e, e.loco, K.big ? .22 : .12); }
        else if (e.state === 'exec') { if (K.big && e.a.death.time > .88) { e.a.death.setEffectiveTimeScale(0); e.a.death.time = .93; } }
        else if (e.state === 'stun') { if (K.big && e.a.death.time > .88) { e.a.death.setEffectiveTimeScale(0); e.a.death.time = .93 + .05 * Math.sin(e.t * 3.2); } const r = e.ring.material; r.opacity = .55 + .35 * Math.sin(e.t * 9); e.ring.scale.setScalar(K.big ? 1.5 : .8); if ((e.spark -= dt) <= 0) { e.spark = .07; const a = Math.random() * 6.283, w = K.wide + .15; this.fx.spark(p.x + Math.cos(a) * w, .1, p.z + Math.sin(a) * w, 0, 1.6, 0, .07, GOLD, .7); } if (!e.held && e.t > (K.big ? 6.5 : 4.6)) { r.opacity = 0; r.color.set(RED); if (K.big) { e.state = 'rise'; e.t = 0; e.poise = 3; this.go(e, 'up', .1, 1); } else { e.state = 'chase'; e.t = 0; this.go(e, e.loco, .25); } } }
        else if (e.state === 'down') { if (!e.held && !e.air && e.t > 2.1) { e.state = 'rise'; e.t = 0; this.go(e, 'up', .12, 1.7); } }
        else if (e.state === 'rise') { if (e.t > (K.big ? .55 : 1)) { e.state = 'chase'; e.t = 0; this.go(e, e.loco, .22); } }
        else if (e.state === 'chase') {
          if (e.clear) { D.x = dx / d; D.z = dz / d; } else { /* pick a new waypoint a few times a second, or on reaching the last one */ let ax = e.tx - p.x, az = e.tz - p.z, al = Math.hypot(ax, az); if ((e.plan -= dt) <= 0 || !(al > .15)) { e.plan = .12 + e.id * .08; if (flowDir(p.x, p.z, D)) { e.tx = D.tx; e.tz = D.tz; } else { e.tx = P.pos.x; e.tz = P.pos.z; } ax = e.tx - p.x; az = e.tz - p.z; al = Math.hypot(ax, az) || 1; } D.x = ax / al; D.z = az / al; } wx = D.x; wz = D.z; const charging = !K.walk || d > (e.loco === 'run' ? 4.5 : 6.5); sp = T.zSpeed * e.sp * (charging ? K.run : K.walk)[1];
          if ((busy >= T.zAttackers + (this.more || 0) || (behind && unseen)) && e.clear) { if (d < K.hold - .5) sp = -.8; else if (d < K.hold + (e.loco === 'idle' ? .7 : .2)) sp = 0; }
          if (P.scene) { if (d < 3.6) sp = -2.2; else if (d < 5) sp = 0; }
          if (K.big && !e.roared && d < 9 && !unseen && e.clear && !P.dead) { e.roared = true; e.state = 'roar'; e.t = 0; this.go(e, 'roar', .2, 1.5); e.a.roar.time = .6; play('droar', .9, { rate: K.pitch || 1, pan: pan(p.x, p.z) }); }
          else if (d < K.near && e.clear && !P.dead && !P.scene && !(this.calm > 0) && busy < T.zAttackers + (this.more || 0) && (behind < 1 || !unseen)) { busy++; if (unseen) behind++; e.state = 'tell'; e.t = 0; this.go(e, K.atk || 'attack', .1, 1); e.a[K.atk || 'attack'].time = K.from; play(K.cry, K.big ? .8 : .4, { gap: .15, rate: 1.2 * (K.pitch || 1), pan: pan(p.x, p.z) }); }
        } else if (e.state === 'roar') { wx = dx / d; wz = dz / d; if (e.t > 1.9) { e.state = 'chase'; e.t = 0; this.go(e, e.loco, .3); } }
        else if (e.state === 'tell') { const tell = T.zTell * K.tell; if (e.t < tell - .12) { wx = dx / d; wz = dz / d; } e.ring.material.opacity = .9; e.ring.scale.setScalar(K.ring * (.32 + .68 * Math.min(1, e.t / tell))); if (e.t >= tell) { e.state = 'lunge'; e.t = 0; e.sx = p.x; e.sz = p.z; e.lx = Math.sin(K.big ? e.yaw : Math.atan2(dx, dz)); e.lz = Math.cos(K.big ? e.yaw : Math.atan2(dx, dz)); e.done = false; if (K.big) play('swish', .8, { rate: .6 }); } }
        else if (e.state === 'lunge') { wx = e.lx; wz = e.lz; sp = d < K.r + .45 ? 0 : K.rush; e.ring.material.opacity = Math.max(0, .9 - e.t * 5); if (!e.done && d < K.hit && Math.hypot(P.pos.x - e.sx, P.pos.z - e.sz) < K.ring && openLine(p.x, p.z, P.pos.x, P.pos.z) && (!K.big || (e.lx * dx + e.lz * dz) / d > .35)) { e.done = true; hurt(T.zDamage * K.dmg, e.lx, e.lz, e); } if (e.t > K.rushT) { e.state = 'recover'; e.t = 0; } }
        else if (e.state === 'recover') { e.ring.material.opacity = 0; if (e.t > K.rest) { e.state = 'chase'; e.t = 0; this.go(e, e.loco, .25); } }
        if (wx || wz) e.yaw = wrap(e.yaw + wrap(Math.atan2(wx, wz) - e.yaw) * (1 - Math.exp(-(K.big ? 5 : 9) * dt)));
      }
      if (e.shock > 0) { e.shock -= dt; if (e.state === 'chase' && sp > 0) sp *= K.big ? .5 + T.shockSlow * .5 : T.shockSlow; if (e.state !== 'dead' && Math.random() < dt * 14) this.fx.spark(p.x + (Math.random() - .5) * .6, .4 + Math.random() * K.tall * .7, p.z + (Math.random() - .5) * .6, (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, .06, 0x9a5cff, .25); }
      const k = e.state === 'lunge' ? 60 : 7; e.vx = damp(e.vx, wx * sp, k, dt); e.vz = damp(e.vz, wz * sp, k, dt); const ox = p.x, oz = p.z; p.x += (e.vx + e.kx) * dt; p.z += (e.vz + e.kz) * dt; const f = Math.exp(-(e.air ? 1.2 : 7) * dt); e.kx *= f; e.kz *= f;
      if (e.state !== 'dead' && e.state !== 'down' && e.state !== 'exec') { for (let j = i + 1; j < L.length; j++) { const q = L[j]; if (q.state === 'dead' || q.state === 'down' || q.state === 'exec') continue; const ax = q.pos.x - p.x, az = q.pos.z - p.z, s = ax * ax + az * az, w = K.sep + q.K.sep; if (s < w * w && s > 1e-6) { const l = Math.sqrt(s), m = (w - l) / l * Math.min(1, dt * 14), mine = K.big === q.K.big ? .5 : K.big ? .1 : .9; p.x -= ax * m * mine; p.z -= az * m * mine; q.pos.x += ax * m * (1 - mine); q.pos.z += az * m * (1 - mine); } } const c = .3 + K.wide; if (d < c && !P.rolling && !e.held && e.state !== 'rise') { p.x = P.pos.x - dx / d * c; p.z = P.pos.z - dz / d * c; } }
      const bx = p.x, bz = p.z; /* a body lying down needs more room than one standing: ease it away from walls and props as it falls */ const lie = e.state === 'dead' || e.state === 'down'; e.room = lie && !e.air ? Math.min(K.big ? 1.75 : 1.05, (e.room || K.r) + dt * 1.6) : lie ? e.room || K.r : Math.max(K.r, (e.room || K.r) - dt * 1.6); if (e.carry) { e.kx = e.kz = e.vx = e.vz = e.vy = 0; } else collide(p, e.air ? K.r : e.room); if (e.air && !e.carry) this.fly(e, dt, Math.hypot(p.x - bx, p.z - bz));
      if (e.state === 'chase' && e.flinch <= 0) { const v = Math.hypot(p.x - ox, p.z - oz) / dt; e.v = damp(e.v || 0, Math.min(v, 6), 10, dt); this.gait(e, e.v < (e.loco === 'idle' ? 1 : .4) && Math.abs(sp) < 1 ? 'idle' : e.v < (e.loco === 'run' ? K.amble[1] : K.amble[2]) ? 'walk' : 'run', .22, dt); if (e.loco !== 'idle') { const n = e.loco === 'run' ? K.run[0] : K.amble[0]; e.a[e.loco].setEffectiveTimeScale(clamp(e.v / n, .2, 2) * (sp < 0 ? -1 : 1)); if (K.big) { const h = Math.floor(e.a[e.loco].time / e.a[e.loco].getClip().duration * 2); if (h !== e.stepT) { e.stepT = h; play('bstep', .5 * clamp(1.2 - d / 14, 0, 1), { rate: .55, pan: pan(p.x, p.z) }); } } } }
      e.g.rotation.y = e.yaw; e.mix.update(dt);
      if (e.tail.length) this.tail(e, dt);
      if (e.bar) { e.barT -= dt; const on = e.state !== 'dead' && e.barT > 0; e.bar.visible = e.barBack.visible = on; if (on) this.showBar(e); }
    }
  }
  /* its tail has no motion in the clips: a slow sway that grows toward the tip, and it lies on the floor instead of going through */
  tail(e, dt) {
    if (e.state !== 'dead') e.sway = (e.sway || 0) + dt * (e.loco === 'idle' ? 1.6 : 4); const T4 = e.tail; T4[0].parent.updateWorldMatrix(true, false);
    T4.forEach((b, n) => {
      b.parent.getWorldQuaternion(q0).invert(); b.quaternion.copy(b.rest); v0.set(0, 1, 0).applyQuaternion(q0); b.quaternion.premultiply(q1.setFromAxisAngle(v0, Math.sin((e.sway || 0) - n * .7) * (.07 + n * .05))); b.updateWorldMatrix(false, false); const c = T4[n + 1]; let l;
      v1.setFromMatrixPosition(b.matrixWorld); if (c) { c.updateWorldMatrix(false, false); v2.setFromMatrixPosition(c.matrixWorld); } else { v2.copy(v1).add(v0.copy(e.dir)); } l = v1.distanceTo(v2); e.dir.copy(v2).sub(v1); const low = .24 - n * .05; if (v2.y >= low) return;
      v0.copy(e.dir).normalize(); const y = clamp((low - v1.y) / l, -.95, .95), h = Math.hypot(v0.x, v0.z) || 1e-4, k = Math.sqrt(1 - y * y) / h; v2.set(v0.x * k, y, v0.z * k); q1.setFromUnitVectors(v0, v2); q2.copy(q0).multiply(q1).multiply(q0.invert()); b.quaternion.premultiply(q2); b.updateWorldMatrix(false, false); e.dir.copy(v2).multiplyScalar(l);
    });
  }
  /* health bar over the dragonkin's head, always square to the camera */
  showBar(e) { const c = this.cam, k = clamp(c.position.distanceTo(e.pos) / 8, .3, 1), w = 1.1 * k; /* same size on screen once it is close */ v0.set(1, 0, 0).applyQuaternion(c.quaternion); const x = e.pos.x - v0.x * w / 2, z = e.pos.z - v0.z * w / 2, y = e.headY = damp(e.headY || e.K.tall, v1.setFromMatrixPosition(e.head.matrixWorld).y + .62, 8, .016); e.barBack.position.set(x - v0.x * .02, y, z - v0.z * .02); e.barBack.scale.set(w + .04 * k, .12 * k, 1); e.bar.position.set(x, y, z); e.bar.scale.set(Math.max(.001, w * e.hp / e.max), .08 * k, 1); }
  /* chase camera: come in from the sides or behind, out of sight; only from far away if everything is in view */
  edgeUnseen(P, chase) { this.cx = P.x; this.cz = P.z; let back = null, far = null;
    if (field) { for (let i = 0; i < 60; i++) { const w = Math.random() * 6.283, r = 10 + Math.random() * 9, x = P.x + Math.sin(w) * r, z = P.z + Math.cos(w) * r; if (field.sd(x, z) > -.7 || boxes.some(b => x > b.x0 - .5 && x < b.x1 + .5 && z > b.z0 - .5 && z < b.z1 + .5)) continue; if (Math.abs(chase.bearing(x, z)) > 1) return [x, z]; if (r > 16) far = [x, z]; } return far; }
    for (let i = 0; i < 40; i++) { const s = Math.random() * 4 | 0, u = Math.random() * 2 - 1, x = s < 2 ? (s ? 1 : -1) * (AW / 2 - .8) : u * (AW / 2 - 1), z = s < 2 ? u * (AH / 2 - 1) : (s === 2 ? 1 : -1) * (AH / 2 - .8), d = Math.hypot(x - P.x, z - P.z); if (d < 8 || boxes.some(b => x > b.x0 - .5 && x < b.x1 + .5 && z > b.z0 - .5 && z < b.z1 + .5)) continue; const a = Math.abs(chase.bearing(x, z)); if (a > 1.0) { if (a < 2.1) return [x, z]; back = [x, z]; } else if (d > 19) far = [x, z]; } return back || far; }
  /* edge spawn: outside the camera view, not inside a block */
  edge(P, cx, cz, tall = 1) { this.cx = cx; this.cz = cz; for (let i = 0; i < 40; i++) { const s = Math.random() * 4 | 0, u = Math.random() * 2 - 1, x = s < 2 ? (s ? 1 : -1) * (AW / 2 - .8) : u * (AW / 2 - 1), z = s < 2 ? u * (AH / 2 - 1) : (s === 2 ? 1 : -1) * (AH / 2 - .8); if ((Math.abs(x - cx) < 10.6 && Math.abs(z - cz) < 7.6 * tall) || Math.hypot(x - P.x, z - P.z) < 8) continue; if (boxes.some(b => x > b.x0 - .5 && x < b.x1 + .5 && z > b.z0 - .5 && z < b.z1 + .5)) continue; return [x, z]; } return null; }
}
