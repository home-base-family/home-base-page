// Divider with star, under every page title. 220 wide.
import { O, leaf, paint } from './palette.js';

function star(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 ? r * 0.55 : r;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function divider() {
  const half = `
    <path d="M2,13 H94" stroke="${O.gold}" stroke-width="1"/>
    <path d="M34,17 H92 L96,14" fill="none" stroke="${O.sage}" stroke-width="0.9"/>
    ${leaf(98, 14, 180, 6, O.goldFill)}`;
  return paint(`<svg viewBox="0 0 220 28" width="220" height="28" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    ${half}
    <g transform="translate(220 0) scale(-1 1)">${half}</g>
    <polygon points="${star(110, 14, 10)}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.9"/>
    <circle cx="110" cy="14" r="3" fill="${O.sageFill}" stroke="${O.sage}" stroke-width="0.7"/>
  </svg>`);
}
