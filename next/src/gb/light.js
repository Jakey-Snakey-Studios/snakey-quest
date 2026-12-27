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
/* ---------- the sun's shadows ----------
   Two maps from one sun. NEAR: 34 x 24 m round him, redrawn all the time, with every body and prop in it. WIDE: 112 x 56 m (about 112 m of ground each way, because the sun stands low), with only what stands still in it: all the trees, walls and rocks. It is redrawn when he has gone 5 m or something in it has moved, and has no edge anybody can see: it fades into an even half shade where the mist has taken the ground.
   Trees are in the wide one only. So none of them comes and goes any more, and their shade is soft, as it is when it falls from high up. What stands on the ground keeps its sharper shadow from the near one, which fades out over its last metres.
   Both boxes move in whole steps of their own points, so no edge crawls when he walks.
   The second light gives no light: it only carries the wide map to the shaders (below), which count the two as one sun */
{ const p = 'shadowmap_pars_fragment', f = 'lights_fragment_begin', C = THREE.ShaderChunk, two = '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )',
    call = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
    old = C[f], a = old.indexOf('directionalLight = directionalLights[ i ];'), b = old.indexOf('#pragma unroll_loop_end', a), body = old.slice(a, b);
  if (a < 0 || b < 0 || !body.includes(call) || !/RE_Direct\([^;]*;/.test(body)) console.warn('sun shader not found'); else {
    /* an even square of readings, half as far again apart as the points of the map: soft, with no grain and no steps. shadowRadius holds how many there are in a row */
    C[p] += `\n${two}
float sunSoft( sampler2DShadow m, vec2 size, vec3 c, float row ) { float s = 0.; int n = int( row ); vec2 px = 1.5 / size; float mid = ( row - 1. ) * .5; for ( int y = 0; y < n; y ++ ) for ( int x = 0; x < n; x ++ ) s += textureLod( m, vec3( c.xy + ( vec2( float( x ), float( y ) ) - mid ) * px, c.z ), 0. ); return s / ( row * row ); }
float sunShade() {
	vec3 w = vDirectionalShadowCoord[ 1 ].xyz, c = vDirectionalShadowCoord[ 0 ].xyz; vec2 e = abs( w.xy * 2. - 1. ); float edge = smoothstep( .78, .97, max( e.x, e.y ) ), far = .55, near = 1.; w.z = min( w.z + directionalLightShadows[ 1 ].shadowBias, 1. );
	if ( edge < 1. ) far = mix( sunSoft( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, w, directionalLightShadows[ 1 ].shadowRadius ), far, edge );
	e = abs( c.xy * 2. - 1. ); edge = smoothstep( .74, .97, max( e.x, e.y ) ); c.z += directionalLightShadows[ 0 ].shadowBias;
	if ( edge < 1. && c.z < 1. ) near = mix( sunSoft( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, c, directionalLightShadows[ 0 ].shadowRadius ), 1., edge );
	/* one over the other, so a body still darkens the ground under it where a tree has left a part of the sun; but never much darker than a body's shadow in the open, or what is in both maps (a well, a wall) would lie there as a cold blue patch */
	return max( 1. - directionalLightShadows[ 0 ].shadowIntensity * 1.08, mix( 1., far, directionalLightShadows[ 1 ].shadowIntensity ) * mix( 1., near, directionalLightShadows[ 0 ].shadowIntensity ) );
}
#endif`;
    const sum = body.replace(call, `${two}\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= ( directLight.visible && receiveShadow ) ? sunShade() : 1.0;\n#endif\n#else\n${call}\n#endif`).replace(/RE_Direct\([^;]*;/, r => `#if !( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 1 )\n${r}\n#endif`);
    C[f] = old.slice(0, a) + sum + old.slice(b); } }
/* ---------- where things touch the ground ----------
   A shadow only takes the sun away. In the shade there is hardly any sun left, so a boot or a boulder there stood on ground as bright as the ground beside it, and looked pasted on. What stands close over the ground also hides the sky from it: that is what this draws, in the sun and in the shade alike.
   Two kinds. SOLES: soft round spots under the boots and bodies near Jakey, put anew before every picture. They fade as a foot is lifted and go as a body melts. STILL: one small picture of each place from above (8 points a metre), with a dark rim round the foot of everything that stands still there; worked out once when he first comes in.
   Only the ground and the grass read them, never a body */
export const SOLES = 40, TOUCH = { uSole: { value: Array.from({ length: SOLES }, () => new THREE.Vector4()) }, uSoleN: { value: 0 }, tFoot: { value: null }, uFoot: { value: new THREE.Vector2(0, 170) } };
{ const C = THREE.ShaderChunk, read = `
uniform vec4 uSole[ ${SOLES} ]; uniform int uSoleN; uniform sampler2D tFoot; uniform vec2 uFoot;
float soleAt( vec2 p ) { float c = 1.; for ( int i = 0; i < ${SOLES}; i ++ ) { if ( i >= uSoleN ) break; vec4 s = uSole[ i ]; vec2 d = p - s.xy; float q = dot( d, d ) / ( s.z * s.z ); if ( q < 1. ) c *= 1. - s.w * ( 1. - smoothstep( .2, 1., sqrt( q ) ) ); }
	return max( c, .4 ) * ( 1. - uFoot.x * textureLod( tFoot, p / uFoot.y + .5, 0. ).r ); }`;
  C.shadowmap_pars_vertex += `\n#ifdef SOLES_V\n${read}\nvarying float vSole;\n#endif`; C.shadowmap_vertex += `\n#ifdef SOLES_V\n{ vec4 sw = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nsw = instanceMatrix * sw;\n#endif\nvSole = soleAt( ( modelMatrix * sw ).xz ); }\n#endif`;
  C.shadowmap_pars_fragment += `\n#ifdef SOLES_V\nvarying float vSole;\n#endif\n#ifdef SOLES\n${read}\n#endif`;
  C.aomap_fragment += `\n#if defined( SOLES ) || defined( SOLES_V )\n{\n#ifdef SOLES\nfloat sole = mix( 1., soleAt( ( cameraPosition - vViewPosition * mat3( viewMatrix ) ).xz ), smoothstep( 0., .3, dot( vNormal, viewMatrix[ 1 ].xyz ) ) );\n#else\nfloat sole = vSole;\n#endif\nreflectedLight.directDiffuse *= sole; reflectedLight.indirectDiffuse *= sole; reflectedLight.directSpecular *= sole; reflectedLight.indirectSpecular *= sole; }\n#endif`; }
/* the ground and the grass of a place learn to read them. The ground: takes shade, throws none, and is drawn after what stands on it (or is laid in slabs, in the crypt). Called before the shaders are made ready (look.js), so nothing is built twice */
export const soles = root => root.traverse(o => { const m = o.material; if (!o.isMesh || !o.receiveShadow || o.castShadow || !m || m.userData.sole) return; const grass = o.isInstancedMesh && m.isMeshLambertMaterial, floor = m.isMeshStandardMaterial && !m.transparent && (o.renderOrder === .5 || (o.isInstancedMesh && !o.matrixAutoUpdate && o.renderOrder === 0)); if (!grass && !floor) return;
  m.userData.sole = true; (m.defines ||= {})[grass ? 'SOLES_V' : 'SOLES'] = ''; const was = m.onBeforeCompile, key = m.customProgramCacheKey, own = key === THREE.Material.prototype.customProgramCacheKey ? was.toString() : null; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); Object.assign(sh.uniforms, TOUCH); }; m.customProgramCacheKey = () => (own ?? key.call(m)) + 'sole'; m.needsUpdate = true; });
/* the picture from above. root: the group of the place. h: (x, z) => height of the ground. trunks: [x, z, radius]. The outline of every still thing is cut a hand and a knee over the ground, and from there it goes from dark to nothing in REACH metres */
const FOOT = 170, CELL = 8, REACH = .8, RIM = .6;
/* how thick a trunk is a knee over the ground, for a tree of size 1 */
const GIRTH = {}, girth = (kits, name, size) => GIRTH[name] ??= (() => { let from = null; for (const q of kits) from ||= q.scene.getObjectByName(name); const l = []; from?.traverse(m => { if (!m.isMesh || m.material.transparent || m.material.alphaTest > 0) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .05 / size && p.getY(i) < .8 / size) l.push(Math.hypot(p.getX(i), p.getZ(i))); }); l.sort((a, b) => a - b); return l[l.length * .6 | 0] || .2; })();
export function footprint(root, h = () => 0, trunks = []) {
  const N = FOOT * CELL, G = FOOT + 1, hs = new Float32Array(G * G), d = new Uint8Array(N * N).fill(255), H = FOOT / 2; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) hs[j * G + i] = h(i - H, j - H);
  const at = (x, z) => { const a = Math.min(FOOT - 1e-3, Math.max(0, x + H)), b = Math.min(FOOT - 1e-3, Math.max(0, z + H)), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * G + i; return (hs[k] * (1 - u) + hs[k + 1] * u) * (1 - v) + (hs[k + G] * (1 - u) + hs[k + G + 1] * u) * v; };
  const dot = (x, z) => { const i = (x + H) * CELL | 0, j = (z + H) * CELL | 0; if (i >= 0 && j >= 0 && i < N && j < N) d[j * N + i] = 0; }, line = (a, b, c, e) => { const n = Math.min(4000, Math.ceil(Math.hypot(c - a, e - b) * CELL * 1.5)) || 1; for (let i = 0; i <= n; i++) dot(a + (c - a) * i / n, b + (e - b) * i / n); };
  const p = new THREE.Vector3(), seg = []; for (const o of root.children) { if (!o.isMesh || o.isInstancedMesh || !o.castShadow || o.matrixAutoUpdate || !o.visible || o.material.alphaTest > 0 || o.material.transparent) continue; o.updateWorldMatrix(true, false);
    const P = o.geometry.attributes.position, I = o.geometry.index, n = P.count, w = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); w[i * 3] = p.x; w[i * 3 + 1] = p.y - at(p.x, p.z); w[i * 3 + 2] = p.z; }
    const m = I ? I.count : n, A = I?.array; for (let i = 0; i < m; i += 3) { const a = (A ? A[i] : i) * 3, b = (A ? A[i + 1] : i + 1) * 3, c = (A ? A[i + 2] : i + 2) * 3, y0 = w[a + 1], y1 = w[b + 1], y2 = w[c + 1]; for (const y of [.1, .35]) { if ((y0 < y && y1 < y && y2 < y) || (y0 >= y && y1 >= y && y2 >= y)) continue; seg.length = 0; for (const [e, f] of [[a, b], [b, c], [c, a]]) { const g = w[e + 1], k = w[f + 1]; if (g < y !== k < y) { const u = (y - g) / (k - g); seg.push(w[e] + (w[f] - w[e]) * u, w[e + 2] + (w[f + 2] - w[e + 2]) * u); } } if (seg.length === 4) line(...seg); } } }
  for (const [x, z, r] of trunks) for (let i = 0; i < 24; i++) dot(x + Math.sin(i * .2618) * r, z + Math.cos(i * .2618) * r);
  /* how far each point is from the nearest outline, in thirds of a point */
  for (let j = 1; j < N - 1; j++) for (let i = 1, k = j * N + 1; i < N - 1; i++, k++) { const v = Math.min(d[k], d[k - 1] + 3, d[k - N] + 3, d[k - N - 1] + 4, d[k - N + 1] + 4); d[k] = v; }
  for (let j = N - 2; j > 0; j--) for (let i = N - 2, k = j * N + i; i > 0; i--, k--) { const v = Math.min(d[k], d[k + 1] + 3, d[k + N] + 3, d[k + N + 1] + 4, d[k + N - 1] + 4); d[k] = v; }
  const lut = Uint8Array.from({ length: 256 }, (_, v) => { const u = Math.max(0, 1 - v / 3 / CELL / REACH); return 255 * u ** 1.5; }); for (let i = 0; i < d.length; i++) d[i] = lut[d[i]];
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
/* per picture quality: points across the near map and the wide one, and readings in a row for each */
const MAPS = [[2048, 2048, 3, 4], [1536, 1536, 3, 3], [1024, 1024, 2, 3]], NB = [17, 12], WB = [56, 28], STILL = 2, BODY = 1, NEVER = 5;
export class Shade {
  /* dir: from the ground to the sun. tier: () => 0, 1 or 2, from Settings. kit: name => the model file (land.js) */
  constructor(S, sun, dir, tier, kit) {
    Object.assign(this, { S, sun, tier, kit, lv: -1, t: 0, look: 0, cur: null, at: new THREE.Vector3(1e6, 0, 0), eye: new THREE.Vector3(), seen: new Map(), trees: null, redraws: 0 }); this.z = dir.clone().normalize(); this.x = new THREE.Vector3(0, 1, 0).cross(this.z).normalize(); this.y = this.z.clone().cross(this.x);
    const w = this.wide = new THREE.DirectionalLight(0xffffff, 0); w.castShadow = sun.castShadow = true; w.shadow.autoUpdate = false; S.add(sun, sun.target, w, w.target); /* the order counts: the shaders take the first as the sun */
    const box = (l, [a, b], near, far, bias, nb) => { Object.assign(l.shadow.camera, { left: -a, right: a, top: b, bottom: -b, near, far }); l.shadow.camera.updateProjectionMatrix(); l.shadow.bias = bias; l.shadow.normalBias = nb; }; box(sun, NB, 1, 110, -.0005, .035); box(w, WB, 1, 240, -.0005, .06);
    S.onBeforeRender = () => this.step(); sun.shadow.camera.layers.enable(BODY); w.shadow.camera.layers.set(STILL); this.fit(); }
  /* the sizes for the picture quality chosen now */
  fit() { const lv = Math.max(0, Math.min(2, this.tier() | 0)); if (lv === this.lv) return; this.lv = lv; const m = MAPS[lv]; for (const [l, b, n, r] of [[this.sun, NB, m[0], m[2]], [this.wide, WB, m[1], m[3]]]) { const s = l.shadow; s.mapSize.set(n, Math.round(n * b[1] / b[0])); s.radius = r; s.map?.dispose(); s.map = null; } this.wide.shadow.needsUpdate = true; }
  /* put a light so that p is in the middle of its box, on a whole point of its map */
  set(l, b, x, z, off) { const n = l.shadow.mapSize, p = this.eye.set(x, 0, z), go = (v, s) => Math.round(p.dot(v) / s) * s, a = go(this.x, 2 * b[0] / n.x), c = go(this.y, 2 * b[1] / n.y), d = Math.round(p.dot(this.z)); l.target.position.copy(this.x).multiplyScalar(a).addScaledVector(this.y, c).addScaledVector(this.z, d); l.position.copy(l.target.position).addScaledVector(this.z, off); l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
  /* the middle of the near box */
  aim(x, z) { this.set(this.sun, NB, x, z, 48); }
  /* k: how much of the sun the wide shade (trees, walls) and the near one (bodies, props) take away */
  deep(k) { this.wide.shadow.intensity = k[0]; this.sun.shadow.intensity = k[1]; }
  /* once a frame, before the picture. cur: the place he is in; x, z: where he is */
  tick(cur, x, z, dt, P = null, foes = null) { this.P = P; this.foes = foes;
    const w = this.wide.shadow; if (cur !== this.cur) { this.cur = cur; this.seen.clear(); this.look = 0; this.at.x = 1e6; soles(cur.group); this.plant(cur); }
    if ((this.look -= dt) <= 0) { this.look = .25; if (this.sort(cur.group)) w.needsUpdate = true; }
    if (Math.hypot(x - this.at.x, z - this.at.z) > 5) { this.at.set(x, 0, z); w.needsUpdate = true; }
    if (w.needsUpdate) { this.set(this.wide, WB, this.at.x, this.at.z, 120); this.redraws++; } }
  /* what stands still here goes into the wide map. What starts to move (a gate, a wheel, a lid) leaves it, and comes back once it has stood still for two seconds. Bodies never go in */
  sort(root) { let change = false; const go = (o, on) => { if (o.isBone || o.isSkinnedMesh || o.userData.shade) return; on = on && o.visible; if (o.isMesh && o.castShadow) {
      /* the shadow copies of the trees in land.js: the wide map has all the trees, so these are drawn nowhere */ if (o.isInstancedMesh && o.userData.n !== undefined) { if (!o.layers.isEnabled(NEVER)) o.layers.set(NEVER); return; }
      const e = o.matrixWorld.elements; let h = on ? 1 : 0; for (let i = 0; i < 15; i++) h = h * 1.37 + e[i]; const s = this.seen.get(o); if (!s) { this.seen.set(o, { h, t: 0 }); if (!o.isInstancedMesh) { o.layers.enable(STILL); change ||= on; } } else if (Math.abs(s.h - h) > 1e-4) { s.h = h; s.t = 8; if (o.layers.isEnabled(STILL)) { o.layers.disable(STILL); change = true; } } else if (s.t > 0 && --s.t === 0 && !o.isInstancedMesh) { o.layers.enable(STILL); change ||= on; } }
      for (const c of o.children) go(c, on); }; root.updateWorldMatrix(true, true); go(root, true); return change; }
  /* every tree of the place, once, as it stands. Deep in the wood a flat one is enough for the shade; by the paths it is the full shape */
  plant(cur) { const foot = cur.foot; TOUCH.tFoot.value = foot || null; TOUCH.uFoot.value.x = foot ? cur.area?.rim ?? RIM : 0; const press = l => { if (cur.foot) return; cur.foot = footprint(cur.group, (cur.area?.foot /* the ground as it is drawn, and in closed snow no rim */ || cur.area?.floor || (cur.area?.field?.h && ((x, z) => cur.area.field.h(x, z)))), l.filter(q => !(cur.area?.snow?.(q[0], q[1]) > .3))); if (this.cur === cur) { TOUCH.tFoot.value = cur.foot; TOUCH.uFoot.value.x = cur.area?.rim ?? RIM; } }; const o = this.trees; if (o) { this.S.remove(o); o.traverse(m => m.isInstancedMesh && m.dispose()); this.trees = null; } if (!cur.trees?.length || !cur.trees[0].m) { press([]); return; } const g = this.trees = new THREE.Group(), by = new Map(); g.userData.shade = true; this.S.add(g);
    for (const t of cur.trees) { const deep = (cur.data?.readAt?.(t[1], t[2]) ?? 0) > 5, n = t[0] + (deep ? '_L3' : t[0] === 'fir' ? '_L1' : '_L2'); if (!by.has(n)) by.set(n, []); by.get(n).push(t.m); }
    Promise.all(['pines', 'fir'].map(n => this.kit('forest/' + n))).then(k => { if (this.trees !== g) return; if (!cur.foot) press(cur.trees.map(t => [t[1], t[2], t[4] * girth(k, t[0] + (t[0] === 'fir' ? '_L1' : '_L2'), t[4])])); for (const [n, l] of by) { let from = null; for (const q of k) from ||= q.scene.getObjectByName(n); from?.traverse(m => { if (!m.isMesh) return; const leaf = m.material.transparent || m.material.alphaTest > 0, i = new THREE.InstancedMesh(m.geometry, new THREE.MeshBasicMaterial({ map: leaf ? m.material.map : null, alphaTest: leaf ? .34 : 0, side: THREE.DoubleSide }), l.length); l.forEach((t, j) => i.setMatrixAt(j, t)); i.castShadow = true; i.frustumCulled = false; i.layers.set(STILL); g.add(i); }); } this.wide.shadow.needsUpdate = true; }).catch(e => console.warn('no tree shade', e)); }
  /* just before a picture, when every bone is where it will be drawn: the spots under Jakey, then under the foes, the nearest first */
  step() { const P = this.P, l = TOUCH.uSole.value; let n = 0; if (!P) return; const X = P.pos.x, Z = P.pos.z, h = this.cur?.area?.field, put = (x, z, r, k) => { if (n < SOLES && k > .02) l[n++].set(x, z, r, k); }, up = (y, a) => 1 - Math.min(1, Math.max(0, (y - a) / .4));
    const body = (B, x, z, tall, wide, k, near) => { const s = Math.min(2.4, Math.max(.6, tall / 1.8)), g = h ? h.h(x, z) : 0, H = B?.Hips?.matrixWorld.elements; if (!H) { put(x, z, Math.max(.7, wide * 1.3), .42 * k); return; } const y = H[13] - g, low = Math.max(0, Math.min(1, 1.6 - y / (tall * .25))), air = 1 - Math.min(1, Math.max(0, (y - tall * .75) / .6));
      put(H[12], H[14], .85 * s, (.28 + .2 * low) * k * air); if (!near) return; for (const w of ['Left', 'Right']) { const a = B[w + 'Foot']?.matrixWorld.elements, b = (B[w + 'ToeBase'] || B[w + 'Foot'])?.matrixWorld.elements; if (a) put((a[12] + b[12]) / 2, (a[14] + b[14]) / 2, .36 * s, .44 * k * up(Math.min(a[13] - .08 * s, b[13]) - g, .07 * s)); }
      if (low > 0) for (const w of ['Spine2', 'Head']) { const a = B[w]?.matrixWorld.elements; if (a) put(a[12], a[14], .55 * s, .35 * low * k * up(a[13] - g, .3 * s)); } };
    if (P.root?.visible !== false) body(P.bone, X, Z, 1.85, .4, 1, true); const L = this.close ||= []; L.length = 0; for (const e of this.foes || []) { const q = Math.hypot(e.pos.x - X, e.pos.z - Z); if (q < 28 && e.g?.visible !== false) { e.soleD = q; L.push(e); } } L.sort((a, b) => a.soleD - b.soleD);
    for (const e of L) body(e.J, e.pos.x, e.pos.z, e.K.tall, e.K.wide, (1 - Math.min(4, e.melt || 0) * .25) * Math.min(1, (28 - e.soleD) / 6), e.soleD < 13); TOUCH.uSoleN.value = n; }
}
