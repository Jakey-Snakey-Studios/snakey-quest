/* THE LAST STEP: nothing leaves louder than the ceiling. Runs on the audio thread. It looks 3 ms ahead, so the gain is already down when the peak comes and no peak is cut flat. The gain needed over the next 3 ms (kept in a little queue of lows) is averaged over the same 3 ms: that is smooth, and never too late */
export class Limit {
  constructor(sr, ceil = .89, release = .09) { const n = this.n = Math.round(sr * .003); this.ceil = ceil; this.back = 1 - Math.exp(-1 / (sr * release)); this.buf = [new Float32Array(n), new Float32Array(n)]; this.box = new Float32Array(n).fill(1); this.sum = n; this.q = new Float32Array(n + 1); this.qt = new Float64Array(n + 1); this.h = 0; this.k = 0; this.i = 0; this.t = 0; this.g = 1; this.low = 1; }
  /* L and R in, the same length out. The sound comes out n samples late */
  run(L, R, A, B) {
    const { n, ceil, back, buf, box, q, qt } = this, m = n + 1; let { h, k, i, t, g, sum } = this, low = 1;
    for (let s = 0; s < L.length; s++, t++) {
      const l = L[s], r = R[s], p = Math.max(Math.abs(l), Math.abs(r)), need = p > ceil ? ceil / p : 1; g = Math.min(need, g + (1 - g) * back);
      while (k && q[(h + k - 1) % m] >= g) k--; q[(h + k) % m] = g; qt[(h + k) % m] = t; k++; while (qt[h] <= t - n) { h = (h + 1) % m; k--; }
      const v = q[h]; sum += v - box[i]; box[i] = v; const a = Math.min(1, sum / n); if (a < low) low = a; A[s] = buf[0][i] * a; B[s] = buf[1][i] * a; buf[0][i] = l; buf[1][i] = r; i = i + 1 === n ? 0 : i + 1;
    }
    this.h = h; this.k = k; this.i = i; this.t = t; this.g = g; this.low = low; /* adding and taking away for hours lets a little error grow: counted afresh now and then */ if (++this.c > 2000 || !this.c) { this.c = 1; sum = 0; for (let j = 0; j < n; j++) sum += box[j]; } this.sum = sum;
  }
}
if (typeof registerProcessor === 'function') { /* eslint-disable no-undef */
  registerProcessor('limit', class extends AudioWorkletProcessor {
    constructor() { super(); this.L = new Limit(sampleRate); }
    process(ins, outs) { const a = ins[0], o = outs[0]; if (!a.length) { if (!this.z) this.z = new Float32Array(o[0].length); this.L.run(this.z, this.z, o[0], o[1] || this.z.slice()); } else this.L.run(a[0], a[1] || a[0], o[0], o[1] || o[0]); return true; }
  });
}
