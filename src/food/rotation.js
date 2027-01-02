// The recipes area (our rotation, to try, filters, a recipe to add) and the shopping list a parent goes through before a cart.
// Strings only, as in screens.js. Database: docs/drafts/food-answers/*.sql.
import { esc, header, slug } from '../ui.js';
import { icon } from '../icons.js';
import { spin, listWeek, minutes } from './screens.js';
import { mondayOf } from './sample.js';

const KINDS = [['main', 'Main dishes'], ['salad', 'Salads'], ['soup', 'Soups'], ['side', 'Sides'], ['dessert', 'Desserts'], ['snack', 'Snacks']];
export const toTry = (r) => (r.kept_at && !r.worth_repeating ? 'Changed, to try again' : r.worth_repeating ? '' : 'New, to try');
const frozen = { 'defrost first': 'Defrost first', 'cooks from frozen': 'Cooks from frozen', 'nothing frozen': 'Nothing to defrost' };
const thaw = (r) => (r.freezer === 'defrost first' && r.defrost_hours ? `Defrost ${r.defrost_hours} ${r.defrost_hours === 1 ? 'hour' : 'hours'}` : frozen[r.freezer] || '');

// Each filter: [value, label, test]. One of a group at a time; the groups work together.
const TIME = [['30', 'Up to 30 min', (r) => r.total_minutes <= 30], ['60', 'Up to 1 hour', (r) => r.total_minutes <= 60]];
const COLD = [['no', 'No defrosting', (r) => ['nothing frozen', 'cooks from frozen'].includes(r.freezer)], ['yes', 'From the freezer', (r) => ['defrost first', 'cooks from frozen'].includes(r.freezer)]];
const words = (s) => String(s || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
// Every word typed must be in the name or in an ingredient.
const finds = (r, q) => { const t = [r.title, ...r.ingredients.map((i) => i.name)].join(' ').toLowerCase(); return words(q).every((w) => t.includes(w)); };

// Opens on what there is: our rotation, or, before anything is kept, what is to try.
export const shelfOf = (d, ui) => ui.shelf || (d.recipes.some((r) => r.worth_repeating) ? 'kept' : 'try');

// To try holds only what is planned, or was pasted by a parent (recipes_in_use): never a library nobody has tried (Zainab, Dec 31, 2026).
const inUse = (d) => d.recipes.filter((r) => r.state === 'retired' || r.worth_repeating || d.inUse.includes(r.id));

export function shownRecipes(d, ui) {
  const on = shelfOf(d, ui); const f = ui.filters || {}; const by = (list, v) => (v ? list.find(([x]) => x === v)[2] : () => true);
  return inUse(d).filter((r) => (on === 'off' ? r.state === 'retired' : r.state !== 'retired' && (on === 'try') === !r.worth_repeating))
    .filter((r) => finds(r, ui.find) && by(TIME, f.time)(r) && by(COLD, f.cold)(r) && (!f.kind || r.kind === f.kind) && (!f.made || (r.made_with || []).includes(f.made)));
}

export function recipes({ d, ui, working, back }) {
  const on = shelfOf(d, ui); const dis = working ? ' disabled' : ''; const f = ui.filters || {};
  const all = inUse(d); const here = all.filter((r) => r.state !== 'retired'); const kept = here.filter((r) => r.worth_repeating).length; const off = all.length - here.length;
  const shelf = (v, l) => `<button class="seg" id="shelf-${v}" type="button" data-food-shelf="${v}" aria-pressed="${on === v}">${l}</button>`;
  const chips = (group, name, list) => (list.length ? `<div class="chip-wrap" role="group" aria-label="${name}">${list.map(([v, l]) => `<button class="chip" id="find-${group}-${slug(v)}" type="button" data-food-filter="${group}" data-value="${esc(v)}" aria-pressed="${f[group] === v}">${esc(l)}</button>`).join('')}</div>` : '');
  const kinds = KINDS.filter(([k]) => here.some((r) => r.kind === k)); const made = [...new Set(here.flatMap((r) => r.made_with || []))].sort();
  const rows = shownRecipes(d, ui); const narrowed = words(ui.find).length || Object.values(f).some(Boolean);
  const note = (r) => [r.label_check !== 'checked' ? 'Not checked yet' : on === 'try' && r.kept_at ? 'Changed' : '', minutes(r.total_minutes), thaw(r)].filter(Boolean).join(' · ');
  const one = (r) => `<div class="menu-item"><button class="menu-row" id="recipe-open-${esc(r.id)}" type="button" data-food-recipe="${esc(r.id)}"><span class="menu-label">${esc(r.title)}<small class="fd-sub">${esc(note(r))}</small></span><span class="menu-chevron">${icon('chevron')}</span></button></div>`;
  const waiting = d.pasted || [];
  const empty = narrowed ? 'Nothing fits. Take a filter off.' : { kept: 'Nothing here yet. Once you have cooked a dish and want it again, open it and tap Keep it.', try: 'Nothing new to try. New dishes come with a week’s plan.', off: 'Nothing here.' }[on];
  return `${header({ id: 'recipes', title: 'Recipes', sub: 'A dish joins our rotation only when one of you has tried it and keeps it.', back })}
    <div class="fd-pair">${shelf('kept', `Our rotation (${kept})`)}${shelf('try', `To try (${here.length - kept})`)}</div>
    <form class="fd-find" id="find-form" role="search"><label class="field-label" for="find-text">Find by name or ingredient</label>
      <div class="fd-row"><input class="field" id="find-text" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" placeholder="lentils, lemon" value="${esc(ui.find || '')}"><button class="btn-secondary" id="find-go" type="submit">Find</button></div></form>
    <div class="fd-filters">${chips('time', 'Time', TIME)}${chips('cold', 'Freezer', COLD)}${chips('kind', 'Kind', kinds)}${chips('made', 'Made with', made.map((m) => [m, m[0].toUpperCase() + m.slice(1)]))}</div>
    ${narrowed ? `<div class="fd-row"><span class="fd-soft" id="find-count" role="status">${rows.length === 1 ? '1 recipe' : `${rows.length} recipes`}</span><button class="btn-text" id="find-clear" type="button">Show all</button></div>` : ''}
    ${rows.length ? `<div class="menu-group" id="recipe-list">${rows.map(one).join('')}</div>` : `<p class="quiet-line">${empty}</p>`}
    ${waiting.length ? `<section class="fd-group" id="pasted"><h2 class="fd-h2">Waiting for Claude</h2><p class="fd-soft">Ask Claude to check them. Each one then goes under To try.</p>${waiting.map((p) => `<div class="fd-item"><div class="fd-row"><span class="fd-item-name">${esc(p.title)}</span><button class="btn-text" id="pasted-off-${esc(p.id)}" type="button" data-food-pasted="${esc(p.id)}"${dis}>Take off</button></div>${p.state === 'not saved' ? `<span class="fd-soft">Not saved: ${esc(p.claude_note)}</span>` : ''}</div>`).join('')}</section>` : ''}
    ${ui.adding === 'recipe' ? `<form class="fd-panel" id="recipe-form"><h2 class="fd-h2">Add a recipe</h2>
        <label class="field-label" for="recipe-name">Name</label><input class="field" id="recipe-name" maxlength="120" autocomplete="off" value="${esc(ui.newName)}">
        <label class="field-label fd-gap" for="recipe-text">Paste a recipe of your own</label><textarea class="field field-area" id="recipe-text" maxlength="20000" rows="8">${esc(ui.newNote)}</textarea>
        ${ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : ''}
        <button class="btn-primary btn-wide" id="recipe-save" type="submit"${dis}>${spin(working === 'add-recipe', 'Add it')}</button>
        <button class="btn-text btn-wide" id="recipe-cancel" type="button">Cancel</button></form>`
      : `<button class="btn-primary btn-wide" id="recipe-add" type="button">${icon('plus', { size: 20 })}Add a recipe</button>`}
    ${off || on === 'off' ? `<button class="btn-text btn-wide" id="shelf-off" type="button" data-food-shelf="${on === 'off' ? 'kept' : 'off'}">${on === 'off' ? 'Back to our rotation' : `Not for us (${off})`}</button>` : ''}`;
}

// On a recipe: what it is to us, what it needs, and the one yes that puts it in the rotation.
export function facts(r) {
  const out = [thaw(r), (r.made_with || []).join(', '), { none: 'Nut free', peanuts: 'Has peanuts', 'tree nuts': 'Has nuts' }[r.nuts] || ''].filter(Boolean);
  return `<p class="fd-center" id="recipe-shelf"><span class="tag ${r.state === 'retired' ? 'tag-sand' : r.worth_repeating ? 'tag-action' : 'tag-warn'}">${r.state === 'retired' ? 'Not for us' : toTry(r) || 'In our rotation'}</span></p>${out.length ? `<p class="fd-center fd-soft">${esc(out.join(' · '))}</p>` : ''}`;
}
export function choice(r, working) {
  const dis = working ? ' disabled' : '';
  if (r.state === 'retired') return `<button class="btn-secondary btn-wide" id="recipe-return" type="button"${dis}>Bring it back, to try</button>`;
  return `${r.worth_repeating ? `<button class="btn-text btn-wide" id="recipe-repeat" type="button" aria-pressed="true"${dis}>Take it out of our rotation</button>`
    : `<button class="btn-secondary btn-wide" id="recipe-repeat" type="button" aria-pressed="false"${dis}>${spin(working === 'repeat', 'We tried it. Keep it')}</button>`}
    <button class="btn-text btn-wide" id="recipe-off" type="button"${dis}>Not for us</button>`;
}

// ---------- The shopping list ----------
const bought = (i) => i.answer === 'bought';
// What stands before a tap: what was said last; what is marked or nowhere at home is to buy; what is at home is asked.
export const said = (i, ui) => ui.picks?.[i.list_key] || i.answer || (i.marked || i.added || !i.at_home ? 'buy' : '');
export const answersOf = (l, ui) => l.items.map((i) => ({ list_key: i.list_key, amount: i.amount, answer: said(i, ui) === 'buy' ? 'buy' : 'have' }));

export function list({ d, today, ui, working, back }) {
  const mon = listWeek(d, today, ui); const l = d.lists?.[mon] || { items: [], confirmed: false, meals_agreed: 0, meals_waiting: 0 };
  const dis = working ? ' disabled' : ''; const open = l.items.filter((i) => !bought(i)); const left = open.filter((i) => !said(i, ui)).length; const buy = open.filter((i) => said(i, ui) === 'buy').length;
  const changed = open.some((i) => said(i, ui) !== i.answer);
  const row = (i, n) => `<div class="fd-item" id="shop-${n}"><div class="fd-row"><span class="fd-item-name">${esc(i.item)}</span>${i.amount ? `<span class="tag tag-sand">${esc(i.amount)}</span>` : ''}</div>
    ${i.dishes.length ? `<span class="fd-soft">For ${esc(i.dishes.join(', '))}</span>` : `<span class="fd-soft">${i.added ? 'You added it' : 'Marked to buy again'}</span>`}${i.at_home ? `<span class="fd-soft">At home: ${esc(i.at_home)}</span>` : ''}
    <div class="fd-pair">${[['have', 'Have it'], ['buy', 'Buy it']].map(([v, t]) => `<button class="seg" id="shop-${n}-${v}" type="button" data-food-pick="${esc(i.list_key)}" data-what="${v}" aria-pressed="${said(i, ui) === v}"${dis}>${t}</button>`).join('')}</div></div>`;
  const part = (title, rows) => (rows.length ? `<section class="fd-group"><h2 class="fd-h2">${title}</h2>${rows.map((i) => row(i, l.items.indexOf(i))).join('')}</section>` : '');
  const home = d.stock.filter((s) => s.state === 'here' && !s.need_more && (s.is_staple || s.is_bulk || s.place.startsWith('freezer')) && !l.items.some((i) => (i.at_home || '').includes(s.name)));
  return `${header({ id: 'list', title: 'Before the cart', sub: `For ${mon === mondayOf(today) ? 'this week' : 'next week'}. Only for meals you agreed to.`, back })}
    ${l.meals_waiting ? `<p class="fd-note" id="list-waits">${l.meals_waiting === 1 ? 'One meal still waits' : `${l.meals_waiting} meals still wait`} for your yes. Nothing for ${l.meals_waiting === 1 ? 'it' : 'them'} is on this list.</p>` : ''}
    ${part('Do you have these?', open.filter((i) => i.at_home && !i.marked))}${part('To buy', open.filter((i) => !i.at_home || i.marked))}
    ${l.items.some(bought) ? `<section class="fd-group"><h2 class="fd-h2">Bought</h2><p class="fd-p">${esc(l.items.filter(bought).map((i) => i.item).join(', '))}</p></section>` : ''}
    <form class="fd-find" id="shop-form"><label class="field-label" for="shop-text">Anything else?</label><div class="fd-row"><input class="field" id="shop-text" maxlength="120" autocomplete="off" placeholder="paper towels" value="${esc(ui.shopText || '')}"><button class="btn-secondary" id="shop-add" type="submit"${dis}>Add</button></div></form>
    ${home.length ? `<section class="fd-group"><h2 class="fd-h2">Running low?</h2><div class="chip-wrap">${home.map((s) => `<button class="chip" id="need-${esc(s.id)}-more" type="button" data-food-need="${esc(s.id)}" data-more="true"${dis}>${esc(s.name)}</button>`).join('')}</div></section>` : ''}
    ${!l.meals_agreed && !l.items.length ? '<p class="fd-note" id="list-early">No meals are agreed for that week yet. The list fills itself as you say yes to them.</p>'
      : l.confirmed && !changed ? `<p class="fd-ok" id="list-ok">This is the list. Claude buys only ${buy === 1 ? 'this 1 item' : `these ${buy} items`}.</p>`
        : `<p class="fd-center fd-soft" id="list-left" role="status">${left ? `${left === 1 ? '1 item still needs' : `${left} items still need`} a tap.` : `${buy === 1 ? '1 item' : `${buy} items`} to buy.`}</p><button class="btn-primary btn-wide" id="list-done" type="button"${left || working ? ' disabled' : ''}>${spin(working === 'list-done', 'Yes, this is the list')}</button>`}`;
}
