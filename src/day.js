// Choosing the day (rows UF4, WF7, WR3, WR11). Off until DAY_ON is true and docs/drafts/choosing-the-day/day_choices.sql is live.
//   Today      the status line says the day is too full, and opens the screen below. A question about the week, when there is one.
//   the day    each thing still on today, with one tap to choose what happens to it, and Undo.
//   a call or an errand, in its list or opened: move it to another day. It never moves by itself.
// This file is public. What the question is, whom it is for and which days there are come from my_day after sign-in
// (docs/drafts/choosing-the-day/day_words.sql): never write them here, in the styles or in the sample.
import { esc, header, quietState, addDays, isOpen } from './ui.js';
import { emptyOrnament } from './ornaments/empty.js';
import { openChoices } from './choices.js';

const dayName = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${d}T12:00:00Z`));
const mins = (n) => `${n} minute${n === 1 ? '' : 's'}`;

export const resting = (i, today) => i.state === 'later' && !!i.back_on && today < i.back_on;

// The days my_day gives, but never past a date still to come.
export function moveDays(i, day) {
  if (!isOpen(i) || !['call', 'in person'].includes(i.action)) return [];
  return (day?.move?.days || []).filter((d) => !(i.due_on && i.due_on >= day.today && i.due_on < d) && d !== i.back_on);
}

export const dayLine = (day) => (day?.too_full ? 'Today is more than your time. Tap to choose.' : '');

export function weekBlock(day, working) {
  const w = day?.week;
  if (!w?.question) return '';
  return `<section class="day-week" id="day-week"><h2 id="day-week-title">${esc(w.question)}</h2>
      <div class="day-week-days" role="group" aria-labelledby="day-week-title">${w.days.map((d, n) =>
    `<button class="chip" id="day-week-${n + 1}" type="button" data-day="week" data-on="${esc(d)}" aria-pressed="${w.day === d}" ${working ? 'disabled' : ''}>${dayName(d)}</button>`).join('')}</div></section>`;
}

// The way to the screen: while the day is too full; after a choice, so Undo stays in reach; and, on one day only, when no minutes are set.
export const noMinutes = (day) => !!day && day.minutes == null && day.planned > 0;
export function dayDoor(day, sayUnset = false) {
  const door = (id, words) => `<div class="day-door"><button class="btn-text" id="${id}" type="button" data-go="day">${words}</button></div>`;
  if (day?.too_full) return door('day-open', 'Choose what can wait');
  if (day?.choices?.length) return door('day-see', 'See what you chose today');
  return sayUnset && noMinutes(day) ? `<p class="quiet-line" id="day-unset">Your minutes for each day are not set, so Home Base can’t say when a day is too full.</p>${door('day-see', 'Choose what can wait')}` : '';
}
// Given to me today by the other parent and due: on Today at once, not first with my next list (my_day says which).
export const givenToday = (items, day) => items.filter((i) => (day?.given || []).includes(i.id));

// In a list's card or on a task. where: 'list' or 'task'.
export function moveButton(i, day, where, working) {
  if (!moveDays(i, day).length) return '';
  return `<button class="btn-text day-move" id="${where}-move-${esc(i.id)}" type="button" data-day="move" data-id="${esc(i.id)}"
      aria-haspopup="dialog" ${working ? 'disabled' : ''}>${esc(where === 'task' ? day.move.long : day.move.short)}</button>`;
}
export const setFor = (i, today) => (resting(i, today) ? `<p class="kv"><span class="kv-label">Set for:</span> ${dayName(i.back_on)}</p>` : '');

function said(c, other) {
  if (c.choice === 'today') return 'Staying on today';
  if (c.choice === 'give') return `Now on ${other.name}’s list`;
  if (c.choice === 'ask') return 'Claude is writing a message. Back tomorrow';
  if (c.choice === 'late') return `It can be late. Back on ${dayName(c.back_on)}`;
  return `Moved to ${dayName(c.back_on)}`;
}

export function renderDay({ day, plate, byId, other, back, working }) {
  const head = (sub) => header({ id: 'day', title: 'What can wait?', sub, back });
  if (!day) return `${head('')}${quietState(emptyOrnament(), 'This can’t be shown right&nbsp;now.')}`;
  const chosen = new Map(day.choices.map((c) => [c.item_id, c]));
  const list = [...plate.filter((i) => isOpen(i) && !chosen.has(i.id)), ...[...chosen.keys()].map((id) => byId.get(id)).filter((i) => i && isOpen(i))];
  const sub = day.minutes == null ? `${mins(day.planned)} planned today.`
    : day.from_calendar ? (day.too_full ? `${mins(day.planned)} planned. Your calendar leaves about ${day.minutes}.` : `It fits now: ${day.planned} of about ${mins(day.minutes)}.`)
    : day.too_full ? `${mins(day.planned)} planned. You set aside ${day.minutes}.` : `It fits now: ${day.planned} of your ${mins(day.minutes)}.`;
  const rows = list.map((i) => {
    const c = chosen.get(i.id);
    const does = c
      ? (c.can_undo ? `<button class="btn-text day-does" id="day-undo-${esc(i.id)}" type="button" data-day="undo" data-id="${esc(i.id)}" aria-label="Undo: ${esc(i.title)}" ${working ? 'disabled' : ''}>Undo</button>` : '')
      : `<button class="chip day-does" id="day-pick-${esc(i.id)}" type="button" data-day="pick" data-id="${esc(i.id)}" aria-haspopup="dialog" aria-label="Choose for: ${esc(i.title)}" ${working ? 'disabled' : ''}>Choose</button>`;
    return `<div class="day-row${c ? ' is-chosen' : ''}" id="day-row-${esc(i.id)}"><div class="day-what"><p class="row-title">${esc(i.title)}</p>
        <p class="day-sub">${c ? esc(said(c, other)) : i.usual_minutes ? mins(i.usual_minutes) : 'No time set'}</p></div>${does}</div>`;
  }).join('');
  return `${head(sub)}${rows ? `<div class="day-rows">${rows}</div>` : quietState(emptyOrnament(), 'Nothing is left for&nbsp;today.')}
    ${day.without_minutes ? `<p class="quiet-line">${day.without_minutes === 1 ? 'One thing has' : `${day.without_minutes} things have`} no time set, so the total leaves it&nbsp;out.</p>` : ''}`;
}

// What a sheet offers for one thing. Not now is the app's own, for something with no date come yet.
export function choicesFor(i, { today, other, day, moveOnly, drop = false }) {
  const rows = [];
  const due = i.due_on && i.due_on <= today;
  const c = day?.choices.find((x) => x.item_id === i.id && x.can_undo && x.choice !== 'today');
  if (moveOnly && c) rows.push({ id: 'undo', label: 'Undo', sub: said(c, other) });
  else if (moveOnly && resting(i, today)) rows.push({ id: 'today', label: 'Bring it back to today' });
  if (!moveOnly) rows.push({ id: 'today', label: 'Do it today', sub: 'It stays where it is' }, { id: 'give', label: `Give it to ${other.name}`, sub: `It moves to ${other.name}’s list` });
  for (const d of moveDays(i, day)) rows.push({ id: `move ${d}`, label: dayName(d), sub: day.week?.day === d ? day.week.note : d === addDays(today, 7) ? 'A week from today' : 'It leaves today until then' });
  if (!moveOnly && due) {
    rows.push({ id: 'ask', label: 'Ask for more time', sub: 'Claude writes a message for you. Nothing is sent' },
      { id: 'late', label: 'Let it be late', sub: 'It comes back in three days. Its date does not change' });
  } else if (!moveOnly) rows.push({ id: 'later', label: 'Not now', sub: 'It leaves today. Its date does not change' });
  if (!moveOnly && drop && i.ask !== true && i.charge !== true) rows.push({ id: 'drop', label: 'Not needed', sub: 'It is closed. You can bring it back' });
  return rows;
}

// ctx: today, day(), setDay(d), item(id), putItem(i), other(), source(), later(id), dropOn(), drop(id), busy(on), toast, plainError, reload
const OURS = /^(This has changed|This one is|It has|It is due|Choose a|The \w+ day (was|is) )/;
export async function clickDay(d, from, ctx) {
  const act = async (fn, done) => {
    if (!ctx.busy(true)) return;
    const who = ctx.who();   // an answer that comes back to the other parent on this phone belongs to nobody
    try {
      const src = await ctx.source();
      const r = await fn(src);
      if (ctx.who() !== who) return;
      ctx.setDay(r.day || r);
      ctx.toast(done(r));   // saved by now, whatever happens to the read below
      if (d.id) await Promise.race([src.item(d.id).then(ctx.putItem).catch(() => ctx.reload()), new Promise((go) => { setTimeout(go, 1500); })]);
    } catch (err) {
      if (ctx.who() !== who) return;
      const msg = String(err?.message || '');
      ctx.toast(OURS.test(msg) ? msg : ctx.plainError(err), 'error');
      ctx.reload();
    }
    if (ctx.who() === who) ctx.busy(false);
  };
  if (d.day === 'week') { const seen = ctx.day()?.week?.day || null; if (seen !== d.on) await act((s) => s.week(d.on, seen), (r) => r.week?.said || 'Saved.'); return; }
  const i = ctx.item(d.id);
  if (!i) return;
  const undo = () => act((s) => s.undo(ctx.day().choices.find((c) => c.item_id === i.id).id), () => 'Put back.');
  if (d.day === 'undo') { await undo(); return; }
  openChoices({ title: i.title, from, rows: choicesFor(i, { today: ctx.today(), other: ctx.other(), day: ctx.day(), moveOnly: d.day === 'move', drop: ctx.dropOn() }), onPick: (pick) => {
    if (pick === 'undo') { undo(); return; }
    if (pick === 'later') { ctx.later(i.id); return; }
    if (pick === 'drop') { ctx.drop(i.id); return; }
    const [choice, to] = pick.split(' ');
    act((s) => s.choose(i, choice, ctx.today(), to || null), (r) => `${said({ choice, back_on: r.back_on }, ctx.other())}.`);
  } });
}
