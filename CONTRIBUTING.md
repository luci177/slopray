# Contributing to slopray

`slopray` stays small, fast, offline, and dependency-free. Every rule must catch a real, concrete defect or unmistakably AI-generated pattern without flooding clean codebases with false positives.

## Local Development

Requires Node.js 20+. There is nothing to install.

```bash
npm test            # Run unit, reporter, and CLI tests
npm run scan:self   # Dogfood slopray on itself (must stay <= 10/100)
npm run demo:assets # Regenerate SVG cards, badge, and HTML demo report
```

## Adding a Rule

1. Add the rule to `LINE_RULES` or `FILE_RULES` in `src/rules.mjs`.
2. Pick the narrowest `appliesTo` list (`code`, `test`, `ui`, `docs`, `agent`, or `all`).
3. Include a sharp `title`, one-sentence `why`, and actionable `fix`.
4. Add both a **true-positive** and a **false-positive** test case in `test/rules.test.mjs`.
5. Run `npm test && npm run scan:self`.

## Design Standards

- Zero runtime dependencies in `package.json`.
- Zero network calls, telemetry, or LLM API calls.
- Output artifacts (SVG, HTML, terminal) must avoid the exact AI-slop clichés `slopray` flags.
