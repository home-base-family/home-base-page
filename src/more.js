// More (reference 3C): three groups with diamond dividers. Only what exists is
// listed; later stages add their rows (Trips and events, garden, review, time,
// money, food, settings, system).
import { TIME_ON } from './time.js';
import { GARDEN_ON } from './garden.js';
import { icon } from './icons.js';
import { diamondDivider } from './ornaments/diamond-divider.js';
import { esc, header } from './ui.js';

function row({ id, iconName, label, count = null, go }) {
  return `<div class="menu-item">
    <button class="menu-row" id="more-${id}" type="button" data-go="${go}">
      <span class="menu-icon">${icon(iconName, { size: 24 })}</span>
      <span class="menu-label">${esc(label)}</span>
      ${count != null ? `<span class="count${count ? '' : ' is-zero'}" aria-label="${count} open">${count}</span>` : ''}
      <span class="menu-chevron">${icon('chevron', { size: 20 })}</span>
    </button></div>`;
}

export function renderMore({ person, other, counts, food = false, system = false, settings = false, channels = false, gardenGame = false, money = false }) {
  return `${header({ id: 'more', title: 'More' })}
    <div class="menu-group">
      ${row({ id: 'calls', iconName: 'calls', label: 'Calls', count: counts.calls, go: 'calls' })}
      ${row({ id: 'errands', iconName: 'errands', label: 'Errands', count: counts.errands, go: 'errands' })}
      ${row({ id: 'handed', iconName: 'handed', label: `For ${other.name}`, count: counts.handed, go: 'handed' })}
    </div>
    <div class="diamond-sep">${diamondDivider()}</div>
    <div class="menu-group">
      ${row({ id: 'purchases', iconName: 'purchases', label: 'Things to buy', count: counts.purchases, go: 'purchases' })}
      ${money ? row({ id: 'money', iconName: 'money', label: 'Money', go: 'money' }) : ''}
      ${food ? row({ id: 'food', iconName: 'food', label: 'Food', go: 'food' }) : ''}
      ${counts.cleanup != null ? row({ id: 'cleanup', iconName: 'cleaning', label: 'Clean-up', count: counts.cleanup, go: 'cleanup' }) : ''}
    </div>
    <div class="diamond-sep">${diamondDivider()}</div>
    <div class="menu-group">
      ${GARDEN_ON ? row({ id: 'garden', iconName: 'star', label: 'Your garden', go: 'garden' }) : ''}
      ${gardenGame ? row({ id: 'garden-game', iconName: 'star', label: 'The garden', go: 'garden-game' }) : ''}
      ${counts.closing != null ? row({ id: 'closing', iconName: 'tick', label: 'Did this happen?', count: counts.closing, go: 'closing' }) : ''}
      ${counts.motion != null ? row({ id: 'motion', iconName: 'threads', label: 'In motion', count: counts.motion, go: 'motion' }) : ''}
      ${row({ id: 'review', iconName: 'tick', label: 'Weekly review', count: counts.review ?? null, go: 'review' })}
      ${TIME_ON ? row({ id: 'time', iconName: 'today', label: 'Your time', go: 'time' }) : ''}
    </div>
    <div class="diamond-sep">${diamondDivider()}</div>
    <div class="menu-group">
      ${system ? row({ id: 'system', iconName: 'home', label: 'System', go: 'system' }) : ''}
      ${settings ? row({ id: 'settings', iconName: 'settings', label: 'Settings', go: 'settings' }) : ''}
      ${channels ? row({ id: 'channels', iconName: 'calls', label: 'WhatsApp and texts', go: 'channels' }) : ''}
      ${row({ id: 'telegram', iconName: 'threads', label: 'Telegram', go: 'telegram' })}
      <div class="menu-item"><div class="menu-row is-static" id="more-signed-in"><span class="menu-icon">${icon('people', { size: 24 })}</span>
        <span class="menu-label">Signed in as ${esc(person.name)}</span></div></div>
      <div class="menu-item"><button class="menu-row" id="more-signout" type="button">
        <span class="menu-icon">${icon('signout', { size: 24 })}</span><span class="menu-label">Sign out on this device</span></button></div>
      <div class="menu-item"><button class="menu-row" id="more-signout-all" type="button">
        <span class="menu-icon">${icon('signout', { size: 24 })}</span><span class="menu-label">Sign out on all my devices</span></button></div>
    </div>`;
}
