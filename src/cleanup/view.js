// The clean-up screen as HTML, and its taps. It only uses the app's own pieces (card, chip, tag, btn-primary,
// btn-text, menu-row, field, quiet-line) plus cu- names for layout, so the chosen look comes from the app's styles
// and cleanup.css alone. The words and the order are here; no colour, size or shape is.
import { header } from '../ui.js';
import { againOf, areaWords, finalHtml, nextOf } from './final.js';
import { NAME, choicesOf, countsOf, createCleanup, groupsOf, isOpen, kindOf, niceDay, quickOf, resultOf } from './logic.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// The app's own heading and Back (ui.js), so the lettering, the arrow and the divider are the app's. A Back that moves inside
// this screen carries data-cu-nav instead of the app's data-back.
function head({ title, sub = '', back = '', nav = '', subId = '' }) {
  let h = header({ id: 'cleanup', title, sub, back });
  if (nav) h = h.replace('data-back="1"', `data-cu-nav="${nav}"`);
  if (subId) h = h.replace('<p class="screen-sub">', `<p class="screen-sub" id="${subId}" role="status">`);
  return h;
}
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const SOURCE = { task: '', draft: 'Old draft', 'message card': 'Message card', decision: 'Decision', 'hussain list': 'Hussain’s list' };
const KIND = { ask: 'Question', close: 'I would close', two: 'Entered twice', over: 'Comes over', pick: 'Area chosen', have: 'Already here' };
const HEAD = {
  ask: ['I need your answer', 'Tap one answer on each.'],
  close: ['I would close these', 'Already set to close. Change only the ones you want to keep. Closed is never deleted.'],
  two: ['Entered twice', 'Already set to join. The first one stays and takes the notes of both.'],
  pick: ['I chose the area for these', 'The list said one area and the words another. Glance through them. The other area is one tap away.'],
  over: ['These come over', 'Nothing to do here. Open a group only to check or change something.'],
  have: ['Already in Home Base', ''],
};
const GROUPS = [['call', 'To call'], ['reply', 'To reply'], ['buy', 'To buy'], ['decide', 'To decide'], ['sign or pay', 'To sign or pay'], ['in person', 'In person'], ['waiting on someone', 'Waiting on someone']];

const chip = (row, o, busy) => `<button class="chip" type="button" data-row="${row.id}" data-cu="${esc(o.id)}"${o.value ? ` data-value="${esc(o.value)}"` : ''} aria-pressed="${o.on ? 'true' : 'false'}"${busy ? ' disabled' : ''}>${esc(o.label)}</button>`;

function facts(row) {
  const p = row.proposal;
  const when = p.due_on ? `Due ${niceDay(p.due_on)}` : p.state === 'later' ? `Later, ${niceDay(p.next_check_on)}` : `Check ${niceDay(p.next_check_on)}`;
  return [[SOURCE[row.kind], row.place].filter(Boolean).join(', '), NAME[p.owner], row.pick === 'carry' ? when : ''].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');
}
const reason = (row) => { const w = row.why.split('; ').filter((x) => x && !/^(from its list|placed by its words)/.test(x)); return w.length ? `${w.join('; ').replace(/^./, (c) => c.toUpperCase())}.` : ''; };

function card(row, s, keys = false) {
  const kind = kindOf(row); const busy = Boolean(s.busy); const mine = s.busy === row.id;
  const c = choicesOf(row, { day: s.sheet.day });
  const result = resultOf(row); const by = row.changed && row.changed_by && row.changed_by !== s.me.space ? ` Changed by ${NAME[row.changed_by] ?? 'Claude'}.` : '';
  const err = s.rowError?.row === row.id ? `<p class="field-error cu-error" role="alert">${esc(s.rowError.text)}</p>` : '';
  const pair = kind === 'two' ? `<ol class="cu-pair"><li>${esc(row.first_same_as_title)}<span>${esc(row.first_same_as_place)}</span></li><li>${esc(row.title)}<span>${esc(row.place)}</span></li></ol>` : '';
  const title = row.proposal.title;
  const said = row.proposal.comment ?? '';
  const box = `<form class="cu-form" novalidate data-cu-form="comment" data-row="${row.id}"><label>Anything else about this one<textarea class="field cu-comment" name="value" rows="2" maxlength="1000" data-keep="comment-${row.id}">${esc(said)}</textarea></label><button class="btn-text" type="submit"${busy ? ' disabled' : ''}>Save the comment</button></form>`;
  const more = row.settled ? '' : !c.more.length ? `<details class="cu-more" data-keep="more-${row.id}"><summary>More choices</summary>${box}</details>` : `<details class="cu-more" data-keep="more-${row.id}"><summary>More choices</summary>
      <div class="cu-choices">${c.more.map((o) => chip(row, o, busy)).join('')}</div>
      <p class="cu-mini">Put it away until:</p>
      <div class="cu-choices">${c.later.map((l) => chip(row, { id: 'later', value: l.day, label: l.label, on: false }, busy)).join('')}</div>
      <form class="cu-form" novalidate data-cu-form="later" data-row="${row.id}"><label>Or a day<input class="field" type="date" name="value" min="${esc(s.sheet.day)}" data-keep="day-${row.id}"></label><button class="btn-text" type="submit"${busy ? ' disabled' : ''}>Set the day</button></form>
      <form class="cu-form" novalidate data-cu-form="word" data-row="${row.id}"><label>Change the wording<input class="field" type="text" name="value" maxlength="300" value="${esc(title)}" data-keep="word-${row.id}"></label><button class="btn-text" type="submit"${busy ? ' disabled' : ''}>Save the wording</button></form>
      ${box}
    </details>`;
  return `<li class="card cu-card" data-kind="${kind}" data-row="${row.id}"${mine ? ' data-saving="1"' : ''}${row.changed ? ' data-changed="1"' : ''}>
    <span class="tag cu-kind">${KIND[kind]}</span>
    <h3 class="cu-title" dir="auto">${esc(kind === 'two' ? row.first_same_as_title : title)}</h3>
    ${kind === 'two' ? pair : `<p class="cu-facts">${facts(row)}</p>`}
    ${title !== row.title && kind !== 'two' ? `<p class="cu-was">Was: ${esc(row.title)}</p>` : ''}
    ${reason(row) && kind !== 'over' ? `<p class="cu-why">${esc(reason(row))}</p>` : ''}
    ${said ? `<p class="cu-said" dir="auto">${esc(said)}</p>` : ''}
    ${row.closed_there ? '<p class="quiet-line">Finished in its old home since this list was made.</p>' : ''}
    ${row.settled ? '' : c.questions.map((q, i) => `<p class="cu-ask">${esc(q.ask)}</p><div class="cu-choices cu-main"${keys && i === c.questions.findIndex((x) => !x.options.some((o) => o.on)) ? ' data-cu-keys="1"' : ''}>${q.options.map((o) => chip(row, o, busy)).join('')}</div>`).join('')}
    ${c.main.length ? `<div class="cu-choices cu-main">${c.main.map((o) => chip(row, o, busy)).join('')}</div>` : ''}
    ${more}${err}
    ${mine ? '<p class="cu-result" role="status">Saving</p>' : result ? `<p class="cu-result" role="status"><span>${esc(result)}.${esc(by)}</span>${!row.can_undo ? '' : ` <button class="btn-text" type="button" data-row="${row.id}" data-cu="undo"${busy ? ' disabled' : ''}>Undo</button>`}</p>` : ''}
  </li>`;
}

// The foot of a list: what was just saved, any problem, where the list stands, and Zainab's yes for the area.
function footHtml(s, extra = '') {
  const { sheet } = s; const name = sheet.area ?? 'No area yet'; const n = countsOf(sheet);
  const zainab = s.me.space === 'zainab';
  const tally = `${n.over} come over, ${n.closed} closed, ${n.joined} joined${n.here ? `, ${n.here} already here` : ''}`;
  const foot = !sheet.area_id ? 'Each entry moves to the area you choose.'
    : sheet.approved ? `Zainab said yes to this list. ${tally}.`
      : n.open ? many(n.open, 'question') + ' left' : zainab ? tally : `${tally}. Zainab gives the yes for each area.`;
  return `<div class="cu-foot">
      ${s.note ? `<p class="cu-note" role="status">${esc(s.note)}${s.together ? ` <button class="btn-text" type="button" data-cu-nav="undo-together"${s.busy ? ' disabled' : ''}>Undo for all ${s.together.rows}</button>` : ''}</p>` : ''}
      ${s.error ? `<p class="cu-note cu-problem" role="alert">${esc(s.error)}${s.pending ? ` <button class="btn-text" type="button" data-cu-nav="retry"${s.busy ? ' disabled' : ''}>Try again</button>` : ''}</p>` : ''}
      ${extra}<p class="quiet-line" id="cleanup-status" role="status">${esc(foot)}</p>
      ${zainab && sheet.area_id && !sheet.approved ? `<button class="btn-primary btn-wide" type="button" data-cu-nav="yes"${n.open || s.busy || !n.rows ? ' disabled' : ''}>${s.busy === 'yes' ? 'Saving' : `Yes to ${esc(name)}`}</button>` : ''}</div>`;
}

// DRAFT (one at a time): the same card as on the whole list, alone on the screen, and the next one comes by itself.
// Nothing here can be chosen that the whole list does not offer.
function quickHtml(s) {
  const { sheet } = s; const name = sheet.area ?? 'No area yet';
  const q = quickOf(sheet, s.quick.skipped); const busy = Boolean(s.busy);
  const last = s.quick.last ? sheet.rows.find((r) => r.id === s.quick.last) : null;
  const lastLine = last?.can_undo && resultOf(last) ? `<p class="cu-result cu-last" id="quick-last" role="status"><span>Last: ${esc(last.proposal.title)}. ${esc(resultOf(last))}.</span> <button class="btn-text" type="button" data-cu-nav="quick-undo"${busy ? ' disabled' : ''}>Undo</button></p>` : '';
  const body = q.row ? `${together(s, 1)}<ul class="cu-list cu-quick">${card(q.row, s, true)}</ul>
      <div class="cu-quick-row"><button class="btn-text" type="button" data-cu-nav="quick-skip"${busy ? ' disabled' : ''}>Skip for now</button></div>
      <p class="quiet-line cu-keys">On a keyboard: 1, 2, 3 choose an answer, S skips, Z undoes the last.</p>`
    : q.skipped ? `<p class="quiet-line" id="quick-done">You skipped ${many(q.skipped, 'entry', 'entries')}.</p><div class="cu-quick-row"><button class="btn-text" type="button" data-cu-nav="quick-again">Go through ${q.skipped === 1 ? 'it' : 'them'} now</button></div>`
      : `<p class="quiet-line" id="quick-done">Every question on this list is answered.</p>`;
  return `<div class="cu" data-view="sheet" data-quick="1" data-area="${esc(sheet.area_id ?? 'none')}">
    ${head({ title: name, back: 'The whole list', nav: 'quick-off', subId: 'quick-count', sub: q.left ? `${many(q.left, 'question')} left${q.skipped ? `, ${q.skipped} skipped` : ''}` : 'No questions left' })}
    ${body}
    ${footHtml(s, lastLine)}
  </div>`;
}

function sheetHtml(s) {
  if (s.quick) return quickHtml(s);
  const { sheet } = s; const name = sheet.area ?? 'No area yet'; const n = countsOf(sheet);
  const of = (k) => sheet.rows.filter((r) => kindOf(r) === k);
  const section = (k, inner) => (of(k).length ? `<section class="cu-section" data-kind="${k}"><h2>${HEAD[k][0]} <span class="cu-n">${of(k).length}</span></h2>${HEAD[k][1] ? `<p class="quiet-line">${HEAD[k][1]}</p>` : ''}${inner}</section>` : '');
  const list = (rows) => `<ul class="cu-list">${rows.map((r) => card(r, s)).join('')}</ul>`;
  const over = of('over');
  const groups = [...GROUPS.map(([a, t]) => [t, over.filter((r) => r.first.proposal.action === a && r.first.proposal.state !== 'later')]),
    ['To do', over.filter((r) => !r.first.proposal.action && r.first.proposal.state !== 'later')], ['For later, no date', over.filter((r) => r.first.proposal.state === 'later')]].filter(([, x]) => x.length);
  const fold = (t, rows) => `<details class="cu-group" data-keep="group-${esc(t)}"><summary>${esc(t)} (${rows.length})${rows.some((r) => r.changed) ? ' <span class="cu-n">changed</span>' : ''}</summary>${list(rows)}</details>`;
  const start = n.open > 1 ? `<button class="btn-text cu-start-quick" type="button" id="cleanup-quick" data-cu-nav="quick-on"${s.busy ? ' disabled' : ''}>Answer them one at a time</button>` : '';
  return `<div class="cu" data-view="sheet" data-area="${esc(sheet.area_id ?? 'none')}">
    ${head({ title: name, back: 'All areas', nav: 'areas', sub: `${many(n.rows, 'entry', 'entries')} to clean up` })}
    ${section('ask', start + together(s) + list(of('ask')))}${section('pick', list(of('pick')))}${section('close', list(of('close')))}${section('two', list(of('two')))}
    ${section('over', groups.map(([t, rows]) => fold(t, rows)).join(''))}
    ${of('have').length ? `<section class="cu-section" data-kind="have">${fold(HEAD.have[0], of('have'))}</section>` : ''}
    ${footHtml(s)}
  </div>`;
}

// DRAFT, drawn only when the database says grouping is on: one card for entries that wait on the very same question.
function together(s, most = Infinity) {
  const dis = s.busy ? ' disabled' : '';
  // Every entry of the group is named, with its own day where the question is about a day, and can be taken out before the answer.
  const entry = (g, r) => `<li><span class="cu-together-what" dir="auto">${esc(r.title)}${r.said ? `<span class="cu-sub">${esc(r.said)}</span>` : ''}</span>
      <button class="btn-text" type="button" data-cu-out="${r.id}" data-keep="out-${r.id}" aria-label="Take ${esc(r.title)} out of this group"${dis}>Take out</button></li>`;
  return groupsOf(s.sheet, s.left).slice(0, most).map((g) => `<div class="card cu-card cu-together" data-together="${g.rows.length}">
    <p class="cu-kind">${g.rows.length} entries ask the same</p><p class="cu-ask">${esc(g.ask)}</p>
    <ul class="cu-together-list">${g.rows.map((r) => entry(g, r)).join('')}</ul>
    ${g.out.length ? `<p class="quiet-line">${g.out.length === 1 ? '1 entry is' : `${g.out.length} entries are`} taken out and answered by ${g.out.length === 1 ? 'itself' : 'themselves'} below. <button class="btn-text" type="button" data-cu-back-in="${esc(g.key)}" data-keep="back-in"${dis}>Put ${g.out.length === 1 ? 'it' : 'them'} back</button></p>` : ''}
    <div class="cu-choices cu-main">${g.options.map((o) => `<button class="chip" type="button" data-cu-together="${esc(g.key)}" data-value="${esc(o.value)}"${dis}>${esc(o.label)} for all ${g.rows.length}</button>`).join('')}</div>
    <p class="quiet-line">Or answer them one by one below.</p></div>`).join('');
}

function areasHtml(s) {
  const left = s.areas.filter((a) => a.id && !a.approved).length;
  const row = (a) => `<div class="menu-item"><button class="menu-row cu-area" type="button" data-cu-open="${esc(a.id ?? 'none')}"${s.busy ? ' disabled' : ''}>
      <span class="menu-label">${esc(a.name ?? 'No area yet')}<span class="cu-sub">${many(a.rows, 'entry', 'entries')}${a.questions ? `, ${many(a.questions, 'question')}` : ''}</span>${areaWords(a) ? `<span class="cu-sub cu-area-said">${esc(areaWords(a))}</span>` : ''}</span>
      ${a.approved ? '<span class="tag tag-done">Yes given</span>' : ''}</button></div>`;
  return `<div class="cu" data-view="areas">
    ${head({ title: 'Clean-up', back: s.backLabel || '', sub: 'What comes over from ClickUp and the old tracker' })}
    ${s.error ? `<p class="cu-note cu-problem" role="alert">${esc(s.error)}</p>` : ''}
    ${s.areas.length ? `<p class="quiet-line">${left ? `${many(left, 'area')} still to go through. One yes for each.` : 'Every area has its yes.'}</p><div class="menu-group">${s.areas.map(row).join('')}</div>`
    : '<p class="quiet-line">Nothing is waiting to be cleaned up.</p>'}
    ${nextOf(s) ? `<p class="quiet-line" id="cu-next">${esc(nextOf(s))}</p>` : ''}
    ${againOf(s) ? `<p class="quiet-line" id="cu-again">${esc(againOf(s))}</p>` : ''}
    ${finalHtml(s)}
  </div>`;
}

export function renderCleanup(s) {
  if (s.view === 'sheet') return sheetHtml(s);
  if (s.view === 'areas') return areasHtml(s);
  if (s.view === 'stopped') return `<div class="cu" data-view="stopped">${head({ title: 'Clean-up' })}<p class="quiet-line" role="alert">${esc(s.error)}</p>${s.stopped === 'no connection' ? '<button class="btn-text" type="button" data-cu-nav="areas">Try again</button>' : ''}</div>`;
  return '<div class="cu" data-view="loading"><p class="quiet-line" role="status">Loading</p></div>';
}

// Puts the screen in an element and wires its taps. Returns { controller, unmount }.
const HOLD_MS = 500;   // one at a time: a new card cannot be answered for this long

export function mountCleanup(el, { api, me, every = 30000, back = '' }) {
  const c = createCleanup({ api, me, onChange: draw });
  c.state.backLabel = back;
  let shown = null; let heldUntil = 0; let holdTimer = null; let finalNote = ''; let waitingFocus = null;
  // One at a time, the next entry comes up in the same place, also when the other parent has just answered this one.
  // For half a second its answers wait, so a double tap or a finger already on its way never answers the wrong entry.
  function hold() {
    const row = c.state.quick ? el.querySelector('.cu-quick .cu-card')?.dataset.row ?? null : null;
    if (row !== shown) { heldUntil = row ? performance.now() + HOLD_MS : 0; shown = row; }
    clearTimeout(holdTimer);
    const ms = heldUntil - performance.now();
    if (ms <= 0) return;
    const held = [...el.querySelectorAll('[data-quick] .chip:not([disabled])')];
    for (const b of held) b.disabled = true;
    holdTimer = setTimeout(() => { for (const b of held) b.disabled = false; }, ms);
  }
  let gone = false;   // after leaving (sign-out, or another screen) an answer still on its way is drawn nowhere
  function draw() {
    if (gone) return;
    // Keep what is open and what is typed when the page is drawn again.
    const open = new Set([...el.querySelectorAll('details[open][data-keep]')].map((d) => d.dataset.keep));
    const typed = new Map([...el.querySelectorAll('input[data-keep], textarea[data-keep]')].map((i) => [i.dataset.keep, i.value]));
    // A button that is switched off while its tap is saved cannot hold the focus: it is given back once the button is on again.
    const focus = (el.contains(document.activeElement) ? document.activeElement.dataset?.keep : null) ?? waitingFocus;
    const view = el.firstElementChild?.dataset.view;
    el.innerHTML = renderCleanup(c.state);
    hold();
    // The final yes: a new note (saved, or a problem) is brought fully into view, clear of the bar at the bottom of a phone.
    if (c.state.finalNote !== finalNote) { finalNote = c.state.finalNote; if (finalNote) el.querySelector('.cu-final-note')?.scrollIntoView?.({ block: 'center' }); }
    if (view !== el.firstElementChild?.dataset.view) return;
    for (const d of el.querySelectorAll('details[data-keep]')) d.open = open.has(d.dataset.keep);
    for (const i of el.querySelectorAll('input[data-keep], textarea[data-keep]')) if (typed.has(i.dataset.keep) && !c.state.sheet?.rows.some((r) => `word-${r.id}` === i.dataset.keep && r.proposal.title === typed.get(i.dataset.keep)) && !c.state.sheet?.rows.some((r) => `comment-${r.id}` === i.dataset.keep && (r.proposal.comment ?? '') === typed.get(i.dataset.keep).trim())) i.value = typed.get(i.dataset.keep);
    const to = focus ? el.querySelector(`[data-keep="${CSS.escape(focus)}"]`) : null;
    waitingFocus = to?.disabled ? focus : null;
    if (to && !to.disabled) to.focus();
  }
  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b) || b.disabled) return;
    const d = b.dataset;
    if (d.cuOpen) c.open(d.cuOpen === 'none' ? null : d.cuOpen);
    else if (d.cuNav === 'areas') c.back();
    else if (d.cuNav === 'retry') c.retry();
    else if (d.cuNav === 'yes') c.approve();
    else if (d.cuNav === 'undo-together') c.undoGroup();
    else if (d.cuNav === 'final-yes') c.finalYes();
    else if (d.cuNav === 'final-back') c.finalBack();
    else if (d.cuNav === 'quick-on') { if (c.quickOn()) window.scrollTo?.(0, 0); }
    else if (d.cuNav === 'quick-off') c.quickOff();
    else if (d.cuNav === 'quick-skip') c.quickSkip();
    else if (d.cuNav === 'quick-again') c.quickAgain();
    else if (d.cuNav === 'quick-undo') c.quickUndo();
    else if (d.cuTogether) c.chooseGroup(d.cuTogether, d.value);
    else if (d.cuOut) { const key = c.leaveOut(Number(d.cuOut)); if (key) [...el.querySelectorAll('[data-cu-back-in]')].find((x) => x.dataset.cuBackIn === key)?.focus(); }   // its own button is gone: the focus goes to "Put it back"
    else if (d.cuBackIn) c.putBack(d.cuBackIn);
    else if (d.cu) c.choose(Number(d.row), d.cu, d.value);
  };
  const onSubmit = (e) => {
    const f = e.target.closest('form[data-cu-form]');
    if (!f) return;
    e.preventDefault();
    c.choose(Number(f.dataset.row), f.dataset.cuForm, new FormData(f).get('value'));
  };
  const typing = () => el.contains(document.activeElement) && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
  // One at a time, on a keyboard: 1 to 9 choose an answer of the question shown, S skips, Z undoes the last.
  const onKey = (e) => {
    if (!c.state.quick || c.state.busy || typing() || e.metaKey || e.ctrlKey || e.altKey || e.repeat || !el.isConnected) return;
    const at = document.activeElement;
    if (at && at !== document.body && !el.contains(at)) return;   // in Add or another sheet over this screen: those keys are not for here
    if (at?.closest?.('details[open]')) return;
    const k = e.key.toLowerCase();
    if (/^[1-9]$/.test(k)) { const b = el.querySelectorAll('[data-cu-keys] .chip')[Number(k) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    else if (k === 's') { e.preventDefault(); c.quickSkip(); } else if (k === 'z') { e.preventDefault(); c.quickUndo(); }
  };
  const look = () => { if (!document.hidden && !typing()) c.refresh(); };
  const online = () => { if (c.state.pending) c.retry(); };
  el.addEventListener('click', onClick); el.addEventListener('submit', onSubmit); document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', look); window.addEventListener('online', online);
  const timer = every ? setInterval(look, every) : null;
  draw(); c.start();
  return { controller: c, unmount() { gone = true; el.innerHTML = ''; clearInterval(timer); clearTimeout(holdTimer); el.removeEventListener('click', onClick); el.removeEventListener('submit', onSubmit); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', online); } };
}
