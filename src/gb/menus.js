/* Loading screen, title, menus and the cards shown when going somewhere. Mouse, keys and controller all drive the same list. */
import { T, DEF, saveTune, clamp } from './config.js';
import { play, volume, resume } from './audio.js';
import * as SND from './audio.js';
import { I as PAD, OPT, OPT_DEF, saveOpt } from './input.js';
import * as HERO from './hero.js';
import { ENDING } from './lines.js';
import { CALM } from './cine.js';
const $ = i => document.getElementById(i), icon = n => `<span class="ic" style="--i:url(${new URL(`assets/ui/${n}.svg`, document.baseURI)})"></span>`;
const TIPS_OLD = ['Parry just as the red ring closes to leave a foe wide open.', 'A foe with a gold glow is dazed. A heavy attack begins an execution.', 'Executions give back health and magic.', 'Fill the storm bar, then kick to call the giant cobra.', 'Hold a charged blast until the ring is full, then let go.', 'Roll through an attack and nothing can touch you.', 'Mix light and heavy hits for different sword moves.', 'Kick a foe into a fire pit. It helps.', 'Dragonkin shrug off magic bolts. Bring the sword.'];
const TIPS_NEW = ['See the Counter sign over a foe? Press it, whichever way you are facing.', 'Push toward a foe and strike. Jakey closes the gap by himself.', 'Tap to strike. Keep holding for a heavy hit.', 'A foe with a gold glow is dazed. Strike it to begin an execution.', 'Land twelve blows without being hit, then hold Strike to execute anyone.', 'A stunned foe takes more from every blow.', 'Executions give back health and magic.', 'When the storm bar is full, call the giant cobra.', 'Counter at the last moment for more magic and a little health.', 'Dodge through an attack and nothing can touch you.', 'Dragonkin shrug off magic bolts. Bring the sword.', 'A raised shield turns the sword aside. Stun the bearer first.', 'Hexers and knife throwers keep their distance. Reach them first, or use bolts.', 'Every captain has a weakness. It is written under the name.', 'Rest at a cleared camp to fill your potions and walk to other fires.', 'The Armourer can improve anything you own.', 'Press T, or click the right stick, and the view stays on a boss. Press again to let go.'];
const tips = () => T.combat ? TIPS_NEW : TIPS_OLD;
/* about how many bytes the game loads, for the bar. Wrong by a little only means the bar moves a little unevenly */
const TOTAL = 152e6;

export class Boot {
  constructor() {
    this.el = $('boot'); this.bar = this.el.querySelector('i'); this.pct = $('bpct'); this.p = 0; this.got = 0; this.tip = Math.random() * tips().length | 0; this.say(); this.timer = setInterval(() => this.say(), 4200);
    try { this.ob = new PerformanceObserver(l => { for (const e of l.getEntries()) if (/\/assets\//.test(e.name) && !/^blob:/.test(e.name)) this.got += e.decodedBodySize || 0; const q = Math.min(1, this.got / TOTAL); this.to(.9 * q, q < .3 ? 'Raising The Castle' : q < .75 ? 'Growing The Forest' : 'Waking The Foes'); }); this.ob.observe({ type: 'resource', buffered: true }); } catch { /* the bar then moves by stages only */ }
  }
  say() { const t = $('btip'); t.style.opacity = 0; setTimeout(() => { if (this.failed) return; t.textContent = tips()[this.tip++ % tips().length]; t.style.opacity = 1; }, 350); }
  to(p, words) { if (p > this.p) { this.p = p; this.bar.style.transform = `scaleX(${p})`; this.pct.textContent = Math.round(p * 100) + '%'; } if (words) $('bst').textContent = words; }
  stop() { clearInterval(this.timer); this.ob?.disconnect(); }
  ready() { this.to(1, 'Ready'); this.stop(); setTimeout(() => this.el.classList.add('ready'), 500); }
  gone() { this.el.classList.add('gone'); setTimeout(() => this.el.remove(), 1200); }
  bad() { this.failed = true; for (const k of ['keydown', 'mousedown']) addEventListener(k, () => location.reload(), { once: true }); this.stop(); this.el.classList.add('bad'); $('bst').textContent = 'Could Not Load'; $('bpct').textContent = ''; $('btip').style.opacity = 1; $('btip').textContent = 'Check the connection, then click or press any key to try again.'; }
}

const K = (...k) => k.map(x => x[0] === '~' ? `<em>${x.slice(1)}</em>` : `<span class="key">${x}</span>`).join(''), PC = { A: 'a', B: 'b', X: 'x', Y: 'y' }, B = (...k) => k.map(x => x[0] === '~' ? `<em>${x.slice(1)}</em>` : `<span class="key pad ${PC[x] || ''}">${x}</span>`).join('');
const MOVES_OLD = [
  ['Move', K('W', 'A', 'S', 'D'), B('Left Stick')], ['Magic Bolt', K('Left Click'), B('RT')], ['Look And Aim', K('Mouse'), B('Right Stick')], ['Charged Blast', K('~Hold', 'E'), B('~Hold', 'LT')],
  ['Sword', K('Right Click', '~or', 'F'), B('RB')], ['Kick', K('Q', '~or', 'Middle Click'), B('Y')], ['Heavy Attack', K('R'), B('X')], ['Call The Cobra', K('~Storm Full', 'Q'), B('~Storm Full', 'Y')],
  ['Guard', K('~Hold', 'Shift'), B('~Hold', 'LB')], ['Cobra Tail Sweep', K('~Cobra Out', 'Q'), B('~Cobra Out', 'Y')], ['Parry', K('~Just In Time', 'Shift'), B('~Just In Time', 'LB')], ['Roll', K('Space'), B('B')], ['Execution', K('~Glowing Foe', 'R'), B('~Glowing Foe', 'X')], ['Pause', K('Esc'), B('Menu')], ['Keep A Boss In View', K('T'), B('Right Stick Click')]];
const MOVES_NEW = [
  ['Strike', K('Left Click'), B('X')], ['Move', K('W', 'A', 'S', 'D'), B('Left Stick')], ['Heavy Strike', K('~Hold', 'Left Click'), B('~Hold', 'X')], ['Look', K('Mouse'), B('Right Stick')],
  ['Counter', K('Right Click'), B('Y')], ['Magic Bolt', K('E'), B('RT')], ['Guard', K('~Hold', 'Right Click'), B('~Hold', 'Y')], ['Explosion', K('R'), B('LT')],
  ['Stun', K('F'), B('B')], ['Call The Cobra', K('~Storm Full', 'Q'), B('~Storm Full', 'RB')], ['Dodge', K('Space'), B('A')], ['Cobra Tail Sweep', K('~Cobra Out', 'Q'), B('~Cobra Out', 'RB')],
  ['Execution', K('~Glowing Foe', 'Left Click'), B('~Glowing Foe', 'X')], ['Pause', K('Esc'), B('Menu')], ['Execute Anyone', K('~12 Hits, Hold', 'Left Click'), B('~12 Hits, Hold', 'X')], ['Use Or Talk', K('E'), B('A')], ['Drink A Potion', K('1'), B('D-Pad Up')], ['Journal', K('Tab'), B('View')], ['Keep A Boss In View', K('T'), B('Right Stick Click')]];
/* [name, lowest, highest, step, read, write, shown as] */
const pc = v => Math.round(v * 100) + '%', tune = k => [() => T[k], v => { T[k] = v; saveTune(); }];
const kept = k => [() => OPT[k], v => { OPT[k] = v; saveOpt(); }];
/* the music has its own volume, remembered here and handed to the sound file, which does the rest */
let song = .6; try { const v = parseFloat(localStorage.getItem('sq-music')); if (v >= 0 && v <= 1) song = v; } catch { /* private window */ }
const music = v => { if (typeof v !== 'number') return song; song = v; try { localStorage.setItem('sq-music', String(v)); } catch { /* private window */ } SND.setMusic?.(v); return v; };
/* what each picture quality means: how much of the full sharpness, and how fine the shadows are. Never the frame rate */
const LOOKS_ = [[1, 2048], [.85, 1536], [.7, 1024]]; export const picture = () => LOOKS_[OPT.quality] || LOOKS_[0];
/* what makes the game easier on the eyes: bigger words, dimmer flashes, still shots. The first two are a class on the page, the last is read by cine.js, and fx.js reads the flashes itself */
const comfort = () => { const b = document.body.classList; b.toggle('large', OPT.text > 0); b.toggle('mild', OPT.flash > 0); CALM.on = OPT.calm > 0; }, ease = k => [() => OPT[k] || 0, v => { OPT[k] = v; saveOpt(); comfort(); }], onOff = v => v ? 'On' : 'Off';
/* three short pages. A row is [name, lowest, highest, step, read, write, shown as, can it be offered at all]; a row with only a name and a word is a button (see pick) */
const PAGES = ['Sound And Picture', 'Camera', 'Play'], SETS_ALL = [[['Sound', 0, 1, .05, volume, volume, pc], ['Music', 0, 1, .05, music, music, pc, () => !!SND.setMusic], ['Picture Quality', 0, 2, 1, () => 2 - OPT.quality, (v, act) => { const q = 2 - v; if (q === OPT.quality) return; OPT.quality = q; saveOpt(); act.quality(); }, v => ['Fast', 'Balanced', 'Best'][v], act => !!act.quality], ['Text Size', 0, 1, 1, ...ease('text'), v => v ? 'Large' : 'Normal'], ['Fewer Flashes', 0, 1, 1, ...ease('flash'), onOff], ['Full Screen', 'full']],
  [['Look Speed', .2, 3, .05, ...tune('look'), pc], ['Stick Look Speed', .3, 3, .1, ...kept('stick'), pc], ['Look Up And Down', 0, 1, 1, ...kept('invert'), v => v ? 'Inverted' : 'Normal'], ['Field Of View', 40, 80, 1, ...tune('camFov'), v => Math.round(v) + '°'], ['Camera Distance', 1.8, 7, .1, ...tune('camDist'), v => v.toFixed(1) + ' m'], ['Lock The View On', 0, 2, 1, ...kept('lock'), v => ['Nobody', 'Bosses', 'Any Foe'][v]], ['Screen Shake', 0, 2, .1, ...tune('shake'), pc], ['Story Camera', 0, 1, 1, ...tune('cine'), onOff], ['Calm Camera', 0, 1, 1, ...ease('calm'), onOff]],
  [['Combat Style', 0, 1, 1, ...tune('combat'), v => v ? 'New' : 'Classic'], ['Sharp Counters', 0, 1, 1, ...tune('sharp'), onOff, () => 'sharp' in T], ['Controller Rumble', 0, 1, .1, ...tune('rumble'), pc], ['Put Everything Back', 'reset']]]; let SETS = SETS_ALL;
const other = s => `Level ${s.lv}, ${s.flags?.crypt ? 'Story Finished' : 'Run ' + (s.round || 1)}, ${HERO.record(s).pct}% Complete`, nine = l => `<div class="stats" id="mb">${l.map(([v, w]) => `<div><b>${v}</b>${w}</div>`).join('')}</div>`;
const ART = new Set(['town', 'forest', 'village', 'pass', 'crypt']); const by = 'CC BY 4.0', /* on the Credits page, but not in the names that roll at the end */ EARLY = 'Street Props From Early Versions', CREDITS = [
  ['Characters', 'Jakey, the dragonkin and all effects by Jakey Snakey Studios. Ghoul, goblin, troll, townsfolk, knight armour and animations: Adobe Mixamo.'],
  ['Castle Town', `Medieval Tavern and Romano-British House by Andy Woodhead. Well by FlukierJupiter. Medieval Cart by Peter Nox. Medieval Wall Torch by Kigha. All ${by}, Sketchfab, made lighter for this game.`],
  ['Forest', `Pine Trees Pack by LOLIPOP. Pine Tree by Wenedi. Both ${by}, Sketchfab, made lighter for this game. Damascus Longsword by apariciosilva3D, Treasure Chest by pau.raurellgomis and Medieval Treasure Chest by TheoKain, all ${by}, Sketchfab, made lighter for this game. Rocks, plants, camp gear, statues, dagger and sky: Poly Haven, CC0.`],
  ['Small Things', 'Baskets, buckets, tables, shields, a hammer, a mace, flowers and grass by Kuutti Siitonen, James Ray Cock, Ulan Cabanilla, Jenelle van Heerden, Rob Tuytel and Rico Cilliers: Poly Haven, CC0.'],
  ['Village, Mountain And Crypt', `Medieval Market by vmatthew. Fence, Woodpile and Anvil by apariciosilva3D. Wandering Smith by Peter.Nox. Hanging Banner by sunboxgames. Medieval Tent by LucasPresoto. Palisade by joanlahots. Wooden Bridge by padmadev_designs. Stone Altar by TheoClarke. Windmill by Tim0. Ruined Cottage by Erickssons. Tombstones by Mr.Nein. Crypt of Kings by brettmurphy. Crystals by chrismartin1337. Coffins by Shaddy. Brazier by Sky_Hunter. Long Sword by iedalton. All ${by}, Sketchfab, made lighter for this game.`],
  ['The Big Ones', `Wolf Spider by DreamingInAlternation27 and Golem Yokai by tranb95, all ${by}, Sketchfab, changed for this game.`],
  ['Cobra', `Snake Attack Animations by Imagigoo, ${by}, Sketchfab. Changed for this game.`],
  ['Music', `Aurea Carmina, Avec Soin, Meditation Impromptu 01 and 02, Gymnopedie No 1 and Cipher by Kevin MacLeod (incompetech.com), ${by}, made smaller for this game. Mars, The Bringer Of War by Gustav Holst, played by the United States Air Force Heritage of America Band, public domain, cut for this game.`],
  ['Sound', 'Sonniss GDC audio bundles: 344 Audio, Justsoundeffects, Rescopic Sound, BluezoneCorp, Mechanical Wave, Rogue Waves, Chupapsound, Sonic Bat, Jake Fielding, Pole Position, UberDuo and others. Footsteps by Fantozzi, TinyWorlds and Ali_6868, CC0. Coins by FlatHill, growls by drdock, OozerName and tonsil5, wind and cave: Freesound, CC0.'],
  ['Menus', 'Icons by Lorc, Delapouite, Skoll and Sbed, game-icons.net, CC BY 3.0. Frames by Kenney, CC0. Cinzel by Natanael Gama, OFL.'],
  [EARLY, `Dumpster by TheMadraver. Red Brick Pile Rubble Debris by 3DWALKABOUT. Debris Pack Concrete and Props by pranavy94. All CC BY, Sketchfab. Fairheaven LT '80, Fairheaven SW '84 and Conquer '89 Pickup by Daniel Zhabotinsky, ${by}, Sketchfab, repainted and weathered.`],
  ['Ground', 'ambientCG and Poly Haven, CC0.'], ['Engine', 'three.js, MIT.']];

export class Menus {
  /* act: what the game does for each choice. info: () => { area, stats } */
  constructor(act, info) {
    SETS = SETS_ALL.map(l => l.filter(s => !s[7] || s[7](act))); this.page = 0; this.sets = SETS[0]; comfort(); try { SND.setMusic?.(song); } catch { /* the sound is not up yet: it asks for the volume when it is */ } HERO.onSaveFail(() => this.line('Could Not Save. The Browser Is Full Or Blocks Saving.')); /* the event does not bubble, so it is caught on the way down */ addEventListener('webglcontextlost', e => { if (e.target?.parentNode === document.body) this.blank(); }, true);
    this.act = act; this.info = info; this.el = $('menu'); this.i = 0; this.stack = []; this.t = 0; this.dir = 0; this.rep = 0; this.wait = 0; this.pad = null; this.cards = 0;
    /* the list follows the pointer, and a click never leaves the browser's own focus on a button: Enter would then choose twice */
    this.el.addEventListener('mousedown', e => { if (!e.target.closest('input,.cred')) e.preventDefault(); });
    this.el.addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return; const b = e.target.closest('.it'); if (b) this.at(+b.dataset.n, true); });
    this.el.addEventListener('click', e => { if (e.target.closest('.ft')) { this.back(); return; } const tab = e.target.closest('.tabs button'); if (tab) { if (tab.dataset.p) { if (+tab.dataset.p !== this.page) { this.leaf(+tab.dataset.p); play('uimove', .35); } } else this.tab(tab.dataset.k === 'pad'); return; } const b = e.target.closest('.it'); if (b && !e.target.closest('input') && performance.now() - this.t > (this.top === 'over' ? 800 : 0)) { this.at(+b.dataset.n, true); this.pick(); } });
    document.addEventListener('fullscreenchange', () => { if (this.open && this.top === 'settings') this.fill(); });
    this.el.addEventListener('input', e => { const b = e.target.closest('.it'); if (b) this.put(this.sets[+b.dataset.n], +e.target.value); });
  }
  get open() { return !this.el.hidden; }
  get top() { return this.stack[this.stack.length - 1]; }
  show(name) {
    this.stack = [name]; this.i = 0; this.draw(); if (name !== 'title') return; /* back after the picture stopped, or with the other game: straight on */
    let on = false; try { on = !!sessionStorage.getItem('sq-back'); sessionStorage.removeItem('sq-back'); } catch { /* private window */ } if (on && HERO.hasSave()) this.act.cont();
  }
  close() { this.el.hidden = true; this.stack = []; PAD.lost = false; }
  /* the next time the page loads, the title goes straight on with the saved game */
  backIn() { try { sessionStorage.setItem('sq-back', '1'); } catch { /* he then picks Continue himself */ } }
  /* one line over whatever is on screen, for a few seconds */
  line(words) { let d = $('line'); if (!d) { d = document.createElement('div'); d.id = 'line'; document.body.append(d); } d.textContent = words; d.classList.add('on'); clearTimeout(this.lineT); this.lineT = setTimeout(() => d.classList.remove('on'), 7000); }
  /* the graphics card dropped the game: nothing can be drawn any more. Save, say so on a plain page, and start again from there */
  blank() {
    if ($('lost')) return; const story = HERO.live_(), ok = story && HERO.save(); if (story && HERO.hasSave()) this.backIn();
    const d = document.createElement('div'); d.id = 'lost'; d.innerHTML = `<div><h1>The Picture Stopped</h1><p>The graphics card let go of the game. ${ok ? 'Your progress is saved.' : story ? 'The last save is still there.' : ''}</p><button tabindex="-1">Continue</button></div>`; document.body.append(d); document.exitPointerLock?.();
    const go = () => location.reload(); d.querySelector('button').onclick = go; for (const k of ['keydown', 'mousedown']) addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && !e.repeat && (e.code === 'Enter' || e.code === 'Space')) go(); }, true);
    /* the game under it stays paused, as if the window had lost focus, and a controller can press the button too, once it has let go of whatever it held */ let free = false; const hold = () => { dispatchEvent(new Event('blur')); const down = [...(navigator.getGamepads?.() || [])].some(g => g?.buttons[0]?.pressed); if (down && free) go(); else if (!down) free = true; }; hold(); setInterval(hold, 150);
  }
  push(name) { this.stack.push(name); this.was = this.i; this.i = 0; this.draw(); }
  back() { if (this.stack.length < 2) { if (this.top === 'pause') { play('uiback', .5); this.act.resume(); } return; } play('uiback', .5); const from = this.stack.pop(); this.i = 0; this.draw(); const n = this.items?.findIndex(x => x[2] === from); if (n > 0) this.at(n); }
  /* what each screen offers: [words, action, screen it opens] */
  lists() {
    const go = n => () => this.push(n), { area, dead, story, save, saveWords, end, lessons, drill } = this.info(), opts = [['Controls', go('controls'), 'controls'], ['Settings', go('settings'), 'settings']];
    const two = this.stack[0] === 'title' && HERO.other(), mine = save && this.stack[0] === 'title' && HERO.peek();
    return { other: [['Not Now', () => this.back()], ['Open It', () => { /* loaded afresh, so nothing of the other run is left standing in the camps */ if (HERO.swapSave()) { this.backIn(); location.reload(); } else this.back(); }]], title: [...(save ? [[`Continue${mine ? `<small>${HERO.record(mine).pct}%</small>` : ''}`, this.act.cont]] : []), ...(two ? [[two.flags?.crypt ? 'My Finished Game' : `Go Back To Run ${two.round || 1}`, go('other'), 'other']] : []), ['New Game', go(save ? 'newgame' : 'hard'), 'newgame'], ['Quick Battle', go('battle'), 'battle'], ...opts, ['Credits', go('credits'), 'credits']], newgame: [['Keep My Game', () => this.back()], ['Start Over', go('hard'), 'hard']], hard: [['Gentle', () => this.level(0)], ['As It Was Meant', () => this.level(1)], ['Cruel', () => this.level(2)]], battle: [['Defend The Castle', this.act.town], ['Into The Forest', this.act.forest]], pause: [['Resume', this.act.resume], ...(lessons ? [[drill ? 'Leave The Drill' : 'Skip The Lessons', this.act.skip]] : []), ...(story ? [['Journal', this.act.journal], ['How Hard', go('hard'), 'hard']] : []), ...opts, ['Quit To Title', go('quit'), 'quit']], quit: [['Keep Playing', () => this.back()], ['Quit To Title', this.act.title]],
      over: dead ? [[story ? 'Carry On' : 'Try Again', this.act.retry], ...(area === 'forest' && !story ? [['Back To The Castle', this.act.town]] : []), ['Quit To Title', this.act.title]] : end ? [['Keep Playing', this.act.resume], ['Credits', go('credits'), 'credits'], ['Quit To Title', this.act.title]] : [['Play Again', this.act.town], ['Quit To Title', this.act.title]] };
  }
  /* from the title it starts a new game; in the middle of one it only changes how hard foes hit and how much they take */
  level(n) { if (this.stack[0] === 'title') this.act.fresh(n); else { this.act.hard(n); this.back(); } }
  draw() {
    const n = this.top, el = this.el, inf = this.info(), sub = this.stack[0], L = this.lists()[n]; this.t = performance.now(); this.items = L; this.pad = null; const wide = n === 'controls' || n === 'settings' || n === 'credits';
    el.className = (wide ? 'wide ' : '') + (sub !== 'title' ? 'in-play ' : 'title ') + (sub === 'over' && inf.dead && !wide ? 'lost' : '');
    const list = x => `<div class="list">${x.map((q, i) => `<button class="it" tabindex="-1" ${i ? '' : 'id="go"'} data-n="${i}" style="--n:${i}">${q[0]}${icon('broadsword')}</button>`).join('')}</div>`, head = (h, s = '') => `<h1 id="mt">${h}</h1>${s ? `<div class="sub">${s}</div>` : ''}<div class="rule${wide ? ' mid' : ''}"></div>`;
    const S = inf.stats, body = { title: () => `<h1 class="logo" id="mt">Snakey<br>Quest</h1><div class="rule"></div>${list(L)}`, other: () => { const o = HERO.other(); return head('Open This Game?', o ? `${other(o)}. The game you have now is set aside in its place, so both are kept.` : '') + list(L); }, pause: () => head('Paused', PAD.lost ? 'The controller is gone. Connect it again, or use the keyboard.' : inf.where) + list(L), quit: () => head('Quit To Title?', inf.story ? 'Your progress is saved.' : 'This run will be lost.') + list(L), hard: () => head('How Hard?', 'You can change this at any time from the pause menu.') + list(L), newgame: () => head('Start Over?', `This replaces your saved game: ${inf.saveWords}.`) + list(L), battle: () => head('Quick Battle', 'One fight, nothing saved.') + list(L),
      over: () => head(inf.dead ? 'Jakey Went Down' : inf.end ? ENDING.did : 'The Forest Is Safe', inf.dead ? inf.last || inf.where : inf.end ? ENDING.sum : 'The camps are broken and the ruins are quiet.') + (inf.end && !inf.dead ? `<div class="lab">${HERO.record().pct}% Complete</div>${nine(HERO.recordLines())}${inf.left ? `<div class="lab todo">${ENDING.next}${inf.left.map(t => `<span>${t}</span>`).join('')}</div>` : ''}` : `<div class="lab">${!inf.dead ? 'This Run' : inf.story ? 'Since You Last Set Out' : 'This Battle'}</div>${nine(S)}`) + list(L),
      controls: () => head('Controls') + `<div class="tabs"><button tabindex="-1" data-k="keys">Mouse And Keys</button><button tabindex="-1" data-k="pad">Controller</button></div><div class="grid"></div><div class="note">${T.combat ? 'Push toward a foe to pick who you hit. Executions heal you.' : 'Parry to open a foe up. Executions heal you.'}</div>`,
      settings: () => head('Settings') + `<div class="tabs">${PAGES.map((w, i) => `<button tabindex="-1" data-p="${i}">${w}</button>`).join('')}</div><div class="set"></div>`,
      credits: () => head('Credits') + `<div class="cred">${CREDITS.map(([h, t]) => `<div><b>${h}</b>${t}</div>`).join('')}</div>` };
    el.innerHTML = `<div class="sh"></div><div class="m">${body[n]()}</div><div class="ft"></div>`; el.hidden = false; this.rows = [...el.querySelectorAll('.it')]; if (n === 'settings') this.leaf(this.page); if (n === 'controls') this.tab(this.info().pad); this.at(0); this.foot(this.info().pad); if (n === 'hard') this.at(inf.hard);
  }
  foot(pad) { if (this.pad === pad) return; this.pad = pad; const k = pad ? B : K, root = this.stack.length < 2, n = this.top, h = []; if (n === 'settings') h.push((pad ? k('LB', 'RB') : k('Q', 'E')) + 'Page', k(pad ? 'Left Stick' : '← →') + 'Change'); if (n === 'controls') h.push(k(pad ? 'Left Stick' : '← →') + 'Switch'); if (n === 'credits') h.push(k(pad ? 'Left Stick' : '↑ ↓') + 'Scroll'); if (this.rows.length) h.push(k(pad ? 'A' : 'Enter') + 'Select'); if (!root || n === 'pause') h.push(k(pad ? 'B' : 'Esc') + (n === 'pause' ? 'Resume' : 'Back')); this.el.querySelector('.ft').innerHTML = h.map(x => `<span>${x}</span>`).join(''); }
  tab(pad) { this.padTab = pad; for (const b of this.el.querySelectorAll('.tabs button')) b.classList.toggle('on', (b.dataset.k === 'pad') === pad); this.el.querySelector('.grid').innerHTML = (T.combat ? MOVES_NEW : MOVES_OLD).map(m => `<div><span>${m[0]}</span><span>${m[pad ? 2 : 1]}</span></div>`).join(''); }
  /* one page of the settings */
  leaf(p) {
    p = (p + PAGES.length) % PAGES.length; this.page = p; this.sets = SETS[p]; for (const b of this.el.querySelectorAll('.tabs button')) b.classList.toggle('on', +b.dataset.p === p);
    this.el.querySelector('.set').innerHTML = this.sets.map(([w, a, b, s], i) => `<div class="it" data-n="${i}" style="--n:${i}">${w}${b === undefined ? '<span class="val"></span>' : `<input type="range" tabindex="-1" aria-label="${w}" min="${a}" max="${b}" step="${s}"><output></output>`}</div>`).join(''); this.rows = [...this.el.querySelectorAll('.it')]; this.fill(); this.i = 0; this.at(0);
  }
  at(n, quiet) { if (!this.rows.length) return; n = (n + this.rows.length) % this.rows.length; const moved = n !== this.i; this.i = n; this.rows.forEach((r, i) => { r.classList.toggle('on', i === n); r.setAttribute('aria-current', i === n); }); if (moved) play('uimove', quiet ? .22 : .35, { gap: .04 }); }
  pick() { resume(); if (this.top === 'settings') { const w = this.sets[this.i]?.[1]; if (w === 'full') this.full(); else if (w === 'reset') { for (const k in DEF) T[k] = DEF[k]; saveTune(); volume(.8); music(.6); Object.assign(OPT, { text: 0, flash: 0, calm: 0 }, OPT_DEF); saveOpt(); comfort(); this.act.quality?.(); this.fill(); play('uiok', .5); } return; } const q = this.items?.[this.i]; if (!q) return; play('uiok', .7); q[1](); }
  put(s, v) { v = clamp(+(Math.round(v / s[3]) * s[3]).toFixed(3), s[1], s[2]); s[5](v, this.act); this.fill(); if (s[0] === 'Sound') play('uimove', .4, { gap: .08 }); }
  fill() { this.sets.forEach((s, i) => { const r = this.rows[i], q = r.querySelector('input'); if (!q) { r.querySelector('.val').textContent = s[1] !== 'full' ? '' : document.fullscreenElement ? 'On' : 'Off'; return; } const v = s[4](); q.value = v; q.style.setProperty('--p', (v - s[1]) / (s[2] - s[1]) * 100 + '%'); r.querySelector('output').textContent = s[6](v); }); }
  full() { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).then(() => { if (this.top === 'settings') this.fill(); }, () => {}); play('uiok', .5); }
  /* once a frame while a menu is up */
  input(I, now) {
    if (!this.open) return; this.foot(I.pad); const old = now - this.t; if (old < (this.top === 'over' ? 800 : 140)) return; const step = (v, k) => { if (!v) { if (this.ax === k) this.dir = 0; return 0; } const d = v + k; if (this.dir !== d) { this.dir = d; this.ax = k; this.rep = now + 380; this.held = false; return v; } if (now > this.rep) { this.rep = now + (k === 'x' ? 55 : 120); this.held = true; return v; } return 0; };
    const y = step(I.ny, 'y'), x = I.ny ? 0 : step(I.nx, 'x'); if (y) { const c = this.el.querySelector('.cred'); if (c) c.scrollBy(0, y * 60); else this.at(this.i + y); }
    if (this.top === 'settings' && (I.tabL || I.tabR)) { this.leaf(this.page + (I.tabR ? 1 : -1)); play('uimove', .35); return; }
    if (x && this.top === 'settings') { const s = this.sets[this.i]; if (s[4]) this.put(s, s[4]() + x * s[3]); else if (s[1] === 'full' && !this.held && old > 300) this.full(); } else if (x && this.top === 'controls') { this.tab(x > 0); play('uimove', .35); }
    if (I.start || (I.roll && !I.pad)) this.pick(); else if (I.pause || I.back) this.back();
  }
  /* ---------- the end of the story: the name of the game, then everybody who helped, rolling by over the last picture ----------
     Holding any button, or a finger, makes it faster. Esc or Menu ends it. then: what comes after */
  roll(then) {
    const el = $('roll'), E = ENDING.roll; this.close(); this.t = performance.now(); if (!el) { then(); return; }
    el.innerHTML = `<div class="in"><h1 class="logo">Snakey<br>Quest</h1>${CREDITS.filter(([h]) => h !== EARLY).map(([h, t]) => `<div class="cr"><b>${h}</b>${t}</div>`).join('')}<div class="ty">${E.thanks}</div></div><div class="ft"><span>${E.faster}</span><span class="sk"></span></div>`; el.hidden = false;
    this.r = { el, then, page: el.querySelector('.in'), last: el.querySelector('.ty'), skip: el.querySelector('.sk'), pad: null, down: false, t: 0, y: 0, rest: 0 };
    el.onpointerdown = e => { if (!this.r) return; if (e.target.closest('.sk')) this.unroll(); else this.r.down = true; }; el.onpointerup = el.onpointercancel = el.onpointerleave = () => { if (this.r) this.r.down = false; };
  }
  /* once a frame while they roll, in real time. held: a button went down since it began and is still down */
  rolling(dt, I, held) {
    const r = this.r; if (!r) return; if (r.pad !== I.pad) { r.pad = I.pad; r.skip.innerHTML = (I.pad ? B('Menu') : K('Esc')) + ENDING.roll.skip; } if (I.pause) { this.unroll(); return; }
    const fast = held || r.down, d = dt * (fast ? 7 : 1), end = Math.max(1, r.last.offsetTop + r.last.offsetHeight / 2 - innerHeight / 2); r.el.classList.toggle('fast', fast); r.t += d; if (r.t > 3.4) r.y = Math.min(end, r.y + end / 44 * d); r.page.style.transform = `translate3d(0,${-r.y}px,0)`; if (r.y >= end && (r.rest += d) > 3) this.unroll();
  }
  unroll() { const r = this.r; if (!r) return; this.r = null; r.el.hidden = true; r.el.innerHTML = ''; r.then(); }
  stopCard() { this.cards++; $('card').classList.remove('on'); }
  /* a card over the picture while the next area is set up. mid runs once it covers the screen; then, once it is time to play, end */
  card(name, words, art, mid, end, hold = 1500) {
    const n = ++this.cards, c = $('card'); c.innerHTML = `<div class="art" style="background-image:url(assets/ui/${ART.has(art) ? art : 'forest'}.webp)"></div><div class="sh"></div>${name ? `<div class="c"><b>${name}</b><div class="rule mid"></div><span>${words}</span></div>` : ''}<p>${tips()[Math.random() * tips().length | 0]}</p>`; c.offsetWidth; c.classList.add('on');
    setTimeout(async () => { if (n !== this.cards) return; await mid(); if (n !== this.cards) return; setTimeout(() => { if (n !== this.cards) return; c.classList.remove('on'); end(); }, hold); }, 430);
  }
}
