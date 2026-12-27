/* THE TABLE OF SOUNDS: which files there are, how loud each kind is, and what play() makes of a name. No audio code here, so the tools in tools/ read the same table (sound_check.mjs, sound_reel.py).
   Every file in assets/sfx cut by tools/cut_feel.sh has the same loudness (its loudest tenth of a second is at LOUD), so the numbers here are the whole mix. docs/feel/sound-names.md is the page for callers */
export const LOUD = -16;
/* the older files (steps, bells, doors, menus) keep their own loudness: measured by tools/sound_check.mjs --own */
export const OWN = {step_stone: -16.2, step_dirt: -16.5, step_snow: -16.4, coin: -13.5, drink: -14.6, door: -13, page: -17.4, far_owl: -17.7, far_shutter: -17.4, pull: -15.4, click: -18.4, uimove: -18.5, uiok: -20.9, uiback: -16.5, bell: -9, found: -15.4, far_branch: -19.6, far_rocks: -19.1, far_gust: -21.9, far_door: -16.7, far_chain: -14.8, far_hammer: -17.6, far_dog: -16.4};
/* how many takes each set has. A set with 0 is one file with no number */
export const SETS = {
  /* what cuts, what is cut, and the weight of it */
  edge_blade: 7, edge_steel: 7, edge_blunt: 6, edge_magic: 4, body_flesh: 9, body_bone: 7, body_plate: 7, body_hide: 7, body_stone: 6, body_chitin: 6, low_light: 5, low_heavy: 6, wet: 6,
  parry: 5, shield: 6, wood: 5, stab_in: 6, stab_out: 5,
  swing_l: 7, swing_h: 5, ring: 5, whoosh_s: 5, whoosh_m: 6, whoosh_b: 5,
  fall_s: 4, fall_m: 6, fall_b: 5, gr_dirt: 6, gr_snow: 5, gr_stone: 5, clatter: 5, drag: 3,
  bigstep: 6, quake: 3, cloth: 7, mail: 7, armour: 6, dodge: 5, roll: 4, land: 5,
  hiss: 4, hisslong: 2, throat: 3, strike: 3, jaw: 6, burst: 3, dive: 2, snake_hurt: 2, snake_die: 2, slide: 1,
  fcast: 4, icast: 4, zcast: 4, hcast: 3, wcast: 3, fhit: 4, ihit: 4, zhit: 4, hhit: 3, fblast: 2, iblast: 2, zblast: 2, nova: 2, gburst: 4, shatter: 3, drop: 3,
  /* a spell gathered: fire, ice, lightning. And what is no spell: a thing gained, a thing called, her rattle */ burn: 3, creep: 3, arc: 3, gain: 3, omen: 2, rattle: 3,
  br_light: 6, br_heavy: 5, br_hurt: 6, br_dead: 2,
  step_stone: 6, step_dirt: 6, step_snow: 6, coin: 2, drink: 2, door: 2, page: 2, far_owl: 2, far_shutter: 2,
  pull: 0, click: 0, uimove: 0, uiok: 0, uiback: 0, bell: 0, found: 0, far_branch: 0, far_rocks: 0, far_gust: 0, far_door: 0, far_chain: 0, far_hammer: 0, far_dog: 0 };
/* the sets that are a contact: within 6 dB of their top in 15 ms, or tools/sound_check.mjs fails */
export const CONTACT = /^(edge|body|low|fall|gr|step)_|^(parry|shield|wood|stab_in|clatter|bigstep|quake|land|jaw|burst|gburst|[fizh]hit|[fiz]blast|nova|shatter|drop|click|uiok|uimove|uiback)$/;
/* the voices: v_<family>_<what>. How many takes, in the order of SAYS: those who fill most fights have the most. LEAST is what tools/sound_check.mjs asks for */
export const SAYS = ['idle', 'alert', 'attack', 'hurt', 'die'], TAKES = { ghoul: [5, 4, 5, 5, 5], goblin: [4, 4, 5, 5, 5], stalker: [3, 4, 4, 4, 4], troll: [3, 4, 4, 4, 4], dragon: [3, 2, 3, 3, 2], fallen: [3, 4, 4, 4, 4], golem: [3, 2, 3, 3, 2], spider: [3, 4, 4, 4, 4], demon: [3, 2, 3, 3, 2] }, FAMILIES = Object.keys(TAKES);
export const LEAST = { ghoul: [3, 4, 5, 5, 5], goblin: [3, 4, 5, 5, 5], troll: [3, 4, 4, 4, 4], fallen: [3, 4, 4, 4, 4], stalker: [3, 4, 4, 4, 4], spider: [3, 4, 4, 4, 4] };
for (const f of FAMILIES) SAYS.forEach((w, i) => { SETS['v_' + f + '_' + w] = TAKES[f][i]; });
/* a foe kind's family, how it is pitched within it, and how much louder. The takes are already cut for the family's own size */
export const WHO = { ghoul: ['ghoul', 1], shield: ['ghoul', .92], hexer: ['ghoul', .84], goblin: ['goblin', 1], thrower: ['goblin', 1.08], stalker: ['stalker', 1], troll: ['troll', 1, 2], king: ['troll', .84, 3], dragonkin: ['dragon', 1, 1.5], fallen: ['fallen', 1], gravelord: ['fallen', .82, 2], golem: ['golem', 1, 1], spider: ['spider', 1.05], queen: ['spider', .74, 3], demon: ['demon', 1, 1] };
/* which files a place needs that are not wanted everywhere. Everything else is fetched after the start in the order of FIRST, then the rest */
export const PLACES = { town: ['step_stone', 'gr_stone', 'v_goblin', 'v_ghoul', 'v_troll', 'v_dragon'], forest: ['step_dirt', 'gr_dirt', 'v_goblin', 'v_ghoul', 'v_troll', 'hiss', 'throat', 'jaw', 'strike', 'burst', 'slide'], village: ['step_dirt', 'gr_dirt', 'v_ghoul', 'v_goblin', 'v_stalker', 'v_fallen', 'bell'], pass: ['step_snow', 'gr_snow', 'v_stalker', 'v_golem', 'v_spider', 'v_fallen', 'body_stone', 'body_chitin'], crypt: ['step_stone', 'gr_stone', 'v_fallen', 'v_spider', 'v_demon', 'body_chitin', 'bell'] };
/* held up at the start: one take of each of these, so nothing is silent in the first fight. All their other takes follow at once */
export const FIRST = ['uimove', 'uiok', 'uiback', 'click', 'swing_l', 'swing_h', 'edge_blade', 'body_flesh', 'low_light', 'low_heavy', 'edge_blunt', 'edge_steel', 'body_plate', 'parry', 'shield', 'cloth', 'mail', 'dodge', 'whoosh_m', 'fall_m', 'fcast', 'icast', 'zcast', 'fhit', 'ihit', 'zhit'];

/* the buses. db: level. room: how much of it goes into the room. The music has its own way in */
export const BUSES = { hero: { db: 0, room: .32 }, hits: { db: 0, room: .42 }, voice: { db: 0, room: .5 }, step: { db: 0, room: .3 }, air: { db: 0, room: 0 }, ui: { db: 0, room: 0 }, far: { db: 0, room: .7 } };
/* the rooms. t: seconds to fall 60 dB at 500 Hz. dark: how many times faster the highs die. pre: seconds before it answers. wet: how much. early: walls near by (seconds, level) */
export const ROOMS = { town: { t: .95, dark: 2.2, pre: .012, wet: .3, early: [[.011, .5], [.019, .42], [.031, .34], [.044, .22]] }, crypt: { t: 3.1, dark: 3.4, pre: .024, wet: .52, early: [[.017, .4], [.029, .36], [.047, .3], [.071, .22]] }, forest: { t: .8, dark: 1.6, pre: .045, wet: .1, early: [[.052, .3], [.083, .24], [.131, .16]] }, village: { t: .7, dark: 1.8, pre: .03, wet: .13, early: [[.034, .34], [.061, .26], [.102, .14]] }, pass: { t: 1.7, dark: 2.6, pre: .11, wet: .13, early: [[.16, .3], [.34, .2], [.58, .11]] } };

/* one blow: three layers on one frame. The edge says what struck, the body what was struck, the low one how hard. The body leads, or everything sounds like the same thud (tools/sound_surfaces.py measures whether they can be told apart). l and h: light and heavy, dB of [edge, body, low]. Stone has no boom: it does not give */
const HIT = { flesh: { e: 'edge_blade', b: 'body_flesh', l: [-15.4, -3.4, -10.4], h: [-10, 2, -3] }, bone: { e: 'edge_blade', b: 'body_bone', l: [-15.4, -3.9, -16.4], h: [-10, 1.5, -10] }, plate: { e: 'edge_steel', b: 'body_plate', l: [-9.4, -3.9, -14.4], h: [-4, 1.5, -7] }, hide: { e: 'edge_blade', b: 'body_hide', l: [-20.4, -3.4, -8.4], h: [-15, 2, -2] }, stone: { e: 'edge_steel', b: 'body_stone', l: [-16.4, -3.9, -18.4], h: [-11, 1.5, -10], dry: true }, chitin: { e: 'edge_blade', b: 'body_chitin', l: [-16.4, -3.9, -17.4], h: [-11, 1.5, -11] } };
const by = { blunt: 'edge_blunt', magic: 'edge_magic', bite: 'jaw' };
const BR = { light: -20, heavy: -12, hurt: -7, dead: -8 }, L = (set, db, o) => ({ set, db, ...o }), pick = { small: 's', man: 'm', big: 'b' };
/* name -> what is heard. o: the caller's options, w: { ground } where he stands.
   bus, pri 0..3 (who gives way when there are too many), hit: how far the music and the air dip under it (dB), part: how far the voices of the foes step aside for it, for an eighth of a second (dB; a death never does), busy: for how long nobody groans or cries out at the sight of him (seconds), clear: it opens the slow-motion muffle, peak: true when hitIn may be used, lead: hitIn when none is given, ahead: how long before the blow the whoosh is at its top, so the blow itself is heard clean */
export const MADE = {
  swing: o => o.heavy ? { bus: 'hero', pri: 2, part: 4, peak: true, lead: .34, ahead: .045, l: [L('swing_h', -2.5), L('ring', -14), L('armour', -13, { early: .16 })] } : { bus: 'hero', pri: 2, part: 4, peak: true, lead: .15, ahead: .03, l: [L('swing_l', -6.5), L('ring', -17)] },
  hit: o => { const t = HIT[o.on] || HIT.flesh, c = o.crit, k = o.heavy || c, [e0, b, w] = k ? t.h : t.l, e = e0 + (c ? 4 : 0), blunt = o.by === 'blunt'; return { bus: 'hits', pri: 3, hit: k ? 4.5 : 2.5, part: k ? 5.5 : 5, busy: k ? .25 : .16, clear: !!k, l: [L(by[o.by] || t.e, blunt ? (k ? -3 : -8) : by[o.by] ? (k ? -7 : -11) : e), L(t.b, b - (blunt ? 4 : 0)), L(k && !t.dry ? 'low_heavy' : 'low_light', w + (blunt ? 4 : 0))] }; },
  parry: () => ({ bus: 'hero', pri: 3, hit: 4.5, part: 5, busy: .3, vary: .02, l: [L('parry', 1), L('edge_steel', -5), L('low_heavy', -7)] }),
  shield: o => ({ bus: 'hits', pri: 3, hit: o.heavy ? 4 : 2, part: 4, busy: .16, l: [L('shield', o.heavy ? -2.5 : -5), L('wood', o.heavy ? -8 : -10), L(o.heavy ? 'low_heavy' : 'low_light', o.heavy ? -5 : -10)] }),
  stab_in: o => ({ bus: 'hits', pri: 3, hit: 5, part: 5, busy: .4, clear: true, l: [L('stab_in', .5), ...(o.on === 'stone' ? [L('body_stone', -5)] : [L('wet', -6, { delay: .05 })]), ...(o.on && o.on !== 'flesh' && o.on !== 'stone' ? [L(HIT[o.on]?.b || 'body_plate', -6)] : []), L('low_heavy', -3)] }),
  stab_out: () => ({ bus: 'hits', pri: 3, l: [L('stab_out', -4), L('ring', -14, { delay: .12 })] }),
  cut: o => { const t = HIT[o.on] || HIT.flesh, dry = o.on === 'stone' || o.on === 'bone'; return { bus: 'hits', pri: 3, hit: 6, part: 5.5, busy: .4, clear: true, l: [L(t.e, t.h[0] + 4), L(t.b, t.h[1] + 2), L('low_heavy', t.dry ? -8 : -1), ...(dry ? [L('body_bone', -8)] : [L('wet', -4, { delay: .03 }), L('body_bone', -9)])] }; },
  fall: (o, w) => { const z = pick[o.size] || 'm', g = 'gr_' + (o.ground || w.ground); return { bus: 'hits', pri: 1, hit: z === 'b' ? 3.5 : 0, l: [L('fall_' + z, { s: -8, m: -4, b: 0 }[z]), L(g, { s: -15, m: -12, b: -9 }[z]), ...(z === 'b' ? [L('low_heavy', -5)] : []), ...(o.on === 'plate' ? [L('clatter', -10, { delay: .03 })] : [])] }; },
  drag: () => ({ bus: 'step', pri: 0, l: [L('drag', -17)] }),
  foe_whoosh: o => { const z = pick[o.size] || 'm'; return { bus: 'hits', pri: 1, peak: true, lead: .2, ahead: .025, l: [L('whoosh_' + z, { s: -9, m: -7.5, b: -3.5 }[z])] }; },
  foe_step: (o, w) => o.size === 'big' ? { bus: 'step', pri: 1, l: [L('bigstep', -7), L('gr_' + (o.ground || w.ground), -19)] } : { bus: 'step', pri: 0, rate: o.size === 'small' ? 1.22 : .92, vary: .08, l: [L('step_' + (o.ground || w.ground), o.size === 'small' ? -20 : -18)] },
  quake: (o, w) => ({ bus: 'hits', pri: 3, hit: 6, busy: .3, l: [L('quake', 2), L('low_heavy', -1), L('gr_' + (o.ground || w.ground), -8)] }),
  cloth: () => ({ bus: 'hero', pri: 0, l: [L('cloth', -16)] }), armour: o => ({ bus: 'hero', pri: 0, l: [L('armour', o.heavy ? -12 : -16)] }), mail: () => ({ bus: 'step', pri: 0, l: [L('mail', -18)] }),
  dodge: o => ({ bus: 'hero', pri: 2, l: o.roll ? [L('roll', -7), L('mail', -15, { delay: .1 })] : [L('dodge', -8.5), L('mail', -17)] }),
  land: (o, w) => ({ bus: 'hero', pri: 1, l: [L('land', o.heavy ? -7 : -12), L('gr_' + (o.ground || w.ground), o.heavy ? -13 : -19), ...(o.heavy ? [L('low_light', -10)] : [])] }),
  step: (o, w) => ({ bus: 'step', pri: 1, vary: .07, l: [L('step_' + (o.ground || w.ground), -13)] }),
  breath: o => ({ bus: 'hero', pri: o.what === 'hurt' || o.what === 'dead' ? 2 : 1, vary: .025, l: [L('br_' + (o.what in BR ? o.what : 'light'), BR[o.what] ?? BR.light)] }),
  snake: o => ({ hiss: { bus: 'voice', pri: 3, hit: 3, vary: .03, l: [L('hiss', -2.5), L('throat', -11)] }, long: { bus: 'voice', pri: 3, hit: 4, vary: .02, l: [L('hisslong', 0), L('throat', -7)] }, throat: { bus: 'voice', pri: 1, l: [L('throat', -7)] }, strike: { bus: 'voice', pri: 3, peak: true, lead: .18, l: [L('strike', -1), L('whoosh_b', -5)] }, snap: { bus: 'hits', pri: 3, hit: 5, l: [L('jaw', 0), L('low_heavy', -4)] }, burst: { bus: 'hits', pri: 3, hit: 6, l: [L('burst', 4), L('low_heavy', 1)] }, dive: { bus: 'hits', pri: 2, l: [L('dive', -1)] }, hurt: { bus: 'voice', pri: 2, l: [L('snake_hurt', -3)] }, die: { bus: 'voice', pri: 3, hit: 3, l: [L('snake_die', 0)] }, slide: { bus: 'step', pri: 1, l: [L('slide', -9)] } })[o.what] || MADE.snake({ what: 'hiss' }),
  cast: o => ({ bus: 'hero', pri: 2, vary: .04, l: [L({ fire: 'fcast', frost: 'icast', storm: 'zcast', hex: 'hcast', web: 'wcast' }[o.el] || 'hcast', o.heavy ? -2 : -5)] }),
  spell: o => ({ bus: 'hits', pri: 2, l: [L({ fire: 'fhit', frost: 'ihit', storm: 'zhit' }[o.el] || 'hhit', o.heavy ? -1 : -4), L(o.heavy ? 'low_heavy' : 'low_light', o.heavy ? -5 : -8)] }),
  blast: o => ({ bus: 'hits', pri: 3, hit: 6, vary: .03, l: [L({ fire: 'fblast', frost: 'iblast', storm: 'zblast' }[o.el] || 'nova', 0), L('low_heavy', -5)] }),
  nova: () => ({ bus: 'hits', pri: 3, hit: 5, vary: .02, l: [L('nova', -1)] }),
  ground_burst: o => ({ bus: 'hits', pri: 2, hit: o.heavy ? 5 : 0, l: [L('gburst', o.heavy ? -2 : -8), ...(o.heavy ? [L('low_heavy', -4)] : [])] }),
  shatter: () => ({ bus: 'hits', pri: 3, hit: 3, l: [L('shatter', -3), L('low_light', -8)] }),
  drop: () => ({ bus: 'hits', pri: 2, l: [L('drop', -5)] }), 
  /* a spell is gathered. el left out: the last one he cast */
  charge: (o, w) => ({ bus: 'hero', pri: 1, vary: .02, l: [L({ fire: 'burn', frost: 'creep' }[o.el || w.el] || 'arc', -13)] }),
  /* not magic: gain (a place cleared, a point, a gift), omen (the dead are called, a trial begins), ready (the killing blow is open), stir (she wakes, or her strength is full) */
  gain: () => ({ bus: 'ui', pri: 2, vary: .02, l: [L('gain', -12)] }), omen: () => ({ bus: 'far', pri: 2, hit: 2, vary: .02, l: [L('omen', -6)] }), ready: () => ({ bus: 'hero', pri: 2, l: [L('ring', -9), L('armour', -16)] }), stir: () => ({ bus: 'far', pri: 2, l: [L('rattle', -9), L('throat', -11)] }),
  pull: () => ({ bus: 'hero', pri: 2, l: [L('pull', -9)] }) };
const ui = (set, db) => () => ({ bus: 'ui', pri: 2, vary: .02, l: [L(set, db)] }), far = set => () => ({ bus: 'far', pri: 0, vary: .06, l: [L(set, -14)] });
Object.assign(MADE, { click: ui('click', -16), uimove: ui('uimove', -20), uiok: ui('uiok', -16), uiback: ui('uiback', -18), page: ui('page', -14), found: ui('found', -14), coin: ui('coin', -12), drink: ui('drink', -10) });
MADE.door = () => ({ bus: 'hits', pri: 1, l: [L('door', -9)] }); MADE.bell = () => ({ bus: 'far', pri: 2, vary: 0, l: [L('bell', -4)] }); for (const k in SETS) if (k.startsWith('far_')) MADE[k] = far(k);
/* a voice. what: idle, alert, attack, hurt, die. A big one's coming (grand) is an event: louder, heard from twice as far, the music makes room, and it waits until a death or a heavy blow has passed. loud: how long a death fills the ear */
const BIG = new Set(['troll', 'king', 'dragonkin', 'gravelord', 'golem', 'queen', 'demon']);
export const say = (kind, what) => { const [f, pitch, more = 0] = WHO[kind] || WHO.ghoul, big = BIG.has(kind), grand = big && what === 'alert'; return { bus: 'voice', pri: grand ? 3 : { idle: 0, alert: 1, attack: 3, hurt: 1, die: 2 }[what] ?? 1, hit: grand ? 4.5 : what === 'attack' ? 3 : 0, busy: grand ? .8 : what === 'attack' ? .4 : 0, whole: grand || what === 'die', grand, near: grand ? .5 : big && what === 'attack' ? .7 : 1, loud: what === 'die' ? .4 : 0, rate: pitch, vary: .045, l: [L('v_' + f + '_' + what, (grand ? -1 : { idle: -14, alert: -6.5, attack: -3.5, hurt: -8, die: -4.5 }[what]) + more)] }; };

/* THE OLD NAMES. Calls written before the rebuild carry volumes that fitted the old files: ref is the volume that now counts as 1. as: the new name. A function sees the old options and may pick. flesh: true: held back when the same blow has already sounded on this frame, because the old code played the flesh on top of whatever else was struck */
const voiced = (kind, what, ref) => () => ({ voice: [kind, what], ref, rate: 1 });
export const OLD = {
  /* rate .9 is an execution: exec.js calls it .16 s before every blow (and swish .12 s before), so the top has to come that soon. lead: seconds to the blow */
  swing: o => { if ('hitIn' in o || 'heavy' in o) return null; const r = o.rate || 1; return { as: 'swing', o: { heavy: r < .95 }, ref: r < .95 ? .8 : .6, rate: 1, lead: r > .86 && r < .95 ? .155 : 0 }; },
  swish: (o, v) => { const r = o.rate || 1; return { as: 'foe_whoosh', o: { size: r < .65 ? 'big' : r < .95 ? 'man' : 'small' }, ref: .75, rate: 1, lead: r === .9 ? (v > .57 ? .115 : .25) : 0 }; },
  flesh: () => ({ as: 'hit', o: { on: 'flesh' }, ref: .5, flesh: true, rate: 1 }), /* pitched up it is main.js marking a lucky blow (crit) */ chop: o => ({ as: 'hit', o: { on: 'flesh', heavy: true }, ref: .7, flesh: true, crit: o.rate === 1.2, rate: 1 }), deep: () => ({ as: 'stab_in', ref: .85 }),
  hitstone: o => ({ as: 'hit', o: { on: 'stone', heavy: false }, ref: .6, blow: true, soft: o.rate }), clang: (o, v) => ({ as: 'shield', o: { heavy: v > .74 }, ref: .65, blow: true, rate: 1 }), thump: (o, v) => (o.rate || 1) <= .8 && v >= .7 ? { as: 'quake', ref: 1, rate: 1 } : { as: 'hit', o: { on: 'hide', by: 'blunt', heavy: v > .75 }, ref: .75, blow: true, rate: 1 },
  hurt: () => ({ as: 'breath', o: { what: 'hurt' }, ref: .8, and: { as: 'hit', o: { on: 'plate', by: 'blunt' } } }), roll: o => ({ as: 'dodge', o: { roll: (o.rate || 1) < 1.1 }, ref: .6, rate: 1 }), plate: () => ({ as: 'armour', o: { heavy: true }, ref: .35 }), creak: () => ({ as: 'mail', ref: .3 }), draw: () => ({ as: 'stab_out', ref: .55 }),
  burst: (o, v) => v >= 1 ? { as: 'snake', o: { what: 'burst' }, ref: 1, rate: 1 } : ({ as: 'ground_burst', o: { heavy: (o.rate || 1) <= .85 }, ref: .6, soft: o.rate }), snap: () => ({ as: 'snake', o: { what: 'snap' }, ref: .95 }), bstep: () => ({ as: 'foe_step', o: { size: 'big' }, ref: .5, rate: 1 }),
  hiss: o => { const r = o.rate || 1; return r > 1.4 ? { voice: ['spider', 'alert'], ref: .8, rate: 1 } : r < .62 ? { voice: ['queen', 'alert'], ref: .9, rate: 1 } : { as: 'snake', o: { what: 'hiss' }, ref: .8, rate: 1 }; },
  zmoan: o => { const r = o.rate || 1; return { voice: [r > 1.2 ? 'goblin' : r < .75 ? 'hexer' : 'ghoul', 'idle'], ref: .4, rate: 1 }; }, zdie: o => ({ voice: [(o.rate || 1) > 1.2 ? 'goblin' : 'ghoul', 'die'], ref: .8, rate: 1 }),
  dgrowl: o => { const r = o.rate || 1; return { voice: [r > 1.15 ? 'fallen' : r > .85 ? 'dragonkin' : r > .62 ? 'troll' : 'king', 'idle'], ref: .5, rate: 1 }; }, droar: o => { const r = o.rate || 1; return { voice: [r > 1.2 ? 'dragonkin' : r > .85 ? 'dragonkin' : r > .65 ? 'troll' : 'king', 'alert'], ref: .85, rate: 1 }; }, ddie: voiced('troll', 'die', .8), roarbig: voiced('demon', 'alert', .8),
  atk_dead: voiced('ghoul', 'attack', .8), atk_beast: voiced('goblin', 'attack', .8), atk_big: voiced('troll', 'attack', .8), atk_stone: voiced('golem', 'attack', .8), atk_spider: voiced('spider', 'attack', .8), die_stone: voiced('golem', 'die', .8), die_big: voiced('troll', 'die', .8), die_spider: voiced('spider', 'die', .8) };
for (const [n, el] of [['f', 'fire'], ['i', 'frost'], ['z', 'storm']]) { OLD[n + 'cast'] = o => ({ as: 'cast', o: { el, heavy: (o.rate || 1) < .85 }, ref: .6, rate: 1 }); OLD[n + 'hit'] = (o, v) => ({ as: 'spell', o: { el, heavy: v > .7 }, ref: .5, rate: 1 }); OLD[n + 'blast'] = () => ({ as: 'blast', o: { el }, ref: .9, rate: 1 }); }
/* one crackle used to stand for a spell being gathered and for a dozen things that are no magic at all. They are told apart by the volume and pitch they were given */
OLD.charge = (o, v) => { if (o.el) return null; const r = o.rate || 1, at = (a, b) => Math.abs(v - a) < .01 && Math.abs(r - b) < .01; return o.vary === 0 || at(.7, 1.7) || v === 1 && r === 1 ? { as: 'charge', ref: v, rate: 1 } : r <= .8 ? { as: 'omen', ref: .75, rate: 1 } : at(.5, 2) ? { as: 'ready', ref: .5, rate: 1 } : at(.6, 1.8) || at(.8, 1.5) || at(.7, 1.5) || at(.8, 1.6) || at(.8, 1.2) || at(.35, 1.8) ? { as: 'stir', ref: .7, rate: 1 } : { as: 'gain', ref: .6, rate: 1 + (r - 1.5) * .3 }; };
OLD.cast = o => o.el ? null : ({ as: 'cast', o: { el: 'hex' }, ref: .45, rate: 1 });
for (const [n, ref] of Object.entries({ click: .5, uimove: .35, uiok: .5, uiback: .5, page: .5, found: .4, coin: .5, drink: .6, door: .5, bell: .95, drop: .7, pull: .7, nova: .95, shatter: .8, parry: .95 })) OLD[n] = () => ({ as: n, ref });

/* what a call means. Answers { bus, pri, hit, peak, lead, rate, vary, db, l: [...] } or null for an unknown name. frame: { blow, crit }: the moments of the last blow and of the last lucky one, for flesh above. play('crit') makes no sound: it says that the blow struck on this same frame is a lucky one */
export function make(name, vol, o, w, frame) {
  let r = null, m, db = 0, rate = o.rate || 1; if (name === 'crit') { if (frame) frame.crit = w.t; return r; } if (name === 'hit' && frame?.crit === w.t && !o.crit) o = { ...o, crit: true }; /* the killing cut has the surface in it already: the plain hit of the same frame would only double it */ if (name === 'hit' && frame?.kill === w.t) return r; if (frame && /^(hit|cut|stab_in)$/.test(name)) { frame.blow = w.t; if (name !== 'hit') frame.kill = w.t; } const old = OLD[name]?.(o, vol);
  if (old) {
    if (old.flesh && frame && frame.blow === w.t) return null; if (frame && old.crit) frame.crit = w.t; if (frame && (old.blow || old.flesh || name === 'deep')) frame.blow = w.t;
    db = 20 * Math.log10(Math.min(1.5, Math.max(.05, vol / old.ref))); if (old.rate) rate = old.rate; if (old.soft) rate = 1 + (old.soft - 1) * .5; m = old.voice ? say(...old.voice) : MADE[old.as]({ ...o, ...old.o }, w); if (old.lead) m = { ...m, lead: old.lead }; if (old.flesh) m = { ...m, meat: true }; if (old.and) m = { ...m, l: [...m.l, ...MADE[old.and.as](old.and.o, w).l] };
  } else if (MADE[name]) { m = MADE[name](o, w); db = 20 * Math.log10(Math.max(.01, vol)); }
  if (!m) return r; if (/^([fiz])(cast|blast)$/.test(name)) w.el = { f: 'fire', i: 'frost', z: 'storm' }[name[0]]; else if ((name === 'cast' || name === 'blast') && /^(fire|frost|storm)$/.test(o.el)) w.el = o.el; return { ...m, db, rate: rate * (m.rate || 1), vary: o.vary ?? m.vary ?? .05, pri: o.pri ?? m.pri };
}

/* THE ROOM made from noise: a wall or two near by, then a tail in three bands, the high ones dying first. Energy 1, so wet means the same in every place. Always the same numbers, so the tools hear what the game does */
export function impulse(name, sr) {
  const r = ROOMS[name], n = Math.round(sr * (r.pre + r.t * 1.05)), out = [new Float32Array(n), new Float32Array(n)]; let seed = 7; for (const c of name) seed = seed * 31 + c.charCodeAt(0) | 0; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d); seed = Math.imul(seed ^ seed >>> 12, 0x297a2d39); seed ^= seed >>> 15; return (seed >>> 0) / 2147483648 - 1; };
  const a1 = 1 - Math.exp(-6.283 * 900 / sr), a2 = 1 - Math.exp(-6.283 * 4200 / sr), a0 = 1 - Math.exp(-6.283 * 120 / sr), p = Math.round(r.pre * sr), k1 = Math.exp(-6.908 / (r.t * sr)), k2 = Math.exp(-6.908 / (r.t / r.dark * sr)), k3 = Math.exp(-6.908 / (r.t / r.dark / 2 * sr)); let e = 0;
  for (let c = 0; c < 2; c++) {
    const o = out[c]; let l0 = 0, l1 = 0, l2 = 0, g1 = 1, g2 = 1, g3 = 1; const grow = .012 * sr;
    for (let i = p; i < n; i++) { const x = rnd(); l1 += a1 * (x - l1); l2 += a2 * (x - l2); l0 += a0 * (l1 - l0); const up = Math.min(1, (i - p) / grow); o[i] = up * ((l1 - l0) * g1 * 2.2 + (l2 - l1) * g2 * .9 + (x - l2) * g3 * .35); g1 *= k1; g2 *= k2; g3 *= k3; }
    /* the near walls: short soft smears, not clicks, at slightly other times left and right */
    for (const [t, v] of r.early) { const at = Math.round((t * (c ? 1.07 : 1)) * sr), w = Math.round(.0022 * sr); let y = 0; for (let i = 0; i < w * 3 && at + i < n; i++) { y += .35 * (rnd() - y); o[at + i] += y * v * Math.exp(-i / w) * 2.4; } }
    for (let i = 0; i < n; i++) e += o[i] * o[i] / 2;
  }
  const g = 1 / Math.sqrt(e); for (const o of out) for (let i = 0; i < n; i++) o[i] *= g; return out;
}
