// System, under More (Stage 5, reference 4A): what went wrong and what to do, then every check by its real name.
// h is public.system_health(): {as_of, problems: [{key, line, detail, fix}], checks: [{key, name, ok, detail}],
// last_backup: {date, items}}. If the database does not have it yet, or could not be read, h is null and
// Today's line comes from the older sources (backup.js, telegram.js) as before.
import { esc, header } from './ui.js';
import { renderPhone } from './phone.js';
import { renderHelp } from './help.js';

const curly = (s) => String(s || '').replace(/'/g, '’');
const at = (iso) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
const slugOf = (key) => String(key || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

// Today's line: the first problem by name (H19, U25), and how many more. Must fit one line at 390 wide.
export function systemLine(h) {
  const p = (h && h.problems) || [];
  if (!p.length) return '';
  return `${curly(p[0].line)}${p.length > 1 ? ` And ${p.length - 1} more.` : ''}`;
}

function lastBackup(b) {
  if (!b || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return 'No backup saved yet.';
  const d = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(`${b.date}T12:00:00Z`));
  return `Last backup: ${d}, ${Number(b.items) || 0} items.`;
}

// sys: { health, working, error, phone }
export function renderSystem({ sys }) {
  const h = sys.health;
  const problems = (h && h.problems) || [];
  const checks = (h && h.checks) || [];
  return `${header({ id: 'system', title: 'System', back: 'More' })}
    <section class="run-panel" id="system-now" aria-labelledby="system-now-title">
      <h2 class="run-title" id="system-now-title">${!h ? 'Not checked yet' : problems.length ? (problems.length === 1 ? 'One thing needs a look' : `${problems.length} things need a look`) : 'Everything is working'}</h2>
      <p class="run-sub" id="system-as-of">${h ? `Checked at ${esc(at(h.as_of))}. ${esc(lastBackup(h.last_backup))}` : 'Press Check now.'}</p>
      ${sys.error ? `<p class="run-line" id="system-error" role="alert">${esc(sys.error)}</p>` : ''}
      <button class="btn-primary btn-wide" id="system-check" type="button" ${sys.working ? 'disabled' : ''}>${sys.working ? 'Checking' : 'Check now'}</button>
    </section>
    ${problems.map((p) => `
    <section class="run-panel" id="system-p-${esc(slugOf(p.key))}">
      <div class="run-status"><span class="tag tag-warn">Needs a look</span></div>
      <p class="run-line"><strong>${esc(curly(p.line))}</strong></p>
      <p class="run-line">${esc(curly(p.detail))}</p>
      <p class="run-count">${esc(curly(p.fix))}</p>
    </section>`).join('')}${renderPhone(sys.phone)}
    ${checks.length ? `
    <section class="run-panel" id="system-checks" aria-labelledby="system-checks-title">
      <h2 class="run-title" id="system-checks-title">Every check</h2>
      ${checks.map((c) => `
      <div class="sys-row" id="system-c-${esc(slugOf(c.key))}">
        <p class="run-line">${esc(curly(c.name))}</p>
        <span class="tag ${c.ok ? 'tag-done' : 'tag-warn'}">${c.ok ? 'Fine' : 'Needs a look'}</span>
        <p class="run-count">${esc(curly(c.detail))}</p>
      </div>`).join('')}
    </section>` : ''}${renderHelp()}`;
}
