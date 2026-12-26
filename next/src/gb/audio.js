/* Real recordings only (Sonniss GDC bundles, CC0 Freesound, and the songs named in CREDITS.md). */
import { get as bytes } from './net.js';
/* No music at all for now: the game keeps its air, steps, blades and voices. Set this to false to bring songs back */
const NO_SONGS = true;
/* THE SONGS. To swap one, put the new mp3 in assets/music, change the name here, and add its credit line to CREDITS.md.
   vol: how loud, 0 to 1. loop: plays on without a break. rest: seconds of only air between plays, picked between the two. null: no song */
export const SONGS = {
  title: { song: 'aurea-carmina', vol: .7, loop: true },
  ending: { song: 'aurea-carmina', vol: .8, loop: true },
  town: { song: 'avec-soin', vol: .4, rest: [60, 120] },
  forest: { song: 'meditation-impromptu-01', vol: .36, rest: [60, 120] },
  village: { song: 'gymnopedie-no-1', vol: .36, rest: [70, 120] },
  pass: { song: 'meditation-impromptu-02', vol: .36, rest: [70, 120] },
  crypt: { song: 'cipher', vol: .36, rest: [60, 100] },
  fight: { song: 'mars_fight', vol: .4, loop: true },
  raid: { song: 'mars_fight', vol: .55, loop: true },
  boss: { song: 'mars_boss', vol: .62, loop: true },
  quiet: null };
/* THE AIR of each place. len: seconds in one turn of the loop; its files carry a little of the start again after the end, so the join is never heard */
const AIR = { town: { file: 'air_town', vol: .5, len: 28 }, forest: { file: 'forest', vol: .55 }, village: { file: 'air_village', vol: .5, len: 46 }, pass: { file: 'air_pass', vol: .6, len: 42 }, crypt: { file: 'air_crypt', vol: .7, len: 19.5 } }, LEN = {}; for (const k in AIR) LEN[AIR[k].file] = AIR[k].len;
/* no more than this many copies of one sound at once: the oldest makes way */
const COPIES = 5, voices = {};
let ctx, master, low, mus, dip, airG, B = {}; const last = {}, LOAD = {};
const BOOT = { deep: 3, draw: 3, roll: 3, plate: 3, cast: 3, fcast: 3, fhit: 3, icast: 3, ihit: 3, zcast: 3, zhit: 3, shatter: 2, swing: 3, chop: 3, flesh: 4, hitstone: 3, bstep: 3, zmoan: 3, zdie: 2, dgrowl: 2, droar: 2, hiss: 2, snap: 3, clang: 3 }, ONE = ['charge', 'nova', 'fblast', 'iblast', 'zblast', 'hurt', 'click', 'swish', 'ddie', 'burst', 'parry', 'pull', 'thump', 'drop', 'uimove', 'uiok', 'uiback'];
/* these never hold up the start: the first few come just after it, the rest with the place that needs them, or the first time one is asked for */
const MORE = { coin: 2, drink: 2, door: 2, roarbig: 2, atk_dead: 3, atk_beast: 3, atk_big: 2, atk_stone: 2, atk_spider: 2, die_stone: 2, die_big: 2, die_spider: 2, step_stone: 6, step_dirt: 6, step_snow: 6, creak: 3, page: 2, far_owl: 2, far_shutter: 2 }, SOLO = new Set(['win', 'bell', 'found', 'far_branch', 'far_rocks', 'far_gust', 'far_door', 'far_chain', 'far_hammer', 'far_dog']), SET = { ...BOOT, ...MORE };
const SOON = ['atk_dead', 'atk_beast', 'atk_big', 'die_big', 'coin', 'drink', 'win', 'door', 'page', 'found'], WITH = { town: ['step_stone', 'creak', 'roarbig'], forest: ['step_dirt', 'creak'], village: ['step_dirt', 'creak', 'bell', 'roarbig'], pass: ['step_snow', 'creak', 'roarbig', 'atk_stone', 'die_stone', 'atk_spider', 'die_spider'], crypt: ['step_stone', 'creak', 'roarbig', 'atk_spider', 'die_spider', 'bell'] };
const takes = k => SET[k] ? Array.from({ length: SET[k] }, (_, i) => k + (i + 1)) : [k], get = async n => ctx.decodeAudioData(await bytes('assets/sfx/' + n + '.mp3', 'arrayBuffer'));
/* one sound, fetched once. A failed one is tried again after a while, and is only silent until then */
const take = n => B[n] ? Promise.resolve(B[n]) : LOAD[n] ||= get(n).then(b => { B[n] = b; delete LOAD[n]; return b; }, () => { setTimeout(() => { delete LOAD[n]; }, 20000); return null; });
const more = async l => { for (const n of l.flatMap(takes)) await take(n); };
export async function initAudio(mute) {
  ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 6; c.attack.value = .002; c.release.value = .12; /* the last step turns busy fights down, so they never go over full scale */ const out = ctx.createGain(); out.gain.value = .66; master = ctx.createGain(); muted = mute; master.gain.value = mute ? 0 : vol0; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; master.connect(low).connect(c).connect(out).connect(ctx.destination);
  /* the songs have their own volume and are not muffled by slow motion, but share the last step, so a hard hit still stands above them */
  airG = ctx.createGain(); airG.connect(master); mus = ctx.createGain(); mus.gain.value = mute ? 0 : mus0; dip = ctx.createGain(); dip.connect(mus).connect(c); D = [deck(), deck()]; ctx.onstatechange = () => { if (ctx.state === 'running' && due && !held) sing(); };
  await Promise.all(ONE.concat(...Object.keys(BOOT).map(takes)).map(take)); /* one that does not come is only silent, and asked for again the next time it is wanted */ more(SOON);
}
/* slow motion muffles the world. k: 1 = normal speed, lower = slower */
let slowK = 1; export const slowSound = k => { if (!ctx || Math.abs(k - slowK) < .04) return; slowK = k; low.frequency.setTargetAtTime(k > .95 ? 20000 : 700 + 5200 * k, ctx.currentTime, .05); };
/* how loud, 0 to 1, remembered. No number: just tell */
let muted = false, vol0 = .8; try { const v = parseFloat(localStorage.getItem('sq-volume')); if (v >= 0 && v <= 1) vol0 = v; } catch { /* private window */ }
export const volume = v => { if (typeof v !== 'number') return vol0; vol0 = v; if (master && !muted) master.gain.setTargetAtTime(v, ctx.currentTime, .03); try { localStorage.setItem('sq-volume', String(v)); } catch { /* private window */ } return v; };
export const resume = () => ctx?.resume();
/* the browser keeps sound off until a click or a key, and a controller button does not count */
export const silent = () => !!ctx && ctx.state !== 'running';
for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, () => { if (silent()) resume(); }, true);
/* pan is -1..1 across the screen; gap stops the same sound stacking up */
export function play(name, vol = 1, { pan = 0, rate = 1, vary = .05, gap = 0, delay = 0 } = {}) {
  if (NO_SONGS && name === 'win') return; /* the little tune for a prize is music too */

  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (gap && t - (last[name] || 0) < gap) return; last[name] = t;
  let k = name; if (SET[name]) { do k = name + (1 + (Math.random() * SET[name] | 0)); while (k === last['_' + name] && SET[name] > 1); last['_' + name] = k; } const b = B[k]; if (!b) { if (SET[name] || SOLO.has(name) || ONE.includes(name)) take(k); return; }
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * 2 * vary); g.gain.value = vol; p.pan.value = Math.max(-.8, Math.min(.8, pan)); s.connect(g).connect(p).connect(master); s.start(t + delay);
  const l = voices[name] ||= []; if (l.length >= COPIES) { const o = l.shift(); o.g.gain.setTargetAtTime(0, t, .012); o.s.stop(t + .06); } const v = { s, g }; l.push(v); s.onended = () => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); }; return s;
}
const ramp = (g, v, secs) => { const p = g.gain, t = ctx.currentTime, now = p.value; p.cancelScheduledValues(t); p.setValueAtTime(now, t); p.linearRampToValueAtTime(v, t + secs); };
/* one looping background recording per area, fetched on the way in; null for none */
let air = null, airN = null;
export async function ambience(name, vol = .5) {
  if (!ctx) return; if (name === airN) { if (air && air.vol !== vol) ramp(air.g, air.vol = vol, 1); return; } if (air) { ramp(air.g, 0, 1); air.s.stop(ctx.currentTime + 1.1); air = null; } if (airN) delete B[airN]; /* only the one being heard is kept: they are big once unpacked */ airN = name; if (!name) return;
  const b = await take(name); if (!b) { /* it did not come: asked for again once take() allows it */ if (airN === name) { airN = null; setTimeout(() => { if (!airN) ambience(name, vol); }, 21000); } return; } if (airN !== name || air) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; if (LEN[name]) { s.loopStart = .1; s.loopEnd = .1 + LEN[name]; } g.gain.value = 0; s.connect(g).connect(airG); s.start(); ramp(g, vol, 2); air = { s, g, vol };
}
/* he has come to a place: its air, and the voices of what lives there */
export function place(name) { const a = AIR[name]; ambience(a ? a.file : null, a?.vol); if (ctx && WITH[name]) more(WITH[name]); }

/* THE MUSIC. Two players that cross over. A song is only fetched when it is about to be heard */
const FADE = 2.5, spot = {}, calm = {}; let D = null, live = null, want = 'quiet', timer = 0, due = false, held = false, paused = false, low0 = false, mus0 = .6; try { const v = parseFloat(localStorage.getItem('sq-music')); if (v >= 0 && v <= 1) mus0 = v; } catch { /* private window */ }
function deck() {
  const el = new Audio(), g = ctx.createGain(), d = { el, g, song: '', w: null, off: 0, until: 0, nap: 0 }; el.preload = 'none'; g.gain.value = 0; ctx.createMediaElementSource(el).connect(g).connect(dip);
  el.addEventListener('ended', () => { if (d !== live) return; live = null; g.gain.cancelScheduledValues(0); g.gain.value = 0; spot[d.song] = 0; if (d.w.rest) { const s = d.w.rest[0] + Math.random() * (d.w.rest[1] - d.w.rest[0]); calm[d.song] = performance.now() + s * 1000; after(s); } else after(0); });
  el.addEventListener('timeupdate', () => { if (d === live && !held && !timer && d.w.loop && el.duration - el.currentTime < FADE + .3) sing(); }); return d;
}
const after = s => { clearTimeout(timer); timer = setTimeout(sing, s * 1000); };
/* fade a player out, remembering where an exploring song was */
function rest(d) { if (d.w.rest && !d.el.ended) spot[d.song] = d.el.currentTime; clearTimeout(d.nap); clearTimeout(d.off); ramp(d.g, 0, FADE); d.until = performance.now() + FADE * 1000; d.off = setTimeout(() => { d.off = 0; d.el.pause(); }, FADE * 1000 + 80); }
/* start the song that is wanted now on the free player, and let the other one go */
function sing() {
  if (NO_SONGS) return;
  clearTimeout(timer); timer = 0; due = false; const w = SONGS[want]; if (!w || !D) return; if (held || silent()) { due = true; return; }
  const d = D.find(x => x !== live && !x.off); if (!d) { const n = Math.min(...D.filter(x => x !== live).map(x => x.until)); return after(Math.max(.1, (n - performance.now()) / 1000 + .12)); }
  if (d.song !== w.song) { d.el.src = 'assets/music/' + w.song + '.mp3'; d.song = w.song; } d.el.currentTime = w.rest && spot[w.song] || 0; const old = live; live = d; d.w = w; ramp(d.g, w.vol, FADE); if (old) rest(old);
  d.el.play().catch(() => { if (live !== d || held) return; live = null; after(20); }); /* no file or no network: the game goes on without it, and asks again later */
}
/* which moment it is: a name from SONGS. Safe to call every frame */
export function music(state) {
  if (state === want || !(state in SONGS)) return; want = state; if (!ctx) return; const w = SONGS[state]; clearTimeout(timer); timer = 0; due = false; airK = NO_SONGS ? 1 : state === 'boss' || state === 'raid' || state === 'fight' ? .5 : 1; mix(1.5, true);
  if (live && w && live.song === w.song) { live.w = w; if (!held) ramp(live.g, w.vol, FADE); return; } if (live) { rest(live); live = null; } if (w) { const s = w.rest ? ((calm[w.song] || 0) - performance.now()) / 1000 : 0; if (s > 0) after(s); else sing(); }
}
/* how far the songs and the air are turned down, and why. duck: a page, an execution or a scene. talk: somebody speaks while he plays, about 4 dB. lull: nearly nothing, just before a boss comes. All three are safe to call every frame, and the lowest wins */
let talk0 = false, lull0 = false, airK = 1; const TALK = .63, HUSH = .06;
function mix(secs, airOnly) { if (!airOnly) ramp(dip, Math.min(low0 ? .35 : 1, talk0 ? TALK : 1, lull0 ? HUSH : 1), secs); ramp(airG, airK * (lull0 ? .2 : talk0 ? TALK : 1), secs); }
export function duck(on) { on = !!on; if (on === low0 || !ctx) return; low0 = on; mix(on ? .35 : 1.2); }
export function talk(on) { on = !!on; if (on === talk0 || !ctx) return; talk0 = on; mix(on ? .3 : 1.4); }
export function lull(on) { on = !!on; if (on === lull0 || !ctx) return; lull0 = on; mix(on ? 1 : .5); }
/* HIS STEPS. He counts them himself (P.steps, one for each foot that lands), so this only has to notice a new one. Every place has one kind of ground; nothing he can stand on is wood. Safe to call every frame */
const UNDER = { town: 'step_stone', crypt: 'step_stone', forest: 'step_dirt', village: 'step_dirt', pass: 'step_snow' }; let trod = 0, side = 1, plates = 5;
export function tread(P, area) {
  const n = P.steps; if (n === trod) return; const fell = n > trod; trod = n; const on = UNDER[area]; if (!fell || !on || !ctx) return;
  const run = Math.min(1, Math.hypot(P.lx, P.lz) / 4.8), low = SONGS[want]?.loop ? .7 : 1; side = -side; play(on, (.2 + .3 * run) * low, { pan: side * .06, rate: 1.06 - .08 * run, vary: .07 });
  /* the plates of his armour, now and then, more often at a run */
  if (--plates <= 0) { plates = run > .7 ? 5 + Math.random() * 5 : 8 + Math.random() * 8; play('creak', (.12 + .2 * run) * low, { pan: -side * .05, vary: .1, delay: .05 }); }
}
/* FAR AWAY. Now and then something is heard a long way off: 40 to 120 quiet seconds apart. calm: nobody is near who wants a fight. While somebody speaks, or a page or a scene is up, the time stands still. Safe to call every frame */
const FAR = { town: ['far_hammer', 'far_dog'], forest: ['far_owl', 'far_branch'], village: ['far_shutter'], pass: ['far_rocks', 'far_gust'], crypt: ['far_door', 'far_chain'] }; let farT = 40 + Math.random() * 40, farN = '', farW = '';
export function faraway(dt, calm) {
  const l = FAR[want]; if (!l || !calm || !ctx || held || talk0 || low0 || lull0 || silent() || (farT -= dt) > 0) return;
  /* fetched the first time it is wanted, and heard as soon as it is here. Not the same one twice when there is another */
  if (!l.includes(farN)) { const i = Math.random() * l.length | 0; farN = l[l[i] === farW ? (i + 1) % l.length : i]; } if (!takes(farN).every(k => B[k])) { more([farN]); farT = 3; return; }
  play(farN, .35 + Math.random() * .2, { pan: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .4), vary: .06 }); farW = farN; farN = ''; farT = 40 + Math.random() * 80;
}
/* how loud the songs are, 0 to 1, remembered. No number: just tell */
export const setMusic = NO_SONGS ? null : v => { if (typeof v !== 'number') return mus0; mus0 = v; if (mus && !muted) mus.gain.setTargetAtTime(v, ctx.currentTime, .03); try { localStorage.setItem('sq-music', String(v)); } catch { /* private window */ } return v; };
/* the songs stop on the pause screen, and everything stops while the page is hidden */
function hold() { const h = paused || document.hidden; if (h === held || !ctx) return; held = h; const d = live; if (h) { if (d) { ramp(d.g, 0, .3); clearTimeout(d.nap); d.nap = setTimeout(() => d.el.pause(), 350); } } else if (d) { clearTimeout(d.nap); d.el.play().catch(() => { if (live !== d || held) return; live = null; after(2); }); ramp(d.g, d.w.vol, .8); } else if (due) sing(); }
export const pauseMusic = on => { on = !!on; if (on !== paused) { paused = on; hold(); } };
let slept = false; document.addEventListener?.('visibilitychange', () => { if (!ctx) return; if (document.hidden) { if (ctx.state === 'running') { slept = true; ctx.suspend(); } for (const d of D || []) d.el.pause(); hold(); } else { if (slept) { slept = false; ctx.resume(); } hold(); } });
/* for the tests: what should be heard now */
export const heardNow = () => ({ state: want, song: SONGS[want]?.song || null, playing: live ? live.song : null, at: live ? live.el.currentTime : 0, players: D ? D.filter(d => !d.el.paused).length : 0, loud: D ? D.map(d => +d.g.gain.value.toFixed(3)) : [], air: airN, airOn: !!air, held, far: farN || farW, farIn: farT, steps: trod });
