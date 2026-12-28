/* What a place is known by from afar: houses behind the last street, the spans of an old bridge, a tower. All of it is picture only and stands where nobody walks (behind the edge, or inside a block that is solid already), so it is put up after land.js has laid out the ground and moves nothing there. village.js, pass.js and forest.js each say what stands where.
   marks(A, plan): A = what land() gave. plan:
   kits    more model files that are needed, of assets/areas when no folder is named
   make    q => fills the lists; q.put(group, model, x, z, turn, size, {y, sink, wide, rx, rz, tint}) sets one thing down, q.on(group, model, matrix, tint) puts it where the matrix says, q.set(name, [[model, matrix, tint], ...]) makes one thing out of several, to be used as a model
   clear   circles [x, z, radius] and lines [x, z, x, z, half width] without trees; only trees on the banks go, none that he can walk round
   low     what sunk() gave: wall pieces that land.js draws squeezed flat. They are drawn in their own shape instead, let into the ground */
import * as THREE from 'three';
import { kit } from './land.js';
import { parts, merge, flameMesh, haloMesh, thinBuf } from './town.js';
import { thinOut } from './see.js';
const FOOT = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]], WALL = 'wall_thin_straight_04', SIZE = [2.55, 8.3, 7.41], UNDER = .22;
export const pose = (x, y, z, turn = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, turn, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
/* A broken wall of the plan is one long piece pressed to the size of its block. Pressed to a fifth of its height it looks like a toy, so a low one gets a name of its own: the top of the piece in its own shape, and only as much of it as the block is high. The block does not change by a hair. ruin: the list of the plan; it is changed in place */
export const sunk = ruin => ruin.map((r, i) => { const [n, , , , s] = r; if (n !== WALL || s[1] > .66) return null; r[0] = 'wall_low' + i; return { name: r[0], s, turn: i % 2 }; }).filter(Boolean);
/* a mesh without what lies under the height y0: triangles that cross it are cut there */
const cutOff = (g, y0) => { const K = ['position', 'normal', 'uv'].filter(k => g.attributes[k]), out = K.map(() => []), I = g.index, n = I ? I.count : g.attributes.position.count, pick = i => K.map(k => { const a = g.attributes[k]; return Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c)); });
  for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => pick(I ? I.getX(i + k) : i + k)), l = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], p = a[0][1] - y0, q = b[0][1] - y0; if (p >= 0) l.push(a); if (p >= 0 !== q >= 0) { const w = p / (p - q); l.push(a.map((v, e) => v.map((c, j) => c + (b[e][j] - c) * w))); } } for (let k = 2; k < l.length; k++) for (const v of [l[0], l[k - 1], l[k]]) v.forEach((c, e) => out[e].push(...c)); }
  const r = new THREE.BufferGeometry(); K.forEach((k, e) => r.setAttribute(k, new THREE.Float32BufferAttribute(out[e], g.attributes[k].itemSize))); return r; };
/* land.js still presses the piece by s, so here it is drawn out by as much */
const lowPieces = (F, low) => { const out = { ...F }; F[WALL].updateMatrixWorld(true); for (const { name, s, turn } of low) { const root = new THREE.Group(), tall = Math.max(.62, Math.min(1, s[2])), show = SIZE[1] * s[1], M = new THREE.Matrix4().makeScale(1, tall / s[1], 1).setPosition(0, (show - SIZE[1] * tall) / s[1], 0); root.name = name; if (turn) /* the other way round, so that two of them do not end in the same steps */ M.multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(SIZE[0], 0, SIZE[2]));
  F[WALL].traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld)); root.add(new THREE.Mesh(cutOff(g, -UNDER / s[1]), o.material)); }); out[name] = root; } return out; };
export function marks(A, { kits = [], make, clear = [], low = [] } = {}) {
  const build = A.build;
  A.build = async (S0, R, loader, T) => {
    const [r, ...ks] = await Promise.all([build(S0, R, loader, low.length ? { ...T, F: lowPieces(T.F, low) } : T), ...kits.map(n => kit(loader, n.includes('/') ? n : `areas/${n}`))]);
    const read = A.readAt, floor = A.AREA.floor, lists = new Map(), fire = [], done = new Map(), own = new Map(); for (const g of ks) g.scene.updateMatrixWorld(true);
    const near = (t, c) => { if (c.length === 3) return Math.hypot(t[1] - c[0], t[2] - c[1]) < c[2]; const dx = c[2] - c[0], dz = c[3] - c[1], k = Math.max(0, Math.min(1, ((t[1] - c[0]) * dx + (t[2] - c[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(t[1] - c[0] - dx * k, t[2] - c[1] - dz * k) < c[4]; };
    for (let i = r.trees.length - 1; i >= 0; i--) if (read(r.trees[i][1], r.trees[i][2]) > .9 && clear.some(c => near(r.trees[i], c))) r.trees.splice(i, 1);
    const find = n => { const o = own.get(n) || T.F[n] || T.P[n]; if (o) return o; for (const g of ks) { const q = g.scene.getObjectByName(n); if (q) return q; } throw Error('marks.js: no model ' + n); };
    /* a material once for the whole place, and once more for each colour it is dyed in. of: only the materials of that name take the dye */
    const dye = (m, tint) => { if (!tint || (tint.of && !tint.of.test(m.name))) return m; const c = tint.rgb || tint, k = m.uuid + c; if (!done.has(k)) { const q = m.clone(); q.color.multiply(new THREE.Color(...c)); done.set(k, q); } return done.get(k); }, skin = m => { if (!done.has(m)) { const q = m.clone(); q.onBeforeCompile = () => {}; done.set(m, thinOut(q, { wide: true })); } return done.get(m); };
    const q = { floor, read, fire,
      set(name, l) { const root = new THREE.Group(); root.name = name; for (const [n, m, tint] of l) { const a = find(n); a.updateMatrixWorld(true); a.traverse(p => { if (!p.isMesh || (p.geometry.index && p.geometry.index.count === 6)) return; const o = new THREE.Mesh(p.geometry, dye(p.material, tint)); o.matrixAutoUpdate = false; o.matrix.multiplyMatrices(m, p.matrixWorld); root.add(o); }); } own.set(name, root); },
      on(group, n, m, tint) { if (!lists.has(group)) lists.set(group, []); lists.get(group).push(...parts(find(n), m).map(p => ({ ...p, m: skin(dye(p.m, tint)) }))); },
      /* sink: how deep its foot goes under the lowest ground round it (wide: how far out that is looked for). y: a height of its own instead */
      put(group, n, x, z, turn = 0, size = 1, { y, sink = .05, wide = 0, rx, rz, tint } = {}) { q.on(group, n, pose(x, y ?? Math.min(...FOOT.map(([a, b]) => floor(x + a * wide, z + b * wide))) - sink, z, turn, size, rx, rz), tint); } };
    make?.(q);
    for (const [name, l] of lists) for (const o of merge(l)) { o.name = 'mark_' + name; r.group.add(o); }
    if (fire.length) { const t = thinBuf(fire.length); r.group.add(flameMesh(fire, t, false), haloMesh(fire, t, false)); }
    return r;
  };
  return A;
}
