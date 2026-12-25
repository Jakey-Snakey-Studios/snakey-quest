/* The staged scenes themselves: how a new story opens, the first time the snake answers, the shape outside the gate when the siege is won, somebody getting up off his knees, Varkas when a boss falls, the night by the fire, a place that has been saved, and the walk home at the end.
   cine.js plays the shots, lines.js has every word (OPENING, ENDING). The places are metres in the square: x to the east, z to the south, the gate at 0, -15. Each scene hands back exactly what the game needs, whether it was watched, skipped or could not be shown */
import * as THREE from 'three';
import { wrap, clamp, T } from './config.js';
import { pathOpen, openLine, rayWorld, setArea, field } from './arena.js';
import { data } from './areas.js';
import { kit } from './land.js';
import { play } from './audio.js';
import { KINDS } from './enemies.js';
import * as HERO from './hero.js';
import { SKY, skyTo } from './town.js';
import { ENDING } from './lines.js';
import * as LINES from './lines.js';
const D = Math.PI / 180, V = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion(), dir = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/* where the Captain stands, where Jakey comes from, and where the first foes climb in */
const CAPTAIN = [4.2, -4.6], FROM = [-1.7, 6.2], FIRST = [[-4.6, -13.6], [3.9, -13.7], [-8.5, -12.5]], POWER = 'Sword Sword And Shield Power Up';
/* the pale one: as tall as he is in the crypt */
const TALL = 3.7, PALE = [.2, -21.5];
/* the end: the way round the square, then the fire in the east corner, where the morning sun reaches the ground, and where he stands beside it. Her shadow is thrown from SHE, up the sun from him */
const ROUND = ['scout', 'sergeant', 'warden', 'gem', 'healer', 'sage', 'trader', 'smith', 'engineer'], FIRE = { x: 16.5, z: 8 }, REST = { x: 14.5, z: 9 }, SHE = { x: 11.8, z: 6.8 }, WARM = Math.atan2(FIRE.x - REST.x, FIRE.z - REST.z);
/* Varkas is only ever seen this clearly until the crypt. And who has to fall in each place before he shows himself there */
const FAINT = .62, FALLS = { king: 'forest', gravelord: 'village', golem: 'pass' };
/* what is looked at when a place has been saved. By a fire: [x, z, what the lens looks at x, y, z]. Along a road: { from, to, look, look2 } */
const SAVED = {
  forest: [{ from: [1.2, 1.9, 56], to: [.7, 2.4, 58.5], look: [0, 2.3, 70], look2: [0, 2.9, 70] }, [-42, 16, -45.5, 1, 12.6]],
  village: [{ from: [1.2, 2, 43.5], to: [.6, 2.8, 41], look: [-1.5, 1.5, 24], look2: [-1.5, 2.1, 24] }, [42, 6, 43, 3.6, -3]],
  pass: [[36, 37, 33, 1.2, 38], [4, -41, 4, 1.8, -58]],
};
export class Scenes {
  /* c: { G, P, H, Dn, CH, C, Q, BK, S3, R, L, cam, knight, goblin, quiet, credits } */
  constructor(c) { Object.assign(this, c); this.cn = c.Dn.cine; this.cn.G = c.G; this.due = null; this.cast = []; this.foes = []; this.walk = null; this.big = null; this.next = this.ghost = this.shut = null; this.shutT = this.lv = this.goal = 0; }
  /* ---------- the opening ---------- */
  /* a story begins: the opening is owed to this save and no other. The pale knight is fetched meanwhile, and nothing waits for him */
  expect(fresh) { this.due = fresh ? HERO.S : null; if (fresh && this.cn.may && this.legs === undefined) { try { this.legs = borrow(this.goblin, this.knight, 'run'); } catch (e) { console.warn('nobody runs', e); this.legs = null; } } if (this.cn.may && !HERO.S.flags.siege && !HERO.S.flags.saw_knight) this.fetch(); }
  /* the card is gone. then: what comes after it */
  open(area, then) { const own = this.due === HERO.S; this.due = null; if (own && area === 'town' && this.Q.on && this.cn.may && !HERO.S.flags.siege) this.first(then); else if (area === 'town' && this.Q.on && this.cn.may && HERO.S.quests.chome === 'on') this.home(); }
  first(then) {
    const { P, Q, CH, cn } = this;
    const town = () => { this.off(); for (const p of Q.people) p.g.visible = false; Q.person('captain', CAPTAIN[0], CAPTAIN[1], -.6, 'talk'); }, from = () => { P.pos.set(FROM[0], 0, FROM[1]); P.yaw = P.aim = dir(P.pos, { x: 0, z: 0 }); };
    const list = [
      /* high over the square: everybody for the doors, and one small knight standing still */
      { from: [8.5, 10.6, 12.2], to: [6.6, 8.8, 10.8], look: [0, 0, -4.4], look2: [.6, .8, -4.4], fov: 52, secs: 4.6, line: 'indoors', sound: ['droar', .4, { rate: .7 }], set: () => { town(); from(); this.blade(false); this.run(0, 8, -13.3, 20.4, -.7, 4.2); this.run(1, 2, 4.2, -20.4, 0, 4.2); } },
      { from: [1.7, 1.5, -2.7], to: [2.15, 1.52, -3.05], look: [4.2, 1.45, -4.6], fov: 36, secs: 3.4, line: 'bell', set: () => { town(); this.run(0, 2.5, -12, 13.5, -9.4, 3.8); } },
      /* he comes the other way. The one who runs goes past him */
      { from: [1, .95, -3.5], to: [.7, 1, -3], look: [-.5, 1, 3], look2: [0, 1.05, 0], fov: 42, secs: 3.1, line: 'you', set: () => { town(); from(); this.walk = [0, 0, 2.25]; this.run(1, 2.05, -5.2, 2.2, 6, 4.2); } },
      { from: [1.25, .85, -1.6], to: [1.05, .95, -1.35], look: [0, 1, 0], look2: [0, 1.2, 0], fov: 44, secs: 2.5, line: 'plan', sound: ['parry', .45, { rate: .75 }], set: () => { town(); this.walk = null; P.pos.set(0, 0, 0); P.yaw = P.aim = Math.PI; this.blade(true); P.sw = { clip: POWER, a: .15, b: 2.2, hit: 9, rate: .55, whole: true, kind: 'scene' }; P.swT = .15; } },
      /* over his shoulder, near enough to where his own camera stands */
      { from: [.95, 1.45, 2.8], to: [.7, 1.4, 2.4], look: [.2, 1, -5.5], fov: 50, secs: 2.8, sound: ['zmoan', .8], set: () => { town(); for (const p of Q.people) p.g.visible = false; this.blade(true); P.sw = null; P.pos.set(0, 0, 0); P.yaw = P.aim = Math.PI; this.climb(); } },
    ];
    cn.roll(list, { name: 'opening', yaw: Math.PI, back: .6, tick: (dt, q) => this.tick(dt, q), over: () => this.clear(), done: () => { P.pos.set(0, 0, 0); P.yaw = P.aim = Math.PI; P.root.rotation.y = P.yaw; CH.reset(0, 0, Math.PI); then?.(); } });
  }
  /* somebody makes for a door, as fast as armour lets him. They are the bodies of the people outside the town (finds.js dresses them again there): nobody with a name, because those are all captives tonight */
  run(i, x, z, u, w, v) {
    const { Q } = this, p = this.legs && Q.folk?.[i]; if (!p) return; p.a.run ||= p.mix.clipAction(this.legs.clip); p.o.traverse(m => { if (m.isMesh && m.material.userData.dye) m.material.userData.dye.value.set(i ? 0x5e7466 : 0x8a5a34); }); p.g.scale.set(i ? .9 : 1.02, i ? .94 : 1.02, i ? .9 : 1.02);
    p.x = x; p.z = z; p.yaw = p.home = Math.atan2(u - x, w - z); p.g.position.set(x, 0, z); p.g.rotation.y = p.yaw; p.g.visible = true; Q.pose(p, 'run', 0); p.a.run.time = i * .3; p.a.run.setEffectiveTimeScale(clamp(v / this.legs.v, .6, 1.9)); this.cast.push({ p, u, w, v });
  }
  /* the runners are gone, and stand still again for whoever uses them next */
  off() { for (const { p } of this.cast) { p.g.visible = false; p.a.run.stop(); p.now = ''; } this.cast.length = 0; }
  /* the first of them, at the foot of the wall. They stay for the fight */
  climb() { const { H } = this; if (this.foes.length) return; for (const [x, z] of FIRST) { const e = H.spawn(x, z, 'ghoul'); if (!e) continue; e.acting = true; e.loco = 'run'; e.a.run.setEffectiveTimeScale(.62); this.foes.push(e); } }
  blade(on) { if (this.P.sword) this.P.sword.visible = on; }
  tick(dt, q) {
    const { P, Q } = this; for (const c of this.cast) { const p = c.p; if (!p.g.visible) continue; p.mix.update(dt); const x = c.u - p.x, z = c.w - p.z, l = Math.hypot(x, z), m = Math.min(l, c.v * dt); if (l < .1) { p.g.visible = false; continue; } p.x += x / l * m; p.z += z / l * m; p.g.position.set(p.x, 0, p.z); }
    for (const p of Q.people) if (p.g.visible) p.mix.update(dt);
    if (this.walk) { const [x0, z0, v] = this.walk, x = x0 - P.pos.x, z = z0 - P.pos.z, l = Math.hypot(x, z), m = Math.min(l, v * dt); if (l > .02) { P.pos.x += x / l * m; P.pos.z += z / l * m; q.vx = x / l * v; q.vz = z / l * v; P.aim = Math.atan2(x, z); P.relaxed = true; } else if (this.mark) P.aim = dir(P.pos, this.mark); }
    if (this.face) this.turn(this.face, dt); if (this.guest) { this.guest.mix.update(dt); this.turn(this.guest, dt); } q.s?.live?.(dt, q);
    if (P.sw?.kind === 'scene') P.swT = Math.min(P.sw.b, P.swT + dt * P.sw.rate);
    for (const e of this.foes) { if (e.state !== 'chase') continue; const x = P.pos.x - e.pos.x, z = P.pos.z - e.pos.z, l = Math.hypot(x, z) || 1; e.yaw = Math.atan2(x, z); e.g.rotation.y = e.yaw; if (l > 6) { e.pos.x += x / l * 1.9 * dt; e.pos.z += z / l * 1.9 * dt; } }
  }
  /* somebody looks round at him */
  turn(p, dt) { p.yaw = wrap(p.yaw + wrap(dir(p, this.P.pos) - p.yaw) * (1 - Math.exp(-4 * dt))); p.g.rotation.y = p.yaw; }
  /* everything a scene borrowed goes back */
  clear() {
    const { P, Q, G } = this; this.blade(true); this.walk = null; if (P.sw?.kind === 'scene' && !P.scene) { P.sw = P.sw0 = null; } for (const e of this.foes) { e.acting = false; e.a.run?.setEffectiveTimeScale(1); } this.foes.length = 0; this.off();
    for (const p of Q.people) { if (!HERO.S.flags.siege || !G.safe) p.g.visible = false; } this.hide(); if (this.homing) { this.homing = false; this.shade(false); skyTo(null); this.leave(); this.face = this.mark = null; if (G.area === 'town') Q.townFolk(); }
  }
  /* ---------- the first time she is called ---------- */
  /* the world slows down while she comes up, looks at him, and turns on the rest. Only in a story that began with the opening */
  snake() {
    const { P, C, Q, cn } = this, S = HERO.S; if (!Q.on || !S.flags.taught || (S.round || 1) > 1 || S.flags.saw_snake || !cn.may || !C.out || !cn.rested /* right after another shot: the next time she is called, then */) return; S.flags.saw_snake = 1; const c = C.g.position, back = Math.atan2(P.pos.x - c.x, P.pos.z - c.z);
    /* low behind him, looking up past him at her */ const rise = () => { for (const w of [26, -26, 45, -45, 66, -66, 12]) for (const r of [2.7, 2.2]) { const a = back + w * D, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (cn.clear(P.pos, V1.set(x, .8, z))) return { from: [x, .8, z], to: [x - Math.sin(a) * .3, .95, z - Math.cos(a) * .3], look: [c.x + (P.pos.x - c.x) * .3, 1.7, c.z + (P.pos.z - c.z) * .3], look2: [c.x + (P.pos.x - c.x) * .3, 2.3, c.z + (P.pos.z - c.z) * .3] }; } return null; };
    /* from the side, the two of them */ const face = () => { const x0 = (P.pos.x + c.x) / 2, z0 = (P.pos.z + c.z) / 2; for (const r of [5, 4.2, 3.6]) for (const w of [84, -84, 62, -62, 108, -108]) { const a = back + w * D, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (cn.clear(P.pos, V1.set(x, 1.4, z))) return { from: [x, 1.4, z], to: [x - Math.sin(a) * .35, 1.45, z - Math.cos(a) * .35], look: [x0, 1.75, z0] }; } return null; };
    cn.roll([{ view: rise, open: true, fov: 58, secs: 1.25, slow: .62, stay: true }, { view: face, open: true, fov: 52, secs: 1.45, slow: .5, stay: true }], { name: 'snake', back: .5, yaw: this.CH.yaw, done: () => { if (C.out) { C.wait = 0; C.life = Math.max(C.life, T.snakeTime); } } });
  }
  /* which way she looks while that goes on: at him. Null: the way he faces, as always */
  gaze() { const q = this.cn.shot, { C, P } = this; if (!q?.list || q.o.name !== 'snake') return null; C.wait = Math.max(C.wait, .2); return dir(C.g.position, P.pos); }
  /* ---------- outside the gate ---------- */
  /* a plain copy of the last boss: nothing that fights, and nothing the rest of the game can see */
  /* how: 'pale' stands outside the gate, 'ghost' can be seen through and throws no shadow. Only one of him is ever there */
  async fetch(how = 'pale') {
    this.look = how; if (this.big?.how === how || this.coming) return; this.free(); this.coming = true; try {
      const g = await this.L.loadAsync('assets/chars/f_demon.glb'), o = g.scene, box = new THREE.Box3().setFromObject(o, true), w = new THREE.Group(); o.scale.multiplyScalar(TALL / (box.max.y - box.min.y)); w.add(o); w.position.set(PALE[0], 0, PALE[1]); const mats = [], under = [];
      o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const k = m.material; k.metalness = 0; k.transparent = false; k.depthWrite = true; k.color.multiply(new THREE.Color(0xb4bcdc)).multiplyScalar(3.6); if (k.map) { k.emissive.set(0xb4c4f0); k.emissiveMap = k.map; k.emissiveIntensity = .35; }
        /* first only how far away he is, then the picture of him over that: otherwise his back would show through his chest */ if (how === 'ghost') { m.castShadow = m.receiveShadow = false; k.emissiveIntensity = .7; k.transparent = true; k.opacity = 0; mats.push(k); under.push(m); } });
      for (const m of under) { const d = m.clone(); d.material = m.material.clone(); d.material.colorWrite = false; d.renderOrder = 5; m.renderOrder = 5.1; m.parent.add(d); }
      const mix = new THREE.AnimationMixer(o), idle = g.animations.find(a => a.name === 'idle'); if (idle) mix.clipAction(idle).play(); mix.update(.5); w.visible = false; this.S3.add(w); this.R.compile(w, this.cam, this.S3); o.traverse(m => { if (m.isMesh) for (const k of ['map', 'normalMap']) if (m.material[k]) this.R.initTexture(m.material[k]); }); this.big = { w, mix, mats, how };
    } catch (e) { console.warn('nobody at the gate', e); } this.coming = false; /* he was wanted another way, or not at all, before he came */ if (this.look !== how) { this.free(); if (this.look) this.fetch(this.look); }
  }
  hide() { if (this.big) this.big.w.visible = false; this.lv = this.goal = 0; }
  free() { const b = this.big; if (!b) return; this.S3.remove(b.w); this.big = null; b.w.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); for (const k of ['map', 'normalMap', 'specularColorMap', 'specularIntensityMap']) m.material[k]?.dispose(); m.material.dispose(); }); }
  /* the siege is won and the gate goes up. Somebody very tall is standing there. Then nobody is */
  pale() {
    const { P, Q, cn, big } = this, S = HERO.S; if (big?.how !== 'pale' || !Q.on || (S.round || 1) > 1 || S.flags.saw_knight || !cn.may) return; const yaw = dir(P.pos, { x: PALE[0], z: PALE[1] });
    /* through the arch, from inside, with Jakey out of the way */ const gate = () => { for (const x of [1.1, -1.1, 0, 1.9, -1.9]) { const u = PALE[0] - x, w = PALE[1] + 9.6, l = Math.hypot(u, w), px = P.pos.x - x, pz = P.pos.z + 9.6, a = (px * u + pz * w) / l; if (a > -.8 && a < l && Math.abs(px * w - pz * u) / l < .9) continue; return { from: [x, 1.35, -9.6], to: [x * .8, 1.5, -10.2], look: [PALE[0], 1.95, PALE[1]] }; } return null; };
    const face = () => { for (const w of [24, -24, 44, -44, 8]) { const a = yaw + w * D, x = P.pos.x + Math.sin(a) * 2.1, z = P.pos.z + Math.cos(a) * 2.1; if (cn.clear(P.pos, V1.set(x, 1.25, z))) return { from: [x, 1.25, z], to: [x - Math.sin(a) * .15, 1.25, z - Math.cos(a) * .15], look: [P.pos.x, 1.15, P.pos.z] }; } return null; };
    /* he is never needed again, whether this was seen or could not be shown */ const free = () => { if (this.big === big) this.free(); };
    if (!gate()) return; S.flags.saw_knight = 1; cn.roll([{ view: gate, open: true, fov: 38, secs: 3.4, sound: ['door', .8, { rate: .6 }], set: () => { big.w.visible = true; } }, { view: face, fov: 34, secs: 1.3 }, { view: gate, open: true, fov: 38, secs: 1.9, set: () => { big.w.visible = false; } }], { name: 'pale', yaw, back: .8, tick: dt => { big.mix.update(dt); for (const p of Q.people) if (p.g.visible) p.mix.update(dt); }, over: free, done: free });
  }
  /* ---------- once a frame, in real time: what is waiting for its moment ---------- */
  frame(dt) {
    const { G, Q, P, cn } = this, on = Q.on, S = HERO.S; if (G.title) { if (this.place) { this.place = ''; this.next = this.ghost = this.shut = null; this.hide(); this.C.grow(0); } return; }
    /* somewhere else now: he is fetched while the card is still up, or let go of, and she is as big as she has become */
    if (G.area !== this.place || on !== this.was) { /* he left before the last look at the place he saved: the words are not lost */ if (this.shut && on && this.was && G.area !== this.shut && !S.flags['shut_' + this.shut]) { S.flags['shut_' + this.shut] = 1; const l = LINES.CHAPTER?.close?.[this.shut]; if (l) this.speak([l]); } this.place = G.area; this.was = on; this.shut = null; if (this.ghost) { this.ghost = null; this.hide(); } this.C.grow(this.saved); if (this.haunted) this.fetch('ghost'); else if (this.look === 'ghost') { this.look = ''; this.free(); } }
    const n = this.next; if (n) { if (!on) this.next = null; else if (G.area !== n.area || P.dead) { this.next = null; this.speak(n.l); } else if (G.mode === 'play' && (n.t -= dt) <= 0) { this.next = null; if (!this.visit(n.l)) this.speak(n.l); } }
    if (G.mode !== 'play' || G.panel) return; if (this.ghost) this.wait(dt); if (!on || cn.shot || cn.who || this.next || P.dead || !cn.may) return;
    if (this.shut && (this.shutT -= dt) <= 0 && cn.rested && this.quietNow()) { const a = this.shut; this.shut = null; this.close(a); return; }
    if (G.area === 'town' && G.safe && S.flags.king && !S.flags.saw_fire && !Q.watch && (S.round || 1) < 2 && Q.chapter < 2 && (T.cine ?? 1) > 0 && cn.rested && cn.ripe) this.fireside();
  }
  /* how many places he has saved, for her: the one where he has only just won counts */
  get saved() { const S = HERO.S; return !this.Q.on ? 0 : (S.round || 1) > 1 ? 3 : (S.flags.king ? 1 : 0) + (S.camps['The Chapel'] ? 1 : 0) + (S.camps['The Old Bridge'] ? 1 : 0); }
  /* is there still a moment here for Varkas to be seen in? */
  get haunted() { const S = HERO.S, a = this.G.area; if (!this.Q.on || !this.cn.may || (S.round || 1) > 1 || !data(a)) return false; const last = data(a).CAMPS.find(c => c.last); return a === 'crypt' ? data(a).CAMPS.some(c => !c.last && !S.camps[c.name]) : !!last && !S.camps[last.name]; }
  /* nobody to fight, nothing going on: a good moment to look round */
  quietNow() { const { G, Q, P, H, cn } = this; if (!cn.ripe || G.fight || Q.trial || Q.boss || P.sw || P.chargeT) return false; for (const e of H.list) if (e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 24) return false; return true; }
  speak(l) { for (const [who, line] of l) this.G.say?.(line, who); }
  /* ---------- Varkas ---------- */
  /* story.js asks this before it says the lines of a moment. True: they are said here, in a scene, or as they are if it cannot be shown. l = [who, line], ... */
  staged(id, l) {
    const { Q, G, cn } = this, S = HERO.S; if (!Q.on || !cn.may || (S.round || 1) > 1) return false; if (/^seal/.test(id)) { this.haunt(); return false; } if (FALLS[id] !== G.area) return false;
    if ((T.cine ?? 1) > 0) { this.shut = G.area; this.shutT = 5; if (this.L) kit(this.L, 'areas/common').catch(() => {}); } if (!((T.cine ?? 1) > 0) || S.flags['saw_' + id] || this.big?.how !== 'ghost') return false; S.flags['saw_' + id] = 1; this.next = { l, area: G.area, t: 2.2 }; return true;
  }
  /* he comes and goes by himself: how much of him there is */
  thin(dt) { const b = this.big; if (!b) return; this.lv += clamp(this.goal - this.lv, -dt / .9, dt / .9); for (const m of b.mats) m.opacity = FAINT * this.lv; b.w.visible = this.lv > .01; b.mix.update(dt); }
  stand(x, z) { const { big, P } = this; big.w.position.set(x, 0, z); big.w.rotation.y = Math.atan2(P.pos.x - x, P.pos.z - z); this.lv = 0; this.goal = 1; }
  /* he stands in front of Jakey and says what he has come to say. About eight seconds. False: he cannot be shown, and nothing was said */
  visit(l) {
    const { P, CH, cn } = this; if (this.big?.how !== 'ghost' || P.dead || cn.shot || cn.who || cn.queue || !((T.cine ?? 1) > 0)) return false; this.ghost = null; let g = null, begun = false; /* he can be seen here, so he is more than a voice */ const said = l.map(([who, line]) => [who === LINES.VOICE ? LINES.PALE : who, line]);
    const spot = () => { for (const r of [6.6, 5.6, 4.8]) for (const w of [0, .3, -.3, .6, -.6, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.8]) { const a = CH.yaw + w, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (!pathOpen(x, z, x, z, .8) || !openLine(P.pos.x, P.pos.z, x, z, .7)) continue; g = { x, z }; if (wide()) return; g = null; } };
    /* past Jakey's shoulder */ const wide = () => { if (!g) return null; const back = dir(g, P.pos); for (const w of [22, -22, 38, -38, 60, -60]) for (const r of [2.4, 1.8]) { const a = back + w * D, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; V1.set(x, 1.5, z); if (cn.clear(P.pos, V1) && cn.clear(g, V1)) return { from: [x, 1.5, z], to: [x - Math.sin(back) * .35, 1.45, z - Math.cos(back) * .35], look: [g.x, 1.75, g.z], look2: [g.x, 1.9, g.z] }; } return null; };
    /* from low down, near him */ const near = () => { if (!g) return null; const to = dir(g, P.pos); for (const w of [16, -16, 32, -32, 0]) for (const r of [3.5, 2.9]) { const a = to + w * D, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (cn.clear(g, V1.set(x, 1, z))) return { from: [x, 1, z], to: [x - Math.sin(a) * .35, .95, z - Math.cos(a) * .35], look: [g.x, 2.6, g.z], look2: [g.x, 2.75, g.z] }; } return null; };
    const list = [{ view: wide, fov: 46, secs: 3.3, line: said[0], sound: ['droar', .3, { rate: .5 }], set: () => { begun = true; spot(); if (g) this.stand(g.x, g.z); } }, { view: near, fov: 42, secs: 2.9, line: said[1] }, { view: wide, fov: 46, secs: 2.2, whole: true, live: (dt, q) => { if (q.t > .5) this.goal = 0; } }];
    cn.roll(list, { name: 'varkas', yaw: CH.yaw, back: .7, tick: (dt, q) => { this.thin(dt); if (g) P.aim = dir(P.pos, g); q.s?.live?.(dt, q); }, over: () => { this.hide(); if (!begun) { begun = true; this.speak(l); } }, done: () => { this.hide(); this.look = ''; this.free(); if (!begun) this.speak(l); } }); return true;
  }
  /* a seal breaks: he stands at the far end of the room for a few seconds, while the story says his line. The camera stays with Jakey */
  haunt() {
    const { P, CH, big } = this; if (big?.how !== 'ghost') return; let best = 4.5, at = null; for (const wide of [7, 39]) { for (let i = -wide; i <= wide; i++) { const a = CH.yaw + i * .08, s = Math.sin(a), c = Math.cos(a), d = Math.min(11.5, rayWorld(P.pos.x, P.pos.z, s, c, 17, .7).t - 1.4), k = d - Math.abs(i) * .2, x = P.pos.x + s * d, z = P.pos.z + c * d; if (k > best && pathOpen(x, z, x, z, .7)) { best = k; at = [x, z]; } } if (at) break; } if (!at) return; /* the crypt is dark: he gives off a light of his own there */ for (const m of big.mats) m.emissiveIntensity = 2.4; this.stand(...at); this.ghost = { t: 6.5 }; play('droar', .3, { rate: .5 });
  }
  /* gone after a while, or as soon as Jakey comes near. No longer needed after the last seal */
  wait(dt) {
    const h = this.ghost, { big, P } = this; if (!big) { this.ghost = null; return; } const p = big.w.position; if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 4.5) h.t = Math.min(h.t, 0); big.w.rotation.y = dir(p, P.pos); this.goal = (h.t -= dt) > 0 ? 1 : 0; this.thin(dt); if (h.t < 0 && this.lv <= 0) { this.ghost = null; this.hide(); if (!this.haunted) { this.look = ''; this.free(); } }
  }
  /* ---------- a place is saved ---------- */
  /* a few seconds after its last boss: fires, torches and lanterns, and nobody left who means harm. The clutter of the camps is gone from here on */
  close(area) {
    const { cn } = this, S = HERO.S; if (S.flags['shut_' + area]) return; S.flags['shut_' + area] = 1; HERO.save(); const a = data(area).AREA, line = LINES.CHAPTER?.close?.[area];
    /* somewhere round the fire with a clear view, best from the side across from what is looked at */ const by = ([x, z, u, h, w]) => { const back = Math.atan2(x - u, z - w); for (const r of [8.5, 7, 5.6, 4.4]) for (const n of [0, 20, -20, 42, -42, 66, -66, 95, -95]) { const b = back + n * D, X = x + Math.sin(b) * r, Z = z + Math.cos(b) * r; if (cn.clear({ x, z }, V1.set(X, 1.9, Z)) && cn.clear({ x, z }, V1.set(X - Math.sin(b) * .8, 2.9, Z - Math.cos(b) * .8))) return { from: [X, 1.9, Z], to: [X - Math.sin(b) * .8, 2.9, Z - Math.cos(b) * .8], look: [u, h, w], look2: [u, h + .3, w] }; } return null; };
    cn.roll(SAVED[area].map((q, i) => ({ open: true, fov: 50, secs: 2.8, line: i ? undefined : line, view: () => Array.isArray(q) ? by(q) : q, set: i ? undefined : () => { if (a.setSaved?.(true)) setArea(a); } })), { name: 'saved', cut: true, tick: dt => { for (const l of [this.Q.people, this.Q.folk || []]) for (const p of l) if (p.g.visible) p.mix.update(dt); } });
  }
  /* ---------- the first night home after the king ---------- */
  /* he sits by the fire, she comes up beside him, and there is a gold ring on her that was not there before. About twelve seconds */
  fireside() {
    const { P, CH, C, cn } = this, S = HERO.S, W = LINES.CHAPTER?.fire || [], n = this.saved; S.flags.saw_fire = 1; HERO.save(); let up = 0, shown = false;
    const lens = { x: 18.4, z: 7.1 }, away = dir(lens, REST); let at = { x: 12.2, z: 10.2 }; find: for (const r of [2.7, 3.2, 2.3]) for (const w of [0, .3, -.3, .6, -.6, .9, -.9]) { const a = away + w, x = REST.x + Math.sin(a) * r, z = REST.z + Math.cos(a) * r; if (pathOpen(x, z, x, z, .8) && openLine(REST.x, REST.z, x, z, .7)) { at = { x, z }; break find; } }
    const mx = (at.x + REST.x) / 2, mz = (at.z + REST.z) / 2, rest = () => { this.walk = null; this.mark = at; P.pos.set(REST.x, 0, REST.z); P.sw = null; }, her = () => { C.g.position.set(at.x, -3.1 * (1 - up) ** 2, at.z); };
    const side = () => { for (const r of [5.8, 5, 4.2]) for (const w of [90, -90, 65, -65, 115, -115]) { const a = away + w * D, x = mx + Math.sin(a) * r, z = mz + Math.cos(a) * r; if (cn.clear(REST, V1.set(x, 1.5, z)) && cn.clear(at, V1)) return { from: [x, 1.5, z], to: [x - Math.sin(a) * .4, 1.65, z - Math.cos(a) * .4], look: [mx, 2.2, mz], look2: [(mx + at.x) / 2, 2.75, (mz + at.z) / 2] }; } return null; };
    cn.roll([
      { from: [18.4, 1.2, 7.1], to: [18.2, 1.25, 7], look: [REST.x, 1.15, REST.z], fov: 42, secs: 2.6, set: () => { shown = true; C.clear(); C.grow(Math.max(0, n - 1)); this.blade(false); P.pos.set(11.6, 0, 10.6); P.sw = null; P.yaw = P.aim = dir(P.pos, REST); this.walk = [REST.x, REST.z, 1.55]; this.mark = FIRE; } },
      { from: [18.4, 1.3, 7.1], to: [18.2, 1.45, 7.05], look: [mx, 1.3, mz], look2: [mx, 1.75, mz], fov: 46, secs: 3.6, whole: true, line: W[0], sound: ['hiss', .35, { rate: .75 }], set: () => { rest(); up = 0; C.g.rotation.y = dir(at, REST); C.g.children[0].position.z = 0; her(); C.g.visible = C.hole.visible = true; C.hole.position.set(at.x, .02, at.z); C.hole.material.opacity = 1; C.go('sway', 0); C.mix.update(0); }, live: dt => { up = Math.min(1, up + dt / 1.5); her(); } },
      { view: side, open: true, fov: 44, secs: 4, whole: true, line: W[1], set: () => { rest(); up = 1; her(); }, live: (dt, q) => C.grow(Math.max(0, n - 1) + clamp((q.t - .3) / 1.6, 0, 1) * Math.min(1, n)) },
    ], { name: 'fire', yaw: WARM, cut: true, tick: (dt, q) => { this.tick(dt, q); C.mix.update(dt); }, over: () => { this.walk = this.mark = null; this.blade(true); if (shown) C.clear(); C.grow(n); }, done: () => { if (!shown) return; P.pos.set(REST.x, 0, REST.z); P.vel.set(0, 0, 0); P.yaw = P.aim = WARM; P.root.rotation.y = WARM; CH.reset(REST.x, REST.z, WARM); } });
  }
  /* ---------- a captive is freed ---------- */
  /* he steps in, the other one gets up in his own time and turns to him, and only then the page opens. then: opens it */
  rescue(p, then) {
    const { P, Q, G, BK, cn } = this, open = () => { if (G.mode !== 'play') return; Q.pose(p, Q.restOf(p), .35); then(); cn.met('Free Him', G, Q, BK.page); }; if (!cn.may) { Q.pose(p, Q.restOf(p)); then(); return; }
    const x = p.x - P.pos.x, z = p.z - P.pos.z, l = Math.hypot(x, z) || 1, yaw = Math.atan2(x, z), long = p.a.rise ? p.a.rise.getClip().duration : 1.3; let go = clamp(l - 1.25, 0, 1.1); if (go && !pathOpen(P.pos.x, P.pos.z, P.pos.x + x / l * go, P.pos.z + z / l * go)) go = 0; const u = P.pos.x + x / l * go, w = P.pos.z + z / l * go, x0 = (u + p.x) / 2, z0 = (w + p.z) / 2, was = Math.sin(this.CH.yaw - yaw) < 0 ? 1 : -1;
    const view = () => { for (const r of [2.9, 2.4, 2]) for (const n of [78, 100, 55, 125]) for (const k of [was, -was]) { const a = yaw + k * n * D, X = x0 + Math.sin(a) * r, Z = z0 + Math.cos(a) * r; V1.set(X, 1.3, Z); if (field) V1.y = Math.max(V1.y, field.h(X, Z) + .36); if (cn.clear(P.pos, V1) && cn.clear(p, V1)) return { from: [X, 1.3, Z], to: [X - Math.sin(a) * .3, 1.35, Z - Math.cos(a) * .3], look: [x0, .85, z0], look2: [x0, 1.15, z0] }; } return null; };
    cn.roll([{ view, open: true, fov: 44, secs: clamp(long + .4, 2, 3.4), stay: true, whole: true }], { name: 'rescue', yaw, tick: (dt, q) => { p.mix.update(dt); if (go > .01) { const m = Math.min(go, 1.7 * dt); go -= m; P.pos.x += x / l * m; P.pos.z += z / l * m; q.vx = x / l * 1.7; q.vz = z / l * 1.7; } P.aim = yaw; if (q.t > q.s.secs * .55) { p.yaw = wrap(p.yaw + wrap(yaw + Math.PI - p.yaw) * (1 - Math.exp(-4 * dt))); p.g.rotation.y = p.yaw; } }, done: open });
  }
  /* ---------- the way home ---------- */
  /* In at the gate in the morning, past everybody he brought back, to a fire. This takes the place of the last talk with the Captain: Q.homecoming() hands over what the last quest gives, once, when this is over, whether it was watched, skipped or could not be shown.
     Left half way (the title, the page closed), the quest is still open, and it begins again the next time he is in the town. Called from the Captain's page it is only shown, and gives nothing */
  home(tries = 40) {
    const { P, Q, G, CH, cn, C } = this, S = HERO.S, E = ENDING; if (G.area !== 'town' || !Q.on) return; /* the Captain's page is still closing */ if (G.mode === 'book' || cn.who || cn.shot) { if (tries) setTimeout(() => this.home(tries - 1), 80); return; }
    this.quiet?.(true); this.homing = true; const by = id => Q.people.find(p => p.id === id), morrow = S.choice?.morrow === 'spared' && Q.folk?.[3], says = id => [Q.favWho(id), id === 'gem' && S.choice?.stone === 'snake' ? E.gemSnake : E.people[id][S.favours?.[id] ? 0 : 1]];
    const place = (x, z, yaw) => { P.pos.set(x, 0, z); P.yaw = P.aim = yaw; P.sw = null; }, walk = (x, z, u, w, v) => { place(x, z, Math.atan2(u - x, w - z)); this.walk = [u, w, v]; };
    /* everybody at his own place, and only the one he passes speaks */ const fresh = () => { if (this.face) Q.pose(this.face, this.face.rest || 'idle', 0); this.face = this.mark = this.walk = null; this.leave(); this.blade(false); };
    const past = (id, line, secs) => ({ open: true, fov: 38, secs, line, set: fresh, view: () => { const p = by(id), v = p?.g.visible && this.pass(p); if (!v) return null; this.face = p; Q.pose(p, 'talk', 0); return v; } });
    const list = [
      /* the open gate with the sun behind it, and somebody small coming through */
      { open: true, from: [1.4, 1.15, -9.7], to: [1.1, 1.2, -10.1], look: [0, 1.6, -17], look2: [0, 1.25, -15], fov: 42, secs: 5.2, line: E.gate, sound: ['door', .5, { rate: .6 }], set: () => { fresh(); Q.townFolk(); for (const p of Q.people) if (p.mark) p.mark.visible = false; skyTo(SKY.townDawn, 0); G.safe = true; G.lift = 1; walk(0, -20.6, 0, -11.8, 1.7); } },
      /* whoever keeps the gate now, or nobody */
      { open: true, from: [.6, 1.35, -10.6], to: [.5, 1.35, -10.75], look: [.8, 1.2, -14], fov: 44, secs: 4.4, line: morrow ? E.spared : [Q.favWho(S.flags.free_sergeant ? 'sergeant' : 'captain'), E.ended], set: () => { fresh(); walk(-.5, -16.8, -.5, -13.5, 1.7); if (morrow) { this.come(morrow, 2.3, -13.6); this.mark = morrow; } else this.mark = { x: 0, z: -20 }; } },
      past('captain', E.captain, 4.2), ...ROUND.filter(id => S.flags['free_' + id]).map(id => past(id, says(id), 3.3)),
      /* over the flames, as he comes to the fire */
      { from: [18.4, 1.2, 7.1], to: [18.2, 1.25, 7], look: [REST.x, 1.15, REST.z], fov: 42, secs: 4.4, line: S.flags.free_sage ? E.fire : E.fireAlone, set: () => { fresh(); walk(11.6, 10.6, REST.x, REST.z, 1.55); this.mark = FIRE; } },
      /* from above: her shadow comes over the stones and settles round him */
      { from: [17.6, 4.9, 12.3], to: [17.2, 4.6, 12], look: [14.4, .3, 9.2], fov: 46, secs: 6.2, whole: true, line: S.choice?.stone === 'snake' ? E.humming : E.settle, set: () => { fresh(); place(REST.x, REST.z, WARM); this.up = 0; this.shade(true); }, live: dt => { this.up = Math.min(1, this.up + dt / 3); C.g.position.y = -3.1 * (1 - this.up) ** 2; } },
      /* something far away answers her, and he turns his head */
      { from: [15.3, 1.05, 6.9], to: [15.25, 1.05, 6.95], look: [REST.x, 1.25, REST.z], fov: 38, secs: 2.8, sound: ['hiss', .16, { rate: .5, vary: 0, pan: -.5, delay: .7 }], set: () => place(REST.x, REST.z, WARM), live: (dt, q) => { if (q.t > 1.6) P.aim = Math.PI; } },
      { from: [15.25, 1.05, 6.95], to: [15.15, 1.08, 7.1], look: [REST.x, 1.25, REST.z], fov: 38, secs: 3, line: E.answer },
      /* and the whole town in the morning */
      { open: true, from: [1.5, 9.5, -7.5], to: [-1.5, 12.5, -10.5], look: [15, .5, 9.5], look2: [13, 1, 7.5], fov: 44, secs: 5.4, set: () => { place(REST.x, REST.z, WARM); } },
    ];
    cn.roll(list, { name: 'home', yaw: WARM, cut: true, hush: true, song: 'ending', tick: (dt, q) => { this.tick(dt, q); if (this.dark) { C.mix.update(dt); C.g.updateMatrixWorld(true); } }, over: () => this.clear(), done: () => { /* not shown at all: nothing was borrowed */ this.homing = false; place(REST.x, REST.z, WARM); P.vel.set(0, 0, 0); P.root.rotation.y = WARM; CH.reset(REST.x, REST.z, WARM); Q.homecoming(); this.credits?.(); } });
  }
  /* he goes by in front of somebody who stands at his own place: from where to where, and a spot for the lens that sees them both. Null: no room for it */
  pass(p) {
    const { P, Q, cn } = this, off = (o, a, b) => { const x = b[0] - a[0], z = b[1] - a[1], k = clamp(((o.x - a[0]) * x + (o.z - a[1]) * z) / (x * x + z * z || 1), 0, 1); return Math.hypot(o.x - a[0] - x * k, o.z - a[1] - z * k); };
    for (const n of [0, 25, -25, 50, -50, 80, -80]) for (const k of [1, -1]) for (const d of [1.9, 1.5, 2.4]) for (const l of [5.4, 3.6, 2]) {
      const a = p.home + n * D, s = Math.sin(a), c = Math.cos(a), at = (u, w) => [p.x + s * w + c * u * k, p.z + c * w - s * u * k], A = at(.9 - l, d), B = at(.9, d), F = at(2.6, d + 1.1), T2 = at(2.35, d + 1), L = at(-.3, .8);
      if (!pathOpen(A[0], A[1], A[0], A[1]) || !pathOpen(A[0], A[1], B[0], B[1]) || !cn.clear(p, V1.set(F[0], 1.45, F[1])) || !cn.clear({ x: B[0], z: B[1] }, V1) || Q.people.some(o => o !== p && o.g.visible && (off(o, A, B) < .7 || off(o, F, [p.x, p.z]) < .6))) continue;
      P.pos.set(A[0], 0, A[1]); P.yaw = P.aim = Math.atan2(B[0] - A[0], B[1] - A[1]); this.walk = [B[0], B[1], 1.65]; this.mark = p; return { from: [F[0], 1.45, F[1]], to: [T2[0], 1.42, T2[1]], look: [L[0], 1.25, L[1]] };
    } return null;
  }
  /* Morrow at the gate: one of the bodies of the people outside the town, dressed as he is at the grave. Gone again with the shot */
  come(p, x, z) { p.o.traverse(m => { if (m.isMesh && m.material.userData.dye) m.material.userData.dye.value.set(0x4a5a78); }); p.g.scale.set(1.08, 1.06, 1.08); p.rest = 'idle'; p.rate = .9; p.off = 0; p.x = x; p.z = z; p.yaw = p.home = dir(p, { x: 0, z: -11 }); p.g.position.set(x, 0, z); p.g.rotation.y = p.yaw; p.now = ''; this.Q.pose(p, 'talk', 0); p.g.visible = true; this.guest = p; }
  leave() { if (this.guest) this.guest.g.visible = false; this.guest = null; }
  /* her shadow and nothing else of her: the snake herself stands up the sun from him, and only the light can see her */
  shade(on) {
    const { C } = this; if (on === !!this.dark || !C.mats) return; if (on) { C.clear(); this.dark = C.mats.map(m => [m, m.colorWrite, m.depthWrite]); for (const m of C.mats) m.colorWrite = m.depthWrite = false; C.g.position.set(SHE.x, -3.1, SHE.z); C.g.rotation.y = dir(SHE, REST); C.g.children[0].position.z = 0; C.g.visible = true; C.go('sway', 0); C.mix.update(0); }
    else { for (const [m, c, d] of this.dark) { m.colorWrite = c; m.depthWrite = d; } this.dark = null; C.clear(); }
  }
}
const V1 = V();
/* The townsfolk have no run of their own, and the goblin wears a plain human one. Both hang on the same kind of skeleton, so each bone turns away from its rest exactly as the goblin's does. Gives the clip, and how fast it goes over the ground */
function borrow(from, to, name) {
  const clip = from.animations.find(c => c.name === name), HIPS = 'mixamorig_Hips', bones = g => { g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene, true), l = [], h = g.scene.getObjectByName(HIPS); h.traverse(o => { if (o.isBone) l.push({ n: o.name, up: o.parent.name, loc: o.quaternion.clone(), p: o.position.clone(), w: o.getWorldQuaternion(Q4()) }); }); return { l, by: new Map(l.map(b => [b.n, b])), root: h.parent.getWorldQuaternion(Q4()), hips: h.getWorldPosition(V()).y / (box.max.y - box.min.y) }; };
  const A = bones(from), B = bones(to), turn = new Map(), N = Math.max(2, Math.round(clip.duration * 30) + 1), times = new Float32Array(N), out = new Map(B.l.map(b => [b.n, new Float32Array(N * 4)])), hip = new Float32Array(N * 3); let lift = null; for (const t of clip.tracks) { const [b, k] = t.name.split('.'); if (k === 'quaternion') turn.set(b, t.createInterpolant()); else if (k === 'position' && b === HIPS) lift = t.createInterpolant(); }
  const ha = A.by.get(HIPS), hb = B.by.get(HIPS), ratio = hb.p.length() / ha.p.length(), toes = B.l.filter(b => /ToeBase$/.test(b.n)).map(b => b.n), W = new Map(), X = new Map(), Y = new Map(), last = new Map(), v = V(), rest = new Map(); /* height of each toe above the hips' own root, standing */
  for (const b of B.l) rest.set(b.n, (rest.get(b.up) || 0) + v.copy(b.p).applyQuaternion(B.by.get(b.up)?.w || B.root).y); const floor = Math.min(...toes.map(n => rest.get(n))); let low = 1e9;
  for (let i = 0; i < N; i++) {
    const t = times[i] = clip.duration * i / (N - 1); for (const b of A.l) { const q = Q4(); if (turn.has(b.n)) q.fromArray(turn.get(b.n).evaluate(t)); else q.copy(b.loc); W.set(b.n, q.premultiply(W.get(b.up) && b.n !== HIPS ? W.get(b.up) : A.root)); }
    const at = lift ? v.fromArray(lift.evaluate(t)).multiplyScalar(ratio) : v.copy(hb.p); at.toArray(hip, i * 3); let h0 = v.applyQuaternion(B.root).y;
    for (const b of B.l) { const top = b.n === HIPS, par = top ? B.root : X.get(b.up), s = A.by.get(b.n), w = s ? W.get(b.n).clone().multiply(Q4().copy(s.w).invert()).multiply(b.w) : par.clone().multiply(b.loc); X.set(b.n, w); Y.set(b.n, top ? h0 : Y.get(b.up) + v.copy(b.p).applyQuaternion(par).y); const q = Q4().copy(par).invert().multiply(w), o = last.get(b.n); if (o && o.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last.set(b.n, q); q.toArray(out.get(b.n), i * 4); }
    for (const n of toes) low = Math.min(low, Y.get(n));
  }
  v.set(0, floor - low, 0).applyQuaternion(Q4().copy(B.root).invert()); for (let i = 0; i < N; i++) { hip[i * 3] += v.x; hip[i * 3 + 1] += v.y; hip[i * 3 + 2] += v.z; }
  const tr = B.l.map(b => new THREE.QuaternionKeyframeTrack(b.n + '.quaternion', times, out.get(b.n))); tr.push(new THREE.VectorKeyframeTrack(HIPS + '.position', times, hip)); return { clip: new THREE.AnimationClip(name, clip.duration, tr), v: KINDS.goblin.run[0] * B.hips * 1.86 / (A.hips * KINDS.goblin.tall) };
}
