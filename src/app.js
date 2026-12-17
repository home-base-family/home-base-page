// Home Base page. This version shows Today with SAMPLE data only:
// no sign-in, no database. The real list arrives after Zainab's yes.
import { corner } from './ornaments/corner.js';
import { icon } from './icons.js';
import { renderToday } from './today.js';
import { SAMPLE_PERSON, SAMPLE_ITEMS, SAMPLE_STATUS } from './sample.js';

const LOOKS = [
  { id: 'today', label: 'As planned' },
  { id: 'status', label: 'Something wrong' },
  { id: 'done', label: 'All done' },
  { id: 'empty', label: 'Nothing waiting' },
  { id: 'loading', label: 'Loading' },
  { id: 'offline', label: 'Can’t reach' },
];

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'areas', label: 'Areas' },
  { id: 'threads', label: 'Threads' },
  { id: 'more', label: 'More' },
];

const state = { look: 'today', chip: null };

function readHash() {
  const m = location.hash.match(/look=([a-z]+)/);
  state.look = m && LOOKS.some((l) => l.id === m[1]) ? m[1] : 'today';
}

// Toasts: saved in sage, errors in clay. An error stays at least 15 seconds (row RB2).
function toast(text, kind = 'ok') {
  const zone = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.textContent = text;
  zone.append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 15000 : 3500);
}

function shell() {
  const tabs = TABS.map((t) => `
    <button class="tab" id="tab-${t.id}" ${t.id === 'today' ? 'aria-current="page"' : ''}>
      ${icon(t.id)}<span>${t.label}</span>
    </button>`).join('');
  document.getElementById('app').innerHTML = `
    <div class="shell">
      <div class="frame">
        <div class="frame-inner">
          <button class="status-line" id="status-line" hidden></button>
          <main class="scroll" id="scroll">
            <div class="page">
              <div class="corner corner-left">${corner()}</div>
              <div class="corner corner-right">${corner({ right: true })}</div>
              <div id="screen"></div>
              <section class="sample" id="sample" aria-label="Sample looks">
                <div class="sample-box">
                  <h3>Sample looks</h3>
                  <p>These items are made up, so you can judge the look. Nothing here is real.</p>
                  <div class="sample-looks">${LOOKS.map((l) =>
                    `<button class="chip" id="sample-look-${l.id}" data-look="${l.id}">${l.label}</button>`).join('')}</div>
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
      <nav class="tabbar" aria-label="Main">${tabs}</nav>
      <div class="toasts" id="toasts" aria-live="polite"></div>
    </div>`;
}

function render() {
  const { html, status } = renderToday({
    person: SAMPLE_PERSON,
    items: SAMPLE_ITEMS,
    look: state.look,
    chip: state.chip,
    status: SAMPLE_STATUS,
    now: new Date(),
  });
  document.getElementById('screen').innerHTML = html;
  const line = document.getElementById('status-line');
  line.hidden = !status;
  line.textContent = status;
  for (const b of document.querySelectorAll('[data-look]')) {
    b.setAttribute('aria-pressed', String(b.dataset.look === state.look));
  }
}

function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.look) {
    state.chip = null;
    history.replaceState(null, '', b.dataset.look === 'today' ? location.pathname : `#look=${b.dataset.look}`);
    readHash();
    render();
    document.getElementById('scroll').scrollTo({ top: 0 });
    return;
  }
  if (b.classList.contains('chip') && b.id.startsWith('today-chip-')) {
    const id = b.id.replace('today-chip-', '');
    state.chip = state.chip === id ? null : id;
    render();
    return;
  }
  if (b.id === 'today-try-again') {
    b.disabled = true;
    b.innerHTML = '<span class="spinner" aria-hidden="true"></span>Trying';
    setTimeout(() => { state.look = 'today'; history.replaceState(null, '', location.pathname); render(); }, 1200);
    return;
  }
  if (b.id === 'status-line') {
    toast('In the real app this opens System, with what went wrong and what to do.', 'error');
    return;
  }
  if (b.dataset.item) {
    toast('Opening a task comes in the next part.');
    return;
  }
  if (b.classList.contains('tab') && b.id !== 'tab-today') {
    toast(`${b.textContent.trim()} comes in the next part.`);
  }
}

readHash();
shell();
render();
document.addEventListener('click', onClick);
window.addEventListener('hashchange', () => { readHash(); render(); });
