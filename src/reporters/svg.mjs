function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(str, max) {
  const s = String(str ?? '');
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)) + '…';
}

/**
 * Compact flat README badge SVG (shields.io aesthetic, zero external fonts).
 */
export function renderBadgeSvg(report) {
  const left = 'slopray';
  const right = `${report.score}/100 · ${report.grade}`;
  const leftW = 62;
  const rightW = Math.max(76, right.length * 7.2 + 18);
  const totalW = Math.round(leftW + rightW);
  const color = report.color || '#3fb950';
  const title = `slopray score: ${report.score}/100 (Grade ${report.grade} - ${report.label})`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <rect width="${totalW}" height="22" rx="4" fill="#161b22"/>
  <rect x="${leftW}" width="${Math.round(rightW)}" height="22" rx="4" fill="${escXml(color)}"/>
  <rect x="${leftW}" width="6" height="22" fill="${escXml(color)}"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11" font-weight="600" text-anchor="middle">
    <text x="${leftW / 2}" y="15" fill="#f0f6fc">${escXml(left)}</text>
    <text x="${Math.round(leftW + rightW / 2)}" y="15" fill="#0d1117">${escXml(right)}</text>
  </g>
</svg>
`;
}

/**
 * Shareable 1200x630 editorial X-ray scorecard SVG for READMEs, PRs, and social previews.
 * Designed intentionally WITHOUT generic purple/indigo AI gradients.
 */
export function renderCardSvg(report) {
  const accent = report.color || '#3fb950';
  const topFindings = report.findings.slice(0, 3);
  const radius = 84;
  const circ = 2 * Math.PI * radius;
  const dash = Math.round((Math.max(0, Math.min(100, report.score)) / 100) * circ);

  const catRows = report.categories
    .map((cat, idx) => {
      const y = 212 + idx * 54;
      const barW = 360;
      const fillW = Math.round((Math.max(0, Math.min(100, cat.score)) / 100) * barW);
      const barColor = cat.score >= 60 ? '#e5534b' : cat.score >= 30 ? '#d29922' : cat.score > 0 ? '#58a6ff' : '#3fb950';
      const countText = cat.count === 0 ? 'CLEAN' : `${cat.count} HIT${cat.count === 1 ? '' : 'S'}`;
      return `
    <g transform="translate(460, ${y})">
      <text x="0" y="0" fill="#e6edf3" font-size="16" font-weight="600">${escXml(cat.label)}</text>
      <text x="${barW}" y="0" fill="#8b949e" font-size="13" text-anchor="end">${escXml(countText)}  ·  ${cat.score}</text>
      <rect x="0" y="12" width="${barW}" height="12" rx="3" fill="#21262d"/>
      <rect x="0" y="12" width="${fillW}" height="12" rx="3" fill="${barColor}"/>
    </g>`;
    })
    .join('');

  const findingCards =
    topFindings.length === 0
      ? `
    <g transform="translate(880, 212)">
      <rect x="0" y="0" width="268" height="292" rx="8" fill="#0d1117" stroke="#238636" stroke-width="1.5"/>
      <text x="24" y="126" fill="#3fb950" font-size="22" font-weight="700">ZERO SLOP</text>
      <text x="24" y="158" fill="#8b949e" font-size="14">No fake tests, swallowed</text>
      <text x="24" y="180" fill="#8b949e" font-size="14">errors, purple gradients,</text>
      <text x="24" y="202" fill="#8b949e" font-size="14">or secret leaks found.</text>
    </g>`
      : topFindings
          .map((f, idx) => {
            const y = 200 + idx * 102;
            const sevColor = f.severity === 'critical' ? '#ff4d6d' : f.severity === 'high' ? '#e5534b' : f.severity === 'medium' ? '#d29922' : '#8b949e';
            return `
    <g transform="translate(880, ${y})">
      <rect x="0" y="0" width="268" height="88" rx="8" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
      <rect x="0" y="0" width="4" height="88" rx="2" fill="${sevColor}"/>
      <text x="16" y="24" fill="${sevColor}" font-size="11" font-weight="700" letter-spacing="0.08em">${escXml(f.severity.toUpperCase())}</text>
      <text x="252" y="24" fill="#8b949e" font-size="11" text-anchor="end">${escXml(truncate(`${f.file}:${f.line}`, 24))}</text>
      <text x="16" y="48" fill="#f0f6fc" font-size="13" font-weight="600">${escXml(truncate(f.title, 31))}</text>
      <text x="16" y="70" fill="#8b949e" font-size="11">${escXml(truncate(f.snippet || f.ruleId, 34))}</text>
    </g>`;
          })
          .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${escXml(`slopray X-ray report for ${report.target}: ${report.score} out of 100, Grade ${report.grade}`)}">
  <title>${escXml(`slopray X-ray — ${report.target}: ${report.score}/100 (Grade ${report.grade})`)}</title>
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1f242c" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="#0b0f14"/>
  <rect width="1200" height="630" fill="url(#grid)" opacity="0.65"/>
  <rect x="28" y="28" width="1144" height="574" rx="14" fill="#11161d" stroke="#30363d" stroke-width="1.5"/>

  <g font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace">
    <!-- Top bar -->
    <rect x="52" y="52" width="10" height="10" rx="2" fill="${escXml(accent)}"/>
    <text x="72" y="62" fill="#f0f6fc" font-size="18" font-weight="700" letter-spacing="0.14em">SLOPRAY</text>
    <text x="190" y="62" fill="#6e7681" font-size="14">X-RAY SCORECARD</text>
    <text x="1148" y="62" fill="#8b949e" font-size="14" text-anchor="end">${escXml(truncate(report.target, 32))}  ·  ${report.stats.filesScanned} FILES  ·  ${report.stats.durationMs}ms</text>
    <line x1="52" y1="86" x2="1148" y2="86" stroke="#21262d" stroke-width="1"/>

    <!-- Verdict header -->
    <text x="52" y="132" fill="#f0f6fc" font-size="26" font-weight="700">${escXml(truncate(report.verdict, 66))}</text>
    <text x="52" y="160" fill="#8b949e" font-size="14">Lower is cleaner  ·  ${report.findings.length} finding${report.findings.length === 1 ? '' : 's'}  ·  ${report.bySeverity.critical} critical  ·  ${report.bySeverity.high} high  ·  ${report.stats.totalLines.toLocaleString()} lines scanned</text>

    <!-- Left Score Ring -->
    <g transform="translate(230, 340)">
      <circle cx="0" cy="0" r="${radius}" fill="none" stroke="#21262d" stroke-width="18"/>
      <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${escXml(accent)}" stroke-width="18" stroke-linecap="butt"
        stroke-dasharray="${dash} ${Math.round(circ)}" transform="rotate(-90)"/>
      <text x="0" y="10" fill="#f0f6fc" font-size="60" font-weight="700" text-anchor="middle">${report.score}</text>
      <text x="0" y="38" fill="#8b949e" font-size="13" text-anchor="middle" letter-spacing="0.12em">SLOP / 100</text>
    </g>

    <!-- Grade Stamp -->
    <g transform="translate(115, 470)">
      <rect x="0" y="0" width="230" height="52" rx="8" fill="#0d1117" stroke="${escXml(accent)}" stroke-width="2"/>
      <text x="115" y="33" fill="${escXml(accent)}" font-size="21" font-weight="700" text-anchor="middle" letter-spacing="0.08em">GRADE ${escXml(report.grade)} · ${escXml(report.label.toUpperCase())}</text>
    </g>

    <!-- Middle Category Bars -->
    <text x="460" y="190" fill="#6e7681" font-size="12" font-weight="700" letter-spacing="0.12em">CATEGORY BREAKDOWN</text>
    ${catRows}

    <!-- Right Top Findings -->
    <text x="880" y="190" fill="#6e7681" font-size="12" font-weight="700" letter-spacing="0.12em">SMOKING GUNS</text>
    ${findingCards}

    <!-- Footer -->
    <line x1="52" y1="548" x2="1148" y2="548" stroke="#21262d" stroke-width="1"/>
    <text x="52" y="578" fill="#6e7681" font-size="13">npx slopray  ·  zero dependencies  ·  zero LLM calls  ·  100% offline</text>
    <text x="1148" y="578" fill="#8b949e" font-size="13" text-anchor="end">github.com/luci177/slopray</text>
  </g>
</svg>
`;
}
