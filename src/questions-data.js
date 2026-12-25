// The areas whose questions may show in Telegram, read and set as the signed-in parent. Read only when the screen opens.
import { db } from './data.js';

export async function loadQuestionAreas(areas) {
  const { data, error } = await db.from('household_settings').select('telegram_question_areas').single();
  if (error) throw error;
  const ids = data.telegram_question_areas;
  return ids && areas.filter((a) => ids.includes(a.id)).map((a) => a.name);
}

export async function saveQuestionAreas(names) {
  const { error } = await db.rpc('telegram_choose_question_areas', { p_areas: names });
  if (error) throw error;
}
