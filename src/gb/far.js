/* What lies beyond the last trees: a sky with clouds, two rows of hills or mountains one behind the other, and a lighter gap in the sky over the way to the last camp.
   All of it is one ball round the lens with one small shader, laid over the sky only: whatever stands nearer hides it, so it costs nothing where the world is. It has no colours of its own. It takes the colour of the haze at this moment (look.js), so night, dawn, a story scene and the change from one to the other come out right by themselves, and the last bank and the first hill meet in the same colour.
   The rows stand still in the world, far outside it. Walking slides the near one a little before the far one, and nothing ever jumps.
   The pictures: far_peaks (a high range), far_crags (lower mountains with a wood at their feet) and far_woods were seen over a third of the way round, seen from the middle, 30 degrees tall from 6 below the level of the eye. Red, green, blue: the hill in daylight. Alpha: 0 = sky, .35 to 1 = how near that piece is, so its own ridges stand apart in the haze. far_sky_*: once round and 62 degrees up, half grey = the plain sky, lighter and darker = cloud.
   The old mist over the low sky (veil in look.js) is done here too */
import * as THREE from 'three';
/* rows: [picture, how far off in metres, how many times round, where it begins (0 to 1), how tall, how clear in the haze, how bright (the firs are dark: 11 brings out each tree by night), how much of its own colour, and how bright by day where that differs], the far row first.
   sky: [picture, how strong the clouds are, the colour of the sky higher up, against the haze]. Without it the sky of the place stays and only the mist lies over it.
   gap: [x, z (which way from the middle), red, green, blue, how narrow]. None in the pass: the mountains stand there and are what he walks to. side: how much lighter the sky is on the side of the sun or moon, in its own colour. low: up to this many degrees over the level of the eye the rows are nothing but haze, and from there to the second number they come out of it. In the woods the last trees stand close and wholly in the haze: whatever is darker behind them shows through a gap as a black block in mid air, and whatever is brighter as a pale scrap */
export const FAR = {
  forest: { sky: ['broken', .55, [.74, .74, .78]], side: .75, low: [7, 15], rows: [['woods', 640, 4, .37, 1.5, .26, 1.4, .5], ['woods', 300, 3, .12, 1.25, .36, 1.3, .55]], gap: [200, -400, 3.0, 1.95, .95, 14] },
  village: { sky: ['broken', .7, [.80, .78, .79]], side: .3, low: [5, 13], rows: [['peaks', 1500, 3, .55, .9, .8, 1.5, .4], ['woods', 330, 3, .2, 1.4, .76, 11, .3, 3.6]], gap: [142, -400, 2.4, 2.35, 2.2, 14] },
  pass: { sky: ['grey', .55, [.84, .89, .96]], side: .12, rows: [['peaks', 2200, 3, .30, 1.15, .6, 1.6, .4], ['crags', 800, 4, .18, 1.0, .85, 1.55, .4]], gap: [34, -400, 0, 0, 0, 14] },
};
/* written out in full, so tools/stage.py finds them */
const PIC = { peaks: 'assets/tex/far_peaks.webp', crags: 'assets/tex/far_crags.webp', woods: 'assets/tex/far_woods.webp', sky_grey: 'assets/tex/far_sky_grey.webp', sky_broken: 'assets/tex/far_sky_broken.webp' };
const FS = `varying vec3 vD; uniform vec3 uCam, uFog, uUp, uGap, uGapC, uSun, uSunC; uniform vec2 uVeil, uLow; uniform float uCloud, uT; uniform sampler2D tSky, tA, tB; uniform vec4 uA, uB; uniform vec3 uAt, uBt;
#define TAU 6.2831853
void over(inout vec3 col, inout float a, sampler2D t, vec4 w, vec3 e, vec3 d, vec3 mist){
  /* where this line of sight meets the round wall the row is painted on. w: distance, times round, begin, tall. e: clear, bright, colour */
  float A = dot(d.xz, d.xz), B = dot(uCam.xz, d.xz), C = dot(uCam.xz, uCam.xz) - w.x * w.x, s = (-B + sqrt(max(B * B - A * C, 0.))) / max(A, 1e-5); vec3 p = uCam + d * s; float up = degrees(atan((p.y - 1.6) / w.x)) / w.w; vec2 px = dFdx(p.xz), py = dFdy(p.xz); float r = 1. / (w.x * w.x * TAU);
  vec4 q = vec4(atan(p.x, p.z) / TAU, (up + 6.) / 30., (p.z * px.x - p.x * px.y) * r, (p.z * py.x - p.x * py.y) * r); q.y = clamp(q.y, .01, .99);
  /* how much the way round changes from one point to the next is worked out, or the place where the circle closes would show as a line */ vec4 c = textureGrad(t, vec2(q.x * w.y + w.z, q.y), vec2(q.z * w.y, dFdx(q.y)), vec2(q.w * w.y, dFdy(q.y))); float f = max(fwidth(c.a) * .7, .05), in_ = smoothstep(.18 - f, .18 + f, c.a);
  float near = clamp((c.a - .35) / .65, 0., 1.), l = dot(c.rgb, vec3(.3, .59, .11)), fl = dot(mist, vec3(.3, .59, .11)); vec3 lit = mix(vec3(l), c.rgb, e.z) * mix(vec3(fl), mist, .6) * e.y;
  /* the mist hangs between the trees at the foot in torn wisps, big and small, cut from the cloud picture. The wood runs down through it to the ground: a level top edge looked like the far shore of a lake */ float deep = 1.;
#ifdef SKY
  if (up < 7.) { float m = textureLod(tSky, vec2(q.x * 5. + w.z + uT * .0006, .2 + q.y * .9), 3.).r * .6 + textureLod(tSky, vec2(q.x * 17. - uT * .0011, .1 + q.y * 2.2), 2.).r * .4; deep = smoothstep(-4., 1.5, up + (m - .5) * 9.); }
#endif
  float see_ = e.x * mix(.35, 1., smoothstep(.25, .9, near)) * mix(.5, 1., deep);
  col = mix(col, mix(mist, lit, see_), in_); a = mix(a, 1., in_);
}
void main(){
  vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))), fl = dot(uFog, vec3(.3, .59, .11)); vec2 h = d.xz / max(length(d.xz), 1e-4);
  /* the lighter place in the sky */ vec2 to = normalize(uGap.xy * 4. - uCam.xz); vec3 gap = uGapC * fl * pow(max(dot(h, to), 0.), uGap.z); /* and the side the sun or the moon stands on */ gap += uSunC * fl * pow(max(dot(h, uSun.xz), 0.), 2.5) * uSun.y; vec3 col = uFog + gap * exp(-max(el, 0.) / 20.), mist = uFog + gap * .55; float a = uVeil.x * (1. - smoothstep(uVeil.y * .35, uVeil.y, d.y));
#ifdef SKY
  { vec2 dx = dFdx(d.xz), dy = dFdy(d.xz); float r = 1. / (max(dot(d.xz, d.xz), 1e-4) * TAU); vec2 at = vec2(atan(d.x, d.z) / TAU + uT * .00035, min(el / 62., .99)); float c = textureGrad(tSky, at, vec2((d.z * dx.x - d.x * dx.y) * r, dFdx(at.y)), vec2((d.z * dy.x - d.x * dy.y) * r, dFdy(at.y))).r * 2. - 1.; col = mix(uFog, uFog * uUp, smoothstep(3., 40., el)) * (1. + c * uCloud * smoothstep(1., 14., el)) + gap * exp(-max(el, 0.) / 20.) * (1. + c * .5); a = 1.; }
#endif
  over(col, a, tA, uA, uAt, d, mist); over(col, a, tB, uB, uBt, d, mist);
  /* low down nothing but the haze the nearest trees stand in: no darker wood, and only a breath of the light of the sky */ col = mix(uFog + gap * .1, col, smoothstep(uLow.x, uLow.y, el));
  gl_FragColor = vec4(col, a);
}`;
const VS = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .999999; }';
export class Far {
  constructor(R, S) {
    this.R = R; this.S = S; this.pics = {}; this.name = ''; this.ready = false; const v = n => ({ value: n });
    const u = this.u = { uCam: v(new THREE.Vector3()), uFog: v(new THREE.Color()), uUp: v(new THREE.Vector3(1, 1, 1)), uGap: v(new THREE.Vector3(0, -1, 8)), uGapC: v(new THREE.Vector3()), uSun: v(new THREE.Vector3(0, 0, 1)), uSunC: v(new THREE.Vector3()), uVeil: v(new THREE.Vector2()), uLow: v(new THREE.Vector2(-91, -90)), uCloud: v(0), uT: v(0), tSky: v(null), tA: v(null), tB: v(null), uA: v(new THREE.Vector4(500, 3, 0, 1)), uB: v(new THREE.Vector4(500, 3, 0, 1)), uAt: v(new THREE.Vector3()), uBt: v(new THREE.Vector3()) };
    const mat = sky => new THREE.ShaderMaterial({ uniforms: u, defines: sky ? { SKY: '' } : {}, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, fog: false, vertexShader: VS, fragmentShader: FS }); this.mats = [mat(false), mat(true)];
    /* a pair, so that both shaders are made ready while the game loads. Only one is ever drawn */ const g = new THREE.SphereGeometry(1, 32, 20); this.balls = this.mats.map(m => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -8.9; o.visible = false; S.add(o); return o; });
  }
  /* a picture is fetched the first time a place asks for it, and sent to the card then, not in the first frame that shows it */
  pic(n) { return this.pics[n] ||= new Promise((ok, no) => new THREE.TextureLoader().load(PIC[n], t => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.colorSpace = n.startsWith('sky') ? THREE.NoColorSpace : THREE.SRGBColorSpace; this.R.initTexture(t); ok(t); }, undefined, no)); }
  place(name) {
    if (this.name === name) return; this.name = name; this.ready = false; const F = FAR[name]; if (!F) return; const list = [F.rows[0][0], F.rows[1][0]]; if (F.sky) list.push('sky_' + F.sky[0]);
    Promise.all(list.map(n => this.pic(n))).then(t => { if (this.name !== name) return; const u = this.u; u.tA.value = t[0]; u.tB.value = t[1]; if (F.sky) { u.tSky.value = t[2]; u.uCloud.value = F.sky[1]; u.uUp.value.fromArray(F.sky[2]); } F.rows.forEach((r, i) => { (i ? u.uB : u.uA).value.set(r[1], r[2], r[3], r[4]); (i ? u.uBt : u.uAt).value.set(r[5], r[6], r[7]); }); u.uLow.value.fromArray(F.low || [-91, -90]); u.uGap.value.set(F.gap[0], F.gap[1], F.gap[5]); u.uGapC.value.set(F.gap[2], F.gap[3], F.gap[4]); this.ready = true; }, e => console.warn('far pictures', e));
  }
  /* once a picture, just before the world is drawn. air: the haze as it will be drawn. veil: the mist over the low sky, or nothing. Says whether it took the sky on */
  draw(cam, air, veil) {
    const on = this.ready && !!air, F = on && FAR[this.name], k = F && F.sky ? 1 : 0; this.balls[0].visible = on && !k; this.balls[1].visible = on && !!k; if (!on) return false;
    const u = this.u; u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uFog.value.copy(air); { /* by day the haze is bright enough: firs as bright as by night would stand there chalky white */ const q = F.rows[1], l = air.r * .3 + air.g * .59 + air.b * .11, k = q[8] ? Math.min(1, Math.max(0, (l - .11) / .14)) : 0; u.uBt.value.y = q[6] + ((q[8] || q[6]) - q[6]) * k * k * (3 - 2 * k); } u.uVeil.value.set(veil ? veil[0] : 0, veil ? veil[1] : 1); /* its colour alone, not how bright it is */ const L = this.sun ||= this.S.children.find(o => o.isDirectionalLight); if (L) { const x = L.position.x - L.target.position.x, z = L.position.z - L.target.position.z, l = Math.hypot(x, z) || 1, c = L.color, m = c.r * .3 + c.g * .59 + c.b * .11 || 1; u.uSun.value.set(x / l, F.side, z / l); u.uSunC.value.set(c.r / m, c.g / m, c.b / m); } u.uT.value = performance.now() / 1000 % 20000; return true;
  }
}
