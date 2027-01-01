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
// The garden game (gardengame.js): one of its eleven functions. A refusal comes back in the game's own plain words.
export async function gardenCall(name, args) {
  if (!/^garden_(page|water|water_all|plant|clear|buy_seed|buy_water|gift|count_day|set_list|set_away)$/.test(name)) throw new Error('Not a garden call.');
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.code === 'P0001' ? error.message : /Failed to fetch|NetworkError|Load failed/i.test(error.message || '') ? 'No connection. Try again in a moment.' : (error.message || 'That did not go through.'));
  return data;
}

// A long task, block by block (blocks.js).
export const blocksOf = (id) => rpc('garden_blocks_of', { p_item: id });
export const block = (id, undo) => rpc('garden_block', { p_item: id, p_undo: undo });

// ---------- Your time ----------
export async function loadTime(which) {
  const now = householdToday().slice(0, 7);
  const [y, m] = now.split('-').map(Number);
  const last = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}`;
  const data = await rpc('time_month', { p_month: `${which === 'last' ? last : now}-01` });
  return { ...data, this_month: data.month.slice(0, 7) === now };
}
