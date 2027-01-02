// The food screens (references 5B, 5C, 5C2, 5D, 5E, 5F, 6C). Strings only; index.js holds the state and the taps.
import { esc, header, slug, day, addDays, daysBetween } from '../ui.js';
import { icon } from '../icons.js';
import { divider } from '../ornaments/divider.js';
import { mondayOf } from './sample.js';
import { numbers, reminder } from './screens2.js';
import { facts, choice, toTry } from './rotation.js';

const hm = (t) => { const [h, m] = t.split(':'); return `${h % 12 || 12}:${m}`; };   // '09:05:00' -> '9:05'
export const PLACES = [['fridge', 'Fridge'], ['freezer one', 'Freezer one'], ['freezer two', 'Freezer two'], ['pantry', 'Pantry']];
const CATEGORIES = ['Cooked food', 'Meat', 'Fish', 'Dairy and eggs', 'Vegetables', 'Fruit', 'Grains and bread', 'Snacks', 'Other'];
const HOW = { cook: ['Cook', 'tag-action'], reheat: ['Reheat', 'tag-sand'], catered: ['Catered', 'tag-action'], out: ['Out', 'tag-sand'] };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LEAF = '<svg class="fd-leaf" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Salad"><path fill="currentColor" d="M20.5 3.5C10 3.5 4.5 8 4.5 14.2c0 1.5.4 2.8 1 3.9L3 20.6l1.4 1.4 2.6-2.6c1 .5 2.200.8 3.500.8 6.500 0 10-6 10-16.700Z"/></svg>';
const dated = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(`${d}T00:00:00Z`));
const money = (n) => `$${Number(n).toFixed(2)}`;
export const spin = (on, label) => (on ? '<span class="spinner" aria-hidden="true"></span>Saving' : label);

// Same rule as private.stock_use_first.
export function useFirst(s, today, oldDays = 90) {
  if (s.state !== 'here') return '';
  if (s.use_by && s.use_by < today) return 'Past its date';
  if (s.use_by && daysBetween(today, s.use_by) <= 3) return 'Use soon';
  if (s.place.startsWith('freezer') && daysBetween(s.added_on, today) >= oldDays) return 'Long in the freezer';
  return '';
}

const DISHES = ['curry', 'rice', 'salad', 'pasta', 'roti', 'kebab', 'fish', 'soup', 'eggs', 'wrap', 'dessert', 'mezze'];
export function dishOf(r) {
  if (['salad', 'soup', 'dessert'].includes(r.kind)) return r.kind;
  const t = r.title.toLowerCase();
  const hit = [[/rice|biryani|pilaf/, 'rice'], [/pasta|spaghetti|noodle/, 'pasta'], [/roti|naan|paratha|bread/, 'roti'], [/kebab|kabob|kofta|skewer|steak/, 'kebab'],
    [/fish|salmon|shrimp|mahi|cod/, 'fish'], [/egg|omelet/, 'eggs'], [/wrap|taco|burrito|sandwich/, 'wrap'], [/mezze|platter/, 'mezze']].find(([re]) => re.test(t));
  return hit ? hit[1] : 'curry';
}
function dish(r) {
  const i = DISHES.indexOf(dishOf(r));
  return `<div class="fd-dish"><span style="background-position:${-25 - 184 * (i % 4)}px ${-27 - 182 * Math.floor(i / 4)}px"></span></div>`;
}

export function amount(a, scale) {
  if (a == null || a === '') return '';
  if (typeof a !== 'number') return esc(a);
  const q = Math.round(a * scale * 4) / 4;
  if (q === 0) return 'a little';
  const f = { 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }[q % 1] || '';
  return `${Math.floor(q) || ''}${Math.floor(q) && f ? ' ' : ''}${f}`;
}
const measure = (i, scale) => [amount(i.amount, scale), esc(i.unit || '')].filter(Boolean).join(' ');
export const minutes = (m) => (m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);

function menuRow(id, label, note = '') {
  return `<div class="menu-item"><button class="menu-row" id="food-go-${id}" type="button" data-go="food-${id}"><span class="menu-label">${esc(label)}</span>
    ${note ? `<span class="fd-soft">${esc(note)}</span>` : ''}<span class="menu-chevron">${icon('chevron')}</span></button></div>`;
}

// The one cart to show: one to check out first, because the next cart waits for that answer; then what waits for a yes. An older cart is never hidden behind a newer one.
export function cartShown(d) {
  const rank = ['ordering', 'ready', 'approved', 'draft'];
  return [...d.carts].filter((c) => rank.includes(c.status)).sort((a, b) => rank.indexOf(a.status) - rank.indexOf(b.status))[0] || d.carts.find((c) => c.status === 'ordered');
}
// A cart for a week gone by. One being checked out is never over: it still needs its answer.
export const cartOver = (c, today) => !!c?.week_start && c.status !== 'ordering' && c.status !== 'ordered' && addDays(c.week_start, 6) < today;
// The week the list before the cart is for: the open cart's, else next week once it has meals. Not the week that happens to be on the screen.
// A week whose list is done gives way to one that Claude still waits for.
export function listWeek(d, today, ui) {
  const mon = mondayOf(today); const next = addDays(mon, 7);
  const planned = d.meals.some((m) => m.plan_date >= next && m.state !== 'not this one');
  const done = (w) => d.weeks.find((x) => x.week_start === w)?.list_done;
  const cart = cartShown(d);
  if (cart && cart.status !== 'ordered' && [mon, next].includes(cart.week_start)) {
    const waits = d.carts.filter((c) => ['draft', 'ready'].includes(c.status) && [mon, next].includes(c.week_start) && !done(c.week_start)).map((c) => c.week_start).sort()[0];
    if (!done(cart.week_start)) return cart.week_start;
    return waits || (planned && !done(next) ? next : cart.week_start);
  }
  return ui.week || planned ? next : mon;
}

// When the check for foods to avoid cannot tell, a parent does. place: recipe or cart.
export const asksOf = (d, recipe) => (recipe && d.questions?.recipes?.[recipe]) || [];
export function questions(list, place, working) {
  const b = (q, i, answer, label, cls) => `<button class="${cls}" id="ask-${place}-${i}-${slug(answer)}" type="button" data-food-answer="${answer}" data-place="${place}" data-what="${esc(q.what)}" data-for="${esc(q.food)}"${working ? ' disabled' : ''}>${label}</button>`;
  return list.map((q, i) => `<section class="fd-held fd-ask"><b>Please check: ${esc(q.what)}</b>
    <p>It says “${esc(q.word)}”, so it may have a food you avoid: ${esc(q.food)}. Claude can’t tell. ${place === 'cart' ? 'Look at the label.' : 'Is it fine?'}</p>
    <div class="fd-pair">${b(q, i, 'fine', 'It is fine', 'btn-secondary')}${b(q, i, 'not fine', 'We avoid it', 'btn-secondary')}</div></section>`).join('');
}

export function week({ d, today, ui, working, back }) {
  const mon = addDays(mondayOf(today), ui.week * 7);
  const first = d.stock.filter((s) => useFirst(s, today, d.settings.freezer_old_days));
  const byDay = (date, meal) => d.meals.find((m) => m.plan_date === date && m.meal === meal && m.state !== 'not this one');
  const isNew = (m) => { const r = m.how === 'cook' && d.recipes.find((x) => x.id === m.recipe_id); return !!r && !r.worth_repeating; };
  const inWeek = d.meals.filter((m) => m.plan_date >= mon && m.plan_date <= addDays(mon, 6));
  const all = inWeek.filter((m) => m.state === 'proposed' && m.plan_date >= today);
  const sweets = d.desserts.some((b) => b.state === 'proposed' && b.batch_on >= today && b.batch_on >= mon && b.batch_on <= addDays(mon, 6));
  const later = d.meals.some((m) => m.state === 'proposed' && m.plan_date > addDays(mon, 6));
  const asked = all.filter((m) => asksOf(d, m.recipe_id).length).length; const waiting = all.length - asked;
  const card = (m, date, meal) => (m
    ? `<button class="fd-meal${m.state === 'proposed' ? ' is-proposed' : ''}" id="meal-${esc(m.id)}" type="button" data-food-meal="${esc(m.id)}">
        <span class="fd-meal-top"><b>${meal === 'lunch' ? 'Lunch' : 'Dinner'}</b><span class="tag ${HOW[m.how][1]}">${HOW[m.how][0]}</span></span>
        <span>${m.salad_led ? LEAF : ''}${esc(m.title)}</span>${m.state === 'proposed' && date >= today && asksOf(d, m.recipe_id).length ? '<span class="tag tag-warn">Question</span>' : ''}${isNew(m) ? '<span class="tag tag-sand">New</span>' : ''}</button>`
    : `<div class="fd-meal is-empty"><span class="fd-meal-top"><b>${meal === 'lunch' ? 'Lunch' : 'Dinner'}</b></span><span class="fd-soft">Open</span></div>`);
  const at = d.settings || {};   // the house's own times: read after sign-in, never written here
  const rows = DAYS.map((name, i) => {
    const date = addDays(mon, i);
    const cook = date === today && ['lunch', 'dinner'].some((m) => byDay(date, m)?.how === 'cook');
    return `<div class="fd-day${date === today ? ' is-today' : ''}"><span class="fd-day-name">${name}</span>${card(byDay(date, 'lunch'), date, 'lunch')}${card(byDay(date, 'dinner'), date, 'dinner')}
      ${cook && at.ready_at ? `<p class="fd-times">${i < 5 && at.cook_from && at.cook_until ? `Cook between ${hm(at.cook_from)} and ${hm(at.cook_until)}<br>` : ''}Ready to serve at ${hm(at.ready_at)}</p>` : ''}</div>`;
  }).join('');
  const open = cartShown(d); const cart = open?.status === 'ordered' ? null : open;
  return `${header({ id: 'food', title: ui.week ? 'Next week' : 'This week', back })}
    <div class="chip-wrap fd-chips">${['This week', 'Next week'].map((l, i) => `<button class="chip" id="food-week-${i}" type="button" data-food-week="${i}" aria-pressed="${ui.week === i}">${l}</button>`).join('')}</div>
    ${first.length ? `<section class="fd-first"><h2>Use first</h2><ul>${first.slice(0, 6).map((s) => `<li>${esc(s.name)}</li>`).join('')}</ul></section>` : ''}
    <div class="fd-week">${rows}</div>
    ${!ui.week && later ? '<p class="fd-note" id="food-next-waits">Next week’s meals wait for your yes. Tap Next week, above.</p>' : ''}
    ${asked ? `<p class="fd-note" id="food-asked">${asked === 1 ? 'One meal has' : `${asked} meals have`} a question for you first. Tap the ones marked Question.</p>` : ''}
    ${waiting ? `<p class="fd-note">${waiting === 1 ? 'One meal waits' : `${waiting} meals wait`} for your yes. Tap one to change your mind about it. Nothing is shopped for until you agree.${sweets ? ' Desserts have their own yes, under Desserts.' : ''}</p>
      <button class="btn-primary btn-wide" id="food-agree-all" type="button"${working ? ' disabled' : ''}>${spin(working === 'agree-all', 'Yes to these meals')}</button>` : ''}
    <div class="menu-group fd-menu">
      ${menuRow('stock', 'Kitchen stock')}
      ${menuRow('list', 'Before the cart', d.weeks.find((w) => w.week_start === listWeek(d, today, ui))?.list_done ? 'Done' : '')}
      ${menuRow('cart', 'Cart', cart ? cartOver(cart, today) ? 'Its week is over' : cart.lines.some((l) => l.state === 'in' && d.questions?.lines?.[l.id]) ? 'A question for you' : { draft: 'Not ready yet', ready: 'Waiting for you', approved: 'Approved', ordering: 'Check out now' }[cart.status] : 'Empty')}
      ${menuRow('kids', 'Kids’ dinners')}
      ${menuRow('desserts', 'Desserts', d.desserts.some((b) => b.state === 'proposed' && b.batch_on >= today) ? 'Waiting for you' : '')}
      ${menuRow('recipes', 'Recipes')}
      ${menuRow('caterers', 'Caterers')}
      ${menuRow('guides', 'Kitchen guides')}
      ${menuRow('settings', 'Food settings')}
    </div>`;
}

export function meal({ d, m, today, working, back, given }) {
  if (!m) return `${header({ id: 'meal', title: 'Meal', back })}<p class="quiet-line">This meal is no longer planned.</p>`;
  const r = d.recipes.find((x) => x.id === m.recipe_id);
  const past = m.plan_date < today; const eaten = m.plan_date <= today;      // today's can still be agreed or refused
  const asks = m.state === 'not this one' || m.plan_date < today ? [] : asksOf(d, m.recipe_id);
  const dis = working ? ' disabled' : '';
  return `${header({ id: 'meal', title: m.meal === 'lunch' ? 'Lunch' : 'Dinner', sub: day(m.plan_date, today), back })}
    ${r ? dish(r) : ''}
    <h2 class="fd-title" id="meal-dish">${esc(m.title)}</h2>
    <p class="fd-center"><span class="tag ${HOW[m.how][1]}">${HOW[m.how][0]}</span> <span class="fd-soft">${m.state === 'agreed' ? `Agreed${m.agreed_by ? ` by ${m.agreed_by === 'zainab' ? 'Zainab' : 'Hussain'}` : ''}` : m.state === 'proposed' ? (past ? 'Nobody answered' : 'Waiting for your yes') : 'Not this one'}</span></p>
    ${r && toTry(r) ? `<p class="fd-center"><span class="tag tag-sand">${toTry(r)}</span></p>` : ''}
    ${m.note ? `<p class="fd-note">${esc(m.note)}</p>` : ''}
    ${r ? `<button class="btn-secondary btn-wide" id="meal-recipe" type="button" data-food-recipe="${esc(r.id)}">Open the recipe</button>` : ''}
    ${questions(asks, 'recipe', working)}
    ${m.state !== 'agreed' && !past ? `<button class="btn-primary btn-wide" id="meal-yes" type="button"${asks.length ? ' disabled' : dis}>${spin(working === 'meal-yes', 'Yes, this one')}</button>` : ''}
    ${m.state !== 'not this one' && !past ? `<button class="btn-secondary btn-wide" id="meal-no" type="button"${dis}>${spin(working === 'meal-no', 'Not this one')}</button>` : ''}
    ${past || (eaten && m.state === 'agreed') ? `<h2 class="fd-h2">How was it?</h2><div class="chip-wrap">${[['make it again', 'Make it again'], ['fine', 'Fine'], ['not again', 'Not again']].map(([v, l]) =>
      `<button class="chip" id="meal-verdict-${slug(v)}" type="button" data-food-verdict="${v}" aria-pressed="${given === v}"${dis}>${l}</button>`).join('')}</div>${given === 'make it again' && r && !r.worth_repeating ? `<button class="btn-secondary btn-wide" id="meal-keep" type="button" data-food-keep="${esc(r.id)}"${dis}>Keep it in our rotation</button>` : ''}` : ''}`;
}

export function recipe({ r, ui, working, back }) {
  if (!r) return `${header({ id: 'recipe', title: 'Recipe', back })}<p class="quiet-line">This recipe is no longer in the library.</p>`;
  const serves = ui.serves || r.serves;
  const scale = serves / r.serves;
  const plate = (who, label) => (r.plates?.[who] ? `<div class="fd-plate"><b>${label}</b><span>${esc(r.plates[who].portion || '')}</span>${r.plates[who].calories ? `<span>${esc(r.plates[who].calories)} calories</span>` : ''}</div>` : '');
  const plates = plate('zainab', 'Zainab’s plate') + plate('hussain', 'Hussain’s plate');
  return `<button class="back" id="recipe-back" type="button" data-back="1">${icon('back', { size: 22 })}<span>${esc(back)}</span></button>
    ${dish(r)}
    <h1 class="fd-title" id="recipe-title">${esc(r.title)}</h1>
    <p class="fd-center fd-soft">${[minutes(r.total_minutes), `Serves ${r.serves}`, r.heat && r.heat !== 'none' ? `${r.heat[0].toUpperCase()}${r.heat.slice(1)} heat` : ''].filter(Boolean).join(' · ')}</p>
    ${facts(r)}
    <div class="divider">${divider()}</div>
    ${plates ? `<div class="fd-plates">${plates}</div>` : ''}
    <div class="fd-row"><h2 class="fd-h2">Ingredients</h2>
      <div class="fd-stepper"><button id="serves-less" type="button" data-food-serves="-1" aria-label="Fewer servings"${serves <= 1 ? ' disabled' : ''}>−</button><span id="serves-now" aria-label="${serves} servings">${serves}</span><button id="serves-more" type="button" data-food-serves="1" aria-label="More servings"${serves >= 40 ? ' disabled' : ''}>+</button></div></div>
    <div class="fd-ings">${r.ingredients.map((i, n) => `<button class="done-box fd-ing" id="ing-${n}" type="button" role="checkbox" data-food-ing="${n}" aria-checked="${ui.ticked.includes(n)}">
      <span class="box">${ui.ticked.includes(n) ? icon('tick', { size: 18 }) : ''}</span><span class="fd-amt">${measure(i, scale)}</span><span class="fd-ing-name">${esc(i.name)}${i.lighter ? `<small>Lighter: ${esc(i.lighter)}</small>` : ''}</span></button>`).join('')}</div>
    <h2 class="fd-h2">Steps</h2>
    <ol class="fd-steps">${r.steps.map((s) => `<li>${esc(s.text)}${s.minutes ? ` <span class="fd-soft">About ${minutes(s.minutes)}.</span>` : ''}</li>`).join('')}</ol>
    ${r.reheat_step ? `<h2 class="fd-h2">To reheat</h2><p class="fd-p">${esc(r.reheat_step)}</p>` : ''}
    ${choice(r, working)}`;
}

export const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function cook({ r, ui, timers, now, titleOf }) {
  const n = Math.min(ui.step, r.steps.length - 1);
  const s = r.steps[n];
  const mine = timers.find((t) => t.recipe === r.id && t.step === n);
  const total = (s.minutes || 0) * 60000;
  const left = mine ? mine.endsAt - now : total;
  const scale = (ui.serves || r.serves) / r.serves;
  const uses = (s.uses || []).map((u) => r.ingredients.find((i) => i.name === u)).filter(Boolean);
  const elsewhere = timers.filter((t) => t !== mine);
  return `<div class="fd-cook">
    <div class="fd-row"><button class="back" id="cook-exit" type="button" data-back="1">${icon('close', { size: 22 })}<span>Exit</span></button><span class="fd-soft" id="cook-count">Step ${n + 1} of ${r.steps.length}</span></div>
    <div class="fd-bar"><span style="width:${((n + 1) / r.steps.length) * 100}%"></span></div>
    <p class="fd-step" id="cook-step">${esc(s.text)}</p>
    ${s.minutes ? `<div class="fd-ring" id="cook-ring" style="--done:${total ? Math.min(1, 1 - left / total) : 0}"><span id="cook-time" role="timer">${clock(left)}</span></div>
      <button class="btn-secondary fd-timer" id="cook-timer" type="button">${mine ? (mine.done ? 'Clear the timer' : 'Stop the timer') : 'Start the timer'}</button>` : ''}
    ${elsewhere.map((t, i) => `<p class="fd-center fd-soft">${t.recipe === r.id ? 'Step' : `${esc(titleOf(t.recipe))}, step`} ${t.step + 1} timer: ${t.done ? '<b>time is up</b>' : `<span id="cook-other${i ? `-${i}` : ''}" data-timer="${esc(t.key)}">${clock(t.endsAt - now)}</span>`}</p>`).join('')}
    ${uses.length ? `<div class="fd-uses"><b>For this step</b>${uses.map((i) => `<span>${measure(i, scale)} ${esc(i.name)}</span>`).join('')}</div>` : ''}
    <div class="fd-pair fd-end"><button class="btn-secondary" id="cook-prev" type="button"${n ? '' : ' disabled'}>Back</button>
      <button class="btn-primary" id="cook-next" type="button">${n + 1 < r.steps.length ? 'Next step' : 'Finish'}</button></div></div>`;
}

export function stock({ d, today, ui, working, back }) {
  const here = d.stock.filter((s) => s.state === 'here' && s.place === ui.place);
  const flag = (s) => useFirst(s, today, d.settings.freezer_old_days);
  const used = d.stock.filter((s) => s.state === 'used up' && s.used_up_on && daysBetween(s.used_up_on, today) < 7).length;
  const row = (s) => `<div class="fd-item" id="stock-${esc(s.id)}"><div class="fd-row"><span class="fd-item-name">${flag(s) ? '<i class="fd-dot" aria-hidden="true"></i>' : ''}${esc(s.name)}</span>${s.quantity ? `<span class="tag tag-sand">${esc(s.quantity)}</span>` : ''}</div>
    <span class="fd-soft">${flag(s) ? `${flag(s)} · ` : ''}Added ${dated(s.added_on)}</span>
    <div class="fd-pair"><button class="btn-secondary" id="stock-here-${esc(s.id)}" type="button" data-food-here="${esc(s.id)}"${working ? ' disabled' : ''}>${working === `here-${s.id}` ? 'Saving' : 'Still here'}</button>
      <button class="btn-secondary" id="stock-used-${esc(s.id)}" type="button" data-food-used="${esc(s.id)}"${working ? ' disabled' : ''}>${working === `used-${s.id}` ? 'Saving' : 'Used up'}</button></div></div>`;
  const group = (title, list) => (list.length ? `<section class="fd-group"><h2 class="fd-h2">${title}</h2>${list.map(row).join('')}</section>` : '');
  const last = d.stock.find((s) => s.id === ui.lastUsed && s.state === 'used up');
  return `${header({ id: 'stock', title: 'Kitchen stock', back })}
    <div class="chip-wrap fd-chips">${PLACES.map(([v, l]) => `<button class="chip" id="stock-place-${slug(v)}" type="button" data-food-place="${v}" aria-pressed="${ui.place === v}">${l}</button>`).join('')}</div>
    ${last ? `<div class="fd-undo"><span>${esc(last.name)} is used up${last.need_more ? ', and on the list to buy' : ''}.</span><button class="btn-text" id="stock-undo" type="button"${working ? ' disabled' : ''}>Undo</button></div>` : ''}
    ${group('Use soon', here.filter(flag))}
    ${CATEGORIES.map((c) => group(c, here.filter((s) => !flag(s) && s.category === c))).join('')}
    ${here.length ? '' : '<p class="quiet-line">Nothing listed here yet.</p>'}
    <p class="fd-center fd-soft">${used === 1 ? '1 item' : `${used} items`} used this week.</p>
    ${ui.adding === 'stock' ? `<form class="fd-panel" id="stock-form"><h2 class="fd-h2">Add to ${PLACES.find(([v]) => v === ui.place)[1].toLowerCase()}</h2>
        <label class="field-label" for="stock-name">What is it?</label><input class="field" id="stock-name" maxlength="120" autocomplete="off" value="${esc(ui.newName)}">
        <label class="field-label fd-gap" for="stock-qty">How much?</label><input class="field" id="stock-qty" maxlength="60" autocomplete="off" placeholder="2 lb, half a loaf" value="${esc(ui.newQty)}">
        <p class="field-label fd-gap">What kind?</p><div class="chip-wrap">${CATEGORIES.map((c) => `<button class="chip" id="stock-cat-${slug(c)}" type="button" data-food-cat="${c}" aria-pressed="${ui.newCat === c}">${c}</button>`).join('')}</div>
        ${ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : ''}
        <button class="btn-primary btn-wide" id="stock-save" type="submit"${working ? ' disabled' : ''}>${spin(working === 'add-stock', 'Add it')}</button>
        <button class="btn-text btn-wide" id="stock-cancel" type="button">Cancel</button></form>`
      : `<button class="btn-primary btn-wide" id="stock-add" type="button">${icon('plus', { size: 20 })}Add something</button>`}`;
}

// Something marked to buy after the cart was filled (food_need_more_cart.sql): the cart names it, or it waits for the next one.
export const cartAsks = (d, id) => { const s = d.stock.find((x) => x.id === id); const word = `more ${(s?.name || '').trim().replaceAll(',', '')}`.toLowerCase();
  return !!s && d.carts.some((c) => c.status === 'ready' && (c.meals_note || '').toLowerCase().split(', ').includes(word)); };
export const nextCart = (d) => d.carts.some((c) => ['ready', 'approved', 'ordering'].includes(c.status));

// What stops the yes, apart from a held item: that one says so itself, and again beside the yes.
const heldLines = (c) => c.lines.filter((l) => l.state === 'in' && l.line_kind === 'held' && !l.allowed);
const otherProblems = (c) => { const said = heldLines(c).map((l) => `"${l.name}" is held:`); return c.problems.filter((p) => !said.some((x) => p.startsWith(x))); };

// The one solid button, pinned under the cart. Off until nothing stops the yes.
export function cartFoot({ d, working }) {
  const c = cartShown(d);
  if (c?.status !== 'ready') return '';
  const held = heldLines(c);
  const note = held.length ? `${held.length === 1 ? `${esc(held[0].name)} is` : `${held.length} items are`} held. Choose above first.` : c.problems.length ? 'Something above comes first.' : 'Nothing is bought before your yes.';
  return `<div class="fd-bottom"><p class="fd-note" id="cart-note" role="status">${note}</p><button class="btn-primary" id="cart-approve" type="button"${c.problems.length || working ? ' disabled' : ''}>${spin(working === 'approve', `Yes to this cart, ${money(c.total)}`)}</button></div>`;
}

// A parent dropped the last cart and nothing has come since: both parents see who, and whose yes went with it.
const droppedNote = (d, c) => (d.dropped && (!c || (c.status === 'ordered' && c.updated_at < d.dropped.updated_at)) ? `<p class="fd-note" id="cart-dropped">${esc(d.dropped.result_note)}</p>` : '');

export function cart({ d, today, ui, working, back, me }) {
  const c = cartShown(d);
  if (!c) return `${header({ id: 'cart', title: 'Cart', back })}${droppedNote(d, c)}<p class="quiet-line">No cart is waiting.</p>`;
  const locked = ['ordering', 'ordered'].includes(c.status);
  const dis = working ? ' disabled' : '';
  const lines = c.lines.filter((l) => l.state === 'in');
  const held = (l) => l.line_kind === 'held' && !l.allowed;
  const id = (l) => esc(l.id);
  const gone = (l) => (c.status === 'ordering' ? ui.missing : c.missing_lines || []).includes(l.id);
  // Quiet words: one list with minus and plus. Minus at 1 takes the item out, and it can be put back.
  const facts = (l) => [l.size && esc(l.size), money(l.price * l.qty), l.swapped_from && esc(d.settings.screen_words?.hold?.swapped || 'Swapped'), l.allowed && `Let through by ${l.allowed_by === 'zainab' ? 'Zainab' : 'Hussain'}`].filter(Boolean).join(' · ');
  const row = (l) => `<div class="fd-line" id="line-${id(l)}"><span class="fd-line-name">${esc(l.name)}<small>${facts(l)}</small>${locked ? `<small>${gone(l) ? (c.status === 'ordering' ? 'Not in the order' : 'The store did not have it') : `${l.qty} in the order`}</small>` : ''}</span>
    ${c.status === 'ordering' ? `<button class="btn-text" id="line-missing-${id(l)}" type="button" data-food-missing="${id(l)}" aria-pressed="${gone(l)}"${dis}>${gone(l) ? 'They had it' : 'They did not have it'}</button>` : locked ? ''
    : `${l.qty > 1 ? `<button class="fd-step-btn" id="qty-less-${id(l)}" type="button" data-food-qty="${id(l)}" data-n="${l.qty - 1}" aria-label="One less: ${esc(l.name)}"${dis}>−</button>`
      : `<button class="fd-step-btn" id="line-out-${id(l)}" type="button" data-food-out="${id(l)}" aria-label="Take out: ${esc(l.name)}"${dis}>−</button>`}<span class="fd-qty" aria-label="${l.qty} in the cart">${l.qty}</span><button class="fd-step-btn" id="qty-more-${id(l)}" type="button" data-food-qty="${id(l)}" data-n="${l.qty + 1}" aria-label="One more: ${esc(l.name)}"${l.qty >= 99 || working ? ' disabled' : ''}>+</button>`}</div>`;
  const outRow = (l) => `<div class="fd-line is-out" id="out-${id(l)}"><span class="fd-line-name"><s>${esc(l.name)}</s><small>Taken out</small></span><button class="fd-word" id="line-back-${id(l)}" type="button" data-food-back="${id(l)}"${dis}>Put it back</button></div>`;
  const heldRow = (l) => `<div class="fd-held" id="line-${id(l)}"><span class="fd-kind">Held for you</span><h2 class="fd-held-name">${esc(l.name)}</h2><p>${esc(l.held_reason)}</p>
    ${ui.sure === l.id ? `<p>${esc(d.settings.screen_words?.hold?.kept || 'It stays in the cart.')}</p>
      <p class="fd-say"><button class="fd-word" id="allow-yes-${id(l)}" type="button" data-food-allow="${id(l)}"${dis}>Yes, keep it anyway</button><span>or</span><button class="fd-word" id="allow-no-${id(l)}" type="button" data-food-sure="">go back</button></p>`
    : `<button class="fd-soft-pill" id="swap-${id(l)}" type="button" data-food-swap="${id(l)}"${dis}>Swap for ${esc(l.swap.name)}, ${money(l.swap.price)}</button>
      <p class="fd-say"><span>Or</span><button class="fd-word" id="held-out-${id(l)}" type="button" data-food-out="${id(l)}"${dis}>take it out</button><span>or</span><button class="fd-word" id="keep-${id(l)}" type="button" data-food-sure="${id(l)}"${dis}>keep it</button></p>`}</div>`;
  const out = locked ? [] : c.lines.filter((l) => l.state !== 'in' && ui.out.includes(l.id));
  const others = otherProblems(c);
  const more = d.carts.filter((x) => !['ordered', 'dropped'].includes(x.status)).length > 1;
  const over = cartOver(c, today);
  const old = c.approved_at && Date.now() - new Date(c.approved_at).getTime() > 86400000;
  const foot = {
    draft: over ? '' : '<p class="fd-note">Not ready for your yes yet. If you have answered something above, ask Claude to finish it.</p>',
    ready: '',        // the yes is pinned under the screen: cartFoot
    approved: `<p class="fd-ok">Approved by ${c.approved_by === 'zainab' ? 'Zainab' : 'Hussain'} for ${money(c.approved_total ?? c.total)}. ${old ? 'That was more than a day ago, so it no longer counts. Take it back and say yes again.' : 'Not ordered yet.'}</p>
      <button class="btn-secondary btn-wide" id="cart-unapprove" type="button"${dis}>${working === 'unapprove' ? 'Saving' : c.approved_by === me?.space ? 'Take back my yes' : 'Take back the yes'}</button>${old || over ? '' : '<p class="fd-note" id="cart-next">Next, in Claude: press Run now on the task that fills the store’s cart. Then check out in the store’s app.</p>'}`,
    ordering: `<section class="fd-panel"><h2 class="fd-h2">Your turn to check out</h2><p class="fd-soft">Claude fills the cart at ${esc(c.store)}. Open the store’s app, look it over, and press checkout there.</p>
      <label class="field-label" for="charged-usd">What the store charged, in dollars</label><input class="field" id="charged-usd" inputmode="decimal" maxlength="8" value="${esc(ui.charged ?? '')}">
      ${ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : ''}
      <button class="btn-primary btn-wide" id="cart-ordered" type="button"${dis}>${spin(working === 'ordered', 'I checked out')}</button>
      <button class="btn-secondary btn-wide" id="cart-not-ordered" type="button"${dis}>I did not order it</button></section>`,
    ordered: `<p class="fd-ok">Ordered for ${money(c.ordered_total ?? c.total)}.</p>`,
  }[c.status];
  return `${header({ id: 'cart', title: { ready: 'Ready to order', ordering: 'Check out', ordered: 'Last order' }[c.status] || 'Cart', sub: [c.store, c.delivery_window].filter(Boolean).join(' · '), back })}
    ${droppedNote(d, c)}
    ${c.result_note && ['ready', 'approved'].includes(c.status) ? `<div class="fd-first" id="cart-look"><h2>Look at this first</h2><p>${esc(c.result_note)}</p></div>` : ''}
    ${c.meals_note && c.status !== 'ordered' ? `<p class="fd-note" id="cart-meals">Changed since this was filled: ${esc(c.meals_note)}. Check that the list still fits.${/(^|, )more /.test(c.meals_note) ? ' What you need more of is not in it yet. Claude can add it, or you can say yes without it and it goes in the next cart.' : ''}</p>` : ''}
    ${locked ? '' : questions(lines.flatMap((l) => d.questions?.lines?.[l.id] || []), 'cart', working)}
    ${locked ? '' : lines.filter(held).map(heldRow).join('')}
    ${[...lines.filter((l) => !held(l)).map(row), ...out.map(outRow)].length ? `<div class="fd-lines">${lines.filter((l) => !held(l)).map(row).join('')}${out.map(outRow).join('')}</div>` : ''}
    ${lines.length ? '' : '<p class="quiet-line">Nothing is in the cart.</p>'}
    <dl class="fd-sum"><div class="is-total"><dt>Items, delivery and tax</dt><dd id="cart-total">${money(c.total)}</dd></div></dl>
    ${c.card_ending || c.compared ? `<p class="fd-soft fd-under">${[c.card_ending && `Paying with card ending ${esc(c.card_ending)}`, c.compared && `Compared: ${esc(c.compared)}`].filter(Boolean).join('<br>')}</p>` : ''}
    ${more ? '<p class="fd-note">Another cart is open too. It shows here after this one.</p>' : ''}
    ${others.length && !locked ? `<div class="fd-first" id="cart-problems"><h2>Before you can say yes</h2>${others.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
    ${over ? '<p class="fd-note" id="cart-over">Its week is over. The next cart takes its place, or you can drop it.</p>' : ''}
    ${foot}
    ${['draft', 'ready', 'approved'].includes(c.status) ? (ui.sure === 'drop' ? `<div class="fd-drop"><p>${c.status === 'approved' ? `${c.approved_by === 'zainab' ? 'Zainab' : 'Hussain'} said yes to it. ` : ''}Nothing in it is bought. What you marked to buy waits for the next cart.${over ? '' : ' If you still want one for this week, ask Claude.'}</p>
      <p class="fd-say"><button class="fd-word" id="cart-drop-yes" type="button"${dis}>Yes, drop it</button><span>or</span><button class="fd-word" id="cart-drop-no" type="button">keep the cart</button></p></div>`
    : `<p class="fd-say fd-drop"><button class="fd-word" id="cart-drop" type="button"${dis}>Drop this cart</button></p>`) : ''}`;
}

// The words and the choices come with the sign-in (food_settings.screen_words): the public code does not hold them.
export function kids({ d, today, working, back }) {
  const w = d.settings.screen_words?.kids;
  const top = header({ id: 'kids', title: 'Kids’ dinners', sub: w ? esc(w.ask) : '', back });
  if (!w) return `${top}<p class="quiet-line">The choices are not here yet.</p>`;
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const what = (x) => d.kids.find((k) => k.dinner_date === x)?.what;
  const n = days.filter((x) => what(x) === w.counted).length;
  const step = d.weeks.find((k) => k.week_start === mondayOf(today))?.kids_next_step;
  return `${top}
    ${step ? `<div class="fd-panel"><b>Next step</b><span>${esc(step)}</span></div>` : ''}
    ${days.map((x) => `<div class="fd-kid"><b>${day(x, today)}</b><div class="fd-three">${w.choices.map(([v, l]) =>
      `<button class="seg" id="kids-${x}-${slug(v)}" type="button" data-food-kids="${x}" data-what="${esc(v)}" aria-pressed="${what(x) === v}"${working ? ' disabled' : ''}>${esc(l)}</button>`).join('')}</div></div>`).join('')}
    <p class="fd-center fd-soft" id="kids-count">${esc(w.count.replace('{n}', n))}</p>`;
}

export function guides({ d, back }) {
  return `${header({ id: 'guides', title: 'Kitchen guides', back })}
    ${d.guides.length ? `<div class="menu-group">${d.guides.map((g) => `<div class="menu-item"><button class="menu-row" id="guide-open-${esc(g.id)}" type="button" data-food-guide="${esc(g.id)}"><span class="menu-label">${esc(g.title)}</span><span class="menu-chevron">${icon('chevron')}</span></button></div>`).join('')}</div>`
      : '<p class="quiet-line">No guides are written yet.</p>'}`;
}
export function guide({ g, ui, back }) {
  if (!g) return `${header({ id: 'guide', title: 'Guide', back })}<p class="quiet-line">This guide is gone.</p>`;
  return `${header({ id: 'guide', title: g.title, sub: 'A guide for the kitchen.', back, withMedallion: true })}
    ${g.sections.map((s, i) => `<section class="fd-fold"><button id="guide-section-${i}" type="button" data-food-section="${i}" aria-expanded="${ui.section === i}"><span>${esc(s.heading)}</span><span class="fd-chev">${icon('chevron')}</span></button>
      ${ui.section === i ? `<div class="fd-fold-body">${esc(s.body)}</div>` : ''}</section>`).join('')}`;
}

export function settings({ d, me, ui, working, back }) {
  const s = d.settings; const { days: marks, hold, share } = s.screen_words || {};   // what the marked days are for comes with the sign-in too
  const dis = working ? ' disabled' : '';
  const ask = (id, title, answered, body) => `<section class="fd-panel" id="set-${id}"><div class="fd-row"><h2 class="fd-h2">${title}</h2>${answered ? '' : '<span class="tag tag-warn">Not answered</span>'}</div>${body}</section>`;
  const save = (id, label = 'Save') => `<button class="btn-secondary btn-wide" id="save-${id}" type="button" data-food-save="${id}"${dis}>${working === `save-${id}` ? 'Saving' : label}</button>`;
  const said = (d.answers || []).filter((a) => a.answer !== 'ask again');
  const protein = d.targets.find((t) => t.person_id === me.id && t.measure === 'protein g a day');
  return `${header({ id: 'food-settings', title: 'Food settings', sub: 'Claude never guesses one you have not answered.', back })}
    ${ask('avoid', 'Foods you avoid', s.foods_to_avoid != null, `<label class="field-label" for="avoid-text">Name each food, with commas between</label>
      <textarea class="field field-area" id="avoid-text" maxlength="1000">${esc(ui.avoid ?? (s.foods_to_avoid || []).join(', '))}</textarea>${save('avoid')}
      <p class="fd-soft">Claude also looks for the other names a food goes by on a label. When it can’t tell, it asks you.</p>
      ${said.length ? `<h3 class="fd-h2">What you answered</h3>${said.map((a) => `<div class="fd-row fd-said"><span>${esc(a.what)}, ${esc(a.food)}: ${a.answer === 'fine' ? 'fine' : 'we avoid it'} (${a.place === 'cart' ? 'cart' : 'recipes'})</span><button class="btn-text" id="again-${esc(a.id)}" type="button" data-food-answer="ask again" data-place="${esc(a.place)}" data-what="${esc(a.what)}" data-for="${esc(a.food)}"${dis}>Ask again</button></div>`).join('')}` : ''}
      ${s.foods_to_avoid?.length === 0 ? '<p class="fd-soft">Your answer: none.</p>' : `<button class="btn-text btn-wide" id="save-avoid-none" type="button" data-food-save="avoid-none"${dis}>There are none</button>`}`)}
    ${share ? ask('share', esc(share.title), d.sharers.length > 0 && d.sharers.every((k) => k.share_rule), `${d.sharers.map((k) => `<h3 class="fd-h2">${esc(k.child)}</h3><div class="chip-wrap">${share.choices.map(([v, l]) => `<button class="chip" id="share-${esc(k.id)}-${slug(v)}" type="button" data-food-share="${esc(v)}" data-child="${esc(k.id)}" aria-pressed="${k.share_rule === v}"${dis}>${esc(l)}</button>`).join('')}</div>
      <button class="btn-text" id="child-off-${esc(k.id)}" type="button" data-food-child-off="${esc(k.id)}"${dis}>Take ${esc(k.child)} off</button>`).join('')}
      ${d.sharers.length ? `<p class="fd-soft">${esc(share.note)}</p>` : ''}
      <label class="field-label" for="child-name">Add a child</label><input class="field" id="child-name" maxlength="60" autocomplete="off" value="${esc(ui.child ?? '')}">${save('child', 'Add')}`) : ''}
    ${marks ? ask('marks', esc(marks.title), s[marks.field] != null, `<div class="chip-wrap">${DAYS.map((n, i) => `<button class="chip" id="marks-${n.toLowerCase()}" type="button" data-food-mark="${i + 1}" aria-pressed="${(ui.marks ?? s[marks.field] ?? []).includes(i + 1)}"${dis}>${n}</button>`).join('')}</div>${save('marks')}`) : ''}
    ${ask('protein', 'Your protein per day', !!protein, `<label class="field-label" for="protein-g">Grams for the whole day</label><input class="field" id="protein-g" inputmode="numeric" maxlength="3" value="${esc(ui.protein ?? (protein ? Number(protein.amount) : ''))}">
      ${protein ? `<p class="fd-soft">Set on ${dated(protein.set_on)}.</p>` : ''}${save('protein')}`)}
    ${hold ? ask('held', esc(hold.title), s.held_line != null, `<label class="field-label" for="held-text">In your own words</label><textarea class="field field-area" id="held-text" maxlength="1000">${esc(ui.held ?? (s.held_line || ''))}</textarea>${save('held')}`) : ''}
    ${ask('buy', 'Buying without asking', s.auto_buy_limit_usd != null, `<label class="field-label" for="buy-usd">Dollars a week, or 0 for never</label><input class="field" id="buy-usd" inputmode="decimal" maxlength="7" value="${esc(ui.buy ?? (s.auto_buy_limit_usd ?? ''))}">
      <p class="fd-soft">This only records your answer. Every cart still needs a yes.</p>${save('buy')}`)}
    ${reminder({ d, working })}
    ${numbers({ d, me, ui, working })}
    ${ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : ''}`;
}
