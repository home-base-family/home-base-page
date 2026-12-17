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

// Everything Today needs: the items I own that are open, or were on today's plate.
export async function todayItems(person, today) {
  const { data, error } = await db.from('items')
    .select('id, title, state, action, usual_minutes, plate_on, due_on, area:areas(name)')
    .eq('owner_id', person.id)
    .or(`state.not.in.(done,dropped),plate_on.eq.${today}`)
    .limit(500);
  if (error) throw error;
  return data.map((i) => ({ ...i, area: i.area ? i.area.name : '' }));
}
