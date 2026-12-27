/* The journal, shops and conversations: one screen, one way to steer it with mouse, keys or controller.
   build() gives { title, sub, text, tabs, tab, rows, cols, side, paint }. paint(row) draws what words cannot (the map), each time another row is chosen. A row: { name, right, icon, tint, head, detail, act, off, pick }. After a choice the page is built again, so it always shows what is true now. */
import { play } from './audio.js';
import { S } from './hero.js';
const icon = (n, c) => `<span class="ic" style="--i:url(${new URL(`assets/ui/${n}.svg`, document.baseURI)});${c ? `color:${c}` : ''}"></span>`;
const key = (pad, p, k) => `<span class="key${pad ? ' pad ' + ({ A: 'a', B: 'b' }[p] || '') : ''}">${pad ? p : k}</span>`;
/* a row that is shut only because he has not saved enough. The price itself says how much */
const dear = r => { const n = r?.off && /^(\d+) Gold$/.exec(r.right || ''); return !!n && +n[1] > S.gold; };
const long = e => !!e && e.scrollHeight > e.clientHeight + 3 && !!e.clientHeight;
export class Book {
  constructor() {
    this.el = document.createElement('div'); this.el.id = 'book'; this.el.hidden = true; document.body.append(this.el); this.i = 0;
    /* a finger cannot point without pressing. So on a page where each row has something to read, the first tap on a row shows it, and only the next one does it. This is the row he was on before the tap; -1: not a finger */ this.tapped = -1; this.el.addEventListener('pointerdown', e => { this.tapped = e.pointerType === 'touch' && !this.page?.talk ? this.i : -1; });
    this.el.addEventListener('mousedown', e => e.preventDefault());
    this.el.addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return; const b = e.target.closest('.row'); if (b) this.at(+b.dataset.n, true); });
    /* what somebody says that he has already read to the end comes all at once the next time */ this.read = new Set(); this.tale = null;
    this.el.addEventListener('click', e => { /* on a touch screen the line at the foot is the way out */ if (this.tale) { if (performance.now() - this.t > 160) { if (e.target.closest('[data-k]')) this.whole(performance.now()); else this.on(performance.now()); } return; } if (e.target.closest('[data-k=pick]')) { this.pick(); return; } if (e.target.closest('.ft')) { if (e.target.closest('.why,[data-k=roll]')) return; if (this.page.back) { this.i = 0; this.page.back(); this.draw(); } else this.close(); return; } const t = e.target.closest('.tabs button'); if (t) { this.go(+t.dataset.t); return; } const b = e.target.closest('.row'); if (b && performance.now() - this.t > 160) { const n = +b.dataset.n; this.at(n, true); if (this.tapped < 0 || this.tapped === n) this.pick(); } });
    /* the wheel turns the list, unless the pointer is over something that scrolls by itself */
    this.el.addEventListener('wheel', e => { const o = this.over?.contains(e.target) ? this.over : e.target.closest('.rows,.say'); if (!long(o)) (this.over || this.el.querySelector('.rows'))?.scrollBy(0, e.deltaY); }, { passive: true });
  }
  /* what is said about a row takes the text size he chose, but never more than fits. What is too long even at the normal size can be scrolled: this.over is that box, or null */
  fit(d) {
    this.over = null; if (!d?.style || !globalThis.getComputedStyle) return; const c = d.querySelector('.cards'), much = () => [c, d].find(long); d.style.removeProperty('--t'); d.scrollTop = 0; let t = parseFloat(getComputedStyle(d).getPropertyValue('--t')) || 1;
    while (t > 1 && much()) { t = Math.max(1, t - .08); d.style.setProperty('--t', t.toFixed(2)); } this.over = much() || null;
  }
  get open() { return !this.el.hidden; }
  /* the page with his picture on it: main.js points the lens at him while it is open */
  get portrait() { return this.open && this.page?.look === 'gear'; }
  show(build, done) { this.tale = null; this.build = build; this.done = done; this.i = 0; this.t = performance.now(); this.el.hidden = false; this.el.classList.remove('in'); void this.el.offsetWidth; this.el.classList.add('in'); this.draw(); play('uiok', .4); }
  close(quiet) { if (this.el.hidden) return; this.tale = null; this.el.hidden = true; if (!quiet) play('uiback', .5); const d = this.done; this.done = null; d?.(); }
  go(t) { const n = this.page.tabs.length; this.i = 0; this.page.onTab((t + n) % n); this.draw(); /* the journal has many pages, a shop only two */ if (n > 3) play('page', .45, { gap: .08 }); else play('uimove', .4); }
  /* id: the row he was on, by its own name. A list that sorts itself again keeps him on the same thing, so a second press never lands on another */
  draw(id) {
    const p = this.page = this.build(); if (!p) { this.close(); return; } if (id !== undefined) { const n = p.rows.findIndex(r => r.id === id); if (n >= 0) this.i = n; } this.pad = null; this.el.className = 'in' + (p.cols ? ' cols' : '') + (p.talk ? ' talk' : '') + (p.look ? ' ' + p.look : ''); const h = p.heads || [];
    const row = (r, n) => `<div class="row${r.off ? ' off' : ''}${dear(r) ? ' poor' : ''}${r.kind ? ' ' + r.kind : ''}" data-n="${n}">${r.icon ? icon(r.icon, r.tint) : ''}<span class="nm"${r.tint ? ` style="color:${r.tint}"` : ''}>${r.name}</span>${r.right ? `<span class="rt">${r.right}</span>` : ''}</div>`;
    const col = c => p.rows.map((r, n) => (p.cols && (r.col || 0) !== c) ? '' : (r.group ? `<div class="grp">${r.group}</div>` : '') + row(r, n)).join('');
    this.el.innerHTML = `<div class="sh"></div><div class="bk">${p.tabs ? `<div class="tabs">${key(false, 'LB', 'Q')}${p.tabs.map((t, i) => `<button tabindex="-1" data-t="${i}" class="${i === p.tab ? 'on' : ''}">${t}</button>`).join('')}${key(false, 'RB', 'E')}</div>` : ''}<div class="hd"><h1>${p.title}</h1>${p.sub ? `<div class="sub">${p.sub}</div>` : ''}</div><div class="rule${p.talk ? '' : ' mid'}"></div>${p.text ? `<p class="say">${p.text}</p>` : ''}<div class="bd">${p.cols ? h.map((t, c) => `<div class="rows"><h2>${t}</h2>${col(c)}</div>`).join('') : `<div class="rows">${col(0) || `<div class="none">${p.none || ''}</div>`}</div>`}${p.talk ? '' : `<div class="dt"></div>`}</div></div><div class="ft"></div>`;
    this.rows = [...this.el.querySelectorAll('.row')]; this.rows.sort((a, b) => a.dataset.n - b.dataset.n); this.at(Math.min(this.i, Math.max(0, this.rows.length - 1)), true, true); this.rows[this.i]?.scrollIntoView?.({ block: 'nearest' }); p.after?.(this.el); this.tell(p);
  }
  /* ---------- somebody speaks: a sentence at a time. A press finishes the sentence, the next one goes on, and after the last the answers can be chosen ---------- */
  /* not in a shop, not on a sign, not for a few words, and never while a test plays by itself */
  slow(p) { return !!(p.talk && p.text && !globalThis.__bot && !this.read.has(p.text) && !/Gold$|Found$|^Saved$/.test(p.sub || '') && p.sub !== '' && p.text.split(' ').length > 5); }
  tell(p) {
    const el = this.slow(p) && this.el.querySelector('.say'), was = this.tale; this.tale = null; if (!el) { if (was) this.foot(this.pad ?? false, true); return; } const ws = [], l = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0; while (w.nextNode()) l.push(w.currentNode);
    for (const t of l) { const f = document.createDocumentFragment(); for (const q of t.data.split(/(\s+)/)) { if (!q.trim()) { f.append(q); continue; } const s = document.createElement('i'); s.className = 'w'; s.textContent = q; f.append(s); ws.push([s, n]); if (/[.!?]["'\u2019\u201d)]*$/.test(q)) n++; } t.replaceWith(f); }
    if (!ws.length) return; /* the page was only made again (he took up the controller): it goes on where it was */ const i = was?.text === p.text ? was.i : 0; for (let k = 0; k < i; k++) ws[k][0].classList.add('on'); this.tale = { text: p.text, ws, i, n: i ? ws[Math.min(i, ws.length - 1)][1] : 0, rest: false, at: performance.now() + 200 }; this.el.classList.add('saying'); this.foot(this.pad ?? false, true);
  }
  /* once a frame: the next word when it is due, and a breath between two sentences */
  words(now) {
    const q = this.tale; while (q.i < q.ws.length && now >= q.at) { const [s, n] = q.ws[q.i]; if (n !== q.n) { if (!q.rest) { q.rest = true; q.at = now + 420 + 70 * q.ws.filter(w => w[1] === q.n).length; return; } q.rest = false; q.n = n; } s.classList.add('on'); q.i++; q.at = Math.max(q.at, now - 80) + 48; } if (q.i >= q.ws.length) this.told(now);
  }
  /* he pressed: the rest of this sentence, or on to the next one */
  on(now) { const q = this.tale; if (!q) return; if (!q.rest && q.i < q.ws.length && q.ws[q.i][1] === q.n) { while (q.i < q.ws.length && q.ws[q.i][1] === q.n) q.ws[q.i++][0].classList.add('on'); q.at = now; } else { q.rest = true; q.at = now; } this.words(now); }
  /* Esc or B: everything at once. Only the next press closes the page, so nothing is ever lost */
  whole(now) { const q = this.tale; if (!q) return; while (q.i < q.ws.length) q.ws[q.i++][0].classList.add('on'); this.told(now); }
  /* all of it is there. The press that finished it chooses nothing: this.t holds the page still for a moment, and a held button does not count again */
  told(now) { this.read.add(this.tale.text); this.tale = null; this.t = now; this.el.classList.remove('saying'); this.foot(this.pad ?? false, true); }
  at(n, quiet, first) { const l = this.page.rows; if (!l.length) { this.side(); return; } n = (n + l.length) % l.length; const was = this.i; this.i = n; this.rows.forEach((r, i) => r.classList.toggle('on', i === n)); if (!quiet) this.rows[n].scrollIntoView({ block: 'nearest' }); this.side(); if (was !== n && !first) play('uimove', quiet ? .2 : .35, { gap: .04 }); }
  side() { const d = this.el.querySelector('.dt'), r = this.page.rows[this.i]; if (d) { d.innerHTML = (r?.detail || '') + (this.page.side || ''); this.page.paint?.(r); this.fit(d); } this.foot(this.pad ?? false, true); }
  pick() { const r = this.page.rows[this.i]; if (!r) return; if (r.off || !r.pick) { play('click', .4); return; } play('uiok', .6); const id = r.id, keep = r.pick(); if (keep === 'close') this.close(true); else if (this.open && keep !== 'moved') this.draw(id); }
  foot(pad, again) { if (this.pad === pad && !again) return; this.pad = pad; const r = this.page.rows[this.i], f = this.el.querySelector('.ft'), c = this.el.querySelectorAll('.tabs .key'); /* the keys beside the names of the pages are the ones he is using */ if (c.length > 1) { c[0].outerHTML = key(pad, 'LB', 'Q'); c[1].outerHTML = key(pad, 'RB', 'E'); } if (f) f.innerHTML = this.tale ? `<span>${key(pad, 'A', 'Enter')}Next</span><span data-k="all">${key(pad, 'B', 'Esc')}Show All</span>` : (r?.pick && !r.off ? `<span data-k="pick">${key(pad, 'A', 'Enter')}${r.act || 'Select'}</span>` : dear(r) ? '<span class="why">Not Enough Gold</span>' : '') + (this.over ? `<span data-k="roll">${key(pad, 'Right Stick', 'Wheel')}Scroll</span>` : '') + `<span>${key(pad, 'B', 'Esc')}${this.page.back ? 'Back' : 'Close'}</span>`; this.el.classList.toggle('pad', !!pad); }
  input(I, now) {
    this.foot(I.pad); /* a page that names buttons is made again when he changes to the controller or back */ if (this.page.live && this.how !== I.pad) { const first = this.how === undefined; this.how = I.pad; if (!first) this.draw(); } if (now - this.t < 180) return; if (this.tale) { if (I.back || I.pause || I.book) this.whole(now); else if (I.start || (I.use && !I.pad)) this.on(now); else this.words(now); return; } const step = (v, k) => { if (!v) { if (this.ax === k) this.dir = 0; return 0; } const d = v + k; if (this.dir !== d) { this.dir = d; this.ax = k; this.rep = now + 360; return v; } if (now > this.rep) { this.rep = now + 110; return v; } return 0; };
    const gone = Math.min(50, now - (this.was || now)); this.was = now; if (this.over && I.pad && I.ry) this.over.scrollTop += I.ry * gone; const y = step(I.ny, 'y'), x = I.ny ? 0 : step(I.nx, 'x'), l = this.page.rows;
    if (y && l.length) { if (this.page.cols) { let n = this.i; const c = l[n].col; do n = (n + y + l.length) % l.length; while (l[n].col !== c); this.at(n); } else this.at(this.i + y); }
    if (x && this.page.cols && l.length) { const c = l[this.i].col, same = l.filter(r => r.col === c).indexOf(l[this.i]), to = (c + x + this.page.cols) % this.page.cols, w = l.filter(r => r.col === to); this.at(l.indexOf(w[Math.min(same, w.length - 1)])); }
    if (this.page.tabs && (I.tabL || I.tabR)) { this.go(this.page.tab + (I.tabR ? 1 : -1)); return; }
    if (I.start) this.pick(); else if (I.back || I.pause || I.book) { if (this.page.back && !I.book) { play('uiback', .5); this.i = 0; this.page.back(); this.draw(); } else this.close(); }
  }
}
