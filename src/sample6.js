// Made-up data for the Stage 6 screens in ?sample, in the shape the database functions give. Nothing here is real.
import { addDays } from './ui.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function sampleStage6(look, today) {
  const ago = (n) => addDays(today, -n);
  const back = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = (n) => ago(back + 7 * n);
  const sug = (id, area, kind, title, since, reason, into = null) => ({ id, item_id: `i-${id}`, area, kind, title, since: ago(since), reason, into_title: into, answer: null });
  const suggestions = [
    sug('r1', 'Kids', 'close', 'Sign up for the fall soccer trial', 64, 'The trial day has gone by.'),
    sug('r2', 'Home', 'later', 'Decide on living room rug cleaning', 38, 'No date, and nobody is waiting for it.'),
    sug('r3', 'Kids', 'merge', 'Ask about checkup times', 12, 'The other one already has the number.', 'Call pediatrician for checkup times'),
    sug('r4', 'Money and admin', 'close', 'Return the blue lamp', 51, 'The return window closed last month.'),
    sug('r5', 'Food', 'later', 'Try a new bread recipe', 45, 'Nothing depends on it.'),
  ];
  if (look === 'review-answered') suggestions.forEach((x, i) => { x.answer = i === 1 ? 'keep' : 'agree'; });
  const week = (n, came_in, done, passed, dropped, open, minutes_came_in) => ({ week_on: monday(n), came_in, done, passed, dropped, open, later: 6, minutes_came_in, minutes_not_known: 1, minutes_had: 600 });
  const review = look === 'review-none' ? { week_on: null, built_at: null, suggestions: [], weeks: [], in_motion: [] } : {
    week_on: monday(0), built_at: `${today}T21:00:00Z`, suggestions,
    weeks: [week(5, 14, 11, 0, 1, 31, 520), week(4, 19, 12, 1, 0, 37, 690), week(3, 12, 15, 0, 3, 31, 410), week(2, 16, 14, 1, 1, 31, 640), week(1, 11, 13, 0, 2, 27, 380), week(0, 9, 18, 1, 2, 15, 300)],
    in_motion: [
      { item_id: 'm1', title: 'Quote for the fence repair', state: 'waiting on others', area: 'Home', since: ago(16) },
      { item_id: 'm2', title: 'Compare summer camps', state: 'claude working', area: 'Kids', since: ago(9) },
    ],
  };
  if (look !== 'review-none') review.looks = [['k1', 'Home', 'Think about a new sofa', 74], ['k2', 'My work', 'Sort the old photos', 47]]
    .map(([id, area, title, since]) => ({ id, item_id: `i-${id}`, area, title, since: ago(since), again: look === 'review-answered' }));
  const g = { 'garden-new': 1, 'garden-full': 6 }[look] || 4;
  const garden = g === 1 ? {
    stars: 0, today: { finished: 0, won: false, minutes: 0, minutes_not_known: 0, titles: [] },
    week: { stage: 1, finished: 0, days_won: 0 }, last_week: { stage: 1, finished: 0, days_won: 0 },
  } : {
    stars: g === 6 ? 241 : 214,
    today: { finished: 3, won: g === 6, minutes: 35, minutes_not_known: 1, titles: ['Pay the water bill', 'Reply to preschool permission form', 'Confirm the weekend dinner plans'] },
    week: { stage: g, finished: g === 6 ? 27 : 14, days_won: g === 6 ? 5 : 2 }, last_week: { stage: 5, finished: 19, days_won: 3 },
  };
  const fail = async () => { if (look === 'review-off') throw Object.assign(new Error('no function'), { code: 'PGRST202' }); };
  const area = ([a, minutes]) => ({ area: a, minutes }); const task = ([title, times, minutes]) => ({ title, times, minutes });
  const month = { month: `${today.slice(0, 7)}-01`, minutes: 2790, done: 74, unknown: 6, areas: [['Kids', 800], ['Home', 600], ['Money and admin', 420], ['Food', 380], ['Health and insurance', 295], ['People', 150], ['Purchases', 100], ['My work', 45]].map(area),
    tasks: [['Sort the week’s school papers', 4, 210], ['Living room rug cleaning', 1, 150], ['Claim letter calls', 3, 125]].map(task) };
  const before = { month: `${ago(Number(today.slice(8)) + 1).slice(0, 7)}-01`, minutes: 270, done: 3, unknown: 0, areas: [['Home', 180], ['Kids', 90]].map(area), tasks: [['Clear the garage shelf', 1, 180], ['Pack the library bag', 2, 90]].map(task) };
  return {
    loadTime: async (which) => structuredClone(look === 'time-empty' ? { ...month, areas: [], tasks: [], minutes: 0, done: 0, unknown: 0, this_month: which !== 'last' }
      : which === 'last' ? { ...before, this_month: false } : { ...month, this_month: true }),
    loadReview: async () => { await fail(); return structuredClone(review); },
    answerReview: async () => { await wait(200); },
    undoReview: async () => { await wait(200); },
    lookAgainLater: async () => { await wait(200); },
    loadGarden: async () => structuredClone(garden),
  };
}
