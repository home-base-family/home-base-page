// Stage 6 screens under More: the weekly review and the garden. One small store, so app.js only routes to it.
// The reads come from data6.js, or from sample6.js in ?sample, which answer the same way.
import { renderReview } from './review.js';
import { renderGarden } from './garden.js';
import { renderTime } from './time.js';
import { esc, header, quietState } from './ui.js';
import { emptyOrnament } from './ornaments/empty.js';

const SCREENS = {
  review: { title: 'Weekly review', load: (src) => src.loadReview(), render: renderReview },
  garden: { title: 'Your garden', load: (src) => src.loadGarden(), render: renderGarden },
  time: { title: 'Your time this month', load: (src, which) => src.loadTime(which), render: renderTime },   // part C, separate
};
export const isStage6 = (name) => Object.hasOwn(SCREENS, name);

const fresh = () => ({ name: '', data: null, failed: '', area: '', working: '', error: null });
let s = fresh();
let source = null;
export function resetStage6(newSource = null) { s = fresh(); source = newSource; }

// Before its migration is live, the database does not know the function yet.
const words = (err, ctx) => (err && (err.code === 'PGRST202' || err.code === '42883') ? 'This screen is not switched on&nbsp;yet.' : esc(ctx.plainError(err)));

export async function openStage6(name, ctx, which = '') {
  const mine = s = { ...fresh(), name };
  ctx.render();
  try {
    source = source || await ctx.source();
    const data = await SCREENS[name].load(source, which);
    if (s !== mine) return;   // gone elsewhere, or signed out, meanwhile
    s.data = data;
  } catch (err) {
    if (s !== mine) return;
    s.failed = words(err, ctx);
  }
  ctx.render();
}

export function renderStage6(name, { today, back }) {
  const { title, render } = SCREENS[name];
  if (s.name === name && s.data) return render({ ...s, today, back });
  if (s.name === name && s.failed) {
    return `<div id="${name}">${header({ id: name, title, back })}${quietState(emptyOrnament(), s.failed)}
      <button class="btn-secondary btn-wide" id="${name}-again" type="button" data-s6="again" data-id="${name}">Try again</button></div>`;
  }
  return `<div id="${name}">${header({ id: name, title, back })}<div class="cards" aria-busy="true" aria-label="Loading">${'<div class="skeleton"><span></span><span></span><span></span></div>'.repeat(2)}</div></div>`;
}

// The database's own refusals here are plain sentences for the parent (weekly-review.sql), so they are shown as they are.
const refusal = (err, ctx) => (err && err.code === '23514' && err.message ? err.message : ctx.plainError(err, 'change'));

export async function clickStage6({ s6: what, id }, ctx) {
  if (what === 'again') { openStage6(id, ctx); return; }
  if (what === 'month') { openStage6('time', ctx, id); return; }
  if (what === 'area') { s.area = id; ctx.render(); return; }
  if (s.working) return;
  const mine = s;
  mine.working = id; mine.error = null;
  ctx.render();
  try {
    if (what === 'undo') await source.undoReview(id); else await source.answerReview(id, what);
    mine.data.suggestions = mine.data.suggestions.map((x) => (x.id === id ? { ...x, answer: what === 'undo' ? null : what } : x));
    const x = mine.data.suggestions.find((y) => y.id === id);
    if (what !== 'keep') ctx.itemsChanged(x?.kind === 'later' ? '' : x?.item_id, what === 'agree');
  } catch (err) {
    mine.error = { id, text: refusal(err, ctx) };
    // Refused because it was answered already (another phone, or an answer that got lost): show it as it stands.
    if (what !== 'undo' && err && err.code === '23514') {
      const now = await SCREENS[mine.name].load(source).catch(() => null);
      if (now?.suggestions?.some((x) => x.id === id)) mine.data = now;
    }
  }
  mine.working = '';
  if (s === mine) ctx.render();
}
