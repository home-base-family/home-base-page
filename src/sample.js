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

export const SAMPLE_STATUS = 'WhatsApp can’t be read. Tap to see why.';

// Threads (reference 2C). Real threads arrive with Claude's runs (Stage 4).
export const SAMPLE_THREADS = {
  zainab: [
    { id: 't1', state: 'asked', title: 'Pediatrician checkup times', body: 'Left a message with the front desk at 9:00 AM.' },
    { id: 't2', state: 'done', title: 'Water bill paid', body: 'Paid this morning. Receipt is in the email.' },
  ],
  hussain: [
    { id: 't3', state: 'picked up', title: 'Garage door sensor', body: 'Hussain will look at it on Saturday.' },
  ],
  shared: [
    { id: 't4', state: 'picked up', title: 'Preschool carpool schedule', body: 'Another parent is driving this Friday morning.' },
    { id: 't5', state: 'asked', title: 'Weekend family dinner', body: 'Sent menu ideas; waiting for a reply.' },
    { id: 't6', state: 'stuck', title: 'Kitchen sink repair', body: 'The plumber is waiting on a replacement part.' },
    { id: 't7', state: 'done', title: 'Winter boots for Child 1', body: 'Delivered to the front porch.' },
  ],
};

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
