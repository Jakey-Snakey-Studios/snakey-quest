/* The castle town: a square with the castle wall to the north and houses on the other sides. Everything that never moves is merged by material. */
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weather, tex, noise2D } from '../ground.js';
import { AW, AH, PROPS, TOWN } from './arena.js';
import { see } from './see.js';
import * as HERO from './hero.js';
const solids = TOWN.solids;
const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), UP = V(0, 1, 0), Q = new THREE.Quaternion();
const NAMES = 'fort tavern timber_house well cart wall_torch large_castle_door large_iron_gate wine_barrel_01 stone_fire_pit wooden_lantern_01 gothic_statue wooden_crate_01'.split(' ');
/* four: the fires nearest to the lens, found again for every picture (haloMesh), so blood and dust know which of them they are in front of (fx.js) */
const near4 = (list, cam) => { const F = flames.four, p = cam.position; for (const f of list) { const dx = f[0] - p.x, dy = f[1] - p.y, dz = f[2] - p.z, d = dx * dx + dy * dy + dz * dz; if (d >= F[3].d) continue; let had = false; for (let i = 0; i < 3; i++) if (F[i].d === d) had = true; if (had) continue; const o = F[3]; o.x = f[0]; o.y = f[1] + f[3] * .4; o.z = f[2]; o.r = f[3] * .7 + .1; o.d = d; for (let i = 3; i && F[i].d < F[i - 1].d; i--) { const t = F[i]; F[i] = F[i - 1]; F[i - 1] = t; } } };
export const flames = { four: [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, r: 0, d: 1e9 })),  time: { value: 0 }, hero: { value: new THREE.Vector3() } };
/* six real fire lights, shared by every area: only as many as this may ever burn at once, and the number never changes, so nothing has to be rebuilt */
export const lights = Array.from({ length: 6 }, (_, n) => { const l = new THREE.PointLight(0xff7a2c, 0, 10, 1.7); l.n = n; l.base = 0; return l; });
export const setLights = list => lights.forEach((l, i) => { const [x, y, z, p, d] = list[i] || [0, -50, 0, 0, 1]; l.position.set(x, y, z); l.base = l.intensity = p; l.distance = d; });
export const flicker = t => { flames.time.value = t; for (const l of lights) l.intensity = l.base * (.9 + .1 * Math.sin(t * 11 + l.n * 2) * Math.sin(t * 6.1 + l.n)); };
/* ---------- skies ----------
   One entry for each place and hour. Only colours and strengths change, never the number of lights, which way the sun shines (the trees' shadows count on it) or anything that would rebuild a shader.
   sun, power: the sun or moon. sky, up, low: the soft light from above, its colour and the colour thrown back by the ground. fog, dens: the haze. env: how strongly the sky picture lights things. back: how bright the picture itself is. air: a plain colour in place of the picture, the same as the haze so the distance melts into it */
const hour = o => ({ up: 0x8ea8ea, low: 0x4a3024, back: 0, ...o });
export const SKY = {
  town: hour({ sun: 0xff8a40, power: 6.4, sky: .95, back: .13, fog: 0x6b4d42, dens: .0095, env: .34 }),
  townNight: hour({ sun: 0xa9c0f0, power: 3.6, sky: 1.5, up: 0x9ab2ee, low: 0x454a62, fog: 0x2a3654, dens: .0105, env: .4, air: 0x1e2944 }),
  townDay: hour({ sun: 0xffdfb4, power: 4.8, sky: 1.2, up: 0xa9c2f0, low: 0x54483a, back: .2, fog: 0xa3978a, dens: .0075, env: .4 }),
  /* the morning he comes home */
  townDawn: hour({ sun: 0xffc07a, power: 6, sky: 1.05, up: 0xa2b4ea, low: 0x5c4434, back: .19, fog: 0xb58f78, dens: .0095, env: .38 }),
  forest: hour({ sun: 0xff8a40, power: 6.4, sky: .95, back: .13, fog: 0x5a4a4c, dens: .019, env: .52 }),
  forestDay: hour({ sun: 0xffe0b8, power: 4.8, sky: 1.25, up: 0xa9c4f0, low: 0x4e4a36, back: .2, fog: 0x99a09e, dens: .0135, env: .54 }),
  village: hour({ sun: 0xa9c0f0, power: 3.6, sky: 1.55, up: 0x9ab2ee, low: 0x454a62, fog: 0x2c3856, dens: .0165, env: .5, air: 0x2c3856 }),
  villageDawn: hour({ sun: 0xffcfa8, power: 4.4, sky: 1.3, up: 0xb0c0e6, low: 0x5c4c46, fog: 0xa49aa0, dens: .0145, env: .54, air: 0xa49aa0 }),
  pass: hour({ sun: 0xd4e0f2, power: 3.2, sky: 1.6, up: 0xc0d0ea, low: 0x5a6068, fog: 0x8b97a8, dens: .0165, env: .5, air: 0x8b97a8 }),
  crypt: hour({ sun: 0x9fb0dc, power: 1.15, sky: .9, fog: 0x171620, dens: .021, env: .44 }),
};
const HUES = ['sun', 'up', 'low', 'fog'], SIZES = ['power', 'sky', 'dens', 'env'], hues = () => ({ sun: new THREE.Color(), up: new THREE.Color(), low: new THREE.Color(), fog: new THREE.Color(), air: new THREE.Color() });
/* now: what is lit at this moment. was: where a change began. plain: no picture behind, just the colour in air */
const now = { power: 0, sky: 0, dens: 0, env: 0, back: 0, plain: false, c: hues() }, was = { power: 0, sky: 0, dens: 0, env: 0, back: 0, plain: false, c: hues() }, rig = { S: null, sun: null, hemi: null, pic: null, to: null, held: null, k: 1, len: 3, last: 0 };
/* an entry's colours are worked out once and kept with it */
const tints = e => { if (e.c) return e.c; const c = hues(); for (const h in c) c[h].set(e[h] ?? 0); return e.c = c; };
/* k = how far from `was` to the entry e, 0 to 1. The picture and a plain colour never mix: one goes dim, then the other comes up. LOW: how dim. Never black, that looked like a hole in the sky */
const LOW = .3;
function light(e, k) {
  const c = tints(e), plain = e.air !== undefined, back = e.back || 0; for (let i = 0; i < 4; i++) { now.c[HUES[i]].lerpColors(was.c[HUES[i]], c[HUES[i]], k); now[SIZES[i]] = was[SIZES[i]] + (e[SIZES[i]] - was[SIZES[i]]) * k; }
  if (plain === was.plain) { now.plain = plain; now.back = was.back + (back - was.back) * k; now.c.air.lerpColors(was.c.air, c.air, k); }
  else if (k < .5) { now.plain = was.plain; const f = 1 - 2 * k * (1 - LOW); now.back = was.back * f; now.c.air.copy(was.c.air).multiplyScalar(f); }
  else { now.plain = plain; const f = LOW + (2 * k - 1) * (1 - LOW); now.back = back * f; now.c.air.copy(c.air).multiplyScalar(f); }
  const { S, sun, hemi } = rig; sun.color.copy(now.c.sun); sun.intensity = now.power; hemi.color.copy(now.c.up); hemi.groundColor.copy(now.c.low); hemi.intensity = now.sky; S.fog.color.copy(now.c.fog); S.fog.density = now.dens; S.environmentIntensity = now.env; S.background = now.plain ? now.c.air : rig.pic; S.backgroundIntensity = now.back;
}
const turn = (e, secs) => { for (const h in now.c) was.c[h].copy(now.c[h]); for (let i = 0; i < 4; i++) was[SIZES[i]] = now[SIZES[i]]; was.back = now.back; was.plain = now.plain; rig.to = e; rig.len = secs; rig.k = secs > 0 ? 0 : 1; if (rig.k) light(e, 1); };
/* walking in somewhere: its sky at once */
export const skyNow = e => { if (!rig.S) return; rig.held = null; turn(e, 0); };
/* changes the sky while he watches. Each place does this by itself when its hour changes; call it only to force one (an entry of SKY), and skyTo(null) to give it back. Going to another place gives it back as well */
export const skyTo = (e, secs = 3) => { if (!rig.S) return; rig.held = e || null; if (e && e !== rig.to) turn(e, secs); };
/* once a frame from the place he is in: t in seconds, e = the sky it should have now */
export const skyTick = (t, e) => { const dt = Math.min(.1, Math.max(0, t - rig.last)); rig.last = t; if (!rig.S) return; const to = rig.held || e; if (to !== rig.to) turn(to, 3); if (rig.k < 1) { const k = rig.k = Math.min(1, rig.k + dt / rig.len); light(to, k * k * (3 - 2 * k)); } };
/* what drifts in the air here: 'ash', 'snow' or nothing. fx.js draws it */
export const air = { kind: '', draw: null }; export const airTo = k => { air.kind = k || ''; air.draw?.(); };
/* a fire with a foe behind it (seen from the lens c) burns low, so the foe can be read */
export function thinner(fire, thin) { const low = fire.map((f, i) => [f, i]).filter(([f]) => f[1] < 1); let last = 0; return (t, c, foes) => { const dt = Math.min(.1, t - last); last = t; for (const [f, i] of low) { const fx = f[0] - c.x, fz = f[2] - c.z, l = Math.hypot(fx, fz) || 1; let on = false; if (l < 25) for (const e of foes) { if (e.state === 'dead') continue; const x = e.pos.x - c.x, z = e.pos.z - c.z, a = (x * fx + z * fz) / l; if (a > l - .6 && a < l + 7 && Math.abs(x * fz - z * fx) / l * l / a < .9 + e.K.wide) { on = true; break; } } const v = thin.array[i]; thin.array[i] = v + ((on ? .12 : 1) - v) * Math.min(1, dt * 6); } thin.needsUpdate = true; }; }
export const thinBuf = n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); b.setUsage(THREE.DynamicDrawUsage); return b; };
/* where a model stands: x, z, turn, height off the ground, scale (number or [x, y, z]), tilt */
export const at = (x, z, ry = 0, y = 0, s = 1, rz = 0) => M4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
/* all meshes of a model as { geometry, material, matrix } */
export function parts(root, m, tag) { const out = []; root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh || /glass/i.test(o.material.name) || (o.geometry.index && o.geometry.index.count === 6)) return; out.push({ g: o.geometry, m: o.material, x: M4().multiplyMatrices(m, o.matrixWorld), t: tag }); }); return out; }
export function merge(list) {
  const by = new Map(); for (const p of list) { if (!by.has(p.m)) by.set(p.m, []); const src = p.g, g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (src.attributes[k]) { const a = src.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } g.setIndex(src.index ? Array.from(src.index.array) : [...Array(src.attributes.position.count).keys()]); g.applyMatrix4(p.x); if (p.t) { const n = g.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) f.set(p.t, i * 3); g.setAttribute('aT', new THREE.BufferAttribute(f, 3)); } by.get(p.m).push(g); }
  return [...by].map(([m, gs]) => { const b = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], m); b.castShadow = b.receiveShadow = true; b.matrixAutoUpdate = false; return b; });
}
/* light that is added lifts the picture's alpha only as far as it gives light: the finished picture (look.js) leaves everything under a lifted alpha in its raw colour, and a black card round a flame would show as a patch */
const GLOW = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
export function flameMesh(list, thin, square = true) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0)), p = new Float32Array(list.length * 4), q = new Float32Array(list.length * 2); list.forEach((f, i) => { p.set([f[0], f[1], f[2], f[3]], i * 4); q.set([f[4] ?? .62, i * .173 + .11], i * 2); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aK', thin); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(q, 2)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...GLOW, side: THREE.DoubleSide, uniforms: { tN: { value: noise2D() }, uT: flames.time, uHero: flames.hero }, vertexShader: /* glsl */`attribute vec4 aP; attribute float aK; attribute vec2 aQ; uniform vec3 uHero; varying vec2 vUv; varying float vS; varying float vN; void main(){ vUv = uv; vS = aQ.y; vec3 d = cameraPosition - aP.xyz; vN = smoothstep(1.1, 3.4, length(d)); if (aP.y < 1.) vN *= .62 * aK; /* a fire between the lens and Jakey thins out */ vec2 ch = uHero.xz - cameraPosition.xz, cf = aP.xz - cameraPosition.xz; float cl = length(ch), al = dot(cf, ch) / max(cl, .01); if (al > -1. && al < cl) vN *= mix(.12, 1., smoothstep(.9, 1.9, abs(cf.x * ch.y - cf.y * ch.x) / max(cl, .01))); d.y = 0.; d = normalize(d); vec3 r = vec3(d.z, 0., -d.x); gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + r * position.x * aP.w * aQ.x + vec3(0., position.y * aP.w * (.3 + .7 * aK), 0.), 1.); if (${square} && (abs(cameraPosition.x) > ${(TOWN.AW / 2 - .25).toFixed(2)} && aP.x * cameraPosition.x > 0. && abs(aP.x) > ${(TOWN.AW / 2 - .8).toFixed(2)} || abs(cameraPosition.z) > ${(TOWN.AH / 2 - .25).toFixed(2)} && aP.z * cameraPosition.z > 0. && abs(aP.z) > ${(TOWN.AH / 2 - .8).toFixed(2)})) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: /* glsl */`varying vec2 vUv; varying float vS; varying float vN; uniform sampler2D tN; uniform float uT;
    void main(){ vec2 p = vec2(vUv.x * 2. - 1., vUv.y); float n = texture2D(tN, vec2(vUv.x * .16 + vS, vUv.y * .13 - uT * .34 + vS * 3.)).r - .5, f = texture2D(tN, vec2(vUv.x * .42 + vS * 2., vUv.y * .22 - uT * .62 + vS)).g - .5;
      p.x += (n * 1.3 + f * .55) * p.y * 1.1; float w = .52 * pow(max(0., 1. - p.y), .62) * smoothstep(-.02, .16, p.y) + .02; float d = 1. - abs(p.x) / w; d += f * .9 * p.y - max(0., p.y - .55) * .9;
      float a = smoothstep(0., .45, d) * smoothstep(1., .7, p.y) * smoothstep(0., .06, vUv.y), h = clamp(d * 1.15 - p.y * .55, 0., 1.);
      vec3 c = mix(vec3(1.2, .18, .02), vec3(3., 1.15, .2), smoothstep(.05, .5, h)); c = mix(c, vec3(4., 2.6, 1.1), smoothstep(.5, .95, h)); c *= a * vN; gl_FragColor = vec4(c, min(1., max(c.r, max(c.g, c.b))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
/* soft halo round each fire, so torches light the wall behind them without costing a real light.
   A ball of lit haze, not a card: for each point of the picture it is worked out how much of the ball lies in front of the ground and of the wall behind it, so it thins out to nothing where it meets them and is never cut along a line. It is drawn nearer to the lens along the line of sight, so it stays round its flame wherever the lens goes. aW: the wall by it (which way, how far) and the ground under it */
export function haloMesh(list, thin, square = true) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), p = new Float32Array(list.length * 4); const W = new Float32Array(list.length * 4); list.forEach((f, i) => { p.set([f[0], f[1] + f[3] * .4, f[2], Math.min(1.7, f[3] * 2.2)], i * 4); const wx = square && Math.abs(f[0]) > TOWN.AW / 2 - 1.2, wz = square && !wx && Math.abs(f[2]) > TOWN.AH / 2 - 1.2; W.set([wx ? Math.sign(f[0]) : 0, wz ? Math.sign(f[2]) : 0, wx ? TOWN.AW / 2 : wz ? TOWN.AH / 2 : 1e3, /* a lantern stands on something, a fire on the ground, a bowl a metre up, a torch on a wall */ f[1] - (f[3] < .3 ? .13 : f[1] < .6 ? .13 : f[1] < 1.5 ? 1 : 3)], i * 4); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(W, 4)); g.setAttribute('aK', thin); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, ...GLOW, uniforms: { uT: flames.time, uHero: flames.hero }, vertexShader: `attribute vec4 aP, aW; attribute float aK; uniform vec3 uHero; varying vec3 vW; varying vec4 vP, vL; varying float vK; varying vec2 vZ; uniform float uT; void main(){ vZ = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); vP = aP; vL = aW; vK = smoothstep(1.4, 4.5, distance(cameraPosition, aP.xyz)) * (.85 + .15 * sin(uT * 9. + aP.x * 3. + aP.z) * sin(uT * 5.3 + aP.z * 2.)) * aK; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float far = length(c.xyz); c.xy += position.xy * aP.w * 1.05; c.xyz *= 1. - min(aP.w * .8, far * .6) / far; vW = cameraPosition + (vec4(c.xyz, 0.) * viewMatrix).xyz; gl_Position = projectionMatrix * c; if (${square} && (abs(cameraPosition.x) > ${(TOWN.AW / 2 - .25).toFixed(2)} && aP.x * cameraPosition.x > 0. && abs(aP.x) > ${(TOWN.AW / 2 - .8).toFixed(2)} || abs(cameraPosition.z) > ${(TOWN.AH / 2 - .25).toFixed(2)} && aP.z * cameraPosition.z > 0. && abs(aP.z) > ${(TOWN.AH / 2 - .8).toFixed(2)})) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: `varying vec3 vW; varying vec4 vP, vL; varying float vK; varying vec2 vZ; void main(){ vec3 d = normalize(vW - cameraPosition), q = vP.xyz - cameraPosition; float tc = dot(q, d), r = length(q - d * tc) / vP.w; if (r >= 1.) discard; float a = pow(1. - r, 2.6), h = vP.w * sqrt(1. - r * r), T = 1e4;
      if (d.y < -1e-4) T = (vL.w - cameraPosition.y) / d.y; float n = dot(vL.xy, d.xz); if (n > 1e-4) T = min(T, (vL.z - dot(vL.xy, cameraPosition.xz)) / n); a *= smoothstep(.08, .62, (T - tc + h) / (2. * h)); if (a * vK < .003) discard; a *= vK; gl_FragColor = vec4(vec3(.62, .24, .07) * a, .62 * a); /* how far off it counts: just before the flame, or just before the ground or the wall where that comes first. So a body that stands before the fire covers it, and the ground never cuts it along a line */ float z = max(.1, min(tc - min(.5, vP.w * .5), T - .15)) * dot(d, vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])); gl_FragDepth = clamp((vZ.x * z + vZ.y) / -z * .5 + .5, 0., 1.);
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.onBeforeRender = (a, b, cam) => near4(list, cam); return o;
}
/* how high the north wall counts for the shadow it throws, in metres: the edge lies 1.6 times that far into the square */
const TOP = 3.4;
export async function town(S0, R, loader) {
  const S = new THREE.Group();
  const [hdr, ...gl] = await Promise.all([new RGBELoader().loadAsync('assets/sky/industrial_sunset_02_puresky_2k.hdr'), ...NAMES.map(n => loader.loadAsync(`assets/town/${n}.glb`))]); const P = Object.fromEntries(NAMES.map((n, i) => [n, gl[i].scene])), F = {};
  const pm = new THREE.PMREMGenerator(R); S0.environment = pm.fromEquirectangular(hdr).texture; pm.dispose(); hdr.mapping = THREE.EquirectangularReflectionMapping; S0.background = hdr; S0.backgroundIntensity = .13; S0.backgroundRotation.y = 2.555; S0.environmentRotation.y = -2.555; S0.environmentIntensity = .34; S0.fog = new THREE.FogExp2(0x6b4d42, .0095); S0.add(S, ...lights); rig.sun = S0.children.find(o => o.isDirectionalLight); rig.hemi = S0.children.find(o => o.isHemisphereLight); rig.pic = hdr; rig.S = rig.sun && rig.hemi ? S0 : null;
  Object.values(P).forEach(r => r.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.transparent) { m.transparent = false; m.depthWrite = true; m.alphaTest = .5; } for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 8; }));
  P.fort.updateMatrixWorld(true); P.fort.children.forEach(o => { F[o.name] = o; o.position.set(0, 0, 0); }); const fire = [], still = [], H = Math.PI / 2, X = AW / 2, Z = AH / 2;
  /* every piece knows which side of the square it stands on, so a side is left out as whole pieces, never sliced: 1 west or east, 2 north or south, 3 and 4 the walls behind those, 5 corner tower, 0 always there */
  let tag = [2, 0, -Z]; const fort = (n, ...a) => still.push(...parts(F[n], at(...a), n === 'tower_round' && tag[0] ? [5, a[0], a[1]] : tag)), put = (n, ...a) => still.push(...parts(P[n], at(...a), tag)), on = s => { tag = s === 's' ? [2, 0, Z] : [1, s === 'w' ? -X : X, 0]; };
  /* the tavern stands on its own patch of dirt: keep the house, drop the patch */
  P.tavern.traverse(o => { if (!o.isMesh) return; const g = o.geometry, p = g.attributes.position, I = g.index.array, keep = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (Math.max(p.getY(a), p.getY(b), p.getY(c)) > .2) keep.push(a, b, c); } o.geometry = g.clone(); o.geometry.setIndex(keep); });
  const N = 'assets/tex/PavingStones142_1K-JPG_', rep = 110 / 2.6, gm = weather(new THREE.MeshStandardMaterial({ map: tex(N + 'Color.jpg', true, rep), normalMap: tex(N + 'NormalGL.jpg', false, rep), roughnessMap: tex(N + 'Roughness.jpg', false, rep), color: 0x8f857e, normalScale: new THREE.Vector2(1.2, 1.2) }), 'road', { wet: 0, dirt: .8 });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(110, 110).rotateX(-H), gm); gr.receiveShadow = true; gr.renderOrder = .5; /* after the town and the crowd, so the ground they hide is never worked out */ S.add(gr);
  /* north: castle wall, gate and the keep beyond it. Wall pieces are 14.82 or 7.41 long and run from their corner */
  const k = 18.35 / 14.82; fort('wall_thin_gate_01', -3.7, -Z, H); fort('wall_thin_straight_02', 3.69, -Z, H, 0, [1, 1, k]); fort('wall_thin_straight_02', -22.04, -Z, H, 0, [1, 1, k]); fort('tower_round', X + 4.2, -Z - 4.6, .4, 0, .72); fort('tower_round', -X - 4.2, -Z - 4.6, 2.1, 0, .72);
  tag = [0, 0, 0]; fort('tower_round', -13, -48, 1, 0, 1.7); fort('tower_round', 15, -56, 0, 0, 1.5); fort('wall_thin_straight_02', -7.4, -36, H); fort('wall_thin_straight_02', 7.4, -36, H); fort('wall_thin_straight_02', -22.2, -36, H);
  tag = [4, 0, -Z]; fort('wall_thin_straight_01', 3.9, -Z - 2.9, H, 0, [1, .6, 1.25]); fort('wall_thin_straight_01', -22.4, -Z - 2.9, H, 0, [1, .6, 1.25]); tag = [2, 0, -Z];
  /* it is dark inside the north wall: without this the day shows through its windows from the other side */ { const dark = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x07070a, roughness: 1, envMapIntensity: 0 })); dark.material.name = 'dark'; for (const s of [-1, 1]) still.push(...parts(dark, at(s * 12.87, -Z - 2.68, 0, 3.3, [18.3, 6.4, .1]), tag)); }
  const grate = parts(P.large_iron_gate, at(0, -Z - 1.2, 0, 0, [1.42, 1.62, 1]), tag); /* the gate to the forest: kept apart so it can rise */
  /* houses: [model, side, place along it]. gaps between them are closed with castle wall */
  const side = { w: [H, u => [-X, u]], e: [-H, u => [X, u]], s: [Math.PI, u => [u, Z]] };
  const house = (n, s, u) => { on(s); const [ry, f] = side[s], [x, z] = f(u), back = n === 'tavern' ? 5.5 : 4.45; put(n, x - Math.sin(ry) * back, z - Math.cos(ry) * back, ry, n === 'tavern' ? -.03 : 0); };
  const gap = (s, a, b) => { on(s); const l = (b - a) / 7.41; if (s === 's') fort('wall_thin_straight_04', b, Z + .1, -H, 0, [1, .82, l]); else if (s === 'w') fort('wall_thin_straight_04', -X - .1, b, Math.PI, 0, [1, .82, l]); else fort('wall_thin_straight_04', X + .1, a, 0, 0, [1, .82, l]); };
  house('tavern', 'w', -6.6); house('timber_house', 'w', 6.4); gap('w', -Z - .4, -10.2); gap('w', -3, 2.8); gap('w', 10, Z + .4);
  house('timber_house', 'e', -6.8); house('tavern', 'e', 6.4); gap('e', -Z - .4, -10.4); gap('e', -3.2, 2.7); gap('e', 10.1, Z + .4);
  house('timber_house', 's', -13.6); house('tavern', 's', 0); house('timber_house', 's', 13.6); gap('s', -X - .4, -17.2); gap('s', -10, -3.7); gap('s', 3.6, 10); gap('s', 17.2, X + .4);
  /* towers fill the south corners, and a lower wall behind the houses closes every slit */
  for (const e of [-1, 1]) { tag = [3, e * X, 0]; fort('tower_round', e * (X + 3), Z + 3, e, 0, .55); const o = X + 2.3; for (const u of [-Z - .2, 0]) if (e < 0) fort('wall_thin_straight_01', -o, u + 15.2, Math.PI, 0, [1, .6, 1.03]); else fort('wall_thin_straight_01', o, u, 0, 0, [1, .6, 1.03]); }
  tag = [4, 0, Z]; for (let u = -1; u < 2; u++) fort('wall_thin_straight_01', u * 14.8 + 7.4, Z + 2.3, -H, 0, [1, .6, 1]);
  /* each side runs on past the corners, so there is always a wall there when the side next to it is left out */
  on('e'); fort('wall_thin_straight_04', X + .1, Z + .3, 0, 0, [1, .82, 1]); fort('wall_thin_straight_04', X + .1, -Z - 7.7, 0, 0, [1, .82, 1]); on('w'); fort('wall_thin_straight_04', -X - .1, Z + 7.7, Math.PI, 0, [1, .82, 1]); fort('wall_thin_straight_04', -X - .1, -Z - .3, Math.PI, 0, [1, .82, 1]);
  on('s'); fort('wall_thin_straight_04', X + 7.7, Z + .1, -H, 0, [1, .82, 1]); fort('wall_thin_straight_04', -X - .3, Z + .1, -H, 0, [1, .82, 1]); tag = [2, 0, -Z]; fort('wall_thin_straight_04', X, -Z, H); fort('wall_thin_straight_04', -X - 7.4, -Z, H);
  on('w'); put('large_castle_door', -X + .02, -.1, H, 0, 1.15); on('e'); put('large_castle_door', X - .02, -.2, -H, 0, 1.15); on('s'); put('large_castle_door', 6.8, Z - .02, Math.PI, 0, 1.15);
  /* wall torches: [x, z, turn]. the model's back plate faces its own -x */
  for (const [x, z, ry] of [[-3.4, -Z, -H], [3.4, -Z, -H], [-12, -Z, -H], [12, -Z, -H], [-X, -2.2, 0], [-X, 2, 0], [X, -2.4, Math.PI], [X, 2, Math.PI], [-6.8, Z, H], [4.6, Z, H], [9, Z, H], [-X, 12.4, 0], [X, 12.4, Math.PI], [-19.4, Z, H], [19.4, Z, H]]) { const dx = Math.cos(ry), dz = -Math.sin(ry); tag = Math.abs(x) === X ? [1, x, 0] : [2, 0, z]; put('wall_torch', x + dx * .16, z + dz * .16, ry, 2.35); fire.push([x + dx * .3, 3.02, z + dz * .3, .85]); }
  /* when the camera backs through one side of the square, that whole side is left out and the lower wall behind it closes the view */
  const cutIn = `#include <project_vertex>
    { vec2 c = cameraPosition.xz, a = abs(c); float k = aT.x; bool px = a.x > ${(X - .25).toFixed(2)}, pz = a.y > ${(Z - .25).toFixed(2)};
      bool sx = c.x * aT.y > 0., sz = c.y * aT.z > 0.;
      if (k > .5 && k < 1.5 && px && sx || k > 1.5 && k < 2.5 && pz && sz || k > 2.5 && k < 3.5 && sx && a.x > ${(X + 1.9).toFixed(2)} || k > 3.5 && k < 4.5 && sz && a.y > ${(Z + 1.9).toFixed(2)} || k > 4.5 && (px || pz) && distance(c, aT.yz) < 8.) gl_Position = vec4(2., 2., 2., 1.); }`;
  /* the evening sun comes over the north wall, and the notches of three walls and two towers behind each other fell across the square as a flight of stairs with razor edges. Those pieces cast nothing now. One plain stand-in inside the wall does it for them: its top is a little broken and thins out over half a metre, in a pattern of three by three points that the soft edge of the shadows blurs away, and it is low enough that the edge lies by the wall and never across the fight */
  const quietly = () => { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT;').replace('#include <project_vertex>', '#include <project_vertex>\n if (aT.x < .5 || aT.x > 1.5 && aT.z < 0.) gl_Position = vec4(2., 2., 2., 1.);'); }; m.customProgramCacheKey = () => 'towncast'; return m; };
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(96, 5).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })), m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTop;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vTop = position.xy;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTop;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float x = vTop.x, top = ${TOP} + .17 * sin(x * .83) + .13 * sin(x * 2.1 + 1.3) + .08 * sin(x * 5.3 + .4) + .05 * sin(x * 11.7), k = smoothstep(-.34, .34, vTop.y - top); vec2 c = mod(floor(gl_FragCoord.xy), 3.); float s = mod(c.x * 4. + c.y * 7., 9.); if (k > (s + .5) / 9.) discard; }`); }; m.customProgramCacheKey = () => 'wallcast'; o.customDepthMaterial = m; o.castShadow = true; o.position.z = -Z - .5; o.name = 'wallcast'; S.add(o); }
  const gate = merge(grate); for (const o of [...merge(still), ...gate]) { S.add(o); o.customDepthMaterial = quietly(); const m = o.material = o.material.clone(); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT;').replace('#include <project_vertex>', cutIn); }; m.customProgramCacheKey = () => 'town'; }
  /* things in the square: each one can turn see-through on its own when it blocks the view */
  for (const p of PROPS) { const l = []; for (const [n, ...a] of p.models) l.push(...parts(P[n], at(...a))); const ms = merge(l); ms.forEach(o => S.add(o)); solids.push({ meshes: ms, ...p.box }); (p.fire || []).forEach(f => fire.push(f)); }
  const tb = thinBuf(fire.length), thin = thinner(fire, tb); S.add(flameMesh(fire, tb), haloMesh(fire, tb));
  const glow = [[0, 1.7, -7.5, 17, 13], [-16.5, 1.5, -8, 15, 11], [16.5, 1.5, 8, 15, 11], [0, 3.1, -Z + 1.6, 20, 11], [-X + 1.5, 3, 0, 20, 12], [X - 1.5, 3, 0, 20, 12]]; let up = 0;
  return { group: S, P, F, area: TOWN, /* set by main.js while the raids and the Night Watch are on */ night: false, get sky() { return this.night ? SKY.townNight : HERO.S.flags.crypt || HERO.S.camps['The Throne'] ? SKY.townDay : SKY.town; }, lift(v) { if (v === up) return; up = v; for (const o of gate) { o.position.y = v * 3.6; o.updateMatrix(); o.matrixWorldNeedsUpdate = true; } },
    enter() { setLights(glow); this.night = false; skyNow(this.sky); airTo(''); },
    update(t, p, c, foes) { flicker(t); skyTick(t, this.sky); if (foes) thin(t, c, foes); if (p) flames.hero.value.set(p.x, .8, p.z); } };
}
