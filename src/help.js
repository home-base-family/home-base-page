// "If something stops", at the foot of System under More (row OQ6a): either parent can follow it alone.
// Fixed words, nothing from the database, so it also shows when the checks could not be read.
// The longer pages: docs/guides/if-something-stops.md and if-home-base-is-lost-short.md. Change the words in both places.
import { esc } from './ui.js';

const HELP = [
  ['mac', 'The Mac is off', ['Nothing to do. Your lists, Telegram and the nightly backup don’t need it.']],
  ['claude', 'No new list, or Claude doesn’t answer', [
    'In Claude, open Settings, then Usage, to see when it comes back.',
    'Until then, use the app. Adding and Done still work.',
    'Look at your email yourself for those days.']],
  ['signin', 'The list says it couldn’t read your email or Slack', [
    'In Claude, open Settings, then Connectors.',
    'Connect it again with your own account. The next list reads it again.']],
  ['telegram', 'Nothing comes in Telegram', [
    'Use the app. It has everything.',
    'When Telegram is back, open More, then Telegram. If a post may be missing, press Send again.']],
  ['open', 'Home Base doesn’t load', [
    'Try the other phone, then wait 15 minutes.',
    'Look at status.supabase.com. If it reports trouble, wait. It is theirs to fix.',
    'Still nothing after an hour? On the Mac, open Claude Code in the home-base folder and say: “Something is wrong with Home Base. Only look for now, and change nothing until one of us says yes.”',
    'Don’t delete anything. Your lists are copied to Google Drive every night.']],
  ['phone', 'A phone is lost', [
    'iPhone: on another device, open icloud.com/find, choose the phone, then Mark As Lost.',
    'Telegram: on another device, open Settings, then Devices, and end that phone’s session.',
    'Home Base: on another device, open More, then Sign out on all my devices.',
    'Google: open myaccount.google.com, then Security, then Your devices, and sign the phone out.',
    'Claude: on a computer, open Settings, then Account, then Log out of all devices.',
    'If that phone got Home Base’s notifications, tell Claude Code. Only it can stop them.']],
];

export function renderHelp() {
  return `
    <section class="run-panel" id="system-help" aria-labelledby="system-help-title">
      <h2 class="run-title" id="system-help-title">If something stops</h2>
      <p class="run-sub">Tap what happened to see what to do.</p>
      ${HELP.map(([id, what, steps]) => `
      <details class="help-row" id="help-${id}">
        <summary>${esc(what)}</summary>
        <ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      </details>`).join('')}
    </section>`;
}
