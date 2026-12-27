/* The move library: every extra clip in one small file (tools/pack_moves.py), made for Jakey's skeleton and turned onto a foe's as it loads. */
import * as THREE from 'three';
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), M = new THREE.Matrix4(), s0 = V(), p0 = V();
/* Jakey's bones, each with the one it hangs from and the one it points at. A foe's are the same with mixamorig_ in front */
const TREE = [['Hips', null, null], ['Spine', 'Hips', null], ['Spine1', 'Spine', null], ['Spine2', 'Spine1', null], ['neck', 'Spine2', null], ['Head', 'neck', null],
  ...['Left', 'Right'].flatMap(s => [[s + 'Shoulder', 'Spine2', s + 'Arm'], [s + 'Arm', s + 'Shoulder', s + 'ForeArm'], [s + 'ForeArm', s + 'Arm', s + 'Hand'], [s + 'Hand', s + 'ForeArm', null], [s + 'UpLeg', 'Hips', s + 'Leg'], [s + 'Leg', s + 'UpLeg', s + 'Foot'], [s + 'Foot', s + 'Leg', null], [s + 'ToeBase', s + 'Foot', null]])];
const foeName = b => 'mixamorig_' + (b === 'neck' ? 'Neck' : b);
let L = null;
export const has = n => !!L?.clips[n];
/* the bones a clip has, each after the one it hangs from */ export const bones = () => L?.bones || [];
export const names = () => Object.keys(L?.clips || {});
/* read: gives the bytes of a file. The page uses fetch, the bones lab reads the disk */
export async function load(read) {
  const b = await read('assets/chars/moves.bin'), buf = b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b, n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); L = { ...h, d: new Int16Array(buf, 4 + n), at: Object.fromEntries(h.bones.map((k, i) => [k, i])), step: 3 + h.bones.length * 4 };
  L.restQ = {}; L.restP = {}; for (const k of h.bones) { const m = h.rest[k]; M.set(...m, 0, 0, 0, 1); const q = Q(), p = V(); M.decompose(p, q, s0); L.restQ[k] = q; L.restP[k] = p; } return L;
}
/* seconds between two pictures of a clip: a loop is written over its true length, so its last picture is its first */ const gap = n => L.clips[n][2] || 1 / L.fps, times = (n, d) => Float32Array.from({ length: n }, (_, i) => i * d), track = (o, n, i) => { const a = new Float32Array(n * 4), s = 3 + i * 4; for (let f = 0; f < n; f++) { const k = o + f * L.step + s; for (let c = 0; c < 4; c++) a[f * 4 + c] = L.d[k + c] / 32767; } return a; };
const hips = (o, n) => { const a = new Float32Array(n * 3); for (let f = 0; f < n; f++) for (let c = 0; c < 3; c++) a[f * 3 + c] = L.d[o + f * L.step + c] / 100; return a; };
/* a clip as Jakey plays it */
export function jakey(name) { const [o, n] = L.clips[name], t = times(n, gap(name)); return new THREE.AnimationClip(name, t[n - 1], [new THREE.VectorKeyframeTrack('Hips.position', t, hips(o, n)), ...L.bones.map((b, i) => new THREE.QuaternionKeyframeTrack(b + '.quaternion', t, track(o, n, i)))]); }
/* the same clip on a foe: every bone turns in the world as Jakey's does, from wherever its own rest pose has it. scene: the foe's model */
export function onto(scene, name, as = name, from = 0, to = 1e9) {
  if (!has(name)) return null; let sk; scene.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; }); scene.updateMatrixWorld(true); const R = scene.userData.rest ||= rest(scene, sk); if (!R) return null;
  const [o, all] = L.clips[name], d = gap(name), f0 = Math.min(all - 2, Math.round(from / d)), n = Math.min(all, Math.round(to / d) + 1) - f0, t = times(n, d), src = Object.fromEntries(TREE.map(([b]) => [b, track(o + f0 * L.step, n, L.at[b])])), out = Object.fromEntries(TREE.map(([b]) => [b, new Float32Array(n * 4)])), W = {}, T = {}, q = Q(), RIG = Q().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2); for (const [b] of TREE) { W[b] = Q(); T[b] = Q(); }
  for (let f = 0; f < n; f++) for (const [b, up] of TREE) { q.fromArray(src[b], f * 4); W[b].copy(up ? W[up] : RIG).multiply(q); const r = R[b]; if (!r) continue; T[b].copy(W[b]).multiply(r.back); q.copy(up ? T[up] : R.rig).invert().multiply(T[b]).normalize(); if (f && q.x * out[b][f * 4 - 4] + q.y * out[b][f * 4 - 3] + q.z * out[b][f * 4 - 2] + q.w * out[b][f * 4 - 1] < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(out[b], f * 4); }
  /* the hips travel as far as the longer or shorter legs would take them */
  const h = hips(o + f0 * L.step, n), k = R.tall, H = new Float32Array(n * 3); for (let f = 0; f < n; f++) { H[f * 3] = R.hip.x + (h[f * 3] - h[0]) * k; H[f * 3 + 1] = R.hip.y + (h[f * 3 + 1] - h[1]) * k; H[f * 3 + 2] = h[f * 3 + 2] * k; }
  return new THREE.AnimationClip(as, t[n - 1], [new THREE.VectorKeyframeTrack(foeName('Hips') + '.position', t, H), ...TREE.filter(([b]) => R[b]).map(([b]) => new THREE.QuaternionKeyframeTrack(foeName(b) + '.quaternion', t, out[b]))]);
}
/* what turns Jakey's bone into the foe's: undo his rest pose, line the limb up, put on the foe's own rest pose */
function rest(scene, sk) {
  const at = {}, R = {}; sk.bones.forEach((b, i) => { const q = Q(), p = V(); M.copy(sk.boneInverses[i]).invert().decompose(p, q, s0); at[b.name] = { q, p, b }; }); if (!at[foeName('Hips')] || !at[foeName('LeftArm')]) return null;
  for (const [b, , to] of TREE) { const a = at[foeName(b)]; if (!a) continue; const A = Q(); if (to) { const x = at[foeName(to)].p.clone().sub(a.p).normalize(), y = L.restP[to].clone().sub(L.restP[b]).normalize(); A.setFromUnitVectors(x, y); } R[b] = { back: L.restQ[b].clone().invert().multiply(A).multiply(a.q) }; }
  const h = at[foeName('Hips')].b, up = at[foeName('Hips')].p.y, foot = at[foeName('LeftToeBase')].p.y; R.rig = h.parent.getWorldQuaternion(Q()); R.hip = h.position.clone();
  /* measured in each skeleton's own units, hips to toes */ R.tall = Math.abs(h.position.z) / 66.2 * ((up - foot) / up) / ((L.restP.Hips.y - L.restP.LeftToeBase.y) / L.restP.Hips.y); return R;
}
/* how a clip carries him over the ground: metres from where it begins, at time t, from the track before it is held in place */
const PATH = {};
export function keep(clip, key = clip.name) { const t = clip.tracks.find(q => /Hips\.position$/.test(q.name)); if (!t || PATH[key]) return; const n = t.times.length, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = (t.values[i * 3] - t.values[0]) * .01; a[i * 2 + 1] = (t.values[i * 3 + 1] - t.values[1]) * .01; } PATH[key] = { t: t.times, a }; }
export function path(key, time, out = p0) { const p = PATH[key]; if (!p) return out.set(0, 0, 0); const T = p.t; let i = 0; if (T.length > 2) { const g = (T[T.length - 1] - T[0]) / (T.length - 1); i = Math.min(T.length - 2, Math.max(0, (time - T[0]) / g | 0)); while (i > 0 && T[i] > time) i--; while (i < T.length - 2 && T[i + 1] < time) i++; } const j = Math.min(i + 1, T.length - 1), u = j > i ? Math.min(1, Math.max(0, (time - T[i]) / (T[j] - T[i]))) : 0; return out.set(p.a[i * 2] + (p.a[j * 2] - p.a[i * 2]) * u, 0, p.a[i * 2 + 1] + (p.a[j * 2 + 1] - p.a[i * 2 + 1]) * u); }
