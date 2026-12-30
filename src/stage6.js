// Stage 6 screens under More: the weekly review and the garden. One small store, so app.js only routes to it.
// The reads come from data6.js, or from sample6.js in ?sample, which answer the same way.
import { renderReview, reviewWaits } from './review.js';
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
let gone = null;    // the screen of a parent who signed out: nothing is said about it any more
export function resetStage6(newSource = null) { gone = s; s = fresh(); source = newSource; }

// Before its migration is live, the database does not know the function yet.
const words = (err, ctx) => (err && (err.code === 'PGRST202' || err.code === '42883') ? 'This screen is not switched on&nbsp;yet.' : esc(ctx.plainError(err)));

// The number under More follows what is answered here.
const counted = (mine, ctx) => { if (mine.name === 'review' && mine !== gone) ctx.reviewCounted?.(reviewWaits(mine.data)); };

export async function openStage6(name, ctx, which = '') {
  const mine = s = { ...fresh(), name };
  ctx.render();
  try {
    source = source || await ctx.source();
    const data = await SCREENS[name].load(source, which);
    if (s !== mine) return;   // gone elsewhere, or signed out, meanwhile
    s.data = data;
    counted(mine, ctx);
  } catch (err) {
    if (s !== mine) return;
    s.failed = words(err, ctx); s.lost = !err?.code; s.which = which;
  }
  ctx.render();
}

// The connection is back, or may be: a screen that could not be read is read again by itself. Try again does it at once.
export async function rereadStage6(ctx) {
  const mine = s;
  if (!mine.lost || mine.rereading) return;
  mine.rereading = true;
  try {
    source = source || await ctx.source();
    const data = await SCREENS[mine.name].load(source, mine.which);
    Object.assign(mine, { data, failed: '', lost: false });
  } catch (err) { mine.failed = words(err, ctx); mine.lost = !err?.code; }
  mine.rereading = false;
  if (s === mine) ctx.render();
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

// Given up on: read the screen again to see whether the answer was saved.
function lookAgain(mine, ctx) {
  SCREENS[mine.name].load(source).then((now) => {
    if (mine.working) return;
    Object.assign(mine, { data: now, unclear: null, error: null });
    counted(mine, ctx);
    if (s === mine) ctx.render();
  }).catch(() => {   // not read yet: again, as long as it is on the screen
    clearTimeout(mine.again);
    if (s === mine && mine.unclear) mine.again = setTimeout(() => { if (s === mine && mine.unclear) lookAgain(mine, ctx); }, 15000);
  });
}

export async function clickStage6({ s6: what, id }, ctx) {
  if (what === 'again') { openStage6(id, ctx); return; }
  if (what === 'month') { openStage6('time', ctx, id); return; }
  if (what === 'area') { s.area = id; ctx.render(); return; }
  if (s.working) return;
  if (s.unclear?.id === id && s.unclear.what !== what) {
    s.error = { id, text: 'Home Base is still looking whether your last answer was saved. Try again in a moment.' };
    ctx.render(); lookAgain(s, ctx);
    return;
  }
  const mine = s;
  mine.working = id; mine.error = null;
  ctx.render();
  try {
    if (what === 'look' || what === 'unlook') {
      await source.lookAgainLater(id, what === 'unlook');
      mine.data.looks = mine.data.looks.map((x) => (x.id === id ? { ...x, again: what === 'look' } : x));
    } else if (what === 'undo') await source.undoReview(id); else await source.answerReview(id, what);
    mine.data.suggestions = mine.data.suggestions.map((x) => (x.id === id ? { ...x, answer: what === 'undo' ? null : what } : x));
    const x = mine.data.suggestions.find((y) => y.id === id);
    if (x && what !== 'keep') ctx.itemsChanged(x?.kind === 'later' ? '' : x?.item_id, what === 'agree');
    counted(mine, ctx);
  } catch (err) {
    mine.error = { id, text: refusal(err, ctx) };
    if (ctx.noAnswer(err)) { mine.unclear = { id, what }; if (mine !== gone && document.getElementById(`review-${id}`)) ctx.toast(mine.error.text, 'error'); setTimeout(() => lookAgain(mine, ctx), 20); }
    // Refused because it was answered already (another phone, or an answer that got lost): show it as it stands.
    if (what !== 'undo' && err && err.code === '23514') {
      const now = await SCREENS[mine.name].load(source).catch(() => null);
      if (now?.suggestions?.some((x) => x.id === id)) mine.data = now;
    }
  }
  mine.working = '';
  if (s === mine) ctx.render();
  if (mine.error && mine !== gone && !document.getElementById(`review-${id}`)) ctx.toast('Your last answer in the weekly review may not have been saved. Open the review to see.', 'error');
}
