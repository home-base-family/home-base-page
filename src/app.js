// Home Base page.
//   ?sample      made-up items on every screen, and a preview of sign-in; no network.
//   signed out   the sign-in screen (6-digit email code).
//   signed in    the real list, read under the database's access rules.
//
// Screens: Today, a task opened, Areas, one area, Threads, More, Calls, Errands,
// For Hussain / For Zainab, Things to buy, Purchase options, and the Add sheet.
import { corner } from './ornaments/corner.js';
import { icon } from './icons.js';
import { renderToday, computeLists } from './today.js';
import { renderSignin } from './signin.js';
import { renderTask } from './task.js';
import { renderAreas, renderArea } from './areas.js';
import { renderThreads } from './threads.js';
import { renderMore } from './more.js';
import { renderCalls, renderErrands, renderHanded, renderPurchases } from './lists.js';
import { renderPurchase } from './purchase.js';
import { renderAdd, newAddState, buildRow } from './add.js';
import { isOpen } from './ui.js';
import {
  SAMPLE_PERSON, SAMPLE_PEOPLE, SAMPLE_AREAS, sampleItems, SAMPLE_STATUS, SAMPLE_THREADS, SAMPLE_OPTIONS,
} from './sample.js';

const SAMPLE = new URLSearchParams(location.search).has('sample');

// Sample looks: each one a screen with made-up data.
const LOOKS = [
  { id: 'today', label: 'As planned' },
  { id: 'status', label: 'Something wrong' },
  { id: 'done', label: 'All done' },
  { id: 'empty', label: 'Nothing waiting' },
  { id: 'loading', label: 'Loading' },
  { id: 'offline', label: 'Can’t reach' },
  { id: 'task', label: 'A task opened' },
  { id: 'task-done', label: 'A task done' },
  { id: 'areas', label: 'Areas' },
  { id: 'area-kids', label: 'Kids opened' },
  { id: 'area-home', label: 'Home opened' },
  { id: 'threads', label: 'Threads' },
  { id: 'more', label: 'More' },
  { id: 'calls', label: 'Calls' },
  { id: 'errands', label: 'Errands' },
  { id: 'handed', label: 'For Hussain' },
  { id: 'purchases', label: 'Things to buy' },
  { id: 'purchase', label: 'Purchase options' },
  { id: 'add', label: 'Add something' },
  { id: 'signin', label: 'Sign-in' },
  { id: 'signin-code', label: 'Sign-in code' },
];

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'areas', label: 'Areas' },
  { id: 'add', label: 'Add' },
  { id: 'threads', label: 'Threads' },
  { id: 'more', label: 'More' },
];

const state = {
  screen: 'loading',            // 'loading' | 'signin' | 'app'
  route: { name: 'today' },     // the screen shown inside the app
  stack: [],                    // routes to go back to
  tab: 'today',                 // which bottom-bar button is lit
  look: 'today',                // Today's look (sample) or 'today' / 'offline'
  chip: null,                   // Today's chip
  person: null,
  people: [],
  areas: [],
  items: [],                    // every item the page has read
  today: '',                    // household date, YYYY-MM-DD
  task: null,                   // { id, working, error }
  listWorking: '',              // item id whose Done box is saving
  add: null,                    // the Add sheet's state
  loadedAt: 0,
  signin: { stage: 'email', email: '', error: '', working: '', waitSeconds: 0 },
};
let api = null;                 // data.js, loaded only outside the sample
let resendTimer = null;

// ---------- Small helpers ----------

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

const me = () => state.person;
const other = () => state.people.find((p) => p.id !== me().id) || { id: '', name: 'Hussain' };
const item = (id) => state.items.find((i) => i.id === id);

function closedToday(i) {
  if (!i.closed_at) return false;
  return (api ? api.householdDateOf(i.closed_at) : localDate(new Date(i.closed_at))) === state.today;
}

// What each screen shows, all filtered from state.items.
const views = {
  mine: () => state.items.filter((i) => i.owner_id === me().id),
  // Areas: my space, Shared, and anything I own (the other parent's own space stays theirs).
  inMyView: () => state.items.filter((i) => isOpen(i)
    && (i.space === me().space || i.space === 'shared' || i.owner_id === me().id)),
  calls: () => state.items.filter((i) => i.owner_id === me().id && i.action === 'call' && (isOpen(i) || closedToday(i))),
  errands: () => state.items.filter((i) => i.owner_id === me().id && i.action === 'in person' && (isOpen(i) || closedToday(i))),
  handed: () => state.items.filter((i) => isOpen(i) && i.owner_id === other().id && i.created_by === me().id),
  purchases: () => views.inMyView().filter((i) => i.action === 'buy'),
};

function timeOf(iso) {
  return api ? api.householdTime(iso)
    : new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

function localDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------- Shell and rendering ----------

function shell() {
  const tabs = TABS.map((t) => (t.id === 'add'
    ? `<button class="tab tab-add" id="tab-add" type="button" aria-label="Add something">
        <span class="add-dot">${icon('plus', { size: 26 })}</span><span>Add</span></button>`
    : `<button class="tab" id="tab-${t.id}" type="button">${icon(t.id)}<span>${t.label}</span></button>`)).join('');
  const sampleBox = SAMPLE ? `
    <section class="sample" id="sample" aria-label="Sample looks">
      <div class="sample-box">
        <h3>Sample looks</h3>
        <p>These items are made up, so you can judge the look. Nothing here is real.</p>
        <div class="sample-looks">${LOOKS.map((l) =>
          `<button class="chip" id="sample-look-${l.id}" type="button" data-look="${l.id}">${l.label}</button>`).join('')}</div>
      </div>
    </section>` : '';
  document.getElementById('app').innerHTML = `
    <div class="shell" id="shell">
      <div class="frame">
        <div class="frame-inner">
          <button class="status-line" id="status-line" type="button" hidden></button>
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
      <div id="sheet-zone"></div>
      <div class="toasts" id="toasts" aria-live="polite"></div>
    </div>`;
}

function backLabel() {
  const prev = state.stack[state.stack.length - 1];
  if (!prev) return 'Today';
  return {
    today: 'Today', areas: 'Areas', area: prev.area, threads: 'Threads', more: 'More', calls: 'Calls',
    errands: 'Errands', handed: `For ${other().name}`, purchases: 'Things to buy', task: 'Back',
  }[prev.name] || 'Back';
}

function renderRoute() {
  const r = state.route;
  const today = state.today;
  switch (r.name) {
    case 'task': {
      const it = item(r.id);
      if (!it) return { html: '<p class="quiet-line">This item is no longer here.</p>' };
      const t = state.task || {};
      return {
        html: renderTask({
          item: it, today, working: t.working || '', error: t.error || '',
          doneAt: it.closed_at ? timeOf(it.closed_at) : '', back: backLabel(), hasOptions: SAMPLE && !!SAMPLE_OPTIONS[it.id],
        }),
      };
    }
    case 'areas': return { html: renderAreas({ areas: state.areas, items: views.inMyView() }) };
    case 'area': {
      const area = state.areas.find((a) => a.name === r.area);
      return { html: renderArea({ area, areas: state.areas, items: views.inMyView(), chip: r.whom || '', today }) };
    }
    case 'threads': {
      const tabs = [me(), other()].map((p) => ({ id: p.space, label: p.name })).concat([{ id: 'shared', label: 'Shared' }]);
      return { html: renderThreads({ tab: r.tab || me().space, tabs, threads: SAMPLE ? SAMPLE_THREADS : null }) };
    }
    case 'more': {
      const counts = {
        calls: views.calls().filter(isOpen).length,
        errands: views.errands().filter(isOpen).length,
        handed: views.handed().length,
        purchases: views.purchases().length,
      };
      return { html: renderMore({ person: me(), other: other(), counts }) };
    }
    case 'calls': return { html: renderCalls({ items: views.calls(), today, working: state.listWorking }) };
    case 'errands': return { html: renderErrands({ items: views.errands(), today, working: state.listWorking }) };
    case 'handed': return { html: renderHanded({ items: views.handed(), other: other(), today }) };
    case 'purchases': return {
      html: renderPurchases({ items: views.purchases(), today, withOptions: new Set(SAMPLE ? Object.keys(SAMPLE_OPTIONS) : []) }),
    };
    case 'purchase': return { html: renderPurchase({ item: item(r.id), options: SAMPLE_OPTIONS[r.id], chosen: r.chosen || 0 }) };
    default: {
      const lists = computeLists(views.mine(), today);
      return renderToday({
        person: me(), lists, look: state.look, chip: state.chip,
        status: SAMPLE ? SAMPLE_STATUS : '', now: new Date(),
      });
    }
  }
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
  } else if (state.screen === 'loading') {
    line.hidden = true;
    screen.innerHTML = renderToday({ person: { name: '' }, lists: computeLists([], ''), look: 'loading', chip: null, status: '', now: new Date() }).html;
  } else {
    const { html, status = '' } = renderRoute();
    screen.innerHTML = html;
    line.hidden = !status;
    line.textContent = status;
  }
  // The lit bottom-bar button.
  for (const t of TABS) {
    const b = document.getElementById(`tab-${t.id}`);
    if (t.id === 'add') continue;
    if (state.tab === t.id && !signin) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  // The Add sheet.
  const zone = document.getElementById('sheet-zone');
  const sheetHtml = !signin && state.screen === 'app' ? renderAdd({ add: state.add, areas: state.areas, people: state.people }) : '';
  if (zone.dataset.html !== sheetHtml) { zone.innerHTML = sheetHtml; zone.dataset.html = sheetHtml; }
  shellEl.classList.toggle('sheet-open', !!sheetHtml);
  document.getElementById('scroll').toggleAttribute('inert', !!sheetHtml);
  document.querySelector('.tabbar').toggleAttribute('inert', !!sheetHtml);
  // Sample looks: light the current one.
  for (const b of document.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === currentLook()));
}

function currentLook() {
  if (state.screen === 'signin') return state.signin.stage === 'code' ? 'signin-code' : 'signin';
  if (state.add) return 'add';
  const r = state.route;
  if (r.name === 'today') return state.look;
  if (r.name === 'task') return item(r.id)?.state === 'done' ? 'task-done' : 'task';
  if (r.name === 'area') return `area-${(r.area || '').toLowerCase()}`;
  return r.name;
}

// ---------- Navigation ----------

function scrollTop() { document.getElementById('scroll').scrollTo({ top: 0 }); }

function go(route) {
  state.stack.push(state.route);
  state.route = route;
  state.task = null;
  render();
  scrollTop();
}

function back() {
  state.route = state.stack.pop() || { name: state.tab };
  state.task = null;
  render();
  scrollTop();
}

function openTab(tab) {
  state.tab = tab;
  state.stack = [];
  state.route = { name: tab };
  state.task = null;
  if (tab === 'today') state.chip = null;
  render();
  scrollTop();
}

// ---------- Sample ----------

function loadSample() {
  state.today = localDate(new Date());
  state.person = SAMPLE_PERSON;
  state.people = SAMPLE_PEOPLE;
  state.areas = SAMPLE_AREAS;
  state.items = sampleItems(state.today).map((i) => (i.closed_at === 'today' ? { ...i, closed_at: new Date().toISOString() } : i));
  state.screen = 'app';
}

function applySampleLook(look) {
  loadSample();
  state.chip = null;
  state.add = null;
  state.stack = [];
  state.task = null;
  state.look = 'today';
  const routes = {
    task: ['today', [{ name: 'today' }], { name: 'task', id: 's1' }],
    'task-done': ['today', [{ name: 'today' }], { name: 'task', id: 's7' }],
    areas: ['areas', [], { name: 'areas' }],
    'area-kids': ['areas', [{ name: 'areas' }], { name: 'area', area: 'Kids' }],
    'area-home': ['areas', [{ name: 'areas' }], { name: 'area', area: 'Home' }],
    threads: ['threads', [], { name: 'threads', tab: 'shared' }],
    more: ['more', [], { name: 'more' }],
    calls: ['more', [{ name: 'more' }], { name: 'calls' }],
    errands: ['more', [{ name: 'more' }], { name: 'errands' }],
    handed: ['more', [{ name: 'more' }], { name: 'handed' }],
    purchases: ['more', [{ name: 'more' }], { name: 'purchases' }],
    purchase: ['today', [{ name: 'today' }, { name: 'task', id: 's1' }], { name: 'purchase', id: 's1' }],
  };
  if (look === 'signin' || look === 'signin-code') {
    state.screen = 'signin';
    state.signin = { stage: look === 'signin' ? 'email' : 'code', email: 'zainab@example.com', error: '', working: '', waitSeconds: 0 };
  } else if (routes[look]) {
    const [tab, stack, route] = routes[look];
    state.tab = tab; state.stack = stack; state.route = route;
  } else {
    state.tab = 'today';
    state.route = { name: 'today' };
    if (look === 'add') state.add = newAddState(state.person);
    else state.look = look;
  }
}

function readHash() {
  const m = location.hash.match(/look=([a-z-]+)/);
  return m && LOOKS.some((l) => l.id === m[1]) ? m[1] : 'today';
}

// ---------- Real ----------

async function loadAll({ quiet = false } = {}) {
  if (!quiet) { state.screen = 'loading'; render(); }
  try {
    const session = await api.currentSession();
    if (!session) { state.screen = 'signin'; render(); return; }
    const [person, people, areas, items] = await Promise.all([
      api.me(session), api.loadPeople(), api.loadAreas(), api.loadItems(),
    ]);
    Object.assign(state, { person, people, areas, items, today: api.householdToday(), loadedAt: Date.now() });
    if (items.length >= api.LOAD_LIMIT) toast('The list is very long; some older items are not shown.', 'error');
    if (state.screen !== 'app') { state.look = 'today'; state.route = { name: 'today' }; state.tab = 'today'; state.stack = []; }
    if (state.look === 'offline') state.look = 'today';
    state.screen = 'app';
  } catch (err) {
    if (quiet) return; // keep showing what we have
    state.person = state.person || { id: '', name: '', space: '' };
    state.screen = 'app';
    state.route = { name: 'today' };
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
    await loadAll();
    return;
  } catch (err) {
    s.error = api.plainError(err, 'verify');
  }
  s.working = '';
  render();
}

async function doSignOut() {
  if (SAMPLE) { toast('In the real app this signs you out on this phone.'); return; }
  try { await api.signOut(); } catch (err) { /* signed out locally either way */ }
  Object.assign(state, { screen: 'signin', person: null, items: [], people: [], areas: [], add: null, stack: [], route: { name: 'today' }, tab: 'today' });
  render();
}

// ---------- Changing an item (task screen and Done boxes) ----------

const CHANGES = {
  done: { patch: () => (api ? api.MARK_DONE : { state: 'done' }), saved: (i) => `Done at ${timeOf(i.closed_at)}.` },
  reopen: { patch: () => (api ? api.MARK_NOT_DONE : { state: 'to do' }), saved: () => 'Back on your list.' },
  later: { patch: () => (api ? api.NOT_NOW : { state: 'later', plate_on: null }), saved: () => 'Moved to later. It is still here when you need it.' },
};

async function applyChange(id, kind) {
  const it = item(id);
  let updated;
  if (SAMPLE) {
    await new Promise((r) => setTimeout(r, 500));
    const p = CHANGES[kind].patch();
    const closing = p.state === 'done';
    updated = { ...it, ...p, closed_at: closing ? new Date().toISOString() : null, closer: closing ? me().name : '' };
  } else {
    updated = await api.changeItem(id, CHANGES[kind].patch());
  }
  state.items = state.items.map((i) => (i.id === id ? updated : i));
  toast(CHANGES[kind].saved(updated));
  return updated;
}

async function changeTask(kind) {
  const id = state.route.id;
  state.task = { working: kind, error: '' };
  render();
  try {
    await applyChange(id, kind);
    state.task = null;
    if (kind === 'later') { back(); return; }
  } catch (err) {
    const msg = api ? api.plainError(err, 'change') : 'That change was not saved. Try again.';
    state.task = { working: '', error: msg };
    toast(msg, 'error');
  }
  render();
}

async function toggleDone(id) {
  if (state.listWorking) return;
  state.listWorking = id;
  render();
  try {
    await applyChange(id, item(id).state === 'done' ? 'reopen' : 'done');
  } catch (err) {
    toast(api ? api.plainError(err, 'change') : 'That change was not saved. Try again.', 'error');
  }
  state.listWorking = '';
  render();
}

// ---------- Add something ----------

function openAdd() {
  state.add = newAddState(me());
  render();
  setTimeout(() => document.getElementById('add-title')?.focus(), 50);
}

function closeAdd() {
  state.add = null;
  render();
}

async function saveAdd() {
  const a = state.add;
  a.title = document.getElementById('add-title')?.value || '';
  const built = buildRow(a, { areas: state.areas, person: me(), today: state.today });
  a.errors = built.errors || {};
  if (built.errors) { render(); return; }
  a.working = true;
  render();
  try {
    let added;
    if (SAMPLE) {
      await new Promise((r) => setTimeout(r, 500));
      const owner = state.people.find((p) => p.id === built.row.owner_id);
      added = {
        ...built.row, id: `new-${Date.now()}`, area: a.area, owner: owner.name, created_by: me().id,
        detail: '', for_whom: '', due_on: null, usual_minutes: null, closed_at: null, closer: '',
      };
    } else {
      added = await api.addItem(built.row);
    }
    state.items = [...state.items, added];
    state.add = null;
    const whose = added.owner_id === me().id ? '' : ` for ${added.owner}`;
    toast(`Added${whose}${added.plate_on === state.today && added.owner_id === me().id ? ' to today' : ''}.`);
  } catch (err) {
    a.working = false;
    a.errors = { save: api ? api.plainError(err, 'add') : 'That was not saved. Try again.' };
    toast(a.errors.save, 'error');
  }
  render();
}

// Keep what she typed when a chip re-renders the sheet.
function keepTitle() {
  const t = document.getElementById('add-title');
  if (t && state.add) state.add.title = t.value;
}

// ---------- Events ----------

function onSubmit(e) {
  e.preventDefault();
  if (e.target.id === 'signin-form') {
    if (state.signin.stage === 'code') doVerify(); else doSend();
  } else if (e.target.id === 'add-form') {
    saveAdd();
  }
}

function onClick(e) {
  const b = e.target.closest('button');
  if (e.target.id === 'add-backdrop') { closeAdd(); return; }
  // Only a submit button inside a form is left to the form's submit handler.
  // (A button with no type counts as 'submit', so check for the form too.)
  if (!b || (b.type === 'submit' && b.form)) return;
  const d = b.dataset;

  if (d.look) {
    history.replaceState(null, '', `${location.pathname}?sample${d.look === 'today' ? '' : `#look=${d.look}`}`);
    applySampleLook(d.look);
    render();
    scrollTop();
    return;
  }

  // The Add sheet.
  if (state.add) {
    keepTitle();
    if (b.id === 'add-close') { closeAdd(); return; }
    if (d.addMore) { state.add.moreAreas = true; render(); return; }
    if (d.addArea !== undefined) { state.add.area = d.addArea; delete state.add.errors.area; render(); return; }
    if (d.addAction !== undefined) { state.add.action = state.add.action === d.addAction ? '' : d.addAction; render(); return; }
    if (d.addWhen !== undefined) { state.add.when = d.addWhen; render(); return; }
    if (d.addOwner !== undefined) { state.add.owner = d.addOwner; render(); return; }
    return;
  }

  // Bottom bar.
  if (b.id === 'tab-add') { openAdd(); return; }
  if (b.classList.contains('tab')) { openTab(b.id.replace('tab-', '')); return; }

  // Sign-in.
  if (b.id === 'signin-resend') { state.signin.error = ''; doSend(); return; }
  if (b.id === 'signin-change-email') {
    clearInterval(resendTimer);
    state.signin = { ...state.signin, stage: 'email', error: '', working: '', waitSeconds: 0 };
    render();
    return;
  }

  if (d.back) { back(); return; }
  if (d.item) { go({ name: 'task', id: d.item }); return; }
  if (d.area) { go({ name: 'area', area: d.area }); return; }
  if (d.go) { go({ name: d.go }); return; }
  if (d.whom !== undefined) { state.route = { ...state.route, whom: d.whom }; render(); return; }
  if (d.threadTab) { state.route = { ...state.route, tab: d.threadTab }; render(); return; }
  if (d.toggleDone) { toggleDone(d.toggleDone); return; }
  if (d.option !== undefined) { state.route = { ...state.route, chosen: Number(d.option) }; render(); return; }

  switch (b.id) {
    case 'task-done': changeTask('done'); return;
    case 'task-reopen': changeTask('reopen'); return;
    case 'task-later': changeTask('later'); return;
    case 'task-options': go({ name: 'purchase', id: state.route.id }); return;
    case 'purchase-approve':
      toast('Approving an option comes with Claude’s runs. Nothing was ordered.');
      return;
    case 'purchase-none':
      toast('In the real app this asks Claude to look again. Nothing was ordered.');
      return;
    case 'more-signout': doSignOut(); return;
    case 'status-line':
      toast('In the real app this opens System, with what went wrong and what to do.', 'error');
      return;
    case 'today-try-again':
      if (SAMPLE) {
        b.disabled = true;
        b.innerHTML = '<span class="spinner" aria-hidden="true"></span>Trying';
        setTimeout(() => { applySampleLook('today'); history.replaceState(null, '', `${location.pathname}?sample`); render(); }, 1200);
      } else {
        loadAll();
      }
      return;
    default:
  }
  if (b.classList.contains('chip') && b.id.startsWith('today-chip-')) {
    const id = b.id.replace('today-chip-', '');
    state.chip = state.chip === id ? null : id;
    render();
  }
}

function onKey(e) {
  if (e.key === 'Escape' && state.add) closeAdd();
}

// Coming back to the app after a while: read the list again quietly, so changes
// made by the other parent or by Claude show up.
function onVisible() {
  if (SAMPLE || !api || document.visibilityState !== 'visible' || state.screen !== 'app') return;
  if (Date.now() - state.loadedAt > 60 * 1000) loadAll({ quiet: true });
}

// ---------- Start ----------

shell();
document.addEventListener('click', onClick);
document.addEventListener('submit', onSubmit);
document.addEventListener('keydown', onKey);
document.addEventListener('visibilitychange', onVisible);
if (SAMPLE) {
  applySampleLook(readHash());
  render();
  window.addEventListener('hashchange', () => { applySampleLook(readHash()); render(); });
} else {
  import('./data.js').then((m) => { api = m; loadAll(); }).catch(() => {
    state.person = { id: '', name: '', space: '' };
    state.screen = 'app'; state.look = 'offline'; render();
  });
}
