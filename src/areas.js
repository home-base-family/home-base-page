// Areas (reference 2B) and one area opened (reference 3D).
import { icon, AREA_ICON } from './icons.js';
import { ACTION_LABEL } from './today.js';
import { emptyOrnament } from './ornaments/empty.js';
import { esc, slug, header, shortDay, isOverdue, quietState } from './ui.js';

// Top-level areas in order, each with its child areas (Cleaning inside Home).
export function areaTree(areas) {
  const top = areas.filter((a) => !a.parent_area_id).sort((a, b) => a.sort_order - b.sort_order);
  return top.map((a) => ({
    ...a,
    children: areas.filter((c) => c.parent_area_id === a.id).sort((x, y) => x.sort_order - y.sort_order),
  }));
}

export function renderAreas({ areas, items }) {
  const rows = areaTree(areas).map((a) => {
    const names = [a.name, ...a.children.map((c) => c.name)];
    const n = items.filter((i) => names.includes(i.area)).length;
    return `
      <button class="area-row${n ? '' : ' is-empty'}" id="area-${slug(a.name)}" type="button" data-area="${esc(a.name)}">
        <span class="area-icon">${icon(AREA_ICON[a.first_name || a.name] || 'areas', { size: 26 })}</span>
        <span class="area-name">${esc(a.name)}</span>
        <span class="count${n ? '' : ' is-zero'}" aria-label="${n} open">${n}</span>
      </button>`;
  }).join('');
  return `${header({ id: 'areas', title: 'Areas', withMedallion: true })}
    <div class="area-list">${rows}</div>`;
}

// Action groups in the order of the seven tags, then anything with no action.
const GROUPS = [
  ['reply', 'Reply'], ['call', 'Call'], ['buy', 'Buy'], ['decide', 'Decide'], ['sign or pay', 'Sign or pay'],
  ['in person', 'In person'], ['waiting on someone', 'Waiting on someone'], [null, 'No action yet'],
];

// meId: when given, an item owned by the other parent carries their name.
export function listRow(item, today, idPrefix = 'row', meId = '') {
  const whose = meId && item.owner && item.owner_id !== meId
    ? `<span class="tag tag-sand row-owner">${esc(item.owner)}</span>` : '';
  const waiting = item.action === 'waiting on someone' || item.state === 'waiting on others';
  const when = isOverdue(item, today)
    ? '<span class="tag tag-overdue">Overdue</span>'
    : `<span class="row-when">${esc(shortDay(item.due_on || item.next_check_on, today))}</span>`;
  return `
    <button class="list-row${waiting ? ' is-waiting' : ''}" id="${idPrefix}-${esc(item.id)}" type="button" data-item="${esc(item.id)}">
      <span class="row-title">${esc(item.title)}</span>${whose}${when}
    </button>`;
}

function grouped(items, today, meId) {
  return GROUPS.map(([action, label]) => {
    const g = items.filter((i) => (i.action || null) === action)
      .sort((a, b) => (a.due_on || a.next_check_on || '9').localeCompare(b.due_on || b.next_check_on || '9'));
    if (!g.length) return '';
    return `<section class="group"><h2 class="group-title">${label}</h2>${g.map((i) => listRow(i, today, 'row', meId)).join('')}</section>`;
  }).join('');
}

export function renderArea({ area, areas, items, chip, today, meId = '' }) {
  const children = areas.filter((c) => c.parent_area_id === area.id);
  const own = items.filter((i) => i.area === area.name);
  const kids = children.map((c) => ({ c, items: items.filter((i) => i.area === c.name) }));
  const all = [...own, ...kids.flatMap((k) => k.items)];
  const whoms = [...new Set(all.map((i) => i.for_whom).filter(Boolean))].sort();
  const pick = (list) => (chip ? list.filter((i) => i.for_whom === chip) : list);
  const chips = whoms.length ? `
    <div class="chips" role="group" aria-label="Show">
      <button class="chip" id="area-chip-all" type="button" data-whom="" aria-pressed="${!chip}">All</button>
      ${whoms.map((w) => `<button class="chip" id="area-chip-${slug(w)}" type="button" data-whom="${esc(w)}" aria-pressed="${chip === w}">${esc(w)}</button>`).join('')}
    </div>` : '';
  const body = all.length
    ? `${grouped(pick(own), today, meId)}${kids.map((k) => (pick(k.items).length
      ? `<section class="subarea" id="subarea-${slug(k.c.name)}"><h2 class="subarea-title">${icon(AREA_ICON[k.c.first_name || k.c.name] || 'areas', { size: 24 })}${esc(k.c.name)}</h2>${grouped(pick(k.items), today, meId)}</section>`
      : '')).join('')}`
    : quietState(emptyOrnament(), `Nothing open in ${esc(area.name)}.`);
  return `${header({ id: 'area', title: area.name, back: 'Areas', withMedallion: true })}${chips}<div class="groups">${body}</div>`;
}
