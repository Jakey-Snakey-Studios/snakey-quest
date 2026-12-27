/* Every feel number in one place. The tuning panel (Tab) edits the ones listed in PANEL. */
import { FIGHT } from './numbers.js';
export const T = {
  /* metres a second: over open ground, and with a foe near. turn: the most his body turns, radians a second (780 degrees). accel: how soon he has the speed the stick asks for */ moveSpeed: 4.7, fightSpeed: 3.4, castMove: .84, chargeMove: .45, swingMove: .4, accel: 14, turn: 13.6,
  rollDist: 3.8, rollTime: .66, rollCool: 1.2, rollSafe: .42,
  swingRate: 1.0, step: 5.0, meleeDmg: 1.0, meleeMana: 9,
  mana: 100, manaRegen: 18, manaWait: .5, boltRate: 4, boltDmg: 30, boltCost: 5, boltSpeed: 24, boltRange: 16, shock: 1.6, shockSlow: .6, magicBack: 6, hexGap: 1.6, crack: 4,
  charge: .85, novaDmg: 120, novaR: 4.2, novaCost: 40,
  camDist: 3.3, camPull: 1.0, camHeight: 1.3, camSide: .45, camTilt: 13, camFov: 55, look: 1,
  camWide: 17, camPitch: 60, camLead: 3.0, camFollow: 9, shake: 1.0, cine: 1,
  /* combat 1 = one sword button, counter and stun; 0 = the old buttons and timing. The numbers under it only count when it is 1 */
  combat: 1, /* sharp 1 = only a counter in the last quarter of a second pays. An early one turns that one blow aside and no more. 0 = every counter pays */ sharp: 0, holdFor: .2, warn: .55, counter: .55, dodgeCool: .25, chain: 12, stun: 2.4, killStop: .05, bite: FIGHT.bite, cutStop: .035, rumble: 1, boomR: 5.5, boomDmg: 48, boomFar: 9, boomPush: 12, /* the blast leaves him this long after the press, as his hands reach the ground */ slam: .16,
  zSpeed: 2.2, zHealth: FIGHT.health, zDamage: FIGHT.damage, zTell: .4, zKnock: 1.5, zMax: 30, zAttackers: FIGHT.atOnce,
  assist: 13, hitStop: .05,
  parry: .24, blockCost: 14, blockLeak: .15,
  kickCool: 1.0, kickDmg: 15, finReach: 5.5, finHeal: FIGHT.fin, finMana: 25, stormFull: 20,
  snakeTime: 10, snakeBurst: 90, snakeBite: 150, snakeTail: 120,
  /* ash and snow in the air: 1 = on, 0 = off */
  air: 1,
};
/* the Queen's web, while P.webbed (seconds left, set in story.js) is above 0: how fast he walks, how far he dodges, and how many strikes tear it off. A blast tears it at once */
export const WEB = { slow: .55, dodge: .5, cuts: 3 };
export const DEF = { ...T };
export const PANEL = [
  ['combat', 'New Combat', 0, 1, 1], ['sharp', 'Sharp Counters', 0, 1, 1], ['rumble', 'Controller Rumble', 0, 1, .1], ['warn', 'Foe Wind-Up', .3, 1, .05], ['boomR', 'Explosion Size', 3, 9, .5], ['boomPush', 'Explosion Force', 4, 20, 1], ['counter', 'Counter Window', .15, .9, .05],
  ['moveSpeed', 'Move Speed', 3.5, 6.5, .1], ['fightSpeed', 'Speed Near Foes', 2.5, 5, .1], ['rollDist', 'Roll Distance', 2, 6, .1], ['rollTime', 'Roll Time', .2, 1.1, .02], ['rollCool', 'Roll Cooldown', .3, 2.5, .1],
  ['swingRate', 'Sword Speed', .5, 1.6, .05], ['meleeDmg', 'Sword Power', .5, 3, .1], ['boltRate', 'Bolts Per Second', 1, 8, .25], ['boltDmg', 'Bolt Power', 10, 80, 2], ['manaRegen', 'Magic Refill', 0, 40, 1], ['charge', 'Charge Time', .3, 2, .05], ['novaR', 'Classic Explosion Size', 2, 7, .1], ['zKnock', 'Knockback', 0, 4, .1], ['zSpeed', 'Foe Speed', 1, 4, .1], ['zAttackers', 'Attackers At Once', 1, 10, 1], ['zHealth', 'Foe Health', 18, 150, 6],
  ['look', 'Mouse Speed', .2, 3, .05], ['camDist', 'Camera Distance', 1.8, 7, .1], ['camHeight', 'Camera Height', .8, 2.4, .05], ['camSide', 'Shoulder Offset', 0, 1.2, .05], ['camFov', 'Field Of View', 40, 80, 1], ['shake', 'Screen Shake', 0, 2, .1], ['cine', 'Story Camera', 0, 1, 1], ['air', 'Ash And Snow', 0, 1, 1],
];
const KEY = 'jk-greybox-tune';
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const [k] of PANEL) if (typeof s[k] === 'number') T[k] = s[k]; } catch { /* first run */ }
export const saveTune = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(PANEL.map(([k]) => [k, T[k]])))); } catch { /* private window */ } };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
