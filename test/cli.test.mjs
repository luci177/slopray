import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const BIN = path.resolve('bin/slopray.mjs');

test('CLI --version prints version and rule count', () => {
  const out = execFileSync(process.execPath, [BIN, '--version'], { encoding: 'utf8' });
  assert.match(out, /^slopray v0\.1\.0 \(\d+ rules, 0 dependencies\)/);
});

test('CLI --max-score exits 1 on slop fixture and 0 on clean fixture', () => {
  const slopRun = spawnSync(process.execPath, [BIN, 'fixtures/vibecoded-saas', '--max-score', '25', '--no-color'], { encoding: 'utf8' });
  assert.equal(slopRun.status, 1);

  const cleanRun = spawnSync(process.execPath, [BIN, 'fixtures/clean-app', '--max-score', '10', '--no-color'], { encoding: 'utf8' });
  assert.equal(cleanRun.status, 0);
});

test('CLI generates json, badge, card, html, and sarif artifacts', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slopray-cli-'));
  try {
    const res = spawnSync(
      process.execPath,
      [
        BIN,
        'fixtures/vibecoded-saas',
        '--json',
        '--badge', path.join(tmp, 'badge.svg'),
        '--card', path.join(tmp, 'card.svg'),
        '--html', path.join(tmp, 'report.html'),
        '--sarif', path.join(tmp, 'out.sarif'),
      ],
      { encoding: 'utf8' },
    );
    assert.equal(res.status, 0);
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.tool, 'slopray');
    for (const f of ['badge.svg', 'card.svg', 'report.html', 'out.sarif']) {
      assert.ok(fs.existsSync(path.join(tmp, f)), `missing ${f}`);
      assert.ok(fs.statSync(path.join(tmp, f)).size > 100);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI --init scaffolds .slopray.json and workflow', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slopray-init-'));
  try {
    const res = spawnSync(process.execPath, [BIN, tmp, '--init'], { encoding: 'utf8' });
    assert.equal(res.status, 0);
    assert.ok(fs.existsSync(path.join(tmp, '.slopray.json')));
    assert.ok(fs.existsSync(path.join(tmp, '.github/workflows/slopray.yml')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
