#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  scanTarget,
  renderTerminal,
  renderBadgeSvg,
  renderCardSvg,
  renderHtml,
  renderSarif,
  renderFixPrompt,
  RULE_COUNT,
} from '../src/index.mjs';

const VERSION = '0.1.0';

function usage() {
  return `slopray v${VERSION} — X-ray any repo for AI slop, fake tests, vibecoded UI, and security footguns.

Usage:
  slopray [path] [options]

Options:
  --json               Print JSON report to stdout
  --badge <file.svg>   Write compact README badge SVG
  --card <file.svg>    Write 1200x630 social X-ray scorecard SVG
  --html <file.html>   Write self-contained interactive HTML report
  --sarif <file.sarif> Write SARIF v2.1.0 report for GitHub Code Scanning
  --fix-prompt         Print an agent-ready fix prompt to stdout
  --diff [ref]         Scan only files changed in git diff (optional ref, e.g. origin/main)
  --max-score <0-100>  Exit with code 1 if slop score exceeds threshold (for CI)
  --ignore <pattern>   Ignore additional path/glob (repeatable)
  --disable <ruleId>   Disable a specific rule ID (repeatable)
  --limit <n>          Max findings shown in terminal output (default: 15)
  --all                Show every finding in terminal output
  --no-color           Disable ANSI colors
  --init               Write starter .slopray.json and .github/workflows/slopray.yml
  -v, --version        Print version and rule count
  -h, --help           Show this help message
`;
}

function parseArgs(argv) {
  const opts = {
    target: '.',
    json: false,
    fixPrompt: false,
    init: false,
    all: false,
    color: undefined,
    badge: null,
    card: null,
    html: null,
    sarif: null,
    diff: false,
    maxScore: null,
    limit: 15,
    ignore: [],
    disableRules: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(usage());
      process.exit(0);
    } else if (arg === '-v' || arg === '--version') {
      console.log(`slopray v${VERSION} (${RULE_COUNT} rules, 0 dependencies)`);
      process.exit(0);
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--fix-prompt') {
      opts.fixPrompt = true;
    } else if (arg === '--init') {
      opts.init = true;
    } else if (arg === '--all') {
      opts.all = true;
    } else if (arg === '--no-color') {
      opts.color = false;
    } else if (arg === '--badge') {
      opts.badge = argv[++i] || 'slopray-badge.svg';
    } else if (arg === '--card') {
      opts.card = argv[++i] || 'slopray-card.svg';
    } else if (arg === '--html') {
      opts.html = argv[++i] || 'slopray-report.html';
    } else if (arg === '--sarif') {
      opts.sarif = argv[++i] || 'slopray.sarif';
    } else if (arg === '--diff') {
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        opts.diff = argv[++i];
      } else {
        opts.diff = true;
      }
    } else if (arg === '--max-score') {
      const val = Number(argv[++i]);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        console.error('Error: --max-score must be a number between 0 and 100.');
        process.exit(2);
      }
      opts.maxScore = val;
    } else if (arg === '--limit') {
      const val = Number(argv[++i]);
      if (!Number.isFinite(val) || val < 0) {
        console.error('Error: --limit must be a non-negative integer.');
        process.exit(2);
      }
      opts.limit = Math.floor(val);
    } else if (arg === '--ignore') {
      opts.ignore.push(argv[++i]);
    } else if (arg === '--disable') {
      opts.disableRules.push(argv[++i]);
    } else if (!arg.startsWith('-')) {
      opts.target = arg;
    } else {
      console.error(`Unknown option: ${arg}\nRun slopray --help for usage.`);
      process.exit(2);
    }
  }

  return opts;
}

function writeOut(filePath, content) {
  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return abs;
}

function runInit(targetDir) {
  const root = path.resolve(targetDir || '.');
  const cfgPath = path.join(root, '.slopray.json');
  const wfPath = path.join(root, '.github', 'workflows', 'slopray.yml');

  if (!fs.existsSync(cfgPath)) {
    writeOut(
      cfgPath,
      JSON.stringify(
        {
          ignore: ['fixtures/', 'examples/', 'docs/'],
          disableRules: [],
        },
        null,
        2,
      ) + '\n',
    );
    console.log(`Created ${cfgPath}`);
  } else {
    console.log(`Skipped ${cfgPath} (already exists)`);
  }

  if (!fs.existsSync(wfPath)) {
    writeOut(
      wfPath,
      `name: slopray

on:
  pull_request:
  push:
    branches: [main]

jobs:
  xray:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npx slopray . --max-score 35 --sarif slopray.sarif --badge slopray-badge.svg
`,
    );
    console.log(`Created ${wfPath}`);
  } else {
    console.log(`Skipped ${wfPath} (already exists)`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.init) {
    runInit(opts.target);
    return;
  }

  let report;
  try {
    report = scanTarget(opts.target, {
      diff: opts.diff,
      ignore: opts.ignore,
      disableRules: opts.disableRules,
    });
  } catch (err) {
    console.error(`slopray error: ${err.message}`);
    process.exit(2);
  }

  const artifacts = [];
  if (opts.badge) {
    artifacts.push(`badge → ${path.relative(process.cwd(), writeOut(opts.badge, renderBadgeSvg(report)))}`);
  }
  if (opts.card) {
    artifacts.push(`card → ${path.relative(process.cwd(), writeOut(opts.card, renderCardSvg(report)))}`);
  }
  if (opts.html) {
    artifacts.push(`html → ${path.relative(process.cwd(), writeOut(opts.html, renderHtml(report)))}`);
  }
  if (opts.sarif) {
    artifacts.push(`sarif → ${path.relative(process.cwd(), writeOut(opts.sarif, renderSarif(report)))}`);
  }

  if (opts.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else if (opts.fixPrompt) {
    process.stdout.write(renderFixPrompt(report, { limit: opts.all ? report.findings.length : 30 }));
  } else {
    process.stdout.write(
      renderTerminal(report, {
        color: opts.color,
        limit: opts.all ? report.findings.length : opts.limit,
      }) + '\n',
    );
    if (artifacts.length > 0) {
      console.log(`  Wrote: ${artifacts.join('  ·  ')}\n`);
    }
  }

  if (opts.maxScore !== null && report.score > opts.maxScore) {
    process.exit(1);
  }
}

main();
