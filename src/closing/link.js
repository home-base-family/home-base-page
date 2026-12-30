// The few things app.js needs for closing well. SWITCHED OFF: nothing shows and nothing new is read until
// CLOSING_ON is true (the database draft must be live first: items.closes and items.asked_on). In ?sample the
// address ?sample&closing shows it with made-up tasks, so the parents can look before deciding.
import { ANSWER, REOPEN, SAID, askList, closedList, flipCloses } from './logic.js';
import { closesBlock, renderClosing } from './view.js';

import { motionList, motionCount } from './motion.js';
import { renderMotion } from './motion_view.js';
export const CLOSING_ON = true;
export const closingOn = (sample) => CLOSING_ON || (sample && new URLSearchParams(location.search).has('closing'));
// The extra columns the page reads once it is on.
export const CLOSING_FIELDS = ', closes, asked_on, ask_again_on, close_rule, close_note';

export const closingAsks = (s) => askList(s.items, { me: s.me, today: s.today, sent: s.sent ?? [], dayOf: s.sentDay });
export const closingScreen = (s, { busy, error, back }) => renderClosing({
  asks: closingAsks(s), closed: closedList(s.items, { me: s.me, today: s.today, dayOf: s.dayOf }), busy, error, back });
export const closingBlock = closesBlock;
// "In motion": what is waiting on someone else or is with Claude.
export const closingMotion = (s) => motionList(s.items, { me: s.me, today: s.today, dayOf: s.sentDay });
export const motionScreen = (s, { back }) => renderMotion({ motion: closingMotion(s), back });
export const motionTotal = (s) => motionCount(closingMotion(s));
// What a tap saves, and what to say after. kind: done | not-yet | drop | reopen | flip.
export function closingPatch(kind, item, today) {
  if (kind === 'reopen') return REOPEN;
  if (kind === 'flip') return flipCloses(item);
  return ANSWER[kind](today);
}
export function closingSaid(kind, item) {   // item: as it was saved
  if (kind === 'reopen') return 'Back on your list.';
  if (kind === 'flip') return '';
  return typeof SAID[kind] === 'function' ? SAID[kind](item) : SAID[kind];
}
