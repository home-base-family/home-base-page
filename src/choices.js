// DRAFT (stage/buttons, not live). A small sheet of choices that rises from the bottom: the same choices a swipe
// gives, for a thumb that would rather tap, a keyboard, or a screen reader. Escape, the backdrop and Close all shut it,
// and the focus goes back to what opened it.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let shutNow = null;

// rows: [{ id, label, sub }]. onPick(id) is called after the sheet has shut.
export function openChoices({ title, rows, onPick, from = document.activeElement }) {
  shutNow?.();
  const wrap = document.createElement('div');
  wrap.className = 'choices';
  wrap.innerHTML = `<div class="sheet-backdrop" data-choices-shut></div>
    <div class="sheet choices-sheet" role="dialog" aria-modal="true" aria-labelledby="choices-title">
      <div class="grab" aria-hidden="true"></div>
      <h2 class="choices-title" id="choices-title" dir="auto">${esc(title)}</h2>
      <div class="menu-group choices-rows">${rows.map((r) => `<div class="menu-item"><button class="menu-row choices-row" type="button" data-choice="${esc(r.id)}">
        <span class="menu-label">${esc(r.label)}${r.sub ? `<span class="choices-sub">${esc(r.sub)}</span>` : ''}</span></button></div>`).join('')}</div>
      <button class="btn-text choices-close" type="button" data-choices-shut>Close</button>
    </div>`;
  const others = [...document.body.children].filter((e) => !e.hasAttribute('inert'));
  const shut = (pick) => {
    if (shutNow !== shut) return;
    shutNow = null; wrap.remove(); others.forEach((e) => e.removeAttribute('inert'));
    document.removeEventListener('keydown', key, true);
    if (from?.isConnected) from.focus?.();
    if (pick) onPick(pick);
  };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } };
  wrap.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-choice], [data-choices-shut]');
    if (b) shut(b.dataset.choice);
  });
  others.forEach((e) => e.setAttribute('inert', ''));
  document.body.append(wrap);
  document.addEventListener('keydown', key, true);
  shutNow = shut;
  wrap.querySelector('[data-choice]')?.focus();
  return shut;
}
export const choicesOpen = () => Boolean(shutNow);
export const shutChoices = () => shutNow?.();
