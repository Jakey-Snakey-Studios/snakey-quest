/* What magic looks like. Three elements, each with its own shape as well as its own colour, so they can be told apart in grey:
   fire curls, rises and smokes; frost is straight, sharp and falls; storm branches, jumps and never drifts.
   Real simulated fire and smoke (jss-fx, Unity Labs), a real ice model, streaks and lightning drawn as ribbons that face the lens, burnt and frozen ground, and two travelling lights.
   Nothing in here hurts anybody: magic.js decides that and asks for the picture */
import * as THREE from 'three';
import { createFx } from '../../lib/jss-fx.js';
import { field, rayWorld } from './arena.js';
import { LOOK as FILMED } from './see.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), a0 = V(), a1 = V(), a2 = V(), a3 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/* core, body and smoke colour of each. Gold means an execution is ready and green is the Cobra's: no spell uses either.
   core and body are light, not paint: the film curve bleaches a bright colour, so each keeps one part of red, green and blue near nothing */
export const LOOK = {
  fire: { core: [1.7, .5, .08], body: [1.3, .16, .01], haze: [.1, .075, .065], light: 0xff8a3c, hex: 0xff7a2c, cell: 0 },
  frost: { core: [.16, .62, 1.6], body: [.02, .28, 1.1], haze: [.14, .3, .48], light: 0x3f8fd8, hex: 0x8fd0ff, cell: 1 },
  storm: { core: [.45, .3, 2.2], body: [.16, .05, 1.5], haze: [.12, .1, .24], light: 0x9a6cff, hex: 0xb48cff, cell: 2 },
};
/* how long the front of a blast takes to its edge: fire rolls, frost runs along the ground, lightning is simply there */
const FRONT = { fire: .38, frost: .32, storm: .2 };
/* Fewer Flashes: how much of each bright picture is left */
const DIM = { shock: .5, boom_a: .6, fire: .55, ember: .5, flame: .8 }, FAN = 24, GOLDEN = 2.39996, WHITE = [1, 1, 1], EMBER = [.9, .1, .008], RING_F = [.06, .4, 1.1], RING_S = [.14, .06, 1.4], BALL = [.12, .04, 1.2];
const ground = (x, z) => field ? field.h(x, z) : 0;

/* ---------- ribbons: every streak, trail and lightning bolt in one drawing call. Each is a line of points with a width, turned toward the lens ---------- */
class Lines {
  constructor(S, most = 5200) {
    const g = this.g = new THREE.BufferGeometry(); this.most = most; this.p = new Float32Array(most * 3); this.c = new Float32Array(most * 4); this.u = new Float32Array(most); const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    this.A = [at('position', this.p, 3), at('aC', this.c, 4), at('aV', this.u, 1)]; const ix = new Uint16Array(most * 3); this.ix = new THREE.BufferAttribute(ix, 1); this.ix.setUsage(THREE.DynamicDrawUsage); g.setIndex(this.ix); this.n = this.k = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aC; attribute float aV; varying vec4 vC; varying float vV; void main(){ vC = aC; vV = aV; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec4 vC; varying float vV;
      void main(){ float d = abs(vV), core = smoothstep(.24, .04, d), glow = pow(max(0., 1. - d), 2.4); /* white only in a thin thread down the middle, the colour all round it */ vec3 c = (vC.rgb * glow * .7 + mix(vC.rgb, vec3(1.), .8) * core * .95) * vC.a; gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; S.add(this.mesh);
  }
  begin(cam) { this.n = this.k = 0; this.eye = cam.position; }
  /* pts: a list of points. wide(i 0 to 1) and lit(i) give the width in metres and the strength along it */
  draw(pts, c, wide, lit) {
    const N = pts.length; if (N < 2 || this.n + N * 2 > this.most) return; for (let i = 0; i < N; i++) { const q = pts[i], u = i / (N - 1); a0.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]); a1.subVectors(this.eye, q); a0.cross(a1); const l = a0.length() || 1; a0.multiplyScalar(wide(u) / l); const s = lit(u); for (const k of [-1, 1]) { const j = this.n + (k > 0 ? 1 : 0), b = j * 3, d = j * 4; this.p[b] = q.x + a0.x * k; this.p[b + 1] = q.y + a0.y * k; this.p[b + 2] = q.z + a0.z * k; this.c[d] = c[0]; this.c[d + 1] = c[1]; this.c[d + 2] = c[2]; this.c[d + 3] = s; this.u[j] = k; }
      if (i) { const v = this.n, x = this.ix.array; x[this.k++] = v - 2; x[this.k++] = v - 1; x[this.k++] = v; x[this.k++] = v; x[this.k++] = v - 1; x[this.k++] = v + 1; } this.n += 2; }
  }
  end() { this.mesh.visible = this.k > 0; this.g.setDrawRange(0, this.k); if (!this.k) return; for (const b of this.A) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * b.itemSize); b.needsUpdate = true; } this.ix.clearUpdateRanges(); this.ix.addUpdateRange(0, this.k); this.ix.needsUpdate = true; }
}

/* ---------- what is left on the ground: burnt, frozen or struck. The edge glows for the first part of its life, then only the mark is there, and it wears away from the outside ---------- */
const NM = 28;
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  /* red: how much of the mark is there. green: how much of it glows. Three pictures: soot, frost and struck ground */
  const load = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const ready = Promise.all([load('assets/fxs/scorch.webp'), load('assets/tex/snow_02_diff_1k.jpg')]).then(([soot, snow]) => {
    const px = (img, x, w) => { const q = document.createElement('canvas'); q.width = q.height = w; const h = q.getContext('2d', { willReadFrequently: true }); if (img) h.drawImage(img, 0, 0, w, w); return h.getImageData(0, 0, w, w).data; }, A = px(soot, 0, 512), B = px(snow, 0, 512), out = g.createImageData(1024, 1024), D = out.data;
    /* cracks: branching lines from the middle, kept as a distance so their edges stay soft */ const br = document.createElement('canvas'); br.width = br.height = 512; const b = br.getContext('2d', { willReadFrequently: true }); b.strokeStyle = '#fff'; b.lineCap = 'round'; const grow = (x, y, a, w, l, n) => { for (let i = 0; i < n && w > .5; i++) { a += rnd(-.55, .55); const s = l * rnd(.6, 1.3), X = x + Math.cos(a) * s, Y = y + Math.sin(a) * s; b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.lineTo(X, Y); b.stroke(); x = X; y = Y; w *= .86; if (Math.random() < .42) grow(x, y, a + rnd(.4, 1) * (Math.random() < .5 ? 1 : -1), w * .7, l * .8, n - i - 1); } }; for (let i = 0; i < 9; i++) grow(256, 256, i / 9 * 6.283 + rnd(.4), 3.5, 24, 13); const L = b.getImageData(0, 0, 512, 512).data;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4, r = Math.hypot(x - 256, y - 256) / 256, put = (cx, cy, m, e) => { const j = ((y + cy * 512) * 1024 + x + cx * 512) * 4; D[j] = Math.max(0, Math.min(255, m * 255)); D[j + 1] = Math.max(0, Math.min(255, e * 255)); D[j + 3] = 255; }, soft = Math.max(0, 1 - r * 1.02), s = (A[i + 3] < 255 ? A[i + 3] : A[i]) / 255, w = B[i] / 255, l = L[i] / 255;
      put(0, 0, Math.min(1, s * 1.25) * Math.min(1, soft * 3), s * (r > .25 && r < .8 ? .9 : .4) * soft); const an = Math.atan2(y - 256, x - 256), star = .62 + .2 * Math.sin(an * 7 + 1) * Math.sin(an * 3) + .16 * Math.sin(an * 17), f = Math.max(0, Math.min(1, (star - r) * 5)); put(1, 0, f * (.45 + w * .75), f * (1 - f) * 2.4 + l * f * .5); put(0, 1, Math.min(1, l * .95 + s * .5 * soft), l * Math.min(1, soft * 2));
    } g.putImageData(out, 0, 0); t.needsUpdate = true;
  }); return [t, ready];
}
class Marks {
  constructor(S) {
    const [map, ready] = atlas(); this.ready = ready; this.n = 0; this.L = Array.from({ length: NM }, () => ({ t: 9, life: 0 })); const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NM * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.m = at('iM', 16); this.d = at('iD', 4); g.instanceCount = NM;
    this.u = { map: { value: map }, uC: { value: Object.values(LOOK).map(l => V(...l.body)) }, uAmb: { value: .3 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: `attribute mat4 iM; attribute vec4 iD; varying vec2 vU; varying vec2 vL; varying vec4 vD; void main(){ float c = iD.x; vL = uv * 2. - 1.; vU = (uv * .98 + .01) * .5 + vec2(mod(c, 2.), 1. - floor(c / 2.)) * .5; vD = iD; gl_Position = projectionMatrix * viewMatrix * iM * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uC[3]; uniform float uAmb; varying vec2 vU; varying vec2 vL; varying vec4 vD;
      void main(){ vec4 t = texture2D(map, vU); int k = int(vD.x + .5); float rim = 1. - smoothstep(.38, .98, length(vL)); float m = smoothstep(vD.z, vD.z + .72, t.r) * vD.w * rim; vec3 dark = k == 1 ? vec3(.26, .5, .72) * uAmb : k == 2 ? vec3(.012, .01, .02) : vec3(.014, .01, .008), hot = (k == 0 ? uC[0] : k == 1 ? uC[1] : uC[2]) * t.g * t.g * rim * vD.y * (k == 2 ? 2.6 : k == 1 ? 1. : 1.5); if (m + vD.y < .004) discard; float o = k == 1 ? .4 : k == 2 ? .42 : .62; gl_FragColor = vec4(dark * m * o + hot, m * o);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; S.add(this.mesh); for (let i = 0; i < NM; i++) HIDE.toArray(this.m.array, i * 16);
  }
  /* warm: seconds it goes on glowing evenly, for ground that is still alight. 0 = the ordinary quick fade */
  add(el, x, z, size, life = 5, glow = 1, warm = 0) {
    const i = this.n++ % NM, q = this.L[i], h = ground(x, z), e = size * .3, nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e); a0.set(nx, 2 * e, nz).normalize(); Q.setFromUnitVectors(a1.set(0, 1, 0), a0); const y = h + .022 + (i % 14) * .0012; Object.assign(q, { t: 0, life, glow, warm, el, size, r: rnd(6.283), x, y, z, q: Q.clone() }); return q;
  }
  step(dt) { let any = false; this.L.forEach((q, i) => { if (q.t >= q.life) { if (q.on) { q.on = false; HIDE.toArray(this.m.array, i * 16); this.m.needsUpdate = true; } return; } any = true; q.on = true; q.t += dt; const u = q.t / q.life, g = Math.min(1, q.t / (q.el === 'frost' ? .32 : .09)), s = q.size * (.35 + .65 * (1 - (1 - g) * (1 - g))), f = Math.max(0, 1 - q.t / (q.warm || (q.el === 'storm' ? .16 : Math.min(1.3, q.life * .35)))), lit = q.warm ? (1 - (1 - f) ** 3) * (.86 + .14 * Math.sin(q.t * 11 + q.r)) : f * f; Q.copy(q.q).multiply(a3Q.setFromAxisAngle(a1.set(0, 1, 0), q.r)); M.compose(a0.set(q.x, q.y, q.z), Q, S1.set(s, 1, s)).toArray(this.m.array, i * 16); this.d.setXYZW(i, LOOK[q.el].cell, q.glow * lit, u < .5 ? .02 : .02 + (u - .5) * 1.7, Math.min(1, (1 - u) * 5)); this.m.needsUpdate = this.d.needsUpdate = true; }); this.mesh.visible = any; }
  clear() { for (const q of this.L) q.t = q.life = 0; }
}
const a3Q = new THREE.Quaternion();

/* ---------- ice: one real crystal model, used for the shards he throws, the spikes that break out of the ground and the pieces a frozen body comes apart into ---------- */
const NI = 220;
class Ice {
  constructor(S, geo) { this.n = 0; const m = new THREE.MeshStandardMaterial({ color: 0x7cbcec, roughness: .16, metalness: .05, transparent: true, opacity: .88, emissive: 0x0e4c8c, emissiveIntensity: .6 }); this.mesh = new THREE.InstancedMesh(geo, m, NI); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.L = Array.from({ length: NI }, () => ({ t: 1, life: 0, p: V(), v: V(), w: V(), r: V(), s: V() })); for (let i = 0; i < NI; i++) this.mesh.setMatrixAt(i, HIDE); S.add(this.mesh); }
  /* a spike: comes up in a tenth of a second, stands, and sinks back */
  spike(x, z, h, lean, turn, life = 1.8, delay = 0) { const q = this.L[this.n++ % NI]; Object.assign(q, { t: -delay, life, kind: 0 }); q.p.set(x, ground(x, z), z); q.r.set(lean, turn, 0); q.s.set(h * .42, h, h * .42); return q; }
  /* a piece that flies, bounces once and melts */
  chunk(p, v, s, life = 1.3) { const q = this.L[this.n++ % NI]; Object.assign(q, { t: 0, life, kind: 1 }); q.p.copy(p); q.v.copy(v); q.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); q.r.set(rnd(6), rnd(6), rnd(6)); q.s.set(s * rnd(.35, .6), s, s * rnd(.35, .6)); return q; }
  /* one that is led by somebody else until its life ends (a shard in flight) */
  held() { const q = this.L[this.n++ % NI]; Object.assign(q, { t: 0, life: 9, kind: 2 }); return q; }
  step(dt) {
    let on = false; this.L.forEach((q, i) => {
      if (q.t >= q.life) { if (q.on) { q.on = false; this.mesh.setMatrixAt(i, HIDE); on = true; } return; } on = q.on = true; q.t += dt; if (q.t < 0) { this.mesh.setMatrixAt(i, HIDE); return; } let k = 1;
      if (q.kind === 0) { const u = q.t / .11, d = (q.t - (q.life - .5)) / .5; k = u < 1 ? 1.15 * u : u < 1.6 ? 1.15 - .15 * (u - 1) / .6 : 1; if (d > 0) k *= Math.max(.001, 1 - d * d); a0.copy(q.p); a0.y -= q.s.y * .12; Q.setFromEuler(E.set(q.r.x, q.r.y, 0, 'YXZ')); M.compose(a0, Q, S1.set(q.s.x * Math.min(1, k * 1.2), Math.max(.001, q.s.y * k), q.s.z * Math.min(1, k * 1.2))); }
      else if (q.kind === 1) { q.v.y -= 13 * dt; q.p.addScaledVector(q.v, dt); const h = ground(q.p.x, q.p.z) + q.s.x * .3; if (q.p.y < h) { q.p.y = h; q.v.y *= -.32; q.v.x *= .55; q.v.z *= .55; q.w.multiplyScalar(.4); if (Math.abs(q.v.y) < .5) { q.v.set(0, 0, 0); q.w.set(0, 0, 0); } } q.r.addScaledVector(q.w, dt); k = Math.min(1, (q.life - q.t) * 2.5); Q.setFromEuler(E.set(q.r.x, q.r.y, q.r.z)); M.compose(q.p, Q, S1.copy(q.s).multiplyScalar(Math.max(.001, k))); }
      else { Q.setFromEuler(E.set(q.r.x, q.r.y, q.r.z, 'YXZ')); M.compose(q.p, Q, q.s); }
      this.mesh.setMatrixAt(i, M);
    }); this.mesh.visible = on; if (on) this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const q of this.L) q.t = q.life = 0; }
}

/* ---------- the surface of a foe that is burning or frozen. A second set of materials, made once for each skin and shared by every body that wears it ---------- */
const COATS = new Map(), time = { value: 0 };
/* how far up the ice has come, as a height in the world. A coat is shared by every body with that skin, so the one number that differs from body to body rides in the last, unused place of its own bone picture. 0 = all of it is ice */
export function iceLine(e, y) { for (const m of e.meshes) { const k = m.skeleton, a = k?.boneMatrices; if (a && a.length > k.bones.length * 16) a[a.length - 1] = y && y + 100; } }
export function coat(m, kind) {
  const k = m.uuid + kind; let g = COATS.get(k); if (g) return g; g = m.clone(); const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '', ice = kind === 'frost'; if (ice) { g.roughness = .22; g.metalness = 0; }
  g.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); s.uniforms.uCoat = time; s.vertexShader = `varying vec3 vRest;${ice ? ' varying float vIce;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;'); if (ice) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 vIce = 9.;
#ifdef USE_SKINNING
 { float iL = texelFetch(boneTexture, textureSize(boneTexture, 0) - 1, 0).w; if (iL > 50.) vIce = iL - 100. - (modelMatrix * vec4(transformed, 1.)).y; }
#endif`);
    s.fragmentShader = `varying vec3 vRest;${ice ? ' varying float vIce;' : ''} uniform float uCoat; float cH(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5); } float cN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + s.fragmentShader;
    const size = ice ? 9 : 5; /* the pattern sits on the body as it was modelled, so it does not swim when he moves. Ice: deep blue inside, paler in patches, bright only at the rim and along the line where it is still climbing */
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 cP = vRest * uCoatS; float cA = cN(cP) * .6 + cN(cP * 2.7) * .4;
 ` + (ice ? 'float cX = vIce + (cA - .5) * .34, cV = smoothstep(0., .09, cX); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(.45, .75, 1.), mix(vec3(.10, .27, .46), vec3(.38, .62, .78), smoothstep(.4, .7, cA)), .72), cV);' : 'diffuseColor.rgb *= mix(.16, .55, smoothstep(.4, .7, cA));'))
      .replace('#include <opaque_fragment>', (ice ? 'float cF = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6); outgoingLight += vec3(.10, .40, .85) * (cF * .75 + smoothstep(.6, .66, cA) * .12) * cV + vec3(.12, .7, 1.5) * exp(-cX * cX * 260.) * step(vIce, 5.);' : (FILMED ? 'float cG = .55 * smoothstep(.024, 0., abs(cA - .47)) * smoothstep(.4, .75,' : 'float cG = smoothstep(.055, 0., abs(cA - .47)) * smoothstep(.25, .7,') + ' cN(vRest * 2.2 + vec3(0., -uCoat * .5, 0.))) * (.8 + .2 * sin(uCoat * 7. + vRest.y * 5.)); outgoingLight += vec3(1.15, .3, .045) * cG;') + '\n#include <opaque_fragment>').replace('uniform float uCoat;', `uniform float uCoat; const float uCoatS = ${(size).toFixed(1)};`);
  }; g.customProgramCacheKey = () => key + 'coat' + kind; COATS.set(k, g); return g;
}

/* ---------- the shared engine's fire is made for daylight: the middle of its fireball is one flat white, and a card that only dims turns into a beige plate you can see through.
   Here the picture says how hot each spot is. A moving grain gives the flat middle a shape, the heat picks the colour (dark red, orange, yellow, and white only in the hottest spots), and with age the cold parts go first, so it burns away and does not fade.
   A card also hides a share of what is behind it (occ), so ten of them on top of each other are still orange. Same engine, other paint: lib/jss-fx.js stays as it is ---------- */
const GRAIN = `uniform sampler2D map; uniform float occ; varying vec2 vA, vB; varying float vM, vH; varying vec4 vC; varying vec4 vE;
float gH(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gH(i), gH(i + vec2(1, 0)), f.x), mix(gH(i + vec2(0, 1)), gH(i + vec2(1, 1)), f.x), f.y); }
vec3 heat(float h){ vec3 c = mix(vec3(.22, .01, 0.), vec3(1.1, .1, .002), smoothstep(.1, .45, h)); c = mix(c, vec3(1.7, .36, .02), smoothstep(.45, .8, h)); return mix(c, vec3(2.1, .95, .25), smoothstep(.85, 1.2, h)); }
void main(){ vec4 t = mix(texture2D(map, vA), texture2D(map, vB), vM); float l = max(t.r, max(t.g, t.b)), k = vE.x, a = min(1., vC.a / max(.1, 1. - k)) * smoothstep(0., 1., vH), A; vec3 c; vec2 q = vE.zw * 5. + vE.y * 1.7; `, GRAIN_END = `
  if (A < .004) discard; gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * A, A * occ); }`;
const PAINT = {
  fire: [.9, `float w = gN(q * .9 + vec2(4., -k * 2.)) * 1.6, n = smoothstep(.22, .78, gN(q * 1.3 + vec2(w, -k * 3.)) * .5 + gN(q * 3.1 + vec2(-w, -k * 5.)) * .32 + gN(q * 7. + vec2(w, -k * 8.)) * .18), h = sqrt(l) * (.24 + .95 * n) - .95 * k * k; A = smoothstep(.07, .3, h) * a; c = heat(h) * vC.rgb;`],
  /* tall and stringy, so side by side they are tongues of one fire, and ragged at the foot */
  flame: [.92, `float w = gN(q * vec2(.9, .7) + vec2(4., -k * 3.)) * 1.2, n = smoothstep(.24, .76, gN(q * vec2(1.7, .75) + vec2(w, -k * 4.)) * .52 + gN(q * vec2(4., 1.7) + vec2(w, -k * 7.)) * .33 + gN(q * vec2(8., 3.6) + vec2(0., -k * 9.)) * .15), f = smoothstep(.03, .28, t.r - t.b), x = abs(vE.z - .5) * 2., h = f * sqrt(t.g) * (.3 + n) - .9 * k * k - (1. - smoothstep(0., .3, vE.w)) * (.22 + x * 1.5), F = smoothstep(.07, .3, h) * min(1., t.a * 1.6), s = t.a * (1. - f) * .3 * (1. - k); /* its own smoke stays dark: it was the pale part */ A = max(F, s); c = mix(vec3(.02, .017, .015), heat(h) * vC.rgb, F / max(.001, F + s)); A *= a;`],
  ember: [.35, `float h = min(1., l * 1.6); A = smoothstep(.75 * k, .75 * k + .45, h) * a; c = vC.rgb * (.25 + 1.35 * h);`],
  shock: [1, `A = t.a * a * (1. - k); c = vC.rgb * (.3 + 1.6 * l);`],
};
function repaint(sh, kind) {
  const [occ, how] = PAINT[kind], b = new THREE.InstancedBufferAttribute(new Float32Array(sh.cap * 2), 2).setUsage(THREE.DynamicDrawUsage), m = sh.mat, was = sh.draw; sh.g.setAttribute('iE', b); m.uniforms.occ = { value: occ };
  m.vertexShader = 'attribute vec2 iE; varying vec4 vE;\n' + m.vertexShader.replace('vC = iCol;', 'vC = iCol; vE = vec4(iE, uv);'); m.fragmentShader = GRAIN + how + GRAIN_END; Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, needsUpdate: true });
  /* the engine writes the cards it draws in this same order. iE: how much of its life is gone, and a number of its own for the grain */
  sh.draw = function () { was.call(this); let n = 0; for (const p of this.P) if (p.a * (p.m ?? 1) >= .012) b.setXY(n++, p.hold ? 0 : Math.max(0, Math.min(1, p.t / p.life)), p.f0 || 0); if (n) { b.clearUpdateRanges(); b.addUpdateRange(0, n * 2); b.needsUpdate = true; } };
}
export class Spells {
  constructor(S, fx, cam, R, ice, lite) {
    Object.assign(this, { S, fx, cam, lite }); this.F = createFx({ S, base: 'assets/fxs/', lite, ground, renderer: R, use: ['fire', 'ember', 'smoke', 'wisp', 'burst', 'flame', 'shock', 'boom_a'], tint: [.6, .6, .64], caps: { boom_a: 14, smoke: 90, wisp: 130, burst: 50, fire: 140, ember: 110, flame: 150, shock: 20 }, budget: 8 });
    this.F.ready.then(() => { for (const n in PAINT) if (this.F.sheets[n].mat) repaint(this.F.sheets[n], n); if (this.F.sheets.boom_a.mat) this.F.sheets.boom_a.mat.uniforms.hot.value = .55; });
    this.lines = new Lines(S); this.marks = new Marks(S); this.ice = new Ice(S, ice); this.arcs = []; this.trails = []; this.bits = Array.from({ length: 230 }, () => ({ t: 1, life: 0, p: V(), v: V(), a: V(), b: V() })); this.bi = 0;
    /* one light follows his hand and what he throws, the other belongs to the last impact. Both are always in the scene, so the first spell costs no stall */
    this.lamp = new THREE.PointLight(0xa77bff, 0, 7, 1.6); this.glow = new THREE.PointLight(0xa77bff, 0, 12, 1.6); S.add(this.lamp, this.glow); this.lampW = 0; this.gt = 9; this.late = []; this.lims = new Float32Array(FAN); /* calm: Fewer Flashes, until the next bright one. gath: something is in his hand */ this.calm = this.gath = 0;
  }
  get ready() { return Promise.all([this.F.ready, this.marks.ready]); }
  get sheets() { return this.F.sheets; }
  /* fire, frost or storm art asked for by name: k = how big, n = how many */
  card(n, o) { if (this.fx.mild && DIM[n]) o.a0 = (o.a0 ?? 1) * DIM[n]; this.F.sheets[n]?.add(o); return o; }
  /* a light where something was hit: full on the first frame, half by the second, gone in a third of a second */
  light(el, x, y, z, w, far = 9, hold = .3) { if (this.fx.mild) { if (this.calm > 0) return; this.calm = .34; w = Math.min(w * .45, 9); } this.glow.color.set(LOOK[el].light); this.glow.distance = far; const c = this.cam.position; /* well clear of the body, or it burns out to white */ a0.set(c.x - x, 0, c.z - z).setLength(.95); this.glow.position.set(x + a0.x, y + .8, z + a0.z); this.gw = w; this.gt = 0; this.gl = hold; }
  carry(el, p, w) { this.lamp.color.set(LOOK[el].light); this.lamp.position.copy(p); this.lampW = Math.max(this.lampW, w); }
  /* thrown bits, drawn as streaks as long as they are fast */
  streak(p, v, c, wide, life, grav = 9) { const b = this.bits[this.bi++ % this.bits.length]; b.t = 0; b.life = life; b.p.copy(p); b.v.copy(v); b.c = c; b.w = wide; b.g = grav; }
  spray(p, dir, n, speed, c, spread = .9, wide = .018, life = .35, grav = 9) { for (let i = 0; i < n; i++) { a0.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(spread).add(dir).normalize().multiplyScalar(speed * rnd(.35, 1.1)); this.streak(p, a0, c, wide * rnd(.6, 1.4), life * rnd(.6, 1.2), grav); } }
  /* a lightning bolt between two places: drawn whole at once, redrawn every twentieth of a second, gone in a fifth. keep: small sparks may not push this one out. bits: how many bends */
  arc(a, b, el = 'storm', o = {}) { if (this.arcs.length >= 44) { const i = this.arcs.findIndex(q => !q.keep); this.arcs.splice(i < 0 ? 0 : i, 1); } this.arcs.push({ a: a.clone(), b: b.clone(), el, t: 0, n: -1, w: o.wide || .04, forks: o.forks ?? 2, life: o.life || .2, sway: o.sway ?? .11, bits: o.bits || 14, keep: !!o.keep, fl: 1 }); }
  jag(a, b, sway, n = 14) { const l = a.distanceTo(b), d = a1.subVectors(b, a).normalize(), s = Math.abs(d.y) > .9 ? a2.set(1, 0, 0) : a2.set(0, 1, 0), x = new THREE.Vector3().crossVectors(d, s).normalize(), y = new THREE.Vector3().crossVectors(d, x), P = []; let ox = 0, oy = 0; for (let i = 0; i <= n; i++) { const u = i / n, k = Math.min(1, Math.sin(u * Math.PI) * 1.6); ox = ox * .45 + rnd(-1, 1); oy = oy * .45 + rnd(-1, 1); P.push(new THREE.Vector3().lerpVectors(a, b, u).addScaledVector(x, ox * sway * l * .5 * k).addScaledVector(y, oy * sway * l * .5 * k)); } return P; }
  /* a ribbon behind something that flies */
  trail(el, wide = .2, life = .22) { const t = { el, wide, life, pts: [], on: true }; this.trails.push(t); return t; }
  /* his hand, as a spell leaves it */
  release(el, p, dir) {
    const L = LOOK[el]; this.carry(el, p, 12); this.spray(p, dir, 6, 5, L.body, .8, .012, .22, 2); if (el === 'fire') { this.card('fire', { x: p.x, y: p.y, z: p.z, vx: dir.x * 2, vy: .3, vz: dir.z * 2, life: .24, s0: .26, s1: .62, c: WHITE, a0: .95 }); } else if (el === 'frost') { for (let i = 0; i < 3; i++) this.card('wisp', { x: p.x, y: p.y, z: p.z, vx: dir.x * rnd(1, 3), vy: rnd(-.3, .3), vz: dir.z * rnd(1, 3), life: .45, s0: .2, s1: .7, c: L.haze, a0: .4, drag: 3 }); } else for (let i = 0; i < 3; i++) { a3.set(p.x + rnd(-.35, .35), p.y + rnd(-.35, .35), p.z + rnd(-.35, .35)); this.arc(p, a3, el, { wide: .014, forks: 0, life: .12, sway: .3 }); }
  }
  /* what gathers round his hand while a great spell is held. k 0 to 1 */
  gather(el, p, k, dt) {
    const L = LOOK[el]; this.gath = .1; this.carry(el, p, 3 + 8 * k + (k >= 1 ? rnd(2) : 0)); this.due = (this.due || 0) - dt; if (this.due > 0) return; this.due = .028; const a = rnd(6.283), u = rnd(-1, 1), r = .5 + .5 * k; a3.set(Math.cos(a) * r, u * r, Math.sin(a) * r); a2.copy(a3).multiplyScalar(-3.4); a3.add(p); this.streak(a3, a2, L.body, .012, .26, 0); const s = .16 + .4 * k;
    if (el === 'fire') { this.card('fire', { x: p.x, y: p.y, z: p.z, vy: .5, life: .26, s0: s, s1: s * 1.35, c: WHITE, a0: .9 }); } else if (el === 'frost') { this.card('wisp', { x: p.x, y: p.y, z: p.z, vy: -.3, life: .5, s0: s, s1: s * 2, c: L.haze, a0: .45 }); if (Math.random() < .35) this.card('shock', { x: p.x, y: p.y, z: p.z, life: .3, s0: s * .8, s1: s * 1.3, c: RING_F, a0: .8, f0: 0, f1: 20 }); } else { a2.set(p.x + rnd(-1, 1) * s * 1.6, p.y + rnd(-1, 1) * s * 1.6, p.z + rnd(-1, 1) * s * 1.6); this.arc(p, a2, el, { wide: .012 + .01 * k, forks: k > .6 ? 1 : 0, life: .1, sway: .3 }); this.card('ember', { x: p.x, y: p.y, z: p.z, life: .16, s0: s * .9, s1: s, c: BALL, a0: .7 }); }
  }
  /* the breath before the blast round him: the magic runs in along the ground to his feet while his hands are up. x, z: where he stands, p: his hand, k 0 to 1 */
  windup(el, x, z, p, k, dt) {
    this.gather(el, p, .35 + .65 * k, dt); this.pull = (this.pull || 0) + dt * 130; const L = LOOK[el], left = Math.max(.05, .16 * (1 - k)); while (this.pull >= 1) { this.pull--; const a = rnd(6.283), r = rnd(1.5, 3), c = Math.cos(a), s = Math.sin(a); a3.set(x + c * r, 0, z + s * r); a3.y = ground(a3.x, a3.z) + rnd(.05, .35); const v = -(r - .35) / left; a2.set(c * v, .3, s * v); this.streak(a3, a2, L.body, .013, left, 0); if (Math.random() < .3) { if (el === 'storm') { a2.set(x + c * .3, a3.y + .1, z + s * .3); this.arc(a3, a2, el, { wide: .014, forks: 0, life: .08, sway: .2 }); } else this.card(el === 'fire' ? 'ember' : 'wisp', { x: a3.x, y: a3.y, z: a3.z, vx: c * v * .8, vz: s * v * .8, life: left + .06, s0: .4, s1: .15, c: el === 'fire' ? EMBER : L.haze, a0: .7 }); } }
  }
  /* something flying past: called every step for a bolt or an orb. k = how big (1 = a bolt) */
  fly(el, p, dir, k, dt, b) {
    const L = LOOK[el]; this.carry(el, p, 6 + 8 * (k - 1)); b.shed = (b.shed || 0) - dt; if (b.shed > 0) return; b.shed = el === 'frost' ? .02 : .016; if (el === 'fire') {
      this.card('fire', { x: p.x, y: p.y, z: p.z, vx: dir.x * 9, vz: dir.z * 9, life: .17, s0: .42 * k, s1: .5 * k, c: WHITE, a0: .98 }); this.card('ember', { x: p.x, y: p.y, z: p.z, vx: dir.x * 2 + rnd(-.4, .4), vy: rnd(.2, .7), vz: dir.z * 2 + rnd(-.4, .4), life: .36, s0: .32 * k, s1: .16 * k, c: EMBER, a0: .8, drag: 3 }); if (k > 1.4 || Math.random() < .3) this.card('wisp', { x: p.x, y: p.y, z: p.z, vy: .4, life: .7, s0: .25 * k, s1: .62 * k, c: L.haze, a0: .4, fade: .2 });
    } else if (el === 'frost') { this.card('wisp', { x: p.x, y: p.y, z: p.z, vy: -.25, life: .4, s0: .16, s1: .6, c: [.1, .32, .62], a0: .42 }); } else { /* ball lightning */ this.card('ember', { x: p.x, y: p.y, z: p.z, vx: dir.x * 5, vz: dir.z * 5, life: .14, s0: .5 * k, s1: .56 * k, c: BALL, a0: .9 }); for (let i = 0; i < 2; i++) { a3.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).setLength(.46 * k); a2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).setLength(.46 * k); this.arc(a3.add(p), a2.add(p), el, { wide: .018, forks: 0, life: .08, sway: .35 }); } }
  }
  /* it lands. dir: the way it was going. size: 1 for a bolt, more for a great spell. floor: it marks the ground wherever it is, and a number says how many seconds that mark goes on glowing */
  hit(el, p, dir, size = 1, floor = false) {
    const L = LOOK[el], s = size, big = s > 1.8, back = dir.clone().multiplyScalar(-.35).setY(.35); this.light(el, p.x, p.y, p.z, (el === 'frost' ? 15 : 24) * Math.min(s, 1.8), 6 + 2.5 * s, el === 'fire' ? .4 : .25); this.spray(p, dir, Math.round(9 * s), 7 + 2 * s, L.body, .62, .016, .34); this.spray(p, back, Math.round(4 * s), 4, L.core, .8, .011, .25);
    if (el === 'fire' && big) { for (let i = 0; i < 3; i++) this.card('boom_a', { x: p.x + rnd(-.35, .35) * s * (i ? 1 : 0), y: p.y + .3 + rnd(.3) * s, z: p.z + rnd(-.35, .35) * s * (i ? 1 : 0), vy: .7, life: rnd(.75, 1), delay: i * .05, s0: (i ? .7 : 1.05) * s, s1: (i ? 1 : 1.4) * s, c: [1, .8, .66], a0: .95 }); /* and a skirt of flame runs out along the ground as far as it hurts */ for (let i = 0; i < 11; i++) { const a = (i + rnd(.6)) / 11 * 6.283, c = Math.cos(a), z = Math.sin(a), X = p.x + c * .5, Z = p.z + z * .5; this.card('flame', { x: X, y: ground(X, Z) - .04, z: Z, vx: c * 7, vz: z * 7, life: rnd(.45, .7), s0: rnd(.9, 1.3), s1: rnd(.6, .9), foot: 1, c: WHITE, a0: .98, drag: 3 }); } }
    if (el === 'fire') { const n = big ? 3 : 2 + s; for (let i = 0; i < n; i++) this.card('fire', { x: p.x + rnd(-.12, .12) * s, y: p.y + rnd(-.1, .15) * s, z: p.z + rnd(-.12, .12) * s, vx: dir.x * 1.4, vy: rnd(.6, 1.6), vz: dir.z * 1.4, vr: rnd(-2, 2), life: big ? rnd(.22, .34) : rnd(.26, .4), s0: .5 * s, s1: (big ? .8 : 1.1) * s, c: WHITE, a0: .95 }); for (let i = 0; i < 5 * s; i++) this.card('ember', { x: p.x, y: p.y, z: p.z, vx: rnd(-1, 1) * 2.4 * s, vy: rnd(.6, 3), vz: rnd(-1, 1) * 2.4 * s, life: rnd(.3, .6), s0: rnd(.1, .2), s1: .03, c: EMBER, a0: .9, grav: 3, drag: 1.5 }); for (let i = 0; i < 2 * s; i++) this.card('smoke', { x: p.x + rnd(-.2, .2) * s, y: p.y + .1, z: p.z + rnd(-.2, .2) * s, vx: rnd(-.5, .5), vy: rnd(.7, 1.3), vz: rnd(-.5, .5), life: rnd(.7, 1.1), delay: .05, s0: .4 * s, s1: 1.1 * s, c: L.haze, a0: .45, fade: .15, drag: 1.2 }); }
    else if (el === 'frost') { this.card('shock', { x: p.x, y: p.y, z: p.z, life: .34, s0: .9 * s, s1: 1.35 * s, c: RING_F, a0: 1, f0: 4, f1: 40 }); for (let i = 0; i < 3 * s; i++) this.card('wisp', { x: p.x, y: p.y, z: p.z, vx: rnd(-.8, .8), vy: rnd(-.6, .1), vz: rnd(-.8, .8), life: rnd(.6, 1), s0: .3 * s, s1: .95 * s, c: L.haze, a0: .4, drag: 2 }); for (let i = 0; i < 4 + 3 * s; i++) { a3.set(rnd(-1, 1), rnd(0, 1.2), rnd(-1, 1)).multiplyScalar(2.2).addScaledVector(dir, 1.6); this.ice.chunk(p, a3, rnd(.07, .15) * (.7 + .3 * s), .9); } }
    else { this.card('shock', { x: p.x, y: p.y, z: p.z, life: .16, s0: .5 * s, s1: .9 * s, c: RING_S, a0: 1, f0: 6, f1: 22 }); this.card('ember', { x: p.x, y: p.y, z: p.z, life: .14, s0: .55 * s, s1: .8 * s, c: BALL, a0: .8 }); for (let i = 0; i < 4 + s; i++) { a3.set(rnd(-1, 1), rnd(-.8, 1), rnd(-1, 1)).setLength(rnd(.4, .85) * s).add(p); this.arc(p, a3, el, { wide: .018, forks: 1, life: rnd(.12, .24), sway: .25 }); } this.card('wisp', { x: p.x, y: p.y, z: p.z, vy: .5, life: .5, s0: .25, s1: .7 * s, c: L.haze, a0: .35 }); }
    if (floor || p.y - ground(p.x, p.z) < .8) this.marks.add(el, p.x, p.z, (el === 'storm' ? 1.6 : 1.4) * s, floor ? 3.6 : 2.4, 1, floor > 1 ? floor : 0);
  }
  /* the great blast round him, one picture for each element. R = its true size. Nothing of it goes through a wall: lims is how far it is open, all the way round */
  blast(el, x, z, R) {
    const L = LOOK[el], h = ground(x, z), T = FRONT[el], p = V(x, h + .4, z); this.light(el, x, h + 1.9, z, el === 'fire' ? 34 : el === 'storm' ? 26 : 15, R * 2.2, el === 'frost' ? .25 : .4); this.marks.add(el, x, z, R * (el === 'storm' ? 1.75 : 1.5), el === 'storm' ? 2.2 : 3.4, el === 'frost' ? .7 : 1);
    for (let i = 0; i < FAN; i++) { const a = (i + .5) / FAN * 6.2832; this.lims[i] = Math.max(.4, rayWorld(x, z, Math.cos(a), Math.sin(a), R, .8).t - .15); } const q = this.rings = { el, x, z, R, T, t: 0, n: 0, due: 0, wall: [] };
    for (let i = 0; i < 18; i++) { const a = (i + rnd(.7)) / 18 * 6.283, v = R * rnd(2.2, 3.6); a3.set(Math.cos(a) * v, rnd(.4, 3), Math.sin(a) * v); this.streak(p, a3, i % 3 ? L.body : L.core, rnd(.009, .018), rnd(.25, .45), 7); }
    if (el === 'fire') {
      /* the wall: one ring of flame, every piece of it held on the front as it rolls out, tall tongues with fireballs tumbling between them. Lower on the lens's side, so it never hides him */ const n = this.lite ? 22 : 42, c = this.cam.position, cl = Math.hypot(c.x - x, c.z - z) || 1;
      for (let i = 0; i < n; i++) { const a = (i + rnd(.6)) / n * 6.2832, cs = Math.cos(a), sn = Math.sin(a), roll = i % 3 === 2, o = roll ? this.card('fire', { x, y: h + .6, z, vr: rnd(2, 5) * (Math.random() < .5 ? -1 : 1), life: T + rnd(.25, .45), s0: .6, c: WHITE, a0: .95 }) : this.card('flame', { x, y: h, z, life: T + rnd(.35, .65), s0: .8, foot: 1, c: WHITE, a0: .98 }); q.wall.push({ o, c: cs, s: sn, roll, far: Math.min(R * .98, this.lim(a)), j: roll ? rnd(.82, .94) : rnd(.92, 1.03), k: rnd(.85, 1.15) * ((cs * (c.x - x) + sn * (c.z - z)) / cl > .5 ? .55 : 1) }); }
      for (let i = 0; i < 6; i++) { const a = (i + rnd(.5)) / 6 * 6.283, d = R * .22; this.card('boom_a', { x: x + Math.cos(a) * d, y: h + .5, z: z + Math.sin(a) * d, vx: Math.cos(a) * R * .8, vy: .5, vz: Math.sin(a) * R * .8, life: rnd(.5, .75), delay: rnd(.05), s0: .8, s1: 1.9, c: [.95, .72, .58], a0: .8, drag: 3 }); } }
    if (el === 'frost') for (let r = 1.1; r < R; r += .85) { const n = Math.round(4 + r * 3.1), o = rnd(6); for (let i = 0; i < n; i++) { const a = o + i / n * 6.283 + rnd(-.1, .1), d = r + rnd(-.25, .25); if (d > this.lim(a)) continue; this.ice.spike(x + Math.cos(a) * d, z + Math.sin(a) * d, rnd(.3, .55) + .55 * (r / R), rnd(.15, .5), Math.PI / 2 - a, 1.2 + rnd(.4), this.reach(el, d, R) + rnd(.02)); } }
  }
  lim(a) { return this.lims[((a / 6.2832 % 1 + 1) % 1 * FAN | 0) % FAN]; }
  /* the front of a blast as it goes out: fast, then slowing. front: how far it has come after t seconds. reach: the second it gets to d, so the hurt keeps step with the picture */
  front(t, R, T) { return R * (1 - (1 - Math.min(1, t / T)) ** 2.4); }
  reach(el, d, R) { return FRONT[el] * (1 - (1 - Math.min(1, d / R)) ** (1 / 2.4)); }
  wave(dt) {
    const q = this.rings; if (!q) return; const T = q.T, el = q.el, was = this.front(q.t, q.R, T); q.t += dt; const r = this.front(q.t, q.R, T), L = LOOK[el], on = q.t < T;
    for (const w of q.wall) { const o = w.o, d = Math.min(w.far, r * w.j), z = (w.roll ? 1.5 : 2.4) * w.k * Math.min(1, .35 + r / q.R) * (on ? 1 : Math.max(.45, 1 - (q.t - T) * 1.1)); o.x = q.x + w.c * d; o.z = q.z + w.s * d; o.gy = ground(o.x, o.z); o.y = o.gy + (w.roll ? .3 + z * .3 : -.05); o.s0 = o.s1 = z; }
    /* counted by the clock and not by the picture, so it is the same blast at 60 and at 144 frames a second */ if (on) { q.due += dt * (el === 'fire' ? 150 : el === 'frost' ? 230 : 75); while (q.due >= 1) { q.due--; const i = q.n++, a = i * GOLDEN, c = Math.cos(a), s = Math.sin(a), far = this.lim(a), d = Math.min(far, rnd(was, r)), x = q.x + c * d, z = q.z + s * d, y = ground(x, z), v = d < far ? (q.R - d) * 2.2 : 0;
        if (el === 'fire') { this.card('flame', { x, y: y - .04, z, vx: c * v * .25, vz: s * v * .25, life: rnd(.4, .75), s0: rnd(.7, 1.15), s1: .35, foot: 1, c: WHITE, a0: .95, drag: 3 }); if (i % 2) this.card('smoke', { x, y: y + .6, z, vx: c * v * .5, vy: 1.2, vz: s * v * .5, life: rnd(.9, 1.4), delay: .12, s0: .7, s1: 1.9, c: L.haze, a0: .42, fade: .2, drag: 1.5 }); if (i % 3 === 0) this.card('ember', { x, y: y + .5, z, vx: c * v * .7, vy: rnd(1, 2.6), vz: s * v * .7, life: rnd(.4, .8), s0: rnd(.12, .24), s1: .04, c: EMBER, a0: .9, drag: 1.5 }); }
        else if (el === 'frost') { this.card('wisp', { x, y: y + .2, z, vx: c * v, vy: -.1, vz: s * v, life: rnd(.7, 1.2), s0: .5, s1: 1.5, c: L.haze, a0: .34, drag: 3 }); if (i % 3 === 0) { a2.set(x, y + .1, z); a3.set(c * 1.5, rnd(2, 4.5), s * 1.5); this.streak(a2, a3, L.core, .01, rnd(.3, .5), 9); } }
        else { a2.set(q.x + c * .35, ground(q.x, q.z) + .12, q.z + s * .35); a3.set(x, y + rnd(.05, .4), z); this.arc(a2, a3, 'storm', { wide: .026, forks: 2, life: .1, sway: .16 }); if (i % 2) this.card('burst', { x, y: y + .2, z, vx: c * v, vy: .3, vz: s * v, life: .5, s0: .4, s1: 1.1, c: L.haze, a0: .34, drag: 3 }); } } }
    /* and where the fire stopped, a few clumps burn on for a second */ else if (el === 'fire' && q.t < T + 1.1) { q.due += dt * 40; while (q.due >= 1) { q.due--; const a = (q.n++ % 8 + .3) / 8 * 6.283, d = Math.min(this.lim(a) - .1, q.R * .74), x = q.x + Math.cos(a) * d + rnd(-.35, .35), z = q.z + Math.sin(a) * d + rnd(-.35, .35); this.card('flame', { x, y: ground(x, z) - .04, z, life: rnd(.35, .6), s0: rnd(.5, .9) * (1.3 - (q.t - T)), s1: .3, foot: 1, c: WHITE, a0: .95 }); } }
    if (q.t > T + 1.1) this.rings = null;
  }
  /* lightning out of the sky, onto one place: a thin hot bolt, and a fainter one beside it that hangs on a moment longer */
  strike(x, y, z) { a2.set(x + rnd(-1.4, 1.4), y + 10, z + rnd(-1.4, 1.4)); a3.set(x, y, z); this.arc(a2, a3, 'storm', { wide: .06, forks: 4, life: .22, sway: .06, bits: 26, keep: true }); this.arc(a2, a3, 'storm', { wide: .022, forks: 2, life: .36, sway: .1, bits: 22, keep: true }); this.marks.add('storm', x, z, 1.8, 1.8); this.spray(a3, V(0, 1, 0), 10, 7, LOOK.storm.body, .9, .014, .35); this.card('shock', { x, y: y + .5, z, life: .2, s0: .8, s1: 1.6, c: RING_S, a0: 1, f0: 6, f1: 24 }); this.light('storm', x, y + .6, z, 22, 8, .2); }
  /* a line of ice breaking out of the ground. i counts along it */
  spikes(x, z, dir, i) { const w = Math.min(1, .35 + i * .09); for (let k = 0; k < 3; k++) { const o = (k - 1) * rnd(.25, .5), X = x - dir.z * o + rnd(-.12, .12), Z = z + dir.x * o + rnd(-.12, .12); this.ice.spike(X, Z, (k === 1 ? .86 : .5) * (.55 + .5 * w) * rnd(.82, 1.15), rnd(.15, .5), Math.atan2(dir.x, dir.z) + (k - 1) * .7 + rnd(-.2, .2), 1.05 + rnd(.3), k * .015); } this.card('wisp', { x, y: ground(x, z) + .3, z, vx: dir.x * 2, vy: .2, vz: dir.z * 2, life: .8, s0: .5, s1: 1.4, c: LOOK.frost.haze, a0: .4, drag: 2 }); a2.set(x, ground(x, z) + .1, z); this.spray(a2, V(dir.x * .3, 1, dir.z * .3), 5, 5, LOOK.frost.body, .7, .014, .35); if (i % 3 === 0) this.marks.add('frost', x, z, 1.5, 2.6, .5); }
  /* the moment a body locks: a ring of frost at the chest and splinters off it, while the ice climbs from its feet */
  lock(x, y, z, tall) { this.card('shock', { x, y: y + tall * .55, z, life: .32, s0: .9, s1: 1.5, c: RING_F, a0: .9, f0: 4, f1: 38 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rnd(.5); a2.set(x + Math.cos(a) * .3, y + .1 + tall * i / 7, z + Math.sin(a) * .3); a3.set(Math.cos(a) * rnd(.8, 1.8), rnd(1, 2.4), Math.sin(a) * rnd(.8, 1.8)); this.ice.chunk(a2, a3, rnd(.07, .14), .7); a3.set(Math.cos(a) * .3, tall * 4.5, Math.sin(a) * .3); a2.y = y + .1; this.streak(a2, a3, LOOK.frost.core, .012, .3, 4); } this.card('wisp', { x, y: y + .3, z, vy: .9, life: .8, s0: .6, s1: 1.5, c: LOOK.frost.haze, a0: .42, drag: 1.5 }); }
  /* a frozen body comes apart: the ice does, the body falls */
  shatter(x, y, z, tall) { for (let i = 0; i < 22; i++) { const a = rnd(6.283); a2.set(x + Math.cos(a) * .25, y + rnd(.15, tall), z + Math.sin(a) * .25); a3.set(Math.cos(a) * rnd(1.5, 4.5), rnd(1, 4), Math.sin(a) * rnd(1.5, 4.5)); this.ice.chunk(a2, a3, rnd(.12, .36), rnd(1, 1.7)); } this.hit('frost', V(x, y + tall * .55, z), V(0, .2, 0), 1.7); this.marks.add('frost', x, z, 1.9, 3); }
  /* seen on a body while it burns, is frozen or is charged. Called now and then for each */
  aura(el, e, x, y, z, tall, wide) {
    const h = y + rnd(.15, .85) * tall, ox = rnd(-.6, .6) * wide, oz = rnd(-.6, .6) * wide; if (el === 'fire') { this.card('flame', { x: x + ox, y: h - .1, z: z + oz, vy: .8, life: rnd(.35, .55), s0: rnd(.4, .65) * Math.sqrt(tall), s1: .2, foot: 1, gy: -9, c: WHITE, a0: .95 }); if (Math.random() < .25) this.card('smoke', { x, y: y + tall, z, vy: 1.1, life: 1, s0: .3, s1: .9, c: LOOK.fire.haze, a0: .3, fade: .2 }); }
    else if (el === 'frost') this.card('wisp', { x: x + ox, y: h, z: z + oz, vy: -.4, life: .9, s0: .3, s1: .8, c: LOOK.frost.haze, a0: .3, fade: .2 }); else for (let i = 0; i < 2; i++) { /* crackle: it runs over the body from place to place */ a2.set(x + rnd(-.7, .7) * wide, y + rnd(.1, .95) * tall, z + rnd(-.7, .7) * wide); a3.set(x + rnd(-.7, .7) * wide, y + rnd(.1, .95) * tall, z + rnd(-.7, .7) * wide); this.arc(a2, a3, 'storm', { wide: .024, forks: i, life: .13, sway: .25 }); }
  }
  /* burning ground, a patch r metres across: five clumps that stay where they are, so its edge can be seen. fade 0 to 1: how much of it is left */
  patch(x, z, r, fade = 1) { for (let i = 0; i < 2; i++) { const n = this.pn = ((this.pn || 0) + 1) % 5, a = n * 1.2566 + x * 3.1, k = r * (n % 2 ? .4 : .8), X = x + Math.cos(a) * k + rnd(-.22, .22), Z = z + Math.sin(a) * k + rnd(-.22, .22); this.card('flame', { x: X, y: ground(X, Z) - .06, z: Z, life: rnd(.45, .7), s0: rnd(.8, 1.4) * (.5 + .5 * fade), s1: .6 * fade, foot: 1, c: WHITE, a0: .97, fade: .12 }); if (Math.random() < .12) this.card('ember', { x: X, y: ground(X, Z) + .4, z: Z, vy: 1.4, life: .8, s0: .14, s1: .03, c: EMBER, a0: .9 }); } if (Math.random() < .15) this.card('smoke', { x, y: ground(x, z) + .8, z, vy: 1, life: 1.2, s0: .5, s1: 1.5, c: LOOK.fire.haze, a0: .26, fade: .25 }); }
  after(s, f) { this.late.push([s, f]); }
  /* what was put off for a moment and does harm. magic.js calls it, so it waits while a film shot is on */
  soon(dt) { for (let i = this.late.length - 1; i >= 0; i--) if ((this.late[i][0] -= dt) <= 0) { const [, f] = this.late.splice(i, 1)[0]; f(); } }
  /* pictures only from here on */
  step(dt, cam) {
    time.value += dt; if (this.calm > 0) this.calm -= dt; if (this.gath > 0) this.gath -= dt; this.wave(dt); this.F.step(dt, cam); this.marks.step(dt); this.ice.step(dt);
    const w = this.lines; w.begin(cam); for (const b of this.bits) { if (b.t >= b.life) continue; b.t += dt; b.v.y -= b.g * dt; b.v.multiplyScalar(Math.exp(-2.2 * dt)); b.p.addScaledVector(b.v, dt); const h = ground(b.p.x, b.p.z) + .02; if (b.p.y < h) { b.p.y = h; b.v.y = Math.abs(b.v.y) * .35; b.v.x *= .6; b.v.z *= .6; } b.a.copy(b.p).addScaledVector(b.v, -.034); const k = 1 - b.t / b.life; PT[0] = b.a; PT[1] = b.p; w.draw(PT, b.c, u => b.w * (.25 + .75 * u), u => k * (.15 + u) * 1.6); }
    for (let i = this.trails.length - 1; i >= 0; i--) { const t = this.trails[i]; for (const q of t.pts) q.t += dt; while (t.pts.length && t.pts[0].t > t.life) t.pts.shift(); if (!t.on && !t.pts.length) { this.trails.splice(i, 1); continue; } const n = t.pts.length; if (n > 1) w.draw(t.pts, LOOK[t.el].body, u => t.wide * (.1 + .9 * u), u => u * u * 1.1); }
    const dim = this.fx.mild ? .5 : 1; for (let i = this.arcs.length - 1; i >= 0; i--) { const a = this.arcs[i]; a.t += dt; if (a.t >= a.life) { this.arcs.splice(i, 1); continue; } const n = this.fx.mild ? 0 : a.t / .045 | 0; if (n !== a.n) { a.n = n; a.fl = this.fx.mild ? .8 : n ? rnd(.45, 1.1) : 1.15; a.P = this.jag(a.a, a.b, a.sway, a.bits); a.F = []; for (let f = 0; f < a.forks; f++) { const j = 2 + (Math.random() * (a.bits - 5) | 0), o = a.P[j], l = a.a.distanceTo(a.b) * rnd(.14, .32); a3.subVectors(a.b, a.a).normalize(); a3.x += rnd(-.9, .9); a3.y += rnd(-.9, .9); a3.z += rnd(-.9, .9); a.F.push(this.jag(o, a3.setLength(l).add(o).clone(), a.sway * 1.4, 9)); } } const k = Math.max(0, 1 - a.t / a.life), c = LOOK[a.el].body, g = a.fl * dim; w.draw(a.P, c, () => a.w * (.65 + .55 * k), () => (.35 + 1.5 * k) * g); for (const f of a.F) w.draw(f, c, u => a.w * .6 * (1 - u * .8), u => (1 - u) * 1.3 * k * g); } w.end();
    this.lamp.intensity = this.lampW * (this.fx.mild ? .5 : 1); this.lampW *= Math.exp(-16 * dt); if (this.lampW < .05) this.lampW = 0; this.gt += dt; const g = this.gt / (this.gl || 1); this.glow.intensity = g >= 1 ? 0 : (this.gw || 0) * (g < .25 ? 1 - g * 2.2 : .45 * (1 - (g - .25) / .75));
  }
  clear() { this.F.clear(); this.marks.clear(); this.ice.clear(); this.arcs.length = this.trails.length = this.late.length = 0; for (const b of this.bits) b.t = b.life = 0; this.rings = null; this.lampW = this.calm = this.gath = 0; this.gt = 9; this.lamp.intensity = this.glow.intensity = 0; /* and off the screen at once, even where time stands still */ this.step(0, this.cam); }
  warm() { this.F.warm(); }
}
const PT = [null, null];
