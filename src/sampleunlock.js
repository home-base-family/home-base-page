// Made-up waits for the sample looks, kept in memory. The database does this for real (docs/drafts/unlocks/unlocks.sql).
export function sampleUnlock({ today, get, set, look }) {
  let n = 0; let waits = []; const now = () => new Date().toISOString();
  const change = (id, p) => set(id, p);
  const wait = (item, decision) => {
    const i = get(item); n += 1;
    waits.push({ id: n, item_id: item, waits_on: decision, ended_at: null, ended: null, after: null, before: { state: i.state, plate_on: i.plate_on } });
    change(item, { state: 'waiting on others', plate_on: null });
  };
  const free = (decision) => waits.filter((w) => w.waits_on === decision && !w.ended_at).forEach((w) => {
    change(w.item_id, { state: 'to do', plate_on: today, next_check_on: today });
    const d = get(decision);
    Object.assign(w, { ended_at: now(), ended: 'answered', after: { next_check_on: today }, decision: { title: d.title, state: d.state, close_note: d.close_note, closer: d.closer } });
  });
  const answer = (id, note) => { change(id, { state: 'done', close_note: note, closed_at: now(), closer: get(id).owner }); free(id); };
  wait('s8', 's16'); wait('s14', 's4');
  if (look === 'unlock-freed') answer('s16', 'Answered: yes.');
  return {
    waits: () => waits, wait: async (i, d) => wait(i, d), answer: async (id, note) => answer(id, note),
    stop: async (id) => { const w = waits.find((x) => x.item_id === id && !x.ended_at); Object.assign(w, { ended_at: now(), ended: 'stopped' }); change(id, w.before); },
  };
}
