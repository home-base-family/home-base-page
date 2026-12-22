// The time record (reference 4C), Stage 6 part C. Kept apart on purpose: Zainab decides whether it stays.
//   on a task   Start (only a tap ever starts it), and after Done one question at most, the same day.
//   the month   hours by area and what took the most time, with estimates marked.
// Data: docs/drafts/review-rewards/time-record.sql. If those functions are not live, nothing shows on a task.
import { esc, header, quietState, slug } from './ui.js';
import { icon, AREA_ICON } from './icons.js';
import { emptyOrnament } from './ornaments/empty.js';

// Off: Zainab set the time record aside for later (Dec 21). Off means no row under More, no Start and no question on a
// task, and nothing asked of the database. Only the sample looks show it.
export const TIME_ON = false;

export const SIZES = ['a few minutes', 'about 15', 'half an hour', 'an hour', 'most of a morning'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- On a task ----------

let t = null;       // { id, started, done: what time_done said, working, error }
let source = null;
export function resetTime(newSource = null) { t = null; source = newSource; }

const doneToday = (it, ctx) => it.state === 'done' && it.closed_at && ctx.isToday(it.closed_at);

// Opening a task, or marking it done: read its Start, or ask the database what to ask.
export async function openTime(it, ctx) {
  const mine = t = { id: it?.id, off: true };
  if (!it || !ctx.timeOn() || !ctx.isMine(it) || it.state === 'dropped' || (it.state === 'done' && !doneToday(it, ctx))) return;
  try {
    source = source || await ctx.source();
    const got = it.state === 'done' ? { done: await source.timeDone(it.id) } : { started: await source.timeStarted(it.id) };
    if (t !== mine) return;
    t = { id: it.id, ...got };
    ctx.render();
  } catch { /* not live, or no connection: the task works without it */ }
}

export async function clickTime({ time: what, id, size }, ctx) {
  if (!t || t.id !== id || t.working) return;
  const mine = t;
  mine.working = what; mine.error = '';
  ctx.render();
  try {
    if (what === 'start') mine.started = await source.timeStart(id);
    if (what === 'cancel') { await source.timeCancel(id); mine.started = null; }
    if (what === 'answer') mine.done = await source.timeAnswer(id, size || null);
  } catch (err) {
    mine.error = err && err.code === '23514' && err.message ? err.message : ctx.plainError(err, 'change');
  }
  mine.working = '';
  if (t === mine) ctx.render();
}

export function timeBlock(it, timeOf) {
  if (!t || t.off || t.id !== it.id) return '';
  const busy = t.working ? 'disabled' : '';
  const err = t.error ? `<p class="field-error" id="time-error" role="alert">${esc(t.error)}</p>` : '';
  if (it.state !== 'done') {
    return `<section class="tm" id="time-start-box">${err}${t.started
      ? `<p class="tm-line" id="time-running">Started at ${esc(timeOf(t.started))}. Mark it done when you&nbsp;finish.</p>
         <button class="btn-text" id="time-cancel" type="button" data-time="cancel" data-id="${it.id}" ${busy}>Don’t time this</button>`
      : `<button class="btn-secondary btn-wide" id="time-start" type="button" data-time="start" data-id="${it.id}" ${busy}>Start</button>`}</section>`;
  }
  const d = t.done;
  if (!d) return '';
  if (!d.ask) return d.minutes ? `<section class="tm" id="time-noted"><p class="tm-line">Time noted: ${d.basis === 'estimated' ? 'about ' : ''}${minutes(d.minutes)}.</p></section>` : '';
  return `<section class="run-panel tm" id="time-ask">
      <p class="tm-ask" id="time-question">${d.minutes ? `About ${minutes(d.minutes)}?` : 'How long did it take?'}</p>
      ${d.minutes ? `<button class="btn-primary" id="time-yes" type="button" data-time="answer" data-id="${it.id}" ${busy}>Yes</button>` : ''}
      <div class="chip-wrap tm-sizes" role="group" aria-label="How long it took">${SIZES.map((s) =>
    `<button class="chip" id="time-size-${slug(s)}" type="button" data-time="answer" data-id="${it.id}" data-size="${s}" ${busy}>${cap(s)}</button>`).join('')}</div>
      ${err}</section>`;
}

const minutes = (m) => (m < 60 ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : hours(m, true));

// ---------- The month ----------

// 95 -> "1.5h"; under an hour stays in minutes. long: "1.5 hours".
export function hours(m, long = false) {
  if (m < 60) return `${m}${long ? ' minutes' : 'm'}`;
  const h = Math.round(m / 30) / 2;
  return long ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${h}h`;
}

export function renderTime({ data, back }) {
  const name = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long' }).format(new Date(`${d}T12:00:00Z`));
  const top = header({ id: 'time', title: data.this_month ? 'Your time this month' : `Your time in ${name(data.month)}`, back });
  const other = `<button class="btn-text tm-other" id="time-other" type="button" data-s6="month" data-id="${data.this_month ? 'last' : ''}">${data.this_month ? 'See last month' : 'See this month'}</button>`;
  if (!data.areas.length) {
    return `<div id="time">${top}${quietState(emptyOrnament(), 'Nothing timed&nbsp;yet.', 'Tap Start on a task, or say how long it took when you finish&nbsp;one.')}${other}</div>`;
  }
  const most = Math.max(...data.areas.map((a) => a.measured + a.estimated));
  const pct = (m) => `${((m / most) * 100).toFixed(1)}%`;
  const star = (e) => (e ? '*' : '');
  const areas = data.areas.map((a) => {
    const all = a.measured + a.estimated;
    return `<li class="tm-row"><span class="tm-icon">${icon(AREA_ICON[a.area] || 'areas', { size: 22 })}</span><span class="tm-area">${esc(a.area || 'No area')}</span>
      <span class="tm-bar" aria-hidden="true"><i class="is-measured" style="width:${pct(a.measured)}"></i><i class="is-estimated" style="width:${pct(a.estimated)}"></i></span>
      <span class="tm-hours">${hours(all)}${star(a.estimated)}</span></li>`;
  }).join('');
  return `<div id="time">${top}
    <ul class="tm-areas" id="time-areas">${areas}</ul>
    ${data.estimated ? `<p class="quiet-line" id="time-note">* Some or all of this is an estimate.${data.mostly_estimates ? ' This month is mostly&nbsp;estimates.' : ''}</p>` : ''}
    <section class="run-panel" id="time-tasks"><h2 class="run-title">What took the most time</h2>
      <ul class="s6-list">${data.tasks.map((x) => `<li><span>${esc(x.title)}${x.times > 1 ? ` (${x.times} times)` : ''}</span><span class="row-when">${hours(x.minutes)}${star(x.estimated)}</span></li>`).join('')}</ul></section>
    ${data.mostly_estimates && data.to_time.length ? `<section class="run-panel" id="time-worth"><h2 class="run-title">Worth timing once</h2>
      <p class="rv-line">Tap Start on these next time, and the month gets more&nbsp;exact.</p>
      <ul class="s6-list">${data.to_time.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ul></section>` : ''}
    ${other}</div>`;
}
