import test from 'node:test';
import assert from 'node:assert/strict';
import { scanFileContent } from '../src/rules.mjs';

test('detects tautological assertions in tests only', () => {
  const sample = 'expect(true).toBe(true);\nassert True\nexpect(x).toBe(x);\n';
  const testHits = scanFileContent('foo.test.js', sample, ['test']);
  assert.ok(testHits.some((f) => f.ruleId === 'test-tautology-expect'));
  assert.ok(testHits.some((f) => f.ruleId === 'test-tautology-assert'));
  assert.ok(testHits.some((f) => f.ruleId === 'test-tautology-equal' && f.line === 3));
  assert.equal(testHits.filter((f) => f.line === 1).length, 1);

  const prodHits = scanFileContent('foo.js', sample, ['code']);
  assert.equal(prodHits.filter((f) => f.category === 'tests').length, 0);
});

test('detects empty test bodies and zero-assertion test files', () => {
  const empty = "it('does something', () => {\n  // TODO\n});\n";
  const hits = scanFileContent('a.test.js', empty, ['test']);
  assert.ok(hits.some((f) => f.ruleId === 'test-empty-body'));
  assert.ok(hits.some((f) => f.ruleId === 'test-zero-assertions'));
});

test('detects truncation placeholders, empty catches, and NotImplemented stubs', () => {
  const sample = [
    '// ... rest of code remains unchanged',
    'try { run(); } catch (e) {}',
    'throw new Error("Not implemented");',
  ].join('\n');
  const hits = scanFileContent('app.js', sample, ['code']);
  assert.ok(hits.some((f) => f.ruleId === 'rel-truncation-placeholder'));
  assert.ok(hits.some((f) => f.ruleId === 'rel-empty-catch'));
  assert.ok(hits.some((f) => f.ruleId === 'rel-not-implemented'));
});

test('detects vibecoded UI tells in UI files but ignores plain backend code', () => {
  const sample = '<div className="from-purple-600 to-indigo-600 backdrop-blur-lg bg-white/10">NexusAI - Sarah Chen - 99.9% uptime</div>';
  const uiHits = scanFileContent('Hero.tsx', sample, ['ui', 'code']);
  assert.ok(uiHits.some((f) => f.ruleId === 'ui-purple-indigo-gradient'));
  assert.ok(uiHits.some((f) => f.ruleId === 'ui-glassmorphism-cliche'));
  assert.ok(uiHits.some((f) => f.ruleId === 'ui-cliche-brand-name'));
  assert.ok(uiHits.some((f) => f.ruleId === 'ui-cliche-persona'));
  assert.ok(uiHits.some((f) => f.ruleId === 'ui-cliche-metrics'));

  const backendHits = scanFileContent('worker.js', sample, ['code']);
  assert.equal(backendHits.filter((f) => f.category === 'ui').length, 0);
});

test('detects security footguns without crashing on clean SQL', () => {
  const bad = [
    'const q = `SELECT * FROM users WHERE id = ${id}`;',
    'eval(userInput);',
    'subprocess.run(cmd, shell=True)',
  ].join('\n');
  const hits = scanFileContent('server.js', bad, ['code']);
  assert.ok(hits.some((f) => f.ruleId === 'sec-sql-template'));
  assert.ok(hits.some((f) => f.ruleId === 'sec-eval'));
  assert.ok(hits.some((f) => f.ruleId === 'sec-subprocess-shell'));

  const safe = 'db.query("SELECT * FROM users WHERE id = $1", [id]);';
  assert.equal(scanFileContent('safe.js', safe, ['code']).length, 0);
});

test('detects bloated and vague agent instruction files', () => {
  const filler = '- Write clean, maintainable code.\n- Follow industry best practices.\n' + 'x'.repeat(13000);
  const hits = scanFileContent('CLAUDE.md', filler, ['agent', 'docs']);
  assert.ok(hits.some((f) => f.ruleId === 'agent-config-bloat'));
  assert.ok(hits.some((f) => f.ruleId === 'agent-vague-filler'));
});

test('detects markdown buzzword soup and emoji bullet spam', () => {
  const md = [
    'Seamlessly leverage our cutting-edge, revolutionary platform to elevate your vibrant tapestry.',
    '- 🚀 Fast',
    '- ✨ Smart',
    '- 🔥 Bold',
    '- ⚡ Instant',
    '- 🎯 Accurate',
  ].join('\n');
  const hits = scanFileContent('README.md', md, ['docs']);
  assert.ok(hits.some((f) => f.ruleId === 'prose-buzzword-soup'));
  assert.ok(hits.some((f) => f.ruleId === 'prose-emoji-bullet-spam'));
});

test('honors inline slopray-ignore comments (specific and blanket)', () => {
  const code = [
    'eval("ok"); // slopray-ignore: sec-eval',
    '// slopray-ignore',
    'try { work(); } catch (e) {}',
    'eval("flagged");',
  ].join('\n');
  const hits = scanFileContent('a.js', code, ['code']);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 4);
  assert.equal(hits[0].ruleId, 'sec-eval');
});

test('returns zero findings for clean handcrafted code', () => {
  const clean = [
    'export function clamp(n, min, max) {',
    '  if (min > max) throw new RangeError("min must be <= max");',
    '  return Math.min(max, Math.max(min, n));',
    '}',
  ].join('\n');
  assert.deepEqual(scanFileContent('math.js', clean, ['code']), []);
});
