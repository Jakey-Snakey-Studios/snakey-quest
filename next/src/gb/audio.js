/* THE SOUND ENGINE: real recordings only (CREDITS.md). What each name means and how loud it is stands in sounds.js; docs/feel/sound-names.md is the page for callers. There are no songs.
   The way out: hero, voice, step, air, far and the room -> the slow-motion muffle -> volume -> limiter. hits and ui go straight to volume: a blow is never muffled, only the world around it. Most voices pass vox first, which steps back under his own blows. The songs: song ducking -> dips under blows -> their own volume -> limiter */
import { get as bytes } from './net.js';
/* NO MUSIC (Jacob, 26 December 2026: the music has to go). The songs and their player are kept in kept/, not shipped. The moments below are still told, for the sounds of a place and his steps */
const SONGS = { title: {}, ending: {}, town: {}, forest: {}, village: {}, pass: {}, crypt: {}, tension: {}, fight: { battle: true }, strong: { battle: true }, raid: { battle: true }, boss: { battle: true }, quiet: null };
import { SETS, OWN, LOUD, FIRST, PLACES, BUSES, ROOMS, make, say, impulse } from './sounds.js';

/* THE AIR of each place. len: seconds in one turn of the loop; its files carry a little of the start again after the end, so the join is never heard */
const AIR = { town: { file: 'air_town', vol: .72, len: 28 }, forest: { file: 'forest', vol: .64 }, village: { file: 'air_village', vol: .72, len: 46 }, pass: { file: 'air_pass', vol: .8, len: 42 }, crypt: { file: 'air_crypt', vol: .95, len: 19.5 } }, LEN = {}; for (const k in AIR) LEN[AIR[k].file] = AIR[k].len;
const UNDER = { town: 'stone', crypt: 'stone', forest: 'dirt', village: 'dirt', pass: 'snow' }, db = x => 10 ** (x / 20), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* no more sounds at once than this (one blow of three layers is one), and no more copies of one name. The least important, then the oldest, makes way */
const VOICES = 26, COPIES = 5; const live = [], last = {}, heard = {}, frame = { blow: -1 }, W = { ground: 'stone', t: 0 };
let ctx, master, low, vox, mus, songs, dip, side, airG, airSide; const bus = {}, B = {}, LOAD = {}, ear = { x: 0, z: 0, yaw: 0, on: false };

/* FILES. A sound is fetched once, unpacked, and looked at: front is where it can first be heard (packing puts a little silence before), peak where it is loudest */
const files = k => SETS[k] ? Array.from({ length: SETS[k] }, (_, i) => k + (i + 1)) : [k], get = async n => look(await ctx.decodeAudioData(await bytes('assets/sfx/' + n + '.mp3', 'arrayBuffer')));
function look(b) {
  /* E: with the lows taken off, for the front. Q: weighed the way an ear weighs loudness (nearly K: +4 dB over 1.5 kHz, nothing under 60 Hz), for the top. Weighing the top like the front made it lock on to a late rustle */
  const d = b.getChannelData(0), sr = b.sampleRate, n = Math.round(sr * .002), E = [], Q = [], a1 = 1 - Math.exp(-9425 / sr), a0 = 1 - Math.exp(-377 / sr); let y = 0, x0 = 0, l = 0, h = 0, top = 0, m = 0; for (let i = 0; i + n <= d.length; i += n) { let e = 0, q = 0; for (let j = i; j < i + n; j++) { const x = d[j]; y = .97 * (y + x - x0); x0 = x; e += y * y; l += a1 * (x - l); const k = x * 1.585 - l * .585; h += a0 * (k - h); q += (k - h) ** 2; } E.push(e); Q.push(q); if (e > top) top = e; }
  /* the loudest 30 ms */
  let s = 0, best = 0; for (let i = 0; i < Q.length; i++) { s += Q[i] - (i > 14 ? Q[i - 15] : 0); if (s > best) { best = s; m = i - 6.5; } } let f = 0; while (f < E.length && E[f] < top * .0004) f++; b.front = Math.max(0, f - 1) * .002; b.peak = Math.max(b.front, m * .002); return b;
}
const take = n => B[n] ? Promise.resolve(B[n]) : LOAD[n] ||= get(n).then(b => { B[n] = b; delete LOAD[n]; return b; }, () => { /* tried again after a while, and only silent until then */ setTimeout(() => { delete LOAD[n]; }, 20000); return null; });
/* the rest comes in behind the game, six at a time. now: put before what is already waiting */
const line = []; let busy = 0; function pump() { while (busy < 6 && line.length) { const n = line.shift(); if (B[n] || LOAD[n]) continue; busy++; take(n).then(() => { busy--; pump(); }); } } const more = (l, now) => { const a = l.flatMap(files).filter(n => !B[n]); if (now) line.unshift(...a); else line.push(...a); pump(); };
const named = l => Object.keys(SETS).filter(k => l.some(p => k === p || k.startsWith(p + '_') && p.startsWith('v_')));

/* two channels in, always: a single one would come out 3 dB lower than the same sound with no pan */
const panner = () => { const p = ctx.createStereoPanner(); p.channelCount = 2; p.channelCountMode = 'explicit'; return p; };
const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
export async function initAudio(mute) {
  ctx = new AudioContext({ latencyHint: 'interactive' }); muted = mute; const end = gain();
  /* the limiter runs on the audio thread. Where it cannot be had, a hard fast compressor stands in; that one lifts everything a little by itself, which the gain behind it takes back */
  try { await ctx.audioWorklet.addModule(new URL('./limiter.js', import.meta.url).href); end.connect(new AudioWorkletNode(ctx, 'limit', { outputChannelCount: [2] })).connect(ctx.destination); }
  catch { const c = ctx.createDynamicsCompressor(); c.threshold.value = -5; c.knee.value = 0; c.ratio.value = 20; c.attack.value = .001; c.release.value = .09; end.connect(c).connect(gain(.72)).connect(ctx.destination); }
  master = gain(mute ? 0 : vol0); master.connect(end); low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; low.Q.value = .5; low.connect(master);
  for (const k in BUSES) { const b = bus[k] = gain(db(BUSES[k].db)); if (k === 'air') { airSide = gain(); airG = gain(); airG.connect(airSide).connect(b); } b.connect(k === 'ui' || k === 'hits' ? master : low); } vox = gain(); vox.connect(bus.voice); roomIn = gain();
  songs = gain(); dip = gain(); side = gain(); mus = gain(mute ? 0 : mus0); songs.connect(dip).connect(side).connect(mus).connect(end); 
  if (place0) place(place0);
  /* one take of each first sound holds up the start; one that does not come is only silent */
  await Promise.all(FIRST.map(k => take(files(k)[0]))); more(FIRST, true); const late = new Set(Object.values(PLACES).flatMap(named)); more(Object.keys(SETS).filter(k => !FIRST.includes(k) && !late.has(k)));
}

/* THE ROOM he is in: two, so one can fade into the next */
let roomIn, roomN = '', hall = null; const IR = {};
export function room(name) {
  if (!ctx || name === roomN) return; roomN = name; const old = hall; hall = null; if (old) { ramp(old.g, 0, .8); setTimeout(() => { roomIn.disconnect(old.c); old.g.disconnect(); }, 900); } if (!ROOMS[name]) return;
  if (!IR[name]) { const [l, r] = impulse(name, ctx.sampleRate), b = IR[name] = ctx.createBuffer(2, l.length, ctx.sampleRate); b.copyToChannel(l, 0); b.copyToChannel(r, 1); } const c = ctx.createConvolver(); c.normalize = false; c.buffer = IR[name]; const g = gain(0); roomIn.connect(c).connect(g).connect(low); ramp(g, ROOMS[name].wet, .5); hall = { c, g };
}

/* slow motion muffles the world. k: 1 = normal speed, lower = slower. Safe every frame. A blow that lands in it opens the world again for .35 s (clearT), so what he does and the cry that answers it are heard whole, and then it closes slowly */
let slowK = 1, clearT = 0; export const slowSound = k => { if (!ctx || Math.abs(k - slowK) < .04) return; slowK = k; muffle(); };
function muffle() { const t = ctx.currentTime, p = low.frequency, shut = slowK > .95 ? 20000 : 1100 + 6200 * slowK; p.cancelScheduledValues(t); if (shut < 20000 && t < clearT) { p.setTargetAtTime(20000, t, .006); p.setTargetAtTime(shut, clearT, .12); } else p.setTargetAtTime(shut, t, .05); }
/* how loud, 0 to 1, remembered. No number: just tell */
let muted = false, vol0 = .8; try { const v = parseFloat(localStorage.getItem('sq-volume')); if (v >= 0 && v <= 1) vol0 = v; } catch { /* private window */ }
export const volume = v => { if (typeof v !== 'number') return vol0; vol0 = v; if (master && !muted) master.gain.setTargetAtTime(v, ctx.currentTime, .03); try { localStorage.setItem('sq-volume', String(v)); } catch { /* private window */ } return v; };
export const resume = () => ctx?.resume();
/* the browser keeps sound off until a click or a key, and a controller button does not count */
export const silent = () => !!ctx && ctx.state !== 'running';
for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, () => { if (silent()) resume(); }, true);

/* where he hears from, and which way the camera looks (its forward is sin yaw, cos yaw). Once a frame. tread() tells the place by itself, so without this only left and right are missing */
export function ears(x, z, yaw) { ear.x = x; ear.z = z; ear.yaw = yaw; ear.on = true; }
/* never the same take twice in a row, nor the one before that where there are four or more. Only of those that are here; the rest are asked for */
function choose(k) {
  const n = SETS[k]; if (n === undefined) return null; if (!n) { if (!B[k]) take(k); return B[k] || null; } const h = heard[k] ||= [0, 0]; let c = 0, at = 0, spare = 0;
  for (let i = 1; i <= n; i++) { if (!B[k + i]) continue; if (i === h[0] || i === h[1] && n > 3) { spare ||= i; continue; } if (Math.random() * ++c < 1) at = i; } at ||= spare; if (!at) { more([k], true); return null; } if (!c && n > 1) more([k], true); h[1] = h[0]; h[0] = at; return B[k + at];
}
const quit = (v, secs) => { const t = ctx.currentTime; if (v.end) return; v.end = true; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, secs / 4); for (const s of v.s) try { s.stop(t + secs); } catch { /* it had not started */ } const i = live.indexOf(v); if (i >= 0) live.splice(i, 1); };
function start(name, m, vol, o) {
  const t = ctx.currentTime, key = o.on ? name + o.on : name; if (o.gap && t - (last[key] ?? -9) < o.gap) return;
  /* where: pan, how far, how dull, how much of the room */
  let pan = clamp(o.pan || 0, -.85, .85), far = 0, k = 1; if (o.at) { const dx = o.at.x - ear.x, dz = o.at.z - ear.z, d = Math.hypot(dx, dz); far = Math.max(0, d - 2.5) * (m.near || 1); k = 1 / (1 + far / (m.bus === 'voice' ? 14 : 9)); /* a voice carries */ if (d > 60 || k * vol < .03) return; if (ear.on && d > .3) pan = clamp((dz * Math.sin(ear.yaw) - dx * Math.cos(ear.yaw)) / d * Math.min(1, d / 3) * .8, -.85, .85); }
  let same = 0, old = null; for (const v of live) if (v.name === name) { same++; old ||= v; } if (same >= COPIES) quit(old, .05); else if (live.length >= VOICES) { let w = null; for (const v of live) if (!w || v.pri < w.pri) w = v; if (w.pri > m.pri) return; quit(w, .05); }
  const v = { name, pri: m.pri, s: [], g: gain(k), k, dies: m.whole && !m.grand ? t + (o.delay || 0) : 0, end: false, stop: (s = .06) => quit(v, s) }, B0 = BUSES[m.bus]; let head = v.g, pk = 1; if (far > 2) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = Math.max(900, 17000 * Math.exp(-far / 13)); v.g.connect(f); head = f; } if (pan) { const p = panner(); p.pan.value = pan; head.connect(p); head = p; } head.connect(m.bus === 'voice' && !m.whole ? vox : bus[m.bus]);
  if (B0.room) { const s = gain(B0.room * (1 + Math.min(1.6, far / 9))); head.connect(s).connect(roomIn); }
  const tune = clamp(m.rate, .5, 2) * (1 + (Math.random() - .5) * 2 * m.vary), wait = o.delay || 0, aim = m.peak ? t + wait + Math.max(0, (o.hitIn ?? m.lead) - (m.ahead || 0)) : t + wait + Math.max(0, o.hitIn || 0);
  for (const l of m.l) {
    const b = choose(l.set); if (!b) continue; const s = ctx.createBufferSource(), g = gain(vol * db(l.db + m.db - ((OWN[l.set] ?? LOUD) - LOUD) + (Math.random() - .5) * 1.6)), rate = tune * (1 + (Math.random() - .5) * .03); s.buffer = b; s.playbackRate.value = rate; s.connect(g).connect(v.g);
    let at = aim + (l.delay || 0), from = b.front; if (m.peak && l.early === undefined) { at = aim - (b.peak - b.front) / rate; } else if (l.early !== undefined) at = t + wait + (m.peak ? Math.max(0, aim - t - wait - m.lead) + l.early * .5 : 0);
    if (at < t) { /* the blow is nearer than this sound's run-up: the front is skipped, softly */ from += (t - at) * rate; at = t; if (m.peak && from < b.duration) { const top = g.gain.value; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + Math.max(.012, Math.min(.05, (aim - t) * .5))); } } if (from >= b.duration) continue; s.start(at, from); v.s.push(s); pk = 0; s.onended = () => { if (--v.n === 0 && !v.end) { v.end = true; const i = live.indexOf(v); if (i >= 0) live.splice(i, 1); } };
  }
  if (pk) return; v.n = v.s.length; last[key] = t; live.push(v); if (m.hit >= 4 || m.loud) loudT = Math.max(loudT, aim + (m.loud || .4)); if (m.clear) { clearT = Math.max(clearT, aim + .35); if (slowK <= .95) muffle(); } if (m.busy) busyT = Math.max(busyT, aim + m.busy); const part = Math.min(1, vol * k * db(m.db)); if (m.hit) under(m.hit * part, aim - t); if (m.part) { const w = aim - t - (m.peak ? .05 : .012); under(m.part * part, w, TALKERS); /* a death of three tenths of a second ago has been heard: it makes room too, by itself */ for (const q of live) if (q.dies && t - q.dies > .3) { const p = q.g.gain, at = t + Math.max(0, w); p.cancelScheduledValues(at); p.setTargetAtTime(q.k * db(-m.part * part), at, .005); p.setTargetAtTime(q.k, at + .13, .07); } } return v;
}
/* pan is -1..1 across the screen; gap stops the same sound stacking up. Every other option: docs/feel/sound-names.md */
export function play(name, vol = 1, o = {}) {
  if (name === 'win') return true; /* it was the end of a song. True: nothing else is put in its place */
  if (!ctx || ctx.state !== 'running') return; W.t = ctx.currentTime; const m = make(name, vol, o, W, frame); if (!m) return;
  /* the first steps of a big one who has just roared are part of his coming: nearer, louder, and the music leaves room */
  if (name === 'foe_step' && o.size === 'big' && W.t < grandT) { m.db += 4; m.near = .5; m.hit = 2; m.pri = 2; }
  /* one blow, one sound: an old call that puts flesh on top of whatever is struck is taken back when the real surface sounds on the same frame. The other order is held back in make() */
  if (name === 'hit' && meat && meat.t === W.t) { if (!meat.v.end) quit(meat.v, .001); meat = null; } const v = start(name, m, 1, o); if (v && m.meat) meat = { v, t: W.t }; return v;
}
/* a foe's own voice. what: idle, alert, attack (the warning), hurt, die. who: the foe itself: he has one mouth.
   Within one mouth the crowd's priority (pri) means nothing. A death ends whatever he was saying and nothing ends a death. Pain ends all the rest. A warning ends a groan and the cry of seeing him, and pain once that is .2 s old, because the warning is what he has to be dodged by.
   loudT: until when a death or a heavy blow fills the ear. A big one's coming waits for it. grandT: until when a big one is still coming */
const mouth = new WeakMap(), TONGUE = { idle: 0, alert: 1, attack: 2, hurt: 3, die: 4 }; let loudT = 0, grandT = 0, busyT = 0, meat = null;
/* A CROWD. Many who cry out in the same moment are heard one after the other, each a little further back, and no more than most of them. gap counts for one mouth, not for the whole pack: three who die of one blow are three deaths */
const CROWD = { die: { most: 3, step: .09, by: 3, near: .3 }, hurt: { most: 2, step: .08, by: 3, near: .4 }, attack: { most: 3, step: .07, by: 2, near: .2 }, alert: { most: 2, step: .16, by: 3, near: .5 } }; for (const k in CROWD) Object.assign(CROWD[k], { t: -9, n: 0 });
/* the blow is heard first and the cry after it, as it is in life */
const AFTER = { hurt: .05, die: .065 };
export function voice(kind, what, vol = 1, o = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, m = { db: 0, ...say(kind, what) }, r = TONGUE[what] ?? 1; m.rate *= clamp(o.rate || 1, .8, 1.25); if (o.pri !== undefined) m.pri = o.pri; const was = o.who && mouth.get(o.who), busy = was && !was.end;
  if (busy) { if (was.word === 4) return; const old = t - was.at > .2; if (r < was.word ? !(r === 2 && old) : r === was.word && (!r || !old)) return; }
  if (o.gap && was && was.word === r && t - was.at < o.gap) return; let wait = (o.delay || 0) + (AFTER[what] || 0), late = 0;
  /* nobody groans into a blow or a warning. Who has just seen him waits until it is over */
  if (r < 2 && !m.grand && t < busyT) { if (!r) return; wait += Math.min(.5, busyT - t); } if (m.grand) wait += clamp(loudT - t, 0, .6);
  const c = CROWD[what]; if (c) { if (t - c.t > c.near) { c.t = t; c.n = c.at = 0; } if (c.n >= c.most) { if (busy && r === 4) quit(was, .04); return; } late = c.n ? c.at + c.step * (.85 + Math.random() * .3) : 0; m.db -= c.n * c.by; }
  o = { ...o, delay: wait + late, gap: c ? 0 : o.gap }; const v = start('v ' + kind + what, m, vol, o); if (busy && (v || r === 4)) quit(was, .04); if (!v) return; if (c) { c.n++; c.at = late; } if (m.grand) grandT = t + o.delay + 3.5;
  if (o.who) { v.word = r; v.at = t + o.delay; mouth.set(o.who, v); } return v;
}
/* his blow has been broken off (parried, dazed, frozen): the warning stops in his throat. all: whatever he is saying, but never a death. Safe to call on anybody at any time */
export function hush(who, all = false) { const v = ctx && who && mouth.get(who); if (v && !v.end && (v.word === 2 || all && v.word < 4)) quit(v, .05); }
/* the songs and the air step back under a blow or a warning, and come again. by: dB. A smaller one does not end a bigger one. The TALKERS, every voice but a big one's coming and the first of a death, step back too, but only for his own blows and for as long as the blow lasts */
const BEHIND = { of: () => [side.gain, airSide.gain], t: 0, by: 0, down: .012, hold: .14, up: .16 }, TALKERS = { of: () => [vox.gain], t: 0, by: 0, down: .005, hold: .13, up: .07 };
function under(by, wait, d = BEHIND) { if (by < .5) return; const t = ctx.currentTime, at = t + Math.max(0, wait - .01); if (t < d.t && by < d.by) return; d.t = at + d.hold + .02; d.by = by; for (const p of d.of()) { p.cancelScheduledValues(at); p.setTargetAtTime(db(-by), at, d.down); p.setTargetAtTime(1, at + d.hold, d.up); } }
/* a sound that goes on, such as her scales on the ground. on: safe every frame */
const going = {};
export function loop(name, on, vol = 1, o = {}) {
  if (!ctx) return; let l = going[name]; if (!on) { if (l) { delete going[name]; ramp(l.g, 0, .25); l.s.stop(ctx.currentTime + .3); } return; } const [n, w] = name.split('_'), m = make(n, 1, { what: w }, W, null), set = m?.l[0].set, b = set && (B[set + '1'] || B[set]); if (!b) { if (set) more([set], true); return; }
  if (!l) { const s = ctx.createBufferSource(), g = gain(0), p = panner(), r = gain(BUSES[m.bus].room); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; s.connect(g).connect(p).connect(bus[m.bus]); p.connect(r).connect(roomIn); s.start(0, Math.random() * b.duration * .8); l = going[name] = { s, g, p, v: -1 }; }
  let k = 1; if (o.at) { const dx = o.at.x - ear.x, dz = o.at.z - ear.z, d = Math.hypot(dx, dz); k = 1 / (1 + Math.max(0, d - 2.5) / 9); if (ear.on && d > .3) l.p.pan.setTargetAtTime(clamp((dz * Math.sin(ear.yaw) - dx * Math.cos(ear.yaw)) / d * Math.min(1, d / 3) * .8, -.85, .85), ctx.currentTime, .05); } const v = vol * k * db(m.l[0].db); if (Math.abs(v - l.v) > .01 * (l.v + .02)) { l.v = v; l.g.gain.setTargetAtTime(v, ctx.currentTime, .06); } if (o.rate) l.s.playbackRate.setTargetAtTime(o.rate, ctx.currentTime, .08);
}
const ramp = (g, v, secs) => { const p = g.gain, t = ctx.currentTime, now = p.value; p.cancelScheduledValues(t); p.setValueAtTime(now, t); p.linearRampToValueAtTime(v, t + secs); };
/* one looping background recording per area, fetched on the way in; null for none */
let air = null, airN = null;
export async function ambience(name, vol = .5) {
  if (!ctx) return; if (name === airN) { if (air && air.vol !== vol) ramp(air.g, air.vol = vol, 1); return; } if (air) { ramp(air.g, 0, 1); air.s.stop(ctx.currentTime + 1.1); air = null; } if (airN) delete B[airN]; /* only the one being heard is kept: they are big once unpacked */ airN = name; if (!name) return;
  const b = await take(name); if (!b) { /* it did not come: asked for again once take() allows it */ if (airN === name) { airN = null; setTimeout(() => { if (!airN) ambience(name, vol); }, 21000); } return; } if (airN !== name || air) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; if (LEN[name]) { s.loopStart = .1; s.loopEnd = .1 + LEN[name]; } g.gain.value = 0; s.connect(g).connect(airG); s.start(); ramp(g, vol, 2); air = { s, g, vol };
}
/* he has come to a place: its air, and the voices of what lives there */
let place0 = ''; export function place(name) { place0 = name; const a = AIR[name]; W.ground = UNDER[name] || W.ground; if (!ctx) return; ambience(a ? a.file : null, a?.vol); room(name); if (PLACES[name]) more(named(PLACES[name]), true); }

/* THE MUSIC: which moment it is, how loud, and what makes it step back. No song is played */
let want = 'quiet', paused = false, held = false, low0 = false, mus0 = .6; try { const v = parseFloat(localStorage.getItem('sq-music')); if (v >= 0 && v <= 1) mus0 = v; } catch { /* private window */ }
/* a key of SONGS. Safe to call every frame */
export function music(state) { if (state === want || !(state in SONGS)) return; want = state;  }
/* 0 to 1: how much trouble he is in, for the layers of a song. sting: a short answer from the band, on its beat */
export const threat = () => {}, sting = () => false;
/* how far the songs and the air are turned down, and why. duck: a page, an execution or a scene. talk: somebody speaks while he plays, about 4 dB. lull: nearly nothing, just before a boss comes. All three are safe to call every frame, and the lowest wins */
let talk0 = false, lull0 = false, airK = 1; const TALK = .63, HUSH = .06;
function mix(secs, airOnly) { if (!airOnly) ramp(dip, Math.min(low0 ? .35 : 1, talk0 ? TALK : 1, lull0 ? HUSH : 1), secs); ramp(airG, airK * (lull0 ? .2 : talk0 ? TALK : 1), secs); }
export function duck(on) { on = !!on; if (on === low0 || !ctx) return; low0 = on; mix(on ? .35 : 1.2); }
export function talk(on) { on = !!on; if (on === talk0 || !ctx) return; talk0 = on; mix(on ? .3 : 1.4); }
export function lull(on) { on = !!on; if (on === lull0 || !ctx) return; lull0 = on; mix(on ? 1 : .5); }
/* HIS STEPS. He counts them himself (P.steps, one for each foot that lands), so this only has to notice a new one. Safe to call every frame */
let trod = 0, foot = 1, plates = 4;
export function tread(P, area) {
  if (P.pos) { ear.x = P.pos.x; ear.z = P.pos.z; } const n = P.steps; if (n === trod) return; const fell = n > trod; trod = n; W.ground = UNDER[area] || W.ground; if (!fell || !ctx) return;
  const run = Math.min(1, Math.hypot(P.lx, P.lz) / 4.5), k = SONGS[want]?.battle ? .75 : 1; foot = -foot; play('step', (.6 + .4 * run) * k, { pan: foot * .06, rate: 1.05 - .07 * run });
  /* his mail and plates, more often at a run */
  if (--plates <= 0) { plates = run > .7 ? 2 + Math.random() * 3 : 5 + Math.random() * 5; play('mail', (.5 + .5 * run) * k, { pan: -foot * .05, vary: .08, delay: .03 }); }
}
/* FAR AWAY. Now and then something is heard a long way off: 40 to 120 quiet seconds apart. calm: nobody is near who wants a fight. While somebody speaks, or a page or a scene is up, the time stands still. Safe to call every frame */
const FAR = { town: ['far_hammer', 'far_dog'], forest: ['far_owl', 'far_branch'], village: ['far_shutter'], pass: ['far_rocks', 'far_gust'], crypt: ['far_door', 'far_chain'] }; let farT = 40 + Math.random() * 40, farN = '', farW = '';
export function faraway(dt, calm) {
  const l = FAR[want]; if (!l || !calm || !ctx || held || talk0 || low0 || lull0 || silent() || (farT -= dt) > 0) return;
  /* fetched the first time it is wanted, and heard as soon as it is here. Not the same one twice when there is another */
  if (!l.includes(farN)) { const i = Math.random() * l.length | 0; farN = l[l[i] === farW ? (i + 1) % l.length : i]; } if (!files(farN).every(k => B[k])) { more([farN]); farT = 3; return; }
  play(farN, .6 + Math.random() * .4, { pan: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .4), vary: .06 }); farW = farN; farN = ''; farT = 40 + Math.random() * 80;
}
/* how loud the songs are, 0 to 1, remembered. No number: just tell */
export const setMusic = null;
/* the songs stop on the pause screen, and everything stops while the page is hidden */
function hold() { const h = paused || document.hidden; if (h === held || !ctx) return; held = h; }
export const pauseMusic = on => { on = !!on; if (on !== paused) { paused = on; hold(); } };
let slept = false; document.addEventListener?.('visibilitychange', () => { if (!ctx) return; if (document.hidden) { hold(); if (ctx.state === 'running') { slept = true; ctx.suspend(); } } else { if (slept) { slept = false; ctx.resume(); } hold(); } });
/* for the tests: what should be heard now */
export const heardNow = () => ({ state: want, song: null, playing: null, at: 0, players: 0, loud: [], air: airN, airOn: !!air, held, room: roomN, voices: live.map(v => v.name), here: Object.keys(B).length, waiting: line.length + busy, far: farN || farW, farIn: farT, steps: trod });
/* for the tools: the places in the wiring where one can listen */
export const taps = () => ({ ctx, bus, vox, B, room: hall?.g, songs, music: mus, low, live });
