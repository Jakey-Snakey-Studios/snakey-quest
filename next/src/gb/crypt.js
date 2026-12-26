/* The crypt under the mountain: rooms on a five-metre grid, walls you cannot climb, doors that open when their seal is broken, fire traps, and only firelight to see by. Has the same parts as the areas land.js builds. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, parts, merge, flameMesh, haloMesh, thinBuf, thinner, lights, flicker, flames, SKY, skyNow, skyTick, airTo } from './town.js';
import { thinOut } from './see.js';
import { kit } from './land.js';
/* # rock, . floor. 32 by 32, north at the top. The way in is at the bottom */
const MAP = `
################################
###############..###############
##########............##########
##########............##########
##########............##########
##.......#............#.......##
##.......#............#.......##
##.......#............#.......##
##.......#............#.......##
##.......#............#.......##
##.......#............#.......##
##.......######..######.......##
####..#########..#########..####
####..#########..#########..####
####..#####..........#####..####
##.......##..........##.......##
##.......##..........##.......##
##............................##
##............................##
##.......##..........##.......##
##.......##..........##.......##
##.......##..........##.......##
###############..###############
###############..###############
###############..###############
#############......#############
#############......#############
#############......#############
#############......#############
#############......#############
################################
################################`.trim().split('\n');
const G = 5, floor = (i, j) => MAP[j]?.[i] === '.', cx = i => (i - 16) * G + G / 2;
/* metres past the wall, minus inside: worked out once on a half-metre grid */
const N = 341, HALF = 85, step = .5, tab = new Float32Array(N * N);
for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = a * step - HALF, z = b * step - HALF, i = Math.floor(x / G + 16), j = Math.floor(z / G + 16), on = floor(i, j); let d = 15; for (let v = -3; v < 4; v++) for (let u = -3; u < 4; u++) { if (floor(i + u, j + v) === on) continue; const x0 = (i + u - 16) * G, z0 = (j + v - 16) * G, dx = Math.max(x0 - x, 0, x - x0 - G), dz = Math.max(z0 - z, 0, z - z0 - G); d = Math.min(d, Math.hypot(dx, dz)); } tab[b * N + a] = on ? -d : d; }
export const readAt = (x, z) => { const u = Math.min(N - 1.001, Math.max(0, (x + HALF) / step)), v = Math.min(N - 1.001, Math.max(0, (z + HALF) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (tab[k] * (1 - a) + tab[k + 1] * a) * (1 - b) + (tab[k + N] * (1 - a) + tab[k + N + 1] * a) * b; };
const props = [], box = (x, z, w, d, h) => ({ b: [x, z, w, d, h], models: [] }), things = [], fires = [], add = (n, x, z, q = 0, s = 1, y = 0, rx = 0) => things.push([n, x, z, q, s, y, rx]);
const pillar = (x, z) => { add('c_pillar', x, z, 0, 1); props.push(box(x, z, 1.35, 1.35, 5)); }, brazier = (x, z) => { add('brazier', x, z, x, .95); props.push(box(x, z, .9, .9, 1.05)); fires.push([x, .98, z, .85, .9]); }, tomb = (x, z, q = 0) => { add('c_coffin', x, z, q, .8); const f = Math.abs(Math.sin(q)) > .5; props.push(box(x, z, f ? 3 : 1.55, f ? 1.55 : 3, 1.1)); }, candles = (x, z) => { for (let i = 0; i < 4; i++) add(i % 2 ? 'c_candle' : 'c_candle2', x + Math.sin(i * 2.2) * .22, z + Math.cos(i * 2.2) * .2, i, 1); fires.push([x, .42, z, .22, .6]); };
/* the way in */
for (const z of [48, 58]) for (const x of [-9.5, 9.5]) pillar(x, z); brazier(-12.6, 63); brazier(12.6, 63); brazier(-12.4, 47.4); brazier(12.4, 47.4);
/* the hall of pillars: three seals look down on it, the great door at its far end */
for (const x of [-14.5, 14.5]) for (const z of [-3, 6.5, 16, 25]) pillar(x, z); for (const [x, z] of [[-7.5, -7], [7.5, -7], [-22, 26.5], [22, 26.5], [-22, -6.5], [22, -6.5]]) brazier(x, z); tomb(0, 11.4, Math.PI / 2);
/* the ossuary, west: coffins in rows */
for (const z of [0, 9.5, 21]) for (const x of [-64, -56.5, -46]) if (!(x === -56.5 && z === 9.5)) tomb(x, z, x === -46 ? Math.PI / 2 : 0); for (const [x, z] of [[-67.6, 5], [-67.6, 15], [-41, -2.6], [-41, 26.6]]) brazier(x, z); candles(-60, 27); candles(-52.6, -3);
for (const [n, x, z, q] of [['coffin0', -68.7, 26, 1.57], ['coffin1', -68.7, 23.4, 1.57], ['coffin1', -44, 28.7, 0]]) add(n, x, z, q, 1);
/* the nest, east: pillars, webs and crystals */
for (const [x, z] of [[46, 3], [59, 3], [46, 20], [59, 20]]) pillar(x, z); for (const [x, z, s] of [[66.4, -1.8, 1], [66.6, 25.6, 1.15], [38, 26.6, .9]]) { add('crystal1', x, z, x, s); props.push(box(x, z, 1.4 * s, 1.4 * s, 1.5)); } brazier(39, -2.6); brazier(67.4, 11.8); for (const [x, z, q] of [[36.4, 6, 0], [52, -4.4, 0], [69, 7, 0], [52, 29, 0]]) add(x % 2 ? 'c_web' : 'c_web2', x, z, q, 1.3, 2.2);
/* the drowned cells, north-west */
for (const x of [-62, -47]) for (const z of [-48, -32]) pillar(x, z); for (const [x, z] of [[-67.4, -52.4], [-37.6, -52.4], [-67.4, -23], [-37.6, -23]]) brazier(x, z); add('altar', -52.5, -51.6, 0, 1); props.push(box(-52.5, -51.6, 2.6, 1.4, .8)); candles(-52.5, -49.8);
/* the king's store, north-east, behind its own door */
for (const x of [46, 61]) for (const z of [-46, -32]) pillar(x, z); for (const [x, z] of [[37.6, -52.4], [67.4, -52.4], [67.4, -23]]) brazier(x, z); for (const [x, z] of [[53.5, -52.6], [40, -38], [67.4, -38]]) { add('crystal2', x, z, x, .8); props.push(box(x, z, 1.1, 1.1, 1.2)); }
/* the throne room */
for (const x of [-20, 20]) for (const z of [-62, -51, -40, -31]) pillar(x, z); for (const [x, z] of [[-12, -67], [12, -67], [-27.4, -56], [27.4, -56], [-27.4, -35], [27.4, -35]]) brazier(x, z); tomb(0, -66, Math.PI / 2);
/* behind the throne: a stair up and out, shut away until he has won */
add('c_stairs', 0, -73.8, 0, 1.35); props.push(box(0, -73.8, 3.8, 2.2, 2)); add('c_arch', 0, -74.65, Math.PI / 2, 1, 1.95); candles(-3.4, -74); candles(3.4, -74);
const EXIT = { x: 0, z: -71.9, r: 2.4, stair: true };
/* fire traps: [x, z, when in the round it goes off]. They burn anybody */
export const VENTS = [[-2.5, 37, 0], [2.5, 37, .5], [-2.5, 43, .5], [2.5, 43, 0], [-57.5, -13, 0], [-52.5, -13, .5], [-55, -17, .25], [42, -42, 0], [47, -39, .33], [52, -42, .66], [57, -39, 0], [62, -42, .33], [53.5, -30, .5], [57.5, -13, 0], [52.5, -15, .5], [-28, 10, 0], [28, 10, .5], [-9, -46, 0], [9, -46, .5], [0, -36, .25]];
export const CAMPS = [
  { name: 'The Ossuary', x: -53, z: 11, r: 15, fire: [-41, -2.6], most: 9, foes: ['ghoul', 'fallen', 'ghoul', 'ghoul', 'hexer', 'ghoul', 'fallen', 'ghoul', 'stalker', 'ghoul', 'fallen', 'ghoul', 'ghoul', 'hexer', 'fallen', 'ghoul', 'ghoul', 'fallen', 'ghoul'], extra: ['stalker', 'hexer', 'fallen', 'stalker'], cap: { kind: 'fallen', name: 'Ser Dregan The Unwashed', strong: 'boltproof', weak: 'blast', hp: 13, dmg: 1.45, size: 1.3, tint: 0xa8c8ff } },
  { name: 'The Nest', x: 53, z: 11, r: 15, fire: [39, -2.6], most: 9, foes: ['spider', 'spider', 'spider', 'spider', 'stalker', 'spider', 'spider', 'spider', 'spider', 'stalker', 'spider', 'spider', 'spider', 'spider', 'spider', 'stalker', 'spider', 'spider'], extra: ['spider', 'hexer', 'spider'], boss: 'queen' },
  { name: 'The Drowned Cells', x: -54, z: -39, r: 15, fire: [-67.4, -23], most: 8, foes: ['hexer', 'stalker', 'fallen', 'hexer', 'shield', 'fallen', 'stalker', 'hexer', 'dragonkin', 'fallen', 'shield', 'stalker', 'hexer', 'fallen', 'troll', 'fallen', 'hexer'], extra: ['dragonkin', 'fallen'], cap: { kind: 'hexer', name: 'The Pale Cantor', strong: 'quick', weak: 'fire', hp: 19, dmg: 1.5, size: 1.45, tint: 0xffb0e8 } },
  { name: 'The Throne', x: 0, z: -48, r: 19, last: true, /* where he can rest once it is won */ hearth: [-12, -67], boss: 'demon', most: 9, foes: ['fallen', 'fallen', 'hexer', 'dragonkin', 'fallen', 'stalker', 'spider', 'spider', 'spider', 'hexer', 'fallen', 'dragonkin', 'fallen', 'stalker', 'shield', 'shield', 'troll', 'hexer', 'fallen', 'fallen', 'stalker', 'dragonkin'], extra: ['hexer', 'fallen'] },
];
export const CHESTS = [[-13.4, 55, 1.57], [13.4, 55, -1.57], [-23.6, 2, 1.57], [23.6, 17, -1.57], [-68, 10, 1.57], [-50, 28.4, Math.PI], [68, 17, -1.57], [44, 28.4, Math.PI], [-68, -38, 1.57], [-37, -38, -1.57], [48, -53.4, 0], [58, -53.4, 0], [67.6, -32, -1.57], [38.4, -30, 1.57]].map(([x, z, yaw], i) => { props.push(box(x, z, .95, .95, .75)); return { id: 'c' + i, x, z, yaw }; });
export const SHRINES = [[-23.2, 13, 'hearts', 1.57], [53.5, -38, 'wells', 0], [-10, 66.6, 'hearts', Math.PI]].map(([x, z, gives, yaw], i) => { add('gothic_statue', x, z, yaw, 1.35); props.push(box(x, z, 1.9, 1.9, 2.6)); return { id: 'c_s' + i, x, z, gives, yaw }; });
/* two chests with a seal on them, and what has to be done for each (finds.js): stones to touch in this order, and a ring to stand in */
const SEALS = { c0: { kind: 'stones', at: [{ x: -6, z: 52.6 }, { x: -5.5, z: 61.5 }, { x: -9.8, z: 53.4 }] }, c3: { kind: 'ring', at: [{ x: 19.6, z: 13 }] } }; for (const { x, z } of SEALS.c0.at) { add('crystal2', x, z, x, .5); props.push(box(x, z, .8, .8, .8)); }
export const PATROLS = [{ x: 0, z: 20, r: 12 }, { x: 0, z: 52, r: 8 }, { x: -55, z: -13, r: 5 }, { x: 54, z: -13, r: 5 }, { x: 53, z: -36, r: 8 }];
/* doors: shut until when() says so. key: what the player is told */
export const DOORS = [{ id: 'great', x: 0, z: -12.5, w: 10, when: s => ['The Ossuary', 'The Nest', 'The Drowned Cells'].every(n => s.camps[n]), words: 'Three Seals Hold It Shut' }, { id: 'store', x: 55, z: -19.4, w: 10, when: s => !!s.camps['The Nest'], words: 'The Queen Of The Nest Has The Key' }, { id: 'stair', x: 0, z: -70.5, w: 10, when: s => !!s.camps['The Throne'], words: 'Nobody Leaves While He Sits Here' }].map(d => ({ ...d, prop: { b: [d.x, d.z, d.w, 1, 5], models: [], fixed: true }, open: false }));
const boxOf = p => { const [x, z, w, d, h] = p.b; return { ...p, box: { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h } }; }, STILL = props.map(boxOf), SHUT = DOORS.map(d => boxOf(d.prop));
export const AREA = { AW: 160, AH: 160, field: { sd: readAt, h: (x, z) => readAt(x, z) > -.1 ? 6 : 0 }, props: [...STILL, ...SHUT], solids: [], exit: EXIT, seals: SEALS };
/* true when a door changed, so the ways round have to be worked out again */
export function setDoors(s) { let c = false; DOORS.forEach(d => { const o = d.when(s); if (o !== d.open) { d.open = o; c = true; } }); if (c) { AREA.props = [...STILL, ...SHUT.filter((_, i) => !DOORS[i].open)]; AREA.grid = null; } return c; }
export const crypt = () => ({ key: 'c', name: 'The Crypt', CAMPS, CHESTS, SHRINES, PATROLS, HOME: [0, 66.5], GATE: 68.4, readAt, AREA, VENTS, DOORS, setDoors, bands: [['fallen', 'ghoul', 'ghoul', 'hexer'], ['spider', 'spider', 'spider', 'spider', 'spider'], ['stalker', 'stalker', 'stalker'], ['fallen', 'fallen', 'fallen'], ['dragonkin', 'hexer', 'hexer'], ['shield', 'shield', 'hexer', 'stalker']], R: 78, build });
async function build(S0, R, loader, T) {
  const S = new THREE.Group(); S0.add(S); S.visible = false; const [A, B] = (await Promise.all(['areas/crypt', 'areas/common'].map(f => kit(loader, f)))).map(g => { g.scene.updateMatrixWorld(true); return g.scene; }), own = n => A.getObjectByName(n) || B.getObjectByName(n) || T.P[n];
  /* floor, roof and walls, one drawing call for each kind of stone */
  const spots = { c_floor: [], roof: [], c_wall: [] }, M = (x, y, z, q, rx = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, q, 0, 'YXZ')), new THREE.Vector3(s, s, s));
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { if (!floor(i, j)) continue; const x = cx(i), z = cx(j), q = ((i * 7 + j * 13) % 4) * Math.PI / 2; spots.c_floor.push(M(x, 0, z, q)); spots.roof.push(M(x, 5, z, 0, Math.PI)); /* the wall faces +z as it comes */ if (!floor(i, j - 1)) /* .137 in: the face of the stone sits that far behind the middle of the piece, which left slits in the corners */ spots.c_wall.push(M(x, 0, z - G / 2 + .137, 0)); if (!floor(i, j + 1)) spots.c_wall.push(M(x, 0, z + G / 2 - .137, Math.PI)); if (!floor(i - 1, j)) spots.c_wall.push(M(x - G / 2 + .137, 0, z, Math.PI / 2)); if (!floor(i + 1, j)) spots.c_wall.push(M(x + G / 2 - .137, 0, z, -Math.PI / 2)); }
  const mats = new Map(), stone = (m, k = 1, ground = false) => { const id = m.uuid + k + ground; if (!mats.has(id)) { const q = m.clone(); q.metalness = 0; q.metalnessMap = null; q.roughness = .88; q.color.multiplyScalar(k); if (q.transparent || q.alphaTest) { q.transparent = false; q.alphaTest = .35; q.side = THREE.DoubleSide; } for (const t of ['map', 'normalMap']) if (q[t]) q[t].anisotropy = 8; /* the ground is never in the way: opened up like a wall, it left a black pit under him in the low shots */ mats.set(id, ground ? q : thinOut(q, { wide: true })); } return mats.get(id); };
  for (const k in spots) own(k === 'roof' ? 'c_floor' : k).traverse(m => { if (!m.isMesh) return; const o = new THREE.InstancedMesh(m.geometry, stone(m.material, k === 'roof' ? .45 : 1.35, k === 'c_floor'), spots[k].length); spots[k].forEach((x, i) => o.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(x, m.matrixWorld))); o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; S.add(o); });
  const all = (n, m) => { const out = []; own(n).traverse(o => { if (o.isMesh) out.push({ g: o.geometry, m: o.material, x: new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld) }); }); return out; }, still = []; for (const [n, x, z, q, s, y, rx] of things) still.push(...all(n, M(x, y, z, q, rx, s)));
  for (const [x, z] of VENTS) still.push(...all('stone_fire_pit', M(x, -.12, z, x, 0, .62)));
  for (const o of merge(still)) { o.material = stone(o.material, 1.15); S.add(o); }
  /* a door: two leaves of wall that sink into the floor */
  const leaf = DOORS.map(d => { const g = new THREE.Group(); for (const s of [-1, 1]) for (const f of [0, Math.PI]) own('c_wall').traverse(m => { if (!m.isMesh) return; const o = new THREE.Mesh(m.geometry, stone(m.material, 1.9)); o.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M(d.x + s * G / 2, 0, d.z + (f ? -.45 : .45), f), m.matrixWorld)); o.receiveShadow = true; g.add(o); }); S.add(g); g.position.y = d.open ? -5.2 : 0; return g; });
  const nF = fires.length, every = [...fires, ...VENTS.map(([x, z]) => [x, .1, z, 2.1, .7])], tb = thinBuf(every.length); for (let i = nF; i < every.length; i++) tb.array[i] = 0; const thin = thinner(fires, tb); S.add(flameMesh(every, tb, false), haloMesh(fires, thinBuf(nF), false));
  /* only six fires can really light the room: the six nearest him. One that is swapped fades out before it moves */
  const big = fires.filter(f => f[3] > .5), hold = Array(6).fill(null); let next = 0, was = 0; const place = (l, f) => { l.position.set(f[0], f[1] + 1.25, f[2]); l.distance = 26; };
  const glow = (t, p) => { const dt = Math.min(.1, Math.max(0, t - was)); was = t; if (p && t > next) { next = t + .25; const w = [...big].sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z)).slice(0, 6); lights.forEach((l, i) => { if (!w.includes(hold[i]) && !l.away) { const f = w.find(q => !hold.includes(q)); if (f) { l.away = f; hold[i] = f; } } }); } lights.forEach(l => { if (l.away) { l.base -= dt * 110; if (l.base <= 0) { l.base = 0; place(l, l.away); l.away = null; } } else l.base = Math.min(46, l.base + dt * 90); }); };
  return { group: S, area: AREA, walls: null, data: null, sky: SKY.crypt, enter() { lights.forEach((l, i) => { l.base = 0; l.away = null; hold[i] = null; }); next = 0; skyNow(this.sky); airTo(''); DOORS.forEach((d, i) => { leaf[i].position.y = d.open ? -5.2 : 0; }); },
    /* i = which trap, k = how high it burns, 0 to 1 */ vent(i, k) { tb.array[nF + i] = k; tb.needsUpdate = true; },
    update(t, p, c, foes) { const dt = Math.min(.05, Math.max(0, t - (this.t || t))); this.t = t; glow(t, p); flicker(t); skyTick(t, this.sky); if (foes) thin(t, c, foes); if (p) flames.hero.value.set(p.x, .8, p.z); DOORS.forEach((d, i) => { const y = d.open ? -5.2 : 0; if (leaf[i].position.y !== y) { leaf[i].position.y = Math.max(y, leaf[i].position.y - dt * 1.5); if (!d.open) leaf[i].position.y = 0; } }); } };
}
