// The garden game (the full one: beds, seeds, water). Its row is under More for both parents (GARDEN_LIVE), once its database is live.
// It is its own page, garden/index.html, shown in a frame over the app so its styles and the app's never mix.
// The frame reads window.homeBaseGarden: in the sample it plays on made-up data; signed in, every tap calls
// the database through rpc (the functions of the migrations 013400 to 013600).
export const GARDEN_LIVE = true;
export const GARDEN_GAME = GARDEN_LIVE || new URLSearchParams(location.search).has('garden');

// Shuts the open garden, if there is one. Kept here so the app can forget it from one place (wipe() in app.js).
let shut = null;

export function openGardenGame({ sample, rpc }) {
  if (document.getElementById('garden-game')) return;
  const box = document.createElement('div');
  box.id = 'garden-game';
  box.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#1d241b';
  const frame = document.createElement('iframe');
  let open = true;
  // The whole garden lives in the frame: what is drawn, its timers, a seed picked but not planted yet. Taking the frame away
  // ends all of it. What could outlive the frame is a call: one still waiting in the garden's own line, or one already on its way.
  // So a garden that has been shut can ask the database nothing more, and an answer that comes back late is not handed over.
  const end = () => {
    if (!open) return;
    open = false; shut = null;
    if (window.homeBaseGarden === io) delete window.homeBaseGarden;
    frame.removeAttribute('src'); box.remove();
  };
  const closed = () => new Error('The garden is closed.');
  const ask = (name, args) => (open ? Promise.resolve(rpc(name, args)).then((answer) => { if (!open) throw closed(); return answer; }, (err) => { throw open ? err : closed(); })
    : Promise.reject(closed()));
  const close = () => { end(); const row = document.getElementById('more-garden-game'); if (row) row.focus(); };
  const io = sample ? { sample: true, close } : { rpc: ask, close };
  window.homeBaseGarden = io;
  shut = end;
  frame.title = 'The garden';
  frame.src = 'garden/index.html';
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
  box.append(frame);
  document.body.append(box);
  frame.addEventListener('load', () => { if (open) frame.contentWindow.focus(); });
}

// Nothing of the garden stays: for Sign out, and for a sign-in that ran out before the other parent signs in. Called from wipe().
export function shutGardenGame() {
  if (shut) shut();
  document.getElementById('garden-game')?.remove();
  delete window.homeBaseGarden;
}
