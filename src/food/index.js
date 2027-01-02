// Food: state and taps for the food screens. The shell (app.js) hands over any route that starts with "food"
// and any tap it does not know. Food appears only in ?sample until its tables are live and FOOD_LIVE is true.
import * as S from './screens.js';
import * as S2 from './screens2.js';
import * as R from './rotation.js';
import { sampleStore, mondayOf } from './sample.js';
import { liveStore } from './data.js';
import { addDays, header } from '../ui.js';

export const FOOD_LIVE = false;

export const FOOD_LOOKS = [
  ['food', 'Food week'], ['food-next', 'Next week’s meals'], ['food-meal', 'A meal'], ['food-recipe', 'Recipe'], ['food-cook', 'Cooking'], ['food-stock', 'Kitchen stock'],
  ['food-stock-add', 'Adding stock'], ['food-list', 'Before the cart'], ['food-cart', 'Cart'], ['food-cart-ok', 'Cart, approved'], ['food-cart-out', 'Cart, check out'], ['food-kids', 'Kids’ dinners'],
  ['food-guides', 'Guides'], ['food-guide', 'A guide'], ['food-settings', 'Food settings'],
  ['food-recipes', 'Our rotation'], ['food-recipes-try', 'Recipes to try'], ['food-recipe-add', 'Adding a recipe'], ['food-ask', 'A question about a dish'], ['food-caterers', 'Caterers'], ['food-caterer-add', 'Adding a caterer'], ['food-desserts', 'Desserts'],
].map(([id, label]) => ({ id, label }));

const newUi = () => ({ week: 0, monday: '', place: 'fridge', adding: '', newName: '', newQty: '', newCat: 'Other', newNote: '', number: '', amount: null, lastUsed: '', error: '', sure: '', section: 1, step: 0, serves: 0, ticked: [], out: [], marks: null, avoid: null, held: null, protein: null, buy: null, child: null, charged: null, chargedCart: '', missing: [], given: {}, shelf: '', find: '', filters: {}, picks: {}, picksFor: '', shopText: '' });

export function createFood({ sample, render, toast, go, back, me, today, api }) {
  let store = null; let d = null; let ui = newUi(); let working = ''; let failed = ''; let loading = false;
  let timers = []; let ticker = null; let lock = null; let look = 'food';

  function getStore() {
    if (!store) store = sample ? sampleStore(me) : liveStore(api().db, me);
    return store;
  }
  const plain = (err) => {
    const m = String(err?.message || '');
    return /^(Refused|Not yet|The (cart|plan|list) changed|That dinner|This cart|There is no swap|A swap stays|Only a parent)/.test(m) ? m : api() ? api().plainError(err, 'change') : 'That change was not saved. Try again.';
  };
  // Two reads can overlap (coming back to the app, then a tap). Only the one that started last is kept.
  let reads = 0; let visit = 0;       // visit: one sign-in. What comes back after a sign-out belongs to nobody.
  async function read() {
    const n = reads += 1;
    const got = await getStore().load(today());
    if (n === reads) d = got;
  }
  async function load() {
    if (loading) return;
    loading = true;
    const mine = visit;
    try { await read(); if (mine === visit) failed = ''; } catch (err) { if (mine === visit) failed = api() ? api().plainError(err) : 'Food could not be read.'; }
    if (mine !== visit) return;
    loading = false;
    render();
  }
  // One change at a time: show it is saving, save, read again, say so.
  async function act(key, change, saved) {
    if (working) return false;
    working = key; ui.error = '';
    render();
    let fine = true; const mine = visit;
    try {
      await change(getStore());
      if (mine !== visit) return false;
      if (typeof saved === 'string') toast(saved);
    } catch (err) {
      if (mine !== visit) return false;
      fine = false;
      toast(plain(err), 'error');
    }
    try { await read(); } catch { /* keep the last good read */ }
    if (mine !== visit) return false;
    if (fine && typeof saved === 'function') toast(saved());       // the words depend on what the change did
    working = '';
    render();
    return fine;
  }

  // ---------- Timer and screen ----------
  // Three soft beeps. The sound is opened by the Start tap, as phones require.
  let sound = null;
  function openSound() { try { sound = sound || new AudioContext(); sound.resume(); } catch { sound = null; } }
  function ring3() {
    if (!sound) return;
    for (let i = 0; i < 3; i += 1) {
      const o = sound.createOscillator(); const g = sound.createGain(); const t = sound.currentTime + i * 0.6;
      o.frequency.value = 740; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(g).connect(sound.destination); o.start(t); o.stop(t + 0.5);
    }
  }
  function tick() {
    const now = Date.now(); const running = timers.filter((t) => !t.done);
    if (!running.length) { clearInterval(ticker); ticker = null; return; }
    const others = timers.filter((t) => t.key !== cooking);
    for (const t of running) {
      const el = document.getElementById(t.key === cooking ? 'cook-time' : `cook-other${others.indexOf(t) ? `-${others.indexOf(t)}` : ''}`);
      if (el) el.textContent = S.clock(t.endsAt - now);
      const ring = t.key === cooking && document.getElementById('cook-ring');
      if (ring) ring.style.setProperty('--done', Math.min(1, 1 - (t.endsAt - now) / t.total));
    }
    const up = running.filter((t) => t.endsAt <= now);
    if (up.length) {
      // One dish on the go: its step is enough. More than one: say which.
      const many = new Set(timers.map((t) => t.recipe)).size > 1;
      toast(`Time is up for ${up.map((t) => `${many ? `${titleOf(t.recipe)}, ` : ''}step ${t.step + 1}`).join(' and ')}.`);
      navigator.vibrate?.([300, 150, 300]);
      ring3();
      for (const t of up) t.done = true;      // stays on the cooking screen until it is cleared
      if (up.length === running.length) { clearInterval(ticker); ticker = null; }
      render();
    }
  }
  async function awake(on) {
    try {
      if (on && !lock && navigator.wakeLock) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      } else if (!on && lock) { await lock.release(); lock = null; }
    } catch { lock = null; /* the phone refused; cooking still works */ }
  }

  let cooking = '';       // the step on the cooking screen, as a timer's key
  const titleOf = (id) => d?.recipes.find((x) => x.id === id)?.title || 'Another dish';
  const recipeOf = (r) => d.recipes.find((x) => x.id === r.id);
  const mealOf = (r) => d.meals.find((x) => x.id === r.id);

  // An app left open since last week: "Next week" then is this week now. Back to this week, and read again.
  function newWeek() {
    const mon = mondayOf(today()); const over = !!ui.monday && ui.monday !== mon;
    ui.monday = mon;
    if (over) { ui.week = 0; if (!sample && d && !working) load(); }
    return over;
  }

  function draw(route, backTo) {
    newWeek();
    if (route.name !== 'food-cook') { awake(false); cooking = ''; }
    if (!d) {
      if (!loading && !failed) load();
      return `${header({ id: 'food', title: 'Food', back: backTo })}${failed ? `<p class="quiet-line">${failed}</p><button class="btn-secondary btn-wide" id="food-again" type="button">Try again</button>` : '<div class="skeleton"><span></span><span></span><span></span></div>'}`;
    }
    const v = { d, today: today(), ui, working, back: backTo, me: me() };
    switch (route.name) {
      case 'food-meal': return S.meal({ ...v, m: mealOf(route), given: ui.given[route.id] });
      case 'food-recipe': return S.recipe({ ...v, r: recipeOf(route) });
      case 'food-cook': awake(true); cooking = `${route.id}:${Math.min(ui.step, recipeOf(route).steps.length - 1)}`; return S.cook({ ...v, r: recipeOf(route), timers, now: Date.now(), titleOf });
      case 'food-stock': return S.stock(v);
      case 'food-list': {      // Taps not saved yet belong to one week's list.
        const w = S.listWeek(d, today(), ui); if (ui.picksFor !== w) Object.assign(ui, { picksFor: w, picks: {} });
        return R.list(v);
      }
      case 'food-cart': {      // What was typed or marked for one cart is not carried to the next.
        const c = S.cartShown(d);
        if (c && c.id !== ui.chargedCart) Object.assign(ui, { chargedCart: c.id, charged: null, missing: [], sure: '' });
        return S.cart(v);
      }
      case 'food-kids': return S.kids(v);
      case 'food-guides': return S.guides(v);
      case 'food-guide': return S.guide({ ...v, g: d.guides.find((x) => x.id === route.id) });
      case 'food-settings': return S.settings(v);
      case 'food-recipes': return R.recipes(v);
      case 'food-caterers': return S2.caterers(v);
      case 'food-desserts': return S2.desserts(v);
      default: return S.week(v);
    }
  }

  // Keep what is being typed when the screen is drawn again.
  function keep() {
    for (const [id, k] of [['stock-name', 'newName'], ['stock-qty', 'newQty'], ['avoid-text', 'avoid'], ['held-text', 'held'], ['protein-g', 'protein'], ['buy-usd', 'buy'], ['child-name', 'child'], ['charged-usd', 'charged'],
      ['caterer-name', 'newName'], ['caterer-how', 'newQty'], ['caterer-note', 'newNote'], ['recipe-name', 'newName'], ['recipe-text', 'newNote'], ['find-text', 'find'], ['shop-text', 'shopText'], ['number-amount', 'amount']]) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (k.startsWith('new') || k === 'find' || k === 'shopText') ui[k] = el.value;
      else if (ui[k] != null || el.value !== el.defaultValue) {      // untouched: show what is saved. Once typed in, it stays until it is saved
        if (k === 'avoid' && ui.avoid == null) ui.avoidWas = el.defaultValue;
        ui[k] = el.value;
      }
    }
  }

  const foods = (text) => [...new Set(String(text || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean))];
  // Saved: the box shows what is kept again.
  const settle = (...keys) => (ok) => { if (ok) { for (const k of keys) ui[k] = null; render(); } };
  function saveSetting(id) {
    const fail = (m) => { ui.error = m; toast(m, 'error'); render(); };
    for (const [k, el] of [['avoid', 'avoid-text'], ['held', 'held-text'], ['protein', 'protein-g'], ['buy', 'buy-usd']]) if (id === k) ui[k] = document.getElementById(el).value;
    if (id === 'avoid') {
      const list = foods(ui.avoid); const shown = foods(ui.avoidWas ?? ui.avoid);
      if (!list.length) return fail('Name a food, or tap There are none.');
      return act('save-avoid', (s) => s.setAvoid(list, shown), 'Saved. Dishes with these are refused.').then(settle('avoid', 'avoidWas'));
    }
    if (id === 'avoid-none') return act('save-avoid', (s) => s.setAvoid([], d.settings.foods_to_avoid || []), 'Saved: none.').then((ok) => { if (ok) { const el = document.getElementById('avoid-text'); if (el) el.value = el.defaultValue = ''; ui.avoid = null; ui.avoidWas = null; render(); } });
    if (id === 'marks') { const f = d.settings.screen_words.days.field; return act('save-marks', (s) => s.setSettings({ [f]: ui.marks ?? d.settings[f] ?? [] }), 'Saved.'); }
    if (id === 'number') {
      const n = String(ui.amount ?? '').trim();
      if (!/^\d{1,5}(\.\d)?$/.test(n) || Number(n) <= 0) return fail('Type a number.');
      return act('save-number', (s) => s.addTarget({ measure: ui.number, day_type: 'any', amount: Number(n), set_on: today() }), 'Saved, with today’s date.').then((ok) => { if (ok) { Object.assign(ui, { number: '', amount: null }); render(); } });
    }
    if (id === 'child') {
      const name = String(ui.child || '').trim();
      if (!name) return fail('Type the child’s name.');
      if (d.sharers.some((k) => k.child.toLowerCase() === name.toLowerCase())) return fail('That child is already here.');
      return act('save-child', (s) => s.addSharer(name), 'Added. Now tap an answer.').then((ok) => { if (ok) { const el = document.getElementById('child-name'); if (el) el.value = ''; ui.child = null; render(); } });
    }
    if (id === 'held') {
      if (!String(ui.held || '').trim()) return fail('Write your answer first.');
      return act('save-held', (s) => s.setSettings({ held_line: ui.held.trim() }), 'Saved.').then(settle('held'));
    }
    if (id === 'protein') {
      const n = Number(ui.protein);
      if (!/^\d{1,3}$/.test(String(ui.protein).trim()) || n < 1) return fail('Type the grams as a whole number.');
      return act('save-protein', (s) => s.addTarget({ measure: 'protein g a day', day_type: 'any', amount: n, set_on: today() }), 'Saved, with today’s date.').then(settle('protein'));
    }
    const n = Number(ui.buy);
    if (!/^\d+(\.\d{1,2})?$/.test(String(ui.buy).trim())) return fail('Type an amount in dollars, or 0.');
    return act('save-buy', (s) => s.setSettings({ auto_buy_limit_usd: n }), 'Saved. Every cart still needs a yes.').then(settle('buy'));
  }

  // Returns true when the tap was food's.
  function click(b, route) {
    if (!route.name.startsWith('food')) return false;
    keep();
    // The yes to many meals, and "That's everything", are for the week that was on the screen, never for one that has just come up.
    if (newWeek() && ['food-agree-all', 'list-done'].includes(b.id)) { toast('A new week has started. Look again.'); render(); return true; }
    const x = b.dataset;
    const set = (p) => { Object.assign(ui, p); render(); return true; };
    if (b.id === 'food-again') { failed = ''; load(); render(); return true; }
    if (!d) return false;
    if (x.back && route.name === 'food-cook') { back(); return true; }
    if (x.foodWeek !== undefined) return set({ week: Number(x.foodWeek) });
    if (x.foodMeal) { go({ name: 'food-meal', id: x.foodMeal }); return true; }
    if (x.foodRecipe) { Object.assign(ui, { serves: 0, ticked: [], step: 0 }); go({ name: 'food-recipe', id: x.foodRecipe }); return true; }
    if (x.foodGuide) { ui.section = -1; go({ name: 'food-guide', id: x.foodGuide }); return true; }
    if (x.foodSection !== undefined) return set({ section: ui.section === Number(x.foodSection) ? -1 : Number(x.foodSection) });
    if (x.foodServes) return set({ serves: Math.max(1, Math.min(40, (ui.serves || recipeOf(route).serves) + Number(x.foodServes))) });
    if (x.foodIng !== undefined) { const n = Number(x.foodIng); return set({ ticked: ui.ticked.includes(n) ? ui.ticked.filter((i) => i !== n) : [...ui.ticked, n] }); }
    if (x.foodShelf) return set({ shelf: x.foodShelf });
    if (x.foodFilter) return set({ filters: { ...ui.filters, [x.foodFilter]: ui.filters[x.foodFilter] === x.value ? '' : x.value } });
    if (x.foodPick) return set({ picks: { ...ui.picks, [x.foodPick]: x.what } });
    if (x.foodKeep) { act('repeat', (s) => s.setRecipe(x.foodKeep, { worth_repeating: true }), 'It is in our rotation.'); return true; }
    if (x.foodPasted) { act('pasted', (s) => s.dropPasted(x.foodPasted), 'Taken off.'); return true; }
    if (x.foodPlace) return set({ place: x.foodPlace, lastUsed: '' });
    if (x.foodCat) return set({ newCat: x.foodCat });
    if (x.foodSure !== undefined) return set({ sure: x.foodSure });
    if (x.foodMark) { const n = Number(x.foodMark); const now = ui.marks ?? d.settings[d.settings.screen_words.days.field] ?? []; return set({ marks: now.includes(n) ? now.filter((i) => i !== n) : [...now, n].sort() }); }
    if (x.foodHere) { act(`here-${x.foodHere}`, (s) => s.setStock(x.foodHere, { last_seen_on: today() }), 'Still here, noted.'); return true; }
    if (x.foodUsed) { ui.lastUsed = x.foodUsed; act(`used-${x.foodUsed}`, (s) => s.setStock(x.foodUsed, { state: 'used up' }), () => (S.cartAsks(d, x.foodUsed) ? 'Used up. The cart needs a new yes.' : 'Used up. Nice.')); return true; }
    if (x.foodNeed) { act(`need-${x.foodNeed}`, (s) => s.setStock(x.foodNeed, { need_more: x.more === 'true' }), () => (x.more !== 'true' ? 'Enough at home.' : S.cartAsks(d, x.foodNeed) ? 'On the list. The cart needs a new yes.' : S.nextCart(d) ? 'Goes in the next cart.' : 'Goes on the list.')); return true; }
    if (x.foodKids) { act('kids', (s) => s.setKids(x.foodKids, x.what), 'Noted.'); return true; }
    if (x.foodVerdict) { act('verdict', (s) => s.addFeedback(route.id, x.foodVerdict), 'Thank you, noted.').then((ok) => { if (ok) set({ given: { ...ui.given, [route.id]: x.foodVerdict } }); }); return true; }
    if (x.foodQty) { act('line', (s) => s.setLine(x.foodQty, { qty: Number(x.n) }), 'Changed.'); return true; }
    if (x.foodMissing) return set({ missing: ui.missing.includes(x.foodMissing) ? ui.missing.filter((i) => i !== x.foodMissing) : [...ui.missing, x.foodMissing] });
    if (x.foodOut) { ui.sure = ''; ui.out = [...ui.out, x.foodOut]; act('line', (s) => s.setLine(x.foodOut, { state: 'taken out' }), 'Taken out.'); return true; }
    if (x.foodBack) { act('line', (s) => s.setLine(x.foodBack, { state: 'in' }), 'Back in the cart.'); return true; }
    if (x.foodSwap) { act('line', (s) => s.setLine(x.foodSwap, { use_swap: true }), 'Swapped.'); return true; }
    if (x.foodAllow) { ui.sure = ''; act('line', (s) => s.setLine(x.foodAllow, { allowed: true }), 'Kept in the cart.'); return true; }
    if (x.foodShare) { act('share', (s) => s.setSharer(x.child, { share_rule: x.foodShare }), 'Saved.'); return true; }
    if (x.foodChildOff) { act('share', (s) => s.setSharer(x.foodChildOff, { in_use: false }), 'Taken off.'); return true; }
    if (x.foodNumber) return set({ number: x.foodNumber, amount: null });
    if (x.foodReminder) { act('reminder', (s) => s.setSettings({ cook_reminder: x.foodReminder === 'true' }), x.foodReminder === 'true' ? 'On.' : 'Off.'); return true; }
    if (x.foodDessert) { act('dessert', (s) => s.setDessert(x.foodDessert, { state: x.what }, d.desserts.find((b) => b.id === x.foodDessert)), { agreed: 'Agreed.', made: 'Enjoy it.' }[x.what] || 'Noted. Ask Claude if you want another.'); return true; }
    if (x.foodCaterer) {
      const by = me().space === 'zainab' ? 'Zainab' : 'Hussain';
      act('caterer', (s) => s.setCaterer(x.foodCaterer, { checked: { label_check: 'checked', label_note: `Checked by ${by}` }, off: { state: 'not again' }, back: { state: 'in use' } }[x.what]), 'Saved.'); return true;
    }
    if (x.foodAnswer) { act('answer', (s) => s.answerFood(x.place, x.what, x.for, x.foodAnswer), { fine: 'Thank you. Noted.', 'not fine': 'Noted. Ask Claude for something else.' }[x.foodAnswer] || 'Claude will ask you again.'); return true; }
    if (x.foodSave) { saveSetting(x.foodSave); return true; }
    const cart = S.cartShown(d);       // the one on the screen, never another
    switch (b.id) {
      case 'food-agree-all': {
        const from = addDays(mondayOf(today()), ui.week * 7);
        const list = d.meals.filter((m) => m.state === 'proposed' && !S.asksOf(d, m.recipe_id).length && m.plan_date >= today() && m.plan_date >= from && m.plan_date <= addDays(from, 6));
        act('agree-all', async (s) => { const mine = visit; for (const m of list) { if (mine !== visit) return; await s.setMeal(m.id, { state: 'agreed' }, m); } }, 'These meals are agreed.');
        return true;
      }
      case 'meal-yes': act('meal-yes', (s) => s.setMeal(route.id, { state: 'agreed' }, mealOf(route)), 'Agreed.'); return true;
      case 'meal-no': act('meal-no', (s) => s.setMeal(route.id, { state: 'not this one' }, mealOf(route)), 'Noted. Ask Claude if you want another.'); return true;
      case 'recipe-repeat': act('repeat', (s) => s.setRecipe(route.id, { worth_repeating: !recipeOf(route).worth_repeating }), recipeOf(route).worth_repeating ? 'It is under To try again.' : 'It is in our rotation.'); return true;
      case 'recipe-off': act('off', (s) => s.setRecipe(route.id, { state: 'retired', worth_repeating: false }), 'Put away. It is under Not for us.'); return true;
      case 'recipe-return': act('return', (s) => s.setRecipe(route.id, { state: 'in library' }), 'It is under To try.'); return true;
      case 'recipe-add': set({ adding: 'recipe', newName: '', newNote: '', error: '' }); document.getElementById('recipe-name')?.focus(); return true;
      case 'recipe-cancel': return set({ adding: '', newName: '', newNote: '', error: '' });
      case 'find-clear': { const el = document.getElementById('find-text'); if (el) el.value = ''; return set({ find: '', filters: {} }); }
      case 'recipe-cook': ui.step = timers.findLast((t) => t.recipe === route.id)?.step ?? 0; go({ name: 'food-cook', id: route.id }); return true;
      case 'cook-prev': return set({ step: Math.max(0, ui.step - 1) });
      case 'cook-next':
        if (ui.step + 1 < recipeOf(route).steps.length) return set({ step: ui.step + 1 });
        ui.step = 0; back(); toast('Well done. Enjoy it.'); return true;
      case 'cook-timer': {
        const n = Math.min(ui.step, recipeOf(route).steps.length - 1); const total = (recipeOf(route).steps[n].minutes || 0) * 60000; const key = `${route.id}:${n}`;
        // Each step keeps its own timer: the rice still rings when the sauce's is started.
        if (timers.some((t) => t.key === key)) timers = timers.filter((t) => t.key !== key);
        else if (total) { timers = [...timers, { key, recipe: route.id, step: n, total, endsAt: Date.now() + total }]; openSound(); }
        if (timers.some((t) => !t.done) && !ticker) ticker = setInterval(tick, 500);
        render();
        return true;
      }
      case 'stock-add': set({ adding: 'stock', newName: '', newQty: '', error: '' }); document.getElementById('stock-name')?.focus(); return true;
      case 'caterer-add': set({ adding: 'caterer', newName: '', newQty: '', newNote: '', error: '' }); document.getElementById('caterer-name')?.focus(); return true;
      case 'caterer-cancel': return set({ adding: '', newName: '', newQty: '', newNote: '', error: '' });
      case 'stock-cancel': return set({ adding: '', newName: '', newQty: '', newCat: 'Other', error: '' });
      case 'stock-undo': act('undo', (s) => s.setStock(ui.lastUsed, { state: 'here' }), 'Back on the shelf.'); return true;
      case 'list-done': {
        const w = S.listWeek(d, today(), ui); const l = d.lists?.[w]; if (!l || l.items.some((i) => !R.said(i, ui))) return true;
        act('list-done', (s) => s.confirmList(w, R.answersOf(l, ui)), 'Thank you. Claude buys only this.').then((ok) => { if (ok) set({ picks: {} }); });
        return true;
      }
      case 'cart-approve': if (cart) act('approve', (s) => s.setCart(cart.id, { status: 'approved', approved_total: cart.total, approved_mark: cart.mark }, cart), 'Approved. Nothing is bought yet.'); return true;
      case 'cart-unapprove': if (cart) act('unapprove', (s) => s.setCart(cart.id, { status: 'ready' }, cart), 'The yes is taken back.'); return true;
      case 'cart-drop': return set({ sure: 'drop' });
      case 'cart-drop-no': return set({ sure: '' });
      case 'cart-drop-yes': ui.sure = ''; if (cart) act('drop', (s) => s.setCart(cart.id, { status: 'dropped' }, cart), 'Dropped. Nothing is bought.'); return true;
      case 'cart-ordered': {
        const out = cart?.status === 'ordering' ? cart : null; const paid = String(ui.charged ?? '').trim();
        if (!out) return true;
        if (!/^\d+(\.\d{1,2})?$/.test(paid) || Number(paid) <= 0) { ui.error = 'Type what the store charged, like 34.93.'; toast(ui.error, 'error'); render(); return true; }
        act('ordered', (s) => s.setCart(out.id, { status: 'ordered', ordered_total: Number(paid), missing_lines: ui.missing.filter((i) => out.lines.some((l) => l.id === i)) }, out), 'Noted. Tell Claude what came, for the kitchen stock.').then((ok) => { if (ok) set({ charged: null, missing: [] }); });
        return true;
      }
      case 'cart-not-ordered': { const out = cart?.status === 'ordering' ? cart : null; if (out) act('not-ordered', (s) => s.setCart(out.id, { status: 'ready' }, out), 'Noted. It needs a new yes.').then((ok) => { if (ok) set({ charged: null, missing: [] }); }); return true; }
      default: return false;
    }
  }

  function submit(form) {
    if (form.id === 'caterer-form') {
      keep();
      const name = ui.newName.trim();
      if (!name) { ui.error = 'Type the name.'; render(); return true; }
      if (d.caterers.some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) { ui.error = 'That caterer is already here.'; render(); return true; }
      const more = Object.fromEntries([['how_to_order', ui.newQty.trim()], ['note', ui.newNote.trim()]].filter(([, v]) => v));
      act('add-caterer', (s) => s.addCaterer({ name, ...more }), `${name} added.`).then((ok) => { if (ok) { Object.assign(ui, { adding: '', newName: '', newQty: '', newNote: '', error: '' }); render(); } });
      return true;
    }
    if (form.id === 'find-form') { keep(); render(); return true; }
    if (form.id === 'shop-form') {
      keep(); const item = ui.shopText.trim();
      if (item) act('shop-add', (s) => s.addToList(S.listWeek(d, today(), ui), item), `${item} added.`).then((ok) => { if (ok) { const el = document.getElementById('shop-text'); if (el) el.value = ''; ui.shopText = ''; render(); } });
      return true;
    }
    if (form.id === 'recipe-form') {
      keep(); const title = ui.newName.trim(); const body = ui.newNote.trim();
      if (!title || !body) { ui.error = title ? 'Paste the recipe, or its link.' : 'Type its name.'; render(); return true; }
      act('add-recipe', (s) => s.addPasted({ title, body }), `${title} added. Ask Claude to check it.`).then((ok) => { if (ok) { Object.assign(ui, { adding: '', newName: '', newNote: '', error: '' }); render(); } });
      return true;
    }
    if (form.id !== 'stock-form') return false;
    keep();
    const name = ui.newName.trim();
    if (!name) { ui.error = 'Say what it is.'; render(); return true; }
    act('add-stock', (s) => s.addStock({ name, place: ui.place, category: ui.newCat, ...(ui.newQty.trim() ? { quantity: ui.newQty.trim() } : {}) }), `${name} added.`)
      .then((ok) => { if (ok) { Object.assign(ui, { adding: '', newName: '', newQty: '', newCat: 'Other' }); render(); } });
    return true;
  }

  // Signing out: nothing of this parent's stays for the next one on this phone, typed text and a running timer included.
  function reset() {
    visit += 1; reads += 1;
    store = null; d = null; ui = newUi(); working = ''; failed = ''; loading = false;
    timers = []; clearInterval(ticker); ticker = null; awake(false);
  }

  // Each sample look as [tab, stack, route] for the shell. Starts from fresh made-up data.
  async function sampleLook(id) {
    look = id; ui = newUi(); working = ''; timers = []; clearInterval(ticker); ticker = null;
    getStore().reset(today(), { 'food-cart-ok': 'approved', 'food-cart-out': 'ordering', 'food-ask': 'ask' }[id]);
    if (id === 'food-next') ui.week = 1;
    ui.adding = { 'food-stock-add': 'stock', 'food-caterer-add': 'caterer', 'food-recipe-add': 'recipe' }[id] || '';
    if (id === 'food-recipes-try') ui.shelf = 'try';
    d = await store.load();
    render();
  }
  function sampleRoute(id) {
    const home = { name: 'food' };
    const ids = { 'food-meal': 'm1', 'food-recipe': 'r1', 'food-cook': 'r1', 'food-guide': 'g1', 'food-ask': 'm8n' };
    const name = { 'food-next': 'food', 'food-stock-add': 'food-stock', 'food-cart-ok': 'food-cart', 'food-cart-out': 'food-cart', 'food-caterer-add': 'food-caterers', 'food-ask': 'food-meal', 'food-recipes-try': 'food-recipes', 'food-recipe-add': 'food-recipes' }[id] || id;
    if (name === 'food') return ['more', [{ name: 'more' }], home];
    const stack = [{ name: 'more' }, home];
    if (name === 'food-cook') stack.push({ name: 'food-recipe', id: 'r1' });
    if (name === 'food-guide') stack.push({ name: 'food-guides' });
    return ['more', stack, { name, ...(ids[id] || ids[name] ? { id: ids[id] || ids[name] } : {}) }];
  }

  return {
    shown: sample || FOOD_LIVE,
    has: (route) => route.name.startsWith('food'),
    draw, click, submit, keep, reset, sampleLook, sampleRoute,
    isLook: (id) => FOOD_LOOKS.some((l) => l.id === id),
    look: () => look,
    // The one button pinned under a recipe (5C), and under a cart that waits for a yes.
    foot: (route) => {
      if (!d) return '';
      if (route.name === 'food-cart') return S.cartFoot({ d, working });
      return route.name === 'food-recipe' && recipeOf(route) ? '<div class="fd-bottom"><button class="btn-primary" id="recipe-cook" type="button">Start cooking</button></div>' : '';
    },
    fullScreen: (route) => route.name === 'food-cook',
    // On a wide screen the list stays on the left: which of its rows is the one open on the right.
    rowOf: (route) => { const what = { 'food-meal': 'button.fd-meal[data-food-meal', 'food-recipe': '.menu-row[data-food-recipe', 'food-guide': '.menu-row[data-food-guide' }[route.name];
      return what ? `${what}="${route.id}"]` : `[data-go="${route.name}"]`; },
    backLabel: (route) => ({ food: 'Food', 'food-meal': 'Meal', 'food-recipe': 'Recipe', 'food-guides': 'Guides', 'food-recipes': 'Recipes', 'food-desserts': 'Desserts' }[route.name]),
    // The connection is back: a food screen that could not be read is read again by itself, as the app's other screens are.
    again: (route) => { if (!sample && !d && failed && route.name.startsWith('food')) load(); },
    // Coming back to the app: read again quietly, and hold the screen awake again if cooking.
    wake: (route) => { if (!sample && d && route.name.startsWith('food') && !working) load(); if (route.name === 'food-cook') awake(true); tick(); },
  };
}
