// Closing well (build map CL2, CL6, CL7): the rules, with no page and no database in them, so they can be tested
// as they are. DRAFT, switched off (link.js). Dates are 'YYYY-MM-DD' household days.

export const addDays = (d, n) => { const t = new Date(`${d}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const OPEN = (i) => i.state !== 'done' && i.state !== 'dropped';
// Claude is on it, or it waits for someone else: not the parent's to answer.
const THEIRS = (i) => OPEN(i) && i.state !== 'claude working' && i.state !== 'waiting on others';
// After "Not yet": something urgent is asked about again the next day, anything else after three days (Zainab, Dec 28).
// The server sets the day (ask_again_on, list_asks.sql); this is the same rule for an answer from before, and for the sample.
const URGENT_AREAS = ['Kids', 'Health and insurance', 'Money and admin'];
export const isUrgent = (i) => i.action === 'sign or pay' || URGENT_AREAS.includes(i.area);
export const askAgainOn = (i) => i.ask_again_on ?? (i.asked_on ? addDays(i.asked_on, isUrgent(i) ? 1 : 3) : null);

// "Did this happen?" for one parent. Two kinds, never both for one task (a sent message says more than a date):
//   sent  its email or text was approved and sent, and it is still open. Nothing closes it by itself.
//   date  its day has passed, and it is not labeled "closes itself".
// sent: [{ item_id, sent_at, channel, recipient_label }] for messages that went out. Oldest first.
export function askList(items, { me, today, sent = [], dayOf = (iso) => iso.slice(0, 10) }) {
  const out = [];
  const bySent = new Map();
  for (const s of sent) if (s.sent_at && (!bySent.has(s.item_id) || bySent.get(s.item_id).sent_at < s.sent_at)) bySent.set(s.item_id, s);
  for (const i of items) {
    if (i.owner_id !== me || !THEIRS(i)) continue;
    if (i.state === 'later' && i.put_off_on && i.put_off_on >= today) continue;      // "Not now": it is off today, so it is not asked about today either
    if (i.state === 'later' && i.back_on && i.back_on > today) continue;             // a parent chose the day it comes back (Choosing the day)
    const s = bySent.get(i.id);
    const kind = s ? 'sent' : (i.due_on && i.due_on < today && i.closes !== 'itself') ? 'date' : null;
    if (!kind) continue;
    if (askAgainOn(i) > today) continue;       // answered "Not yet" lately
    out.push({ item: i, kind, since: kind === 'sent' ? dayOf(s.sent_at) : i.due_on, channel: s?.channel ?? null, to: s?.recipient_label ?? null });
  }
  return out.sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : 0));
}

// What each answer saves. Done and Drop close it; "Not yet" leaves it open, with its true date, and remembers the day.
export const ANSWER = {
  done: () => ({ state: 'done', close_rule: 'confirmed' }),
  'not-yet': (today) => ({ asked_on: today }),
  drop: () => ({ state: 'dropped', close_rule: 'dropped', close_note: 'Dropped from "Did this happen?"' }),
};
export const SAID = {
  done: 'Marked done.',
  'not-yet': (item) => (item && askAgainOn(item) > addDays(item.asked_on, 1) ? 'Still open. I will ask again in three days.' : 'Still open. I will ask again tomorrow.'),
  drop: 'Dropped, not deleted. It is in today’s closed list if you want it back.',
};

// "Closes itself" or "needs me" (CL7). Empty until Claude or a parent has said.
export const CLOSES_WORDS = { itself: 'Closes itself', parent: 'Needs you' };
export const flipCloses = (i) => ({ closes: i.closes === 'itself' ? 'parent' : 'itself' });
export const closesLine = (i) => (i.closes === 'itself' ? 'Closes itself when there is proof, or when its time has passed.'
  : i.closes === 'parent' ? 'Stays open until you say it is done.' : 'Not labeled yet. Claude closes it only with proof, when its time has passed, or when you say so.');

// The evening list (CL6): what was closed today in this parent's view, newest first, with how and by whom.
// A task that was closed as passed or dropped is never called done (CL4).
export const HOW = { confirmed: 'Done', proof: 'Closed, with proof', passed: 'Passed, not done', dropped: 'Dropped' };
export function closedList(items, { me, today, dayOf }) {
  return items.filter((i) => (i.state === 'done' || i.state === 'dropped') && i.closed_at && dayOf(i.closed_at) === today && (i.owner_id === me || i.space === 'shared'))
    .sort((a, b) => (a.closed_at < b.closed_at ? 1 : -1))
    .map((i) => ({ item: i, how: HOW[i.close_rule] ?? (i.state === 'dropped' ? 'Dropped' : 'Done'), by: i.closer || '', why: i.close_note || '' }));
}
// One tap puts it back on the list as it was before closing, as far as the page knows: to do.
export const REOPEN = { state: 'to do', close_rule: null, close_note: null };
