// The garden (reference 3K): one tree and two side plants, in six stages. Sage leaves, cream and gold flowers,
// drawn in code. It only ever grows. 240 by 300; the ground is at y = 288.
import { O, leaf, lobed, paint } from './palette.js';

const G = 288;
const n = (x) => +x.toFixed(1);
const stem = (d, w) => `<path d="${d}" fill="none" stroke="${O.sage}" stroke-width="${w}" stroke-linecap="round"/>`;
const green = (x, y, deg, len) => leaf(n(x), n(y), deg, len, O.sageFill, O.sage, 1);

function bud(x, y, deg, len = 13) {
  return leaf(n(x), n(y), deg, len, O.goldFill, O.gold, 0.9) + leaf(n(x), n(y), deg - 24, len * 0.65, O.sageFill, O.sage, 0.8)
    + leaf(n(x), n(y), deg + 24, len * 0.65, O.sageFill, O.sage, 0.8);
}
function flower(x, y, r) {
  const at = [n(x), n(y)];
  return `<path d="${lobed(...at, r, 9)}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1"/>
    <path d="${lobed(...at, r * 0.6, 7)}" fill="${O.paper}" stroke="${O.gold}" stroke-width="0.8"/>
    <circle cx="${at[0]}" cy="${at[1]}" r="${n(r * 0.24)}" fill="${O.gold}" stroke="${O.gold}" stroke-width="0.6"/>`;
}
const curl = (x, y, s) => `<path d="M${n(x)},${n(y)} q${8 * s},-2 ${11 * s},-9 q${1 * s},-7 ${-5 * s},-6 q${-4 * s},2 ${-1 * s},5"
  fill="none" stroke="${O.gold}" stroke-width="1" stroke-linecap="round"/>`;

// A plant's stem leans a little: where it is at t (0 the ground, 1 the top).
const along = (x0, h, lean) => (t) => [x0 + lean * Math.sin(t * Math.PI), G - h * t];

function tree(stage) {
  const h = [54, 120, 158, 190, 212, 226][stage - 1];
  const at = along(120, h, 5);
  const [tx, ty] = at(1);
  let s = stem(`M120,${G} Q${n(at(0.5)[0] + 4)},${n(at(0.5)[1])} ${n(tx)},${n(ty)}`, stage === 1 ? 2.5 : 3 + stage * 0.5);
  let top = '';
  if (stage === 1) return s + green(120, ty + 2, -160, 34) + green(120, ty + 2, -20, 34) + bud(tx, ty, -90, 14);
  // Branches, lowest first: [height on the stem, side, reach, rise]
  const branches = [[0.36, -1, 50, 36], [0.44, 1, 52, 40], [0.6, -1, 42, 34], [0.67, 1, 42, 34]].slice(0, stage === 2 ? 2 : 4);
  branches.forEach(([t, side, reach, rise], i) => {
    const [x, y] = at(t);
    const k = 0.55 + stage * 0.075;
    const ex = x + side * reach * k, ey = y - rise * k;
    s += stem(`M${n(x)},${n(y)} Q${n(x + side * reach * k * 0.65)},${n(y - rise * k * 0.25)} ${n(ex)},${n(ey)}`, 2.2);
    const mx = x + side * reach * k * 0.6, my = y - rise * k * 0.36;
    s += green(mx, my, side > 0 ? 28 : 152, 22) + green(mx, my, side > 0 ? -82 : -98, 20);
    if (stage === 2) top += green(ex, ey, side > 0 ? -40 : -140, 24) + green(ex, ey, side > 0 ? 12 : 168, 20);
    else if (stage === 3 || (stage === 4 && i > 1)) top += bud(ex, ey, side > 0 ? -55 : -125, 17);
    else top += flower(ex, ey - 4, i < 2 ? 14 : 11);
    if (stage >= 5) {
      const bx = x + side * reach * k * 1.32, by = y - rise * k * 0.55;
      s += stem(`M${n(mx)},${n(my)} Q${n(bx - side * 8)},${n(by + 6)} ${n(bx)},${n(by)}`, 1.4);
      top += bud(bx, by, side > 0 ? -25 : -155, 13);
    }
    if (stage === 6) top += curl(x + side * 7, y - 10, side);
  });
  for (const [t, len] of [[0.2, 32], [0.52, 26], [0.8, 22]]) {
    const [x, y] = at(t);
    s += green(x, y, -148, len) + green(x, y - 5, -32, len);
  }
  if (stage === 2) top += green(tx, ty, -90, 26) + green(tx, ty + 6, -140, 20) + green(tx, ty + 6, -40, 20);
  else if (stage === 3) top += bud(tx, ty, -90, 24);
  else top += flower(tx, ty - 4, 14 + stage * 0.7);
  if (stage === 6) {
    for (const side of [-1, 1]) {
      s += stem(`M${n(tx)},${n(ty + 24)} Q${n(tx + side * 20)},${n(ty + 18)} ${n(tx + side * 30)},${n(ty - 6)}`, 1.4);
      top += bud(tx + side * 30, ty - 6, side > 0 ? -70 : -110, 15);
    }
  }
  return s + top;
}

function side(stage, dir) {
  const x0 = 120 + dir * 74, h = [24, 54, 70, 74, 86, 94][stage - 1];
  const at = along(x0, h, dir * 6);
  const [tx, ty] = at(1);
  let s = stem(`M${x0},${G} Q${n(x0 + dir * 9)},${n(G - h / 2)} ${n(tx)},${n(ty)}`, 2), top = '';
  if (stage === 1) return s + green(tx, ty + 1, -155, 18) + green(tx, ty + 1, -25, 18) + bud(tx, ty, -90, 9);
  s += green(x0, G - 3, -150, 24) + green(x0, G - 3, -30, 24);
  if (stage >= 3) s += green(x0, G - 3, -118, 32) + green(x0, G - 3, -62, 32);
  for (const [t, out] of [[0.42, 1], [0.62, -1], [0.8, 1]].slice(0, stage < 3 ? 2 : 3)) {
    const [x, y] = at(t);
    const ex = x + dir * out * 16, ey = y - 9;
    s += stem(`M${n(x)},${n(y)} L${n(ex)},${n(ey)}`, 1.3);
    const deg = dir * out > 0 ? -40 : -140;
    if (stage === 2) s += green(x, y, deg, 20);
    else if (stage < 5) top += bud(ex, ey, deg, 12);
    else top += flower(ex, ey, stage === 6 ? 7.5 : 6.5);
  }
  top += stage === 2 ? green(tx, ty, -90, 18) : stage < 5 ? bud(tx, ty, -90, 15) : flower(tx, ty - 2, 8);
  if (stage === 6) top += curl(tx + dir * 2, ty + 14, dir);
  return s + top;
}

export function garden(stage, { height = 280 } = {}) {
  const k = Math.min(6, Math.max(1, Math.round(stage) || 1));
  const ground = [46, 120, 194].map((x) => `<path d="M${x - 20},${G + 1} q20,-5 40,0" fill="none" stroke="${O.sage}" stroke-width="1.2" stroke-linecap="round"/>`).join('');
  return paint(`<svg viewBox="0 0 240 300" width="${n(height * 0.8)}" height="${height}" role="img" aria-label="Your garden, stage ${k} of 6" xmlns="http://www.w3.org/2000/svg">${ground}${side(k, -1)}${side(k, 1)}${tree(k)}</svg>`);
}
