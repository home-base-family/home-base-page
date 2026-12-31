// The backup's line at the top of Today (Stage 4b step 1, migration 31; Hussain chose a Today line,
// Dec 19). Nothing is shown when last night's backup is saved. Later the System line takes this over.
// h is public.backup_health(): {state: ok | failed | missed, due_date, last_saved_date, missed_count,
// missed_dates, reason}. If it could not be read, h is null and nothing is shown.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function short(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}` : '';
}

export function backupLine(h) {
  if (!h || h.state === 'ok' || !h.missed_count) return '';
  // An older gap with last night's copy saved needs nothing from a parent: System names it quietly (Hussain, Dec 31).
  if (h.last_saved_date && h.due_date && h.last_saved_date >= h.due_date) return '';
  if (h.missed_count === 1 && h.missed_dates?.[0] === h.due_date) {
    return h.state === 'failed' ? 'Last night’s backup didn’t save. Tap for why.' : 'Last night’s backup is missing. Tap for more.';
  }
  return h.missed_count === 1 ? 'A backup night is missing. Tap for more.' : `${h.missed_count} backup nights are missing. Tap for more.`;
}

// What a tap on the line says (a toast, as text).
export function backupDetail(h) {
  if (!backupLine(h)) return '';
  const dates = (h.missed_dates || []).map(short).join(', ');
  const more = h.missed_count > (h.missed_dates || []).length ? ' and earlier' : '';
  const why = h.state === 'failed' && h.reason ? ` Last night: ${h.reason}.` : '';
  const last = h.last_saved_date ? `Last good copy: ${short(h.last_saved_date)}.` : 'No good copy yet.';
  return `Missing: ${dates}${more}.${why} ${last} It tries again at 3 AM. If it keeps happening, tell Claude Code.`;
}
