// A last look at a waiting message (Stage 4c; rows SN1, SN4, NS4, F5, L5): what a run found when it read the thread and
// the calendar again. It warns and never holds the parent back. Pure: no network. Switched off until the database part
// (docs/drafts/4c-send-approval/migrations/draft-checks.sql) is live: then DRAFT_CHECKS_ON = true.
import { esc } from './ui.js';
import { HOUSEHOLD_TZ } from './config.js';

export const DRAFT_CHECKS_ON = false;

const DAY = new Intl.DateTimeFormat('en-US', { timeZone: HOUSEHOLD_TZ, weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const list = (times) => times.map((t) => DAY.format(new Date(t))).join('; ');

// Each draft with the look made at this very version of it; a look at older words says nothing.
export function withChecks(drafts, checks) {
  return (drafts || []).map((d) => {
    const check = (checks || []).find((c) => c.draft_id === d.id && c.version === d.version);
    return check ? { ...d, check } : d;
  });
}

// { warn, title, text }, or null when nobody has looked.
export function checkSays(check, timeOf, now = Date.now()) {
  if (!check) return null;
  const at = timeOf(check.checked_at);
  const passed = check.offered.filter((t) => Date.parse(t) <= now);
  const taken = check.taken.filter((t) => Date.parse(t) > now);
  const says = [];
  if (check.answered) says.push(`At ${at} Claude saw that you had already answered in this conversation. Look there first.`);
  if (passed.length) says.push(`Already passed: ${list(passed)}.`);
  if (taken.length) says.push(`Claude found these taken on the calendar at ${at}: ${list(taken)}.`);
  const unread = !check.calendar_read && check.offered.length > passed.length;
  if (unread) says.push('The calendar could not be read, so the times are not checked.');
  if (!check.offered.length) says.push('No times were checked.');
  if (check.answered || passed.length || taken.length) {
    return { warn: true, title: check.answered ? 'You may have answered this' : 'Check the times', text: says.join(' ') };
  }
  if (unread) return { warn: false, text: says[0] };
  // A run's word, not a fact the page knows: so it says who found it.
  return { warn: false, text: check.offered.length ? `Checked at ${at}: Claude found the times free on the calendar.`
    : `Checked at ${at}: Claude found no answer from you yet. ${says[0]}` };
}

export function checkHtml(check, timeOf, now) {
  const s = checkSays(check, timeOf, now);
  if (!s) return '';
  return s.warn ? `<div class="draft-panel is-warn draft-check"><h2>${s.title}</h2><p>${esc(s.text)}</p></div>`
    : `<p class="quiet-line task-quiet draft-quiet draft-check">${esc(s.text)}</p>`;
}
