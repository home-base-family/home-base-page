// Threads (reference 2C), with the "Do it now" button on top for Stage 4a.
// The button starts my own Claude run (fire function); its state comes from
// presses_shown. Below it the three threads: real cards from thread_cards.
// A parent changes cards only in their own thread or Shared; posting is open
// (migration 16). Done cards fold away under one line.
import { emptyOrnament } from './ornaments/empty.js';
import { esc, header, quietState } from './ui.js';
import { sensitiveNumberKind, sensitiveMessage } from './sensitive.js';

const TAG = {
  'asked': ['Asked', 'tag-sand'],
  'picked up': ['Picked up', 'tag-sand'],
  'done': ['Done', 'tag-done'],
  'stuck': ['Stuck', 'tag-overdue'],
};

// The moves a card offers, from its state.
const MOVES = {
  'asked': [['picked up', 'Picked up'], ['done', 'Done'], ['stuck', 'Stuck']],
  'picked up': [['done', 'Done'], ['stuck', 'Stuck']],
  'stuck': [['picked up', 'Picked up'], ['done', 'Done']],
  'done': [['asked', 'Not done']],
};

export const MAX_CARD = 2000;

// The number rule (H21) before anything is sent; the database applies it too.
export function cardTextError(text) {
  const t = String(text || '').trim();
  if (t.length > MAX_CARD) return `At most ${MAX_CARD} characters.`;
  const kind = sensitiveNumberKind(t);
  return kind ? sensitiveMessage(kind) : '';
}

function fromLine(c, me, other) {
  const mine = c.author_person === me.space;
  const who = mine ? 'Your' : `${other.name}’s`;
  if (c.author_via === 'run') return `${who} run`;
  if (c.author_via === 'claude') return `${who} Claude`;
  if (c.author_via === 'duet') return `${who} Duet`;
  return mine ? 'You' : other.name;
}

function runPanel({ press, wait, runsToday, run }) {
  const busy = run.working;
  const label = busy ? '<span class="spinner" aria-hidden="true"></span>Starting'
    : wait > 0 ? `Try again in ${wait}s` : 'Do it now';
  const status = press ? `
      <div class="run-status" id="run-status" data-run-state="${press.key}">
        <span class="tag ${press.cls}" id="run-status-tag">${esc(press.tag)}</span>
        <p class="run-line" id="run-status-line">${esc(press.line)}</p>
      </div>
      ${press.url ? `<a class="btn-text run-open" id="run-open" href="${esc(press.url)}" target="_blank" rel="noopener">Open the run</a>` : ''}`
    : '<p class="run-line run-none" id="run-status-line">No press yet.</p>';
  const statusBox = `<div class="run-status-box" id="run-status-box" role="status" aria-live="polite">${status}</div>`;
  return `
    <section class="run-panel" id="run-panel" aria-labelledby="run-title">
      <h2 class="run-title" id="run-title">Do it now</h2>
      <p class="run-sub">Starts your Claude run now. For now the run only records the press and repeats what you type on your&nbsp;thread.</p>
      <form id="run-form" class="run-form" novalidate>
        <label class="sr-only" for="run-text">What you want done (optional)</label>
        <textarea class="field field-area${run.error ? ' has-error' : ''}" id="run-text" maxlength="${MAX_CARD}"
          placeholder="What you want done (optional)">${esc(run.text || '')}</textarea>
        ${run.error ? `<p class="field-error" id="run-error">${esc(run.error)}</p>` : ''}
        <button class="btn-primary btn-wide" id="run-go" type="submit"${busy || wait > 0 ? ' disabled' : ''}>${label}</button>
      </form>
      ${statusBox}
      <p class="run-count" id="run-count">Runs started today: ${runsToday}</p>
    </section>`;
}

function cardHtml(c, { me, other, canChange, stuckFor, cardWorking, stuckError, whenOf }) {
  const [label, cls] = TAG[c.state] || [c.state, 'tag-sand'];
  let actions = '';
  if (canChange && stuckFor === c.id) {
    actions = `
      <form class="stuck-form" id="stuck-form-${esc(c.id)}" data-stuck-card="${esc(c.id)}" novalidate>
        <label class="field-label" for="stuck-reason">Why is it stuck?</label>
        <input class="field${stuckError ? ' has-error' : ''}" id="stuck-reason" maxlength="500" autocomplete="off">
        ${stuckError ? `<p class="field-error" id="stuck-error">${esc(stuckError)}</p>` : ''}
        <div class="card-actions card-actions-2">
          <button class="btn-secondary btn-small" id="stuck-cancel" type="button" data-stuck-cancel="1">Cancel</button>
          <button class="btn-primary btn-small" id="stuck-save" type="submit">Save</button>
        </div>
      </form>`;
  } else if (canChange) {
    const moves = MOVES[c.state] || [];
    actions = `<div class="card-actions card-actions-${moves.length}">${moves.map(([to, text]) =>
      `<button class="btn-secondary btn-small" id="card-${esc(c.id)}-${to.replace(' ', '-')}" type="button"
        data-card="${esc(c.id)}" data-card-to="${to}"${cardWorking ? ' disabled' : ''}>${cardWorking === c.id ? 'Saving' : text}</button>`).join('')}</div>`;
  }
  return `
    <article class="thread-card${c.state === 'done' ? ' is-done' : ''}" id="thread-${esc(c.id)}">
      <div class="thread-top">
        <span class="thread-meta">${esc(fromLine(c, me, other))} · ${esc(whenOf(c.created_at))}</span>
        <span class="tag ${cls}">${label}</span>
      </div>
      <p class="thread-text">${esc(c.body)}</p>
      ${c.state === 'stuck' && c.stuck_reason ? `<p class="thread-stuck">Stuck: ${esc(c.stuck_reason)}</p>` : ''}
      ${actions}
    </article>`;
}

export function renderThreads(v) {
  const { tab, tabs, me, other, cards, showDone } = v;
  const tabButtons = tabs.map((t) => `
    <button class="seg" id="threads-tab-${t.id}" type="button" data-thread-tab="${t.id}" aria-pressed="${tab === t.id}">${esc(t.label)}</button>`).join('');
  const canChange = tab === me.space || tab === 'shared';
  const inTab = (cards || []).filter((c) => c.thread === tab);
  const open = inTab.filter((c) => c.state !== 'done');
  const done = inTab.filter((c) => c.state === 'done');
  const opts = { me, other, canChange, stuckFor: v.stuckFor, cardWorking: v.cardWorking, stuckError: v.stuckError, whenOf: v.whenOf };

  let body;
  if (!cards) {
    body = quietState(emptyOrnament(), 'Threads could not be&nbsp;read.', 'Pull the app closed and open it again, or try in a&nbsp;moment.');
  } else if (!inTab.length) {
    body = quietState(emptyOrnament(), 'Nothing in this thread right&nbsp;now.');
  } else {
    body = open.map((c) => cardHtml(c, opts)).join('')
      + (open.length ? '' : '<p class="quiet-line" id="threads-none-open">Nothing open in this thread.</p>')
      + (done.length ? `
        <button class="btn-text threads-done-toggle" id="threads-done-toggle" type="button" data-fold-done="1" aria-expanded="${!!showDone}">
          ${showDone ? 'Hide done' : `Show ${done.length} done`}</button>
        ${showDone ? done.map((c) => cardHtml(c, opts)).join('') : ''}` : '');
  }

  const whose = tab === 'shared' ? 'Shared' : tab === me.space ? 'your thread' : `${other.name}’s thread`;
  const readOnly = canChange ? '' : `
    <p class="thread-note" id="threads-read-only">You can read and post here. Only ${esc(other.name)} or ${esc(other.name)}’s Claude moves these&nbsp;cards.</p>`;
  const post = `
    <form class="post-form" id="post-form" novalidate>
      <label class="field-label" for="post-text">Post to ${esc(whose)}</label>
      <textarea class="field field-area${v.postError ? ' has-error' : ''}" id="post-text" maxlength="${MAX_CARD}"
        placeholder="A note for this thread">${esc(v.postText || '')}</textarea>
      ${v.postError ? `<p class="field-error" id="post-error">${esc(v.postError)}</p>` : ''}
      <button class="btn-secondary btn-wide" id="post-save" type="submit"${v.postWorking ? ' disabled' : ''}>${v.postWorking ? 'Posting' : 'Post'}</button>
    </form>`;

  return `${header({ id: 'threads', title: 'Threads' })}
    ${runPanel(v)}
    <div class="segs" role="group" aria-label="Whose thread">${tabButtons}</div>
    ${readOnly}
    <div class="thread-list" id="thread-list">${body}</div>
    ${post}`;
}
