// Ornament colours: gold and frame-sage lines, light sage and pale gold fills.
// Decoration only; none of these is ever used for text.
export const O = {
  gold: '#C5A86E',
  sage: '#849684',
  sageFill: '#C9D7C6',
  sageLight: '#DFE8DB',
  goldFill: '#F1E6CC',
  paper: '#FCFAF5',
};

// A leaf: a pointed almond from (0,0) to (len,0), then moved and turned.
export function leaf(x, y, deg, len, fill, stroke = O.gold, sw = 0.8) {
  const a = len * 0.3, b = len * 0.7, h = len * 0.32;
  return `<path d="M0,0 C${a},${-h} ${b},${-h} ${len},0 C${b},${h} ${a},${h} 0,0Z"
    transform="translate(${x} ${y}) rotate(${deg})" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

// A closed shape symmetric about x = cx. `start` is the top point;
// `segs` are cubic segments [c1x,c1y,c2x,c2y,x,y] down the right half.
export function symmetric(start, segs, cx = 50) {
  const m = (x) => +(2 * cx - x).toFixed(2);
  let d = `M${start[0]},${start[1]}`;
  for (const s of segs) d += ` C${s[0]},${s[1]} ${s[2]},${s[3]} ${s[4]},${s[5]}`;
  const pts = [start, ...segs.map((s) => [s[4], s[5]])];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i], p = pts[i];
    d += ` C${m(s[2])},${s[3]} ${m(s[0])},${s[1]} ${m(p[0])},${p[1]}`;
  }
  return d + 'Z';
}
