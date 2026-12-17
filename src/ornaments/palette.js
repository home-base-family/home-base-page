// Ornament colours: the page's own tokens in styles.css, never a second copy.
// Gold and frame-sage lines, light sage and pale gold fills. Decoration only.
export const O = {
  gold: 'var(--gold)',
  sage: 'var(--frame-sage)',
  sageFill: 'var(--orn-sage-fill)',
  goldFill: 'var(--orn-gold-fill)',
  paper: 'var(--card)',
};

// SVG fill and stroke attributes cannot hold var(), so each one that does is
// moved into the element's style, where it can. Every ornament's SVG goes through this.
export function paint(svg) {
  return svg.replace(/<([a-zA-Z]+)([^<>]*?)(\/?)>/g, (tag, name, attrs, close) => {
    const style = [];
    attrs = attrs.replace(/\s(fill|stroke)="(var\(--[a-z0-9-]+\))"/g, (_, k, v) => { style.push(`${k}:${v}`); return ''; });
    return style.length ? `<${name}${attrs} style="${style.join(';')}"${close}>` : tag;
  });
}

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

// A closed shape with rounded lobes around (cx, cy).
export function lobed(cx, cy, r, lobes) {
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
