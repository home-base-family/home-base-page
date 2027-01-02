// Made-up food data for ?sample, in the same shapes as the tables. The dishes, prices, days and hours are invented, the foods are everyday ones; this file is public.
import { addDays } from '../ui.js';

export const mondayOf = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));

const RECIPE = {
  id: 'r1', title: 'Example chicken stew', kind: 'main', serves: 4, hands_on_minutes: 25, total_minutes: 95, heat: 'medium',
  label_check: 'checked', label_note: 'Sample label', reheat_step: 'Warm only what you are serving, in its own sauce, with the lid on.',
  worth_repeating: false, state: 'in library', summary: '', nuts: 'none', freezer: 'defrost first', defrost_hours: 12, made_with: ['Instant Pot', 'stove'], kept_at: null,
  ingredients: [
    { name: 'Chicken thighs, bone in', amount: 8, unit: 'pieces' }, { name: 'Olive oil', amount: 2, unit: 'tbsp' },
    { name: 'Yellow onion, diced', amount: 1, unit: 'large' }, { name: 'Garlic, minced', amount: 4, unit: 'cloves' },
    { name: 'Chicken broth', amount: 1.5, unit: 'cups', lighter: 'Low-salt broth' }, { name: 'Parsley and dill', amount: 1, unit: 'bunch' }],
  steps: [
    { text: 'Pat the chicken dry and brown it in the oil until golden on both sides.', minutes: 8, uses: ['Chicken thighs, bone in', 'Olive oil'] },
    { text: 'Soften the onion and garlic, then stir in the spices and broth.', uses: ['Yellow onion, diced', 'Garlic, minced', 'Chicken broth'] },
    { text: 'Cover and simmer gently until tender.', minutes: 60, uses: [] },
    { text: 'Finish with the fresh herbs.', uses: ['Parsley and dill'] }],
  plates: { zainab: { portion: '1 piece, 1/2 cup sauce', calories: 400 }, hussain: { portion: '2 pieces, 3/4 cup sauce', calories: 500 } },
};
const SALAD = {
  ...RECIPE, id: 'r2', worth_repeating: true, freezer: 'nothing frozen', defrost_hours: null, made_with: ['no cooking'], title: 'Example salad with kebab', kind: 'salad', total_minutes: 30, hands_on_minutes: 20, heat: 'mild', reheat_step: null, plates: {},
  ingredients: [{ name: 'Salad leaves', amount: 6, unit: 'cups' }, { name: 'Lemon', amount: 1, unit: '' }],
  steps: [{ text: 'Wash the leaves and dry them completely.' }, { text: 'Shake the dressing and dress at the last moment.' }],
};
const BARK = {
  ...RECIPE, id: 'r3', title: 'Example frozen dessert', freezer: 'nothing frozen', defrost_hours: null, made_with: ['no cooking'], kind: 'dessert', total_minutes: 170, hands_on_minutes: 20, heat: 'none', reheat_step: null, plates: {}, worth_repeating: true,
  ingredients: [{ name: 'Example cream', amount: 3, unit: 'cups' }, { name: 'Example fruit', amount: 2, unit: 'cups' }],
  steps: [{ text: 'Mix the cream and the fruit in a dish.' }, { text: 'Freeze until firm, then cut it into squares.', minutes: 150 }],
};

const item = (item, amount, dishes, more = {}) => ({ list_key: item.toLowerCase(), item, amount, dishes, marked: false, added: false, at_home: null, answer: null, ...more });
const sampleLists = (mon) => ({
  [mon]: { week_start: mon, confirmed: true, meals_agreed: 14, meals_waiting: 0, items: [item('Salad leaves', '6 cups', ['Example salad with kebab'], { answer: 'buy' })] },
  [addDays(mon, 7)]: { week_start: addDays(mon, 7), confirmed: false, meals_agreed: 3, meals_waiting: 11, items: [
    item('Chicken thighs', '8 pieces', ['Example chicken stew']), item('Yellow onion', '1 large', ['Example chicken stew']), item('Lentils', '2 cups', ['Example soup'], { at_home: 'Lentils, 2 bags, pantry' }),
    item('Olive oil', '2 tbsp', ['Example chicken stew'], { at_home: 'Olive oil, half a bottle, pantry' }), item('Milk', null, [], { marked: true, answer: 'buy' })] },
});

export function sampleFood(today) {
  const mon = mondayOf(today);
  const plan = [
    ['reheat', 'Example soup'], ['cook', 'Example chicken stew', 'r1'], ['cook', 'Example grain salad', 'r2', true], ['reheat', 'Example pasta'],
    ['catered', 'Sandwiches'], ['cook', 'Example chicken stew', 'r1'], ['reheat', 'Example rice bowl'], ['cook', 'Example salad with kebab', 'r2', true],
    ['cook', 'Wraps', 'r2'], ['out', 'Restaurant'], ['cook', 'Example green bowl', 'r2', true], ['catered', 'Example feast'],
    ['reheat', 'Example platter'], ['reheat', 'Leftovers']];
  const meals = [];
  for (const [w, state] of [[0, 'agreed'], [7, 'proposed']]) {
    plan.forEach(([how, title, recipe_id = null, salad_led = false], i) => meals.push({
      id: `m${w + i}${w ? 'n' : ''}`, plan_date: addDays(mon, w + Math.floor(i / 2)), meal: i % 2 ? 'dinner' : 'lunch', how, title, recipe_id, salad_led,
      state, agreed_by: state === 'agreed' ? 'zainab' : null, note: '' }));
  }
  const stock = [
    ['Spinach', 'fridge', 'Vegetables', '1 bag', 4, 1], ['Fresh yogurt', 'fridge', 'Dairy and eggs', '32 oz', 6, 2], ['Eggs', 'fridge', 'Dairy and eggs', '1 dozen', 3],
    ['Carrots', 'fridge', 'Vegetables', '2 lb', 5], ['Example roast', 'freezer one', 'Meat', '2 lb', 120], ['Example fish', 'freezer one', 'Fish', '3 pieces', 15],
    ['Bread', 'freezer two', 'Grains and bread', '2 loaves', 9, null, 'staple'], ['Brown rice', 'pantry', 'Grains and bread', '1 large bag', 40, null, 'bulk'],
    ['Lentils', 'pantry', 'Grains and bread', '2 bags', 30, null, 'staple'],
  ].map(([name, place, category, quantity, ago, left, kind], i) => ({
    id: `k${i + 1}`, name, place, category, quantity, added_on: addDays(today, -ago), use_by: left == null ? null : addDays(today, left),
    is_staple: kind === 'staple', is_bulk: kind === 'bulk', need_more: false, last_seen_on: today, state: 'here', used_up_on: null }));
  stock.push({ ...stock[0], id: 'k90', name: 'Tomatoes', state: 'used up', used_up_on: addDays(today, -1) }, { ...stock[0], id: 'k91', name: 'Milk', state: 'used up', used_up_on: addDays(today, -2) });
  const line = (id, name, size, price, qty = 1, more = {}) => ({ id, name, size, price, qty, why: '', label_check: 'checked', line_kind: 'no', held_reason: null, swap: null,
    use_swap: false, swapped_from: null, allowed: false, allowed_by: null, state: 'in', ...more });
  return {
    today, meals, stock, recipes: [RECIPE, SALAD, BARK], inUse: ['r1', 'r2', 'r3'], lists: sampleLists(mon), pasted: [{ id: 'p1', title: 'Example pasted soup', state: 'waiting', claude_note: null }],
    caterers: [{ id: 'ca1', name: 'Sample Kitchen', how_to_order: 'Call the day before', label_check: 'checked', label_note: 'Sample check', note: '', state: 'in use' },
      { id: 'ca2', name: 'Sample Grill', how_to_order: '', label_check: 'not checked', label_note: null, note: 'Trays for a crowd.', state: 'in use' }],
    dishes: [{ id: 'cd1', caterer_id: 'ca1', name: 'Rice tray', price: 50, per: 'tray' }, { id: 'cd2', caterer_id: 'ca1', name: 'Grilled chicken', price: 40, per: 'tray' }],
    desserts: [{ id: 'de1', batch_on: today, title: BARK.title, recipe_id: 'r3', keeps: 'freezer', state: 'agreed' }, { id: 'de2', batch_on: addDays(mon, 7), title: BARK.title, recipe_id: 'r3', keeps: 'freezer', state: 'proposed' }],
    weeks: [{ week_start: mon, kids_next_step: 'An example next step for this week.', list_done: true }, { week_start: addDays(mon, 7), kids_next_step: '', list_done: false }],
    kids: [-1, -3, -4, -6].map((n, i) => ({ dinner_date: addDays(today, n), what: ['one', 'other', 'one', 'two'][i] })),
    guides: [{ id: 'g1', part: 'salad', title: 'Salads', sections: [
      { heading: 'Example steps', body: 'Wash and dry the leaves completely.\nCut everything to bite size.\nDress at the last moment.' },
      { heading: 'Example vegetables', body: 'Leaves: wash in cold water and spin dry.\nCucumber: slice, salt and drain.\nRaw onion: soak in ice water.' },
      { heading: 'Example dressings', body: 'Start with three parts oil to one part lemon, then taste it on a leaf.' }] }],
    settings: { screen_words: { kids: { ask: 'A tap is enough.', choices: [['one', 'Choice one'], ['two', 'Choice two'], ['other', 'Other']], counted: 'one', count: 'Choice one: {n}.' }, days: { title: 'Example days', field: 'example_days' },
        hold: { title: 'Example question', kept: 'It stays in the cart.', swapped: 'Swapped' }, share: { title: 'Example rule', choices: [['one', 'Choice one'], ['two', 'Choice two']], note: 'An example note.' } },
      foods_to_avoid: null, example_days: null, held_line: null, auto_buy_limit_usd: null, freezer_old_days: 90, cook_reminder: false,
      cook_from: '11:00:00', cook_until: '12:00:00', ready_at: '17:00:00' },
    targets: [], answers: [], questions: { recipes: {}, lines: {} },
    sharers: [],
    carts: [{ id: 'c1', store: 'Sample Market', delivery_window: 'Wednesday, 2 to 4 PM', delivery_fee: 5, tax: 1, card_ending: '0000', compared: 'Sample Market and Sample Wholesale',
      status: 'ready', approved_by: null, approved_total: null, ordered_total: null, lines: [
        line('l1', 'Chicken thighs', '2 lb', 12), line('l2', 'Salad leaves', '8 oz', 3, 2), line('l3', 'Fresh herbs', '1 bunch', 2),
        line('l4', 'Example fruit bar', '5 oz', 4, 1, { line_kind: 'fine', swapped_from: 'Example gummies' }),
        line('l5', 'Example puffs', '7 oz', 4, 1, { line_kind: 'held', held_reason: 'An example of why a snack is held.',
          swap: { name: 'Example popcorn', size: '5 oz', price: 3, label_note: 'Sample label', nuts: 'none' } })] }],
  };
}

// The same rules the tables enforce, so a tap in the sample behaves like the real one.
export function sampleStore(getMe) {
  let d;
  const wait = () => new Promise((r) => setTimeout(r, 250));
  const patch = (list, id, p) => { const i = list.findIndex((x) => x.id === id); list[i] = { ...list[i], ...p }; return list[i]; };
  const decorate = (c) => {
    const inCart = c.lines.filter((l) => l.state === 'in');
    const total = inCart.filter((l) => l.line_kind !== 'held' || l.allowed).reduce((s, l) => s + l.price * l.qty, 0) + c.delivery_fee + c.tax;
    const problems = inCart.filter((l) => l.line_kind === 'held' && !l.allowed).map((l) => `"${l.name}" is held: take the swap, take it out, or let it through.`);
    for (const l of inCart) for (const q of d.questions.lines[l.id] || []) problems.push(`"${l.name}" may have a food you avoid: ${q.food} (it says "${q.word}"). A parent looks at the label and answers.`);
    if (!inCart.length) problems.unshift('Nothing is in the cart.');
    return { ...c, total: Math.round(total * 100) / 100, problems };
  };
  return {
    reset(today, state = '') {
      d = sampleFood(today);
      if (state === 'ask') {
        d.questions = { recipes: { r1: [{ what: 'Chicken broth', food: 'Sample food', word: 'broth' }] }, lines: { l3: [{ what: 'Fresh herbs', food: 'Sample food', word: 'herbs' }] } };
        return;
      }
      if (!state) return;
      const c = d.carts[0];
      c.lines = c.lines.filter((l) => l.line_kind !== 'held');
      Object.assign(c, { status: state, approved_by: 'zainab', approved_total: decorate(c).total });
    },
    async load() { return { ...structuredClone(d), carts: d.carts.map(decorate) }; },
    async setMeal(id, p) { await wait(); patch(d.meals, id, { ...p, agreed_by: p.state === 'agreed' ? getMe().space : null }); },
    async addFeedback() { await wait(); },
    // A staple that is used up goes on the list to buy by itself, as food_staple_proposal.sql does.
    async setStock(id, p) { await wait(); patch(d.stock, id, p.state ? { ...p, used_up_on: p.state === 'used up' ? d.today : null, ...(d.stock.find((x) => x.id === id).is_staple ? { need_more: p.state === 'used up' } : {}) } : p); },
    async addStock(row) { await wait(); d.stock.push({ id: `new-${d.stock.length}`, added_on: d.today, use_by: null, is_staple: false, is_bulk: false, need_more: false, state: 'here', used_up_on: null, ...row }); },
    async setRecipe(id, p) { await wait(); patch(d.recipes, id, p); },
    async setKids(date, what) { await wait(); d.kids = [...d.kids.filter((k) => k.dinner_date !== date), { dinner_date: date, what }]; },
    async setSettings(p) { await wait(); Object.assign(d.settings, p); },
    async answerFood(place, what, food, answer) {
      await wait();
      const all = d.questions[place === 'cart' ? 'lines' : 'recipes'];
      for (const k of Object.keys(all)) { all[k] = all[k].filter((q) => !(q.what === what && q.food === food)); if (!all[k].length) delete all[k]; }
      d.answers = [...d.answers.filter((a) => !(a.place === place && a.what === what && a.food === food)), { id: `an${d.answers.length + 1}`, place, what, food, answer }];
    },
    async setAvoid(list) { await wait(); d.settings.foods_to_avoid = list; },
    async addCaterer(row) { await wait(); d.caterers.push({ id: `ca${d.caterers.length + 1}`, label_check: 'not checked', label_note: null, state: 'in use', ...row }); },
    async setCaterer(id, p) { await wait(); patch(d.caterers, id, p); },
    async setDessert(id, p) { await wait(); patch(d.desserts, id, p); },
    async addSharer(child) { await wait(); d.sharers.push({ id: `s${d.sharers.length + 1}`, child, share_rule: null }); },
    async setSharer(id, p) { await wait(); if (p.in_use === false) d.sharers = d.sharers.filter((k) => k.id !== id); else patch(d.sharers, id, p); },
    async addTarget(t) { await wait(); d.targets.unshift({ ...t, person_id: getMe().id }); },
    async confirmList(week, answers) {
      await wait(); const l = d.lists[week]; for (const a of answers) l.items.find((i) => i.list_key === a.list_key).answer = a.answer;
      l.confirmed = true; const w = d.weeks.find((x) => x.week_start === week); if (w) w.list_done = true; else d.weeks.push({ week_start: week, list_done: true });
    },
    async addToList(week, name) { await wait(); const l = d.lists[week]; if (!l.items.some((i) => i.list_key === name.toLowerCase())) l.items.push(item(name, null, [], { added: true, answer: 'buy' })); },
    async addPasted(row) { await wait(); d.pasted.push({ id: `p${d.pasted.length + 2}`, state: 'waiting', claude_note: null, ...row }); },
    async dropPasted(id) { await wait(); d.pasted = d.pasted.filter((p) => p.id !== id); },
    async setCart(id, p) {
      await wait();
      const c = decorate(d.carts.find((x) => x.id === id));
      if (p.status === 'approved') {
        if (c.problems.length) throw new Error(`Not yet: ${c.problems.join(' ')}`);
        if (p.approved_total !== c.total) throw new Error(`The cart changed while you were looking. Its total is now ${c.total}. Look again.`);
      }
      patch(d.carts, id, { ...p, approved_by: p.status === 'approved' ? getMe().space : p.status === 'ordered' ? c.approved_by : null });
    },
    async setLine(id, p) {
      await wait();
      const c = d.carts.find((x) => x.lines.some((l) => l.id === id));
      const l = c.lines.find((x) => x.id === id);
      patch(c.lines, id, p.use_swap ? { ...l.swap, id, use_swap: true, swapped_from: l.name, line_kind: 'fine' } : { ...p, ...(p.allowed ? { allowed_by: getMe().space } : {}) });
      if (c.status === 'approved') patch(d.carts, c.id, { status: 'ready', approved_by: null, approved_total: null });
    },
  };
}
