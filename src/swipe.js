// DRAFT (stage/buttons, not live). Swipe on a Today card: right is done, left is not now. A tap still opens the
// task, where the same two choices are buttons, so nothing is reachable by swipe alone (thumb, keyboard, screen reader).
// The card follows the finger; past the line it lets go as a choice, short of it the card springs back.
export const SWIPE = { line: 0.3, min: 72, slop: 10 };   // share of the card's width, least distance, and when a drag starts

// What a drag of dx by dy means on a card `width` wide: 'done', 'later' or null.
export function swipeChoice(dx, dy, width) {
  if (Math.abs(dy) > Math.abs(dx)) return null;                       // that was a scroll
  if (Math.abs(dx) < Math.max(SWIPE.min, width * SWIPE.line)) return null;
  return dx > 0 ? 'done' : 'later';
}

// Listens on `root` for drags that start on `selector`. onChoice(id, 'done' | 'later') is called once per swipe.
// can(id, choice) may refuse a choice (a done card has no "not now").
export function attachSwipe(root, { selector, onChoice, can = () => true }) {
  let d = null; let justDragged = false;
  const may = (el, id, choice) => !(choice === 'done' && el.dataset.noDone) && can(id, choice);   // a card marked data-no-done is never swiped to done
  const end = (keep) => {
    if (!d) return;
    const { el } = d;
    el.style.transition = 'transform 160ms ease-out';
    if (!keep) el.style.transform = '';
    el.removeAttribute('data-swipe');
    setTimeout(() => { el.style.transition = ''; if (!keep) el.style.transform = ''; }, 180);
    d = null;
  };
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.(selector);
    if (!e.isPrimary) return;   // a second finger: the first one's drag goes on
    end(false);
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    d = { el, id: el.dataset.item, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId };
  });
  root.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.pid) return;
    if (!d.el.isConnected) { d = null; return; }   // the list was drawn again: the card is back in its place, so letting go does nothing
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(dy) > SWIPE.slop && Math.abs(dy) > Math.abs(dx)) { d = null; return; }   // scrolling: leave it alone
      if (Math.abs(dx) < SWIPE.slop) return;
      d.on = true; d.el.setPointerCapture?.(d.pid);
    }
    const way = dx > 0 ? 'done' : 'later';
    const ok = may(d.el, d.id, way);
    d.el.style.transform = `translateX(${ok ? dx : dx / 6}px)`;
    d.el.dataset.swipe = ok ? (swipeChoice(dx, dy, d.el.offsetWidth) ? `${way}-go` : way) : 'no';
  });
  const up = (e) => {
    if (!d || e.pointerId !== d.pid) return;
    const was = d; const choice = d.on && d.el.isConnected ? swipeChoice(e.clientX - d.x, e.clientY - d.y, d.el.offsetWidth) : null;
    justDragged = d.on;
    if (justDragged) setTimeout(() => { justDragged = false; }, 0);
    end(false);
    if (choice && may(was.el, was.id, choice)) onChoice(was.id, choice);
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', () => end(false));
  // The tap that ends a drag must not open the task.
  root.addEventListener('click', (e) => { if (justDragged && e.target.closest?.(selector)) { e.stopPropagation(); e.preventDefault(); } }, true);
}
