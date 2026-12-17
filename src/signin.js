// Sign-in (reference 3B), by a 6-digit email code instead of a link.
// Stage 'email': ask for the address. Stage 'code': type the code from the email.
import { medallion } from './ornaments/medallion.js';
import { divider } from './ornaments/divider.js';
import { cornerLarge } from './ornaments/corner-large.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function renderSignin({ stage, email = '', error = '', working = '', waitSeconds = 0 }) {
  const err = error ? `<p class="field-error" id="signin-error" role="alert">${esc(error)}</p>` : '';
  const spinner = '<span class="spinner" aria-hidden="true"></span>';
  let form;
  if (stage === 'code') {
    form = `
      <p class="signin-sent" id="signin-sent">We sent a code to <strong>${esc(email)}</strong>. It can take a minute to arrive.</p>
      <label class="field-label" for="signin-code">Code from the email</label>
      <input class="field field-code${error ? ' has-error' : ''}" id="signin-code" name="code"
        type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6"
        placeholder="6 digits" aria-describedby="signin-error">
      ${err}
      <button class="btn-primary btn-wide" id="signin-verify" type="submit" ${working ? 'disabled' : ''}>
        ${working === 'verify' ? `${spinner}Signing in` : 'Sign in'}</button>
      <div class="signin-more">
        <button class="btn-text" id="signin-resend" type="button" ${waitSeconds || working ? 'disabled' : ''}>
          ${working === 'send' ? 'Sending' : waitSeconds ? `Send a new code in ${waitSeconds}s` : 'Send a new code'}</button>
        <button class="btn-text" id="signin-change-email" type="button">Use a different email</button>
      </div>`;
  } else {
    form = `
      <label class="field-label" for="signin-email">Email</label>
      <input class="field${error ? ' has-error' : ''}" id="signin-email" name="email" type="email"
        inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"
        value="${esc(email)}" aria-describedby="signin-error">
      ${err}
      <button class="btn-primary btn-wide" id="signin-send" type="submit" ${working ? 'disabled' : ''}>
        ${working === 'send' ? `${spinner}Sending` : 'Send me a code'}</button>`;
  }
  return `
    <div class="corner-large corner-large-left">${cornerLarge()}</div>
    <div class="corner-large corner-large-right">${cornerLarge({ right: true })}</div>
    <div class="signin">
      <div class="signin-medallion">${medallion({ height: 180 })}</div>
      <h1 class="signin-title">Home Base</h1>
      <p class="signin-sub">Your home, in one place.</p>
      <div class="divider">${divider()}</div>
      <form class="signin-form" id="signin-form" novalidate>${form}</form>
      <p class="signin-note">Only this family can sign in.</p>
    </div>`;
}
