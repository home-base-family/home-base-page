// Drafts on a task (reference 2A; Stage 4c, rows H11, F3, F4, H20): pick one of up to three approaches, change the
// words, approve these exact words, or say what to change. Approving sends an email at once.
// Pure: no network. The rows come from drafts_shown, the taps are handled in app.js.
import { icon } from './icons.js';
import { esc } from './ui.js';
import { sensitiveNumberKind, sensitiveMessage } from './sensitive.js';
import { checkHtml } from './draft-check.js';

export const NEW_DRAFT_BUTTON = 'New draft';   // the press's name in fire_log; the fire function knows it
export const HOLD_MS = 3000;                 // a draft that changed under her finger cannot be approved at once
export const MAX_TEXT = 5000;
export const MAX_FEEDBACK = 1000;
const CHANNEL = { email: 'Email', slack: 'Slack', whatsapp: 'WhatsApp', text: 'Text message' };

// What the screen holds for one draft: the pick, her words, her feedback. A new version starts afresh.
export function newDraftUi(d) {
  const at = d.chosen_text ? d.approaches.indexOf(d.chosen_text) : 0;
  const text = d.chosen_text || d.approaches[0] || '';
  return { version: d.version, pick: Math.max(at, 0), text, before: text, editing: !!d.chosen_text && at < 0,
    feedback: '', working: '', error: '', holdUntil: 0 };
}
export function uiFor(ui, d, { showing = false, now = Date.now() } = {}) {
  if (ui && (ui.version === d.version || ui.working)) return ui;   // being saved: the change is her own
  const next = newDraftUi(d);
  if (ui && showing) { next.holdUntil = now + HOLD_MS; next.feedback = ui.feedback; next.error = 'This draft changed just now. Read it again before you approve.'; }
  // Words she was typing are hers: kept, under the new drafts (pick -1: none of those is chosen).
  if (ui && ui.editing && ui.text !== ui.before) Object.assign(next, { editing: true, text: ui.text, before: ui.before, pick: -1 });
  return next;
}

export function textError(text, max, empty) {
  if (!text.trim()) return empty;
  if (text.length > max) return `That is ${text.length} characters; the most is ${max}.`;
  const kind = sensitiveNumberKind(text);
  return kind ? sensitiveMessage(kind) : '';
}

// Approved, and still here: sending got stuck. It is tried again when the app opens, for 24 hours; then it is asked again.
export const stuck = (drafts, meId) => (drafts || []).filter((d) => d.state === 'approved' && d.channel === 'email' && d.sends_as === meId);

// Today's line when something may have gone out: it needs the sender's eyes first.
export const maybeSent = (drafts, meId) => (drafts || []).filter((d) => d.state === 'maybe sent' && d.sends_as === meId);
export function draftLine(drafts, meId) {
  const n = maybeSent(drafts, meId).length;
  if (n) return n === 1 ? 'A message may have been sent. Tap to check.' : `${n} messages may have been sent. Tap to check.`;
  return stuck(drafts, meId).length ? 'An approved email has not gone out yet. Tap to see.' : '';
}
// Waiting for this parent's yes, on a task still open and not put off today. It may not be on Today, and Telegram says it is ready.
export const readyFor = (drafts, meId, items, today) => (drafts || []).filter((d) => d.state === 'waiting' && d.sends_as === meId
  && (items || []).some((i) => i.id === d.item_id && !['done', 'dropped'].includes(i.state) && !(i.state === 'later' && i.put_off_on === today)));
export function readyLine(ready) {
  if (!ready.length) return '';
  if (ready.length > 1) return `${ready.length} messages are ready for your yes. Tap to read one.`;
  return `${ready[0].channel === 'email' ? 'An email' : 'A message'} is ready for your yes. Tap to read it.`;
}
export const draftsOf = (drafts, itemId) => (drafts || []).filter((d) => d.item_id === itemId);
// Whether this parent still has something to decide on the task (then Mark done steps back to a quieter button).
export const needsMe = (drafts, itemId, meId) => draftsOf(drafts, itemId).some((d) => d.sends_as === meId
  && (['waiting', 'redraft asked', 'maybe sent'].includes(d.state) || (d.state === 'approved' && d.channel === 'email')));   // an email that is stuck: closing the task would end it

// Another email to the same address about the same task: sent, on its way, or waiting for the other parent. Two would reach
// the same person, so she is told before she approves. (The database keeps one live draft for each parent and address.)
export function twinLine(d, all, meId) {
  if (d.channel !== 'email') return '';
  const same = (all || []).filter((o) => o.id !== d.id && o.item_id === d.item_id && o.channel === 'email' && String(o.send_to).toLowerCase() === String(d.send_to).toLowerCase());
  const has = (...states) => same.filter((o) => states.includes(o.state)).pop();
  const who = (o) => (o.sends_as === meId ? 'You' : esc(o.sender_name));
  const gone = has('sent', 'sending'); const maybe = has('maybe sent'); const yes = has('approved'); const waits = same.find((o) => o.sends_as !== meId && ['waiting', 'redraft asked'].includes(o.state));
  if (gone) return `${who(gone)} already sent an email to this address about this. Read it on this screen first, so they don’t get two.`;
  if (maybe) return `${who(maybe)} may already have sent an email to this address about this. Find out first, so they don’t get two.`;
  if (yes) return `${who(yes)} already approved an email to this address about this, and it goes out soon. Read it on this screen first, so they don’t get two.`;
  return waits ? `${who(waits)} has one waiting too, to the same address. Decide together who sends, so they don’t get two.` : '';
}

const words = (t) => `<p class="draft-words" dir="auto">${esc(t)}</p>`;
function where(d) {
  return `<dl class="facts draft-to">
    <div class="fact"><dt>To</dt><dd>${esc(d.recipient_label)}</dd></div>
    <div class="fact"><dt>${CHANNEL[d.channel] || esc(d.channel)}</dt><dd class="draft-address">${esc(d.send_to)}</dd></div>
    ${d.subject ? `<div class="fact"><dt>Subject</dt><dd class="draft-address" dir="auto">${esc(d.subject)}</dd></div>` : ''}
  </dl>`;
}
const panel = (title, line, cls = '') => `<div class="draft-panel ${cls}"><h2>${title}</h2>${line ? `<p>${line}</p>` : ''}</div>`;
const spin = '<span class="spinner" aria-hidden="true"></span>';

function one(d, k, { ui, meId, timeOf, open, now, all }) {
  const mine = d.sends_as === meId;
  const id = (s) => `draft-${k}-${s}`;
  const busy = ui.working ? 'disabled' : '';
  const btn = (act, label, cls = 'btn-secondary btn-wide', off = busy) =>
    `<button class="${cls}" id="${id(act)}" type="button" data-draft="${esc(d.id)}" data-draft-do="${act}" ${off}>${ui.working === act ? `${spin}${act === 'approve' && d.channel === 'email' || act === 'send-now' ? 'Sending' : 'Saving'}` : label}</button>`;
  const err = ui.error ? `<p class="field-error draft-error" id="${id('error')}" role="alert">${esc(ui.error)}</p>` : '';
  const who = esc(d.sender_name);
  const to = esc(d.recipient_label);

  if (d.state === 'sent') return `${panel('Sent', `To ${to}, at ${timeOf(d.sent_at)}.${d.channel === 'email' ? ` If the address turns out to be wrong, the notice comes to ${mine ? 'your' : `${who}’s`} own email, not here.` : ''}`)}${where(d)}${words(d.chosen_text)}`;
  if (d.state === 'maybe sent') {
    return `${panel('This may have been sent', mine ? `Home Base took it to send at ${timeOf(d.claimed_at)} and never heard back. Look in your sent messages, then say which it was. It is never sent again by itself.`
      : `${who} needs to check whether it went.`, 'is-warn')}${where(d)}${words(d.chosen_text)}
      ${err}${mine ? `${btn('was-sent', 'It was sent')}${btn('not-sent', 'It was not sent')}` : ''}`;
  }
  if (d.state === 'sending') return `${panel('Being sent now', `To ${to}. It can no longer be changed.`)}${where(d)}${words(d.chosen_text)}`;
  if (!open) return '';   // a closed task sends nothing
  if (d.state === 'approved') {
    const email = d.channel === 'email';
    const line = email ? 'It has not gone out yet. Home Base tries again when you open the app.' : 'Home Base can send email only, so send this one yourself, then mark the task done.';
    return `${panel('Approved', mine ? `At ${timeOf(d.approved_at)}. ${line}` : `By ${who}, at ${timeOf(d.approved_at)}.${email ? ` It has not gone out yet. Only ${who} can send it.` : ''}`)}${where(d)}${words(d.chosen_text)}
      ${err}${mine ? `${email ? btn('send-now', 'Send it now') : ''}<div class="task-more">${btn('unapprove', 'Take back my approval', 'btn-text')}</div>` : ''}`;
  }
  if (!mine) {
    return `${panel(`Waiting for ${who}`, `A message to ${to}. Only ${who} can approve it.`)}${where(d)}${words(d.chosen_text || d.approaches[0])}`;
  }

  const asked = d.state === 'redraft asked';
  const n = d.approaches.length;
  const byHand = d.approval_ran_out && d.channel !== 'email';   // Home Base never tried to send it, so it can't say it failed
  const top = asked ? panel('You asked for a change', `“${esc(d.feedback)}” A new draft comes with your next run.`)
    : byHand ? panel('Did you send this?', `You approved it over a day ago, to send to ${to} yourself. If you did, mark the task done. If not, approve it again, then send it.`)
    : panel('Ready for you', `${n === 1 ? 'A draft' : `${['', '', 'Two', 'Three'][n]} drafts`} to ${to} ${n === 1 ? 'is' : 'are'} ready below${d.edited_at ? `, last changed ${timeOf(d.edited_at)}` : ''}.${d.approval_ran_out ? ' You approved it over a day ago and it could not be sent. Read it again.' : ''}${d.send_note ? ` ${esc(d.send_note)}` : ''}`);
  const options = d.approaches.map((a, i) => (ui.editing && i === ui.pick ? '' : `
    <button class="draft-option${!ui.editing && i === ui.pick ? ' is-chosen' : ''}" id="${id(`pick-${i + 1}`)}" type="button" aria-pressed="${!ui.editing && i === ui.pick}"
      data-draft="${esc(d.id)}" data-draft-pick="${i}" ${busy}><span dir="auto">${esc(a)}</span>${!ui.editing && i === ui.pick ? icon('tick', { size: 22 }) : ''}</button>`)).join('');
  const editor = ui.editing ? `
    <label class="field-label draft-label" for="${id('text')}">Your words</label>
    <textarea class="field field-area draft-edit" id="${id('text')}" data-draft-text="${esc(d.id)}" dir="auto" rows="6" maxlength="${MAX_TEXT}">\n${esc(ui.text)}</textarea>`
    : `<div class="task-more">${btn('edit', 'Change the words', 'btn-text')}</div>`;
  const held = ui.holdUntil > now;
  // Home Base sends email only, so for the other channels "never sent here" would always be true and say nothing.
  const fresh = d.new_address && d.channel === 'email'
    ? panel('A new address', 'Home Base has never sent an email here for you. Check the address before you approve.', 'is-warn') : '';
  const twin = twinLine(d, all, meId);
  return `${top}${where(d)}${fresh}${twin ? panel('Two emails about this', twin, 'is-warn') : ''}
    <h2 class="draft-heading">${n > 1 ? 'Choose a reply' : 'The words'}</h2>
    ${options}${editor}${checkHtml(d.check, timeOf, now)}${err}
    ${btn('approve', 'Approve these exact words', 'btn-primary btn-wide', busy || (held ? 'disabled' : ''))}
    <p class="quiet-line task-quiet draft-quiet">${d.channel === 'email' ? 'Nothing is sent until you approve. Then it goes at once.' : 'Nothing is sent until you approve.'}</p>
    <textarea class="field field-area" id="${id('feedback')}" data-draft-feedback="${esc(d.id)}" rows="2" maxlength="${MAX_FEEDBACK}"
      aria-label="Tell me what to change" placeholder="Or tell me what to change">\n${esc(ui.feedback)}</textarea>
    ${btn('redraft', 'Ask for a new draft')}
    <div class="task-more">${btn('drop', 'Don’t send anything', 'btn-text')}</div>`;
}

export function renderDrafts({ drafts, uis, meId, timeOf, open = true, now = Date.now() }) {
  const html = drafts.map((d, i) => one(d, i + 1, { ui: uis[d.id] || newDraftUi(d), meId, timeOf, open, now, all: drafts }))
    .filter(Boolean).map((h) => `<section class="draft">${h}</section>`).join('');
  return html ? `<div class="drafts">${html}</div>` : '';
}

// Sample drafts, made up, on the preschool reply (s2).
export function sampleDrafts(look, now = Date.now()) {
  const at = (m) => new Date(now - m * 60000).toISOString();
  const base = { id: 'd1', item_id: 's2', channel: 'email', recipient_label: 'Preschool office', send_to: 'office@example.com', subject: 'Field trip on Friday',
    approaches: ['Yes, we will join, and the $12 fee is on its way.', 'Yes, we are coming. Let us know if a parent helper is needed.', 'No, we will miss this trip.'],
    chosen_text: null, version: 1, sends_as: 'p-zainab', sender_name: 'Zainab', approved_at: null, feedback: null, feedback_at: null,
    claimed_at: null, sent_at: null, send_note: null, state: 'waiting', created_at: at(90) };
  const chosen = { chosen_text: base.approaches[0], version: 2, approved_at: at(4) };
  switch (look) {
    case 'draft': return [base];
    case 'draft-new': return [{ ...base, new_address: true }];
    case 'draft-asked': return [{ ...base, state: 'redraft asked', feedback: 'Warmer, and ask what time the bus leaves.', feedback_at: at(3) }];
    case 'draft-approved': return [{ ...base, ...chosen, state: 'approved' }];
    case 'draft-maybe': return [{ ...base, ...chosen, state: 'maybe sent', claimed_at: at(40) }];
    case 'draft-sent': return [{ ...base, ...chosen, state: 'sent', claimed_at: at(3), sent_at: at(2) }];
    case 'draft-other': return [{ ...base, sends_as: 'p-hussain', sender_name: 'Hussain' }];
    default: return [];
  }
}
export const DRAFT_LOOKS = [['draft', 'Draft ready'], ['draft-new', 'Draft, new address'], ['draft-asked', 'Change asked'], ['draft-approved', 'Approved, stuck'],
  ['draft-maybe', 'Message maybe sent'], ['draft-sent', 'Message sent'], ['draft-other', 'Hussain’s draft']];
