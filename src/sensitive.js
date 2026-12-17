// The number rule (row H21), the same as the database's private.sensitive_number_kind
// (migrations 20261217120000 and 20261217190000), ported line for line so the page refuses what the
// connector refuses. Returns 'ssn', 'card', 'account' or null.
// scripts/check_number_rule.mjs runs one sample list through this copy, the database
// trigger and the connector, and fails on any difference.

function luhnOk(digits) {
  let total = 0;
  const n = digits.length;
  for (let i = 0; i < n; i += 1) {
    let d = Number(digits[n - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    total += d;
  }
  return total % 10 === 0;
}

const KW = '(account|acct|routing|member[ -]?id|policy|licen[cs]e|passport)';
const FILLER = '([\\s:#.-]|number|num|nos?|nr|id)*';
const DIGITS6 = '[0-9]([ -]?[0-9]){5,}';
const SET_ASIDE = '(tracking|order|confirmation|conf|shipment|package|parcel|ref|reference)';

export function sensitiveNumberKind(t) {
  if (t == null || t === '') return null;

  // Social Security number pattern.
  if (/(^|[^0-9])[0-9]{3}[- ][0-9]{2}[- ][0-9]{4}($|[^0-9])/.test(t)) return 'ssn';

  // Card numbers: each maximal run of digits with single separators.
  for (const m of t.matchAll(/([0-9]+(?:[ -][0-9]+)*)/g)) {
    const raw = m[1];
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits.length >= 13 && digits.length <= 19
      && (/^[0-9]+$/.test(raw)
        || /^[0-9]{4}([ -][0-9]{4}){2,3}([ -][0-9]{1,3})?$/.test(raw)
        || /^[0-9]{4}[ -][0-9]{6}[ -][0-9]{4,5}$/.test(raw))
      && luhnOk(digits)) {
      const idx = t.indexOf(raw);
      const before = t.slice(Math.max(0, idx - 30), idx).toLowerCase();
      if (!new RegExp(`${SET_ASIDE}[^a-z]*$`).test(before)) return 'card';
    }
  }

  // Account-style numbers next to a telling word, either side. Tracking, order
  // and confirmation numbers are set aside first.
  const u = t.replace(new RegExp(`${SET_ASIDE}([^a-z0-9]|number|num|nos?|nr)*[a-z]{0,3}[0-9][0-9 -]*`, 'gi'), '$1 #');
  if (new RegExp(`${KW}${FILLER}([a-z]{1,3}[\\s:#.-]?)?${DIGITS6}`, 'i').test(u)
    || new RegExp(`${DIGITS6}([\\s:#.,-]|is|was|the|my|our|your|her|his|for)*${KW}`, 'i').test(u)) {
    return 'account';
  }
  return null;
}

// The same words the connector uses.
export function sensitiveMessage(kind) {
  const what = kind === 'card' ? 'a card' : kind === 'ssn' ? 'a Social Security' : 'an account or ID';
  return `That looks like ${what} number. Save only the last four digits and say where the full number lives (for example: card ending 1234, full number in 1Password).`;
}
