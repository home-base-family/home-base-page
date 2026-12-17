// Purchase options (reference 3F, comparison-site layout). Best pick on top with
// specs and one plus and one minus line; the other two side by side. Price
// verdicts: Good price sage-tint, Typical sand, High pale clay (A5). Options are found by
// Claude's runs (Stage 4); approving writes an approval, which is Stage 4 too, so
// here the button only explains.
import { icon } from './icons.js';
import { esc, header } from './ui.js';

const VERDICT = { good: ['Good price', 'tag-action'], typical: ['Typical', 'tag-sand'], high: ['High', 'tag-warn'] };

function stars(o) {
  return `<span class="rating">${icon('star', { size: 16, fill: 'currentColor' })}<span>${o.rating.toFixed(1)} (${o.reviews.toLocaleString('en-US')})</span></span>`;
}

function photo(o, big) {
  // The real card shows the store's own photo. The sample has none.
  return `<div class="po-photo${big ? ' is-big' : ''}" role="img" aria-label="Photo from ${esc(o.store)}">${icon('photo', { size: big ? 36 : 28 })}<span>Store photo</span></div>`;
}

export function renderPurchase({ item, options, chosen = 0 }) {
  const [best, ...others] = options.options;
  const v = (o) => { const [l, c] = VERDICT[o.verdict]; return `<span class="tag ${c}">${l}</span>`; };
  const pickCls = (n) => (chosen === n ? ' is-chosen' : '');
  return `${header({ id: 'purchase', title: ((t) => t.charAt(0).toUpperCase() + t.slice(1))(item.title.replace(/^(Order|Buy) /i, '')), sub: options.checked, back: 'Back' })}
    <button class="po-card po-best${pickCls(0)}" id="purchase-option-1" type="button" data-option="0" aria-pressed="${chosen === 0}">
      ${photo(best, true)}<span class="tag tag-best">Best pick</span>
      <span class="po-name">${esc(best.name)}</span>
      <span class="po-line"><span class="po-price">$${best.price}</span>${stars(best)}${v(best)}</span>
      <span class="po-specs">${esc(best.specs)}</span>
      <span class="po-plus">${icon('plus', { size: 18 })}${esc(best.plus)}</span>
      <span class="po-minus"><span class="minus-mark" aria-hidden="true"></span>${esc(best.minus)}</span>
    </button>
    <div class="po-pair">${others.map((o, n) => `
      <button class="po-card${pickCls(n + 1)}" id="purchase-option-${n + 2}" type="button" data-option="${n + 1}" aria-pressed="${chosen === n + 1}">
        ${photo(o, false)}
        <span class="po-name">${esc(o.name)}</span>
        <span class="po-price">$${o.price}</span>${stars(o)}
        <span>${v(o)}</span>
      </button>`).join('')}</div>
    <div class="po-actions">
      <button class="btn-primary btn-wide" id="purchase-approve" type="button">Approve this one</button>
      <button class="btn-text btn-wide" id="purchase-none" type="button">None of these</button>
      <p class="po-note">Nothing is ordered until you approve.</p>
    </div>`;
}
