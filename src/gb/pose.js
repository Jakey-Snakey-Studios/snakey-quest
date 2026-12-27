/* Jakey's clips as plain numbers, and the arithmetic of poses: read a clip at any moment, mix some of them, lay one over part of another. No mixer: what is on the bones is exactly what was asked for.
   A take is one clip, every bone at even steps. Between two steps it runs along a curve, not a straight line, so a limb never changes speed with a jolt at 30 a second.
     body.bake(clip, loop)       a take. loop: its steady travel is taken out, the surge and sway of each stride stay in
     body.read(take, t, out)     the pose at t. A loop comes round, anything else stops at its ends
     body.fk(pose)               where every joint is, from the spot he stands on, looking along +z: body.at(name, out)
   Every take knows when each foot is down (take.down[0 left, 1 right], one for each step), how fast it covers the ground (take.v, m/s) and, for a loop, the moment in the middle of the left foot's stand (take.mid) */
import * as THREE from 'three';
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = new THREE.Vector3(), M = new THREE.Matrix4();
export class Body {
  /* bones: name to bone, in his rest pose. names: the ones the clips move, parents first. root: what he stands on */
  constructor(bones, names, root) {
    this.names = names; this.n = names.length; this.b0x = 0; /* the middle of him, side to side */ this.i = Object.fromEntries(names.map((b, i) => [b, i])); this.up = names.map(b => this.i[bones[b].parent?.name] ?? -1); this.off = names.map(b => bones[b].position.clone()); this.b = names.map(b => bones[b]); this.rest = names.map(b => bones[b].quaternion.clone());
    root.updateMatrixWorld(true); this.base = M.copy(root.matrixWorld).invert().multiply(bones.Hips.parent.matrixWorld).clone(); this.baseQ = new THREE.Quaternion(); this.base.decompose(v0, this.baseQ, new THREE.Vector3()); this.p = names.map(() => new THREE.Vector3()); this.w = names.map(() => new THREE.Quaternion()); this.takes = {}; this.t0 = this.pose(); this.t1 = this.pose();
  }
  pose() { return { q: new Float32Array(this.n * 4), h: new Float32Array(3) }; }
  bake(clip, loop = false, fps = 30) {
    const L = clip.duration, n = Math.max(2, Math.round(L * fps) + 1), dt = L / (n - 1), N = this.n, q = new Float32Array(n * N * 4), h = new Float32Array(n * 3), tr = Object.fromEntries(clip.tracks.map(t => [t.name, t]));
    for (let b = 0; b < N; b++) { const t = tr[this.names[b] + '.quaternion'], it = t?.createInterpolant(new Float32Array(4)); for (let f = 0; f < n; f++) { if (it) q0.fromArray(it.evaluate(Math.min(f * dt, t.times[t.times.length - 1]))).normalize(); else q0.copy(this.rest[b]); const o = (f * N + b) * 4; if (f && q0.x * q[o - N * 4] + q0.y * q[o - N * 4 + 1] + q0.z * q[o - N * 4 + 2] + q0.w * q[o - N * 4 + 3] < 0) q0.set(-q0.x, -q0.y, -q0.z, -q0.w); q0.toArray(q, o); } }
    const t = tr['Hips.position'], it = t.createInterpolant(new Float32Array(3)); for (let f = 0; f < n; f++) { const v = it.evaluate(Math.min(f * dt, t.times[t.times.length - 1])); h[f * 3] = v[0]; h[f * 3 + 1] = v[1]; h[f * 3 + 2] = v[2]; }
    const k = { name: clip.name, n, dt, dur: L, loop, q, h, go: [0, 0], v: 0, down: [new Uint8Array(n), new Uint8Array(n)] }; this.feet(k, h);
    /* on the spot from here on. A loop keeps its surge and sway, a single move is carried by the game along the clip's own path (moves.js path()) */
    const gx = (h[n * 3 - 3] - h[0]) / (n - 1), gy = (h[n * 3 - 2] - h[1]) / (n - 1), far = Math.hypot(h[0], h[1]) > 30 /* a long way is written from its middle */, x0 = far ? 0 : h[0], y0 = far ? 0 : h[1]; for (let f = 0; f < n; f++) { h[f * 3] = loop ? h[f * 3] - gx * f : x0; h[f * 3 + 1] = loop ? h[f * 3 + 1] - gy * f : y0; } if (loop) { let mx = 0, my = 0; for (let f = 0; f < n - 1; f++) { mx += h[f * 3]; my += h[f * 3 + 1]; } mx /= n - 1; my /= n - 1; for (let f = 0; f < n; f++) { h[f * 3] -= mx; h[f * 3 + 1] -= my; } }
    return this.takes[clip.name] = k;
  }
  /* when each foot is down, and how fast the ground goes by under it */
  feet(k, h) {
    const { n, dt } = k, P = this.t0, S = ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot'].map(b => this.i[b]), at = S.map(() => new Float32Array(n * 3)), s = this.base.getMaxScaleOnAxis();
    for (let f = 0; f < n; f++) { P.q.set(k.q.subarray(f * this.n * 4, (f + 1) * this.n * 4)); P.h.set(h.subarray(f * 3, f * 3 + 3)); this.fk(P); S.forEach((b, j) => this.p[b].toArray(at[j], f * 3)); }
    k.toe = at.slice(0, 2); const own = Math.hypot(h[n * 3 - 3] - h[0], h[n * 3 - 2] - h[1]) * s, low = at.map(a => { const l = []; for (let f = 0; f < n; f++) l.push(a[f * 3 + 1]); return l.sort((x, y) => x - y)[Math.floor(n * .04)]; }); k.go = [(h[n * 3 - 3] - h[0]) * s, (h[n * 3 - 2] - h[1]) * s];
    /* a loop run on the spot: its speed is that of a foot which is flat on the ground */ if (k.loop && own < .1) { const l = []; for (let j = 0; j < 2; j++) for (let f = 0; f < n - 1; f++) if (at[j][f * 3 + 1] < low[j] + .02 && at[j + 2][f * 3 + 1] < low[j + 2] + .05) l.push(-(at[j][f * 3 + 5] - at[j][f * 3 + 2]) / dt); l.sort((a, b) => a - b); k.v = Math.max(0, l.length ? l[l.length >> 1] : 0); } else k.v = own / k.dur;
    const gz = k.loop && own < .1 ? k.v : 0; for (let j = 0; j < 2; j++) for (let f = 0; f < n; f++) { const a = Math.max(0, f - 1), b = Math.min(n - 1, f + 1), T = (b - a) * dt, v = Math.hypot(at[j][b * 3] - at[j][a * 3], at[j][b * 3 + 2] - at[j][a * 3 + 2] + gz * T) / T; k.down[j][f] = at[j][f * 3 + 1] < low[j] + .035 && v < Math.max(.55, k.v * .3) ? 1 : 0; }
    if (k.loop) { /* the middle of the left foot's stand, round the loop */ let c = 0, d = 0; for (let f = 0; f < n - 1; f++) if (k.down[0][f]) { const a = f / (n - 1) * 6.28318; c += Math.cos(a); d += Math.sin(a); } k.mid = ((Math.atan2(d, c) / 6.28318) + 1) % 1; }
  }
  /* fingers that were recorded with a jolt: each step of theirs is the mean of the five round it */
  soothe(k, part = /^LeftHand./) { const N = this.n * 4, c = Float32Array.from(k.q); this.names.forEach((b, i) => { if (!part.test(b)) return; for (let f = 0; f < k.n; f++) { const o = f * N + i * 4; let l = 0; for (let a = 0; a < 4; a++) { let s = 0; for (let j = -2; j <= 2; j++) s += c[Math.min(k.n - 1, Math.max(0, f + j)) * N + i * 4 + a]; k.q[o + a] = s; l += s * s; } l = 1 / Math.sqrt(l); for (let a = 0; a < 4; a++) k.q[o + a] *= l; } }); return k; }
  /* a clip that turns him round: the turn is taken out of the hips and kept beside it (take.face, radians at each step), so the game turns him and the body does the rest */
  straight(k) {
    const P = this.t0, N = this.n * 4, a = this.i.LeftUpLeg, b = this.i.RightUpLeg, up = new THREE.Vector3(0, 1, 0), bi = this.baseQ.clone().invert(); k.face = new Float32Array(k.n); let was = 0, first = 0;
    for (let f = 0; f < k.n; f++) { P.q.set(k.q.subarray(f * N, f * N + N)); P.h.set(k.h.subarray(f * 3, f * 3 + 3)); this.fk(P); let w = Math.atan2(this.p[a].x - this.p[b].x, this.p[a].z - this.p[b].z) - Math.PI / 2; if (!f) first = w; w -= first; w += Math.round((was - w) / 6.283185) * 6.283185; was = k.face[f] = w; const o = f * N; q0.fromArray(k.q, o); q1.setFromAxisAngle(up, -w).multiply(this.baseQ).premultiply(bi).multiply(q0); if (f && q1.x * k.q[o - N] + q1.y * k.q[o - N + 1] + q1.z * k.q[o - N + 2] + q1.w * k.q[o - N + 3] < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q1.toArray(k.q, o); }
    return k;
  }
  /* the same take the other way round, as in a mirror: left does what right did. Every bone turns in the world, away from his rest pose, as its twin did. Only his arms move as they did, against his chest: the sword stays in his right hand */
  mirror(k, name = k.name + '~') {
    const N = this.n * 4, m = this.names.map((b, i) => this.i[/^Left/.test(b) ? b.replace(/^Left/, 'Right') : b.replace(/^Right/, 'Left')] ?? i), q = new Float32Array(k.q.length), h = Float32Array.from(k.h, (v, i) => i % 3 ? v : 2 * this.b0x - v), P = this.t0, W0 = this.names.map(() => new THREE.Quaternion()), W1 = this.names.map(() => new THREE.Quaternion()), rest = this.t1; this.rest.forEach((r, i) => r.toArray(rest.q, i * 4)); rest.h.fill(0); this.fk(rest); this.w.forEach((w, i) => W0[i].copy(w));
    for (let f = 0; f < k.n; f++) { P.q.set(k.q.subarray(f * N, f * N + N)); P.h.set(k.h.subarray(f * 3, f * 3 + 3)); this.fk(P); for (let i = 0; i < this.n; i++) { const j = m[i], o = f * N + i * 4; if (j === i && /^(Left|Right)/.test(this.names[i]) || /Shoulder|Arm|Hand/.test(this.names[i])) { for (let c = 0; c < 4; c++) q[o + c] = k.q[o + c]; W1[i].copy(W1[this.up[i]]).multiply(q0.fromArray(k.q, o)); continue; } q0.copy(this.w[j]).multiply(q1.copy(W0[j]).invert()); q0.set(q0.x, -q0.y, -q0.z, q0.w); W1[i].copy(q0).multiply(W0[i]); q0.copy(this.up[i] < 0 ? this.baseQ : W1[this.up[i]]).invert().multiply(W1[i]).normalize(); if (f && q0.x * q[o - N] + q0.y * q[o - N + 1] + q0.z * q[o - N + 2] + q0.w * q[o - N + 3] < 0) q0.set(-q0.x, -q0.y, -q0.z, -q0.w); q0.toArray(q, o); } }
    const flip = a => Float32Array.from(a, (v, i) => i % 3 ? v : -v); return this.takes[name] = { ...k, name, q, h, go: [-k.go[0], k.go[1]], down: [k.down[1], k.down[0]], toe: [flip(k.toe[1]), flip(k.toe[0])], face: k.face && k.face.map(v => -v) };
  }
  read(k, t, out) {
    const N = this.n * 4, m = k.n - 1, x = k.loop ? ((t / k.dur) % 1 + 1) % 1 * m : Math.min(m, Math.max(0, t / k.dt)), i = Math.min(m - 1, x | 0), u = x - i, a = i > 0 ? i - 1 : k.loop ? m - 1 : 0, d = i + 2 <= m ? i + 2 : k.loop ? 1 : m, u2 = u * u, u3 = u2 * u, w0 = (-u3 + 2 * u2 - u) * .5, w1 = (3 * u3 - 5 * u2 + 2) * .5, w2 = (-3 * u3 + 4 * u2 + u) * .5, w3 = (u3 - u2) * .5, Q = k.q, o = out.q, A = a * N, B = i * N, C = B + N, D = d * N;
    for (let j = 0; j < N; j += 4) { /* where a loop comes round a turn may be written the other way about */ const s0 = i > 0 ? 1 : Math.sign(Q[A + j] * Q[B + j] + Q[A + j + 1] * Q[B + j + 1] + Q[A + j + 2] * Q[B + j + 2] + Q[A + j + 3] * Q[B + j + 3]) || 1, s3 = i + 2 <= m ? 1 : Math.sign(Q[D + j] * Q[C + j] + Q[D + j + 1] * Q[C + j + 1] + Q[D + j + 2] * Q[C + j + 2] + Q[D + j + 3] * Q[C + j + 3]) || 1; let l = 0; for (let c = 0; c < 4; c++) { const v = Q[A + j + c] * w0 * s0 + Q[B + j + c] * w1 + Q[C + j + c] * w2 + Q[D + j + c] * w3 * s3; o[j + c] = v; l += v * v; } l = 1 / Math.sqrt(l); o[j] *= l; o[j + 1] *= l; o[j + 2] *= l; o[j + 3] *= l; }
    const H = k.h; for (let c = 0; c < 3; c++) out.h[c] = H[a * 3 + c] * w0 + H[i * 3 + c] * w1 + H[i * 3 + 3 + c] * w2 + H[d * 3 + c] * w3; return out;
  }
  zero(o) { o.q.fill(0); o.h.fill(0); return o; }
  /* mixing: zero(), add() each with its weight, then unit(). The weights should come to one */
  add(o, p, w) { const a = o.q, b = p.q; for (let j = 0; j < a.length; j += 4) { const s = a[j] * b[j] + a[j + 1] * b[j + 1] + a[j + 2] * b[j + 2] + a[j + 3] * b[j + 3] < 0 ? -w : w; a[j] += b[j] * s; a[j + 1] += b[j + 1] * s; a[j + 2] += b[j + 2] * s; a[j + 3] += b[j + 3] * s; } for (let c = 0; c < 3; c++) o.h[c] += p.h[c] * w; return o; }
  unit(o) { const a = o.q; for (let j = 0; j < a.length; j += 4) { const l = 1 / (Math.hypot(a[j], a[j + 1], a[j + 2], a[j + 3]) || 1); a[j] *= l; a[j + 1] *= l; a[j + 2] *= l; a[j + 3] *= l; } return o; }
  /* p laid over o, by so much. mask: how much of it each bone takes (null = all of him), hips: his height and sway too */
  over(o, p, w, mask = null, hips = true) { const a = o.q, b = p.q; for (let i = 0, j = 0; i < this.n; i++, j += 4) { const m = mask ? w * mask[i] : w; if (m < .0005) continue; const s = a[j] * b[j] + a[j + 1] * b[j + 1] + a[j + 2] * b[j + 2] + a[j + 3] * b[j + 3] < 0 ? -m : m, r = 1 - m; let l = 0; for (let c = 0; c < 4; c++) { a[j + c] = a[j + c] * r + b[j + c] * s; l += a[j + c] ** 2; } l = 1 / Math.sqrt(l); for (let c = 0; c < 4; c++) a[j + c] *= l; } if (hips) { const m = mask ? w * mask[0] : w; for (let c = 0; c < 3; c++) o.h[c] += (p.h[c] - o.h[c]) * m; } return o; }
  copy(o, p) { o.q.set(p.q); o.h.set(p.h); return o; }
  /* onto the real bones */
  put(o) { for (let i = 0; i < this.n; i++) this.b[i].quaternion.fromArray(o.q, i * 4); this.b[0].position.fromArray(o.h); }
  fk(o) { for (let i = 0; i < this.n; i++) { const u = this.up[i], w = this.w[i]; q1.fromArray(o.q, i * 4); if (u < 0) { this.p[i].fromArray(o.h).applyMatrix4(this.base); w.copy(this.baseQ).multiply(q1); } else { this.p[i].copy(this.off[i]).multiplyScalar(this.k ??= this.base.getMaxScaleOnAxis()).applyQuaternion(this.w[u]).add(this.p[u]); w.copy(this.w[u]).multiply(q1); } } return this; }
  at(name, out = new THREE.Vector3()) { return out.copy(this.p[this.i[name]]); }
}
