// The Today screen (reference 2E, with the section 5 fixes).
import { medallion } from './ornaments/medallion.js';
import { divider } from './ornaments/divider.js';
import { doneOrnament } from './ornaments/done.js';
import { emptyOrnament } from './ornaments/empty.js';
import { icon } from './icons.js';

// The seven action tags. No other word is ever used as an action tag.
export const ACTION_LABEL = {
  'reply': 'Reply',
  'call': 'Call',
  'buy': 'Buy',
  'decide': 'Decide',
  'sign or pay': 'Sign or pay',
  'in person': 'In person',
  'waiting on someone': 'Waiting',
};

export const CHIPS = [
  { id: 'left', label: 'Left today', test: (i) => i.state !== 'done' },
  { id: 'quick', label: '5 to 10 minutes', test: (i) => i.state !== 'done' && i.usual_minutes != null && i.usual_minutes <= 10 },
  { id: 'calls', label: 'Calls', test: (i) => i.state !== 'done' && i.action === 'call' },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function greetingWord(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function card(item) {
  const done = item.state === 'done';
  const overdue = !done && item.overdue;
  let tag;
  if (done) tag = `<span class="tag tag-done">${icon('tick', { size: 15 })}Done</span>`;
  else if (overdue) tag = `<span class="tag tag-overdue">Overdue</span>`;
  else tag = `<span class="tag tag-action">${ACTION_LABEL[item.action]}</span>`;
  const cls = ['card', done && 'is-done', overdue && 'is-overdue'].filter(Boolean).join(' ');
  return `<button class="${cls}" id="today-card-${esc(item.id)}" data-item="${esc(item.id)}">
      <span class="card-top"><span class="card-area">${esc(item.area)}</span>${tag}</span>
      <span class="card-title">${esc(item.title)}</span>
    </button>`;
}

function body(look, items, chip) {
  if (look === 'loading') {
    return `<div class="cards" aria-busy="true" aria-label="Loading">${'<div class="skeleton"><span></span><span></span><span></span></div>'.repeat(3)}</div>`;
  }
  if (look === 'offline') {
    return `<div class="state" role="alert">
        <h2>Home Base can’t reach the list right&nbsp;now.</h2>
        <button class="btn-primary" id="today-try-again">Try again</button>
      </div>`;
  }
  if (look === 'done') {
    return `<div class="state">${doneOrnament()}<h2>Everything for today is&nbsp;done.</h2><p>Rest well.</p></div>`;
  }
  if (look === 'empty') {
    return `<div class="state">${emptyOrnament()}<h2>Nothing is waiting for&nbsp;you.</h2></div>`;
  }
  const test = chip ? CHIPS.find((c) => c.id === chip).test : () => true;
  // Overdue first, then the rest in plate order, done at the end.
  const shown = items.filter(test).sort((a, b) =>
    (a.state === 'done') - (b.state === 'done') || (b.overdue === true) - (a.overdue === true));
  if (!shown.length) return `<p class="quiet-line">Nothing here right now.</p>`;
  return `<div class="cards" id="today-cards">${shown.map(card).join('')}</div>`;
}

export function renderToday({ person, items, look, chip, status, now }) {
  const chips = CHIPS.map((c) =>
    `<button class="chip" id="today-chip-${c.id}" aria-pressed="${chip === c.id}">${c.label}</button>`).join('');
  return {
    status: look === 'status' ? status : '',
    html: `
      <header class="greeting" id="today-greeting">
        <div class="medallion">${medallion({ height: 64 })}</div>
        <div>
          <h1>${greetingWord(now)},<br>${esc(person.name)}</h1>
          <p>Take your time. Everything is here.</p>
        </div>
      </header>
      <div class="divider" id="today-divider">${divider()}</div>
      <div class="chips" role="group" aria-label="Show">${chips}</div>
      ${body(look, items, chip)}`,
  };
}
