import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimeoutMs, fetchWithTimeout } from '../src/http.js';

test('parseTimeoutMs uses fallback for missing value', () => {
  assert.equal(parseTimeoutMs(undefined, 2500), 2500);
  assert.equal(parseTimeoutMs('', 3000), 3000);
});

test('parseTimeoutMs rejects zero, negative, and non-integer inputs', () => {
  assert.throws(() => parseTimeoutMs('0'), RangeError);
  assert.throws(() => parseTimeoutMs('-5'), RangeError);
  assert.throws(() => parseTimeoutMs('1.5'), RangeError);
});

test('fetchWithTimeout rejects non-2xx responses', async () => {
  const mockFetch = async () => ({ ok: false, status: 503 });
  await assert.rejects(() => fetchWithTimeout('https://example.test', { fetchImpl: mockFetch }), /HTTP 503/);
});
