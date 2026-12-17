// What a call or errand card needs, read from the item's notes (detail).
// Claude or a parent can write lines like:
//   Who: Pediatrician's front desk
//   Number: (555) 014-2394
//   Best time: 9:00 to 11:30 AM
//   Say: Book a checkup for any Friday morning.
//   Where: Central library        (or Address:)
//   Hours: 10 AM to 6 PM
//   Bring: The four picture books
// Anything else in the notes is kept as notes. With no "Number:" line, the
// first phone number found in the title or notes is used.
// Stage 4 (row WR5) prepares these by Tuesday evening; until then they come from
// whatever the notes hold.

const KEYS = {
  who: 'who', 'who to ask for': 'who', 'ask for': 'who',
  number: 'number', phone: 'number', tel: 'number',
  'best time': 'best', best: 'best', when: 'best',
  say: 'say', 'what to say': 'say',
  where: 'where', address: 'where',
  hours: 'hours', 'opening hours': 'hours',
  bring: 'bring', 'what to bring': 'bring',
};

const PHONE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/;

export function callInfo(item) {
  const info = { who: '', number: '', best: '', say: '', where: '', hours: '', bring: '', notes: '' };
  const rest = [];
  for (const line of String(item.detail || '').split('\n')) {
    const m = line.match(/^\s*([A-Za-z ]{2,20}?)\s*:\s*(.+)$/);
    const key = m && KEYS[m[1].trim().toLowerCase()];
    if (key && !info[key]) info[key] = m[2].trim();
    else if (line.trim()) rest.push(line.trim());
  }
  info.notes = rest.join('\n');
  if (!info.number) {
    const found = `${item.title}\n${item.detail || ''}`.match(PHONE);
    if (found) info.number = found[0].trim();
  }
  if (info.number && !PHONE.test(info.number)) info.number = '';
  return info;
}

// "tel:" address for a number: digits only, with +1 for a ten-digit US number.
export function telHref(number) {
  const digits = String(number).replace(/\D/g, '');
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `tel:+${digits}`;
  return `tel:${digits}`;
}
