// Add something (reference 6B, in the bottom-sheet style of 3G).
// What needs doing, area, action, when, and who does it. Area is required (the
// database refuses an open item with no area); the rest can be left as it is.
// Nothing is preselected under When (A5): left empty, the item is saved as new and
// not sorted yet (inbox, checked again today, not on the plate), for Claude to sort.
import { icon } from './icons.js';
import { divider } from './ornaments/divider.js';
import { ACTION_LABEL } from './today.js';
import { areaTree } from './areas.js';
import { esc, slug, addDays } from './ui.js';
import { sensitiveNumberKind, sensitiveMessage } from './sensitive.js';

const FIRST = ['Kids', 'Home', 'Food', 'Purchases', 'Money and admin'];
export const WHEN = [['today', 'Today'], ['week', 'This week'], ['later', 'Later']];

export function newAddState(person) {
  return { open: true, title: '', area: '', action: '', when: '', owner: person.id, moreAreas: false, errors: {}, working: false };
}

// Every area as the sheet offers it: the nine, then child areas (Cleaning).
function areaNames(areas) {
  return areaTree(areas).flatMap((a) => [a.name, ...a.children.map((c) => c.name)]);
}

export function renderAdd({ add, areas, people }) {
  if (!add || !add.open) return '';
  const all = areaNames(areas);
  const first = areas.filter((a) => FIRST.includes(a.first_name || a.name)).map((a) => a.name);   // a renamed area keeps its place
  const shown = add.moreAreas ? all : all.filter((n) => first.includes(n) || n === add.area);
  const chip = (group, value, label, on) =>
    `<button class="chip" id="add-${group}-${slug(value)}" type="button" data-add-${group}="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
  const err = (k) => (add.errors[k] ? `<p class="field-error" id="add-error-${k}" role="alert">${esc(add.errors[k])}</p>` : '');
  return `
    <div class="sheet-backdrop" id="add-backdrop"></div>
    <section class="sheet" id="add-sheet" role="dialog" aria-modal="true" aria-labelledby="add-heading">
      <div class="grab" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="add-heading">Add something</h2>
        <button class="icon-btn" id="add-close" type="button" aria-label="Close">${icon('close', { size: 24 })}</button>
      </div>
      <div class="divider sheet-divider">${divider()}</div>
      <form id="add-form" novalidate>
        <label class="sr-only" for="add-title">What needs doing?</label>
        <textarea class="field field-area${add.errors.title ? ' has-error' : ''}" id="add-title" rows="2" maxlength="200"
          placeholder="What needs doing?">${esc(add.title)}</textarea>
        ${err('title')}
        <h3 class="sheet-label">Area</h3>
        <div class="chip-wrap">${shown.map((n) => chip('area', n, n, add.area === n)).join('')}
          ${add.moreAreas ? '' : '<button class="chip" id="add-area-more" type="button" data-add-more="1">More</button>'}</div>
        ${err('area')}
        <h3 class="sheet-label">Action</h3>
        <div class="chip-wrap">${Object.entries(ACTION_LABEL).map(([v, l]) => chip('action', v, l, add.action === v)).join('')}</div>
        <h3 class="sheet-label">When</h3>
        <div class="chip-wrap">${WHEN.map(([v, l]) => chip('when', v, l, add.when === v)).join('')}</div>
        <h3 class="sheet-label">Who does it</h3>
        <div class="chip-wrap">${people.map((p) => chip('owner', p.id, p.name, add.owner === p.id)).join('')}</div>
        ${err('save')}
        <button class="btn-primary btn-wide" id="add-save" type="submit" ${add.working ? 'disabled' : ''}>
          ${add.working ? '<span class="spinner" aria-hidden="true"></span>Saving' : 'Add it'}</button>
        <p class="sheet-note">Only what needs doing and an area are needed.</p>
      </form>
    </section>`;
}

// Check the sheet and build the row to insert. Returns { errors } or { row }.
export function buildRow(add, { areas, person, today }) {
  const errors = {};
  const title = add.title.trim().replace(/\s+/g, ' ');
  if (!title) errors.title = 'Write what needs doing.';
  else {
    const kind = sensitiveNumberKind(title);
    if (kind) errors.title = sensitiveMessage(kind);
  }
  const area = areas.find((a) => a.name === add.area);
  if (!area) errors.area = 'Pick an area.';
  if (Object.keys(errors).length) return { errors };
  // "This week": check again on Friday (today if it is Friday; next Friday at the weekend).
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
  const toFriday = (5 - dow + 7) % 7;
  const when = {
    today: { state: 'to do', plate_on: today, next_check_on: today },
    week: { state: 'to do', plate_on: null, next_check_on: addDays(today, toFriday) },
    later: { state: 'later', plate_on: null, next_check_on: addDays(today, 14) },
  }[add.when] || { state: 'inbox', plate_on: null, next_check_on: today };
  return {
    row: {
      title,
      area_id: area.id,
      action: add.action || null,
      owner_id: add.owner,
      space: person.space,
      source: 'page',
      ...when,
    },
  };
}
