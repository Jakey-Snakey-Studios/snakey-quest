/* Real recordings only (Sonniss GDC bundles, already cut for the studio's games). */
let ctx, master, low, B = {}; const last = {};
const SET = { cast: 3, swing: 3, chop: 3, flesh: 4, hitstone: 3, bstep: 3, zmoan: 3, zdie: 2, dgrowl: 2, droar: 2, hiss: 2, snap: 3, clang: 3 }, ONE = ['charge', 'nova', 'hurt', 'click', 'swish', 'ddie', 'burst', 'forest', 'parry', 'pull', 'thump', 'drop'];
export async function initAudio(mute) {
  ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 6; c.attack.value = .002; c.release.value = .12; master = ctx.createGain(); master.gain.value = mute ? 0 : .8; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; master.connect(low).connect(c).connect(ctx.destination);
  const names = ONE.concat(...Object.entries(SET).map(([k, n]) => Array.from({ length: n }, (_, i) => k + (i + 1)))); await Promise.all(names.map(async n => { B[n] = await ctx.decodeAudioData(await (await fetch('assets/sfx/' + n + '.mp3')).arrayBuffer()); }));
}
/* slow motion muffles the world. k: 1 = normal speed, lower = slower */
let slowK = 1; export const slowSound = k => { if (!ctx || Math.abs(k - slowK) < .04) return; slowK = k; low.frequency.setTargetAtTime(k > .95 ? 20000 : 700 + 5200 * k, ctx.currentTime, .05); };
export const resume = () => ctx?.resume();
/* the browser keeps sound off until a click or a key, and a controller button does not count */
export const silent = () => !!ctx && ctx.state !== 'running';
for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, () => { if (silent()) resume(); }, true);
/* pan is -1..1 across the screen; gap stops the same sound stacking up */
export function play(name, vol = 1, { pan = 0, rate = 1, vary = .05, gap = 0, delay = 0 } = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (gap && t - (last[name] || 0) < gap) return; last[name] = t;
  let k = name; if (SET[name]) { do k = name + (1 + (Math.random() * SET[name] | 0)); while (k === last['_' + name] && SET[name] > 1); last['_' + name] = k; } const b = B[k]; if (!b) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * 2 * vary); g.gain.value = vol; p.pan.value = Math.max(-.8, Math.min(.8, pan)); s.connect(g).connect(p).connect(master); s.start(t + delay); return s;
}
/* one looping background recording per area; null for none */
let air = null, airN = null; export function ambience(name, vol = .5) { if (name === airN) return; airN = name; const t = ctx?.currentTime || 0; if (air) { air.g.gain.linearRampToValueAtTime(0, t + 1); air.s.stop(t + 1.1); air = null; } if (!name || !B[name]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = B[name]; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 2); s.connect(g).connect(master); s.start(); air = { s, g }; }
