import { LINE_RULES, FILE_RULES } from '../rules.mjs';

function sarifLevel(severity) {
  if (severity === 'critical' || severity === 'high') return 'error';
  if (severity === 'medium') return 'warning';
  return 'note';
}

export function renderSarif(report) {
  const allRules = [...LINE_RULES, ...FILE_RULES];
  const ruleDefs = allRules.map((r) => ({
    id: r.id,
    shortDescription: { text: r.title },
    fullDescription: { text: r.why },
    help: { text: r.fix },
    defaultConfiguration: { level: sarifLevel(r.severity) },
    properties: { category: r.category, tags: ['slopray', r.category] },
  }));

  const results = report.findings.map((f) => ({
    ruleId: f.ruleId,
    level: sarifLevel(f.severity),
    message: { text: `${f.title}: ${f.why} Fix: ${f.fix}` },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: f.file },
          region: {
            startLine: Math.max(1, f.line),
            snippet: f.snippet ? { text: f.snippet } : undefined,
          },
        },
      },
    ],
  }));

  return JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: 'slopray',
              version: report.version,
              informationUri: 'https://github.com/luci177/slopray',
              rules: ruleDefs,
            },
          },
          results,
        },
      ],
    },
    null,
    2,
  );
}
