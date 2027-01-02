// The clean-up screen's made-up mode (?sample): the same four calls as logic.js's cleanupApi, kept in memory, so the
// look can be judged with nothing real and nothing saved. It follows the database draft's rules for one phone;
// scripts/carryover_screen_check.mjs runs the same taps against both and compares. The data is sample-data.js,
// written by scripts/carryover/sample/make_screen_sample.mjs from the made-up sample.
import { SEED } from './sample-data.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const refuse = (message, code = '23514') => Object.assign(new Error(message), { code });

export function sampleApi({ me = 'zainab', seed = SEED } = {}) {
  const s = copy(seed);                       // { day, areas: [{id, name}], rows: [...] } ; areas in their order
  const yes = new Map();                      // area id -> the fingerprint that was said yes to
  const who = new Map();
  const byId = (id) => s.rows.find((r) => r.id === id);
  const print = (area) => JSON.stringify(s.rows.filter((r) => r.area_id === area).map((r) => [r.id, r.pick, r.same_as, r.proposal, r.questions]));
  const approved = (area) => area !== null && yes.get(area) === print(area);
  const changed = (r) => JSON.stringify([r.pick, r.same_as, r.proposal, r.questions]) !== JSON.stringify([r.first.pick, r.first.same_as, r.first.proposal, r.first.questions]);
  const show = (r) => ({ ...copy({ ...r, area_id: undefined, history: undefined }), same_as_title: byId(r.same_as)?.title ?? null, same_as_place: byId(r.same_as)?.place ?? null,
    first_same_as_title: byId(r.first.same_as)?.title ?? null, first_same_as_place: byId(r.first.same_as)?.place ?? null,
    carried: false, settled: false, group: null, can_undo: (r.history ?? []).length > 0, changed: changed(r), changed_by: who.get(r.id) ?? null });
  const later = (f) => new Promise((ok, no) => { setTimeout(() => { try { ok(f()); } catch (e) { no(e); } }, 0); });
  return {
    areas: () => later(() => [...s.areas, { id: null, name: null }].map((a) => { const rows = s.rows.filter((r) => r.area_id === a.id);
      return { id: a.id, name: a.name, rows: rows.length, questions: rows.filter((r) => r.questions.length).length, approved: approved(a.id) }; }).filter((a) => a.rows)),
    sheet: (area) => later(() => ({ area_id: area, area: s.areas.find((a) => a.id === area)?.name ?? null, day: s.day, approved: approved(area),
      fingerprint: area === null ? null : print(area), grouping: false, rows: s.rows.filter((r) => r.area_id === area).map(show) })),
    decide: (id, ch) => later(() => {
      const r = byId(id);
      if (!r) throw refuse('No such row.', 'P0002');
      if ('version' in ch && ch.version !== r.version) throw refuse('This entry was changed on another phone. Nothing was changed here.', '40001');
      let { pick, same_as: same, area_id: area } = r; let prop = copy(r.proposal); let qs = copy(r.questions);
      const before = copy({ pick, same_as: same, area_id: area, proposal: prop, questions: qs }); let hist = r.history ?? [];
      if (ch.undo) {
        if (!hist.length) throw refuse('There is nothing to undo on this entry.');
        ({ pick, same_as: same, area_id: area } = hist.at(-1)); prop = copy(hist.at(-1).proposal); qs = copy(hist.at(-1).questions); hist = hist.slice(0, -1);
      } else if (ch.reset) {
        ({ pick, same_as: same, area_id: area } = r.first); prop = copy(r.first.proposal); qs = copy(r.first.questions);
      } else {
        for (const k of ['action', 'state', 'due_on', 'next_check_on', 'repeats', 'every']) if (k in ch) prop[k] = ch[k];
        if ('title' in ch) prop.title = String(ch.title).trim();
        if ('comment' in ch) { const c = String(ch.comment ?? '').trim(); if (c) prop.comment = c; else delete prop.comment; }
        if ('owner' in ch) { prop.owner = ch.owner; prop.space = ch.owner; }
        if ('area' in ch) {
          if (ch.area && !s.areas.some((a) => a.name === ch.area)) s.areas.push({ id: `area-${ch.area.toLowerCase().replaceAll(' ', '-')}`, name: ch.area });
          area = s.areas.find((a) => a.name === ch.area)?.id ?? null; prop.area = ch.area ?? null;
        }
        pick = ch.pick ?? ('same_as' in ch ? 'same' : pick);
        if ('same_as' in ch) same = ch.same_as;
        if (ch.answered === true) qs = [];
        else if (ch.answered) qs = qs.filter((q) => ![ch.answered].flat().includes(q.code));
      }
      if (pick === 'same') {
        const t = byId(same);
        if (!t || t.id === r.id || t.pick === 'same') throw refuse('Say which other row it is the same as.');
        if (s.rows.some((x) => x.same_as === r.id)) throw refuse('Another row is the same as this one. Change that one first.');
        area = t.area_id;
      } else same = null;
      if (pick !== 'carry' && !ch.reset && !ch.undo && ('pick' in ch || 'same_as' in ch)) qs = [];
      if (!ch.undo && JSON.stringify(before) !== JSON.stringify({ pick, same_as: same, area_id: area, proposal: prop, questions: qs })) hist = [...hist, before].slice(-30);
      const was = JSON.stringify([r.pick, r.same_as, r.area_id, r.proposal, r.questions]);
      Object.assign(r, { pick, same_as: same, area_id: area, proposal: prop, questions: qs, history: hist, version: r.version + 1 });
      for (const x of s.rows) if (x.same_as === r.id) x.area_id = area;
      if (was !== JSON.stringify([r.pick, r.same_as, r.area_id, r.proposal, r.questions])) who.set(r.id, me);
      return { id: r.id, pick, questions: qs.length, version: r.version, area_id: area };
    }),
    approve: (area, fingerprint) => later(() => {
      if (me !== 'zainab') throw refuse('Only Zainab approves the clean-up, signed in as herself.', '42501');
      const open = s.rows.filter((r) => r.area_id === area && r.questions.length).length;
      if (open) throw refuse(`${open} ${open === 1 ? 'question is' : 'questions are'} still to answer in this area.`);
      if (fingerprint !== print(area)) throw refuse('This list changed since you opened it. Open it again.');
      yes.set(area, fingerprint);
      return { approved: true };
    }),
  };
}
