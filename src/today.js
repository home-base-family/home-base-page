// The Today screen (reference 2E, with the section 5 fixes).
import { medallion } from './ornaments/medallion.js';
import { divider } from './ornaments/divider.js';
import { doneOrnament } from './ornaments/done.js';
import { emptyOrnament } from './ornaments/empty.js';
import { icon, AREA_ICON } from './icons.js';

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

// The three answers, built the same way as the connector's get_today
// (migrations 9 and 33), from the items the person owns. Dates are 'YYYY-MM-DD'.
// With a batch saved for today, the plate is that batch's items in its order, each as it is now
// (byId holds every loaded item); otherwise it comes from the items' plate and due dates.
const OPEN = (i) => i.state !== 'done' && i.state !== 'dropped';
// back_on (page/src/day.js): the day a parent chose for it. Off Today until then.
// Not now, tapped today: off Today for the rest of the day, even if due or overdue. Back tomorrow if it is due.
export const PUT_OFF_TODAY = (i, today) => i.state === 'later' && (i.put_off_on === today || (!!i.back_on && today < i.back_on));
// In Later and not back yet, so Not now has nothing to do. One that is due again can be put off again.
export const IN_LATER = (i, today) => i.state === 'later' && (PUT_OFF_TODAY(i, today)
  || !((i.due_on && i.due_on <= today) || (i.plate_on && i.plate_on <= today)));
// Not on a batch's plate any more: put off today, or in Later with no plate date and nothing due by today.
const PUT_OFF = (i, today) => PUT_OFF_TODAY(i, today) || (i.state === 'later' && !i.plate_on && !(i.due_on && i.due_on <= today));
// Planned for today by the parent who owns it, after the saved list began to be made, so the list could not know it. What the list
// did know and left out stays out, and so does what Claude found in an email or the other parent gave: both are under Left today.
const OWN_WORDS = new Set(['page', 'telegram', 'duet']);
const addedSince = (i, batch, today) => i.plate_on === today && i.created_by === i.owner_id && OWN_WORDS.has(i.source)
  && Date.parse(i.created_at) > Date.parse(batch.run?.started_at || batch.built_at);
export function computeLists(items, today, batch = null, byId = null) {
  const fromBatch = !!(batch && batch.batch_date === today && byId);
  const mine = new Set(items.map((i) => i.id));   // an item the other parent picked up since is theirs now
  const plate = fromBatch
    ? [...new Set([...(batch.items || []).map((b) => byId.get(b.item_id)), ...items.filter((i) => addedSince(i, batch, today))])]
      .filter((i) => i && mine.has(i.id) && i.state !== 'dropped' && !PUT_OFF(i, today))
    : items.filter((i) => !PUT_OFF_TODAY(i, today) && (i.plate_on === today
      || (OPEN(i) && ((i.plate_on && i.plate_on < today) || (i.due_on && i.due_on <= today)))));
  const left = items.filter((i) => OPEN(i) && !PUT_OFF_TODAY(i, today) && ((i.plate_on && i.plate_on <= today) || (i.due_on && i.due_on <= today)));
  const quick = items.filter((i) => OPEN(i) && i.state !== 'waiting on others' && i.state !== 'claude working'
    && i.usual_minutes != null && i.usual_minutes <= 10);
  const calls = items.filter((i) => OPEN(i) && i.action === 'call');
  const mark = (i) => ({ ...i, overdue: OPEN(i) && !!i.due_on && i.due_on < today });
  return {
    plate: plate.map(mark), left: left.map(mark), quick: quick.map(mark), calls: calls.map(mark),
    anyOpen: items.some(OPEN), fromBatch,
  };
}

export const CHIPS = [
  { id: 'left', label: 'Left today' },
  { id: 'quick', label: '5 to 10 minutes' },
  { id: 'calls', label: 'Calls' },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function greetingWord(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// The symbol in each card's corner (draft). On, in the corner, as chosen on Dec 22; index.html?nosymbols shows Today without it.
// Draft (stage/screen-sizes): with a mouse and the adapting layout switched on, the hint speaks of clicking, not swiping.
const MOUSE = () => globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
export const SYMBOLS = !new URLSearchParams(globalThis.location?.search ?? '').has('nosymbols');

function card(item) {
  const done = item.state === 'done';
  const overdue = !done && item.overdue;
  let tag;
  if (done) tag = `<span class="tag tag-done">${icon('tick', { size: 15 })}Done</span>`;
  else if (overdue) tag = `<span class="tag tag-overdue">Overdue</span>`;
  else tag = ACTION_LABEL[item.action] ? `<span class="tag tag-action">${ACTION_LABEL[item.action]}</span>` : '';
  const cls = ['card', done && 'is-done', overdue && 'is-overdue'].filter(Boolean).join(' ');
  // Draft (stage/buttons): the symbol on a card is a button of its own. It offers what a swipe does.
  // It sits in the card's top corner, touching the card: the one agreed exception to "controls 8 apart"
  // (scripts/check_page.mjs names it). The card keeps its width and height, so titles wrap as before.
  if (!SYMBOLS) {
    return `<button class="${cls}" id="today-card-${esc(item.id)}" data-item="${esc(item.id)}">
      <span class="card-top"><span class="card-area">${esc(item.area)}</span>${tag}</span>
      <span class="card-title">${esc(item.title)}</span>
    </button>`;
  }
  const sym = `<button class="card-sym${done ? ' is-done' : ''}" type="button" id="today-sym-${esc(item.id)}" data-sym="${esc(item.id)}" aria-haspopup="dialog" aria-label="Choices for ${esc(item.title)}">${icon(done ? 'tick' : AREA_ICON[item.area] || 'areas', { size: 20 })}</button>`;
  return `<div class="card-row">${sym}<button class="${cls}" id="today-card-${esc(item.id)}" data-item="${esc(item.id)}">
      <span class="card-top"><span class="card-area">${esc(item.area)}</span>${tag}</span>
      <span class="card-title">${esc(item.title)}</span>
    </button></div>`;
}

function body(look, lists, chip, hint) {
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
  if (!chip && !lists.plate.length) {
    return lists.anyOpen
      ? `<div class="state">${emptyOrnament()}<h2>Nothing is planned for&nbsp;today.</h2><p>Use the buttons above to pick something.</p></div>`
      : `<div class="state">${emptyOrnament()}<h2>Nothing is waiting for&nbsp;you.</h2></div>`;
  }
  if (!chip && lists.plate.every((i) => i.state === 'done')) {
    return `<div class="state">${doneOrnament()}<h2>Everything for today is&nbsp;done.</h2><p>Rest well.</p></div>`;
  }
  const list = chip ? lists[chip] : lists.plate;
  // Overdue first, then the rest in plate order, done at the end. A stored batch keeps the
  // run's own order (it already put urgent first); only done items move to the end.
  const batchOrder = !chip && lists.fromBatch;
  const shown = [...list].sort((a, b) =>
    (a.state === 'done') - (b.state === 'done') || (batchOrder ? 0 : (b.overdue === true) - (a.overdue === true)));
  if (!shown.length) return `<p class="quiet-line">Nothing here right now.</p>`;
  // Draft (stage/buttons): shown under the list until the first swipe or the first choice from a symbol, so a parent learns the cards swipe.
  const tip = hint && shown.some((i) => i.state !== 'done')
    ? `<p class="quiet-line swipe-hint" id="today-hint">${MOUSE() && SYMBOLS ? 'Click a task’s symbol for Done or Not now, or click the task to open it.' : `Swipe right when it is done, left for not now.${SYMBOLS ? ' Or tap the symbol.' : ''}`}</p>` : '';
  return `<div class="cards" id="today-cards">${shown.map(card).join('')}</div>${tip}`;
}

export function renderToday({ person, lists, look, chip, status, ready = '', now, hint = false, under = '', moves = '' }) {
  const chips = CHIPS.map((c) =>
    `<button class="chip" id="today-chip-${c.id}" aria-pressed="${chip === c.id}">${c.label}</button>`).join('');
  return {
    status,
    ready,
    html: `
      <header class="greeting" id="today-greeting">
        <div class="medallion">${medallion({ height: 64 })}</div>
        <div>
          <h1>${greetingWord(now)}, <br>${esc(person.name)}</h1>
          <p>Take your time. Everything is here.</p>
        </div>
      </header>
      <div class="divider" id="today-divider">${divider()}</div>
      <div class="chips" role="group" aria-label="Show">${chips}</div>${moves ? `
      ${moves}` : ''}
      ${body(look, lists, chip, hint)}${look === 'today' ? under : ''}`,
  };
}
