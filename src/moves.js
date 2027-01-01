// DRAFT, switched off (MOVES_ON in config.js): "2 tasks moved to another day" on Today, when the hourly calendar check moved ordinary
// tasks. Needs docs/drafts/changing-day/day_moves.sql live first. One quiet line; a tap shows which, and brings one back.
import { esc, day } from './ui.js';
import { icon } from './icons.js';

const now = (to, today) => day(to, today).replace(/^To/, 'to');

// What is still moved, as the tasks stand on this phone: one that was done or moved by hand since is not named.
export const movedNow = (moves, byId) => (moves?.moved || []).filter((m) => { const i = byId.get(m.item_id); return i && i.plate_on === m.to && ['inbox', 'to do'].includes(i.state); });

export function movesLine(moved, today) {
  if (!moved.length) return '';
  const days = new Set(moved.map((m) => m.to));
  const text = `${moved.length === 1 ? '1 task' : `${moved.length} tasks`} moved to ${days.size === 1 ? now(moved[0].to, today) : 'other days'}`;
  return `<button class="moves-line" id="today-moves" type="button" aria-haspopup="dialog" aria-label="Your calendar changed. ${esc(text)}. See which"><span>Your calendar changed. ${esc(text)}.</span>${icon('chevron', { size: 18 })}</button>`;
}

// From the third time a task has moved, the sheet says so, once and plainly: easy to notice, and nothing asks for an answer.
export const movesChoices = (moved, byId, today) => moved.map((m) => ({ id: String(m.id), label: byId.get(m.item_id).title,
  sub: `${m.times >= 3 ? `Moved ${m.times} times so far. ` : ''}Now ${now(m.to, today)}. Choose it to bring it back to today` }));

// A task the parent took back belongs on Today at once, though today's saved list was made without it.
export function withBack(batch, moves, today) {
  if (!batch || moves?.today !== today || batch.batch_date !== today) return batch;
  const has = new Set((batch.items || []).map((x) => x.item_id));
  const back = (moves.back || []).filter((id) => !has.has(id));
  return back.length ? { ...batch, items: [...(batch.items || []), ...back.map((item_id) => ({ item_id }))] } : batch;
}
