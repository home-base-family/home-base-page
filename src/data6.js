// Stage 6 reads and answers (the weekly review and the garden), as the signed-in parent.
import { db, householdToday } from './data.js';
import { BUZZ_ON } from './config.js';
import { addDays } from './ui.js';

async function rpc(name, args) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw error;
  return data;
}
// With the buzz count of the last seven whole days (NT11). If it cannot be read, the review shows without it.
export async function loadReview() {
  const [data, buzz] = await Promise.all([rpc('review_page'),
    BUZZ_ON ? rpc('buzz_count', { p_from: addDays(householdToday(), -7) }).catch(() => null) : null]);
  return buzz ? { ...data, buzz } : data;
}
export const answerReview = (id, answer) => rpc('review_answer', { p_id: id, p_answer: answer });
export const undoReview = (id) => rpc('review_undo', { p_id: id });
export const lookAgainLater = (id, undo) => rpc('review_look_again', { p_id: id, p_undo: undo });
export const countReview = () => rpc('review_count');
export const loadGarden = () => rpc('garden_page');

// ---------- The time record (part C, separate) ----------
export async function timeStarted(id) {
  const { data, error } = await db.from('time_entries').select('started_at, finished_at').eq('item_id', id).maybeSingle();
  if (error) throw error;
  return data && !data.finished_at ? data.started_at : null;
}
export const timeStart = async (id) => (await rpc('time_start', { p_item: id })).started_at;
export const timeCancel = (id) => rpc('time_cancel', { p_item: id });
export const timeDone = (id) => rpc('time_done', { p_item: id });
export const timeAnswer = (id, size) => rpc('time_answer', { p_item: id, p_size: size });
export async function loadTime(which) {
  const now = householdToday().slice(0, 7);
  const [y, m] = now.split('-').map(Number);
  const last = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}`;
  const data = await rpc('time_month', { p_month: `${which === 'last' ? last : now}-01` });
  return { ...data, this_month: data.month.slice(0, 7) === now };
}
