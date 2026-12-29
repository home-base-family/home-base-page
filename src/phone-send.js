// Texts and WhatsApp go out from the parent's own phone (Stage 10): approving opens the app with the words
// filled in, and the parent presses Send there. Home Base never sees that press.
// Not tried on a real phone yet: Apple describes only the number in a text link, and WhatsApp only the words in its own scheme.
const APPS = { text: 'Messages', whatsapp: 'WhatsApp' };
export const phoneApp = (channel) => APPS[channel] || '';

// The link a parent taps. The number is checked again here: a link is built from nothing else.
// Always the app's own scheme, never wa.me: that is a web address, and would carry the number and the words to a website and into
// the browser's history.
export function phoneLink(d) {
  if (!phoneApp(d.channel) || !/^\+[0-9]{8,15}$/.test(d.send_to || '')) return '';
  const words = encodeURIComponent(d.chosen_text || '');
  if (d.channel === 'text') return `sms:${d.send_to}&body=${words}`;   // iPhone and Mac; Android wants ?body=
  return `whatsapp://send?phone=${d.send_to.slice(1)}&text=${words}`;
}

// Approved over a day ago, or before the task was closed, and never answered for: it may have gone, so the parent is asked, not shown a new draft.
export const beforeClosed = (d) => /^You approved this before the task was closed/.test(d.send_note || '');
// Its words were changed after the approval, by someone other than the sender: the earlier ones may have gone.
export const beforeChanged = (d) => /^You approved this before it was changed/.test(d.send_note || '');
export const beforeTaken = (d) => /^You approved this before the approval was taken back/.test(d.send_note || '');   // by someone other than the sender
export const unanswered = (d) => !!phoneApp(d.channel) && d.state === 'waiting' && !!(d.approval_ran_out || beforeClosed(d) || beforeTaken(d) || beforeChanged(d));

// "Yes, I sent it" said late closes the draft, with a note. It did go, so it is shown as sent, to both parents. rows: read apart from the
// others, perhaps twice; each is taken once.
export function withSaidLate(drafts, rows) {
  const late = (rows || []).filter((d) => d.dropped_at && /^The sender says it went out by hand\./.test(d.send_note || '') && !drafts.some((x) => x.id === d.id));
  return late.length ? [...drafts, ...late.map((d) => ({ ...d, state: 'sent', sent_at: d.dropped_at }))].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))) : drafts;
}

// Straight after approving. The app's own scheme leaves Home Base open behind it.
export function openOnPhone(d, doc = document) {
  const href = phoneLink(d);
  if (!href) return;
  const a = Object.assign(doc.createElement('a'), { href, hidden: true });
  a.dataset.phoneSend = '';
  doc.body.append(a);
  a.click();
  a.remove();
}

// What Home Base knows about the parent having answered already. reads: the channels of message_settings, or null without a Mac.
// Never "not sent": it can only say how far it has looked.
export function unseenLine(channel, reads, timeOf) {
  const what = channel === 'text' ? 'texts' : 'WhatsApp';
  const c = (reads || []).find((x) => x.channel === channel);
  return c?.on && c.last_good_read ? `Your ${what} ${channel === 'text' ? 'were' : 'was'} last read ${timeOf(c.last_good_read)}. Home Base can’t see anything you sent after that.`
    : `Home Base can’t see your ${what}. Check that you haven’t already answered.`;
}
