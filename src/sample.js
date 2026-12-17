// SAMPLE DATA ONLY. Made-up items so the look can be judged.
// Nothing here is real and nothing is read from or written to the database.
// Values follow the database's own words (items.action, items.state).

export const SAMPLE_PERSON = { name: 'Zainab', space: 'zainab' };

// Every sample item is on today's plate; the first was due yesterday (overdue).
export function sampleItems(today) {
  const d = new Date(today + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  const yesterday = d.toISOString().slice(0, 10);
  return [
    { id: 's1', area: 'Purchases', action: 'buy', state: 'to do', title: 'Order pantry storage bins', usual_minutes: 10, due_on: yesterday },
    { id: 's2', area: 'Kids', action: 'reply', state: 'needs you', title: 'Reply to preschool permission form', usual_minutes: 5 },
    { id: 's3', area: 'Kids', action: 'call', state: 'to do', title: 'Call pediatrician for checkup times', usual_minutes: 10 },
    { id: 's4', area: 'Home', action: 'decide', state: 'needs you', title: 'Decide on living room rug cleaning', usual_minutes: 15 },
    { id: 's5', area: 'People', action: 'reply', state: 'to do', title: 'Confirm the weekend dinner plans', usual_minutes: 5 },
    { id: 's6', area: 'Health and insurance', action: 'call', state: 'to do', title: 'Call insurer about the claim letter', usual_minutes: 20 },
    { id: 's7', area: 'Money and admin', action: 'sign or pay', state: 'done', title: 'Pay the water bill', usual_minutes: 5 },
  ].map((i) => ({ plate_on: today, ...i }));
}

export const SAMPLE_STATUS = 'WhatsApp can’t be read. Tap to see why.';
