import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { scanTarget, renderTerminal, renderBadgeSvg, renderCardSvg, renderHtml, renderSarif, renderFixPrompt } from '../src/index.mjs';

const slopReport = scanTarget(path.resolve('fixtures/vibecoded-saas'));
const cleanReport = scanTarget(path.resolve('fixtures/clean-app'));

test('terminal reporter renders score and strips ANSI when color=false', () => {
  const out = renderTerminal(slopReport, { color: false });
  assert.ok(out.includes('SLOPRAY'));
  assert.ok(out.includes(`${slopReport.score}/100`));
  assert.ok(!out.includes('\x1b['));
});

test('SVG badge and card are valid accessible SVGs', () => {
  const badge = renderBadgeSvg(cleanReport);
  assert.ok(badge.startsWith('<svg'));
  assert.ok(badge.includes('<title>'));
  assert.ok(badge.includes('0/100'));

  const card = renderCardSvg(slopReport);
  assert.ok(card.includes('viewBox="0 0 1200 630"'));
  assert.ok(card.includes('<title>'));
  assert.ok(card.includes(`GRADE ${slopReport.grade}`));
});

test('HTML reporter escapes malicious snippets and keeps accessible metadata', () => {
  const xssReport = {
    ...cleanReport,
    findings: [
      {
        file: 'xss.js',
        line: 1,
        ruleId: 'test',
        category: 'security',
        severity: 'high',
        weight: 10,
        title: '<script>alert(1)</script>',
        why: 'bad',
        fix: 'escape',
        snippet: '</script><img src=x onerror=alert(1)>',
      },
    ],
  };
  const html = renderHtml(xssReport);
  assert.ok(html.includes('<meta name="color-scheme" content="light dark">'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('</script><img src=x onerror=alert(1)>'));
  assert.ok(html.includes('Copy Fix Prompt'));
});

test('SARIF v2.1.0 output parses cleanly with tool driver and results', () => {
  const sarif = JSON.parse(renderSarif(slopReport));
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs[0].tool.driver.name, 'slopray');
  assert.equal(sarif.runs[0].results.length, slopReport.findings.length);
});

test('fix prompt lists actionable findings and clean message', () => {
  const prompt = renderFixPrompt(slopReport);
  assert.ok(prompt.includes('Do NOT add `slopray-ignore`'));
  assert.ok(prompt.includes('Findings to fix'));
  assert.ok(renderFixPrompt(cleanReport).includes('0 issues'));
});
