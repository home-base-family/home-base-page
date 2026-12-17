// Threads (reference 2C): single column, three tabs. Thread cards are written by
// Claude's runs (thread_cards, Stage 4). Until then the real page says so plainly.
import { emptyOrnament } from './ornaments/empty.js';
import { esc, header, quietState } from './ui.js';

const TAG = {
  'asked': ['Asked', 'tag-sand'],
  'picked up': ['Picked up', 'tag-sand'],
  'done': ['Done', 'tag-done'],
  'stuck': ['Stuck', 'tag-overdue'],
};

export function renderThreads({ tab, tabs, threads }) {
  const tabButtons = tabs.map((t) => `
    <button class="seg" id="threads-tab-${t.id}" type="button" data-thread-tab="${t.id}" aria-pressed="${tab === t.id}">${esc(t.label)}</button>`).join('');
  const list = threads ? threads[tab] || [] : null;
  let body;
  if (!list) {
    body = quietState(emptyOrnament(), 'Nothing here&nbsp;yet.',
      'Notes between you, Claude and each other will show here once Claude’s daily runs&nbsp;begin.');
  } else if (!list.length) {
    body = quietState(emptyOrnament(), 'Nothing in this thread right&nbsp;now.');
  } else {
    body = list.map((c) => {
      const [label, cls] = TAG[c.state] || [c.state, 'tag-sand'];
      return `
        <article class="thread-card" id="thread-${esc(c.id)}">
          <span class="tag ${cls}">${label}</span>
          <h2 class="thread-title">${esc(c.title)}</h2>
          <p class="thread-body">${esc(c.body)}</p>
        </article>`;
    }).join('');
  }
  return `${header({ id: 'threads', title: 'Threads' })}
    <div class="segs" role="group" aria-label="Whose thread">${tabButtons}</div>
    <div class="thread-list">${body}</div>`;
}
