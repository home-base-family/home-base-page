// Which areas may show Claude's questions in Telegram (More, Telegram). PROPOSAL for the parents, not approved.
// In quiet words: one list with rings to tick, one solid button. Health and Money are never on the list to tick; the
// database refuses them too. Data: household_settings.telegram_question_areas (docs/drafts/telegram-messages/style_a.sql):
//   null = every area but those two, [] = none, a list = only those areas and the groups inside them.
import { esc, header, slug } from './ui.js';
import { icon, AREA_ICON } from './icons.js';
import { areaTree } from './areas.js';

// Off: nobody has asked for it yet. Off means no row under Telegram and nothing asked of the database.
// Only the sample looks show it.
export const QUESTION_AREAS_ON = false;

const NEVER = ['Health and insurance', 'Money and admin'];
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
export function namesOf(list) {
  return list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

// The rows: every area in order. A group shows on its own only when it was picked without its area.
export function questionRows(areas, saved) {
  return areaTree(areas).flatMap((a) => {
    const never = NEVER.includes(a.name);
    const alone = never || !saved || saved.includes(a.name) ? [] : a.children.filter((c) => saved.includes(c.name));
    return [{ name: a.name, never, inside: a.children.map((c) => c.name) }, ...alone.map((c) => ({ name: c.name, never: false, inside: [] }))];
  });
}

const fresh = () => ({ saved: undefined, picked: [], working: false, failed: '', error: '' });
let s = fresh();
let source = null;
export function resetQuestions(newSource = null) { s = fresh(); source = newSource; }

const all = (areas) => questionRows(areas, null).filter((r) => !r.never).map((r) => r.name);

function take(mine, saved, areas) {
  mine.saved = saved;
  mine.picked = saved || all(areas);
}

export async function openQuestions(ctx) {
  const mine = s = fresh();
  ctx.render();
  try {
    source = source || await ctx.source();
    const saved = await source.loadQuestionAreas(ctx.areas());
    if (s !== mine) return;   // gone elsewhere, or signed out, meanwhile
    take(mine, saved, ctx.areas());
  } catch (err) {
    if (s !== mine) return;
    // Before its migration is live, the database does not know the setting yet.
    mine.failed = err && err.code === '42703' ? 'This screen is not switched on yet.' : ctx.plainError(err);
  }
  ctx.render();
}

export async function clickQuestions({ q: what, id }, ctx) {
  if (what === 'again') { openQuestions(ctx); return; }
  if (s.working || s.saved === undefined) return;
  const mine = s;
  mine.error = '';
  if (what === 'pick') {
    mine.picked = mine.picked.includes(id) ? mine.picked.filter((n) => n !== id) : [...mine.picked, id];
    ctx.render();
    globalThis.document?.getElementById(`q-${slug(id)}`)?.focus({ preventScroll: true });   // drawing again drops the keyboard's place
    return;
  }
  const next = what === 'every' ? null : questionRows(ctx.areas(), mine.saved).map((r) => r.name).filter((n) => mine.picked.includes(n));
  mine.working = true;
  ctx.render();
  try {
    await source.saveQuestionAreas(next);
    take(mine, next, ctx.areas());
    ctx.toast(next === null ? 'Saved. Every area but Health and Money may ask.' : 'Saved.');
  } catch (err) {
    mine.error = ctx.plainError(err, 'change');
  }
  mine.working = false;
  if (s === mine) ctx.render();
}

function row(r, picked, working) {
  const mark = icon(AREA_ICON[r.name] || 'areas', { size: 22 });
  const words = `<span class="q-name">${esc(r.name)}${r.inside.length && !r.never ? `<small>with ${esc(namesOf(r.inside))}</small>` : ''}</span>`;
  if (r.never) return `<li class="q-row is-never" id="q-${slug(r.name)}"><span class="q-icon">${mark}</span>${words}<span class="q-never">Never</span></li>`;
  return `<li><button class="q-row" id="q-${slug(r.name)}" type="button" data-q="pick" data-id="${esc(r.name)}"
    aria-pressed="${picked.includes(r.name)}"${working ? ' disabled' : ''}><span class="q-icon">${mark}</span>${words}<span class="q-ring" aria-hidden="true"></span></button></li>`;
}

export function renderQuestions({ areas, back }) {
  const head = header({ id: 'questions', title: 'Questions', back });
  if (s.failed) return `${head}<p class="run-line" id="q-failed" role="alert">${esc(s.failed)}</p><button class="btn-secondary btn-wide" id="q-again" type="button" data-q="again">Try again</button>`;
  if (s.saved === undefined) return `${head}<p class="run-sub" id="q-loading" aria-busy="true">Reading what is set.</p>`;
  const rows = questionRows(areas, s.saved);
  const now = rows.map((r) => r.name).filter((n) => s.picked.includes(n));
  const before = s.saved || all(areas);
  const line = now.length
    ? `${namesOf(now)} may ask. Anything else is announced without its question, and you answer in the app.`
    : 'No area may ask. Items are still announced, without a question, and you answer in the app.';
  return `${head}
    <p class="run-line" id="q-intro">Tick the areas where Claude may put a question’s words in the family group.</p>
    <ul class="q-list" id="q-list">${rows.map((r) => row(r, s.picked, s.working)).join('')}</ul>
    <p class="run-sub" id="q-line" aria-live="polite">${esc(line)}</p>
    ${s.error ? `<p class="field-error" id="q-error" role="alert">${esc(s.error)}</p>` : ''}
    <button class="btn-primary btn-wide" id="q-save" type="button" data-q="save" ${s.working || same(now, before) ? 'disabled' : ''}>${s.working ? 'Saving' : 'Save these areas'}</button>
    ${s.saved ? `<button class="btn-text q-word" id="q-every" type="button" data-q="every" ${s.working ? 'disabled' : ''}>Allow every area again</button>` : ''}`;
}

// The way in, on the Telegram screen.
export const questionsLink = () => (QUESTION_AREAS_ON
  ? '<button class="btn-text q-word" id="tg-questions" type="button" data-go="telegram-areas">Pick which areas may ask questions</button>' : '');

// In ?sample: nothing is read or saved anywhere.
export function sampleQuestions(look) {
  let saved = look === 'telegram-areas-picked' ? ['Kids', 'Home'] : null;
  return { loadQuestionAreas: async () => saved, saveQuestionAreas: async (names) => { saved = names; } };
}
