// The clean-up screen (leaving ClickUp, G5): what each choice means, and the loading and saving. No look, no page
// here: view.js draws it. Nothing is shown as chosen until the database has saved it.
// PROPOSAL, not linked into the app yet. The database side is docs/drafts/leaving-clickup/migration-carry-over.sql.
import { sensitiveNumberKind, sensitiveMessage } from '../sensitive.js';

export const NAME = { zainab: 'Zainab', hussain: 'Hussain' };
const KEEP_OR_CLOSE = ['old date', 'match closed', 'done already'];        // questions that Keep it or Close it answers
const utc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const addDays = (d, n) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
export const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d ?? '') && new Date(utc(d)).toISOString().slice(0, 10) === d;
export const niceDay = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(utc(d)));
const otherOf = (row) => (row.proposal.owner === 'zainab' ? 'hussain' : 'zainab');

// Where a row sits on the sheet. By Claude's first pick, so a card never jumps while a parent works down the page.
export function kindOf(row) {
  if (row.first.questions.length) return 'ask';
  if (row.first.pick === 'carry' && /(^|; )between two areas: /.test(row.why ?? '')) return 'pick';   // Claude chose the area: to glance at
  return { close: 'close', same: 'two', have: 'have' }[row.first.pick] ?? 'over';
}
export const isOpen = (row) => row.questions.length > 0;
// The two areas Claude chose between, for an entry whose list said one and whose words another: [chosen, the list's].
export const pickedAreas = (row) => { const m = /(?:^|; )between two areas: (.+?) by its words, (.+?) by its list(?:;|$)/.exec(row.why ?? ''); return m ? [m[1], m[2]] : []; };

const SAY = { carry: 'Keep it', close: 'Close it', same: 'Join together', different: 'Keep both', once: 'Just once', repeats: 'Another rhythm', week: 'Every week', 'two weeks': 'Every two weeks', month: 'Every month', 'two months': 'Every two months', quarter: 'Every three months', 'half year': 'Every half year', year: 'Every year', zainab: 'Zainab', hussain: 'Hussain' };

// Which answer a question already has, read from the row as it is saved (so it is the same on every phone).
function answerOf(row, q) {
  if (row.questions.some((x) => x.code === q.code)) return null;
  const p = row.proposal;
  switch (q.code) {
    case 'two areas': case 'no area': return row.pick === 'carry' ? p.area : null;
    case 'owner': return row.pick === 'carry' ? p.owner : null;
    case 'repeats': return row.pick !== 'carry' || p.repeats === undefined ? null : p.repeats ? (p.every ?? 'repeats') : 'once';
    case 'near match': return row.pick === 'same' ? 'same' : row.pick === 'carry' ? 'different' : null;
    case 'in home base': return row.pick === 'have' ? 'same' : row.pick === 'carry' ? 'different' : null;
    default: return row.pick === 'close' ? 'close' : row.pick === 'carry' ? 'carry' : null;
  }
}

// Everything that can be chosen on one row: { questions: [{ask, options}], main: [], more: [], later: [days] }.
// Each option: { id, label, on }. The ids go to patchFor.
export function choicesOf(row, { day }) {
  if (row.settled) return { questions: [], main: [], more: [], later: [] };
  const kind = kindOf(row);
  const questions = row.asked.map((q, i) => {
    const on = answerOf(row, q);
    const options = q.options.filter((o) => !(q.code === 'near match' && o === 'same' && !q.other_id))
      .map((o) => ({ id: `q:${i}:${o}`, label: SAY[o] ?? o, on: on === o }));
    return { code: q.code, ask: q.ask, options };
  });
  const main = kind === 'close' ? [{ id: 'close', label: SAY.close, on: row.pick === 'close' }, { id: 'carry', label: SAY.carry, on: row.pick === 'carry' }]
    : kind === 'two' ? [{ id: 'same', label: SAY.same, on: row.pick === 'same' }, { id: 'different', label: SAY.different, on: row.pick === 'carry' }]
      : kind === 'pick' ? pickedAreas(row).map((a) => ({ id: `area:${a}`, label: a, on: row.pick === 'carry' && row.proposal.area === a })) : [];
  const more = [];
  if (kind === 'two' || kind === 'have') return { questions, main, more, later: [] };
  const asksKeep = row.asked.some((q) => KEEP_OR_CLOSE.includes(q.code));
  if (kind !== 'close' && !asksKeep) more.push({ id: 'close', label: SAY.close, on: row.pick === 'close' });
  if (row.proposal.area) more.push({ id: 'unsure', label: 'Not sure', on: false });
  more.push({ id: 'give', label: `Give to ${NAME[otherOf(row)]}`, on: false });
  return { questions, main, more, later: [{ day: addDays(day, 30), label: 'In a month' }, { day: addDays(day, 91), label: 'In 3 months' }] };
}

// Why a choice cannot be sent, in plain words; '' when it can.
export function refusal(row, id, value, { day }) {
  if (id === 'later' && (!isDay(value) || value <= day)) return 'Choose a day after today.';
  if (id === 'word') {
    const t = String(value ?? '').trim();
    if (!t) return 'Write the new wording first.';
    if (t.length > 300) return 'Keep the wording under 300 letters.';
    const kind = sensitiveNumberKind(t);
    if (kind) return sensitiveMessage(kind);
  }
  if (id === 'comment') {
    const t = String(value ?? '').trim();
    if (t.length > 1000) return 'Keep the comment under 1000 letters.';
    if (t === (row.proposal.comment ?? '')) return t ? 'That comment is already saved.' : 'Write the comment first.';
    const kind = sensitiveNumberKind(t);
    if (kind) return sensitiveMessage(kind);
  }
  return '';
}

// One choice as the change the database is asked to make. Always carries the version the phone was showing.
export function patchFor(row, id, value, { day }) {
  const v = { version: row.version };
  const open = (codes) => row.questions.map((q) => q.code).filter((c) => codes.includes(c));
  switch (id) {
    case 'undo': return { ...v, undo: true };          // one step back, to what it was before the last change
    case 'carry': case 'different': return { ...v, pick: 'carry' };
    case 'close': return { ...v, pick: 'close' };
    case 'same': return { ...v, pick: 'same', same_as: row.first.same_as };
    case 'later': return { ...v, pick: 'carry', state: 'later', due_on: null, next_check_on: value, answered: open(KEEP_OR_CLOSE) };
    case 'unsure': return { ...v, pick: 'carry', next_check_on: addDays(day, 7), answered: true };
    case 'give': return { ...v, owner: otherOf(row) };
    case 'word': return { ...v, title: String(value).trim() };
    case 'comment': return { ...v, comment: String(value ?? '').trim() };
    default:
  }
  if (String(id).startsWith('area:')) {   // the other of the two areas Claude chose between
    if (!pickedAreas(row).includes(id.slice(5))) throw new Error('That is not one of the choices.');
    return { ...v, pick: 'carry', area: id.slice(5) };
  }
  const m = /^q:(\d+):(.+)$/.exec(id);
  const q = m && row.asked[Number(m[1])];
  if (!q || !q.options.includes(m[2])) throw new Error('That is not one of the choices.');
  const o = m[2];
  switch (q.code) {
    case 'two areas': case 'no area': return { ...v, pick: 'carry', area: o, answered: q.code };
    case 'owner': return { ...v, pick: 'carry', owner: o, answered: q.code };
    case 'repeats': return q.options.length === 2 ? { ...v, pick: 'carry', repeats: o === 'repeats', answered: q.code }   // a list loaded before the rhythms were offered
      : { ...v, pick: 'carry', repeats: o !== 'once', ...(o !== 'once' && o !== 'repeats' ? { every: o } : row.proposal.every ? { every: null } : {}), answered: q.code };
    case 'near match': return o === 'same' ? { ...v, pick: 'same', same_as: q.other_id } : { ...v, pick: 'carry', answered: q.code };
    case 'in home base': return o === 'same' ? { ...v, pick: 'have', item: q.item } : { ...v, pick: 'carry', answered: q.code };
    default: return o === 'close' ? { ...v, pick: 'close' } : { ...v, pick: 'carry', answered: q.code };
  }
}

// What will happen to a changed row, in a few words. '' when it is as Claude first picked it.
export function resultOf(row) {
  if (row.carried) return 'In Home Base now';
  if (!row.changed) return '';
  const f = row.first; const p = row.proposal; const t = [];
  // A comment alone on an entry that is otherwise as Claude picked it: say only that.
  // Still waiting for its answer: say what was added, never what will happen to it.
  if (isOpen(row) && row.pick === f.pick) {
    if (p.owner !== f.proposal.owner) t.push(`Goes to ${NAME[p.owner]}`);
    if (p.title !== f.proposal.title) t.push(`New wording: ${p.title}`);
    if (p.comment) t.push('Comment added');
    return t.join('. ');
  }
  const only = p.comment && row.pick === f.pick && JSON.stringify({ ...p, comment: undefined }) === JSON.stringify(f.proposal) && row.questions.length === f.questions.length;
  if (only) return 'Comment added';
  const noted = p.comment ? '. Comment added' : '';
  if (row.pick === 'close') return `Will be closed, not deleted${noted}`;
  if (row.pick === 'same') return `Will be joined into one${noted}`;
  if (row.pick === 'have') return `Already in Home Base, so nothing is added${noted}`;
  t.push(f.pick === 'same' ? 'Both will come over' : 'Comes over');
  if (p.area !== f.proposal.area && p.area) t.push(`In ${p.area}`);
  if (p.state === 'later' && p.next_check_on !== f.proposal.next_check_on) t.push(`Put away until ${niceDay(p.next_check_on)}`);
  else if (p.next_check_on !== f.proposal.next_check_on) t.push(`Looked at again on ${niceDay(p.next_check_on)}`);
  if (p.due_on !== f.proposal.due_on && p.due_on) t.push(`Due ${niceDay(p.due_on)}`);
  if (p.owner !== f.proposal.owner) t.push(`Goes to ${NAME[p.owner]}`);
  if (p.title !== f.proposal.title) t.push(`New wording: ${p.title}`);
  if (p.repeats === true) t.push(p.every ? `Repeats ${SAY[p.every].toLowerCase()}` : 'It repeats; comes over once, with a note');
  if (p.comment) t.push('Comment added');
  return t.join('. ');
}

export function countsOf(sheet) {
  const n = { rows: sheet.rows.length, open: 0, over: 0, closed: 0, joined: 0, here: 0 };
  for (const r of sheet.rows) {
    if (isOpen(r)) n.open += 1;
    n[{ close: 'closed', same: 'joined', have: 'here' }[r.pick] ?? 'over'] += 1;
  }
  return n;
}

// DRAFT (one at a time): the next entry still waiting for an answer, in the sheet's own order, leaving out the
// ones that were skipped. Nothing new is saved or sent: it only decides which card is shown.
export function quickOf(sheet, skipped = []) {
  const open = (sheet?.rows ?? []).filter((r) => !r.settled && isOpen(r));
  const todo = open.filter((r) => !skipped.includes(r.id));
  return { row: todo[0] ?? null, left: open.length, skipped: open.length - todo.length };
}

// ---- talking to the database: four calls, nothing else ----
// A call that has no answer after `timeout` counts as a lost connection, so the screen never waits for ever.
// DRAFT, shown only when the database says grouping is switched on (sheet.grouping). Entries on one list that are
// waiting on the very same question, three or more of them, so one answer can cover them all. Questions about
// another entry (a near match, already in Home Base, a match that is closed) are never grouped. Nor is "which area"
// for an entry with no area: that question reads the same on every such entry, but each one needs its own answer
// (one tap would send many unrelated entries to one area).
const ALONE = ['near match', 'in home base', 'match closed', 'no area', 'done already', 'in money'];   // the last two: asked later, about one task or bill in Home Base (move_doubles.sql)
// "Its date passed on <day>. Still needed?" reads differently on every entry only because of the day, so those are one
// group per list, and each entry in the group carries its own day beside it (`said`).
// `out`: ids a parent took out of their group before answering; they are left to be answered one by one.
const PASSED = /^Its date passed on (.+)\. Still needed\?$/;
export function groupsOf(sheet, out = []) {
  if (!sheet?.grouping) return [];
  const by = new Map(); const left = new Set(out);
  for (const row of sheet.rows) {
    if (row.settled || !isOpen(row)) continue;
    const i = row.asked.findIndex((q) => row.questions.some((o) => o.code === q.code));
    const q = row.asked[i];
    if (!q || ALONE.includes(q.code)) continue;
    const day = q.code === 'old date' ? PASSED.exec(q.ask)?.[1] : null;
    const key = JSON.stringify(day ? [q.code, q.options] : [q.code, q.ask, q.options]);
    if (!by.has(key)) by.set(key, { key, code: q.code, ask: day ? 'Their dates have passed. Still needed?' : q.ask, options: q.options.map((o) => ({ value: o, label: SAY[o] ?? o })), rows: [], out: [] });
    const entry = { id: row.id, version: row.version, choice: `q:${i}:`, title: row.proposal?.title ?? row.title ?? '', said: day ? `passed on ${day}` : '' };
    by.get(key)[left.has(row.id) ? 'out' : 'rows'].push(entry);
  }
  // A group is three or more entries; with some taken out it stays while two are left (one answer for one entry is no group).
  return [...by.values()].filter((g) => g.rows.length + g.out.length >= 3 && g.rows.length >= 2);
}

export function cleanupApi(db, { timeout = 15000 } = {}) {
  const call = async (name, args) => {
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new TypeError('timed out')), timeout); });
    try {
      const { data, error } = await Promise.race([db.rpc(name, args), late]);
      if (error) throw error;
      return data;
    } finally { clearTimeout(timer); }
  };
  return {
    areas: () => call('transfer_areas'),
    sheet: (area) => call('transfer_sheet', { p_area: area }),
    decide: (row, changes) => call('transfer_decide', { p_row: row, p_changes: changes }),
    approve: (area, fingerprint) => call('transfer_approve', { p_area: area, p_fingerprint: fingerprint }),
    decideMany: (rows, changes) => call('transfer_decide_many', { p_rows: rows, p_changes: changes }),
    undoGroup: (group) => call('transfer_undo_group', { p_group: group }),
    // DRAFT (B195, the final yes). The third needs carry-over-final-yes.sql.
    balance: () => call('transfer_balance'),
    signOff: (fingerprint) => call('transfer_sign_off', { p_fingerprint: fingerprint }),
    takeYesBack: (fingerprint) => call('transfer_take_yes_back', { p_fingerprint: fingerprint }),
  };
}

export function errorKind(e) {
  const msg = String(e?.message ?? e ?? ''); const code = String(e?.code ?? '');
  if (code === '40001' || /another phone/i.test(msg)) return 'other phone';
  if (/changed since/i.test(msg)) return 'list changed';
  if (code === 'PGRST202' || code === '42883' || /could not find the function|does not exist/i.test(msg)) return 'not ready';
  if (code === '42501' || /only a signed-in parent|permission denied/i.test(msg)) return 'not allowed';
  if (code === '23514' || code === 'P0002' || code === '22P02') return 'refused';
  if (e instanceof TypeError || !code || /fetch|network|load failed|timed? ?out/i.test(msg)) return 'no connection';
  return 'refused';
}
const WORDS = {
  // Nothing was sent, a list was only being read: it could not be loaded, and nothing is said about saving.
  'no connection': 'Home Base can’t reach the internet right now. Try again in a moment.',
  // Something was sent and no answer came: it may have arrived. The same words as the rest of the page (plainError in data.js).
  'no answer': 'No answer yet, so it may or may not be saved.',
  // Sent, no answer, and read again since: what is saved now does not hold it.
  'not saved': 'Home Base can’t reach the internet right now. This is not saved yet.',
  'other phone': 'This entry was changed on another phone. It now shows the newest choice, and yours was not saved.',
  'list changed': 'This list changed since you opened it. Look at it again, then say yes.',
  'not ready': 'The clean-up is not set up yet.',
  'not allowed': 'Home Base would not allow that. Sign in again and retry.',
};
// The database's own sentences are written for the parents, so a refusal is shown as it is.
const wordsFor = (e) => WORDS[errorKind(e)] ?? (/^[A-Z][^{}<>]{5,200}$/.test(String(e?.message ?? '')) ? e.message : 'That was not saved. Try again.');

// ---- the screen's state and moves ----
export function createCleanup({ api, me, onChange = () => {} }) {
  const s = { view: 'loading', areas: [], sheet: null, busy: null, error: '', note: '', rowError: null, pending: null, behind: false, together: null, left: [], quick: null, me, balance: null, finalNote: '', finalProblem: false };
  const set = (o) => { Object.assign(s, o); onChange(s); };
  const areaName = (id) => s.areas.find((a) => a.id === id)?.name ?? 'No area yet';

  async function start() {
    set({ view: 'loading', error: '', note: '', sheet: null, pending: null, rowError: null, quick: null });
    try { set({ areas: await api.areas(), view: 'areas' }); } catch (e) { set({ view: 'stopped', error: wordsFor(e), stopped: errorKind(e) }); return; }
    set({ balance: await balanceNow(), finalNote: '', finalProblem: false });
  }
  // DRAFT (B195). Where the move stands, for the final yes. Null when it cannot be read: the section is then not shown.
  async function balanceNow() { try { return api.balance ? await api.balance() : null; } catch { return null; } }
  // The signed-in parent's own yes, or taking it back. The database decides whether it may be given, and for whom.
  async function finalSay(yes) {
    const b = s.balance;
    if (s.busy || s.view !== 'areas' || !b?.balanced || !b.fingerprint || !(yes ? api.signOff : api.takeYesBack)) return false;
    if ((b.said_yes ?? []).includes(me.space) === yes) return false;
    set({ busy: 'final', finalNote: '', finalProblem: false });
    let failed = null;
    try { await (yes ? api.signOff(b.fingerprint) : api.takeYesBack(b.fingerprint)); } catch (e) { failed = e; }
    const fresh = await balanceNow();
    let areas = s.areas; try { areas = await api.areas(); } catch { /* the list of areas stays as it was shown */ }
    // Only a lost connection leaves it open whether the request arrived: then what is saved now decides. A refusal is a refusal.
    const done = failed && errorKind(failed) !== 'no connection' ? false : fresh ? (fresh.said_yes ?? []).includes(me.space) === yes && fresh.fingerprint === b.fingerprint : false;
    const stands = !!fresh?.balanced && (fresh.said_yes ?? []).includes(me.space);   // B198: a new read can land between the yes and this look
    set({ busy: null, areas, balance: fresh ?? (failed ? b : null),
      finalProblem: (!!failed && !done) || (yes && !!fresh && !stands),
      finalNote: failed && !done ? (errorKind(failed) === 'list changed' ? 'The list changed since you opened this. Look at it again, then say yes.' : errorKind(failed) === 'no connection' ? WORDS[fresh ? 'not saved' : 'no answer'] : wordsFor(failed))
        : !fresh ? 'Saved. The page could not be refreshed, so it may show an older state for a moment.' : !yes ? 'Your yes is taken back.' : stands ? 'Your yes is saved.'
        : `Your yes was saved, but the list changed at the same moment, so it does not count for the list as it is now. ${fresh.balanced ? 'Look at it again, then say yes.' : 'You are asked again here once the counts match.'}` });
    return !failed || done;
  }
  async function open(areaId) {
    if (s.busy) return false;
    set({ busy: 'open', error: '', note: '', together: null, left: [], quick: null });
    // The parents' answer of Dec 28: a list with more than one open question opens straight into one question at a time.
    try { const sheet = await api.sheet(areaId); set({ sheet, view: 'sheet', busy: null, behind: false, quick: quickOf(sheet).left > 1 ? { skipped: [], last: null } : null }); return true; } catch (e) { set({ busy: null, error: wordsFor(e) }); return false; }
  }
  // The sheet and the list of areas as they are saved now. False when they could not be read.
  async function reread() {
    try {
      const sheet = await api.sheet(s.sheet.area_id); const areas = await api.areas();
      Object.assign(s, { sheet, areas, behind: false }); return true;
    } catch { s.behind = true; return false; }
  }
  async function send(p) {
    set({ busy: p.row ?? 'yes', error: '', note: '', rowError: null, pending: null, together: null });
    const wasApproved = s.sheet.approved; let answer;
    try {
      answer = p.row ? await api.decide(p.row, p.patch) : await api.approve(s.sheet.area_id, p.fingerprint);
    } catch (e) {
      const kind = errorKind(e);
      // The request may or may not have arrived. Keep it, and find out before sending it again (retry).
      if (kind === 'no connection') { set({ busy: null, pending: p, error: WORDS['no answer'] }); return false; }
      await reread();
      set({ busy: null, ...(kind === 'other phone' || kind === 'list changed' ? { note: WORDS[kind] } : { error: wordsFor(e) }) });
      return false;
    }
    const fresh = await reread();
    let note = '';
    if (!fresh) note = 'Saved. The page could not be refreshed, so it may show an older state for a moment.';
    else if (p.row && !s.sheet.rows.some((r) => r.id === p.row)) note = `Moved to ${areaName(answer?.area_id ?? null)}.`;
    else if (wasApproved && !s.sheet.approved) note = 'That change undid the yes for this area. Say yes again when you are ready.';
    set({ busy: null, note });
    return true;
  }
  async function choose(rowId, id, value) {
    if (s.busy || s.pending || s.view !== 'sheet') return false;
    // The last refresh failed, so the page may be behind: read first, and choose on what is really saved.
    if (s.behind) {
      set({ busy: rowId, error: '', note: '' });
      const fresh = await reread();
      set({ busy: null, ...(fresh ? {} : { error: WORDS['no connection'] }) });
      if (!fresh) return false;
    }
    const row = s.sheet.rows.find((r) => r.id === rowId);
    if (!row || row.settled) return false;
    const ctx = { day: s.sheet.day };
    const no = refusal(row, id, value, ctx);
    if (no) { set({ rowError: { row: rowId, text: no } }); return false; }
    const ok = await send({ row: rowId, patch: patchFor(row, id, value, ctx), version: row.version });
    // One at a time: remember the entry just answered, so its Undo stays in reach after the next card appears.
    if (ok && s.quick) set({ quick: { ...s.quick, last: id === 'undo' ? null : rowId } });
    return ok;
  }
  // DRAFT (one at a time). On and off change nothing that is saved. Skipped entries stay unanswered and are
  // offered again at the end; the yes for the area is still refused while any question is open.
  function quickOn() { if (s.view !== 'sheet' || s.busy) return false; set({ quick: { skipped: [], last: null }, note: '', rowError: null }); return true; }
  function quickOff() { if (!s.quick) return false; set({ quick: null }); return true; }
  function quickSkip() {
    if (!s.quick || s.busy || s.pending) return false;
    const { row } = quickOf(s.sheet, s.quick.skipped);
    if (!row) return false;
    set({ quick: { ...s.quick, skipped: [...s.quick.skipped, row.id] }, rowError: null, note: '' });
    return true;
  }
  function quickAgain() { if (!s.quick) return false; set({ quick: { ...s.quick, skipped: [] } }); return true; }
  async function quickUndo() {
    const row = s.quick?.last && s.sheet.rows.find((r) => r.id === s.quick.last);
    if (!row?.can_undo) return false;
    return choose(row.id, 'undo');
  }
  // DRAFT (grouping): one answer for every entry waiting on the same question. All or nothing in the database, so
  // after any failure the page simply shows what is saved. `together` remembers the last one, for its Undo.
  async function many(run, done) {
    set({ busy: 'together', error: '', note: '', rowError: null, together: null });
    let answer; let failed = null;
    try { answer = await run(); } catch (e) { failed = e; }
    const fresh = await reread();
    if (failed) {
      const kind = errorKind(failed);
      set({ busy: null, ...(kind === 'no connection' ? { error: fresh ? 'The connection dropped. The list shows what is saved now.' : WORDS['no answer'] }
        : kind === 'other phone' ? { note: 'One of these was changed on another phone, so none was changed. The list is up to date now.' } : { error: wordsFor(failed) }) });
      return false;
    }
    set({ busy: null, ...done(answer) });
    return true;
  }
  async function chooseGroup(key, value) {
    if (s.busy || s.pending || s.view !== 'sheet' || (s.behind && !await reread())) return false;
    const g = groupsOf(s.sheet, s.left).find((x) => x.key === key);
    if (!g || !g.options.some((o) => o.value === value)) return false;
    const ctx = { day: s.sheet.day }; let patch = null; const rows = [];
    for (const r of g.rows) {
      const row = s.sheet.rows.find((x) => x.id === r.id);
      if (refusal(row, r.choice + value, undefined, ctx)) continue;
      const { version, ...p } = patchFor(row, r.choice + value, undefined, ctx);
      patch ??= p;
      if (JSON.stringify(p) === JSON.stringify(patch)) rows.push({ id: row.id, version });      // only entries the very same change fits
    }
    if (rows.length < 2) return false;
    return many(() => api.decideMany(rows, patch), (a) => ({ note: `Answered ${a.rows} entries together.`, together: { group: a.group, rows: a.rows } }));
  }
  // Before answering a group: take one entry out of it (it is then answered by itself, below), or put them all back.
  function leaveOut(id) {
    if (s.busy || s.pending || s.view !== 'sheet' || s.left.includes(id) || !groupsOf(s.sheet, s.left).some((g) => g.rows.length > 2 && g.rows.some((r) => r.id === id))) return false;   // two stay, or it is no group
    const key = groupsOf(s.sheet, s.left).find((g) => g.rows.some((r) => r.id === id)).key;
    set({ left: [...s.left, id], note: '', together: null }); return key;      // the group's key, so the page can move the focus to its "Put it back"
  }
  function putBack(key) {
    if (s.busy || s.pending || s.view !== 'sheet') return false;
    const ids = new Set(groupsOf(s.sheet, []).find((g) => g.key === key)?.rows.map((r) => r.id) ?? []);
    if (!s.left.some((id) => ids.has(id))) return false;
    set({ left: s.left.filter((id) => !ids.has(id)) }); return true;
  }
  async function undoGroup() {
    if (s.busy || s.pending || s.view !== 'sheet' || !s.together) return false;
    const { group } = s.together;
    return many(() => api.undoGroup(group), (a) => ({ note: `Taken back on ${a.undone} ${a.undone === 1 ? 'entry' : 'entries'}.${a.changed_since ? ` ${a.changed_since} changed since then and ${a.changed_since === 1 ? 'was' : 'were'} left.` : ''}` }));
  }
  const canApprove = () => s.view === 'sheet' && me.space === 'zainab' && s.sheet.area_id && !s.sheet.approved && s.sheet.rows.length > 0 && !s.sheet.rows.some(isOpen);
  async function approve() {
    if (s.busy || s.pending || !canApprove()) return false;
    if (s.behind && !(await reread() && canApprove())) { set({ error: s.behind ? WORDS['no connection'] : '' }); return false; }
    return send({ fingerprint: s.sheet.fingerprint });
  }
  // After a lost connection: read first. Send again only if what was sent never arrived, so nothing is done twice.
  async function retry() {
    const p = s.pending;
    if (!p || s.busy) return false;
    set({ busy: p.row ?? 'yes', error: '' });
    if (!await reread()) { set({ busy: null, error: WORDS['no answer'] }); return false; }
    if (p.row) {
      const row = s.sheet.rows.find((r) => r.id === p.row);
      if (row && row.version === p.version) { s.busy = null; return send(p); }
      set({ busy: null, pending: null, note: row ? '' : 'That entry is on another list now.' });
      return true;
    }
    if (s.sheet.approved) { set({ busy: null, pending: null }); return true; }
    if (s.sheet.fingerprint === p.fingerprint) { s.busy = null; return send(p); }
    set({ busy: null, pending: null, note: WORDS['list changed'] });
    return true;
  }
  // A quiet look for changes made on the other phone. Never while something is being saved or is unsure.
  async function refresh() {
    if (!s.busy && !s.pending && s.view === 'areas') {      // the other parent's yes, or a change to the list, shows by itself
      const before = JSON.stringify([s.areas, s.balance]); let areas; try { areas = await api.areas(); } catch { return false; }
      const balance = await balanceNow();
      if (s.busy || s.view !== 'areas' || JSON.stringify([areas, balance]) === before) return false;
      const same = balance?.fingerprint === s.balance?.fingerprint && balance?.balanced === s.balance?.balanced;
      set({ areas, balance, ...(same ? {} : { finalNote: '', finalProblem: false }) }); return true;   // the note was about the list as it was
    }
    if (s.busy || s.pending || s.view !== 'sheet') return false;
    const before = JSON.stringify([s.sheet, s.areas]);
    const at = s.sheet.area_id;
    let sheet; let areas;
    try { sheet = await api.sheet(at); areas = await api.areas(); } catch { return false; }
    if (s.busy || s.pending || s.view !== 'sheet' || s.sheet.area_id !== at) return false;      // the parent moved on meanwhile
    if (JSON.stringify([sheet, areas]) === before) return false;
    set({ sheet, areas, behind: false });
    return true;
  }
  return { state: s, start, open, back: start, choose, chooseGroup, leaveOut, putBack, undoGroup, approve, canApprove, retry, refresh, quickOn, quickOff, quickSkip, quickAgain, quickUndo, finalYes: () => finalSay(true), finalBack: () => finalSay(false) };
}
