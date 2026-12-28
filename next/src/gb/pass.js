/* The plan of the mountain pass: narrow ways between high rock, two dragonkin camps and a watch post, then the old bridge and what guards it. land.js builds it. */
import { land, pit, clutter, H90 } from './land.js';
import { kit, blank } from './plan.js';
import { marks } from './marks.js';
import { SKY } from './town.js';
const D = blank({
  name: 'The Mountain Pass', key: 'p', sk: 'p_s', seed: 61, /* crypt: the flagstones of the span */ kits: ['common', 'village', 'pass', 'crypt'],
  C: { gate: [0, 63, 8.5], fork: [-4, 37, 11.5], ledge: [36, 37, 13.5], den: [47, -2, 14], hollow: [-46, 24, 13], shelf: [-44, -16, 14], cut: [0, 0, 9.5], bridge: [4, -47, 19] },
  W: [[0, 63, -4, 37, 4.4], [-4, 37, 16, 44, 4.4], [16, 44, 36, 37, 4.4], [36, 37, 52, 20, 4.2], [52, 20, 47, -2, 4.2], [-4, 37, -28, 38, 4.4], [-28, 38, -46, 24, 4.4], [-46, 24, -56, 4, 4.2], [-56, 4, -44, -16, 4.2], [-4, 37, 0, 0, 4.2], [0, 0, 47, -2, 4.4], [0, 0, -44, -16, 4.4], [47, -2, 40, -34, 4.6], [40, -34, 4, -47, 4.8], [-44, -16, -34, -42, 4.6], [-34, -42, 4, -47, 4.8]],
  camps: [
    { name: 'The Ledge', x: 36, z: 37, r: 13.5, fire: [36, 37], frees: 'gem', most: 8, foes: ['shield', 'thrower', 'shield', 'dragonkin', 'thrower', 'stalker', 'shield', 'thrower', 'fallen', 'shield', 'thrower', 'dragonkin', 'shield', 'fallen', 'thrower', 'shield'], extra: ['hexer', 'thrower', 'fallen', 'stalker'],
      cap: { kind: 'fallen', name: 'Sixteeth', strong: 'thick', weak: 'counter', hp: 11, dmg: 1.4, size: 1.26, tint: 0xffb0a0 } },
    { name: 'The Den', x: 47, z: -2, r: 14, fire: [48, -3], frees: 'warden', most: 7, foes: ['dragonkin', 'goblin', 'goblin', 'spider', 'dragonkin', 'spider', 'spider', 'goblin', 'dragonkin', 'spider', 'spider', 'goblin', 'goblin', 'dragonkin', 'spider'], extra: ['stalker', 'dragonkin', 'hexer'],
      cap: { kind: 'dragonkin', name: 'Vexa Kinslayer', strong: 'rage', weak: 'blast', hp: 5, dmg: 1.2, size: 1.2, tint: 0xff9a9a } },
    { name: 'The High Shelf', x: -44, z: -16, r: 14, fire: [-44, -15], frees: 'sage', most: 9, foes: ['stalker', 'hexer', 'stalker', 'ghoul', 'ghoul', 'fallen', 'stalker', 'hexer', 'ghoul', 'stalker', 'fallen', 'ghoul', 'hexer', 'stalker', 'stalker', 'fallen', 'ghoul'], extra: ['dragonkin', 'hexer', 'stalker', 'troll'],
      cap: { kind: 'thrower', name: 'Dregg The Patient', strong: 'quick', weak: 'bolt', hp: 26, dmg: 1.6, size: 1.55, tint: 0xffe08a } },
    { name: 'The Old Bridge', x: 4, z: -47, r: 18, last: true, /* where he can rest once it is won */ hearth: [-6, -60], boss: 'golem', most: 8, foes: ['dragonkin', 'shield', 'thrower', 'fallen', 'stalker', 'dragonkin', 'hexer', 'shield', 'fallen', 'spider', 'spider', 'spider', 'dragonkin', 'thrower', 'fallen', 'stalker', 'hexer', 'troll', 'shield', 'fallen'], extra: ['dragonkin', 'hexer'] },
  ],
  nTrees: 16, nRocks: 34, nCliffs: 170, cliffGap: 3.4, cliffSize: 1.75, rise: 6.5, climb: .42, nFerns: 420, nStones: 210, noTables: true, bare: .34, keep: [[36, 37, 8], [47, -2, 8], [-44, -16, 8], [4, -47, 13]],
  logs: [[-10, 41, .4, 'trunk_c', .6, 1.4], [-52, 12, H90, 'trunk_b', 2, 1.8], [24, -2, .1, 'stump_a', 0, 1.2], [-30, -38, .5 + Math.PI, 'trunk_a', 5.4, 1.25]], heaps: 3, wood: ['trunk_a', 'stump_b', 'trunk_b', 'trunk_c', 'stump_a', 'trunk_e'], nWood: 24, corners: [], blocks: [], kinds: { open: ['fir'], edge: ['fir', 'small_1', 'fir', 'medium_1'], deep: ['fir', 'fir', 'big_3'] }, ground: 0xc9c6c8, air: 'snow', sky: () => SKY.pass,
  /* high ground: snow on the banks (picture, brightness), pale rock, thin grass, and fewer trees and ferns up there. thin and lean only take away what nobody can walk into */
  bank: ['snow_02_diff_1k.jpg', 3.1], rock: 1.5, thin: .5, lean: .45, nBush: 70, nNettle: 110,
  /* the road on: east of the old bridge, over a gorge that is only closed once the guardian has fallen. And the two chests with a seal on them */ /* the gorge that the old bridge crossed, right behind the last fight: first the far side goes down to the level of the road, then the ground falls away [x, z, radius, how deep] */ gaps: [[4, -88, 21.5, -.8], [-9, -75.5, 13, 4.5], [4, -76, 13.5, 4.7], [17, -75.5, 13, 4.5], /* and two small spots put right: one long stone gone, one steep fold smoothed */ [38.7, 56, .4, -4.1], [-37.2, 9.8, 1.6, -3.6]],
  exit: { from: [20, -53.5], to: [52, -53.5], mouth: [34, -53.5], span: true }, seals: { 1: 'lamps', 6: 'rock' },
  pockets: [[-16, 18, 4.6, -2, 17], [29, -17.5, 4.6, 43.4, -18.4]],
  chests: [[-6, 52], [6, 32], [44, 45], [27, 30], [57, -8], [38, 8], [-54, 30], [-38, 18], [-55, -20], [-36, -26], [3, 7], [44, -40]],
  shrines: [[-27, 41, 'wells'], [55, 15, 'hearts'], [-37, -45, 'wells']],
  patrols: [{ x: -4, z: 37, r: 9 }, { x: 0, z: 0, r: 8 }, { x: -46, z: 24, r: 10 }, { x: 53, z: 18, r: 6 }, { x: 41, z: -30, r: 7 }, { x: -36, z: -40, r: 7 }, { x: 23, z: -1, r: 7 }, { x: -22, z: -8, r: 7 }],
  bands: [['dragonkin', 'goblin', 'goblin'], ['fallen', 'fallen', 'thrower'], ['shield', 'thrower', 'thrower', 'shield'], ['stalker', 'stalker', 'stalker', 'hexer'], ['spider', 'spider', 'spider', 'spider', 'spider', 'spider'], ['dragonkin', 'hexer', 'fallen'], ['troll', 'shield', 'thrower']],
});
const { add, solid, brazier, ...K } = kit(D), fire = (x, z) => D.props.push(pit(x, z, 1.35));
/* tents, stakes and heaps belong to the war bands: gone once the pass is saved. Every other tent leaves a banner, the rest a lantern */
let n = 0; const tent = (x, z) => clutter(D, n++ % 2 ? 'lantern' : 'banner', () => K.tent(x, z)), row = (...a) => clutter(D, 'none', () => K.row(...a)), goods = (...a) => clutter(D, 'lantern', () => K.goods(...a));
/* the ledge: a stockade across the way in, tents behind it */
row('palisade', 24.6, 40.6, 'z', 2, 2.7, .5); row('palisade', 28.4, 27.4, 'x', 2, 2.7, .5); tent(42.6, 43); tent(30.4, 44); tent(44.4, 34.4); goods(37.4, 45.6); brazier(27.4, 34.6); fire(36, 37); add('banner', 24.3, 45.1, H90, 1, .4);
/* the den: bones of a camp, crystals in the rock */
tent(53.6, 3.6); tent(40.2, 4.4); solid('woodpile', 54.4, -5.4, 1.9, 2.1, 1.2); solid('altar', 47, -9.6, 2.6, 1.4, .8); brazier(44, -10.4); brazier(50, -10.4); fire(48, -3); solid('crystal1', 36.6, -8.4, 1.3, 1.3, 1.5); solid('crystal1', 57.6, 1, 1.1, 1.1, 1.3, 2, .85);
/* the shelf */
row('palisade', -52.6, -7, 'x', 2, 2.7, .5); row('palisade', -35, -13, 'z', 2, 2.7, .5); tent(-51.4, -13); tent(-46.4, -24.6); goods(-38.6, -21.6, -1); brazier(-37.8, -8.8); fire(-44, -15); solid('crystal2', -54, -21, 1.3, 1.3, 1.5);
/* the bridge: its two broken ends, great stones and fires where the guardian sleeps */
for (const [x, z, s] of [[-7, -40, 1], [15, -40, .9], [-9.6, -54, 1.1], [17.6, -55, 1]]) solid(x > 0 ? 'crystal2' : 'crystal1', x, z, 1.3 * s, 1.3 * s, 1.5 * s, x, s); brazier(-3, -34.6); brazier(11, -34.6); brazier(-6, -60); brazier(14, -60); solid('handcart', -14, -44.6, 2.1, 4.2, 1.5, H90); solid('altar', 4, -61.4, 2.6, 1.4, .8);
/* what is left of it: a stump from each side, too far apart to jump */
solid('bridgeA', -8.6, -62.6, 11.2, 2.2, 5, -H90); solid('bridgeB', 17.6, -62.6, 11.2, 2.2, 5, H90);
/* the way into each hidden pocket: something dropped by whoever went in last */
add('sack', -6.6, 19.2, .7, .9); add('pot', -9.6, 15.7, 0, .75); add('sack', 38.2, -16.2, 2.1, .9); add('pot', 35.2, -19.7, 1, .75);
D.glow = [[36, 1.6, 37, 22, 15], [48, 1.6, -3, 22, 15], [-44, 1.6, -15, 22, 15], [-6, 1.8, -58, 18, 14], [14, 1.8, -58, 18, 14], [4, 1.8, -36, 16, 14]];
/* the old bridge itself: arches of stone from both sides of the gorge, and nothing in the middle. Behind the edge, so nobody gets there */
const S = 1.35, L = 7.41 * S - .05;
export const pass = () => marks(land(D), { clear: [[4, -78, 20]],
  make(q) {
    const frost = { rgb: [.80, .86, .96] }; for (const x of [-.6 - L, -.6 - 2 * L, -.6 - 3 * L, 9.4, 9.4 + L]) q.put(x < 4 ? 'west' : 'east', 'wall_thin_gate_01', x, -73.6, H90, S, { y: -4.85, tint: frost });
    /* and what fell out of the middle, leaning in the gorge */ q.put('west', 'wall_thin_straight_03', 1.2, -76.4, H90 + .5, [1.1, 1, .8], { y: -6.4, rx: .28, rz: .2, tint: frost });
  } });
