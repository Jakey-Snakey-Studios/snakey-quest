/* Executions: short staged scenes made of several moves, with the foe reacting, the film camera and slow motion. Also the slow-motion camera on the last kill of a fight.
   A scene is a list of beats. a to b = seconds in Jakey's clip, d = how long the beat lasts, gap = metres between the two at its start and end ('now' = wherever he is), y = his feet off the ground at start and end, up = extra height in the middle,
   foe = [clip, second in it, speed], shot = a name in SHOTS, slow = [from, to, speed] and ev = [when, what], both counted 0 to 1 through the beat */
import * as THREE from 'three';
import { clamp, wrap, damp } from './config.js';
import { AW, AH, field, openLine, pathOpen, collide } from './arena.js';
import { blocked } from './chase.js';
import { Cine } from './cine.js';
const S = 'Sword Sword And Shield ', V = () => new THREE.Vector3(), a1 = V(), p0 = V(), look = V(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ease = u => u * u * (3 - 2 * u), D = Math.PI / 180;
/* ang = degrees round from behind him (90 = square on from the side), d = distance, h = lens height, at = height it looks at, mix = 0 looks at him, 1 at the foe, spin = degrees a second */
const SHOTS = {
  side: { ang: 78, d: 2.5, h: .95, at: .95, mix: .5, fov: 44, spin: 10 },
  low: { ang: 128, d: 2.35, h: .35, at: 1.0, mix: .45, fov: 50, spin: -14 },
  behind: { ang: 32, d: 2.6, h: 1.25, at: .95, mix: .6, fov: 48, spin: 8 },
  close: { ang: 72, d: 1.85, h: .85, at: .85, mix: .5, fov: 42, spin: 9 },
  ground: { ang: 82, d: 2.2, h: .5, at: .38, mix: .5, fov: 46, spin: 14 },
  air: { ang: 104, d: 3.0, h: .5, at: 1.25, mix: .5, fov: 52, spin: -12 },
  over: { ang: 60, d: 2.7, h: 2.1, at: .5, mix: .7, fov: 46, spin: 12 },
  giant: { ang: 70, d: 4.6, h: .55, at: 1.5, mix: .6, fov: 50, spin: 12 },
  giantClose: { ang: 58, d: 3.9, h: 1.6, at: 1.15, mix: .35, fov: 44, spin: 10 },
  hero: { ang: 118, d: 2.0, h: .5, at: .95, mix: 0, fov: 42, spin: 14 },
};
export const SCENES = {
  /* a straight thrust runs it through, a held breath, then he kicks it off the blade */
  through: { who: 'small', beats: [
    { clip: S + 'Slash (2)', a: .4, b: .77, d: .34, gap: ['now', .66], foe: ['stun', .4, 1], shot: 'side', slow: [.8, 1, .4], ev: [[.2, 'whoosh'], [.92, 'stab']] },
    { clip: S + 'Slash (2)', a: .77, b: .8, d: .36, gap: [.66, .58], foe: ['stun', .75, .8], shot: 'close', slow: [0, 1, .45], ev: [[.55, 'twist']] },
    { clip: S + 'Kick', a: .3, b: .98, d: .46, gap: [.62, .95], foe: ['stun', 1.1, .3], shot: 'low', slow: [.3, .72, .28], ev: [[.38, 'kickoff']] },
  ] },
  /* a cut across, a rising cut that lifts it off the ground, then a point-blank bolt while it hangs there */
  storm: { who: 'small', beats: [
    { clip: S + 'Slash (2)', a: .36, b: .98, d: .36, gap: ['now', 1.0], foe: ['hit', .3, 1.6], shot: 'behind', ev: [[.1, 'whoosh'], [.62, 'cut']] },
    { clip: S + 'Slash (2)', a: .98, b: 1.54, d: .36, gap: [1.0, .95], foe: ['hit', .5, 1.4], shot: 'side', slow: [.62, 1, .3], ev: [[.15, 'whoosh'], [.64, 'lift']] },
    { clip: S + 'Casting (2)', a: .42, b: .76, d: .24, gap: [.95, 1.2], foe: null, shot: 'air', slow: [0, 1, .3], ev: [[.72, 'blast']] },
    { clip: S + 'Casting (2)', a: .76, b: .8, d: .24, gap: [1.2, 1.2], foe: null, shot: 'air', slow: [0, .7, .5] },
  ] },
  /* a low cut takes its legs away, then he jumps and drives the sword down */
  topple: { who: 'small', beats: [
    { clip: S + 'Slash (5)', a: .34, b: .86, d: .32, gap: ['now', 1.15], foe: ['hit', .3, 1.4], shot: 'behind', slow: [.6, 1, .5], ev: [[.08, 'whoosh'], [.58, 'sweep']] },
    { clip: S + 'Slash (4)', a: .56, b: 1.5, d: .58, gap: [1.15, .7], foe: null, shot: 'over', slow: [.45, .92, .4], ev: [[.3, 'whoosh'], [.94, 'plunge']] },
    { clip: S + 'Slash (4)', a: 1.5, b: 1.76, d: .44, gap: [.7, .7], foe: null, shot: 'ground', slow: [0, .5, .35] },
  ] },
  /* three fast cuts, left, right and left again, then a full spin that takes it off its feet */
  flurry: { who: 'small', beats: [
    { clip: S + 'Slash', a: .36, b: .88, d: .25, gap: ['now', 1.05], foe: ['hit', .25, 1.8], shot: 'behind', ev: [[.1, 'whoosh'], [.52, 'cut']] },
    { clip: S + 'Slash (5)', a: .42, b: .88, d: .2, gap: [1.05, 1.0], foe: ['hit', .3, 1.8], shot: 'side', ev: [[.05, 'whoosh'], [.44, 'cut']] },
    { clip: S + 'Slash (3)', a: .58, b: 1.08, d: .25, gap: [1.0, 1.0], foe: ['hit', .35, 1.4], shot: 'side', slow: [.48, .85, .4], ev: [[.08, 'whoosh'], [.52, 'cut']] },
    { clip: S + 'Attack (2)', a: .1, b: 1.02, d: .5, gap: [1.0, 1.05], foe: ['stun', .5, .6], shot: 'low', slow: [.45, .74, .22], ev: [[.22, 'whoosh'], [.55, 'reap']] },
  ] },
  /* a long lunge runs it through, he twists, then rips the blade out sideways */
  skewer: { who: 'small', beats: [
    { clip: S + 'Attack (3)', a: .42, b: .81, d: .32, gap: ['now', .85], foe: ['stun', .4, 1], shot: 'side', slow: [.78, 1, .35], ev: [[.2, 'whoosh'], [.94, 'stab']] },
    { clip: S + 'Attack (3)', a: .81, b: .84, d: .32, gap: [.85, .78], foe: ['stun', .75, .7], shot: 'close', slow: [0, 1, .45], ev: [[.5, 'twist']] },
    { clip: S + 'Slash (3)', a: .6, b: 1.2, d: .44, gap: [.8, 1.05], foe: ['stun', 1.0, .5], shot: 'low', slow: [.3, .62, .24], ev: [[.1, 'whoosh'], [.42, 'reap']] },
  ] },
  /* already on its back: straight to the jump */
  plunge: { who: 'down', beats: [
    { clip: S + 'Slash (4)', a: .56, b: 1.5, d: .58, gap: ['now', .7], foe: null, shot: 'over', slow: [.5, .93, .4], ev: [[.3, 'whoosh'], [.94, 'plunge']] },
    { clip: S + 'Slash (4)', a: 1.5, b: 1.76, d: .44, gap: [.7, .7], foe: null, shot: 'ground', slow: [0, .5, .35] },
  ] },
  /* a brute on its knees: kick to the chest, a running leap up onto it, the sword goes in, he springs off backward as it falls */
  giant: { who: 'big', beats: [
    { clip: S + 'Kick', a: .24, b: .84, d: .36, gap: ['now', 1.35], foe: null, shot: 'giant', ev: [[.1, 'swish'], [.5, 'thump']] },
    { clip: S + 'Slash (4)', a: .56, b: 1.5, d: .74, gap: [1.7, .6], y: [0, 1.4], up: .15, foe: null, shot: 'giant', slow: [.35, .95, .42], ev: [[.25, 'whoosh'], [.95, 'stab']] },
    { clip: S + 'Slash (4)', a: 1.5, b: 1.53, d: .46, gap: [.6, .56], y: [1.4, 1.36], foe: null, shot: 'giantClose', slow: [0, 1, .5], ev: [[.45, 'twist']] },
    { clip: S + 'Jump (2)', a: .3, b: .9, d: .5, gap: [.56, 2.1], y: [1.36, 0], up: .6, foe: null, shot: 'giant', slow: [.1, .55, .4], ev: [[.02, 'fell'], [.95, 'land']] },
    { clip: S + 'Power Up', a: .5, b: 1.3, d: .7, gap: [2.1, 2.1], foe: null, shot: 'hero', slow: [0, 0, 1] },
  ] },
  /* Varkas on his knees: Jakey calls her, she comes up behind him, and she ends it. He stays where he stands. The bite lands 1.2 s into the second beat (main.js, 'avenge') */
  snake: { who: 'big', beats: [
    { clip: S + 'Power Up', a: .3, b: .9, d: 1, gap: ['now', 'now'], foe: null, shot: 'hero', ev: [[.1, 'summon']] },
    { clip: S + 'Power Up', a: .9, b: 1, d: 1.5, gap: ['now', 'now'], foe: null, shot: 'giant', slow: [.68, .95, .4], ev: [[0, 'avenge'], [.8, 'feast']] },
    { clip: S + 'Power Up', a: 1, b: 1.04, d: .9, gap: ['now', 'now'], foe: null, shot: 'giant', slow: [0, .5, .45] },
    { clip: S + 'Power Up', a: 1.04, b: 1.3, d: .9, gap: ['now', 'now'], foe: null, shot: 'hero' },
  ] },
  /* the king: up onto his shoulders, in, out, and in again before he falls */
  king: { who: 'big', beats: [
    { clip: S + 'Kick', a: .24, b: .84, d: .36, gap: ['now', 1.35], foe: null, shot: 'giant', ev: [[.1, 'swish'], [.5, 'thump']] },
    { clip: S + 'Slash (4)', a: .56, b: 1.5, d: .82, gap: [1.7, .6], y: [0, 1.4], up: .2, foe: null, shot: 'giant', slow: [.35, .95, .36], ev: [[.25, 'whoosh'], [.95, 'stab']] },
    { clip: S + 'Slash (4)', a: 1.5, b: 1.53, d: .5, gap: [.6, .56], y: [1.4, 1.36], foe: null, shot: 'giantClose', slow: [0, 1, .5], ev: [[.4, 'twist']] },
    { clip: S + 'Slash (4)', a: 1.5, b: 1.16, d: .34, gap: [.56, .6], y: [1.36, 1.46], foe: null, shot: 'giantClose', ev: [[.2, 'whoosh']] },
    { clip: S + 'Slash (4)', a: 1.16, b: 1.5, d: .3, gap: [.6, .56], y: [1.46, 1.36], foe: null, shot: 'giant', slow: [.3, 1, .28], ev: [[.9, 'stab']] },
    { clip: S + 'Jump (2)', a: .3, b: .9, d: .5, gap: [.56, 2.1], y: [1.36, 0], up: .6, foe: null, shot: 'giant', slow: [.1, .55, .35], ev: [[.02, 'fell'], [.95, 'land']] },
    { clip: S + 'Power Up', a: .5, b: 1.3, d: .9, gap: [2.1, 2.1], foe: null, shot: 'hero', slow: [0, 0, 1] },
  ] },
};
const POOL = { small: ['through', 'storm', 'topple', 'flurry', 'skewer'], down: ['plunge'], big: ['giant'] };
export class Director {
  /* on(what, foe, sceneDirection) does the damage, sound and sparks; it lives in main.js */
  constructor(P, H, CH, cam, on) { Object.assign(this, { P, H, CH, cam, on }); this.w = 0; this.scale = 1; /* the staged scenes and the lessons, put here by main.js. Tests without them play on */ this.scenes = this.lessons = null; this.last = ''; this.rest = 0; this.c = { p: V(), l: V(), fov: 50 }; /* entrances, first looks and conversations */ this.cine = new Cine(this); this.reset(); }
  /* films are rationed: soon after one, a small foe gets the short version, played at speed on the player's own camera */
  get brief() { return this.rest > 0; }
  reset() { this.cine.reset(); if (this.e) this.e.held = false; this.rest = 0; this.quick = false; this.sc = null; this.e = null; this.P.scene = null; this.P.pos.y = 0; this.kill = null; this.punchT = 0; this.w = 0; this.scale = 1; this.shot = null; this.out = null; }
  /* a short slow beat for a big hit in normal play */
  punch(secs, scale) { if (this.sc || this.kill) return; this.punchT = Math.max(this.punchT, secs); this.punchS = scale; }
  start(e, name) {
    const P = this.P, who = e.K.big ? 'big' : e.state === 'down' ? 'down' : 'small'; this.z = e.K.big ? Math.max(e.K.flat ? .8 : 1, e.K.tall / 2.9) : 1; /* bigger than a troll: the whole scene grows with it */ if (!name && e.boss) name = 'king'; if (!name) { const l = POOL[who].filter(n => n !== this.last || POOL[who].length < 2); name = l[Math.random() * l.length | 0]; }
    this.last = this.name = name; this.quick = this.brief && !e.K.big; this.sc = SCENES[name]; this.e = e; this.i = -1; this.t = 0; this.did = false; const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z; this.yaw = Math.hypot(dx, dz) > .05 ? Math.atan2(dx, dz) : P.aim; this.from = Math.max(.6, Math.hypot(dx, dz)); this.side = 0; this.ax = e.pos.x; this.az = e.pos.z; this.yaw0 = this.yaw; this.yaw1 = name === 'snake' ? this.yaw /* he does not walk in that one */ : this.room(Math.max(...this.sc.beats.map(b => Math.max(b.gap[1] === 'now' ? 0 : b.gap[1], b.gap[0] === 'now' ? 0 : b.gap[0]))) * this.z);
    e.held = true; if (e.state !== 'down') { e.state = 'exec'; if (!e.K.big) e.yaw = wrap(this.yaw + Math.PI); } e.ring.material.opacity = 0; e.kx = e.kz = e.vx = e.vz = 0; e.flinch = 0; P.aim = P.lockA = this.yaw; this.next(); return name;
  }
  /* the line the scene is played along: straight on if there is floor for all of it, else the smallest turn that has */
  room(far) { for (const w of [0, .3, -.3, .6, -.6, .9, -.9, 1.3, -1.3, 1.8, -1.8]) { const a = this.yaw + w, s = Math.sin(a), c = Math.cos(a); if (pathOpen(this.ax - s * .55, this.az - c * .55, this.ax - s * far, this.az - c * far, .3)) return a; } return this.yaw; }
  next() {
    const P = this.P, b = this.sc.beats[++this.i]; if (!b) return this.finish(); this.b = b; this.t = 0; this.n = 0; this.g0 = b.gap[0] === 'now' ? this.from : b.gap[0] * this.z; P.scene = { clip: b.clip, a: b.a, b: b.b, hit: 9, rate: 0, whole: true, kind: 'scene' }; P.swT = b.a;
    if (b.foe && this.e.state !== 'dead') { this.H.go(this.e, b.foe[0], .09, b.foe[2]); this.e.a[b.foe[0]].time = b.foe[1]; } if (!this.quick) this.cut(SHOTS[b.shot], b.shot);
  }
  finish() { const P = this.P, e = this.e; if (e && e.state !== 'dead') this.on('kickoff', e, this.yaw); if (e) e.held = false; P.scene = null; P.sw = null; P.sw0 = null; P.pos.y = 0; collide(P.pos, .3); P.safe = Math.max(P.safe, 1); this.calm = 1.1; if (!this.quick) this.rest = 14; P.stance = 1; this.sc = null; this.e = null; this.shot = null; this.scale = 1; }
  /* game time: moves the two of them. Returns true while a scene is on */
  update(dt) {
    this.calm = Math.max(0, (this.calm || 0) - dt); if (!this.sc) { this.rest = Math.max(0, this.rest - dt); return false; } const b = this.b, P = this.P, e = this.e; this.t += dt * (this.quick ? 1.45 : 1); if (this.i === 0) this.yaw = this.yaw0 + wrap(this.yaw1 - this.yaw0) * ease(Math.min(1, this.t / b.d)); const u = Math.min(1, this.t / b.d), k = ease(u), g = this.g0 + ((b.gap[1] === 'now' ? this.g0 : b.gap[1] * this.z) - this.g0) * Math.min(1, k * 1.15), y = b.y || [0, 0];
    /* the foe is the fixed point: he is placed from it. Once it is thrown he stays where he is */
    if (!this.did || this.name === 'giant' || this.name === 'king' || this.name === 'topple' || this.name === 'plunge') { P.pos.x = this.ax - Math.sin(this.yaw) * g; P.pos.z = this.az - Math.cos(this.yaw) * g; collide(P.pos, .3); if (!this.did && e.state === 'exec') { e.pos.x = this.ax; e.pos.z = this.az; } }
    P.pos.y = (y[0] + (y[1] - y[0]) * k) * this.z + (b.up || 0) * 4 * u * (1 - u); P.swT = b.a + (b.b - b.a) * u; P.aim = this.yaw; P.safe = Math.max(P.safe, .3);
    for (; b.ev && this.n < b.ev.length && u >= b.ev[this.n][0]; this.n++) { this.on(b.ev[this.n][1], e, this.yaw); if (!this.sc) return false; }
    const s = b.slow; this.want = s && u >= s[0] && u < s[1] ? (this.quick ? Math.max(.75, s[2]) : s[2]) : 1; if (u >= 1) this.next(); return !!this.sc;
  }
  /* pick the side and the angle with a clear view of both of them, nothing solid in the way and the fewest foes in front. The side is kept for the whole scene */
  cut(s, name) {
    if (!s || !this.CH) return; const same = this.shot === s; this.shot = s; if (same) return; this.st = 0; this.skip = null; let best = 1e9, side = this.side || 1, off = 0;
    for (const q of this.side ? [this.side] : [1, -1]) for (const o of [0, -22, 22, -45, 45, 68]) {
      this.off = o; let c = Math.abs(o) * .012, k = 1; for (; k > .5; k -= .1) { this.place(s, q, k); if (this.clear()) break; } c += (1 - k) * 5; if (k <= .5) c += 6; const mx = this.mx, mz = this.mz;
      for (const e of this.H.list) { if (e === this.e || e.state === 'dead') continue; const x = p0.x - mx, z = p0.z - mz, l = Math.hypot(x, z) || 1, rx = e.pos.x - mx, rz = e.pos.z - mz, al = (rx * x + rz * z) / l; if (al > .2 && al < l + .6 && Math.abs(rx * z - rz * x) / l < .7) c += .5; } if (c < best - 1e-6) { best = c; side = q; off = o; } }
    this.side = side; this.off = off;
  }
  /* can the lens at p0 see them both? Anything taller than knee height counts */
  clear() { const P = this.P.pos, y = Math.min(.7, p0.y); return !blocked(p0) && !this.outside(p0) && openLine(P.x, P.z, p0.x, p0.z, y) && openLine(this.ax, this.az, p0.x, p0.z, y); }
  outside(p) { return field ? field.sd(p.x, p.z) > 2 : Math.abs(p.x) > AW / 2 - .3 || Math.abs(p.z) > AH / 2 - .3; }
  place(s, side, k) { const P = this.P, ex = this.ax, ez = this.az, a = this.yaw + Math.PI + side * (s.ang + (this.off || 0) + s.spin * (this.cine.calm ? 0 : this.st || 0)) * D, mx = this.mx = P.pos.x + (ex - P.pos.x) * s.mix, mz = this.mz = P.pos.z + (ez - P.pos.z) * s.mix; k *= this.z > 1 && s !== SHOTS.hero ? this.z : 1; p0.set(mx + Math.sin(a) * s.d * k, s.h * (this.z || 1), mz + Math.cos(a) * s.d * k); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .35); look.set(mx, s.at * (s === SHOTS.hero ? 1 : this.z || 1) + P.pos.y * .35, mz); }
  /* the last foe of a fight falls: the camera leans in on it while time nearly stops. He keeps control */
  last_(e) { if (this.sc || this.kill || !this.CH) return; this.kill = { e, t: 0, x: this.cam.position.x, y: this.cam.position.y, z: this.cam.position.z }; }
  /* real time, after the chase camera has placed itself: blends the film camera over it. shake is in metres */
  camera(real, shake, now) {
    const cam = this.cam; let goal = 0; if (this.punchT > 0) this.punchT -= real;
    if (this.kill) { const q = this.kill; q.t += real; if (q.t > 1.45) this.kill = null; else { const e = q.e, x = e.pos.x - q.x, z = e.pos.z - q.z, l = Math.hypot(x, z) || 1, go = Math.max(0, l - 2.9) * ease(clamp(q.t / .9, 0, 1)), w = .5 * ease(clamp(q.t / 1.4, 0, 1)); p0.set(e.pos.x - (x * Math.cos(w) + z * Math.sin(w)) / l * (l - go), Math.max(.45, q.y - .55 * ease(clamp(q.t, 0, 1))), e.pos.z - (z * Math.cos(w) - x * Math.sin(w)) / l * (l - go)); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .35); look.set(e.pos.x, .8 + (e.y || 0) * .6, e.pos.z); if (!blocked(p0)) { this.c.p.copy(p0); this.c.fov = 42; } this.c.l.copy(look); goal = q.t < 1.15 && !this.cine.calm ? 1 : 0; } }
    else if (this.shot && this.sc) { this.st += real * Math.max(.35, this.scale); let k = 1; for (; k > .6; k -= .08) { this.place(this.shot, this.side, k); if (this.clear()) break; } if (k <= .6) for (k = 1; k > .5; k -= .08) { this.place(this.shot, this.side, k); if (!blocked(p0) && !this.outside(p0)) break; } /* nothing is clear: keep the distance, and what is in the way turns see-through. No room for a lens at all: this shot stays on the player's own camera */ if (k <= .5) this.skip = this.shot; const cutNow = this.was !== this.shot; this.was = this.shot; const f = cutNow && this.w > .6 ? 1 : 1 - Math.exp(-14 * real); if (this.w < .02) { this.c.p.copy(p0); this.c.l.copy(look); } else { this.c.p.lerp(p0, f); this.c.l.lerp(look, f); } this.c.fov = this.shot.fov; goal = this.skip === this.shot ? 0 : 1; } else if (this.was) { this.was = null; /* back to his own camera: a clean cut when the film camera stood somewhere else, so the lens never sweeps past his face */ const q = this.P.pos, a = Math.atan2(this.c.p.x - q.x, this.c.p.z - q.z) - Math.atan2(cam.position.x - q.x, cam.position.z - q.z); if (Math.cos(a) < .8) this.w = 0; }
    this.w = goal ? Math.min(1, this.w + real * 7) : Math.max(0, this.w - real * 3.2);
    const to = this.kill ? (this.kill.t < .95 ? .2 : .6) : this.sc ? this.want ?? 1 : this.punchT > 0 ? this.punchS : 1; this.scale = damp(this.scale, to, to < this.scale ? 40 : 13, real); if (Math.abs(this.scale - to) < .01) this.scale = to; if (this.w <= 0) return false;
    const w = ease(this.w), n = Math.sin(now * .061) * shake; m4.lookAt(this.c.p, this.c.l, UP); q0.setFromRotationMatrix(m4); cam.position.lerp(this.c.p, w); cam.position.y += n; cam.position.x += Math.sin(now * .047) * shake; cam.quaternion.slerp(q0, w); const f = cam.fov + (this.c.fov - cam.fov) * w; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); return true;
  }
}
