// Talking to the database. The page signs in with an email code and then reads
// and writes only what the access rules allow a signed-in parent.
// `supabase` is the fixed copy in vendor/supabase-2.120.1.js, loaded by index.html.
import { CLOSING_ON, CLOSING_FIELDS } from './closing/link.js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, HOUSEHOLD_TZ, AREAS_ON, REPEATS_ON, DAY_ON, MONEY_ON } from './config.js';
import { DRAFT_CHECKS_ON, withChecks } from './draft-check.js';
import { withSaidLate } from './phone-send.js';

// One page, one parent. Everything started on this page (a save tried again, a timer, an Undo, an approval, a press, the
// garden) belongs to the parent it was opened for. The library sends each call with whoever is signed in at that moment, so
// once the other parent is signed in on this phone, here or in another window, nothing more goes out from this page: the call
// is dropped before it leaves, and the page opens again from the start, for them. An answer that comes back while nobody is
// signed in waits: the same parent hears it when they are back, the other one never does. Every call passes here, a new stage's too.
let whose = null;
let closing = false;
let away = null;   // while nobody is signed in: kept until somebody is
let back = null;
const never = new Promise(() => {});
function onlyFor(id) {
  if (!id || id === (whose ??= id)) return true;
  if (!closing) { closing = true; location.reload(); }
  return false;
}
function idIn(headers) {
  try { return JSON.parse(atob(new Headers(headers).get('authorization').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch { return null; }   // no sign-in: the database refuses it by itself
}
const send = (url, init) => patient(url, init);   // the last step of every call

// A save that gets no answer: the page says so after the first time, and gives up after the second. Then it may or may not be saved.
export const SAVE_WAIT_MS = 10000, SAVE_GIVE_UP_MS = 45000;
let waiting = 0; let onWaiting = () => {}; let onGaveUp = () => {};
export function whileSaving(says, gaveUp) { onWaiting = says; onGaveUp = gaveUp; }
const ONLY_READS = /\/rpc\/(system_health|backup_health|review_page|review_count|garden_page|time_month|my_day|money_month|money_budgets|money_recent|money_bills|phones_mine|settings_mine|message_settings|food_questions|cart_for_page|shopping_list|recipes_in_use|transfer_areas|transfer_balance|transfer_sheet)$/;
async function patient(url, init = {}) {
  const path = String(url).split('?')[0];
  if (!path.includes('/rest/v1/') || !['POST', 'PATCH', 'PUT', 'DELETE'].includes(init.method) || ONLY_READS.test(path)) return fetch(url, init);
  const stop = new AbortController(); let told = false; let end;
  const say = setTimeout(() => { told = true; waiting += 1; onWaiting(waiting); }, SAVE_WAIT_MS);
  // Cancelled too, so that a save held up on this phone does not go later.
  const late = new Promise((_, reject) => { end = setTimeout(() => { reject(new TypeError('No answer yet')); stop.abort(); setTimeout(onGaveUp, 20); }, SAVE_GIVE_UP_MS); });
  const whole = async () => { const res = await fetch(url, { ...init, signal: stop.signal }); const body = await res.text(); return new Response(body || null, { status: res.status, statusText: res.statusText, headers: res.headers }); };
  try { return await Promise.race([whole(), late]); } finally { clearTimeout(say); clearTimeout(end); if (told) { waiting -= 1; onWaiting(waiting); } }
}
export const noAnswer = (err) => /No answer yet/.test(String(err?.message || ''));
async function guarded(url, init) {
  const to = String(url?.url ?? url);
  if (/\/auth\/v1\/logout/.test(to)) {   // no answer in 8 seconds: signing out goes on here, it never waits with this parent's page open
    const stop = new AbortController(); const end = setTimeout(() => stop.abort(), 8000);
    try { return await send(url, { ...init, signal: stop.signal }); } finally { clearTimeout(end); }
  }
  if (/\/auth\/v1\//.test(to)) return send(url, init);
  if (!onlyFor(idIn(init?.headers))) return never;
  try { return await send(url, init); } finally { await (closing ? never : away); }
}

export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,        // stay signed in on this phone
    autoRefreshToken: true,
    detectSessionInUrl: false,   // no sign-in links, only codes
    storageKey: 'home-base-auth',
  },
  global: { fetch: guarded },
});
db.auth.onAuthStateChange((event, session) => {
  if (session) { if (onlyFor(session.user.id)) { back?.(); away = back = null; } }
  else if (event === 'SIGNED_OUT') away ??= new Promise((r) => { back = r; });
});

// The household's date, in Virginia (follows daylight time).
export function householdToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOUSEHOLD_TZ }).format(now);
}

// Plain words for everything that can go wrong. No codes, no system words.
export function plainError(err, during) {
  const msg = String((err && (err.message || err.error_description)) || '');
  const status = err && (err.status || err.code);
  if (noAnswer(err)) {
    return during === 'add' ? 'No answer yet, so it may or may not be saved. Tap it again: the same words are never added twice.'
      : 'No answer yet, so it may or may not be saved. Home Base is looking again now.';
  }
  if (!navigator.onLine || /fetch|network|load failed/i.test(msg)) {
    return 'Home Base can’t reach the internet right now. Try again in a moment.';
  }
  if (during === 'send') {
    if (status === 403 || /cannot sign in|not allowed|hook/i.test(msg)) {
      return 'Only this family can sign in. Check the address.';
    }
    if (status === 429 || /rate|too many|seconds/i.test(msg)) {
      return 'Please wait a minute before asking for another code.';
    }
    if (/invalid.*email|email.*invalid/i.test(msg)) return 'That doesn’t look like an email address.';
    return 'The code could not be sent. Try again in a minute.';
  }
  if (during === 'add') {
    if (/permission|policy|row-level/i.test(msg)) return 'Home Base would not allow that. Sign in again and retry.';
    if (/area/i.test(msg)) return 'Pick an area.';
    if (/owner/i.test(msg)) return 'Every open item needs an owner: Hussain or Zainab.';
    return 'That was not saved. Try again.';
  }
  if (during === 'change') {
    if (/permission|policy|row-level/i.test(msg)) return 'Home Base would not allow that change. Sign in again and retry.';
    if (/owner/i.test(msg)) return 'Every open item needs an owner: Hussain or Zainab.';
    return 'That change was not saved. Try again.';
  }
  if (during === 'verify') {
    if (/expired/i.test(msg)) return 'That code has expired. Ask for a new one.';
    if (status === 429 || /rate|too many/i.test(msg)) return 'Too many tries. Wait a minute, then ask for a new code.';
    return 'That code didn’t work. Check it, or ask for a new one.';
  }
  return 'Something went wrong. Try again.';
}

export async function sendCode(email) {
  const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyCode(email, token) {
  const { data, error } = await db.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
  return data.session;
}

export async function currentSession() {
  const { data, error } = await db.auth.getSession();
  // Could not renew the sign-in because nothing answered: still signed in, only offline.
  if (error && error.name === 'AuthRetryableFetchError') throw Object.assign(new Error('network'), { cause: error });
  if (data.session && !onlyFor(data.session.user.id)) return never;
  return data.session;
}

// The sign-in ended by itself (it could not be renewed). Told a moment later: the library must not be called from inside its own message.
export const onSignedOut = (f) => db.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') setTimeout(f, 0); });

// The signed-in parent, as a row in people.
export async function me(session) {
  const { data, error } = await db.from('people')
    .select('id, name, space')
    .eq('email', session.user.email.toLowerCase())
    .single();
  if (error) throw error;
  return data;
}

// The fields the page shows for an item. Owner and closer are people rows.
const ITEM_FIELDS = (DAY_ON ? 'back_on, ' : '') + 'id, title, detail, space, state, action, usual_minutes, plate_on, due_on, put_off_on, next_check_on, '
  + 'for_whom, owner_id, created_by, created_at, source, closed_at, updated_at, '
  + (CLOSING_ON ? CLOSING_FIELDS.slice(2) + ', ' : '')     // closing well, switched off: closes, asked_on, close_rule, close_note
  + 'call_number, ask_for, best_time, what_to_say, what_to_bring, address, opening_hours, '
  + 'area:areas(name), owner:people!owner_id(name), closer:people!closed_by(name)'
  + (REPEATS_ON ? ', repeat:repeats(id, every, from_on, next_on, owner_id, stopped_at)' : '');
const flat = (i) => ({
  ...i,
  area: i.area ? i.area.name : '',
  owner: i.owner ? i.owner.name : '',
  closer: i.closer ? i.closer.name : '',
});

// Everything the screens need, in one read: every open item in all three spaces
// (a signed-in parent can read them all, decision D42), and anything closed in the
// last 36 hours so today's done items still show. Each screen filters from this.
export const LOAD_LIMIT = 1000;
export async function loadItems() {
  const since = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
  const [{ data, error }, charges] = await Promise.all([
    db.from('items')
      .select(ITEM_FIELDS)
      .or(`state.not.in.(done,dropped),closed_at.gte.${since}`)
      .order('created_at', { ascending: false })   // past the limit, the oldest are the ones left out
      .limit(LOAD_LIMIT),
    MONEY_ON ? loadCharges().catch(() => new Map()) : new Map(),   // not read: they stay ordinary cards, with their buttons
  ]);
  if (error) throw error;
  return data.reverse().map(flat).map((i) => (charges.get(i.id) ? { ...i, charge: true } : charges.has(i.id) && i.action === 'decide' ? { ...i, ask: true } : i));
}

// The items the bills raised, by the bills' own record (Money): true for a confirmed charge with nothing to do, false for
// a bill to pay or a question, "Keep or cancel" (that one is the item to decide).
async function loadCharges() {
  const { data, error } = await db.from('bill_charges').select('item_id, only_shown').not('item_id', 'is', null).order('due_on', { ascending: false }).limit(500);
  if (error) throw error;
  return new Map(data.map((c) => [c.item_id, c.only_shown === true]));
}

// Closing well (switched off): the messages that were approved and sent, so their tasks can be asked about.
export async function loadSent() {
  const { data, error } = await db.from('drafts').select('item_id, sent_at, channel, recipient_label').not('sent_at', 'is', null);
  if (error) throw error;
  return data;
}

// Items by their ids, closed long ago or not: a message that may have been sent still needs its task.
export async function loadItemsById(ids) {
  const { data, error } = await db.from('items').select(ITEM_FIELDS).in('id', ids);
  if (error) throw error;
  return data.map(flat);
}

export async function loadAreas() {
  const q = AREAS_ON ? db.from('areas').select('id, name, first_name, sort_order, parent_area_id').is('merged_into', null)
    : db.from('areas').select('id, name, sort_order, parent_area_id');
  const { data, error } = await q.order('sort_order');
  if (error) throw error;
  return data;
}

export async function loadPeople() {
  const { data, error } = await db.from('people').select('id, name, space').order('name');
  if (error) throw error;
  return data;
}

// Add an item from the page. The database fills created_by (the signed-in
// parent), created_via ('page') and the first history line. The page gives the row its id, the same one when the
// parent taps again: if the first try was saved and only its answer was lost, the second finds it, not a double.
export async function addItem(row, since = {}) {
  const { data, error } = await db.from('items').insert(row).select(ITEM_FIELDS).single();
  if (error && error.code === '23505' && row.id) {
    const there = await getItem(row.id);
    // Saved long enough ago to be finished: these are the same words for a new thing.
    if (there.state === 'done' || there.state === 'dropped') return addItem({ ...row, id: crypto.randomUUID() });
    return Object.keys(since).length ? changeItem(row.id, since, there) : there;   // it was saved after all: it takes what was chosen since
  }
  if (error) throw error;
  return flat(data);
}

// Only this device, so the same parent stays signed in on their phone. all: every device of theirs, for a phone that is lost.
// The library's own default is every device, so the scope is always named.
export async function signOut({ all = false } = {}) {
  const { error } = await db.auth.signOut({ scope: all ? 'global' : 'local' });
  // With no connection the library keeps the sign-in; forget it on this phone anyway.
  if (error && all) { await db.auth.signOut({ scope: 'local' }); throw error; }
}

// The household date of a moment, YYYY-MM-DD.
export function householdDateOf(iso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOUSEHOLD_TZ }).format(new Date(iso));
}

export async function getItem(id) {
  const { data, error } = await db.from('items').select(ITEM_FIELDS).eq('id', id).single();
  if (error) throw error;
  return flat(data);
}

// Choosing the day (page/src/day.js, docs/drafts/choosing-the-day/day_choices.sql and day_words.sql).
const dayCall = async (name, args) => { const { data, error } = await db.rpc(name, args); if (error) throw error; return data; };
export const myDay = () => dayCall('my_day');
export const daySource = {
  item: getItem,
  week: (day, seen) => dayCall('answer_week', { p_day: day, p_seen: seen }),
  choose: (i, choice, today, to) => dayCall('choose_day', { p_item: i.id, p_choice: choice, p_today: today, p_day: to,
    p_shown: { title: i.title, due_on: i.due_on, plate_on: i.plate_on, state: i.state } }),
  undo: (id) => dayCall('undo_day_choice', { p_id: id }),
};

// What waits for which decision (page/src/unlock.js, docs/drafts/unlocks/unlocks.sql): open waits, and those answered in the last 14 days.
export async function loadWaits() {
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await db.from('item_waits')
    .select('id, item_id, waits_on, ended_at, ended, after, decision:items!waits_on(title, state, close_note, closer:people!closed_by(name))')
    .or(`ended_at.is.null,ended_at.gte.${since}`).order('id').limit(500);
  if (error) throw error;
  return data.map((w) => ({ ...w, decision: w.decision && { ...w.decision, closer: w.decision.closer?.name || '' } }));
}
export const unlockSource = {
  wait: (item, decision) => dayCall('wait_for_answer', { p_item: item, p_decision: decision }),
  stop: (item) => dayCall('stop_waiting', { p_item: item }),
  // Only while it is open: an answer given meanwhile, by a run or on another screen, is not written over.
  answer: async (id, note) => {
    const { data, error } = await db.from('items').update({ ...MARK_DONE, close_note: note }).eq('id', id).is('closed_at', null).select('id');
    if (error) throw error;
    if (data.length) return;
    const now = await db.from('items').select('state, close_note').eq('id', id).single();
    if (now.error) throw now.error;
    if (now.data.state === 'done' && now.data.close_note === note) return;   // this same tap was saved, and its answer got lost
    throw new Error('That decision was closed in the meantime. Nothing was changed.');
  },
};

// Change an item. The database writes the history line and stamps who and when.
// Items are never deleted: done, later and dropped are states.
// `was` is the item as the parent saw it. If it was closed, reopened or (for Not now) handed over since, on another
// phone or by Claude, nothing is changed and the error's kind is 'changed'.
// `still` (an Undo): only if it is exactly as `was`, with the same owner.
export async function changeItem(id, patch, was, { still = false } = {}) {
  let q = db.from('items').update(patch).eq('id', id);
  if (was.state === 'done' || was.state === 'dropped') q = q.eq('state', was.state);
  else {   // where it stood when tapped: a first tap that arrives late never lands over a newer choice
    q = q.eq('state', was.state);
    q = was.put_off_on ? q.eq('put_off_on', was.put_off_on) : q.is('put_off_on', null);
  }
  if (patch.state === 'later' || still) q = q.eq('owner_id', was.owner_id);
  if (still) { q = q.eq('state', was.state); if (was.put_off_on) q = q.eq('put_off_on', was.put_off_on);
    // The very change this Undo came with, not a newer one that looks the same.
    if (was.state === 'done' && was.closed_at) q = q.eq('closed_at', was.closed_at); else if (was.updated_at) q = q.eq('updated_at', was.updated_at); }
  const { data, error } = await q.select(ITEM_FIELDS).single();
  if (error && error.code === 'PGRST116' && patch.state === 'later') {   // the first tap was saved and only its answer was lost
    const now = await db.from('items').select(ITEM_FIELDS).eq('id', id).single();
    if (now.data && now.data.owner_id === was.owner_id && Object.keys(patch).every((k) => (now.data[k] ?? null) === (patch[k] ?? null))) return flat(now.data);
  }
  if (error && error.code === 'PGRST116') throw Object.assign(new Error('changed meanwhile'), { kind: 'changed' });
  if (error) throw error;
  return flat(data);
}

// Tasks that repeat. every: how often, or null to stop. from: the day to count from (only an Undo gives it).
// Answers with the repeat as the task's own `repeat` holds it.
export async function saveRepeat(id, every, from = null) {
  const { data: d, error } = await (every ? db.rpc('repeat_set', { p_item: id, p_every: every, p_from: from }) : db.rpc('repeat_stop', { p_item: id }));
  if (error) throw error;
  return asRepeat(d);
}
const asRepeat = (d) => ({ id: d.repeat_id, every: d.every, from_on: d.from, next_on: d.next_on, next_owner: d.next_owner, stopped_at: d.stopped ? new Date().toISOString() : null });
// Who gets the next ones, for good. to: 'zainab' or 'hussain'.
export async function giveRepeat(id, to) {
  const { data: d, error } = await db.rpc('repeat_give', { p_item: id, p_to: to });
  if (error) throw error;
  return asRepeat(d);
}

// The three changes the task screen makes.
export const MARK_DONE = { state: 'done', close_rule: 'confirmed' };
// "Not needed": closed without being done. It stays in the history, and Undo or "Bring it back" opens it again.
export const NOT_NEEDED = { state: 'dropped', close_rule: 'dropped' };
export const MARK_NOT_DONE = { state: 'to do', close_rule: null, close_note: null };
// put_off_on takes a due item off Today for this one day (it is back tomorrow).
export const notNow = () => ({ state: 'later', plate_on: null, put_off_on: householdToday() });
// Takes a Done back to where the item stood, such as waiting on others.
export const backFromDone = (before) => ({ state: before.state, close_rule: null, close_note: null });
// DRAFT (stage/buttons): takes a Not now back. Not now changes exactly these three fields, so putting back what they
// held is the whole undo. `before` is the item as it was when Not now was pressed.
export const backFromNotNow = (before) => ({ state: before.state, plate_on: before.plate_on ?? null, put_off_on: before.put_off_on ?? null });

// A time of day in Virginia, e.g. 9:41 AM.
export function householdTime(iso) {
  return new Intl.DateTimeFormat('en-US', { timeZone: HOUSEHOLD_TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

// ---------- Runs and threads (Stage 4a) ----------

const CARD_FIELDS = 'id, thread, author_person, author_via, body, state, stuck_reason, item_id, run_id, created_at, updated_at';
const PRESS_FIELDS = 'fire_id, person, pressed_by, pressed_at, button, outcome, session_url, '
  + 'run_id, run_started_at, run_finished_at, run_summary, shown_status, shown_reason';

// All three threads, newest first (any parent reads every thread, D42).
export async function loadThreads() {
  const { data, error } = await db.from('thread_cards').select(CARD_FIELDS)
    .order('created_at', { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

// My presses from the last 30 hours, newest first, with the status the page shows
// (presses_shown: a press whose run never began or went silent shows failed).
export async function loadPresses(space) {
  const since = new Date(Date.now() - 30 * 3600 * 1000).toISOString();
  const { data, error } = await db.from('presses_shown').select(PRESS_FIELDS)
    .eq('person', space).gte('pressed_at', since)
    .neq('button', 'telegram')   // runs started by a Telegram message are not page presses (item 6)
    .order('fire_id', { ascending: false }).limit(100);
  if (error) throw error;
  return data;
}

// The start that made a press too soon: this parent's newest one before it, Telegram's included (fire_begin counts them all).
export async function loadStarter(press) {
  const { data, error } = await db.from('presses_shown').select('fire_id, button, outcome')
    .eq('person', press.person).lt('fire_id', press.fire_id).in('outcome', ['requested', 'started', 'failed'])
    .gte('pressed_at', new Date(Date.parse(press.pressed_at) - 61000).toISOString())
    .order('fire_id', { ascending: false }).limit(1);
  if (error) throw error;
  return data[0] || null;
}

// Press "Do it now": the fire function checks the sign-in, the one-minute lock and
// the typed text, then starts my own task. supabase-js sends the sign-in itself.
// Its answer: { outcome: started | refused | failed, fire_id, reason, wait_seconds, runs_today }.
export const PRESS_TIMEOUT_MS = 45000;
export async function pressNow(button, text, itemId = null) {
  const call = db.functions.invoke('fire', { body: { button, text: text || null, ...(itemId ? { item_id: itemId } : {}) } });
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error('No answer'), { kind: 'timeout' })), PRESS_TIMEOUT_MS);
  });
  let res;
  try { res = await Promise.race([call, late]); } finally { clearTimeout(timer); }
  const { data, error } = res;
  if (!error) return data;
  if (error.name === 'FunctionsHttpError' && error.context) {
    let body = {};
    try { body = await error.context.json(); } catch { /* not JSON */ }
    throw Object.assign(new Error(body.message || 'The press was refused.'), { kind: 'http', status: error.context.status, code: body.error });
  }
  throw Object.assign(new Error(error.message || 'No answer'), { kind: error.name === 'FunctionsRelayError' ? 'relay' : 'fetch' });
}

// Plain words for a press that did not get an answer.
export function pressError(err) {
  if (err.kind === 'timeout') return 'No answer within 45 seconds. The press may still have gone through: wait a moment before pressing again.';
  if (err.kind === 'http') {
    if (err.status === 401) return `${err.message} Your press was not sent.`;
    return err.message;
  }
  if (!navigator.onLine || err.kind === 'fetch') return 'The connection was lost, so your press may or may not have arrived. Wait a minute and look here before you press again.';
  return 'The Home Base server did not answer. Try again in a minute.';
}

// Change a card's state (asked, picked up, done, stuck with a reason), in any thread
// (A2, migration 17). A change the database refuses touches no row, so no row back
// means refused.
export async function changeCard(id, patch, was) {
  const { data, error } = await db.from('thread_cards').update(patch).eq('id', id).eq('state', was.state).eq('updated_at', was.updated_at).select(CARD_FIELDS);
  if (error) throw error;
  if (!data.length) {   // changed since it was read, or saved already and only the answer was lost
    const now = await db.from('thread_cards').select(CARD_FIELDS).eq('id', id).maybeSingle();
    if (now.error) throw now.error;
    if (now.data && Object.keys(patch).every((k) => (now.data[k] ?? null) === (patch[k] ?? null))) return now.data;
    if (now.data && (now.data.state !== was.state || now.data.updated_at !== was.updated_at)) throw Object.assign(new Error('changed meanwhile'), { kind: 'changed' });
  }
  if (!data.length) throw Object.assign(new Error('not allowed'), { kind: 'not_allowed' });
  return data[0];
}

// Post a card into any thread (posting is open, migrations 16 and 17). The database stamps
// it as me, via the page, whatever is sent.
// The id is the page's own, as in addItem.
export async function postCard(thread, body, space, id) {
  const { data, error } = await db.from('thread_cards')
    .insert({ id, thread, body, author_person: space, author_via: 'page' }).select(CARD_FIELDS).single();
  if (error && error.code === '23505') {
    const again = await db.from('thread_cards').select(CARD_FIELDS).eq('id', id).single();
    if (again.error) throw again.error;
    if (again.data.state === 'done') return postCard(thread, body, space, crypto.randomUUID());   // the same words, for a new note
    return again.data;
  }
  if (error) throw error;
  return data;
}

// Today's stored batch for one parent (migration 33; parents read): the latest slot of the day,
// or null when none was saved. items: [{item_id, line}] in the order shown; notices: [{kind, text}].
export async function loadBatch(space, today) {
  const { data, error } = await db.from('batches')
    .select('batch_date, slot, built_at, items, notices, run:runs!run_id(started_at)')
    .eq('person', space).eq('batch_date', today)
    .order('slot', { ascending: true }).limit(1);   // by name: evening, midday, morning, so the latest slot first
  if (error) throw error;
  return data && data.length ? data[0] : null;
}

// Tasks the calendar check gave another day today, and those taken back (docs/drafts/changing-day).
export async function loadMoves() {
  const { data, error } = await db.rpc('my_moves');
  if (error) throw error;
  return data;
}
export async function undoMove(id) {
  const { data, error } = await db.rpc('undo_move', { p_id: id });
  if (error) throw error;
  return data;
}

// ---------- Drafts and approval (Stage 4c) ----------

// Every live draft, and those sent in the last 14 days (as Claude is told, and so a second email to the same address is noticed; drafts_shown works out where each stands).
const DRAFT_FIELDS = 'id, item_id, channel, recipient_label, send_to, subject, approaches, chosen_text, version, sends_as, '
  + 'approved_at, feedback, feedback_at, claimed_at, sent_at, send_note, state, approval_ran_out, new_address, edited_at, created_at, words_by, words_before, words_at';
const DRAFT_PAGE = 500;   // the database gives at most 1,000 rows in one answer
export async function loadDrafts() {
  const byId = new Map();
  const ask = async (q) => { const { data, error } = await q; if (error) throw error; for (const d of data) byId.set(d.id, d); return data.length; };
  const live = () => db.from('drafts_shown').select(DRAFT_FIELDS).is('dropped_at', null);
  // First all that have not gone out, however many: one that waits for a yes is never left out. Then the newest sent ones. In this
  // order, so one that goes out in between is in the second answer.
  for (let from = 0; ; from += DRAFT_PAGE) {
    if (await ask(live().is('sent_at', null).order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, from + DRAFT_PAGE - 1)) < DRAFT_PAGE) break;
  }
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const [, late] = await Promise.all([ask(live().gte('sent_at', since).order('sent_at', { ascending: false }).limit(200)),
    // Texts and WhatsApp the parent said late were sent. Read apart: if this fails, the drafts themselves still show.
    db.from('drafts_shown').select(`${DRAFT_FIELDS}, dropped_at`).in('channel', ['text', 'whatsapp']).gte('dropped_at', since).like('send_note', 'The sender says it went out by hand.%').limit(50)]);
  const data = withSaidLate([...byId.values()].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)), late.error ? [] : late.data);
  if (!DRAFT_CHECKS_ON || !data.length) return data;
  // A look that cannot be read is left out; the drafts themselves still show.
  const looks = await db.from('draft_checks_shown').select('draft_id, version, checked_at, answered, calendar_read, offered, taken').limit(200);
  return withChecks(data, looks.error ? [] : looks.data);
}
// Approve: exactly the words on the screen, for the version on the screen, and the server sends them at once. The database
// refuses anything else. With no text: send what is already approved. Answers { state, reason }.
const SEND_TIMEOUT_MS = 60000;
export async function sendDraft(d, text) {
  const body = text === undefined ? { id: d.id } : { id: d.id, version: d.version, text, subject: d.subject };
  let timer;
  const stop = new AbortController();   // given up on: cancelled too, so a tap held up on a weak signal cannot still go later
  const late = new Promise((_, reject) => { timer = setTimeout(() => { stop.abort(); reject(new Error('Failed to fetch')); }, SEND_TIMEOUT_MS); });
  let res;
  try { res = await Promise.race([db.functions.invoke('send', { body, signal: stop.signal }), late]); } finally { clearTimeout(timer); }
  if (!res.error) return res.data;
  if (res.error.name === 'FunctionsHttpError' && res.error.context) {
    const b = await res.error.context.json().catch(() => ({}));
    throw Object.assign(new Error(b.message || ''), { answered: true, status: res.error.context.status });
  }
  throw new Error('Failed to fetch');
}
export async function draftDo(what, d, text, from = 1) {
  const calls = {
    'reword-save': ['edit_draft_words', { p_id: d.id, p_version: d.version, p_text: text, p_from: from }],
    unapprove: ['unapprove_draft', { p_id: d.id }],
    redraft: ['ask_redraft', { p_id: d.id, p_feedback: text }],
    drop: ['drop_draft', { p_id: d.id }],
    went: ['draft_went', { p_id: d.id, p_version: d.version }],          // a text or WhatsApp message, sent from the phone
    'not-gone': ['draft_not_went', { p_id: d.id, p_version: d.version, p_approved_at: d.approved_at }],   // the parent says it did not go
    'as-text': ['draft_as_text', { p_id: d.id, p_version: d.version }],
    'was-sent': ['settle_draft', { p_id: d.id, p_was_sent: true }],
    'not-sent': ['settle_draft', { p_id: d.id, p_was_sent: false }],
  };
  const { data, error } = await db.rpc(...calls[what]);
  if (error) throw error;
  return data;
}
// The database's own refusals are plain sentences; anything else gets the general one.
export function draftError(err) {
  const m = String(err?.message || '');
  if (err?.answered && err.status !== 400) return m || 'That did not work. Try again.';
  if (/^approval refused: only the person/.test(m)) return 'Only the person it goes out in the name of can approve it.';
  if (/^(This draft|This message|This task|Refused:|Say |That draft|There is nothing|Only the person)/.test(m)) return m;
  return plainError(err, 'change');
}

// The backup's health for Today's line (migration 31; parents only).
// Every check, with what went wrong and what to do (Stage 5). Fails until its migration is applied: the page then
// uses the older sources.
export async function loadSystemHealth() {
  const { data, error } = await db.rpc('system_health');
  if (error) throw error;
  return data && Array.isArray(data.problems) ? data : null;
}

// Notifications on this phone (Stage 5). The address goes in and never comes back.
const phoneCall = async (name, args) => { const { data, error } = await db.rpc(name, args); if (error) throw error; return data; };
export const loadPhones = async () => (await phoneCall('phones_mine')) || [];
export const addPhone = (p) => phoneCall('phone_add', { p_address: p.address, p_key: p.key, p_auth: p.auth, p_label: p.label });
export const removePhone = (id) => phoneCall('phone_remove', { p_id: id });
export const testPhone = () => phoneCall('phone_test');

// WhatsApp and texts (Stage 10): the signed-in parent's own Mac and chats. An older database does not have it: null.
export const loadChannels = async () => { const d = await phoneCall('message_settings'); return d && d.channels ? d : null; };
export const macCode = () => phoneCall('mac_helper_code');
export const removeMac = () => phoneCall('mac_helper_remove');
export const saveChats = (channel, chats, only, skip) => phoneCall('save_message_chats', { p_channel: channel, p_chats: chats, p_only: only, p_skip: skip });
export const switchOnChannel = (id) => phoneCall('switch_on_message_channel', { p_test_id: id });

export async function loadBackupHealth() {
  const { data, error } = await db.rpc('backup_health');
  if (error) throw error;
  return data;
}

// ---------- Telegram (Stage 4b step 5, piece 3) ----------

// The household switch and whether the group is connected (household_settings, parents read),
// and each parent's link: linked or not, and a code's expiry (never the hash or the Telegram id).
export async function loadTelegram() {
  const [s, l] = await Promise.all([
    db.from('household_settings').select('telegram_on, telegram_chat_id, telegram_paused, telegram_paused_at').single(),
    db.from('telegram_links').select('person, linked_at, code_expires_at'),
  ]);
  if (s.error) throw s.error;
  if (l.error) throw l.error;
  return { on: !!s.data.telegram_on, groupSet: s.data.telegram_chat_id != null, links: l.data,
    paused: s.data.telegram_paused || null, pausedAt: s.data.telegram_paused_at || null };
}

// Whether sending is paused (TG24: someone else joined; R9: the group moved), for Today's status line.
export async function loadTelegramPause() {
  const { data, error } = await db.from('household_settings').select('telegram_paused, telegram_paused_at').single();
  if (error) throw error;
  return { paused: data.telegram_paused || null, pausedAt: data.telegram_paused_at || null };
}

// Resume sending after a pause: Hussain only (migration 49), then the server sends what waits.
export async function resumeSending() {
  const { data, error } = await db.rpc('telegram_resume_by_hussain');
  if (error) throw error;
  await db.functions.invoke('telegram/send', { body: {} }).catch(() => null);
  return data;
}

// Only the signed-in app turns Telegram on (the off switch, TG13); either parent may turn it off.
export async function setTelegramOn(on) {
  const { data, error } = await db.from('household_settings').update({ telegram_on: on }).eq('id', true).select('telegram_on');
  if (error) throw error;
  if (!data.length) throw Object.assign(new Error('not allowed'), { kind: 'not_allowed' });
  return data[0].telegram_on;
}

// A single-use linking code for me, valid 10 minutes (migration 41). {code, expires_at}
export async function newTelegramCode() {
  const { data, error } = await db.rpc('telegram_new_code');
  if (error) throw error;
  return data;
}

export async function unlinkTelegram() {
  const { data, error } = await db.rpc('telegram_unlink');
  if (error) throw error;
  return data;
}

// Messages out that may not have reached the group (piece 4, migration 42): "maybe sent" or failed,
// from the last 14 days, newest first. Parents read the outbox.
export async function loadOutboxProblems() {
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  const { data, error } = await db.from('telegram_outbox')
    .select('id, topic, text, status, failure, created_at, tried_at')
    .in('status', ['maybe sent', 'failed']).gte('created_at', since)
    .order('created_at', { ascending: false }).limit(20);
  if (error) throw error;
  return data;
}

// Send again (R1): the database puts the row back in line as mine, then the server sends what waits.
export async function sendAgain(id) {
  const { error } = await db.rpc('telegram_send_again', { p_id: id });
  if (error) throw error;
  const { data, error: e2 } = await db.functions.invoke('telegram/send', { body: {} });
  if (e2) return { queued: true, sent: 0 };
  return { queued: true, sent: data?.sent ?? 0, maybe: data?.maybe_sent ?? 0 };
}

// ---------- Money (Stage 8, a proposal; used only when MONEY_ON) ----------

// One of the money_* functions for the page. The database checks who is asking and works every figure out.
export async function moneyCall(fn, args) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw error;
  return data;
}
