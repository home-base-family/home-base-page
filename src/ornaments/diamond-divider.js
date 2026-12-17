// Small divider with a diamond, between groups in lists (reference 3C). Full width.
import { O, paint } from './palette.js';

export function diamondDivider() {
  return paint(`<svg viewBox="0 0 300 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg">
    <path d="M0,6 H143 M157,6 H300" stroke="${O.gold}" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <path d="M150,1 L155,6 L150,11 L145,6Z" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1" vector-effect="non-scaling-stroke"/>
  </svg>`);
}
