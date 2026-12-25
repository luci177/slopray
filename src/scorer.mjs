import { CATEGORIES } from './rules.mjs';

const GRADE_TABLE = [
  { max: 10, grade: 'S', label: 'Handcrafted', color: '#3fb950', verdict: 'Clean enough to frame on a wall. Zero slop detected.' },
  { max: 25, grade: 'A', label: 'Sharp', color: '#56d364', verdict: 'Solid engineering. A few tiny nits, zero vibes.' },
  { max: 45, grade: 'B', label: 'Acceptable', color: '#d29922', verdict: 'Ships fine, though an AI clearly touched a few files.' },
  { max: 65, grade: 'C', label: 'Suspicious', color: '#f0883e', verdict: 'Smells like a 2 AM prompt with a quick glance before push.' },
  { max: 82, grade: 'D', label: 'Vibecoded', color: '#e5534b', verdict: 'Heavy purple-gradient and swallowed-error energy. Needs a cleanup pass.' },
  { max: 100, grade: 'F', label: 'Pure Slop', color: '#ff4d6d', verdict: 'Did you even open the files before pushing this?' },
];

export function gradeForScore(score) {
  for (const band of GRADE_TABLE) {
    if (score <= band.max) return band;
  }
  return GRADE_TABLE[GRADE_TABLE.length - 1];
}

/**
 * Compute a bounded 0-100 slop score normalized gently by repo size,
 * while ensuring critical security/fake-test findings still move the needle.
 */
export function computeScore(findings, stats) {
  const fileCount = Math.max(1, stats.filesScanned || 1);
  const scale = 1 + Math.log10(fileCount) * 0.45;

  const byCategory = {};
  for (const [id, meta] of Object.entries(CATEGORIES)) {
    byCategory[id] = {
      ...meta,
      count: 0,
      rawWeight: 0,
      score: 0,
    };
  }

  const bySeverity = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  const fileTotals = new Map();

  let totalWeight = 0;
  for (const f of findings) {
    totalWeight += f.weight;
    if (byCategory[f.category]) {
      byCategory[f.category].count += 1;
      byCategory[f.category].rawWeight += f.weight;
    }
    if (f.severity in bySeverity) {
      bySeverity[f.severity] += 1;
    }
    const prev = fileTotals.get(f.file) || { file: f.file, weight: 0, count: 0, critical: 0, categories: new Set() };
    prev.weight += f.weight;
    prev.count += 1;
    if (f.severity === 'critical') prev.critical += 1;
    prev.categories.add(f.category);
    fileTotals.set(f.file, prev);
  }

  // Smooth saturating curve: 0 -> 0, half-saturation at ~45 normalized weight
  const normalized = totalWeight / scale;
  const rawScore = totalWeight === 0 ? 0 : Math.min(100, Math.round(100 * (1 - Math.exp(-normalized / 48))));

  // Ensure critical issues prevent an unearned S grade
  const score = bySeverity.critical > 0 ? Math.max(rawScore, Math.min(100, 18 + bySeverity.critical * 8)) : rawScore;

  for (const cat of Object.values(byCategory)) {
    const catNorm = cat.rawWeight / Math.max(1, scale * 0.55);
    cat.score = cat.rawWeight === 0 ? 0 : Math.min(100, Math.round(100 * (1 - Math.exp(-catNorm / 26))));
  }

  const hotspots = [...fileTotals.values()]
    .map((h) => ({
      file: h.file,
      weight: h.weight,
      count: h.count,
      critical: h.critical,
      categories: [...h.categories],
    }))
    .sort((a, b) => b.weight - a.weight || b.count - a.count)
    .slice(0, 12);

  const band = gradeForScore(score);

  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sortedFindings = [...findings].sort(
    (a, b) =>
      (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9) ||
      b.weight - a.weight ||
      a.file.localeCompare(b.file) ||
      a.line - b.line,
  );

  return {
    score,
    grade: band.grade,
    label: band.label,
    color: band.color,
    verdict: band.verdict,
    bySeverity,
    categories: Object.values(byCategory),
    hotspots,
    findings: sortedFindings,
  };
}
