// DRAFT, switched off (REPEATS_ON in config.js): the "Repeats" line on a task's own screen. It needs
// docs/drafts/repeating-tasks/repeats.sql live first. One quiet line among the task's facts; a tap opens the small sheet of choices.
import { esc, day } from './ui.js';
import { icon } from './icons.js';

export const EVERY = ['week', 'two weeks', 'month', 'two months', 'quarter', 'half year', 'year'];
export const everyText = (e) => (e === 'quarter' ? 'Every three months' : e === 'half year' ? 'Every six months' : `Every ${e}`);

// What the database keeps of it, as the screen needs it: nothing when it never repeated or was stopped.
export const repeating = (it) => (it.repeat && !it.repeat.stopped_at ? it.repeat : null);

// Rows for the task's list of facts, as [name, html].
// Who gets the next ones: the database names the person by id, or by space in the answer to a change.
export const nextOwner = (r, people) => people.find((p) => (r.next_owner ? p.space === r.next_owner : p.id === r.owner_id)) || null;

export function repeatFacts(it, today, working, people = []) {
  const r = repeating(it);
  const now = r ? everyText(r.every) : 'Never';
  const rows = [['Repeats', `<button class="fact-btn" id="task-repeats" type="button" aria-haspopup="dialog" aria-label="Repeats: ${esc(now)}. Change how often" ${working ? 'disabled' : ''}>
    <span>${working === 'repeat' ? 'Saving' : esc(now)}</span>${icon('chevron', { size: 18 })}</button>`]];
  // Moved to its next one's day or past it: that one only comes if this one is closed by then, because there are never two (B269).
  const past = r && it.due_on >= r.next_on && it.state !== 'done' && it.state !== 'dropped';
  if (r) rows.push(['Next one', `${day(r.next_on, today)}${past ? ', if done first' : ''}`]);
  const to = r && nextOwner(r, people);
  if (to) rows.push(['Next ones go to', `<button class="fact-btn" id="task-next-owner" type="button" aria-haspopup="dialog" aria-label="Next ones go to ${esc(to.name)}. Change who gets them" ${working ? 'disabled' : ''}>
    <span>${working === 'repeat-give' ? 'Saving' : esc(to.name)}</span>${icon('chevron', { size: 18 })}</button>`]);
  return rows;
}

export function repeatChoices(it) {
  const r = repeating(it);
  return [
    ...(r ? [{ id: 'never', label: 'Stop repeating', sub: 'This task stays as it is' }] : []),
    ...EVERY.map((e) => ({ id: e, label: everyText(e), ...(r?.every === e ? { sub: 'As it is now' } : {}) })),
  ];
}

// Handing one task over counts for that one time; this is for good. The task that is open stays with whoever has it.
export function ownerChoices(it, people) {
  const to = nextOwner(repeating(it), people);
  const stays = it.state !== 'done' && it.state !== 'dropped';
  return people.map((p) => ({ id: p.space, label: p.name, sub: p.id === to?.id ? 'As it is now' : `From the next one on${stays && it.owner_id !== p.id ? `. This one stays with ${it.owner}` : ''}` }));
}
export const giveSaid = (name) => `The next ones go to ${name}.`;

export const repeatSaid = (r, today) => (r && !r.stopped_at ? `${everyText(r.every)}. The next one comes ${day(r.next_on, today).replace(/^To/, 'to')}.` : 'It will not come back by itself any more.');

// The database's own refusals are plain sentences. A rule's name is not.
export const repeatRefusal = (err) => (err?.code === '23514' && !/violates/.test(err.message || '') ? err.message : '');

// ?sample only: made up on the phone, counted from the task's date.
export function sampleRepeat(every, it, today) {
  const from = it.due_on || today;
  const d = new Date(`${from}T12:00:00Z`);
  const months = { month: 1, 'two months': 2, quarter: 3, 'half year': 6, year: 12 }[every];
  if (months) d.setUTCMonth(d.getUTCMonth() + months); else d.setUTCDate(d.getUTCDate() + (every === 'week' ? 7 : 14));
  return { id: `r-${it.id}`, every, owner_id: it.repeat?.owner_id || it.owner_id, from_on: from, next_on: d.toISOString().slice(0, 10), stopped_at: null };
}
