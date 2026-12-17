// Large corner piece, after reference 1B. Sign-in only. 140 square.
// A lobed cartouche with an arabesque inside, and scrolling vines along both edges.
// Top-left by default; `right: true` mirrors it for the top-right corner.
import { O, leaf, lobed, paint } from './palette.js';

export function cornerLarge({ right = false } = {}) {
  // One arm along the top edge; the left edge is the same arm reflected on the diagonal.
  const arm = `
    <path d="M70,22 C80,10 92,24 102,14 C110,6 120,8 126,12 C130,15 134,14 136,11"
      fill="none" stroke="${O.gold}" stroke-width="1.1"/>
    <path d="M86,17 C86,8 96,6 98,12 C99.5,16 95,18 93.5,15" fill="none" stroke="${O.gold}" stroke-width="1"/>
    <path d="M112,9 C114,3 121,3 121.5,7.5 C122,10.5 118.5,11.5 117.5,9.5" fill="none" stroke="${O.gold}" stroke-width="0.9"/>
    ${leaf(101, 15, -25, 13, O.sageFill, O.sage, 0.8)}
    ${leaf(124, 11, 10, 11, O.sageFill, O.sage, 0.8)}
    ${leaf(78, 16, -150, 10, O.goldFill)}
    ${leaf(108, 12, 40, 8, O.goldFill)}`;
  return paint(`<svg viewBox="0 0 140 140" width="140" height="140" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g ${right ? 'transform="translate(140 0) scale(-1 1)"' : ''}>
      ${arm}
      <g transform="matrix(0 1 1 0 0 0)">${arm}</g>
      <path d="${lobed(42, 42, 27, 8)}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1.2"/>
      <path d="${lobed(42, 42, 22, 8)}" fill="${O.paper}" stroke="${O.sage}" stroke-width="1"/>
      ${leaf(42, 42, -45, 17, O.sageFill, O.sage, 0.8)}
      ${leaf(42, 42, 45, 17, O.sageFill, O.sage, 0.8)}
      ${leaf(42, 42, 135, 17, O.sageFill, O.sage, 0.8)}
      ${leaf(42, 42, -135, 17, O.sageFill, O.sage, 0.8)}
      ${leaf(42, 42, 0, 12, O.goldFill)}
      ${leaf(42, 42, 90, 12, O.goldFill)}
      ${leaf(42, 42, 180, 12, O.goldFill)}
      ${leaf(42, 42, -90, 12, O.goldFill)}
      <circle cx="42" cy="42" r="4" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1"/>
      <path d="M62,62 C68,66 72,72 74,80" fill="none" stroke="${O.gold}" stroke-width="1"/>
      ${leaf(74, 80, 75, 12, O.goldFill)}
      ${leaf(66, 68, 20, 9, O.sageFill, O.sage, 0.7)}
      ${leaf(68, 66, 70, 9, O.sageFill, O.sage, 0.7)}
    </g>
  </svg>`);
}
