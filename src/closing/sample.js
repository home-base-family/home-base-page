// Made-up tasks for ?sample&closing, so each part of closing well has something to show. Nothing real.
const shift = (today, n) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export function closingSample(items, today, me, other) {
  const mine = { owner_id: me.id, owner: me.name, created_by: me.id, space: me.space };
  const at = (h) => { const d = new Date(); d.setHours(h, 10, 0, 0); return d.toISOString(); };
  const extra = [
    { id: 'cw1', area: 'Money and admin', action: 'pay', state: 'to do', title: 'Pay the snail for its dance lesson', due_on: shift(today, -3), closes: 'parent', ...mine },
    { id: 'cw2', area: 'Kids', action: 'reply', state: 'to do', title: 'Ask the moon office about its opening hours', due_on: shift(today, 4), closes: 'parent', ...mine },
    { id: 'cw3', area: 'Home', action: 'in person', state: 'to do', title: 'Take the paper dragon to be ironed', due_on: shift(today, -1), ...mine },
    { id: 'cw4', area: 'Purchases', action: 'buy', state: 'to do', title: 'Return window for the invisible hat', due_on: shift(today, -2), closes: 'itself', ...mine },
    { id: 'cw5', area: 'Home', state: 'done', title: 'Book a bath for the garden gnome', close_rule: 'confirmed', closed_at: at(9), closer: me.name, ...mine },
    { id: 'cw6', area: 'Food', state: 'done', title: 'Order a cake shaped like a cloud', close_rule: 'proof', close_note: 'The Cloud Cake Shop’s made-up email arrived at 2:40 PM.', closed_at: at(14), closer: 'Claude', ...mine },
    { id: 'cw7', area: 'People', state: 'done', title: 'The teddy bears’ open house', close_rule: 'passed', close_note: 'It was yesterday evening.', closed_at: at(7), closer: 'Claude', ...mine },
    { id: 'cw8', area: 'Purchases', state: 'dropped', title: 'Compare two flying carpets', close_rule: 'dropped', close_note: 'Dropped from "Did this happen?"', closed_at: at(11), closer: other.name, ...mine },
  ];
  // In motion: waiting on someone else, or with Claude. updated_at is the last change.
  const ago = (n) => `${shift(today, -n)}T15:00:00Z`;
  extra.push(
    { id: 'cw9', area: 'Home', state: 'waiting on others', title: 'Penguin to send the quote', updated_at: ago(9), next_check_on: shift(today, -1), ...mine },
    { id: 'cw10', area: 'Kids', state: 'waiting on others', title: 'Octopus coach to confirm the schedule', updated_at: ago(2), next_check_on: shift(today, 3), ...mine },
    { id: 'cw11', area: 'Purchases', state: 'claude working', title: 'Find three hats for a snowman', updated_at: ago(0), next_check_on: shift(today, 1), ...mine },
  );
  const sent = [{ item_id: 'cw2', sent_at: `${shift(today, -2)}T15:00:00Z`, channel: 'email', recipient_label: 'the moon office' }];
  return { items: [...items.filter((i) => !extra.some((e) => e.id === i.id)), ...extra], sent };
}
