// Telegram under More (Stage 4b step 5, piece 3; rows TG9, TG13, TG22). Shared style tokens and
// existing classes only (the restyle comes later as one pass).
//   - Telegram on or off for the household (the off switch; only the signed-in app turns it on).
//   - My link: linked since ..., or a one-time code (10 minutes, single use) to type in the group;
//     Unlink, asked twice.
//   - The other parent's link, read only.
import { esc, header } from './ui.js';
import { questionsLink } from './questions.js';

function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' }).format(d);
}
function clock(iso) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

function linkTag(link, id) {
  return link && link.linked_at
    ? `<span class="tag tag-done" id="${id}">Linked</span>`
    : `<span class="tag tag-sand" id="${id}">Not linked</span>`;
}

// Today's status line while sending is paused (TG24 until Stage 5's System line; R9 too).
export function pausedLine(tg) {
  if (!tg || !tg.paused) return '';
  return /^Someone else joined/.test(tg.paused)
    ? 'Someone joined the group. Tap to see.'
    : 'Telegram sending is paused. Tap to see.';
}

function pausePanel(person, tg) {
  if (!tg.paused) return '';
  const since = tg.pausedAt ? `Since ${esc(clock(tg.pausedAt))}, ${esc(when(tg.pausedAt))}.` : '';
  const isHussain = person.space === 'hussain';
  return `
    <section class="run-panel" id="tg-paused" aria-labelledby="tg-paused-title">
      <div class="run-status"><h2 class="run-title" id="tg-paused-title">Sending is paused</h2><span class="tag tag-warn">Paused</span></div>
      <p class="run-line" id="tg-paused-why">${esc(tg.paused)}</p>
      <p class="run-count" id="tg-paused-since">${since}</p>
      ${isHussain
        ? `<p class="run-sub" id="tg-paused-note">Check the group's members first and remove anyone who should not be there. Nothing is posted until you resume.</p>
           <button class="btn-primary btn-wide" id="tg-resume" type="button" ${tg.working === 'resume' ? 'disabled' : ''}>${tg.working === 'resume' ? 'Resuming' : 'Resume sending'}</button>`
        : '<p class="run-sub" id="tg-paused-note">Nothing is posted until Hussain resumes sending.</p>'}
    </section>`;
}

// Today's status line when a message out may not have reached the group (piece 4).
export function telegramLine(out) {
  const n = (out || []).length;
  if (!n) return '';
  return n === 1 ? 'A Telegram message may not have sent. Tap to see.' : `${n} messages may not have sent. Tap to see.`;
}

const TOPIC_NAME = { today: 'Today', 'needs a decision': 'Needs a decision', purchases: 'Purchases', 'add something': 'Add something', system: 'System' };
function short(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > 90 ? `${t.slice(0, 89)}…` : t;
}

function outPanel(tg) {
  const rows = tg.out || [];
  const body = rows.length
    ? rows.map((o) => `
      <div class="tg-out" id="tg-out-${esc(o.id)}">
        <div class="run-status">
          <span class="tag ${o.status === 'failed' ? 'tag-overdue' : 'tag-warn'}">${o.status === 'failed' ? 'Failed' : 'Maybe sent'}</span>
          <p class="run-line">${esc(TOPIC_NAME[o.topic] || o.topic)}, ${esc(clock(o.tried_at || o.created_at))}: ${esc(short(o.text))}</p>
        </div>
        <p class="run-count">${esc(o.failure || '')}</p>
        <button class="btn-secondary btn-wide" id="tg-again-${esc(o.id)}" type="button" data-tg-again="${esc(o.id)}"
          ${tg.working === `again-${o.id}` ? 'disabled' : ''}>${tg.working === `again-${o.id}` ? 'Sending' : 'Send again'}</button>
      </div>`).join('')
      + '<p class="run-sub" id="tg-out-note">Look in the group first. If it is there, leave it: Send again would post it twice.</p>'
    : '<p class="run-sub" id="tg-out-none">Every message went out.</p>';
  return `
    <section class="run-panel" id="tg-out" aria-labelledby="tg-out-title">
      <h2 class="run-title" id="tg-out-title">Messages out</h2>
      ${body}
    </section>`;
}

// tg: { groupSet, on, links: [{person, linked_at, code_expires_at}], code: {code, expires_at} | null,
//       out: [{id, topic, text, status, failure, created_at, tried_at}],
//       working: '' | 'on' | 'code' | 'unlink' | 'check' | 'again-<id>', confirmUnlink, error }
export function renderTelegram({ person, other, tg, now = new Date() }) {
  // Not read yet: nothing is known, so nothing is said to be off or not linked.
  if (tg.read === false) return `${header({ id: 'telegram', title: 'Telegram', back: 'More' })}<p class="quiet-line" id="tg-not-read" role="status">${esc(tg.error || 'Looking at Telegram.')}</p>`;
  const mine = tg.links.find((l) => l.person === person.space);
  const theirs = tg.links.find((l) => l.person === other.space);
  const linked = !!(mine && mine.linked_at);
  const code = tg.code && new Date(tg.code.expires_at) > now ? tg.code : null;
  const busy = (w) => (tg.working === w ? 'disabled' : '');

  const onPanel = `
    <section class="run-panel" id="tg-switch" aria-labelledby="tg-switch-title">
      <h2 class="run-title" id="tg-switch-title">Telegram is ${tg.on ? 'on' : 'off'}</h2>
      ${tg.groupSet
        ? `<p class="run-sub">${tg.on
            ? 'Home Base reads the family group and can post into its topics.'
            : 'Home Base neither reads the family group nor posts into it.'}</p>
           <button class="${tg.on ? 'btn-secondary' : 'btn-primary'} btn-wide" id="tg-toggle" type="button" ${busy('on')}>
             ${tg.working === 'on' ? 'Saving' : tg.on ? 'Turn Telegram off' : 'Turn Telegram on'}</button>`
        : '<p class="run-sub" id="tg-no-group">The family group is not connected yet. Claude Code connects it with Hussain.</p>'}
    </section>`;

  let mineBody;
  if (linked) {
    mineBody = tg.confirmUnlink
      ? `<p class="run-line" id="tg-unlink-ask">Unlink your Telegram? Your messages in the group stop reaching Home Base until you link again.</p>
         <div class="card-actions card-actions-2">
           <button class="btn-secondary btn-small" id="tg-unlink-no" type="button">Keep it</button>
           <button class="btn-primary btn-small" id="tg-unlink-yes" type="button" ${busy('unlink')}>${tg.working === 'unlink' ? 'Unlinking' : 'Yes, unlink'}</button>
         </div>`
      : `<p class="run-line" id="tg-mine-line">Linked since ${esc(when(mine.linked_at))}. Messages you type in the group reach Home Base as yours.</p>
         <button class="btn-text" id="tg-unlink" type="button">Unlink</button>`;
  } else if (code) {
    mineBody = `
      <p class="run-line">In the family group, in any topic, send this message:</p>
      <p class="tg-code" id="tg-code">${esc(code.code)}</p>
      <p class="run-count" id="tg-code-until">Works once, until ${esc(clock(code.expires_at))}.</p>
      <button class="btn-primary btn-wide" id="tg-check" type="button" ${busy('check')}>${tg.working === 'check' ? 'Checking' : 'I sent it: check'}</button>`;
  } else {
    mineBody = `
      <p class="run-line" id="tg-mine-line">${tg.on
        ? 'Link your Telegram so Home Base knows your messages are yours.'
        : 'Turn Telegram on first, then link.'}</p>
      <button class="btn-primary btn-wide" id="tg-code-new" type="button" ${tg.on ? busy('code') : 'disabled'}>
        ${tg.working === 'code' ? 'Making a code' : tg.code ? 'Get a new code' : 'Get a linking code'}</button>`;
  }

  return `${header({ id: 'telegram', title: 'Telegram', back: 'More' })}
    ${pausePanel(person, tg)}
    ${onPanel}
    <section class="run-panel" id="tg-mine" aria-labelledby="tg-mine-title">
      <div class="run-status"><h2 class="run-title" id="tg-mine-title">Your Telegram</h2>${linkTag(mine, 'tg-mine-tag')}</div>
      ${mineBody}
      ${tg.error ? `<p class="field-error" id="tg-error" role="alert">${esc(tg.error)}</p>` : ''}
    </section>
    ${tg.groupSet ? questionsLink() + outPanel(tg) : ''}
    <section class="run-panel" id="tg-other" aria-labelledby="tg-other-title">
      <div class="run-status"><h2 class="run-title" id="tg-other-title">${esc(other.name)}’s Telegram</h2>${linkTag(theirs, 'tg-other-tag')}</div>
      <p class="run-sub">${theirs && theirs.linked_at
        ? `Linked since ${esc(when(theirs.linked_at))}.`
        : `${esc(other.name)} links from their own phone, signed in.`}</p>
    </section>`;
}
