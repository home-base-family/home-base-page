// Medallion, after reference 1A: an ogee cartouche with finials, a gold and
// sage double band, and an interlaced arabesque around a lotus.
// Used beside the greeting (64 tall), area titles (40) and sign-in (180).
import { O, leaf, symmetric, paint } from './palette.js';

const BODY = symmetric([50, 24], [
  [54, 34, 61, 39, 69, 43],
  [79, 48, 85, 55, 85, 64],
  [89, 67, 91, 73, 91, 80],
  [91, 87, 89, 93, 85, 96],
  [85, 105, 79, 112, 69, 117],
  [61, 121, 54, 126, 50, 136],
]);

const FINIAL = 'M50,5 C53,10 57,12 61,12 C58,15 54,18 50,24 C46,18 42,15 39,12 C43,12 47,10 50,5Z';

function scaled(s) {
  return `transform="translate(50 80) scale(${s}) translate(-50 -80)"`;
}

export function medallion({ height = 64, label = '' } = {}) {
  const width = (height * 100) / 160;
  const right = `
    <path d="M50,46 C63,56 66,68 56,79 C46,90 43,104 51,116" fill="none" stroke="${O.sage}" stroke-width="1.3"/>
    <path d="M56,79 C66,82 72,90 71,99 C70,105 64,106 63,101 C62,98 65,96 67,98" fill="none" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M56,79 C66,76 72,68 71,59 C70,53 64,52 63,57 C62,60 65,62 67,60" fill="none" stroke="${O.gold}" stroke-width="0.9"/>
    ${leaf(64, 66, -60, 11, O.sageFill, O.sage, 0.7)}
    ${leaf(64, 94, 60, 11, O.sageFill, O.sage, 0.7)}
    ${leaf(70, 80, 0, 8, O.goldFill)}`;
  return paint(`<svg viewBox="0 0 100 160" width="${width}" height="${height}" role="${label ? 'img' : 'presentation'}"
    ${label ? `aria-label="${label}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">
    <path d="${FINIAL}" fill="${O.sageFill}" stroke="${O.gold}" stroke-width="1"/>
    <path d="${FINIAL}" transform="translate(0 160) scale(1 -1)" fill="${O.sageFill}" stroke="${O.gold}" stroke-width="1"/>
    <path d="${BODY}" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="1.2"/>
    <path d="${BODY}" ${scaled(0.93)} fill="${O.sageFill}" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="${BODY}" ${scaled(0.85)} fill="${O.paper}" stroke="${O.gold}" stroke-width="0.9"/>
    ${right}
    <g transform="translate(100 0) scale(-1 1)">${right}</g>
    <path d="M50,68 C45.5,74 45.5,81 50,86 C54.5,81 54.5,74 50,68Z" fill="${O.sageFill}" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M50,86 C42,86 38,80 39,73 C43,76 47,80 50,86Z" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M50,86 C58,86 62,80 61,73 C57,76 53,80 50,86Z" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M43,89 Q50,93 57,89" fill="none" stroke="${O.gold}" stroke-width="0.9"/>
    <path d="M50,38 C52.5,41 52.5,44 50,47 C47.5,44 47.5,41 50,38Z" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.8"/>
    <path d="M50,113 C52.5,116 52.5,119 50,122 C47.5,119 47.5,116 50,113Z" fill="${O.goldFill}" stroke="${O.gold}" stroke-width="0.8"/>
  </svg>`);
}
