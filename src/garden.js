// Stars and the garden (layout from 2D, plant from 3K). Only what was done is shown, never what is still open.
// data: what garden_page() gives (docs/drafts/review-rewards/stars-garden.sql).
import { esc, header } from './ui.js';
import { icon } from './icons.js';
import { garden } from './ornaments/garden.js';
import { plural } from './review.js';

// Off: Zainab asked for a longer, richer garden (Dec 21), so this one does not go live. The weekly review needs nothing here.
export const GARDEN_ON = false;

// 95 -> "about 1 hour 35 minutes". Rounded to 5, because the minutes are usual times.
export function aboutMinutes(m) {
  const r = m < 5 ? m : Math.round(m / 5) * 5;
  const h = Math.floor(r / 60), rest = r % 60;
  return `about ${[h && plural(h, 'hour'), (rest || !h) && plural(rest, 'minute')].filter(Boolean).join(' ')}`;
}

const STAGE = ['', 'A new garden, just planted.', 'The first leaves are out.', 'Buds are showing.', 'The first flowers are out.', 'Nearly in full bloom.', 'In full bloom.'];

export function renderGarden({ data, back }) {
  const t = data.today, w = data.week, l = data.last_week;
  const work = t.minutes ? ` That was ${aboutMinutes(t.minutes)} of&nbsp;work${t.minutes_not_known ? `, not counting ${plural(t.minutes_not_known, 'task')} with no usual&nbsp;time` : ''}.` : '';
  const todayLine = !t.finished ? 'Your first finished task today earns a&nbsp;star.'
    : `${t.won ? 'You cleared today’s plate. ' : ''}You finished ${plural(t.finished, 'task')}.${work}`;
  return `<div id="garden">${header({ id: 'garden', title: 'Your garden', sub: STAGE[w.stage], back })}
    <div class="gd-plant" id="garden-plant" data-stage="${w.stage}">${garden(w.stage)}</div>
    <p class="gd-stars" id="garden-stars"><span class="gd-star">${icon('star', { size: 28, fill: 'currentColor' })}</span>${plural(data.stars, 'star')}</p>
    <section class="run-panel" id="garden-today"><h2 class="run-title">Today</h2><p class="rv-line">${todayLine}</p>
      ${t.titles.length ? `<ul class="s6-list">${t.titles.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ul>` : ''}</section>
    <section class="run-panel" id="garden-week"><h2 class="run-title">This week</h2>
      <p class="rv-line">${plural(w.finished, 'task')} finished${w.days_won ? `, ${plural(w.days_won, 'day')} won` : ''}.</p>
      ${l && l.finished ? `<p class="rv-line rv-soft">Last week: ${plural(l.finished, 'task')} finished${l.days_won ? `, ${plural(l.days_won, 'day')} won` : ''}.</p>` : ''}</section></div>`;
}
