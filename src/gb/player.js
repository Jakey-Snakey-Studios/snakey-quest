/* Jakey: 8-way legs, sword in the right hand, magic from the left, roll on the whole body. */
import { lightShadow } from './light.js';
import * as THREE from 'three';
import { T, WEB, clamp, wrap, damp } from './config.js';
import { collide, pathOpen } from './arena.js';
import { ST } from './hero.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), LOWER = /^(Hips|LeftUpLeg|LeftLeg|LeftFoot|LeftToeBase|RightUpLeg|RightLeg|RightFoot|RightToeBase)\./, GRIP = /^RightHand(Thumb|Index|Middle|Ring|Pinky)/;
const QF = new THREE.Quaternion(), FLIP = new THREE.Vector3(.161, -.271, .371).cross(new THREE.Vector3(0, 1, 0)).normalize();
const DIRS = ['Forward', 'Forward Left', 'Left', 'Backward Left', 'Backward', 'Backward Right', 'Right', 'Forward Right'], RUN = 3.17, SPRINT = 4.75, R0 = .6, R1 = 1.95, SS = 'Sword Sword And Shield ', GUARD = SS + 'Idle (4)', CAST = SS + 'Casting (2)', NOVA = 'Magic Standing 2H Magic Area Attack 01', DEATH = SS + 'Death';
/* the combo: clip, start, contact and end (seconds in the clip), playback speed, damage, reach, half arc, push */
export const SWINGS = [
  { via: 'swing0', clip: SS + 'Slash', a: .33, hit: .63, b: .98, rate: 2.0, dmg: 28, reach: 1.9, arc: 1.15, push: 1.6, most: 3 },
  { via: 'swing1', clip: SS + 'Slash (5)', a: .33, hit: .62, b: .98, rate: 2.0, dmg: 28, reach: 1.9, arc: 1.15, push: 1.6, most: 3 },
  { via: 'swing0', clip: SS + 'Slash (3)', a: .46, hit: .84, b: 1.24, rate: 2.0, dmg: 36, reach: 2.1, arc: 1.4, push: 2.4, most: 5 },
  /* the closer: one full turn, everyone round him */
  { via: 'swing2', clip: SS + 'Attack (2)', a: .06, hit: .60, b: 1.02, rate: 1.55, dmg: 62, reach: 2.35, arc: 3.2, push: 6, most: 8, rest: .3, legs: true, heavy: true },
];
/* the heavy button. What it does depends on how many light hits came before it */
export const HEAVY = [
  { via: 'swing2', clip: SS + 'Slash (2)', a: .24, hit: .74, b: 1.12, rate: 1.4, dmg: 74, reach: 2.3, arc: 1.1, push: 5, most: 4, rest: .16, legs: true, heavy: true },
  /* rising cut: lifts small foes into the air */
  { via: 'rise', clip: SS + 'Slash (2)', a: 1.02, hit: 1.26, b: 1.72, rate: 1.55, dmg: 44, reach: 2.1, arc: 1.0, push: 1, most: 3, rest: .05, legs: true, heavy: true },
  /* lunge: straight through a line of them */
  { via: 'swing2', clip: SS + 'Attack (3)', a: .42, hit: .80, b: 1.14, rate: 1.6, dmg: 72, reach: 2.7, arc: .5, push: 7, most: 6, rest: .16, legs: true, heavy: true, dash: 9 },
  /* leaping smash: the ground breaks all round him */
  { via: 'smash', clip: SS + 'Slash (4)', a: .6, hit: 1.40, b: 1.95, rate: 1.75, dmg: 96, reach: 3.1, arc: 3.2, push: 7, most: 12, rest: .2, legs: true, heavy: true, dash: 5, up: true },
];
/* sword button straight out of a roll */
export const RUSH = { ...HEAVY[2], dmg: 54, rate: 2.05, rest: .05, most: 4 };
/* whole-body moves: he plants himself and the move owns his legs too. kind says what happens at contact */
export const MOVES = {
  cut: { kind: 'fin', whole: true, clip: SS + 'Slash (2)', a: .28, hit: .74, b: 1.22, rate: 1.75 },
  leap: { kind: 'fin', whole: true, clip: SS + 'Slash (4)', a: .56, hit: 1.36, b: 1.95, rate: 1.75, up: true },
  fell: { kind: 'fin', whole: true, clip: SS + 'Slash (4)', a: .56, hit: 1.30, b: 1.95, rate: 1.75, up: true },
  call: { kind: 'call', whole: true, clip: NOVA, a: .45, hit: 1.0, b: 1.55, rate: 1.35 },
  /* the answer to a blow: across and through, whoever threw it. Fought like a swing, so it has no kind */
  counter: { via: 'swing2', clip: SS + 'Slash (5)', a: .36, hit: .62, b: 1.0, rate: 1.75, dmg: 48, reach: 2.3, arc: 1.3, push: 4, most: 3, legs: true, heavy: true },
  kick: { kind: 'kick', whole: true, clip: SS + 'Kick', a: .20, hit: .56, b: .98, rate: 1.7 },
};
/* at ease: arms down, a look round now and then, and a walk that is not a run. How long each is stood for: the quiet pose a few times over, then a look */
const REST = 'Calm Idle', STROLL = 'Calm Walk', LOOKS = [REST, REST, REST, REST, 'Calm Look', REST, REST, REST, REST, REST, 'Calm Look 2'], STEP = .98;
const BLOCK = SS + 'Block Idle', IMPACT = SS + 'Impact', EXTRA = [SS + 'Attack', SS + 'Power Up', SS + 'Jump (2)'].map(clip => ({ clip })), ALL = [...SWINGS, ...HEAVY, ...Object.values(MOVES), ...EXTRA];
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), q1 = Q(), q2 = Q(), q3 = Q();
/* forward travel is taken out of every clip: the game moves him, the clip only animates him */
function inPlace(c) { for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) for (let i = 0; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 1] = t.values[1]; } return c; }
function ringGeo() { const s = new THREE.Shape(); s.absarc(0, 0, .53, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, .47, 0, Math.PI * 2); s.holes.push(h); const a = new THREE.Shape([new THREE.Vector2(-.17, -.56), new THREE.Vector2(0, -.82), new THREE.Vector2(.17, -.56)]); return new THREE.ShapeGeometry([s, a], 24).rotateX(-Math.PI / 2).scale(1, 1, 1); }
const part = (c, low) => new THREE.AnimationClip(c.name + (low ? ' L' : ' U'), c.duration, c.tracks.filter(t => LOWER.test(t.name) === low && !/morph/i.test(t.name) && !/scale$/.test(t.name) && !GRIP.test(t.name)));
export class Player {
  constructor(S, gltf, moves, sword) {
    this.root = new THREE.Group(); S.add(this.root); const m = gltf.scene; this.root.add(m); this.bone = {}; let sk;
    m.traverse(o => { if (o.name) this.bone[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.metalness = 0; if (/^Paladin/.test(o.material.name)) { o.material.color.setScalar(2.3); o.material.roughness = .36; } if (o.material.map) { o.material.emissive.set(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = /^Paladin/.test(o.material.name) ? .34 : .13; } /* a little light of his own, so he stands out in the shade */ } if (o.isSkinnedMesh) sk = o.skeleton; });
    /* the sockets inside the character file are misplaced: hang the sword from the hand using its rest position (fit2.py, Socket_HandR) */
    const hi = sk.bones.indexOf(this.bone.RightHand); new THREE.Matrix4().multiplyMatrices(sk.boneInverses[hi], new THREE.Matrix4().makeTranslation(-.424, .735, .099)).decompose(sword.position, sword.quaternion, sword.scale); this.bone.RightHand.add(sword); sword.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.color.multiplyScalar(1.35); o.material.metalness = .85; o.material.roughness = .8; o.material.envMapIntensity = 2; o.frustumCulled = false; } }); this.sword = sword;
    /* he draws after the crowd and marks his pixels; whatever is hidden behind something then shows as a blue shape, so a horde can never bury him */
    const shade = []; this.root.traverse(o => { if (!o.isMesh) return; o.renderOrder = 1; Object.assign(o.material, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); lightShadow(o); shade.push(o); }); this.meshes = shade; this.sil = [];
    const sm = new THREE.MeshBasicMaterial({ color: 0x3a719c, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, toneMapped: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); for (const o of shade) { const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry.userData.far || o.geometry, sm) : new THREE.Mesh(o.geometry, sm); if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.renderOrder = 2; c.frustumCulled = false; o.parent.add(c); this.sil.push(c); }
    this.back = [this.bone.Spine, this.bone.Spine1, this.bone.Spine2]; this.mix = new THREE.AnimationMixer(m); this.a = {}; this.len = {}; this.uppers = [];
    const reg = c => { inPlace(c); this.len[c.name] = c.duration; for (const low of [true, false]) { const a = this.mix.clipAction(part(c, low)); a.play(); a.timeScale = 0; this.a[c.name + (low ? 'L' : 'U')] = a; } if (c.name === GUARD) { const g = this.mix.clipAction(new THREE.AnimationClip('grip', c.duration, c.tracks.filter(t => GRIP.test(t.name) && !/scale$/.test(t.name)))); g.play(); g.timeScale = 0; } };
    gltf.animations.forEach(reg);
    for (const [n, d] of Object.entries(moves)) { const t = Float32Array.from({ length: d.n }, (_, i) => i * d.dt); reg(new THREE.AnimationClip(n, t[t.length - 1], [new THREE.VectorKeyframeTrack('Hips.position', t, d.hip), ...Object.entries(d.q).map(([b, v]) => new THREE.QuaternionKeyframeTrack(b + '.quaternion', t, v))])); }
    for (const k in this.a) this.set(k, 0, 0);
    /* where each upper-body clip turns the chest when played on its own legs: the target when it plays over running legs */
    this.chest = {}; for (const n of new Set([GUARD, ...LOOKS, STROLL, CAST, NOVA, BLOCK, IMPACT, ...ALL.map(s => s.clip)])) { const L = this.len[n], out = []; for (let i = 0; i <= 40; i++) { this.set(n + 'L', 1, i / 40 * L * .999); this.set(n + 'U', 1, i / 40 * L * .999); this.mix.update(0); m.updateMatrixWorld(true); out.push(this.chestYaw()); } this.set(n + 'L', 0, 0); this.set(n + 'U', 0, 0); this.chest[n] = out; }
    /* ring with a pointer: shows through the crowd, but never over his own body, so his place and facing always read */
    const ring = new THREE.Mesh(ringGeo(), new THREE.MeshBasicMaterial({ color: 0x66c8ff, transparent: true, opacity: .75, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc })); ring.position.y = .02; this.root.add(ring); this.ring = ring;
    this.pos = this.root.position; this.vel = V(); this.hand = V(); this.tip = V(); this.hilt = V(); this.reset();
  }
  reset() { this.pos.set(0, 0, 0); this.vel.set(0, 0, 0); this.yaw = this.aim = 0; this.hp = this.max = ST.hp; this.mana = this.mmax = ST.mana; this.rollT = 0; this.cool = 0; this.safe = 0; this.phase = 0; this.dead = 0; this.lx = this.lz = 0; this.rw = this.dw = 0; this.steps = 0; this.castT = 9; this.castW = 0; this.boltT = 0; this.sw = null; this.swT = 0; this.swW = 0; this.next = 0; this.combo = 0; this.comboT = 0; this.chargeT = 0; this.novaT = 9; this.restT = 0; this.novaW = 0; this.root.rotation.y = 0; this.kickT = 0; this.lock = 0; this.wh = 0; this.goal = null; this.foe = null; this.sw0 = null; this.scene = null; this.blocking = false; this.blockT = 0; this.blockW = 0; this.blockCool = 0; this.hitT = 9; this.nextH = this.next2H = false; this.next2 = 0; this.sinceRoll = 9; this.mixT = 0; this.was = null; this.pos.y = 0; this.tgt = null; this.tempo = 1; this.holdT = 0; this.held2 = true; this.finWish = this.ctrWish = 0; this.ctrHold = false; this.webbed = this.webCut = 0; this.rollFar = 1; }
  get rolling() { return this.rollT > 0; }
  get busy() { return this.rolling || this.dead || this.novaT < (T.combat ? .26 : .4); }
  startRoll(x, z) { if (this.rolling || this.cool > 0 || this.dead) return false; const l = Math.hypot(x, z); if (l < .2) { x = Math.sin(this.aim); z = Math.cos(this.aim); } else { x /= l; z /= l; } this.rx = x; this.rz = z; this.rollT = this.rollD = T.rollTime; this.rollFar = this.webbed > 0 ? WEB.dodge : 1; this.tgt = null; this.cool = T.rollTime + (T.combat ? Math.max(0, T.dodgeCool - ST.dodge) : T.rollCool); this.safe = Math.min(T.rollSafe, T.rollTime * .8); this.sw = null; this.next = this.next2 = 0; this.chargeT = 0; return true; }
  /* a press during a swing is remembered and becomes the next hit of the combo */
  swing(heavy = false) { if (this.busy || this.restT > 0) { if (this.restT > 0) { this.late = .3; this.nextH = heavy; } return null; } if (this.sw) { if (this.next > 0) { this.next2 = .5; this.next2H = heavy; } else { this.next = .38; this.nextH = heavy; } return null; } return this.startSwing(heavy); }
  startSwing(heavy = false) { const n = this.combo, s = !heavy && this.sinceRoll < .3 ? RUSH : heavy ? HEAVY[Math.min(n, 3)] : SWINGS[n % SWINGS.length]; this.combo = heavy ? 0 : s === RUSH ? 1 : (n + 1) % SWINGS.length; this.sinceRoll = 9; this.sw = s; this.swT = s.a; this.comboT = .6; this.next = this.next2; this.nextH = this.next2H; this.next2 = this.late = 0; this.struck = new Set(); this.did = false; this.chargeT = 0; this.castT = 9; this.blocking = false; if (this.webbed > 0 && ++this.webCut >= WEB.cuts) this.webbed = this.webCut = 0; return s; }
  counter() { this.sw = MOVES.counter; this.swT = this.sw.a; this.next = this.next2 = this.late = 0; this.restT = 0; this.struck = new Set(); this.did = false; this.chargeT = 0; this.castT = 9; this.blocking = false; this.combo = 1; this.comboT = .6; this.safe = Math.max(this.safe, .55); return this.sw; }
  /* where a strike's target is: how far he still has to go, and the swing is held back while his feet catch up, so the blade lands as he arrives */
  reach(dt) {
    const e = this.tgt, s = this.sw; this.slowUp = 1; this.go = null; if (!e || !s || s.whole || this.swT > s.hit - .01) { if (!s || this.swT > s.hit) this.tgt = null; return; } if (e.state === 'dead' || e.held) { this.tgt = null; return; }
    const x = e.pos.x - this.pos.x, z = e.pos.z - this.pos.z, l = Math.hypot(x, z) || .01, far = Math.max(0, l - (1.25 + e.K.wide - .32)), left = Math.max(dt, (s.hit - this.swT) / s.rate / T.swingRate / this.tempo), v = far / left; if (v > 13) this.slowUp = Math.max(.3, 13 / v);
    const k = Math.min(13, v) / l; this.go = [x * k, z * k]; this.aim = this.lockA = Math.atan2(x, z); this.lock = Math.max(this.lock, .12);
  }
  /* can a new whole-body move cut in now? not in the middle of another, or before a swing has landed */
  get free() { return !this.busy && (!this.sw || this.swT > this.sw.hit + (this.sw.whole ? .2 : .06)); }
  startMove(s, goal, foe) { this.sw = s; this.swT = s.a; this.next = this.next2 = 0; this.combo = 0; this.did = false; this.dash = 0; this.goal = goal; this.foe = foe; this.chargeT = 0; this.castT = 9; this.restT = 0; this.struck = new Set(); this.wait = (s.b - s.a) / s.rate / T.swingRate; if (s.kind !== 'kick') this.safe = Math.max(this.safe, this.wait); }
  update(dt, I, slow) {
    this.hitT += dt; this.blockCool = Math.max(0, this.blockCool - dt); this.sinceRoll = this.rolling ? 0 : this.sinceRoll + dt;
    /* in an execution the director places him: only the pose is worked out here */
    if (this.scene) { this.sw = this.scene; this.vel.set(0, 0, 0); this.newSwing = null; this.blocking = false; this.yaw = wrap(this.yaw + wrap(this.aim - this.yaw) * (1 - Math.exp(-30 * dt))); this.root.rotation.y = this.yaw; this.animate(dt, 0, 0); return; }
    /* guard: up while the button is held and his hands are free. The first moment of it is the parry */
    { const can = I.block && !this.busy && !this.chargeT && (!this.sw || (!this.sw.whole && this.swT > this.sw.hit + .1)); if (can && !this.blocking && this.blockCool <= 0) { this.blocking = true; this.blockT = 0; this.sw = null; this.next = this.next2 = 0; this.castT = 9; } else if (!can && this.blocking) { this.blocking = false; this.blockCool = .28; } if (this.blocking) this.blockT += dt; }
    this.kickT = Math.max(0, this.kickT - dt);
    this.cool = Math.max(0, this.cool - dt); this.safe = Math.max(0, this.safe - dt); this.next = Math.max(0, this.next - dt); this.next2 = Math.max(0, this.next2 - dt); this.castT += dt; this.novaT += dt; if (!(this.webbed > 0) || this.novaT < .1) this.webbed = this.webCut = 0; /* a blast tears the web */ else this.webbed -= dt; this.newSwing = null; this.restT = Math.max(0, (this.restT || 0) - dt);
    this.reach(dt);
    /* a finisher from a distance: he runs in first, the move itself waits until he is close */
    const via = this.goal?.via; if (via?.length) { const n = via[1] || this.goal; if (this.dash > .95) via.length = 0; else if (Math.hypot(via[0].x - this.pos.x, via[0].z - this.pos.z) < .22 || pathOpen(this.pos.x, this.pos.z, n.x, n.z, .29)) via.shift(); } const to = via?.[0] || this.goal; if (via) this.safe = Math.max(this.safe, .12);
    const far = this.sw?.kind === 'fin' && this.goal && !this.did && this.swT <= this.sw.a + .02 && (via?.length || Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z) > 1.9) && (this.dash += dt) < (via ? 1.1 : .7); this.dashing = far; if (this.sw?.kind === 'fin') this.safe = Math.max(this.safe, .12);
    if (far) { const x = to.x - this.pos.x, z = to.z - this.pos.z, l = Math.hypot(x, z) || 1, s = via?.length ? Math.min(12.5, 3 + l * 9) : 12.5; this.vel.x = damp(this.vel.x, x / l * s, 22, dt); this.vel.z = damp(this.vel.z, z / l * s, 22, dt); }
    else if (this.sw) { this.swT += dt * this.sw.rate * T.swingRate * this.tempo * this.slowUp; if (this.swT > this.sw.hit + .16 && this.next > 0 && !this.sw.rest) this.newSwing = this.startSwing(this.nextH); else if (this.swT >= this.sw.b) { this.sw0 = this.sw; this.restT = this.sw.rest || 0; this.sw = null; } } else { if (this.late > 0 && !this.restT && !this.busy) this.newSwing = this.startSwing(this.nextH); else if ((this.comboT -= dt) <= 0) this.combo = 0; } this.late = Math.max(0, (this.late || 0) - dt);
    if (this.dead) this.vel.multiplyScalar(Math.exp(-8 * dt));
    else if (this.rolling) { const u = 1 - this.rollT / this.rollD, k = (1.35 - .7 * u) * T.rollDist * this.rollFar / this.rollD; this.vel.set(this.rx * k, 0, this.rz * k); this.rollT -= dt; if (this.rollT <= 0) { this.rollT = 0; const s = Math.min(T.moveSpeed, Math.hypot(this.vel.x, this.vel.z)); this.vel.set(this.rx * s, 0, this.rz * s); } }
    else if (far) ;
    else if (this.sw?.whole && this.swT < this.sw.hit + (this.sw.kind === 'kick' ? .18 : .3)) { const left = Math.max(.04, (this.sw.hit - .1 - this.swT) / this.sw.rate / T.swingRate); let x = 0, z = 0; if (this.goal && this.swT < this.sw.hit - .06) { x = (this.goal.x - this.pos.x) / left; z = (this.goal.z - this.pos.z) / left; const l = Math.hypot(x, z); if (l > 13) { x *= 13 / l; z *= 13 / l; } } this.vel.x = damp(this.vel.x, x, 40, dt); this.vel.z = damp(this.vel.z, z, 40, dt); }
    else if (this.go) { this.vel.x = damp(this.vel.x, this.go[0], 60, dt); this.vel.z = damp(this.vel.z, this.go[1], 60, dt); }
    else { const s = T.moveSpeed * (this.blocking ? .42 : slow) * (this.webbed > 0 ? WEB.slow : 1); let x = I.mx * s, z = I.mz * s; if (this.sw && this.swT < this.sw.hit + .04 && this.gap > (T.combat ? 1.15 : .8)) { const l = this.lunge ?? T.step; x += Math.sin(this.aim) * l; z += Math.cos(this.aim) * l; } this.vel.x = damp(this.vel.x, x, T.accel, dt); this.vel.z = damp(this.vel.z, z, T.accel, dt); }
    const ox = this.pos.x, oz = this.pos.z; { const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .2)); for (let i = 0; i < n; i++) { this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n; collide(this.pos, .3); } }
    const rx = (this.pos.x - ox) / dt, rz = (this.pos.z - oz) / dt;                     /* real speed: his legs stop when a wall stops him */
    const face = this.rolling ? Math.atan2(this.rx, this.rz) : this.aim; if (!this.dead) this.yaw = wrap(this.yaw + wrap(face - this.yaw) * (1 - Math.exp(-(this.rolling ? 40 : T.turn) * dt))); this.root.rotation.y = this.yaw;
    this.animate(dt, rx, rz);
  }
  set(n, w, t) { const a = this.a[n]; a.enabled = w > .001; a.weight = a._effectiveWeight = w; if (t !== undefined) a.time = t; }
  animate(dt, vx, vz) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.lz = damp(this.lz, vx * s + vz * c, 18, dt); this.lx = damp(this.lx, vx * c - vz * s, 18, dt); const sp = Math.hypot(this.lx, this.lz);
    this.wh = (this.sw?.whole || this.sw?.legs) && !this.dashing ? Math.min(1, this.wh + dt * 16) : Math.max(0, this.wh - dt * 7); const mv = clamp(sp / 1.1, 0, 1) * (1 - this.wh), fast = clamp((sp - RUN) / (SPRINT - RUN), 0, 1), stride = this.calm > .5 ? STEP : (RUN + (SPRINT - RUN) * fast) * .5167, before = this.phase; this.phase = (this.phase + Math.max(sp, mv * 1.4) / stride * dt) % 1;
    if (mv > .5 && !this.rolling && ((before < .25 && this.phase >= .25) || (before < .75 && this.phase >= .75))) this.steps++;
    const to = (v, on, up, dn) => on ? Math.min(1, v + dt * up) : Math.max(0, v - dt * dn);
    this.rw = to(this.rw, this.rolling, 11, 8); this.dw = this.dead ? to(this.dw, 1, 9, 9) : 0; const w0 = this.swW; this.swW = to(this.swW, this.sw, 15, 7); this.novaW = to(this.novaW, this.chargeT > 0 || this.novaT < .45, 9, 6); this.castW = to(this.castW, this.castT < .36 && !this.sw, 24, 7); this.blockW = to(this.blockW, this.blocking && !this.sw, 16, 9);
    const full = (1 - this.rw) * (1 - this.dw), wS = this.swW, wN = (1 - wS) * this.novaW, wC = (1 - wS - wN) * this.castW, wB = (1 - wS - wN - wC) * this.blockW, wG = Math.max(0, 1 - wS - wN - wC - wB), still = (1 - mv) * full, U = {}, L = {}, tm = {};
    const put = (n, w, t) => { U[n] = (U[n] || 0) + w * full; L[n] = (L[n] || 0) + w * still; tm[n] = t; };
    this.it = ((this.it || 0) + dt) % 2.5; for (const q of ALL) put(q.clip, 0, 0); { /* ease: 0 on his guard, 1 at ease, 2 at ease and looking about. A strike, a guard or a step out of a calm scene ends it at once */ const on = this.ease && this.len[REST] && !this.sw && !this.scene && !this.blocking && !this.rolling && !this.dead && !(this.chargeT > 0), k = this.calm = on ? Math.min(1, (this.calm || 0) + dt * 3) : Math.max(0, (this.calm || 0) - dt * 14); if (!k) { this.lookI = this.lookT = 0; } else { this.lookT += dt; const n = this.ease > 1 ? LOOKS[this.lookI] : REST; if (this.lookT >= this.len[n]) { this.lookT = 0; this.lookI = this.ease > 1 ? (this.lookI + 1) % LOOKS.length : 0; } }
      const n = LOOKS[this.lookI || 0], e = k * k * (3 - 2 * k); for (const c of LOOKS) put(c, 0, 0); put(GUARD, wG * (1 - e), this.it); put(n, wG * e * (1 - mv), Math.min(this.lookT, this.len[n] - .001)); const w = this.phase * (this.len[STROLL] - .001); put(STROLL, wG * e * mv, w); L[n] = wG * e * still; L[STROLL] = e * mv * full; this.eased = e; } { const h = this.hitT < .34 ? 1 : 0; put(BLOCK, wB * (1 - h), this.it % 1.3); put(IMPACT, wB * h, Math.min(.7, .08 + this.hitT * 1.5)); }
    const sw = this.sw || this.sw0 || SWINGS[0], at = this.sw ? this.swT : sw.b;
    /* one move flows into the next: the last pose fades out over a few frames instead of snapping */
    if (this.was && (this.was.clip !== sw.clip || Math.abs(this.was.t - at) > .3) && w0 > .05) { this.mixT = .1; this.from = { ...this.was }; } this.mixT = Math.max(0, this.mixT - dt); const old = this.mixT > 0 && this.from.clip !== sw.clip ? this.mixT / .1 : 0; this.was = { clip: sw.clip, t: at };
    if (old) put(this.from.clip, wS * old, this.from.t); put(sw.clip, wS * (1 - old), at); this.castA = damp(this.castA || 0, this.castW < .1 ? .62 : this.castT < .05 ? .5 : .74, this.castW < .1 ? 200 : 32, dt); put(CAST, wC, this.castA);
    /* charge holds the arms up; letting go plays the slam */
    if (sw.clip !== NOVA || !wS) put(NOVA, wN, this.novaT < .6 ? .98 + this.novaT * 1.5 : .45 + .5 * clamp(this.chargeT / T.charge, 0, 1));
    for (const n in U) { this.set(n + 'U', U[n], tm[n]); this.set(n + 'L', L[n], tm[n]); }
    const ang = (Math.atan2(this.lx, this.lz) / (Math.PI / 4) + 8) % 8, i0 = Math.floor(ang) % 8, i1 = (i0 + 1) % 8, f = ang - Math.floor(ang);
    for (let i = 0; i < 8; i++) { const d = (i === i0 ? 1 - f : i === i1 ? f : 0) * mv * full * (1 - this.eased); for (const [k, w] of [['Run', 1 - fast], ['Sprint', fast]]) { const n = 'Rifle ' + k + ' ' + DIRS[i]; this.set(n + 'L', d * w, this.phase * (this.len[n] - .001)); } }
    const ru = this.rolling ? 1 - this.rollT / this.rollD : 1, rt = R0 + (R1 - R0) * ru; for (const x of 'LU') { this.set('roll' + x, this.rw * (1 - this.dw), rt); this.set(DEATH + x, this.dw, Math.min(this.len[DEATH] - .01, this.dead * 1.6)); } if (this.dead) this.dead += dt;
    this.mix.update(0); this.root.updateMatrixWorld(true);
    this.easy = damp(this.easy || 0, this.relaxed ? mv : 0, 8, dt);
    /* turn the spine so the upper body does what its clip meant, whatever the legs are doing */
    let want = 0; for (const n in U) if (U[n] > .001) want += U[n] / Math.max(.001, full) * this.curve(n, tm[n]) * (n === GUARD ? 1 - .8 * this.easy : 1); this.err = clamp(wrap(this.aim + want - this.chestYaw()), -1.4, 1.4) * full; if (Math.abs(this.err) > 1e-3) for (const b of this.back) { q1.setFromAxisAngle(UP, this.err / 3); this.worldTurn(b, q1); }
    /* the roll was made for a grown man: swing each arm out until the fist clears his bigger head */
    if (this.rw > .02 && !this.dw) for (const [arm, hand, far] of [['RightArm', 'RightHand', .40], ['LeftArm', 'LeftHand', .29]]) { const A = this.bone[arm]; this.bone.Head.getWorldPosition(v1); v2.set(0, 1, 0).transformDirection(this.bone.Head.matrixWorld); v1.addScaledVector(v2, .12); this.bone[hand].getWorldPosition(v2); const d = v2.distanceTo(v1), need = far * this.rw; if (d >= need) continue; A.getWorldPosition(v3); v4.copy(v2).sub(v1).setLength(need).add(v1).sub(v3).normalize(); v2.sub(v3).normalize(); q1.setFromUnitVectors(v2, v4); this.worldTurn(A, q1); }
    { const f = clamp(this.rw * 1.6, 0, 1) * (1 - this.dw), s = this.sword; if (!this.grip) this.grip = s.quaternion.clone(); if (!this.xray) { this.xray = []; s.traverse(o => { if (o.isMesh && o.material.depthFunc === THREE.GreaterDepth) this.xray.push(o); }); } for (const o of this.xray) o.visible = !f; for (const o of this.sil) if (this.scene || !this.xray.includes(o)) o.visible = !this.scene; s.quaternion.copy(this.grip); if (f > 0) s.quaternion.multiply(QF.setFromAxisAngle(FLIP, Math.PI * f)); } /* a roll brings both fists to his face: turn the blade outward for it */
    this.root.updateMatrixWorld(true); this.sword.localToWorld(this.tip.set(.226, -.379, .522)); this.sword.localToWorld(this.hilt.set(.0, -.02, 0)); this.bone.LeftHandMiddle1.getWorldPosition(this.hand);
  }
  curve(n, t) { const a = this.chest[n]; if (!a) return 0; const x = clamp(t / this.len[n], 0, 1) * 40, i = Math.min(39, x | 0); return a[i] + wrap(a[i + 1] - a[i]) * (x - i); }
  chestYaw() { this.bone.LeftArm.getWorldPosition(v1); this.bone.RightArm.getWorldPosition(v2); return wrap(Math.atan2(v1.x - v2.x, v1.z - v2.z) - Math.PI / 2); }
  worldTurn(b, r) { b.parent.getWorldQuaternion(q2); q3.copy(q2).invert().multiply(r).multiply(q2); b.quaternion.premultiply(q3); b.updateMatrixWorld(true); }
}
