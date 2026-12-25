---
name: slopray
description: Scan any repository or diff with slopray to catch AI slop, reward-hacked fake tests, swallowed errors, vibecoded UI tells, bloated agent configs, and security footguns — then fix root causes without silencing rules.
---

# slopray

Use this skill when auditing AI-generated or vibecoded changes, reviewing a PR before merging, cleaning up a repo, or verifying tests are real.

## Workflow

1. **Scan first (offline, zero dependencies):**
   ```bash
   npx slopray . --json
   ```
   For PRs or incremental edits, prefer diff mode:
   ```bash
   npx slopray . --diff origin/main
   ```

2. **Generate a surgical fix list:**
   ```bash
   npx slopray . --fix-prompt
   ```

3. **Fix root causes cleanly:**
   - Replace tautological assertions (`expect(true).toBe(true)`, empty tests) with real behavioral assertions.
   - Replace empty `catch {}` / `except: pass` blocks with explicit error handling, typed fallbacks, or rethrows.
   - Remove truncation comments (`// ... rest of code`) and `NotImplemented` stubs.
   - Fix security footguns (hardcoded secrets, SQL interpolation, `eval`, unsafe `innerHTML`, disabled TLS).
   - Remove AI buzzword soup, chat artifacts, and obvious narration comments.
   - Replace default purple/indigo Tailwind gradients and cliché placeholder names with domain-specific copy and neutral elevation.
   - Trim bloated `CLAUDE.md` / `AGENTS.md` files below ~1,500 tokens and remove vague filler rules.

4. **Do NOT game the score:**
   - Never add `slopray-ignore`, `@ts-ignore`, `# noqa`, or dead wrappers just to drop the number.
   - Only use `// slopray-ignore: <rule-id>` for documented false positives (such as a fixture or regex test table).

5. **Re-scan and verify:**
   - Run the project's test suite after edits.
   - Re-run `npx slopray . --max-score 25` and confirm the score dropped because real issues were fixed.
   - Optionally render proof: `npx slopray . --card slopray-card.svg --badge slopray-badge.svg`.
