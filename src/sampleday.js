// Made-up answers for the sample looks of Choosing the day, kept in memory. The question and the days are invented; this file is public.
import { addDays } from './ui.js';

export function sampleDay({ today, items, me, other }) {
  let n = 0; const changed = new Map(); const undo = new Map(); let picked = null;
  let choices = [];
  const now = (id) => changed.get(id) || items().find((i) => i.id === id);
  const name = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' });
  const week = () => {
    const monday = addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7)), days = [addDays(monday, 1), addDays(monday, 4)];
    return { question: today <= days[0] ? 'Which day is the car wash this week?' : null, days, day: picked, said: picked && `The car wash is ${name(picked)} this week.`, note: 'Car wash day this week' };
  };
  const move = { days: [1, 2, 3, 4, 5, 6, 7].map((k) => addDays(today, k)).filter((d) => ['Tuesday', 'Friday'].includes(name(d))), long: 'Move to Tuesday or Friday', short: 'Tue or Fri' };
  const view = () => {
    const on = items().map((i) => now(i.id)).filter((i) => i.owner_id === me.id && !['done', 'dropped'].includes(i.state)
      && !(i.state === 'later' && i.put_off_on === today) && !(i.back_on && today < i.back_on) && (i.plate_on <= today || i.due_on <= today) && (i.plate_on || i.due_on));
    const planned = on.reduce((a, i) => a + (i.usual_minutes || 0), 0);
    return { today, minutes: 45, planned, without_minutes: on.filter((i) => !i.usual_minutes).length, too_full: planned > 45, choices: [...choices], week: week(), move };
  };
  return {
    day: view,
    item: async (id) => { const i = now(id); changed.delete(id); return i; },   // the page holds it from here
    week: async (d) => { picked = d; return view(); },
    choose: async (i, choice, _t, to) => {
      const it = now(i.id);
      const back = choice === 'move' ? to : choice === 'late' ? addDays(today, 3) : choice === 'ask' ? addDays(today, 1) : null;
      n += 1; undo.set(n, it);
      changed.set(i.id, choice === 'give' ? { ...it, owner_id: other.id, owner: other.name } : back ? { ...it, state: 'later', back_on: back, plate_on: back } : it);
      choices = [...choices.filter((c) => c.item_id !== i.id), { id: n, item_id: i.id, choice, back_on: back, can_undo: true }];
      return { back_on: back, day: view() };
    },
    undo: async (id) => { const c = choices.find((x) => x.id === id); changed.set(c.item_id, undo.get(id)); choices = choices.filter((x) => x.id !== id); return view(); },
  };
}
