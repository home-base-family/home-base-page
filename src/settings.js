// DRAFT, switched off (SETTINGS_ON in config.js). Settings, under More: a parent's own list times, minutes, quiet hours
// and sources (docs/drafts/settings/settings.sql), and renaming or joining an area (areas.sql; its own switch, AREAS_ON).
// The "quiet words" look: what is set is a sentence with one underlined word; a choice is light pills; the rare
// ones sit behind three dots. One small store, so app.js only routes to it (as stage6.js does).
// Reads and saves come from data-settings.js, or from sample-settings.js in ?sample, which answers the same way.
import { esc, header, slug } from './ui.js';
import { areaTree } from './areas.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// This file is public, so it never says in which hours nothing is sent: the database gives those after sign-in, and it refuses a list in them.
const PARTS = [['morning', 'Morning', '00:00', '10:59', 'before 11:00 AM'], ['midday', 'Midday', '11:00', '15:59', 'from 11:00 AM to 3:59 PM'], ['evening', 'Evening', '16:00', '23:59', '4:00 PM or later']];
const SOURCE = { email: 'Email', slack: 'Slack' };

const fresh = () => ({ mine: null, areas: [], failed: '', open: '', step: '', into: '', draft: null, working: false, error: '', said: null });
let s = fresh();
let source = null;
let gone = null;    // the screen of a parent who signed out: nothing is said about it any more
export function resetSettings(newSource = null) { gone = s; s = fresh(); source = newSource; }

// 13:30 -> 1:30 PM
export function clock(t) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export const listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const partOf = (t) => PARTS.findIndex(([, , from, to]) => t >= from && t <= to);
const spoken = (n) => (n === 0 ? 'none' : n < 60 ? `${n} min` : `${Math.floor(n / 60)} hr${n % 60 ? ` ${n % 60} min` : ''}`);

// The database's own refusals are plain sentences for the parent, so they are shown as they are.
const refusal = (err, ctx) => (err && err.code === '23514' && err.message ? err.message : ctx.plainError(err, 'change'));
const notLive = (err) => err && ['PGRST202', '42883', '42703'].includes(err.code);

async function read() {
  const [mine, areas] = await Promise.all([source.loadSettings(), source.areas ? source.loadAllAreas() : []]);
  return { mine, areas };
}
export async function openSettings(ctx) {
  const now = s = fresh();
  ctx.render();
  try {
    source = source || await ctx.source();
    Object.assign(now, await read());
  } catch (err) {
    now.failed = notLive(err) ? 'This screen is not switched on&nbsp;yet.' : esc(ctx.plainError(err));
  }
  if (s === now) ctx.render();
}

// ---------- Drawing ----------
const word = (act, label, { id = '', name = label } = {}) =>
  `<button class="btn-text set-word" id="set-${act}${id ? `-${slug(id)}` : ''}" type="button" data-set="${act}" data-id="${esc(id)}"${name === label ? '' : ` aria-label="${esc(name)}"`}${s.working ? ' disabled' : ''}>${esc(label)}</button>`;
const problem = () => (s.error ? `<p class="field-error" id="set-error" role="alert">${esc(s.error)}</p>` : '');
const typed = (name, was) => esc(s.draft && name in s.draft ? s.draft[name] : was);
function form(what, body, save = 'Save') {
  return `<form class="set-form" id="set-form" data-set-form="${what}" novalidate>${body}${problem()}
    <div class="set-words"><button class="btn-text set-word" id="set-save" type="submit"${s.working ? ' disabled' : ''}>${s.working ? 'Saving' : esc(save)}</button>${word('cancel', 'Cancel')}</div></form>`;
}
function part(id, title, body) {
  const said = s.said && s.said.at === id ? `<p class="set-said" id="set-said" role="status">${esc(s.said.text)} ${s.said.undo ? word('undo', 'Undo') : ''}</p>` : '';
  return `<section class="run-panel set-part" id="set-${id}" aria-labelledby="set-${id}-title"><h2 class="run-title" id="set-${id}-title">${esc(title)}</h2>${body}${said}${s.open === id || s.open.startsWith(`${id}:`) ? '' : s.error && s.errorAt === id ? problem() : ''}</section>`;
}

function listsPart(m) {
  if (s.open === 'lists') {
    const at = {};
    for (const t of m.list_times) at[partOf(t)] = t;
    return part('lists', 'Your lists', form('lists', `
      ${PARTS.map(([key, label], i) => `<label class="set-row"><span>${label}</span><input class="field set-time" id="set-time-${key}" name="${key}" type="time" value="${typed(key, at[i] || '')}"></label>`).join('')}
      <p class="run-count">Leave one empty for no list then.</p>`));
  }
  const times = m.list_times.map(clock);
  return part('lists', 'Your lists', `<p class="run-line">${times.length ? `Expected at ${esc(listed(times))}.` : 'No times yet.'} ${word('open', times.length ? 'Change' : 'Set', { id: 'lists', name: 'Change your list times' })}</p>
    <p class="run-count" id="set-lists-note">The clock that starts each list is in Claude, under your scheduled tasks. Change it there too, or the list keeps coming at the old time.</p>`);
}

function minutesPart(m) {
  if (s.open === 'minutes') {
    return part('minutes', 'Your minutes', form('minutes', `<p class="run-count">Minutes you really have for tasks, each day.</p>
      ${DAYS.map((d, i) => `<label class="set-row"><span>${d}</span><input class="field set-time" id="set-min-${i + 1}" name="d${i}" type="text" inputmode="numeric" maxlength="3" value="${typed(`d${i}`, m.minutes ? m.minutes[i] : '')}"></label>`).join('')}`));
  }
  return part('minutes', 'Your minutes', m.minutes
    ? `<dl class="set-days">${DAYS.map((d, i) => `<div><dt>${d}</dt><dd>${spoken(m.minutes[i])}</dd></div>`).join('')}</dl><p class="run-line">Each list fills your day to this. ${word('open', 'Change', { id: 'minutes', name: 'Change your minutes' })}</p>`
    : `<p class="run-line">Not set, so a list brings only what is urgent. ${word('open', 'Set', { id: 'minutes', name: 'Set your minutes' })}</p>`);
}

function quietPart(m) {
  const h = m.house;
  const house = h ? `<p class="run-count" id="set-quiet-house">Whatever you choose, Home Base sends nothing from ${clock(h.nothing_from)} to ${clock(h.nothing_until)} and makes no sound before ${clock(h.no_sound_until)}.</p>` : '';
  if (s.open === 'quiet') {
    return part('quiet', 'Quiet hours', form('quiet', `
      <label class="set-row"><span>From</span><input class="field set-time" id="set-quiet-from" name="from" type="time" value="${typed('from', m.quiet ? m.quiet.from : '21:00')}"></label>
      <label class="set-row"><span>Until</span><input class="field set-time" id="set-quiet-until" name="until" type="time" value="${typed('until', m.quiet ? m.quiet.until : m.house?.no_sound_until || '')}"></label>`));
  }
  return part('quiet', 'Quiet hours', `${m.quiet
    ? `<p class="run-line">Quiet from ${clock(m.quiet.from)} to ${clock(m.quiet.until)}. ${word('open', 'Change', { id: 'quiet', name: 'Change your quiet hours' })} ${word('quiet-off', 'Take away', { name: 'Take away your quiet hours' })}</p>
      <p class="run-count">Telegram messages still arrive then, urgent ones too, without a sound. You share one group, so they are quiet for both of you.</p>`
    : `<p class="run-line">None of your own. ${word('open', 'Set', { id: 'quiet', name: 'Set your quiet hours' })}</p>`}
    ${m.other_quiet ? `<p class="run-count" id="set-quiet-other">${esc(m.other_quiet.name)} is quiet from ${clock(m.other_quiet.from)} to ${clock(m.other_quiet.until)}. Telegram makes no sound for you then&nbsp;either.</p>` : ''}${house}`);
}

// The hourly check reads email only (docs/run-tasks/sources-lines.md, line B).
const URGENT = (on) => `<p class="run-count" id="set-src-urgent">${on ? 'Turning email off also stops' : 'So this is stopped too:'} the hourly check for urgent things, such as school, money due, someone waiting on you or a time&nbsp;change.</p>`;
function sourcesPart(m) {
  return part('sources', 'What your lists read', `${m.sources.map((x) => `<p class="run-line set-source" id="set-src-${x.key}">${SOURCE[x.key]} is ${x.on ? 'on' : 'off'}. ${word('source', x.on ? 'Turn off' : 'Turn on', { id: x.key, name: `Turn ${SOURCE[x.key]} ${x.on ? 'off' : 'on'}` })}</p>${x.key === 'email' ? URGENT(x.on) : ''}`).join('')}
    <p class="run-count">What is off is not looked at, so nothing in it reaches your lists.</p>`);
}

function areaRow(a, all, count) {
  const open = s.open === `areas:${a.id}`;
  const top = `<div class="set-area"><span>${a.parent_area_id ? '<span class="set-in">inside</span> ' : ''}${esc(a.name)}</span>
    <button class="set-dots" id="set-dots-${slug(a.name)}" type="button" data-set="dots" data-id="${esc(a.id)}" aria-expanded="${open}" aria-label="Choices for ${esc(a.name)}"${s.working ? ' disabled' : ''}>•••</button></div>`;
  if (!open) return `<li>${top}</li>`;
  let body = '';
  if (s.step === 'rename') {
    body = form('rename', `<label class="field-label" for="set-name">New name for ${esc(a.name)}</label>
      <input class="field" id="set-name" name="name" type="text" maxlength="40" autocomplete="off" value="${typed('name', a.name)}">`);
  } else if (s.step === 'join' && s.into) {
    const into = all.find((x) => x.id === s.into);
    const n = count(a.name);
    body = `<p class="run-line" id="set-join-ask">Join ${esc(a.name)} to ${esc(into.name)}? ${n ? `${n} open ${n === 1 ? 'item moves' : 'items move'}, and the closed ones too.` : 'Nothing is open in it. Its closed items move too.'} You can take it back.</p>${problem()}
      <div class="set-words">${word('join-yes', s.working ? 'Joining' : 'Join them')}${word('cancel', 'Cancel')}</div>`;
  } else if (s.step === 'join') {
    body = `<p class="run-line">Join ${esc(a.name)} to which area?</p><div class="chip-wrap set-pills">${all.filter((x) => x.id !== a.id).map((x) =>
      `<button class="chip" id="set-into-${slug(x.name)}" type="button" data-set="into" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>${word('cancel', 'Cancel')}`;
  } else {
    body = `<div class="chip-wrap set-pills"><button class="chip" id="set-rename" type="button" data-set="step" data-id="rename">Rename</button>
      <button class="chip" id="set-join" type="button" data-set="step" data-id="join">Join to another</button></div>`;
  }
  return `<li class="is-open">${top}<div class="set-choices">${body}</div></li>`;
}

function areasPart(areas, count) {
  const live = areaTree(areas.filter((a) => !a.merged_into)).flatMap((a) => [a, ...a.children]);
  const gone = areas.filter((a) => a.merged_into);
  const name = (id) => (areas.find((a) => a.id === id) || {}).name || '';
  return part('areas', 'Areas', `<ul class="set-areas">${live.map((a) => areaRow(a, live, count)).join('')}</ul>
    ${gone.map((a) => `<p class="run-line set-gone" id="set-gone-${slug(a.name)}">${esc(a.name)} is part of ${esc(name(a.merged_into))}. ${word('unjoin', 'Take it back', { id: a.id, name: `Take ${a.name} back out of ${name(a.merged_into)}` })}</p>`).join('')}
    <p class="run-count">These are the same for both of you. An old name keeps working when you tell Claude.</p>`);
}

export function renderSettings({ back, count }) {
  const f = document.getElementById('set-form');
  if (f && f.dataset.setForm === (s.step || s.open)) s.draft = Object.fromEntries(new FormData(f));
  const top = header({ id: 'settings', title: 'Settings', back });
  if (s.failed) return `<div id="settings">${top}<div class="state"><h2>${s.failed}</h2></div><button class="btn-secondary btn-wide" id="settings-again" type="button" data-set="again">Try again</button></div>`;
  if (!s.mine) return `<div id="settings">${top}<div class="cards" aria-busy="true" aria-label="Loading">${'<div class="skeleton"><span></span><span></span><span></span></div>'.repeat(2)}</div></div>`;
  return `<div id="settings">${top}${listsPart(s.mine)}${minutesPart(s.mine)}${quietPart(s.mine)}${sourcesPart(s.mine)}${source.areas ? areasPart(s.areas, count) : ''}</div>`;
}

// ---------- Doing ----------
const shut = () => Object.assign(s, { open: '', step: '', into: '', draft: null, error: '', errorAt: '' });

// Run one change. `at` is the part it belongs to; `undo`, when given, is what puts it back.
async function change(ctx, at, run, said, undo = null, areasToo = false) {
  if (s.working) return;
  const now = s;
  const before = now.said;
  Object.assign(now, { working: true, error: '', said: null });
  ctx.render();
  try {
    const mine = await run();
    if (areasToo) { now.areas = await source.loadAllAreas(); ctx.areasChanged(); } else now.mine = mine;
    if (s === now) { shut(); now.said = { at, text: said, undo }; }
  } catch (err) {
    now.error = refusal(err, ctx); now.errorAt = at;
    if (ctx.noAnswer(err)) {   // given up on: show how it stands, what was typed stays
      setTimeout(() => source.loadSettings().then((mine) => { if (now.working) return; now.mine = mine; if (s === now) ctx.render(); }).catch(() => {}), 20);
    }
    if (before?.undo && !err?.newer) now.said = { ...before, text: '' };   // nothing changed, so the last change can still be undone
  }
  now.working = false;
  if (s === now) ctx.render();
  if (now.error && now !== gone && !document.getElementById('settings')) ctx.toast('Your last change in Settings may not have been saved. Open Settings to see.', 'error');
}
const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Undo puts back only what it came with. Changed again since, on another phone: that stays, and it says so.
async function putBack(is, was, save) {
  const now = await source.loadSettings();
  if (was(now)) return now;   // back already: only the answer was lost
  if (is(now)) return save();
  s.mine = now;
  throw Object.assign(new Error('This was changed again since, so nothing was put back. Here is how it stands now.'), { code: '23514', newer: true });
}
function saving(ctx, at, patch, before, said = 'Saved.') {
  const keys = Object.keys(patch); let set = null;
  const like = (x) => (now) => keys.every((k) => alike(now[k], x[k]));
  change(ctx, at, async () => { set = await source.saveSettings(patch); return set; }, said,
    before && (() => change(ctx, at, () => putBack(like(set), like(before), () => source.saveSettings(before)), 'Put back.')));
}

export function clickSettings({ set: what, id }, ctx) {
  if (what === 'again') { openSettings(ctx); return; }
  if (s.working) return;
  const areaId = s.open.startsWith('areas:') ? s.open.slice(6) : '';
  if (what === 'open') { shut(); s.said = null; s.open = id; ctx.render(); return; }
  if (what === 'cancel') { shut(); ctx.render(); return; }
  if (what === 'dots') { const was = s.open; shut(); s.said = null; if (was !== `areas:${id}`) s.open = `areas:${id}`; ctx.render(); return; }
  if (what === 'step') { s.step = id; ctx.render(); return; }
  if (what === 'into') { s.into = id; ctx.render(); return; }
  if (what === 'undo') { s.said?.undo?.(); return; }
  if (what === 'quiet-off') { saving(ctx, 'quiet', { quiet: null }, { quiet: s.mine.quiet }, 'Taken away.'); return; }
  if (what === 'source') {
    // Only the one that was tapped, on top of what is saved now: another screen may have switched the other one meanwhile (B161).
    const turn = (to, said, undo) => change(ctx, 'sources', async () => {
      const on = (await source.loadSettings()).sources.filter((x) => x.on && x.key !== id).map((x) => x.key);
      return source.saveSettings({ sources: to ? [...on, id] : on });
    }, said, undo);
    const was = s.mine.sources.find((x) => x.key === id).on;
    const isOn = (now) => now.sources.find((x) => x.key === id).on;
    turn(!was, 'Saved.', () => change(ctx, 'sources', () => putBack((now) => isOn(now) !== was, (now) => isOn(now) === was,
      async () => source.saveSettings({ sources: (await source.loadSettings()).sources.filter((x) => (x.key === id ? was : x.on)).map((x) => x.key) })), 'Put back.'));
    return;
  }
  const name = (x) => s.areas.find((a) => a.id === x)?.name || '';
  if (what === 'join-yes') {
    change(ctx, 'areas', () => source.joinArea(areaId, s.into), `${name(areaId)} is now part of ${name(s.into)}.`, null, true);
    return;
  }
  if (what === 'unjoin') change(ctx, 'areas', () => source.unjoinArea(id), `${name(id)} is its own area again.`, null, true);
}

export function submitSettings(f, ctx) {
  if (s.working) return;
  const v = s.draft = Object.fromEntries(new FormData(f));
  const wrong = (text) => { s.error = text; ctx.render(); };
  switch (f.dataset.setForm) {
    case 'lists': {
      const times = PARTS.map(([key]) => v[key]).filter(Boolean);
      const off = PARTS.find(([key, , from, to]) => v[key] && (v[key] < from || v[key] > to));
      if (!times.length) { wrong('Keep at least one list.'); return; }
      if (off) { wrong(`${off[1]} is ${off[4]}.`); return; }
      saving(ctx, 'lists', { list_times: times }, s.mine.list_times.length ? { list_times: s.mine.list_times } : null, 'Saved here. Now change the same time in Claude.');
      return;
    }
    case 'minutes': {
      const list = DAYS.map((_, i) => v[`d${i}`].trim());
      const bad = list.findIndex((x) => !/^\d{1,3}$/.test(x) || Number(x) > 720);
      if (bad >= 0) { wrong(`${DAYS[bad]} needs whole minutes, from 0 to 720.`); return; }
      saving(ctx, 'minutes', { minutes: list.map(Number) }, { minutes: s.mine.minutes });
      return;
    }
    case 'quiet':
      if (!v.from || !v.until) { wrong('Quiet hours need a start and an end.'); return; }
      saving(ctx, 'quiet', { quiet: { from: v.from, until: v.until } }, { quiet: s.mine.quiet });
      return;
    case 'rename': {
      const id = s.open.slice(6);
      const was = s.areas.find((a) => a.id === id).name;
      const name = v.name.trim().replace(/\s+/g, ' ');
      if (!name) { wrong('Write a name.'); return; }
      if (name === was) { shut(); ctx.render(); return; }
      change(ctx, 'areas', () => source.renameArea(id, name), `${was} is now ${name}.`,
        () => change(ctx, 'areas', () => source.renameArea(id, was), `${was} has its name back.`, null, true), true);
      return;
    }
    default:
  }
}
