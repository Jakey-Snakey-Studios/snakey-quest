/* What the world gives back: notes to read, chests packed by hand, people who move back into a place he has saved, what the town puts in the square when it is attacked, Morrow on his knees, and things worth saving for.
   Every word is in lines.js. This file only says where things are and what they do. Mixed into Story: `this` is the story */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { S, ST, make, extra, sum, save, pay, lines, GCOL, ICON } from './hero.js';
import { data, PLACES, ORDER } from './areas.js';
import { farBy } from './arena.js';
import { LAMPS } from './magic.js';
import { T } from './config.js';
import { play } from './audio.js';
import { NOTES, NOTE_STORIES, READER, FOLK, MORROW_HOME, PAIRS, HELP, WITH_YOU, ALONE, MORE, UP_AGAIN, MORROW, NAMED, CHEST, DEAR, SEAL, WAY, NEAR, SPOTS, ENDING } from './lines.js';
const sound = (n, v, o, old, v0, o0) => play(n, v, o) || play(old, v0, o0), pick = a => a[Math.random() * a.length | 0], H90 = Math.PI / 2;

/* ---------- where the notes are: always at something that already stands there. r: from how far he can read it ---------- */
const note = (id, x, z, r) => ({ id, x, z, r });
export const NOTE_AT = {
  forest: [note('f0', 6.5, 38.5, 2.7), note('f1', -46.5, 23, 3), note('f2', -39.1, -40.4, 3), note('f3', 22.8, -36.5, 2.4)],
  village: [note('v0', 0, 24, 2.7), note('v1', -50, 8.6, 2.2), note('v2', 43, -1.2, 2.2), note('v3', 17.4, -58, 2.5)],
  pass: [note('p0', 47, -9.6, 2.5), note('p1', -54, -21, 2.3), note('p2', -14, -44.6, 3), note('p3', 4, -61.4, 2.5)],
  crypt: [note('c0', 0, 11.4, 2.6), note('c1', -64, 0, 2.7), note('c2', -52.5, -51.6, 2.5), note('c3', 0, -66, 2.7)],
};
/* the places with a name in lines.js (SPOTS), in the same order: x, z, how near */
export const SPOT_AT = { forest: [[2, 34, 10], [3, 1, 9]], village: [[0, 27, 13], [1, -13, 8]], pass: [[-4, 37, 10], [0, 0, 8]], crypt: [[0, 16, 14], [53.5, -34, 12]] };
/* the tasks that open a sealed chest: seconds the fires last, metres and seconds for the ring */
const TASK = { secs: 12, ring: 3.2, hold: 10 };
/* what he has walked over, for the map: 16 by 16 squares to an area, kept in the save as 64 letters */
export const CELL = 16, HEX = '0123456789abcdef', unpack = (s, a = new Uint8Array(CELL * CELL)) => { for (let i = 0; i < a.length; i++) a[i] = parseInt(s?.[i >> 2] || '0', 16) >> (i & 3) & 1; return a; }, pack = a => { let s = ''; for (let i = 0; i < a.length; i += 4) s += HEX[a[i] | a[i + 1] << 1 | a[i + 2] << 2 | a[i + 3] << 3]; return s; };
/* ---------- who moves back, and to which fire ---------- */
export const FOLK_AT = { forest: ['West Camp', 'East Camp', 'North Camp'], village: ['The Graveyard', 'The Mill', 'The Old Farm'], pass: ['The Ledge', 'The Den', 'The High Shelf'], crypt: ['The Ossuary', 'The Drowned Cells'] };
export const GRAVE = [-48.4, 8.9, -H90];
/* cloth, height, width, how they stand */
const FOLK_LOOK = { forest: [[0x4a4238, 1.02, 1.05, 'idle'], [0x6a4a24, .98, 1.12, 'look'], [0x7a3a5a, .9, .92, 'talk']], village: [[0x3a3f4a, 1.05, .94, 'look'], [0xcfc6b0, .96, 1.14, 'idle'], [0x5a7030, .93, 1, 'talk']], pass: [[0x7a6a52, .95, .95, 'look'], [0x2f5a6a, 1.04, 1.1, 'idle'], [0xa8502a, .92, 1.08, 'talk']], crypt: [[0xb8a060, .94, .9, 'idle'], [0x54607a, .99, .96, 'look']] };
/* the first free spot round a fire, starting to look from the angle `from`. null when there is none */
export const spotBy = (f, read, solid, from = 5) => { for (let i = 0; i < 32; i++) { const a = from + i * .8, r = 3 + (i >> 3) * 1.1, x = f[0] + Math.sin(a) * r, z = f[1] + Math.cos(a) * r; if (read(x, z) > -1 || solid.some(b => x > b.x0 - .7 && x < b.x1 + .7 && z > b.z0 - .7 && z < b.z1 + .7)) continue; return [x, z, a + Math.PI]; } return null; };

/* ---------- the ten in town, told apart: height, width, how they stand and how fast they breathe, then what they hold ---------- */
export const LOOK = { captain: [1.05, 1.04, 'look', .85], smith: [1, 1.14, 'idle', .85], trader: [.95, 1.1, 'talk', .7], healer: [.9, .92, 'idle', .75], sergeant: [1.06, 1, 'idle', 1], scout: [.94, .9, 'look', 1.2], engineer: [.97, .98, 'kneel', 1], gem: [.92, .9, 'idle', .95], warden: [1.1, 1.18, 'look', .75], sage: [.96, .94, 'idle', .55] };
/* [model, bone, how, size, how far along it is held]. grip: like a weapon. arm: on the forearm. hang: carried by its top, upright when the arm is down */
const HOLD = { captain: ['kite_shield', 'LeftForeArm', 'arm', .85], smith: ['ornate_war_hammer', 'RightHand', 'grip', 1.3], trader: ['sack', 'LeftHand', 'hang', .5], healer: ['wicker_basket_01', 'LeftHand', 'hang', 1], sergeant: ['ornate_medieval_mace', 'RightHand', 'grip', 1.1], scout: ['dagger', 'RightHand', 'grip', 1.2, .3], engineer: ['wooden_bucket_01', 'RightHand', 'hang', .85], gem: ['crystal1', 'RightHand', 'grip', .11, .2], warden: ['melon', 'RightHand', 'hang', .8], sage: ['wooden_lantern_01', 'LeftHand', 'hang', 1.2] };
/* puts a thing in somebody's hand. Worked out in the pose the body was made in, the same way the foes get their weapons */
function hand(o, thing, bone, how, size, along = 0) {
  const all = []; o.traverse(m => { if (m.isSkinnedMesh) all.push(m); }); const sk = all[0].skeleton, i = n => sk.bones.findIndex(b => b.name === 'mixamorig_' + n), at = n => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[i(n)]).invert()), up = at('Head').sub(at('Hips')).normalize(), side = at('LeftArm').sub(at('RightArm')); side.addScaledVector(up, -side.dot(up)).normalize(); const fwd = side.clone().cross(up), v = new THREE.Vector3();
  let lo = 1e9, hi = -1e9; for (const q of all) { const P = q.geometry.attributes.position; for (let k = 0; k < P.count; k += 7) { const h = v.fromBufferAttribute(P, k).dot(up); lo = Math.min(lo, h); hi = Math.max(hi, h); } } const m = (hi - lo) / 1.86, w = at(bone), B = new THREE.Matrix4(), left = bone[0] === 'L';
  if (how === 'grip') { B.makeBasis(up, fwd, side.clone()); w.addScaledVector(fwd, (along - .22) * size * m).addScaledVector(side, (left ? .09 : -.09) * m).addScaledVector(up, -.03 * m); }
  else if (how === 'arm') { B.makeBasis(side, fwd, up); w.addScaledVector(fwd, -.42 * size * m).addScaledVector(side, .12 * m).addScaledVector(up, .07 * m); }
  else { const out = side.clone().multiplyScalar(left ? 1 : -1), y = out.clone().negate(), top = new THREE.Box3().setFromObject(thing).max.y; B.makeBasis(y.clone().cross(fwd), y, fwd.clone()); w.addScaledVector(out, (.1 + top * size) * m); }
  const h = new THREE.Group(); B.scale(new THREE.Vector3(m * size, m * size, m * size)).setPosition(w); new THREE.Matrix4().multiplyMatrices(sk.boneInverses[i(bone)], B).decompose(h.position, h.quaternion, h.scale); thing.updateMatrixWorld(true);
  thing.traverse(q => { if (!q.isMesh || /glass/i.test(q.material.name)) return; const c = new THREE.Mesh(q.geometry, q.material); if (how === 'hang') c.applyMatrix4(q.matrixWorld); c.castShadow = true; c.frustumCulled = false; h.add(c); }); sk.bones[i(bone)].add(h);
}

/* ---------- pieces with a name: [slot, grade, nature, what it carries, grows with him] ---------- */
const PIECE = {
  f10: ['charm', 2, '', { finHeal: 6, gold: .3, regen: .2 }], v13: ['sword', 2, 'frost', { crit: .08, storm: .14 }], p11: ['sword', 2, 'storm', { crit: .08, finHeal: 6 }],
  c10: ['sword', 3, 'blood', { crit: .1, storm: .18, finHeal: 6 }, 1], c11: ['armour', 3, '', { take: -.07, regen: .3, finHeal: 6 }, 1], c12: ['charm', 3, '', { storm: .2, bolt: .16, boom: .25, mana: 22 }, 1],
  sword: ['sword', 2, 'blood', { crit: .07, xp: .12 }], key: ['charm', 2, '', { storm: .16, take: -.05, mana: 18 }], reader: ['charm', 3, '', { xp: .15, crit: .08, storm: .18, regen: .3 }, 1], coat: ['armour', 3, '', { take: -.08, gold: .35, regen: .3 }, 1],
};
export const named = id => { const [slot, g, el, st, grow] = PIECE[id], it = make(slot, S.lv + 1, g, el); it.st = { ...st }; it.name = NAMED[id]; if (grow) it.grow = 1; return it; };
/* twelve chests packed by hand: a piece with a name, skill points, or more health for good. The four in the King's Store are the best of all */
export const PRIZE = { f10: {}, f12: { pts: 1 }, f13: { heart: 1 }, v12: { pts: 1 }, v13: {}, p11: {}, p12: { heart: 1 }, p13: { pts: 1 }, c10: { rich: 1 }, c11: { rich: 1 }, c12: { rich: 1 }, c13: { pts: 2, rich: 1 } };

/* ---------- what stands in the square besides what the people brought: [[model, x, z, turn, size, height]], [[x, z, width, depth, height] of what is solid], [flames] ---------- */
const PALE = [-13.2, -10.2, -7.2, -4.2, 4.2, 7.2, 10.2, 13.2], FIRES = [[-6.5, 3.8], [6.5, -3.8], [-4.8, -9.8], [12.5, 9.5]], CRATE = [3.2, 5.2], BASKET = [-2.6, 6.6], BLADES = [[-10.5, 1.2], [10.2, .6], [3, -10.6], [-1.5, 11.8]], QUIET = [[-12.2, 8.2], [8.6, 10.4]], STORM = [-5.2, -12.6];
const basket = (x, z) => [x, .86, z, .7, .8];
export const SETS = {
  fund1: [[['altar', -13, -12.4, 0, .8]], [[-13, -12.4, 2.1, 1.1, .7]]],
  fund2: [[['gothic_statue', -13, -12.4, 0, .85, .66]], []],
  fund3: [[['brazier', -15, -12.3, 0, .85], ['brazier', -11, -12.3, 1, .85], ['banner', -14.6, -14.8, 0, 1, .9], ['banner', -11, -14.8, 0, 1, .9]], [[-15, -12.3, .8, .8, 1], [-11, -12.3, .8, .8, 1]], [basket(-15, -12.3), basket(-11, -12.3)]],
  aid_smith: [FIRES.map(([x, z]) => ['brazier', x, z, x, .85]), FIRES.map(([x, z]) => [x, z, .8, .8, 1]), FIRES.map(([x, z]) => basket(x, z))],
  aid_trader: [[['mcrate', ...CRATE, .2, 1.1], ['pot2', CRATE[0] + .1, CRATE[1], 0, .7, .3]], [[...CRATE, .9, .9, .7]]],
  aid_healer: [[['wicker_basket_01', ...BASKET, .4, 1.5]], [[...BASKET, .6, .6, .4]]],
  aid_sergeant: [[], []], aid_scout: [[], []],
  /* the whole strip behind it counts as solid, so nobody starts there or lands there */
  aid_engineer: [[...PALE.map((z, i) => ['palisade', -18.7, z, i % 2 ? H90 : -H90, 1]), ['handcart', -19, 0, H90, 1.2]], [[-24.2, 0, 11.6, 30, 2.6]]],
  aid_gem: [[['crystal2', ...STORM, .4, .5]], [[...STORM, .8, .8, .9]]],
  aid_warden: [[['palisade', 10.6, -13.4, 0, [.6, 1, 1]], ['banner', 10.6, -13.12, 0, .85, .52]], [[10.6, -13.4, 1.8, .5, 2.6]]],
  aid_sage: [QUIET.map(([x, z]) => ['crystal1', x, z, x, .5]), QUIET.map(([x, z]) => [x, z, .8, .8, .8])],
};
const COST = [800, 1600, 2400], COAT = 3200, SECOND = 2400;
const m4 = new THREE.Matrix4(), OFF = Array.from({ length: 8 }, (_, i) => [Math.sin(i * 2.4) * Math.sqrt(i / 8) * 1.7, Math.cos(i * 2.4) * Math.sqrt(i / 8) * 1.7]);

export const findsPart = {
  /* ---------- called each time an area is entered ---------- */
  startWander(area) {
    this.fog = null; this.named = null; this.trail = null; this.hissed = {}; this.hissT = 20; this.wanderT = 0; LAMPS.length = 0; const l = this.seals = [], d = data(area); if (!this.on || !d) return;
    for (const c of d.CHESTS) { const q = d.AREA.seals?.[c.id]; if (!q?.at.length || S.chests[c.id] || S.seals?.[c.id]) continue; const s = { id: c.id, kind: q.kind, c, n: 0, t: 0, dot: 0, sent: false, nova: this.G.novas || 0, done: false, at: q.at.map(a => ({ x: a.x, z: a.z, hit: 0, lit: false })) }; if (q.kind === 'lamps') LAMPS.push(...s.at); l.push(s); }
    this.fogOf(area);
  },
  /* every frame while he walks about outside the town. Only the first line does anything that often */
  wander(dt) {
    this.stepSeals(dt); this.hearthGlow(dt); if (this.trail) this.stepTrail(dt); if ((this.wanderT -= dt) > 0) return; this.wanderT = .4; if (this.P.dead) return; this.uncover(); this.hissT -= .4; if (this.G.fight || this.trial || this.boss || this.P.scene) return; this.spot(); if (this.hissT <= 0) this.hint();
  },
  /* ---------- chests with a seal on them ---------- */
  /* the seal that still holds this chest, or null */
  sealed(c) { for (const q of this.seals || []) if (q.id === c.id && !q.done) return q; return null; },
  /* what shuts a way or a chest, and is it gone? For the ground (land.js) */
  isOpen(id) { if (!this.on) return false; return id === 'way' ? !!this.exit : !!(S.seals?.[id] || S.chests[id]); },
  /* none of this waits for a fight to end, so nothing near by can block it */
  stepSeals(dt) {
    const l = this.seals; if (!l?.length || this.trial || this.P.dead) return; const P = this.P.pos, G = this.G, fx = this.fx, R = Math.random;
    for (const q of l) {
      if (q.done) continue; const c = q.c, d = Math.hypot(P.x - c.x, P.z - c.z); if (d > 4) q.told = false; if (d > 34) { if (q.n || q.t) this.sealOff(q); q.sent = false; q.nova = G.novas; continue; }
      if (R() < dt * 10) fx.spark(c.x + (R() - .5) * .9, .3 + R() * .5, c.z + (R() - .5) * .9, 0, .45, 0, .1, 0xa06aff, .9); const a = q.at[0];
      if (q.kind === 'lamps') {
        for (const b of q.at) { if (b.hit) { b.hit = 0; if (!b.lit) { b.lit = true; if (!q.n++) q.t = TASK.secs; play('burst', .4, { rate: 1.5 }); } } if (b.lit ? R() < dt * (q.t < 3 ? 14 : 40) : R() < dt * 5) fx.spark(b.x + (R() - .5) * .4, .95, b.z + (R() - .5) * .4, 0, b.lit ? 1.4 + R() : .4, 0, b.lit ? .16 : .08, b.lit ? 0xff9a3a : 0xa06aff, .6); }
        if (q.n >= q.at.length) this.sealOpen(q); else if (q.n && (q.t -= dt) <= 0) { this.sealOff(q); this.feed(SEAL.out, '#ff9a86'); play('click', .5); }
      } else if (q.kind === 'stones') {
        /* as many lights circle over a stone as its place in the order. They turn gold once it has been touched */
        if (d > 18 || (q.dot -= dt) > 0) continue; q.dot = .07; for (let i = 0; i < q.at.length; i++) { const b = q.at[i]; for (let k = 0; k <= i; k++) { const w = G.t * 2 + k * 6.283 / (i + 1), r = i ? .3 : 0; fx.spark(b.x + Math.sin(w) * r, 1.5, b.z + Math.cos(w) * r, 0, 0, 0, .15, b.lit ? 0xffc648 : 0x8fe0ff, .17); } }
      } else if (q.kind === 'rock') {
        if (R() < dt * 16) fx.spark(a.x + (R() - .5) * 1.7, .3 + R() * 1.2, a.z + (R() - .5) * 1.7, 0, .7, 0, .1, 0xff8a3a, .6); if (q.nova === G.novas) continue; q.nova = G.novas; if (Math.hypot(P.x - a.x, P.z - a.z) < T.boomR * ST.boomR + 1) this.sealOpen(q);
      } else if (q.kind === 'ring') {
        const e = Math.hypot(P.x - a.x, P.z - a.z), on = e < TASK.ring; if (on) { if (!q.sent) { q.sent = true; this.feed(SEAL.stay, '#ffd98a'); this.sealFoes(); } q.t += dt; } else { q.t = Math.max(0, q.t - dt * .5); if (!q.t && e > 12) q.sent = false; }
        /* the ring turns gold as far round as he has come */ if (R() < dt * 60) { const w = R() * 6.283, full = w < q.t / TASK.hold * 6.283; fx.spark(a.x + Math.sin(w) * TASK.ring, .1, a.z + Math.cos(w) * TASK.ring, 0, full ? 1.5 : .6, 0, full ? .13 : .09, full ? 0xffc648 : 0xa06aff, .7); } if (q.t >= TASK.hold) this.sealOpen(q);
      }
    }
  },
  /* a try that came to nothing: as it was, and he can begin again at once */
  sealOff(q) { q.n = q.t = 0; for (const a of q.at) { a.lit = false; a.hit = 0; } },
  sealOpen(q) {
    q.done = true; (S.seals ||= {})[q.id] = 1; for (let i = LAMPS.length - 1; i >= 0; i--) if (q.at.includes(LAMPS[i])) LAMPS.splice(i, 1); const c = q.c, a = q.at[0]; this.toast(SEAL.open, SEAL.can); sound('win', .5, {}, 'charge', .6, { rate: 1.5 }); this.fx.burst(c.x, .8, c.z, 40, 4, 0xffd27a);
    if (q.kind === 'rock') { play('hitstone', .9, { rate: .6 }); this.fx.burst(a.x, .8, a.z, 30, 5, 0xff8a3a); for (let i = 0; i < 8; i++) this.fx.dust(a.x + Math.sin(i) * .6, .3 + i * .1, a.z + Math.cos(i) * .6, Math.sin(i), Math.cos(i)); } this.doors(); save();
  },
  touchStone(q, i) { const a = q.at[i]; if (q.done || a.lit) return; if (i !== q.n) { this.sealOff(q); this.feed(SEAL.wrong, '#ff9a86'); play('click', .5); return; } a.lit = true; q.n++; this.fx.burst(a.x, 1.2, a.z, 20, 3, 0xffc648); play('charge', .35, { rate: 1.2 + i * .25 }); if (q.n >= q.at.length) this.sealOpen(q); },
  /* the light in the ring is seen from far off: three at most, and only if nobody is about already */
  sealFoes() { const H = this.H; if (this.G.fight || H.alive > 3) return; let n = 0; for (const k of pick(this.bands)) { if (n > 2) return; if (/troll|dragonkin/.test(k) || !H.kinds.has(k)) continue; const p = H.edgeUnseen(this.P.pos, this.CH); if (p && H.spawn(...p, k)) n++; } },
  /* he opens one that had a seal on it: a point, once. True when it had one */
  sealGift(c) { if (!data(this.area).AREA.seals?.[c.id]) return false; const k = 'seal_' + c.id; if (!S.prizes?.[k]) { (S.prizes ||= {})[k] = 1; S.pts++; this.toast(SEAL.gift, SEAL.point); } return true; },
  /* what to do next for a seal, and where: { x, z, do }. For the simulator */
  sealJob(q) { const i = q.kind === 'lamps' ? q.at.findIndex(a => !a.lit) : q.kind === 'stones' ? q.n : 0, a = q.at[i]; return a && { x: a.x, z: a.z, do: { lamps: 'bolt', stones: 'touch', rock: 'blast', ring: 'stand' }[q.kind] }; },
  /* ---------- the roads on ---------- */
  /* the way out behind the boss of this place, once he is dead */
  get exit() { const d = data(this.area), X = d?.AREA.exit; return X && S.camps[d.CAMPS[d.CAMPS.length - 1].name] ? X : null; },
  /* the road that stays shut until the town is safe, and all the open ones. The town gate and the roads on both ask here, so no raid and no talk can be walked past */
  get shutRoad() { const q = this.quest(); return q === 'raid1' ? 'pass' : q === 'raid2' ? 'crypt' : ''; },
  get openRoads() { const no = this.shutRoad; return ORDER.filter(n => S.flags[PLACES[n].open] && n !== no); },
  /* the next place, if he may go there from here. Not into the crypt while the Sage still has something to tell him */
  get nextRoad() { const n = ORDER[ORDER.indexOf(this.area) + 1]; return n && this.openRoads.includes(n) && !(n === 'crypt' && this.owed) ? n : ''; },
  onward() {
    const X = this.exit; if (!X) return; const n = this.nextRoad, go = to => () => { this.travel(to); return 'close'; };
    /* Varkas is dead: this is the way home */ if (X.stair && S.quests.chome === 'on') { this.open(() => ({ talk: true, title: ENDING.way, text: ENDING.wayText, rows: [{ name: ENDING.out, icon: 'crown', pick: go('town') }, { name: ENDING.stay, pick: () => 'close' }] })); return; }
    this.open(() => ({ talk: true, title: X.stair ? WAY.up : WAY.title, text: X.stair ? WAY.upText : n ? WAY.text : WAY.shutText, rows: [...(n ? [{ name: PLACES[n].name, icon: 'crown', tint: '#ffd98a', pick: go(n) }] : []), { name: WAY.home, icon: 'campfire', pick: go('town') }, { name: WAY.stay, pick: () => 'close' }] }));
  },
  /* a warm glint over the fire he can rest at where the boss fell */
  hearthGlow(dt) { if (Math.random() > dt * 12) return; const l = data(this.area).CAMPS, c = l[l.length - 1], h = c.hearth; if (!h || !S.camps[c.name] || Math.hypot(this.P.pos.x - h[0], this.P.pos.z - h[1]) > 20) return; this.fx.spark(h[0] + (Math.random() - .5) * .8, 1, h[1] + (Math.random() - .5) * .8, 0, 1.3, 0, .12, 0xffb45a, 1); },
  /* ---------- the map uncovers as he walks ---------- */
  fogOf(area) {
    const F = this.fog ||= {}; if (F[area]) return F[area]; const a = F[area] = unpack(S.seen?.[area]), d = data(area); if (S.seen?.[area] || !this.on || !d) return a;
    /* a save from before the map was covered up: he knows the places he has been to, and the Journal in town shows them too */
    if (S.flags[area]) a.fill(1); else { for (const c of d.CAMPS) if (S.camps[c.name]) this.clearFog(d, a, c.x, c.z, 24); for (const c of d.CHESTS) if (S.chests[c.id]) this.clearFog(d, a, c.x, c.z, 14); for (const c of d.SHRINES) if (S.shrines[c.id]) this.clearFog(d, a, c.x, c.z, 14); } (S.seen ||= {})[area] = pack(a); return a;
  },
  /* true when something new was uncovered. d: the area, a: its squares */
  clearFog(d, a, x, z, r) { const s = 2 * d.R / CELL; let c = false; for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { const k = j * CELL + i; if (a[k] || Math.hypot((i + .5) * s - d.R - x, (j + .5) * s - d.R - z) > r) continue; a[k] = 1; c = true; } return c; },
  uncover() { const a = this.fogOf(this.area), P = this.P.pos; if (this.clearFog(data(this.area), a, P.x, P.z, 13)) (S.seen ||= {})[this.area] = pack(a); },
  /* the drawn ground, dark where he has not been. Soft at the edges */
  shade(x, im, area, N) {
    const a = this.fogOf(area), o = x.createImageData(N, N), at = (i, j) => a[Math.min(CELL - 1, Math.max(0, j)) * CELL + Math.min(CELL - 1, Math.max(0, i))];
    for (let j = 0; j < N; j++) { const v = (j + .5) / N * CELL - .5, j0 = Math.floor(v), q = v - j0; for (let i = 0; i < N; i++) { const u = (i + .5) / N * CELL - .5, i0 = Math.floor(u), p = u - i0, s = (at(i0, j0) * (1 - p) + at(i0 + 1, j0) * p) * (1 - q) + (at(i0, j0 + 1) * (1 - p) + at(i0 + 1, j0 + 1) * p) * q, /* where he has not been it is dim, but the paths can still be read */ k = .4 + .6 * s * s * (3 - 2 * s), n = (j * N + i) * 4; o.data[n] = 27 + (im.data[n] - 27) * k; o.data[n + 1] = 21 + (im.data[n + 1] - 21) * k; o.data[n + 2] = 15 + (im.data[n + 2] - 15) * k; o.data[n + 3] = 255; } } return o;
  },
  /* ---------- the name of a place, the first time he comes near it ---------- */
  spot() {
    const P = this.P.pos, d = data(this.area), L = SPOT_AT[this.area]; for (let i = 0; i < L.length; i++) { const n = SPOTS[this.area][i], q = L[i]; if (!S.names?.[n] && Math.hypot(P.x - q[0], P.z - q[1]) < q[2]) return this.nameIt(n); }
    /* a camp is seen from further off, but never through a wall */ for (const c of d.CAMPS) if (!S.camps[c.name] && !S.names?.[c.name] && Math.hypot(P.x - c.x, P.z - c.z) < c.r + 7 && this.byFoot(c.x, c.z, 3) < c.r + 14) return this.nameIt(c.name);
  },
  nameIt(n) { (S.names ||= {})[n] = 1; this.named = { n, t: this.G.t }; this.toast(n); },
  /* metres to walk to somewhere beside a thing. The thing itself is solid */
  byFoot(x, z, r) { let b = farBy(x, z); for (let i = 0; i < 8; i++) b = Math.min(b, farBy(x + Math.sin(i * .785) * r, z + Math.cos(i * .785) * r)); return b; },
  /* ---------- she hisses when something is close by that he has not found, and a green spark goes that way. Once a minute at most, and not twice for one thing in one visit ---------- */
  hint() {
    const P = this.P.pos; for (const e of this.H.list) if (e.state !== 'dead' && !e.post && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 18) return; let best = 18, t = null; const look = (id, x, z, r) => { const d = Math.hypot(x - P.x, z - P.z); if (d < 12 || d > best || this.hissed[id] || this.byFoot(x, z, r) > d * 1.6 + 8) return; best = d; t = { id, x, z, d }; };
    for (const c of data(this.area).CHESTS) if (!S.chests[c.id]) look(c.id, c.x, c.z, 1.6); for (const n of NOTE_AT[this.area]) if (!S.notes?.[n.id]) look(n.id, n.x, n.z, n.r); if (!t) return;
    this.hissT = 60; this.hissed[t.id] = 1; this.trail = { x: P.x, z: P.z, dx: (t.x - P.x) / t.d, dz: (t.z - P.z) / t.d, t: 0 }; play('hiss', .5, { rate: 1.1 }); if (!S.heard?.hiss) { this.heard('hiss'); this.feed(NEAR, '#8fe09a'); }
  },
  stepTrail(dt) { const q = this.trail; if ((q.t += dt) > 1.7) { this.trail = null; return; } const f = .8 + q.t * 4.6, w = Math.sin(q.t * 9) * .22; this.fx.spark(q.x + q.dx * f - q.dz * w, 1.05 + Math.sin(q.t * 6) * .12, q.z + q.dz * f + q.dx * w, q.dx * .7, .1, q.dz * .7, .17, 0x4dff7a, .7); },
  /* ---------- people in the places he has saved ---------- */
  /* three or four bodies are enough: only one place is ever in sight */
  makeFolk(body) { this.folk = [0, 1, 2, 3].map(i => body('folk' + i, 0x808080)); for (const p of this.folk) this.S3.add(p.g); },
  settle(area) {
    if (this.vol) for (const m of this.vol) m.visible = false; if (!this.folk) return; for (const p of this.folk) { p.on = p.g.visible = false; } if (!this.on || !FOLK_AT[area] || !S.flags[area]) return;
    const put = (p, who, line, look, at, pose) => { const [c, h, w] = look; p.o.traverse(m => { if (m.isMesh && m.material.userData.dye) m.material.userData.dye.value.set(c); }); p.who = who; p.line = line; p.rest = pose; p.rate = .9; p.off = h * 7; p.talkT = 0; p.g.scale.set(w * h, h, w * h); p.x = at[0]; p.z = at[1]; p.yaw = p.home = at[2]; p.on = p.g.visible = true; p.g.position.set(p.x, 0, p.z); p.g.rotation.y = p.yaw; p.now = ''; this.pose(p, pose, 0); };
    this.folkSpots(area).forEach((at, i) => at && put(this.folk[i], ...FOLK[area][i], FOLK_LOOK[area][i], at, FOLK_LOOK[area][i][3])); if (area === 'village' && S.choice?.morrow === 'spared') put(this.folk[3], ...MORROW_HOME, [0x4a5a78, 1.06, 1.02], GRAVE, 'kneel');
  },
  folkSpots(area) { const d = data(area); return FOLK_AT[area].map(n => { const c = d.CAMPS.find(q => q.name === n); return spotBy(c.fire || [c.x, c.z], d.readAt, d.AREA.props.map(p => p.box)); }); },
  stepFolk(dt) {
    if (!this.folk || !this.wild) return; const P = this.P, busy = this.H.alive > 0; for (const p of this.folk) { if (!p.on) continue; const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); p.g.visible = d < 45; if (!p.posed) { p.mix.update(.6); p.posed = true; } if (d > 30) continue; /* they keep their heads down while there is fighting */ if (p.talkT > 0) p.talkT -= dt; this.pose(p, busy && p.rest !== 'kneel' ? 'kneel' : p.talkT > 0 && p.rest !== 'kneel' ? 'talk' : p.rest, .4); this.stand(p, dt, d); }
  },
  /* ---------- the ten in town ---------- */
  /* what each of them holds. Once, the first time they are all wanted */
  async outfit() {
    if (this.fitted || !this.models?.knight) return; this.fitted = true; const g = this.kit && await this.kit().catch(() => null), T0 = this.areaOf('town'); for (const p of this.people) { const h = HOLD[p.id]; if (!h) continue; const [n, bone, how, size, along] = h, t = n === 'dagger' ? this.models.dagger : this.H.gear?.(n) || T0?.P?.[n] || g?.scene.getObjectByName(n); if (!t) continue; try { hand(p.o, t, bone, how, size, along); } catch (e) { console.warn('nothing in hand', p.id, e); } }
  },
  /* anything new here: a line, a word owed, a favour to hand in, or all sixteen notes to talk about */
  fresh(p) { return this.news(p.id) || (p.id === 'sage' && (this.owed || this.readerDue)) || (S.favour?.id === p.id && !S.favour.off && !this.favStop); },
  /* two of them, talking to each other as he goes by. He hears each of these once, and one from each pair in a visit */
  chatter(dt) {
    if (this.area !== 'town' || this.watch || !S.flags.siege) { this.duo = null; return; } const q = this.duo, P = this.P;
    if (q) { if ((q.t -= dt) > 0) return; if (q.n) { q.a.eye = q.b.eye = null; this.pose(q.b, q.b.rest || 'idle'); this.duo = null; this.duoT = 14; return; } q.n = 1; q.t = 3.6; this.pose(q.a, q.a.rest || 'idle'); this.pose(q.b, 'talk'); this.say(q.l[1], this.favWho(q.b.id), true); return; }
    if ((this.duoT = (this.duoT ?? 3) - dt) > 0) return; this.duoT = .5; for (const [a, b, l] of PAIRS) { const k = a + b, i = S.over?.[k] || 0; if (i >= l.length || this.duoOff?.[k]) continue; const p = this.people.find(o => o.id === a), o = this.people.find(o => o.id === b); if (!p?.g.visible || !o?.g.visible) continue; const x = (p.x + o.x) / 2, z = (p.z + o.z) / 2, d = Math.hypot(P.pos.x - x, P.pos.z - z); if (d > 7.5 || d < 1) continue; (this.duoOff ||= {})[k] = 1; (S.over ||= {})[k] = i + 1; p.eye = Math.atan2(o.x - p.x, o.z - p.z); o.eye = p.eye + Math.PI; this.duo = { a: p, b: o, l: l[i], t: 3.4, n: 0 }; this.pose(p, 'talk'); this.say(l[i][0], this.favWho(a), true); return; }
  },
  /* ---------- notes ---------- */
  get found() { let n = 0; for (const k in NOTES) if (S.notes?.[k]) n++; return n; },
  get readerDue() { return !S.prizes?.reader && this.found >= 16; },
  /* everything here he can use: called from find() with its add() */
  reach(add) {
    for (const q of this.seals || []) if (q.kind === 'stones' && !q.done) q.at.forEach((a, i) => { if (!a.lit) add(a.x, a.z, 1.9, SEAL.touch, () => this.touchStone(q, i)); });
    const X = this.exit; if (X) add(X.x, X.z, X.stair ? 2.6 : 3.4, X.stair ? WAY.climb : WAY.use, () => this.onward());
    for (const n of NOTE_AT[this.area] || []) if (!S.notes?.[n.id]) add(n.x, n.z, n.r, 'Read The Note', () => this.read(n.id));
    if (this.folk) for (const p of this.folk) if (p.on) add(p.x, p.z, 2.3, `Talk To ${p.who}`, () => { if (p.talkT > 0) return; p.talkT = 4.5; this.say(p.line, p.who); });
  },
  read(id) { const q = NOTES[id]; (S.notes ||= {})[id] = 1; const n = this.found; play('page', .5); play('found', .4, { vary: 0, delay: .25 }); this.xp(15); save(); this.open(() => ({ talk: true, title: q.name, sub: `${n} / 16 Notes Found`, text: q.text + (n === 16 && !S.prizes?.reader ? `<br><br><i>${READER.left}</i>` : ''), rows: [{ name: 'Put It Back', pick: () => 'close' }] })); },
  /* a slow glint over what has not been read yet, once he is near */
  noteGlow(dt) { const l = this.wild && NOTE_AT[this.area]; if (!l || Math.random() > dt * 7) return; const P = this.P.pos; for (let i = 0; i < l.length; i++) { const n = l[i]; if (S.notes?.[n.id] || Math.hypot(P.x - n.x, P.z - n.z) > 13) continue; this.fx.spark(n.x + (Math.random() - .5) * 1.2, 1 + Math.random() * .7, n.z + (Math.random() - .5) * 1.2, 0, .35, 0, .09, 0xfff0c8, 1.1); } },
  foundPage() {
    const n = this.found, rows = []; for (const a in NOTE_AT) { if (a !== 'forest' && !S.flags[{ village: 'forest', pass: 'village', crypt: 'pass' }[a]] && !NOTE_AT[a].some(q => S.notes?.[q.id])) continue; NOTE_AT[a].forEach((q, i) => { const t = NOTES[q.id], on = S.notes?.[q.id]; rows.push({ group: i ? '' : `${data(a).name}: ${NOTE_STORIES[a]}`, name: on ? t.name : 'Missing Note', icon: 'scroll-unfurled', tint: on ? '#ffd98a' : '', right: on ? '' : t.by, detail: on ? `<b>${t.name}</b>${t.text}` : `<b>Missing Note</b>A note ${t.by.toLowerCase()}, in ${data(a).name.toLowerCase()}.` }); }); }
    return { title: 'Notes', sub: `${n} / 16 Notes`, rows, side: S.prizes?.reader || !S.flags.free_sage ? '' : `<br><br><i>${READER.left}</i>` };
  },
  /* the Sage, once all sixteen are read */
  readerRow() { return { name: READER.ask, icon: 'scroll-unfurled', tint: '#ffd98a', right: '16 / 16', pick: () => { this.tale = () => ({ talk: true, title: this.favWho('sage'), text: READER.text, rows: [{ name: READER.take, pick: () => { if (!S.prizes?.reader) { (S.prizes ||= {}).reader = 1; this.gotItem(named('reader')); this.toast(NAMED.reader, 'A Charm For People Who Look Twice'); } this.tale = null; save(); } }], back: () => { this.tale = null; } }); } }; },
  /* ---------- chests packed by hand. False when this one is an ordinary chest ---------- */
  prize(c) {
    const z = PRIZE[c.id]; if (!z) return false; S.prizes ||= {};
    /* in a later run the gift has been had: a good piece instead */ if (S.prizes[c.id]) { this.gotItem(make(pick(['sword', 'armour', 'charm']), S.lv + 1, z.rich ? 3 : 2)); return true; } S.prizes[c.id] = 1; if (z.rich) this.reward(0, 250 + S.lv * 15);
    if (z.pts) { S.pts += z.pts; this.toast(CHEST[c.id], z.pts > 1 ? 'Two Skill Points' : 'One Skill Point'); } else if (z.heart) { S.hearts++; sum(); this.sync(); this.toast(CHEST[c.id], '15 More Health, For Good'); } else { const it = named(c.id); this.gotItem(it); this.toast(it.name, lines(it)[0]); } sound('win', .5, {}, 'charge', .5, { rate: 1.6 }); return true;
  },
  /* ---------- who stands with him in a raid ---------- */
  helpers() { return Object.keys(HELP).filter(k => S.favours?.[k]); },
  helpText() { const l = this.helpers(); return `<br><br>${l.length ? `<i>${WITH_YOU} (${l.length} of 9):</i> ${l.map(k => `<b>${HELP[k][0]}</b>${l.length < 5 ? `: ${HELP[k][1]}` : ''}`).join(l.length < 5 ? '. ' : ', ')}.${l.length < 9 ? ` ${MORE}` : ''}` : ALONE}`; },
  startAid() { const w = this.watch, l = this.helpers(); w.help = Object.fromEntries(l.map(k => [k, 1])); w.many = l.length; w.crate = 3; w.lives = w.help.warden ? 1 : 0; w.volT = 9; w.aidT = 0; if (w.help.gem) { this.G.storm = T.stormFull; sound('charge', .6, { rate: 1.8 }, 'charge', .6, {}); } },
  aid(dt) {
    const w = this.watch, h = w.help, P = this.P, H = this.H, G = this.G; if (!h) return; w.aidT -= dt; const s = this.fx;
    if (h.sage && !P.dead) { P.mana = Math.min(P.mmax, P.mana + dt * 5); if (Math.random() < dt * 7) { const q = QUIET[Math.random() * 2 | 0]; s.spark(q[0] + Math.random() - .5, .6, q[1] + Math.random() - .5, 0, .9, 0, .1, 0x9a8cff, 1); } }
    if (h.gem && G.storm >= T.stormFull && Math.random() < dt * 6) s.spark(STORM[0] + Math.random() - .5, .5, STORM[1] + Math.random() - .5, 0, 1.2, 0, .1, 0x8fe0ff, .9);
    if (h.trader && w.crate > 0 && w.aidT <= 0 && S.potions < S.potMax && Math.hypot(P.pos.x - CRATE[0], P.pos.z - CRATE[1]) < 1.6) { w.aidT = 1; w.crate--; S.potions++; this.feed(w.crate ? `+1 Potion, ${w.crate} Left` : '+1 Potion, The Last One', '#ff9a9a'); play('drop', .5, { rate: 1.3 }); }
    if (h.smith || h.scout) for (const e of H.list) {
      if (e.state === 'dead' || e.held || e.carry) continue; const x = e.pos.x, z = e.pos.z, tough = e.K.big || e.cap;
      if (h.smith && !(e.burn > .4)) for (let i = 0; i < FIRES.length; i++) if (Math.hypot(x - FIRES[i][0], z - FIRES[i][1]) < .85 + e.K.wide) { e.burn = 2.5; e.burnD = e.max * (tough ? .006 : .07); s.burst(x, .9, z, 10, 3, 0xff8a2a); play('burst', .2, { rate: 1.6, gap: .2 }); break; }
      if (h.scout && !e.air) for (let i = 0; i < BLADES.length; i++) if (Math.hypot(x - BLADES[i][0], z - BLADES[i][1]) < 1.05) { e.shock = Math.max(e.shock || 0, .4); if (e.pricked !== e.id) { e.pricked = e.id; H.knock(e, e.max * (tough ? .015 : .2), 0, 0, 'blades'); } break; }
    }
    if (h.sergeant) this.volley(dt); if (w.lives) this.lift();
  },
  /* the watch throws from the wall, into whatever crowd is thickest. A shadow of dust first, then the knives */
  volley(dt) {
    const w = this.watch, H = this.H, k = this.vol ||= this.models?.dagger ? OFF.map(() => { const m = new THREE.Mesh(this.models.dagger.geometry, this.models.dagger.material); m.visible = false; m.scale.setScalar(1.5); m.rotation.x = Math.PI; this.S3.add(m); return m; }) : [];
    if (w.vol) { const v = w.vol, u = (v.t += dt) / .5; for (let i = 0; i < k.length; i++) { k[i].visible = u < 1; k[i].position.set(v.x + OFF[i][0], .15 + 9 * (1 - Math.min(1, u)), v.z + OFF[i][1] - 3 * (1 - Math.min(1, u))); } if (u < 1) return; for (const e of H.list) { if (e.state === 'dead' || e.held || e.carry) continue; const x = e.pos.x - v.x, z = e.pos.z - v.z, d = Math.hypot(x, z) || 1; if (d > 2.3) continue; H.knock(e, e.max * (e.K.big || e.cap ? .03 : .5), x / d, z / d, 'thrown'); } for (let i = 0; i < 5; i++) this.fx.dust(v.x + OFF[i][0], .1, v.z + OFF[i][1], 0, 0); play('chop', .6, { gap: .05 }); w.vol = null; w.volT = 12; return; }
    if ((w.volT -= dt) > 0) return; w.volT = 1.5; let best = 2, t = null; for (const e of H.list) { if (e.state === 'dead' || e.held) continue; let n = 0; for (const q of H.list) if (q.state !== 'dead' && Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) < 2.3) n++; if (n > best) { best = n; t = e; } } if (!t) return; w.vol = { x: t.pos.x, z: t.pos.z, t: 0 }; play('swish', .7, { rate: .7 });
  },
  /* the Pit Warden's rule: once in a night he is not out. It borrows Shed Skin, and comes after it for somebody who has that already */
  lift() { const w = this.watch, own = S.skills.shed > 0; if (own && !w.own) { if (this.shed) { w.own = true; this.shed = false; } return; } ST.shed = 1; if (!this.shed) return; w.lives = 0; if (!own) ST.shed = 0; this.say(UP_AGAIN, this.favWho('warden')); },
  /* a wave is down: what the Healer left */
  basket() { if (this.watch.help?.healer) { this.heal(BASKET[0] - .9, BASKET[1] - .5); this.heal(BASKET[0] + .7, BASKET[1] - .9); } },
  /* ---------- Morrow, at the end of the first raid: he goes down on his knees, and Jakey decides. True while it is not over ---------- */
  mercy(dt) {
    const w = this.watch, e = w.caps?.[0], H = this.H, P = this.P; if (w.raid !== 'raid1' || !e) return false; if (w.leave) { this.goHome(dt); return true; } if (w.judged) return false;
    if (!w.knelt) {
      const down = e.state === 'dead'; if (down ? e.t < .9 || e.air : e.hp > e.max * .3 || e.held || e.carry || e.air || P.foe === e) return true;
      w.knelt = true; e.A = null; e.hp = Math.max(1, e.hp); e.burn = e.chill = e.shock = e.flinch = 0; e.kx = e.kz = e.vx = e.vz = e.vy = e.y = 0; e.air = false; e.exit = null; e.pool = true; e.t = 0; e.ring.material.opacity = 0; e.state = 'exec'; H.go(e, 'stun', down ? .7 : .3, .8); this.boss = null; P.ctrWish = P.finWish = 0; play('clang', .7, { rate: .6 }); this.G.clearSaid?.(); this.say(MORROW.kneel, 'Morrow');
    }
    e.state = 'exec'; e.held = true; if (w.q.length) return true; for (const q of H.list) if (q !== e && q.state !== 'dead') return true; if (P.dead || P.scene) return true;
    if ((w.askT = (w.askT ?? 1.6) - dt) > 0 || (P.sw && w.askT > -2)) return true; w.askT = 4; /* he answered this once already, and left before the raid was over */ if (S.choice?.morrow) { this.judge(S.choice.morrow); return true; } /* closed without an answer three times: he is let go */ if ((w.asks = (w.asks || 0) + 1) > 3) { this.judge('spared'); return true; }
    this.open(() => ({ talk: true, title: 'Morrow', text: MORROW.text, rows: [{ name: MORROW.spare, icon: 'hearts', right: MORROW.spareWhy, pick: () => { this.judge('spared'); return 'close'; } }, { name: MORROW.end, icon: 'broadsword', right: MORROW.endWhy, pick: () => { this.judge('ended'); return 'close'; } }] })); return true;
  },
  judge(v) {
    const w = this.watch, e = w?.caps?.[0], H = this.H, P = this.P; if (!e || w.judged) return; w.judged = v; this.G.clearSaid?.(); (S.choice ||= {}).morrow = v; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, l = Math.hypot(x, z) || 1, gift = n => { /* once in a run, and straight into his bag, so it cannot be left behind */ if (S.prizes?.morrow) return; (S.prizes ||= {}).morrow = 1; this.gotItem(named(n)); };
    if (v === 'ended') { e.held = false; e.state = 'stun'; e.soft = false; e.hp = 1; H.knock(e, 9999, x / l, z / l, 'swing0'); play('chop', .8); gift('sword'); } else { if (!w.paid) { this.killed(e, 'bySword', 'mercy'); S.kills--; } this.say(MORROW.spared, 'Morrow'); gift('key'); w.leave = { e, t: 0 }; H.go(e, 'walk', .5, 1); } save();
  },
  /* out through the gate, and into the dark */
  goHome(dt) {
    const w = this.watch, q = w.leave, e = q.e, H = this.H, x = -e.pos.x, z = -14.2 - e.pos.z, d = Math.hypot(x, z); q.t += dt; e.held = true; e.state = 'exec'; e.yaw = Math.atan2(x, z); if (d > .4) { e.pos.x += x / d * dt * 1.7; e.pos.z += z / d * dt * 1.7; }
    if (Math.random() < dt * 16) this.fx.spark(e.pos.x + (Math.random() - .5) * .7, .2 + Math.random() * 1.5, e.pos.z + (Math.random() - .5) * .7, 0, .7, 0, .08, 0xcfe0ff, 1); const out = q.out ??= d < 2.2 || q.t > 5.5 ? q.t : undefined; if (out === undefined) return; const u = (q.t - out) / 1.6; if (u < 1) { H.melt(e, 1 + Math.min(3, u * 4 | 0)); return; } w.leave = null; const i = H.list.indexOf(e); if (i >= 0) { H.list.splice(i, 1); H.hide(e); }
  },
  /* ---------- things worth saving for ---------- */
  coatRow() { if (S.prizes?.coat) return []; const it = this.coat ||= named('coat'); it.lv = S.lv + 1; return [{ name: it.name, icon: ICON.armour, tint: GCOL[3], right: COAT + ' Gold', act: 'Buy', off: S.gold < COAT, detail: this.pair(it, 'For Sale') + `<br>${DEAR.coat}`, pick: () => { if (!pay(COAT)) return; (S.prizes ||= {}).coat = 1; this.coat = null; this.gotItem(named('coat')); sound('win', .6, {}, 'charge', .5, { rate: 1.5 }); save(); } }]; },
  fundRow() { const n = S.fund | 0, f = DEAR.fund[n]; if (!f) return []; const c = COST[n]; return [{ name: f[0], icon: 'crown', tint: '#ffd98a', right: c + ' Gold', act: 'Pay For It', off: S.gold < c, detail: `<b>${f[0]}</b>${f[1]}<br><br>Step ${n + 1} of 3. It stands by the gate, to the west.`, pick: () => { if (!pay(c)) return; S.fund = n + 1; this.say(f[2], this.favWho('trader')); /* the last step gives something back */ if (n === 2) { S.hearts++; sum(); this.sync(); this.toast('The Town Is Proud Of You', '15 More Health, For Good'); } play('hitstone', .7); this.decor(); save(); } }]; },
  secondRow() { const it = S.gear.charm, done = it?.two; return { name: DEAR.second[0], icon: 'gem-pendant', right: !it ? 'Wear A Charm' : done ? 'Set Already' : SECOND + ' Gold', off: !it || !!done || S.gold < SECOND, pick: () => { const q = extra(it); if (!q || !pay(SECOND)) return; it.st[q[0]] = q[1]; it.two = q[0]; sum(); this.sync(); play('charge', .6, { rate: 1.7 }); save(); } }; },
  /* cut again: the stone that was set stays as it is */
  recut(it) { let n = make('charm', it.lv, it.g).st; if (it.two) { for (let i = 0; i < 20 && it.two in n; i++) n = make('charm', it.lv, it.g).st; n = { ...n, [it.two]: it.st[it.two] }; } it.st = n; },
  /* the blades the Scout set in the ground */
  blades(to) { const d = this.models?.dagger; if (!d) return; const N = 9, m = new THREE.InstancedMesh(d.geometry, d.material, BLADES.length * N), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1.6, 1.6, 1.6); let n = 0; for (const [x, z] of BLADES) for (let i = 0; i < N; i++) { const a = i * 2.4, r = Math.sqrt(i / N) * .95; m.setMatrixAt(n++, m4.compose(p.set(x + Math.sin(a) * r, .12, z + Math.cos(a) * r), q.setFromEuler(e.set(Math.sin(i * 5) * .35, a, Math.cos(i * 3) * .35)), s)); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); },
};
