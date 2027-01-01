// A long task, block by block (Zainab, Dec 31, 2026): blocks of about 25 minutes, each counting in the garden on the day it is finished.
// On a parent's own open task, when it has more than one block and the garden is live. Never expected, timed or asked: one button and its way back.
// The last block is Mark done. Data: garden_blocks_of and garden_block (20261221015500_garden_blocks.sql); if they are not live, nothing shows.
import { GARDEN_LIVE } from './gardengame.js';
import { esc } from './ui.js';

const LONG = 40;    // minutes: under this a task is one block (the database decides; this only saves asking)
let b = null;       // { id, minutes, data, busy, error }
let clock = 0;
export const resetBlocks = () => { b = null; clock += 1; };

const words = (d) => {
  const left = d.blocks - d.finished;
  return left > 1 ? `${d.blocks} blocks of about 25 minutes. ${d.finished ? `${d.finished} finished.` : 'One at a time is&nbsp;fine.'}` : 'One block left. Mark it done when you&nbsp;finish.';
};

function inner() {
  if (!b || !b.data || b.data.blocks < 2) return '';
  const d = b.data, off = b.busy ? 'disabled' : '';
  return `<section class="blk" id="blocks"><p class="blk-line" id="blocks-line">${words(d)}</p>
    <span class="blk-row" aria-hidden="true">${Array.from({ length: d.blocks }, (_, i) => `<i${i < d.finished ? ' class="is-on"' : ''}></i>`).join('')}</span>
    ${b.error ? `<p class="field-error" id="blocks-error" role="alert">${esc(b.error)}</p>` : ''}
    ${d.blocks - d.finished > 1 ? `<button class="btn-secondary btn-wide" id="block-done" type="button" data-block="done" ${off}>${b.busy === 'done' ? 'Saving' : 'One block finished'}</button>` : ''}
    ${d.back ? `<button class="btn-text" id="block-back" type="button" data-block="back" ${off}>Take the last one back</button>` : ''}</section>`;
}
// Only its own place is drawn again, so a tap or a swipe elsewhere is never lost.
const draw = () => { const p = document.getElementById('blocks-place'); if (p && b && p.dataset.item === b.id) p.innerHTML = inner(); };

export function blocksBlock(it, { mine, source }) {
  if (!GARDEN_LIVE || !mine || it.state === 'done' || it.state === 'dropped' || !(it.usual_minutes >= LONG)) return '';
  if (!b || b.id !== it.id || b.minutes !== it.usual_minutes) {
    const now = b = { id: it.id, minutes: it.usual_minutes, data: null, busy: '', error: '' };
    source().then((s) => s.blocksOf(it.id)).then((d) => { if (b === now) { now.data = d; draw(); } }).catch(() => {});   // not live, or no connection: the task works without it
  }
  return `<div id="blocks-place" data-item="${esc(it.id)}">${inner()}</div>`;
}

export async function clickBlock(what, { source, plainError }) {
  const now = b, at = clock;
  if (!now || now.busy) return;
  now.busy = what; now.error = ''; draw();
  try { now.data = await (await source()).block(now.id, what === 'back'); } catch (err) { now.error = err && err.code === 'P0001' ? err.message : plainError(err, 'change'); }
  now.busy = '';
  if (b === now && at === clock) { draw(); document.getElementById(document.getElementById('block-done') ? 'block-done' : 'block-back')?.focus(); }
}
