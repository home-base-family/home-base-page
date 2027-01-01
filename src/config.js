// Public settings for the page. Nothing here is secret.
// The publishable key is Supabase's key for web pages: its docs say it is safe to
// expose, because the database's access rules decide what anyone can reach.
// Never put a secret or server-side key here: only the publishable one.
export const SUPABASE_URL = 'https://zaevnocgkwqvyxizzzuj.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UxEFmLdzGnONcgQVoNyffg_KYis-uAp';
// The public half of the key that signs phone notifications (Stage 5). Empty = not made yet: the section stays hidden.
export const PHONE_KEY = 'BLB3rwCTbW5KhjHt__iCiS1U0YC5chfb9LKy-WSAn1bEcQhmaldMtF1lPegZNsFxFx6wOEahzOk6ufi6zjg537w';
// DRAFTS, switched off (stage/settings). Settings under More needs docs/drafts/settings/settings.sql live first.
export const SETTINGS_ON = true;
// Renaming and joining areas, on that same screen: its own switch. Stays off until everything in docs/drafts/settings/area-names.md is live.
export const AREAS_ON = false;
// How often the phones buzzed, in the weekly review (buzz_count is live).
export const BUZZ_ON = true;
// Tasks that repeat: the line on a task's screen. Off until docs/drafts/repeating-tasks/repeats.sql is live (without it no list can be read).
export const REPEATS_ON = true;
// Choosing the day (page/src/day.js). Off until its database part is live: with it on, the page reads items.back_on.
export const DAY_ON = true;
// An answer unlocks what waited on it (page/src/unlock.js). Off until its database part is live: with it on, the page reads item_waits.
export const UNLOCK_ON = true;
// "Not needed" on a task and in "What can wait?": closes it as dropped, with Undo. It needs no database part. Off until a parent's yes.
export const NOT_NEEDED_ON = false;
// A day that changes when life does: the line on Today about tasks the calendar check moved. Needs day_moves.sql live.
export const MOVES_ON = true;
export const HOUSEHOLD_TZ = 'America/New_York';
// Money (Stage 8) is a proposal: off on the real page until its database part is live and a parent says yes.
export const MONEY_ON = true;
