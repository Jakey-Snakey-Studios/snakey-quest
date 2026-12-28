/* The plan of the ruined village: a market square, a graveyard, a windmill and a farm, each held by a captain, then the chapel at the end. land.js builds it. */
import * as THREE from 'three';
import { land, pit, box, clutter, H90 } from './land.js';
import { kit, blank } from './plan.js';
import { marks, sunk, pose } from './marks.js';
import { SKY } from './town.js';
import * as HERO from './hero.js';
const D = blank({
  name: 'The Ruined Village', key: 'v', sk: 'v_s', seed: 23, kits: ['common', 'village'],
  C: { gate: [0, 63, 8.5], square: [0, 24, 17.5], grave: [-43, 8, 15.5], mill: [43, 0, 15.5], lane: [1, -13, 9], farm: [-37, -41, 15], chapel: [17, -48, 19] },
  W: [[0, 63, 0, 24, 4.6], [0, 24, -24, 20, 4.4], [-24, 20, -43, 8, 4.4], [0, 24, 25, 19, 4.4], [25, 19, 43, 0, 4.4], [0, 24, 1, -13, 4.4], [1, -13, -37, -41, 4.2], [-43, 8, -53, -18, 4.2], [-53, -18, -37, -41, 4.2], [43, 0, 50, -25, 4.4], [50, -25, 17, -48, 4.6], [-37, -41, 17, -48, 4.6]],
  camps: [
    { name: 'The Graveyard', x: -43, z: 8, r: 15, fire: [-41, 9.5], frees: 'sergeant', most: 9, foes: ['ghoul', 'ghoul', 'fallen', 'ghoul', 'ghoul', 'ghoul', 'stalker', 'ghoul', 'fallen', 'ghoul', 'ghoul', 'ghoul', 'ghoul', 'stalker', 'ghoul', 'ghoul', 'fallen', 'ghoul', 'ghoul', 'ghoul'], extra: ['hexer', 'stalker', 'hexer', 'shield'],
      cap: { kind: 'hexer', name: 'Mother Morrow', strong: 'boltproof', weak: 'counter', hp: 15, dmg: 1.35, size: 1.4, tint: 0xc9a0ff } },
    { name: 'The Mill', x: 43, z: 0, r: 15, fire: [42, 6], frees: 'scout', most: 9, foes: ['goblin', 'thrower', 'goblin', 'goblin', 'goblin', 'thrower', 'goblin', 'troll', 'goblin', 'goblin', 'thrower', 'goblin', 'goblin', 'goblin', 'thrower', 'goblin', 'goblin', 'goblin'], extra: ['shield', 'thrower', 'shield', 'stalker'],
      cap: { kind: 'troll', name: 'Brakka The Loud', strong: 'thick', weak: 'fire', hp: 3.1, dmg: 1.15, size: 1.12, tint: 0xffc890 } },
    { name: 'The Old Farm', x: -37, z: -41, r: 14.5, fire: [-36, -40], frees: 'engineer', most: 8, foes: ['spider', 'spider', 'spider', 'ghoul', 'spider', 'spider', 'ghoul', 'spider', 'spider', 'spider', 'ghoul', 'spider', 'spider', 'spider', 'spider'], extra: ['stalker', 'stalker', 'hexer', 'stalker'],
      cap: { kind: 'stalker', name: 'Rasp', strong: 'quick', weak: 'bolt', hp: 17, dmg: 1.35, size: 1.36, tint: 0xa8ffb0 } },
    { name: 'The Chapel', x: 17, z: -48, r: 18, last: true, /* where he can rest once it is won */ hearth: [13.2, -57.6], boss: 'gravelord', most: 9, foes: ['fallen', 'ghoul', 'ghoul', 'hexer', 'ghoul', 'fallen', 'stalker', 'ghoul', 'ghoul', 'fallen', 'hexer', 'ghoul', 'spider', 'spider', 'ghoul', 'fallen', 'fallen', 'stalker', 'ghoul', 'troll', 'ghoul', 'ghoul'], extra: ['shield', 'hexer', 'shield'] },
  ],
  nTrees: 26, nRocks: 14, noTables: true, keep: [[0, 24, 14], [43, 0, 9], [-43, 8, 9], [-37, -41, 9], [17, -48, 13]], logs: [[-3, 47, .1, 'trunk_a', 1.7, 1.25], [-52, -24, H90, 'trunk_e', .5, 2.3], [51, -18, H90, 'trunk_c', .1, 1.4], [-14, -28, .3, 'stump_b', 0, 1.25]], corners: [], blocks: [],
  kinds: { open: ['big_1', 'big_3', 'large_1'], edge: ['small_1', 'medium_1', 'medium_2', 'small_2', 'big_1', 'fir'], deep: ['fir', 'large_1', 'large_3', 'big_1', 'big_3'] }, bare: .12, /* stone underfoot: the market with a tongue up each street, and the floor of the chapel [x, z, radius] */ paved: [[0, 24, 11.5], [0, 34, 6], [-1, 14.5, 6], [10, 22.5, 6], [17.5, -51, 11.5]], ground: 0xe2d2bc, air: 'ash',
  /* moonlight until the bell is silent, then a pale dawn */ sky: () => HERO.S.flags.village || HERO.S.camps['The Chapel'] ? SKY.villageDawn : SKY.village,
  /* the road on, from the east side of the chapel, and the two chests with a seal on them */ exit: { from: [34, -50], to: [57, -50], mouth: [42, -50] }, seals: { 4: 'stones', 10: 'ring' },
  /* dead ends with a chest: [x, z, radius, where the way in begins x, z] */ pockets: [[-13, 0, 4.6, .5, -1], [-12, -58, 4.4, -10, -45.5]],
  chests: [[8, 55], [-14, 34], [15, 14], [-55, 14], [-46, -6], [55, 8], [34, -10], [9, -20], [-50, -46], [-26, -50], [56, -28], [31, -56]],
  shrines: [[-22, 27, 'hearts'], [53, -12, 'wells'], [-50, -22, 'hearts']],
  patrols: [{ x: 0, z: 46, r: 7 }, { x: 4.5, z: 20, r: 13 }, { x: 1, z: -12, r: 8 }, { x: -52, z: -18, r: 7 }, { x: 50, z: -24, r: 7 }, { x: -10, z: -45, r: 7 }, { x: 25, z: 19, r: 7 }],
  bands: [['fallen', 'ghoul', 'ghoul', 'ghoul'], ['spider', 'spider', 'spider', 'spider', 'spider'], ['stalker', 'stalker', 'hexer'], ['fallen', 'fallen', 'hexer'], ['goblin', 'thrower', 'thrower', 'goblin', 'shield'], ['troll', 'goblin', 'goblin']],
});
const { add, solid, row, wall, stall, goods, tomb, brazier } = kit(D);
/* heaps that whoever held the village dragged together: gone once it is saved */
const heap = (k, ...a) => clutter(D, k, () => goods(...a));
const HOMES = [], house = (x, z, q) => { /* sunk a metre: the scan stands on a square slab of its own ground */ solid('cottage', x, z, 5.6, 5.6, 6.4, q, 1, -1); /* marks.js draws it, with the rubble round its foot */ D.things.pop(); HOMES.push([x, z, q]); };
/* the market square */
house(-11.6, 34.4, H90); house(12, 35, Math.PI); house(-13.6, 14.2, 0); house(13.8, 12.6, -H90); D.props.push({ b: [0, 24, 1.9, 2.4, 2.4], models: [['well', 0, 24, .4]] });
const STALLS = [[-5.2, 28.2, .02], [5.6, 28.8, H90], [5, 18.4, Math.PI]]; for (const q of STALLS) { stall(...q); /* the block stays; marks.js draws it, each with a cloth and a load of its own */ D.things.pop(); } heap('banner', -7.8, 21); heap('lantern', 8.4, 22.6, -1); solid('handcart', -4.6, 17.4, 4.2, 2.1, 1.5, .05); brazier(-2.6, 33.4); brazier(3.4, 13.2);
/* the graveyard: rows of stones with room to fight between them */
let k = 0; for (const z of [-1.5, 3.5, 14, 18.5]) for (const x of [-52.5, -48.7, -44.9, -37.2, -33.6]) { if (Math.hypot(x + 43, z - 8) > 14 || (x === -44.9 && z === 3.5)) continue; k++; tomb([0, 1, 2, 4, 6, 9, 11, 12, 13, 15, 16, 17][k * 5 % 12], x, z, k % 3 ? .06 : -.1, 1.15); }
solid('tomb20', -50, 8.6, 1.1, 1.1, 1.9, 0, 1.25); solid('coffin0', -35.6, 9.6, .8, 2.1, .5, 0, 1); D.things.pop(); D.things.push(['coffin0', -35.6, .22, 8.6, H90, 0, 0, 1], ['coffin1', -47.2, .26, 12.2, H90, 0, .5, 1]); row('fence', -47.5, 22.6, 'x', 3, .9); row('fence', -57.8, 3, 'z', 3, .9); pitAt(-41, 9.5);
/* the windmill on its rise */
D.props.push({ ...box(43, -4, 5.4, 5.4, 11), fixed: true }); add('mill', 43, -4); heap('banner', 36.6, -5.4); heap('lantern', 49.6, -6.6, -1); solid('handcart', 50.2, 3.4, 2.1, 4.2, 1.5, H90); solid('woodpile', 35.2, 3.8, 1.9, 2.1, 1.2, 0); row('fence', 38, 13.6, 'x', 3, .9); pitAt(42, 6);
/* the farm */
house(-43.4, -47.4, .1); house(-29.4, -49.2, -H90); solid('woodpile', -46.6, -38.4, 1.9, 2.1, 1.2, H90); solid('handcart', -28.8, -36.8, 4.2, 2.1, 1.5, 3); heap('banner', -36.4, -51.6); row('fence', -42.4, -29.4, 'x', 3, .9); pitAt(-36, -40);
/* the chapel: four broken walls, a stone table at the far end, graves outside */
wall(6.4, -58, 'z', 7.4, 6.4); wall(6.4, -46, 'z', 5.4, 3.2); wall(9.4, -62.6, 'x', 7.4, 7.4); wall(18.4, -62.6, 'x', 7.4, 5.2); wall(28.6, -59.4, 'z', 7.4, 5.8); wall(28.6, -47.4, 'z', 6.2, 2.4); wall(9, -37.4, 'x', 4.4, 2.2); wall(20.6, -37.4, 'x', 5.2, 1.5);
solid('altar', 17.4, -58, 2.6, 1.4, .8); brazier(13.2, -57.6); brazier(21.6, -57.6); brazier(10.6, -42.6); brazier(25.2, -42.8); for (const [x, z, n] of [[2.6, -44, 3], [2.4, -52, 7], [33.2, -50, 10], [33, -43.4, 14]]) tomb(n, x, z, 0, 1.15); D.blocks.push(box(17.6, -65.4, 24, 4, 7));
function pitAt(x, z) { D.props.push(pit(x, z, 1.3)); }
D.glow = [[-41, 1.6, 9.5, 22, 15], [42, 1.6, 6, 22, 15], [-36, 1.6, -40, 22, 15], [0, 1.8, 26, 16, 15], [13.2, 1.8, -55.5, 18, 14], [21.6, 1.8, -55.5, 18, 14]];
/* the way into each hidden pocket: something dropped by whoever went in last */
add('sack', -4.6, 1.3, .7, .9); add('pot', -8, -2.1, 0, .75); add('sack', -8.9, -50.6, 2.1, .9); add('pot', -13, -53.2, 1, .75);
/* the sails stand still until the Engineer's favour is done, then pick up slowly */
export const HUB = [.02, 8.75, 4.2]; D.live = (S, own) => { const s = own('sails'); if (!s) return null; const o = new THREE.Group(); o.add(s.clone()); o.children[0].position.set(0, 0, 0); o.position.set(43 + HUB[0], HUB[1], -4 + HUB[2]); S.add(o); s.traverse(m => { if (m.isMesh) m.castShadow = true; }); let a = 0, v = 0, last = 0; return t => { const dt = Math.min(.1, Math.max(0, t - last)); last = t; const s = HERO.S; /* from the moment the gears catch */ v += ((s.favours?.engineer || (s.favour?.id === 'engineer' && s.favour.n > 0) || s.held?.engineer?.n > 0 ? .35 : 0) - v) * Math.min(1, dt * .5); if (v < .001) return; a -= v * dt; o.rotation.z = a; }; };
/* what stands where nobody walks, or inside a block (marks.js) */
const low = sunk(D.ruin), HOUSES = [['timber_house', -23.5, 34, 2, 1.05], ['tavern', 27, 34, -1.95, .92], ['timber_house', 17.5, 1.5, -1.25, .9], ['tavern', -15.5, 50, 1.4, .8], ['cottage', 16.5, 49, 2.3, 1.1]];
/* stalls: [the dye of the cloth, what lies on the counter and beside it: model, x, height, z, turn, size]. Nothing sticks out of the block */
const TOP = 1.25, WARES = [
  [[.36, .30, .27], [['mcrate', -.95, TOP, .1, 1.5, .85], ['melon', -.48, TOP, .22, 0, 1], ['melon', -.2, TOP, -.05, 2, 1.1], ['melon', -.13, TOP, .33, 4, .85], ['mcrate', .42, TOP, .05, .1, .95], ['mcrate', .44, TOP + .33, .02, .5, .8], ['sack2', 1, TOP, .08, .7, .62]]],
  [[.22, .30, .40], [['pot2', -1.02, TOP, .2, 0, .8], ['pot2', -.62, TOP, -.12, 2, 1], ['pot', -.12, TOP, .02, 1, .72], ['pot2', .32, TOP, .26, 4, .66], ['pot', .72, TOP, -.1, 3, .55], ['pot2', 1.05, TOP, .2, 1, .9]]],
  [[.34, .36, .17], [['sack', -.88, TOP, 0, .4, .78], ['sack', -.1, TOP, .1, 2.4, .6], ['wooden_bucket_01', .45, TOP, .15, 0, 1], ['wooden_bucket_01', .5, TOP, -.24, 2, .9], ['mbox', 1, TOP, 0, .15, .52]]]];
export const village = () => marks(land(D), { kits: ['common', 'village', 'crypt_dress', 'forest/camp'], low,
  /* fewer pines round the houses, and an open view from the market to them and to the mill */ clear: [...HOUSES.map(h => [h[1], h[2], 9]), [0, 24, -23.5, 34, 4.5], [0, 24, 27, 34, 4.5], [10, 22, 43, -4, 6], [43, -4, 19], [8, -67, 7], [18, -67, 7], [0, -30, 9, -66, 3]],
  make(q) {
    HOUSES.forEach(([n, x, z, a, s], i) => { q.set('cottage_' + i, [[n, pose(0, 0, 0)]]); q.put(z > 25 ? 'north' : 'south', 'cottage_' + i, x, z, a, s, { wide: 3.4 * s, sink: n === 'cottage' ? 1.1 : .3 }); });
    STALLS.forEach(([x, z, a], i) => { const [dye, wares] = WARES[i]; q.set('stall_' + i, [['stall', pose(0, 0, 0), { of: /Fabric/, rgb: dye }], ...wares.map(([n, u, y, v, t, s]) => [n, pose(u, y, v, t, s)])]); q.put('stalls', 'stall_' + i, x, z, a, 1, { y: 0 }); });
    /* rubble at the foot of the ruined houses, on the slab of the scan */ let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; HOMES.forEach(([x, z, a], j) => { const bits = [], back = pose(0, 0, 0, -a); for (let i = 0; i < 16; i++) { const t = r() * 6.283, e = 2.95 + r() * .75, c = Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t))); bits.push(['d_stone' + ['07', '08', '09', '10', '12'][r() * 5 | 0], pose(Math.sin(t) * e / c, -.02, Math.cos(t) * e / c, r() * 6, .14 + r() * .16).premultiply(back)]); } q.set('cottage_home' + j, [['cottage', pose(0, -1, 0)], ...bits]); q.put(z > 25 ? 'north' : z < -20 ? 'farm' : 'south', 'cottage_home' + j, x, z, a, 1, { y: 0 }); });
    /* the chapel: its east window still stands behind the stone table with somebody in it, and beside it the bell tower. All inside the block that closes the back */
    q.set('wall_window', [['wall_thin_gate_01', pose(-5.55, 0, 1.9, H90, 1.5)], ['altar', pose(0, .05, 0, 0, [1.35, 1.2, 1.7])], ['gothic_statue', pose(0, .88, 0, 0, 2.3)]]); q.put('chapel', 'wall_window', 17.6, -65.5, 0, 1, { y: -.08 });
    q.set('wall_tower', [['wall_thick_end_01', pose(-2.72, 0, 2.33, H90, 1.12)], ['wall_thin_gate_01', pose(-2.52, 8.4, 2.1, H90, [1.66, .7, .68])]]); q.put('tower', 'wall_tower', 8.4, -66.3, 0, 1, { y: -.08 });
    for (const [z, a] of [[-56.3, .04], [-52.4, -.05]]) q.put('chapel', 'banner', 7.9, z, H90 + a, 1.2, { y: 2.65 });
  } });
