// Small pieces every screen shares.
import { icon } from './icons.js';
import { divider } from './ornaments/divider.js';
import { medallion } from './ornaments/medallion.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// A readable, stable id piece from any name: "Money and admin" -> "money-and-admin".
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

const utc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

export function addDays(d, n) {
  return new Date(utc(d) + n * 86400000).toISOString().slice(0, 10);
}

// More than ten months away, before or after: without its year, Dec 28 of next year reads like yesterday (B201).
const FAR = (diff) => Math.abs(diff) > 300;

// 'YYYY-MM-DD' to "Today", "Yesterday", "Tomorrow" or "Wed, Dec 16".
export function day(d, today) {
  if (!d) return '';
  const diff = daysBetween(today, d);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', ...(FAR(diff) ? { year: 'numeric' } : {}) }).format(new Date(utc(d)));
}

// Short form for list rows (reference 3D): "Today", "Fri", "Next wk", "Jan 4"; far away "Dec 2027".
export function shortDay(d, today) {
  if (!d) return '';
  const diff = daysBetween(today, d);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff > 1 && diff < 7) return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(new Date(utc(d)));
  if (diff >= 7 && diff < 14) return 'Next wk';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', ...(FAR(diff) ? { year: 'numeric' } : { day: 'numeric' }) }).format(new Date(utc(d)));
}

export const isOpen = (i) => i.state !== 'done' && i.state !== 'dropped';
export const isOverdue = (i, today) => isOpen(i) && !!i.due_on && i.due_on < today;

// A screen's top: optional back button, optional small medallion, serif title,
// optional line under it, and the star divider.
export function header({ id, title, sub = '', back = '', withMedallion = false }) {
  return `
    ${back ? `<button class="back" id="${id}-back" type="button" data-back="1">${icon('back', { size: 22 })}<span>${esc(back)}</span></button>` : ''}
    <header class="screen-head${back ? '' : ' no-back'}">
      <div class="screen-title">
        ${withMedallion ? `<span class="screen-medallion">${medallion({ height: 56 })}</span>` : ''}
        <h1 id="${id}-title">${esc(title)}</h1>
      </div>
      ${sub ? `<p class="screen-sub">${esc(sub)}</p>` : ''}
    </header>
    <div class="divider">${divider()}</div>`;
}

// A plain state block (reference 3H): ornament, heading, line.
export function quietState(ornament, title, line = '') {
  return `<div class="state">${ornament}<h2>${title}</h2>${line ? `<p>${line}</p>` : ''}</div>`;
}
