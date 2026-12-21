// The stored batch's first-line notices on Today's status line (Stage 4b, design section 8).
// notices: [{kind: channel | overload | closed today, text}], written by the batch run (migration 33).
// The line is short; a tap shows every notice in full. Both are shown with textContent.

const ONE = {
  channel: 'A channel couldn’t be read. Tap for which.',
  overload: 'Today is more than your time. Tap for more.',
  'closed today': 'What was closed today. Tap to see.',
};

export function batchLine(batch) {
  const n = (batch && batch.notices) || [];
  if (!n.length) return '';
  if (n.length === 1) return ONE[n[0].kind] || 'A note from your batch. Tap to read.';
  return `${n.length} notes from your batch. Tap to read.`;
}

export function batchDetail(batch) {
  const n = (batch && batch.notices) || [];
  return n.map((x) => String(x.text || '').trim()).filter(Boolean).join(' ');
}

// The status line shows the backup's line first (it matters more), else the batch's.
// The tap gives both details, backup first.
export function statusLine(backupText, batch) {
  return backupText || batchLine(batch);
}
export function statusDetail(backupText, backupDetailText, batch) {
  return [backupText ? backupDetailText : '', batchDetail(batch)].filter(Boolean).join(' ');
}
