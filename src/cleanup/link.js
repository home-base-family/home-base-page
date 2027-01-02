// The few things app.js needs to show the clean-up screen: which api to use, whether More shows its row, and
// mounting the screen into the app's page. Everything else stays in logic.js and view.js.
import { cleanupApi } from './logic.js';
import { sampleApi } from './sample.js';
import { mountCleanup } from './view.js';

let api = null; let live = null;
// One api for the page: the made-up one in ?sample, else the four database calls.
export function cleanupApiFor({ sample, db, me }) {
  if (!api) api = sample ? sampleApi({ me }) : cleanupApi(db);
  return api;
}
// How many areas still wait for their yes; null when there is nothing to clean up or it is not set up (no row then).
export async function cleanupLeft(a) {
  try { const areas = await a.areas(); return areas.length ? areas.filter((x) => !x.approved).length : null; } catch { return null; }
}
// Called by the app each time it draws while the route is the clean-up: mounts once, then leaves the screen alone.
export function showCleanup(screen, { api: a, me, back = 'More' }) {
  if (live && live.el.isConnected) return;
  leaveCleanup();
  screen.innerHTML = '<div id="cleanup-root"></div>';
  const el = screen.firstElementChild;
  live = { el, ...mountCleanup(el, { api: a, me, back }) };
}
export function leaveCleanup() { if (live) { live.unmount(); live = null; } }
