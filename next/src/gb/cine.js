/* The staged side of the camera: the first look at a boss, the first look at a new area, and framing whoever he talks to. The chase camera (chase.js) still runs underneath, and this blends over it.
   The Director owns one of these (Dn.cine). While shot is set the world holds still: step() in main.js asks hold() first, so nobody can hurt or be hurt. T.cine 0 turns all of it off */
import * as THREE from 'three';
import { T, clamp, wrap } from './config.js';
import { AW, AH, field, rayWorld, openLine } from './arena.js';
import { blocked } from './chase.js';
import { S, save } from './hero.js';
import { play } from './audio.js';
import * as LINES from './lines.js';
const D = Math.PI / 180, V = () => new THREE.Vector3(), p0 = V(), p1 = V(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ease = u => u * u * (3 - 2 * u);
/* seconds a boss is shown, before a button may skip, how long the buttons must have been left alone before one skips a boss (in a fight he is still hitting them), after how much of it the boss counts as seen, and how long an area is looked at before the lens flies back to him */
const BOSS = 2.1, SKIP = .45, REST = .6, KNOWN = 1.2, LOOK = .7, BACK = 2.4, ANGLES = [24, -24, 46, -46, 70, -70, 100, -100, 0], ROUND = [0, 24, 48, 74];
/* no staged shot turns faster than this. Calm Camera (Settings, put here by menus.js) makes every one of them a still of about this many seconds, with a cut on each side. No first look at a boss, a place or the snake comes sooner than GAP seconds after another shot */
const TURN = 60 * D, STILL = 1.8, GAP = 14; export const CALM = { on: false };
/* the least time a spoken line has to stay up */
const reading = w => 1.5 + .3 * w.split(' ').length;
const on = () => (T.cine ?? 1) > 0;
/* a button, not a walking key */
const pressed = I => I.melee || I.heavy || I.counter || I.roll || I.kick || I.cobra || I.use || I.potion || I.start || I.back || (I.any && I.fire);
/* the name of the boss stays on screen while the rest of the display is away */
const css = () => { if (typeof document === 'undefined' || !document.head) return; const s = document.createElement('style'); s.textContent = 'body.play.cine.reveal #hud{opacity:1}body.reveal #hud>*:not(#toast){visibility:hidden}'; document.head.append(s); };
/* every button held at this moment, and since when: a scene is skipped by holding one for this long. Pause, the walking keys and the sticks do not count */
const HOLD = .5, down = new Map(); let hitAt = 0; const key = (k, on) => { if (!on) down.delete(k); else if (!down.has(k)) down.set(k, hitAt = performance.now()); }, on_ = (n, f) => globalThis.addEventListener?.(n, f);
on_('keydown', e => { if (!e.repeat && !/^(Escape|F\d+|Key[WASD]|Arrow.+)$/.test(e.code)) key(e.code, true); }); on_('keyup', e => key(e.code, false)); on_('mousedown', e => key('m' + e.button, true)); on_('mouseup', e => key('m' + e.button, false)); on_('blur', () => down.clear());
/* a finger counts as a button too, but not the one on the thumb stick, unless a scene is on and the screen says to hold */
on_('pointerdown', e => { if (e.pointerType === 'touch' && (e.clientX > innerWidth * .4 || document.getElementById('skip')?.hidden === false)) key('t' + e.pointerId, true); }); for (const n of ['pointerup', 'pointercancel']) on_(n, e => key('t' + e.pointerId, false));
const pads = () => { for (const g of globalThis.navigator?.getGamepads?.() || []) { if (!g || g.mapping !== 'standard') continue; for (let i = 0; i < g.buttons.length; i++) if (i !== 9 && i !== 16 /* the touch controls keep this one down for good */) key(i, g.buttons[i].pressed); return; } /* the controller is gone, and whatever was held on it */ for (const k of down.keys()) if (typeof k === 'number') down.delete(k); };
/* one of them went down after this moment, and is still down */
const held = t0 => { for (const t of down.values()) if (t > t0) return true; return false; };
const $ = i => globalThis.document?.getElementById?.(i);
/* the line under a shot: [who, words], or its name in OPENING in lines.js. No name: nothing */
const words = n => Array.isArray(n) ? n : LINES.OPENING?.[n];
/* for the credits: something that went down after this moment is still held */
export const holding = t0 => { pads(); return held(t0); };
const caption = n => { const el = $('cap'), l = words(n); if (!el) return; el.innerHTML = l ? `${l[0] ? `<b>${l[0]}</b>` : ''}${l[1]}` : ''; el.hidden = !l; };
/* A scene is a list of shots, one after another. Each shot: from and to = where the lens starts and ends [x, y, z], look and look2 = what it looks at, fov, secs, line = a name in OPENING, who and clip = somebody who starts to move, sound = [name, volume, options],
   set() = puts everybody in place as the shot begins, view() = works out from, to and look at that moment (null: no good place), open = what it looks at is outside the walls, so only the lens itself is checked, stay = with no clear view the shot still runs, on his own camera, slow = the world goes on at this speed. Without slow it stands still.
   o: tick(dt, q) moves the cast (q.vx and q.vz are how fast he himself walks), act(who, clip), done(skipped) once at the end or when it cannot be shown at all, over() when the scene is dropped on the way to somewhere else, yaw = which way he and his camera face afterwards, cut = no flight back to his camera, song = the music under it, hush = a shot that cannot be shown takes its line with it */
export class Cine {
  constructor(Dn) { this.Dn = Dn; this.P = Dn.P; this.H = Dn.H; this.CH = Dn.CH; this.cam = Dn.cam; this.seen = new Set(); this.c = { p: V(), l: V(), fov: 50 }; this.eye = { pos: this.c.l }; this.lock = 0; this.since = GAP; this.grip = new Map(); this.I = null; this.reset(); css(); }
  /* under a roof a boss far from the shared lights is a black shape: the air is brighter for as long as his entrance lasts */
  lit(k) { const sc = this.P?.root?.parent; if (!sc || this.air0 === null || this.air0 === undefined) return; sc.environmentIntensity = this.air0 * (1 + 1.6 * k); if (k <= 0) this.air0 = null; }
  reset() { this.lit(0); this.drop(); this.shot = null; this.who = null; this.star = null; this.last = null; this.wait = 0; this.w = 0; this.rate = 1.25; this.into = 1 / .6; this.bx = this.bz = 0; this.hid = false; if (this.CH) this.CH.foe = null; this.name(); }
  /* the name of a place, big over the picture, on the first way in. No name: it goes. It waits while the game is stopped */
  name(who, line) { const el = $('chap'); this.nameT = who ? 4.2 : 0; if (!el?.classList) return; if (who) el.innerHTML = `<b>${who}</b><div class="rule mid"></div>${line ? `<span>${line}</span>` : ''}`; el.classList.toggle('on', !!who); }
  /* a new story, or the next run of it: every boss gets his entrance again */
  fresh() { this.seen.clear(); }
  /* the ones that get an entrance: the bosses, and whoever leads the last of a raid. Gives the name it is remembered by */
  grand(b, Q) { const w = Q.watch; if (b.boss) return b.kind; if (!w?.raid || !w.caps || b.hp < b.max) return ''; return w.last ?? w.caps.length >= (w.raid === 'raid1' ? 1 : 2) ? w.raid : ''; }
  /* every frame, before the chase camera moves */
  watch(dt, G, Q, I) {
    const { P, Dn, CH } = this, b = Q?.on ? Q.boss : null, play = G.mode === 'play' && !G.panel; this.I = I; if (play && this.nameT > 0 && (this.nameT -= dt) <= 0) this.name(); if (play && !this.shot) this.since += dt; if (!Object.is(this.run, S.round)) { this.run = S.round; this.fresh(); } if (b !== this.last) { this.last = b; this.wait = b && this.grand(b, Q) ? 2 : 0; }
    /* in a free fight nobody is named as the boss: then it is whoever is one */ const big = b || (Q?.on ? null : Dn.H?.list.find(e => e.boss && e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 15)); CH.foe = big && big.K.big && big.state !== 'dead' && !P.dead && G.mode === 'play' ? big : null;
    if (this.who) { if (G.mode !== 'book') { this.end(.8); this.who = null; } else this.chat(dt); }
    if (this.lock > 0) { pads(); if (!down.size || (this.lock -= dt) <= 0) this.lock = 0; }
    if (this.queue && play && this.ripe) { const [l, o] = this.queue; this.queue = null; this.roll(l, o); }
    if (this.shot?.list) { this.reel(dt, G, play); return; }
    if (this.shot) { const q = this.shot; CH.yaw = q.yaw; CH.pitch = T.camTilt * D; /* only a new press skips it: not a button he was already holding, and not the press that closes the pause menu */ pads(); const hit = hitAt > q.seen; q.seen = Math.max(q.seen, hitAt); q.rest = play ? (q.rest || 0) + dt : 0; if (q.e) { this.keep?.(.8); if (q.t > KNOWN) this.seen.add(q.name); } if (play && (hit || (q.e ? pressed(I) : I.any))) { if (q.rest > (q.e ? REST : SKIP)) this.end(q.e ? .7 : .5); q.rest = 0; } return; }
    /* he may be in the middle of an execution or a roll when the boss steps out: wait a moment for it, then let it go */
    if (this.wait > 0 && play) { this.wait -= dt; if (!P.dead && !Dn.sc && !Dn.kill && Dn.w <= 0 && !P.foe && !P.rolling && !P.sw?.whole && P.novaT >= .5 && this.w <= 0) { this.wait = 0; this.boss(b, this.grand(b, Q)); } }
  }
  /* ---------- a scene: a list of shots ---------- */
  /* never while a test plays by itself, unless it asks for scenes */
  get may() { return !globalThis.__bot || globalThis.__scenes === true; }
  /* his hands are off everything while this is true: a shot is on, or the button that skipped a scene is still down. A shot is skipped by what cine.js sees of the buttons itself, so the same press never strikes, casts, dodges or opens anything */
  get locked() { return !!this.shot || this.lock > 0; }
  /* Calm Camera: stills and cuts, and no shake (main.js asks too) */
  get calm() { return CALM.on; }
  /* long enough since the last staged shot for another one the story can do without */
  get rested() { return this.since >= GAP; }
  /* control goes back to him. Whatever is still held down right now does nothing until it has been let go */
  hand() { pads(); this.since = 0; this.P.held2 = true; this.grip.clear(); for (const [k, t] of down) this.grip.set(k, t); }
  hands() { const m = this.grip, I = this.I; if (!m.size) return; pads(); for (const [k, t] of m) if (down.get(k) !== t) m.delete(k); if (m.size && I) I.fire = I.charge = I.hold = I.block = false; }
  /* the lens flies back to his own camera over this many seconds: longer when it has to turn a lot, and a clean cut when even that would take too long */
  back(secs, x, z) { const c = this.c, need = Math.abs(wrap(Math.atan2(c.l.x - c.p.x, c.l.z - c.p.z) - this.CH.yaw)) * 1.5 / TURN; if (this.calm || need > 1.3) { this.w = 0; return; } this.rate = 1 / Math.max(secs, need); this.arc(x, z); }
  /* what the lens looks at in a scene, in the shape the see-through rules want it in. Null: nothing special */
  get at() { return this.shot?.list && !this.shot.plain ? this.eye : null; }
  /* he is not in the middle of an execution, a last kill or a roll */
  get ripe() { return !this.Dn.sc && !this.Dn.kill && !this.P.rolling && !this.P.foe; }
  /* plays it, or says so at once through done. A shot the lens has no clear place for is left out */
  roll(list, o = {}) {
    const { P } = this; if (!this.may || P.dead || this.shot || this.who || this.queue || !(on() || list.some(s => s.stay))) { /* Story Camera is off: nothing is shown, but what is said is still said */ if (this.may && !P.dead && !on() && !o.hush) for (const s of list) { const l = words(s.line); if (l) this.G?.say?.(l[1], l[0]); } o.done?.(false); return false; } if (!list[0].slow && !this.ripe) { this.queue = [list, o]; return true; }
    pads(); this.shot = { list, o, i: -1, t: 0, t0: performance.now(), held: 0, vx: 0, vz: 0, yaw: o.yaw ?? this.CH.yaw, a: V(), b: V(), m: V(), n: V(), s: null, plain: false, secs: 0, read: 0, kept: false }; this.star = null; this.bx = this.bz = 0; const live = list[0].slow; if (!live) { this.still(o.yaw ?? P.aim); this.settle(null); } P.held2 = true;
    if (!this.cue(0)) { this.wrap(false); return false; } const el = $('skip'); if (el) { el.hidden = false; const w = LINES.OPENING?.skip; if (w && el.lastChild) el.lastChild.textContent = w; } return true;
  }
  /* on to shot i, or the first one after it that can be seen */
  cue(i) {
    const q = this.shot; for (; i < q.list.length; i++) {
      const s = q.list[i]; s.set?.(); const v = s.view ? s.view() : s; let ok = !!v?.from && on(); if (ok) { q.a.fromArray(v.from); q.b.fromArray(v.to || v.from); q.m.fromArray(v.look); q.n.fromArray(v.look2 || v.look); if (field) for (const p of [q.a, q.b]) p.y = Math.max(p.y, field.h(p.x, p.z) + .36); ok = s.open ? !blocked(q.a) && !blocked(q.b) && !this.outside(q.a) && !this.outside(q.b) : this.clear(q.m, q.a) && this.clear(q.n, q.b); }
      if (!ok && !s.stay) { const l = !q.o.hush && words(s.line); if (l) this.G?.say?.(l[1], l[0]); continue; }
      /* how long it stays: as long as it was given, longer if the lens would turn too fast. In Calm Camera it is a still of where the lens would have ended up, and short, unless what happens in it needs the time (whole) */
      q.secs = s.secs; if (ok && this.calm) { q.a.copy(q.b); q.m.copy(q.n); if (!s.whole) q.secs = Math.min(q.secs, STILL); } else if (ok) q.secs = Math.max(q.secs, Math.abs(wrap(Math.atan2(q.m.x - q.a.x, q.m.z - q.a.z) - Math.atan2(q.n.x - q.b.x, q.n.z - q.b.z))) * 1.5 / TURN);
      q.i = i; q.s = s; q.t = 0; q.plain = !ok; this.w = ok ? 1 : 0; this.c.fov = s.fov || 46; if (ok) { this.c.p.copy(q.a); this.c.l.copy(q.m); } if (this.G) this.G.slow = s.slow || 1; if (s.who) q.o.act?.(s.who, s.clip); if (s.sound) play(...s.sound); /* a line that has not been up for long enough stays on over the next shot, when nobody speaks in that one */ const l = words(s.line); q.kept = !l && q.read > 0; if (l) q.read = reading(l[1]); if (!q.kept) caption(s.line); return true;
    } return false;
  }
  /* every frame of it, in real time: the hold that skips it, and whatever ends it early */
  reel(dt, G, on) {
    const q = this.shot, { P, CH } = this; if (P.dead || G.mode === 'book') { this.wrap(true); return; } CH.yaw = q.yaw; CH.pitch = T.camTilt * D; pads(); q.held = on && held(q.t0) ? q.held + dt : 0; const el = $('skip'); if (el?.firstChild?.style) el.firstChild.style.transform = `scaleX(${Math.min(1, q.held / HOLD)})`; if (q.held >= HOLD) this.wrap(true);
  }
  /* it is over, or he skipped it: control goes back */
  wrap(skip) {
    const q = this.shot; if (!q?.list) return; const { P, CH, Dn } = this, o = q.o; this.tidy(); P.safe = Math.max(P.safe, 1.3); Dn.calm = Math.max(Dn.calm || 0, 1.3); this.hand(); if (skip) this.lock = 1; o.over?.(); o.done?.(skip); if (this.shot) return; if (o.yaw !== undefined) CH.yaw = o.yaw; /* a talk begins straight away: the lens goes from the one to the other */ if (this.who) return;
    if (skip || o.cut || q.plain || !q.s) this.w = 0; else this.back(o.back || .7, P.pos.x - CH.fx * CH.len, P.pos.z - CH.fz * CH.len);
  }
  /* the way to another place, the title or a new try goes over it: nothing is left behind */
  drop() { const q = this.shot; if (q?.list) { this.tidy(); this.w = 0; q.o.over?.(); } else if (this.queue) this.queue[1].over?.(); this.queue = null; }
  tidy() { this.shot = null; if (this.G) this.G.slow = 1; caption(); const el = $('skip'); if (el) el.hidden = true; }
  /* ---------- a boss steps out ---------- */
  boss(e, name) {
    if (!on() || !name || this.seen.has(name) || e.state === 'dead' || e.held) return; /* a boss is the story and always gets his entrance; whoever leads a raid waits for a quieter moment */ if (!e.boss && !this.rested) return; pads(); const { P, H, CH } = this, x = P.pos.x - e.pos.x, z = P.pos.z - e.pos.z, a0 = Math.hypot(x, z) > .05 ? Math.atan2(x, z) : e.yaw, tall = Math.max(e.K.tall, e.K.wide * 2.2), q = { e, name, t: 0, rest: 0, seen: performance.now(), yaw: wrap(a0 + Math.PI), a: a0, side: 1, k: 1, tall }; let best = 1e9;
    for (const n of ANGLES) for (let k = 1; k > .65; k -= .15) { const side = n < 0 ? -1 : 1; q.a = a0 + n * D; q.side = side; q.k = k; q.t = 0; this.stage(q); if (!this.clear(e.pos, p0)) continue; let c = Math.abs(n) * .01 + (1 - k) * 3; c += this.crowd(e); q.t = BOSS; this.stage(q); if (!this.clear(e.pos, p0)) continue; c += this.crowd(e); if (c < best) { best = c; this.ba = q.a; this.bs = side; this.bk = k; } break; }
    if (best > 1e8) return; q.a = this.ba; q.side = this.bs; q.k = this.bk; q.t = 0; this.stage(q); this.c.p.copy(p0); this.c.l.copy(p1); this.c.fov = 44; this.shot = q; this.star = e; this.w = 1; this.bx = this.bz = 0; if (CH.roof && (this.air0 ?? null) === null) this.air0 = P.root?.parent?.environmentIntensity ?? null;
    e.yaw = a0; e.g.rotation.y = a0; e.state = 'chase'; e.t = 0; e.A = null; e.flinch = 0; e.vx = e.vz = e.kx = e.kz = 0; e.ring.material.opacity = 0; const n = e.a.roar ? 'roar' : 'idle'; if (e.a[n]) { H.go(e, n, .12, 1.05); if (n === 'roar') e.a.roar.time = .35; }
    this.still(q.yaw); CH.yaw = q.yaw; this.settle(e);
  }
  /* whoever was winding up or striking lets it go: his clock stands still in a shot but the clip would not, and the blow would land out of a finished pose */
  settle(star) { for (const e of this.H.list) { if (e === star || e.held || !(e.state === 'tell' || e.state === 'lunge' || (e.state === 'chase' && e.flinch > 0))) continue; e.state = 'chase'; e.t = 0; e.A = null; e.flinch = 0; e.vx = e.vz = 0; e.ring.material.opacity = 0; if (e.a.idle) { e.loco = 'idle'; e.kept = 0; } if (e.a[e.loco]) this.H.go(e, e.loco, .2); } }
  /* low down, creeping in and a little way round. Leaves the lens in p0 and what it looks at in p1 */
  stage(q) { const u = this.calm ? .6 : clamp(q.t / BOSS, 0, 1), h = q.tall, d = h * (1.95 - .42 * ease(u)) * q.k * Math.max(1, 1.3 / this.cam.aspect), a = q.a + q.side * u * 7 * D, e = q.e.pos; p0.set(e.x + Math.sin(a) * d, .42 + h * .05, e.z + Math.cos(a) * d); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .36); p1.set(e.x, q.e.K.tall * (.52 + .08 * u), e.z); }
  clear(at, p) { return !blocked(p) && !this.outside(p) && openLine(at.x, at.z, p.x, p.z, p.y > 3 ? p.y : Math.min(.7, p.y)); }
  outside(p) { return field ? field.sd(p.x, p.z) > -.3 : Math.abs(p.x) > AW / 2 - .3 || Math.abs(p.z) > AH / 2 - .3; }
  /* how many bodies stand between the lens and the boss, or right in front of the glass */
  crowd(e) { let c = this.between(this.P.pos, e.pos) ? 3 : 0; for (const o of this.H.list) if (o !== e && o.state !== 'dead' && this.between(o.pos, e.pos)) c += .5; return c; }
  between(o, to) { const x = to.x - p0.x, z = to.z - p0.z, l = Math.hypot(x, z) || 1, a = ((o.x - p0.x) * x + (o.z - p0.z) * z) / l, b = Math.abs((o.x - p0.x) * z - (o.z - p0.z) * x) / l; return a > -.9 && a < l - .4 && b < .9; }
  /* he stands quietly and looks that way. A cut, a cast or a charge he was in the middle of ends here: whole moves were waited for */
  still(yaw) { const P = this.P; P.vel.set(0, 0, 0); P.aim = yaw; P.stance = Math.max(P.stance || 0, 1); P.blocking = false; this.slack?.(); P.next = P.next2 = P.late = P.lock = 0; P.finWish = P.ctrWish = P.boomWish = P.wish = 0; if (P.sw && !P.sw.whole) { P.sw0 = P.sw; P.sw = null; P.tgt = P.go = null; } P.castT = 9; if (P.chargeT > 0 || P.gather > 0) { P.chargeT = P.gather = 0; this.hush?.(); } }
  /* ---------- the first look at a new area: its name, and the place itself from out on the road, back over his shoulder. The name comes even when the camera has to stay where it is ---------- */
  /* is this the first way in, with the name still to come? main.js asks it for the card of the journey */
  first(area, Q, camps) { return !(!Q?.on || !this.CH || !camps || this.seen.has(area) || S.flags['saw_' + area] || camps.some(c => S.camps[c.name])); }
  arrive(area, Q, camps, name, line) {
    const { P, CH } = this; if (!Q?.on || !CH || !camps || this.seen.has(area) || S.flags['saw_' + area]) return; const old = camps.some(c => S.camps[c.name]); /* an older save that has been here before */
    this.seen.add(area); S.flags['saw_' + area] = 1; save(); if (old) return; if (name) this.name(name, LINES.CHAPTER?.cards?.[area] || line); if (!on() || !this.rested) return; const s = CH.fx, c = CH.fz, far = rayWorld(P.pos.x, P.pos.z, s, c, 12, 2).t - 1.5; let a = Math.min(9.5, far); for (; a >= 3; a -= .5) { this.c.p.set(P.pos.x + s * a, CH.roof ? Math.min(2.8, CH.roof - .8) : 3.7, P.pos.z + c * a); if (!blocked(this.c.p) && !this.outside(this.c.p)) break; } if (a < 3) return;
    this.c.l.set(P.pos.x + s * (a + 14), CH.roof ? 1.8 : 1.5, P.pos.z + c * (a + 14)); this.c.fov = Math.min(64, T.camFov + 4); pads(); this.shot = { e: null, t: 0, seen: performance.now(), yaw: CH.yaw }; this.w = 1; this.bx = this.bz = 0; this.still(CH.yaw);
  }
  /* ---------- while a shot is on nothing moves but their breathing. Game time. True = the rest of the step is skipped ---------- */
  hold(dt) {
    this.hands(); const q = this.shot; if (!q) return false; const { P, H } = this;
    if (q.list) { P.safe = Math.max(P.safe, .6); if (q.s.slow) { this.Dn.calm = Math.max(this.Dn.calm || 0, .4); q.o.tick?.(dt, q); return false; } q.vx = q.vz = 0; q.o.tick?.(dt, q); P.vel.set(0, 0, 0); }
    P.yaw = wrap(P.yaw + wrap(P.aim - P.yaw) * (1 - Math.exp(-8 * dt))); P.root.rotation.y = P.yaw; P.ease = /^(home|fire|rescue|pale|saved)$/.test(q.o?.name) ? 1 : 0; P.animate(dt, q.vx || 0, q.vz || 0); /* no blue outline of him through the walls in a scene. animate() gives it back */ if (q.list && P.sil) for (const o of P.sil) o.visible = false;
    for (const e of H.list) { if (e !== q.e && !e.acting && e.state === 'chase' && !(e.flinch > 0) && e.a.idle) H.gait(e, 'idle', .25, dt); if (e.bar?.visible) e.bar.visible = e.barBack.visible = false; /* the health bars hang in the scene, not on the foe: the horde shows them again */ if (e !== q.e && e.state !== 'chase' && e.state !== 'dead' && (e.state !== 'stun' || e.K.big)) continue; /* getting up, lying down, on his knees: held as he is, in step with his clock */ e.mix.update(dt); if (e.tail?.length) H.tail(e, dt); } return true;
  }
  /* hand the view back to the chase camera over this many seconds */
  end(secs) {
    if (this.shot?.list) { this.wrap(true); return; } const q = this.shot, { P, H, CH, Dn } = this; if (q && !q.out) { this.hand(); P.safe = Math.max(P.safe, 1.3); Dn.calm = Math.max(Dn.calm || 0, 1.3); if (q.e) { const e = q.e; this.shot = null; CH.yaw = q.yaw; if (e.boss) e.roared = true; e.wait = Math.max(e.wait || 0, 1.4); if (e.state === 'chase' && e.a[e.loco]) H.go(e, e.loco, .25); } else q.out = true; } else if (q) return;
    /* where the chase camera is, near enough. From right across the room the lens does not fly the whole way: it cuts to just above him and settles */
    const s = CH.fx, c = CH.fz, x = P.pos.x - s * CH.len, z = P.pos.z - c * CH.len, o = this.c.p; if (q?.e && Math.hypot(o.x - x, o.z - z) > 15) { const n = this.cam.position; o.set(P.pos.x - s * CH.len * .8, 2.5, P.pos.z - c * CH.len * .8); this.c.l.set(P.pos.x + s * 9, 1.1, P.pos.z + c * 9); if (blocked(o)) o.copy(n); this.star = null; this.show(); } this.back(secs, x, z);
  }
  /* the straight way from the shot to the chase camera may run through his head: how far to swing out round him */
  arc(x, z) { const o = this.c.p, P = this.P.pos, dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); this.bx = this.bz = 0; if (l < .5) return; const t = ((P.x - o.x) * dx + (P.z - o.z) * dz) / l, m = ((P.x - o.x) * -dz + (P.z - o.z) * dx) / l; if (t < 0 || t > l || Math.abs(m) > 1.1) return; const k = (m > 0 ? -1 : 1) * (1.1 - Math.abs(m)) / l; this.bx = -dz * k; this.bz = dx * k; }
  /* ---------- talking: the other one over his shoulder, high in the picture, because the page covers the lower part ---------- */
  met(label, G, Q, page) {
    if (!on() || !this.CH || G.mode !== 'book' || !page?.talk || !/^(Talk To|Free) /.test(label || '')) return; const P = this.P; let p = null, d = 3.4; for (const o of Q.people) { const l = Math.hypot(o.x - P.pos.x, o.z - P.pos.z); if (o.g.visible && l < d) { d = l; p = o; } } if (!p) return;
    const yaw = Math.atan2(p.x - P.pos.x, p.z - P.pos.z), was = Math.sin(this.CH.yaw - yaw) < 0 ? -1 : 1; for (const turn of ROUND) for (let i = 0; i < 2; i++) { const side = i ? -was : was, a = yaw + Math.PI + side * turn * D; for (const back of [1.35, 1, .75]) {
      p0.set(P.pos.x + Math.sin(a) * back - Math.cos(yaw) * side * .6, 1.68, P.pos.z + Math.cos(a) * back + Math.sin(yaw) * side * .6); if (field) p0.y = Math.max(p0.y, field.h(p0.x, p0.z) + .36); if (!this.clear(p, p0) || !openLine(P.pos.x, P.pos.z, p0.x, p0.z, 1.2) || Q.people.some(o => o !== p && o.g.visible && Math.hypot(o.x - p0.x, o.z - p0.z) < .9)) continue;
      const far = Math.hypot(p.x - p0.x, p.z - p0.z); this.c.p.copy(p0); this.c.l.set(p.x, 1.62 - far * .3, p.z); this.c.fov = 40; this.who = p; P.aim = yaw; /* a long way round is a cut, here too */ const need = Math.abs(wrap(Math.atan2(this.c.l.x - p0.x, this.c.l.z - p0.z) - this.CH.yaw)) * 1.5 / TURN; if (this.calm || need > 1.3) this.w = 1; this.into = 1 / Math.max(.6, need); this.arc(P.pos.x - this.CH.fx * this.CH.len, P.pos.z - this.CH.fz * this.CH.len); return; } }
  }
  /* the game stands still behind the page, so the two of them are kept alive here */
  chat(dt) { const P = this.P, p = this.who, k = 1 - Math.exp(-5 * dt); p.mix.update(dt); if (p.now !== 'kneel') { p.yaw = wrap(p.yaw + wrap(Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - p.yaw) * k); p.g.rotation.y = p.yaw; } P.yaw = wrap(P.yaw + wrap(P.aim - P.yaw) * k); P.root.rotation.y = P.yaw; P.ease = 1; P.animate(dt, 0, 0); }
  show() { if (!this.hid) return; this.hid = false; for (const e of this.H.list) e.g.visible = true; }
  /* real time, after the chase camera and the Director have placed the lens. shake is in metres. True while it changes the view */
  camera(dt, G, shake, now) {
    const q = this.shot, cam = this.cam, c = this.c; if (this.calm) shake = 0;
    if (q?.list) { if (G.mode === 'play' && !G.panel) { q.t += dt; q.read -= dt; if (q.kept && q.read <= 0) { q.kept = false; caption(); } const s = q.s, u = clamp(q.t / q.secs, 0, 1), k = s.even ? u : ease(u); if (!q.plain) { c.p.lerpVectors(q.a, q.b, k); c.l.lerpVectors(q.m, q.n, k); } /* nobody is cut short: it waits for the line, unless the line can stay on over the next one */ if (q.t >= q.secs && (q.read <= 0 || (q.i + 1 < q.list.length && !words(q.list[q.i + 1].line))) && !this.cue(q.i + 1)) this.wrap(false); } }
    else if (!q || (G.mode === 'play' && !G.panel)) {
      if (q) { q.t += dt; if (q.e) { this.stage(q); if (!blocked(p0)) c.p.copy(p0); c.l.copy(p1); if (q.t >= (this.calm ? STILL : BOSS)) this.end(.85); } else { if (!this.calm) { c.p.x -= Math.sin(q.yaw) * .3 * dt; c.p.z -= Math.cos(q.yaw) * .3 * dt; } if (q.t >= (this.calm ? STILL : LOOK) && !q.out) this.end(BACK); } }
      this.w = (this.shot && !this.shot.out) || this.who ? Math.min(1, this.w + dt * this.into) : Math.max(0, this.w - dt * this.rate); if (this.shot?.out && this.w <= 0) { this.shot = null; this.hand(); } }
    if (this.star && this.w < .5) { this.star = null; this.show(); } this.lit(Math.max(0, this.w)); if (this.w <= 0) return false;
    const k = ease(this.w), b = Math.min(1, 1.5 * Math.sin(Math.PI * k)), o = cam.position; m4.lookAt(c.p, c.l, UP); q0.setFromRotationMatrix(m4); o.lerp(c.p, k); o.x += this.bx * b + Math.sin(now * .047) * shake; o.z += this.bz * b; o.y += Math.sin(now * .061) * shake; cam.quaternion.slerp(q0, k);
    const f = cam.fov + (c.fov - cam.fov) * k; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    /* nobody else may crowd the lens in a boss's entrance */
    if (this.star) { this.hid = true; for (const e of this.H.list) e.g.visible = e === this.star || Math.hypot(e.pos.x - o.x, e.pos.z - o.z) > 1.3 + e.K.wide; } return true;
  }
}
