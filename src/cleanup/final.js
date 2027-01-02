// DRAFT (bug B195): the final yes of each parent, at the foot of the clean-up's list of areas. PROPOSAL, not approved.
// It is shown only when the move is ready for it (every count matches, every area has its yes, everything came over),
// in the screen's "quiet words" style: sentences, and one underlined word to tap. It records only the signed-in
// parent's own yes, and that parent can take it back.
import { esc } from '../ui.js';
import { NAME } from './logic.js';

const SOURCE = { clickup: 'ClickUp', tracker: 'the old tracker' };
const other = (me) => (me === 'zainab' ? 'hussain' : 'zainab');

// What the section says, from the database's balance. Null when it is not to be shown.
export function finalOf(balance, me) {
  if (!balance || !balance.balanced || !NAME[me] || !balance.fingerprint) return null;
  const said = Array.isArray(balance.said_yes) ? balance.said_yes : [];
  const mine = said.includes(me); const theirs = said.includes(other(me)); const them = NAME[other(me)];
  // The count that has to match: what a parent counted in each old home, against what the list holds from it.
  const by = new Map();
  for (const l of balance.lists ?? []) {
    const x = by.get(l.source) ?? { counted: 0, listed: 0 };
    x.counted += Number(l.counted ?? 0); x.listed += Number(l.listed ?? 0); by.set(l.source, x);
  }
  const counts = [...by].map(([source, x]) => ({ name: SOURCE[source] ?? source, ...x }));
  const state = mine && theirs ? 'both' : mine ? 'mine' : theirs ? 'theirs' : 'none';
  const stands = { both: `You and ${them} have both said yes.`, mine: `You said yes. ${them}’s yes is still missing.`,
    theirs: `${them} has said yes. Only yours is missing.`, none: `Neither of you has said yes yet.` }[state];
  // Asked again: this parent's last word was a yes, to the list as it was before it changed.
  const again = !mine && balance.asked_again === true;
  return { state, mine, again, counts, stands, came: Number(balance.carry ?? 0), closed: Number(balance.close ?? 0), fingerprint: balance.fingerprint };
}

// One sentence under the list of areas on what happens next, for the moments the page used to say nothing: where to
// start, who acts once every area has its yes, and why no final yes is asked. '' when there is nothing to add.
export function nextOf(s) {
  const areas = s.areas ?? []; if (!areas.length || !NAME[s.me?.space]) return '';
  if (areas.some((a) => !a.id)) return 'Start with “No area yet”: give each entry there an area.';
  if (areas.some((a) => !a.approved)) return '';
  const b = s.balance; if (!b || b.balanced) return '';
  const n = Number(b.taken_back);
  if (n > 0) return `${n === 1 ? '1 task of the move is' : `${n} tasks of the move are`} taken back, which means closed in your list, so no final yes is asked. Tell Claude “bring the move back” to open ${n === 1 ? 'it' : 'them'} again, or to leave ${n === 1 ? 'it' : 'them'} closed.`;
  if (Number(b.not_carried_yet) > 0) return 'Next, Claude brings these into your list. After that, each of you is asked here for one final yes.';
  return 'The counts do not match your numbers yet, so the final yes is not asked. Claude looks at why with you.';
}

// One sentence for an area's row, from what clickup_area_words.sql lets the database say (absent before that file is in):
// its tasks are in the real list now, or its yes is asked again and why. '' when there is nothing to add.
export function areaWords(a) {
  const n = Number(a.in_list ?? 0); const fresh = Number(a.new_since_yes ?? 0);
  if (a.id && !a.approved && a.had_yes === true) return fresh > 0 ? `${fresh} new since your yes, so the yes is asked again.` : 'Changed since your yes, so the yes is asked again.';
  if (a.id && a.approved && n > 0) return `${n === 1 ? '1 task is' : `${n} tasks are`} in your list now, under ${a.name} in Areas.`;
  return '';
}
// While the counts do not match, a parent whose last word was a final yes is told it will be asked again.
export function againOf(s) {
  const b = s.balance;
  return b && !b.balanced && b.asked_again === true && NAME[s.me?.space] ? 'You said the final yes before. The list changed since then, so you are asked again here once the counts match.' : '';
}

export function finalHtml(s) {
  const f = finalOf(s.balance, s.me?.space);
  // Not ready (any more): only what became of this parent's own tap is said, never nothing.
  if (!f) return s.finalNote ? `<p class="cu-note cu-final-note${s.finalProblem ? ' cu-problem' : ''}" role="${s.finalProblem ? 'alert' : 'status'}">${esc(s.finalNote)}</p>` : '';
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);      // each count is its own sentence
  const counted = f.counts.map((c) => `${esc(cap(c.name))}: you counted ${c.counted}, the list has ${c.listed}`).join('. ');
  const busy = s.busy ? ' disabled' : '';
  return `<section class="cu-final" data-final="${f.state}" aria-labelledby="cu-final-h">
    <h2 id="cu-final-h">The final yes</h2>
    <p class="cu-final-count">The counts match. ${counted}. ${f.came} came over and ${f.closed} were closed here.</p>
    <p class="cu-final-what">Your yes says: Home Base is my list now. When both of you have said it, the daily routines that still work in ClickUp can be turned off, by one of you with Claude beside you. The yes turns nothing off by itself. Nothing in ClickUp is changed or deleted, and until the routines are turned off you can take your yes back.</p>
    <p class="quiet-line" id="cu-final-stands" role="status">${esc(f.stands)}</p>
    ${f.again ? '<p class="cu-final-again" id="cu-final-again">You said yes before. Since then the list changed: a task was added or moved, a due day changed in ClickUp, or the move was taken back and brought back. So your yes is asked for again, on the list as it is now.</p>' : ''}
    ${s.finalNote ? `<p class="cu-note cu-final-note${s.finalProblem ? ' cu-problem' : ''}" role="${s.finalProblem ? 'alert' : 'status'}">${esc(s.finalNote)}</p>` : ''}
    <p class="cu-final-act">${f.mine
    ? `<button class="btn-text" type="button" data-cu-nav="final-back" data-keep="final-act"${busy}>${s.busy === 'final' ? 'Saving' : 'Take my yes back'}</button>`
    : `<button class="btn-text" type="button" data-cu-nav="final-yes" data-keep="final-act"${busy}>${s.busy === 'final' ? 'Saving' : 'Yes, Home Base is my list now'}</button>`}</p>
  </section>`;
}
