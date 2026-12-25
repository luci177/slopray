import { renderFixPrompt } from './prompt.mjs';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Render a self-contained, zero-dependency, accessible interactive HTML X-ray report.
 * Intentionally avoids AI-slop aesthetics (no purple gradients, no glassmorphism soup).
 */
export function renderHtml(report) {
  const fixPrompt = renderFixPrompt(report, { limit: 50 });
  const radius = 66;
  const circ = 2 * Math.PI * radius;
  const dash = Math.round((Math.max(0, Math.min(100, report.score)) / 100) * circ);
  const embedded = safeJson({
    target: report.target,
    score: report.score,
    grade: report.grade,
    label: report.label,
    color: report.color,
    verdict: report.verdict,
    stats: report.stats,
    bySeverity: report.bySeverity,
    categories: report.categories,
    hotspots: report.hotspots,
    findings: report.findings,
  });

  const catCards = report.categories
    .map((cat) => {
      const pct = Math.max(0, Math.min(100, cat.score));
      const barTone = cat.score >= 60 ? 'crit' : cat.score >= 30 ? 'warn' : cat.score > 0 ? 'info' : 'clean';
      return `<button type="button" class="cat-card" data-category="${escHtml(cat.id)}" aria-pressed="false">
        <div class="cat-head">
          <span class="cat-name">${escHtml(cat.label)}</span>
          <span class="cat-score" data-tone="${barTone}">${cat.score}</span>
        </div>
        <div class="meter" aria-hidden="true"><span class="meter-fill" data-tone="${barTone}" style="width:${pct}%"></span></div>
        <div class="cat-meta">${cat.count === 0 ? 'Clean' : `${cat.count} finding${cat.count === 1 ? '' : 's'}`}</div>
      </button>`;
    })
    .join('\n');

  const hotspotRows =
    report.hotspots.length === 0
      ? '<p class="muted">No hotspot files. Everything scanned clean.</p>'
      : report.hotspots
          .map((h) => {
            const maxW = report.hotspots[0].weight || 1;
            const pct = Math.max(8, Math.round((h.weight / maxW) * 100));
            return `<button type="button" class="hotspot-row" data-file="${escHtml(h.file)}">
              <span class="hotspot-path">${escHtml(h.file)}</span>
              <span class="hotspot-bar" aria-hidden="true"><span style="width:${pct}%"></span></span>
              <span class="hotspot-count">${h.count} hit${h.count === 1 ? '' : 's'}</span>
            </button>`;
          })
          .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>slopray — ${escHtml(report.target)} (${report.score}/100 Grade ${escHtml(report.grade)})</title>
  <style>
    :root {
      --bg-light: #f4f1ea;
      --surface-light: #fffdf8;
      --surface-2-light: #ebe6db;
      --ink-light: #16181d;
      --muted-light: #59606c;
      --border-light: #cfc8b8;
      --accent-light: #c8322b;
      --clean-light: #1f7a3d;
      --warn-light: #9e6200;
      --info-light: #1b5fa8;

      --bg-dark: #0c1015;
      --surface-dark: #131922;
      --surface-2-dark: #1b2330;
      --ink-dark: #eef2f6;
      --muted-dark: #97a3b3;
      --border-dark: #2c3747;
      --accent-dark: #ff6b5b;
      --clean-dark: #3fb950;
      --warn-dark: #e3a02d;
      --info-dark: #58a6ff;

      --bg: var(--bg-light);
      --surface: var(--surface-light);
      --surface-2: var(--surface-2-light);
      --ink: var(--ink-light);
      --muted: var(--muted-light);
      --border: var(--border-light);
      --accent: var(--accent-light);
      --clean: var(--clean-light);
      --warn: var(--warn-light);
      --info: var(--info-light);
      --grade-color: ${escHtml(report.color)};

      color-scheme: light dark;
      --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      scrollbar-color: var(--border) var(--bg);
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: var(--bg-dark);
        --surface: var(--surface-dark);
        --surface-2: var(--surface-2-dark);
        --ink: var(--ink-dark);
        --muted: var(--muted-dark);
        --border: var(--border-dark);
        --accent: var(--accent-dark);
        --clean: var(--clean-dark);
        --warn: var(--warn-dark);
        --info: var(--info-dark);
      }
    }

    @supports (color: light-dark(white, black)) {
      :root {
        --bg: light-dark(var(--bg-light), var(--bg-dark));
        --surface: light-dark(var(--surface-light), var(--surface-dark));
        --surface-2: light-dark(var(--surface-2-light), var(--surface-2-dark));
        --ink: light-dark(var(--ink-light), var(--ink-dark));
        --muted: light-dark(var(--muted-light), var(--muted-dark));
        --border: light-dark(var(--border-light), var(--border-dark));
        --accent: light-dark(var(--accent-light), var(--accent-dark));
        --clean: light-dark(var(--clean-light), var(--clean-dark));
        --warn: light-dark(var(--warn-light), var(--warn-dark));
        --info: light-dark(var(--info-light), var(--info-dark));
      }
    }

    :root[data-theme="light"] { color-scheme: light; }
    :root[data-theme="dark"] { color-scheme: dark; }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    .skip-link {
      position: fixed;
      top: 0.75rem;
      left: 0.75rem;
      z-index: 50;
      background: var(--ink);
      color: var(--bg);
      padding: 0.5rem 0.9rem;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 600;
    }
    .visually-hidden:where(:not(:focus-within, :active)) {
      position: absolute !important;
      clip-path: inset(50%) !important;
      overflow: hidden !important;
      width: 1px !important;
      height: 1px !important;
      margin: -1px !important;
      padding: 0 !important;
      border: 0 !important;
      white-space: nowrap !important;
    }

    :where(a, button, input, select, summary):focus-visible {
      outline: 2px solid var(--info);
      outline-offset: 2px;
    }

    .shell {
      max-width: 1120px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 4rem;
    }

    header.topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid var(--border);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      font-family: var(--font-mono);
      font-weight: 700;
      letter-spacing: 0.1em;
      font-size: 0.95rem;
    }

    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      background: var(--grade-color);
      display: inline-block;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }

    button.btn {
      font: inherit;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--ink);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      min-block-size: 34px;
      min-inline-size: 34px;
      padding: 0.4rem 0.8rem;
      cursor: pointer;
    }
    button.btn:hover { background: var(--surface-2); }
    button.btn-primary {
      background: var(--ink);
      color: var(--bg);
      border-color: var(--ink);
    }
    button.btn-primary:hover { opacity: 0.9; background: var(--ink); }

    .copy { position: relative; display: inline-flex; align-items: center; gap: 0.4rem; }
    .tip {
      font-size: 0.78rem;
      font-family: var(--font-mono);
      color: var(--clean);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .copy-button[data-copied] + .tip { opacity: 1; }
    .copy-button[data-failed] + .tip { opacity: 1; color: var(--accent); }

    .hero {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 2rem;
      align-items: center;
      padding: 2rem 0;
      border-bottom: 1px solid var(--border);
    }

    @media (max-width: 720px) {
      .hero { grid-template-columns: 1fr; justify-items: start; gap: 1.25rem; }
    }

    .gauge-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.65rem;
    }

    .gauge-ring {
      transition: stroke-dasharray 0.7s ease-out;
    }
    @media (prefers-reduced-motion: reduce) {
      .gauge-ring, .tip { transition: none; }
    }

    .grade-stamp {
      font-family: var(--font-mono);
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 0.3rem 0.75rem;
      border: 2px solid var(--grade-color);
      border-radius: 6px;
      color: var(--ink);
      background: var(--surface);
    }

    h1 {
      margin: 0 0 0.4rem;
      font-size: clamp(1.5rem, 3vw, 2.2rem);
      line-height: 1.2;
      letter-spacing: -0.02em;
    }

    .verdict {
      margin: 0 0 1rem;
      font-size: 1.05rem;
      color: var(--muted);
      font-family: var(--font-mono);
    }

    .stats-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1.5rem;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      color: var(--muted);
    }
    .stats-row strong { color: var(--ink); }

    section { margin-top: 2rem; }
    h2 {
      font-size: 0.8rem;
      font-family: var(--font-mono);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--muted);
      margin: 0 0 0.9rem;
    }

    .cat-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
      gap: 0.75rem;
    }

    .cat-card {
      text-align: left;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem 0.9rem;
      color: var(--ink);
      cursor: pointer;
      font: inherit;
    }
    .cat-card:hover { background: var(--surface-2); }
    .cat-card[aria-pressed="true"] { border-color: var(--info); box-shadow: 0 0 0 1px var(--info); }
    .cat-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.5rem; }
    .cat-name { font-weight: 650; font-size: 0.92rem; }
    .cat-score { font-family: var(--font-mono); font-weight: 700; font-size: 1.05rem; }
    .cat-score[data-tone="crit"] { color: var(--accent); }
    .cat-score[data-tone="warn"] { color: var(--warn); }
    .cat-score[data-tone="info"] { color: var(--info); }
    .cat-score[data-tone="clean"] { color: var(--clean); }
    .meter { height: 7px; border-radius: 3px; background: var(--surface-2); overflow: hidden; margin-bottom: 0.45rem; }
    .meter-fill { display: block; height: 100%; border-radius: 3px; }
    .meter-fill[data-tone="crit"] { background: var(--accent); }
    .meter-fill[data-tone="warn"] { background: var(--warn); }
    .meter-fill[data-tone="info"] { background: var(--info); }
    .meter-fill[data-tone="clean"] { background: var(--clean); }
    .cat-meta { font-family: var(--font-mono); font-size: 0.78rem; color: var(--muted); }

    .hotspots {
      display: grid;
      gap: 0.4rem;
    }
    .hotspot-row {
      display: grid;
      grid-template-columns: minmax(180px, 1.4fr) 1fr auto;
      gap: 0.8rem;
      align-items: center;
      padding: 0.5rem 0.75rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--ink);
      font-family: var(--font-mono);
      font-size: 0.82rem;
      text-align: left;
      cursor: pointer;
    }
    .hotspot-row:hover { background: var(--surface-2); }
    .hotspot-row[aria-pressed="true"] { border-color: var(--info); }
    .hotspot-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hotspot-bar { height: 6px; background: var(--surface-2); border-radius: 2px; overflow: hidden; }
    .hotspot-bar > span { display: block; height: 100%; background: var(--grade-color); }
    .hotspot-count { color: var(--muted); }

    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
      margin-bottom: 1rem;
    }
    .controls label { font-size: 0.82rem; font-family: var(--font-mono); color: var(--muted); }
    .controls input, .controls select {
      font: inherit;
      font-size: 0.85rem;
      background: var(--surface);
      color: var(--ink);
      border: 1px solid var(--border);
      border-radius: 6px;
      min-block-size: 34px;
      padding: 0.35rem 0.65rem;
    }
    .controls input[type="search"] { flex: 1 1 220px; }

    .findings-list {
      display: grid;
      gap: 0.65rem;
    }
    .finding-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-left: 4px solid var(--muted);
      border-radius: 6px;
      padding: 0.85rem 1rem;
    }
    .finding-card[data-sev="critical"] { border-left-color: var(--accent); }
    .finding-card[data-sev="high"] { border-left-color: var(--accent); }
    .finding-card[data-sev="medium"] { border-left-color: var(--warn); }
    .finding-card[data-sev="low"] { border-left-color: var(--info); }

    .finding-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.3rem;
    }
    .sev-tag {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 0.1rem 0.45rem;
      border-radius: 4px;
      background: var(--surface-2);
    }
    .finding-title { font-weight: 650; margin-left: 0.4rem; }
    .finding-loc { font-family: var(--font-mono); font-size: 0.8rem; color: var(--muted); }
    .finding-why { margin: 0.25rem 0; font-size: 0.9rem; color: var(--muted); }
    .finding-fix { margin: 0.25rem 0 0; font-size: 0.86rem; }
    .finding-code {
      margin: 0.55rem 0 0;
      padding: 0.5rem 0.7rem;
      background: var(--surface-2);
      border-radius: 4px;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      overflow-x: auto;
      white-space: pre;
    }

    .muted { color: var(--muted); }
    .empty-state {
      padding: 2rem;
      text-align: center;
      border: 1px dashed var(--border);
      border-radius: 8px;
      color: var(--muted);
      font-family: var(--font-mono);
    }

    footer {
      margin-top: 3rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: var(--muted);
    }
    footer a { color: var(--ink); }
  </style>
</head>
<body>
  <a href="#report-heading" class="skip-link visually-hidden">Skip to report</a>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>SLOPRAY</span>
        <span class="muted">v${escHtml(report.version)}</span>
      </div>
      <div class="top-actions">
        <span class="copy">
          <button type="button" class="btn btn-primary copy-button" command="--copy" commandfor="fix-prompt-data" aria-label="Copy AI fix prompt">Copy Fix Prompt</button>
          <span class="tip" role="status"></span>
        </span>
        <button type="button" class="btn" id="theme-toggle" aria-label="Toggle color theme">Theme</button>
      </div>
    </header>

    <main>
      <section class="hero" aria-label="Score summary">
        <div class="gauge-wrap">
          <svg width="164" height="164" viewBox="0 0 164 164" role="img" aria-label="Slop score ${report.score} out of 100">
            <title>Slop score ${report.score} out of 100, Grade ${escHtml(report.grade)}</title>
            <circle cx="82" cy="82" r="${radius}" fill="none" stroke="var(--surface-2)" stroke-width="15"/>
            <circle class="gauge-ring" cx="82" cy="82" r="${radius}" fill="none" stroke="${escHtml(report.color)}" stroke-width="15"
              stroke-dasharray="${dash} ${Math.round(circ)}" transform="rotate(-90 82 82)"/>
            <text x="82" y="88" text-anchor="middle" fill="var(--ink)" font-family="var(--font-mono)" font-size="44" font-weight="700">${report.score}</text>
            <text x="82" y="110" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" letter-spacing="1.5">SLOP / 100</text>
          </svg>
          <div class="grade-stamp">GRADE ${escHtml(report.grade)} · ${escHtml(report.label.toUpperCase())}</div>
        </div>
        <div>
          <h1 id="report-heading" tabindex="-1">${escHtml(report.target)}</h1>
          <p class="verdict">"${escHtml(report.verdict)}"</p>
          <div class="stats-row">
            <span><strong>${report.stats.filesScanned}</strong> files</span>
            <span><strong>${report.stats.totalLines.toLocaleString()}</strong> lines</span>
            <span><strong>${report.findings.length}</strong> findings</span>
            <span><strong>${report.bySeverity.critical}</strong> critical</span>
            <span><strong>${report.bySeverity.high}</strong> high</span>
            <span><strong>${report.stats.durationMs}ms</strong> offline scan</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="cats-heading">
        <h2 id="cats-heading">Categories (click to filter)</h2>
        <div class="cat-grid">
          ${catCards}
        </div>
      </section>

      <section aria-labelledby="hotspots-heading">
        <h2 id="hotspots-heading">Hotspot files</h2>
        <div class="hotspots">
          ${hotspotRows}
        </div>
      </section>

      <section aria-labelledby="findings-heading">
        <h2 id="findings-heading">Receipts (<span id="visible-count">${report.findings.length}</span>)</h2>
        <div class="controls">
          <label for="search-input" class="visually-hidden">Search findings</label>
          <input id="search-input" type="search" placeholder="Search file, rule ID, or snippet...">
          <label for="severity-select">Severity</label>
          <select id="severity-select">
            <option value="all">All</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button type="button" class="btn" id="clear-filters">Reset</button>
        </div>
        <div id="findings-list" class="findings-list"></div>
      </section>

      <textarea id="fix-prompt-data" class="visually-hidden" readonly aria-label="Generated AI fix prompt">${escHtml(fixPrompt)}</textarea>
    </main>

    <footer>
      <span>Generated offline by <strong>slopray</strong> · zero dependencies · zero LLM calls</span>
      <span><a href="https://github.com/luci177/slopray">github.com/luci177/slopray</a></span>
    </footer>
  </div>

  <script id="slopray-data" type="application/json">${embedded}</script>
  <script>
    (() => {
      const data = JSON.parse(document.getElementById('slopray-data').textContent);
      const state = { category: null, file: null, severity: 'all', q: '' };
      const listEl = document.getElementById('findings-list');
      const countEl = document.getElementById('visible-count');
      const searchEl = document.getElementById('search-input');
      const sevEl = document.getElementById('severity-select');
      const resetEl = document.getElementById('clear-filters');
      const themeBtn = document.getElementById('theme-toggle');

      function esc(str) {
        return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
      }

      function render() {
        const q = state.q.trim().toLowerCase();
        const filtered = data.findings.filter((f) => {
          if (state.category && f.category !== state.category) return false;
          if (state.file && f.file !== state.file) return false;
          if (state.severity !== 'all' && f.severity !== state.severity) return false;
          if (q) {
            const hay = (f.file + ' ' + f.ruleId + ' ' + f.title + ' ' + f.why + ' ' + (f.snippet || '')).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        countEl.textContent = String(filtered.length);
        if (filtered.length === 0) {
          listEl.innerHTML = '<div class="empty-state">No findings match the current filters.</div>';
          return;
        }

        listEl.innerHTML = filtered.map((f) => (
          '<article class="finding-card" data-sev="' + esc(f.severity) + '">' +
            '<div class="finding-top">' +
              '<div><span class="sev-tag">' + esc(f.severity) + '</span><span class="finding-title">' + esc(f.title) + '</span></div>' +
              '<div class="finding-loc">' + esc(f.file) + ':' + esc(f.line) + ' · ' + esc(f.ruleId) + '</div>' +
            '</div>' +
            '<p class="finding-why">' + esc(f.why) + '</p>' +
            '<p class="finding-fix"><strong>Fix:</strong> ' + esc(f.fix) + '</p>' +
            (f.snippet ? '<pre class="finding-code"><code>' + esc(f.snippet) + '</code></pre>' : '') +
          '</article>'
        )).join('');
      }

      document.querySelectorAll('.cat-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.category;
          state.category = state.category === cat ? null : cat;
          document.querySelectorAll('.cat-card').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.category === state.category)));
          render();
        });
      });

      document.querySelectorAll('.hotspot-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          const file = btn.dataset.file;
          state.file = state.file === file ? null : file;
          document.querySelectorAll('.hotspot-row').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.file === state.file)));
          render();
        });
      });

      searchEl.addEventListener('input', (e) => { state.q = e.target.value; render(); });
      sevEl.addEventListener('change', (e) => { state.severity = e.target.value; render(); });
      resetEl.addEventListener('click', () => {
        state.category = null;
        state.file = null;
        state.severity = 'all';
        state.q = '';
        searchEl.value = '';
        sevEl.value = 'all';
        document.querySelectorAll('.cat-card, .hotspot-row').forEach((b) => b.setAttribute('aria-pressed', 'false'));
        render();
      });

      // Theme toggle respecting system preference by default
      themeBtn.addEventListener('click', () => {
        const root = document.documentElement;
        const current = root.getAttribute('data-theme');
        if (!current) {
          const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          root.setAttribute('data-theme', sysDark ? 'light' : 'dark');
        } else {
          root.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
        }
      });

      // Copy button using Invoker Commands with click fallback + live-region dedupe
      const timers = new WeakMap();
      let lastMessage = '';
      function reportCopy(button, ok) {
        const tip = button.nextElementSibling;
        clearTimeout(timers.get(button));
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        let message = ok ? 'Copied' : 'Copy failed';
        if (message === lastMessage) message += '\\u00A0';
        lastMessage = message;
        tip.textContent = '';
        void button.offsetWidth;
        button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
        requestAnimationFrame(() => { tip.textContent = message; });
        timers.set(button, setTimeout(() => {
          button.removeAttribute('data-copied');
          button.removeAttribute('data-failed');
          tip.textContent = '';
        }, 2000));
      }
      function legacyCopy(text) {
        const prev = document.activeElement;
        const field = Object.assign(document.createElement('textarea'), { value: text });
        field.setAttribute('readonly', '');
        field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
        document.body.append(field);
        field.select();
        try { return document.execCommand('copy'); }
        finally { field.remove(); prev?.focus({ preventScroll: true }); }
      }
      async function copyTarget(button, target) {
        const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          reportCopy(button, true);
        } catch {
          reportCopy(button, legacyCopy(text));
        }
      }
      document.addEventListener('command', (event) => {
        if (event.command === '--copy') copyTarget(event.source, event.target);
      }, true);
      if (!('CommandEvent' in window)) {
        document.addEventListener('click', (event) => {
          if (event.defaultPrevented) return;
          const button = event.target.closest('button[command="--copy"]');
          if (!button) return;
          const target = document.getElementById(button.getAttribute('commandfor'));
          if (target) copyTarget(button, target);
        });
      }

      render();
    })();
  </script>
</body>
</html>
`;
}
