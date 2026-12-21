// Sample data for ?sample. Everything here is made up, so Zainab can judge the
// look with no real household data. Phone numbers are in the fictional 555-01xx range.

export const SAMPLE_PERSON = { id: 'p-zainab', name: 'Zainab', space: 'zainab' };
export const SAMPLE_OTHER = { id: 'p-hussain', name: 'Hussain', space: 'hussain' };
export const SAMPLE_PEOPLE = [SAMPLE_PERSON, SAMPLE_OTHER];

// The areas, as in the database: nine in order, and Cleaning inside Home.
export const SAMPLE_AREAS = [
  'Kids', 'Health and insurance', 'Home', 'Food', 'Purchases', 'Money and admin', 'People', 'My work', 'Hussain',
].map((name, i) => ({ id: `a-${i + 1}`, name, sort_order: i + 1, parent_area_id: null }))
  .concat([{ id: 'a-10', name: 'Cleaning', sort_order: 31, parent_area_id: 'a-3' }]);

function shift(today, days) {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// s1 to s7 are Zainab's plate for today (Today's sample looks rely on them).
// s8 onwards fill the other screens.
export function sampleItems(today) {
  const Z = SAMPLE_PERSON, H = SAMPLE_OTHER;
  const mine = { owner_id: Z.id, owner: Z.name, created_by: Z.id, space: 'zainab' };
  const his = { owner_id: H.id, owner: H.name, created_by: H.id, space: 'hussain' };
  return [
    { id: 's1', area: 'Purchases', action: 'buy', state: 'to do', title: 'Order pantry storage bins', usual_minutes: 10,
      due_on: shift(today, -1), plate_on: today, ...mine,
      detail: 'The clear ones with lids, two of the large size. The old ones are in the garage.' },
    { id: 's2', area: 'Kids', action: 'reply', state: 'needs you', title: 'Reply to preschool permission form', usual_minutes: 5,
      plate_on: today, for_whom: 'Child 1', ...mine },
    { id: 's3', area: 'Kids', action: 'call', state: 'to do', title: 'Call pediatrician for checkup times', usual_minutes: 10,
      plate_on: today, for_whom: 'Child 1', ...mine,
      detail: 'Who: Pediatrician’s front desk\nNumber: (555) 014-2394\nBest time: 9:00 to 11:30 AM\nSay: Book a checkup for Child 1, any Friday morning.' },
    { id: 's4', area: 'Home', action: 'decide', state: 'needs you', title: 'Decide on living room rug cleaning', usual_minutes: 15,
      plate_on: today, ...mine },
    { id: 's5', area: 'People', action: 'reply', state: 'to do', title: 'Confirm the weekend dinner plans', usual_minutes: 5,
      plate_on: today, ...mine },
    { id: 's6', area: 'Health and insurance', action: 'call', state: 'to do', title: 'Call insurer about the claim letter', usual_minutes: 20,
      plate_on: today, ...mine,
      detail: 'Who: Member services\nNumber: (555) 019-4820\nBest time: Weekdays before 5 PM\nSay: Ask what the claim letter from last week needs from us.' },
    { id: 's7', area: 'Money and admin', action: 'sign or pay', state: 'done', title: 'Pay the water bill', usual_minutes: 5,
      plate_on: today, ...mine, closed_at: 'today', closer: Z.name },

    { id: 's8', area: 'Kids', action: 'sign or pay', state: 'to do', title: 'Art club form and fee', usual_minutes: 15,
      next_check_on: shift(today, 2), for_whom: 'Child 2', ...mine },
    { id: 's9', area: 'Kids', action: 'waiting on someone', state: 'waiting on others', title: 'Carpool reply from the other parents',
      next_check_on: shift(today, 3), for_whom: 'Child 1', ...mine },
    { id: 's10', area: 'Cleaning', action: 'decide', state: 'to do', title: 'Choose a day for the deep clean', usual_minutes: 15,
      next_check_on: shift(today, 4), ...mine },
    { id: 's11', area: 'Kids', action: 'in person', state: 'to do', title: 'Return the library books', usual_minutes: 30,
      next_check_on: shift(today, 1), for_whom: 'Child 2', ...mine,
      detail: 'Where: Central library, front desk\nHours: 10 AM to 6 PM\nBring: The four picture books in the hall basket' },
    { id: 's12', area: 'Home', action: 'in person', state: 'to do', title: 'Pick up the dry cleaning', usual_minutes: 20,
      next_check_on: shift(today, 1), ...mine,
      detail: 'Where: The cleaner by the pharmacy\nHours: 8 AM to 7 PM\nBring: The pink ticket on the fridge' },
    { id: 's13', area: 'Home', action: 'in person', state: 'to do', title: 'Fix the garage door sensor', usual_minutes: 30,
      next_check_on: shift(today, 2), ...his, created_by: Z.id, space: 'shared' },
    { id: 's14', area: 'Money and admin', action: 'sign or pay', state: 'to do', title: 'Renew the car registration',
      due_on: shift(today, 9), next_check_on: shift(today, 3), ...his, created_by: Z.id, space: 'shared' },
    { id: 's15', area: 'My work', action: 'decide', state: 'to do', title: 'Hussain’s own work task',
      next_check_on: shift(today, 1), ...his },
    { id: 's16', area: 'People', action: 'decide', state: 'to do', title: 'Plan the family weekend away',
      next_check_on: shift(today, 5), ...his, space: 'shared' },
  ].map((i) => ({
    detail: '', for_whom: '', due_on: null, plate_on: null, next_check_on: today, usual_minutes: null, closed_at: null, closer: '', ...i,
  }));
}

// System (Stage 5), in the shape of public.system_health(): with one fault, or all fine.
export function sampleHealth(fault) {
  const checks = [
    ['batch', 'Zainab\'s morning list', 'Arrived.'], ['whatsapp', 'WhatsApp, for Zainab', 'Last read today, 7:02 AM.'],
    ['email', 'Email, for Zainab', 'Last read today, 7:01 AM.'], ['backup', 'Nightly backup', 'Last good copy: Dec 16.'],
    ['sending', 'Telegram sending', 'On.'], ['receiving', 'Telegram messages in', 'Arriving.'],
    ['jobs', 'Timed jobs', 'All on.'], ['restore', 'Monthly backup check', 'Last loaded back and counted: Dec 1.'],
  ].map(([key, name, detail]) => ({ key, name, ok: true, detail }));
  const problems = [];
  if (fault) {
    Object.assign(checks[1], { ok: false, detail: 'It asked to sign in again. Last read: Dec 15, 6:04 PM.' });
    problems.push({ key: 'whatsapp', line: 'WhatsApp can\'t be read for Zainab.', detail: checks[1].detail,
      fix: 'Until it\'s back, look at it yourself. On the Mac, open WhatsApp and check it\'s signed in.' });
  }
  return { as_of: new Date().toISOString(), problems, checks, last_backup: { date: '2026-12-16', items: 41 } };
}

export const SAMPLE_STATUS = 'WhatsApp can’t be read. Tap to see why.';

// Threads (reference 2C). Real threads arrive with Claude's runs (Stage 4).
// Thread cards in the real shape (thread_cards). Times are minutes before now.
// Zainab is the sample's signed-in parent, so her thread and Shared can be changed,
// Hussain's can only be read and posted to.
const CARDS = [
  ['t1', 'zainab', 'zainab', 'claude', 'asked', 'Pediatrician checkup times: left a message with the front desk at 9:00 AM. Waiting for them to call back.', 50],
  ['t2', 'zainab', 'zainab', 'run', 'done', 'Press 3 received. You typed: "Look at the school email." Open cards in your thread: 1.', 140],
  ['t3', 'hussain', 'hussain', 'duet', 'picked up', 'Garage door sensor: Hussain will look at it on Saturday.', 300],
  ['t8', 'shared', 'hussain', 'telegram', 'asked', 'Can someone pick up milk on the way home?', 20],
  ['t4', 'shared', 'hussain', 'claude', 'picked up', 'Preschool carpool schedule: another parent is driving this Friday morning.', 80],
  ['t5', 'shared', 'zainab', 'page', 'asked', 'Weekend family dinner: sent menu ideas, waiting for a reply.', 200],
  ['t6', 'shared', 'zainab', 'claude', 'stuck', 'Kitchen sink repair: the plumber is booked.', 900],
  ['t7', 'shared', 'hussain', 'run', 'done', 'Winter boots for Child 1 were delivered to the front porch.', 1500],
];
export function sampleCards(now = Date.now()) {
  return CARDS.map(([id, thread, author_person, author_via, state, body, mins]) => ({
    id, thread, author_person, author_via, state, body, item_id: null, run_id: null,
    stuck_reason: state === 'stuck' ? 'Waiting on a replacement part.' : null,
    created_at: new Date(now - mins * 60000).toISOString(), updated_at: new Date(now - mins * 60000).toISOString(),
  }));
}

// Presses for the sample looks of the "Do it now" button, newest first.
// Each is shaped like a presses_shown row. Times are seconds before now.
function press(id, secs, outcome, shown, extra = {}, now = Date.now()) {
  const at = (s) => new Date(now - s * 1000).toISOString();
  return {
    fire_id: id, person: 'zainab', pressed_by: 'zainab', pressed_at: at(secs), button: 'Do it now',
    outcome, shown_status: shown, shown_reason: null, session_url: outcome === 'started' ? 'https://claude.ai/code/cse_sample' : null,
    run_id: null, run_started_at: null, run_finished_at: null, run_summary: null,
    ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, typeof v === 'number' && k.endsWith('_at') ? at(v) : v])),
  };
}
export function samplePresses(look, now = Date.now()) {
  const earlier = [press(3, 7200, 'started', 'done', { run_started_at: 7180, run_finished_at: 7150, run_summary: 'Press 3 recorded and repeated on the thread.' }, now),
    press(2, 9000, 'started', 'done', { run_started_at: 8980, run_finished_at: 8950, run_summary: 'Press 2 recorded and repeated on the thread.' }, now)];
  switch (look) {
    case 'threads-wait': return [press(4, 20, 'started', 'started', {}, now), ...earlier];
    case 'threads-running': return [press(4, 120, 'started', 'running', { run_started_at: 100 }, now), ...earlier];
    case 'threads-failed': return [press(4, 600, 'failed', 'failed', {
      shown_reason: 'Claude’s hourly limit for runs is reached. Try again in 1200 seconds.' }, now), ...earlier];
    case 'threads-gaveup': return [press(4, 1800, 'started', 'running', { run_started_at: 1790 }, now), ...earlier];
    case 'threads-other': return [];
    default: return earlier;
  }
}

// A pretend press in the sample: each read moves it one step on, as polling would
// see a real run: started, then running, then done (with its card on my thread).
export function sampleAdvance(p, now = Date.now()) {
  if (p.shown_status === 'started') return { ...p, shown_status: 'running', run_started_at: new Date(now).toISOString() };
  if (p.shown_status === 'running') {
    return { ...p, shown_status: 'done', run_finished_at: new Date(now).toISOString(), run_summary: `Press ${p.fire_id} recorded and repeated on the thread.` };
  }
  return p;
}

// Purchase options (reference 3F) for s1. Real options arrive with Claude's runs.
export const SAMPLE_OPTIONS = {
  s1: {
    checked: 'Three options, checked today.',
    options: [
      { name: 'Clear bins with bamboo lids', price: 34, rating: 4.8, reviews: 1240, verdict: 'good',
        specs: 'Set of 6 · BPA-free · Stackable', plus: 'Fits deep shelves', minus: 'Lids scratch easily', store: 'Store A' },
      { name: 'Woven baskets', price: 42, rating: 4.6, reviews: 680, verdict: 'typical', store: 'Store B' },
      { name: 'Modular canisters', price: 68, rating: 4.9, reviews: 2110, verdict: 'high', store: 'Store C' },
    ],
  },
};
