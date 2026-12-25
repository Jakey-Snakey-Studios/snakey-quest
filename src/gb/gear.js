/* What he wears, seen on him and felt in the fight: the blade glows and trails in the colour of its element and gets finer with its grade, the armour takes a light tint by grade, and a Legendary piece says its name when it drops.
   main.js calls look() and glow() once a frame; both only write to a material, and nothing here makes a light or, while nothing drops, anything new.
   Worn, at the end, does what the named pieces do by their own rule. enemies.js asks it */
import * as THREE from 'three';
import { EL, GHEX, ICON, ST, title, lines, trait } from './hero.js';
import { T } from './config.js';
import { RULE } from './numbers.js';
import { HEAVY, MOVES } from './player.js';
import { openLine, rayWorld } from './arena.js';
import { play } from './audio.js';
/* the tip of the sword's trail (fx.js draws with it). The first is the plain one */
const PALE = new THREE.Color(1, .95, 1.5); export const trail = PALE.clone();
/* by grade, Plain to Legendary. steel: tint of the blade, and how rough it is. glow: how strongly an element shows. plate: tint of the armour, and how rough. Plain is the look that was signed off, and the others stay close to it */
const STEEL = [[1, 1, 1, .8], [1.05, 1.05, 1.03, .68], [.98, 1.06, 1.18, .56], [1.22, 1.07, .8, .46]], GLOW = [.22, .26, .32, .4];
const PLATE = [[1, 1, 1, .36], [.94, 1.05, .96, .35], [.87, .97, 1.15, .33], [1.17, 1.03, .8, .31]];
const GOLD = 0xffa030, WORDS = { sword: 'Sword', armour: 'Armour', charm: 'Charm' };
let who = null, blade = [], plate = [], worn = '', steady = 0; const element = new THREE.Color(0);
/* find his materials once. The armour's own are named Paladin; skin, face and hair have other names and are never touched */
function dress(P) {
  who = P; blade = []; plate = []; worn = ''; const add = (l, m) => { if (m?.emissive && !l.some(q => q.m === m)) l.push({ m, c: m.color.clone() }); };
  P.sword.traverse(o => { if (o.isMesh) add(blade, o.material); }); P.root.traverse(o => { if (o.isMesh && /^Paladin/.test(o.material.name || '')) add(plate, o.material); });
}
/* every frame: the pieces he wears now, or nothing outside the story */
export function look(P, sword, armour) {
  if (!P?.sword) return; if (who !== P) dress(P); if (!sword && !armour) { if (queue.length || el) forget(); }
  const g = Math.min(3, sword?.g || 0), a = Math.min(3, armour?.g || 0), e = sword?.el || ''; if (worn !== '' && worn.g === g && worn.a === a && worn.e === e) return; worn = { g, a, e };
  const s = STEEL[g], p = PLATE[a]; for (const { m, c } of blade) { m.color.setRGB(c.r * s[0], c.g * s[1], c.b * s[2]); m.roughness = s[3]; } for (const { m, c } of plate) { m.color.setRGB(c.r * p[0], c.g * p[1], c.b * p[2]); m.emissive.setRGB(p[0], p[1], p[2]); m.roughness = p[3]; }
  const hex = EL[e]?.[3]; steady = hex ? GLOW[g] : 0; element.set(hex || 0); trail.copy(PALE); if (hex) { const k = 1.7 / Math.max(element.r, element.g, element.b); trail.setRGB(PALE.r * .2 + element.r * k * .8, PALE.g * .2 + element.g * k * .8, PALE.b * .2 + element.b * k * .8); }
}
/* every frame, after look(). base: how strongly the gold of a ready execution pulses now, 0 when it is not ready. The gold always wins over the element */
export function glow(base) { for (const { m } of blade) { if (base > 0) m.emissive.set(GOLD); else m.emissive.copy(element); m.emissiveIntensity = base > 0 ? base : steady; } if (el || queue.length) card(); }

/* ---------- a Legendary drops ---------- */
const seen = new WeakSet(), queue = []; let el = null, left = 0, last = 0;
/* a short beam where it lies (only with fx and a place), and its name at the side of the screen, once for each piece */
export function found(it, fx, x, z) { if (it?.g !== 3) return; if (fx && x !== undefined) fx.legend?.(x, z, GHEX[3]); if (seen.has(it)) return; seen.add(it); queue.push(it); }
function forget() { queue.length = 0; left = 0; if (el) { el.remove(); el = null; } }
/* one name at a time, and only while he can see it: the clock stops for a page, a menu or a scene */
function card() {
  const now = performance.now(), dt = Math.min(.1, (now - last) / 1000), b = document.body.classList; last = now; if (!b.contains('play') || b.contains('cine')) return;
  if (left > 0) { left -= dt; if (left < .4) el.style.opacity = 0; return; } const it = queue.shift(); if (!it) { if (el) forget(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'prize'; document.getElementById('hud').append(el); }
  el.innerHTML = `<span class="ic" style="--i:url(${new URL(`assets/ui/${it.el ? EL[it.el][2] : ICON[it.slot]}.svg`, document.baseURI)})"></span><div><small>Legendary ${WORDS[it.slot]}</small><b>${title(it)}</b><span>${trait(it)?.[1] || lines(it)[0]}</span></div>`; void el.offsetWidth; el.style.opacity = 1; left = trait(it) ? 6 : 4.6;
}

/* ---------- the rules of the named pieces ----------
   ST.rs, ST.ra and ST.rc (hero.js) say which rule his sword, armour and charm have now: one each, or none outside the story. The numbers are in RULE (numbers.js).
   Whatever reaches a foe from a distance leaves alone anyone dazed, lying down, held, or who has not seen him yet. Bosses take it through hit() or scorch(), which both keep to the parts of their fights.
   A trial at a statue is about him and not about his gear: the rules sleep there */
const BLADE = /swing|rise|smash|cleave/, AWAKE = /chase|tell|recover|lunge|roar/, up = e => AWAKE.test(e.state) && !e.held && !e.up && !e.air && !e.post;
export class Worn {
  constructor(H) { this.H = H; this.line = { on: false, x: 0, z: 0, dx: 0, dz: 0, far: 0, t: 0, tick: 0 }; this.clear(); }
  /* a new place, or a new try */
  clear() { this.first = true; this.calm = 9; this.after = null; this.ice = null; this.sw = null; this.swT = 0; this.did = false; this.line.on = false; this.due = false; this.mine = false; this.fangT = 0; }
  /* every frame, from Horde.update */
  step(dt, P) {
    const H = this.H, F = RULE.fight; if (H.deaf || P.dead) { this.line.on = this.due = false; this.after = null; return; } if (this.fangT > 0) this.fangT -= dt;
    /* is a fight on? */ let near = false; for (const e of H.list) if (e.state !== 'dead' && !e.post && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < F.near) { near = true; break; } if (near) this.calm = 0; else if ((this.calm += dt) > F.gap) this.first = true;
    if (ST.ra === 'warm' && this.calm > RULE.warm.after && P.hp < P.max) P.hp = Math.min(P.max, P.hp + P.max * RULE.warm.rate * dt); if (P.scene) return;
    /* the moment a heavy strike or a counter lands, whether it met anybody or not */
    const s = P.sw; if (!s) this.sw = null; else { if (s !== this.sw || P.swT < this.swT) { this.sw = s; this.did = false; } this.swT = P.swT; if (!this.did && P.swT >= s.hit) { this.did = true; if (ST.rs === 'line' && HEAVY.includes(s)) this.light(P); else if (ST.rs === 'spark' && s === MOVES.counter && !P.dull) this.jump(P.pos.x, P.pos.z, RULE.spark, ST.sword, 0xb48cff, P.struck); } }
    if (this.due) { this.due = false; this.jump(this.dx, this.dz, RULE.look, ST.bolt, 0x9a5cff); } if (this.line.on) this.burn(dt);
  }
  /* a line of fire from his feet, straight ahead. A new one takes the place of the last */
  light(P) { const l = this.line, R = RULE.line; l.x = P.pos.x; l.z = P.pos.z; l.dx = Math.sin(P.aim); l.dz = Math.cos(P.aim); l.far = Math.min(R.far, rayWorld(l.x, l.z, l.dx, l.dz, R.far, .5).t); l.t = R.secs; l.tick = .15; l.on = true; play('nova', .3, { rate: 1.6 }); }
  burn(dt) {
    const l = this.line, R = RULE.line, H = this.H; if ((l.t -= dt) <= 0) { l.on = false; return; } H.fx.fire?.(l, dt); if ((l.tick -= dt) > 0) return; l.tick += R.every;
    for (const e of H.list) { if (!up(e) || H.shielded(e)) continue; const x = e.pos.x - l.x, z = e.pos.z - l.z, al = x * l.dx + z * l.dz, w = R.wide + e.K.wide; if (al < 0 || al > l.far + e.K.wide || Math.abs(x * l.dz - z * l.dx) > w) continue; H.scorch(e, R.dmg * ST.sword * (e.K.big ? R.big : 1)); }
  }
  /* a spark from x, z to the nearest foe on his feet that this swing has not touched */
  jump(x, z, R, k, color, not) {
    const H = this.H; let b = R.reach, t = null; for (const e of H.list) { if (!up(e) || not?.has(e)) continue; const d = Math.hypot(e.pos.x - x, e.pos.z - z); if (d > .05 && d < b && openLine(x, z, e.pos.x, e.pos.z)) { b = d; t = e; } } if (!t) return;
    const dx = t.pos.x - x, dz = t.pos.z - z; for (let i = 0; i < 14; i++) { const u = i / 13; H.fx.spark(x + dx * u + (Math.random() - .5) * .25, 1 + (Math.random() - .5) * .3, z + dz * u + (Math.random() - .5) * .25, 0, 0, 0, .12, color, .26); } play('burst', .4, { rate: 1.7, gap: .05 });
    this.mine = true; H.knock(t, R.dmg * k, dx / b, dz / b, 'bolt'); this.mine = false;
  }
  /* before a blow is counted: how hard it is */
  power(e, dmg, heavy, via) {
    this.ice = null; const r = ST.rs, P = this.H.P; if (!r || !P || this.H.deaf || !BLADE.test(via)) return dmg;
    if (r === 'next' && this.after) { if (this.after === true) this.after = P.struck; if (this.after === P.struck) dmg *= RULE.next.more; else this.after = null; }
    else if (r === 'ice' && heavy && e.chill > 0 && HEAVY.includes(P.sw)) { this.ice = e; dmg += RULE.ice.dmg * ST.sword * (e.K.big ? RULE.ice.big : 1); } return dmg;
  }
  /* it has landed, and his health is already less by it */
  landed(e, dx, dz, via) {
    const H = this.H, P = H.P, r = ST.rs, c = ST.rc; if ((!r && !c) || !P || P.dead || H.deaf) return;
    if (r === 'debt' && BLADE.test(via) && P.hp < P.max * RULE.debt.under) { P.hp += RULE.debt.heal; H.fx.burst(P.pos.x, 1, P.pos.z, 4, 2, 0xff4a4a); }
    /* it freezes by itself when the sword carries something else than frost */ if (r === 'ice' && this.ice !== e && ST.el !== 'frost' && e.hp > 0 && BLADE.test(via) && HEAVY.includes(P.sw)) { e.chill = 3; e.shock = Math.max(e.shock || 0, 3); }
    if (this.ice === e) { this.ice = null; e.chill = 0; const R = RULE.ice, x = e.pos.x, z = e.pos.z; H.fx.burst(x, 1, z, 26, 6, 0x8fd0ff); play('hitstone', .6, { rate: 1.7, gap: .05 }); for (const q of H.list) if (q !== e && up(q) && !H.shielded(q) && Math.hypot(q.pos.x - x, q.pos.z - z) < R.near + q.K.wide) H.scorch(q, R.dmg * ST.sword * (q.K.big ? R.big : 1)); }
    if (via === 'fin' && e.hp <= 0) { if (r === 'next') this.after = true; else if (r === 'bow') for (const q of H.list) { if (q === e || q.K.big || q.cap || !up(q)) continue; const x = q.pos.x - P.pos.x, z = q.pos.z - P.pos.z, d = Math.hypot(x, z) || 1; if (d < RULE.bow.near) H.hurl(q, x / d, z / d, RULE.bow.push); } }
    if (c === 'fang' && via === 'snake' && this.fangT <= 0) { this.fangT = RULE.fang.every; P.hp = Math.min(P.max, P.hp + RULE.fang.heal); } /* the sparks of a storm sword have no direction: they are not his bolts */ if (c === 'look' && via === 'bolt' && e.hp <= 0 && !this.mine && (dx || dz)) { this.due = true; this.dx = e.pos.x; this.dz = e.pos.z; }
  }
  /* a swing is about to land on him. True when his armour throws it back: a small foe goes flying, a big one loses the blow. A raised guard deals with its own */
  turn(e, P) {
    if (ST.ra !== 'first' || !this.first || this.H.deaf || P.safe > 0 || P.dead || P.rolling || P.blocking || P.scene || this.H.numb?.()) return false; this.first = false; P.safe = .35; const H = this.H, x = P.pos.x + e.lx * -.5, z = P.pos.z + e.lz * -.5; if (e.K.big) H.stopBlow(e); else H.hurl(e, -e.lx, -e.lz, RULE.first.push);
    H.fx.burst(x, 1.1, z, 30, 6, 0xffc65a); play('clang', .8, { rate: .8 }); return true;
  }
  /* that one got through. Spite throws a small foe off its feet for it */
  paid(e, P, was) { if (ST.ra === 'spite' && !this.H.deaf && P.hp < was && P.hp > 0 && !P.blocking && !e.K.big && e.state === 'lunge') this.H.hurl(e, -e.lx, -e.lz, RULE.spite.push); }
  /* a potion: story.js calls this from drink(). Not while the snake is taken from him */
  drink(G) { if (ST.rc !== 'drink' || this.H.thief) return; G.storm = Math.min(T.stormFull, G.storm + T.stormFull * RULE.drink.storm); const P = this.H.P; if (P) this.H.fx.burst(P.pos.x, 1, P.pos.z, 16, 3, 0xffc648); }
}
