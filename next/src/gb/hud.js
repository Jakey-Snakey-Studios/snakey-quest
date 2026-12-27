/* The display in the lower left corner of the screen: builds it once, then writes only what has changed. The look is in hud.css. main.js hands over the numbers every frame */
import { touch } from './lesson.js';
const $ = i => document.getElementById(i), pic = n => `--i:url(${new URL(`assets/ui/${n}.svg`, document.baseURI)})`;
export const icon = (n, c = '') => `<span class="ic" style="${pic(n)}${c ? ';color:' + c : ''}"></span>`;
export const ELNAME = { storm: 'Lightning', fire: 'Fire', frost: 'Frost' };
const ART = { storm: ['lightning-arc', 'lightning-dome'], fire: ['fireball', 'fire-ring'], frost: ['ice-spear', 'frozen-ring'] }, COL = { storm: 'var(--storm)', fire: 'var(--fire)', frost: 'var(--frost)' };
/* the pad letters in their own colours, and keys as they are printed */
export const cap = (k, pad) => `<span class="key${pad ? ' pad' + ({ A: ' a', B: ' b', X: ' x', Y: ' y' }[k] || '') : ''}">${k}</span>`;
/* [keyboard, controller], for the new way of fighting and for Classic (input.js) */
const KEYS = { bolt: ['E', 'RT'], boom: ['R', 'LT'], kick: ['F', 'B'], roll: ['Space', 'A'], potion: ['1', 'D-Pad \u25B2'], cobra: ['Q', 'RB'] }, OLD = { ...KEYS, bolt: ['Click', 'RT'], boom: ['Hold E', 'Hold LT'], kick: ['Q', 'Y'], roll: ['Space', 'B'], cobra: ['Q', 'Y'] };
export class Hud {
  constructor(els) {
    this.els = els; this.v = {}; const slot = (id, art, extra = '') => `<div class="slot ${id === 'bolt' ? 'first el' : id === 'boom' ? 'el' : ''}" id="s-${id}">${id === 'bolt' ? '<i class="grow"></i>' : ''}${icon(art)}<i class="cd"></i>${extra}<span class="k"></span></div>`;
    $('slots').innerHTML = `<div id="els"><span></span>${els.map(e => `<i data-e="${e}" style="${pic(ART[e][0])};color:${COL[e]}"></i>`).join('')}</div>` + slot('bolt', 'lightning-arc') + slot('boom', 'lightning-dome') + slot('kick', 'boot-kick') + slot('roll', 'dodging') + slot('potion', 'health-potion', '<b></b>'); $('st').insertAdjacentHTML('afterbegin', icon('cobra')); this.idle = 0; this.fightT = 9; this.lag = 1;
  }
  set(k, v, f) { if (this.v[k] === v) return false; this.v[k] = v; f(v); return true; }
  cls(id, c, on) { this.set(id + c, !!on, v => $(id).classList.toggle(c, v)); }
  /* s: everything it shows. off = it cannot be used now, cd = 1 just used to 0 ready */
  draw(dt, s) {
    /* on a touch screen the buttons have names of their own, so no letter stands on a slot */ const tap = touch();
    this.set('pad', tap ? 4 : s.classic ? s.pad ? 3 : 2 : s.pad ? 1 : 0, q => { const p = q % 2 > 0, L = q > 1 ? OLD : KEYS; for (const k in L) { const el = k === 'cobra' ? $('st').querySelector('.k') : $('s-' + k).querySelector('.k'); el.innerHTML = q > 3 ? '' : cap(L[k][p ? 1 : 0], p); } });
    /* what is said in a fight stands at the top, away from his feet and the rings round them. A line stays where it is until the next one, unless a fight begins under it */
    { const e = $('say'), n = e.lastChild; if (n !== this.line) { this.line = n; e.classList.remove('high'); } if (this.fightT < 2 && n) e.classList.add('high'); }
    this.set('el', s.el, e => { $('slots').dataset.el = e; $('s-bolt').querySelector('.ic').style.cssText = pic(ART[e][0]); $('s-boom').querySelector('.ic').style.cssText = pic(ART[e][1]); for (const i of $('els').children) if (i.dataset.e) i.classList.toggle('on', i.dataset.e === e); const n = $('els').firstChild; n.textContent = ELNAME[e]; n.style.color = COL[e]; });
    this.set('knows', s.knows.join(), () => { for (const i of $('els').children) if (i.dataset.e) i.classList.toggle('shut', !s.knows.includes(i.dataset.e)); $('els').style.display = s.knows.length > 1 ? '' : 'none'; }); this.set('elT', s.elT > 0, v => $('els').firstChild.classList.toggle('on', v));
    for (const k in s.slots) { const q = s.slots[k]; this.cls('s-' + k, 'off', q.off); this.set('cd' + k, q.cd > .01 ? q.cd.toFixed(2) : '0', v => $('s-' + k).style.setProperty('--c', v)); if (q.n !== undefined) this.set('n' + k, q.n, v => { $('s-' + k).querySelector('b').textContent = v; }); if (q.used !== undefined && this.v['u' + k] !== undefined && this.v['u' + k] !== q.used) { const e = $('s-' + k); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); } this.v['u' + k] = q.used; }
    this.set('grow', s.gather > 0 ? s.gather.toFixed(2) : '0', v => $('s-bolt').style.setProperty('--g', v));
    const h = s.hp / s.max; if (h < (this.h ?? 1) - .001) { const e = $('life'); e.classList.remove('hurt'); void e.offsetWidth; e.classList.add('hurt'); } this.h = h; this.set('hp', Math.ceil(s.hp) + ' / ' + Math.round(s.max), v => { $('hp').textContent = v; }); this.set('hb', (h * 100).toFixed(1), v => { $('hb').style.width = $('hlag').style.width = v + '%'; }); this.set('mb', (s.mana * 100).toFixed(1), v => { $('mbar').style.width = v + '%'; }); this.set('need', (s.need * 100).toFixed(1), v => { $('need').style.left = v + '%'; }); this.cls('life', 'few', h < .3 && h > 0);
    const c = s.cobra; this.set('cob', c.k.toFixed(3), v => $('st').style.setProperty('--s', v)); this.cls('st', 'full', c.full); this.cls('st', 'out', c.out); this.cls('st', 'lost', c.lost); this.cls('st', 'go', c.go); this.set('stl', c.lost ? 'The Cobra Is Taken' : c.word, v => { $('stl').textContent = v; });
    /* the offer of an execution stands only while there is somebody to do it to. It is still his when the next foe comes */ const go = s.ready && s.fight;
    this.set('streak', go ? tap ? -1e4 - s.streak : s.pad ? -1 - s.streak : 1e4 + s.streak : s.streak > 2 ? s.streak : 0, v => { const e = $('streak'); e.innerHTML = !v ? '' : go ? `<b>${s.streak || ''}</b>${cap(tap ? 'Hold Strike' : s.pad ? 'Hold X' : 'Hold Left Click', s.pad)}Execute` : `<b>${v}</b>Hit Streak`; e.classList.toggle('go', !!go); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); });
    /* quiet when nothing is going on: it goes four seconds after the last foe, and is back at once when anything starts, when he is hurt, spends magic or drinks, and it stays while he is badly hurt */
    const less = h < (this.h0 ?? 1) - .001 || s.mana < (this.m0 ?? 1) - .004; this.h0 = h; this.m0 = s.mana; const calm = !s.fight && h > .3 && !less && !s.busy; this.idle = calm ? this.idle + dt : 0; const cl = $('hud').classList; this.set('calm', this.idle > 4 && !s.always, v => cl.toggle('calm', v)); this.fightT = s.fight ? 0 : this.fightT + dt; this.set('fight', this.fightT < 2, v => cl.toggle('fight', v));
  }
}
