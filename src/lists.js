// Calls and Errands (reference 3E), For Hussain / For Zainab, and Things to buy.
// Calls and Errands are read straight from the stored list, so they open with no
// Claude run (row WR6), and the Done box saves with one tap (row WR7).
import { icon } from './icons.js';
import { emptyOrnament } from './ornaments/empty.js';
import { callInfo, telHref } from './callinfo.js';
import { listRow } from './areas.js';
import { esc, header, quietState, shortDay, isOverdue } from './ui.js';
import { moveButton, setFor } from './day.js';

function doneBox(item, working) {
  const done = item.state === 'done';
  return `
    <button class="done-box" id="list-done-${esc(item.id)}" type="button" role="checkbox"
      aria-checked="${done}" data-toggle-done="${esc(item.id)}" aria-label="${working ? 'Saving' : 'Done'}: ${esc(item.title)}" ${working ? 'disabled' : ''}>
      <span class="box" aria-hidden="true">${done ? icon('tick', { size: 18 }) : ''}</span>
      <span>${working ? 'Saving' : 'Done'}</span>
    </button>`;
}

function line(label, value) {
  return value ? `<p class="kv"><span class="kv-label">${label}</span> ${esc(value)}</p>` : '';
}

function callCard(item, today, working, dayOn, day) {
  const c = callInfo(item);
  const done = item.state === 'done';
  const who = c.who || item.title;
  return `
    <article class="list-card${done ? ' is-done' : ''}${isOverdue(item, today) ? ' is-overdue' : ''}" id="call-${esc(item.id)}">
      <button class="card-link" id="call-open-${esc(item.id)}" type="button" data-item="${esc(item.id)}">
        <span class="lc-who">${esc(who)}</span>
        ${c.who ? `<span class="lc-title">${esc(item.title)}</span>` : ''}
      </button>
      ${c.number ? `<p class="lc-number">${esc(c.number)}</p>` : '<p class="lc-missing">No number saved yet.</p>'}
      ${line('Best:', c.best)}
      ${c.say ? `<p class="kv-block"><span class="kv-label">What to say:</span><br>${esc(c.say)}</p>` : ''}
      ${c.notes ? `<p class="lc-notes">${esc(c.notes)}</p>` : ''}
      ${dayOn ? setFor(item, today) : ''}
      <div class="lc-foot">
        ${doneBox(item, working === item.id)}
        ${dayOn ? moveButton(item, day, 'list', !!working) : ''}
        ${c.number ? `<a class="call-btn" id="call-dial-${esc(item.id)}" href="${telHref(c.number)}" aria-label="Call ${esc(who)}">${icon('phone', { size: 22 })}</a>` : ''}
      </div>
    </article>`;
}

function errandCard(item, today, working, dayOn, day) {
  const c = callInfo(item);
  const done = item.state === 'done';
  const maps = c.where ? `https://maps.apple.com/?q=${encodeURIComponent(c.where)}` : '';
  return `
    <article class="list-card${done ? ' is-done' : ''}${isOverdue(item, today) ? ' is-overdue' : ''}" id="errand-${esc(item.id)}">
      <button class="card-link" id="errand-open-${esc(item.id)}" type="button" data-item="${esc(item.id)}">
        <span class="lc-title-big">${esc(item.title)}</span>
      </button>
      ${line('Where:', c.where)}
      ${line('Hours:', c.hours)}
      ${line('Bring:', c.bring)}
      ${c.notes ? `<p class="lc-notes">${esc(c.notes)}</p>` : ''}
      ${!c.where && !c.hours && !c.bring && !c.notes ? '<p class="lc-missing">No details saved yet.</p>' : ''}
      ${dayOn ? setFor(item, today) : ''}
      <div class="lc-foot">
        ${doneBox(item, working === item.id)}
        ${dayOn ? moveButton(item, day, 'list', !!working) : ''}
        ${maps ? `<a class="call-btn" id="errand-map-${esc(item.id)}" href="${maps}" target="_blank" rel="noopener" aria-label="Directions to ${esc(c.where)}">${icon('map', { size: 22 })}</a>` : ''}
      </div>
    </article>`;
}

// Open first (by date), then the ones done today at the end.
function order(items) {
  return [...items].sort((a, b) => (a.state === 'done') - (b.state === 'done')
    || (a.due_on || a.next_check_on || '9').localeCompare(b.due_on || b.next_check_on || '9'));
}

export function renderCalls({ items, today, working, dayOn = false, day = null }) {
  const body = items.length
    ? order(items).map((i) => callCard(i, today, working, dayOn, day)).join('')
    : quietState(emptyOrnament(), 'No calls to make right&nbsp;now.');
  return `${header({ id: 'calls', title: 'Calls', sub: 'Everything you need is on each card.', back: 'More' })}
    <div class="list-cards">${body}</div>`;
}

export function renderErrands({ items, today, working, dayOn = false, day = null }) {
  const body = items.length
    ? order(items).map((i) => errandCard(i, today, working, dayOn, day)).join('')
    : quietState(emptyOrnament(), 'No errands right&nbsp;now.');
  return `${header({ id: 'errands', title: 'Errands', sub: 'What to bring and where, on each card.', back: 'More' })}
    <div class="list-cards">${body}</div>`;
}

export function renderHanded({ items, other, today }) {
  const body = items.length
    ? `<div class="rows">${items.map((i) => listRow(i, today, 'handed')).join('')}</div>`
    : quietState(emptyOrnament(), `Nothing handed to ${esc(other.name)} right&nbsp;now.`);
  return `${header({ id: 'handed', title: `For ${other.name}`, sub: `Things you’ve given ${other.name} to do.`, back: 'More' })}${body}`;
}

export function renderPurchases({ items, today, withOptions }) {
  const body = items.length
    ? `<div class="rows">${items.map((i) => `
        <button class="list-row" id="buy-${esc(i.id)}" type="button" data-item="${esc(i.id)}">
          <span class="row-title">${esc(i.title)}</span>
          ${withOptions.has(i.id) ? '<span class="tag tag-action">3 options</span>'
            : isOverdue(i, today) ? '<span class="tag tag-overdue">Overdue</span>'
              : `<span class="row-when">${esc(shortDay(i.due_on || i.next_check_on, today))}</span>`}
        </button>`).join('')}</div>`
    : quietState(emptyOrnament(), 'Nothing to buy right&nbsp;now.');
  return `${header({ id: 'purchases', title: 'Things to buy', back: 'More' })}${body}`;
}
