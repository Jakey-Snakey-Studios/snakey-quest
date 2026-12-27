/* keeps the graphics card cool without changing the picture: lighter bodies far off, lighter shadows, nothing drawn that cannot be seen */
import * as THREE from 'three';
import { get } from './net.js';
import { LOOK, SKIN, skinOn, skinKey } from './see.js';
/* a fire too far away to reach a pixel is skipped there instead of being worked out and adding nothing */
{ const c = 'lights_fragment_begin', a = 'getPointLightInfo( pointLight, geometryPosition, directLight );', s = THREE.ShaderChunk[c], i = s.indexOf(a), r = 'RE_Direct(', j = s.indexOf(r, i); if (i > 0 && j > 0) THREE.ShaderChunk[c] = s.slice(0, j) + 'if ( directLight.visible ) ' + s.slice(j); else console.warn('light shader not found'); }
let data; export const loadLight = async () => { const [j, b] = await Promise.all([get('assets/chars/light.json', 'json'), get('assets/chars/light.bin', 'arrayBuffer')]); data = { j, b: new Uint32Array(b) }; };
/* give every skin in a character file its two lighter triangle lists. Points are shared, so this costs almost no memory */
export function lighten(root, file) {
  dress(root, file);
  const l = data?.j[file]; if (!l) return; root.traverse(o => { const g = o.geometry; if (!g?.index || g.userData.full) return; const e = l.find(q => q.v === g.attributes.position.count && q.i === g.index.count); if (!e) { console.warn('no lighter body for', file, o.name); return; }
    const cut = k => new THREE.BufferAttribute(e.v < 65536 ? Uint16Array.from(data.b.subarray(e.at[k], e.at[k] + e.n[k])) : data.b.slice(e.at[k], e.at[k] + e.n[k]), 1), far = new THREE.BufferGeometry(), sh = cut(1);
    far.setIndex(cut(0)); far.attributes = g.attributes; far.morphAttributes = g.morphAttributes; far.morphTargetsRelative = g.morphTargetsRelative; for (const q of [g, far]) { q.userData.full = g; q.userData.far = far; q.userData.shadow = sh; q.userData.own = q.index; } });
}
/* the skin of a model (SKIN in see.js) goes onto its materials as they are loaded. The foes' own copies pick it up from there (thinOut); Jakey and the snake wear theirs straight away */
export function dress(root, file, now = /jakey|cobra/.test(file)) {
  if (!LOOK || !SKIN[file]) return; let size = 0; root.traverse(o => { if (!o.isMesh) return; const g = o.geometry; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox; size = Math.max(size, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); });
  root.traverse(o => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m.isMeshStandardMaterial || m.userData.skin) continue; /* eyes, teeth and glasses keep their shine */ if (/eye|teeth|glass|lens|tongue/i.test(m.name)) { m.color.multiplyScalar(.85); continue; }
    const hero = file === 'jakey_knight' && /^Paladin/.test(m.name), k = SKIN[hero ? 'jakey_plate' : file]; m.userData.skin = { ...k, file: hero ? 'jakey_plate' : file, size: size || 1 }; m.normalScale?.multiplyScalar(k.bump || 1); if (now) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { was?.call(m, sh, r); skinOn(sh, m.userData.skin); }; m.customProgramCacheKey = () => key + skinKey(m.userData.skin); } } });
}
const before = (r, o, c, sc, g) => { if (g.userData.shadow) g.setIndex(g.userData.shadow); }, after = (r, o, c, sc, g) => { if (g.userData.own) g.setIndex(g.userData.own); };
export const lightShadow = m => { m.onBeforeShadow = before; m.onAfterShadow = after; };
/* swap between the full body and the play-distance one. The gap between the two distances stops it flickering at the edge */
export const detail = (e, meshes, d, near) => { const far = d > (e.light ? near : near + .5); if (far === !!e.light) return; e.light = far; for (const m of meshes) { const u = m.geometry.userData; if (u.far) m.geometry = far ? u.far : u.full; } };
/* a fixed ball round a body, so it can be left out when it is outside the view or the shadow area */
export const ball = (o, tall) => { o.updateWorldMatrix(true, true); const m4 = new THREE.Matrix4(); o.traverse(m => { if (!m.isMesh) return; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, tall * .5, 0), tall * 1.25).applyMatrix4(m4.copy(m.matrixWorld).invert()); m.frustumCulled = true; }); };
/* a beaten body dissolves into fine dots while it sinks. Four steps, shared by every body that wears the same skin */
const MELT = new Map(); export const meltOf = (m, n) => { const k = m.uuid + n; let g = MELT.get(k); if (!g) { g = m.clone(); /* it keeps its skin while it goes: a copy leaves the shader changes behind */ g.onBeforeCompile = (sh, r) => m.onBeforeCompile(sh, r); g.customProgramCacheKey = () => m.customProgramCacheKey() + 'melt'; g.alphaHash = true; g.alphaTest = 0; g.opacity = 1 - n * .2; MELT.set(k, g); } return g; };
