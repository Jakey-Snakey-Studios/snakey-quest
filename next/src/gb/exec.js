/* Executions: short staged scenes made of several moves, with the foe reacting, the film camera and slow motion. Also the slow-motion camera on the last kill of a fight.
   A scene is a list of beats. a to b = seconds in Jakey's clip, d = how long the beat lasts, gap = metres between the two at its start and end ('now' = wherever he is), y = his feet off the ground at start and end, up = extra height in the middle,
   foe = [clip, second in it, speed], shot = a name in SHOTS, slow = [from, to, speed] and ev = [when, what], both counted 0 to 1 through the beat */
import * as THREE from 'three';
import { clamp, wrap, damp } from './config.js';
import { AW, AH, field, openLine, pathOpen, collide } from './arena.js';
import { apart, blocked, reaches } from './chase.js';
import { Cine } from './cine.js';
import { path } from './moves.js';
const S = 'Sword Sword And Shield ', V = () => new THREE.Vector3(), a1 = V(), p0 = V(), look = V(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), h0 = V(), h1 = V(), h2 = V(), h3 = V(), f0 = V(), f1 = V(), QI = new THREE.Quaternion(), ease = u => u * u * (3 - 2 * u), D = Math.PI / 180;
/* ang = degrees round from behind him (90 = square on from the side), d = distance, h = lens height, at = height it looks at, mix = 0 looks at him, 1 at the foe, spin = degrees a second */
const SHOTS = {
  side: { ang: 78, d: 2.5, h: .95, at: .95, mix: .5, fov: 44, spin: 10 },
  low: { ang: 106, d: 2.6, h: .4, at: 1.0, mix: .5, fov: 48, spin: -12 },
  behind: { ang: 32, d: 2.6, h: 1.25, at: .95, mix: .6, fov: 48, spin: 8 },
  close: { ang: 72, d: 1.85, h: .85, at: .85, mix: .5, fov: 42, spin: 9 },
  ground: { ang: 82, d: 2.2, h: .5, at: .38, mix: .5, fov: 46, spin: 14 },
  air: { ang: 98, d: 3.1, h: .6, at: 1.3, mix: .5, fov: 52, spin: -10 },
  over: { ang: 60, d: 2.7, h: 2.1, at: .5, mix: .7, fov: 46, spin: 12 },
  giant: { ang: 70, d: 4.6, h: .55, at: 1.5, mix: .6, fov: 50, spin: 12 },
  giantClose: { ang: 58, d: 3.9, h: 1.6, at: 1.15, mix: .35, fov: 44, spin: 10 },
  hero: { own: 1, ang: 118, d: 2.0, h: .5, at: .95, mix: 0, fov: 42, spin: 14 },
  /* the same for the giants: a big one falls where the lens would stand, so it looks from his side; and one as tall as a house is seen from behind Jakey, who would vanish behind it */
  heroBig: { ang: 62, d: 3.9, h: .6, at: 1, mix: .5, fov: 50, spin: 8 },
  colossus: { ang: 56, d: 4.3, h: .9, at: 1.5, mix: .35, fov: 52, spin: 8 },
  /* and its fall, from further back: that is the picture */
  topples: { ang: 44, d: 4.4, h: .7, at: 1.25, mix: .35, fov: 52, spin: 6 },
  /* a spider is all legs from the side: this lens looks over them, at the head he is on */
  spider: { ang: 58, d: 3.9, h: 2.1, at: 1.05, mix: .45, fov: 48, spin: 10 },
};
const TRUNK = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'], BODY = ['Spine2', 'Spine1', 'Spine'], NECK = ['Neck', 'Head'], LOW = ['LeftLeg', 'RightLeg'], CHEST = ['Spine2'], MA = 'Magic Standing ';
/* one blow: [when in the beat, what it is, { k: how far along the blade it lands (0 hilt, 1 tip) or which foot or hand, at: where on the foe, off: how far short of the bone, foe: what the foe does from that moment (clip, second, speed), hold: he stays on the blade, free: he comes off it, die: how he falls }]
   from: which way he comes at the foe (front if not said). A beat with y climbs: rise = up to where the blow lands, land = back to the ground */
/* the length of the blade past the hilt, and how far in front of his shoulder the hilt is at the end of a thrust */
const BLADE = .67, REACH = .36;
export const SCENES = {
  /* right, left, and down through him as he sinks */
  threeCuts: { who: 'small', beats: [
    { clip: S + 'Slash', a: .3, b: .77, d: .3, foe: ['stun', .4, 1], shot: 'behind', ev: [[.45, 'whoosh'], [.74, 'cut', { k: .72, at: BODY, foe: ['bigL', .1, 1.5] }]] },
    { clip: S + 'Slash (2)', a: .9, b: 1.46, d: .36, shot: 'side', ev: [[.4, 'whoosh'], [.75, 'cut', { k: .72, at: BODY, foe: ['dieK', 1.1, 1.4] }]] },
    { clip: S + 'Attack', a: .72, b: 1.3, d: .48, shot: 'low', slow: [.6, .94, .3], ev: [[.45, 'whoosh'], [.83, 'reap', { k: .72, at: ['Neck', 'Spine2', 'Head'], die: ['dieK', 2.6, 2.2] }]] },
    { clip: S + 'Attack', a: 1.3, b: 1.62, d: .42, shot: 'low', slow: [0, .5, .45] },
  ] },
  /* one clean cut. He is past before the foe knows it, and it goes to its knees behind him */
  oneCut: { who: 'small', beats: [
    { clip: S + 'Slash (3)', a: .42, b: .98, d: .42, foe: ['stun', .5, .7], shot: 'side', slow: [.7, 1, .22], ev: [[.45, 'whoosh'], [.82, 'cut', { k: .74, at: NECK, foe: ['dieK', .95, .95] }]] },
    { clip: S + 'Slash (3)', a: .98, b: 1.36, d: .5, shot: 'hero', slow: [0, .4, .5] },
    { clip: S + 'Slash (3)', a: 1.36, b: 1.5, d: .55, shot: 'low', ev: [[.75, 'reap', { die: ['dieK', 2.4, 1.9], quiet: true }]] },
  ] },
  /* a real thrust: drawn back, driven in, held, turned, and kicked off the blade */
  through: { who: 'small', beats: [
    { clip: S + 'Slash', a: .4, b: .68, d: .5, thrust: true, foe: ['stun', .4, 1], shot: 'side', slow: [.72, 1, .4], ev: [[.55, 'whoosh'], [.9, 'stab', { k: .62, at: ['Spine1', 'Spine'], foe: ['gut', .1, .8], hold: true }]] },
    { clip: S + 'Slash', a: .68, b: .7, d: .5, thrust: 'in', shot: 'close', slow: [0, 1, .5], ev: [[.5, 'twist', { foe: ['hitF', .1, .5] }]] },
    { clip: S + 'Kick', a: .2, b: 1, d: .5, shot: 'low', slow: [.36, .7, .28], ev: [[.45, 'kickoff', { k: 'RightFoot', at: TRUNK, off: .12, free: true, die: ['dieB', 1.25, 1.5] }]] },
    { clip: S + 'Kick', a: 1, b: 1.3, d: .7, shot: 'low', film: true },
  ] },
  /* a boot in the belly folds him up, and the sword comes down on the back of his neck */
  headsman: { who: 'small', beats: [
    { clip: S + 'Kick', a: .16, b: .84, d: .42, foe: ['stun', .4, 1], shot: 'behind', ev: [[.2, 'swish'], [.58, 'thump', { k: 'RightFoot', at: TRUNK, off: .12, foe: ['dieK', 1.2, 1.2] }]] },
    { clip: S + 'Attack', a: .45, b: 1.24, d: .72, shot: 'low', slow: [.66, .95, .3], ev: [[.62, 'whoosh'], [.92, 'reap', { k: .74, at: ['Neck', 'Spine2'], die: ['dieK', 2.6, 2.2] }]] },
    { clip: S + 'Attack', a: 1.24, b: 1.7, d: .55, shot: 'ground', slow: [0, .4, .4] },
  ] },
  /* the legs go, then the whole weight of him comes down on it */
  topple: { who: 'small', beats: [
    { clip: S + 'Attack (3)', a: .4, b: .96, d: .38, foe: ['stun', .4, 1], shot: 'behind', slow: [.62, .95, .45], ev: [[.4, 'whoosh'], [.71, 'sweep', { k: .8, at: LOW }]] },
    { clip: S + 'Slash (4)', a: .7, b: 1.47, d: .6, up: .22, drive: true, turn: 1.45, shot: 'over', slow: [.7, .98, .38], ev: [[.45, 'whoosh'], [.96, 'plunge', { k: .7, at: ['Spine2', 'Spine1'], hold: 'down' }]] },
    { clip: S + 'Slash (4)', a: 1.47, b: 1.72, d: .5, shot: 'ground', slow: [0, .5, .35] },
  ] },
  /* four in a second: across, back, across, and right round */
  flurry: { who: 'small', beats: [
    { clip: S + 'Slash (5)', a: .3, b: .74, d: .24, foe: ['stun', .4, 1], shot: 'behind', ev: [[.3, 'whoosh'], [.73, 'cut', { k: .74, at: BODY, foe: ['bigR', .1, 2] }]] },
    { clip: S + 'Slash (3)', a: .6, b: 1.0, d: .22, shot: 'side', ev: [[.2, 'whoosh'], [.7, 'cut', { k: .74, at: BODY, foe: ['bigL', .1, 2] }]] },
    { clip: S + 'Slash', a: .34, b: .77, d: .22, shot: 'side', ev: [[.3, 'whoosh'], [.72, 'cut', { k: .74, at: BODY, foe: ['reel', .1, 1.4] }]] },
    { clip: S + 'Attack (2)', a: .16, b: 1.0, d: .56, shot: 'low', slow: [.42, .66, .22], ev: [[.25, 'whoosh'], [.53, 'reap', { k: .8, at: ['Spine', 'Spine1', 'Hips'], die: 'launch' }]] },
  ] },
  /* cut, thrown up by the rising blade, and blown away while he hangs there */
  storm: { who: 'small', beats: [
    { clip: S + 'Slash (2)', a: .42, b: .9, d: .32, foe: ['stun', .4, 1], shot: 'behind', ev: [[.3, 'whoosh'], [.69, 'cut', { k: .74, at: BODY, foe: ['gut', .1, 1.3] }]] },
    { clip: S + 'Slash (2)', a: .9, b: 1.46, d: .36, shot: 'side', slow: [.66, 1, .3], ev: [[.3, 'whoosh'], [.75, 'lift', { k: .76, at: ['Spine1', 'Spine', 'Hips'] }]] },
    { clip: MA + '1H Magic Attack 01', a: .47, b: .78, d: .26, shot: 'air', slow: [0, 1, .3], ev: [[.72, 'blast']] },
    { clip: MA + '1H Magic Attack 01', a: .78, b: 1.0, d: .34, shot: 'air', slow: [0, .6, .5] },
  ] },
  /* his open hand on its chest, a breath, and everything he has goes through it */
  heartburst: { who: 'small', beats: [
    { clip: S + 'Slash (5)', a: .3, b: .8, d: .28, foe: ['stun', .4, 1], shot: 'behind', ev: [[.3, 'whoosh'], [.64, 'cut', { k: .74, at: BODY, foe: ['reel', .1, 1] }]] },
    { clip: S + 'Casting (2)', a: .42, b: .74, d: .26, shot: 'close', ev: [[.1, 'swish'], [.92, 'gather', { k: 'LeftHand', at: BODY, off: .16, foe: ['gut', .12, .3] }]] },
    { clip: S + 'Casting (2)', a: .74, b: .8, d: .5, shot: 'close', slow: [0, .82, .6], ev: [[.86, 'blast']] },
    { clip: S + 'Casting (2)', a: .8, b: .98, d: .34, shot: 'low', slow: [0, .5, .4] },
  ] },
  /* from behind: in through the back, and off over his boot */
  backstab: { who: 'small', from: 'back', beats: [
    { clip: S + 'Slash', a: .4, b: .68, d: .44, thrust: true, foe: ['stun', .4, 1], shot: 'side', slow: [.7, 1, .4], ev: [[.5, 'whoosh'], [.9, 'stab', { k: .6, at: ['Spine2', 'Spine1'], foe: ['hitB', .12, .6], hold: true }]] },
    { clip: S + 'Slash', a: .68, b: .7, d: .42, thrust: 'in', shot: 'close', slow: [0, 1, .5], ev: [[.45, 'twist']] },
    { clip: S + 'Kick', a: .2, b: 1, d: .48, shot: 'low', slow: [.36, .7, .3], ev: [[.45, 'kickoff', { k: 'RightFoot', at: TRUNK, off: .12, free: true, die: ['dieF', .85, 1.8] }]] },
    { clip: S + 'Kick', a: 1, b: 1.3, d: .7, shot: 'low', film: true },
  ] },
  /* from behind: the backs of the knees, then the neck */
  hamstring: { who: 'small', from: 'back', beats: [
    { clip: S + 'Attack (3)', a: .4, b: .98, d: .38, foe: ['stun', .4, 1], shot: 'ground', slow: [.6, .9, .45], ev: [[.4, 'whoosh'], [.69, 'cut', { k: .8, at: LOW, foe: ['dieK', 1.3, 1.5] }]] },
    { clip: S + 'Slash (3)', a: .5, b: 1.02, d: .4, shot: 'side', slow: [.6, .95, .26], ev: [[.4, 'whoosh'], [.73, 'reap', { k: .74, at: NECK, die: ['dieK', 2.6, 2.4] }]] },
    { clip: S + 'Slash (3)', a: 1.02, b: 1.4, d: .5, shot: 'low' },
  ] },
  /* from the side: a boot turns him, the blade does not wait */
  sidelong: { who: 'small', from: 'side', beats: [
    { clip: S + 'Kick', a: .2, b: .86, d: .36, foe: ['stun', .4, 1], shot: 'behind', ev: [[.15, 'swish'], [.545, 'thump', { k: 'RightFoot', at: TRUNK, off: .12, foe: ['big@', .1, 1.3] }]] },
    { clip: S + 'Slash', a: .3, b: .8, d: .36, shot: 'side', slow: [.6, .92, .26], ev: [[.4, 'whoosh'], [.7, 'reap', { k: .74, at: ['Neck', 'Spine2'], die: ['die@', 1.05, 1.6] }]] },
    { clip: S + 'Slash', a: .8, b: 1.3, d: .75, shot: 'low' },
  ] },
  /* already on its back: up, and down through it */
  plunge: { who: 'down', beats: [
    { clip: S + 'Slash (4)', a: .7, b: 1.47, d: .6, up: .25, drive: true, shot: 'over', slow: [.7, .98, .38], ev: [[.45, 'whoosh'], [.96, 'plunge', { k: .7, at: ['Spine2', 'Spine1'], hold: 'down' }]] },
    { clip: S + 'Slash (4)', a: 1.47, b: 1.76, d: .5, shot: 'ground', slow: [0, .5, .35] },
  ] },
  /* on its back: the point of the sword and the storm together */
  grounded: { who: 'down', beats: [
    { clip: S + 'Casting', a: 1.05, b: 1.79, d: .56, drive: true, shot: 'side', slow: [.7, .98, .35], ev: [[.5, 'whoosh'], [.965, 'plunge', { k: .72, at: ['Spine2', 'Spine1', 'Spine'], hold: 'down', storm: true }]] },
    { clip: S + 'Casting', a: 1.79, b: 2.2, d: .6, shot: 'ground', slow: [0, .4, .35] },
  ] },
  /* a brute on its knees: a boot, a leap, and the sword goes in at the neck. He springs off as it falls */
  giant: { who: 'big', beats: [
    { clip: S + 'Kick', a: .16, b: .84, d: .4, foe: null, shot: 'giant', ev: [[.2, 'swish'], [.588, 'thump', { k: 'RightFoot', at: ['Spine', 'Spine1', 'Spine2'], off: .25 }]] },
    { clip: S + 'Slash (4)', a: .6, b: 1.44, d: .74, rise: true, up: .35, shot: 'giant', slow: [.78, .97, .4], ev: [[.45, 'whoosh'], [.95, 'stab', { k: .78, at: ['Neck'], off: .06 }]] },
    { clip: S + 'Slash (4)', a: 1.44, b: 1.48, d: .5, shot: 'giantClose', slow: [0, 1, .5], ev: [[.45, 'twist']] },
    { clip: S + 'Jump (2)', a: .3, b: .9, d: .5, back: 2, land: true, up: .16, shot: 'giant', slow: [.1, .42, .55], ev: [[.02, 'fell'], [.95, 'land']] },
    { clip: S + 'Power Up', a: .5, b: 1.3, d: .7, shot: 'hero' },
  ] },
  /* a brute: two cuts bring its head down to where he can reach it */
  feller: { who: 'big', not: /queen|spider|golem/, beats: [
    { clip: S + 'Slash (5)', a: .3, b: .78, d: .32, foe: null, shot: 'giant', ev: [[.3, 'whoosh'], [.667, 'cut', { k: .8, at: ['Spine', 'Spine1', 'Spine2'], off: .1 }]] },
    { clip: S + 'Slash (3)', a: .62, b: 1.04, d: .3, shot: 'giant', ev: [[.2, 'whoosh'], [.62, 'cut', { k: .8, at: ['Spine', 'Spine1', 'Spine2'], off: .1 }]] },
    { clip: S + 'Attack (2)', a: .16, b: .92, d: .5, rise: true, up: .3, shot: 'giant', slow: [.52, .7, .42], ev: [[.3, 'whoosh'], [.6, 'fell', { k: .8, at: ['Neck'] }]] },
    { clip: S + 'Attack (2)', a: .92, b: 1.25, d: .5, back: 1.8, land: true, up: .06, shot: 'giant', slow: [0, .15, .6], ev: [[.9, 'land']] },
    { clip: S + 'Power Up', a: .5, b: 1.3, d: .7, shot: 'hero' },
  ] },
  /* Varkas on his knees: Jakey calls her, she comes up behind him, and she ends it. He stays where he stands. The bite lands 1.2 s into the second beat (main.js, 'avenge') */
  snake: { who: 'big', beats: [
    { clip: S + 'Power Up', a: .3, b: .9, d: 1, gap: ['now', 'now'], foe: null, shot: 'hero', ev: [[.1, 'summon']] },
    { clip: S + 'Power Up', a: .9, b: 1, d: 1.5, gap: ['now', 'now'], foe: null, shot: 'giant', slow: [.68, .95, .4], ev: [[0, 'avenge'], [.8, 'feast']] },
    { clip: S + 'Power Up', a: 1, b: 1.04, d: .9, gap: ['now', 'now'], foe: null, shot: 'giant', slow: [0, .5, .45] },
    { clip: S + 'Power Up', a: 1.04, b: 1.3, d: .9, gap: ['now', 'now'], foe: null, shot: 'hero' },
  ] },
  /* the king: up onto his shoulders, in, out, and in again before he falls */
  king: { who: 'king', beats: [
    { clip: S + 'Slash (3)', a: .5, b: 1.0, d: .36, foe: null, shot: 'giant', ev: [[.3, 'whoosh'], [.68, 'cut', { k: .8, at: ['Spine', 'Spine1', 'Spine2', 'Hips', 'LeftLeg', 'RightLeg'], off: .1 }]] },
    { clip: S + 'Slash (4)', a: .6, b: 1.44, d: .82, rise: true, up: .4, shot: 'giant', slow: [.78, .95, .36], ev: [[.3, 'whoosh'], [.95, 'stab', { k: .78, at: ['Neck'], off: .06 }]] },
    { clip: S + 'Slash (4)', a: 1.44, b: 1.48, d: .5, shot: 'giantClose', slow: [0, 1, .5], ev: [[.4, 'twist']] },
    { clip: S + 'Slash (4)', a: 1.44, b: 1.16, d: .36, shot: 'giantClose', ev: [[.2, 'whoosh']] },
    { clip: S + 'Slash (4)', a: 1.16, b: 1.46, d: .3, rise: true, shot: 'giant', slow: [.3, 1, .28], ev: [[.92, 'stab', { k: .78, at: ['Neck'], off: .04 }]] },
    { clip: S + 'Jump (2)', a: .3, b: .9, d: .55, back: 2.1, land: true, up: .2, shot: 'giant', slow: [.1, .45, .5], ev: [[.02, 'fell'], [.95, 'land']] },
    { clip: S + 'Power Up', a: .5, b: 1.3, d: .9, shot: 'hero' },
  ] },
};
export class Director {
  /* on(what, foe, sceneDirection) does the damage, sound and sparks; it lives in main.js */
  constructor(P, H, CH, cam, on) { Object.assign(this, { P, H, CH, cam, on }); this.w = 0; this.scale = 1; /* the staged scenes and the lessons, put here by main.js. Tests without them play on */ this.scenes = this.lessons = null; this.last = ''; this.rest = 0; this.fix = V(); this.c = { p: V(), l: V(), fov: 50 }; /* entrances, first looks and conversations */ this.cine = new Cine(this); this.reset(); }
  /* films are rationed: soon after one, a small foe gets the short version, played at speed on the player's own camera */
  get brief() { return this.rest > 0; }
  reset() { this.cine.reset(); if (this.e) this.e.held = false; this.rest = 0; this.quick = false; this.sc = null; this.e = null; this.P.scene = null; this.P.pos.y = 0; this.stick = this.near = null; this.fix.set(0, 0, 0); this.kill = null; this.punchT = 0; this.w = 0; this.scale = 1; this.shot = null; this.out = null; }
  /* a short slow beat for a big hit in normal play */
  punch(secs, scale) { if (this.sc || this.kill) return; this.punchT = Math.max(this.punchT, secs); this.punchS = scale; }
  /* where he comes at it from: ahead, from behind, or from the side, as the foe sees it */
  side_(e) { const P = this.P.pos, a = Math.abs(wrap(Math.atan2(P.x - e.pos.x, P.z - e.pos.z) - e.yaw)); return a > 2.2 ? 'back' : a > 1.15 ? 'side' : 'front'; }
  /* a scene this foe can be in, from where he stands. Never one of the last few, as long as there is another */
  choose(e) {
    const who = e.boss ? 'king' : e.K.big ? 'big' : e.state === 'down' || e.K.low ? 'down' : 'small', from = this.side_(e), fit = Object.entries(SCENES).filter(([n, s]) => s.who === who && (!s.kinds || s.kinds.test(e.kind)) && (!s.not || !s.not.test(e.kind))), way = fit.filter(([, s]) => s.from === from), old = this.lately ||= []; let l = way.length ? way : fit.filter(([, s]) => !s.from || s.from === 'front'); if (!l.length) l = fit; for (let k = Math.min(old.length, 4); k > 0; k--) { const q = l.filter(([n]) => !old.slice(-k).includes(n)); if (q.length) { l = q; break; } }
    const n = l[Math.random() * l.length | 0][0]; old.push(n); if (old.length > 6) old.shift(); return n;
  }
  start(e, name) {
    const P = this.P; /* ice cracks off as it opens, or he would be cutting a statue */ if (e.ice > 0) { this.H.thaw(e); this.H.onIce?.(e, false); } /* and nobody else goes on with a blow meanwhile */ for (const q of this.H.list) if (q !== e && /^(tell|lunge)$/.test(q.state) && Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) < 6) { q.state = 'chase'; q.t = 0; q.A = null; q.str = 0; q.done = true; q.ring.material.opacity = 0; if (q.a[q.loco]) this.H.go(q, q.loco, .2); } this.z = e.K.big ? Math.max(e.K.flat ? .8 : 1, e.K.tall / 2.9) : 1; /* bigger than a troll: the whole scene grows with it */ name ||= this.choose(e);
    this.last = this.name = name; this.quick = this.brief && !e.K.big; this.sc = SCENES[name]; this.e = e; this.i = -1; this.t = 0; this.did = false; this.tap = 0; this.stick = null; this.near = null; this.fix.set(0, 0, 0); const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z; this.yaw = Math.hypot(dx, dz) > .05 ? Math.atan2(dx, dz) : P.aim; this.side = 0; this.ax = e.pos.x; this.az = e.pos.z; this.yaw0 = this.yaw; this.yaw1 = name === 'snake' ? this.yaw /* he does not walk in that one */ : this.room(1.7 * this.z); this.spot = null; this.pw = 0; if (e.state === 'down' && !e.K.low) { /* it lies along its own yaw: he comes at it from the nearer side, never from between its legs */ const a = wrap(e.yaw + Math.PI / 2), q = Math.abs(wrap(a - this.yaw)) < Math.PI / 2 ? 1 : -1; for (const w of [q, -q]) { const y = wrap(e.yaw + w * 1.45); if (pathOpen(this.ax, this.az, this.ax - Math.sin(y) * .9, this.az - Math.cos(y) * .9, .3)) { this.yaw1 = y; break; } } }
    e.held = true; e.o.position.x = e.o.position.z = 0; this.fy0 = e.yaw; this.fy1 = e.yaw; if (e.state !== 'down') { e.state = 'exec'; if (!e.K.big) this.fy1 = wrap(this.yaw1 + (this.sc.from === 'back' ? 0 : this.sc.from === 'side' ? Math.PI / 2 * (wrap(e.yaw - this.yaw1) > 0 ? 1 : -1) : Math.PI)); } e.ring.material.opacity = 0; e.kx = e.kz = e.vx = e.vz = 0; e.flinch = 0; P.aim = P.lockA = this.yaw; this.hold_(); this.next(); return name;
  }
  /* the line the scene is played along: straight on if there is floor for all of it, else the smallest turn that has */
  room(far) { for (const w of [0, .3, -.3, .6, -.6, .9, -.9, 1.3, -1.3, 1.8, -1.8]) { const a = this.yaw + w, s = Math.sin(a), c = Math.cos(a); if (pathOpen(this.ax - s * .55, this.az - c * .55, this.ax - s * far, this.az - c * far, .3)) return a; } return this.yaw; }
  next() {
    const P = this.P; /* a beat that only shows the end of it is not part of the short version */ do this.i++; while (this.quick && this.sc.beats[this.i]?.film); const b = this.sc.beats[this.i]; if (!b) return this.finish(); this.b = b; this.t = 0; this.n = 0; this.turning = !!b.turn; if (b.turn) { /* round to the side of the body: from its feet he would stand in its legs */ this.yaw0 = this.yaw; const x = this.e.pos.x, z = this.e.pos.z, a = this.yaw1; for (const q of [1, -1, 0]) { this.yaw1 = wrap(a + q * b.turn); if (pathOpen(x, z, x - Math.sin(this.yaw1) * .9, z - Math.cos(this.yaw1) * .9, .3)) break; } } P.scene = { clip: b.clip, a: b.a, b: b.b, hit: 9, rate: 0, whole: true, kind: 'scene' }; P.swT = b.a; if (!b.foe || !b.foe[3]) this.hold_();
    if (b.foe && this.e.state !== 'dead') this.react(b.foe); this.solve(b); if (!this.quick) { const K = this.e.K, /* calling her from close by, the two of them share the picture. From further off it is his alone */ n = K.big && b.shot === 'hero' && (this.name !== 'snake' || Math.hypot(this.e.pos.x - P.pos.x, this.e.pos.z - P.pos.z) < 3.8 * this.z) ? K.tall > 3.95 ? 'topples' : 'heroBig' : /^giant/.test(b.shot) ? K.tall > 3.95 ? 'colossus' : K.flat ? 'spider' : b.shot : b.shot; this.cut(SHOTS[n], n); }
  }
  /* the foe begins a clip: [name, second in it, speed]. From here on it is known where he will be */
  /* a name that ends in @: the side of him that Jakey is on */
  named(l) { return Array.isArray(l) && l[0].endsWith('@') ? [l[0].slice(0, -1) + (wrap(this.fy1 - this.yaw1) > 0 ? 'L' : 'R'), l[1], l[2]] : l; }
  react(f) { f = this.named(f); const e = this.e; if (!e.a[f[0]]) return; this.H.go(e, f[0], .07, f[2]); e.a[f[0]].time = f[1]; this.hold_(); }
  hold_() { const e = this.e, n = e.now || 'idle', a = e.a[n]; this.fa = { n, x: e.pos.x, z: e.pos.z, t: a ? a.time : 0, r: a ? a.getEffectiveTimeScale() : 0, at: 0, end: a ? a.getClip().duration - .001 : 0, big: e.K.big && !e.K.daze }; this.ft = 0; }
  /* how far short of the bone a blow lands. The golem's bones lie deep in the stone: a blow on the bone itself would have him standing inside it */
  off_(o) { return (o.off || 0) + (this.e.K.skin || 0) * (this.e.g.scale?.x || 1); }
  /* how big this body is beside the one the bones were measured on */
  size(e) { const p = this.H.probe?.[e.kind]; return (e.g.scale?.x || 1) * (p ? e.o.scale.x / p.g.children[0].scale.x : 1); }
  /* the foe's own second in his clip, and where he stands, this long from now */
  foeT(s) { const f = this.fa; let t = Math.min(f.end, f.t + f.r * (this.ft + s)); if (f.big && f.n === 'death') t = Math.min(t, .93); return t; }
  foeAt(s, out) { const f = this.fa, e = this.e, k = e.K.file + ':' + f.n, m = e.o.scale.x * (e.g.scale?.x || 1); out.set(f.x, 0, f.z); if (f.n === 'down' || (e.K.big && f.n === 'death') || e.air) return out.set(e.air ? e.pos.x : f.x, 0, e.air ? e.pos.z : f.z); path(k, this.foeT(s), f0); path(k, f.t, f1); const x = (f0.x - f1.x) * m, z = (f0.z - f1.z) * m, y = this.fy1; out.x += x * Math.cos(y) + z * Math.sin(y); out.z += z * Math.cos(y) - x * Math.sin(y); return out; }
  /* a bone of the foe in the world, this long from now */
  boneAt(s, names, y, out) {
    const e = this.e, B = this.H.poseAt(e, this.fa.n, this.foeT(s)), k = this.size(e), w = this.foeAt(s, h2), c = Math.cos(this.fy1), n = Math.sin(this.fy1); let best = 1e9; for (const q of names) { const p = B[q]; if (!p) continue; const d = Math.abs(p.y * k + (e.y || 0) - y); if (d < best) { best = d; this.hitBone = q; out.set(w.x + (p.x * c + p.z * n) * k, p.y * k + (e.y || 0), w.z + (p.z * c - p.x * n) * k); } } return out;
  }
  /* the point of him that does the harm, from the spot he stands on: along the blade (0 hilt, 1 tip), or a foot, or his left hand */
  tool(q, c, out) { if (this.b.drive) return out.set(-.04, .2, .46); if (this.b.thrust && typeof c[2].k !== 'string') { const s = this.P.poseAt(q, this.b.a + (this.b.b - this.b.a) * c[0]).RightArm; return out.set(s.x * .55, s.y - .16, s.z + REACH + (c[2].k ?? .7) * BLADE); } const p = this.P.poseAt(q, this.b.a + (this.b.b - this.b.a) * c[0]); return typeof c[2].k === 'string' ? out.copy(p[c[2].k]) : out.copy(p.hilt).lerp(p.tip, c[2].k ?? .7); }
  /* where he has to stand for this beat's blow to land. The rest of the beat is walked back from there, in the clip's own steps */
  solve(b) {
    const P = this.P, c = b.ev?.find(v => v[2]?.k !== undefined && v[2].at); this.con = c || null; this.s0 = this.s0 || h3.clone(); this.s0.copy(P.pos).sub(this.fix); this.lead = 1; this.cu = c ? c[0] : 0; this.R = this.R || h3.clone(); path(b.clip, b.a + (b.b - b.a) * this.cu, this.ref ||= h3.clone()); this.y1 = b.land ? 0 : P.pos.y;
    if (!c) { this.R.copy(this.s0); if (b.back) { /* he springs off it, clear of where it falls, as far as there is floor */ const s = Math.sin(this.yaw1), k = Math.cos(this.yaw1); let l = b.back * this.z; while (l > .3 && !pathOpen(this.s0.x, this.s0.z, this.s0.x - s * l, this.s0.z - k * l, .3)) l -= .3; if (l > .3) { this.R.x -= s * l; this.R.z -= k * l; } } return; } const w = this.tool(b.clip, c, a1), y = this.yaw1, s = Math.sin(y), k = Math.cos(y), o = this.off_(c[2]); this.boneAt(c[0] * b.d / (this.quick ? 1.45 : 1), c[2].at, b.rise ? 99 : w.y + P.pos.y, look); this.R.set(look.x - (w.x * k + w.z * s) - s * o, 0, look.z - (w.z * k - w.x * s) - k * o); (this.spot ||= h3.clone()).set(look.x - s * o, look.y, look.z - k * o); if (b.rise) this.y1 = Math.max(0, look.y - w.y); this.dy = look.y - w.y - this.y1; { /* too far to cover in the wind-up: the wind-up takes longer, so he is never whipped across the floor */ path(b.clip, b.a, h0); const x = h0.x - this.ref.x, z = h0.z - this.ref.z, far = Math.hypot(this.R.x + x * k + z * s - this.s0.x, this.R.z + z * k - x * s - this.s0.z); this.lead = clamp(far / (4.6 * this.cu * b.d), 1, 2.2); }
    /* a wall or a prop where he would have to be: he stays on this side of it, and the foe is drawn onto the blade instead (settle) */
  }
  finish() { const P = this.P, e = this.e; if (e && e.state !== 'dead') this.on('kickoff', e, this.yaw); if (e) e.held = false; P.scene = null; P.sw = null; P.sw0 = null; P.pos.y = 0; collide(P.pos, .3); P.safe = Math.max(P.safe, 1); this.calm = 1.1; if (!this.quick) this.rest = 14; P.stance = 1; this.sc = null; this.e = null; this.shot = null; this.scale = 1; this.stick = null; /* struck again just before the end of it: that blow follows at once */ /* one from before the scene does not count */ P.late = 0; if (this.tap > 0 && !P.dead) { P.late = .3; P.nextH = false; } this.tap = 0; }
  /* game time: moves the two of them. Returns true while a scene is on */
  update(dt) {
    this.calm = Math.max(0, (this.calm || 0) - dt); if (!this.sc) { this.rest = Math.max(0, this.rest - dt); return false; } const b = this.b, P = this.P, e = this.e, go = this.quick ? 1.45 : b?.shot === 'hero' && e?.K?.skin && e.state === 'dead' ? .5 : 1; /* the stone one takes its time to come down, and the camera waits for it */ { const c = this.con && !(this.t >= this.cu * b.d - 1e-6) ? this.cu * b.d : 0, was = this.t; this.t += dt * go / (c ? this.lead : 1); this.ft += dt; if (c && this.t > c) { /* the frame of the blow is the very moment of the blow */ this.ft -= (this.t - c) / go; this.t = c; } } const u = Math.min(1, this.t / b.d), ct = b.a + (b.b - b.a) * u;
    if (this.i === 0 || this.turning) { const k = ease(Math.min(1, u / Math.max(.35, this.cu * .8))); this.yaw = this.yaw0 + wrap(this.yaw1 - this.yaw0) * k; if (this.i === 0 && e.state === 'exec') e.yaw = this.fy0 + wrap(this.fy1 - this.fy0) * k; }
    /* his own steps, laid so that he stands in the right place when the blow lands. What he is short of is made up in the wind-up */
    if (this.name !== 'snake') {
      const s = Math.sin(this.yaw1), c = Math.cos(this.yaw1), m = this.stepK ?? 1, W = (t, out) => { path(b.clip, t, out); const x = (out.x - this.ref.x) * m, z = (out.z - this.ref.z) * m; return out.set(this.R.x + x * c + z * s, 0, this.R.z + z * c - x * s); }; W(b.a, h0); const ex = this.s0.x - h0.x, ez = this.s0.z - h0.z, k = this.con ? 1 - ease(clamp(u / Math.max(.05, this.cu * .92), 0, 1)) : b.back ? 1 - ease(clamp(u / .92, 0, 1)) : 1; W(ct, h1); P.pos.x = h1.x + ex * k + this.fix.x; P.pos.z = h1.z + ez * k + this.fix.z; if (!P.pos.y) collide(P.pos, .3);
      const v = this.con && !b.land ? clamp(u / Math.max(.05, this.cu), 0, 1) : u; P.pos.y = this.s0.y + (this.y1 - this.s0.y) * (b.land ? v * v : ease(v)) + (b.up || 0) * this.z * 4 * v * (1 - v); if (P.pos.y < .001) P.pos.y = 0;
    }
    if (e.state === 'exec' && !e.air) { this.foeAt(0, h1); if (!this.stick) { e.pos.x = h1.x; e.pos.z = h1.z; } }
    P.swT = ct; P.aim = this.yaw; P.safe = Math.max(P.safe, .3);
    /* room for the two of them: whoever stands in it is eased out, at the same speed however slow the film runs */ for (const q of this.H.list) { if (q === e || q.air || /^(dead|down|post|rise)$/.test(q.state)) continue; for (const c of [P.pos, e.pos]) { const x = q.pos.x - c.x, z = q.pos.z - c.z, l = Math.hypot(x, z) || .01, m = Math.min(1.9 + (q.K.wide || .3) - l, 2.4 * dt / Math.max(.2, this.scale)); if (m > 0) { q.pos.x += x / l * m; q.pos.z += z / l * m; collide(q.pos, q.K.r); } } }
    for (; b.ev && this.n < b.ev.length && u >= b.ev[this.n][0] - 1e-6; this.n++) { const v = b.ev[this.n], o = v[2] || {}; if (o.k !== undefined) this.near = { o, t: 0 }; if (o.free) { this.stick = null; this.hold_(); } this.on(v[1], e, this.yaw, o.die ? { ...o, die: this.named(o.die) } : o); if (!this.sc) return false; if (o.foe && e.state !== 'dead') this.react(o.foe); if (o.hold) this.stick = { o, b: this.hitBone }; }
    const s = b.slow; this.want = s && u >= s[0] && u < s[1] ? (this.quick ? Math.max(.75, s[2]) : s[2]) : 1; if (u >= 1) this.next(); return !!this.sc;
  }
  /* after both bodies have taken their pose: what is left between blade and body is closed here. The arm lifts or drops the blade, his feet take the rest, and a foe on the blade goes with it */
  settle(dt) {
    if (this.sc) this.lunge(); if (!this.sc || !this.con && !this.stick) { this.fix.multiplyScalar(Math.exp(-9 * dt)); return; } const P = this.P, e = this.e, b = this.b, c = this.con, u = Math.min(1, this.t / b.d), o = this.stick ? this.stick.o : c[2], gap = c ? (c[0] - u) * b.d : 0, w = this.stick ? 1 : Math.abs(gap) < .09 ? 1 - Math.abs(gap) / .09 : 0; if (w <= 0) return; const name = this.stick?.b || this.hitBone; if (!name || !e.B?.[name]) return;
    const hit = c && Math.abs(gap) < 1e-6; if (!hit && !this.stick) { this.fix.multiplyScalar(Math.exp(-9 * dt)); } e.g.rotation.y = e.yaw; e.g.updateMatrixWorld(true); e.B[name].getWorldPosition(look); const own = typeof o.k === 'string'; if (own) P.bone[o.k === 'LeftFoot' ? 'LeftToeBase' : o.k === 'RightFoot' ? 'RightToeBase' : 'LeftHandMiddle1'].getWorldPosition(a1); else a1.copy(P.hilt).lerp(P.tip, o.k ?? .7);
    const s = Math.sin(this.yaw), k = Math.cos(this.yaw), off = this.off_(o); look.x -= s * off; look.z -= k * off;
    if (!own && o.arm !== 0 && !this.lw) { /* up or down: the whole arm turns at the shoulder, never more than it could */ const y = clamp(hit ? look.y - a1.y : this.dy || 0, -.45, .45) * w; if (Math.abs(y) > .004) { P.bone.RightArm.getWorldPosition(h0); h1.copy(a1).sub(h0); h2.copy(h1); h2.y += y; if (h2.lengthSq() > .01) { q0.setFromUnitVectors(h1.normalize(), h2.normalize()); const g = 2 * Math.acos(Math.min(1, Math.abs(q0.w))); if (g > .75) q0.slerp(QI, 1 - .75 / g); P.worldTurn(P.bone.RightArm, q0); P.sword.updateWorldMatrix(true, false); P.sword.localToWorld(P.tip.set(.226, -.379, .522)); P.sword.localToWorld(P.hilt.set(0, -.02, 0)); a1.copy(P.hilt).lerp(P.tip, o.k ?? .7); } } }
    const x = look.x - a1.x, z = look.z - a1.z; if (this.stick && !e.K.big) { /* on the blade: he goes where it goes */ const l = Math.hypot(x, z), m = Math.min(1, .5 / (l || 1)) * (1 - Math.exp(-24 * dt)); e.pos.x -= x * m; e.pos.z -= z * m; } else if (hit) { /* he gives a few centimetres, and a foe light enough to be knocked about gives the rest */ const l = Math.hypot(x, z), m = e.K.big ? 1 : Math.min(1, .05 / (l || 1)); this.fix.x = clamp(this.fix.x + x * m, -.6, .6); this.fix.z = clamp(this.fix.z + z * m, -.6, .6); P.pos.x += x * m; P.pos.z += z * m; const f = 1 - m; e.pos.x -= x * f; e.pos.z -= z * f; this.fa.x -= x * f; this.fa.z -= z * f; }
  }
  /* the thrust: no clip he owns has one, so the arm is led. Drawn back beside the ribs, driven in at the bone, held there while the foe hangs on it, and let go when the foot takes the foe off */
  lunge() {
    const b = this.b, P = this.P, e = this.e, u = Math.min(1, this.t / b.d), c = this.con; this.perch(u); this.apart(); if (b.drive || this.stick?.o.hold === 'down') { this.drive(u); return; } let w = 0, far = 1; if (b.thrust === true && c) { w = ease(clamp(u / .3, 0, 1)); const v = clamp((u - c[0] * .62) / (c[0] * .38), 0, 1); far = u < c[0] * .62 ? -ease(clamp(u / (c[0] * .5), 0, 1)) : -1 + 2 * v * v; } else if (this.stick) w = 1; this.lw = w > .02 ? w : (this.lw || 0) > .02 ? this.lw * .8 : 0; if (this.lw < .02) { this.lw = 0; this.roll = 0; return; }
    const o = this.stick ? this.stick.o : c?.[2], n = this.stick?.b || this.hitBone, s = Math.sin(this.yaw), k = Math.cos(this.yaw); P.root.updateMatrixWorld(true); P.bone.RightArm.getWorldPosition(h0); if (w && n && e.B?.[n] && typeof o?.k !== 'string') { e.g.rotation.y = e.yaw; e.g.updateMatrixWorld(true); e.B[n].getWorldPosition(this.lp ||= h0.clone()); this.lk = o.k ?? .7; } if (!this.lp) return; look.copy(this.lp);
    /* drawn back: the hilt by his right side. Driven in: the hilt as far short of the bone as the blade is in it */ h1.set(h0.x + s * -.12 - k * .06, h0.y - .34, h0.z + k * -.12 + s * .06); h2.copy(look).sub(h1); h2.y = clamp(h2.y, -.9, .3); a1.copy(h2).normalize(); h2.copy(look).addScaledVector(a1, -this.lk * BLADE); const q = (far + 1) / 2; h1.lerp(h2, q); if (b.thrust === 'in' && this.stick) this.roll = damp(this.roll || 0, u > .45 ? 1.1 : 0, 14, 1 / 60); P.thrust(h1, a1.copy(look).sub(h1).normalize(), this.lw, this.roll || 0);
  }
  /* down into a body on the ground: the point is led to the bone from above, and the sword stands in it until he pulls it out */
  drive(u) {
    const c = this.con, P = this.P, e = this.e, o = this.stick ? this.stick.o : c?.[2], n = this.stick?.b || this.hitBone; if (!o || !n) return; let w = 1, up = 0; if (this.stick) { if (!this.con) { const q = ease(clamp((u - .6) / .4, 0, 1)); up = q * .3; w = 1 - q; } } else { const v = clamp((u / c[0] - .45) / .55, 0, 1); w = ease(clamp(v * 2.2, 0, 1)); up = .5 * (1 - v * v); } this.lw = w; if (w < .02) { this.lw = 0; return; }
    if (e.B?.[n]) { e.g.rotation.y = e.yaw; e.g.updateMatrixWorld(true); e.B[n].getWorldPosition(this.lp ||= h0.clone()); } else (this.lp ||= h0.clone()).copy(this.spot); const s = Math.sin(this.yaw1), k = Math.cos(this.yaw1); a1.set(s * .3, -1, k * .3).normalize(); h1.copy(this.lp).addScaledVector(a1, -(o.k ?? .7) * BLADE - up); P.thrust(h1, a1, w, 0);
  }
  /* up on a big one: his boots are on its body, not in the air */
  perch(u) {
    const e = this.e, b = this.b, P = this.P; if (!e?.K.big || e.K.flat || this.name === 'snake') return; const on = P.pos.y > .3 && !b.land, want = !on ? 0 : b.rise ? ease(clamp((u - this.cu * .7) / (this.cu * .3), 0, 1)) : 1; this.pw += (want - this.pw) * .3; if (this.pw < .03) return;
    const s = Math.sin(this.yaw1), k = Math.cos(this.yaw1); P.root.updateMatrixWorld(true); P.bone.Hips.getWorldPosition(h0); const far = (e.pos.x - h0.x) * s + (e.pos.z - h0.z) * k - (e.K.skin || e.K.wide * .45); if (far > 1.1 || far < -.2) return; for (const q of [1, -1]) { h1.set(h0.x + s * clamp(far, .1, .7) + k * .17 * q, h0.y - (q > 0 ? .5 : .3), h0.z + k * clamp(far, .1, .7) - s * .17 * q); P.leg(q > 0 ? 'Left' : 'Right', h1, this.pw); }
  }
  /* its hands do not go through his face: the arm is turned aside at the shoulder */
  apart() {
    const e = this.e, P = this.P; if (!e?.B?.LeftHand || e.K.big) return; P.bone.Head.getWorldPosition(h0); h0.y += .08; for (const q of ['Left', 'Right']) { const H = e.B[q + 'Hand'], A = e.B[q + 'Arm'], F = e.B[q + 'ForeArm']; if (!H || !A) continue; H.getWorldPosition(h1); if (F) { /* anywhere from the elbow to the tips of the claws */ F.getWorldPosition(look); h2.copy(h1).sub(look); const l = h2.lengthSq() || 1, u = clamp(((h0.x - look.x) * h2.x + (h0.y - look.y) * h2.y + (h0.z - look.z) * h2.z) / l, 0, 1.9); h1.copy(look).addScaledVector(h2, u); } h2.copy(h1).sub(h0); const d = h2.length(); if (d > .34 || d < 1e-3) continue; h2.y = Math.min(h2.y, 0); h2.multiplyScalar((.34 - d) / (h2.length() || 1)); A.getWorldPosition(a1); q0.setFromUnitVectors(look.copy(h1).sub(a1).normalize(), h1.add(h2).sub(a1).normalize()); P.worldTurn(A, q0); }
  }
  /* pick the side and the angle with a clear view of both of them, nothing solid in the way and the fewest foes in front. The side is kept for the whole scene */
  cut(s, name) {
    if (!s || !this.CH) return; const same = this.shot === s; this.shot = s; if (same) return; this.st = 0; this.skip = null; let best = 1e9, side = this.side || 1, off = 0;
    for (const q of this.side ? [this.side] : [1, -1]) for (const o of [0, -22, 22, -45, 45, 68]) {
      this.off = o; let c = Math.abs(o) * .012, k = 1; for (; k > .5; k -= .1) { this.place(s, q, k); if (this.clear()) break; } c += (1 - k) * 5; if (k <= .5) c += 6; const mx = this.mx, mz = this.mz; /* the arm with the shield is his left: from that side the shield hides them both */ if (this.e?.K.shield && this.e.state !== 'dead' && (p0.x - this.e.pos.x) * Math.cos(this.fy1) - (p0.z - this.e.pos.z) * Math.sin(this.fy1) > 0) c += 4;
      for (const e of this.H.list) { if (e === this.e || e.state === 'dead') continue; const x = p0.x - mx, z = p0.z - mz, l = Math.hypot(x, z) || 1, rx = e.pos.x - mx, rz = e.pos.z - mz, al = (rx * x + rz * z) / l; if (al > .2 && al < l + .6 && Math.abs(rx * z - rz * x) / l < .7) c += .5; } if (c < best - 1e-6) { best = c; side = q; off = o; } }
    this.side = side; this.off = off;
  }
  /* can the lens at p0 see them both? Anything taller than knee height counts */
  clear() { const P = this.P.pos, y = Math.min(.7, p0.y); return !blocked(p0) && !this.outside(p0) && openLine(P.x, P.z, p0.x, p0.z, y) && openLine(this.ax, this.az, p0.x, p0.z, y) && !this.crossed(P.x, P.z) && !this.crossed(this.ax, this.az); }
  /* a big one who has no part in it stands between the lens and this spot, arms and all */
  crossed(x, z) { for (const e of this.H.list) { if (e === this.e || !e.K.big || /dead|down|post/.test(e.state)) continue; const ax = x - p0.x, az = z - p0.z, bx = e.pos.x - p0.x, bz = e.pos.z - p0.z, u = clamp((ax * bx + az * bz) / (ax * ax + az * az || 1), 0, 1); if (Math.hypot(bx - ax * u, bz - az * u) < Math.min(e.K.wide * 1.3 + .3, Math.hypot(e.pos.x - x, e.pos.z - z) * .85 /* he stands right beside them: only a lens on his own side is no good */) || reaches(e, p0, x, z)) return true; } return false; }
  outside(p) { return field ? field.sd(p.x, p.z) > 2 : Math.abs(p.x) > AW / 2 - .3 || Math.abs(p.z) > AH / 2 - .3; }
  /* the foe stands between the lens and him: his body would be all there is to see */
  hidden() { const e = this.e, P = this.P.pos; if (!e || (e.state === 'dead' && !e.air && !e.K.big) || e.state === 'down') return false; if (this.armed()) return true; const cx = P.x - p0.x, cz = P.z - p0.z, l = Math.hypot(cx, cz) || 1, ex = e.pos.x - p0.x, ez = e.pos.z - p0.z, u = (ex * cx + ez * cz) / l; return u > 0 && u < l && Math.abs(ex * cz - ez * cx) / l < e.K.wide * (e.K.big ? 1.45 : 1) * (e.g.scale?.x || 1) + .34 * u / l; }
  /* his face is behind one of the arms of a big one, or behind its head as it hangs over him */
  armed() {
    const e = this.e, h = this.P.bone?.Head; if (!e.K.big || e.state === 'dead' || !e.B?.LeftForeArm || !h?.getWorldPosition) return false; h.getWorldPosition(h3).y += .08; /* never thicker than it is away from his face: up on its shoulders he is that close to it from everywhere */ const near = (a, b, r) => apart(p0, h3, a, b) < Math.min(r, apart(h3, h3, a, b) * .85), r = e.K.tall * .1; for (const q of ['Left', 'Right']) { const A = e.B[q + 'Arm'], F = e.B[q + 'ForeArm'], N = e.B[q + 'Hand']; if (!A || !F || !N) continue; F.getWorldPosition(h1); if (near(A.getWorldPosition(h0), h1, r) || near(h1, N.getWorldPosition(h2), r)) return true; } return !(this.P.pos.y > .3) && !!e.B.Spine2 && !!e.B.Head && near(e.B.Spine2.getWorldPosition(h0), e.B.Head.getWorldPosition(h1), e.K.tall * .12);
  }
  place(s, side, k) { const P = this.P, ex = this.ax, ez = this.az, a = this.yaw1 + Math.PI + side * (s.ang + (this.off || 0) + s.spin * (this.cine.calm ? 0 : this.st || 0)) * D, mx = this.mx = P.pos.x + (ex - P.pos.x) * s.mix, mz = this.mz = P.pos.z + (ez - P.pos.z) * s.mix; k *= this.z > 1 && !s.own ? this.z : 1; p0.set(mx + Math.sin(a) * s.d * k, s.h * (s.own ? 1 : this.z || 1), mz + Math.cos(a) * s.d * k); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .35); look.set(mx, s.at * (s.own ? 1 : this.z || 1) + P.pos.y * .35, mz); }
  /* the last foe of a fight falls: the camera leans in on it while time nearly stops. He keeps control */
  last_(e) { if (this.sc || this.kill || !this.CH) return; this.kill = { e, t: 0, x: this.cam.position.x, y: this.cam.position.y, z: this.cam.position.z }; }
  /* real time, after the chase camera has placed itself: blends the film camera over it. shake is in metres */
  camera(real, shake, now) {
    const cam = this.cam; let goal = 0; if (this.punchT > 0) this.punchT -= real;
    if (this.kill) { const q = this.kill; q.t += real; if (q.t > 1.45) this.kill = null; else { const e = q.e, x = e.pos.x - q.x, z = e.pos.z - q.z, l = Math.hypot(x, z) || 1, go = Math.max(0, l - 2.9) * ease(clamp(q.t / .9, 0, 1)), w = .5 * ease(clamp(q.t / 1.4, 0, 1)); p0.set(e.pos.x - (x * Math.cos(w) + z * Math.sin(w)) / l * (l - go), Math.max(.45, q.y - .55 * ease(clamp(q.t, 0, 1))), e.pos.z - (z * Math.cos(w) - x * Math.sin(w)) / l * (l - go)); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .35); look.set(e.pos.x, .8 + (e.y || 0) * .6, e.pos.z); if (!blocked(p0)) { this.c.p.copy(p0); this.c.fov = 42; } this.c.l.copy(look); goal = q.t < 1.15 && !this.cine.calm ? 1 : 0; } }
    else if (this.shot && this.sc) { this.st += real * Math.max(.35, this.scale); let k = 1, moved = false; const next = this.bi !== this.i, lost = !!this.e?.K.big && (this.place(this.shot, this.side, 1), this.hidden()); this.bi = this.i; /* hidden for a while in the middle of a beat, as an arm comes down: over to where he can be seen, but not twice in a second */ this.hidT = lost ? (this.hidT || 0) + real : 0; this.flipT = Math.max(0, (this.flipT || 0) - real); const late = this.hidT > .15 && this.flipT <= 0 && this.was === this.shot; if (this.was !== this.shot || (next && lost) || late) { /* a new shot starts from where both can be seen, and with a big one so does every beat: from the other side of him, if need be */ const had = this.off, side = this.side; let found = false, part = null; /* part: the trunk is in the way, but not his face */ for (const q of this.e?.K.big ? [side, -side] : [side]) { for (const o of this.e?.K.big ? [0, -16, -32, -48, -64, 20, 40, 60] : [0, -16, -32, -48, -64]) { this.off = o; this.side = q; this.place(this.shot, q, 1); const open = q === side || this.clear(); if (!this.hidden() && open) { found = true; break; } if (!part && open && this.e?.K.big && !this.armed()) part = [q, o]; } if (found) break; } if (!found) { this.side = side; this.off = late ? had : this.e?.K.big ? -32 : -64; if (part) [this.side, this.off] = part; } this.hidT = 0; this.flipT = 1; moved = this.off !== had || this.side !== side; } for (; k > .6; k -= .08) { this.place(this.shot, this.side, k); if (this.clear()) break; } if (k <= .6) for (k = 1; k > .5; k -= .08) { this.place(this.shot, this.side, k); if (!blocked(p0) && !this.outside(p0)) break; } /* nothing is clear: keep the distance, and what is in the way turns see-through. No room for a lens at all: this shot stays on the player's own camera */ if (k <= .5) this.skip = this.shot; const cutNow = this.was !== this.shot || moved; this.was = this.shot; const f = cutNow && this.w > .6 ? 1 : 1 - Math.exp(-14 * real); if (this.w < .02) { this.c.p.copy(p0); this.c.l.copy(look); } else { this.c.p.lerp(p0, f); this.c.l.lerp(look, f); } this.c.fov = this.shot.fov; goal = this.skip === this.shot ? 0 : 1; } else if (this.was) { this.was = null; /* back to his own camera: a clean cut when the film camera stood somewhere else, so the lens never sweeps past his face */ const q = this.P.pos, a = Math.atan2(this.c.p.x - q.x, this.c.p.z - q.z) - Math.atan2(cam.position.x - q.x, cam.position.z - q.z); if (Math.cos(a) < .8) this.w = 0; }
    this.w = goal ? Math.min(1, this.w + real * 7) : Math.max(0, this.w - real * 3.2);
    const to = this.kill ? (this.kill.t < .95 ? .2 : .6) : this.sc ? this.want ?? 1 : this.punchT > 0 ? this.punchS : 1; this.scale = damp(this.scale, to, to < this.scale ? 40 : 13, real); if (Math.abs(this.scale - to) < .01) this.scale = to; if (this.w <= 0) return false;
    const w = ease(this.w), n = Math.sin(now * .061) * shake; m4.lookAt(this.c.p, this.c.l, UP); q0.setFromRotationMatrix(m4); cam.position.lerp(this.c.p, w); cam.position.y += n; cam.position.x += Math.sin(now * .047) * shake; cam.quaternion.slerp(q0, w); const f = cam.fov + (this.c.fov - cam.fov) * w; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); return true;
  }
}
