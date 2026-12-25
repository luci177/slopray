/**
 * Generates a surgical, ready-to-paste prompt for Claude Code, Codex, Cursor,
 * or Antigravity to fix real slopray findings without silencing rules.
 */
export function renderFixPrompt(report, options = {}) {
  const maxItems = options.limit ?? 30;
  const items = report.findings.slice(0, maxItems);

  if (items.length === 0) {
    return `slopray scanned ${report.target} (${report.stats.filesScanned} files) and found 0 issues (Score 0/100, Grade S). No cleanup needed.`;
  }

  const lines = [
    `You are cleaning up AI slop and reliability issues flagged by slopray in \`${report.target}\`.`,
    `Current score: ${report.score}/100 (Grade ${report.grade} - ${report.label}, ${report.findings.length} total findings).`,
    '',
    'Rules:',
    '- Fix the root cause of every finding listed below.',
    '- Do NOT add `slopray-ignore`, `@ts-ignore`, `# noqa`, or empty `catch` blocks to hide issues.',
    '- Do NOT rewrite working behavior unrelated to these findings.',
    '- After fixing, re-run `npx slopray .` and verify the score drops cleanly.',
    '',
    'Findings to fix (ordered by severity):',
  ];

  items.forEach((f, idx) => {
    lines.push(
      `${idx + 1}. [${f.severity.toUpperCase()}] \`${f.file}:${f.line}\` (\`${f.ruleId}\`) — ${f.title}`,
      `   - Why: ${f.why}`,
      `   - Fix: ${f.fix}`,
    );
    if (f.snippet) {
      lines.push(`   - Code: \`${f.snippet}\``);
    }
  });

  if (report.findings.length > items.length) {
    lines.push('', `(${report.findings.length - items.length} lower-priority findings omitted; re-run slopray after fixing the items above.)`);
  }

  return lines.join('\n') + '\n';
}
