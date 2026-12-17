// Home Base page.
//   ?sample      the sample Today (made-up items) and a preview of sign-in; no network.
//   signed out   the sign-in screen (6-digit email code).
//   signed in    Today, from the items the signed-in parent owns.
import { corner } from './ornaments/corner.js';
import { icon } from './icons.js';
import { renderToday, computeLists } from './today.js';
import { renderSignin } from './signin.js';
import { SAMPLE_PERSON, sampleItems, SAMPLE_STATUS } from './sample.js';

const SAMPLE = new URLSearchParams(location.search).has('sample');

const LOOKS = [
  { id: 'today', label: 'As planned' },
  { id: 'status', label: 'Something wrong' },
  { id: 'done', label: 'All done' },
  { id: 'empty', label: 'Nothing waiting' },
  { id: 'loading', label: 'Loading' },
  { id: 'offline', label: 'Can’t reach' },
  { id: 'signin', label: 'Sign-in' },
  { id: 'signin-code', label: 'Sign-in code' },
];

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'areas', label: 'Areas' },
  { id: 'threads', label: 'Threads' },
  { id: 'more', label: 'More' },
];

const state = {
  screen: 'loading',          // 'signin' | 'today'
  look: 'today',
  chip: null,
  person: null,
  lists: null,
  signin: { stage: 'email', email: '', error: '', working: '', waitSeconds: 0 },
};
let api = null;               // data.js, loaded only outside the sample
let resendTimer = null;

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
  const sampleBox = SAMPLE ? `
    <section class="sample" id="sample" aria-label="Sample looks">
      <div class="sample-box">
        <h3>Sample looks</h3>
        <p>These items are made up, so you can judge the look. Nothing here is real.</p>
        <div class="sample-looks">${LOOKS.map((l) =>
          `<button class="chip" id="sample-look-${l.id}" data-look="${l.id}">${l.label}</button>`).join('')}</div>
      </div>
    </section>` : '';
  document.getElementById('app').innerHTML = `
    <div class="shell" id="shell">
      <div class="frame">
        <div class="frame-inner">
          <button class="status-line" id="status-line" hidden></button>
          <main class="scroll" id="scroll">
            <div class="page">
              <div class="corner corner-left">${corner()}</div>
              <div class="corner corner-right">${corner({ right: true })}</div>
              <div id="screen"></div>
              ${sampleBox}
            </div>
          </main>
        </div>
      </div>
      <nav class="tabbar" aria-label="Main">${tabs}</nav>
      <div class="toasts" id="toasts" aria-live="polite"></div>
    </div>`;
}

function render() {
  const screen = document.getElementById('screen');
  const shellEl = document.getElementById('shell');
  const line = document.getElementById('status-line');
  const signin = state.screen === 'signin';
  shellEl.classList.toggle('no-tabbar', signin);
  if (signin) {
    line.hidden = true;
    screen.innerHTML = renderSignin(state.signin);
  } else {
    const look = state.screen === 'loading' ? 'loading' : state.look;
    const { html, status } = renderToday({
      person: state.person || { name: '' },
      lists: state.lists || computeLists([], ''),
      look,
      chip: state.chip,
      status: SAMPLE ? SAMPLE_STATUS : '',
      now: new Date(),
    });
    screen.innerHTML = html;
    line.hidden = !status;
    line.textContent = status;
  }
  for (const b of document.querySelectorAll('[data-look]')) {
    const current = signin ? (state.signin.stage === 'code' ? 'signin-code' : 'signin') : state.look;
    b.setAttribute('aria-pressed', String(b.dataset.look === current));
  }
}

// ---------- Sample ----------

function sampleToday() {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return computeLists(sampleItems(today), today);
}

function applySampleLook(look) {
  state.chip = null;
  if (look === 'signin' || look === 'signin-code') {
    state.screen = 'signin';
    state.signin = { stage: look === 'signin' ? 'email' : 'code', email: 'zainab@example.com', error: '', working: '', waitSeconds: 0 };
  } else {
    state.screen = 'today';
    state.look = look;
  }
}

function readHash() {
  const m = location.hash.match(/look=([a-z-]+)/);
  return m && LOOKS.some((l) => l.id === m[1]) ? m[1] : 'today';
}

// ---------- Real ----------

async function loadToday() {
  state.screen = 'loading';
  render();
  try {
    const session = await api.currentSession();
    if (!session) { state.screen = 'signin'; render(); return; }
    state.person = await api.me(session);
    const today = api.householdToday();
    state.lists = computeLists(await api.todayItems(state.person, today), today);
    state.look = 'today';
    state.screen = 'today';
  } catch (err) {
    state.screen = 'today';
    state.look = 'offline';
    toast(api.plainError(err), 'error');
  }
  render();
}

function startResendWait(seconds = 60) {
  clearInterval(resendTimer);
  state.signin.waitSeconds = seconds;
  resendTimer = setInterval(() => {
    state.signin.waitSeconds -= 1;
    const b = document.getElementById('signin-resend');
    if (state.signin.waitSeconds <= 0) { clearInterval(resendTimer); state.signin.waitSeconds = 0; }
    if (b && state.signin.working === '') {
      b.disabled = state.signin.waitSeconds > 0;
      b.textContent = state.signin.waitSeconds > 0 ? `Send a new code in ${state.signin.waitSeconds}s` : 'Send a new code';
    }
  }, 1000);
}

async function doSend() {
  const s = state.signin;
  if (SAMPLE) { s.stage = 'code'; render(); return; }
  const input = document.getElementById('signin-email');
  if (input) s.email = input.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) {
    s.error = 'That doesn’t look like an email address.';
    render();
    return;
  }
  s.error = ''; s.working = 'send'; render();
  try {
    await api.sendCode(s.email);
    s.stage = 'code';
    startResendWait();
  } catch (err) {
    s.error = api.plainError(err, 'send');
  }
  s.working = '';
  render();
  document.getElementById(s.stage === 'code' ? 'signin-code' : 'signin-email')?.focus();
}

async function doVerify() {
  const s = state.signin;
  if (SAMPLE) return;
  const code = (document.getElementById('signin-code')?.value || '').replace(/\D/g, '');
  if (code.length < 6 || code.length > 8) {
    s.error = 'Type the whole code from the email.';
    render();
    return;
  }
  s.error = ''; s.working = 'verify'; render();
  try {
    await api.verifyCode(s.email, code);
    clearInterval(resendTimer);
    state.signin = { stage: 'email', email: '', error: '', working: '', waitSeconds: 0 };
    await loadToday();
    return;
  } catch (err) {
    s.error = api.plainError(err, 'verify');
  }
  s.working = '';
  render();
}

// ---------- Events ----------

function onSubmit(e) {
  if (e.target.id !== 'signin-form') return;
  e.preventDefault();
  if (state.signin.stage === 'code') doVerify(); else doSend();
}

function onClick(e) {
  const b = e.target.closest('button');
  // Only a submit button inside a form is left to the form's submit handler.
  // (A button with no type counts as 'submit', so check for the form too.)
  if (!b || (b.type === 'submit' && b.form)) return;
  if (b.dataset.look) {
    history.replaceState(null, '', `${location.pathname}?sample${b.dataset.look === 'today' ? '' : `#look=${b.dataset.look}`}`);
    applySampleLook(b.dataset.look);
    if (state.screen === 'today') state.lists = sampleToday();
    render();
    document.getElementById('scroll').scrollTo({ top: 0 });
    return;
  }
  if (b.id === 'signin-resend') { state.signin.error = ''; doSend(); return; }
  if (b.id === 'signin-change-email') {
    clearInterval(resendTimer);
    state.signin = { ...state.signin, stage: 'email', error: '', working: '', waitSeconds: 0 };
    render();
    return;
  }
  if (b.classList.contains('chip') && b.id.startsWith('today-chip-')) {
    const id = b.id.replace('today-chip-', '');
    state.chip = state.chip === id ? null : id;
    render();
    return;
  }
  if (b.id === 'today-try-again') {
    if (SAMPLE) {
      b.disabled = true;
      b.innerHTML = '<span class="spinner" aria-hidden="true"></span>Trying';
      setTimeout(() => { applySampleLook('today'); history.replaceState(null, '', `${location.pathname}?sample`); render(); }, 1200);
    } else {
      loadToday();
    }
    return;
  }
  if (b.id === 'status-line') {
    toast('In the real app this opens System, with what went wrong and what to do.', 'error');
    return;
  }
  if (b.dataset.item) { toast('Opening a task comes in the next part.'); return; }
  if (b.classList.contains('tab') && b.id !== 'tab-today') {
    toast(`${b.textContent.trim()} comes in the next part.`);
  }
}

// ---------- Start ----------

shell();
document.addEventListener('click', onClick);
document.addEventListener('submit', onSubmit);
if (SAMPLE) {
  applySampleLook(readHash());
  state.lists = sampleToday();
  state.person = SAMPLE_PERSON;
  render();
  window.addEventListener('hashchange', () => { applySampleLook(readHash()); render(); });
} else {
  import('./data.js').then((m) => { api = m; loadToday(); }).catch(() => {
    state.screen = 'today'; state.look = 'offline'; render();
  });
}
