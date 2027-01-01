// Line icons: stroke 1.75 at 24, rounded ends, no fill (references 1E and 3J).
// Colour comes from the surrounding text colour.
const P = {
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.75h17M8 3v4M16 3v4M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01"/>',
  areas: '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6Z"/><path d="M4 7.6 12 12l8-4.4M12 12v8.8"/>',
  threads: '<path d="M6 4.5h12a3 3 0 0 1 3 3V14a3 3 0 0 1-3 3h-6.5L7 20.5V17H6a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3Z"/><path d="M8 9.25h8M8 12.5h5"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  back: '<path d="M19.5 12H5M11 6l-6 6 6 6"/>',
  // Areas (reference 1E).
  kids: '<path d="M12 3.5L8 5.5L8 10L12 12L16 10L16 5.5ZM8 5.5L12 7.5L16 5.5M12 7.5L12 12M7.75 11L3.75 13L3.75 17.5L7.75 19.5L11.75 17.5L11.75 13ZM3.75 13L7.75 15L11.75 13M7.75 15L7.75 19.5M16.25 11L12.25 13L12.25 17.5L16.25 19.5L20.25 17.5L20.25 13ZM12.25 13L16.25 15L20.25 13M16.25 15L16.25 19.5"/>',
  health: '<path d="M12 3c2.2 1.6 4.6 2.4 7 2.5v5.7c0 4.6-3 8-7 9.8-4-1.8-7-5.2-7-9.8V5.5C7.4 5.4 9.8 4.6 12 3Z"/><path d="M10.5 8.5h3v2.25h2.25v3H13.5V16h-3v-2.25H8.25v-3h2.25Z"/>',
  home: '<path d="M3 11.2 12 3.5l9 7.7M16.5 7.3V4.5h2v4.5M5.5 9.3V20h4.5v-5.5h4V20h4.5V9.3"/>',
  food: '<path d="M3 11h18c0 4.7-3.8 8.5-8.5 8.5h-1C6.8 19.5 3 15.7 3 11Z"/><path d="M3.5 11c.5-1.4 4-2.4 8.5-2.4s8 1 8.5 2.4M12.5 10.2 18.6 3.8"/>',
  purchases: '<path d="M5.2 8h13.6l1 12a1 1 0 0 1-1 1H5.2a1 1 0 0 1-1-1Z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
  money: '<path d="M13 21H5.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h8l4 4v4.5"/><path d="M13.5 3v4h4M8 9.5h6M8 12.5h4"/><circle cx="16.5" cy="17" r="3.75"/>',
  people: '<circle cx="8.5" cy="8.5" r="3.25"/><path d="M2.5 20v-1.5c0-2.6 2.7-4.3 6-4.3s6 1.7 6 4.3V20"/><path d="M14.5 11.4c-.9-.5-1.2-1.6-1.2-2.9 0-1.9 1.2-3.3 2.9-3.3s2.9 1.4 2.9 3.3c0 1.3-.3 2.4-1.2 2.9M15.5 14.2c3.3-.4 6 1.1 6 3.6V20"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 11.5c5.8 2 12.2 2 18 0"/><rect x="10.75" y="11.5" width="2.5" height="3" rx=".5"/>',
  hussain: '<path d="M14.5 3a6.5 6.5 0 1 0 4.8 10.9A5.2 5.2 0 0 1 14.5 3Z"/><path d="M2.5 17.5c1.5-.6 2.6-1.6 4.5-1.6 1.6 0 3.4 1.4 5.5 1.4h4.5l3-1.8M7 20.5c1.2-.5 2.3-.9 3.5-.9h5.5"/>',
  cleaning: '<path d="M14 3.5 9.5 13M6.5 12.5l7 3.2-1.3 4.8H4.5Z"/><path d="M8 20.5l1-3M11 20.5l.6-2"/>',
  // Money categories (reference 5A).
  eating: '<path d="M7 3.5v17M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5M16.5 20.5v-7M16.5 13.5c-2 0-3-1.8-3-4.8s1.3-5.2 3-5.2Z"/>',
  bill: '<path d="M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  repeat: '<path d="M4.5 11a7.5 7.5 0 0 1 13-4.6L20 9M20 4.5V9h-4.5M19.5 13a7.5 7.5 0 0 1-13 4.6L4 15M4 19.5V15h4.5"/>',
  // Lists and actions.
  calls: '<path d="M7.6 3.5H5.2a1.7 1.7 0 0 0-1.7 1.9C4.4 13.6 10.4 19.6 18.6 20.5a1.7 1.7 0 0 0 1.9-1.7v-2.4a1.4 1.4 0 0 0-1-1.3l-3-.9a1.4 1.4 0 0 0-1.4.4l-1.2 1.3a11.3 11.3 0 0 1-5.8-5.8l1.3-1.2a1.4 1.4 0 0 0 .4-1.4l-.9-3a1.4 1.4 0 0 0-1.3-1Z"/>',
  errands: '<path d="M3 10h18l-1.8 9.2a1.5 1.5 0 0 1-1.5 1.3H6.3a1.5 1.5 0 0 1-1.5-1.3Z"/><path d="M8 10a4 4 0 0 1 8 0M9.5 13.5v4M12 13.5v4M14.5 13.5v4"/>',
  handed: '<path d="M14.5 3a6.5 6.5 0 1 0 4.8 10.9A5.2 5.2 0 0 1 14.5 3Z"/><path d="M2.5 17.5c1.5-.6 2.6-1.6 4.5-1.6 1.6 0 3.4 1.4 5.5 1.4h4.5l3-1.8M7 20.5c1.2-.5 2.3-.9 3.5-.9h5.5"/>',
  settings: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
  signout: '<path d="M14 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h8M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  phone: '<path d="M7.6 3.5H5.2a1.7 1.7 0 0 0-1.7 1.9C4.4 13.6 10.4 19.6 18.6 20.5a1.7 1.7 0 0 0 1.9-1.7v-2.4a1.4 1.4 0 0 0-1-1.3l-3-.9a1.4 1.4 0 0 0-1.4.4l-1.2 1.3a11.3 11.3 0 0 1-5.8-5.8l1.3-1.2a1.4 1.4 0 0 0 .4-1.4l-.9-3a1.4 1.4 0 0 0-1.3-1Z"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.75"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/>',
  map: '<path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.25"/>',

};

export function icon(name, { size = 24, label = '', fill = 'none' } = {}) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${fill}" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
    ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">${P[name]}</svg>`;
}

// The icon for each area, by its name in the database.
export const AREA_ICON = {
  'Kids': 'kids',
  'Health and insurance': 'health',
  'Home': 'home',
  'Cleaning': 'cleaning',
  'Food': 'food',
  'Purchases': 'purchases',
  'Money and admin': 'money',
  'People': 'people',
  'My work': 'work',
  'Hussain': 'hussain',
};
