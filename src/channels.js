// WhatsApp and texts, under More (Stage 10). PROPOSAL for chat and the parents, not approved; buttons kept plain on purpose.
//   - Your Mac: linked or not, a one-time code (8 characters, 10 minutes), Remove (asked twice).
//   - For each of the two: on or off, which chats may be read, and Switch on once a real test on the Mac has passed.
// Everything here is the signed-in parent's own; the other parent's choices are never shown.
// c is newChannels(); c.data is public.message_settings() or null when the database does not have it yet (then the row in
// More is hidden). What is typed stays in c.typed until it is saved, so a quiet re-read never loses it.
import { esc, header } from './ui.js';

const NAME = { whatsapp: 'WhatsApp', text: 'Texts' };
// Someone whose number WhatsApp hides can't be matched to a list, so the reader leaves them out (read_messages.py, wanted).
const HIDDEN = { only: 'Those people can’t be chosen, so they are not read.', all: 'While anyone is listed here, those people are not read either.' };
const CHOICES = [['none', 'None'], ['only', 'Only some'], ['all', 'All']];
const NY = { timeZone: 'America/New_York' };
const when = (iso) => new Intl.DateTimeFormat('en-US', { ...NY, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
const clock = (iso) => new Intl.DateTimeFormat('en-US', { ...NY, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);

export const newChannels = () => ({ data: null, typed: {}, code: null, asking: false, working: '', error: {} });

// What the screen shows for one channel: what was typed or picked, else what is saved.
function shown(c, ch) {
  const t = c.typed[ch.channel] || {};
  return { chats: t.chats ?? ch.chats, only: t.only ?? ch.only.join('\n'), skip: t.skip ?? ch.skip.join('\n') };
}
function changed(ch, s) {
  const was = (a) => a.join('\n');
  return s.chats !== ch.chats || (s.chats === 'only' && was(lines(s.only)) !== was(ch.only))
    || (s.chats !== 'none' && was(lines(s.skip)) !== was(ch.skip));
}

const button = (c, id, label, busy, kind = 'btn-primary btn-wide') =>
  `<button class="${kind}" id="${id}" type="button" ${c.working ? 'disabled' : ''}>${c.working === id ? busy : label}</button>`;
const problem = (c, where) => (c.error[where] ? `<p class="field-error" id="ch-error-${where}" role="alert">${esc(c.error[where])}</p>` : '');

function macPanel(c, now) {
  const m = c.data.mac;
  const code = c.code && new Date(c.code.expires_at) > now ? c.code : null;
  let body;
  if (code) {
    body = `<p class="run-line">Type this code on the Mac, when the setup there asks for it:</p>
      <p class="tg-code" id="ch-code">${esc(`${code.code.slice(0, 4)}-${code.code.slice(4)}`)}</p>
      <p class="run-count">Works once, until ${esc(clock(code.expires_at))}.${m ? ' It replaces the Mac linked now.' : ''}</p>
      ${button(c, 'ch-mac-check', 'I typed it: check', 'Checking')}`;
  } else if (m && c.asking) {
    body = `<p class="run-line" id="ch-mac-ask">Remove this Mac? It stops reading your messages and sending your texts at once.</p>
      <div class="card-actions card-actions-2">
        ${button(c, 'ch-mac-keep', 'Keep it', 'Keep it', 'btn-secondary btn-small')}
        ${button(c, 'ch-mac-remove', 'Yes, remove', 'Removing', 'btn-primary btn-small')}
      </div>`;
  } else if (m) {
    body = `<p class="run-line" id="ch-mac-line">${esc(m.label)}, linked ${esc(when(m.linked_at))}.${m.seen_at ? ` Last heard from ${esc(when(m.seen_at))}.` : ''}</p>
      ${m.problem ? `<p class="run-line" id="ch-mac-problem"><strong>${esc(m.problem)}</strong></p>` : ''}
      ${button(c, 'ch-mac-ask-remove', 'Remove this Mac', '', 'btn-text')}`;
  } else {
    body = `<p class="run-line" id="ch-mac-line">Your messages are read on your own Mac, never from your phone.</p>
      ${button(c, 'ch-mac-code', 'Get a code for the Mac', 'Making a code')}`;
  }
  return `<section class="run-panel" id="ch-mac" aria-labelledby="ch-mac-title">
      <div class="run-status"><h2 class="run-title" id="ch-mac-title">Your Mac</h2>
        <span class="tag ${m ? 'tag-done' : 'tag-sand'}" id="ch-mac-tag">${m ? 'Linked' : 'Not linked'}</span></div>
      ${body}${problem(c, 'mac')}
    </section>`;
}

function chatsPanel(c, ch) {
  const k = ch.channel;
  const s = shown(c, ch);
  const edit = changed(ch, s);
  const box = (id, label, hint) => `
      <label class="field-label" for="ch-${k}-box-${id}">${label}</label>
      <textarea class="field field-area" id="ch-${k}-box-${id}" data-ch="${k}" data-ch-box="${id}" rows="3" placeholder="${hint}">${esc(s[id])}</textarea>`;
  const state = ch.on
    ? (ch.problem ? `<strong>${esc(ch.problem)}</strong>` : ch.last_good_read ? `Last read ${esc(when(ch.last_good_read))}.` : 'On. Not read yet.')
    : ch.chats === 'none' || ch.test ? 'Off. Nothing is read.' : 'Off until a real test on your Mac has passed.';
  const test = !ch.on && ch.test && ch.chats !== 'none' && !edit ? `
      <div id="ch-${k}-test">
        ${ch.test.confirmed ? '<p class="run-line">It was on before, and its test still counts.</p>' : `<p class="run-line"><strong>The test passed ${esc(when(ch.test.tested_at))}.</strong></p>
        <p class="run-line">On your phone, check that the test message still shows as unread. If it does, switch this on.</p>`}
        ${button(c, `ch-${k}-on`, 'Switch on', 'Switching on')}
      </div>` : '';
  return `<section class="run-panel" id="ch-${k}" aria-labelledby="ch-${k}-title">
      <div class="run-status"><h2 class="run-title" id="ch-${k}-title">${NAME[k]}</h2>
        <span class="tag ${ch.on ? 'tag-done' : 'tag-sand'}" id="ch-${k}-tag">${ch.on ? 'On' : 'Off'}</span></div>
      <p class="run-line" id="ch-${k}-state">${state}</p>
      ${test}
      <p class="field-label ch-ask" id="ch-${k}-ask">Which chats may Home Base read?</p>
      <div class="chip-wrap" role="group" aria-labelledby="ch-${k}-ask">
        ${CHOICES.map(([v, l]) => `<button class="chip" id="ch-${k}-${v}" type="button" data-ch="${k}" data-ch-pick="${v}" aria-pressed="${s.chats === v}">${l}</button>`).join('')}
      </div>
      ${s.chats === 'only' ? box('only', 'Read only these', 'A group’s name or a person’s number, one on each line') : ''}
      ${s.chats !== 'none' ? box('skip', 'Never read these', 'A group’s name or a person’s number, one on each line') : ''}
      ${s.chats !== 'none' ? `<p class="run-count" id="ch-${k}-how">Put a person by number: anyone can change the name they show. To name a number, write: Name, number</p>` : ''}
      ${s.chats !== 'none' ? `<p class="run-count" id="ch-${k}-groups">“Never read these” leaves out whole chats. If a person listed there writes in a group that is read, that message is still read.</p>` : ''}
      ${k === 'whatsapp' && HIDDEN[s.chats] ? `<p class="run-count" id="ch-${k}-hidden">WhatsApp hides some people’s numbers. ${HIDDEN[s.chats]}</p>` : ''}
      ${edit && s.chats === 'none' && ch.on ? `<p class="run-line" id="ch-${k}-warn">Saving this switches ${NAME[k]} off.</p>` : ''}
      ${edit ? button(c, `ch-${k}-save`, 'Save', 'Saving') : ''}${problem(c, k)}
    </section>`;
}

export function renderChannels(c, now = new Date()) {
  return `${header({ id: 'channels', title: 'WhatsApp and texts', back: 'More' })}
    ${c.data ? `${macPanel(c, now)}${c.data.channels.map((ch) => chatsPanel(c, ch)).join('')}`
      : '<p class="quiet-line">This could not be read. Try again in a moment.</p>'}`;
}

// ---------- Taps and typing. app.js hands these over; true means it was ours. ----------
// api: the real calls (data.js) or sampleApi. draw: draws the screen again. say: the small message at the bottom.

// Typing redraws only when Save has to appear or go, and puts the cursor back.
export function channelsInput(c, el, draw) {
  const k = el.dataset?.ch;
  if (!k || !el.dataset.chBox || !c.data) return false;
  const ch = c.data.channels.find((x) => x.channel === k);
  const before = changed(ch, shown(c, ch));
  c.typed[k] = { ...c.typed[k], [el.dataset.chBox]: el.value };
  if (changed(ch, shown(c, ch)) !== before) {
    const at = el.selectionStart;
    draw();
    const again = document.getElementById(el.id);
    again?.focus(); again?.setSelectionRange(at, at);
  }
  return true;
}

export function channelsTap(c, b, { api, draw, say }) {
  if (!b.id.startsWith('ch-')) return false;
  if (!c.data || c.working) return true;
  const k = b.dataset.ch;
  if (b.dataset.chPick) { c.typed[k] = { ...c.typed[k], chats: b.dataset.chPick }; delete c.error[k]; draw(); return true; }
  if (b.id === 'ch-mac-ask-remove') { c.asking = true; draw(); return true; }
  if (b.id === 'ch-mac-keep') { c.asking = false; draw(); return true; }

  const [, where, what] = b.id.split('-');
  const ch = c.data.channels.find((x) => x.channel === where);
  const s = ch && shown(c, ch);
  if (what === 'save' && s.chats === 'only' && !lines(s.only).length) { c.error[where] = 'Name at least one chat to read.'; draw(); return true; }
  const jobs = {
    code: async () => { c.code = await api.macCode(); },
    check: async () => { c.data = await api.loadChannels(); return linkedNow(c) ? 'The Mac is linked.' : Promise.reject(new Error('Not linked yet. Type the code on the Mac first.')); },
    remove: async () => { await api.removeMac(); c.asking = false; return 'The Mac is removed.'; },
    save: async () => { await api.saveChats(where, s.chats, lines(s.only), lines(s.skip)); delete c.typed[where]; return 'Saved.'; },
    on: async () => { await api.switchOnChannel(ch.test.id); return `${NAME[where]} ${where === 'text' ? 'are' : 'is'} on.`; },
  };
  if (!jobs[what]) return true;
  const linkedBefore = c.data.mac?.linked_at;
  const linkedNow = (x) => !!x.data.mac && x.data.mac.linked_at !== linkedBefore;
  c.working = b.id; c.error = {}; draw();
  jobs[what]().then(async (words) => {
    if (what !== 'code') {
      if (what === 'check') c.code = null;
      c.data = await api.loadChannels();
    }
    if (words) say(words);
  }).catch(async (err) => {
    if (api.noAnswer?.(err)) {   // given up on after 45 seconds: it may be saved, so look, and say no more than that
      c.error[where] = 'No answer yet, so it may or may not be saved. Home Base is looking again now.'; draw();
      const now = await api.loadChannels().catch(() => null);
      if (now) { c.data = now; c.error[where] = 'There was no answer. Here is how it stands now.'; }
      return;
    }
    const own = /^(Name at least|Write one chat|That is more|That test is more|Not linked yet|Refused)/.test(err?.message || '');
    c.error[where] = own ? err.message : 'That didn’t work. Try again.';
  }).finally(() => { c.working = ''; draw(); });
  return true;
}

// ---------- Sample ----------

export const CHANNEL_LOOKS = [
  { id: 'channels', label: 'Chats: not set up' },
  { id: 'channels-test', label: 'Chats: test passed' },
  { id: 'channels-on', label: 'Chats: on' },
  { id: 'channels-problem', label: 'Chats: a problem' },
];

export function sampleChannels(look, now = Date.now()) {
  const ago = (min) => new Date(now - min * 60000).toISOString();
  const off = (channel) => ({ channel, on: false, chats: 'none', only: [], skip: [], last_good_read: null, problem: null, test: null });
  const c = newChannels();
  const data = { mac: null, channels: [off('whatsapp'), off('text')] };
  if (look !== 'channels') {
    data.mac = { label: 'Example Mac', linked_at: ago(2900), seen_at: ago(4), problem: null };
    Object.assign(data.channels[0], { chats: 'only', only: ['Example class chat', 'Example friend, +1 555 555 0142'], skip: [], test: { id: 1, tested_at: ago(20) } });
  }
  if (look === 'channels-on' || look === 'channels-problem') {
    Object.assign(data.channels[0], { on: true, test: null, last_good_read: ago(75) });
    Object.assign(data.channels[1], { on: true, chats: 'all', skip: ['Example loud chat'], last_good_read: ago(74) });
  }
  if (look === 'channels-problem') {
    data.mac.problem = 'Messages is not open on this Mac.';
    data.channels[0].problem = 'WhatsApp asked to sign in again on the Mac.';
  }
  c.data = data;
  return c;
}

// Stands in for the database in the sample. Nothing leaves the page.
export function sampleApi(c) {
  const wait = (v) => new Promise((ok) => { setTimeout(() => ok(v), 250); });
  const d = c.data;
  const of = (k) => d.channels.find((x) => x.channel === k);
  return {
    loadChannels: () => { if (c.code) d.mac = { label: 'This Mac', linked_at: new Date().toISOString(), seen_at: null, problem: null }; return wait(d); },
    macCode: () => wait({ code: 'ABCD2345', expires_at: new Date(Date.now() + 600000).toISOString() }),
    removeMac: () => { d.mac = null; return wait(); },
    saveChats: (k, chats, only, skip) => { Object.assign(of(k), { chats, only, skip }, chats === 'none' ? { on: false } : {}); return wait(); },
    switchOnChannel: (id) => { Object.assign(d.channels.find((x) => x.test?.id === id), { on: true, test: null }); return wait(); },
  };
}
