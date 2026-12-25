/**
 * slopray rule catalog — zero dependencies, deterministic, offline.
 *
 * Categories:
 *   - tests       : Reward-hacking, tautological assertions, skipped/empty tests, stubs
 *   - reliability : Swallowed errors, truncation placeholders, type-check suppression sprees
 *   - prose       : LLM narration comments, buzzword soup, em-dash density, emoji-bullet spam
 *   - ui          : Default purple/indigo AI gradients, glassmorphism clichés, placeholder SaaS copy
 *   - security    : Hardcoded secrets, injection sinks, unsafe deserialization, disabled TLS
 *   - agent       : Bloated CLAUDE.md / AGENTS.md / .cursorrules, vague filler, duplicate rules
 */

export const CATEGORIES = Object.freeze({
  tests: {
    id: 'tests',
    label: 'Fake Tests',
    shortLabel: 'Tests',
    description: 'Reward-hacking assertions, skipped suites, empty tests, and stub returns.',
    color: '#e5534b',
  },
  reliability: {
    id: 'reliability',
    label: 'Silent Failures',
    shortLabel: 'Reliability',
    description: 'Swallowed exceptions, truncated AI placeholders, and suppression sprees.',
    color: '#f0883e',
  },
  prose: {
    id: 'prose',
    label: 'AI Prose',
    shortLabel: 'Prose',
    description: 'Narration comments, README buzzword soup, emoji bullets, and em-dash overload.',
    color: '#d29922',
  },
  ui: {
    id: 'ui',
    label: 'Vibecoded UI',
    shortLabel: 'UI Tells',
    description: 'Default indigo/purple gradients, glassmorphism clichés, and fake SaaS names.',
    color: '#bc8cff',
  },
  security: {
    id: 'security',
    label: 'Security',
    shortLabel: 'Security',
    description: 'Hardcoded secrets, eval/SQLi/XSS sinks, unsafe shell calls, disabled TLS.',
    color: '#ff4d6d',
  },
  agent: {
    id: 'agent',
    label: 'Agent Bloat',
    shortLabel: 'Agent Cfg',
    description: 'Oversized CLAUDE.md/AGENTS.md files, vague filler, and duplicated rules.',
    color: '#58a6ff',
  },
});

export const SEVERITY_WEIGHTS = Object.freeze({
  critical: 18,
  high: 10,
  medium: 5,
  low: 2,
});

const BUZZWORDS = [
  'delve',
  'tapestry',
  'seamlessly',
  'seamless',
  'elevate',
  'leverage',
  'leveraging',
  'cutting-edge',
  'game-changer',
  'game-changing',
  'vibrant',
  'comprehensive',
  'unleash',
  'empower',
  'empowering',
  'revolutionize',
  'revolutionary',
  'supercharge',
  'streamline',
  'effortlessly',
  'effortless',
  'holistic',
  'synergy',
  'paradigm',
  'pivotal',
  'underscore',
  'underscores',
  'harness',
  'harnessing',
  'robust',
  'next-generation',
  'state-of-the-art',
  'best-in-class',
  'multifaceted',
  'ever-evolving',
  'landscape',
  'realm',
  'testament',
  'foster',
  'meticulously',
  'boasts',
];

const VAGUE_AGENT_RULES = [
  /\bwrite\s+clean,?\s+(?:maintainable|readable|idiomatic)\s+code\b/i,
  /\bfollow\s+(?:industry\s+)?best\s+practices\b/i,
  /\bwrite\s+(?:comprehensive|thorough|good)\s+tests\b/i,
  /\bhandle\s+errors?\s+(?:gracefully|properly|appropriately)\b/i,
  /\bthink\s+step[- ]by[- ]step\b/i,
  /\bensure\s+(?:high\s+)?code\s+quality\b/i,
  /\bbe\s+(?:concise|helpful|careful|thorough)\b/i,
  /\bavoid\s+bugs?\b/i,
  /\bmake\s+sure\s+everything\s+works\b/i,
];

function snippetAt(lines, lineNumber) {
  const raw = lines[lineNumber - 1] ?? '';
  return raw.trim().slice(0, 140);
}

function makeFinding(rule, lineNumber, lines, detail) {
  return {
    ruleId: rule.id,
    category: rule.category,
    severity: rule.severity,
    weight: rule.weight ?? SEVERITY_WEIGHTS[rule.severity],
    title: rule.title,
    why: detail ? `${rule.why} (${detail})` : rule.why,
    fix: rule.fix,
    line: Math.max(1, lineNumber),
    snippet: snippetAt(lines, Math.max(1, lineNumber)),
  };
}

function lineNumberOfIndex(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

/**
 * Line-oriented rules matched against each line (respecting file kind).
 */
export const LINE_RULES = [
  // --- TESTS (Reward-hacking & fake tests) ---
  {
    id: 'test-tautology-expect',
    category: 'tests',
    severity: 'critical',
    appliesTo: ['test'],
    pattern: /\bexpect\s*\(\s*(?:true|1|['"]ok['"]|['"]pass['"])\s*\)\s*\.\s*(?:toBe|toEqual|toStrictEqual)\s*\(\s*(?:true|1|['"]ok['"]|['"]pass['"])\s*\)/,
    title: 'Tautological test assertion',
    why: 'This assertion passes regardless of what your code actually does.',
    fix: 'Assert real output, state changes, or error conditions from the unit under test.',
  },
  {
    id: 'test-tautology-equal',
    category: 'tests',
    severity: 'critical',
    appliesTo: ['test'],
    pattern: /\bexpect\s*\(\s*(?!true\s*\)|1\s*\))([a-zA-Z0-9_$]+)\s*\)\s*\.\s*(?:toBe|toEqual|toStrictEqual)\s*\(\s*\1\s*\)/,
    title: 'Self-comparing assertion',
    why: 'Comparing a value to itself can only fail for NaN.',
    fix: 'Compare the actual result against an independent expected value.',
  },
  {
    id: 'test-tautology-assert',
    category: 'tests',
    severity: 'critical',
    appliesTo: ['test'],
    pattern: /^\s*(?:assert\s+True\b|assert\s+1\s*==\s*1\b|assert\.ok\s*\(\s*true\s*\)|assert\.equal\s*\(\s*true\s*,\s*true\s*\)|assert!\s*\(\s*true\s*\)|assert_eq!\s*\(\s*([^,]+)\s*,\s*\1\s*\))/,
    title: 'Always-true assertion',
    why: 'Hardcoded passing assertions create fake coverage and hide regressions.',
    fix: 'Replace with a behavioral assertion checking real return values or side effects.',
  },
  {
    id: 'test-truthy-defined-only',
    category: 'tests',
    severity: 'low',
    appliesTo: ['test'],
    pattern: /\bexpect\s*\(\s*(?:result|res|output|response|data)\s*\)\s*\.\s*toBeDefined\s*\(\s*\)/,
    title: 'Weak existence-only assertion',
    why: 'Checking only `toBeDefined()` lets wrong data, empty arrays, and errors pass silently.',
    fix: 'Assert specific fields, lengths, or values returned by the function.',
  },
  {
    id: 'test-skipped',
    category: 'tests',
    severity: 'medium',
    appliesTo: ['test'],
    pattern: /\b(?:it|test|describe)\s*\.\s*skip\s*\(|\b(?:xit|xdescribe|xtest)\s*\(|@pytest\.mark\.skip\b|@unittest\.skip\b|\bt\.Skip\s*\(|#\[\s*ignore\s*\]/,
    title: 'Skipped test',
    why: 'Skipped tests rot quietly and are often left behind when an agent gives up fixing a failure.',
    fix: 'Fix the underlying failure and re-enable the test, or delete obsolete tests with context.',
  },
  {
    id: 'test-only-focused',
    category: 'tests',
    severity: 'high',
    appliesTo: ['test'],
    pattern: /\b(?:it|test|describe)\s*\.\s*only\s*\(|\b(?:fit|fdescribe)\s*\(/,
    title: 'Focused test left enabled',
    why: '`.only` silently skips the rest of the test suite in CI.',
    fix: 'Remove `.only` / `fit` / `fdescribe` so the full suite runs.',
  },

  // --- RELIABILITY (Silent failures & laziness) ---
  {
    id: 'rel-truncation-placeholder',
    category: 'reliability',
    severity: 'critical',
    appliesTo: ['code', 'test', 'ui'],
    pattern: /(?:\/\/|#|\/\*|<!--)\s*(?:\.{3}\s*(?:rest of (?:the )?code|existing code|remaining code|omitted|unchanged|more code|similar logic|implementation)|rest of (?:the )?(?:file|code|implementation)\s+(?:remains|stays|unchanged|here))/i,
    title: 'AI truncation placeholder left in source',
    why: 'A copy-pasted LLM ellipsis comment replaced real code or marked unfinished logic.',
    fix: 'Restore the complete implementation and verify with tests.',
  },
  {
    id: 'rel-todo-implement',
    category: 'reliability',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /(?:\/\/|#|\/\*)\s*(?:TODO|FIXME|HACK|XXX)\s*:?\s*(?:implement|add real|replace (?:with|this) (?:mock|real|placeholder)|wire up|finish|handle error|make this work|do something)/i,
    title: 'Unfinished implementation stub',
    why: 'Explicit placeholder marker indicates shipped code that is not actually implemented.',
    fix: 'Implement the real behavior or track deferred work in an issue without shipping broken stubs.',
  },
  {
    id: 'rel-not-implemented',
    category: 'reliability',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /\bthrow\s+new\s+Error\s*\(\s*['"](?:Not implemented|TODO|Unimplemented|Implement me)['"]\s*\)|\braise\s+NotImplementedError\b|\btodo!\s*\(|\bunimplemented!\s*\(|\bpanic\s*\(\s*["'](?:not implemented|todo)["']\s*\)/i,
    title: 'Runtime NotImplemented stub',
    why: 'Calling this code path crashes at runtime because logic was never completed.',
    fix: 'Implement the missing branch or remove unreachable stub functions.',
  },
  {
    id: 'rel-empty-catch',
    category: 'reliability',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}|\bexcept(?:\s+[A-Za-z0-9_.,() ]+)?\s*:\s*pass\b/,
    title: 'Empty catch/except block',
    why: 'Errors are completely swallowed with zero logging, fallback, or rethrow.',
    fix: 'Handle the specific error, return a typed fallback, or rethrow with context.',
  },
  {
    id: 'rel-bare-except',
    category: 'reliability',
    severity: 'high',
    appliesTo: ['code'],
    pattern: /^\s*except\s*:/,
    title: 'Bare Python except clause',
    why: 'Catches KeyboardInterrupt and SystemExit along with real bugs.',
    fix: 'Catch the narrowest expected exception class (e.g. `except ValueError as err:`).',
  },
  {
    id: 'rel-console-log-error-only',
    category: 'reliability',
    severity: 'medium',
    appliesTo: ['code', 'ui'],
    pattern: /\bcatch\s*\(\s*([a-zA-Z0-9_$]+)\s*\)\s*\{\s*console\.(?:log|warn|error)\s*\([^}]*\)\s*;?\s*\}/,
    title: 'Swallow-and-log catch block',
    why: 'Logging an error and continuing often masks broken state and returns undefined.',
    fix: 'Re-throw, return an explicit error result, or show a recoverable failure state.',
  },
  {
    id: 'rel-ts-ignore',
    category: 'reliability',
    severity: 'medium',
    appliesTo: ['code', 'ui'],
    pattern: /@ts-(?:ignore|nocheck)\b/,
    title: 'TypeScript checker silenced',
    why: 'Suppressing TypeScript errors hides real type mismatches agents failed to resolve.',
    fix: 'Fix the type signature or use `@ts-expect-error` with a short justification.',
  },
  {
    id: 'rel-as-any',
    category: 'reliability',
    severity: 'medium',
    appliesTo: ['code', 'ui'],
    pattern: /\bas\s+any\b|:\s*any\b(?=\s*[=;,)=]|$)/,
    title: 'TypeScript `any` escape hatch',
    why: 'Repeated `any` casts erode type safety and let hallucinated properties slip through.',
    fix: 'Use `unknown` with a type guard or define an accurate interface/type.',
  },
  {
    id: 'rel-py-type-ignore',
    category: 'reliability',
    severity: 'low',
    appliesTo: ['code'],
    pattern: /#\s*type:\s*ignore\b(?!\[)|#\s*noqa\s*$/,
    title: 'Blanket Python type/lint suppression',
    why: 'Unscoped `# type: ignore` or `# noqa` hides unrelated bugs introduced later.',
    fix: 'Fix the root issue or scope the ignore to a specific error code.',
  },
  {
    id: 'rel-rust-allow-all',
    category: 'reliability',
    severity: 'medium',
    appliesTo: ['code'],
    pattern: /#!?\[\s*allow\s*\(\s*(?:warnings|dead_code|unused|clippy::all)\s*\)\s*\]/,
    title: 'Blanket Rust warning suppression',
    why: 'Muting compiler warnings hides dead logic and unfinished refactors.',
    fix: 'Delete unused code or narrow the `#[allow(...)]` attribute to the single item.',
  },
  {
    id: 'rel-console-debug-leftover',
    category: 'reliability',
    severity: 'low',
    appliesTo: ['code', 'ui'],
    pattern: /\bconsole\.log\s*\(\s*['"](?:here|debug|test|reached|lol|asdf|foo|bar|123|aaa)/i,
    title: 'Debug print left in code',
    why: 'Ad-hoc trace logs leak noise into production output.',
    fix: 'Remove debug prints or route through a structured logger.',
  },

  // --- PROSE (LLM narration comments) ---
  {
    id: 'prose-narration-comment',
    category: 'prose',
    severity: 'low',
    appliesTo: ['code', 'ui'],
    pattern: /(?:\/\/|#)\s*(?:Here,?\s+we\s+(?:initialize|define|create|handle|check|set|fetch|return|loop|iterate|calculate|update|render)|Step\s+\d+\s*:|Helper\s+function\s+(?:to|that|for)|This\s+(?:function|method|component|module)\s+(?:is responsible for|seamlessly|elegantly|efficiently|robustly)|Ensure\s+that\s+the\b|Let's\s+(?:initialize|define|create|handle|check|set|fetch|make sure))/i,
    title: 'LLM narration comment',
    why: 'Verbose comments explaining obvious steps add noise without explaining *why*.',
    fix: 'Delete comments that restate code; keep comments for non-obvious invariants or tradeoffs.',
  },
  {
    id: 'prose-redundant-increment',
    category: 'prose',
    severity: 'low',
    appliesTo: ['code', 'ui'],
    pattern: /(?:\/\/|#)\s*(?:Increment|Decrement|Return|Import|Export|Initialize|Define|Create|Get|Set)\s+(?:the\s+)?(?:counter|result|value|variables?|functions?|state|dependencies|modules?|data)\s*$/i,
    title: 'Comment restates the next line',
    why: 'Obvious line-by-line narration is a classic sign of unedited AI output.',
    fix: 'Remove the comment and let clear naming carry the meaning.',
  },
  {
    id: 'prose-chatgpt-artifact',
    category: 'prose',
    severity: 'high',
    appliesTo: ['all'],
    pattern: /\b(?:As an AI(?: language model)?|Certainly! Here(?:'s| is)|Sure! Here(?:'s| is)|I'd be happy to help|Let me know if you(?:'d| would) like me to|Hope this helps!)\b/i,
    title: 'Raw LLM chat transcript leaked into file',
    why: 'Conversational assistant text was pasted directly into the repository.',
    fix: 'Remove the assistant preamble/outro and keep only real documentation or code.',
  },

  // --- UI (Vibecoded Tailwind / SaaS tells) ---
  {
    id: 'ui-purple-indigo-gradient',
    category: 'ui',
    severity: 'medium',
    appliesTo: ['ui'],
    pattern: /\b(?:from-(?:purple|violet|indigo|fuchsia)-[4567]00|via-(?:purple|violet|indigo|fuchsia)-[4567]00|to-(?:purple|violet|indigo|fuchsia|pink)-[4567]00)\b/,
    title: 'Default AI purple/indigo gradient',
    why: 'The purple-to-indigo gradient is the #1 visual tell of an unedited vibecoded UI.',
    fix: 'Pick a restrained, domain-specific palette grounded in 1 brand color and crisp neutrals.',
  },
  {
    id: 'ui-hex-indigo-purple',
    category: 'ui',
    severity: 'low',
    appliesTo: ['ui'],
    pattern: /#(?:6366f1|8b5cf6|a855f7|7c3aed|4f46e5|9333ea)\b/i,
    title: 'Default Tailwind indigo/violet hex',
    why: 'Hardcoded `#6366f1`/`#8b5cf6`/`#a855f7` defaults immediately scream template UI.',
    fix: 'Choose an intentional accent hue with strong contrast against your surface color.',
  },
  {
    id: 'ui-glassmorphism-cliche',
    category: 'ui',
    severity: 'low',
    appliesTo: ['ui'],
    pattern: /backdrop-blur-(?:sm|md|lg|xl|2xl|3xl)[^"'`\n]{0,60}bg-white\/(?:5|10|15|20)|bg-white\/(?:5|10|15|20)[^"'`\n]{0,60}backdrop-blur-(?:sm|md|lg|xl|2xl|3xl)/,
    title: 'Stacked glassmorphism card cliché',
    why: 'Semi-transparent blurred cards everywhere reduce readability and look auto-generated.',
    fix: 'Use solid surface elevation layers with crisp 1px borders; reserve blur for overlays.',
  },
  {
    id: 'ui-neon-glow-shadow',
    category: 'ui',
    severity: 'low',
    appliesTo: ['ui'],
    pattern: /\bshadow-(?:purple|indigo|violet|fuchsia|cyan)-[456]00\/(?:20|25|30|40|50|60)\b/,
    title: 'Neon glow drop shadow',
    why: 'Colored glowing shadows on buttons/cards are a hallmark of generic AI landing pages.',
    fix: 'Use subtle neutral elevation or crisp borders for cleaner visual hierarchy.',
  },
  {
    id: 'ui-cliche-brand-name',
    category: 'ui',
    severity: 'medium',
    appliesTo: ['ui'],
    pattern: /\b(?:Acme Corp|NexusAI|NexusLabs|ZenithAI|LuminaryAI|VortexAI|VelvetAI|AuraFlow|NovaSphere|SynergyHub)\b/,
    title: 'Cliché AI placeholder brand name',
    why: 'Stock startup names signal demo scaffolding that was never customized.',
    fix: 'Replace with your real product name and authentic copy.',
  },
  {
    id: 'ui-cliche-persona',
    category: 'ui',
    severity: 'low',
    appliesTo: ['ui'],
    pattern: /\b(?:Sarah Chen|John Doe|Jane Doe|Alex Rivera|Marcus Vance|Emily Watson|Priya Patel)\b/,
    title: 'Stock AI testimonial/user name',
    why: 'Generic placeholder personas undermine credibility in shipped UIs.',
    fix: 'Use real customer quotes or clearly mark mock fixtures as test-only.',
  },
  {
    id: 'ui-cliche-metrics',
    category: 'ui',
    severity: 'low',
    appliesTo: ['ui'],
    pattern: /\b(?:99\.9%\s+uptime|10,000\+\s+(?:happy\s+)?(?:users|teams|developers)|Trusted by\s+(?:thousands|10,000\+|teams worldwide)|50,000\+\s+active)\b/i,
    title: 'Unverified SaaS vanity metric copy',
    why: 'Fabricated traction stats in landing pages read as AI filler and damage trust.',
    fix: 'Show real, verifiable numbers or remove fake social proof.',
  },

  // --- SECURITY (Vibecode footguns) ---
  {
    id: 'sec-openai-key',
    category: 'security',
    severity: 'critical',
    appliesTo: ['all'],
    pattern: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{24,}\b/,
    title: 'Possible hardcoded API secret key',
    why: 'Secret keys committed to source are scraped and abused within seconds of pushing.',
    fix: 'Revoke the key immediately and load it from an environment variable or secret store.',
  },
  {
    id: 'sec-github-token',
    category: 'security',
    severity: 'critical',
    appliesTo: ['all'],
    pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
    title: 'Hardcoded GitHub token',
    why: 'Exposes repository and account privileges to anyone who reads the code or history.',
    fix: 'Revoke the token in GitHub Settings and inject it via CI secrets or env vars.',
  },
  {
    id: 'sec-aws-key',
    category: 'security',
    severity: 'critical',
    appliesTo: ['all'],
    pattern: /\bAKIA[0-9A-Z]{16}\b/,
    title: 'Hardcoded AWS access key ID',
    why: 'Committed IAM credentials can result in compromised cloud accounts and surprise bills.',
    fix: 'Rotate the key in IAM and use short-lived OIDC/STS credentials or env vars.',
  },
  {
    id: 'sec-google-key',
    category: 'security',
    severity: 'critical',
    appliesTo: ['all'],
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/,
    title: 'Hardcoded Google API key',
    why: 'Unrestricted API keys in source can be abused for unauthorized quota usage.',
    fix: 'Move the key to server-side environment config and restrict it by referrer/API.',
  },
  {
    id: 'sec-private-key',
    category: 'security',
    severity: 'critical',
    appliesTo: ['all'],
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
    title: 'Private key committed in source',
    why: 'Private cryptographic keys must never live in version control.',
    fix: 'Rotate the keypair, purge it from git history, and store it in a secrets manager.',
  },
  {
    id: 'sec-eval',
    category: 'security',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /\beval\s*\(|\bnew\s+Function\s*\(/,
    title: 'Dynamic code execution (`eval` / `new Function`)',
    why: 'Executes arbitrary strings as code, opening trivial RCE or XSS vulnerabilities.',
    fix: 'Use `JSON.parse`, safe lookup tables, or a constrained expression parser instead.',
  },
  {
    id: 'sec-dangerously-html',
    category: 'security',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /\bdangerouslySetInnerHTML\b/,
    title: 'Unsafe raw HTML injection (`dangerouslySetInnerHTML`)',
    why: 'Injecting unsanitized markup causes stored or reflected XSS.',
    fix: 'Render JSX directly or sanitize untrusted HTML with a proven allowlist sanitizer.',
  },
  {
    id: 'sec-innerhtml-interp',
    category: 'security',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    pattern: /\.innerHTML\s*=\s*(?:`[^`]*\$\{|[^'"\s;]+\s*\+)/,
    title: 'Interpolated `innerHTML` assignment',
    why: 'Concatenating variables into `innerHTML` enables cross-site scripting (XSS).',
    fix: 'Use `textContent`, DOM node builders, or strictly escaped templates.',
  },
  {
    id: 'sec-sql-template',
    category: 'security',
    severity: 'critical',
    appliesTo: ['code'],
    pattern: /`[^`]*(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*\$\{[^}]+\}[^`]*`|f["'][^"']*(?:SELECT|INSERT|UPDATE|DELETE)\b[^"']*\{[^}]+\}/i,
    title: 'Possible SQL injection via string interpolation',
    why: 'Interpolating values directly into SQL lets attackers alter query semantics.',
    fix: 'Use parameterized queries / prepared statements (`$1`, `?`, or ORM bindings).',
  },
  {
    id: 'sec-subprocess-shell',
    category: 'security',
    severity: 'high',
    appliesTo: ['code'],
    pattern: /\bsubprocess\.(?:run|Popen|call|check_output)\s*\([^)]*shell\s*=\s*True|\bos\.system\s*\(/,
    title: 'Shell command execution sink',
    why: 'Passing untrusted strings through a shell invites command injection.',
    fix: 'Pass an argument array with `shell=False` (or `execFile` in Node.js).',
  },
  {
    id: 'sec-tls-disabled',
    category: 'security',
    severity: 'high',
    appliesTo: ['code'],
    pattern: /\brejectUnauthorized\s*:\s*false\b|\bverify\s*=\s*False\b|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0/,
    title: 'TLS certificate verification disabled',
    why: 'Disabling cert checks enables man-in-the-middle interception of secrets and traffic.',
    fix: 'Keep TLS verification enabled and configure the proper CA bundle instead.',
  },
  {
    id: 'sec-pickle-yaml',
    category: 'security',
    severity: 'high',
    appliesTo: ['code'],
    pattern: /\bpickle\.loads?\s*\(|\byaml\.load\s*\((?![^)]*SafeLoader)/,
    title: 'Unsafe deserialization (`pickle` / `yaml.load`)',
    why: 'Deserializing untrusted input with `pickle` or default `yaml.load` executes arbitrary code.',
    fix: 'Use `json.loads` or `yaml.safe_load` for untrusted data.',
  },
  {
    id: 'sec-cors-wildcard-creds',
    category: 'security',
    severity: 'high',
    appliesTo: ['code'],
    pattern: /origin\s*:\s*['"]\*['"][^}\n]{0,80}credentials\s*:\s*true|credentials\s*:\s*true[^}\n]{0,80}origin\s*:\s*['"]\*['"]/,
    title: 'Wildcard CORS paired with credentials',
    why: 'Overly permissive CORS configuration breaks origin isolation for authenticated requests.',
    fix: 'Allowlist explicit trusted origins when `credentials: true` is enabled.',
  },
  {
    id: 'sec-weak-hash',
    category: 'security',
    severity: 'medium',
    appliesTo: ['code'],
    pattern: /\bcreateHash\s*\(\s*['"](?:md5|sha1)['"]\s*\)|\bhashlib\.(?:md5|sha1)\s*\(/,
    title: 'Weak hash algorithm (MD5/SHA-1)',
    why: 'MD5 and SHA-1 are broken for passwords and collision-sensitive integrity checks.',
    fix: 'Use Argon2/scrypt/bcrypt for passwords and SHA-256/SHA-512 for digests.',
  },
];

/**
 * File-level structural rules for density, test emptiness, prose soup, and agent config bloat.
 */
export const FILE_RULES = [
  {
    id: 'test-empty-body',
    category: 'tests',
    severity: 'high',
    appliesTo: ['test'],
    title: 'Empty test block',
    why: 'An empty `it()`/`test()` passes with green checkmarks while verifying nothing.',
    fix: 'Add assertions covering the expected behavior or remove the placeholder test.',
    analyze(content, _file, lines) {
      const findings = [];
      const re = /\b(?:it|test)\s*\(\s*['"`][^'"`]+['"`]\s*,\s*(?:async\s*)?\(\s*\)\s*=>\s*\{\s*(?:\/\/[^\n]*)?\s*\}\s*\)/g;
      let match;
      while ((match = re.exec(content)) !== null) {
        findings.push(makeFinding(this, lineNumberOfIndex(content, match.index), lines));
      }
      return findings;
    },
  },
  {
    id: 'test-zero-assertions',
    category: 'tests',
    severity: 'high',
    appliesTo: ['test'],
    title: 'Test file contains zero assertions',
    why: 'Running code without checking outcomes creates an illusion of test safety.',
    fix: 'Add explicit assertions (`expect`, `assert`, `t.Errorf`, `assert_eq!`).',
    analyze(content, _file, lines) {
      const hasTestBlock = /\b(?:it|test)\s*\(\s*['"`]|^\s*def\s+test_|func\s+Test[A-Z]|#\[\s*test\s*\]/m.test(content);
      if (!hasTestBlock) return [];
      const hasAssert = /\b(?:expect|assert|should|t\.(?:Error|Fatal|Fail)|assert_eq!|assert_ne!|assert!|require\.)\b/.test(content);
      if (hasAssert) return [];
      return [makeFinding(this, 1, lines, 'no assertion calls detected')];
    },
  },
  {
    id: 'prose-buzzword-soup',
    category: 'prose',
    severity: 'medium',
    appliesTo: ['docs'],
    title: 'Markdown buzzword soup',
    why: 'Dense LLM marketing filler makes technical docs hard to trust and skim.',
    fix: 'Replace hype words with concrete specs, benchmarks, commands, and limits.',
    analyze(content, _file, lines) {
      const lower = content.toLowerCase();
      const hits = [];
      for (const word of BUZZWORDS) {
        const re = new RegExp(`\\b${word.replace('-', '\\-')}\\b`, 'g');
        const matches = lower.match(re);
        if (matches && matches.length > 0) {
          hits.push({ word, count: matches.length });
        }
      }
      const total = hits.reduce((sum, h) => sum + h.count, 0);
      if (total < 4 || hits.length < 3) return [];
      hits.sort((a, b) => b.count - a.count);
      const top = hits.slice(0, 4).map((h) => `${h.word}×${h.count}`).join(', ');
      const firstWord = hits[0].word;
      const firstIdx = lower.indexOf(firstWord);
      return [makeFinding(this, lineNumberOfIndex(content, Math.max(0, firstIdx)), lines, `${total} hits: ${top}`)];
    },
  },
  {
    id: 'prose-emoji-bullet-spam',
    category: 'prose',
    severity: 'low',
    appliesTo: ['docs'],
    title: 'Emoji bullet spam in Markdown',
    why: 'Starting almost every list item or heading with 🚀 ✨ 🔥 ⚡ reads like template README slop.',
    fix: 'Use plain text bullets and reserve icons for a rare section marker.',
    analyze(content, _file, lines) {
      const re = /^\s*(?:[-*]|\d+\.|#{1,3})\s*(?:🚀|✨|🔥|⚡|🎯|💡|🌟|💪|🎉|🛠️|🤖|📦|🔒|💎|🧠|📈)/;
      const flagged = [];
      for (let i = 0; i < lines.length; i += 1) {
        if (re.test(lines[i])) flagged.push(i + 1);
      }
      if (flagged.length < 5) return [];
      return [makeFinding(this, flagged[0], lines, `${flagged.length} emoji-prefixed items`)];
    },
  },
  {
    id: 'prose-em-dash-soup',
    category: 'prose',
    severity: 'low',
    appliesTo: ['docs'],
    title: 'Heavy em-dash density',
    why: 'Excessive em-dashes (—) are a strong stylistic tell of unedited LLM prose.',
    fix: 'Break long clauses into shorter sentences, commas, or colons.',
    analyze(content, _file, lines) {
      if (content.length < 600) return [];
      const dashes = (content.match(/—/g) || []).length;
      const per1k = (dashes / content.length) * 1000;
      if (dashes < 8 || per1k < 6) return [];
      const firstIdx = content.indexOf('—');
      return [makeFinding(this, lineNumberOfIndex(content, firstIdx), lines, `${dashes} em-dashes (${per1k.toFixed(1)}/1k chars)`)];
    },
  },
  {
    id: 'prose-comment-bloat',
    category: 'prose',
    severity: 'low',
    appliesTo: ['code'],
    title: 'Excessive comment-to-code ratio',
    why: 'When comment lines rival code lines in small files, narration usually obscures the real logic.',
    fix: 'Trim obvious comments and keep docstrings focused on public contracts and invariants.',
    analyze(_content, _file, lines) {
      let commentLines = 0;
      let codeLines = 0;
      for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        if (line.startsWith('//') || line.startsWith('#') || line.startsWith('*') || line.startsWith('/*')) {
          commentLines += 1;
        } else {
          codeLines += 1;
        }
      }
      if (codeLines < 25 || commentLines < 35) return [];
      const ratio = commentLines / (commentLines + codeLines);
      if (ratio < 0.55) return [];
      return [makeFinding(this, 1, lines, `${Math.round(ratio * 100)}% comment lines`)];
    },
  },
  {
    id: 'agent-config-bloat',
    category: 'agent',
    severity: 'high',
    appliesTo: ['agent'],
    title: 'Bloated agent instruction file',
    why: 'Every extra token in CLAUDE.md / AGENTS.md / .cursorrules taxes every prompt and dilutes important rules.',
    fix: 'Cut prose below ~1,500 tokens and link out to focused docs loaded on demand.',
    analyze(content, _file, lines) {
      const approxTokens = Math.round(content.length / 4);
      if (approxTokens <= 3000) return [];
      const sev = approxTokens > 6000 ? 'critical' : 'high';
      return [
        {
          ...makeFinding(this, 1, lines, `~${approxTokens.toLocaleString()} estimated tokens`),
          severity: sev,
          weight: SEVERITY_WEIGHTS[sev],
        },
      ];
    },
  },
  {
    id: 'agent-vague-filler',
    category: 'agent',
    severity: 'medium',
    appliesTo: ['agent'],
    title: 'Vague filler rule in agent config',
    why: 'Generic advice like "write clean code" wastes context without changing model behavior.',
    fix: 'Replace with verifiable commands, exact naming conventions, or concrete do/don’t rules.',
    analyze(_content, _file, lines) {
      const hits = [];
      for (let i = 0; i < lines.length; i += 1) {
        if (VAGUE_AGENT_RULES.some((re) => re.test(lines[i]))) {
          hits.push(i + 1);
        }
      }
      if (hits.length < 2) return [];
      return [makeFinding(this, hits[0], lines, `${hits.length} vague rules`)];
    },
  },
  {
    id: 'agent-duplicate-lines',
    category: 'agent',
    severity: 'medium',
    appliesTo: ['agent'],
    title: 'Duplicated instructions in agent config',
    why: 'Repeated bullet rules waste context window and create drift when edited in one place.',
    fix: 'Consolidate duplicate instructions into a single canonical rule.',
    analyze(_content, _file, lines) {
      const seen = new Map();
      let dupes = 0;
      let firstLine = 1;
      for (let i = 0; i < lines.length; i += 1) {
        const normalized = lines[i].trim().toLowerCase().replace(/^[-*]\s+/, '').replace(/\s+/g, ' ');
        if (normalized.length < 28 || normalized.startsWith('#')) continue;
        if (seen.has(normalized)) {
          if (dupes === 0) firstLine = i + 1;
          dupes += 1;
        } else {
          seen.set(normalized, i + 1);
        }
      }
      if (dupes < 2) return [];
      return [makeFinding(this, firstLine, lines, `${dupes} repeated bullets`)];
    },
  },
  {
    id: 'rel-suppression-spree',
    category: 'reliability',
    severity: 'high',
    appliesTo: ['code', 'ui'],
    title: 'Lint/type suppression spree in single file',
    why: 'Three or more suppressions in one file usually signal an agent silencing checks instead of fixing causes.',
    fix: 'Address the underlying type/lint errors and delete redundant suppressions.',
    analyze(content, _file, lines) {
      const matches = content.match(/@ts-(?:ignore|nocheck)|eslint-disable|#\s*type:\s*ignore|#\s*noqa|#!?\[\s*allow\(/g);
      if (!matches || matches.length < 4) return [];
      const firstLine = lines.findIndex((l) => /@ts-(?:ignore|nocheck)|eslint-disable|#\s*type:\s*ignore|#\s*noqa|#!?\[\s*allow\(/.test(l)) + 1;
      return [makeFinding(this, Math.max(1, firstLine), lines, `${matches.length} suppressions in one file`)];
    },
  },
];

/**
 * Evaluate a single file's contents against all matching rules.
 * Supports inline `slopray-ignore` comments on the same line or preceding line.
 */
export function scanFileContent(filePath, content, kinds) {
  const lines = content.split(/\r?\n/);
  const kindSet = new Set(kinds);
  const findings = [];

  const matchesKind = (rule) => {
    if (rule.appliesTo.includes('all')) return true;
    return rule.appliesTo.some((k) => kindSet.has(k));
  };

  const isIgnoredLine = (lineIndex, ruleId) => {
    const check = (text) => {
      if (!text) return false;
      const m = text.match(/slopray-ignore(?::\s*([a-z0-9_.,\-\s]+))?/i);
      if (!m) return false;
      if (!m[1]) return true;
      return m[1].split(/[,\s]+/).filter(Boolean).includes(ruleId);
    };
    return check(lines[lineIndex]) || (lineIndex > 0 && check(lines[lineIndex - 1]));
  };

  for (const rule of LINE_RULES) {
    if (!matchesKind(rule)) continue;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line || line.length > 1000) continue;
      if (!rule.pattern.test(line)) continue;
      if (isIgnoredLine(i, rule.id)) continue;
      findings.push({
        file: filePath,
        ...makeFinding(rule, i + 1, lines),
      });
    }
  }

  for (const rule of FILE_RULES) {
    if (!matchesKind(rule)) continue;
    const ruleFindings = rule.analyze(content, filePath, lines);
    for (const f of ruleFindings) {
      if (isIgnoredLine(f.line - 1, rule.id)) continue;
      findings.push({
        file: filePath,
        ...f,
      });
    }
  }

  return findings;
}

export const RULE_COUNT = LINE_RULES.length + FILE_RULES.length;
