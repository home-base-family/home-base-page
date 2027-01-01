// An answer unlocks what waited on it (F9). Off until UNLOCK_ON is true and docs/drafts/unlocks/unlocks.sql is live.
//   a task       "Wait for an answer first": it rests until a decision is made, and says which. Stop waiting puts it back.
//   a decision   says what waits for it, with Yes and No. Mark done answers it too, without a word.
//   Today        what an answer freed today is there at once, not first at the next list, and says what the answer was.
// The database does the freeing (item_waits), so an answer in Telegram or from a run counts too.
import { esc, isOpen } from './ui.js';
import { openChoices } from './choices.js';

export const ANSWER = { yes: 'Answered: yes.', no: 'Answered: no.' };
const MOST = 12;
const openWaits = (waits) => waits.filter((w) => !w.ended_at);
const freed = (w, today) => !!w.after && w.after.next_check_on === today;
const answeredWait = (w) => w.ended === 'answered' || w.ended === 'dropped';
// Reopened since: there is no answer to show, though the task has moved on and stays on Today.
const stillAnswered = (w) => answeredWait(w) && (!w.decision || !isOpen(w.decision));

// Decisions this task could wait for: the other parent's first. Never one that waits for this task.
// Those in the same area, or with a word in common, come first.
const words = (t) => new Set(String(t || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 3));
const near = (i, d) => (i.area && d.area === i.area) || [...words(d.title)].some((x) => words(i.title).has(x));
export function decisionsFor(i, items, waits) {
  const on = openWaits(waits); const below = new Set([i.id]);
  for (let grew = true; grew;) { grew = false; for (const w of on) if (below.has(w.waits_on) && !below.has(w.item_id)) { below.add(w.item_id); grew = true; } }
  const has = new Set(on.filter((w) => w.item_id === i.id).map((w) => w.waits_on));
  return items.filter((d) => isOpen(d) && d.action === 'decide' && !below.has(d.id) && !has.has(d.id))
    .sort((a, b) => near(i, b) - near(i, a) || (a.owner_id === i.owner_id) - (b.owner_id === i.owner_id));
}

// It rests until an answer: off Today even when a list saved earlier today has it. A due date still shows it.
export const rests = (i, waits, today) => i.state === 'waiting on others' && !(i.plate_on && i.plate_on <= today)
  && !(i.due_on && i.due_on <= today) && openWaits(waits).some((w) => w.item_id === i.id);

// My decisions that the other parent's tasks wait for, each with those tasks. They have no date, so no list shows them by themselves.
// Also those that hold up a task due within 3 days, whoever's it is (Zainab, Dec 31): asked again until answered, but not on a day I said Not now.
const soon = (today) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 3); return d.toISOString().slice(0, 10); };
export const presses = (d, i, today) => !!today && !!i.due_on && [i.due_on, d.due_on || i.due_on].sort()[0] <= soon(today) && d.put_off_on !== today;
export function awaited(items, waits, meId, today = '') {
  const by = new Map(items.map((i) => [i.id, i])); const out = new Map();
  for (const w of openWaits(waits)) {
    const d = by.get(w.waits_on); const i = by.get(w.item_id);
    if (d && i && isOpen(d) && isOpen(i) && d.owner_id === meId && ((i.owner_id !== meId && d.state !== 'later') || presses(d, i, today))) out.set(d, [...(out.get(d) || []), i]);
  }
  return [...out].map(([decision, tasks]) => ({ decision, tasks, mine: tasks.every((t) => t.owner_id === meId) }));
}
export const awaitedLines = (list) => list.map(({ decision: d, tasks: t, mine }) => `<p class="quiet-line" id="unlock-asks-${esc(d.id)}">${mine ? 'Something due soon' : esc(t[0].owner)} waits for your answer${t.length > 1 ? ` (${t.length} tasks)` : ''}:
    <button class="btn-text" id="unlock-open-${esc(d.id)}" type="button" data-item="${esc(d.id)}">${esc(d.title)}</button></p>`).join('');

// Freed today and not in the list a run saved earlier.
export const freedToday = (items, waits, today) => {
  const ids = new Set(waits.filter((w) => answeredWait(w) && freed(w, today)).map((w) => w.item_id));
  return items.filter((i) => ids.has(i.id) && isOpen(i) && i.state !== 'waiting on others' && i.plate_on === today);
};

// item.ask: money's "Keep or cancel". Yes and No would close it with nothing chosen, so its own button, Answer in Money, is the only one (bug B169).
function answerWords(d) {
  if (!d) return 'Answered';
  if (d.state === 'dropped') return 'No longer needed';
  if (d.close_note === ANSWER.yes) return 'Yes';
  if (d.close_note === ANSWER.no) return 'No';
  return 'Done';
}

// The answer was no, or the decision itself was not needed: its owner says whether the task still is. The task comes back either way.
export const answeredNo = (i, waits) => isOpen(i) && waits.some((w) => w.item_id === i.id && stillAnswered(w) && ['No', 'No longer needed'].includes(answerWords(w.decision)))
  && !openWaits(waits).some((w) => w.item_id === i.id);

export function waitBlock({ item, items, waits, meId, working, today = '' }) {
  if (!isOpen(item)) return '';
  const by = new Map(items.map((i) => [i.id, i])); const mine = item.owner_id === meId; const off = working ? 'disabled' : '';
  const parts = [];
  const link = (i) => `<button class="btn-text unlock-link" id="unlock-item-${esc(i.id)}" type="button" data-item="${esc(i.id)}">${esc(i.title)}</button>`;
  const waitsFor = openWaits(waits).filter((w) => w.item_id === item.id).map((w) => by.get(w.waits_on)).filter(Boolean);
  if (waitsFor.length) {
    parts.push(`<section class="unlock" id="unlock-for"><h2>Waits for an answer</h2>${waitsFor.map((d) => `<p>${link(d)}<span class="unlock-who">${esc(d.owner)} decides</span></p>`).join('')}
      ${mine ? `<button class="btn-text" id="unlock-stop" type="button" data-unlock="stop" ${off}>Stop waiting</button>` : ''}</section>`);
  }
  const answered = waits.filter((w) => w.item_id === item.id && stillAnswered(w));
  if (answered.length) {
    parts.push(`<section class="unlock" id="unlock-answered"><h2>The answer is in</h2>${answered.map((w) =>
      `<p>${esc(w.decision?.title || 'A decision')}<span class="unlock-who">${esc(answerWords(w.decision))}${w.decision?.closer ? `, by ${esc(w.decision.closer)}` : ''}</span></p>`).join('')}${mine && answeredNo(item, waits) ? '<p class="quiet-line" id="unlock-still">It is back on your list. If nobody needs it now, tap Not&nbsp;needed.</p>' : ''}</section>`);
  }
  const waiting = openWaits(waits).filter((w) => w.waits_on === item.id).map((w) => by.get(w.item_id)).filter((i) => i && isOpen(i));
  if (waiting.length) {
    parts.push(`<section class="unlock" id="unlock-waiting"><h2>Waiting for this answer</h2>${waiting.map((i) => `<p>${link(i)}<span class="unlock-who">${esc(i.owner)}</span></p>`).join('')}
      ${mine && item.ask !== true ? `<div class="unlock-answer" role="group" aria-label="Your answer"><button class="chip" id="unlock-yes" type="button" data-unlock="yes" ${off}>Yes</button>
        <button class="chip" id="unlock-no" type="button" data-unlock="no" ${off}>No</button></div>` : ''}</section>`);
  }
  // Not on one that is due: waiting would not take it off Today.
  if (mine && !waitsFor.length && item.state !== 'claude working' && !(item.due_on && item.due_on <= today) && decisionsFor(item, items, waits).length) {
    parts.push(`<div class="task-more"><button class="btn-text" id="unlock-wait" type="button" data-unlock="wait" aria-haspopup="dialog" ${off}>Wait for an answer first</button></div>`);
  }
  return parts.join('');
}

// ctx: item(), items(), waits(), source(), busy(on), reload(), toast, plainError
const OURS = /^(Only the one|One of the two|A task can|This one is|That decision)/;
export async function clickUnlock(kind, from, ctx) {
  const i = ctx.item();
  if (!i) return;
  const act = async (fn, words) => {
    if (!ctx.busy(true)) return;
    const who = ctx.who();   // an answer that comes back to the other parent on this phone belongs to nobody
    try {
      await fn(await ctx.source());
      if (ctx.who() !== who) return;
      ctx.toast(words);
      if (kind === 'yes' || kind === 'no') ctx.answered?.(i.id);
      await ctx.reload();
    } catch (err) {
      if (ctx.who() !== who) return;
      const msg = String(err?.message || '');
      ctx.toast(OURS.test(msg) ? msg : ctx.plainError(err), 'error');
      ctx.reload();
    }
    if (ctx.who() === who) ctx.busy(false);
  };
  if (kind === 'stop') { await act((s) => s.stop(i.id), 'It no longer waits.'); return; }
  if (kind === 'yes' || kind === 'no') { await act((s) => s.answer(i.id, ANSWER[kind]), `Answered: ${kind}. What waited is free now.`); return; }
  const all = decisionsFor(i, ctx.items(), ctx.waits());
  openChoices({ title: 'Which answer does it wait for?', from, rows: all.slice(0, MOST).map((d) => ({ id: d.id, label: d.title, sub: `${d.owner} decides` })),
    onPick: (id) => act((s) => s.wait(i.id, id), 'It waits. It comes back when that is answered.') });
}
