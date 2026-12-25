/* The chests: shut until he opens them. He walks up, sword away, crouches, the latches drop, the lid goes up and he takes what is in it. Empty ones stay open.
   Every chest that stands still is one mesh; the one being opened is the real model with its own lid and latches, borrowed for as long as it moves. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S } from './hero.js';
import { data } from './areas.js';
import { clamp } from './config.js';
import { play } from './audio.js';
/* seconds in the model's own movement: shut, latches down, lid all the way up. BIG: the download is smaller than he needs it to be */
const SHUT = 1.6, UP = 3.6, BIG = 1.34, WIDE = 1.12;
/* his move, in seconds: when the latches go, when the lid does, when he has what was in it */
export const OPEN = { kind: 'scene', whole: true, clip: 'Open Chest', a: 0, hit: 1.5, b: 2.2, rate: 1, rest: .05 }, LATCH = .42, LID = .78, TAKE = 1.42;
/* how far in front of the chest he stops, and how long he may take to get there */
const STAND = .9, WALK = 1.4;
const small = a => a.replace(/_StingrayPBS1_0$/, '');
export const chestPart = {
  /* the shut one, the empty one, and the one that moves */
  chestKit() {
    const g = this.models?.chest; if (!g?.scene || this.lid) return !!this.lid; const m = g.scene, hold = new THREE.Group(); let mat; m.scale.set(1, 1, 1); hold.add(m); hold.scale.set(BIG * WIDE, BIG, BIG); const mix = new THREE.AnimationMixer(m), act = mix.clipAction(g.animations[0]); act.play(); act.paused = true;
    const to = t => { act.time = t; mix.update(0); hold.updateMatrixWorld(true); }, parts = [], loot = []; m.traverse(o => { if (!o.isMesh) return; mat = o.material; o.castShadow = o.receiveShadow = true; if (/^(gold|skull)/.test(small(o.name))) loot.push(o); else parts.push(o); });
    /* nearly black as it was made, and he has to find it under trees at dusk: warm wood, with a little light of its own. What is in it shines like gold */
    mat.color.setRGB(2.7, 2.05, 1.45); mat.emissiveMap = mat.map; mat.emissive.setRGB(1, .72, .45); mat.emissiveIntensity = .5; mat.envMapIntensity = 1.6; const rich = mat.clone(); rich.color.setRGB(1.25, .78, .2); rich.emissive.setRGB(1, .55, .1); rich.emissiveIntensity = .55; for (const o of loot) if (/^gold/.test(o.name)) o.material = rich;
    const still = t => { to(t); return mergeGeometries(parts.map(o => { const q = o.geometry.clone(); for (const k in q.attributes) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k); return q.applyMatrix4(o.matrixWorld); })); };
    this.lid = { g: hold, to, full: on => loot.forEach(o => { o.visible = on; }), mat, shut: still(0), open: still(UP) }; to(0); hold.visible = false; return true;
  },
  /* chests go in when an area is made */
  furnish(area) {
    const G0 = this.areaOf(area)?.group; if (!G0 || this.chests.some(q => q.area === area) || !this.chestKit()) return;
    for (const q of data(area).CHESTS) { const g = new THREE.Mesh(this.lid.shut, this.lid.mat); g.castShadow = g.receiveShadow = true; g.position.set(q.x, 0, q.z); g.rotation.y = q.yaw; G0.add(g); this.chests.push({ ...q, area, g }); }
  },
  /* as the save has them */
  dressChests() { if (this.opening?.go && this.P.sword) this.P.sword.visible = true; this.opening = null; if (!this.lid) return; this.lid.g.visible = false; for (const q of this.chests) { q.g.visible = true; q.g.geometry = S.chests[q.id] ? this.lid.open : this.lid.shut; } },
  /* the button was pressed */
  useChest(c) { if (this.opening) return; const P = this.P, q = this.chests?.find(k => k.id === c.id); if (!q || !P.len?.[OPEN.clip] || !this.lid) { this.openChest(c); return; } this.opening = { c, q, t: 0, go: false, had: false, n: 0, d: 9 }; },
  /* before he moves: to the front of the chest by himself, facing it */
  lead(I, dt) {
    const o = this.opening, P = this.P; if (!o || o.go) return; const c = o.c, a = c.x + Math.sin(c.yaw) * STAND - P.pos.x, b = c.z + Math.cos(c.yaw) * STAND - P.pos.z, l = Math.hypot(a, b), face = Math.atan2(c.x - P.pos.x, c.z - P.pos.z);
    if (P.dead || P.rolling || P.scene) { this.opening = null; return; } I.mx = I.mz = 0; I.block = false; if (P.busy || P.sw) { if ((o.t += dt) > WALK) this.opening = null; return; } P.stance = 0; o.t += dt; o.n = l < o.d - .004 ? 0 : o.n + dt; o.d = Math.min(o.d, l);
    if (l > .1 && o.t < WALK && o.n < .25) { const k = clamp(l * 2.4, .3, .75); I.mx = a / l * k; I.mz = b / l * k; P.aim = l > .35 ? Math.atan2(a, b) : face; return; }
    P.aim = P.lockA = face; P.startMove(OPEN, null, null); P.did = true; o.go = true; o.t = 0; P.vel.set(0, 0, 0);
    const g = this.lid.g; o.q.g.parent.add(g); g.position.copy(o.q.g.position); g.rotation.y = c.yaw; this.lid.to(0); this.lid.full(true); g.visible = true; o.q.g.visible = false;
  },
  stepChest() {
    const o = this.opening, P = this.P; if (!o?.go) return; const on = P.sw === OPEN, t = on ? P.swT : 9, c = o.c;
    /* he let go of it before the lid was up (a dodge, a blow): it falls shut again */ if (!on && !o.had) { this.opening = null; this.lid.g.visible = false; o.q.g.visible = true; if (P.sword) P.sword.visible = true; play('drop', .5); return; }
    P.stance = 0; if (P.sword) P.sword.visible = !on || t > OPEN.b - .25;
    if (t > LATCH && !o.a) { o.a = 1; play('click', .8, { rate: .8 }); } if (t > LID && !o.b) { o.b = 1; play('creak', .7, { rate: 1.25 }) || play('door', .5, { rate: 1.3 }); }
    if (on) { const k = clamp((t - LATCH) / (LID - LATCH), 0, 1), l = clamp((t - LID) / .62, 0, 1), e = 1 - (1 - l) * (1 - l); this.lid.to(SHUT + (2.6 - SHUT) * k + (UP - 2.6) * e); if (l > .2 && !o.had && Math.random() < .6) this.fx.spark(c.x + (Math.random() - .5) * .7, .4, c.z + (Math.random() - .5) * .4, (Math.random() - .5) * .5, 1.1 + Math.random(), (Math.random() - .5) * .5, .07, 0xffd27a, .7, 1); }
    if (t > TAKE && !o.had) { o.had = true; this.openChest(c); this.lid.full(false); }
    if (!on) { this.opening = null; o.q.g.geometry = this.lid.open; o.q.g.visible = true; this.lid.g.visible = false; if (P.sword) P.sword.visible = true; }
  },
  /* a glint of gold on one that is still shut, so it is seen from the path */
  chestGlow(dt) { if (!this.wild || Math.random() > dt * 9) return; const P = this.P.pos; for (const c of data(this.area).CHESTS) { if (S.chests[c.id] || this.opening?.c === c || Math.hypot(P.x - c.x, P.z - c.z) > 17) continue; this.fx.spark(c.x + (Math.random() - .5) * 1.1, .45 + Math.random() * .3, c.z + (Math.random() - .5) * .7, 0, .4, 0, .08, 0xffcf70, 1); } },
  /* shut, right in front of him, and somebody is too close to turn his back on */
  heldBack() { if (!this.wild || this.use || this.opening || this.P.dead) return ''; const P = this.P.pos; for (const c of data(this.area).CHESTS) if (!S.chests[c.id] && Math.hypot(P.x - c.x, P.z - c.z) < 2.1) return 'Clear The Foes To Open This'; return ''; },
};
