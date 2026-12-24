import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { T, DEF, PANEL, saveTune, clamp, wrap, damp } from './config.js';
import { town } from './town.js';
import { flowTo, openLine, pathOpen, wayRound, setArea } from './arena.js';
import { I, poll } from './input.js';
import { forest, CAMPS, HOME, GATE } from './forest.js';
import { Cobra } from './cobra.js';
import { seeFrom } from './see.js';
import { initAudio, resume, silent, play, ambience, slowSound } from './audio.js';
import { Director } from './exec.js';
import { FX } from './fx.js';
import { Player, SWINGS, MOVES } from './player.js';
import { Magic } from './magic.js';
import { Chase } from './chase.js';
import { Horde, KINDS } from './enemies.js';
import { loadLight, lighten, detail } from './light.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, qs = new URLSearchParams(location.search);
const R = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; document.body.prepend(R.domElement);
let sunT = 0; const S = new THREE.Scene(); S.add(new THREE.HemisphereLight(0x8ea8ea, 0x4a3024, .95)); /* low evening sun from behind the castle, on the left */ const sun = new THREE.DirectionalLight(0xff8a40, 6.4), SD = V(-20, 23, -37); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 100 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; S.add(sun, sun.target);
const cam = new THREE.PerspectiveCamera(20, 16 / 9, 5, 90), FOV = 2 * Math.atan(Math.tan(17.5 * D2R) * 9 / 16) / D2R;
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.setSize(w, h); cam.aspect = w / h; if (qs.get('view') !== 'top') { cam.near = .1; cam.far = 120; cam.updateProjectionMatrix(); return; } cam.fov = cam.aspect >= 16 / 9 ? FOV : 2 * Math.atan(Math.tan(17.5 * D2R) / cam.aspect) / D2R; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
const fx = new FX(S), mg = new Magic(S, fx, cam), CH = qs.get('view') === 'top' ? null : new Chase(cam), CAP = +qs.get('cap') || 0;
const G = { mode: 'load', t: 0, kills: 0, byMagic: 0, bySword: 0, shots: 0, hits: 0, swings: 0, cuts: 0, novas: 0, trauma: 0, stop: 0, spawnT: 0, slow: 1, hurtT: 0, fps: 60, picks: [], fins: 0, kicks: 0, calls: 0, crashes: 0, burns: 0, streak: 0, best: 0, streakT: 0, storm: 0, finK: 0 }; let P, H, C, Dn, A = {}, cur; const foc = V(), lead = V(), ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -.8), pt = V(), aimP = V(0, .8, 5);
/* a healing light left by some foes: it drifts to him once he is near */
const pickMat = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, '#fff'); r.addColorStop(.2, 'rgba(150,255,180,.9)'); r.addColorStop(.5, 'rgba(40,200,90,.28)'); r.addColorStop(1, 'rgba(20,160,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const start = (where = 'town') => { G.picks.forEach(p => S.remove(p)); if (where === 'town') { G.safe = false; G.camps = {}; G.forestDone = false; A.town.lift(0); } else G.safe = true; Object.assign(G, { mode: 'play', t: 0, kills: 0, byMagic: 0, bySword: 0, shots: 0, hits: 0, swings: 0, cuts: 0, novas: 0, trauma: 0, stop: 0, spawnT: 0, slow: 1, hurtT: 0, picks: [], big: 0, won: 0, fins: 0, kicks: 0, calls: 0, crashes: 0, burns: 0, streak: 0, best: 0, streakT: 0, storm: 0, finK: 0, calling: false }); P.reset(); hush(); steps = 0; arrive(where); P.stance = 0; shut(); grab(); resume(); $('menu').hidden = true; document.body.classList.add('play'); };
let steps = 0;
/* swap the area being played. Only one is ever drawn */
function arrive(name, back) {
  G.picks.forEach(p => S.remove(p)); G.picks = []; for (const k in A) A[k].group.visible = k === name; cur = A[name]; G.area = name; G.fight = null; G.roamT = 7; G.cameT = 0; setArea(cur.area); cur.enter(); Dn.reset(); H.clear(); fx.clear(); mg.clear(); C.clear(); H.cx = P.pos.x; H.cz = P.pos.z;
  const [x, z] = name === 'forest' ? HOME : back ? [0, -11] : [0, 0], yaw = back ? 0 : Math.PI; P.pos.set(x, 0, z); P.vel.set(0, 0, 0); P.sw = null; P.foe = null; P.rollT = 0; foc.set(x, 0, z); lead.set(0, 0, 0); if (CH) { CH.reset(x, z, yaw); P.yaw = P.aim = yaw; P.root.rotation.y = yaw; } ambience(name === 'forest' ? 'forest' : null, .55); sunT = 1;
}
/* through a gate: fade out, swap, fade in */
function travel(name) { if (G.calling) { G.calling = false; G.storm = T.stormFull; } /* the snake had not come up yet: he keeps the full bar */ G.mode = 'travel'; hush(); P.chargeT = 0; $('fade').style.opacity = 1; setTimeout(() => { arrive(name, name === 'town'); P.hp = Math.min(100, P.hp + 40); setTimeout(() => { $('fade').style.opacity = 0; if (G.mode === 'travel') G.mode = 'play'; toast(name === 'forest' ? 'The Forest' : 'The Castle Town'); if (G.forestDone) G.homeT = 2.6; }, 350); }, 420); }
let toastT = 0; const toast = (a, b = '') => { $('toast').innerHTML = `<b>${a}</b><br>${b}`; $('toast').style.opacity = 1; toastT = 3.2; };
/* the forest: three camps in any order, then the ruins. A few foes roam the tracks between */
function director(dt) {
  G.cameT += dt; for (let i = H.list.length - 1; i >= 0; i--) { const e = H.list[i]; if (Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 46 || e.held || e.carry) continue; if (e.state !== 'dead' && G.fight) G.fight.q.unshift(e.kind); H.list.splice(i, 1); H.hide(e); } if (G.noSpawn) return;
  const cleared = CAMPS.filter(c => !c.last && G.camps[c.name]).length; G.cleared = cleared; const F = G.fight; G.spawnT -= dt;
  if (!F) {
    for (const c of CAMPS) if (!G.camps[c.name] && (!c.last || cleared === 3) && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < c.r - 2.5) { G.fight = { c, q: c.foes.slice() }; G.spawnT = .5; toast(c.name, c.last ? 'Clear The Ruins' : 'Clear The Camp'); play('droar', .5, { rate: .8 }); return; }
    if (!G.forestDone && (G.roamT -= dt) < 0) { G.roamT = 13 + Math.random() * 8; if (H.alive < 3) for (let i = 0; i < 3; i++) { const p = H.edgeUnseen(P.pos, CH); if (p) H.spawn(...p, Math.random() < .5 ? 'goblin' : 'ghoul'); } } return;
  }
  const n = H.alive; if (F.q.length && n < F.c.most && G.spawnT <= 0) { G.spawnT = n < 3 ? .25 : P.hp < 35 ? 1 : .6; const k = F.q[0], p = (k === 'troll' || k === 'dragonkin') && H.brutes > 0 && F.q.length > 1 ? null : H.edgeUnseen(P.pos, CH); if (p) { if (H.spawn(...p, k)) F.q.shift(); } else if (F.q.length > 1 && H.brutes) F.q.push(F.q.shift()); }
  if (!F.q.length && !n && (F.t = (F.t || 0) + dt) > 1) { G.camps[F.c.name] = true; G.fight = null; G.roamT = 16; for (let i = 0; i < 3; i++) heal(P.pos.x + Math.sin(i * 2.1) * 2.2, P.pos.z + Math.cos(i * 2.1) * 2.2); play('charge', .6, { rate: 1.6 }); if (F.c.last) { G.forestDone = true; toast('The Forest Is Clear', 'Go Back To The Castle'); } else toast(F.c.name + ' Cleared', cleared === 2 ? 'The Ruins Are Next' : `${cleared + 1} Of 3 Camps`); }
}
const heal = (x, z) => { const b = new THREE.Sprite(pickMat); b.position.set(x, .5, z); b.scale.setScalar(.75); S.add(b); G.picks.push(b); };
/* where to go next: [name, x, z] */
function goal() { if (G.fight) return null; if (G.area === 'town') return G.safe && !G.forestDone ? ['Forest Gate', 0, -15] : null; if (G.forestDone) return ['Castle Gate', 0, 70]; let best = 1e9, t = null; for (const c of CAMPS) { if (G.camps[c.name] || (c.last && (G.cleared || 0) < 3)) continue; const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < best) { best = d; t = [c.name, c.x, c.z]; } } return t; }
let menuT = 0; const menu = (title, body, btn) => { menuT = performance.now(); document.body.classList.remove('play'); $('mt').textContent = title; $('mb').innerHTML = body; $('go').textContent = btn; const w = G.mode === 'pause' ? '' : G.mode === 'over' && G.area === 'forest' ? 'Back To The Castle' : 'Start In The Forest'; $('go2').textContent = w; $('go2').hidden = !w; $('menu').hidden = false; };
const grab = () => { if (CH && !window.__bot && !I.pad && !qs.has('cap')) R.domElement.requestPointerLock?.()?.catch?.(() => {}); };
const shut = () => { G.panel = false; $('tune').hidden = true; document.body.classList.remove('tuning'); };
const halt = () => { shut(); G.mode = 'pause'; hush(); P.chargeT = 0; document.exitPointerLock?.(); menu('Paused', HELP, 'Resume'); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.mode === 'play' && !G.panel && !P.dead && !I.pad) halt(); });
R.domElement.addEventListener('mousedown', () => { if (G.mode === 'play' && !G.panel && !document.pointerLockElement) grab(); });
const stats = () => `<b>${G.kills}</b> Foes Down<br><b>${G.bySword}</b> By Sword, <b>${G.byMagic}</b> By Magic<br><b>${G.fins}</b> Executions, Best Streak <b>${G.best}</b><br><b>${Math.floor(G.t)} s</b> Fought`;
let hum = null; const hush = () => { try { hum?.stop(); } catch { /* already over */ } hum = null; };
function hurt(n, dx, dz, e) { if (P.safe > 0 || P.dead || G.hurtT > 0 || G.mode !== 'play') return;
  if (P.blocking && Math.abs(wrap(Math.atan2(-dx, -dz) - P.aim)) < (P.blockT < T.parry ? 2.2 : 1.5)) {
    const x = P.pos.x - dx * .55, z = P.pos.z - dz * .55; P.hitT = 0; pt.set(x, 1, z);
    /* guard raised just in time: the blow is thrown back and the attacker is left open */
    if (P.blockT < T.parry && e) { G.parries = (G.parries || 0) + 1; H.parried(e); P.safe = .55; P.mana = Math.min(T.mana, P.mana + 20); P.hp = Math.min(100, P.hp + 5); G.storm = Math.min(T.stormFull, G.storm + 1); G.trauma = Math.min(.7, G.trauma + .3); G.stop = .09; Dn.punch(.38, .3); play('parry', .95); fx.pop(pt, 1.5, 60, 0xffd890); fx.burst(x, 1, z, 34, 6, 0xffc65a); return; }
    if (P.mana >= T.blockCost) { P.mana -= T.blockCost; P.quiet = T.manaWait; P.hp = Math.max(1, P.hp - n * T.blockLeak); P.vel.x += dx * 5; P.vel.z += dz * 5; G.hurtT = .18; G.trauma = Math.min(.6, G.trauma + .25); play('clang', .8); fx.pop(pt, .8, 26, 0xffc27a); fx.burst(x, 1, z, 12, 4, 0xffc27a); return; }
    P.blocking = false; P.blockCool = 1; play('clang', .9, { rate: .7 });
  } P.hp -= n; G.streak = 0; G.hurtT = .35; G.trauma = Math.min(1, G.trauma + .45); P.vel.x += dx * 4; P.vel.z += dz * 4; $('red').style.opacity = 1; play('hurt', .8); if (P.hp <= 0) { P.hp = 0; P.dead = .001; P.rollT = 0; P.sw = null; P.chargeT = 0; hush(); G.slow = .6; G.endT = 1.6; } }
/* how many foes the clock wants on the field */
const want = t => t < 3 ? 0 : t < 40 ? 5 + (t - 3) / 37 * 4 : t < 80 ? 15 + (t - 40) / 40 * 10 : t < 90 ? 0 : t < 116 ? 25 + (t - 90) / 26 * 13 : 0;
/* when each brute joins, in seconds; no more than two at a time */
const BIG = [[18, 'dragonkin'], [46, 'troll'], [74, 'dragonkin'], [94, 'troll']];
/* one place for every hit: damage, kill count, hit-stop, health drops, reticle flash */
function strike(e, dmg, dx, dz, at, push, heavy, how, via) {
  if (e.K.hide && how === 'byMagic' && !heavy) { dmg *= e.K.hide; play('hitstone', .35, { gap: .06 }); } /* scales blunt the small bolts: use the sword or the blast */
  if (via === 'bolt') e.shock = T.shock; /* a bolt leaves a foe sluggish, so he can hold a crowd off */ if (H.hit(e, dmg, dx, dz, at, push, heavy, via)) credit(e, how, via);
  $('ret').classList.add('hit'); G.hitT = .07;
}
/* every kill, whoever or whatever made it: count, streak, storm, healing light. Sword kills fill the storm twice as fast as magic, finishers three times as fast as that */
function credit(e, how, via) {
  G.kills++; G[how]++; if (how === 'byMagic' && via !== 'snake') P.mana = Math.min(T.mana, P.mana + T.magicBack); G.trauma = Math.min(.7, G.trauma + .1); if (e.K.big) G.trauma = .7; G.streak++; G.best = Math.max(G.best, G.streak); G.streakT = 4.5; const was = G.storm; G.storm = Math.min(T.stormFull, G.storm + (via === 'fin' ? 3 : via === 'snake' ? 0 : how === 'bySword' ? 1 : .5)); if (was < T.stormFull && G.storm >= T.stormFull) play('charge', .6, { rate: 1.8 });
  if (via !== 'fin' && !H.alive && (G.area === 'forest' ? G.fight && !G.fight.q.length : !G.safe && G.t >= 116 && G.big >= BIG.length)) { Dn.last_(e); play('drop', .7); }
  P.cool = Math.max(0, P.cool - .3); if (e.K.big || (Math.random() < .07 && P.hp < 100)) heal(e.pos.x, e.pos.z);
}
/* the foe the sword button would finish: dazed first, then anyone lying down, close by and on the side he is pushing toward */
function finTarget() {
  const l = Math.hypot(I.mx, I.mz), d0 = l > .3 ? Math.atan2(I.mx, I.mz) : CH ? CH.yaw : P.aim; let best = 99, t = null;
  for (const e of H.list) { if (e.state !== 'stun' && !(e.state === 'down' && !e.air && e.t > .75 && !Dn.brief)) continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z) - (e.K.wide - .32), w = Math.abs(wrap(Math.atan2(x, z) - d0)); if (d > (e.state === 'down' ? 3.2 : T.finReach) || (w > 1.5 && d > (e.state === 'stun' ? 3.4 : 1.4) && !(CH && e.state === 'stun' && CH.sees(e.pos.x, e.pos.z))) || !openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z, 1.6)) continue; const s = d + w * .9 + (e.state === 'down' ? 1 : 0); if (s < best && spot(e)) { best = s; t = e; } }
  if (t) G.finAt = spot(t); return t;
}
function lockOn(a, t) { P.aim = P.lockA = a; P.lock = t; P.stance = Math.max(P.stance || 0, t + .3); }
/* where to stand to finish it: straight in, else round one side, else round the corner of a low prop, never through one. None free: no finisher */
function spot(e) {
  const r = e.state === 'down' ? 1.02 : e.K.big ? e.K.wide + .92 : e.K.wide + .72, a0 = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z); for (const w of [0, .5, -.5, 1, -1]) { const x = e.pos.x + Math.sin(a0 + w) * r, z = e.pos.z + Math.cos(a0 + w) * r; if (pathOpen(P.pos.x, P.pos.z, x, z) && openLine(x, z, e.pos.x, e.pos.z)) return { x, z }; }
  for (const w of [0, .7, -.7, 1.4, -1.4]) { const x = e.pos.x + Math.sin(a0 + w) * r, z = e.pos.z + Math.cos(a0 + w) * r; if (!openLine(x, z, e.pos.x, e.pos.z)) continue; const via = wayRound(P.pos.x, P.pos.z, x, z); if (via) return { x, z, via }; } return null;
}
/* the execution begins with a dash; once he is close the director takes over (exec.js) */
function finish(e, to) { e.held = true; e.t = Math.min(e.t, 2); P.startMove(MOVES.cut, to, e); lockOn(Math.atan2(e.pos.x - to.x, e.pos.z - to.z), P.wait); hush(); play('swish', .6, { rate: .8 }); }
/* the foe dies here, whichever scene it is: damage, healing, magic, sparks drawn into him */
function slay(f, yaw, exit) {
  if (f.state === 'dead') return; const sx = Math.sin(yaw), sz = Math.cos(yaw), h = f.K.big ? 1.5 : Math.max(.3, (f.y || 0) + (f.state === 'down' && !f.air ? .3 : f.K.tall * .5)); f.exit = exit; f.held = false; Dn.did = true; strike(f, 9999, sx, sz, pt.set(f.pos.x, h, f.pos.z), 1, true, 'bySword', 'fin'); G.fins++; P.hp = Math.min(100, P.hp + T.finHeal * (f.K.big ? 2.5 : 1)); P.mana = Math.min(T.mana, P.mana + T.finMana * (f.K.big ? 2 : 1)); H.startle(P.pos, 3.4);
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, k = .45 + Math.random() * .2, ox = f.pos.x + Math.cos(a) * .4, oz = f.pos.z + Math.sin(a) * .4, oy = h + Math.random() * .4; fx.spark(ox, oy, oz, (P.pos.x - ox) / k, (.95 - oy) / k, (P.pos.z - oz) / k, .11, i % 2 ? 0x46e07a : 0xa45cff, k); }
}
/* everything that happens at a marked moment of an execution */
function act(what, e, yaw) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw), x = e.pos.x, z = e.pos.z, big = e.K.big, h = big ? 1.55 : e.state === 'down' && !e.air ? .3 : e.K.tall * .56 + (e.y || 0), cut = (n, v = .9) => { fx.spray(x, h, z, sz, -sx, n); fx.spray(x, h, z, sx, sz, n); play('chop', v); G.stop = Math.max(G.stop, .05); G.trauma = Math.min(.6, G.trauma + .22); };
  if (what === 'whoosh') play('swing', .75, { rate: .9 }); else if (what === 'swish') play('swish', .6, { rate: .9 });
  else if (what === 'cut') { cut(9); fx.stain(x + sx * .7, z + sz * .7, 1, false); }
  else if (what === 'stab') { cut(big ? 22 : 16, 1); play('drop', .75); G.stop = .1; fx.stain(x + sx * .9, z + sz * .9, 1.4, false); fx.pop(pt.set(x, h, z), .7, 30, 0xffb52e); }
  else if (what === 'twist') { play('pull', .6); fx.spray(x, h, z, -sx, -sz, 8); }
  else if (what === 'thump') { play('thump', .9); fx.dust(x - sx * .5, 1, z - sz * .5, sx, sz); G.stop = .06; G.trauma = Math.min(.7, G.trauma + .35); }
  else if (what === 'lift') { cut(14, 1); play('drop', .6); H.launch(e, sx, sz, 0, 5.4); H.go(e, 'down', .06, .7); e.a.down.time = .2; }
  else if (what === 'sweep') { cut(12); H.launch(e, sx, sz, 0, 2.2); H.lay(e); }
  else if (what === 'kickoff') { play('thump', 1); G.stop = .07; G.trauma = .6; fx.dust(x, 1, z, sx, sz); slay(e, yaw, 'launch'); }
  else if (what === 'blast') { play('nova', .8, { rate: 1.25 }); G.stop = .06; G.trauma = .7; P.castT = 0; fx.pop(pt.set(x, h, z), 2.4, 70); fx.burst(x, h, z, 50, 8); slay(e, yaw, 'blast'); }
  else if (what === 'plunge') { cut(18, 1); play('drop', .7); play('hitstone', .6); G.stop = .1; G.trauma = .65; for (let i = 0; i < 6; i++) fx.dust(x, .05, z, Math.sin(i), Math.cos(i)); fx.pop(pt.set(x, .4, z), .9, 40, 0xffb52e); slay(e, yaw, 'stay'); }
  else if (what === 'fell') { cut(26, 1); play('drop', .8); play('thump', .8); G.trauma = .7; fx.burst(x, h, z, 40, 6, 0xffb52e); slay(e, yaw); }
  else if (what === 'land') { play('bstep', .5); fx.dust(P.pos.x, .05, P.pos.z, sx, sz); G.trauma = Math.min(.5, G.trauma + .2); }
}
function kick() {
  const l = Math.hypot(I.mx, I.mz), d0 = l > .3 ? Math.atan2(I.mx, I.mz) : CH ? CH.yaw : P.aim; let best = 99, a = d0, goal = null;
  for (const e of H.list) { if (e.state === 'dead' || e.state === 'down') continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z), w = Math.abs(wrap(Math.atan2(x, z) - d0)), s = d + w * 1.2 - (e.state === 'tell' ? .6 : 0); if (d > 2.6 || w > 1.2 || s > best) continue; best = s; a = Math.atan2(x, z); const r = Math.max(0, d - .85 - (e.K.wide - .32)); goal = { x: P.pos.x + x / d * r, z: P.pos.z + z / d * r }; }
  P.startMove(MOVES.kick, goal, null); P.kickT = T.kickCool; lockOn(a, .4); hush(); play('swish', .55, { rate: .9 });
}
/* the storm bar is full: he calls the cobra */
function callCobra() { G.storm = 0; G.calling = true; P.startMove(MOVES.call, null, null); lockOn(P.aim, P.wait); hush(); play('charge', .7, { rate: 1.5 }); }
const facing = () => CH ? CH.yaw : P.aim, snakeHit = (e, dmg, dx, dz, via) => strike(e, dmg, dx, dz, pt.set(e.pos.x, 1, e.pos.z), 3, true, 'byMagic', via);
/* the moment a whole-body move lands */
function contact(s) {
  const sx = Math.sin(P.aim), sz = Math.cos(P.aim);
  if (s.kind === 'call') { G.calls++; G.calling = false; C.burst(P, H, snakeHit, facing()); G.stop = .1; G.trauma = 1; return; }
  let n = 0; for (const e of H.list) { if (n > 2) break; if (e.state === 'dead' || e.state === 'down') continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z) || .01; if (d - (e.K.wide - .32) > 1.75 || (d > .6 && Math.abs(wrap(Math.atan2(x, z) - P.aim)) > .95) || !openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z)) continue; n++; strike(e, T.kickDmg, sx * .75 + x / d * .25, sz * .75 + z / d * .25, pt.set(e.pos.x, .9, e.pos.z), 3, true, 'bySword', 'kick'); }
  if (n) { G.kicks++; G.stop = Math.max(G.stop, .07); G.trauma = Math.min(.7, G.trauma + .22); play('chop', .7, { rate: .8 }); }
}
/* controller only: lean toward the target closest to where he is aiming */
function nearestAim(range, half) { let b = half, tgt = null; for (const e of H.list) { if (e.state === 'dead') continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), w = wrap(Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - P.aim); if (d < range && Math.abs(w) < b) { b = Math.abs(w); tgt = w; } } return tgt; }
function castBolt() {
  P.boltT = Math.max(P.boltT, -.05) + 1 / T.boltRate; P.mana -= T.boltCost; P.quiet = T.manaWait; P.castT = 0; G.shots++; let a = P.aim; if (I.pad) { const w = nearestAim(14, T.assist * D2R); if (w !== null) a += w * .85; }
  if (CH) { a = CH.aim(P, H); P.aim = a; if (!CH.onto) { const w = nearestAim(14, (I.pad ? T.assist : 3) * D2R); if (w !== null) a += w * .85; } P.stance = 1; }
  mg.cast(P.pos, P.hand, a); G.trauma = Math.min(.4, G.trauma + .1); play('cast', .5); G.lastShot = performance.now();
}
const boltHit = (e, dx, dz, at) => { if (!e) { play('hitstone', .3, { gap: .06 }); return; } G.hits++; strike(e, T.boltDmg, dx, dz, at, 1.2, false, 'byMagic', 'bolt'); };
function newSwing(s) { G.swings++; G.lastSwing = performance.now(); hush(); play('swing', s.heavy ? .8 : .6, { rate: s.heavy ? .82 : 1 }); if (CH) { P.stance = .9; lunge(); } else if (I.pad) { const w = nearestAim(2.8, 1); if (w !== null) { P.aim = P.lockA = wrap(P.aim + w); P.lock = .16; } } }
/* the swing goes to whoever he is pushing toward (or the camera faces), and he closes the gap in one step */
function lunge() { const l = Math.hypot(I.mx, I.mz), d0 = l > .3 ? Math.atan2(I.mx, I.mz) : CH.yaw; let best = 99, to = d0, dist = 0; for (const e of H.list) { if (e.state === 'dead') continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z) - (e.K.wide - .32), a = Math.atan2(x, z), w = Math.abs(wrap(a - d0)); if (d > 3.9 || w > 1.35 || (e.state === 'down' && d > 1.2) || !openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z)) continue; const s = d + w * 1.3; if (s < best) { best = s; to = a; dist = d; } } P.aim = P.lockA = to; P.lock = .34; P.lunge = Math.max(P.sw?.dash || 0, dist ? clamp((dist - .88) / .15, 0, 11) : T.step * .6); }
/* the blade counts from just before contact to just after; each foe once per swing */
function blade() {
  const s = P.sw; P.gap = 9; for (const e of H.list) if (e.state !== 'dead') { const w = Math.abs(wrap(Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - P.aim)); if (w < 1) P.gap = Math.min(P.gap, Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z)); }
  if (!s) return; fx.blade(P.hilt, pt.copy(P.tip).sub(P.hilt).multiplyScalar(CH ? 1.12 : 1.7).add(P.hilt), s.kind === 'scene' ? s.b - s.a > .2 && /Slash|Attack/.test(s.clip) : s.kind !== 'kick' && P.swT > s.hit - (s.up ? .3 : .16) && P.swT < s.hit + .16); if (s.whole) { if (!P.did && P.swT >= s.hit) { P.did = true; contact(s); } return; } if (s.via === 'smash' && !P.did && P.swT >= s.hit) { P.did = true; const x = P.pos.x + Math.sin(P.aim) * .6, z = P.pos.z + Math.cos(P.aim) * .6; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; fx.dust(x + Math.sin(a) * .8, .06, z + Math.cos(a) * .8, -Math.sin(a) * 1.6, -Math.cos(a) * 1.6); fx.spark(x, .15, z, Math.sin(a) * 7, 1.2, Math.cos(a) * 7, .13, 0xffb52e, .4, 3); } fx.pop(pt.set(x, .3, z), 1.4, 50, 0xffb52e); play('burst', .6, { rate: 1.5 }); play('hitstone', .7); G.trauma = .75; }
  if (P.swT < s.hit - .015 || P.swT > s.hit + .1) return; let n = 0;
  for (const e of H.list) { if (P.struck.size >= s.most) break; if (e.state === 'dead' || e.held || P.struck.has(e)) continue; const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, d = Math.hypot(x, z) || .01; if (d - (e.K.wide - .32) > s.reach || (d > .7 + (e.K.wide - .32) && Math.abs(wrap(Math.atan2(x, z) - P.aim)) > s.arc) || !openLine(P.pos.x, P.pos.z, e.pos.x, e.pos.z)) continue; P.struck.add(e); n++; strike(e, s.dmg * T.meleeDmg, x / d, z / d, pt.set(e.pos.x, 1, e.pos.z), s.push, !!s.heavy, 'bySword', s.via); }
  if (n) { G.cuts += n; P.mana = Math.min(T.mana, P.mana + T.meleeMana * n); G.stop = Math.max(G.stop, T.hitStop * (s.heavy ? 1.8 : 1)); G.trauma = Math.min(.7, G.trauma + (s.heavy ? .32 : .16)); if (s.heavy && n > 2) { Dn.punch(.22, .35); play('thump', .7); } }
}
/* a charge needs enough magic to begin; letting go early costs nothing */
function charge(dt) {
  if (P.novaT < .5) { if (P.novaDue && P.novaT >= .14) { P.novaDue = false; G.novas++; const n = mg.nova(P, H, (e, dx, dz, at) => strike(e, T.novaDmg, dx, dz, at, 5, true, 'byMagic', 'blast')); G.stop = .07; G.trauma = .85; play('nova', .95, { vary: .02 }); G.lastNova = n; } return; }
  const can = !P.busy && !P.sw; if (I.charge && can && (P.chargeT > 0 || P.mana >= T.novaCost)) { if (!P.chargeT) hum = play('charge', .8, { vary: 0, rate: .85 / T.charge }); P.chargeT = Math.min(T.charge, P.chargeT + dt); P.quiet = T.manaWait; }
  else if (P.chargeT > 0) { hush(); if (can && P.chargeT >= T.charge) { P.mana -= T.novaCost; P.novaT = 0; P.novaDue = true; } P.chargeT = 0; } else if (I.charge && can && !P.sw) dry();
}
let dryT = 0; const dry = () => { if (performance.now() - dryT > 450) { dryT = performance.now(); play('click', .5); $('mw').classList.remove('no'); void $('mw').offsetWidth; $('mw').classList.add('no'); } };
function step(dt) {
  if (G.mode !== 'play') return; G.t += dt; flowTo(P.pos.x, P.pos.z);
  if (!P.dead && !P.scene) {
    if (CH) { P.far = 7; P.stance = Math.max(0, (P.stance || 0) - dt); const mv = Math.hypot(I.mx, I.mz), face = CH.aim(P, H); if (P.chargeT || P.novaT < .4 || P.blocking) P.stance = .5; let near = false; for (const e of H.list) if (e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 4.5) near = true;
      P.relaxed = P.stance <= 0;
      if (P.stance > 0) P.aim = face; else if (mv > .2) P.aim = Math.atan2(I.mx, I.mz); else if (near) P.aim = face; }
    else if (I.pad) { if (I.aiming) P.aim = Math.atan2(I.ax, I.az); else if (Math.hypot(I.mx, I.mz) > .2) P.aim = Math.atan2(I.mx, I.mz); P.far = 7; aimP.set(P.pos.x + Math.sin(P.aim) * 5, .8, P.pos.z + Math.cos(P.aim) * 5); }
    else { ray.setFromCamera({ x: I.mouseX / innerWidth * 2 - 1, y: 1 - I.mouseY / innerHeight * 2 }, cam); if (ray.ray.intersectPlane(plane, pt)) { aimP.copy(pt); const x = pt.x - P.pos.x, z = pt.z - P.pos.z; P.far = Math.hypot(x, z); if (P.far > .25) P.aim = Math.atan2(x, z); } }
    if (P.lock > 0) { P.lock -= dt; P.aim = P.lockA; }
    const pre = P.sw?.whole && !P.did; if (P.foe && !P.sw) { P.foe.held = false; P.foe = null; }
    G.fin = !P.busy && !pre ? finTarget() : null;
    if (I.kick && P.free && !pre) { if (G.storm >= T.stormFull && !C.out) callCobra(); else if (C.sweep()) G.trauma = .6; else if (!P.kickT) kick(); }
    if (!pre && I.roll && P.startRoll(I.mx, I.mz)) { play('swish', .5); hush(); }
    /* only the heavy button executes, so the sword can keep fighting past a dazed foe */ if ((I.heavy || (P.next > 0 && P.nextH && P.sw)) && G.fin && P.free) finish(G.fin, G.finAt); else if (I.melee || I.heavy) { const n = P.swing(I.heavy); if (n) newSwing(n); }
    if (G.streak && (G.streakT -= dt) <= 0) G.streak = 0;
    P.quiet = Math.max(0, (P.quiet || 0) - dt); if (!P.quiet) P.mana = Math.min(T.mana, P.mana + T.manaRegen * dt);
    charge(dt); P.boltT -= dt; P.wish = I.fire && !P.held ? .22 : Math.max(0, (P.wish || 0) - dt); P.held = I.fire; if (P.boltT < -.05) P.boltT = -.05; if ((I.fire || P.wish > 0) && P.boltT <= 0 && !P.busy && !P.sw && !P.chargeT && !P.blocking) { if (P.mana >= T.boltCost) castBolt(); else dry(); P.wish = 0; }
  }
  if (P.sw?.kind === 'fin' && P.foe && !P.did) lockOn(Math.atan2(P.foe.pos.x - P.pos.x, P.foe.pos.z - P.pos.z), .1);
  Dn.update(dt); H.calm = Dn.calm; P.update(dt, I, P.sw ? T.swingMove : P.chargeT || P.novaT < .4 ? T.chargeMove : P.castT < .3 ? T.castMove : 1); if (P.sw?.kind === 'fin' && P.foe && !P.dashing) { const e = P.foe; P.foe = null; P.goal = null; if (e.state === 'dead') P.sw = null; else Dn.start(e); } if (P.newSwing) newSwing(P.newSwing); if (!P.dead) blade(); if (P.castT < .06) mg.follow(P); mg.update(dt, H, boltHit); mg.charging(P, P.chargeT / T.charge);
  if (P.steps !== steps) { steps = P.steps; play('bstep', .16, { gap: .1 }); }
  H.more = G.t > 40 ? 1 : 0; H.update(dt, P, hurt, CH ? (x, z) => Math.sin(CH.bearing(x, z)) * .8 : x => (x - foc.x) / 9, CH ? (x, z) => CH.sees(x, z) : () => true); G.hurtT = Math.max(0, G.hurtT - dt); C.update(dt, P, H, snakeHit, facing());
  if (G.area === 'forest') { director(dt); if (G.cameT > 1.5 && P.pos.z > GATE && Math.abs(P.pos.x) < 2.6 && !G.fight && !P.dead) return travel('town'); }
  else if (G.safe) { if (G.homeT > 0 && (G.homeT -= dt) <= 0) { G.mode = 'over'; document.exitPointerLock?.(); menu('The Forest Is Safe', stats(), 'Play Again'); } if (P.pos.z < -13.4 && Math.abs(P.pos.x) < 2.8 && !P.dead) return travel('forest'); }
  if (G.area === 'town' && !G.safe) { const n = H.alive; G.spawnT -= dt; if (!G.noSpawn && G.big < BIG.length && G.t > BIG[G.big][0] && H.brutes < 2) { const c = CH ? H.edgeUnseen(P.pos, CH) : H.edge(P.pos, foc.x, foc.z, 1); if (c && H.spawn(...c, BIG[G.big][1])) G.big++; } if (!G.noSpawn && n < Math.min(T.zMax + 10, want(G.t)) && G.spawnT <= 0) { G.spawnT = n < 4 ? .18 : P.hp < 35 ? .8 : .36; const c = CH ? H.edgeUnseen(P.pos, CH) : H.edge(P.pos, foc.x, foc.z, Math.max(1, 16 / 9 / cam.aspect)); if (c) { const k = Math.random() < .35 ? 'goblin' : 'ghoul'; H.spawn(...c, k) || H.spawn(...c, k === 'goblin' ? 'ghoul' : 'goblin'); } } }
  for (let i = G.picks.length - 1; i >= 0; i--) { const b = G.picks[i], bx = P.pos.x - b.position.x, bz = P.pos.z - b.position.z, bd = Math.hypot(bx, bz) || 1; b.position.y = .55 + Math.sin(G.t * 3 + i) * .08; if (bd < 3.5 && P.hp < 100) { b.position.x += bx / bd * dt * 7; b.position.z += bz / bd * dt * 7; } if (bd < .8 && !P.dead && P.hp < 100) { P.hp = Math.min(100, P.hp + 20); play('click', .6); S.remove(b); G.picks.splice(i, 1); } }
  if (P.dead) { G.endT -= dt; if (G.endT <= 0) { G.mode = 'over'; document.exitPointerLock?.(); menu('Jakey Went Down', stats(), 'Retry'); } } else if (G.area === 'town' && !G.safe && G.t > 116 && !H.alive && (G.noSpawn || G.big >= BIG.length) && (G.won += dt) > 1.6) { G.safe = true; toast('The Town Is Safe', 'The Forest Gate Is Open'); play('burst', .4, { rate: .7 }); }
}
function camera(dt, now) { if (!P) return;
  if (CH) { G.trauma = Math.max(0, G.trauma - dt * 1.5); G.finK = damp(G.finK, P.sw?.kind === 'fin' ? 1 : P.sw?.kind === 'call' ? -.8 : C.out ? -.45 : 0, 9, dt); const fv = T.camFov - 7 * G.finK; if (Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); } CH.update(dt, P, H, P.chargeT > 0 || P.novaT < .5, G.trauma * G.trauma * T.shake, now * .001); if (Dn.camera(dt, G.trauma * G.trauma * T.shake * .06, now)) { CH.clearView(P, H, Dn.sc && Dn.e); const o = cam.position; for (const e of H.list) e.g.visible = !Dn.sc || e === Dn.e || Dn.w < .4 || Math.hypot(e.pos.x - o.x, e.pos.z - o.z) > 1.5 + e.K.wide; Dn.hid = true; } else if (Dn.hid) { Dn.hid = false; for (const e of H.list) e.g.visible = true; } /* nobody else may crowd the lens in a scene */ sun.target.position.set(P.pos.x + CH.fx * 9, 0, P.pos.z + CH.fz * 9); sun.position.copy(sun.target.position).add(SD); return; }
  const x = P.dead ? 0 : Math.sin(P.aim) * T.camLead * clamp(P.far / 7, 0, 1), z = P.dead ? 0 : Math.cos(P.aim) * T.camLead * .72 * clamp(P.far / 5, 0, 1); lead.x = damp(lead.x, x, 3.2, dt); lead.z = damp(lead.z, z, 3.2, dt);
  foc.x = damp(foc.x, P.pos.x + lead.x, T.camFollow, dt); foc.z = damp(foc.z, P.pos.z + lead.z, T.camFollow, dt); G.trauma = Math.max(0, G.trauma - dt * 1.5); const k = G.trauma * G.trauma * T.shake * .55, t = now * .001, d = T.camWide / (2 * Math.tan(17.5 * D2R)), pi = T.camPitch * D2R;
  cam.position.set(foc.x + Math.sin(t * 61) * k, Math.sin(pi) * d, foc.z + Math.cos(pi) * d + Math.sin(t * 47 + 2) * k); cam.lookAt(foc.x + Math.sin(t * 61) * k, 0, foc.z + Math.sin(t * 47 + 2) * k); cam.updateMatrixWorld(); sun.target.position.set(foc.x, 0, foc.z); sun.position.copy(sun.target.position).add(SD);
}
/* a badge over every dazed foe, with the button on it once he can reach that foe */
const mv = V(); function marks() {
  const m = $('marks').children; let n = 0; if (G.mode === 'play' && !P.dead) for (const e of H.list) { if (n >= m.length || !(e.state === 'stun' || e === G.fin) || e.held) continue; const h = e.state === 'down' ? .7 : e.K.big ? 2.1 : e.K.tall * .86 + .35; mv.set(e.pos.x, h, e.pos.z).project(cam); if (mv.z > 1 || Math.abs(mv.x) > .97) continue; mv.y = clamp(mv.y, -.9, .86); const el = m[n++], on = e === G.fin, t = on ? (I.pad ? 'X' : 'R') : ''; el.style.opacity = 1; el.className = on ? 'on' : ''; if (el.textContent !== t) el.textContent = t; el.style.transform = `translate(${(mv.x + 1) / 2 * innerWidth}px,${(1 - mv.y) / 2 * innerHeight}px) translate(-50%,-50%)`; }
  for (; n < m.length; n++) m[n].style.opacity = 0;
}
/* a gold pointer to the next place, with how far it is */
function way() {
  const g = G.mode === 'play' && !P.dead && CH && toastT <= 0 ? goal() : null, el = $('way'); el.style.opacity = g ? 1 : 0; if (!g) return; const d = Math.round(Math.hypot(g[1] - P.pos.x, g[2] - P.pos.z)), s = g[0] + ' ' + d + ' m'; if (el.lastChild.textContent !== s) el.lastChild.textContent = s;
  const b = CH.bearing(g[1], g[2]); let x, y; if (Math.abs(b) < 1.2) { mv.set(g[1], 3.2, g[2]).project(cam); x = mv.x; y = mv.y; } const lim = 1 - (el.offsetWidth + 36) / innerWidth; if (x === undefined || Math.abs(x) > lim) { x = b > 0 ? lim : -lim; y = clamp(y ?? 0, 0, .5); } y = clamp(y, x < -.2 ? 0 : -.3, .68); el.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px) translate(-50%,-50%)`;
}
const hud = {}; const put = (k, v) => { if (hud[k] !== v) { hud[k] = v; $(k).textContent = v; } };
function ui(dt) {
  const full = G.storm >= T.stormFull, key = I.pad ? 'Y' : 'Q'; $('stb').style.width = (C.out ? C.left : G.storm / T.stormFull) * 100 + '%'; $('st').classList.toggle('full', full || C.out); put('stl', C.out ? (C.sweeps < 3 ? `Cobra: Press ${key} To Sweep` : 'Cobra') : full ? `Cobra Ready: Press ${key}` : 'Storm'); way(); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0; put('streak', G.streak > 2 ? G.streak + ' In A Row' : ''); marks();
  $('snd').hidden = !(silent() && G.mode === 'play');
  $('mbar').style.width = P.mana / T.mana * 100 + '%'; $('need').style.left = T.novaCost / T.mana * 100 + '%'; $('mw').classList.toggle('low', P.mana < T.boltCost); put('hp', String(Math.ceil(P.hp))); $('hb').style.width = P.hp + '%'; const left = Math.max(0, Math.ceil(120 - G.t)); put('clock', G.area === 'forest' ? (G.fight ? G.fight.c.name + ': ' + (G.fight.q.length + H.alive) + ' Left' : G.forestDone ? 'Forest Clear' : (G.cleared || 0) < 3 ? `Camps ${G.cleared || 0} / 3` : 'Clear The Ruins') : G.safe ? 'The Gate Is Open' : G.t >= 116 ? 'Finish Them' : (left / 60 | 0) + ':' + String(left % 60).padStart(2, '0')); put('kills', G.kills + ' Down'); $('red').style.opacity = Math.max(P.hp < 30 && !P.dead ? .35 : 0, G.hurtT / .35); if (G.hitT > 0 && (G.hitT -= dt) <= 0) $('ret').classList.remove('hit');
  if (CH) { const w = $('warn').children; let n = 0; for (const e of H.list) if (n < w.length && (e.state === 'tell' || e.state === 'lunge') && (e.ghost || !CH.sees(e.pos.x, e.pos.z))) { w[n].className = ''; w[n].style.opacity = 1; w[n++].style.transform = `rotate(${CH.round(P, e.pos.x, e.pos.z)}rad)`; } /* gold: a dazed foe out of view, open to a finisher */ for (const e of H.list) if (n < w.length && e.state === 'stun' && !e.held && !CH.sees(e.pos.x, e.pos.z) && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 8) { w[n].className = 'g'; w[n].style.opacity = 1; w[n++].style.transform = `rotate(${CH.round(P, e.pos.x, e.pos.z)}rad)`; } for (; n < w.length; n++) w[n].style.opacity = 0; }
  let rx = I.mouseX, ry = I.mouseY; if (CH) { rx = innerWidth / 2; ry = innerHeight * .4; } else if (I.pad) { pt.copy(aimP).project(cam); rx = (pt.x + 1) / 2 * innerWidth; ry = (1 - pt.y) / 2 * innerHeight; } $('ret').style.transform = `translate(${rx}px,${ry}px)`; $('ret').style.setProperty('--g', (P.castT < .1 ? 12 : 7) + 'px'); P.ring.material.opacity = P.cool > 0 && !P.rolling ? .3 : .8;
}
let prev = 0, acc = 0, frames = 0, ft = 0;
function frame(now) {
  requestAnimationFrame(frame); if (CAP && now - prev < 1000 / CAP - 1.5) return; /* nothing moves on the menu, so it does not need to run the card flat out */ if (G.mode !== 'play' && now - prev < 31) return; const real = Math.min(.05, (now - prev) / 1000); prev = now; frames++; ft += real; if (ft > 1) { G.fps = frames / ft; frames = ft = 0; }
  const t0 = performance.now(); poll(); if (CH && P && G.mode === 'play' && !G.panel) { CH.look(I, real); CH.world(I); } if (window.__bot) window.__bot(I, P, H, G, cam); document.body.classList.toggle('pad', I.pad); /* the menus only: never while walking through a gate, and not in the first moment, so a button he was still hitting does not choose for him */ if ((G.mode === 'menu' || G.mode === 'over' || G.mode === 'pause') && now - menuT > (G.mode === 'over' ? 700 : 0)) { if (I.start) $('go').click(); else if (I.kick && I.pad && !$('go2').hidden) $('go2').click(); if (G.mode === 'play') I.kick = I.roll = I.melee = false; } if (I.pause) { if (G.mode === 'play') halt(); else if (G.mode === 'pause') unpause(); } if (I.tab) { const on = $('tune').hidden; $('tune').hidden = !on; G.panel = on && G.mode === 'play'; document.body.classList.toggle('tuning', G.panel); if (G.panel) { hush(); P.chargeT = 0; document.exitPointerLock?.(); } else if (G.mode === 'play') grab(); }
  if (!Dn) { R.render(S, cam); return; } let dt = real; if (G.stop > 0) { G.stop -= real; dt = real * .08; } dt *= G.slow * Dn.scale; slowSound(G.mode === 'play' ? Dn.scale : 1); document.body.classList.toggle('cine', G.mode === 'play' && !!((Dn.sc && !Dn.quick) || Dn.kill)); if (G.mode === 'play' && dt > 1e-5 && !(CH && G.panel)) { step(dt); fx.update(dt, cam); } camera(real, G.mode === 'play' ? now : 0); if (G.mode !== 'load') ui(real); if (P && H && cur) { cur.update(now * .001, P.pos, cam.position, H.list); if (G.area === 'town') { G.lift = damp(G.lift || 0, G.safe ? 1 : 0, 1.6, real); cur.lift(G.safe ? G.lift : 0); if (!G.safe) G.lift = 0; } cam.updateMatrixWorld(); seeFrom(cam, P.pos, now * .001, cur.walls, Dn.sc && !Dn.quick ? Dn.e : null); cur.sort?.(cam, P.pos); H.lighter(cam); detail(P, P.meshes, cam.position.distanceTo(P.pos), 2.4); } /* shadows are redrawn about 80 times a second at most, even on a faster screen */ if ((sunT += real) > .0105) { R.shadowMap.needsUpdate = true; sunT = 0; } R.render(S, cam); G.ms = performance.now() - t0; G.cpu = damp(G.cpu || 8, performance.now() - t0, 2, real);
}
const unpause = () => { shut(); G.mode = 'play'; grab(); $('menu').hidden = true; document.body.classList.add('play'); };
const row = (...c) => `<tr>${c.map(x => `<td>${x}</td>`).join('')}</tr>`;
const HELP = '<table><tr><th></th><th>Mouse And Keys</th><th>Controller</th></tr>' + row('Move', 'WASD', 'Left Stick') + row('Look And Aim', 'Mouse', 'Right Stick') + row('Magic Bolt', 'Left Click (Hold)', 'Right Trigger') + row('Sword', 'Right Click Or F', 'Right Bumper') + row('Heavy Attack', 'R', 'X') + row('Guard, Or Parry With Good Timing', 'Hold Shift', 'Hold Left Bumper') + row('Execution', 'Heavy Attack By A Glowing Foe', 'Same') + row('Kick', 'Q Or Middle Click', 'Y') + row('Call The Cobra', 'Kick Button When The Storm Bar Is Full', 'Same') + row('Cobra Tail Sweep', 'Kick Button While It Is Out', 'Same') + row('Charged Blast', 'Hold E, Let Go When The Ring Is Full', 'Hold Left Trigger') + row('Roll', 'Space', 'B') + row('Tuning Panel', 'Tab', '') + '</table><p>Mix Light And Heavy Hits For Different Moves. Parry To Open A Foe Up. Executions Heal You.</p>';
addEventListener('blur', () => { if (G.mode === 'play' && !window.__bot && !qs.has('cap')) halt(); });
function panel() { const box = $('sl'); box.innerHTML = ''; for (const [k, n, a, b, s] of PANEL) { const l = document.createElement('label'); l.innerHTML = `<span>${n}</span><input type="range" min="${a}" max="${b}" step="${s}"><b></b>`; const i = l.querySelector('input'), o = l.querySelector('b'), sh = () => { o.textContent = +(+i.value).toFixed(2); o.style.color = Math.abs(T[k] - DEF[k]) > 1e-6 ? '#ffc35a' : ''; }; i.value = T[k]; sh(); i.oninput = () => { T[k] = +i.value; saveTune(); sh(); }; box.append(l); } } $('def').onclick = () => { Object.assign(T, DEF); saveTune(); panel(); };
async function boot() {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); A.town = await town(S, R, L); const kinds = Object.keys(KINDS), [jk, sw, mv, , woods, snake, stone, ...foes] = await Promise.all([L.loadAsync('assets/chars/jakey_knight.glb'), L.loadAsync('assets/props/sword.glb'), fetch('assets/chars/jakey_moves.json').then(r => r.json()), Promise.all([initAudio(qs.has('mute')), loadLight()]), forest(S, R, L, A.town), L.loadAsync('assets/chars/cobra.glb'), L.loadAsync('assets/forest/rock_moss_set_02.glb'), ...kinds.map(k => L.loadAsync(`assets/chars/${KINDS[k].file}.glb`))]);
  lighten(jk.scene, 'jakey_knight'); kinds.forEach((k, i) => lighten(foes[i].scene, KINDS[k].file));
  P = new Player(S, jk, mv, sw.scene); H = new Horde(S, Object.fromEntries(kinds.map((k, i) => [k, foes[i]])), fx); H.cam = cam; Dn = new Director(P, H, CH, cam, act); A.forest = woods; cur = A.town; cur.enter(); let rk; stone.scene.traverse(o => { if (o.isMesh && !rk) rk = o; }); C = new Cobra(S, snake, fx, rk); C.g.visible = C.hole.visible = true; H.onKill = credit; H.onCrash = () => { G.crashes++; }; H.onBurn = () => { G.burns++; }; if (CH) { fx.trailK = .38; P.ring.visible = false; Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16 }); sun.shadow.camera.updateProjectionMatrix(); } P.far = 5; P.animate(.016, 0, 0); panel(); const w = H.spawn(3, 0), w2 = H.spawn(1, -1, 'dragonkin'); H.spawn(2, -2, 'troll'); H.spawn(4, -1, 'goblin'); w2.bar.visible = w2.barBack.visible = true; w && fx.pop(V(0, 1, 0)); mg.charging(P, .5); mg.nova(P, H, () => {}); mg.wave.visible = true; if (CH) { cam.position.set(3, 1.2, 1); cam.lookAt(3, 1, -1); cam.updateMatrixWorld(); CH.clearView(P, H); CH.warm(); CH.warmAll(R, S, H, new THREE.Sprite(pickMat)); } R.compile(S, cam); R.render(S, cam); R.shadowMap.autoUpdate = false; H.clear(); fx.clear(); mg.clear(); C.clear(); G.camps = {}; G.area = 'town'; G.mode = 'menu'; menu('Snakey Quest', HELP, 'Start'); $('go').onclick = () => G.mode === 'pause' ? unpause() : start(G.mode === 'over' && P.dead ? G.area : 'town'); $('go2').onclick = () => { const f = G.mode === 'over' && G.area === 'forest'; if (!f) { G.camps = {}; G.forestDone = false; G.safe = true; } start(f ? 'town' : 'forest'); }; window.__gb = { Dn, C, A, CAMPS, travel, arrive, CH, P, H, G, T, I, S, cam, R, fx, mg, SWINGS, start, THREE }; window.__ready = true;
}
boot().catch(e => { console.error(e); window.__err = String(e.stack || e); $('mt').textContent = 'Could Not Load'; }); requestAnimationFrame(frame);
if (location.port === '8790') setInterval(() => fetch('/ping').catch(() => {}), 60000);
