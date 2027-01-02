// Home Base page.
//   ?sample      made-up items on every screen, and a preview of sign-in; no network.
//   signed out   the sign-in screen (6-digit email code).
//   signed in    the real list, read under the database's access rules.
//
// Screens: Today, a task opened, Areas, one area, Threads, More, Calls, Errands,
// For Hussain / For Zainab, Things to buy, Purchase options, and the Add sheet.
import { attachSwipe } from './swipe.js';
import { openChoices, shutChoices } from './choices.js';
import { corner } from './ornaments/corner.js';
import { icon } from './icons.js';
import { IN_LATER, renderToday, computeLists } from './today.js';
import { backupLine, backupDetail } from './backup.js';
import { statusLine, statusDetail } from './batch.js';
import { renderSignin } from './signin.js';
import { renderTask } from './task.js';
import {
  renderDrafts, optionsOf, draftsOf, needsMe, uiFor, textError, draftLine, maybeSent, readyFor, readyLine, sampleDrafts, DRAFT_LOOKS, NEW_DRAFT_BUTTON, stuck, toSendByHand, rewriteFor, draftSaid, MAX_TEXT, MAX_FEEDBACK, HOLD_MS,
} from './drafts.js';
import { phoneApp, openOnPhone } from './phone-send.js';
import { renderAreas, renderArea } from './areas.js';
import { renderThreads, cardTextError } from './threads.js';
import { POLL_MS, BUTTON, isLive, latest, waitSeconds, runsToday, describe, tooSoon } from './runs.js';
import { renderMore } from './more.js';
import { cleanupApiFor, cleanupLeft, showCleanup, leaveCleanup } from './cleanup/link.js';
import { renderTelegram, telegramLine, pausedLine } from './telegram.js';
import { renderSystem, systemLine } from './system.js';
import { PHONE_KEY, SETTINGS_ON, REPEATS_ON, MOVES_ON } from './config.js';
import { repeating, repeatChoices, repeatSaid, repeatRefusal, sampleRepeat, nextOwner, ownerChoices, giveSaid } from './repeats.js';
import { movedNow, movesLine, movesChoices, withBack } from './moves.js';
import { openSettings, renderSettings, clickSettings, submitSettings, resetSettings } from './settings.js';
import { sampleSettings } from './sample-settings.js';
import { phoneState, turnOn, turnOff, sendTest, forgetPhone } from './phone.js';
import { renderChannels, newChannels, channelsTap, channelsInput, sampleChannels, sampleApi, CHANNEL_LOOKS } from './channels.js';
import { DAY_ON, UNLOCK_ON, NOT_NEEDED_ON } from './config.js';
import { waitBlock, answeredNo, clickUnlock, freedToday, rests, awaited, awaitedLines } from './unlock.js';
import { sampleUnlock } from './sampleunlock.js';
import { renderDay, clickDay, dayLine, dayDoor, weekBlock, moveButton, givenToday, noMinutes } from './day.js';
import { sampleDay } from './sampleday.js';
import { renderCalls, renderErrands, renderHanded, renderPurchases } from './lists.js';
import { renderPurchase } from './purchase.js';
import { isStage6, openStage6, renderStage6, clickStage6, resetStage6, rereadStage6 } from './stage6.js';
import { openQuestions, renderQuestions, clickQuestions, resetQuestions, sampleQuestions } from './questions.js';
import { closingOn, closingAsks, closingScreen, closingBlock, closingPatch, closingSaid, motionScreen, motionTotal } from './closing/link.js';
import { closingSample } from './closing/sample.js';
import { sampleStage6 } from './sample6.js';
import { GARDEN_GAME, openGardenGame, shutGardenGame } from './gardengame.js';
import { blocksBlock, clickBlock, resetBlocks } from './blocks.js';
import { renderAdd, newAddState, buildRow } from './add.js';
import { renderMoney, newMoney, moneyTap, closedBy, keptTooLate } from './money.js';
import { sampleMoney, sampleCall } from './money-sample.js';
import { MONEY_ON } from './config.js';
import { isAsk } from './today.js';
import { isOpen, day } from './ui.js';
import { createFood, FOOD_LOOKS } from './food/index.js';
import {
  SAMPLE_PERSON, SAMPLE_OTHER, SAMPLE_PEOPLE, SAMPLE_AREAS, sampleItems, SAMPLE_STATUS, SAMPLE_OPTIONS,
  sampleCards, samplePresses, sampleAdvance, sampleHealth,
} from './sample.js';

import { medallion } from './ornaments/medallion.js';
const SAMPLE = new URLSearchParams(location.search).has('sample');
// The adapting layout (src/sizes.css, html.sz in index.html): one page that uses the room it has.
const panesMq = matchMedia('(min-width: 900px)');
// Two panes: the list on the left, what was opened from it on the right. Threads is one screen and stays whole.
const panesOn = () => panesMq.matches && state.screen === 'app' && ['today', 'areas', 'more'].includes(state.tab);

// Sample looks: each one a screen with made-up data.
const LOOKS = [
  { id: 'today', label: 'As planned' },
  { id: 'status', label: 'Something wrong' },
  { id: 'done', label: 'All done' },
  { id: 'empty', label: 'Nothing waiting' },
  { id: 'moved', label: 'Tasks moved' },
  { id: 'loading', label: 'Loading' },
  { id: 'offline', label: 'Can’t reach' },
  { id: 'task', label: 'A task opened' },
  { id: 'task-done', label: 'A task done' },
  ...DRAFT_LOOKS.map(([id, label]) => ({ id, label })),
  { id: 'areas', label: 'Areas' },
  { id: 'area-kids', label: 'Kids opened' },
  { id: 'area-home', label: 'Home opened' },
  { id: 'threads', label: 'Threads' },
  { id: 'threads-wait', label: 'Just pressed' },
  { id: 'threads-running', label: 'Run running' },
  { id: 'threads-failed', label: 'Run failed' },
  { id: 'threads-gaveup', label: 'Didn’t finish' },
  { id: 'threads-other', label: 'Hussain’s thread' },
  { id: 'more', label: 'More' },
  { id: 'calls', label: 'Calls' },
  { id: 'errands', label: 'Errands' },
  { id: 'handed', label: 'For Hussain' },
  { id: 'purchases', label: 'Things to buy' },
  { id: 'purchase', label: 'Purchase options' },
  { id: 'money', label: 'Money' },
  { id: 'money-recent', label: 'Money, recent' },
  { id: 'money-bills', label: 'Money, coming up' },
  { id: 'money-watching', label: 'Money, watching' },
  { id: 'money-limits', label: 'Money, new limits' },
  { id: 'money-empty', label: 'Money, empty' },
  { id: 'system', label: 'System' },
  { id: 'system-ok', label: 'System fine' },
  ...CHANNEL_LOOKS,
  { id: 'telegram', label: 'Telegram' },
  { id: 'telegram-code', label: 'Linking code' },
  { id: 'telegram-linked', label: 'Telegram linked' },
  { id: 'telegram-maybe', label: 'Maybe sent' },
  { id: 'telegram-paused', label: 'Paused' },
  { id: 'telegram-resume', label: 'Resume' },
  { id: 'telegram-areas', label: 'Question areas' },
  { id: 'telegram-areas-picked', label: 'Areas picked' },
  ...FOOD_LOOKS,
  { id: 'review', label: 'Weekly review' },
  { id: 'review-answered', label: 'Review answered' },
  { id: 'review-none', label: 'No review yet' },
  { id: 'review-off', label: 'Review not on yet' },
  { id: 'garden', label: 'Your garden' },
  { id: 'garden-new', label: 'New garden' },
  { id: 'garden-full', label: 'Full bloom' },
  { id: 'task-timing', label: 'Timing a task' },
  { id: 'task-asked', label: 'How long it took' },
  { id: 'task-repeats', label: 'A task that repeats' },
  { id: 'task-repeats-never', label: 'Repeats: never' },
  { id: 'time', label: 'Your time' },
  { id: 'time-empty', label: 'Nothing timed' },
  { id: 'settings', label: 'Settings' },
  { id: 'day-full', label: 'Too full a day' },
  { id: 'day', label: 'What can wait' },
  { id: 'day-errands', label: 'Move an errand' },
  { id: 'day-task', label: 'Move a call' },
  { id: 'unlock-task', label: 'Waits for an answer' },
  { id: 'unlock-decision', label: 'Answer a decision' },
  { id: 'unlock-freed', label: 'Answered' },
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
  cw: { busy: '', error: '' }, sent: [],     // closing well (switched off)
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
  backup: null,                 // backup_health (real only); null: not read, nothing shown
  batch: null,                  // today's stored batch for me (real only), or null
  moves: null,                  // tasks the calendar check gave another day today (MOVES_ON), or null
  task: null,                   // { id, working, error }
  listWorking: '',              // item id whose Done box is saving
  add: null,                    // the Add sheet's state
  cards: null,                  // thread cards, all three threads, newest first (null: could not read)
  presses: [],                  // my presses, newest first, as presses_shown shows them
  run: { working: false, text: '', error: '', refusedWait: 0, refusedAt: 0, soon: null },
  thr: { stuckFor: '', stuckError: '', cardWorking: '', postText: '', postError: '', postWorking: false },
  threadsLook: 'threads',       // sample only: which Threads look is shown
  drafts: [],                   // drafts_shown: every live draft and the lately sent
  dr: {},                       // by draft id: the pick, her words and her feedback on this screen
  chats: newChannels(),         // WhatsApp and texts under More
  sys: newSys(),                // System under More: every check, and what went wrong
  tg: newTg(),                  // Telegram under More: switch, links, a linking code
  waits: [], unlockBusy: false, unlockLook: false,   // An answer unlocks: item_waits, a tap being saved, a sample look
  day: null, dayBusy: false, dayLook: false,   // Choosing the day: my_day, a tap being saved, a sample look
  money: newMoney(),            // Money under More (off on the real page until MONEY_ON)
  moneyLook: 'money',           // sample only: which Money look is shown
  loadedAt: 0,
  signin: { stage: 'email', email: '', error: '', working: '', waitSeconds: 0 },
};
let api = null;                 // data.js, loaded only outside the sample

function newSys() { return { health: null, working: false, error: '', phone: { is: '', working: false, error: '', note: '' } }; }
function newTg() {
  return { read: false, lost: false, groupSet: false, on: false, links: [], code: null, out: [], working: '', confirmUnlink: false, error: '',
    paused: null, pausedAt: null, as: '' };
}
function sampleTg(look) {
  const linkedAt = new Date(Date.now() - 2 * 86400000).toISOString();
  const tg = { ...newTg(), read: true, groupSet: true, on: true, links: [
    { person: 'hussain', linked_at: linkedAt, code_expires_at: null },
    { person: 'zainab', linked_at: look === 'telegram-linked' ? new Date().toISOString() : null, code_expires_at: null }] };
  if (look === 'telegram-code') tg.code = { code: 'K7QM-4TXP', expires_at: new Date(Date.now() + 10 * 60000).toISOString() };
  if (look === 'telegram-paused' || look === 'telegram-resume') {
    tg.paused = 'Someone else joined the group: Sam Example (a person).';
    tg.pausedAt = new Date(Date.now() - 25 * 60000).toISOString();
    if (look === 'telegram-resume') tg.as = 'hussain';
  }
  if (look === 'telegram-maybe') {
    const at = new Date(Date.now() - 40 * 60000).toISOString();
    tg.out = [{ id: 901, topic: 'today', status: 'maybe sent', failure: 'No clear answer from Telegram.', created_at: at, tried_at: at,
      text: 'Today: Call the dentist about Saturday (Health and insurance, due today). Renew the library books (Kids, due Fri).' }];
  }
  return tg;
}
let resendTimer = null;
let pollTimer = null;           // the 5-second re-read of a live press
let waitTimer = null;           // the one-minute countdown on the button

// The food screens (page/src/food/): shown in ?sample, and for real once its tables are live.
const food = createFood({ sample: SAMPLE, render: () => render(), toast: (t, k) => toast(t, k), go: (r) => go(r), back: () => back(),
  me: () => state.person, today: () => state.today || api?.householdToday(), api: () => api });   // started with no connection: the list's day is not known yet

// ---------- Small helpers ----------

// Toasts: saved in sage, errors in clay. An error stays at least 15 seconds (row RB2).
// How long a message stays: long enough to read at a large text size and, with Undo, to reach the button
// with VoiceOver. It does not leave while a finger, a mouse or the focus is on it.
const TOAST_MS = { error: 15000, undo: 12000, plain: 5000 };
function toast(text, kind = 'ok', undo = null) {
  const zone = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  const words = document.createElement('span');
  words.textContent = text;
  el.append(words);
  let b = null;
  if (undo) {   // a swipe can be taken back from its own message; the button is the very next thing after the words
    b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-undo'; b.textContent = 'Undo';
    b.id = `toast-undo-${toastCount += 1}`;
    b.setAttribute('aria-label', `Undo: ${text}`);
    b.addEventListener('click', (e) => { e.stopPropagation(); clearTimeout(timer); el.remove(); undo(); });
    el.append(' ', b);
  }
  const ms = kind === 'error' ? TOAST_MS.error : undo ? TOAST_MS.undo : TOAST_MS.plain;
  let timer = 0; let held = 0;
  const leave = () => { if (b && document.activeElement === b) document.activeElement.blur(); el.remove(); };
  const start = (t) => { clearTimeout(timer); timer = setTimeout(leave, t); };
  const hold = () => { held += 1; clearTimeout(timer); };
  const release = () => { held = Math.max(0, held - 1); if (!held) start(Math.min(ms, 4000)); };   // a little longer once it is let go
  el.addEventListener('focusin', hold); el.addEventListener('focusout', release);
  // A mouse that was already resting where the message comes up is not reading it: only one that moves on it holds it. Otherwise
  // the message would stay, and cover the button just pressed, until the mouse moves away.
  const rest = lastPoint; let over = false;
  const on = (e) => { if (!over && (e.clientX !== rest.x || e.clientY !== rest.y)) { over = true; hold(); } };
  const off = () => { if (over) { over = false; release(); } };
  el.addEventListener('pointerenter', on); el.addEventListener('pointermove', on); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
  zone.append(el);
  start(ms);
}
let toastCount = 0;
let lastPoint = { x: -1, y: -1 };   // where the mouse or finger was last
for (const t of ['pointerdown', 'pointermove']) document.addEventListener(t, (e) => { lastPoint = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });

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
  // Areas: every open item in all three spaces (decision D42; Hussain, Dec 17).
  // The other parent's items carry their name in the row. Today stays mine only.
  inMyView: () => state.items.filter(isOpen),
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


// ---------- Runs and threads: what the Threads screen needs ----------

const dateOf = (iso) => (api ? api.householdDateOf(iso) : localDate(new Date(iso)));
function whenOf(iso) {
  if (dateOf(iso) === state.today) return timeOf(iso);
  const tz = api ? { timeZone: 'America/New_York' } : {};
  return `${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', ...tz }).format(new Date(iso))}, ${timeOf(iso)}`;
}
function currentWait(now = Date.now()) {
  const r = state.run;
  const refusedLeft = r.refusedWait ? Math.max(0, Math.ceil(r.refusedWait - (now - r.refusedAt) / 1000)) : 0;
  return waitSeconds(state.presses, now, refusedLeft);
}
// What is known about my newest press, when it came too soon: only for the press it was read for.
const soonOf = (p) => (state.run.soon?.fire_id === p.fire_id ? state.run.soon : null);
function threadsView(r, tabs) {
  const p = latest(state.presses);
  const typed = document.getElementById('run-text')?.value ?? state.run.text;
  const d = describe(p, timeOf, Date.now(), { ...(p && soonOf(p)), wait: currentWait(), kept: !!typed.trim(), cards: state.cards });
  return {
    tab: r.tab || me().space, tabs, me: me(), other: other(), cards: state.cards, showDone: !!r.showDone,
    press: d && { ...d, url: p.session_url && /^https:\/\/claude\.ai\/code\//.test(p.session_url) ? p.session_url : '' },
    wait: currentWait(), runsToday: runsToday(state.presses, state.today, dateOf), run: state.run,
    ...state.thr, whenOf,
  };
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
      <div class="toasts" id="toasts" aria-live="polite"></div>
      <div class="frame">
        <div class="frame-inner">
          <button class="status-line" id="status-line" type="button" hidden></button>
          <button class="status-line is-ready" id="ready-line" type="button" hidden></button>
          <main class="scroll" id="scroll">
            <div class="page">
              <div class="corner corner-left">${corner()}</div>
              <div class="corner corner-right">${corner({ right: true })}</div>
              <div id="screen"></div>
              ${sampleBox}
            </div>
          </main>
          <div id="screen-foot"></div>
        </div>
      </div>
      <nav class="tabbar" aria-label="Main">${tabs}</nav>
      <div id="sheet-zone"></div>
    </div>`;
}

function backLabel() {
  const prev = state.stack[state.stack.length - 1];
  if (!prev) return 'Today';
  if (food.has(prev)) return food.backLabel(prev) || 'Back';
  return {
    today: 'Today', areas: 'Areas', area: prev.area, threads: 'Threads', more: 'More', calls: 'Calls',
    errands: 'Errands', handed: `For ${other().name}`, purchases: 'Things to buy', task: 'Back', telegram: 'Telegram',
  }[prev.name] || 'Back';
}

// Open since another day and not read again yet: the list is that day's, and says so.
const staleLine = () => (!SAMPLE && api && state.look !== 'offline' && state.today && api.householdToday() !== state.today
  ? `This list is from ${day(state.today, api.householdToday())}. Home Base reads it again when there is a connection.` : '');

function renderRoute() {
  const r = state.route;
  const today = state.today;
  if (food.has(r)) return { html: food.draw(r, backLabel()) };
  switch (r.name) {
    case 'task': {
      const it = item(r.id);
      if (!it) return { html: '<p class="quiet-line">This item is no longer here.</p>' };
      const t = state.task || {};
      return {
        html: renderTask({
          item: it, today, working: t.working || '', error: t.error || '',
          drafts: renderDrafts({ drafts: draftsOf(state.drafts, it.id), uis: state.dr, meId: me().id, timeOf: whenOf, reads: state.chats.data?.channels || null,
            open: isOpen(it) }),
          deciding: needsMe(state.drafts, it.id, me().id),
          doneAt: it.closed_at ? timeOf(it.closed_at) : '', back: backLabel(), repeats: repeatsOn(), people: state.people, move: dayOn() && it.owner_id === me().id ? moveButton(it, state.day, 'task', state.dayBusy || !!t.working) : '', hasOptions: SAMPLE && !!SAMPLE_OPTIONS[it.id],
          blocks: blocksBlock(it, { mine: it.owner_id === me().id, source: blockSource }),
          waits: unlockOn() ? waitBlock({ item: it, items: state.items, waits: state.waits, meId: me().id, today, working: state.unlockBusy || state.dayBusy || !!t.working }) : '',
          drop: !dropOn() || it.ask === true || it.charge === true ? '' : unlockOn() && it.owner_id === me().id && answeredNo(it, state.waits) ? 'wide' : 'quiet',
        }) + (closingOn(SAMPLE) ? closingBlock(it, state.cw.busy === `${it.id}:flip`) : ''),
      };
    }
    case 'areas': return { html: renderAreas({ areas: state.areas, items: views.inMyView() }) };
    case 'area': {
      const area = state.areas.find((a) => a.name === r.area);
      if (!area) return { html: renderAreas({ areas: state.areas, items: views.inMyView() }) };   // renamed or joined meanwhile
      return { html: renderArea({ area, areas: state.areas, items: views.inMyView(), chip: r.whom || '', today, meId: me().id }) };
    }
    case 'threads': {
      const tabs = [me(), other()].map((p) => ({ id: p.space, label: p.name })).concat([{ id: 'shared', label: 'Shared' }]);
      return { html: renderThreads(threadsView(r, tabs)) };
    }
    case 'more': {
      const counts = {
        calls: views.calls().filter(isOpen).length,
        errands: views.errands().filter(isOpen).length,
        handed: views.handed().length,
        purchases: views.purchases().length,
        closing: closingOn(SAMPLE) ? closingAsks(cwView()).length : null,
        review: state.reviewWaits || null,   // gone when all is answered
        motion: closingOn(SAMPLE) ? motionTotal(cwView()) : null,
        cleanup: state.cleanup ?? null,
      };
      return { html: renderMore({ person: me(), other: other(), counts, food: food.shown, system: SAMPLE || !!state.sys.health, settings: SETTINGS_ON, gardenGame: GARDEN_GAME, money: SAMPLE || MONEY_ON, channels: SAMPLE || !!state.chats.data }) };
    }
    case 'motion': return { html: motionScreen(cwView(), { back: backLabel() }) };
    case 'closing': return { html: closingScreen(cwView(), { busy: state.cw.busy, error: state.cw.error, back: backLabel() }) };
    case 'calls': return { html: renderCalls({ items: views.calls(), today, working: state.listWorking || state.dayBusy, dayOn: dayOn(), day: state.day }) };
    case 'errands': return { html: renderErrands({ items: views.errands(), today, working: state.listWorking || state.dayBusy, dayOn: dayOn(), day: state.day }) };
    case 'day': {
      const byId = new Map(state.items.map((i) => [i.id, i]));
      const plate = computeLists(views.mine(), today, SAMPLE ? null : state.batch, byId).plate.filter((i) => !rests(i, state.waits, today));
      plate.push(...givenToday(views.mine(), state.day).filter((i) => !plate.some((p) => p.id === i.id)));
      return { html: renderDay({ day: state.day, plate, byId, other: other(), back: backLabel(), working: state.dayBusy }) };
    }
    case 'handed': return { html: renderHanded({ items: views.handed(), other: other(), today }) };
    case 'purchases': return {
      html: renderPurchases({ items: views.purchases(), today, withOptions: new Set(SAMPLE ? Object.keys(SAMPLE_OPTIONS) : []) }),
    };
    case 'purchase': return { html: renderPurchase({ item: item(r.id), options: SAMPLE_OPTIONS[r.id], chosen: r.chosen || 0 }) };
    case 'money': return { html: renderMoney({ money: state.money, view: r.view, today, back: backLabel() }) };
    case 'system': return { html: renderSystem({ sys: state.sys }) };
    case 'channels': return { html: renderChannels(state.chats) };
    case 'telegram': return { html: SAMPLE && state.tg.as === 'hussain'
      ? renderTelegram({ person: other(), other: me(), tg: state.tg })
      : renderTelegram({ person: me(), other: other(), tg: state.tg }) };
    case 'settings': return { html: renderSettings({ back: backLabel(), count: (name) => views.inMyView().filter((i) => i.area === name).length }) };
    case 'telegram-areas': return { html: renderQuestions({ areas: state.areas, back: backLabel() }) };
    case 'review':
    case 'time':
    case 'garden': return { html: renderStage6(r.name, { today, back: backLabel() }) };
    default: {
      const batch = SAMPLE ? null : withBack(state.batch, state.moves, today);
      const byId = new Map(state.items.map((i) => [i.id, i]));
      const lists = computeLists(views.mine(), today, batch, byId);
      lists.plate = lists.plate.filter((i) => !rests(i, state.waits, today));
      if (unlockOn() && lists.fromBatch) lists.plate.push(...freedToday(views.mine(), state.waits, today).filter((i) => !lists.plate.some((p) => p.id === i.id)));
      if (dayOn() && lists.fromBatch) lists.plate.push(...givenToday(views.mine(), state.day).filter((i) => !lists.plate.some((p) => p.id === i.id)).map((i) => ({ ...i, overdue: isOpen(i) && !!i.due_on && i.due_on < today })));
      return renderToday({
        under: state.chip ? '' : (unlockOn() ? awaitedLines(awaited(state.items, state.waits, me().id, today)) : '')
          + (dayOn() ? dayDoor(state.day, noMinutes(state.day) && unsetHint.on(today)) + weekBlock(state.day, state.dayBusy) : ''),
        person: me(), lists, look: state.look, chip: state.chip, hint: !swipeHint.seen(), today,
        status: staleLine() || (SAMPLE ? (state.look === 'status' ? SAMPLE_STATUS : dayLineNow()) : state.look === 'offline' ? '' : draftLine(state.drafts, me().id, state.items, state.today) || (state.sys.health ? (systemLine(state.sys.health) || dayLineNow() || statusLine('', batch)) : (backupLine(state.backup) || pausedLine(state.tg) || telegramLine(state.tg.out) || dayLineNow() || statusLine('', batch)))), now: new Date(),
        moves: state.moves?.today === today && !['loading', 'offline'].includes(state.look) ? movesLine(movedNow(state.moves, byId), today) : '',
        ready: SAMPLE || state.look === 'offline' ? '' : readyLine(ready()),   // a line of its own: no warning may hide it
      });
    }
  }
}

// Two panes (draft, direction B): Today's list on the left, the opened item on the right.
// The route and the stack stay exactly as on a phone, so narrowing the window (or closing the Duo) shows the same item full width.
function renderPanes() {
  const here = state.route;
  const opened = state.stack.length > 0;
  let list = null;
  if (opened) {
    const { stack } = state;
    const left = leftStep();
    state.route = stack[left]; state.stack = stack.slice(0, left);   // so its Back names the screen before it, not itself
    try { list = renderRoute(); } finally { state.route = here; state.stack = stack; }
  } else {
    list = renderRoute();
  }
  const detail = opened ? renderRoute().html
    : `<div class="pane-empty">${medallion({ height: 64 })}<p>Choose something on the left<br>to see it here.</p></div>`;
  return { status: list.status, ready: list.ready, html: `<div class="panes"><div class="pane-list" id="pane-list">${list.html}</div><section class="pane-detail" id="pane-detail" aria-label="Opened">${detail}</section></div>` };
}
// Which step of the stack is on the left: the last list. A task opened from another task (one that waits, and its
// decision) takes the right side, so the list stays and no two tasks are ever drawn at once.
const leftStep = () => { let n = state.stack.length - 1; while (n > 0 && state.stack[n].name === 'task') n -= 1; return n; };
let paneShows = '';   // what the right side showed when it was last drawn
// Light the row on the left that is open on the right.
function markOpen() {
  const r = state.route;
  const list = document.getElementById('pane-list');
  if (!list || !state.stack.length) return;
  const sel = food.has(r) ? food.rowOf(r) : r.name === 'task' ? `[data-item="${CSS.escape(String(r.id))}"]` : r.name === 'area' ? `[data-area="${CSS.escape(r.area)}"]` : `[data-go="${r.name}"]`;
  list.querySelector(sel)?.classList.add('is-open');
}

// Keep what was typed in the Threads boxes when the screen is drawn again.
function keepThreadInputs() {
  const run = document.getElementById('run-text');
  if (run) state.run.text = run.value;
  const stuckBox = document.getElementById('stuck-reason');
  if (stuckBox) state.thr.stuckText = stuckBox.value;
  const post = document.getElementById('post-text');
  if (post) state.thr.postText = post.value;
  food.keep();
  for (const t of document.querySelectorAll('[data-draft-text]')) { const u = state.dr[t.dataset.draftText]; if (u && u.editing) u.text = t.value; }
  for (const t of document.querySelectorAll('[data-draft-feedback]')) { const u = state.dr[t.dataset.draftFeedback]; if (u) u.feedback = t.value; }
}

// ---- Keeping the place (VoiceOver, a keyboard) ----
// Every change draws the screen again, so the control someone was on is a new element afterwards and the
// focus, and with it VoiceOver's place, is lost. After each draw: the focus goes back to the same control
// (by its id); if that is gone, to the heading of the part it was in; and when a screen opens, to that
// screen's heading, or back to the control that opened it when stepping back. Never while typing, never
// with a scroll, and with nothing to see: a heading shows no focus ring.
const TYPING = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const place = { id: '', at: 0, key: null, depth: 0, openers: new Map(), mine: null };
const PLACE_MS = 20000;   // a press counts for the redraws that follow it (a slow save), not for ones much later
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('button, a[href], [role="button"], [role="checkbox"], summary');
  if (b?.id) { place.id = b.id; place.at = Date.now(); }
}, true);
document.addEventListener('focusin', (e) => {
  if (e.target === place.mine) return;
  if (e.target.id && !e.target.matches(TYPING)) { place.id = e.target.id; place.at = Date.now(); } else place.id = '';
});
const placeKey = () => JSON.stringify([state.screen, state.tab, state.route.name, state.route.id ?? null, state.route.area ?? null, state.route.view ?? null]);
const partOf = (el) => el?.closest?.('[role="dialog"], #pane-detail, #pane-list, #screen')?.id || 'screen';
function focusQuietly(el) {
  if (!el) return false;
  place.mine = el;
  el.focus({ preventScroll: true });
  place.mine = null;
  return document.activeElement === el;
}
function focusHeading(partId) {
  for (const box of [document.getElementById(partId), document.getElementById('screen')]) {
    const h = box && [...box.querySelectorAll('h1, h2')].find((x) => x.getClientRects().length);
    if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); return focusQuietly(h); }
  }
  return false;
}
function render() {
  const before = document.activeElement;
  const wasTyping = Boolean(before?.matches?.(TYPING));
  const typedId = wasTyping ? before.id : '';
  const held = place.id && (before?.id === place.id || Date.now() - place.at < PLACE_MS) ? place.id : '';
  const part = held ? partOf(document.getElementById(held)) : 'screen';
  const lastKey = place.key; const lastDepth = place.depth;
  drawScreen();
  const key = placeKey();
  place.key = key; place.depth = state.stack.length;
  if (lastKey === null) return;                                              // the first draw: leave the focus alone
  const now = document.activeElement;
  if (now?.matches?.(TYPING)) return;                                        // someone is typing
  if (wasTyping && typedId && document.getElementById(typedId)) return;      // their box was drawn again: not ours to touch
  const dialog = document.querySelector('[role="dialog"]');
  if (key !== lastKey) {
    // A screen opened or closed.
    if (held && place.depth > lastDepth) place.openers.set(lastKey, held);
    place.id = '';
    if (dialog) return;
    const opener = place.depth < lastDepth || !place.depth ? place.openers.get(key) : '';
    place.openers.delete(key);
    if (opener && focusQuietly(document.getElementById(opener))) { place.id = opener; place.at = Date.now(); return; }
    focusHeading(document.getElementById('pane-detail') && state.stack.length ? 'pane-detail' : 'screen');
    return;
  }
  if (!held) return;
  if (now && now !== document.body && now.id === held) return;               // still there and still focused
  if (now && now !== document.body && now.isConnected && now !== before) return;   // the drawing chose a place itself
  const same = document.getElementById(held);
  if (dialog) { if (same && dialog.contains(same)) focusQuietly(same); return; }
  if (focusQuietly(same)) return;
  focusHeading(part);
}

function drawScreen() {
  keepThreadInputs();
  keepMoneyTyped();
  const screen = document.getElementById('screen');
  const shellEl = document.getElementById('shell');
  const line = document.getElementById('status-line'); const readyBar = document.getElementById('ready-line');
  const signin = state.screen === 'signin';
  shellEl.classList.toggle('no-tabbar', signin || food.fullScreen(state.route));
  if (signin) {
    line.hidden = true; readyBar.hidden = true;
    shutChoices(); window.homeBaseGarden?.close();   // nothing lies over the sign-in screen
    screen.innerHTML = renderSignin(state.signin);
  } else if (state.screen === 'loading') {
    line.hidden = true; readyBar.hidden = true;
    screen.innerHTML = renderToday({ person: { name: '' }, lists: computeLists([], ''), look: 'loading', chip: null, status: '', now: new Date() }).html;
  } else if (state.route.name === 'cleanup') {
    // The clean-up screen draws and saves by itself (src/cleanup); the app only gives it the place.
    line.hidden = true;
    showCleanup(screen, { api: cleanupApiFor({ sample: SAMPLE, db: api?.db, me: me().space }), me: me() });
  } else {
    leaveCleanup();
    const { html, status = '', ready: waits = '' } = panesOn() ? renderPanes() : renderRoute();
    // The right side scrolls by itself: drawn again with the same thing open, it stays where the parent was.
    const place = document.getElementById('pane-detail')?.scrollTop || 0;
    screen.innerHTML = html;
    if (panesOn()) {
      markOpen();
      const open = JSON.stringify([state.route.name, state.route.id, state.route.area]);
      const detail = document.getElementById('pane-detail');
      if (place && paneShows === open) detail.scrollTop = place;
      paneShows = open;
    }
    line.hidden = !status;
    line.textContent = status;
    readyBar.hidden = !waits;
    readyBar.textContent = waits;
  }
  document.getElementById('screen-foot').innerHTML = !signin && state.screen === 'app' ? food.foot(state.route) : '';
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
  document.getElementById('screen-foot').toggleAttribute('inert', !!sheetHtml);
  document.querySelector('.tabbar').toggleAttribute('inert', !!sheetHtml);
  // Sample looks: light the current one.
  for (const b of document.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === currentLook()));
}

function currentLook() {
  if (state.screen === 'signin') return state.signin.stage === 'code' ? 'signin-code' : 'signin';
  if (state.add) return 'add';
  const r = state.route;
  if (food.has(r)) return food.look();
  if (r.name === 'today') return state.look;
  if (r.name === 'task' && state.draftLook) return state.draftLook;
  if (r.name === 'task' && /^task-(timing|asked|repeats|repeats-never)$/.test(state.s6look)) return state.s6look;
  if (r.name === 'task') return item(r.id)?.state === 'done' ? 'task-done' : 'task';
  if (r.name === 'area') return `area-${(r.area || '').toLowerCase()}`;
  if (r.name === 'threads') return SAMPLE ? state.threadsLook : 'threads';
  if (r.name === 'money') return r.view === 'recent' || r.view === 'bills' ? `money-${r.view}` : state.moneyLook;
  if (r.name === 'system') return state.sys.health?.problems.length ? 'system' : 'system-ok';
  if (r.name === 'channels') return state.chatsLook;
  if (r.name === 'telegram') {
    const mine = state.tg.links.find((l) => l.person === me().space);
    if (state.tg.paused) return state.tg.as === 'hussain' ? 'telegram-resume' : 'telegram-paused';
    if (state.tg.out.length) return 'telegram-maybe';
    return mine && mine.linked_at ? 'telegram-linked' : state.tg.code ? 'telegram-code' : 'telegram';
  }
  if (isStage6(r.name) || (SAMPLE && r.name === 'telegram-areas')) return state.s6look || r.name;
  return r.name;
}

// ---------- Navigation ----------

// A long task's blocks: the database's, or made up in the sample.
const sampleBlocks = {};
const blockSource = SAMPLE ? async () => ({ blocksOf: async (id) => ({ blocks: Math.min(8, Math.round((item(id).usual_minutes + 10) / 25)), finished: sampleBlocks[id] || 0, stars: 2, back: !!sampleBlocks[id] }),
  async block(id, undo) { sampleBlocks[id] = Math.max(0, (sampleBlocks[id] || 0) + (undo ? -1 : 1)); return this.blocksOf(id); } }) : () => import('./data6.js');

// What the Stage 6 screens need from here.
const stage6Ctx = {
  render, toast, noAnswer: (err) => !SAMPLE && api.noAnswer(err),
  source: () => import('./data6.js'),
  isMine: (i) => i.owner_id === me().id,
  isToday: (iso) => dateOf(iso) === state.today,
  plainError: (err, during) => (api ? api.plainError(err, during) : 'That change was not saved. Try again.'),
  reviewCounted: (n) => { state.reviewWaits = n; },
  itemsChanged: (id = '', closed = false) => { edits += 1; if (id) tellEmail(id, closed); if (!SAMPLE) loadAll({ quiet: true }); },   // an agreed suggestion moved an item, or closed it
};

const settingsCtx = {
  render, toast, noAnswer: stage6Ctx.noAnswer,
  source: () => import('./data-settings.js'),
  plainError: stage6Ctx.plainError,
  areasChanged: stage6Ctx.itemsChanged,   // the items and areas are read again
  saved: () => { if (DAY_ON && !SAMPLE) refreshDay(); },   // other minutes: the day may fit now, or not any more
};
// What "an answer unlocks" needs from here.
const unlockOn = () => UNLOCK_ON || state.unlockLook;
const unlockCtx = {
  who: () => me()?.id,
  item: () => item(state.route.id), items: () => state.items, waits: () => state.waits,
  source: async () => (SAMPLE ? state.unlockSample : api.unlockSource),
  busy: (on) => { if (on && (state.unlockBusy || state.dayBusy || state.listWorking || state.task?.working)) return false; state.unlockBusy = on; render(); return true; },
  toast, plainError: (err) => (api ? api.plainError(err, 'change') : 'That change was not saved. Try again.'),
  answered: (id) => tellEmail(id, true),   // a Yes or a No closes the decision, and an email still waiting on it ends
  // What one tap frees is another task, so everything is read again.
  reload: async () => { edits += 1; if (SAMPLE) state.waits = state.unlockSample.waits(); else await loadAll({ quiet: true }); },
};

// What Choosing the day needs from here.
const dayOn = () => DAY_ON || state.dayLook;
const dropOn = () => NOT_NEEDED_ON || state.dayLook || state.unlockLook;
const dayLineNow = () => (dayOn() ? dayLine(state.day) : '');
const dayCtx = {
  who: () => me()?.id,
  today: () => state.today, day: () => state.day, setDay: (d) => { edits += 1; dayNo += 1; state.day = d; }, item, other,
  putItem: (i) => { state.items = state.items.map((x) => (x.id === i.id ? i : x)); },
  source: async () => (SAMPLE ? state.daySample : api.daySource),
  later: (id) => laterFromDay(id), dropOn: () => dropOn(), drop: (id) => laterFromDay(id, 'drop'),
  busy: (on) => { if (on && (state.dayBusy || state.listWorking)) return false; state.dayBusy = on; render(); return true; },
  toast, plainError: (err) => (api ? api.plainError(err, 'change') : 'That change was not saved. Try again.'),
  reload: () => { if (!SAMPLE) loadAll({ quiet: true }); },
};
let dayNo = 0;   // a total asked for before a choice was saved never replaces the newer one
async function refreshDay() {
  const no = dayNo += 1; const who = me()?.id;
  const d = await api.myDay().catch(() => null);
  if (d && no === dayNo && me()?.id === who && !state.dayBusy) { state.day = d; render(); }
}
async function laterFromDay(id, kind = 'later') {
  if (!dayCtx.busy(true)) return;
  const who = me()?.id;   // as in clickDay: what comes back to the other parent on this phone belongs to nobody
  try {
    const before = item(id);
    const after = await applyChange(id, kind, kind === 'drop');
    if (me()?.id !== who) return;
    if (kind === 'drop') toast(CHANGES.drop.saved(), 'ok', () => undoSwipe(id, before, after));
    if (SAMPLE) state.day = { ...state.day, choices: state.day.choices.filter((c) => c.item_id !== id) };
    else {
      const d = await api.myDay().catch(() => state.day);   // saved either way
      if (me()?.id !== who) return;
      state.day = d;
    }
  } catch (err) {
    if (me()?.id !== who) return;
    if (err.kind === 'changed') { dayCtx.busy(false); await changedMeanwhile(); return; }
    toast(dayCtx.plainError(err), 'error');
  }
  dayCtx.busy(false);
}
const questionsCtx = { render, toast, areas: () => state.areas, source: () => import('./questions-data.js'), plainError: stage6Ctx.plainError };

function scrollTop() { document.getElementById('scroll').scrollTo({ top: 0 }); }

function go(route) {
  const swap = panesOn();   // two panes: the list stays where it is
  state.stack.push(state.route);
  state.route = route;
  state.task = null;
  if (route.name === 'money') { state.money.error = ''; state.money.showLast = false; if (!SAMPLE) loadMoney(); }
  if (route.name === 'system' && !SAMPLE) loadPhone();
  if (route.name === 'telegram') { state.tg.confirmUnlink = false; state.tg.error = ''; if (!SAMPLE) loadTg(); }
  if (route.name === 'telegram-areas') openQuestions(questionsCtx);
  else if (route.name === 'settings') openSettings(settingsCtx);
  else if (isStage6(route.name)) openStage6(route.name, stage6Ctx); else render();
  if (!swap) scrollTop();
}

// Opened from Today itself (a card's symbol, the line at the top): in two panes it takes the place of what is open on the
// right, whatever that is, so Today stays on the left.
function goFromToday(route) {
  if (panesOn() && state.stack.length) { state.route = state.stack[0]; state.stack = []; }
  go(route);
}

function back() {
  state.route = state.stack.pop() || { name: state.tab };
  state.task = null;
  render();
  if (!panesOn()) scrollTop();
}

function openTab(tab) {
  state.tab = tab;
  state.stack = [];
  state.route = { name: tab };
  state.task = null;
  if (tab === 'today') state.chip = null;
  if (tab === 'more') {
    const { person } = state;
    cleanupLeft(cleanupApiFor({ sample: SAMPLE, db: api?.db, me: me().space })).then((n) => {
      if (state.person !== person) return;   // counted for the parent who left
      if (n !== state.cleanup) { state.cleanup = n; if (state.route.name === 'more') render(); }
    });
  }
  render();
  scrollTop();
}

// ---------- Sample ----------

function loadSample() {
  state.moves = null;
  state.today = localDate(new Date());
  state.person = SAMPLE_PERSON;
  state.people = SAMPLE_PEOPLE;
  state.areas = SAMPLE_AREAS;
  state.items = sampleItems(state.today).map((i) => (i.closed_at === 'today' ? { ...i, closed_at: new Date().toISOString() } : i));
  // The made-up tasks join the sample only when the address asks for them (?sample&closing), so the plain sample stays the same once the switch is on.
  if (SAMPLE && new URLSearchParams(location.search).has('closing')) Object.assign(state, closingSample(state.items, state.today, SAMPLE_PERSON, SAMPLE_OTHER));
  state.cards = sampleCards();
  state.presses = samplePresses('threads');
  state.run = { working: false, text: '', error: '', refusedWait: 0, refusedAt: 0, soon: null };
  state.thr = { stuckFor: '', stuckError: '', cardWorking: '', postText: '', postError: '', postWorking: false };
  state.threadsLook = 'threads';
  state.tg = sampleTg('telegram');
  state.money = sampleMoney(state.today, 'money');
  state.moneyLook = 'money';
  state.draftLook = '';
  state.dr = {};
  setDrafts([]);
  state.chats = sampleChannels('channels');
  state.chatsLook = 'channels';
  state.s6look = '';
  resetStage6(sampleStage6('', state.today));
  resetSettings(sampleSettings());
  resetQuestions(sampleQuestions(''));
  state.screen = 'app';
}

function applySampleLook(look) {
  loadSample();
  state.chip = null;
  state.add = null;
  state.stack = [];
  state.task = null;
  state.look = 'today';
  state.unlockLook = look.startsWith('unlock'); state.waits = []; state.unlockBusy = false;
  if (state.unlockLook) {
    state.unlockSample = sampleUnlock({ today: state.today, look, get: item, set: (id, p) => { state.items = state.items.map((i) => (i.id === id ? { ...i, ...p } : i)); } });
    state.waits = state.unlockSample.waits();
  }
  state.dayLook = look.startsWith('day'); state.day = null; state.dayBusy = false;
  if (state.dayLook) {
    state.daySample = sampleDay({ today: state.today, items: () => state.items, me: SAMPLE_PERSON, other: other() });
    state.day = state.daySample.day();
  }
  const routes = {
    day: ['today', [{ name: 'today' }], { name: 'day' }],
    'day-errands': ['more', [{ name: 'more' }], { name: 'errands' }],
    'day-task': ['today', [{ name: 'today' }], { name: 'task', id: 's6' }],
    'unlock-task': ['today', [{ name: 'today' }], { name: 'task', id: 's8' }],
    'unlock-freed': ['today', [{ name: 'today' }], { name: 'task', id: 's8' }],
    'unlock-decision': ['today', [{ name: 'today' }], { name: 'task', id: 's4' }],
    task: ['today', [{ name: 'today' }], { name: 'task', id: 's1' }],
    'task-done': ['today', [{ name: 'today' }], { name: 'task', id: 's7' }],
    ...Object.fromEntries(DRAFT_LOOKS.map(([id]) => [id, ['today', [{ name: 'today' }], { name: 'task', id: 's2' }]])),
    areas: ['areas', [], { name: 'areas' }],
    'area-kids': ['areas', [{ name: 'areas' }], { name: 'area', area: 'Kids' }],
    'area-home': ['areas', [{ name: 'areas' }], { name: 'area', area: 'Home' }],
    threads: ['threads', [], { name: 'threads' }],
    'threads-wait': ['threads', [], { name: 'threads' }],
    'threads-running': ['threads', [], { name: 'threads' }],
    'threads-failed': ['threads', [], { name: 'threads' }],
    'threads-gaveup': ['threads', [], { name: 'threads' }],
    'threads-other': ['threads', [], { name: 'threads', tab: 'hussain' }],
    more: ['more', [], { name: 'more' }],
    calls: ['more', [{ name: 'more' }], { name: 'calls' }],
    errands: ['more', [{ name: 'more' }], { name: 'errands' }],
    handed: ['more', [{ name: 'more' }], { name: 'handed' }],
    purchases: ['more', [{ name: 'more' }], { name: 'purchases' }],
    purchase: ['today', [{ name: 'today' }, { name: 'task', id: 's1' }], { name: 'purchase', id: 's1' }],
    money: ['more', [{ name: 'more' }], { name: 'money' }],
    'money-recent': ['more', [{ name: 'more' }], { name: 'money', view: 'recent' }],
    'money-bills': ['more', [{ name: 'more' }], { name: 'money', view: 'bills' }],
    'money-watching': ['more', [{ name: 'more' }], { name: 'money' }],
    'money-limits': ['more', [{ name: 'more' }], { name: 'money' }],
    'money-empty': ['more', [{ name: 'more' }], { name: 'money' }],
    system: ['more', [{ name: 'more' }], { name: 'system' }],
    'system-ok': ['more', [{ name: 'more' }], { name: 'system' }],
    ...Object.fromEntries(CHANNEL_LOOKS.map((l) => [l.id, ['more', [{ name: 'more' }], { name: 'channels' }]])),
    telegram: ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-code': ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-linked': ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-maybe': ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-paused': ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-resume': ['more', [{ name: 'more' }], { name: 'telegram' }],
    'telegram-areas': ['more', [{ name: 'more' }, { name: 'telegram' }], { name: 'telegram-areas' }],
    'telegram-areas-picked': ['more', [{ name: 'more' }, { name: 'telegram' }], { name: 'telegram-areas' }],
    review: ['more', [{ name: 'more' }], { name: 'review' }],
    'review-answered': ['more', [{ name: 'more' }], { name: 'review' }],
    'review-none': ['more', [{ name: 'more' }], { name: 'review' }],
    'review-off': ['more', [{ name: 'more' }], { name: 'review' }],
    'task-timing': ['today', [{ name: 'today' }], { name: 'task', id: 's2' }],
    'task-asked': ['today', [{ name: 'today' }], { name: 'task', id: 's7' }],
    'task-repeats': ['today', [{ name: 'today' }], { name: 'task', id: 's14' }],
    'task-repeats-never': ['today', [{ name: 'today' }], { name: 'task', id: 's14' }],
    time: ['more', [{ name: 'more' }], { name: 'time' }],
    'time-empty': ['more', [{ name: 'more' }], { name: 'time' }],
    settings: ['more', [{ name: 'more' }], { name: 'settings' }],
    garden: ['more', [{ name: 'more' }], { name: 'garden' }],
    'garden-new': ['more', [{ name: 'more' }], { name: 'garden' }],
    'garden-full': ['more', [{ name: 'more' }], { name: 'garden' }],
  };
  if (look === 'signin' || look === 'signin-code') {
    state.screen = 'signin';
    state.signin = { stage: look === 'signin' ? 'email' : 'code', email: 'zainab@example.com', error: '', working: '', waitSeconds: 0 };
  } else if (routes[look] || food.isLook(look)) {
    const [tab, stack, route] = routes[look] || food.sampleRoute(look);
    if (food.isLook(look) || look === 'more') food.sampleLook(look);
    state.tab = tab; state.stack = stack; state.route = route;
    if (look.startsWith('draft')) { state.draftLook = look; setDrafts(sampleDrafts(look)); }
    if (isStage6(route.name)) { state.s6look = look; resetStage6(sampleStage6(look, state.today)); openStage6(route.name, stage6Ctx); }
    if (route.name === 'settings') openSettings(settingsCtx);
    if (route.name === 'task') { state.s6look = look; }
    if (look === 'task-repeats') state.items = state.items.map((i) => (i.id === route.id ? { ...i, repeat: sampleRepeat('year', i, state.today) } : i));
    if (tab === 'threads') { state.presses = samplePresses(look); state.threadsLook = look; }
    if (route.name === 'telegram') state.tg = sampleTg(look);
    if (route.name === 'money') { state.money = sampleMoney(state.today, look); state.moneyLook = look; }
    if (route.name === 'telegram-areas') { state.s6look = look; resetQuestions(sampleQuestions(look)); openQuestions(questionsCtx); }
    if (route.name === 'channels') { state.chats = sampleChannels(look); state.chatsLook = look; }
    if (route.name === 'system') state.sys = { ...newSys(), health: sampleHealth(look === 'system'), phone: { is: look === 'system' ? 'off' : 'on', working: false, error: '', note: '' } };
  } else {
    state.tab = 'today';
    state.route = { name: 'today' };
    if (look === 'add') state.add = newAddState(state.person);
    else state.look = look === 'day-full' ? 'today' : look;
    if (look === 'moved') {   // made up: two ordinary tasks that the calendar check gave another day
      const day2 = (n) => localDate(new Date(Date.now() + n * 86400000));
      state.moves = { today: state.today, back: [], moved: [{ id: 1, item_id: 's8', to: day2(1) }, { id: 2, item_id: 's10', to: day2(1) }] };
      state.items = state.items.map((i) => (['s8', 's10'].includes(i.id) ? { ...i, plate_on: day2(1) } : i));
    }
  }
}

function readHash() {
  const m = location.hash.match(/look=([a-z-]+)/);
  return m && LOOKS.some((l) => l.id === m[1]) ? m[1] : 'today';
}

// ---------- Real ----------

let left = null;                // whose screen it was when the sign-in ran out, and where
let signedInAs = '';            // whose sign-in the last read used
let loadNo = 0;                 // the newest read; an older one, or one from before Sign out, is dropped
let edits = 0;                  // changes saved from this page; a read that overlaps one is read again

// Nothing one parent typed or picked is shown to the other.
function forgetTyped() {
  Object.assign(state, { add: null, dr: {}, task: null, run: { working: false, text: '', error: '', refusedWait: 0, refusedAt: 0, soon: null },
    thr: { stuckFor: '', stuckText: '', stuckError: '', cardWorking: '', postText: '', postError: '', postWorking: false } });
  resetStage6(); resetQuestions(); resetBlocks(); newIds.clear(); unclear.clear(); state.listWorking = '';
}

async function loadAll({ quiet = false } = {}) {
  let no = ++loadNo;
  const editsBefore = edits; const unsureBefore = unsure; const unclearBefore = [...unclear]; const cwErrorBefore = state.cw.error;
  if (!quiet) { state.screen = 'loading'; render(); }
  try {
    const session = await api.currentSession();
    if (no !== loadNo) return;
    if (!session) {
      if (state.screen === 'app' && me()?.id) {
        keepTitle(); left = { id: me().id, route: state.route, stack: state.stack, tab: state.tab };
        toast('Your sign-in ran out. Sign in again: what you typed is kept.', 'error');
      }
      state.screen = 'signin'; render(); return;
    }
    // Another parent on this phone: the first one's words, lists and name go before anything is read, since that read can fail.
    if (signedInAs && signedInAs !== session.user.id) {
      wipe(); left = null; no = loadNo;
      state.screen = 'loading'; render();
      phoneState(api).catch(() => {});   // notices for the first parent stop on this phone
    }
    else if (!signedInAs) phoneState(api).catch(() => {});   // a page just opened: a notice number that is not this parent's stops here
    signedInAs = session.user.id;
    const [person, people, areas, items, cards, backup, out, pause, health, drafts, chats] = await Promise.all([
      api.me(session), api.loadPeople(), api.loadAreas(), api.loadItems(), api.loadThreads().catch((e) => { notSure(e); return quiet ? state.cards : null; }),
      api.loadBackupHealth().catch(() => null), api.loadOutboxProblems().catch(() => null),
      api.loadTelegramPause().catch(() => null), api.loadSystemHealth().catch((e) => { notSure(e); return null; }),
      api.loadDrafts().catch((e) => { notSure(e); return state.drafts; }),
      api.loadChannels().catch((e) => { notSure(e); return null; }),
    ]);
    const today = api.householdToday();
    const [presses, batch, myDay, waits, moves] = await Promise.all([
      api.loadPresses(person.space).catch(() => state.presses),
      api.loadBatch(person.space, today).catch((e) => { notSure(e); return state.batch && state.batch.batch_date === today ? state.batch : null; }),
      DAY_ON ? api.myDay().catch((e) => { notSure(e); return state.day?.today === today ? state.day : null; }) : null,
      UNLOCK_ON ? api.loadWaits().catch((e) => { notSure(e); return state.waits; }) : [],
      MOVES_ON ? api.loadMoves().catch((e) => { notSure(e); return state.moves; }) : null,   // it is of one day: movesLine and withBack look at which
    ]);
    // A message that may have been sent, on a task closed too long ago to be in the list: Today's line must be able to open it.
    const lost = [...new Set((drafts || []).filter((d) => ['sending', 'maybe sent'].includes(d.state) && !items.some((i) => i.id === d.item_id)).map((d) => d.item_id))];
    if (lost.length) items.push(...await api.loadItemsById(lost).catch(() => []));
    if (no !== loadNo) return;
    if (edits !== editsBefore) { loadAll({ quiet }); return; }
    if (unsure === unsureBefore) { unsure = 0; if (cwErrorBefore === state.cw.error) state.cw.error = ''; }   // read again since: the list shows how it stands
    readAgain(unclearBefore, drafts !== state.drafts, cards !== state.cards);
    if (left && left.id !== person.id) forgetTyped();   // the other parent signed in on this phone
    if (out) state.tg.out = out;
    if (pause) Object.assign(state.tg, pause);
    if (health || !quiet) state.sys.health = health;   // a quiet read that failed keeps what was known (each check says when)
    if (!state.chats.working) state.chats.data = chats || (quiet ? state.chats.data : null);
    Object.assign(state, { person, people, areas, items, cards, backup, presses, batch, day: myDay, waits, moves, today, loadedAt: Date.now() });
    keepThreadInputs();
    setDrafts(drafts);
    if (!SAMPLE && Date.now() - triedStuck >= STUCK_AGAIN_MS) { triedStuck = Date.now(); setTimeout(sendStuck, 0); }
    import('./data6.js').then((six) => six.countReview()).then((n) => { if (no !== loadNo) return; state.reviewWaits = n; render(); }, () => {});   // not known: no number
    if (closingOn(SAMPLE)) api.loadSent().then((sent) => { if (no !== loadNo) return; state.sent = sent; render(); }, () => {});   // not after sign-out
    if (items.length >= api.LOAD_LIMIT) toast('The list is very long; some older items are not shown.', 'error');
    if (state.screen !== 'app') {
      state.look = 'today'; state.route = { name: 'today' }; state.tab = 'today'; state.stack = [];
      if (left?.id === person.id && ['task', 'threads', 'area'].includes(left.route.name)) Object.assign(state, { route: left.route, stack: left.stack, tab: left.tab });
      if (left) { state.task = null; state.thr.postError = ''; if (state.add) state.add.errors = {}; for (const u of Object.values(state.dr)) if (u.error !== LOST && !/changed/.test(u.error)) u.error = ''; }   // 'sign in again' has been done
      left = null; leaving = false;
    }
    if (state.look === 'offline') state.look = 'today';
    state.screen = 'app';
  } catch (err) {
    if (quiet && no === loadNo) { unsure += 1; if (staleLine() && !typing() && !state.add) render(); }
    if (quiet || no !== loadNo) return; // keep showing what we have
    state.person = state.person || { id: '', name: '', space: '' };
    state.screen = 'app';
    state.route = { name: 'today' }; state.tab = 'today'; state.stack = [];   // a tab tapped while loading must not stay lit
    state.look = 'offline';
    toast(api.plainError(err), 'error');
  }
  render();
  schedulePoll();
  startWaitTicker();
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

let leaving = false;            // signing out by their own tap
async function doSignOut(all = false) {
  if (SAMPLE) { toast('In the real app this signs you out.'); return; }
  leaving = true; left = null; newIds.clear();
  try { await forgetPhone(api); } catch { /* never in the way of signing out */ }
  let failed = false;
  try { await api.signOut({ all }); } catch (err) { failed = all; /* signed out here either way */ }
  wipe();
  render();
  if (failed) toast('Signed out on this device only. No answer came for the others, so they may still be signed in. Sign in again and try once more.', 'error');
}

// Nothing of this parent's stays for the next one on this phone, typed text included. The one place for it: after Sign out,
// and when the sign-in ran out and the other parent signs in. A new screen that keeps something in memory clears it here.
function wipe() {
  newIds.clear(); document.getElementById('toasts')?.replaceChildren();
  shutGardenGame();   // the garden: its frame, what it drew, its timers, a seed half planted, and any call still on its way
  loadNo += 1;
  place.id = ''; place.at = 0; place.key = null; place.depth = 0; place.openers.clear();   // the kept place is this parent's: the next one starts with none
  resetStage6(); resetQuestions(); resetSettings(); food.reset();
  dayNo += 1;   // a total still on its way is told to nobody
  clearTimeout(pollTimer); clearInterval(waitTimer); triedStuck = 0; clearInterval(resendTimer); clearTimeout(sendTimer); clearTimeout(againTimer);
  leaveCleanup(); state.cleanup = null;   // the clean-up: its screen, and how many areas this parent had left
  document.getElementById('screen').innerHTML = '';
  Object.assign(state, {
    screen: 'signin', route: { name: 'today' }, tab: 'today', stack: [], look: 'today', chip: null,
    person: null, people: [], areas: [], items: [], backup: null, batch: null, moves: null, task: null, listWorking: '', add: null,
    cards: null, presses: [], drafts: [], dr: {}, tg: newTg(), sys: newSys(), chats: newChannels(), money: newMoney(), day: null, dayBusy: false, waits: [], unlockBusy: false, loadedAt: 0,
    cw: { busy: '', error: '' }, sent: [], reviewWaits: 0,
    run: { working: false, text: '', error: '', refusedWait: 0, refusedAt: 0, soon: null },
    thr: { stuckFor: '', stuckError: '', cardWorking: '', postText: '', postError: '', postWorking: false },
    signin: { stage: 'email', email: '', error: '', working: '', waitSeconds: 0 },
  });
  unclear.clear();
}

// The id a new row is saved under: the same for the same words until it is saved, so a second tap after a lost answer
// does not add it twice.
const newIds = new Map();
function idFor(what) {
  const key = JSON.stringify(what);
  if (!newIds.has(key)) newIds.set(key, crypto.randomUUID());
  return newIds.get(key);
}
const idUsed = (what) => { newIds.delete(JSON.stringify(what)); };
// A task whose save got no answer: the same title again is still that one task, also with another day, area or owner, after
// midnight, or on a sheet opened anew. What the parent chose differently since the first try goes with it.
function sameAdd(a, row) {
  const key = `add ${row.title}`;
  if (a.tried !== key && state.items.some((i) => i.id === newIds.get(key)?.id)) newIds.delete(key);   // it is on the list, and this is a new sheet: a new task
  a.tried = key;
  if (!newIds.has(key)) newIds.set(key, { id: crypto.randomUUID(), row, since: new Set() });
  const first = newIds.get(key);
  for (const k of Object.keys(row)) if (row[k] !== first.row[k]) first.since.add(k);
  return { id: first.id, since: Object.fromEntries([...first.since].map((k) => [k, row[k]])), saved: () => { if (newIds.get(key) === first) newIds.delete(key); } };
}

// ---------- Changing an item (task screen and Done boxes) ----------

const CHANGES = {
  done: { patch: () => (api ? api.MARK_DONE : { state: 'done' }), saved: (i) => `Done at ${timeOf(i.closed_at)}.` },
  drop: { patch: () => (api ? api.NOT_NEEDED : { state: 'dropped' }), saved: () => 'Closed as not needed.' },
  reopen: { patch: () => (api ? api.MARK_NOT_DONE : { state: 'to do' }), saved: () => 'Back on your list.' },
  later: { patch: () => (api ? api.notNow() : { state: 'later', plate_on: null, put_off_on: state.today }),
    saved: (i) => (i.due_on ? `Moved to later. Back on Today: ${i.due_on <= i.put_off_on ? 'tomorrow' : day(i.due_on, i.put_off_on).replace('Tomorrow', 'tomorrow')}.`
      : 'Moved to later. It is still here when you need it.') },
};

const ready = () => readyFor(state.drafts, me()?.id, state.items, state.today);
const WILL_NOT_GO = ['waiting', 'redraft asked'];   // a draft in one of these, on a closed task, is never sent
async function applyChange(id, kind, quiet = false) {
  const it = item(id); const who = me().id;
  let updated;
  if (SAMPLE) {
    await new Promise((r) => setTimeout(r, 500));
    const p = CHANGES[kind].patch();
    const closing = p.state === 'done' || p.state === 'dropped';
    updated = { ...it, ...p, closed_at: closing ? new Date().toISOString() : null, closer: closing ? me().name : '' };
  } else {
    updated = await api.changeItem(id, CHANGES[kind].patch(), it);
  }
  if (me()?.id !== who) return updated;   // signed out meanwhile: nothing is said to the next one on this phone
  edits += 1; unclear.delete(id);
  state.items = state.items.map((i) => (i.id === id ? updated : i));
  if (DAY_ON && !SAMPLE) refreshDay();   // done, reopened or put off: the day's total has changed
  if (!quiet) toast(CHANGES[kind].saved(updated));
  if (kind !== 'later') tellEmail(id, kind !== 'reopen');
  if (kind !== 'later') waitsChanged(id);
  if (!SAMPLE && api.householdToday() !== state.today) loadAll({ quiet: true });   // open since yesterday: the lists are for the wrong day
  return updated;
}

// ---------- Closing well (src/closing; switched off) ----------
const cwToday = () => (api ? api.householdToday() : state.today);   // the real day, also on a screen left open past midnight
const cwView = () => ({ items: state.items, me: me().id, today: cwToday(), sent: state.sent, dayOf: (iso) => (api ? api.householdDateOf(iso) : state.today), sentDay: api?.householdDateOf });
async function closingTap(kind, id) {
  const it = item(id);
  if (!it || state.cw.busy) return;
  if (stillUnclear(id, kind)) return;
  const who = me().id;
  state.cw = { busy: `${id}:${kind}`, error: '' };
  render();
  try {
    const patch = closingPatch(kind, it, cwToday());
    let updated;
    if (SAMPLE) {
      await new Promise((r) => setTimeout(r, 300));
      const closing = patch.state === 'done' || patch.state === 'dropped';
      updated = { ...it, ...patch, ...('state' in patch ? { closed_at: closing ? new Date().toISOString() : null, closer: closing ? me().name : '' } : {}) };
    } else updated = await api.changeItem(id, patch, it);   // the task as the parent saw it: a newer page refuses the tap if it changed meanwhile
    if (me()?.id !== who) return;   // signed out meanwhile: nothing is said to the next one on this phone
    edits += 1; unclear.delete(id);
    state.items = state.items.map((i) => (i.id === id ? updated : i));
    state.cw = { busy: '', error: '' };
    const said = closingSaid(kind, updated);
    if (said) toast(said);
    if (DAY_ON && !SAMPLE && 'state' in patch) refreshDay();   // as in applyChange: the day's total has changed
    if (UNLOCK_ON && !SAMPLE && 'state' in patch) waitsChanged(id);   // and what waited
    if ('state' in patch) tellEmail(id, kind !== 'reopen');
  } catch (err) {
    if (err?.kind === 'changed') {
      // Changed after it was shown: by someone else, or by this same tap when a weak signal lost the answer. Read it again.
      await loadAll({ quiet: true });
      if (me()?.id !== who) return;
      state.cw = { busy: '', error: '' };
      toast('This task changed just now. Here is how it stands.', 'error');
    } else {
      if (me()?.id !== who) return;
      noAnswerFor(id, kind, err); notSure(err);
      state.cw = { busy: '', error: api ? api.plainError(err, 'change') : 'That was not saved. Try again.' };
    }
  }
  render();
}

// Closing a task ends an email still waiting on it (the server clears any approval): say so, and read the drafts again.
// Used by Done here, and by the weekly review, which closes tasks too.
function tellEmail(id, closed) {
  const its = draftsOf(state.drafts, id);
  // Only the server knows whether it had already taken the email to send it, so nothing is promised before that read.
  const open = its.filter((d) => d.channel === 'email' && WILL_NOT_GO.concat('approved').includes(d.state)).map((d) => d.id);
  if (SAMPLE) { if (closed && open.length) toast('Its email will not be sent.'); }
  else if (its.length) {
    rereadDrafts().then((rows) => {
      if (!closed || !open.length || !me()) return;
      const now = rows && open.map((x) => rows.find((r) => r.id === x)).filter(Boolean);
      if (now && now.every((d) => WILL_NOT_GO.includes(d.state))) toast('Its email will not be sent.');
      else toast(now ? 'Its email may already have gone. Open the task to see.' : 'Home Base could not check whether its email went. Open the task to see.', 'error');
    });
  }
}

const stillSaving = (id) => { if (id !== state.listWorking) toast('Still saving the last one. Try this one again in a moment.', 'error'); };
// No answer came: it may have been saved. The list is read again as soon as the connection allows, so it does not go on showing the old state.
let unsure = 0;
function notSure(err) { if (!SAMPLE && !err?.code) unsure += 1; }
// Given up on: what was chosen may still arrive. Until the list has been read again, that one takes only the same choice.
const unclear = new Map();      // the id of a task, a draft or a card, and what was chosen
function noAnswerFor(id, what, err) { if (!SAMPLE && api.noAnswer(err)) unclear.set(id, { what }); }
function stillUnclear(id, what) {
  if (!unclear.has(id) || unclear.get(id).what === what) return false;
  toast('Home Base is still looking whether your last choice was saved. Try again in a moment.', 'error');
  loadAll({ quiet: true });
  return true;
}
// The list was read again: what was given up on stands there as it is now.
function readAgain(before, draftsRead, cardsRead) {
  for (const [id, x] of before) {
    const read = state.drafts.some((d) => d.id === id) ? draftsRead : (state.cards || []).some((c) => c.id === id) ? cardsRead : true;
    if (!read || unclear.get(id) !== x) continue;
    unclear.delete(id);
    if (state.task?.error && state.route.id === id) state.task = null;
    if (state.dr[id]) state.dr[id].error = '';
  }
}
function saysWaiting(n) {
  const said = document.getElementById('toast-wait');
  if (!n || state.screen !== 'app') { said?.remove(); return; }
  if (said) return;   // it stands there already: a second slow save does not have it read out again
  const el = document.createElement('div');
  el.id = 'toast-wait'; el.className = 'toast toast-ok'; el.setAttribute('role', 'status'); el.textContent = 'Still waiting for an answer.';
  document.getElementById('toasts').append(el);
}
function lookAgainNow() { unsure += 1; if (state.screen === 'app' && me()?.id && !typing() && !state.add) loadAll({ quiet: true }); }
const typing = () => !!document.activeElement?.matches('input, textarea');
// Done, reopened or its Undo: what waited on this one has changed too, so everything is read again.
function waitsChanged(id) {
  if (UNLOCK_ON && !SAMPLE && state.waits.some((w) => w.waits_on === id || w.item_id === id)) loadAll({ quiet: true });
}

const CHANGED = 'This one had already changed. Here is how it stands now.';
// Changed on another phone since this screen was drawn: nothing was saved, so read it again and say so.
async function changedMeanwhile() {
  await loadAll({ quiet: true });
  render();   // also when it could not be read
  toast(CHANGED, 'error');
}

// DRAFT (stage/buttons, not live): a swipe on a Today card. Right is done, left is not now.
// Undo puts back what the swipe changed (api.backFromDone, api.backFromNotNow), and only if the item is still as the swipe left it: a change made since then wins.
// The hint is shown until the first swipe or the first choice made from a symbol. Only a yes-or-no is kept on the phone, nothing about the household.
const swipeHint = { key: 'hb-swipe-hint-seen', mem: false,
  seen() { if (this.mem) return true; try { return localStorage.getItem(this.key) === '1'; } catch { return false; } },
  done() { this.mem = true; try { localStorage.setItem(this.key, '1'); } catch { /* private mode */ } } };

// Said on one day only, the first it is true: no minutes are set. Only that date is kept on the phone.
const unsetHint = { key: 'hb-minutes-unset-said', mem: '',
  on(today) { let d = this.mem; try { d = localStorage.getItem(this.key) || d; if (!d) localStorage.setItem(this.key, today); } catch { /* private mode */ } this.mem = d || today; return this.mem === today; } };

// The symbol beside a Today card: the same choices as a swipe, in a small sheet.
function symbolChoices(id, from) {
  const it = item(id);
  if (!it) return;
  if (state.listWorking) { stillSaving(id); return; }
  const rows = it.state === 'done' ? [{ id: 'reopen', label: 'Mark not done', sub: 'It goes back on your list' }]
    : [{ id: 'done', label: 'Done' }, ...(IN_LATER(it, state.today) ? [] : [{ id: 'later', label: 'Not now', sub: 'It leaves today. Its date does not change' }])];
  rows.push({ id: 'open', label: 'Open it', sub: 'See the whole task' });
  if (isAsk(it)) rows[0] = { id: 'money', label: 'Answer in Money', sub: 'Keep it or cancel it' };   // Done would close it unanswered
  openChoices({ title: it.title, rows, from, onPick: (c) => {
    if (c === 'open') goFromToday({ name: 'task', id });
    else if ((item(id)?.state === 'done') !== (it.state === 'done')) toast(LEFT_ALONE, 'error');   // the list was read again behind the sheet
    else if (c === 'reopen') { swipeHint.done(); toggleDone(id); }
    else if (c === 'money') goFromToday({ name: 'money', view: 'bills' });
    else { swipeHint.done(); swipeToday(id, c, false); }
  } });
}

// The line about tasks the calendar check moved: which ones, and each can come back to today.
function chooseMoved(from) {
  if (state.listWorking) { stillSaving(''); return; }
  const byId = new Map(state.items.map((i) => [i.id, i]));
  openChoices({ title: 'Moved because your day got fuller', rows: movesChoices(movedNow(state.moves, byId), byId, state.today), from, onPick: (id) => bringBack(Number(id)) });
}
async function bringBack(id) {
  const m = (state.moves?.moved || []).find((x) => x.id === id);
  if (!m || state.listWorking) { if (m) stillSaving(m.item_id); return; }
  const who = me()?.id; const itemId = m.item_id;
  state.listWorking = itemId;
  render();
  try {
    const moves = SAMPLE ? { ...state.moves, moved: state.moves.moved.filter((x) => x.id !== id), back: [...state.moves.back, itemId] } : await api.undoMove(id);
    if (me()?.id !== who) return;   // signed out meanwhile
    edits += 1;
    state.moves = moves;
    state.items = state.items.map((i) => (i.id === itemId ? { ...i, plate_on: moves.today } : i));
    toast('Back on today.');
  } catch (err) {
    if (me()?.id !== who) return;
    if (err.code === '23514') { state.listWorking = ''; await loadAll({ quiet: true }); render(); toast(LEFT_ALONE, 'error'); return; }
    notSure(err); toast(api.plainError(err, 'change'), 'error', () => bringBack(id));   // the same tap again is safe
  }
  state.listWorking = '';
  render();
  if (document.activeElement === document.body) (document.getElementById('today-moves') || document.getElementById(`today-card-${itemId}`))?.focus({ preventScroll: true });
}

const LEFT_ALONE = 'It has changed since then, so it was left as it is.';
// Undo waits for a change that is still saving, then puts back what the swipe changed, only if the item is still as the
// swipe left it: with the same owner, and not changed by the other phone, a run or another tap.
async function undoSwipe(id, before, after) {
  if (stillUnclear(id, 'undo')) return;
  const who = me()?.id;
  while (state.listWorking) await new Promise((r) => setTimeout(r, 100));
  if (state.screen !== 'app' || me()?.id !== who) return;   // signed out meanwhile
  const now = item(id);
  if (!now || ['state', 'closed_at', 'put_off_on', 'plate_on', 'owner_id'].some((k) => (now[k] ?? null) !== (after[k] ?? null))) { toast(LEFT_ALONE, 'error'); return; }
  const wasDone = after.state === 'done' || after.state === 'dropped';
  state.listWorking = id;
  render();
  try {
    const back = SAMPLE ? before : await api.changeItem(id, wasDone ? api.backFromDone(before) : api.backFromNotNow(before), after, { still: true });
    if (me()?.id !== who) return;
    edits += 1;
    state.items = state.items.map((i) => (i.id === id ? back : i));
    toast(wasDone ? 'Back on your list.' : 'Back on today.');
    if (DAY_ON && !SAMPLE) refreshDay();   // it counts for today again
    if (wasDone) waitsChanged(id);
  } catch (err) {
    if (err.kind === 'changed') { state.listWorking = ''; await changedMeanwhile(); return; }   // changed elsewhere meanwhile: read it again and say so
    // The first Undo went with its message, so this one brings its own.
    if (me()?.id !== who) return;
    noAnswerFor(id, 'undo', err); notSure(err); toast(api ? api.plainError(err, 'change') : 'That change was not saved. Try again.', 'error', () => undoSwipe(id, before, after));
  }
  state.listWorking = '';
  render();
}

async function swipeToday(id, kind, bySwipe = true) {
  if (bySwipe) swipeHint.done();
  if (state.listWorking) return;
  const before = item(id);
  if (!before) return;
  if (stillUnclear(id, kind)) { render(); return; }
  const who = me().id;
  state.listWorking = id;
  render();
  try {
    const after = await applyChange(id, kind, true);
    if (me()?.id !== who) return;   // signed out meanwhile
    toast(kind === 'done' ? 'Done.' : CHANGES.later.saved(after).replace('Moved to later.', 'Not now.'), 'ok', () => undoSwipe(id, before, after));
  } catch (err) {
    if (err.kind === 'changed') { state.listWorking = ''; await changedMeanwhile(); return; }   // closed elsewhere meanwhile: read it again and say so
    if (me()?.id !== who) return;
    noAnswerFor(id, kind, err);
    notSure(err);
    toast(api ? api.plainError(err, 'change') : 'That change was not saved. Try again.', 'error');
  }
  state.listWorking = '';
  render();
}

async function changeTask(kind) {
  const id = state.route.id;
  const here = () => state.route.name === 'task' && state.route.id === id;   // not gone elsewhere meanwhile
  if (stillUnclear(id, kind)) return;
  const who = me().id;
  state.task = { working: kind, error: '' };
  render();
  try {
    const before = item(id);
    const after = await applyChange(id, kind, kind === 'drop');
    if (kind === 'drop') toast(CHANGES.drop.saved(), 'ok', () => undoSwipe(id, before, after));
    if (here()) state.task = null;
    if ((kind === 'later' || kind === 'drop') && here()) { back(); return; }
  } catch (err) {
    if (err.kind === 'changed') { if (here()) state.task = null; await changedMeanwhile(); return; }
    if (me()?.id !== who) return;
    noAnswerFor(id, kind, err);
    notSure(err);
    const msg = api ? api.plainError(err, 'change') : 'That change was not saved. Try again.';
    if (here()) state.task = { working: '', error: msg };
    toast(msg, 'error');
  }
  render();
}

// ---------- Tasks that repeat (repeats.js) ----------
const repeatsOn = () => REPEATS_ON || (SAMPLE && /^task-repeats/.test(state.s6look));

function chooseRepeat(from) {
  const id = state.route.id; const it = item(id);
  if (!it) return;
  openChoices({ title: 'How often does it come back?', rows: repeatChoices(it), from, onPick: (c) => {
    if (repeating(item(id) || {})?.every !== c) changeRepeat(id, c === 'never' ? null : c);
  } });
}

// Saves how often, and offers Undo. `undo` (an Undo itself): what it was before, and what the tap had made of it.
async function changeRepeat(id, every, undo = null) {
  const what = `repeat ${every || 'never'}`;
  if (stillUnclear(id, what)) return;
  const who = me()?.id; const before = item(id);
  if (!before) return;
  const here = () => state.route.name === 'task' && state.route.id === id;
  if (here()) state.task = { working: 'repeat', error: '' };
  render();
  try {
    if (undo && !SAMPLE) {   // changed since, on another phone or by Claude: that one wins
      const now = repeating(await api.getItem(id)); const mine = repeating({ repeat: undo.after });
      if (now?.every !== mine?.every || now?.from_on !== mine?.from_on) throw Object.assign(new Error('changed meanwhile'), { kind: 'changed' });
    }
    const r = SAMPLE ? (every ? sampleRepeat(every, before, state.today) : { ...before.repeat, stopped_at: 'now' }) : await api.saveRepeat(id, every, undo?.from || null);
    if (me()?.id !== who) return;   // signed out meanwhile
    edits += 1; unclear.delete(id);
    state.items = state.items.map((i) => (i.id === id || (i.repeat && i.repeat.id === r.id) ? { ...i, repeat: r } : i));
    if (here()) state.task = null;
    const was = repeating(before);
    toast(repeatSaid(r, state.today), 'ok', undo ? null : () => changeRepeat(id, was?.every || null, { from: was?.from_on, after: r }));
  } catch (err) {
    if (me()?.id !== who) return;
    if (err.kind === 'changed') { if (here()) state.task = null; await loadAll({ quiet: true }); render(); toast(LEFT_ALONE, 'error'); return; }
    noAnswerFor(id, what, err); notSure(err);
    const msg = repeatRefusal(err) || (api ? api.plainError(err, 'change') : 'That change was not saved. Try again.');
    if (here()) state.task = { working: '', error: msg };
    toast(msg, 'error');
  }
  render();
  if (here() && document.activeElement === document.body) document.getElementById('task-repeats')?.focus({ preventScroll: true });   // VoiceOver and the keyboard stay on the line
}

function chooseNextOwner(from) {
  const id = state.route.id; const it = item(id);
  if (!it || !repeating(it)) return;
  openChoices({ title: 'Who gets the next ones?', rows: ownerChoices(it, state.people), from, onPick: (to) => {
    const r = repeating(item(id) || {});
    if (r && nextOwner(r, state.people)?.space !== to) giveNextOnes(id, to);
  } });
}

// Who gets the next ones, for good, with Undo. `undo`: an Undo itself, with the one the tap had given them to.
async function giveNextOnes(id, to, undo = null) {
  const what = `repeat give ${to}`;
  if (stillUnclear(id, what)) return;
  const who = me()?.id; const before = item(id); const had = repeating(before || {});
  if (!had) return;
  const here = () => state.route.name === 'task' && state.route.id === id;
  if (here()) state.task = { working: 'repeat-give', error: '' };
  render();
  try {
    if (undo && !SAMPLE) {   // changed since: that one wins
      const now = repeating(await api.getItem(id));
      if (!now || nextOwner(now, state.people)?.space !== undo) throw Object.assign(new Error('changed meanwhile'), { kind: 'changed' });
    }
    const r = SAMPLE ? { ...had, next_owner: to } : await api.giveRepeat(id, to);
    if (me()?.id !== who) return;   // signed out meanwhile
    edits += 1; unclear.delete(id);
    state.items = state.items.map((i) => (i.id === id || (i.repeat && i.repeat.id === r.id) ? { ...i, repeat: r } : i));
    if (here()) state.task = null;
    const was = nextOwner(had, state.people)?.space;
    toast(giveSaid(nextOwner(r, state.people)?.name || ''), 'ok', undo || !was || was === to ? null : () => giveNextOnes(id, was, to));
  } catch (err) {
    if (me()?.id !== who) return;
    if (err.kind === 'changed') { if (here()) state.task = null; await loadAll({ quiet: true }); render(); toast(LEFT_ALONE, 'error'); return; }
    noAnswerFor(id, what, err); notSure(err);
    const msg = repeatRefusal(err) || (api ? api.plainError(err, 'change') : 'That change was not saved. Try again.');
    if (here()) state.task = { working: '', error: msg };
    toast(msg, 'error');
  }
  render();
  if (here() && document.activeElement === document.body) document.getElementById('task-next-owner')?.focus({ preventScroll: true });
}

async function toggleDone(id) {
  if (state.listWorking) { stillSaving(id); return; }
  const kind = item(id).state === 'done' ? 'reopen' : 'done'; const who = me().id;
  if (stillUnclear(id, kind)) return;
  state.listWorking = id;
  render();
  try {
    await applyChange(id, kind);
  } catch (err) {
    if (err.kind === 'changed') { state.listWorking = ''; await changedMeanwhile(); return; }
    if (me()?.id !== who) return;
    noAnswerFor(id, kind, err);
    notSure(err);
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
  const now = SAMPLE ? state.today : api.householdToday();   // not the list's day: that one can be old
  a.title = document.getElementById('add-title')?.value || '';
  const built = buildRow(a, { areas: state.areas, person: me(), today: now });
  a.errors = built.errors || {};
  if (built.errors) { render(); return; }
  a.working = true;
  const who = me().id;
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
      const one = sameAdd(a, built.row);
      added = await api.addItem({ ...built.row, id: one.id }, one.since);
      one.saved();
    }
    if (me()?.id !== who) return;   // signed out meanwhile
    edits += 1;
    state.items = [...state.items.filter((i) => i.id !== added.id), added];
    if (state.add === a) state.add = null;   // closed meanwhile and a new one begun: that one stays
    else keepTitle();
    const whose = added.owner_id === me().id ? '' : ` for ${added.owner}`;
    toast(`Added${whose}${added.plate_on === now && added.owner_id === me().id ? ' to today' : ''}.`);
  } catch (err) {
    a.working = false;
    if (me()?.id !== who) return;
    a.errors = { save: api ? api.plainError(err, 'add') : 'That was not saved. Try again.' };
    // Its words are named only to the parent who typed them.
    if (me()?.id === who) toast(state.screen === 'app' && state.add && state.add !== a ? (err?.code ? `Not saved: “${a.title.trim()}”. Add it again.` : `No answer about “${a.title.trim()}”. Look on your list before you add it again.`) : a.errors.save, 'error');   // no answer: it may be saved
    if (state.add && state.add !== a) keepTitle();
    else if (state.screen === 'app' && me()?.id === who) state.add = a;   // shut while it was saving: opened again with their words
  }
  render();
}

// Keep what she typed when a chip re-renders the sheet.
function keepTitle() {
  const t = document.getElementById('add-title');
  if (t && state.add) state.add.title = t.value;
}

// ---------- Do it now: press, re-read, wait ----------

const onThreads = () => state.screen === 'app' && state.route.name === 'threads' && !state.add;

// Redraw only the button's parts, so a box being typed in keeps its focus and text.
function refreshRunPanel() {
  if (!onThreads()) return;
  const tabs = [me(), other()].map((p) => ({ id: p.space, label: p.name })).concat([{ id: 'shared', label: 'Shared' }]);
  const tpl = document.createElement('template');
  tpl.innerHTML = renderThreads(threadsView(state.route, tabs));
  for (const id of ['run-status-box', 'run-count', 'thread-list']) {
    const now = document.getElementById(id);
    const next = tpl.content.getElementById(id);
    if (now && next && now.innerHTML !== next.innerHTML) now.innerHTML = next.innerHTML;
  }
  const go = document.getElementById('run-go');
  const next = tpl.content.getElementById('run-go');
  if (go && next) { go.innerHTML = next.innerHTML; go.disabled = next.disabled; }
}

// The one-minute countdown on the button, once a second while it lasts.
function startWaitTicker() {
  clearInterval(waitTimer);
  if (currentWait() <= 0) return;
  waitTimer = setInterval(() => {
    if (currentWait() <= 0) clearInterval(waitTimer);
    refreshRunPanel();
  }, 1000);
}

// While my newest press is requested, started or running: read it again every
// 5 seconds. Paused while the app is in the background; given up after 25 minutes.
function schedulePoll() {
  clearTimeout(pollTimer);
  pollTimer = null;
  if (document.visibilityState !== 'visible' || state.screen !== 'app' || !me()) return;
  if (!isLive(latest(state.presses))) return;
  pollTimer = setTimeout(pollOnce, POLL_MS);
}

async function pollOnce() {
  clearTimeout(pollTimer);
  pollTimer = null;
  const before = latest(state.presses);
  try {
    if (SAMPLE) {
      const after = sampleAdvance(before);
      state.presses = [after, ...state.presses.slice(1)];
      document.body.dataset.polls = String(Number(document.body.dataset.polls || 0) + 1);
      if (after.shown_status === 'done' && before.shown_status !== 'done') {
        state.cards = [{
          id: `run-${after.fire_id}`, thread: me().space, author_person: me().space, author_via: 'run', state: 'done',
          body: `Press ${after.fire_id} received. ${after.text_sent ? `You typed: "${after.text_sent}".` : 'You typed nothing.'}`,
          stuck_reason: null, item_id: null, run_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        }, ...state.cards];
      }
    } else {
      state.presses = await api.loadPresses(me().space);
      const after = latest(state.presses);
      if (after && before && after.fire_id === before.fire_id && after.shown_status !== before.shown_status) {
        state.cards = await api.loadThreads().catch(() => state.cards);
        await rereadDrafts();
      }
    }
  } catch { /* keep the last good state; the next read tries again */ }
  refreshRunPanel();
  schedulePoll();
}

async function doPress() {
  const r = state.run;
  if (r.working || currentWait() > 0) return;
  r.text = document.getElementById('run-text')?.value || '';
  const text = r.text.trim();
  r.error = cardTextError(text);
  if (r.error) { render(); return; }
  r.working = true;
  render();
  try {
    let out;
    if (SAMPLE) {
      await new Promise((res) => setTimeout(res, 400));
      const id = Math.max(0, ...state.presses.map((p) => p.fire_id)) + 1;
      state.presses = [{
        fire_id: id, person: me().space, pressed_by: me().space, pressed_at: new Date().toISOString(), button: BUTTON,
        outcome: 'started', shown_status: 'started', shown_reason: null, session_url: 'https://claude.ai/code/cse_sample',
        run_id: null, run_started_at: null, run_finished_at: null, run_summary: null, text_sent: text || null,
      }, ...state.presses];
      out = { outcome: 'started' };
    } else {
      out = await api.pressNow(BUTTON, text);
      edits += 1;
      state.presses = await api.loadPresses(me().space).catch(() => state.presses);
    }
    if (out.outcome === 'started') {
      r.text = '';
      const box = document.getElementById('run-text');
      if (box) box.value = '';
      toast('Started. When it is done, its card is in your thread below.');
    } else if (out.outcome === 'refused') {
      r.refusedWait = out.wait_seconds || 0;
      r.refusedAt = Date.now();
      const p = latest(state.presses);
      if (r.refusedWait && p?.fire_id === out.fire_id && tooSoon(p)) {   // only early, nothing wrong: said once, calmly, under the button
        const soon = r.soon = { fire_id: p.fire_id, starter: null };
        api.loadStarter(p).then((starter) => { soon.starter = starter; refreshRunPanel(); }).catch(() => {});   // the button does not wait for it
      } else if (r.refusedWait) toast(`Claude was started less than a minute ago.${text ? ' Your words are still in the box.' : ''}`);
      else toast(out.reason || 'The press was refused.', 'error');
    } else {
      toast(out.reason || 'The run could not be started.', 'error');
    }
  } catch (err) {
    toast(api ? api.pressError(err) : 'The press was not sent. Try again.', 'error');
    if (api) state.presses = await api.loadPresses(me().space).catch(() => state.presses);
  }
  r.working = false;
  render();
  schedulePoll();
  startWaitTicker();
}

// ---------- Drafts: pick, change, approve, ask again (Stage 4c) ----------

let sendTimer = null;           // a redraft asked for while the one-minute lock holds
let triedStuck = 0;             // when stuck emails were last tried: on opening, and on coming back after ten minutes
const STUCK_AGAIN_MS = 600000;
const LOOK_AGAIN_MS = 60000;    // after a lost connection: longer than the server ever needs for one email

// New rows from the database. What she typed stays while the draft is the same version; a draft that changed
// while she was looking at it starts afresh and cannot be approved for three seconds.
function setDrafts(rows) {
  const showing = state.route.name === 'task' ? state.route.id : '';
  const name = (id) => state.people.find((p) => p.id === id)?.name || '';
  state.drafts = (rows || []).map((d) => ({ ...d, sender_name: d.sender_name || name(d.sends_as), words_by_name: d.words_by_name || name(d.words_by) }));
  const dr = {};
  for (const d of state.drafts) {
    dr[d.id] = uiFor(state.dr[d.id], d, { showing: d.item_id === showing, mine: d.sends_as === me()?.id });
    if (dr[d.id].holdUntil > Date.now()) setTimeout(render, HOLD_MS + 50);
  }
  state.dr = dr;
  // "Being sent now" lasts two minutes at most (drafts_shown): look again then, so it never stays on the screen.
  const going = state.drafts.filter((d) => d.state === 'sending').map((d) => new Date(d.claimed_at).getTime() + 122000 - Date.now());
  if (going.length) lookAgain(Math.min(Math.max(Math.min(...going), 5000), 122000));
}
let againTimer = null;
function lookAgain(ms) { clearTimeout(againTimer); againTimer = setTimeout(async () => {
  if (!me() || SAMPLE) return;
  if (!await rereadDrafts() && lostOnes().length) lookAgain(LOOK_AGAIN_MS);   // still offline: again later, or when the connection returns
}, ms); }
const lostOnes = () => Object.values(state.dr).filter((u) => (u.error === LOST || u.lostWords) && !u.working);
// The open screen's own read did not come through: again, when the connection is back and once a minute until it does.
function rereadScreen() {
  if (SAMPLE || !api || state.screen !== 'app') return;
  const { name } = state.route;
  if (isStage6(name)) rereadStage6(stage6Ctx);
  food.again(state.route);
  if (name === 'telegram' && state.tg.lost && !state.tg.working) loadTg();
  if (name === 'system' && !state.sys.phone.is) loadPhone();
}
function onOnline() {
  if (!me() || SAMPLE) return;
  rereadScreen();
  if (lostOnes().length) rereadDrafts();
  if ((unsure || unclear.size || api.householdToday() !== state.today) && state.screen === 'app' && !typing() && !state.add) loadAll({ quiet: true });
}
// A minute after the connection was lost, the list says for sure: a draft still waiting never got there. Before that, it may be on its way.
// asked: when this list was asked for. A slow answer shows how it stood then, not now.
function settleLost(asked) {
  for (const d of state.drafts) {
    const u = state.dr[d.id];
    if (!u || u.working || u.error !== LOST) continue;
    const left = (u.lostAt || 0) + LOOK_AGAIN_MS - asked;
    if (!['waiting', 'redraft asked'].includes(d.state)) u.error = '';
    else if (left <= 0) u.error = 'It did not go. Approve it again to send it.';
    else lookAgain(left + 50);
  }
}
const LOST = 'The connection was lost, so it may have gone or may still go. Don’t send it yourself: Home Base looks again in a minute, or when you are back online.';
async function rereadDrafts() {
  const asked = Date.now();
  const rows = await api.loadDrafts().catch(() => null);
  if (!rows || !me()) return null;
  keepThreadInputs();
  setDrafts(rows);
  settleLost(asked);
  if (state.screen === 'app' && ['task', 'today'].includes(state.route.name) && !state.add) render();
  return rows;
}

const SAVED_WORDS = (d) => `Saved. Nothing is sent until ${d.sender_name} has read and approved your words.`;

async function draftTap(id, what) {
  const d = state.drafts.find((x) => x.id === id);
  const u = state.dr[id];
  const who = me()?.id;
  if (!d || !u || u.working) return;
  keepThreadInputs();
  u.error = '';
  if (what === 'copy') {
    navigator.clipboard?.writeText(d.chosen_text).then(() => toast('Copied.'), () => toast('That could not be copied.', 'error'));
    return;
  }
  if (what === 'edit') { u.editing = true; u.before = u.text; render(); document.querySelector(`[data-draft-text="${CSS.escape(id)}"]`)?.focus(); return; }
  if (what === 'reword') { Object.assign(u, { rewording: true, editing: true, before: u.text }); render(); document.querySelector(`[data-draft-text="${CSS.escape(id)}"]`)?.focus(); return; }
  if (what === 'reword-stop' || (what === 'reword-save' && u.text === u.before && u.pick >= 0)) { delete state.dr[id]; setDrafts(state.drafts); render(); return; }
  if (what === 'reword-save') u.error = textError(u.text, MAX_TEXT, 'Say what the email should say.');
  if (what === 'approve') {
    if (u.holdUntil > Date.now()) return;
    u.error = textError(u.text, MAX_TEXT, 'There are no words to approve.');
  }
  if (what === 'redraft') u.error = textError(u.feedback, MAX_FEEDBACK, 'Say what to change.');
  if (u.error) { render(); return; }
  if (stillUnclear(id, what)) return;
  const text = ['approve', 'reword-save'].includes(what) ? u.text : u.feedback.trim();
  let out = { state: d.channel === 'email' ? 'sent' : 'approved' };
  u.working = what;
  render();
  try {
    if (SAMPLE) await new Promise((res) => setTimeout(res, 300));
    else if (what === 'approve' || what === 'send-now') out = await api.sendDraft(d, what === 'approve' ? text : undefined);
    else out = await api.draftDo(what, d, text, Math.max(u.pick, 0) + 1) || {};
    if (me()?.id !== who) return;   // signed out meanwhile
    edits += 1; unclear.delete(id);
    delete state.dr[id];   // the version moved on by her own hand, not under it
    const rows = SAMPLE ? null : await api.loadDrafts().catch(() => null);
    if (me()?.id !== who) return;     // signed out meanwhile, or the other parent signed in
    // Saved. If the list could not be read again, show what was saved.
    const now = new Date().toISOString();
    const sent = { state: { 'waiting to go': 'approved', 'not sent': 'waiting', refused: d.state }[out.state] || out.state, sent_at: now, claimed_at: now, approved_at: now };
    const change = { approve: { ...sent, chosen_text: text }, 'send-now': sent, unapprove: { state: 'waiting', approved_at: null },
      redraft: { state: 'redraft asked', feedback: text, feedback_at: now }, went: { state: 'sent', sent_at: now },
      'not-gone': { state: 'waiting', approved_at: null, approval_ran_out: false, send_note: null },
      'as-text': { channel: 'text', version: d.version + 1, state: 'waiting', approved_at: null }, 'was-sent': { state: 'sent', sent_at: now },
      'not-sent': { state: 'waiting', claimed_at: null, approved_at: null },
      'reword-save': { state: 'waiting', approved_at: null, chosen_text: text, version: d.version + 1, words_by: who, words_before: d.chosen_text || d.approaches[Math.max(u.pick, 0)], words_at: now } }[what];
    setDrafts(rows || (what === 'drop' ? state.drafts.filter((x) => x.id !== id) : state.drafts.map((x) => (x.id === id ? { ...x, ...change } : x))));
    const rewrite = what === 'approve' || what === 'send-now' ? rewriteFor(out) : '';
    if (rewrite) await askRewrite(d, rewrite);
    else if (what === 'approve' || what === 'send-now') {
      if (out.state === 'sent') toast('Sent, in these exact words.');
      else if (out.state === 'approved') {
        const app = phoneApp(d.channel);
        toast(app ? `Approved. Press Send in ${app}.` : 'Approved. Now send it yourself.');
        if (app && !SAMPLE) openOnPhone({ ...d, chosen_text: text });
      }
      else {
        const said = { 'waiting to go': `Approved, but not sent yet. ${out.reason || ''}`, 'not sent': `Not sent. ${out.reason || ''}${/new draft|Google setup/.test(out.reason || '') ? '' : ' Approve it again to try once more.'}`,
          'maybe sent': 'It may have been sent. Look in your sent mail.', refused: out.reason || '' }[out.state] || 'Look below for where it stands.';
        if (state.dr[id]) state.dr[id].error = said.trim();
        toast(said.trim(), 'error');
      }
    } else toast(what === 'reword-save' ? SAVED_WORDS(d) : draftSaid(what, d));
    if (what === 'redraft') pressRedraft(d.item_id);
  } catch (err) {
    if (me()?.id !== who) return;
    noAnswerFor(id, what, err);
    let msg = api ? api.draftError(err) : 'That was not saved. Try again.';
    // Words for the other parent's email: they may have been saved all the same. The list says so, now or when it can be read again.
    if (!SAMPLE && what === 'reword-save') {
      Object.assign(u, { working: '', lostWords: !err?.code });
      await rereadDrafts();
      if (me()?.id !== who) return;
      if (state.drafts.find((x) => x.id === id)?.chosen_text === text) { edits += 1; unclear.delete(id); toast(SAVED_WORDS(d)); render(); return; }
      if (u.lostWords) lookAgain(LOOK_AGAIN_MS);
    }
    // Trouble while sending: it may have gone through all the same. Show where it stands; her words stay if that can't be read.
    if (!SAMPLE && (what === 'approve' || what === 'send-now') && !(err.answered && err.status === 400)) {
      const rows = await api.loadDrafts().catch(() => null);
      if (me()?.id !== who) return;
      if (rows) {
        // Kept: the reply the parent picked and their own words. Afresh only if the approval itself was saved (they are the draft's now).
        u.working = '';
        if (what === 'send-now' || rows.find((x) => x.id === id)?.chosen_text === text) delete state.dr[id];
        setDrafts(rows);
      }
      if (!err.answered && d.channel === 'email') {
        if (rows && rows.find((x) => x.id === id)?.state === 'sent') { edits += 1; toast('Sent, in these exact words.'); render(); return; }
        msg = LOST;
        lookAgain(LOOK_AGAIN_MS);
      }
    }
    if (!state.dr[id]) await rereadDrafts();
    // The connection dropped: it may be saved all the same. Looked up now, or when the connection is back, so the screen does not go on asking what was answered.
    if (!SAMPLE && what !== 'approve' && what !== 'send-now' && !err.answered && !err.code && !api.noAnswer(err)) { unclear.set(id, { what }); lookAgainNow(); }
    // The draft changed under this tap: the database refuses the old version, so nothing went. Say that it changed, or new words read as the parent's own.
    const now = state.drafts.find((x) => x.id === id);
    if (what === 'approve' && now && now.version !== d.version && now.state === 'waiting' && now.chosen_text !== text) msg = 'This draft changed while you approved it, so nothing was sent. Read it again before you approve.';
    if (state.dr[id]) Object.assign(state.dr[id], { working: '', error: msg, lostAt: msg === LOST ? Date.now() : 0 });
    toast(msg, 'error');
    if (api && /changed since|approved again since|already sent|already taken|already dropped/.test(msg)) await rereadDrafts();
  }
  render();
}

// The words themselves were refused: ask Claude for new ones at once. If that can't be saved, the parent can still ask.
async function askRewrite(d, why) {
  try {
    await api.draftDo('redraft', d, why);
    toast('It could not go as written. Claude is writing it again.', 'error');
    await rereadDrafts();
    pressRedraft(d.item_id);
  } catch {
    if (state.dr[d.id]) state.dr[d.id].error = 'It could not go as written. Ask for a new draft below.';
    toast('It was not sent. Ask for a new draft.', 'error');
  }
}

// An approval is for now: what got stuck is tried again as soon as the app opens. The server sends each at most once.
async function sendStuck() {
  for (const d of stuck(state.drafts, me()?.id)) if (me()) await draftTap(d.id, 'send-now');
}

// Start my own task, so a change she asked for does not wait for the next batch (WF8). The press carries no words. While the
// one-minute lock holds, or a run is going, it waits; if the page is closed first, the next batch picks it up.
async function pressRedraft(itemId) {
  clearTimeout(sendTimer);
  const wait = currentWait();
  if (wait > 0) {
    sendTimer = setTimeout(() => {
      if (me() && state.drafts.some((d) => d.sends_as === me().id && d.state === 'redraft asked')) pressRedraft(itemId);
    }, (wait + 1) * 1000);
    render();
    return;
  }
  if (SAMPLE) { toast('In the real app this starts your run.'); return; }
  try {
    const out = await api.pressNow(NEW_DRAFT_BUTTON, null, itemId);
    if (out.wait_seconds) toast('Claude was started less than a minute ago. The new draft comes with your next batch.');
    else if (out.outcome !== 'started') toast(`${out.reason || 'The run could not be started.'} The new draft comes with your next batch.`, 'error');
  } catch (err) {
    if (me()) toast(api.pressError(err), 'error');
  }
  if (!me()) return;
  edits += 1;
  state.presses = await api.loadPresses(me().space).catch(() => state.presses);
  render();
  schedulePoll();
  startWaitTicker();
}

// ---------- Thread cards: change and post ----------

function cardMessage(err) {
  if (err.kind === 'not_allowed') return 'That change was not saved. Pull the app closed and open it again.';
  return api ? api.plainError(err, 'change') : 'That change was not saved. Try again.';
}

async function moveCard(id, patch) {
  const t = state.thr;
  if (t.cardWorking || stillUnclear(id, patch.state)) return;
  const who = me().id;
  t.cardWorking = id;
  render();
  try {
    const card = SAMPLE
      ? await new Promise((res) => setTimeout(() => res({ ...state.cards.find((c) => c.id === id), ...patch, updated_at: new Date().toISOString() }), 300))
      : await api.changeCard(id, patch, state.cards.find((c) => c.id === id));
    if (me()?.id !== who) return;
    edits += 1; unclear.delete(id);
    state.cards = (state.cards || []).map((c) => (c.id === id ? card : c));
    t.stuckFor = '';
    t.stuckError = '';
    toast(patch.state === 'asked' ? 'Back to asked.' : `Marked ${patch.state}.`);
  } catch (err) {
    if (me()?.id !== who) return;
    if (err.kind === 'changed') { t.cardWorking = ''; await changedMeanwhile(); return; }
    noAnswerFor(id, patch.state, err); notSure(err);
    toast(cardMessage(err), 'error');
  }
  t.cardWorking = '';
  render();
}

function cardTo(id, to) {
  if (to === 'stuck') {
    document.getElementById('stuck-reason')?.remove();   // another card's reason stays with that card
    Object.assign(state.thr, { stuckFor: id, stuckText: '', stuckError: '' });
    render();
    document.getElementById('stuck-reason')?.focus();
    return;
  }
  moveCard(id, { state: to, stuck_reason: null });
}

function saveStuck(id) {
  const reason = (document.getElementById('stuck-reason')?.value || '').trim();
  const err = !reason ? 'Say what it is waiting on.' : cardTextError(reason);
  if (err) { state.thr.stuckError = err; render(); document.getElementById('stuck-reason')?.focus(); return; }
  moveCard(id, { state: 'stuck', stuck_reason: reason });
}

async function savePost() {
  const t = state.thr;
  t.postText = document.getElementById('post-text')?.value || '';
  const text = t.postText.trim();
  const thread = state.route.tab || me().space;
  t.postError = !text ? 'Write something to post.' : cardTextError(text);
  if (t.postError) { render(); return; }
  t.postWorking = true; const who = me().id;
  render();
  try {
    const card = SAMPLE
      ? await new Promise((res) => setTimeout(() => res({
        id: `new-${Date.now()}`, thread, author_person: me().space, author_via: 'page', state: 'asked', body: text,
        stuck_reason: null, item_id: null, run_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      }), 300))
      : await api.postCard(thread, text, me().space, idFor([thread, text]));
    if (!SAMPLE) idUsed([thread, text]);
    if (me()?.id !== who) return;
    edits += 1;
    state.cards = [card, ...(state.cards || []).filter((c) => c.id !== card.id)];
    t.postText = '';
    const box = document.getElementById('post-text');
    if (box) box.value = '';
    toast(thread === 'shared' ? 'Posted to Shared.' : thread === me().space ? 'Posted to your thread.' : `Posted to ${other().name}’s thread.`);
  } catch (err) {
    if (me()?.id !== who) return;
    t.postError = api ? api.plainError(err, 'add') : 'That was not posted. Try again.';
    toast(t.postError, 'error');
  }
  t.postWorking = false;
  render();
}

// ---------- Events ----------

function onSubmit(e) {
  e.preventDefault();
  if (food.submit(e.target)) return;
  if (e.target.id === 'signin-form') {
    if (state.signin.stage === 'code') doVerify(); else doSend();
  } else if (e.target.id === 'add-form') {
    saveAdd();
  } else if (e.target.id === 'run-form') {
    doPress();
  } else if (e.target.id === 'post-form') {
    savePost();
  } else if (e.target.dataset.setForm) {
    submitSettings(e.target, settingsCtx);
  } else if (e.target.dataset.stuckCard) {
    saveStuck(e.target.dataset.stuckCard);
  }
}

function onClick(e) {
  const b = e.target.closest('button');
  if (e.target.id === 'add-backdrop') { closeAdd(); return; }
  // Only a submit button inside a form is left to the form's submit handler.
  // (A button with no type counts as 'submit', so check for the form too.)
  if (!b || (b.type === 'submit' && b.form)) return;
  const d = b.dataset;
  // Two panes: a press in the list on the left acts on the list. Step back to it first, without drawing,
  // so "open this one instead", Back and the filters all mean what they mean on a phone. Today's three
  // filter buttons only change which cards show, and the day's own buttons (the week's question, move this) only the list,
  // so they leave the right side as it is.
  if (panesOn() && state.stack.length && b.closest('#pane-list') && !b.id.startsWith('today-chip-') && !d.sym && !d.day) {
    const left = leftStep();
    state.route = state.stack[left]; state.stack = state.stack.slice(0, left);
    state.task = null;
  }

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

  if (food.click(b, state.route)) return;
  if (d.cw) { closingTap(d.cw, d.cwItem); return; }
  if (channelsTap(state.chats, b, channelTools(state.chats))) return;
  if (d.unlock) { clickUnlock(d.unlock, b, unlockCtx); return; }
  if (d.day) { clickDay({ day: d.day, id: d.id, on: d.on }, b, dayCtx); return; }
  if (d.set) { clickSettings(d, settingsCtx); return; }
  if (d.q) { clickQuestions(d, questionsCtx); return; }
  if (d.block) { clickBlock(d.block, { source: blockSource, plainError: stage6Ctx.plainError }); return; }
  if (d.s6) { clickStage6(d, stage6Ctx); return; }
  if (d.back) { back(); return; }
  if (d.sym) { symbolChoices(d.sym, b); return; }
  if (d.item) { go({ name: 'task', id: d.item }); return; }
  if (d.area) { go({ name: 'area', area: d.area }); return; }
  if (d.go === 'garden-game') { openGardenGame({ sample: SAMPLE, rpc: (name, args) => import('./data6.js').then((m) => m.gardenCall(name, args)) }); return; }
  if (d.go) { go({ name: d.go }); return; }
  if (d.whom !== undefined) { state.route = { ...state.route, whom: d.whom }; render(); return; }
  if (d.threadTab) {
    state.route = { ...state.route, tab: d.threadTab, showDone: false };
    Object.assign(state.thr, { stuckFor: '', stuckError: '', postError: '' });
    render();
    return;
  }
  if (d.foldDone) { state.route = { ...state.route, showDone: !state.route.showDone }; render(); return; }
  if (d.card && d.cardTo) { cardTo(d.card, d.cardTo); return; }
  if (d.stuckCancel) { Object.assign(state.thr, { stuckFor: '', stuckError: '' }); render(); return; }
  if (d.money) {
    keepMoneyTyped();
    moneyTap({ d, money: state.money, route: state.route, render, toast, reload: SAMPLE ? undefined : loadMoney, also: (answer, b) => keptTooLate(answer, b, state.items, state.drafts), plainError: (err) => (api ? api.plainError(err, 'change') : 'That was not saved.'),
      call: SAMPLE ? (fn, args) => sampleCall(state.money, fn, args) : async (fn, args) => {
        const b = fn === 'money_bill_answer' && state.money.bills.find((x) => x.id === args.p_bill_id);
        const closes = b ? closedBy(args.p_answer, b, state.items) : [];
        const out = await api.moneyCall(fn, args); edits += 1;
        for (const id of closes) tellEmail(id, true);   // an email approved on one of them will not go: say so
        if (b) loadAll({ quiet: true });
        return out;
      } });
    return;
  }
  if (d.toggleDone) { toggleDone(d.toggleDone); return; }
  if (d.tgAgain) { tgAgain(Number(d.tgAgain)); return; }
  if (d.draftPick !== undefined) {
    const u = state.dr[d.draft]; const row = state.drafts.find((x) => x.id === d.draft);
    if (u && row) { keepThreadInputs(); Object.assign(u, { pick: Number(d.draftPick), text: optionsOf(row)[Number(d.draftPick)], editing: false, error: '' }); }
    render();
    return;
  }
  if (d.draftDo) { draftTap(d.draft, d.draftDo); return; }
  if (d.option !== undefined) { state.route = { ...state.route, chosen: Number(d.option) }; render(); return; }

  switch (b.id) {
    case 'task-done': changeTask('done'); return;
    case 'task-reopen': changeTask('reopen'); return;
    case 'task-later': changeTask('later'); return;
    case 'task-repeats': chooseRepeat(b); return;
    case 'task-next-owner': chooseNextOwner(b); return;
    case 'task-drop': changeTask('drop'); return;
    case 'task-bring-back': changeTask('reopen'); return;
    case 'task-money': go({ name: 'money', view: 'bills' }); return;
    case 'task-options': go({ name: 'purchase', id: state.route.id }); return;
    case 'purchase-approve':
      toast('Approving an option comes with Claude’s runs. Nothing was ordered.');
      return;
    case 'purchase-none':
      toast('In the real app this asks Claude to look again. Nothing was ordered.');
      return;
    case 'more-signout': doSignOut(); return;
    case 'more-signout-all': doSignOut(true); return;
    case 'system-check': systemCheck(); return;
    case 'phone-on': phoneDo((api_) => turnOn(api_, PHONE_KEY), 'on', 'Done. Press Send a test to try it.'); return;
    case 'phone-off': phoneDo(turnOff, 'off', ''); return;
    case 'phone-test': phoneDo(sendTest, 'on', 'Sent. It should arrive within 5 minutes.'); return;
    case 'tg-toggle': tgToggle(); return;
    case 'tg-code-new': tgNewCode(); return;
    case 'tg-check': tgCheck(); return;
    case 'tg-unlink': state.tg.confirmUnlink = true; render(); return;
    case 'tg-unlink-no': state.tg.confirmUnlink = false; render(); return;
    case 'tg-unlink-yes': tgUnlink(); return;
    case 'tg-resume': tgResume(); return;
    case 'ready-line':
      if (ready().length) goFromToday({ name: 'task', id: ready()[0].item_id }); else render();
      return;
    case 'status-line':
      if (staleLine()) { loadAll({ quiet: true }); return; }
      if (!SAMPLE && draftLine(state.drafts, me().id, state.items, state.today)) { goFromToday({ name: 'task', id: (maybeSent(state.drafts, me().id)[0] || stuck(state.drafts, me().id)[0] || toSendByHand(state.drafts, me().id, state.items, state.today)[0]).item_id }); return; }
      if (dayLineNow() && document.getElementById('status-line').textContent === dayLineNow()) { goFromToday({ name: 'day' }); return; }
      if (SAMPLE || systemLine(state.sys.health)) { goFromToday({ name: 'system' }); return; }
      if (!state.sys.health && !backupLine(state.backup) && (pausedLine(state.tg) || telegramLine(state.tg.out))) { goFromToday({ name: 'telegram' }); return; }
      toast(statusDetail(backupLine(state.backup), backupDetail(state.backup), state.batch), 'error');
      return;
    case 'today-moves': chooseMoved(b); return;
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
  if (e.defaultPrevented) return;   // Escape already shut the small sheet of choices
  if (e.key === 'Escape' && state.add) closeAdd();
  else if (e.key === 'Escape' && panesOn() && state.stack.length) back();   // close the right side
}

// Coming back to the app after a while: read the list again quietly, so changes
// made by the other parent or by Claude show up.
// A live press: re-read paused while hidden, read once on coming back, then every 5 s.
function onVisible() {
  if (document.visibilityState !== 'visible') { clearTimeout(pollTimer); pollTimer = null; return; }
  if (state.screen === 'app' && me() && isLive(latest(state.presses))) pollOnce();
  food.wake(state.route);
  if (SAMPLE || !api || state.screen !== 'app') return;
  if (Date.now() - state.loadedAt > 60 * 1000) loadAll({ quiet: true }).then(() => { if (state.route.name === 'money') loadMoney(); });
}

// ---------- Money (under More) ----------

function keepMoneyTyped() {
  for (const i of document.querySelectorAll('[data-limit]')) state.money.typed[i.dataset.limit] = i.value;
}

async function loadMoney() {
  const money = state.money;
  const no = money.reads = (money.reads || 0) + 1;
  try {
    const now = state.today.slice(0, 7);
    const [y, m] = now.split('-').map(Number);
    const last = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
    const [month, before, budgets, recent, bills] = await Promise.all([
      api.moneyCall('money_month', { p_month: now }), api.moneyCall('money_month', { p_month: last }),
      api.moneyCall('money_budgets', { p_month: now }), api.moneyCall('money_recent', { p_limit: 40 }), api.moneyCall('money_bills', {}),
    ]);
    if (state.money !== money || money.reads !== no) return;   // signed out, answered, or read again meanwhile
    if (money.month && money.month.month !== month.month) money.showLast = false;
    Object.assign(money, { month, last: before.categories.length ? before : null, budgets, recent, bills, loaded: true, error: '' });
  } catch (err) {
    if (state.money !== money || money.reads !== no) return;
    money.error = api.plainError(err);
  }
  if (state.route.name === 'money') { keepMoneyTyped(); render(); }
}

// A screen left open in front never 'comes back': once a minute, read again if a new day has begun or the last good
// read is over 15 minutes old. Never while someone is typing or has the Add sheet open.
const STALE_MS = 15 * 60 * 1000;
function keepFresh() {
  if (document.visibilityState !== 'visible' || state.screen !== 'app' || state.add || state.listWorking || state.task?.working) return;
  if (typing()) return;
  rereadScreen();
  if (unsure || unclear.size || api.householdToday() !== state.today || Date.now() - state.loadedAt > STALE_MS) loadAll({ quiet: true });
}

// ---------- System (under More) ----------

// This phone's own notifications. Nothing is asked or shown until the signing key exists.
async function loadPhone() {
  if (!PHONE_KEY) return;
  const p = state.sys.phone;
  try { p.is = await phoneState(api); p.error = ''; } catch { return; }   // the database does not have it yet, or no signal
  if (state.sys.phone === p && state.route.name === 'system') render();
}

async function phoneDo(work, then, note) {
  const p = state.sys.phone;
  if (p.working) return;
  // Called before anything is awaited: the phone shows its question only straight from the tap.
  const doing = SAMPLE ? new Promise((res) => setTimeout(res, 300)) : work(api);
  Object.assign(p, { working: true, error: '', note: '' }); render();
  try {
    await doing;
    Object.assign(p, { is: then, note });
  } catch (err) {
    if (err?.name === 'NotAllowedError') p.is = 'blocked';
    else if (err?.off) Object.assign(p, { is: 'off', error: err.message });
    else p.error = /^Five /.test(err?.message || '') ? err.message : 'That didn’t work. Try again.';
  }
  p.working = false;
  if (state.sys.phone === p && state.route.name === 'system') render();
}

async function systemCheck() {
  const sys = state.sys;
  sys.working = true; sys.error = ''; render();
  try {
    if (SAMPLE) await new Promise((res) => setTimeout(res, 300));
    else {
      const health = await api.loadSystemHealth();
      if (state.sys !== sys) return;   // signed out meanwhile
      sys.health = health;
    }
  } catch (err) {
    sys.error = /network|fetch/i.test(err?.message || '') ? 'Could not reach Home Base. Try again.' : 'The checks could not be read. Try again.';
  }
  sys.working = false;
  if (state.route.name === 'system') render();
}

// ---------- WhatsApp and texts (under More) ----------

// An answer that comes after signing out, or on another screen, draws nothing.
function channelTools(c) {
  return { api: SAMPLE ? sampleApi(c) : api, say: (words) => { if (state.chats === c) toast(words); },   // not to the other parent, signed in meanwhile
    draw: () => { if (state.chats === c && state.route.name === 'channels') render(); } };
}

// ---------- Telegram (under More) ----------

async function loadTg() {
  const tg = state.tg;
  try {
    const [t, out, health] = await Promise.all([api.loadTelegram(), api.loadOutboxProblems().catch(() => null), api.loadSystemHealth().catch(() => null)]);
    if (state.tg !== tg) return;   // signed out meanwhile
    if (health) state.sys.health = health;   // so Today's line follows Send again and Resume
    if (tg.lost) tg.error = '';   // it said there was no connection
    Object.assign(state.tg, t, { read: true, lost: false });
    if (out) state.tg.out = out;
    const mine = t.links.find((l) => l.person === me().space);
    if (mine && mine.linked_at) state.tg.code = null;
  } catch (err) {
    if (state.tg !== tg) return;
    state.tg.error = api.plainError(err); state.tg.lost = !err?.code;
  }
  if (state.route.name === 'telegram') render();
}

function tgMineLinked() {
  const mine = state.tg.links.find((l) => l.person === me().space);
  return !!(mine && mine.linked_at);
}

async function tgToggle() {
  const tg = state.tg;
  tg.working = 'on'; tg.error = ''; render();
  if (SAMPLE) { tg.on = !tg.on; tg.working = ''; render(); toast(tg.on ? 'Telegram is on.' : 'Telegram is off.'); return; }
  try {
    tg.on = await api.setTelegramOn(!tg.on);
    toast(tg.on ? 'Telegram is on.' : 'Telegram is off. Home Base no longer reads or posts in the group.');
  } catch (err) {
    tg.error = err.kind === 'not_allowed' ? 'Home Base would not allow that. Sign in again and retry.' : api.plainError(err, 'change');
  }
  tg.working = '';
  await loadTg();
}

async function tgNewCode() {
  const tg = state.tg;
  tg.working = 'code'; tg.error = ''; render();
  if (SAMPLE) {
    tg.code = { code: 'K7QM-4TXP', expires_at: new Date(Date.now() + 10 * 60000).toISOString() };
    tg.working = ''; render(); return;
  }
  try {
    tg.code = await api.newTelegramCode();
  } catch (err) {
    tg.error = 'No code was made. Try again in a moment.';
  }
  tg.working = '';
  render();
}

async function tgCheck() {
  const tg = state.tg;
  tg.working = 'check'; tg.error = ''; render();
  if (SAMPLE) {
    tg.links = tg.links.map((l) => (l.person === me().space ? { ...l, linked_at: new Date().toISOString() } : l));
    tg.code = null; tg.working = ''; render();
    toast('Linked. Your messages in the group now reach Home Base as yours.');
    return;
  }
  await loadTg();
  tg.working = '';
  if (tgMineLinked()) {
    tg.code = null;
    toast('Linked. Your messages in the group now reach Home Base as yours.');
  } else if (!tg.error) {
    tg.error = 'Not linked yet. Send the code exactly as shown, in the family group, then check again.';
  }
  render();
}

async function tgAgain(id) {
  const tg = state.tg;
  tg.working = `again-${id}`; tg.error = ''; render();
  if (SAMPLE) {
    setTimeout(() => {
      tg.out = tg.out.filter((o) => o.id !== id); tg.working = ''; render();
      toast('Sent again.');
    }, 600);
    return;
  }
  try {
    const r = await api.sendAgain(id);
    edits += 1;
    toast(r.sent ? 'Sent again.' : 'Put back in line. It goes out in a moment.');
  } catch (err) {
    tg.error = 'That message could not be put back in line. Try again.';
  }
  tg.working = '';
  await loadTg();
  render();
}

async function tgResume() {
  const tg = state.tg;
  tg.working = 'resume'; tg.error = ''; render();
  if (SAMPLE) {
    setTimeout(() => { tg.paused = null; tg.pausedAt = null; tg.working = ''; render(); toast('Sending resumed.'); }, 600);
    return;
  }
  try {
    await api.resumeSending();
    edits += 1;
    toast('Sending resumed. What waited goes out in a moment.');
  } catch (err) {
    tg.error = /Only Hussain/.test(err?.message || '') ? 'Only Hussain can resume sending.' : api.plainError(err, 'change');
  }
  tg.working = '';
  await loadTg();
  render();
}

async function tgUnlink() {
  const tg = state.tg;
  tg.working = 'unlink'; tg.error = ''; render();
  if (SAMPLE) {
    tg.links = tg.links.map((l) => (l.person === me().space ? { ...l, linked_at: null } : l));
  } else {
    try {
      await api.unlinkTelegram();
    } catch (err) {
      tg.error = 'That was not saved. Try again.';
    }
  }
  tg.working = ''; tg.confirmUnlink = false;
  if (!SAMPLE) await loadTg();
  render();
  if (!tg.error) toast('Unlinked. Your messages no longer reach Home Base.');
}

// ---------- Start ----------

shell();
window.addEventListener('online', onOnline);
document.addEventListener('click', onClick);
attachSwipe(document, { selector: '#today-cards .card', onChoice: swipeToday, can: (id, choice) => { const it = item(id); return Boolean(it) && it.state !== 'done' && !state.listWorking && (choice === 'done' || !IN_LATER(it, state.today)); } });
document.addEventListener('submit', onSubmit);
document.addEventListener('input', (e) => channelsInput(state.chats, e.target, channelTools(state.chats).draw));
document.addEventListener('keydown', onKey);
document.addEventListener('visibilitychange', onVisible);
// Keep the reader's place when the room changes (the Duo opened or closed, a window resized): remember the
// topmost thing in view while scrolling, and bring it back after the page re-flows.
{
  const sc = document.getElementById('scroll');
  let anchor = null;
  const note = () => {
    const top = sc.getBoundingClientRect().top;
    const el = [...sc.querySelectorAll('#screen [id]')].find((e) => { if (e.querySelector('[id]')) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > top + 1; });
    anchor = el && sc.scrollTop > 0 ? { id: el.id, off: el.getBoundingClientRect().top - top } : null;
  };
  sc.addEventListener('scroll', note, { passive: true });
  window.addEventListener('resize', () => {
    const a = anchor;
    requestAnimationFrame(() => {
      const el = a && document.getElementById(a.id);
      if (el) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - a.off;
    });
  });
}
panesMq.addEventListener('change', () => { if (state.screen === 'app') render(); });
if (SAMPLE) {
  applySampleLook(readHash());
  render();
  window.addEventListener('hashchange', () => { applySampleLook(readHash()); render(); });
} else {
  import('./data.js').then((m) => { api = m; api.whileSaving(saysWaiting, lookAgainNow); api.onSignedOut(() => { if (state.screen === 'app' && me()?.id && !leaving) loadAll({ quiet: true }); }); loadAll(); setInterval(keepFresh, 60 * 1000); }).catch(() => {
    state.person = { id: '', name: '', space: '' };
    state.screen = 'app'; state.look = 'offline'; render();
  });
}
