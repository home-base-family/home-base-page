// Your time (reference 4C), Stage 6: one screen under More, a month at a time. Zainab, Dec 31, 2026: no Start and Stop and no question
// on a task; the minutes are the ones Claude estimated. So a task's own screen shows nothing of this, and nothing is stored for it.
// Data: public.time_month (20261221015000_time_month.sql).
import { esc, header, quietState } from './ui.js';
import { icon, AREA_ICON } from './icons.js';
import { emptyOrnament } from './ornaments/empty.js';

export const TIME_ON = true;

// 95 -> "1.5h"; under an hour stays in minutes.
export function hours(m) { return m < 60 ? `${m}m` : `${Math.round(m / 30) / 2}h`; }

export function renderTime({ data, back }) {
  const name = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long' }).format(new Date(`${d}T12:00:00Z`));
  const top = header({ id: 'time', title: data.this_month ? 'Your time this month' : `Your time in ${name(data.month)}`, back });
  const other = `<button class="btn-text tm-other" id="time-other" type="button" data-s6="month" data-id="${data.this_month ? 'last' : ''}">${data.this_month ? 'See last month' : 'See this month'}</button>`;
  const n = data.unknown; const unknown = n ? `<p class="quiet-line" id="time-unknown">${n} finished ${n === 1 ? 'task has' : 'tasks have'} no estimate, so ${n === 1 ? 'it isn’t' : 'they aren’t'} counted&nbsp;here.</p>` : '';
  if (!data.areas.length) {
    return `<div id="time">${top}${quietState(emptyOrnament(), 'Nothing to add up&nbsp;yet.', 'Finished tasks show here, by how long they usually&nbsp;take.')}${unknown}${other}</div>`;
  }
  const most = Math.max(...data.areas.map((a) => a.minutes));
  return `<div id="time">${top}
    <p class="quiet-line" id="time-note">About ${hours(data.minutes)} in all. These are Claude’s estimates, not&nbsp;measured.</p>
    <ul class="tm-areas" id="time-areas">${data.areas.map((a) => `<li class="tm-row"><span class="tm-icon">${icon(AREA_ICON[a.area] || 'areas', { size: 22 })}</span><span class="tm-area">${esc(a.area || 'No area')}</span>
      <span class="tm-bar" aria-hidden="true"><i style="width:${((a.minutes / most) * 100).toFixed(1)}%"></i></span>
      <span class="tm-hours">${hours(a.minutes)}</span></li>`).join('')}</ul>
    <section class="run-panel" id="time-tasks"><h2 class="run-title">What took the most time</h2>
      <ul class="s6-list">${data.tasks.map((x) => `<li><span>${esc(x.title)}${x.times > 1 ? ` (${x.times} times)` : ''}</span><span class="row-when">${hours(x.minutes)}</span></li>`).join('')}</ul></section>
    ${unknown}${other}</div>`;
}
