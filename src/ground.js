/* Street, pavement, kerbs and ground decals. */
import * as THREE from 'three';
const TL = new THREE.TextureLoader();
/* the pictures still on their way. A place waits for them (but not for ever) before it is shown, or its ground is black for a moment */
const late = new Set();
export const pictures = (most = 9000) => Promise.race([Promise.all([...late]), new Promise(r => setTimeout(r, most))]);
export const tex = (u, srgb, rx = 1, ry = rx) => { let ok; const p = new Promise(r => { ok = () => { late.delete(p); r(); }; }); late.add(p); const t = TL.load(u, ok, undefined, ok); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

/* tiling fractal noise, RGBA = four independent fields */
let nt; export function noise2D() {
  if (nt) return nt; const N = 512, d = new Uint8Array(N * N * 4); let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let c = 4; c <= 256; c *= 2) {
      const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = rnd();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / N * c, Y = y / N * c, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (i + 1) % c, b = (j + 1) % c;
        f[y * N + x] += amp * ((g[j * c + i] * (1 - u) + g[j * c + a] * u) * (1 - v) + (g[b * c + i] * (1 - u) + g[b * c + a] * u) * v);
      } tot += amp; amp *= .55;
    }
    for (let i = 0; i < f.length; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, ((f[i] / tot - .5) * 1.9 + .5) * 255));
  }
  nt = new THREE.DataTexture(d, N, N); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true; nt.anisotropy = 8; nt.needsUpdate = true; return nt;
}
/* world-space weathering on any standard material. kind: road | walk | prop | burnt */
export function weather(m, kind, o = {}) {
  m.onBeforeCompile = sh => {
    sh.uniforms.tNz = { value: noise2D() }; sh.uniforms.uW = { value: new THREE.Vector4(o.wet ?? 0, o.rust ?? 0, o.dirt ?? .5, o.slab ?? 0) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 q = vec4(position,1.); mat4 mm = modelMatrix;\n#ifdef USE_INSTANCING\n mm = modelMatrix * instanceMatrix;\n#endif\n vWP = (mm*q).xyz; vWN = normalize(mat3(mm)*normal); }');
    const G = kind === 'road' || kind === 'walk';
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform sampler2D tNz; uniform vec4 uW; float gWet; float gSlab;`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (G ? `
      vec4 n1 = texture2D(tNz, vWP.xz * .045), n2 = texture2D(tNz, vWP.xz * .17 + .3), n3 = texture2D(tNz, vWP.zx * .52 + .7);
      float mac = n1.r * .6 + n2.g * .4;
      diffuseColor.rgb *= mix(.62, 1.22, mac);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.088,.068,.052), smoothstep(.5,.82,n2.b*.65+n3.r*.35) * uW.z);
      gSlab = 0.;
      if (uW.w > 0.) { vec2 g = abs(fract(vec2(vWP.x, vWP.z) / uW.w) - .5) * uW.w; float e = uW.w * .5 - max(g.x, g.y); gSlab = 1. - smoothstep(.003, .016, e + (n3.g - .5) * .02);
        vec2 id = floor(vec2(vWP.x, vWP.z) / uW.w); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5); diffuseColor.rgb *= (.55 + .7 * h) * mix(.6, 1.15, n2.g); diffuseColor.rgb *= 1. - gSlab * .75; }
      gWet = smoothstep(.55, .60, n1.g * .62 + n2.r * .30 + n3.b * .08) * uW.x; float damp = smoothstep(.44, .57, n1.g * .62 + n2.r * .30 + n3.b * .08) * uW.x;
      diffuseColor.rgb *= 1. - .55 * damp;` : `
      float a1 = texture2D(tNz, vWP.xz * .35 + vWP.y * .21).r, a2 = texture2D(tNz, vWP.zy * .8 + .4).g, a3 = texture2D(tNz, vWP.xy * 1.7 + vWP.z * .6).b; gWet = 0.; gSlab = 0.;
      float body = smoothstep(.035, .10, dot(diffuseColor.rgb, vec3(.33)));
      float r1 = body * smoothstep(.70 - uW.y * .42, .76 - uW.y * .38, a1 * .45 + a2 * .35 + a3 * .2);
      vec3 rc = mix(vec3(.115,.042,.018), vec3(.24,.095,.035), a3);
      diffuseColor.rgb = mix(diffuseColor.rgb, rc, r1 * step(.01, uW.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085,.068,.054), clamp(vWN.y,0.,1.) * smoothstep(.35,.75,a1*.6+a3*.4) * uW.z * mix(.35, 1., body));
      diffuseColor.rgb *= mix(1., .55 + .5 * smoothstep(0., .7, vWP.y), uW.z);
      ${kind === 'burnt' ? 'diffuseColor.rgb = mix(vec3(.012,.011,.011), diffuseColor.rgb * .55, smoothstep(.5,.75,a2*.5+a3*.5));' : ''} float gR = r1 * step(.01, uW.y);`))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (G ? 'roughnessFactor = mix(roughnessFactor, .42, damp * .6); roughnessFactor = mix(roughnessFactor, .10, gWet);' : 'roughnessFactor = mix(roughnessFactor, .92, max(gR, clamp(vWN.y,0.,1.) * uW.z * .7));'))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (G ? '' : 'metalnessFactor *= 1. - gR;'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (G ? 'normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.,1.,0.,0.)).xyz), gWet * .97));' : ''));
  };
  m.customProgramCacheKey = () => 'w' + kind; return m;
}
const pbr = (n, r) => ({ map: tex(`assets/tex/${n}_1K-JPG_Color.jpg`, true, r), normalMap: tex(`assets/tex/${n}_1K-JPG_NormalGL.jpg`, false, r), roughnessMap: tex(`assets/tex/${n}_1K-JPG_Roughness.jpg`, false, r) });
const plane = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

let layer = 1;
export function decal(url, x, z, w, d = w, rot = 0, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: typeof url === 'string' ? tex(url, true) : url, transparent: true, depthWrite: false, roughness: o.rough ?? .8, color: o.color ?? 0xffffff, opacity: o.opacity ?? 1, polygonOffset: true, polygonOffsetFactor: -layer * 2, polygonOffsetUnits: -layer * 4, envMapIntensity: o.env ?? 1 });
  const p = new THREE.Mesh(plane(w, d), m); p.position.set(x, (o.y ?? 0) + .004 + layer * .0006, z); p.rotation.y = rot; p.receiveShadow = true; p.userData.noAO = true; p.renderOrder = -200 + layer++; return p;
}
/* street runs along local x. road z in [-4.6, 4.6], kerb and pavement beyond */
export function street() {
  const g = new THREE.Group();
  const road = new THREE.Mesh(plane(70, 9.2), weather(new THREE.MeshStandardMaterial({ ...pbr('Asphalt022', 1), color: 0x7d7c80, normalScale: new THREE.Vector2(.9, .9) }), 'road', { wet: 1, dirt: .55 }));
  const uv = road.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 70 / 3.2, uv.getY(i) * 9.2 / 3.2); road.receiveShadow = true; g.add(road);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(70, .16, 4.2), weather(new THREE.MeshStandardMaterial({ ...pbr('Concrete036', 1), color: 0x9f9a94 }), 'walk', { wet: .75, dirt: .6, slab: 1.4 }));
    const p = w.geometry.attributes.position, n = w.geometry.attributes.normal, u = w.geometry.attributes.uv; for (let i = 0; i < p.count; i++) if (n.getY(i) > .5) u.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); else u.setXY(i, p.getX(i) / 2.4, p.getY(i));
    w.position.set(0, .08, s * (4.86 + 2.1)); w.receiveShadow = w.castShadow = true; g.add(w);
    const kg = new THREE.BoxGeometry(1.36, .2, .26); { const p = kg.attributes.position, n = kg.attributes.normal, u = kg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2 + .5, (n.getY(i) > .5 ? p.getZ(i) : p.getY(i)) / 2 + .5); }
    const k = new THREE.InstancedMesh(kg, weather(new THREE.MeshStandardMaterial({ ...pbr('Concrete036', 1), color: 0xd0c8bb }), 'prop', { dirt: .7 }), 50), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 50; i++) { const r = Math.sin(i * 91.7 + s) * .5; M.compose(new THREE.Vector3((i - 25) * 1.4, .085 + r * .018, s * 4.73 + r * .02), q.setFromEuler(e.set(r * .02, r * .025, r * .015)), new THREE.Vector3(1, 1, 1)); k.setMatrixAt(i, M); }
    k.receiveShadow = k.castShadow = true; g.add(k);
  }
  return g;
}
