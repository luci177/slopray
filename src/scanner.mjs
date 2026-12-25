import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { scanFileContent } from './rules.mjs';
import { computeScore } from './scorer.mjs';

const DEFAULT_IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'out',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.turbo',
  '.cache',
  'coverage',
  'vendor',
  'target',
  '__pycache__',
  '.venv',
  'venv',
  '.pytest_cache',
  '.mypy_cache',
]);

const DEFAULT_IGNORE_FILES = [
  /\.min\.(?:js|css|mjs)$/i,
  /\.bundle\.js$/i,
  /\.map$/i,
  /package-lock\.json$/i,
  /pnpm-lock\.yaml$/i,
  /yarn\.lock$/i,
  /Cargo\.lock$/i,
  /poetry\.lock$/i,
  /go\.sum$/i,
  /\.snap$/i,
];

const SUPPORTED_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.jsx',
  '.ts', '.mts', '.cts', '.tsx',
  '.py', '.go', '.rs', '.java', '.kt', '.rb', '.php', '.cs', '.swift',
  '.html', '.htm', '.css', '.scss', '.sass', '.vue', '.svelte', '.astro',
  '.md', '.mdx', '.txt',
  '.json', '.yml', '.yaml', '.toml', '.env', '.sh',
]);

const AGENT_CONFIG_NAMES = new Set([
  'claude.md',
  'agents.md',
  'gemini.md',
  '.cursorrules',
  '.windsurfrules',
  'copilot-instructions.md',
]);

const MAX_FILE_BYTES = 512 * 1024; // 512 KB

export function classifyFile(relPath) {
  const posix = relPath.split(path.sep).join('/');
  const base = path.posix.basename(posix).toLowerCase();
  const ext = path.posix.extname(base);
  const kinds = new Set();

  if (AGENT_CONFIG_NAMES.has(base) || posix.toLowerCase().includes('.cursor/rules/')) {
    kinds.add('agent');
    kinds.add('docs');
  }

  if (ext === '.md' || ext === '.mdx' || ext === '.txt') {
    kinds.add('docs');
  }

  const isTest =
    /(?:^|\/)(?:tests?|__tests__|specs?|e2e)\//i.test(posix) ||
    /\.(?:test|spec)\.[a-z0-9]+$/i.test(base) ||
    /^test_.*\.py$/i.test(base) ||
    /_test\.(?:go|py|rb|rs)$/i.test(base);

  if (isTest) kinds.add('test');

  if (['.html', '.htm', '.css', '.scss', '.sass', '.jsx', '.tsx', '.vue', '.svelte', '.astro'].includes(ext)) {
    kinds.add('ui');
  }

  if (
    ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx', '.py', '.go', '.rs', '.java', '.kt', '.rb', '.php', '.cs', '.swift', '.sh'].includes(ext) &&
    !isTest
  ) {
    kinds.add('code');
  }

  if (kinds.size === 0) kinds.add('all');
  return [...kinds];
}

function loadIgnorePatterns(rootDir) {
  const patterns = [];
  const ignoreFile = path.join(rootDir, '.sloprayignore');
  if (fs.existsSync(ignoreFile)) {
    const raw = fs.readFileSync(ignoreFile, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      patterns.push(trimmed);
    }
  }
  return patterns;
}

function loadConfig(rootDir) {
  const cfgPath = path.join(rootDir, '.slopray.json');
  if (!fs.existsSync(cfgPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch {
    return {};
  }
}

function matchesIgnore(relPosix, patterns) {
  for (const pat of patterns) {
    const normalized = pat.replace(/^\.\//, '');
    if (normalized.endsWith('/')) {
      if (relPosix === normalized.slice(0, -1) || relPosix.startsWith(normalized)) return true;
    } else if (normalized.includes('*')) {
      const reStr = '^' + normalized.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$';
      if (new RegExp(reStr).test(relPosix)) return true;
    } else if (relPosix === normalized || relPosix.startsWith(normalized + '/')) {
      return true;
    }
  }
  return false;
}

function isBinary(buffer) {
  const limit = Math.min(buffer.length, 4096);
  for (let i = 0; i < limit; i += 1) {
    if (buffer[i] === 0) return true;
  }
  return false;
}

function walkDir(dir, rootDir, ignorePatterns, out) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const relPosix = path.relative(rootDir, full).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (DEFAULT_IGNORE_DIRS.has(entry.name)) continue;
      if (matchesIgnore(relPosix + '/', ignorePatterns)) continue;
      walkDir(full, rootDir, ignorePatterns, out);
      continue;
    }

    if (!entry.isFile()) continue;
    if (matchesIgnore(relPosix, ignorePatterns)) continue;
    if (DEFAULT_IGNORE_FILES.some((re) => re.test(entry.name))) continue;

    const lower = entry.name.toLowerCase();
    const ext = path.extname(lower);
    if (!SUPPORTED_EXTENSIONS.has(ext) && !AGENT_CONFIG_NAMES.has(lower)) continue;

    out.push({ full, relPosix });
  }
}

function getDiffFiles(rootDir, diffRef) {
  const args = ['diff', '--name-only', '--diff-filter=ACMR'];
  if (diffRef && diffRef !== true) args.push(diffRef);
  try {
    const raw = execFileSync('git', args, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return raw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((relPosix) => ({ full: path.join(rootDir, relPosix), relPosix }))
      .filter((f) => fs.existsSync(f.full));
  } catch {
    return null;
  }
}

/**
 * Scan a directory or single file and return a full slopray report object.
 */
export function scanTarget(targetPath, options = {}) {
  const startedAt = performance.now();
  const absTarget = path.resolve(targetPath || '.');
  const stat = fs.statSync(absTarget);
  const rootDir = stat.isDirectory() ? absTarget : path.dirname(absTarget);
  const config = loadConfig(rootDir);
  const ignorePatterns = [
    ...loadIgnorePatterns(rootDir),
    ...(Array.isArray(config.ignore) ? config.ignore : []),
    ...(Array.isArray(options.ignore) ? options.ignore : []),
  ];
  const disabledRules = new Set([
    ...(Array.isArray(config.disableRules) ? config.disableRules : []),
    ...(Array.isArray(options.disableRules) ? options.disableRules : []),
  ]);

  let candidates = [];
  let mode = 'full';

  if (stat.isFile()) {
    candidates = [{ full: absTarget, relPosix: path.basename(absTarget) }];
  } else if (options.diff) {
    const diffFiles = getDiffFiles(rootDir, options.diff);
    if (diffFiles) {
      mode = 'diff';
      candidates = diffFiles.filter(
        (f) =>
          !matchesIgnore(f.relPosix, ignorePatterns) &&
          !DEFAULT_IGNORE_FILES.some((re) => re.test(path.basename(f.relPosix))),
      );
    } else {
      walkDir(rootDir, rootDir, ignorePatterns, candidates);
    }
  } else {
    walkDir(rootDir, rootDir, ignorePatterns, candidates);
  }

  let filesScanned = 0;
  let totalLines = 0;
  let totalBytes = 0;
  const allFindings = [];

  for (const item of candidates) {
    let buffer;
    try {
      const fstat = fs.statSync(item.full);
      if (!fstat.isFile() || fstat.size > MAX_FILE_BYTES) continue;
      buffer = fs.readFileSync(item.full);
    } catch {
      continue;
    }
    if (isBinary(buffer)) continue;

    const content = buffer.toString('utf8');
    filesScanned += 1;
    totalBytes += buffer.length;
    totalLines += content.split(/\r?\n/).length;

    const kinds = classifyFile(item.relPosix);
    const findings = scanFileContent(item.relPosix, content, kinds);
    for (const f of findings) {
      if (!disabledRules.has(f.ruleId)) allFindings.push(f);
    }
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
  const stats = {
    filesScanned,
    totalLines,
    totalBytes,
    durationMs,
    mode,
  };
  const scored = computeScore(allFindings, stats);

  return {
    schemaVersion: '1.0.0',
    tool: 'slopray',
    version: '0.1.0',
    target: path.basename(absTarget) || absTarget,
    scannedAt: new Date().toISOString(),
    stats,
    ...scored,
  };
}
