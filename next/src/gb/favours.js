/* Favours: one longer errand for each person he brings home. Two or three stops, then back to whoever asked, and something worth keeping.
   A stop: { do, area, at, say }. at = the name of a camp, or the number of a patrol spot, so every place is one the layout check already walks to.
   find: foes lie in wait, then the thing can be picked up. hunt: one or two named foes and their company. hold: keep a spot for a while.
   S.favour = { id, n: which stop, got: guards beaten, off: put aside, wins: times the named foe beat him }, S.held = the ones set aside for another, S.favours = { id: 1 } when finished. */
import { S, make, need, sum, save, title } from './hero.js';
import { SNAKE, STONE } from './lines.js';
import { PLACES, data } from './areas.js';
import { play } from './audio.js';
/* a sound of its own, or the one it used to borrow if that recording is not there */
const sound = (n, v, old, v0, o0) => play(n, v) || play(old, v0, o0);
const cap = (kind, name, strong, weak, hp, dmg, size, tint) => ({ kind, name, strong, weak, hp, dmg, size, tint });
const legend = (slot, el) => s => { const it = make(slot, S.lv + 2, 3, el); /* keeps pace with him while he wears it */ it.grow = 1; s.gotItem(it); return title(it); };
export const FAVOURS = {
  smith: { name: 'A Hammer Of His Own', ask: 'They kept my hammer. My father made it, and his hands were better than mine. A troll carries it now, for cracking nuts, I am told. Find out where he sleeps, then go and wake him.', thanks: 'Look at that. Not a mark on it. Give me your sword arm a moment. No, keep the arm. Take this instead.',
    prize: 'A Legendary Sword', give: legend('sword', 'fire'), stops: [
      { do: 'find', area: 'forest', at: 1, item: 'The Scorched Apron', say: 'Search the forest path for signs of the troll', foes: ['goblin', 'goblin', 'thrower', 'goblin', 'stalker', 'goblin', 'thrower', 'goblin'] },
      { do: 'hunt', area: 'forest', at: 'West Camp', say: 'Take the hammer back from Mudjaw', caps: [cap('troll', 'Mudjaw Hammerhand', 'thick', 'blast', 2.4, 1.1, 1.12, 0xffb890)], foes: ['goblin', 'goblin', 'thrower', 'goblin', 'goblin', 'shield'] }] },
  trader: { name: 'Three Loads Of Nothing', ask: 'Three of my loads never got here. The drivers say wolves. Wolves do not sign for things. Bring me the ledgers, and I will know who did it.', thanks: 'As I thought. Every one of them signed for by a dead man. You are owed a cut, and I pay what I owe.',
    prize: 'Legendary Armour', give: legend('armour'), stops: [
      { do: 'find', area: 'forest', at: 2, item: 'The First Ledger', say: 'Find the first lost load', foes: ['ghoul', 'ghoul', 'stalker', 'ghoul', 'ghoul', 'ghoul', 'stalker'] },
      { do: 'find', area: 'forest', at: 3, item: 'The Second Ledger', say: 'Find the second lost load', foes: ['shield', 'thrower', 'ghoul', 'shield', 'thrower', 'ghoul', 'ghoul'] },
      { do: 'find', area: 'forest', at: 'East Camp', item: 'The Last Ledger', say: 'Find the last lost load', foes: ['shield', 'stalker', 'shield', 'hexer', 'thrower', 'stalker', 'shield', 'dragonkin'] }] },
  healer: { name: 'It Only Opens At Night', ask: 'There is a flower that opens only by firelight, and only for a minute or so. I need it whole. Keep a fire burning beside it, and keep them off it. They will come, they always come to a fire.', thanks: 'Oh, it is perfect. Drink this. All of it. Yes, it tastes like boots.',
    prize: '15 More Health, Twice', give: s => { S.hearts += 2; sum(); s.sync(); return '30 More Health'; }, stops: [
      { do: 'hold', area: 'forest', at: 'North Camp', time: 50, item: 'the flower', say: 'Stand by the fire until the flower opens', most: 7, foes: ['ghoul', 'goblin', 'ghoul', 'thrower', 'goblin', 'stalker', 'ghoul'] },
      { do: 'hold', area: 'forest', at: 'The Ruins', time: 60, item: 'the second flower', say: 'One more flower, by the old ruins', most: 8, foes: ['ghoul', 'shield', 'ghoul', 'hexer', 'goblin', 'stalker', 'ghoul', 'shield'] }] },
  sergeant: { name: 'The Colours', ask: 'We lost the colours the night the bell first rang. A fallen man carries them now, one of mine. He does not know it is him any more. Bring the colours back, and let him rest.', thanks: 'That was Aldric. He was a good man, and a bad singer. Thank you. Now stand up straight, I have two things to show you, and I am not charging.',
    prize: 'Two Skill Points', give: () => { S.pts += 2; return 'Two Skill Points'; }, stops: [
      { do: 'find', area: 'village', at: 1, item: 'A Torn Ribbon', say: 'Look for the watch’s last stand near the square', foes: ['fallen', 'ghoul', 'ghoul', 'fallen', 'ghoul', 'ghoul', 'stalker'] },
      { do: 'hunt', area: 'village', at: 'The Graveyard', say: 'Lay the standard bearer to rest', caps: [cap('fallen', 'Aldric, Who Carried The Colours', 'thick', 'counter', 12, 1.4, 1.26, 0xffd0a0)], foes: ['ghoul', 'ghoul', 'fallen', 'ghoul', 'fallen', 'ghoul', 'hexer'] }] },
  scout: { name: 'Eyes On The Road', ask: 'I left three marks out there before they caught me. Each one says where something bad sleeps. I would fetch them myself, but I have only the one good leg, and I am fond of it.', thanks: 'All three, and you can still walk. Here. I stole it from a captain, so it is hardly stealing.',
    prize: 'A Legendary Charm', give: legend('charm'), stops: [
      { do: 'find', area: 'village', at: 3, item: 'The First Mark', say: 'Find the Scout’s first mark', foes: ['spider', 'spider', 'stalker', 'spider', 'spider', 'stalker', 'spider', 'spider'] },
      { do: 'find', area: 'village', at: 4, item: 'The Second Mark', say: 'Find the Scout’s second mark', foes: ['goblin', 'thrower', 'goblin', 'fallen', 'thrower', 'goblin', 'fallen'] },
      { do: 'find', area: 'village', at: 'The Old Farm', item: 'The Third Mark', say: 'Find the Scout’s last mark', foes: ['spider', 'spider', 'spider', 'hexer', 'spider', 'spider', 'stalker', 'spider', 'spider', 'hexer'] }] },
  engineer: { name: 'Get The Mill Turning', ask: 'No mill, no flour. No flour, no bread. No bread, and I have to eat with the Sergeant. The gears only need a minute to catch. It is what comes to look at the noise that worries me.', thanks: 'Hear that? No, you would not, not from here. But it is turning. I made you something while I waited. Mind the end of it.',
    prize: 'A Legendary Sword', give: legend('sword', 'storm'), stops: [
      { do: 'hold', area: 'village', at: 'The Mill', time: 70, item: 'the mill', say: 'Guard the mill until the gears catch', most: 9, foes: ['ghoul', 'fallen', 'goblin', 'thrower', 'ghoul', 'spider', 'spider', 'stalker', 'goblin'] },
      { do: 'hunt', area: 'village', at: 'The Mill', say: 'Something heavy heard the mill', caps: [cap('troll', 'Old Grindstone', 'rage', 'fire', 3, 1.15, 1.14, 0xd8d8ff)], foes: ['goblin', 'goblin', 'thrower', 'goblin', 'goblin'] }] },
  gem: { name: 'The Stone That Hums', ask: 'There is one stone in the pass I never dared to cut. It hums. If you hold it to your ear, it says your name. I would like it very much.', thanks: 'Do not listen to it. Give it here. There, it only wanted company. This one is quieter, and it is yours.',
    prize: 'A Legendary Charm', give: legend('charm'), stops: [
      { do: 'find', area: 'pass', at: 2, item: 'A Humming Splinter', say: 'Follow the humming along the west path', foes: ['fallen', 'stalker', 'hexer', 'fallen', 'stalker', 'fallen'] },
      { do: 'hunt', area: 'pass', at: 'The Ledge', say: 'The stone has found somebody else', caps: [cap('dragonkin', 'The One Who Listens', 'boltproof', 'counter', 4.6, 1.2, 1.2, 0xd0a0ff)], foes: ['hexer', 'fallen', 'stalker', 'fallen', 'hexer'] }] },
  warden: { name: 'The Two That Got Away', ask: 'Two fighters walked out of my pit without paying what they owed. Brothers. One hits, the other waits for you to look at the first one. Nobody has ever beaten them both.', thanks: 'Both? At once? Hah! I had money on them. No, no, keep it. You have earned it, and I will win it back.',
    prize: 'A Heavy Purse', give: s => { s.reward(0, 900 + S.lv * 60); return 'A Heavy Purse'; }, stops: [
      { do: 'hunt', area: 'pass', at: 'The Den', say: 'Find the two brothers in the Den', caps: [cap('fallen', 'Torvin The First', 'thick', 'counter', 8, 1.35, 1.24, 0xffa090), cap('stalker', 'Tarn The Second', 'quick', 'blast', 11, 1.3, 1.3, 0x90c0ff)], foes: ['goblin', 'stalker', 'goblin', 'fallen', 'goblin'] }] },
  sage: { name: 'Where It Is Quiet', ask: 'Your snake is old, but she has forgotten something. She left it in the crypt, long before the kings came. Sit where I tell you, and let her remember. The dead will not like it.', thanks: 'You felt it, did you not? Something very large, turning over in her sleep. She likes you. I would keep it that way.',
    prize: 'More Magic, Three Times', give: s => { S.wells += 3; sum(); s.sync(); return 'Much More Magic'; }, stops: [
      { do: 'hold', area: 'crypt', at: 'The Ossuary', time: 65, item: 'the snake’s memory', say: 'Let the snake remember, in the Ossuary', most: 9, foes: ['ghoul', 'fallen', 'ghoul', 'hexer', 'ghoul', 'ghoul', 'fallen', 'stalker', 'ghoul'] },
      { do: 'hunt', area: 'crypt', at: 'The Drowned Cells', say: 'Something else remembers it too', caps: [cap('hexer', 'The Charmer', 'quick', 'fire', 18, 1.5, 1.44, 0xa0ffb0)], foes: ['fallen', 'hexer', 'fallen', 'stalker', 'fallen', 'spider', 'spider', 'dragonkin'] }] },
};
/* mixed into Story: `this` is the story */
export const favourPart = {
  get favDef() { return S.favour && FAVOURS[S.favour.id]; },
  get favStop() { return S.favour && !S.favour.off ? FAVOURS[S.favour.id].stops[S.favour.n] || null : null; },
  favSpot(s) { const d = data(s.area); return typeof s.at === 'number' ? d.PATROLS[s.at] : d.CAMPS.find(c => c.name === s.at); },
  /* where the pointer goes while one is on, or null */
  favGoal() {
    if (!S.favour || S.favour.off) return null; const s = this.favStop, town = this.area === 'town'; if (!s) { const p = this.people.find(q => q.id === S.favour.id); return town ? (p ? [this.favWho(p.id), p.x, p.z] : null) : [this.area === 'forest' ? 'Castle Gate' : 'The Road Home', 0, 70]; }
    if (town) return [s.area === 'forest' ? 'Forest Gate' : 'The Road Out', 0, -15]; if (s.area !== this.area) return ['The Road Home', 0, 70]; const c = this.favSpot(s); return [S.favour.got ? s.item : this.favDef.name, c.x, c.z];
  },
  favText() { const f = this.favDef; if (!f || S.favour.off) return ''; const s = this.favStop; return `<b>${f.name}</b>${s ? `${s.say}${this.area !== s.area ? `, in ${PLACES[s.area].name.replace('The', 'the')}` : ''}.` : `Go back to ${this.favWho(S.favour.id).replace('The', 'the')}.`}`; },
  /* he has come close enough to a stop for it to begin */
  favStart(dt) {
    const s = this.favStop; if (!s || s.area !== this.area || S.favour.got || (this.favT = (this.favT || 0) - dt) > 0) return false; const c = this.favSpot(s), d = Math.hypot(c.x - this.P.pos.x, c.z - this.P.pos.z); if (this.favCool) { if (d > 22) this.favCool = false; return false; } if (d > (s.do === 'hold' ? 5 : 8.5)) return false;
    this.G.fight = { c: { name: this.favDef.name, x: c.x, z: c.z, r: 13, most: s.most || 7 }, q: s.do === 'hunt' ? s.foes.slice(0, 3) : s.foes.slice(), fav: s, late: s.do === 'hunt' ? s.foes.slice(3) : [], wait: 1, left: s.do === 'hold' ? s.time : undefined }; this.G.spawnT = .4; this.shed = false; play('droar', .5, { rate: .8 }); if (s.do !== 'hunt') this.toast(this.favDef.name, s.do === 'hold' ? 'Stay Close, And Keep Them Off' : 'They Were Waiting'); return true;
  },
  favStep(dt, F, n) {
    /* put aside, or changed for another, in the middle of a fight */ if (this.favStop !== F.fav) { this.G.fight = null; this.boss = null; this.favClear(); return; }
    const s = F.fav, P = this.P, d = Math.hypot(P.pos.x - F.c.x, P.pos.z - F.c.z); if (d > 36) { this.G.fight = null; this.boss = null; this.favCool = true; this.favClear(); this.toast('You Walked Away', 'Come Back When You Are Ready'); return; }
    if (s.do === 'hold') {
      if (this.holdGround(dt, F, s.foes, F.c.x, F.c.z)) this.favNext(); return;
    }
    if (s.do === 'hunt') {
      if (!F.caps) { if ((F.wait -= dt) > 0) return; const l = []; for (const c of s.caps) { const e = this.captain({ ...c, wins: S.favour.wins || 0 }, F.c.x, F.c.z); if (!e) break; l.push(e); } if (l.length) { F.caps = l; if (l.length > 1) this.toast(l.map(e => e.cap.name.split(' ')[0]).join(' And '), 'Both Of Them'); } else F.wait = .5; return; }
      if (F.late.length && F.caps.some(e => !e.cap || e.hp < e.max * .6 || e.state === 'dead')) { F.q.push(...F.late); F.late.length = 0; } if (!this.boss) this.boss = F.caps.find(e => e.cap && e.state !== 'dead') || null; /* a body that has melted may already be someone else: only one that still bears a name counts */ if (F.caps.some(e => e.cap && e.state !== 'dead')) return;
    }
    if (F.q.length || n) return; if ((F.t = (F.t || 0) + dt) < 1) return; if (s.do === 'hunt') return this.favNext(); this.G.fight = null; S.favour.got = 1; this.feed(`${s.item} Is Here`, '#ffd98a'); play('drop', .6, { rate: 1.2 }); save(); this.showQuest();
  },
  /* stay inside the ring until F.left runs out, while they keep coming. True once it is over. The camps use it too (story.js) */
  holdGround(dt, F, foes, x, z) {
    const near = Math.hypot(this.P.pos.x - x, this.P.pos.z - z) < 7.5; if (near) F.left -= dt; if (!near !== !!F.away) { F.away = !near; if (F.away) this.feed('Get Back To The Light', '#ff9a86'); } if (Math.random() < dt * 40) { const a = Math.random() * 6.283; this.fx.spark(x + Math.sin(a) * 7.2, .1, z + Math.cos(a) * 7.2, 0, .9, 0, .09, near ? 0xffd27a : 0xff5a3a, .6); }
    if (F.q.length < 2) F.q.push(...foes); if (F.left > 0) return false; F.q.length = 0; for (const e of this.H.list) if (e.state !== 'dead' && !e.held && !e.cap && !e.post) this.H.knock(e, 9999, e.pos.x - x, e.pos.z - z, 'blast'); sound('win', .8, 'charge', .8, { rate: 1.2 }); return true;
  },
  /* the thing to pick up, seen as a glow */
  favGlow(dt) { const s = this.favStop, on = this.wild && s && S.favour.got && s.area === this.area; if (!on) return; const c = this.favSpot(s); if (Math.random() < dt * 30) this.fx.spark(c.x + (Math.random() - .5) * .5, .2, c.z + (Math.random() - .5) * .5, 0, 1.6, 0, .11, 0xffc85a, .9); },
  favTake() { this.feed(this.favStop.item, '#ffd98a'); play('drop', .8, { rate: 1.4 }); this.favNext(); },
  favNext() { const F = S.favour, d = this.favDef; this.G.fight = null; this.boss = null; F.n++; F.got = 0; F.wins = 0; const P = this.P; for (let i = 0; i < 2; i++) this.heal(P.pos.x + (i - .5) * 2, P.pos.z + 1); const s = d.stops[F.n]; this.toast(s ? 'Well Done' : 'It Is Done', s ? s.say : `Go Back To ${this.favWho(F.id)}`); this.xp(need(S.lv) * .1); /* the next stop may be right here: let him breathe first */ this.favT = 6; save(); this.showQuest(); },
  favClear() { const H = this.H; for (let i = H.list.length - 1; i >= 0; i--) { const e = H.list[i]; if (e.state === 'dead' || e.held) continue; if (e.cap && e.cap.name === S.hunt?.name) this.hunted = false; H.list.splice(i, 1); H.hide(e); } },
  /* take one up, or go on with it. The one he was on keeps its place */
  favPick(id) { if (S.favour && S.favour.id !== id) S.held[S.favour.id] = { ...S.favour, off: 0 }; if (S.favour?.id !== id) S.favour = S.held[id] || { id, n: 0, got: 0, wins: 0 }; S.favour.off = 0; delete S.held[id]; this.favCool = false; this.favAsk = null; save(); this.showQuest(); },
  /* one that was put aside when it was already done is handed in, not asked for again */
  favDue(id) { const q = S.held[id]; return !!q && !FAVOURS[id].stops[q.n]; },
  /* a line at the top of whatever page this person has. Only asked once every road it needs is open */
  favRow(id) {
    const f = FAVOURS[id]; if (!f || S.favours[id] || !f.stops.every(q => S.flags[PLACES[q.area].open])) return null; const mine = S.favour?.id === id, back = mine ? !f.stops[S.favour.n] : this.favDue(id);
    return { name: back ? 'It Is Done' : f.name, icon: 'scroll-unfurled', tint: '#ffd98a', right: back ? 'Reward' : mine ? 'Under Way' : 'Asks A Favour', act: 'Listen', detail: `<b>${f.name}</b>${f.ask}<br><br><i>Reward:</i> ${f.prize}`, pick: () => { if (this.favDue(id)) this.favPick(id); this.favAsk = id; } };
  },
  favPage(id) {
    const f = FAVOURS[id], mine = S.favour?.id === id, back = mine && !f.stops[S.favour.n], leave = { name: back ? 'Glad To Help' : 'Not Now', pick: () => { this.favAsk = null; } }, base = { talk: true, title: this.favWho(id), sub: f.name, back: () => { this.favAsk = null; } };
    const end = give => { S.favours[id] = 1; S.favour = null; this.favAsk = null; const got = give(this); this.reward(need(S.lv) * .35, 100 + S.lv * 15); this.toast(f.name, got); sound('win', .7, 'charge', .7, { rate: 1.3 }); save(); this.showQuest(); return 'close'; };
    /* the Humming Stone: he decides who keeps it. S.choice.stone, read by hero.js (a longer call) and by the last fight */
    if (back && id === 'gem') return { ...base, text: STONE.ask, rows: [{ name: STONE.toGem, icon: 'gem-pendant', right: f.prize, pick: () => end(s => { (S.choice ||= {}).stone = 'gem'; s.say(STONE.kept, s.favWho('gem')); return f.give(s); }) }, { name: STONE.toSnake, icon: 'snake', right: STONE.longer, pick: () => end(s => { (S.choice ||= {}).stone = 'snake'; sum(); s.say(STONE.gem, s.favWho('gem')); s.say(STONE.snake, SNAKE); return STONE.got; }) }] };
    if (back) return { ...base, text: f.thanks, rows: [{ name: `Take ${f.prize}`, icon: 'crown', pick: () => end(f.give) }] };
    if (mine) return { ...base, text: `${f.stops[S.favour.n].say}.`, rows: [{ name: 'I Am On It', pick: () => { this.favPick(id); return 'close'; } }] };
    const busy = S.favour && FAVOURS[S.favour.id]; return { ...base, text: S.held[id] ? `${f.stops[S.held[id].n]?.say || f.name}.` : f.ask, rows: [{ name: 'I Will Do It', icon: 'crossed-swords', right: busy ? `Sets Aside ${busy.name}` : f.prize, pick: () => { this.favPick(id); return 'close'; } }, leave] };
  },
  /* journal lines */
  favRows() { const l = Object.entries(FAVOURS).filter(([k]) => S.favours[k] || S.favour?.id === k || S.held[k] || (S.flags['free_' + k] && this.favRow(k))); return l.map(([k, f], i) => { const q = S.favour?.id === k ? S.favour : S.held[k], mine = !!q, on = q && q === S.favour && !q.off, done = S.favours[k]; return { group: i ? '' : 'Favours', name: f.name, icon: 'scroll-unfurled', tint: done ? '#8fe09a' : on ? '#ffd98a' : '', right: done ? 'Done' : on ? `${q.n} / ${f.stops.length}` : mine ? 'Set Aside' : 'Not Started', detail: `<b>${f.name}</b>${done ? k === 'gem' && S.choice?.stone === 'snake' ? STONE.gem : f.thanks : mine ? (f.stops[q.n]?.say || `Go back to ${this.favWho(k).replace('The', 'the')}`) + '.' : `Asked by ${this.favWho(k).replace('The', 'the')}, in the castle town.`}<br><br><i>Reward:</i> ${f.prize}`, act: on ? 'Set Aside' : 'Follow', pick: on ? () => { S.favour.off = 1; save(); this.showQuest(); } : mine ? () => this.favPick(k) : undefined }; }); },
};
