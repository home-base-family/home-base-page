// The food tables, read and changed under the access rules of docs/drafts/food/*.sql.
// Used only once those are live (see FOOD_LIVE in index.js). The page can never place an order.
import { addDays } from '../ui.js';
import { mondayOf } from './sample.js';

const low = (x) => x.toLowerCase();
export function mergeAvoid(saved, list, shown) {
  const gone = shown.filter((x) => !list.some((y) => low(y) === low(x)));
  const kept = (saved || []).filter((x) => !gone.some((y) => low(y) === low(x)));
  return [...kept, ...list.filter((x) => !kept.some((y) => low(y) === low(x)) && !(shown.some((y) => low(y) === low(x))))];
}

export function liveStore(db, getMe) {
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // A change that matched no row was refused by the access rules.
  const one = (data) => { if (!data || !data.length) throw new Error('row-level: nothing changed'); return data[0]; };
  const change = async (table, id, patch) => one(ok(await db.from(table).update(patch).eq('id', id).select('id')));
  // A yes covers what was on the screen: if a run or the other parent changed it since, nothing is saved and the page says so.
  const changeShown = async (table, id, patch, shown) => {
    const rows = ok(await db.from(table).update(patch).eq('id', id).eq('updated_at', shown.updated_at).select('id'));
    if (!rows.length) throw new Error('The plan changed while you were looking. Look again.');
  };
  return {
    async load(today) {
      const mon = mondayOf(today);
      const [settings, sharers, targets, stock, recipes, guides, weeks, meals, kids, open, caterers, dishes, desserts, answers, questions, dropped, pasted, inUse, thisList, nextList] = (await Promise.all([
        db.from('food_settings').select('*').single(),
        db.from('food_share_rules').select('*').eq('in_use', true).order('child'),
        db.from('food_targets').select('*').order('set_on', { ascending: false }).order('created_at', { ascending: false }),
        db.from('stock').select('*').or(`state.eq.here,used_up_on.gt.${addDays(today, -7)},is_staple.eq.true,need_more.eq.true`).order('name'),
        db.from('recipes').select('*').order('title'),
        db.from('guides').select('*').order('title'),
        db.from('food_weeks').select('*').gte('week_start', mon).lte('week_start', addDays(mon, 7)),
        db.from('meal_plan').select('*').gte('plan_date', mon).lte('plan_date', addDays(mon, 13)),
        db.from('kids_dinners').select('*').gte('dinner_date', addDays(today, -6)),
        db.from('carts').select('id').neq('status', 'dropped').order('created_at', { ascending: false }).limit(5),
        db.from('caterers').select('*').order('name'),
        db.from('caterer_dishes').select('*').eq('state', 'offered').order('name'),
        db.from('dessert_batches').select('*').gte('batch_on', mon).lte('batch_on', addDays(mon, 13)).order('batch_on'),
        db.from('food_answers').select('*').order('what'),
        db.rpc('food_questions'),
        db.from('carts').select('result_note, updated_at').eq('status', 'dropped').ilike('result_note', 'Dropped by %').gte('updated_at', new Date(Date.now() - 7 * 864e5).toISOString()).order('updated_at', { ascending: false }).limit(1),
        db.from('recipe_notes').select('id, title, state, claude_note').in('state', ['waiting', 'not saved']).order('created_at'),
        db.rpc('recipes_in_use'),
        db.rpc('shopping_list', { p_week: mon }), db.rpc('shopping_list', { p_week: addDays(mon, 7) }),
      ])).map(ok);
      const lists = { [thisList.week_start]: thisList, [nextList.week_start]: nextList };
      for (const w of weeks) w.list_done = !!w.list_done && !!lists[w.week_start]?.confirmed;      // something new on it: not done any more
      const carts = (await Promise.all(open.map((c) => db.rpc('cart_for_page', { p_cart: c.id })))).map(ok).filter(Boolean);
      return { settings, sharers, targets, stock, recipes, guides, inUse, weeks, meals, kids, carts, caterers, dishes, desserts, answers, questions, dropped: dropped[0], pasted, lists };
    },
    // A parent's answer when the check for foods to avoid could not tell.
    answerFood: async (place, what, food, answer) => ok(await db.rpc('answer_food', { p_place: place, p_what: what, p_food: food, p_answer: answer })),
    setMeal: (id, p, shown) => changeShown('meal_plan', id, p, shown),
    addFeedback: async (meal_id, verdict) => ok(await db.from('meal_feedback').insert({ meal_id, verdict, person_id: getMe().id })),
    setStock: (id, p) => change('stock', id, p),
    addStock: async (row) => ok(await db.from('stock').insert(row)),
    setRecipe: (id, p) => change('recipes', id, p),
    async setKids(dinner_date, what) {
      const done = ok(await db.from('kids_dinners').update({ what }).eq('dinner_date', dinner_date).select('dinner_date'));
      if (!done.length) ok(await db.from('kids_dinners').insert({ dinner_date, what }));
    },
    setSettings: async (p) => one(ok(await db.from('food_settings').update(p).eq('id', true).select('id'))),
    // The list may have grown on the other parent's phone since this one was drawn: only what was added or taken away here changes.
    async setAvoid(list, shown) {
      const now = ok(await db.from('food_settings').select('foods_to_avoid, updated_at').single());
      const next = mergeAvoid(now.foods_to_avoid, list, shown);
      if (!list.length && next.length) throw new Error('The list changed while you were looking. Look again.');
      const rows = ok(await db.from('food_settings').update({ foods_to_avoid: next }).eq('id', true).eq('updated_at', now.updated_at).select('id'));
      if (!rows.length) throw new Error('The list changed while you were looking. Look again.');
    },
    // A child taken off before comes back with the rule they had: the same name is never added twice.
    async addSharer(child) {
      const back = ok(await db.from('food_share_rules').update({ in_use: true }).ilike('child', child.replace(/[\\%_]/g, '\\$&')).select('id'));
      if (!back.length) ok(await db.from('food_share_rules').insert({ child }));
    },
    addCaterer: async (row) => ok(await db.from('caterers').insert(row)),
    setCaterer: (id, p) => change('caterers', id, p),
    setDessert: (id, p, shown) => changeShown('dessert_batches', id, p, shown),
    setSharer: (id, p) => change('food_share_rules', id, p),
    addTarget: async (t) => ok(await db.from('food_targets').insert({ ...t, person_id: getMe().id })),
    // Exactly the list that was on the screen: if anything on it changed since, the database says so and saves nothing.
    confirmList: async (week, answers) => ok(await db.rpc('confirm_shopping_list', { p_week: week, p_answers: answers })),
    addToList: async (week, item) => ok(await db.rpc('add_to_shopping_list', { p_week: week, p_item: item })),
    addPasted: async (row) => ok(await db.from('recipe_notes').insert(row)),
    dropPasted: async (id) => ok(await db.rpc('take_off_recipe_note', { p_id: id })),
    // Only from the state that was on the screen: Claude may have begun at the store, or the other parent answered.
    async setCart(id, p, shown) {
      const rows = ok(await db.from('carts').update(p).eq('id', id).eq('status', shown.status).select('id'));
      if (!rows.length) throw new Error('The cart changed while you were looking. Look again.');
    },
    setLine: (id, p) => change('cart_lines', id, p),
  };
}
