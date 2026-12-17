// Talking to the database. The page signs in with an email code and then reads
// and writes only what the access rules allow a signed-in parent.
// `supabase` is the fixed copy in vendor/supabase-2.120.1.js, loaded by index.html.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, HOUSEHOLD_TZ } from './config.js';

export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,        // stay signed in on this phone
    autoRefreshToken: true,
    detectSessionInUrl: false,   // no sign-in links, only codes
    storageKey: 'home-base-auth',
  },
});

// The household's date, in Virginia (follows daylight time).
export function householdToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOUSEHOLD_TZ }).format(now);
}

// Plain words for everything that can go wrong. No codes, no system words.
export function plainError(err, during) {
  const msg = String((err && (err.message || err.error_description)) || '');
  const status = err && (err.status || err.code);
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
  const { data } = await db.auth.getSession();
  return data.session;
}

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
const ITEM_FIELDS = 'id, title, detail, space, state, action, usual_minutes, plate_on, due_on, next_check_on, '
  + 'for_whom, owner_id, created_by, closed_at, '
  + 'area:areas(name), owner:people!owner_id(name), closer:people!closed_by(name)';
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
  const { data, error } = await db.from('items')
    .select(ITEM_FIELDS)
    .or(`state.not.in.(done,dropped),closed_at.gte.${since}`)
    .order('created_at', { ascending: true })
    .limit(LOAD_LIMIT);
  if (error) throw error;
  return data.map(flat);
}

export async function loadAreas() {
  const { data, error } = await db.from('areas').select('id, name, sort_order, parent_area_id').order('sort_order');
  if (error) throw error;
  return data;
}

export async function loadPeople() {
  const { data, error } = await db.from('people').select('id, name, space').order('name');
  if (error) throw error;
  return data;
}

// Add an item from the page. The database fills created_by (the signed-in
// parent), created_via ('page') and the first history line.
export async function addItem(row) {
  const { data, error } = await db.from('items').insert(row).select(ITEM_FIELDS).single();
  if (error) throw error;
  return flat(data);
}

export async function signOut() {
  await db.auth.signOut();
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

// Change an item. The database writes the history line and stamps who and when.
// Items are never deleted: done, later and dropped are states.
export async function changeItem(id, patch) {
  const { data, error } = await db.from('items').update(patch).eq('id', id).select(ITEM_FIELDS).single();
  if (error) throw error;
  return flat(data);
}

// The three changes the task screen makes.
export const MARK_DONE = { state: 'done', close_rule: 'confirmed' };
export const MARK_NOT_DONE = { state: 'to do', close_rule: null, close_note: null };
export const NOT_NOW = { state: 'later', plate_on: null };

// A time of day in Virginia, e.g. 9:41 AM.
export function householdTime(iso) {
  return new Intl.DateTimeFormat('en-US', { timeZone: HOUSEHOLD_TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}
