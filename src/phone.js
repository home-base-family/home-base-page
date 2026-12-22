// Notifications on this phone (Stage 5), a section of the System screen. The phone is only a spare for when Telegram is
// down (Zainab, Dec 21). Hidden until config.js holds the public signing key, which is not made yet.
// iPhone: works from iOS 18.4 and only from the Home Screen icon; the phone asks for permission only after a tap.
// The page never keeps a phone's address: it goes to the database, which gives back a number for this phone.
import { esc } from './ui.js';

const KEPT = 'home-base-phone';
const kept = { get: () => { try { return localStorage.getItem(KEPT) || ''; } catch { return ''; } },
  set: (v) => { try { if (v) localStorage.setItem(KEPT, v); else localStorage.removeItem(KEPT); } catch { /* private mode */ } } };
// The declarative kind lives on window, with no background code of ours.
const manager = () => (typeof window !== 'undefined' && window.pushManager) || null;
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const label = () => (/iPad/.test(navigator.userAgent) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'This device');

// 'can not', 'blocked', 'off' or 'on'. If the phone dropped it, the database is told, so nothing is sent into the void.
export async function phoneState(api) {
  const m = manager();
  if (!m || typeof Notification === 'undefined') return 'can not';
  if (Notification.permission === 'denied') return 'blocked';
  const id = kept.get();
  if (!id) return 'off';
  const [sub, mine] = await Promise.all([m.getSubscription(), api.loadPhones()]);
  const listed = mine.some((p) => p.id === id && p.on);
  if (sub && listed) return 'on';
  if (listed) await api.removePhone(id);
  if (sub) await sub.unsubscribe().catch(() => false);
  kept.set('');
  return 'off';
}

// Must run straight from the tap: the phone shows its question only then.
export async function turnOn(api, key) {
  const sub = await manager().subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  try {
    const { endpoint, keys } = sub.toJSON();
    kept.set(await api.addPhone({ address: endpoint, key: keys.p256dh, auth: keys.auth, label: label() }));
  } catch (err) {
    await sub.unsubscribe().catch(() => false);   // half on is worse than off
    throw err;
  }
}

// The database says how many phones it queued the test for. None: Apple dropped this one since the screen was opened.
export async function sendTest(api) {
  if (await api.testPhone()) return;
  await turnOff(api);
  throw Object.assign(new Error('This phone was switched off. Turn it on again.'), { off: true });
}

export async function turnOff(api) {
  const id = kept.get();
  if (id) await api.removePhone(id);
  const sub = await manager()?.getSubscription();
  if (sub) await sub.unsubscribe().catch(() => false);
  kept.set('');
}

// Signing out: nothing more is sent to this phone, with or without a connection. The next sign-in turns it on again.
export async function forgetPhone(api) {
  const id = kept.get();
  if (!id) return;
  kept.set('');
  const soon = (p) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(r, 3000))]);
  await soon(api.removePhone(id));
  const sub = await soon(manager()?.getSubscription());
  if (sub) await soon(sub.unsubscribe());
}

const WORDS = {
  on: ['On for this phone', 'This phone buzzes only if Telegram stops working.'],
  off: ['Off for this phone', 'Turn this on so your phone can tell you if Telegram stops working.'],
  blocked: ['Blocked on this phone', 'On an iPhone: Settings, Notifications, Home Base, then Allow Notifications.'],
  'can not': ['Not possible here', 'On an iPhone with iOS 18.4 or later, add Home Base to your Home Screen and open it from there.'],
};

// phone: { is, working, error, note }
export function renderPhone(phone) {
  if (!phone || !phone.is) return '';
  const [title, words] = WORDS[phone.is];
  const off = phone.working ? 'disabled' : '';
  return `
    <section class="run-panel" id="phone-panel" aria-labelledby="phone-title">
      <h2 class="run-title" id="phone-title">Phone notifications</h2>
      <p class="run-line" id="phone-state"><strong>${title}</strong></p>
      <p class="run-sub">${words}</p>
      ${phone.error ? `<p class="run-line" id="phone-error" role="alert">${esc(phone.error)}</p>` : ''}
      ${phone.note ? `<p class="run-line" id="phone-note" role="status">${esc(phone.note)}</p>` : ''}
      ${phone.is === 'off' ? `<button class="btn-primary btn-wide" id="phone-on" type="button" ${off}>${phone.working ? 'Turning on' : 'Turn on'}</button>` : ''}
      ${phone.is === 'on' ? `<button class="btn-primary btn-wide" id="phone-test" type="button" ${off}>Send a test</button>
      <button class="btn-text" id="phone-off" type="button" ${off}>Turn off</button>` : ''}
    </section>`;
}
