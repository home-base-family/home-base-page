// A task opened (reference 2A). Stage 3 shows the task and its three changes:
// Mark done, Not now, Mark not done. The draft choices and "Approve these exact
// words" of 2A come in ready made from drafts.js (Stage 4c).
import { divider } from './ornaments/divider.js';
import { icon } from './icons.js';
import { ACTION_LABEL, IN_LATER } from './today.js';
import { callInfo, telHref } from './callinfo.js';
import { esc, day } from './ui.js';
import { repeatFacts } from './repeats.js';
import { isCharge, isAsk } from './today.js';

export const STATE_LABEL = {
  'inbox': 'New, not sorted yet',
  'to do': 'To do',
  'needs you': 'Needs you',
  'claude working': 'Claude is working on it',
  'waiting on others': 'Waiting on someone else',
  'later': 'Later',
  'done': 'Done',
  'dropped': 'Dropped',
};

export function renderTask({ item, today, working = '', error = '', doneAt = '', back = 'Today', hasOptions = false, drafts = '', deciding = false, repeats = false, people = [], move = '', waits = '', drop = '', blocks = '' }) {
  const open = item.state !== 'done' && item.state !== 'dropped';
  const overdue = open && item.due_on && item.due_on < today;
  // An item in Later that is due again is back on Today, and can be put off again.
  const inLater = IN_LATER(item, today);
  const rows = [];
  if (item.action) rows.push(['What to do', `<span class="tag tag-action">${ACTION_LABEL[item.action]}</span>`]);
  if (item.owner) rows.push(['Who', esc(item.owner)]);
  if (item.for_whom) rows.push(['For', esc(item.for_whom)]);
  rows.push(['Where it stands', esc(STATE_LABEL[item.state] || item.state)]);
  if (item.plate_on) rows.push(['On the plate', day(item.plate_on, today)]);
  if (item.due_on) rows.push(['Due', `${day(item.due_on, today)}${overdue ? ' <span class="tag tag-overdue">Overdue</span>' : ''}`]);
  if (item.usual_minutes) rows.push(['Usually takes', `${item.usual_minutes} minutes`]);
  if (repeats) rows.push(...repeatFacts(item, today, working, people));
  const facts = rows.map(([k, v]) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const notes = item.detail ? `<section class="task-notes"><h2>Notes</h2><p>${esc(item.detail)}</p></section>` : '';
  const c = (item.action === 'call') ? callInfo(item) : null;
  const dial = c && c.number && open
    ? `<a class="btn-secondary btn-wide btn-call" id="task-call" href="${telHref(c.number)}">${icon('phone', { size: 20 })}Call ${esc(c.number)}</a>` : '';
  const buy = item.action === 'buy' && open
    ? (hasOptions
      ? `<button class="btn-secondary btn-wide" id="task-options" type="button">See the three options</button>`
      : `<p class="quiet-line task-quiet">Options appear here once Claude has looked.</p>`)
    : '';
  const spinner = '<span class="spinner" aria-hidden="true"></span>';
  const err = error ? `<p class="field-error task-error" id="task-error" role="alert">${esc(error)}</p>` : '';

  let actions;
  if (item.state === 'done') {
    actions = `
      <div class="done-panel" id="task-done-panel">${icon('tick', { size: 20 })}
        <span>Done${doneAt ? ` at ${esc(doneAt)}` : ''}${item.closer ? `, by ${esc(item.closer)}` : ''}.</span></div>
      ${err}
      <button class="btn-secondary btn-wide" id="task-reopen" type="button" ${working ? 'disabled' : ''}>
        ${working === 'reopen' ? 'Saving' : 'Mark not done'}</button>`;
  } else if (item.state === 'dropped') {
    actions = !drop ? `<p class="quiet-line">This was dropped. It stays in the history.</p>` : `
      <p class="quiet-line" id="task-dropped">Not needed${item.closer ? `, said ${esc(item.closer)}` : ''}. It stays in the history.</p>
      ${err}
      <button class="btn-secondary btn-wide" id="task-bring-back" type="button" ${working ? 'disabled' : ''}>
        ${working === 'reopen' ? 'Saving' : 'Bring it back'}</button>`;
  } else if (isCharge(item)) {
    actions = `<p class="quiet-line" id="task-charge">This charges by itself. There is nothing to&nbsp;do.</p>`;
  } else {
    actions = `
      ${dial}${buy}${blocks}
      ${err}
      ${isAsk(item) ? '<button class="btn-primary btn-wide" id="task-money" type="button">Answer in Money</button>' : `<button class="${deciding ? 'btn-secondary' : 'btn-primary'} btn-wide" id="task-done" type="button" ${working ? 'disabled' : ''}>
        ${working === 'done' ? `${spinner}Saving` : `${icon('tick', { size: 20 })}Mark done`}</button>${drop === 'wide' ? `
      <button class="btn-secondary btn-wide" id="task-drop" type="button" ${working ? 'disabled' : ''}>
        ${working === 'drop' ? 'Saving' : 'Not needed'}</button>` : ''}`}
      ${inLater ? '' : `
      <div class="task-more">
        <button class="btn-text" id="task-later" type="button" ${working ? 'disabled' : ''}>
          ${working === 'later' ? 'Saving' : 'Not now, move to later'}</button>
      </div>`}${move ? `<div class="task-more">${move}</div>` : ''}${drop === 'quiet' && !isAsk(item) ? `
      <div class="task-more">
        <button class="btn-text" id="task-drop" type="button" ${working ? 'disabled' : ''}>
          ${working === 'drop' ? 'Saving' : 'Not needed'}</button>
      </div>` : ''}`;
  }

  return `
    <div class="task" id="task">
      <button class="back" id="task-back" type="button" data-back="1">${icon('back', { size: 22 })}<span>${esc(back)}</span></button>
      <p class="task-area">${esc(item.area)}</p>
      <h1 class="task-title" id="task-title">${esc(item.title)}</h1>
      <div class="divider">${divider()}</div>
      ${drafts}
      <dl class="facts">${facts}</dl>
      ${notes}${waits}
      <div class="task-actions">${actions}</div>
    </div>`;
}
