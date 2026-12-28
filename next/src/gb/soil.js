/* The ground of open country: what lies where (forest floor, trodden earth, leaf litter or snow, bare rock where it is steep) and the material that shows it. land.js makes the mesh and its heights and calls weigh() and soil(); nothing here moves a point or knows how the squares lie. What looks uneven on the flat is colour and light only: the ground he walks on stays at height 0 */
import * as THREE from 'three';
import { tex, noise2D } from '../ground.js';
import { OPT } from './input.js';
/* what tells one camp floor from the next, by its name: ash (fires, [x, z, how much smaller]), wet (damp hollows), leaf (blown leaves, not where there is snow) and slab (flat old stones in the earth), each [x, z, radius]. Colour and light only. The worn ways need no list: they follow the roads through the camp */
const FLOORS = {
  'West Camp': { ash: [[-42, 16, 0]], wet: [[-38.4, 12.6, 2.8]], leaf: [[-46.8, 19.6, 3.8]] }, 'East Camp': { ash: [[44, 21, 0]], wet: [[40.4, 17.6, 3.4], [47.6, 24.6, 2]], leaf: [[48.4, 17.4, 2.8]] },
  'North Camp': { ash: [[-31, -33, 0]], wet: [[-34, -36.8, 2.2]], leaf: [[-26.6, -36.6, 4.2], [-36, -30, 3.4]] }, 'The Ruins': { ash: [[16, -40, 0], [31, -53, 0]], wet: [[28.6, -44, 3.8]], leaf: [[17, -52, 4.4], [30, -38.4, 3.2]] },
  'The Graveyard': { ash: [[-41, 9.5, 0]], wet: [[-38.4, 4.4, 2.6]], leaf: [[-48, 5, 4.4], [-39.4, 14, 3]] }, 'The Mill': { ash: [[42, 6, 0]], wet: [[46.6, 3.2, 3.8]], leaf: [[38.8, .6, 3]] },
  'The Old Farm': { ash: [[-36, -40, 0]], wet: [[-40.6, -37.6, 3.8], [-32.8, -44.2, 2.4]], leaf: [[-33, -36.6, 3.2]] }, 'The Chapel': { ash: [[13.2, -57.6, .9], [21.6, -57.6, .9], [10.6, -42.6, .9], [25.2, -42.8, .9]], wet: [[22.6, -52, 3.2]], leaf: [[11, -49.6, 3.6], [24.4, -39.8, 3]], slab: [[17.4, -56, 5], [16.8, -50, 3.8], [15.8, -44, 3.6], [14.9, -38.6, 2.8]] },
  'The Ledge': { ash: [[36, 37, 0]], wet: [[31.8, 40, 3.4]] }, 'The Den': { ash: [[48, -3, 0]], wet: [[43.4, -4.8, 3.6], [50.8, 1.6, 2.2]] }, 'The High Shelf': { ash: [[-44, -15, 0]], wet: [[-47.6, -18.8, 2.6], [-39.8, -13.4, 2]] },
  'The Old Bridge': { ash: [[-3, -34.6, .9], [11, -34.6, .9], [-6, -60, .9], [14, -60, .9]], wet: [[-3, -50, 3.8], [10.6, -43, 2.8]], slab: [[4, -57.6, 5.2], [4.4, -51, 3.4], [3.2, -44.4, 3.4], [3, -38, 2.8]] },
};
/* writes the attribute aW of a ground mesh, for every point: how trodden it is, metres past the edge (below 0: where he can walk), and how much of a camp it is (no ruts there). at = { read, track, CAMPS } of the area. The points have to stand where they stay (x and z in metres) */
export function weigh(g, { read, track, CAMPS }) {
  const p = g.attributes.position, w = new Float32Array(p.count * 3), f = new Float32Array(p.count * 4), one = v => Math.min(1, Math.max(0, v));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = read(x, z); let camp = 0; for (const c of CAMPS) camp = Math.max(camp, 1 - one((Math.hypot(x - c.x, z - c.z) - (c.last ? 7 : 3.5)) / 4));
    let t = Math.max(camp, 1 - one((track(x, z) - .9) / 1.9)); if (z > 60 && Math.abs(x) < 5) t = Math.max(t, one((z - 60) / 5));
    /* past the way in the road runs on a little and is lost, instead of stopping dead at the edge */ const on = z > 70 && Math.abs(x) < 7 ? one(1.15 - (z - 70.6) / 10) * one((5.4 - Math.abs(x) - (z - 70.6) * .2) / 1.6) : 0;
    w.set([d > 0 ? Math.max(on, t * Math.max(0, 1 - d)) : t, Math.min(8, Math.max(-8, d)), camp], i * 3);
    /* metres to the nearest fire, metres to the middle of the nearest road, damp (above 0) or leaves (below), flat stones */ let ash = 8, wet = 0, slab = 0; if (d < 4) for (const c of CAMPS) { const q = FLOORS[c.name]; if (!q || Math.hypot(x - c.x, z - c.z) > 20) continue; const near = l => (l || []).reduce((a, [u, v, r]) => Math.max(a, 1 - Math.hypot(x - u, z - v) / r), 0), a = near(q.wet), b = near(q.leaf); ash = q.ash.reduce((m, [u, v, l]) => Math.min(m, Math.hypot(x - u, z - v) + l), ash); if (Math.max(a, b) > Math.abs(wet)) wet = a > b ? a : -b; slab = Math.max(slab, near(q.slab)); }
    f.set([ash, Math.min(4, track(x, z)), wet, slab], i * 4);
  }
  g.setAttribute('aW', new THREE.BufferAttribute(w, 3)); g.setAttribute('aC', new THREE.BufferAttribute(f, 4)); if (g.attributes.aS) gather(g, CAMPS);
}
/* Bare rock only in patches worth the name. The shader lets it out by steepness (aS) and by blots, and so a fleck of it could lie alone on smooth snow like a stain. Here the same sum is done for the whole area once all its tiles are in: what is not rock over a metre and a half on the plan (two and more along a slope), or belongs to a patch smaller than LEAST square metres, counts as level ground */
const waiting = new Map(), SNOWS = new WeakSet(), CELL = .5, LEAST = 9;
function gather(g, CAMPS) { if (!waiting.has(CAMPS)) { waiting.set(CAMPS, []); queueMicrotask(() => { const l = waiting.get(CAMPS); waiting.delete(CAMPS); whole(l, CAMPS); }); } waiting.get(CAMPS).push(g); }
function whole(tiles, CAMPS) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const g of tiles) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } }
  const W = Math.round((x1 - x0) / CELL) + 1, H = Math.round((z1 - z0) / CELL) + 1, n = W * H, S = new Float32Array(n).fill(-1), at = (g, i) => { const p = g.attributes.position.array; return Math.round((p[i * 3 + 2] - z0) / CELL) * W + Math.round((p[i * 3] - x0) / CELL); };
  for (const g of tiles) { const a = g.attributes.aS.array; for (let i = 0; i < a.length; i++) S[at(g, i)] = a[i]; }
  /* points left out of the wide squares: the middle of their neighbours */ for (let k = W + 1; k < n - W - 1; k++) if (S[k] < 0) { let v = 0, m = 0; for (const q of [k - 1, k + 1, k - W, k + W, k - W - 1, k - W + 1, k + W - 1, k + W + 1]) if (S[q] >= 0) { v += S[q]; m++; } if (m) S[k] = -v / m - 2; } for (let k = 0; k < n; k++) if (S[k] < 0) S[k] = S[k] < -2 ? -S[k] - 2 : 1;
  const snow = SNOWS.has(CAMPS), N = noise2D().image, NW = N.width, blot = (x, z) => { let v = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) v += N.data[(((Math.floor((z + b * .13) * .07 * NW) % NW + NW) % NW) * NW + (Math.floor((x + a * .13) * .07 * NW) % NW + NW) % NW) * 4 + 3]; return v / 6375; };
  const on = new Uint8Array(n), lim = (snow ? .70 : .62) + .07, fray = snow ? 1 : .2; for (let k = 0; k < n; k++) on[k] = S[k] < .9 && S[k] + (blot(x0 + k % W * CELL, z0 + (k / W | 0) * CELL) - .5) * fray < lim ? 1 : 0;
  /* three points by three, all of them rock: what no such square covers is a splinter */ const keep = new Uint8Array(n); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (on[k] && on[k - 1] && on[k + 1] && on[k - W] && on[k + W] && on[k - W - 1] && on[k - W + 1] && on[k + W - 1] && on[k + W + 1]) for (let b = -W; b <= W; b += W) keep[k + b - 1] = keep[k + b] = keep[k + b + 1] = 1; }
  for (let k = 0; k < n; k++) if (keep[k] === 1) { const l = [k]; keep[k] = 2; let size = 0; for (let h = 0; h < l.length; h++) { const c = l[h]; size += CELL * CELL / Math.max(.2, S[c]); for (const q of [c - 1, c + 1, c - W, c + W]) if (keep[q] === 1) { keep[q] = 2; l.push(q); } } if (size < LEAST) for (const c of l) keep[c] = 0; }
  /* one point wider and with a soft rim, so that where it is kept the edge stays the one the shader draws */ const wide = new Float32Array(n); for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { const k = j * W + i; let v = keep[k] ? 1 : 0; if (!v) { for (const q of [k - 1, k + 1, k - W, k + W, k - W - 1, k - W + 1, k + W - 1, k + W + 1]) if (keep[q]) v = 1; if (!v) for (const q of [k - 2, k + 2, k - 2 * W, k + 2 * W]) if (keep[q]) v = .5; } wide[k] = v; }
  for (const g of tiles) { const a = g.attributes.aS; for (let i = 0; i < a.count; i++) a.array[i] = 1 + (a.array[i] - 1) * wide[at(g, i)]; a.needsUpdate = true; }
}
const PARS = `#include <common>
varying vec3 vW, vP, vGN; varying float vS; varying vec4 vC; uniform sampler2D tFloorN, tDirt, tDirtN, tBank, tBankN, tRock, tRockN, tNz; uniform vec4 uSeg[ SEGS ]; uniform float uLow, uBank; uniform vec3 uRock, uRoad; uniform sampler2D tTrod;
#ifdef SLABS
uniform sampler2D tSlab;
#endif
#ifdef PAVED
uniform vec3 uPaved[ PAVED ];
#endif
vec3 gN; float gRough;
const mat2 TURN = mat2( .799, .602, -.602, .799 );
float lum( vec3 c ) { return dot( c, vec3( .2126, .7152, .0722 ) ); }
/* how the picture of a relief leans, as a slope in x and z of the ground */
vec2 lean( vec3 t ) { t = t * 2. - 1.; return t.xy / max( t.z, .4 ); }`;
/* what is read inside a branch is read with its own steps (textureGrad): the card cannot work them out there */
const LOOK = `
vec2 p = vP.xz; vec3 up = normalize( vGN ), px = dFdx( vP ), py = dFdy( vP ); bool rich = uLow < .5;
/* past about 25 m the small print is left out: nobody sees it, and it costs */
float close = 1. - smoothstep( 18., 26., length( vViewPosition ) );
/* blots of about 16 m, 4 m and 1 m */
vec4 nb = texture2D( tNz, p * .0153 ), nz = texture2D( tNz, p * .07 ), n2 = texture2D( tNz, p * .31 + .4 );
float foot = 0.;
#ifdef SOLES
foot = uFoot.x > .01 ? textureLod( tFoot, p / uFoot.y + .5, 0. ).r : 0.;
/* that map is seen from above: on a slope one spot of it would run up the bank as a smear, so earth and thaw only gather where it is nearly level */
foot *= smoothstep( .60, .88, up.y );
#ifdef SNOW
foot *= 1. - smoothstep( .3, 1.2, vW.y );
#endif
#endif
/* the road: two ruts where wheels go and a low verge outside them, along the middle of the tracks. They end at camps and where roads meet */
float rut = 0.; vec2 slope = ( nz.rb - .5 ) * .20 + ( n2.ra - .5 ) * .16;
if ( vW.x > .02 && vW.z < .98 ) { float near = 1e9, meet = 0.; vec2 q = vec2( 0. ); for ( int i = 0; i < SEGS; i ++ ) { vec2 a = p - uSeg[ i ].xy, e = uSeg[ i ].zw - uSeg[ i ].xy, r = a - e * clamp( dot( a, e ) / max( dot( e, e ), .01 ), 0., 1. ); float l = dot( r, r ); meet += 1. - smoothstep( 2., 9., l ); if ( l < near ) { near = l; q = r; } }
	float d = sqrt( near ), w = d + ( nz.g - .5 ) * .9 + ( n2.b - .5 ) * .18, open = ( 1. - vW.z ) * ( 1. - smoothstep( 2.1, 2.9, meet ) ) * smoothstep( .3, .55, nz.a * .6 + nb.a * .4 + .12 ), a = w - .75, b = w - 1.55;
	rut = exp( - a * a / .05 ) * open; float verge = exp( - b * b / .10 ) * open; slope -= q / max( d, .05 ) * ( rut * a * 2.2 - verge * b * 1.2 ); }
/* the forest floor, read twice so that the same twig never lies in a row, over a far coarser reading of itself */
vec3 fl = texture2D( map, p * .385 ).rgb; vec2 fT = lean( texture2D( tFloorN, p * .385 ).xyz );
if ( rich ) { vec3 f2 = texture2D( map, TURN * p * .317 + .37 ).rgb; float k = smoothstep( .42, .58, n2.b + ( lum( f2 ) - lum( fl ) ) * .9 ); fl = mix( fl, f2, k ); fT = mix( fT, lean( texture2D( tFloorN, TURN * p * .317 + .37 ).xyz ) * TURN, k ); fl *= .55 + .45 * lum( fl ) / .24; fl *= mix( vec3( 1. ), texture2D( map, TURN * p * .083, 3.5 ).rgb / vec3( .287, .245, .115 ), .6 ); }
float hF = lum( fl ), dry = smoothstep( .50, .70, nb.r ), moss = smoothstep( .50, .68, nb.g ) * ( 1. - dry ), damp = smoothstep( .50, .68, nb.b * .75 + nz.a * .25 );
fl = mix( fl, hF * vec3( 1.34, 1.02, .55 ), dry * .55 ); fl = mix( fl, hF * vec3( .70, .92, .34 ), moss * .55 ); fl *= 1. - .34 * damp;
#ifdef SNOW
fl = mix( fl, lum( fl ) * vec3( 1.16, .98, .70 ), .45 ); /* winter ground: more straw than moss */
#endif
gRough = mix( .96, .74, damp );
/* what lies on the banks */
const float BK = LITTER; vec3 bk = texture2D( tBank, TURN * p * BK ).rgb; vec2 bT = lean( texture2D( tBankN, TURN * p * BK ).xyz ) * TURN; vec3 bS = vec3( 0. ); vec2 side = pow( abs( up.xz ) + 1e-3, vec2( 4. ) ); side /= side.x + side.y;
/* on a steep bank it is read from the side, or it runs down in drips */
if ( rich && up.y < .82 && vW.y > 0. ) { const float S = BK; float k = 1. - smoothstep( .60, .82, up.y ); vec3 a = textureGrad( tBank, vP.zy * S, px.zy * S, py.zy * S ).rgb, b = textureGrad( tBank, vP.xy * S + .37, px.xy * S, py.xy * S ).rgb; bk = mix( bk, a * side.x + b * side.y, k ); bT *= 1. - k;
	if ( close > 0. ) { vec2 s = lean( textureGrad( tBankN, vP.zy * S, px.zy * S, py.zy * S ).xyz ), t = lean( textureGrad( tBankN, vP.xy * S + .37, px.xy * S, py.xy * S ).xyz ); bS = ( vec3( 0., s.y, s.x ) * side.x + vec3( t.x, t.y, 0. ) * side.y ) * k * close; } }
#ifdef SNOW
/* snow: deep on the banks. On the flat it stays off the grass (green blades on clean snow look like cut paper): only a torn, thawing strip at the foot of a bank (scraps beside the road were tried and looked like puddles). For more of it, snow and grass need one common rule in land.js */
float gM = smoothstep( -.35, .75, vW.y - .25 + ( nz.b - .5 ) * 1.6 + ( n2.g - .5 ) * 1.6 + ( .26 - hF ) * 2.4 - 3. * smoothstep( .15, .85, vW.x ) - foot * 1.2 ), low = 1. - smoothstep( -.2, 1.1, vW.y );
gM = max( gM, max( smoothstep( .5, 1.1, vW.y + ( n2.g - .5 ) * .8 ), 1. - smoothstep( .74, .92, up.y ) ) ); /* no floor up on the bank, nor on its first steep step */ gM *= mix( 1., .72 + .28 * smoothstep( .40, .62, n2.r ), low ); float melt = 4. * gM * ( 1. - gM ); fl *= 1. - .35 * melt;
bk *= uBank * mix( vec3( .80, .88, 1. ), vec3( 1. ), nz.r ) * mix( 1., .70, low ) * mix( vec3( 1. ), vec3( .80, .74, .66 ), melt * low ); bT *= mix( .8, 1.3, low ); float bR = .82;
#else
/* leaves: thick on the banks, and blown into drifts on the floor */
float gM = max( smoothstep( .3, .8, clamp( vW.y / 2.2, 0., 1. ) * .85 + ( nz.b - .5 ) * 1.1 + ( hF - .22 ) ), smoothstep( .56, .70, nb.a * .7 + n2.g * .3 ) * .75 ); /* twigs and old wood from the floor's own picture come through the leaves, by brightness and in patches of a few metres, or a bank looks like felt */ if ( rich ) { vec2 q = TURN * p * .235 + .19; vec3 b2 = texture2D( map, q ).rgb; float l2 = lum( b2 ), lb = lum( bk ), k = smoothstep( .38, .62, nz.b * .55 + n2.a * .45 + ( l2 - lb ) * 1.6 ) * smoothstep( .55, .80, up.y ); bk = mix( bk, l2 * vec3( 1.26, 1.0, .62 ), k ); bT = mix( bT * .7, lean( texture2D( tBankN, q ).xyz ) * TURN * 1.35, k ); bk *= .30 + .70 * mix( lb, l2, k ) / .24; /* brown against the blue light of the sky */ bk *= vec3( 1.15, .99, .70 ); }
bk *= uBank * mix( .60, 1.26, smoothstep( .36, .64, nz.g ) ); bk = mix( bk, lum( bk ) * vec3( .74, .96, .40 ), smoothstep( .52, .66, nz.a * .7 + n2.r * .3 ) * .6 ); float bR = .95;
#endif
vec3 col = mix( fl, bk, gM ); vec2 tl = mix( fT, bT, gM ); gRough = mix( gRough, bR, gM );
/* trodden earth. Its pale stones come through first, and it lies round the foot of everything that stands */
float walk = max( smoothstep( .2, .8, vW.x + ( n2.r - .5 ) * .55 + ( nz.g - .5 ) * .35 ), smoothstep( .25, .8, foot + ( n2.r - .5 ) * .6 ) * .9 ), gD = 0.;
#ifdef SNOW
walk *= smoothstep( .74, .92, up.y );
#endif
if ( walk > .01 ) { const float S = .36; vec3 di = textureGrad( tDirt, p * S, px.xz * S, py.xz * S ).rgb; float hD = clamp( lum( di ) * 9., 0., 1. ); gD = clamp( walk * 1.5 - .25 + ( hD - clamp( hF * 2.2, 0., 1. ) + .1 ) * 2.6 * walk * ( 1. - walk ), 0., 1. );
	vec3 earth = vec3( .150, .124, .096 ); if ( rich && close > 0. ) earth *= mix( vec3( 1. ), textureGrad( tDirt, TURN * p * .09, TURN * px.xz, TURN * py.xz ).rgb / vec3( .072, .042, .022 ), .30 * close );
	/* gravel in some places, smooth earth in others */ float loose = mix( .48, .74, smoothstep( .40, .66, nz.b * .6 + n2.r * .4 ) ) * ( 1. - .6 * rut ); vec3 grit = mix( earth, min( di * vec3( 2.05, 2.85, 3.9 ), .30 ), loose ) * uRoad * ( 1. - .28 * rut ) * ( 1. - .22 * damp ); float gR0 = mix( .96, .80, damp * .6 + rut * .4 );
	/* the floor of a camp: worn ways and trodden places of smooth earth, loose gravel between them, damp hollows, leaves blown together, and ash and burnt earth round the fires. All of it calm and wide, so that foes, blood and attack rings stay easy to read */
	if ( vW.z > .01 ) { float c = smoothstep( .05, .6, vW.z ), way = 1. - smoothstep( .7, 1.9, vC.y + ( nz.b - .5 ) * 2. + ( n2.r - .5 ) * .6 ), flat_ = max( way, smoothstep( .47, .58, nz.r * .6 + nb.g * .3 + n2.a * .1 ) ) * c; grit *= 1. - .16 * c;
		if ( flat_ > .01 ) { const float T = .23; vec3 tr = textureGrad( tTrod, TURN * p * T + .13, TURN * px.xz * T, TURN * py.xz * T ).rgb; grit = mix( grit, tr * vec3( 1.02, 1.22, 1.62 ) * mix( .98, 1.42, way ) * uRoad, flat_ * .92 ); loose = mix( loose, .22 + lum( tr ) * .8, flat_ ); }
		float wet = smoothstep( .16, .42, vC.z + ( nz.a - .5 ) * .7 + ( n2.b - .5 ) * .25 ) * step( .001, vC.z ), leaf = smoothstep( .22, .55, - vC.z + ( nz.g - .5 ) * .6 + ( n2.g - .5 ) * .7 ) * step( vC.z, -.001 );
		grit *= mix( vec3( 1. ), vec3( .50, .47, .45 ), wet ); loose *= 1. - .5 * wet; gR0 = mix( gR0, .80, wet );
#ifndef SNOW
		grit = mix( grit, bk * 1.1, leaf * .9 );
#endif
		float f = vC.x + ( nz.b - .5 ) * 1.3 + ( n2.g - .5 ) * .9, burnt = 1. - smoothstep( 2.4, 4.1, f ); if ( burnt > .001 ) { grit *= mix( vec3( 1. ), vec3( .32, .32, .34 ), burnt ); float ash = ( 1. - smoothstep( 1.9, 3.1, f ) ) * smoothstep( .38, .56, n2.r * .7 + nz.g * .3 ); grit = mix( grit, vec3( .245, .240, .235 ) * ( .65 + hD * .5 ), ash * .85 ); loose *= 1. - .4 * burnt; } }
	col = mix( col, grit, gD ); tl = mix( tl, lean( textureGrad( tDirtN, p * S, px.xz * S, py.xz * S ).xyz ) * ( .35 + loose ), gD ); gRough = mix( gRough, gR0, gD ); }
float bare = gM * SNOWY * ( 1. - gD ); col *= mix( mix( mix( .74, .84, gD ), 1.18, nz.r * .6 + n2.g * .4 ), 1., bare );
#ifdef SLABS
/* great flat stones sunk in the earth, some whole, some half grown over. The alpha of the picture is the way in from the rim of each stone */
if ( vC.w > .001 ) { const vec2 Q = vec2( .215, .43 ); vec4 st = textureGrad( tSlab, TURN * p * Q, TURN * px.xz * Q, TURN * py.xz * Q ); float lie = smoothstep( .10, .42, vC.w + ( nz.g - .5 ) * .8 + ( nb.r - .5 ) * .5 ), in_ = st.a + ( n2.g - .5 ) * .30 + ( nz.a - .5 ) * .2 - ( 1. - lie ) * .75, k = smoothstep( .47, .56, in_ );
	col *= 1. - .45 * smoothstep( .28, .47, in_ ) * ( 1. - k ); col = mix( col, mix( st.rgb * vec3( .76, .75, .72 ) * uRoad * mix( .8, 1.1, nz.r ), col, .14 + .5 * smoothstep( .50, .72, n2.b * .5 + nz.b * .5 ) ), k ); tl *= 1. - .85 * k; slope *= 1. - .6 * k; gRough = mix( gRough, .80, k ); bare *= 1. - k; }
#endif
#ifdef PAVED
/* paving with worn edges: earth and grass between the outer stones. It has the two picture places of the rock */
{ float pv = 0.; for ( int i = 0; i < PAVED; i ++ ) pv = max( pv, 1. - smoothstep( uPaved[ i ].z - 2.2, uPaved[ i ].z + .6, distance( p, uPaved[ i ].xy ) + ( nz.g - .5 ) * 3. + ( n2.r - .5 ) * 1.6 ) );
	if ( pv > .01 ) { const float S = .30; vec3 st = textureGrad( tRock, p * S, px.xz * S, py.xz * S ).rgb; float k = smoothstep( .25, .6, pv + ( lum( st ) - .2 ) * 1.2 * ( 1. - pv ) ); st *= vec3( .74, .78, .86 ) * mix( .7, 1.1, nz.g ); st = mix( st, vec3( .10, .082, .060 ), smoothstep( .45, .7, n2.b * .6 + nz.b * .4 ) * .55 ); col = mix( col, st, k ); tl = mix( tl, lean( textureGrad( tRockN, p * S, px.xz * S, py.xz * S ).xyz ), k ); gRough = mix( gRough, .82, k ); slope *= 1. - .7 * k; bare *= 1. - k; } }
#endif
gN = normalize( up + vec3( tl.x + slope.x, 0., tl.y + slope.y ) + bS * gM * ( 1. - gD ) );
#ifndef PAVED
/* bare rock where it is too steep for earth, read from the side so that it never smears */
/* sunk: the walls of a gorge that a road crosses. They lie inside the edge, so they would get the floor, read from above and drawn out into stripes */ float sunk = smoothstep( .1, .7, - vP.y ) * ( 1. - smoothstep( .80, .92, up.y ) );
/* vS: how steep it is, evened out over a metre (land.js). By the slope of each triangle the edge of the rock ran along the triangles, in saw teeth */
if ( ( vW.y > .1 || sunk > 0. ) && min( up.y, vS ) < .92 ) { /* where it breaks out goes by shapes of a metre and more (nw: the blots without their fine grain), or it looks like a spotted hide. The picture only frays the edge */ vec4 nw = textureLod( tNz, p * .07, 4.5 ); float gR = ( 1. - smoothstep( ROCKY, ROCKY + .14, vS + ( nw.a - .5 ) * FRAY + ( nz.b - .5 ) * .16 + ( n2.g - .5 ) * .10 ) ) * ( 1. - smoothstep( .86, .92, vS ) ) * smoothstep( .1, .6, vW.y ); gR = max( gR, sunk ); if ( gR > .01 ) { const float S = .135; float band = textureLod( tNz, vec2( ( p.x + p.y ) * .021, vP.y * .23 ), 1. ).b; vec3 rc, rN;
	if ( rich ) { vec2 w = side; vec3 a = textureGrad( tRock, vP.zy * S, px.zy * S, py.zy * S ).rgb, b = textureGrad( tRock, vP.xy * S + .37, px.xy * S, py.xy * S ).rgb; rc = a * w.x + b * w.y; rN = up; if ( close > 0. ) { vec2 s = lean( textureGrad( tRockN, vP.zy * S, px.zy * S, py.zy * S ).xyz ), t = lean( textureGrad( tRockN, vP.xy * S + .37, px.xy * S, py.xy * S ).xyz ); rN = normalize( up + ( vec3( 0., s.y, s.x ) * w.x + vec3( t.x, t.y, 0. ) * w.y ) * 1.1 * close ); } }
	if ( rich && close > 0. ) { /* the same picture once more, far finer, or it is a blur from close by */ const float F = S * 3.7; float fd = lum( side.x > side.y ? textureGrad( tRock, vP.zy * F + .21, px.zy * F, py.zy * F ).rgb : textureGrad( tRock, vP.xy * F + .63, px.xy * F, py.xy * F ).rgb ); rc *= mix( 1., clamp( fd / ROCKLUM, .45, 1.8 ), .6 * close ); }
	else if ( ! rich ) { rc = ( abs( up.x ) > abs( up.z ) ? textureGrad( tRock, vP.zy * S, px.zy * S, py.zy * S ) : textureGrad( tRock, vP.xy * S + .37, px.xy * S, py.xy * S ) ).rgb; rN = up; }
	/* the stone's own light and dark cut the edge, or a small patch of it looks like a stain */ gR = smoothstep( RIM, 1. - RIM * .8, gR + ( ( lum( rc ) - .16 ) * 12. + ( n2.g - .5 ) * 3.2 ) * gR * ( 1. - gR ) ); rc *= uRock * mix( .75, 1.25, band ) * mix( .88, 1.10, nw.r ) * ( 1. - .6 * smoothstep( .5, 6., - vP.y ) );
#ifdef SNOW
	/* snow keeps to whatever leans back far enough to hold it; past about 60 degrees next to none does */ gR *= 1. - .92 * smoothstep( .64, .78, mix( vS, rN.y, .25 ) + ( nw.a - .5 ) + ( band - .5 ) * .5 ) * smoothstep( .42, .68, vS );
#else
	/* and moss likewise */ rc = mix( rc, lum( rc ) * vec3( .86, .96, .34 ), smoothstep( .45, .75, rN.y * .5 + nz.b * .6 ) * .45 );
#endif
	col = mix( col, rc, gR ); gN = normalize( mix( gN, rN, gR ) ); gRough = mix( gRough, .86, gR ); bare = mix( bare, 1., gR ); } }
#endif
diffuseColor.rgb = col * mix( diffuseColor.rgb, vec3( 1. ), bare );`;
/* D: the plan of the area. L: metres that the picture coordinates of the mesh run over from 0 to 1. D.paved: [[x, z, radius]], paved patches (they take the place of the bare rock, so only for a place without cliffs) */
export function soil(D, L) {
  if (/snow/.test(D.bank?.[0] || '')) SNOWS.add(D.camps);
  const X = 'assets/tex/', snow = /snow/.test(D.bank?.[0] || ''), W = D.W?.length ? D.W : [[0, 1e4, 0, 1e4]], pave = D.paved?.length ? D.paved : null, u = (n, srgb) => ({ value: tex(X + n, srgb, 1) }), nor = u('forrest_ground_01_nor_gl_1k.jpg', false);
  const slabs = !!D.camps?.some(c => FLOORS[c.name]?.slab); const gm = new THREE.MeshStandardMaterial({ map: tex(X + 'forrest_ground_01_diff_1k.jpg', true, L / 2.6), roughness: .95, color: D.ground || 0xe6dccc });
  Object.assign(gm.defines, { ROCKLUM: '.16', SEGS: W.length, SNOWY: snow ? '1.' : '0.', ROCKY: snow ? '.70' : '.62', FRAY: snow ? '1.' : '.20', RIM: snow ? '.32' : '.40', LITTER: snow ? '.40' : '.27' }, snow && { SNOW: '' }, pave && { PAVED: pave.length }, slabs && { SLABS: '' });
  const more = { tFloorN: nor, tDirt: u('stony_dirt_path_diff_1k.jpg', true), tDirtN: u('stony_dirt_path_nor_gl_1k.jpg', false), tBank: snow ? u('snow_02_soft_1k.webp', true) : u('leafy_grass_litter_1k.webp', true), tBankN: snow ? u('snow_02_nor_gl_1k.webp', false) : nor, uBank: { value: snow ? .95 : .62 },
    tRock: pave ? u('PavingStones142_1K-JPG_Color.jpg', true) : u('rock_face_03_grey_1k.webp', true), tRockN: pave ? u('PavingStones142_1K-JPG_NormalGL.jpg', false) : u('rock_face_03_relief_1k.webp', false), uRock: { value: snow ? new THREE.Vector3(1.38, 1.35, 1.32) : new THREE.Vector3(.74, .62, .42) },
    /* trodden earth of the camps, and the flat stones of the chapel and the bridge */ tTrod: u('forest_ground_04_diff_1k.jpg', true), ...(slabs && { tSlab: u('camp_slabs.webp', true) }),
    /* the road, against the grass beside it: under a red sun it needs no help, under a pale, blue sky it does, or it looks like tar */ uRoad: { value: D.key === 'f' ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(1.46, 1.28, 1.04) }, tNz: { value: noise2D() }, uSeg: { value: W.map(q => new THREE.Vector4(q[0], q[1], q[2], q[3])) }, uPaved: { value: (pave || []).map(q => new THREE.Vector3(...q)) }, /* on Low: one reading of the floor, and rock from one side without its relief */ uLow: { get value() { return OPT.quality > 1 ? 1 : 0; } } };
  gm.onBeforeCompile = sh => { Object.assign(sh.uniforms, more); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aW; attribute vec4 aC; attribute float aS; varying vec3 vW, vP, vGN; varying float vS; varying vec4 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW; vC = aC; vS = aS; vP = position; vGN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', PARS).replace('#include <map_fragment>', LOOK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz );')
      /* the dark round the foot of things (light.js) is seen from above too: on a bank it keeps to where it is nearly level */ .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('smoothstep( 0., .3, dot( vNormal', 'smoothstep( .60, .88, dot( vNormal')); };
  gm.customProgramCacheKey = () => 'soil'; return gm;
}
