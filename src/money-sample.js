// Made-up money for the sample looks Every name, figure and card ending is invented and says so; this file is public.
import { addDays } from './ui.js';
import { newMoney } from './money.js';

const month = (today, n) => { const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const cats = (o) => Object.entries(o).map(([name, total]) => ({ name, total }));

export function sampleMoney(today, look) {
  const settled = look === 'money' || look === 'money-recent' || look === 'money-bills';
  const now = { 'Groceries': 500, 'Bills': 400, 'Kids': 300, 'Home': 200, 'Eating out': 110, 'Purchases': 90 };
  const limit = (category, l) => ({ category, limit: l, spent: now[category], left: l - now[category], over: now[category] > l });
  const two = [month(today, -2), month(today, -1)];
  const propose = (id, category, amount, average) => ({ id, category, amount, average, from_months: two.join(' and ') });
  const bill = (id, name, amount, days, extra = {}) => ({ id, name, amount, every: 'month', next_due_on: addDays(today, days), days_until: days, pays_itself: true,
    card_last4: '0000', category: 'Bills', handled_by: 'zainab', note: null, wanted: 'keep', state: 'active', confirmed: true, asks_now: false, ...extra });
  const order = (id, days, store, category, amount, extra = {}) => ({ id, bought_on: addDays(today, -days), amount, store, card_last4: '0000', category, standing: 'counted', ...extra });
  if (look === 'money-empty') {
    const none = { month: month(today, 0), today, total: 0, food: 0, categories: [], not_placed: { count: 0, total: 0 }, complete: false, missing: [] };
    return { ...newMoney(), loaded: true, month: none, budgets: { watching: true, complete_months: [], planned: null, limits: [], proposed: [] } };
  }
  return {
    ...newMoney(), loaded: true,
    month: { month: month(today, 0), today, total: 1600, food: 610, categories: cats(now), not_placed: settled ? { count: 0, total: 0 } : { count: 1, total: 10.25 }, complete: false,
      missing: [{ last4: '0000', label: 'Example card', days: 17 }] },
    last: { month: month(today, -1), today, total: 1900.4, food: 670, categories: cats({ 'Groceries': 540, 'Bills': 450, 'Kids': 320, 'Home': 260.4, 'Eating out': 130, 'Purchases': 110, 'Health': 70, 'Giving': 40, 'Car and travel': -20 }),
      not_placed: { count: 0, total: 0 }, complete: true, missing: [] },
    budgets: settled ? { watching: false, complete_months: two, planned: 2000, proposed: [],
      limits: [limit('Groceries', 600), limit('Eating out', 100), limit('Bills', 450), limit('Kids', 350), limit('Home', 300), limit('Purchases', 200)] }
      : look === 'money-limits' ? { watching: false, complete_months: two, planned: null, limits: [],
        proposed: [propose('p1', 'Groceries', 520, 512.5), propose('p2', 'Eating out', 130, 124), propose('p3', 'Kids', 320, 317.2)] }
        : { watching: true, complete_months: two.slice(1), planned: null, limits: [], proposed: [] },
    recent: [order('o1', 0, 'Example Market', 'Groceries', 70.3), order('o2', 0, 'Sample Cafe', 'Eating out', 12.5), order('o3', 1, 'Made-up Toys', 'Kids', 30),
      order('o4', 1, 'Example Hardware', 'Home', 21.4), order('o5', 1, 'Sample Books', 'Purchases', 15), order('o6', 3, null, 'Kids', 10.25, { card_last4: null, standing: 'not placed' }),
      order('o7', 4, 'Example Market', 'Groceries', -8)],
    bills: [bill('b1', 'Example streaming', 9.99, 2, { wanted: 'not asked', confirmed: false, asks_now: true }), bill('b2', 'Example gym', 40, 5),
      bill('b3', 'Example electricity', null, 9, { pays_itself: false, card_last4: null, wanted: 'not asked', confirmed: false }), bill('b4', 'Example phone plan', 50, 13)],
  };
}

// The sample's stand-in for the database: answers the way the real functions do.
export async function sampleCall(money, fn, args) {
  if (fn === 'money_bill_answer') {
    const b = money.bills.find((x) => x.id === args.p_bill_id);
    return { ...b, wanted: args.p_answer, confirmed: args.p_answer === 'keep', asks_now: false };
  }
  const b = money.budgets;
  const p = b.proposed.find((x) => (fn === 'money_set_budget' ? x.category === args.p_category : x.id === args.p_id));
  const proposed = b.proposed.filter((x) => x !== p);
  if (args.p_answer === 'decline') return { ...b, proposed };
  const amount = Number(fn === 'money_set_budget' ? args.p_amount : p.amount);
  const spent = money.month.categories.find((c) => c.name === p.category)?.total || 0;
  return { ...b, proposed, planned: (b.planned || 0) + amount, limits: [...b.limits, { category: p.category, limit: amount, spent, left: amount - spent, over: spent > amount }] };
}
