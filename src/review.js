// The weekly review (reference 4B). Claude prunes, the parent approves by area. Nothing changes before a tap.
// data: what review_page() gives (docs/drafts/review-rewards/weekly-review.sql).
import { esc, header, quietState, shortDay, day, slug } from './ui.js';
import { emptyOrnament } from './ornaments/empty.js';
import { doneOrnament } from './ornaments/done.js';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const TAG = { close: 'Close', later: 'Move to Later', merge: 'Join two' };
// After an answer. A closed item is never called done.
const AGREED = { close: 'Closed.', later: 'Moved to Later.', merge: 'Joined.' };

function suggestion(s, today, working, error) {
  const busy = working ? 'disabled' : '';
  const answered = s.answer
    ? `<div class="rv-answer"><span id="review-said-${s.id}">${s.answer === 'keep' ? 'Kept.' : AGREED[s.kind]}</span>
        <button class="btn-text" id="review-undo-${s.id}" type="button" data-s6="undo" data-id="${s.id}" ${busy}>Undo</button></div>`
    : `<div class="card-actions card-actions-2">
        <button class="btn-primary btn-small" id="review-agree-${s.id}" type="button" data-s6="agree" data-id="${s.id}" ${busy}>Agree</button>
        <button class="btn-secondary btn-small" id="review-keep-${s.id}" type="button" data-s6="keep" data-id="${s.id}" ${busy}>Keep it</button></div>`;
  return `<article class="list-card rv-card${s.answer ? ' is-done' : ''}" id="review-${s.id}">
      <div class="card-top"><span class="card-area">${esc(s.area || '')}</span><span class="tag ${s.kind === 'later' ? 'tag-sand' : 'tag-action'}">${TAG[s.kind]}</span></div>
      <h2 class="rv-title">${esc(s.title)}</h2>
      ${s.into_title ? `<p class="rv-into">With: ${esc(s.into_title)}</p>` : ''}
      <p class="rv-why">On the list since ${esc(day(s.since, today))}. ${esc(s.reason)}</p>
      ${error && error.id === s.id ? `<p class="field-error" id="review-error" role="alert">${esc(error.text)}</p>` : ''}
      ${answered}
    </article>`;
}

// Tasks with no due date that nobody has looked at for four weeks (review_looks.sql). Open it opens the task.
function looksCard(looks, working, error) {
  if (!looks.length) return '';
  const busy = working ? 'disabled' : '';
  return `<section class="cw-section" id="review-looks"><h2>Not looked at for a while</h2>
      <p class="quiet-line">These have no due date, and nobody has touched them for four weeks.</p>
      <div class="list-cards">${looks.map((k) => `<article class="list-card rv-card${k.again ? ' is-done' : ''}" id="look-${k.id}">
        <div class="card-top"><span class="card-area">${esc(k.area || '')}</span></div>
        <h3 class="rv-title">${esc(k.title)}</h3>
        ${error && error.id === k.id ? `<p class="field-error" id="review-error" role="alert">${esc(error.text)}</p>` : ''}
        ${k.again ? `<div class="rv-answer"><span id="review-said-${k.id}">I will ask again in two weeks.</span>
          <button class="btn-text" id="review-unlook-${k.id}" type="button" data-s6="unlook" data-id="${k.id}" ${busy}>Undo</button></div>`
    : `<div class="card-actions card-actions-2"><button class="btn-secondary btn-small" id="review-open-${k.id}" type="button" data-item="${esc(k.item_id)}">Open it</button><button class="btn-secondary btn-small" id="review-look-${k.id}" type="button" data-s6="look" data-id="${k.id}" ${busy}>Ask again in two weeks</button></div>`}
      </article>`).join('')}</div></section>`;
}
// How many still wait for an answer: the number under More.
export const reviewWaits = (d) => (d.suggestions || []).filter((x) => !x.answer).length + (d.looks || []).filter((x) => !x.again).length;

function weekCard(weeks, today) {
  if (!weeks.length) return '';
  const now = weeks[weeks.length - 1];
  const out = (w) => w.done + w.passed + w.dropped;
  // SC5: more work came in than there was time for. A reason to get help, never her falling behind.
  const heavy = weeks.filter((w) => w.minutes_had > 0 && w.minutes_came_in > w.minutes_had).length;
  const rows = [...weeks].reverse().map((w, i) => `<tr><th scope="row">${i === 0 ? 'This week' : esc(shortDay(w.week_on, today))}</th>
      <td>${w.came_in}</td><td>${out(w)}</td><td>${w.open}</td></tr>`).join('');
  return `<section class="run-panel" id="review-week">
      <h2 class="run-title">This week</h2>
      <p class="rv-line">${plural(now.done, 'task')} done${now.passed || now.dropped ? `, ${now.passed + now.dropped} closed without doing` : ''}.</p>
      ${heavy >= 2 ? `<p class="rv-line" id="review-help">In ${heavy} of these weeks more came in than your time could hold. That is a reason to get help.</p>` : ''}
      <table class="s6-table" id="review-trend"><thead><tr><th scope="col">Week of</th><th scope="col">Came in</th><th scope="col">Went out</th><th scope="col">Open</th></tr></thead>
        <tbody>${rows}</tbody></table>
    </section>`;
}

function motionCard(list, today) {
  if (!list.length) return '';
  return `<section class="run-panel" id="review-motion"><h2 class="run-title">In motion over a week</h2>
      <ul class="s6-list">${list.map((m) => `<li><span>${esc(m.title)}</span>
        <span class="row-when">${m.state === 'claude working' ? 'Claude' : 'Waiting'}, since ${esc(shortDay(m.since, today))}</span></li>`).join('')}</ul></section>`;
}

// NT11: so the levels can be tuned. What was sent with sound; Home Base cannot know a phone was on mute.
const times = (n) => (n === 0 ? 'no sound' : n === 1 ? 'a sound once' : n === 2 ? 'a sound twice' : `a sound ${n} times`);
function buzzCard(b) {
  if (!b) return '';
  const phone = b.phone || {};
  const extra = [['Zainab', phone.zainab], ['Hussain', phone.hussain]].filter(([, n]) => n > 0);
  return `<section class="run-panel" id="review-buzz"><h2 class="run-title">How often it buzzed</h2>
      <p class="rv-line">In the last seven days the Telegram group made ${times(Number(b.telegram) || 0)}.</p>
      ${extra.length ? `<p class="rv-line">Phone notifications besides: ${extra.map(([who, n]) => `${who} ${Number(n)}`).join(', ')}.</p>` : ''}
      <p class="run-count">A phone on mute is counted too.</p></section>`;
}

export function renderReview({ data, area = '', working = '', error = null, today, back }) {
  const all = data.suggestions || [];
  const looks = data.looks || [];
  const open = all.filter((s) => !s.answer).length;
  const sub = !data.week_on ? '' : !all.length ? (looks.length ? '' : 'Nothing to prune this week.') : open
    ? `${WORDS[open] || open} ${open === 1 ? 'suggestion' : 'suggestions'}. You decide.` : 'All answered. Thank you.';
  const areas = [...new Set(all.map((s) => s.area).filter(Boolean))];
  const chosen = areas.includes(area) ? area : '';
  const shown = chosen ? all.filter((s) => s.area === chosen) : all;
  const chips = areas.length > 1 ? `<div class="chips chip-wrap" role="group" aria-label="Area">
      ${['', ...areas].map((a) => `<button class="chip" id="review-area-${a ? slug(a) : 'all'}" type="button" data-s6="area" data-id="${esc(a)}" aria-pressed="${a === chosen}">${esc(a || 'All')}</button>`).join('')}</div>` : '';
  const body = !data.week_on
    ? quietState(emptyOrnament(), 'No review&nbsp;yet.', 'Claude prepares one each&nbsp;week.')
    : !all.length ? quietState(doneOrnament(), 'The list is in good&nbsp;shape.')
      : `${chips}<div class="list-cards">${shown.map((s) => suggestion(s, today, working, error)).join('')}</div>`;
  return `<div id="review">${header({ id: 'review', title: 'Weekly review', sub, back })}${body}
    ${looksCard(looks, working, error)}${weekCard(data.weeks || [], today)}${motionCard(data.in_motion || [], today)}${buzzCard(data.buzz)}</div>`;
}
