// Done ornament (3H, screen 1): a four-petal flourish. 40 square.
import { O, leaf, paint } from './palette.js';

export function doneOrnament() {
  return paint(`<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    ${leaf(20, 20, -90, 15, O.goldFill)}
    ${leaf(20, 20, 0, 15, O.goldFill)}
    ${leaf(20, 20, 90, 15, O.goldFill)}
    ${leaf(20, 20, 180, 15, O.goldFill)}
    ${leaf(20, 20, -45, 8, O.sageFill, O.sage, 0.7)}
    ${leaf(20, 20, 45, 8, O.sageFill, O.sage, 0.7)}
    ${leaf(20, 20, 135, 8, O.sageFill, O.sage, 0.7)}
    ${leaf(20, 20, -135, 8, O.sageFill, O.sage, 0.7)}
    <circle cx="20" cy="20" r="2.6" fill="${O.paper}" stroke="${O.gold}" stroke-width="0.9"/>
  </svg>`);
}
