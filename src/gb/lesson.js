/* The lessons at the start of a new story: one prompt at a time, each waiting until he has done it or 12 seconds have gone by. The siege's own clock stands still meanwhile, nobody else comes over the wall, and nothing can finish him.
   After them come the hints: single prompts, each shown once in a story, the first time it is of use. The words are in lines.js (OPENING). Without them there are no lessons */
import { T } from './config.js';
import { I } from './input.js';
import { play } from './audio.js';
import * as HERO from './hero.js';
import * as LINES from './lines.js';
const { ST } = HERO, WAIT = 12, $ = i => document.getElementById(i), W = () => LINES.OPENING?.learn;
/* what to press: new fight and Classic, each on the keys and on a controller, then what the button is called on a touch screen. ~ = said before the button, not a button */
const KEYS = {
  strike: [[['Left Click'], ['X']], [['Right Click'], ['RB']], 'Strike'], counter: [[['Right Click'], ['Y']], [['Shift'], ['LB']], 'Counter'], dodge: [[['Space'], ['A']], [['Space'], ['B']], 'Dodge / Use'],
  stun: [[['F'], ['B']], [['Q'], ['Y']], 'Stun'], finish: [[['Left Click'], ['X']], [['R'], ['X']], 'Strike'], bolt: [[['E'], ['RT']], [['Left Click'], ['RT']], 'Bolt'], boom: [[['R'], ['LT']], [['~Hold', 'E'], ['~Hold', 'LT']], 'Explosion'], great: [[['~Hold', 'E'], ['~Hold', 'RT']], [['~Hold', 'E'], ['~Hold', 'LT']], 'Bolt'], element: [[['2', '3', '4'], ['D-Pad Left', 'D-Pad Right']], [['2', '3', '4'], ['D-Pad Left', 'D-Pad Right']], 'Element'], fire: [[['3'], ['D-Pad Right']], [['3'], ['D-Pad Right']], 'Element'], frost: [[['4'], ['D-Pad Left']], [['4'], ['D-Pad Left']], 'Element'], frostOn: [[['4'], ['D-Pad Right']], [['4'], ['D-Pad Right']], 'Element'],
  heavy: [[['~Hold', 'Left Click'], ['~Hold', 'X']], [['R'], ['X']], 'Strike'], guard: [[['~Hold', 'Right Click'], ['~Hold', 'Y']], [['~Hold', 'Shift'], ['~Hold', 'LB']], 'Counter'],
  cobra: [[['Q'], ['RB']], [['Q'], ['Y']], 'Cobra'], potion: [[['1'], ['D-Pad Up']], [['1'], ['D-Pad Up']], 'Potion'], journal: [[['Tab'], ['View']], [['Tab'], ['View']], 'Book'] };
/* the on-screen buttons are in use: they act as a controller, but have names of their own */
export const touch = () => { const t = $('tc'); return !!t && !t.classList.contains('off'); };
const fit = e => e.state !== 'dead' && !e.K.big && !e.held;
/* the blow that can only be dodged, small enough to roll out of: enemies.js gives it the pink ring, and the Counter sign stays away */
const PINK = { quake: 2.7, tell: 1.4, ring: 2.7, hit: 0, rush: 0, rushT: .25 };
/* one: a single foe at a time may strike at him. The world slows down while anybody winds up */
const NEW = [
  { id: 'strike', key: 'strike', done: l => l.G.cuts > l.b.cuts },
  { id: 'counter', key: 'counter', one: true, done: l => (l.G.parries || 0) > l.b.parries || (l.G.wards || 0) > l.b.wards /* with Sharp Counters on, an early one will do here */ },
  { id: 'dodge', key: 'dodge', tick: (l, dt) => l.danger(dt), done: l => l.P.rolling },
  { id: 'stun', key: 'stun', done: l => l.stunned() },
  { id: 'finish', key: 'finish', tick: (l, dt) => l.offer(dt, 3), done: l => l.G.fins > l.b.fins },
], OLD = [NEW[0], { ...NEW[1], id: 'guard' }, NEW[2], { ...NEW[4], id: 'glow', tick: (l, dt) => l.offer(dt, .6) }];
/* known: he has found out by himself. when: now is the time */
const HINTS = [
  { id: 'cobra', key: 'cobra', known: l => l.G.calls > 0 || l.S.heard?.snake, when: l => l.G.storm >= T.stormFull && !l.C.out && l.H.alive > 0, done: l => l.G.calls > l.b.calls },
  { id: 'bolt', key: 'bolt', known: l => l.G.shots > 1, when: l => l.siege && l.G.t > 6 && l.P.mana >= T.boltCost && l.ahead(), done: l => l.G.shots > l.b.shots },
  { id: 'boom', key: 'boom', known: l => l.G.novas > 0, when: l => l.told('bolt') && l.G.t > 12 && l.P.mana >= T.novaCost - ST.boomCost && l.count(4.2) > 2, done: l => l.G.novas > l.b.novas },
  { id: 'great', key: 'great', text: 'Then Let Go: Great Spell', known: l => l.G.greats > 0, when: l => T.combat && l.told('bolt') && l.G.t > 20 && l.P.mana >= 40 && l.ahead(), done: l => (l.G.greats || 0) > (l.b.greats || 0) },
  /* the two that nobody has shown him yet, in the first place where he fights at his own pace */
  { id: 'heavy', key: 'heavy', text: 'Heavy Strike: Lifts A Small Foe', known: l => l.heavies(l.PW?.n) > 0, when: l => T.combat && l.G.area !== 'town' && !l.windup() && l.low(), done: l => l.heavies(l.PW?.n) > l.heavies(l.b.n) },
  { id: 'block', key: 'guard', text: 'Guard: Holds Off Blows From The Front', when: l => T.combat && l.G.area !== 'town' && l.told('heavy') && l.P.mana >= T.blockCost && l.count(5) > 1, done: l => l.P.blocking && l.P.blockT > .4 },
  { id: 'fire', key: 'fire', text: 'Switch To Fire Magic', known: l => l.G.el !== 'storm', when: l => l.S.lv >= 2 && l.G.safe !== undefined && l.H.alive > 0, done: l => l.G.el !== 'storm' },
  { id: 'frost', key: 'frost', text: 'Switch To Frost: Three Hits Freeze A Foe', known: l => l.G.iced > 0, when: l => l.S.lv >= 4 && l.G.el !== 'frost' && l.H.alive > 0, done: l => l.G.el === 'frost' },
  { id: 'shatter', key: 'heavy', text: 'To Shatter The Ice', when: l => l.H.list.some(e => e.ice > 0 && Math.hypot(e.pos.x - l.P.pos.x, e.pos.z - l.P.pos.z) < 4), done: l => (l.G.shatters || 0) > (l.b.broke || 0) },
  { id: 'flare', key: 'heavy', text: 'To Make The Fire Burst', known: l => l.G.flares > 0, when: l => T.combat && l.H.list.some(e => e.burn > 0 && e.state !== 'dead' && Math.hypot(e.pos.x - l.P.pos.x, e.pos.z - l.P.pos.z) < 4), done: l => (l.G.flares || 0) > (l.b.flares || 0) },
  { id: 'vault', key: 'dodge', text: 'Toward A Foe To Vault Over It', known: l => l.vaulting(), when: l => T.combat && l.told('bolt') && l.G.t > 30 && !l.windup() && l.low(), done: l => l.vaulting() },
  { id: 'potion', key: 'potion', when: l => l.P.hp < l.P.max * .5 && l.S.potions > 0 && l.H.alive > 0, done: l => l.S.potions < l.b.potions },
  { id: 'shield', key: 'stun', when: l => l.bearer(false), done: l => l.bearer(true) },
  /* start: the journal opens on the page he is sent to */
  { id: 'skill', key: 'journal', start: l => { l.Q.tab = 1; }, when: l => l.S.pts > 0 && l.G.safe && !l.count(12), done: l => l.S.pts < l.b.pts },
];
/* each boss's power is shown once, the first time it is of use, in any game old or new. S.gifts keeps it: 2 = shown */
const GIFTED = [
  { id: 'g_skin', gift: 'skin', key: 'dodge', text: 'At The Last Moment To Leave A Skin Behind', when: l => l.windup(), done: l => l.PW.n.skin > l.b.n.skin },
  { id: 'g_grave', gift: 'grave', key: 'finish', text: 'Execute, And A Cobra Bites The Next Foe', when: l => l.G.fin && l.count(8) > 1, done: l => l.PW.n.grave > l.b.n.grave },
  { id: 'g_wave', gift: 'wave', key: 'guard', text: 'For A Second, Then Let Go, To Break The Ground', when: l => l.count(6) > 0, done: l => l.PW.n.wave > l.b.n.wave },
  { id: 'g_lash', gift: 'lash', key: 'cobra', text: 'Half A Cobra Ring Pulls One Foe To You', when: l => l.PW.ready && !!l.PW.pick(), done: l => l.PW.n.lash > l.b.n.lash },
];

/* ---------- the Sergeant's drills: a minute each, a skill point the first time. count: which use is counted (Powers.n). taps: strikes before the heavy one, in the new fight and in Classic. most: foes at once. at: how many of them may strike at the same time. hp: how much they take, whatever his level: the marks need one that three bolts and a blow do not bring to its knees ---------- */
const MINUTE = 60;
export const DRILLS = [
  { id: 'rise', name: 'Rising Cut', count: 'rise', need: 5, taps: [0, 1], most: 3, at: 1, hp: 2, text: 'Lifts a small foe off the ground. Keep striking and it stays up.' },
  { id: 'lunge', name: 'Lunge', count: 'lunge', need: 5, taps: [1, 2], most: 3, at: 1, hp: 2, text: 'Straight through a line of foes.' },
  { id: 'smash', name: 'Ground Break', count: 'smash', need: 4, taps: [2, 3], most: 4, at: 1, hp: 2.5, text: 'A leap that throws down everyone around you.' },
  { id: 'ctr', name: 'Last Moment Counter', count: 'ctr', need: 4, key: 'counter', words: 'Just Before The Blow Lands', most: 3, at: 2, hp: 1.5, text: 'A counter just before the blow lands gives back 20 magic and 4 health.' },
  { id: 'marks', name: 'Mark And Break', count: 'full', need: 3, most: 3, at: 1, hp: 6, now: true, text: 'Each bolt leaves a mark, three at most. A heavy strike or a counter bursts them.' },
];
/* the page is the Sergeant's (story.js): one row for each. go(id) begins it */
export const drillRows = go => DRILLS.filter(d => T.combat || !d.now).map((d, i) => ({ group: i ? '' : 'One Minute Drills', name: d.name, icon: 'broadsword', tint: HERO.S.flags['drill_' + d.id] ? '#8fe09a' : '', right: HERO.S.flags['drill_' + d.id] ? 'Passed' : 'One Skill Point', act: 'Begin', pick: () => { go(d.id); return 'close'; } }));

/* ---------- every button as it would be drawn now. l: the names, ~ = said before the button. dim: how many of them are already done ---------- */
const caps = (l, how, dim = 0) => { const c = how === 1 ? { A: ' pad a', B: ' pad b', X: ' pad x', Y: ' pad y' } : null; return l.map((x, i) => x[0] === '~' ? `<em>${x.slice(1)}</em>` : `<span class="key${c ? c[x] || ' pad' : ''}"${i < dim ? ' style="opacity:.35"' : ''}>${x}</span>`).join(''); };
const namesOf = (key, how) => { const [now, old, name] = KEYS[key]; return how === 2 ? now[0][0] === '~Hold' ? ['~Hold', name] : [name] : (T.combat ? now : old)[how]; }, howNow = () => touch() ? 2 : I.pad ? 1 : 0;
/* so many taps, then the heavy */
const string = (d, how) => { const l = []; for (let i = 0; i < d.taps[T.combat ? 0 : 1]; i++) l.push(...namesOf('strike', how)); l.push(...(how === 2 ? ['~Hold', 'Strike'] : namesOf('heavy', how))); return l; };

/* the journal's page of moves, with the buttons he is using now */
export function movesPage() {
  const how = howNow(), /* blows in a row for an execution on anybody: Unbroken makes it fewer */ need = T.chain - ST.chain, k = (...l) => l.map(x => x[0] === '+' ? `<em style="opacity:.75;margin:0 .4em">${x.slice(1)}</em>` : caps(namesOf(x, how), how)).join(' '), N = !!T.combat, D = DRILLS, S = HERO.S, str = d => caps(string(d, how), how), row = (name, right, detail, icon = 'broadsword') => ({ name, right, icon, detail: `<b>${name}</b>${detail}` }), g = (name, l) => { l = l.filter(Boolean); if (l[0]) l[0].group = name; return l; };
  const rows = [
    ...g('Sword', [row('Strike', k('strike'), 'Push toward a foe to pick who you hit. The fourth in a row is the hardest.'), row('Heavy Strike', k('heavy'), N ? 'Hold to strike hard. On its own it is a Rising Cut, after one strike a Lunge, and after two a Ground Break.' : 'Slower and harder. After one strike it is a Rising Cut, after two a Lunge, and after three a Ground Break.'), row(D[0].name, str(D[0]), D[0].text), row(D[1].name, str(D[1]), D[1].text + ' A strike straight out of a dodge does the same.'), row(D[2].name, str(D[2]), D[2].text), row('Execution', k('+Glowing Foe', 'finish'), `Kills a dazed foe, the one with a gold glow. Gives back ${Math.round(T.finHeal + ST.finHeal)} health and ${T.finMana} magic.`, 'skull'), N && row('Execute Anyone', k('+Full Streak', 'heavy'), `A streak of ${need} hits earns one execution on any small foe. Being hit ends the streak.`, 'skull'), row(N ? 'Stun' : 'Kick', k('stun'), 'Opens a foe up, and gets past a shield.')]),
    ...g('Staying Alive', [row('Counter', k('counter'), !N ? 'Raise your guard just before a blow lands.' : T.sharp ? 'Sharp Counters are on: only the last moment pays, when the sign turns gold.' : 'Press while the sign shows. At the last moment it gives back 20 magic and 4 health.', 'crossed-swords'), row('Guard', k('guard'), `Holds off blows from the front. Each one costs ${T.blockCost} magic.`, 'breastplate'), row('Dodge', k('dodge'), 'The best answer to a pink ring.' + (N ? ' Sideways near a foe it is a quick step. Dodge again to roll. At the last moment, time slows down.' : ''), 'crossed-swords'), N && row('Roll Past', k('+Toward A Foe', 'dodge'), 'Roll round a foe in your way. It stumbles with its back to you.', 'sprint'), row('Drink A Potion', k('potion'), 'Gives back half your health.', 'health-potion')]),
    ...g('Magic', [row('Magic Bolt', k('bolt'), 'Leaves dazed foes alone: those are for the sword.', 'magic-swirl'), N && row('Great Spell', k('great'), 'Hold until the light fills your hand, then let go. Lightning: a rolling ball. Fire: a great fireball. Frost: a row of ice.', 'energise'), N && row('Change Element', k('element'), how ? `Lightning, Fire (level 2), Frost (level 4). ${how === 2 ? 'Each tap goes on to the next.' : 'Left and Right step through them.'}` : '2 is Lightning, 3 is Fire (level 2), 4 is Frost (level 4). The wheel steps through them.', 'cycle'), row('Explosion', k('boom'), N ? `Clears the space around you. Lightning stuns. Fire burns and throws. Frost freezes. Costs ${T.novaCost - ST.boomCost} magic.` : 'Throws everyone back.', 'fire'), N && row(D[4].name, k('bolt', '+Three Times, Then', 'heavy'), D[4].text, 'magic-swirl'), N && row('Shatter', k('+Frozen Foe', 'heavy'), 'A heavy strike breaks the ice, and the pieces hit everyone near it.', 'ice-cube'), N && row('Flare', k('+Burning Foe', 'heavy'), 'A heavy strike makes the fire burst and spread.', 'fireball')]),
    ...g('The Cobra', [row('Call The Cobra', k('+Ring Full', 'cobra'), `She fights beside you for ${T.snakeTime + ST.cobraT} seconds.`, 'snake'), row('Tail Sweep', k('+Cobra Out', 'cobra'), 'Three times each call.', 'snake')]),
    ...g('Won From Bosses', HERO.GIFTS.map(q => { const on = S.gifts?.[q.id] && (N || q.id !== 'lash'), b = { skin: k('+Last Moment', 'dodge'), grave: k('+Glowing Foe', 'finish'), wave: k('guard', '+Let Go'), lash: k('+Half A Ring', 'cobra') }[q.id]; return S.gifts?.[q.id] ? { ...row(q.name, on ? b : 'New Combat Only', q.text, 'snake'), tint: '#ffd98a' } : { ...row('Locked', '', `Beat ${q.from}.`, 'snake'), off: true }; }))];
  return { title: 'Moves', live: true, rows };
}
export class Lessons {
  /* c: { G, P, H, Dn, CH, C, Q, PW, toast } */
  constructor(c) { Object.assign(this, c); this.dr = null; this.on = false; this.now = this.tip = null; this.b = {}; this.t = this.over = this.gap = this.sp = this.idle = 0; this.shown = ''; }
  get S() { return HERO.S; }
  get siege() { return this.G.area === 'town' && !this.G.safe; }
  /* something is being taught, so the pause menu can offer to stop it */
  get running() { return this.on || !!this.tip || !!this.dr; }
  /* nothing can finish him in a lesson or a drill */
  get soft() { return this.on || !!this.dr; }
  /* how many more than usual may strike at once. Nothing said: the game decides */
  get more() { return this.dr ? this.dr.d.at - T.zAttackers : !this.on ? undefined : this.now?.one && !(this.over > 0) ? 1 - T.zAttackers : -T.zAttackers; }
  told(id) { return !!this.S.flags['hint_' + id]; }
  base() { const { G, S } = this; this.b = { n: { ...this.PW?.n }, cuts: G.cuts, parries: G.parries || 0, wards: G.wards || 0, fins: G.fins, novas: G.novas, shots: G.shots, calls: G.calls, greats: G.greats || 0, broke: G.shatters || 0, flares: G.flares || 0, potions: S.potions, pts: S.pts }; this.t = this.idle = 0; }
  /* ---------- the lessons ---------- */
  begin() { this.style = T.combat; if (!W() || this.on || !this.Dn.cine.may || !this.siege || (touch() && !T.combat)) return; this.on = true; this.list = T.combat ? NEW : OLD; this.i = -1; this.sp = .6; this.tip = null; document.body.classList.add('learn'); this.next(); }
  next() { this.over = 0; this.now = this.list[++this.i]; this.G.slow = 1; if (!this.now) { this.finish(); return; } this.base(); }
  /* the last one is done: well again, and the siege begins */
  finish() { this.S.flags.learnt = 1; this.stop(); const { P, G } = this, l = LINES.OPENING?.hold; P.hp = P.max; this.gap = 5; if (l) G.say?.(l[1], l[0]); }
  /* he went down, went somewhere else, or wants no more of it */
  stop() { if (this.dr) this.leave(); if (this.on) { this.on = false; this.G.slow = 1; } this.now = this.tip = null; this.over = 0; this.show(null); document.body.classList.remove('learn'); }
  skip() { const { S } = this; if (this.dr) { this.stop(); this.toast?.('Drill Over', 'Ask The Sergeant To Go Again'); return; } S.flags.learnt = 1; this.stop(); for (const h of HINTS) S.flags['hint_' + h.id] = 1; HERO.save(); }
  /* once a frame, in real time */
  frame(real) {
    const { G, P, Q, Dn } = this; if (G.mode !== 'play' || G.panel || !Q.on || P.dead || Dn.cine.shot || !Dn.cine.may) return;
    if (this.dr) this.train(real); else if (this.on) this.teach(real); else this.hint(real);
  }
  /* ---------- a drill ---------- */
  /* begins one, in the square, when nothing else is going on there */
  drill(id) {
    const { G, Q, H, P, PW } = this, d = DRILLS.find(q => q.id === id); if (!d || !PW || this.on || this.dr || !Q.on || G.area !== 'town' || !G.safe || Q.watch || H.alive || P.dead || (d.now && !T.combat)) return false;
    this.tip = null; this.show(null); this.dr = { d, left: MINUTE, from: PW.n[d.count], n: 0, sp: 1, hp: P.hp, style: T.combat }; this.toast?.(d.name, `${d.need} Times In One Minute`); return true;
  }
  train(dt) {
    const r = this.dr, d = r.d, { G, H, P, Q, PW } = this; if (T.combat !== r.style || Q.watch) { this.stop(); return; } r.n = PW.n[d.count] - r.from; r.left -= dt;
    if (r.n >= d.need && !this.Dn.sc) { this.passed(d); return; } if (r.left <= 0 && !this.Dn.sc) { this.stop(); this.toast?.('Out Of Time', 'Ask The Sergeant To Go Again'); play('uiback', .6); return; }
    if ((r.sp -= dt) <= 0 && H.alive < d.most && !G.noSpawn) { r.sp = .7; const e = Q.spawnAt('ghoul', P.pos.x, P.pos.z, 6); if (e) { /* up out of the ground, like the Gravelord's */ e.max = e.hp = T.zHealth * d.hp * Math.max(1, ST.sword, ST.bolt); e.state = 'rise'; e.t = 0; e.sunk = true; e.o.position.y = -e.K.tall * .9; H.go(e, 'up', .05, 1.6); } }
    this.strip(r);
  }
  /* the buttons of the drill, the ones already pressed grey, then how many are done and how long is left */
  strip(r) {
    const el = $('lesson'), d = r.d; if (!el) return; const how = howNow(), done = d.taps ? this.P.combo : d.now ? this.PW.most() : 0, k = `drill${d.id}${how}|${done}|${r.n}|${Math.ceil(r.left)}`; if (k === this.shown) return; this.shown = k; el.hidden = false; el.classList.remove('done');
    const l = d.taps ? caps(string(d, how), how, Math.min(done, d.taps[T.combat ? 0 : 1])) : d.now ? caps([...namesOf('bolt', how), ...namesOf('bolt', how), ...namesOf('bolt', how)], how, done) + caps(how === 2 ? ['~Hold', 'Strike'] : namesOf('heavy', how), how) : caps(namesOf(d.key, how), how); el.innerHTML = `${l}${d.words || d.name}<em>${Math.max(0, r.n)} / ${d.need} &nbsp; ${Math.max(0, Math.ceil(r.left))} s</em>`;
  }
  passed(d) { const { S } = this, k = 'drill_' + d.id, first = !S.flags[k]; this.stop(); if (first) { S.flags[k] = 1; S.pts++; } this.toast?.(`${d.name}: Passed`, first ? 'One Skill Point' : 'You Already Have The Point'); play('charge', .5, { rate: 1.6 }); HERO.save(); }
  /* the ones still standing sink away, and he is no worse off than when he began */
  leave() { const { H, P } = this, r = this.dr; this.dr = null; P.hp = Math.max(P.hp, Math.min(P.max, r.hp)); for (let i = H.list.length - 1; i >= 0; i--) { const e = H.list[i]; if (e.state === 'dead') continue; H.fx.burst(e.pos.x, 1, e.pos.z, 12, 3); H.list.splice(i, 1); H.hide(e); } }
  teach(dt) {
    const { G, H, P, Dn, CH } = this, s = this.now; if (T.combat !== this.style) { this.finish(); return; } /* the other set of buttons, in the middle of it: no wrong words */
    if ((this.sp -= dt) <= 0 && H.alive < 2 && !G.noSpawn) { this.sp = .7; const p = H.edgeUnseen(P.pos, CH); if (p) H.spawn(p[0], p[1], 'ghoul'); }
    if (this.over > 0) { G.slow = 1; if ((this.over -= dt) <= 0) { if (Dn.sc) this.over = .1; else this.next(); } return; }
    /* the time only runs in full once somebody is near enough to try it on */ this.t += dt * (this.count(5) ? 1 : .35); G.slow = this.windup() ? .3 : 1; s.tick?.(this, dt); this.show(s);
    if (s.done(this)) this.good(); else if (this.t > WAIT && !Dn.sc) { this.show(null); this.over = .4; }
  }
  good() { this.G.slow = 1; this.over = 1; this.b.done = true; $('lesson').classList.add('done'); play('uiok', .5); }
  /* somebody within reach is about to strike */
  windup() { const { H, P } = this; for (const e of H.list) if (e.state === 'tell' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < (e.A?.ring || e.K.ring) + .9) return true; return false; }
  /* over a foe's shoulders at this moment, and is there somebody near he could go over? The same limits as close() in main.js */
  vaulting() { return this.P.rolling && this.P.dodge === 'vault'; }
  low() { const { H, P } = this; for (const e of H.list) { if (/dead|down|post/.test(e.state) || e.held || e.air || e.K.big || e.K.low || e.K.tall > 2.15) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d > .5 && d < 1.9) return true; } return false; }
  /* heavy strikes that landed, of any of the three kinds */
  heavies(n) { return n ? n.rise + n.lunge + n.smash : 0; }
  stunned() { for (const e of this.H.list) if (e.state === 'stun') return true; return false; }
  count(r) { const { H, P } = this; let n = 0; for (const e of H.list) if (e.state !== 'dead' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < r) n++; return n; }
  /* somebody a bolt could reach */
  ahead() { const { H, P, CH } = this; for (const e of H.list) { if (e.state === 'dead' || !e.clear) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d > 4 && d < 13 && CH.sees(e.pos.x, e.pos.z)) return true; } return false; }
  bearer(hit) { const { H, P } = this; for (const e of H.list) if (e.kind === 'shield' && e.state !== 'dead' && (hit ? e.state === 'stun' || e.state === 'down' : Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 7)) return true; return false; }
  /* somebody close by winds up the kind of blow that has to be dodged, again and again until he has */
  danger(dt) {
    if (this.windup() || (this.idle += dt) < .9) return; const { H, P } = this; let near = 2.6, t = null; for (const e of H.list) { if (!fit(e) || e.state !== 'chase' || e.flinch > 0 || !e.clear) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < near) { near = d; t = e; } }
    if (!t) return; this.idle = 0; t.A = PINK; t.state = 'tell'; t.t = 0; H.go(t, 'attack', .12, .7); t.a.attack.time = t.K.from; H.warn(t, true, t.K.cry, .6, 0, .9);
  }
  /* there is always somebody to finish: one that sees stars is left just strong enough for the next blow to daze it for good, and with nobody dazed for a while the nearest one is */
  offer(dt, after) {
    const { H, P } = this; H.dazeT = 0; let near = 4.5, t = null; for (const e of H.list) { if (!fit(e)) continue; if (e.state === 'stun') { this.idle = 0; if (e.soft && this.fed !== e) { this.fed = e; e.hp = Math.min(e.max * .9, Math.max(e.hp, e.max * .8)); } return; } const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (e.state === 'chase' && !(e.flinch > 0) && d < near) { near = d; t = e; } }
    if (t && (this.idle += dt) > after) { this.idle = 0; H.daze(t); }
  }
  /* ---------- the hints ---------- */
  hint(dt) {
    const { S, PW } = this, young = S.flags.taught && !((S.round || 1) > 1); if (!W() || (touch() && !T.combat)) return;
    if (this.tip) { this.t += dt; const h = this.tip; if (this.b.done) { if (this.t > .9) { this.tip = null; this.show(null); this.gap = 3; } return; } if (h.done(this)) { this.b.done = true; this.t = 0; $('lesson').classList.add('done'); play('uiok', .5); } else if (this.t > WAIT) { this.tip = null; this.show(null); this.gap = 3; } else this.show(h); return; }
    if ((this.gap -= dt) > 0) return; this.gap = .25; if (PW) for (const h of GIFTED) { if (S.gifts?.[h.gift] !== 1 || (h.gift === 'lash' && !T.combat) || !h.when(this)) continue; S.gifts[h.gift] = 2; this.tip = h; this.base(); return; } if (!young) return;
    for (const h of HINTS) { if (S.flags['hint_' + h.id]) continue; if (h.known?.(this)) { S.flags['hint_' + h.id] = 1; continue; } if (!h.when(this)) continue; S.flags['hint_' + h.id] = 1; this.tip = h; this.base(); h.start?.(this); return; }
  }
  /* the prompt itself: the button he would press now, then the words. Made again only when one of them changes */
  show(s) {
    const el = $('lesson'); if (!el) return; const how = howNow(), k = s ? s.id + how + T.combat + this.G.el : ''; if (k === this.shown) return; this.shown = k; el.hidden = !s; el.classList.remove('done'); if (!s) return;
    /* from fire, frost is one step to the right on the controller. From lightning it is one to the left */ const key = s.key === 'frost' && this.G.el === 'fire' ? 'frostOn' : s.key;
    const w = W(); el.innerHTML = caps(namesOf(key, how), how) + ((!T.combat && w[s.id + 'Old']) || w[s.id] || s.text || '');
  }
}
