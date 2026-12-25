/* Whatever stands between the lens and Jakey thins out into fine dots, so he can always be seen. One shader change for every tree, rock, wall and snake; the pictures stay solid, so nothing has to be sorted */
import * as THREE from 'three';
export const see = { hero: { value: new THREE.Vector3(0, 0, -4) }, wind: { value: 0 }, wide: { value: 0 }, foe: { value: new THREE.Vector3(0, 0, -4) }, foeR: { value: 0 } }; let last = 0;
/* once a frame: where he is, as the lens sees it */
export const seeFrom = (cam, p, t, walls, foe) => {
  /* in an execution the foe is kept in view as well. foeR = how wide the opening is, 0 = off */
  see.foeR.value = foe ? foe.K.big ? 1.7 : 1 : 0; if (foe) see.foe.value.set(foe.pos.x, (foe.y || 0) + (foe.state === 'down' || foe.state === 'dead' ? .4 : foe.K.tall * .5), foe.pos.z).applyMatrix4(cam.matrixWorldInverse);
  see.hero.value.set(p.x, .85 + (p.y || 0), p.z).applyMatrix4(cam.matrixWorldInverse); see.wind.value = t;
  /* a whole wall between them: open it right up, so the fight round him shows too */
  const o = cam.position, dx = p.x - o.x, dz = p.z - o.z; let hit = 0; if (walls) for (const b of walls) { const a = (b.x0 - o.x) / dx, c = (b.x1 - o.x) / dx, e = (b.z0 - o.z) / dz, f = (b.z1 - o.z) / dz, n = Math.max(Math.min(a, c), Math.min(e, f), 0), q = Math.min(Math.max(a, c), Math.max(e, f), 1); if (n < q && o.y + (.3 - o.y) * q < b.h - .1) { hit = 1; break; } }
  const k = Math.min(.1, Math.max(0, t - last)) * 5; last = t; see.wide.value = hit ? Math.min(1, see.wide.value + k) : Math.max(0, see.wide.value - k);
};
const DOT = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))';
/* a foe between the lens and him thins out as well, but never all the way, and never in an execution */
const CUTFOE = `if (uFoeR <= 0.) { vec3 sp = -vViewPosition; float sl = length(uHeroV), sa = dot(sp, uHeroV) / sl; if (sa < sl - .55) { float sk = max(.42, smoothstep(.4, .95, length(sp - uHeroV * sa / sl))); if (sk < .98 && ${DOT} > sk) discard; } }
#include <clipping_planes_fragment>`;
const CUT = wide => `{ vec3 sp = -vViewPosition; float sl = length(uHeroV), sa = dot(sp, uHeroV) / sl; if (sa < sl - .55) { float so = length(sp - uHeroV * sa / sl), sk = smoothstep(.45, 1.05, so${wide ? ' / (1. + uWide * uWide * 7.)' : ''}); if (sk < .98 && ${DOT} > sk) discard; } if (uFoeR > 0.) { float fl = length(uFoeV), fa = dot(sp, uFoeV) / fl; if (fa < fl - .55 * uFoeR) { float fo = length(sp - uFoeV * fa / fl), fk = smoothstep(.45, 1.05, fo / uFoeR); if (fk < .98 && ${DOT} > fk) discard; } } }
#include <clipping_planes_fragment>`;
/* o.wide: a wall, which opens right up. o.lod: 1 = the near version of a tree, -1 = the far one; they change over in fine dots between LOD[0] and LOD[1] metres. o.sway: metres the needles move in the wind. o.vert, o.frag: more shader changes as [what, with] pairs */
export const LOD = [21, 28];
export function thinOut(m, o = {}) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => {
    was?.call(m, sh, r); sh.uniforms.uHeroV = see.hero; sh.uniforms.uWind = see.wind; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uHeroV; uniform vec3 uFoeV; uniform float uFoeR; uniform float uWide;${o.lod ? ' varying float vLod;' : ''}`).replace('#include <clipping_planes_fragment>', (o.lod ? `if (${DOT} ${o.lod > 0 ? '<' : '>='} vLod) discard;\n` : '') + (o.foe ? CUTFOE : CUT(o.wide))); sh.uniforms.uWide = see.wide; sh.uniforms.uFoeV = see.foe; sh.uniforms.uFoeR = see.foeR;
    if (o.lod) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLod;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vLod = smoothstep(${LOD[0]}., ${LOD[1]}., distance((modelMatrix * instanceMatrix[3]).xz, cameraPosition.xz));`);
    if (o.sway) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wq = instanceMatrix[3].xyz; float wh = min(position.y, 8.) * ${o.sway.toFixed(4)}; transformed.x += wh * (sin(uWind * 1.1 + wq.x * .4 + position.y * .35) + .4 * sin(uWind * 2.7 + position.x * 1.7 + wq.z)); transformed.z += wh * .7 * sin(uWind * .9 + wq.z * .5 + position.z * .8); }`);
  }; m.customProgramCacheKey = () => 'see' + (o.sway || 0) + (o.lod || 0) + (o.wide ? 'w' : '') + (o.foe ? 'f' : '') + (o.key || ''); return m;
}
