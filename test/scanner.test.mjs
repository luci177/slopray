import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { classifyFile, scanTarget } from '../src/scanner.mjs';

test('classifyFile categorizes tests, ui, docs, agent configs, and source', () => {
  assert.ok(classifyFile('src/foo.test.ts').includes('test'));
  assert.ok(classifyFile('tests/test_api.py').includes('test'));
  assert.ok(classifyFile('src/App.tsx').includes('ui'));
  assert.ok(classifyFile('src/App.tsx').includes('code'));
  assert.ok(classifyFile('README.md').includes('docs'));
  assert.ok(classifyFile('CLAUDE.md').includes('agent'));
  assert.ok(classifyFile('src/server.go').includes('code'));
});

test('vibecoded-saas fixture scores high (D or F) while clean-app scores 0 (S)', () => {
  const slop = scanTarget(path.resolve('fixtures/vibecoded-saas'));
  const clean = scanTarget(path.resolve('fixtures/clean-app'));

  assert.ok(slop.score >= 75, `expected high score for slop fixture, got ${slop.score}`);
  assert.ok(['D', 'F'].includes(slop.grade), `expected grade D or F, got ${slop.grade}`);
  assert.ok(slop.bySeverity.critical >= 2);
  assert.ok(slop.hotspots.length >= 3);

  assert.equal(clean.score, 0, `expected 0 for clean fixture, got ${clean.score}: ${JSON.stringify(clean.findings)}`);
  assert.equal(clean.grade, 'S');
  assert.equal(clean.findings.length, 0);
});

test('disableRules option suppresses specified rules', () => {
  const full = scanTarget(path.resolve('fixtures/vibecoded-saas'));
  const filtered = scanTarget(path.resolve('fixtures/vibecoded-saas'), {
    disableRules: ['sec-eval', 'sec-sql-template'],
  });
  assert.ok(filtered.findings.length < full.findings.length);
  assert.equal(filtered.findings.some((f) => f.ruleId === 'sec-eval'), false);
});
