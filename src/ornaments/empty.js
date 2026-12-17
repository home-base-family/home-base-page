// Empty medallion (3H, screen 2): a small lobed rosette. 48 square.
import { O, leaf, lobed, paint } from './palette.js';

export function emptyOrnament() {
  return paint(`<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <path d="${lobed(24, 24, 18, 8)}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1"/>
    <path d="${lobed(24, 24, 14.5, 8)}" fill="${O.paper}" stroke="${O.gold}" stroke-width="0.8"/>
    ${leaf(24, 24, -90, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 0, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 90, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 180, 9, O.sageFill, O.sage, 0.7)}
    <circle cx="24" cy="24" r="2.4" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.8"/>
  </svg>`);
}
