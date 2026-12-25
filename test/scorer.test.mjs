import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, gradeForScore } from '../src/scorer.mjs';

test('gradeForScore maps boundaries cleanly', () => {
  assert.equal(gradeForScore(0).grade, 'S');
  assert.equal(gradeForScore(10).grade, 'S');
  assert.equal(gradeForScore(11).grade, 'A');
  assert.equal(gradeForScore(25).grade, 'A');
  assert.equal(gradeForScore(45).grade, 'B');
  assert.equal(gradeForScore(65).grade, 'C');
  assert.equal(gradeForScore(82).grade, 'D');
  assert.equal(gradeForScore(100).grade, 'F');
});

test('computeScore is bounded 0-100 and never grants S when critical issues exist', () => {
  const empty = computeScore([], { filesScanned: 5 });
  assert.equal(empty.score, 0);
  assert.equal(empty.grade, 'S');

  const critOnly = computeScore(
    [{ file: 'a.js', line: 1, ruleId: 'sec-eval', category: 'security', severity: 'critical', weight: 18, title: 'x', why: 'y', fix: 'z', snippet: '' }],
    { filesScanned: 500 },
  );
  assert.ok(critOnly.score > 10, `expected > 10 with critical issue, got ${critOnly.score}`);
  assert.notEqual(critOnly.grade, 'S');
});
