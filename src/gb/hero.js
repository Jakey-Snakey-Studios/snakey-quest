/* Everything that lasts between fights: level, skills, gear, gold, quests and what has been found. `ST` is what all of it adds up to.
   Outside the story (quick battles, tests) ST holds the plain numbers, so those fights are the same for everybody. */
import { CHOICES, NAMED } from './lines.js';
import * as NUM from './numbers.js';
/* so that main.js reads the numbers through here, and the simulators find them */ export { NUM };
const KEY = 'sq-save-1', BACK = 'sq-save-1b', OTHER = 'sq-save-1f';
export const GRADES = ['Plain', 'Fine', 'Rare', 'Legendary'], GCOL = ['#d9c8a4', '#7fd08a', '#7db4ff', '#ffb84a'], GHEX = [0xd9c8a4, 0x7fd08a, 0x7db4ff, 0xffb84a];
const BASE = { hp: 100, mana: 100, regen: 1, sword: 1, bolt: 1, boom: 1, boomR: 1, boomCost: 0, chain: 0, counterWin: 0, counterDmg: 1, finHeal: 0, storm: 1, cobraT: 0, cobra: 1, take: 1, crit: 0, steal: 0, gold: 1, xp: 1, dodge: 0, el: '', jump: 0, chill: 0, shed: 0, spread: 0, split: 0, gap: 0, toss: 0, late: 0, ward: 0, brand: 0, /* the rule of the named piece in each slot */ rs: '', ra: '', rc: '' };
export const ST = { ...BASE };

/* three branches of six. Each skill opens once the one above it has a point. per = what one point adds */
export const SKILLS = [
  { id: 'edge', br: 'Sword', name: 'Keen Edge', max: 3, text: '+8% sword damage per rank.', per: { sword: .08 } },
  { id: 'price', br: 'Sword', name: 'Blood Price', max: 2, text: 'Executions restore 6 more health per rank.', per: { finHeal: 6 } },
  { id: 'read', br: 'Sword', name: 'Read The Blow', max: 2, text: '0.06 more seconds to counter per rank. A second counter in a row throws everyone it hits, further at rank 2.', per: { counterWin: .06, toss: 1 } },
  { id: 'flow', br: 'Sword', name: 'Unbroken', max: 2, text: 'Execute Anyone needs 2 fewer streak hits per rank.', per: { chain: 2 } },
  { id: 'crit', br: 'Sword', name: 'Find The Gap', max: 3, text: 'Lunge and dodge strike: +30% damage, one more foe hit and a longer reach per rank.', per: { gap: 1 } },
  { id: 'dread', br: 'Sword', name: 'Dread', max: 1, text: 'An execution dazes the nearest small foe, ready for the next one.', per: { spread: 1 } },
  { id: 'bolt', br: 'Magic', name: 'Bright Bolts', max: 3, text: 'Every third bolt throws two more, at 35, 45, then 55% strength. Lightning instead jumps once more per rank.', per: { split: 1 } },
  { id: 'well', br: 'Magic', name: 'Deep Well', max: 3, text: '+15 magic per rank.', per: { mana: 15 } },
  { id: 'wide', br: 'Magic', name: 'Wide Explosion', max: 2, text: 'Explosion: +12% reach and +25% damage per rank.', per: { boomR: .12, boom: .25 } },
  { id: 'thrift', br: 'Magic', name: 'Thrift', max: 2, text: 'The explosion costs 6 less magic per rank.', per: { boomCost: 6 } },
  { id: 'jump', br: 'Magic', name: 'Forked Bolt', max: 2, text: 'Bolts jump to one more foe per rank.', per: { jump: 1 } },
  { id: 'frost', br: 'Magic', name: 'Deep Cold', max: 1, text: 'Frozen foes stay frozen 0.8 seconds longer, and every explosion chills.', per: { chill: 1 } },
  { id: 'storm', br: 'Cobra', name: 'Gathering Storm', max: 3, text: 'A last-moment dodge fills 5% of the Cobra ring per rank.', per: { late: 1 } },
  { id: 'scale', br: 'Cobra', name: 'Scaled Skin', max: 3, text: 'After an execution, the next hit on you does 30% less damage per rank.', per: { ward: .3 } },
  { id: 'fang', br: 'Cobra', name: 'Venom Fang', max: 2, text: 'The Cobra’s bite leaves 2 marks, or 3 at rank 2. Heavy strikes and counters burst them.', per: { brand: 1 } },
  { id: 'long', br: 'Cobra', name: 'Long Call', max: 2, text: 'The Cobra stays 3 seconds longer per rank.', per: { cobraT: 3 } },
  { id: 'coil', br: 'Cobra', name: 'Coiled', max: 2, text: 'Dodge recovers 0.1 seconds faster per rank.', per: { dodge: .1 } },
  { id: 'shed', br: 'Cobra', name: 'Shed Skin', max: 1, text: 'Once per fight, survive a killing blow with 30% health.', per: { shed: 1 } },
];
export const BRANCHES = ['Sword', 'Magic', 'Cobra'], MAXLV = 20;
/* these six did something else before version 2 of the skills: a save from then gets its points in them back, once */
const NEW_MEANING = ['read', 'crit', 'bolt', 'storm', 'scale', 'fang'];
/* one power from each boss, kept in S.gifts: 1 = has it, 2 = has also been shown how to use it. quest: the one that is done once that boss is dead (the Queen has none of her own, only her camp). What they do is in magic.js (Powers) */
export const GIFTS = [
  { id: 'skin', kind: 'king', quest: 'king', from: 'The Ruin King', name: 'False Skin', text: 'Dodge at the last moment and a skin stays behind. Foes attack it for 2 seconds.' },
  { id: 'grave', kind: 'gravelord', quest: 'vboss', from: 'The Gravelord', name: 'Grave Call', text: 'After an execution, the Cobra comes up and bites the next foe.' },
  { id: 'wave', kind: 'golem', quest: 'pboss', from: 'The Bridge Keeper', name: 'Stone Coil', text: 'Hold guard for a second, then let go. The ground breaks for 4 metres ahead.' },
  { id: 'lash', kind: 'queen', camp: 'The Nest', quest: 'ccamps', from: 'The Queen Of The Nest', name: 'Lash', text: 'With half a Cobra ring, the Cobra button pulls one foe to you. A full ring still calls her.' },
];
/* the boss of this kind is dead: the power, when it is a new one */
export function give(kind) { const g = GIFTS.find(q => q.kind === kind); if (!g || S.gifts?.[g.id]) return null; (S.gifts ||= {})[g.id] = 1; return g; }
/* the four of them in a row, for the top of the skill page: the name, and who has it. What each one does is on the Moves page, once he has it */
export const giftText = (s = S) => `<span class="gifts"><em>Boss Powers</em>${GIFTS.map(g => { const on = s.gifts?.[g.id]; return `<span class="${on ? 'on' : ''}"><b>${g.name}</b>${on ? 'See Moves' : `Beat ${g.from}`}</span>`; }).join('')}</span>`;
export const EL = { fire: ['Fire', 'Sets foes burning', 'fire', 0xff7a2c], frost: ['Frost', 'Slows foes down', 'snowflake-1', 0x8fd0ff], storm: ['Lightning', 'Jumps to a second foe', 'lightning-storm', 0xb48cff], blood: ['Blood', 'Gives back a little health with each blow', 'blood', 0xff4a4a] };
/* what a better piece can carry: [stat, lowest, highest, how it reads] */
const AFFIX = { crit: [.03, .08, v => `+${pc(v)} critical chance (double damage)`], bolt: [.06, .16, v => `+${pc(v)} bolt damage`], boom: [.1, .25, v => `+${pc(v)} explosion damage`], storm: [.08, .18, v => `Cobra ring fills ${pc(v)} faster`], gold: [.12, .35, v => `+${pc(v)} gold found`], xp: [.06, .15, v => `+${pc(v)} experience`], regen: [.1, .3, v => `+${pc(v)} magic regeneration`], finHeal: [2, 6, v => `Executions heal ${Math.round(v)} more`], take: [-.06, -.02, v => `${pc(-v)} less damage taken`], mana: [8, 22, v => `${Math.round(v)} more magic`] };
const pc = v => Math.round(v * 100) + '%', ON = { sword: ['crit', 'storm', 'finHeal', 'xp'], armour: ['take', 'finHeal', 'regen', 'gold'], charm: Object.keys(AFFIX) };
const NAMES = { sword: { '': ['Guard Sword', 'Longsword', 'Damascus Blade', "Champion's Blade"], fire: ['', 'Ember Blade', 'Furnace Blade', 'Dragonfire'], frost: ['', 'Rime Blade', 'Winter Blade', 'The Long Night'], storm: ['', 'Spark Blade', 'Thunder Blade', 'Stormcaller'], blood: ['', 'Thorn Blade', 'Leech Blade', 'The Red Debt'] }, armour: ['Guard Plate', 'Tempered Plate', 'Knight Plate', "King's Plate"], charm: ['Copper Charm', 'Silver Charm', 'Moonstone Charm', 'Snake Eye Charm'] };
export const ICON = { sword: 'broadsword', armour: 'breastplate', charm: 'gem-pendant' };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

export const newSave = () => ({ v: 1, lv: 1, xp: 0, pts: 0, skills: {}, gifts: {}, gold: 0, potions: 2, potMax: 3, hearts: 0, wells: 0, bag: [], gear: { sword: null, armour: null, charm: null }, nid: 1, quests: {}, bounties: [], flags: {}, camps: {}, chests: {}, shrines: {}, fires: {}, caps: {}, area: 'town', favour: null, held: {}, favours: {}, /* notes: what he has read. choice: { morrow: 'spared' or 'ended', stone: 'gem' or 'snake' }. prizes: one-time gifts already given. fund: steps of the town statue paid for. over: talk already overheard */ notes: {}, choice: {}, prizes: {}, fund: 0, over: {}, kills: 0, fins: 0, time: 0, deaths: 0, hard: 1, best: 0, streak: 0, round: 1 });
export let S = newSave();
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const good = d => d && d.v === 1 && d.lv >= 1 && d.gear && Array.isArray(d.bag);
const read = k => { try { const d = JSON.parse(store()?.getItem(k) || 'null'); if (!good(d)) return null; /* a field written as null counts as missing */ const s = newSave(); for (const n in d) if (d[n] !== null || s[n] === null || !(n in s)) s[n] = d[n]; return s; } catch { return null; } };
/* the last good save is kept beside the new one, so one that was cut short never loses the game */
export const hasSave = () => !!(read(KEY) || read(BACK));
export function load() { const d = read(KEY) || read(BACK); if (d) S = settle(d); sum(); return !!d; }
/* a save from before the choices: Morrow was put to rest and the stone went to the Gem Cutter. And the pieces he was given for favours learn to grow, once */
export function settle(s) {
  s.choice ||= {}; if (s.quests.raid1 === 'done') s.choice.morrow ||= 'ended'; if (s.favours?.gem) s.choice.stone ||= 'gem';
  if (!s.grown) { s.grown = 1; const l = [...Object.values(s.gear), ...s.bag].filter(it => it && it.g === 3); for (const [who, slot, el] of [['smith', 'sword', 'fire'], ['trader', 'armour'], ['scout', 'charm'], ['engineer', 'sword', 'storm'], ['gem', 'charm']]) { if (!s.favours?.[who]) continue; const it = l.find(q => !q.grow && q.slot === slot && (!el || q.el === el)); if (it) it.grow = 1; } }
  /* the powers of the bosses he has already beaten. A second run means he has beaten them all */ s.gifts ||= {}; for (const g of GIFTS) if (!s.gifts[g.id] && ((s.round || 1) > 1 || s.quests?.[g.quest] === 'done' || (g.camp && s.camps?.[g.camp]))) s.gifts[g.id] = 1;
  /* back: how many points he was given back, until main.js has told him */ if ((s.skv || 1) < 2) { s.skv = 2; let n = 0; for (const k of NEW_MEANING) { n += s.skills?.[k] || 0; if (s.skills) delete s.skills[k]; } if (n) { s.pts += n; s.back = n; } } return s;
}
export const peek = () => read(KEY) || read(BACK);
let hold = false; export const noSave = v => { hold = v; };
/* a save that fails is said out loud: the menus put the line on screen. Once, then again only if it worked in between or five minutes have gone by */
let tellFail = null, failAt = 0; export const onSaveFail = f => { tellFail = f; };
const failed = () => { const t = Date.now(); if (t - failAt > 3e5) { failAt = t; tellFail?.(); } return false; };
export function save() { if (hold) return false; const s = store(); if (!s) return failed(); try { const old = s.getItem(KEY); try { if (old && read(KEY)) s.setItem(BACK, old); } catch { /* no room for the spare: the game itself still matters more */ } s.setItem(KEY, JSON.stringify(S)); failAt = 0; return true; } catch { return failed(); } }
/* one more game can be set aside: the finished one, when the story starts again. Opening it trades places with the one in play, so neither is lost */
export const other = () => read(OTHER);
export function keepDone() { if (hold) return true; const s = store(); if (!s) return failed(); try { s.setItem(OTHER, JSON.stringify(S)); return true; } catch { return failed(); } }
export function swapSave() { const s = store(), b = s && read(OTHER) && s.getItem(OTHER); if (!b) return false; const a = s.getItem(read(KEY) ? KEY : BACK); try { if (a) s.setItem(OTHER, a); else s.removeItem(OTHER); s.setItem(KEY, b); return true; } catch { try { s.setItem(OTHER, b); } catch { /* it was there a moment ago */ } return failed(); } }
export function fresh() { S = newSave(); S.grown = 1; S.skv = 2; S.gear.sword = make('sword', 1, 0); S.gear.armour = make('armour', 1, 0); sum(); }

/* experience for the next level */
export const need = lv => Math.round(120 * Math.pow(lv, 1.32));
/* gives experience; returns how many levels that made */
export function gain(n) { if (S.lv >= MAXLV) return 0; S.xp += Math.max(1, Math.round(n * ST.xp)); let up = 0; while (S.lv < MAXLV && S.xp >= need(S.lv)) { S.xp -= need(S.lv); S.lv++; S.pts++; up++; } if (S.lv >= MAXLV) S.xp = 0; if (up) sum(); return up; }
export const pay = n => { if (S.gold < n) return false; S.gold -= n; return true; };

export function make(slot, lv, grade, el) {
  const it = { id: S.nid++, slot, lv: Math.max(1, Math.round(lv)), g: grade, up: 0, el: '', st: {} }; if (slot === 'sword' && grade > 0) it.el = el ?? (Math.random() < .3 + grade * .2 ? pick(Object.keys(EL)) : '');
  const l = ON[slot].slice(); for (let i = slot === 'charm' ? -1 : 0; i < grade; i++) { if (!l.length) break; const k = l.splice(Math.random() * l.length | 0, 1)[0], [a, b] = AFFIX[k]; const v = k === 'take' ? rnd(b, a) : rnd(a, b); it.st[k] = a > 1 || b > 1 ? Math.round(v) : +v.toFixed(3); }
  it.name = slot === 'sword' ? NAMES.sword[it.el][grade] || NAMES.sword[''][grade] : NAMES[slot][grade]; return it;
}
/* one more effect for a piece, one it does not have yet: [stat, how much]. null when it has them all */
export function extra(it) { const l = ON[it.slot].filter(k => !(k in it.st)); if (!l.length) return null; const k = pick(l), [a, b] = AFFIX[k], v = rnd(a, b); return [k, a > 1 || b > 1 ? Math.round(v) : +v.toFixed(3)]; }
/* luck 0 = a plain foe, 1 = a chest (never plain), 2 = a captain, 3 = a boss */
export function roll(luck = 0) { const r = Math.random(), g = luck >= 3 ? (r < .35 ? 3 : 2) : luck >= 2 ? (r < .1 ? 3 : r < .5 ? 2 : 1) : luck >= 1 ? (r < .03 ? 3 : r < .2 ? 2 : 1) : r < .01 ? 3 : r < .06 ? 2 : r < .3 ? 1 : 0; return make(pick(['sword', 'armour', 'charm']), S.lv + (Math.random() < .4 ? 1 : 0), g); }
/* what a piece does for him, before its extras. A charm does for bolts and the explosion what a sword does for the blade, on the same slope */
export const power = it => { const l = it.lv + it.up * 1.5, k = 1 + it.g * .25; return it.slot === 'armour' ? Math.round((l - 1) * 5 * k + it.g * 6) : (l - 1) * .045 * k + it.g * .05; };
/* better than what he wears: stronger, or just as strong with a finer make */
export const better = it => { const on = S.gear[it.slot]; if (!on) return true; if (on === it) return false; const d = power(it) - power(on), e = it.slot === 'armour' ? .5 : .004; return d > e || (d > -e && it.g > on.g); };
/* a piece as it will be once he wears it: the ones that grow with him catch up at that moment. A copy, so looking changes nothing */
export const worn = it => it?.grow && it.lv < S.lv + 1 ? { ...it, lv: S.lv + 1 } : it;
/* a piece after one more time under the hammer, also as a copy */
export const improved = it => { const q = { ...it, up: it.up + 1, st: { ...it.st } }; if (it.slot === 'charm') for (const k in q.st) q.st[k] = +(q.st[k] * 1.12).toFixed(3); return q; };
/* what ST would be with this piece on. Everything is put back before anybody can see it */
export function tryOn(it) { const old = S.gear[it.slot]; S.gear[it.slot] = worn(it); sum(); const r = { ...ST }; S.gear[it.slot] = old; sum(); return r; }
export const worth = it => Math.round((12 + it.lv * 5) * (1 + it.g * 1.3) + it.up * 15), upCost = it => Math.round((30 + it.lv * 12) * (1 + it.up * .7) * (1 + it.g * .35)), MAXUP = 5;
export const lines = it => [it.slot === 'sword' ? `Sword damage +${pc(power(it))}` : it.slot === 'armour' ? `Health +${power(it)}` : `Bolts and explosion +${pc(power(it))}`, it.el ? `${EL[it.el][0]}: ${EL[it.el][1].toLowerCase()}` : '', ...Object.entries(it.st).map(([k, v]) => AFFIX[k][2](v)), trait(it)?.[1], it.grow ? 'Grows with you while you wear it' : ''].filter(Boolean);
/* a named Legendary piece has one rule that changes how he fights, told by its name, so pieces in old saves have theirs too. [what gear.js calls it, the words on the piece]. One slot, one piece, one rule */
const TRAIT = {
  Dragonfire: ['line', 'A heavy strike leaves a line of fire on the ground'],
  'The Long Night': ['ice', 'A heavy strike chills a foe. A heavy strike on a chilled foe cuts everyone near it'],
  Stormcaller: ['spark', 'A counter throws a spark at the next foe'],
  'The Red Debt': ['debt', `Below half health, every blow of the sword gives back ${NUM.RULE.debt.heal} health`],
  "Champion's Blade": ['next', 'After an execution, the next strike hits twice as hard'],
  [NAMED.c10]: ['bow', 'An execution throws the small foes close by off their feet'],
  "King's Plate": ['first', 'The first swing that would land in each fight is thrown back'],
  [NAMED.c11]: ['spite', 'A small foe that lands a blow is thrown off its feet'],
  [NAMED.coat]: ['warm', 'Between fights, health slowly comes back'],
  'Snake Eye Charm': ['drink', 'A potion also fills a third of the Cobra ring'],
  [NAMED.c12]: ['fang', `Each bite of the Cobra gives back ${NUM.RULE.fang.heal} health`],
  [NAMED.reader]: ['look', 'When a bolt puts a foe down, a spark jumps to the next one'],
};
export const trait = it => it?.g === 3 && TRAIT[it.name] || null;
export const title = it => it.name + (it.up ? ' +' + it.up : ''), BAG = 24;
/* true if there was room. A full bag sells its poorest unused piece to make room, so nothing good is ever left behind */
export function take(it) { let sold = null; if (S.bag.length >= BAG) { let w = 1e9, n = -1; S.bag.forEach((q, i) => { const v = worth(q); if (v < w) { w = v; n = i; } }); if (worth(it) <= w) { S.gold += worth(it) / 2 | 0; return it; } sold = S.bag.splice(n, 1)[0]; S.gold += w / 2 | 0; } S.bag.push(it); return sold; }
export function wear(it) { const i = S.bag.indexOf(it); if (i < 0) return; S.bag.splice(i, 1); const old = S.gear[it.slot]; S.gear[it.slot] = it; if (old) S.bag.push(old); sum(); }
export function sell(it) { const i = S.bag.indexOf(it); if (i < 0) return 0; S.bag.splice(i, 1); const n = worth(it) / 2 | 0; S.gold += n; return n; }
/* ---------- the Armourer moves the + work between two pieces of the same slot: they trade places, so no work is ever lost. The price is a part of what the work on the better one costs ---------- */
const GROW = 1.12, workCost = it => { let n = 0; for (let u = 0; u < it.up; u++) n += upCost({ ...it, up: u }); return n; };
export const moveCost = from => Math.round(workCost(from) * NUM.MOVE), canMove = (from, to) => !!from && !!to && from !== to && from.slot === to.slot && from.up > to.up;
/* on a charm each + also made its extras grow, so they go up on one and down on the other, never under the least such an extra can be (a charm that was cut again after the work never had that growth) */
function regrow(it, n) { if (it.slot !== 'charm' || !n) return; for (const k in it.st) { const v = it.st[k], w = v * GROW ** n, a = AFFIX[k], least = !a ? 0 : k === 'take' ? a[1] : a[0]; it.st[k] = +(n > 0 ? w : k === 'take' ? Math.max(v, Math.min(w, least)) : Math.min(v, Math.max(w, least))).toFixed(3); } }
export function moveWork(from, to) { if (!canMove(from, to) || !pay(moveCost(from))) return false; const n = from.up - to.up; to.up += n; from.up -= n; regrow(to, n); regrow(from, -n); sum(); return true; }
/* the page of it: every piece in the bag with more work on it than the one he wears. text: how a piece is described. done: after a move, for the sound and the save */
export const workRows = (text, done) => S.bag.filter(it => canMove(it, S.gear[it.slot])).map(it => { const on = S.gear[it.slot], c = moveCost(it); return { name: title(it), icon: ICON[it.slot], tint: GCOL[it.g], right: c + ' Gold', off: S.gold < c, act: 'Move', detail: `${text(it)}<br><i>The +${it.up} goes to:</i> ${on.name}${on.up ? `, and its +${on.up} comes back` : ''}<br><i>It becomes:</i> ${lines({ ...on, up: it.up })[0]}`, pick: () => { if (moveWork(it, on)) done?.(); } }; });
export const canLearn = k => { const i = SKILLS.findIndex(s => s.id === k), s = SKILLS[i], up = SKILLS[i - 1]; return S.pts > 0 && (S.skills[k] || 0) < s.max && (!up || up.br !== s.br || (S.skills[up.id] || 0) > 0); };
export function learn(k) { if (!canLearn(k)) return false; S.skills[k] = (S.skills[k] || 0) + 1; S.pts--; sum(); return true; }
export function forget() { let n = 0; for (const k in S.skills) n += S.skills[k]; S.skills = {}; S.pts += n; sum(); return n; }

let live = false;
/* story on or off, then add everything up */
export function sum(on = live) {
  live = on; Object.assign(ST, BASE); if (!on) return ST; const l = S.lv - 1; ST.hp += l * 5 + S.hearts * 15; ST.mana += l * 2 + S.wells * 12; if (S.choice?.stone === 'snake') ST.cobraT += 4; /* a prize with a story keeps a level ahead of him while he wears it */ for (const it of Object.values(S.gear)) if (it?.grow && it.lv < S.lv + 1) it.lv = S.lv + 1; ST.sword += l * .035; ST.bolt += l * .045; ST.boom += l * .045; ST.cobra += l * .045;
  for (const s of SKILLS) { const n = S.skills[s.id] || 0; if (n) for (const k in s.per) ST[k] += s.per[k] * n; }
  for (const it of Object.values(S.gear)) { if (!it) continue; if (it.slot === 'sword') { ST.sword += power(it); ST.el = it.el; } if (it.slot === 'armour') ST.hp += power(it); if (it.slot === 'charm') { const p = power(it); ST.bolt += p; ST.boom += p; } for (const k in it.st) ST[k] += it.st[k]; const r = trait(it); if (r) ST['r' + it.slot[0]] = r[0]; }
  ST.take = Math.max(.55, ST.take); return ST;
}
/* how strong foes are, for a hero of the level an area is meant for. small: a plain small foe, which gains less for each level from the pass on. All the numbers, and the dial on top, are in numbers.js */
export const foeK = (lv, small = false) => { const { FOE, SETTING, DIAL, DIAL_TO } = NUM, h = 1 + (DIAL - 1) * DIAL_TO.hp, d = 1 + (DIAL - 1) * DIAL_TO.dmg; if (!live) return { hp: h, dmg: d }; const l = Math.max(0, lv - 1), late = small ? Math.max(0, lv - FOE.later) : 0; return { hp: (FOE.hp + l * FOE.hpLevel - late * (FOE.hpLevel - FOE.hpLevelLater)) * (SETTING.hp[S.hard] ?? 1) * h, dmg: (FOE.dmg + l * FOE.dmgLevel) * (SETTING.dmg[S.hard] ?? 1) * d }; };
/* how strong the foes of an area are. p: its line in areas.js, n: camps down, all: how many it has, i: its place in the order. A saved area grows with him, but only a little past the strongest it ever was, so going back feels strong. In a later run all of them keep up with him */
export const areaLevel = (p, n, all, saved, i, s = S) => Math.max(p.base + n * p.step, saved ? Math.min(s.lv - .5, p.base + all * p.step + NUM.AREA.over) : 1, s.round > 1 ? s.lv + i + s.round - 2 : 1);
export const live_ = () => live;
/* the shop puts out new goods the next time it is opened: after a camp, a bounty, a raid or a pit fight, as well as on a new level */
export const restock = (s = S) => { s.stock = null; };

/* ---------- the record: everything he has done in this save, not only since the last fight ---------- */
const ALL = { people: 9, favours: 9, statues: 13, chests: 56, camps: 16 }, STEPS = ['siege', 'talk', 'camps', 'king', 'home', 'vcamps', 'vboss', 'vhome', 'raid1', 'pcamps', 'pboss', 'phome', 'raid2', 'ccamps', 'cboss', 'chome'];
/* called with every blow in a row; only the story keeps it */
export const longest = n => { if (live && n > (S.streak || 0)) S.streak = n; };
export function record(s = S) {
  const n = (o, most, re) => Math.min(most, Object.keys(o || {}).filter(k => o[k] && (!re || re.test(k))).length), r = { time: s.time || 0, foes: s.kills || 0, falls: s.deaths || 0, fins: s.fins || 0, streak: s.streak || 0, people: n(s.flags, ALL.people, /^free_/), favours: n(s.favours, ALL.favours), statues: n(s.shrines, ALL.statues), chests: n(s.chests, ALL.chests), camps: n(s.camps, ALL.camps), round: s.round || 1, all: ALL };
  /* the last step he finished counts for all before it: older saves were made before some of them existed */
  let k = STEPS.length; while (k && s.quests?.[STEPS[k - 1]] !== 'done') k--; r.story = k / STEPS.length;
  r.pct = Math.floor(r.story * 40 + r.camps / ALL.camps * 10 + r.people / ALL.people * 10 + r.favours / ALL.favours * 15 + r.statues / ALL.statues * 10 + r.chests / ALL.chests * 15 + 1e-6); return r;
}
export const clock = t => { const h = t / 3600 | 0, m = (t / 60 | 0) % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(Math.floor(t % 60)).padStart(2, '0')}s`; };
/* the same nine lines wherever the record is shown: [number, words, icon] */
export const recordLines = (s = S) => { const r = record(s), of = k => `${r[k]} / ${ALL[k]}`; return [[clock(r.time), 'Time Played', 'campfire'], [r.foes, 'Foes Down', 'skull'], [r.fins, 'Executions', 'broadsword'], [r.falls, 'Falls', 'blood'], [r.streak, 'Best Streak', 'crossed-swords'], [of('people'), 'People Freed', 'hearts'], [of('favours'), 'Favours Done', 'scroll-unfurled'], [of('statues'), 'Trials Passed', 'upgrade'], [of('chests'), 'Chests Opened', 'locked-chest']]; };
/* the journal's page of it */
export const recordPage = () => { const r = record(); return { title: 'Record', sub: `${r.pct}% Complete${r.round > 1 ? ` &middot; Run ${r.round}` : ''}`, rows: [...recordLines().map(([v, w, icon]) => ({ name: w, icon, right: String(v) })), ...Object.entries(CHOICES).filter(([k, c]) => c[1][S.choice?.[k]]).map(([k, [name, how]], i) => ({ group: i ? '' : 'What You Chose', name, icon: 'scroll-unfurled', right: how[S.choice[k]][0], detail: `<b>${name}</b>${how[S.choice[k]][1]}<br><br>` }))], side: `<b>${r.pct}% Complete</b>The story, camps, people, favours, trials and chests all count.${r.round > 1 ? '<br><br>Camps, chests and the story are counted again in each run.' : ''}` }; };
/* asked once more before the story starts again. go runs only when a copy of this game is safely put aside */
export const againPage = (title, go, no) => { const o = other(); return { talk: true, title, sub: `Run ${(S.round || 1) + 1}`, back: no, text: 'You keep your level, your skills, your gear and your gold. The camps fill up again, the chests are lost again, and every foe is as strong as you are. Favours you have not handed in begin again.', /* Not Yet stays last: the book keeps the row he was on, and lands on the last one here */ rows: [{ name: 'Start Again, Harder', icon: 'skull', pick: () => { if (!keepDone()) { no(); return; } no(); go(); return 'close'; } }, { name: 'Not Yet', pick: no }], side: '', after: el => { const p = document.createElement('p'); p.className = 'say'; p.textContent = `This game is kept as it is now. Open it again from the title at any time.${o ? ` It takes the place of the one kept there: Level ${o.lv}, Run ${o.round || 1}.` : ''}`; el.querySelector('.say')?.after(p); } }; };
