# http-timeout

Tiny timeout wrapper around `fetch` using `AbortController`.

## Install

Copy `src/http.js` into your project. Node.js 20+ required.

## Behavior

- Rejects non-integer or non-positive timeout values with `RangeError`.
- Throws on non-2xx HTTP responses with status code and URL.
- Always clears the timer in `finally`.
