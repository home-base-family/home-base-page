// Closing well: what is drawn. Uses the app's shared styles (card, chip, tag, btn-text, quiet-line, screen-head,
// back); closing.css only places things. The look of the three answers is for the buttons design to settle.
import { CLOSES_WORDS, closesLine } from './logic.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const niceDay = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(`${d}T12:00:00Z`));
const CHANNEL = { email: 'email', slack: 'Slack message', whatsapp: 'WhatsApp message', text: 'text' };

function askCard(a, busy) {
  const id = esc(a.item.id); const off = busy ? ' disabled' : '';
  const line = a.kind === 'sent' ? `Your ${CHANNEL[a.channel] ?? 'message'}${a.to ? ` to ${esc(a.to)}` : ''} was sent on ${niceDay(a.since)}.` : `Was due ${niceDay(a.since)}.`;
  return `<li class="card cw-card" data-cw-kind="${a.kind}">
    <button class="cw-open" id="cw-open-${id}" type="button" data-item="${id}"><span class="card-top"><span class="card-area">${esc(a.item.area)}</span></span><span class="card-title">${esc(a.item.title)}</span></button>
    <p class="quiet-line cw-since">${line}</p>
    <div class="cw-answers" role="group" aria-label="Did this happen?">
      <button class="chip" id="cw-done-${id}" type="button" data-cw="done" data-cw-item="${id}"${off}>${busy === `${a.item.id}:done` ? 'Saving' : 'Done'}</button>
      <button class="chip" id="cw-not-yet-${id}" type="button" data-cw="not-yet" data-cw-item="${id}"${off}>${busy === `${a.item.id}:not-yet` ? 'Saving' : 'Not yet'}</button>
      <button class="btn-text" id="cw-drop-${id}" type="button" data-cw="drop" data-cw-item="${id}"${off}>${busy === `${a.item.id}:drop` ? 'Saving' : 'Drop'}</button>
    </div></li>`;
}
function closedRow(c, busy) {
  const id = esc(c.item.id);
  return `<li class="card cw-card cw-closed"><span class="card-top"><span class="card-area">${esc(c.item.area)}</span><span class="tag ${c.item.state === 'done' && c.how !== 'Passed, not done' ? 'tag-done' : ''}">${esc(c.how)}</span></span>
    <span class="card-title">${esc(c.item.title)}</span>
    ${c.by || c.why ? `<p class="quiet-line cw-since">${[c.by ? `By ${esc(c.by)}` : '', esc(c.why)].filter(Boolean).join('. ')}</p>` : ''}
    <div class="cw-answers"><button class="btn-text" id="cw-reopen-${id}" type="button" data-cw="reopen" data-cw-item="${id}"${busy ? ' disabled' : ''}>${busy === `${c.item.id}:reopen` ? 'Saving' : 'Reopen'}</button></div></li>`;
}
// The whole screen: the questions first, then today's closed list.
export function renderClosing({ asks, closed, busy = '', error = '', back = 'More' }) {
  return `<div class="cw">
    <button class="back" id="closing-back" type="button" data-back="1"><span>${esc(back)}</span></button>
    <header class="screen-head"><h1>Did this happen?</h1><p class="screen-sub">${asks.length ? 'Tap what happened to each one.' : 'Nothing is waiting for your answer.'}</p></header>
    ${error ? `<p class="quiet-line cw-problem" role="alert">${esc(error)}</p>` : ''}
    ${asks.length ? `<ul class="cw-list" id="cw-asks">${asks.map((a) => askCard(a, busy)).join('')}</ul>` : ''}
    <section class="cw-section"><h2>Closed today</h2>
      ${closed.length ? `<p class="quiet-line">One tap puts a task back on your list.</p><ul class="cw-list" id="cw-closed">${closed.map((c) => closedRow(c, busy)).join('')}</ul>` : '<p class="quiet-line">Nothing was closed today.</p>'}
    </section></div>`;
}
// On a task's own screen: the label, and one tap to change it.
export function closesBlock(item, busy = false) {
  if (item.state === 'done' || item.state === 'dropped') return '';
  return `<div class="cw-closes" id="cw-closes">
    <p class="cw-closes-line">${item.closes ? `<span class="tag">${CLOSES_WORDS[item.closes]}</span> ` : ''}<span class="quiet-line">${closesLine(item)}</span></p>
    <button class="btn-text" id="task-closes-flip" type="button" data-cw="flip" data-cw-item="${esc(item.id)}"${busy ? ' disabled' : ''}>${busy ? 'Saving' : item.closes === 'itself' ? 'Change to: needs me' : 'Let it close itself'}</button></div>`;
}
