// Small corner piece, after reference 1B, simplified. 44 square.
// Top-left by default; `right: true` mirrors it for the top-right corner.
import { O, leaf, paint } from './palette.js';

export function corner({ right = false } = {}) {
  const arm = `
    <path d="M18,9 C24,4.5 29,11 34,7.5 C37,5.5 40,5.5 42,6.5" fill="none" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M25,7.6 C25.5,3.8 30,3.4 30.5,6.2 C30.8,8 29,8.6 28.2,7.4" fill="none" stroke="${O.gold}" stroke-width="0.8"/>
    ${leaf(33, 8.6, 15, 7, O.sageFill, O.sage, 0.6)}`;
  return paint(`<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g ${right ? 'transform="translate(44 0) scale(-1 1)"' : ''}>
      ${arm}
      <g transform="matrix(0 1 1 0 0 0)">${arm}</g>
      ${leaf(12, 12, -45, 8, O.goldFill)}
      ${leaf(12, 12, 45, 8, O.goldFill)}
      ${leaf(12, 12, 135, 7, O.goldFill)}
      ${leaf(12, 12, -135, 7, O.goldFill)}
      <circle cx="12" cy="12" r="2.2" fill="${O.sageFill}" stroke="${O.sage}" stroke-width="0.7"/>
    </g>
  </svg>`);
}
