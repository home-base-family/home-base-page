// Money (reference 5A, Stage 8): December, Recent and Coming up. PROPOSAL, not approved: see docs/notes/money.md.
// Everything shown is worked out by the database (money_month, money_budgets, money_recent, money_bills); this file
// only draws it. Where it differs from 5A, on purpose:
//   the ring uses sage, sand and gold only, never clay (build pack section 5);
//   "of $2,600 planned" appears only once a limit has been approved (MN4: two months of watching first);
//   three buttons move between the screens, because 5A shows no way from one to the next;
//   a line says when the month is not complete yet, so a low total is never mistaken for the whole month.
import { icon } from './icons.js';
import { esc, header, day, daysBetween, addDays, slug, quietState } from './ui.js';
import { medallion } from './ornaments/medallion.js';

const CATEGORY_ICON = {
  'Groceries': 'food', 'Eating out': 'eating', 'Bills': 'bill', 'Subscriptions': 'repeat', 'Kids': 'kids', 'Home': 'home', 'Purchases': 'purchases',
  'Health': 'health', 'Car and travel': 'map', 'Giving': 'handed', 'Everything else': 'more',
};
const SLICES = 6;   // the ring's tones: the five largest, then the rest together

export const newMoney = () => ({ month: null, last: null, budgets: null, recent: [], bills: [], showLast: false, loaded: false, working: '', error: '', typed: {} });

// 2145 -> $2,145; with cents where asked. Never rounds what is shown with cents.
export function dollars(n, cents = false) {
  const d = cents ? 2 : 0;
  const s = Math.abs(Number(n)).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${Number(n) < 0 && Number(s.replace(/,/g, '')) !== 0 ? '-' : ''}$${s}`;
}
const monthName = (m) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long' }).format(new Date(`${m}-01T00:00:00Z`));
const shortDate = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(`${d}T00:00:00Z`));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function views(view) {
  return `<div class="segs" role="group" aria-label="Money screens">${[['month', 'Month'], ['recent', 'Recent'], ['bills', 'Coming up']].map(([id, label]) =>
    `<button class="seg" id="money-view-${id}" type="button" data-money="view" data-to="${id}" aria-pressed="${view === id}">${label}</button>`).join('')}</div>`;
}

// Where each category's slice starts and ends. Refunds that leave a category at or below zero have no slice.
export function slices(categories) {
  const up = categories.filter((c) => Number(c.total) > 0).sort((a, b) => b.total - a.total);
  const all = up.reduce((s, c) => s + Number(c.total), 0);
  const parts = up.length > SLICES ? [...up.slice(0, SLICES - 1).map((c) => [c.name, Number(c.total)]),
    [null, up.slice(SLICES - 1).reduce((s, c) => s + Number(c.total), 0)]] : up.map((c) => [c.name, Number(c.total)]);
  let at = 0;
  return parts.map(([name, n], i) => { const from = at; at += n / all; return { name, from, to: at, tone: i + 1 }; });
}
const toneOf = (parts, name) => (parts.find((p) => p.name === name) || parts.find((p) => p.name === null) || {}).tone || 0;

function ring(parts) {
  const R = 74; const C = 2 * Math.PI * R; const gap = parts.length > 1 ? 2.5 : 0;
  return `<svg class="money-ring" viewBox="0 0 200 200" aria-hidden="true">${parts.map((p) =>
    `<circle class="tone-${p.tone}" cx="100" cy="100" r="${R}" fill="none" stroke-width="30" transform="rotate(-90 100 100)"
      stroke-dasharray="${Math.max(0.5, (p.to - p.from) * C - gap).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-p.from * C).toFixed(2)}"/>`).join('')}</svg>`;
}

function monthView({ money, today }) {
  const m = money.showLast && money.last ? money.last : money.month;
  const b = money.budgets || { limits: [], proposed: [], watching: true, complete_months: [], planned: null };
  const now = today.slice(0, 7);
  const isNow = m.month === now;
  const parts = slices(m.categories);
  const limits = isNow ? b.limits : [];
  const limitOf = (name) => limits.find((l) => l.category === name);
  const names = [...m.categories.map((c) => c.name), ...limits.filter((l) => !m.categories.some((c) => c.name === l.category)).map((l) => l.category)];
  const notes = [];
  if (!m.complete) {
    notes.push(isNow ? 'The month so far. Statements make it complete.'
      : m.missing.length ? `Not complete: ${m.missing.map((x) => `${esc(x.label)} is missing ${plural(x.days, 'day')}`).join(', ')}.` : 'Not complete: no statement has been read for it.');
  }
  if (m.not_placed.count) {
    notes.push(`${plural(m.not_placed.count, 'order')} of ${dollars(m.not_placed.total, true)} named no card, so ${m.not_placed.count === 1 ? 'it is' : 'they are'} not counted.`);
  }
  if (isNow && b.watching) notes.push(`Limits begin after two complete months. So far: ${b.complete_months.length ? b.complete_months.map(monthName).join(', ') : 'none'}.`);
  return `
    <div class="money-total">
      <p class="money-spent" id="money-spent">${dollars(m.total)} spent</p>
      ${isNow && b.planned != null ? `<p class="money-planned" id="money-planned">of ${dollars(b.planned)} planned</p>` : ''}
    </div>
    ${parts.length ? ring(parts) : ''}
    ${names.length ? `<ul class="money-panel" id="money-categories">${names.map((name) => {
      const c = m.categories.find((x) => x.name === name) || { total: 0 };
      const l = limitOf(name);
      return `<li class="money-row" id="money-cat-${slug(name)}">
        <span class="menu-icon">${icon(CATEGORY_ICON[name] || 'more', { size: 24 })}</span>
        <span class="money-name">${esc(name)}${l ? `<small class="${l.over ? 'is-over' : ''}">${l.over ? `${dollars(-l.left)} over ${dollars(l.limit)}` : `${dollars(l.left)} left of ${dollars(l.limit)}`}</small>` : ''}</span>
        <span class="money-dot tone-${toneOf(parts, name)}" aria-hidden="true"></span>
        <span class="money-amount">${dollars(c.total)}</span></li>`;
    }).join('')}</ul>` : '<p class="quiet-line">Nothing has been recorded for this month yet.</p>'}
    ${notes.map((n) => `<p class="money-note">${n}</p>`).join('')}
    ${isNow ? proposals(money, b) : ''}
    ${money.last ? `<button class="btn-text btn-wide" id="money-other-month" type="button" data-money="month">See ${monthName(isNow ? money.last.month : now)}</button>` : ''}`;
}

function proposals(money, b) {
  if (!b.proposed.length) return '';
  return `<section class="money-proposed" aria-labelledby="money-proposed-title">
    <h2 id="money-proposed-title">Proposed limits</h2>
    <p class="money-note">From what ${b.proposed[0].from_months.split(' and ').map(monthName).join(' and ')} really cost. Change a figure before approving it if you like.</p>
    ${b.proposed.map((p) => {
      const id = slug(p.category);
      const busy = money.working === `limit-${p.id}`;
      return `<div class="money-card" id="money-limit-${id}">
        <label class="money-line" for="money-limit-${id}-amount"><span>${esc(p.category)}</span><small>${dollars(p.average)} a month on average</small></label>
        <span class="money-field"><span aria-hidden="true">$</span><input id="money-limit-${id}-amount" data-limit="${esc(p.id)}" inputmode="decimal" autocomplete="off" maxlength="10" value="${esc(money.typed[p.id] ?? String(Number(p.amount)))}"></span>
        <div class="card-actions card-actions-2">
          <button class="btn-secondary btn-small" id="money-limit-${id}-no" type="button" aria-label="No limit: ${esc(p.category)}" data-money="limit-no" data-id="${esc(p.id)}" ${busy ? 'disabled' : ''}>No limit</button>
          <button class="btn-primary btn-small" id="money-limit-${id}-yes" type="button" aria-label="Approve: ${esc(p.category)}" data-money="limit-yes" data-id="${esc(p.id)}" ${busy ? 'disabled' : ''}>Approve</button>
        </div></div>`;
    }).join('')}</section>`;
}

function recentView({ money, today }) {
  if (!money.recent.length) return quietState(medallion({ height: 72 }), 'Nothing recorded yet.', 'Purchases show here once order emails are read.');
  const days = [...new Set(money.recent.map((o) => o.bought_on))];
  return days.map((d) => `<section class="money-day"><h2>${day(d, today)}</h2><ul class="money-panel">${money.recent.filter((o) => o.bought_on === d).map((o) => {
    const name = o.store || o.category;
    const sub = [o.store ? o.category : '', o.amount < 0 ? 'Refund' : '', o.standing === 'left out' ? 'Left out' : o.standing === 'not placed' ? 'No card named' : ''].filter(Boolean).join(' · ');
    return `<li class="money-row" id="money-order-${esc(o.id)}"><span class="money-badge" aria-hidden="true">${esc([...name][0].toUpperCase())}</span>
      <span class="money-name">${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="money-amount">${dollars(o.amount, true)}</span></li>`;
  }).join('')}</ul></section>`).join('');
}

const daysWords = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

// Said on the card only for the two that a due day alone would hide; every other bill's card stays as it was.
const OFTEN = { 'two weeks': 'Every two weeks', 'two months': 'Every two months' };

function billsView({ money, today }) {
  const bills = money.bills.filter((b) => b.next_due_on);
  if (!bills.length) return quietState(medallion({ height: 72 }), 'No bills recorded yet.', 'Each bill shows here with its day and amount.');
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => {
    const due = bills.filter((b) => b.next_due_on === d);
    const letter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'narrow' }).format(new Date(`${d}T00:00:00Z`));
    return `<li${due.length ? ` aria-label="${esc(shortDate(d))}: ${esc(due.map((b) => `${b.name}${b.asks_now ? ', asks you now' : ''}`).join(', '))}"` : ' aria-hidden="true"'}><span>${letter}</span><span>${Number(d.slice(8))}</span>
      <span class="money-pip${due.some((b) => b.asks_now) ? ' is-risk' : due.length ? ' is-due' : ''}"></span></li>`;
  }).join('');
  return `<ol class="money-strip" id="money-strip" aria-label="The next 14 days">${strip}</ol>
    <div class="money-bills">${bills.map((b) => {
      const id = slug(b.name);
      const n = daysBetween(today, b.next_due_on);
      const busy = money.working === `bill-${b.id}`;
      // Nearly a year ahead, the day alone reads as one that has just passed: "Due Jun 25, 2027".
      const how = [`Due ${shortDate(b.next_due_on)}${n > 300 ? `, ${b.next_due_on.slice(0, 4)}` : ''}`, OFTEN[b.every] || '', b.card_last4 ? `Card ending ${b.card_last4}` : '', b.pays_itself ? '' : 'You pay it'].filter(Boolean).join(' · ');
      const cancelling = b.wanted === 'cancel';
      return `<article class="money-card${b.asks_now ? ' is-risk' : ''}" id="money-bill-${id}">
        <div class="money-line"><h2>${esc(b.name)}</h2><span class="money-amount">${b.amount == null ? 'Varies' : dollars(b.amount, true)}</span></div>
        <p class="money-how">${esc(how)}</p>
        ${cancelling ? `<p class="money-how" id="money-bill-${id}-state">To be cancelled. It is on ${b.handled_by === 'hussain' ? 'Hussain' : 'Zainab'}’s list until the company confirms.${b.answered_by ? ` ${esc(b.answered_by)} chose this.` : ''}</p>` : ''}
        ${b.asks_now && b.new_price ? `<p class="money-how" id="money-bill-${id}-new-price">The price has changed since Keep${b.price_was == null ? '' : `: it was ${dollars(b.price_was, true)}`}.</p>` : ''}
        ${b.asks_now ? `<p class="money-ask" id="money-bill-${id}-ask">Charges ${daysWords(n)}. Still want it?</p>` : ''}
        ${b.asks_now ? `<div class="card-actions card-actions-2">
          <button class="btn-secondary btn-small" id="money-bill-${id}-keep" type="button" aria-label="Keep: ${esc(b.name)}" data-money="keep" data-id="${esc(b.id)}" ${busy ? 'disabled' : ''}>Keep</button>
          <button class="btn-primary btn-small btn-clay" id="money-bill-${id}-cancel" type="button" aria-label="Cancel it: ${esc(b.name)}" data-money="cancel" data-id="${esc(b.id)}" ${busy ? 'disabled' : ''}>Cancel it</button></div>` : ''}
        ${cancelling ? `<button class="btn-secondary btn-small" id="money-bill-${id}-keep" type="button" aria-label="Keep it after all: ${esc(b.name)}" data-money="keep" data-id="${esc(b.id)}" ${busy ? 'disabled' : ''}>Keep it after all</button>` : ''}
      </article>`;
    }).join('')}</div>`;
}

export function renderMoney({ money, view = 'month', today, back = 'More' }) {
  const m = money.showLast && money.last ? money.last : money.month;
  const title = view === 'recent' ? 'Recent' : view === 'bills' ? 'Coming up' : monthName(m ? m.month : today.slice(0, 7));
  const body = !money.loaded ? `<p class="quiet-line" id="money-loading">${money.error ? '' : 'Reading the money list.'}</p>`
    : view === 'recent' ? recentView({ money, today }) : view === 'bills' ? billsView({ money, today }) : monthView({ money, today });
  return `<div class="money">${header({ id: 'money', title, back })}${views(view)}
    ${money.error ? `<p class="money-ask" id="money-error" role="alert">${esc(money.error)}</p>` : ''}${body}</div>`;
}

// The amount typed for a limit: "$620", "620.5" and "1,250.00" are fine. Returns the plain text, or '' if it is not one.
export function typedAmount(text) {
  const t = String(text).trim().replace(/^\$/, '').replace(/,(?=\d{3}(\D|$))/g, '').trim();
  return /^\d{1,7}(\.\d{1,2})?$/.test(t) && Number(t) > 0 ? t : '';
}

// What the page shows for a bill, sent along with an answer so that one parent cannot undo the other's without knowing.
// And the four things a Keep covers, as they were on the screen: a new price that came in meanwhile is not kept unseen.
const shownOf = (b) => ({ name: b.name, amount: b.amount, every: b.every, pays_itself: b.pays_itself });
const seenOf = (b) => (b.wanted === 'cancel' ? 'cancel' : b.confirmed ? 'keep' : 'not asked');
// The database refuses an answer when the other parent was first. Only these sentences of its own are shown.
function firstAnswered(err) {
  const said = String((err && err.message) || '');
  const who = said.match(/^(Hussain|Zainab|The other parent) has already answered: (Keep|Cancel it)\./);
  if (who) return `${who[1]} has already answered: ${who[2]}. Nothing was changed.`;
  if (/^This bill has changed since/.test(said)) return 'This bill has changed. Look again before you answer.';
  if (/^This bill was already cancelled/.test(said)) return 'This bill was already cancelled. Nothing was changed.';
  if (/^That proposal has already been answered/.test(said)) return 'That limit has already been answered.';
  return '';
}

// The bill's open tasks that an answer closes, as the database does it: Keep closes the question and the task to cancel,
// Cancel it closes the question and the charge that was shown. An email waiting on one of them ends with it.
export function closedBy(answer, bill, items) {
  const heads = answer === 'keep' ? ['Keep or cancel: ', 'Cancel: '] : ['Keep or cancel: ', 'Charging: '];
  return (items || []).filter((i) => !['done', 'dropped'].includes(i.state) && heads.some((h) => i.title === h + bill.name)).map((i) => i.id);
}
// Keep it after all, when an email on its task to cancel has gone (or may have): the company still thinks it is cancelled.
export function keptTooLate(answer, bill, items, drafts) {
  if (answer !== 'keep' || bill.wanted !== 'cancel') return '';
  const on = closedBy(answer, bill, items);
  const gone = (drafts || []).filter((d) => on.includes(d.item_id) && ['sent', 'maybe sent'].includes(d.state));
  if (!gone.length) return '';
  return `Kept here. ${gone.some((d) => d.state === 'sent') ? 'A message about cancelling it has gone' : 'A message about cancelling it may have gone'}, so tell the company you are keeping it.`;
}

// Every tap on a Money screen. `call` runs one database function, or its stand-in in the sample; `reload` reads it all again.
export async function moneyTap({ d, money, route, render, call, toast, plainError, reload = async () => {}, also = () => '' }) {
  if (d.money === 'view') { route.view = d.to; money.error = ''; render(); return; }
  if (d.money === 'month') { money.showLast = !money.showLast; render(); return; }
  if (money.working) return;
  const bill = d.money === 'keep' || d.money === 'cancel';
  const b = bill ? money.bills.find((x) => x.id === d.id) : null;
  if (bill && !b) return;
  const p = bill ? null : money.budgets.proposed.find((x) => x.id === d.id);
  let fn; let args; let said;
  if (bill) {
    fn = 'money_bill_answer'; args = { p_bill_id: d.id, p_answer: d.money, p_seen: seenOf(b), p_shown: shownOf(b) };
    said = also(d.money, b) || (d.money === 'keep' ? 'Kept.' : 'A task to cancel it is on the list. Home Base does not cancel it by itself.');
  } else if (!p) {
    return;
  } else if (d.money === 'limit-no') {
    fn = 'money_budget_answer'; args = { p_id: p.id, p_answer: 'decline' }; said = `No limit for ${p.category}.`;
  } else {
    const amount = typedAmount(money.typed[p.id] ?? String(Number(p.amount)));
    if (!amount) { money.error = `The limit for ${p.category} should be dollars, such as 500.`; render(); return; }
    const same = Number(amount) === Number(p.amount);
    fn = same ? 'money_budget_answer' : 'money_set_budget';
    args = same ? { p_id: p.id, p_answer: 'approve' } : { p_category: p.category, p_amount: amount, p_proposal: p.id };
    said = `${p.category}: ${dollars(amount, Number(amount) % 1 !== 0)} a month.`;
  }
  money.working = `${bill ? 'bill' : 'limit'}-${d.id}`; money.error = ''; render();
  try {
    const out = await call(fn, args);
    money.reads = (money.reads || 0) + 1;   // a read that began before this answer must not put the old picture back
    if (bill) money.bills = money.bills.map((x) => (x.id === out.id ? out : x));
    else money.budgets = out;
    toast(said);
  } catch (err) {
    const first = firstAnswered(err);
    if (first) await reload();
    money.error = first || plainError(err);
  }
  money.working = '';
  render();
}
