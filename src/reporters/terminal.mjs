const ESC = '\x1b[';

function makeColors(enabled) {
  const wrap = (code) => (s) => (enabled ? `${ESC}${code}m${s}${ESC}0m` : String(s));
  return {
    bold: wrap('1'),
    dim: wrap('2'),
    red: wrap('31'),
    green: wrap('32'),
    yellow: wrap('33'),
    blue: wrap('34'),
    magenta: wrap('35'),
    cyan: wrap('36'),
    white: wrap('97'),
    gray: wrap('90'),
  };
}

function gradeAnsi(grade, c) {
  if (grade === 'S' || grade === 'A') return c.green;
  if (grade === 'B') return c.yellow;
  return c.red;
}

function sevBadge(severity, c) {
  if (severity === 'critical') return c.red('CRIT');
  if (severity === 'high') return c.red('HIGH');
  if (severity === 'medium') return c.yellow('MED ');
  return c.gray('LOW ');
}

function bar(score, width, colorFn, c) {
  const clamped = Math.max(0, Math.min(100, score));
  const filled = Math.round((clamped / 100) * width);
  return colorFn('█'.repeat(filled)) + c.gray('░'.repeat(width - filled));
}

export function renderTerminal(report, options = {}) {
  const useColor =
    options.color !== undefined
      ? options.color
      : !process.env.NO_COLOR && Boolean(process.stdout.isTTY);
  const c = makeColors(useColor);
  const gColor = gradeAnsi(report.grade, c);
  const lines = [];

  lines.push('');
  lines.push(c.bold(c.white('  SLOPRAY')) + c.gray(`  v${report.version}  ·  ${report.target}  ·  ${report.stats.mode} scan`));
  lines.push(c.gray('  ' + '─'.repeat(66)));

  const scoreStr = gColor(c.bold(`${String(report.score).padStart(3, ' ')}/100`));
  const gradeStr = gColor(c.bold(`GRADE ${report.grade} — ${report.label.toUpperCase()}`));
  lines.push(`  ${scoreStr}   ${gradeStr}`);
  lines.push(`  ${c.dim('"' + report.verdict + '"')}`);
  lines.push(
    c.gray(
      `  ${report.stats.filesScanned} files · ${report.stats.totalLines.toLocaleString()} lines · ${report.findings.length} findings · ${report.stats.durationMs}ms`,
    ),
  );
  lines.push('');

  // Category breakdown
  for (const cat of report.categories) {
    const label = cat.shortLabel.padEnd(12, ' ');
    const catColor = cat.score >= 60 ? c.red : cat.score >= 30 ? c.yellow : cat.score > 0 ? c.cyan : c.green;
    const meter = bar(cat.score, 22, catColor, c);
    const countLabel = cat.count === 0 ? c.gray('clean') : `${cat.count} hit${cat.count === 1 ? '' : 's'}`;
    lines.push(`  ${c.white(label)} ${meter} ${String(cat.score).padStart(3, ' ')}  ${countLabel}`);
  }

  lines.push('');

  if (report.findings.length === 0) {
    lines.push('  ' + c.green('✓ Zero slop findings. Ship it.'));
    lines.push('');
    return lines.join('\n');
  }

  const maxFindings = options.limit ?? 15;
  const shown = report.findings.slice(0, maxFindings);

  lines.push(c.bold(c.white(`  TOP FINDINGS (${shown.length} of ${report.findings.length})`)));
  lines.push(c.gray('  ' + '─'.repeat(66)));

  for (const f of shown) {
    lines.push(`  ${sevBadge(f.severity, c)}  ${c.cyan(`${f.file}:${f.line}`)}  ${c.gray(`[${f.ruleId}]`)}`);
    lines.push(`        ${c.white(f.title)}`);
    if (f.snippet) {
      lines.push(`        ${c.dim(f.snippet.slice(0, 74))}`);
    }
  }

  if (report.findings.length > shown.length) {
    lines.push('');
    lines.push(c.gray(`  ...and ${report.findings.length - shown.length} more. Run with --html report.html or --all to view all.`));
  }

  lines.push('');
  lines.push(
    c.gray('  Next: ') +
      c.white('slopray --card slop.svg') +
      c.gray(' · ') +
      c.white('slopray --html report.html') +
      c.gray(' · ') +
      c.white('slopray --fix-prompt'),
  );
  lines.push('');

  return lines.join('\n');
}
