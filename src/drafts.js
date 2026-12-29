// Drafts on a task (reference 2A; Stage 4c, rows H11, F3, F4, H20): pick one of up to three approaches, change the
// words, approve these exact words, or say what to change. Approving sends an email at once.
// Pure: no network. The rows come from drafts_shown, the taps are handled in app.js.
import { icon } from './icons.js';
import { esc } from './ui.js';
import { sensitiveNumberKind, sensitiveMessage } from './sensitive.js';
import { checkHtml } from './draft-check.js';
import { phoneApp, phoneLink, unseenLine, unanswered, beforeClosed, beforeTaken, beforeChanged } from './phone-send.js';

export const NEW_DRAFT_BUTTON = 'New draft';   // the press's name in fire_log; the fire function knows it
export const HOLD_MS = 3000;                 // a draft that changed under her finger cannot be approved at once
export const MAX_TEXT = 5000;
export const MAX_FEEDBACK = 1000;
const CHANNEL = { email: 'Email', slack: 'Slack', whatsapp: 'WhatsApp', text: 'Text message' };

// The other parent changed the words of this email (edit_draft_words). Then theirs come first, and what stood there before next.
export const reworded = (d) => !!d.words_by && d.words_by !== d.sends_as && !!d.chosen_text;
export const optionsOf = (d) => (reworded(d) ? [...new Set([d.chosen_text, d.words_before, ...d.approaches])] : d.approaches);

// What the screen holds for one draft: the pick, her words, her feedback. A new version starts afresh.
export function newDraftUi(d) {
  const all = optionsOf(d);
  const at = d.chosen_text ? all.indexOf(d.chosen_text) : 0;
  const text = d.chosen_text || all[0] || '';
  return { version: d.version, pick: Math.max(at, 0), text, before: text, editing: !!d.chosen_text && at < 0,
    feedback: '', working: '', error: '', holdUntil: 0 };
}
export function uiFor(ui, d, { showing = false, now = Date.now(), mine = true } = {}) {
  if (ui && (ui.version === d.version || ui.working)) return ui;   // being saved: the change is her own
  const next = newDraftUi(d);
  if (!mine) {   // the other parent's email: nothing to approve, so only words being typed matter. Saved after all: done.
    if (ui?.rewording && ui.text !== ui.before && ui.text !== d.chosen_text) {
      Object.assign(next, { rewording: true, editing: true, text: ui.text, before: ui.before, pick: -1, error: 'This draft changed just now. Read it below before you save your words.' });
    }
    return next;
  }
  if (ui && showing) { next.holdUntil = now + HOLD_MS; next.feedback = ui.feedback; next.error = 'This draft changed just now. Read it again before you approve.'; }
  // Words she was typing are hers: kept, under the new drafts (pick -1: none of those is chosen).
  if (ui && ui.editing && ui.text !== ui.before) Object.assign(next, { editing: true, text: ui.text, before: ui.before, pick: -1 });
  return next;
}

// Google refused the message itself, so the same words would be refused again: Claude is asked for new ones at once.
// Trouble with the sign-in or the connection is not about the words. New words always need a new approval.
export const REWRITE_START = 'Home Base could not send this as it was written.';
export const rewriteFor = (out) => (out.state === 'not sent' && /refused it \((400|413)\)|no longer has the conversation|could not write this as an email/.test(out.reason || '')
  ? `${REWRITE_START} ${out.reason} Write it again so that it can go.` : '');

export function textError(text, max, empty) {
  if (!text.trim()) return empty;
  if (text.length > max) return `That is ${text.length} characters; the most is ${max}.`;
  const kind = sensitiveNumberKind(text);
  return kind ? sensitiveMessage(kind) : '';
}

// Approved, and still here: sending got stuck. It is tried again when the app opens, for 24 hours; then it is asked again.
export const stuck = (drafts, meId) => (drafts || []).filter((d) => d.state === 'approved' && d.channel === 'email' && d.sends_as === meId);

// Approved, and sent from the parent's own phone: it waits for "it went" (Stage 10).
// After a day, or when the task was closed and is open again, it is still asked, not called "ready": it may have gone.
const canAsk = (d, items, today) => (items || []).some((i) => i.id === d.item_id && !['done', 'dropped'].includes(i.state) && !(i.state === 'later' && i.put_off_on === today));
export const toSendByHand = (drafts, meId, items, today) => (drafts || []).filter((d) => d.sends_as === meId && phoneApp(d.channel)
  && (d.state === 'approved' || (unanswered(d) && canAsk(d, items, today))));

// Today's line when something may have gone out: it needs the sender's eyes first.
export const maybeSent = (drafts, meId) => (drafts || []).filter((d) => d.state === 'maybe sent' && d.sends_as === meId);
export function draftLine(drafts, meId, items, today) {
  const n = maybeSent(drafts, meId).length;
  if (n) return n === 1 ? 'A message may have been sent. Tap to check.' : `${n} messages may have been sent. Tap to check.`;
  if (stuck(drafts, meId).length) return 'An approved email has not gone out yet. Tap to see.';
  return toSendByHand(drafts, meId, items, today).length ? 'Did your approved message go out? Tap to say.' : '';
}
// Waiting for this parent's yes, on a task still open and not put off today. It may not be on Today, and Telegram says it is ready.
export const readyFor = (drafts, meId, items, today) => (drafts || []).filter((d) => d.state === 'waiting' && d.sends_as === meId
  && !unanswered(d) && canAsk(d, items, today));
export function readyLine(ready) {
  if (!ready.length) return '';
  if (ready.length > 1) return `${ready.length} messages are ready for your yes. Tap to read one.`;
  return `${ready[0].channel === 'email' ? 'An email' : 'A message'} is ready for your yes. Tap to read it.`;
}
export const draftsOf = (drafts, itemId) => (drafts || []).filter((d) => d.item_id === itemId);
// Whether this parent still has something to decide on the task (then Mark done steps back to a quieter button).
export const needsMe = (drafts, itemId, meId) => draftsOf(drafts, itemId).some((d) => d.sends_as === meId
  && (['waiting', 'redraft asked', 'maybe sent'].includes(d.state) || (d.state === 'approved' && (d.channel === 'email' || phoneApp(d.channel)))));   // stuck, or not yet said to have gone: closing the task would end it

// Another email to the same address about the same task: sent, on its way, or waiting for the other parent. Two would reach
// the same person, so she is told before she approves. (The database keeps one live draft for each parent and address.)
export function twinLine(d, all, meId) {
  const phone = !!phoneApp(d.channel);   // a text and a WhatsApp message to one number reach the same person (bug B175)
  if (d.channel !== 'email' && !phone) return '';
  const same = (all || []).filter((o) => o.id !== d.id && o.item_id === d.item_id && (phone ? !!phoneApp(o.channel) : o.channel === 'email') && String(o.send_to).toLowerCase() === String(d.send_to).toLowerCase());
  const has = (...states) => same.filter((o) => states.includes(o.state)).pop();
  const who = (o) => (o.sends_as === meId ? 'You' : esc(o.sender_name));
  const [a, to] = phone ? ['a message', 'this number'] : ['an email', 'this address'];
  const gone = has('sent', 'sending'); const maybe = has('maybe sent') || (phone && same.filter((o) => o.state === 'approved' || unanswered(o)).pop()); const yes = !phone && has('approved');
  const waits = same.find((o) => (phone || o.sends_as !== meId) && ['waiting', 'redraft asked'].includes(o.state));
  if (gone) return `${who(gone)} already sent ${a} to ${to} about this. Read it on this screen first, so they don’t get two.`;
  if (maybe) return `${who(maybe)} may already have sent ${a} to ${to} about this. Find out first, so they don’t get two.`;
  if (yes) return `${who(yes)} already approved an email to this address about this, and it goes out soon. Read it on this screen first, so they don’t get two.`;
  if (waits && waits.sends_as === meId) return 'Another message to this number is waiting on this screen too. Send only one, so they don’t get two.';
  return waits ? `${who(waits)} has one waiting too, to the same ${phone ? 'number' : 'address'}. Decide together who sends, so they don’t get two.` : '';
}

// The words that went and the words that came, with a few around them. Long stretches that stayed the same are left out.
export function changedHtml(before, after) {
  const cut = (t) => t.match(/\s*\S+\s*/g) || [];
  const a = cut(before); const b = cut(after);
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s += 1;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e += 1;
  const x = a.slice(s, a.length - e); const y = b.slice(s, b.length - e);
  const parts = [];
  const add = (kind, t) => { const last = parts[parts.length - 1]; if (last?.kind === kind) last.t.push(t); else parts.push({ kind, t: [t] }); };
  a.slice(0, s).forEach((t) => add('', t));
  if (x.length * y.length > 1000000) { x.forEach((t) => add('del', t)); y.forEach((t) => add('ins', t)); } else {
    const n = y.length + 1; const len = new Uint16Array((x.length + 1) * n);
    for (let i = x.length - 1; i >= 0; i -= 1) for (let j = y.length - 1; j >= 0; j -= 1) len[i * n + j] = x[i] === y[j] ? len[(i + 1) * n + j + 1] + 1 : Math.max(len[(i + 1) * n + j], len[i * n + j + 1]);
    let i = 0; let j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { add('', x[i]); i += 1; j += 1; }
      else if (i < x.length && (j >= y.length || len[(i + 1) * n + j] >= len[i * n + j + 1])) { add('del', x[i]); i += 1; }
      else { add('ins', y[j]); j += 1; }
    }
  }
  a.slice(a.length - e).forEach((t) => add('', t));
  return parts.map(({ kind, t }, k) => {
    if (kind) { const w = t.join(''); const end = w.match(/\s*$/)[0]; return `<${kind}>${esc(w.slice(0, w.length - end.length))}</${kind}>${end || (k < parts.length - 1 ? ' ' : '')}`; }
    if (t.length <= 14) return esc(t.join(''));
    const head = k ? t.slice(0, 6).join('') : ''; const tail = k < parts.length - 1 ? t.slice(-6).join('') : '';
    return `${esc(head)}…${esc(tail)}`;
  }).join('');
}

// What a tap on a draft is answered with. d: the draft as it was before the tap.
const SAID = { went: 'Noted: it went.', 'not-gone': 'Noted: it didn’t go. It waits for your yes again.', 'as-text': 'Now a text to the same number. Read it, then approve.',
  unapprove: 'Your approval is taken back. Nothing is sent.', redraft: 'Asked. A new draft comes with your next run.',
  drop: 'Nothing will be sent.', 'was-sent': 'Noted: it was sent.', 'not-sent': 'Noted: it was not sent. Approve it again to try once more.' };
export const draftSaid = (what, d) => (what === 'as-text' && (d.state === 'approved' || unanswered(d)) ? 'Now a text to the same number. If the WhatsApp message already went, tap “Don’t send anything”.' : SAID[what]);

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

function one(d, k, { ui, meId, timeOf, open, now, reads, all }) {
  const app = phoneApp(d.channel);   // Messages or WhatsApp: it goes out from the parent's own phone
  const mine = d.sends_as === meId;
  const id = (s) => `draft-${k}-${s}`;
  const busy = ui.working ? 'disabled' : '';
  const btn = (act, label, cls = 'btn-secondary btn-wide', off = busy) =>
    `<button class="${cls}" id="${id(act)}" type="button" data-draft="${esc(d.id)}" data-draft-do="${act}" ${off}>${ui.working === act ? `${spin}${act === 'approve' && d.channel === 'email' || act === 'send-now' ? 'Sending' : 'Saving'}` : label}</button>`;
  const err = ui.error ? `<p class="field-error draft-error" id="${id('error')}" role="alert">${esc(ui.error)}</p>` : '';
  const who = esc(d.sender_name);
  const to = esc(d.recipient_label);
  const asText = d.channel === 'whatsapp' ? `<div class="task-more">${btn('as-text', 'Send as a text instead', 'btn-text')}</div>` : '';

  // The other parent's email: its words can be changed, never approved.
  const typed = () => `
    <label class="field-label draft-label" for="${id('text')}">Your words</label>
    <textarea class="field field-area draft-edit" id="${id('text')}" data-draft-text="${esc(d.id)}" dir="auto" rows="6" maxlength="${MAX_TEXT}">\n${esc(ui.text)}</textarea>`;
  const reword = () => {
    const choose = !d.chosen_text && d.approaches.length > 1;
    if (!ui.rewording) {
      return `${choose ? `<h2 class="draft-heading">${who} chooses one of these</h2>${d.approaches.map((a, i) => pickBtn(a, i)).join('')}` : words(d.chosen_text || d.approaches[0])}
      ${err}<div class="task-more">${btn('reword', choose ? 'Change the marked one' : 'Change the words', 'btn-text')}</div>`;
    }
    return `${ui.pick < 0 ? words(d.chosen_text || d.approaches[0]) : ''}${typed()}${err}
      ${btn('reword-save', 'Save the words', 'btn-primary btn-wide')}
      <p class="quiet-line task-quiet draft-quiet">${d.state === 'approved' ? `This ends ${who}’s approval. ` : ''}Nothing is sent until ${who} has read and approved your words.</p>
      <div class="task-more">${btn('reword-stop', 'Leave it as it was', 'btn-text')}</div>`;
  };
  const pickBtn = (a, i) => `
    <button class="draft-option${!ui.editing && i === ui.pick ? ' is-chosen' : ''}" id="${id(`pick-${i + 1}`)}" type="button" aria-pressed="${!ui.editing && i === ui.pick}"
      data-draft="${esc(d.id)}" data-draft-pick="${i}" ${busy}><span dir="auto">${esc(a)}</span>${!ui.editing && i === ui.pick ? icon('tick', { size: 22 }) : ''}</button>`;

  if (d.state === 'sent' && /changed after that\.$/.test(d.send_note || '')) return `${panel('Sent', `To ${to}. ${mine ? 'You' : who} said so at ${timeOf(d.sent_at)}. The message was changed after that, so the words that went are not shown here.`)}${where(d)}`;
  if (d.state === 'sent') return `${panel('Sent', app ? `To ${to}. ${mine ? 'You' : who} said so at ${timeOf(d.sent_at)}.` : `To ${to}, at ${timeOf(d.sent_at)}.${d.channel === 'email' ? ` If the address turns out to be wrong, the notice comes to ${mine ? 'your' : `${who}’s`} own email, not here.` : ''}`)}${where(d)}${words(d.chosen_text)}`;
  if (d.state === 'maybe sent') {
    return `${panel('This may have been sent', mine ? `Home Base took it to send at ${timeOf(d.claimed_at)} and never heard back. Look in your sent messages, then say which it was. It is never sent again by itself.`
      : `${who} needs to check whether it went.`, 'is-warn')}${where(d)}${words(d.chosen_text)}
      ${err}${mine ? `${btn('was-sent', 'It was sent')}${btn('not-sent', 'It was not sent')}` : ''}`;
  }
  if (d.state === 'sending') return `${panel('Being sent now', `To ${to}. It can no longer be changed.`)}${where(d)}${words(d.chosen_text)}`;
  if (!open) return '';   // a closed task sends nothing
  if (d.state === 'approved') {
    const email = d.channel === 'email';
    if (app && mine) {
      return `${panel('Approved. Did it go?', `Press Send in ${app}. Home Base can’t see whether you did, so say it here. If nothing opened, open this task on your phone, or copy the words.`)}${where(d)}${words(d.chosen_text)}
      ${err}${btn('went', 'Yes, it went', 'btn-primary btn-wide')}
      <div class="task-more"><a class="btn-text" id="${id('open')}" href="${esc(phoneLink(d))}" rel="noopener">Open ${app} again</a></div>
      <div class="task-more">${btn('copy', 'Copy the words', 'btn-text')}</div>
      ${asText}<div class="task-more">${btn('not-gone', 'No, take back my approval', 'btn-text')}</div>`;
    }
    const line = email ? 'It has not gone out yet. Home Base tries again when you open the app.' : 'Home Base can send email only, so send this one yourself, then mark the task done.';
    return `${panel('Approved', mine ? `At ${timeOf(d.approved_at)}. ${line}` : `By ${who}, at ${timeOf(d.approved_at)}.${app ? ` It goes from ${who}’s own phone, and ${who} has not said yet whether it went.` : email ? ` It has not gone out yet. Only ${who} can send it.` : ''}`)}${where(d)}${!mine && email ? reword() : words(d.chosen_text)}
      ${mine ? err : ''}${mine ? `${email ? btn('send-now', 'Send it now') : ''}<div class="task-more">${btn('unapprove', 'Take back my approval', 'btn-text')}</div>` : ''}`;
  }
  if (!mine) {
    const asks = d.state === 'redraft asked';
    const yours = reworded(d) ? ` You changed the words at ${timeOf(d.words_at)}.` : '';
    const top = beforeChanged(d) ? panel('Earlier words may have been sent', `${who} approved this message to ${to} before it was changed, and has not said whether it went. These are the new words.`, 'is-warn') : unanswered(d) ? panel('It may have been sent', `${who} approved this message to ${to} and has not said whether it went.`)
      : panel(`Waiting for ${who}`, `A message to ${to}. Only ${who} can approve it.${yours}${asks ? ` ${who} asked for a new draft.` : ''}`);
    if (d.channel !== 'email' || asks) return `${top}${where(d)}${words(d.chosen_text || d.approaches[0])}${ui.rewording ? `${err}${typed()}` : ''}`;
    return `${top}${where(d)}${reword()}`;
  }

  const asked = d.state === 'redraft asked';
  const n = d.approaches.length;
  const theirs = reworded(d); const other = esc(d.words_by_name || 'The other parent');
  const changed = !!app && beforeChanged(d);
  const taken = !!app && beforeTaken(d);
  const closed = !!app && beforeClosed(d);   // and it is open again (bug B172)
  const byHand = (d.approval_ran_out && d.channel !== 'email') || closed || taken || changed;   // Home Base never tried to send it, so it can't say it failed
  const top = asked && d.feedback.startsWith(REWRITE_START) ? panel('Being written again', `${esc(d.feedback)} You approve the new words before they go.`)
    : asked ? panel('You asked for a change', `“${esc(d.feedback)}” A new draft comes with your next run.`)
    : changed ? panel('Did you send the earlier words?', `You approved this message to ${to}, and then it was changed. If you pressed Send before that, the earlier words already went. Say so here before you approve the new ones.`, 'is-warn')
    : byHand ? panel('Did you send this?', `You approved it ${taken ? 'before the approval was taken back' : closed && !d.approval_ran_out ? 'before the task was closed' : 'over a day ago'}, to send to ${to} yourself. ${app ? 'Home Base can’t see whether you did.' : 'If you did, mark the task done. If not, approve it again, then send it.'}`)
    : theirs ? panel(`${other} changed the words`, `At ${timeOf(d.words_at)}. Read the new words before you approve. Any yes you gave earlier no longer counts.${d.send_note ? ` ${esc(d.send_note)}` : ''}`)
    : panel('Ready for you', `${n === 1 ? 'A draft' : `${['', '', 'Two', 'Three'][n]} drafts`} to ${to} ${n === 1 ? 'is' : 'are'} ready below${d.edited_at ? `, last changed ${timeOf(d.edited_at)}` : ''}.${d.approval_ran_out ? ' You approved it over a day ago and it could not be sent. Read it again.' : ''}${d.send_note ? ` ${esc(d.send_note)}` : ''}`);
  const over = (i) => (!theirs ? '' : i === 0 ? `${other}’s words` : i === 1 ? 'Before the change' : i === 2 ? 'Other drafts' : '');
  const options = optionsOf(d).map((a, i) => (ui.editing && i === ui.pick ? '' : `${over(i) ? `<h2 class="draft-heading">${over(i)}</h2>` : ''}${pickBtn(a, i)}`)).join('');
  const editor = ui.editing ? `
    <label class="field-label draft-label" for="${id('text')}">Your words</label>
    <textarea class="field field-area draft-edit" id="${id('text')}" data-draft-text="${esc(d.id)}" dir="auto" rows="6" maxlength="${MAX_TEXT}">\n${esc(ui.text)}</textarea>`
    : `<div class="task-more">${btn('edit', 'Change the words', 'btn-text')}</div>`;
  const held = ui.holdUntil > now;
  // Known only for what goes through Home Base: email, and what the parent said went from the phone.
  const fresh = !d.new_address ? '' : d.channel === 'email'
    ? panel('A new address', 'Home Base has never sent an email here for you. Check the address before you approve.', 'is-warn')
    : app ? panel('A new number', `You have not sent ${d.channel === 'text' ? 'a text' : 'a WhatsApp message'} here through Home Base before. Check the number before you approve.`, 'is-warn') : '';
  const twin = twinLine(d, all, meId);
  return `${top}${byHand && app ? `${btn('went', 'Yes, I sent it')}${btn('not-gone', 'No, I didn’t send it')}` : ''}${where(d)}${fresh}${twin ? panel(app ? 'Two messages about this' : 'Two emails about this', twin, 'is-warn') : ''}
    ${theirs ? `<h2 class="draft-heading">What changed: crossed out is gone, shaded is new</h2><p class="draft-words" dir="auto">${changedHtml(d.words_before, d.chosen_text)}</p>` : `<h2 class="draft-heading">${n > 1 ? 'Choose a reply' : 'The words'}</h2>`}
    ${options}${editor}${checkHtml(d.check, timeOf, now)}${app ? `<p class="quiet-line task-quiet draft-quiet draft-unseen">${esc(unseenLine(d.channel, reads, timeOf))}</p>` : ''}${err}
    ${btn('approve', app ? `Approve and open ${app}` : 'Approve these exact words', 'btn-primary btn-wide', busy || (held ? 'disabled' : ''))}
    <p class="quiet-line task-quiet draft-quiet">${d.channel === 'email' ? 'Nothing is sent until you approve. Then it goes at once.' : app ? `${app} opens with these exact words. You press Send there.` : 'Nothing is sent until you approve.'}</p>
    ${asText}
    <textarea class="field field-area" id="${id('feedback')}" data-draft-feedback="${esc(d.id)}" rows="2" maxlength="${MAX_FEEDBACK}"
      aria-label="Tell me what to change" placeholder="Or tell me what to change">\n${esc(ui.feedback)}</textarea>
    ${btn('redraft', 'Ask for a new draft')}
    <div class="task-more">${btn('drop', 'Don’t send anything', 'btn-text')}</div>`;
}

export function renderDrafts({ drafts, uis, meId, timeOf, open = true, now = Date.now(), reads = null }) {
  const html = drafts.map((d, i) => one(d, i + 1, { ui: uis[d.id] || newDraftUi(d), meId, timeOf, open, now, reads, all: drafts }))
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
  const text = { channel: 'text', recipient_label: 'Example teacher', send_to: '+15555550142', subject: null };
  const chosen = { chosen_text: base.approaches[0], version: 2, approved_at: at(4) };
  switch (look) {
    case 'draft': return [base];
    case 'draft-new': return [{ ...base, new_address: true }];
    case 'draft-asked': return [{ ...base, state: 'redraft asked', feedback: 'Warmer, and ask what time the bus leaves.', feedback_at: at(3) }];
    case 'draft-approved': return [{ ...base, ...chosen, state: 'approved' }];
    case 'draft-maybe': return [{ ...base, ...chosen, state: 'maybe sent', claimed_at: at(40) }];
    case 'draft-sent': return [{ ...base, ...chosen, state: 'sent', claimed_at: at(3), sent_at: at(2) }];
    case 'draft-text': return [{ ...base, ...text }];
    case 'draft-text-approved': return [{ ...base, ...text, ...chosen, state: 'approved' }];
    case 'draft-whatsapp': return [{ ...base, new_address: true, ...text, channel: 'whatsapp' }];
    case 'draft-other': return [{ ...base, sends_as: 'p-hussain', sender_name: 'Hussain' }];
    case 'draft-reworded': return [{ ...base, chosen_text: 'Yes, we will join, and Hussain will bring the $12 fee on Thursday.', version: 2, words_by: 'p-hussain', words_by_name: 'Hussain', words_before: base.approaches[0], words_at: at(6) }];
    default: return [];
  }
}
export const DRAFT_LOOKS = [['draft', 'Draft ready'], ['draft-new', 'Draft, new address'], ['draft-asked', 'Change asked'], ['draft-approved', 'Approved, stuck'],
  ['draft-maybe', 'Message maybe sent'], ['draft-sent', 'Message sent'], ['draft-other', 'Hussain’s draft'], ['draft-reworded', 'Words changed by Hussain'],
  ['draft-text', 'Text ready'], ['draft-text-approved', 'Text approved'], ['draft-whatsapp', 'WhatsApp ready']];
