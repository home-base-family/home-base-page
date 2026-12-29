// "In motion" (whats-left row 37; build map H13, CU7): the open things nobody in this house can act on right now,
// because they are waiting on someone else or are with Claude. Rules only; nothing here reads or writes.
// SWITCHED OFF with the rest of Closing well, and shown at ?sample&closing.
const DAY = 86400000;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
export const MOTION_STATES = { 'waiting on others': 'others', 'claude working': 'claude' };
export const QUIET_DAYS = 7;   // after a week with no change it is worth a nudge

// items: the app's open items. dayOf(iso) gives the household day of a timestamp.
// Returns { others: [...], claude: [...], quiet: n }, each entry { item, since, days, quiet, checkDue }.
export function motionList(items, { me, today, dayOf = (iso) => String(iso).slice(0, 10) } = {}) {
  const out = { others: [], claude: [], quiet: 0 };
  for (const item of items ?? []) {
    const group = MOTION_STATES[item.state];
    if (!group) continue;
    if (me && item.owner_id && item.owner_id !== me && item.space !== 'shared') continue;   // the other parent's own things are theirs
    const stamp = item.updated_at ?? null;   // the last time anything on the task changed
    const since = stamp ? dayOf(stamp) : null;
    const days = since && today ? Math.max(0, daysBetween(since, today)) : null;
    const quiet = days != null && days >= QUIET_DAYS;
    const checkDue = !!item.next_check_on && !!today && item.next_check_on <= today;
    if (quiet) out.quiet += 1;
    out[group].push({ item, since, days, quiet, checkDue });
  }
  const order = (a, b) => (b.days ?? -1) - (a.days ?? -1) || String(a.item.title).localeCompare(String(b.item.title));
  out.others.sort(order); out.claude.sort(order);
  return out;
}
export const motionCount = (m) => m.others.length + m.claude.length;
export function sinceWords(e) {
  if (e.days == null) return '';
  if (e.days === 0) return 'Changed today';
  if (e.days === 1) return 'No change since yesterday';
  return `No change for ${e.days} days`;
}
