// Empty medallion (3H, screen 2): a small lobed rosette. 48 square.
import { O, leaf } from './palette.js';

function lobed(cx, cy, r, lobes) {
  let d = '';
  for (let i = 0; i <= lobes; i++) {
    const a = ((Math.PI * 2) / lobes) * i - Math.PI / 2;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    if (i === 0) { d = `M${x.toFixed(2)},${y.toFixed(2)}`; continue; }
    const m = a - Math.PI / lobes;
    const qx = cx + r * 1.22 * Math.cos(m), qy = cy + r * 1.22 * Math.sin(m);
    d += ` Q${qx.toFixed(2)},${qy.toFixed(2)} ${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return d + 'Z';
}

export function emptyOrnament() {
  return `<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <path d="${lobed(24, 24, 18, 8)}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1"/>
    <path d="${lobed(24, 24, 14.5, 8)}" fill="${O.paper}" stroke="${O.gold}" stroke-width="0.8"/>
    ${leaf(24, 24, -90, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 0, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 90, 9, O.sageFill, O.sage, 0.7)}
    ${leaf(24, 24, 180, 9, O.sageFill, O.sage, 0.7)}
    <circle cx="24" cy="24" r="2.4" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.8"/>
  </svg>`;
}
