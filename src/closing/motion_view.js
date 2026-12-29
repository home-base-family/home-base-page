// The "In motion" screen (switched off with Closing well). Two short lists; a card opens its task. Nothing here
// changes anything: nudging and closing stay on the task's own screen.
import { esc } from '../ui.js';
import { sinceWords } from './motion.js';

function card(e) {
  const id = esc(e.item.id);
  const line = sinceWords(e);   // who it waits on is in the task's own words; for_whom means who it is for, not that
  return `<li class="card cw-card${e.quiet ? ' cw-quiet' : ''}">
    <button class="cw-open" id="motion-open-${id}" type="button" data-item="${id}"><span class="card-top"><span class="card-area">${esc(e.item.area ?? '')}</span></span><span class="card-title">${esc(e.item.title)}</span></button>
    ${line ? `<p class="quiet-line cw-since">${line}</p>` : ''}
    ${e.quiet ? '<p class="quiet-line cw-nudge">Quiet for a week. Worth a nudge?</p>' : e.checkDue ? '<p class="quiet-line cw-nudge">Its check day has come.</p>' : ''}</li>`;
}
const section = (id, title, empty, list) => `<section class="cw-section"><h2>${title}</h2>
  ${list.length ? `<ul class="cw-list" id="${id}">${list.map(card).join('')}</ul>` : `<p class="quiet-line">${empty}</p>`}</section>`;

export function renderMotion({ motion, back = 'More' }) {
  const n = motion.others.length + motion.claude.length;
  return `<div class="cw">
    <button class="back" id="motion-back" type="button" data-back="1"><span>${esc(back)}</span></button>
    <header class="screen-head"><h1>In motion</h1><p class="screen-sub">${n ? 'Open, and not yours to do right now.' : 'Nothing is in motion.'}</p></header>
    ${section('motion-others', 'Waiting on someone else', 'Nothing is waiting on anyone.', motion.others)}
    ${section('motion-claude', 'With Claude', 'Claude is not working on anything.', motion.claude)}</div>`;
}
