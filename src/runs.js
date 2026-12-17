// The "Do it now" button's states (rows H24a, H24b, H24e), worked out from the
// presses the page has read from presses_shown. Pure: no network, no page.

// The server words a wait in seconds ("Try again in 1200 seconds."). Two minutes or
// more is shown in minutes, rounded up ("Try again in 20 minutes."): Hussain, Dec 17.
export function plainWait(text) {
  if (!text) return text;
  return String(text).replace(/Try again in (\d+) seconds/g, (m, n) => {
    const s = Number(n);
    if (s < 120) return m;
    const mins = Math.ceil(s / 60);
    return `Try again in ${mins} minutes`;
  });
}

export const POLL_MS = 5000;                 // re-read every 5 seconds while a press is live
export const GIVE_UP_MS = 25 * 60 * 1000;    // then "didn't finish" (the database says failed at 20)
export const LOCK_MS = 60 * 1000;            // the one-minute lock (fire_begin's rule)
export const BUTTON = 'Do it now';           // the press's button name in fire_log

const LIVE = new Set(['requested', 'started', 'running']);

// A press still waiting for an answer, unless the page has given up on it.
export function isLive(p, now = Date.now()) {
  return !!p && LIVE.has(p.shown_status) && now - Date.parse(p.pressed_at) < GIVE_UP_MS;
}

// The newest press of mine (presses come newest first).
export const latest = (presses) => (presses && presses.length ? presses[0] : null);

// Seconds left on the one-minute lock: held by a requested, started or failed
// press in the last minute, as fire_begin counts it. 0 when free.
export function waitSeconds(presses, now = Date.now(), refusedWait = 0) {
  let left = 0;
  for (const p of presses || []) {
    if (!['requested', 'started', 'failed'].includes(p.outcome)) continue;
    const ms = LOCK_MS - (now - Date.parse(p.pressed_at));
    if (ms > 0) left = Math.max(left, Math.ceil(ms / 1000));
  }
  return Math.max(left, refusedWait || 0);
}

// Runs started today (H24e): presses Claude accepted, by household date.
export function runsToday(presses, today, dateOf) {
  return (presses || []).filter((p) => p.outcome === 'started' && dateOf(p.pressed_at) === today).length;
}

// What the page shows for a press: a tag and one plain line.
export function describe(p, timeOf, now = Date.now()) {
  if (!p) return null;
  const at = (iso) => (iso ? timeOf(iso) : '');
  if (LIVE.has(p.shown_status) && !isLive(p, now)) {
    return { key: 'unfinished', tag: 'Didn’t finish', cls: 'tag-overdue',
      line: 'No word from the run for 25 minutes. Look at the run before pressing again.' };
  }
  switch (p.shown_status) {
    case 'requested':
      return { key: 'requested', tag: 'Requested', cls: 'tag-sand', line: `Pressed at ${at(p.pressed_at)}. Waiting for Claude to answer.` };
    case 'started':
      return { key: 'started', tag: 'Requested', cls: 'tag-sand', line: `Claude took it at ${at(p.pressed_at)}. Waiting for the run to begin.` };
    case 'running':
      return { key: 'running', tag: 'Running', cls: 'tag-sand', line: `Running since ${at(p.run_started_at || p.pressed_at)}.` };
    case 'done':
      return { key: 'done', tag: 'Done', cls: 'tag-done',
        line: `Done at ${at(p.run_finished_at || p.pressed_at)}.${p.run_summary ? ` ${p.run_summary}` : ''}` };
    case 'refused':
      return { key: 'refused', tag: 'Not started', cls: 'tag-sand', line: plainWait(p.shown_reason) || 'The press was refused.' };
    default:
      return { key: 'failed', tag: 'Failed', cls: 'tag-overdue', line: plainWait(p.shown_reason) || 'The run failed and gave no reason.' };
  }
}
