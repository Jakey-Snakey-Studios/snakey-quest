/* The plan of the forest outside the castle gate: three camps in any order, then the ruins. land.js builds it. */
import { land, pit, H90, HOME, GATE } from './land.js';
import { SKY } from './town.js';
import * as HERO from './hero.js';
import { marks, sunk, pose } from './marks.js';
export { HOME, GATE };
export const FOREST = {
  name: 'The Forest', key: 'f', sk: 's', seed: 7, castle: true,
  C: { gate: [0, 63, 8.5], cross: [2, 34, 12], west: [-42, 16, 14], east: [44, 21, 13], north: [-31, -33, 14], glade: [3, -4, 11], ruins: [23, -46, 19] },
  W: [[0, 63, 2, 34, 4.2], [2, 34, -21, 32, 4.4], [-21, 32, -42, 16, 4.4], [2, 34, 25, 36, 4.4], [25, 36, 44, 21, 4.4], [2, 34, 3, -4, 4.2], [-42, 16, -51, -9, 4.2], [-51, -9, -31, -33, 4.2], [44, 21, 51, -14, 4.6], [51, -14, 23, -46, 4.6], [-31, -33, 23, -46, 4.6], [3, -4, -31, -33, 4]],
  /* camps to clear, then the ruins. foes: what comes, in order */
  camps: [
    { name: 'West Camp', x: -42, z: 16, r: 14, fire: [-42, 16], foes: ['goblin', 'goblin', 'goblin', 'ghoul', 'goblin', 'ghoul', 'goblin', 'goblin', 'ghoul', 'goblin', 'ghoul', 'goblin', 'goblin', 'goblin', 'ghoul', 'goblin', 'ghoul'], most: 8 },
    { name: 'East Camp', x: 44, z: 21, r: 13, fire: [44, 21], foes: ['ghoul', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'ghoul', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'goblin', 'ghoul', 'ghoul'], most: 8 },
    { name: 'North Camp', x: -31, z: -33, r: 14, fire: [-31, -33], foes: ['goblin', 'dragonkin', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'goblin', 'ghoul', 'goblin', 'ghoul', 'goblin', 'goblin', 'ghoul', 'ghoul'], most: 7 },
    { name: 'The Ruins', x: 23, z: -46, r: 18, last: true, /* where he can rest once it is won */ hearth: [16, -40], foes: ['troll', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'dragonkin', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'troll', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'goblin', 'ghoul', 'ghoul', 'goblin', 'ghoul'], most: 9 },
  ],
  stores: [[-42, 16, 1], [44, 21, -1], [-31, -33, 1]],
  /* carts, the well at the crossroads and the statue in the glade: places to steer by */
  props: [{ b: [-46.5, 23, 3.6, 2.1, 1.5], models: [['cart', -46.5, 23, .1]] }, { b: [39, 28.3, 3.6, 2.1, 1.5], models: [['cart', 39, 28.3, 3.3]] }, { b: [-39.1, -40.4, 3.6, 2.1, 1.5], models: [['cart', -39.1, -40.4, .2]] },
    { b: [6.5, 38.5, 1.9, 2.4, 2.4], models: [['well', 6.5, 38.5, .3]] }, { b: [3, -5, 2.1, 2.2, 2.6], models: [['gothic_statue', 3, -5, 0, 0, 1.6]] }, pit(16, -40, 1.5), pit(31, -53, 1.5)],
  keep: [[3, -5, 5.5], [6.5, 38.5, 4.5]],
  /* ruins: broken castle wall. [piece, x, z, turn, scale, box] */
  ruin: [['wall_thin_straight_04', 9.5, -50, 0, [1, .62, 1], [9.5, -46.3, .9, 7.4, 4]], ['wall_thin_straight_04', 14, -59.6, H90, [1, .8, 1], [17.7, -59.6, 7.4, .9, 5]], ['wall_thin_straight_04', 27.5, -60, H90, [1, .5, .8], [30.5, -60, 5.9, .9, 3]], ['tower_round', 24, -61.5, .7, [.62, .7, .62], null], ['wall_thin_straight_04', 36.5, -44, Math.PI, [1, .7, .75], [36.5, -46.8, .9, 5.5, 4]], ['wall_thin_straight_04', 20.5, -36.5, H90, [1, .22, .62], [22.8, -36.5, 4.6, .9, 1.5]], ['wall_thin_straight_04', 24.5, -48.4, H90, [1, .2, .55], [26.5, -48.4, 4.1, .9, 1.35]]],
  blocks: [{ b: [23.5, -64, 21, 3.4, 8.9], models: [] }], corners: [[35.3, -61.6, .4], [11.9, -61.3, 2.2]],
  /* what fell where he fights: [x, z, turn, model, roll, size] */ logs: [[-7, 29, .06, 'trunk_a_moss', 5.1, 1.25], [-49, 7, H90 + .3, 'trunk_b', 2, 1.8], [38, 13, .1, 'trunk_c', 1.8, 1.45], [8, 3.4, -.08, 'stump_a', 0, 1.25], [-36, -25.5, 3.3, 'trunk_e', 1, 2.3], [12, -36.5, H90, 'stump_b', 0, 1.3]],
  chests: [[-6, 58], [13, 27], [-24, 29], [-55, 22], [-56, -10], [-42, -42], [12, 4], [30, 39], [55, 12], [55, -15], [39, -38], [-6, -44]],
  /* the road on, from the ruins, and the two chests with a seal on them */ exit: { from: [33, -54.5], to: [60, -54.5], mouth: [44, -54.5] }, seals: { 1: 'rock', 6: 'lamps' },
  /* a warm evening until the king falls, then a clear morning */
  /* the Healer's flower only opens at night, so the evening comes back while he is after it */ sky: () => HERO.S.flags.king && !(HERO.S.favour?.id === 'healer' && !HERO.S.favour.off) ? SKY.forestDay : SKY.forest,
  /* dead ends with a chest: [x, z, radius, where the way in begins x, z], and what somebody dropped on the way in */
  pockets: [[-13.5, 14, 4.6, 1, 17], [36, -5, 4.6, 49, -5]], things: [['wooden_bucket_01', -4.2, 0, 17.8, 0, 1.1, 0, .95], ['wicker_basket_01', -8, 0, 13.4, 0, .4, 0, 1.3], ['wooden_bucket_01', 43, 0, -3.2, 0, 2.3, 0, .95], ['wicker_basket_01', 40, 0, -6.8, 0, 1.9, 0, 1.3]],
  first: { id: 's0', x: 3, z: -5, gives: 'hearts', yaw: 0 }, shrines: [[-53, -6, 'wells'], [53, -11, 'hearts'], [-24, -44, 'wells']],
  patrols: [{ x: 2, z: 34, r: 9 }, { x: 3, z: 6, r: 8 }, { x: -51, z: -11, r: 7 }, { x: 51, z: -16, r: 7 }, { x: -4, z: -38, r: 7 }, { x: -21, z: 32, r: 7 }, { x: 25, z: 36, r: 7 }],
  glow: [[-42, 1.6, 16, 22, 15], [44, 1.6, 21, 22, 15], [-31, 1.6, -33, 22, 15], [16, 1.6, -40, 20, 14], [31, 1.6, -53, 20, 14], [0, 3.1, 69, 22, 13]],
};
const low = sunk(FOREST.ruin), F = marks(land(FOREST), { low,
  /* the round tower is what he sees from the road */ clear: [[24, -62, 10], [50, -16, 26, -58, 4], [23, -40, 24, -66, 6], [-8, -40, 20, -60, 3]],
  make(q) {
    /* a narrower tower on its deck, over a core of masonry inside it */ q.set('wall_turret', [['wall_thin_straight_03', pose(-1.3, 0, -1.8, 0, [1, .9, .5])], ['tower_round', pose(0, 7.6, 0, 2.1, .43)]]); q.put('tower', 'wall_turret', 24, -61.5, 0, 1, { y: -.05 }); q.put('ruin', 'wall_thin_gate_01', 12.6, -62.6, H90, 1.12, { y: -.1 }); q.put('ruin', 'wall_thin_straight_03', 27.2, -63, H90, [1, 1.0, .95], { y: -.1 });
    /* a great lantern on a chest each side of the castle gate, to be read from the far end of the road */ for (const s of [-1, 1]) { const x = 4.8 * s, z = 70.35; q.set('lamp' + s, [['wooden_crate_01', pose(0, 0, 0, .06 * s, 1.6)], ['wooden_lantern_01', pose(0, .55, 0, .5 * s, 2.6)]]); q.put('gate', 'lamp' + s, x, z, 0, 1, { y: -.01 }); q.fire.push([x, .86, z, .42]); }
  } }); export const { CAMPS, CHESTS, SHRINES, PATROLS, readAt, AREA } = F, forest = F.build;
