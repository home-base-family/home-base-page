// Line icons: stroke 1.75 at 24, rounded ends, no fill (references 1E and 3J).
// Colour comes from the surrounding text colour.
const P = {
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.75h17M8 3v4M16 3v4M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01"/>',
  areas: '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6Z"/><path d="M4 7.6 12 12l8-4.4M12 12v8.8"/>',
  threads: '<path d="M6 4.5h12a3 3 0 0 1 3 3V14a3 3 0 0 1-3 3h-6.5L7 20.5V17H6a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3Z"/><path d="M8 9.25h8M8 12.5h5"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};

export function icon(name, { size = 24, label = '' } = {}) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
    ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">${P[name]}</svg>`;
}
