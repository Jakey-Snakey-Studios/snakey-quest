/* The paired kills: Jakey and the foe recorded together, 60 pictures a second, on one clock and round one spot. Made by tools/pair/bake.mjs out of the real clips, for each body in its own size.
   The stage: the foe stands at 0,0 and Jakey comes from -z, looking along +z. exec.js puts the stage down in the world.
     await load(read)            read: gives the bytes of a file, as in moves.js. Nothing breaks without it: exec.js then has no staged kills
     pick(file, name, tall)      the scene made for the size nearest to this one
     s.at(t)                     goes to a second. After it: s.jx s.jz s.jyaw (where Jakey stands), s.ex s.ez (where the foe stands), all on the stage
     s.put(body, B, G, F)        lays the pose of one of the two on its bones. body: 0 Jakey, 1 the foe */
import * as THREE from 'three';
let L = null, wait = null; const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = new THREE.Vector3(), m0 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3();
export const ready = () => !!L;
export const load = read => wait ||= read_(read || (f => fetch(f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }))).catch(e => { wait = null; throw e; });
async function read_(read) {
  const b = await read('assets/chars/pairs.bin'), u = b.buffer ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b), n = new DataView(u.buffer, u.byteOffset).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), z = new Uint8Array(await new Response(new Blob([u.subarray(4 + n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), W = h.words, d = new Int16Array(W);
  /* every column was written as steps: added up again, and turned so that one picture lies together */
  for (const s of h.scenes) for (let c = 0; c < s.w; c++) { let v = 0, o = s.o + c * s.k; for (let i = 0; i < s.k; i++, o++) { v = (v + (z[o] | z[W + o] << 8)) << 16 >> 16; d[s.o + i * s.w + c] = v; } }
  L = { ...h, d, jn: h.jakey.bones.length }; L.jq = new THREE.Quaternion(...h.jakey.hq); for (const f in h.bodies) h.bodies[f].q = new THREE.Quaternion(...h.bodies[f].hq); L.scenes = h.scenes.map(s => new Scene(s)); return L;
}
export const jakeys = () => L.jakey.bones, bones = file => L.bodies[file]?.bones, /* how thick the body is round each of those bones, metres in the size it was first made in */ thick = file => L.bodies[file]?.r;
export const list = file => L ? L.scenes.filter(s => s.file === file) : [];
export function pick(file, name, tall) { let got = null; if (L) for (const s of L.scenes) if (s.file === file && s.n === name && (!got || Math.abs(s.size - tall) < Math.abs(got.size - tall))) got = s; return got; }
class Scene {
  constructor(s) { Object.assign(this, s); this.kill = s.ev.find(e => /^(reap|kickoff|fell|plunge)$/.test(e.what)); this.first = s.ev.find(e => e.hit); this.eo = 6 + L.jakey.bones.length * 4; this.jx = this.jz = this.jyaw = this.ex = this.ez = 0; this.i = 0; this.u = 0; }
  at(t) { const x = Math.min(this.k - 1.001, Math.max(0, t * L.fps)), i = this.i = x | 0, u = this.u = x - i, a = this.o + i * this.w, b = a + this.w, D = L.d, m = 1 / L.m, e = this.eo; this.jx = (D[a] + (D[b] - D[a]) * u) * m; this.jz = (D[a + 1] + (D[b + 1] - D[a + 1]) * u) * m; this.jyaw = (D[a + 2] + (D[b + 2] - D[a + 2]) * u) * m; this.ex = (D[a + e] + (D[b + e] - D[a + e]) * u) * m; this.ez = (D[a + e + 1] + (D[b + e + 1] - D[a + e + 1]) * u) * m; return this; }
  /* where the hips are at that second, on the stage */
  hips(who, out) { const o = who ? this.eo + 2 : 3, a = this.o + this.i * this.w + o, b = a + this.w, D = L.d, u = this.u, m = 1 / L.m; return out.set((D[a] + (D[b] - D[a]) * u) * m, (D[a + 1] + (D[b + 1] - D[a + 1]) * u) * m, (D[a + 2] + (D[b + 2] - D[a + 2]) * u) * m); }
  /* B: the bones in the order of the file (a hole is left alone), the first of them the hips. S: the stage in the world: { x, y, z, yaw }. The place of the hips is worked out from wherever the body stands and leans now, so nothing else has to be put straight for it */
  put(who, B, S) {
    const D = L.d, u = this.u, o = this.o + this.i * this.w + (who ? this.eo + 5 : 6), w = this.w, H = B[0], T = H.parent; for (let b = 0; b < B.length; b++) { const q = B[b]; if (!q) continue; const a = o + b * 4, c = a + w; q0.set(D[a] + (D[c] - D[a]) * u, D[a + 1] + (D[c + 1] - D[a + 1]) * u, D[a + 2] + (D[c + 2] - D[a + 2]) * u, D[a + 3] + (D[c + 3] - D[a + 3]) * u).normalize(); q.quaternion.copy(q0); }
    T.updateWorldMatrix(true, false); T.matrixWorld.decompose(v0, q1, ONE); q2.setFromAxisAngle(UP, S.yaw).multiply(who ? L.bodies[this.file].q : L.jq).premultiply(q1.invert()); H.quaternion.premultiply(q2); this.hips(who, v0); const s = Math.sin(S.yaw), k = Math.cos(S.yaw), x = v0.x * k + v0.z * s, z = v0.z * k - v0.x * s; H.position.set(S.x + x, (S.y || 0) + v0.y, S.z + z).applyMatrix4(m0.copy(T.matrixWorld).invert());
  }
}
