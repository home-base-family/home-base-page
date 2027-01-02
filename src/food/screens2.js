// More food screens: the recipe list, caterers, desserts, and each parent's own daily numbers.
import { esc, header, addDays, day, slug } from '../ui.js';
import { icon } from '../icons.js';
import { spin, asksOf, questions } from './screens.js';
import { mondayOf } from './sample.js';

const price = (x) => (x.price == null ? '' : `$${Number(x.price).toFixed(2)}${x.per ? ` a ${esc(x.per)}` : ''}`);
export function caterers({ d, ui, working, back }) {
  const dis = working ? ' disabled' : '';
  const card = (c) => {
    const dishes = d.dishes.filter((x) => x.caterer_id === c.id); const id = esc(c.id); const off = c.state === 'not again';
    return `<section class="fd-panel" id="caterer-${id}"><div class="fd-row"><h2 class="fd-h2">${esc(c.name)}</h2>${off ? '<span class="tag tag-sand">Not again</span>' : c.label_check === 'checked' ? '<span class="tag tag-action">Checked</span>' : '<span class="tag tag-warn">Not checked</span>'}</div>
      ${c.how_to_order ? `<span>${esc(c.how_to_order)}</span>` : ''}${c.note ? `<span class="fd-soft">${esc(c.note)}</span>` : ''}${c.label_check === 'checked' ? `<span class="fd-soft">${esc(c.label_note)}</span>` : ''}
      ${dishes.map((x) => `<div class="fd-row"><span>${esc(x.name)}</span><b>${price(x)}</b></div>`).join('')}
      ${off ? `<button class="btn-secondary btn-wide" id="caterer-back-${id}" type="button" data-food-caterer="${id}" data-what="back"${dis}>Use them again</button>`
        : `${c.label_check === 'checked' ? '' : `<button class="btn-secondary btn-wide" id="caterer-checked-${id}" type="button" data-food-caterer="${id}" data-what="checked"${dis}>I checked it</button>`}
      <button class="btn-text btn-wide" id="caterer-off-${id}" type="button" data-food-caterer="${id}" data-what="off"${dis}>Not again</button>`}</section>`;
  };
  return `${header({ id: 'caterers', title: 'Caterers', sub: 'Claude plans only from those that were checked.', back })}
    ${d.caterers.map(card).join('')}
    ${d.caterers.length ? '' : '<p class="quiet-line">No caterers are listed yet.</p>'}
    ${ui.adding === 'caterer' ? `<form class="fd-panel" id="caterer-form"><h2 class="fd-h2">Add a caterer</h2>
        <label class="field-label" for="caterer-name">Name</label><input class="field" id="caterer-name" maxlength="120" autocomplete="off" value="${esc(ui.newName)}">
        <label class="field-label fd-gap" for="caterer-how">How to order</label><input class="field" id="caterer-how" maxlength="300" autocomplete="off" placeholder="Phone or website" value="${esc(ui.newQty)}">
        <label class="field-label fd-gap" for="caterer-note">What they make, and prices</label><textarea class="field field-area" id="caterer-note" maxlength="500">${esc(ui.newNote)}</textarea>
        ${ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : ''}
        <button class="btn-primary btn-wide" id="caterer-save" type="submit"${dis}>${spin(working === 'add-caterer', 'Add it')}</button>
        <button class="btn-text btn-wide" id="caterer-cancel" type="button">Cancel</button></form>`
      : `<button class="btn-primary btn-wide" id="caterer-add" type="button">${icon('plus', { size: 20 })}Add a caterer</button>`}`;
}

export function desserts({ d, today, working, back }) {
  const dis = working ? ' disabled' : ''; const mon = mondayOf(today);
  const words = { proposed: ['Waiting for your yes', 'tag-warn'], agreed: ['Agreed', 'tag-action'], made: ['Made', 'tag-action'], 'not this one': ['Not this one', 'tag-sand'] };
  const card = (b) => { const id = esc(b.id); const tap = (what, label, cls) => `<button class="${cls} btn-wide" id="dessert-${slug(what)}-${id}" type="button" data-food-dessert="${id}" data-what="${what}"${dis}>${label}</button>`;
    return `<section class="fd-panel" id="dessert-${id}"><span class="fd-soft">${day(b.batch_on, today)}</span><div class="fd-row"><h2 class="fd-h2">${esc(b.title)}</h2><span class="tag ${words[b.state][1]}">${words[b.state][0]}</span></div>
      <span class="fd-soft">Portions for two evenings. Keeps in the ${esc(b.keeps)}</span>
      <button class="btn-secondary btn-wide" id="dessert-recipe-${id}" type="button" data-food-recipe="${esc(b.recipe_id)}">Open the recipe</button>
      ${b.state === 'proposed' ? questions(asksOf(d, b.recipe_id), 'recipe', working) : ''}
      ${(b.state === 'proposed' || b.state === 'not this one') && !asksOf(d, b.recipe_id).length ? tap('agreed', 'Yes, this one', 'btn-primary') : ''}${b.state === 'agreed' && b.batch_on <= today ? tap('made', 'It is made', 'btn-primary') : ''}
      ${b.state === 'proposed' || b.state === 'agreed' ? tap('not this one', 'Not this one', 'btn-secondary') : ''}</section>`; };
  const part = (title, from) => { const rows = d.desserts.filter((b) => b.batch_on >= from && b.batch_on <= addDays(from, 6)); return rows.length ? `<h2 class="fd-h2">${title}</h2>${rows.map(card).join('')}` : ''; };
  const body = part('This week', mon) + part('Next week', addDays(mon, 7));
  return `${header({ id: 'desserts', title: 'Desserts', sub: 'What is planned, and your yes.', back })}
    ${body || '<p class="quiet-line">No desserts are planned yet.</p>'}`;
}

export const NUMBERS = [['calories a day', 'Calories'], ['protein g a day', 'Protein'], ['carbs g a day', 'Carbs'], ['fat g a day', 'Fat'], ['saturated fat g a day', 'Saturated fat'],
  ['fiber g a day', 'Fiber'], ['sodium mg a day', 'Sodium'], ['added sugar g a day', 'Added sugar']];
const unit = (m) => (m.includes(' g ') ? ' g' : m.includes(' mg ') ? ' mg' : '');
export function numbers({ d, me, ui, working }) {
  const boxed = (m) => m === 'protein g a day';      // it has a box of its own above
  const dis = working ? ' disabled' : '';
  const mine = NUMBERS.filter(([m]) => !boxed(m)).map(([m, l]) => [m, l, d.targets.find((t) => t.person_id === me.id && t.measure === m && t.day_type === 'any')]);
  const set = mine.filter(([, , t]) => t);
  return `<section class="fd-panel" id="set-numbers"><h2 class="fd-h2">Your daily numbers</h2><p class="fd-soft">Only you can change yours.</p>
    ${set.map(([m, l, t]) => `<div class="fd-row"><span>${l}</span><b>${Number(t.amount)}${unit(m)}</b></div>`).join('')}
    <div class="chip-wrap">${NUMBERS.filter(([m]) => !boxed(m)).map(([m, l]) => `<button class="chip" id="number-${slug(m)}" type="button" data-food-number="${m}" aria-pressed="${ui.number === m}"${dis}>${l}</button>`).join('')}</div>
    ${ui.number ? `<label class="field-label" for="number-amount">${NUMBERS.find(([m]) => m === ui.number)[1]} for a whole day${unit(ui.number) ? `, in${unit(ui.number)}` : ''}</label>
      <input class="field" id="number-amount" inputmode="decimal" maxlength="6" value="${esc(ui.amount ?? '')}">
      <button class="btn-secondary btn-wide" id="save-number" type="button" data-food-save="number"${dis}>${working === 'save-number' ? 'Saving' : 'Save'}</button>` : ''}</section>`;
}
export function reminder({ d, working }) {
  const on = !!d.settings.cook_reminder;
  return `<section class="fd-panel" id="set-reminder"><h2 class="fd-h2">Cooking reminder</h2><p class="fd-soft">A Telegram message on weekdays when it is time to cook, only if dinner is to be cooked.</p>
    <div class="fd-pair">${[[true, 'On'], [false, 'Off']].map(([v, l]) => `<button class="seg" id="reminder-${l.toLowerCase()}" type="button" data-food-reminder="${v}" aria-pressed="${on === v}"${working ? ' disabled' : ''}>${l}</button>`).join('')}</div></section>`;
}
