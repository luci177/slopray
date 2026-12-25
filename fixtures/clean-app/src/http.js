/**
 * Parse a positive integer timeout value from env config.
 * Throws a RangeError when the input is not a safe positive integer.
 */
export function parseTimeoutMs(raw, fallbackMs = 5000) {
  if (raw === undefined || raw === '') return fallbackMs;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new RangeError(`Expected positive integer timeout, received: ${String(raw)}`);
  }
  return parsed;
}

export async function fetchWithTimeout(url, { timeoutMs = 5000, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}
