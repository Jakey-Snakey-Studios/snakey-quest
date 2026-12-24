/* Spell ring, lightning, sparks, shockwave, soft sprites. All additive and HDR. */
import * as THREE from 'three';
import { noise2D } from './ground.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const add = (frag, uniforms, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: frag, vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }' });
const ground = (r, m, x, y, z, order) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.renderOrder = order; p.userData.noAO = true; return p; };

export function spellRing(x, z, R) {
  const m = add(/* glsl */`varying vec2 vUv; uniform sampler2D tN; uniform float uR;
  float ring(float r, float a, float w){ float q = (r - a) / w; return exp(-q * q); }
  void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), a = atan(p.y, p.x); 
    vec4 n = textureLod(tN, vec2(a / 6.2832 * 3., r * .8 - .1), 0.), k = texture2D(tN, p * .55 + .2), w = texture2D(tN, p * 1.6 + n.r * .15);
    float edge = .86 + (n.g - .5) * .05;
    float v = ring(r, edge, .008) * 2.4 + ring(r, edge, .035) * .5;                               /* bright rim */
    v += pow(max(1e-4, 1. - abs(w.r - .5) * 2.), 16.) * smoothstep(.12, .8, r) * smoothstep(edge, edge - .1, r) * 1.5;   /* energy veins */
    v += smoothstep(.25, edge, r) * smoothstep(edge + .01, edge - .04, r) * .035 * (.4 + k.g);           /* faint fill */
    v += (ring(r, .30, .005) + ring(r, .335, .003) * .6) * .55 * smoothstep(.3, .6, k.r + .1);
    float tick = smoothstep(.93, .97, cos(a * 24.)) * smoothstep(.30,.305,r) * smoothstep(.335,.33,r); v += tick * .35;
    v += pow(max(0., n.b - .45) * 2., 3.) * smoothstep(edge - .02, edge + .02, r) * smoothstep(1., edge, r) * 1.4;     /* licks outside */
    vec3 c = mix(vec3(.36, .08, 1.), vec3(.92, .72, 1.), clamp(v * .32, 0., 1.)); gl_FragColor = vec4(c * v * .95, 1.); }`, { tN: { value: noise2D() }, uR: { value: R } });
  return ground(R / .86, m, x, .03, z, 12);
}
export function shockRing(x, z, R) {
  const m = add(/* glsl */`varying vec2 vUv; uniform sampler2D tN; void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), a = atan(p.y, p.x); float n = texture2D(tN, vec2(a / 6.2832 * 4., r * .7)).r, n2 = texture2D(tN, p * 1.3).g;
    float e = .84 + (n - .5) * .12; float v = exp(-(r - e) * (r - e) / .000784) * .9 + smoothstep(.35, e, r) * smoothstep(e + .02, e - .08, r) * .30 * n2; gl_FragColor = vec4(vec3(1.35, .55, .16) * v * .34, 1.); }`, { tN: { value: noise2D() } });
  return ground(R, m, x, .035, z, 11);
}
/* jagged bolt as camera-facing ribbons: wide violet glow + thin white core */
export function bolt(a, b, cam, rnd, o = {}) {
  const g = new THREE.Group(); let pts = [a.clone(), b.clone()]; let amp = a.distanceTo(b) * (o.jag ?? .16);
  for (let k = 0; k < 6; k++) { const n = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const m = pts[i].clone().lerp(pts[i + 1], .5); m.x += (rnd() - .5) * amp; m.y += (rnd() - .5) * amp * .9; m.z += (rnd() - .5) * amp; m.y = Math.max(m.y, .04); n.push(m, pts[i + 1]); } pts = n; amp *= .52; }
  const rib = (w, col) => {
    const pos = [], uv = [], idx = [];
    pts.forEach((p, i) => { const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]), s = t.cross(cam.position.clone().sub(p)).normalize(), k = w * (1 - .55 * i / pts.length); pos.push(...p.clone().addScaledVector(s, k).toArray(), ...p.clone().addScaledVector(s, -k).toArray()); uv.push(0, i / pts.length, 1, i / pts.length); if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx);
    const me = new THREE.Mesh(ge, add('varying vec2 vUv; uniform vec3 c; void main(){ float x = max(1e-4, 1. - abs(vUv.x - .5) * 2.); gl_FragColor = vec4(c * pow(x, 1.8), 1.); }', { c: { value: new THREE.Vector3(...col) } })); me.renderOrder = 30; me.userData.noAO = true; me.frustumCulled = false; return me;
  };
  const s = o.scale ?? 1; g.add(rib(.11 * s, [.5, .12, 1.4]), rib(.022 * s, [5, 3.4, 8]));
  if (o.fork) for (let i = 0; i < o.fork; i++) { const p = pts[Math.floor(pts.length * (.25 + rnd() * .5))], d = b.clone().sub(a).multiplyScalar(.28 + rnd() * .2); g.add(bolt(p, p.clone().add(V(d.x + (rnd() - .5) * 2, -p.y * .8, d.z + (rnd() - .5) * 2)), cam, rnd, { scale: s * .5 })); }
  return g;
}
/* sparks on ballistic arcs, drawn as motion streaks */
export function sparks(c, n, speed, cam, rnd, col = [9, 3.6, .8]) {
  const pos = [], uv = [], sh = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, el = Math.pow(rnd(), .7) * 1.35, v = speed * (.2 + rnd() * 1.05), t = .16 + rnd() * .34, vx = Math.cos(a) * Math.cos(el) * v, vz = Math.sin(a) * Math.cos(el) * v, vy = Math.sin(el) * v;
    const at = q => V(c.x + vx * q, Math.max(.03, c.y + vy * q - 4.9 * q * q), c.z + vz * q); const p = at(t), p0 = at(t - .03 - rnd() * .035), w = .005 + rnd() * .009, s = p.clone().sub(p0).cross(cam.position.clone().sub(p)).normalize().multiplyScalar(w), o = pos.length / 3, h = .12 + rnd() * rnd() * 1.4;
    for (const [q, k] of [[p, 1], [p, -1], [p0, 1], [p0, -1]]) pos.push(...q.clone().addScaledVector(s, k * (q === p ? 1 : .15)).toArray()); uv.push(0, 1, 1, 1, 0, 0, 1, 0); sh.push(h, h, h, h); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('h', new THREE.Float32BufferAttribute(sh, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Vector3(...col) } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float h; varying float vH; varying vec2 vUv; void main(){ vUv = uv; vH = h; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float vH; varying vec2 vUv; uniform vec3 c; void main(){ gl_FragColor = vec4(c * vH * pow(max(vUv.y, 1e-4), 2.2) * max(0., 1. - 4. * (vUv.x - .5) * (vUv.x - .5)), 1.); }' });
  const me = new THREE.Mesh(g, m); me.renderOrder = 31; me.userData.noAO = true; me.frustumCulled = false; return me;
}
export function glow(p, size, col, cam, order = 32) {
  const m = add('varying vec2 vUv; uniform vec3 c; void main(){ float r = length(vUv - .5) * 2.; float v = pow(max(0., 1. - r), 2.6) + exp(-r * r * 90.) * 1.6; gl_FragColor = vec4(c * v, 1.); }', { c: { value: new THREE.Vector3(...col) } });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); me.position.copy(p); me.quaternion.copy(cam.quaternion); me.renderOrder = order; me.userData.noAO = true; return me;
}
/* painted-on-the-ground textures made once on a canvas */
export function scorchTex(seed = 1) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); let s = seed * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const im = x.createImageData(S, S), nd = noise2D().image.data, N = 512;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S * 2 - 1, v = j / S * 2 - 1, R = Math.hypot(u, v), a = Math.atan2(v, u), n = nd[(((j * 1.3 + seed * 90) % N | 0) * N + ((i * 1.3 + seed * 50) % N | 0)) * 4] / 255, ray = nd[((R * 30 | 0) * N + (((a / 6.2832 + .5) * N) | 0) % N) * 4 + 1] / 255; const e = .58 + (n - .5) * .5 + (ray - .5) * .75; let k = 1 - Math.min(1, Math.max(0, (R - e * .45) / (e * .62))); k = k * k * (3 - 2 * k); const o = (j * S + i) * 4, g = 10 + n * 14; im.data[o] = g * 1.15; im.data[o + 1] = g; im.data[o + 2] = g * .92; im.data[o + 3] = 255 * k * (R > .98 ? 0 : 1) * .94; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
