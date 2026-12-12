import config from '../../config/assessment-config.json' with { type: 'json' };

const LEVELS = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function scoreToLevel(score, domain) {
  const thresholds = config.thresholds[domain] || config.thresholds.grammar;
  for (const t of thresholds) if (score <= t.max) return t.level;
  return 'C2';
}

export function classifyAssessment(domainScores) {
  const domain_levels = {};
  for (const [domain, score] of Object.entries(domainScores)) {
    domain_levels[domain] = scoreToLevel(score, domain);
  }
  const levels = Object.values(domain_levels);
  const levelIndices = levels.map(l => LEVELS.indexOf(l)).sort((a, b) => a - b);
  const medianIdx = levelIndices[Math.floor(levelIndices.length / 2)];

  let overall_level = LEVELS[medianIdx];

  // Rule: if any Pre-A1 → overall ≤ A1
  if (levels.includes('Pre-A1')) {
    overall_level = LEVELS[Math.min(LEVELS.indexOf(overall_level), 1)];
  }

  const measured = Object.keys(domain_levels);
  const priority_domains = measured
    .map(d => ({ domain: d, level: domain_levels[d], idx: LEVELS.indexOf(domain_levels[d]) }))
    .sort((a, b) => a.idx - b.idx)
    .slice(0, 2)
    .map(x => x.domain);

  const confidence_score = Math.min(1, measured.length / 4);

  return { overall_level, domain_levels, priority_domains, confidence_score };
}

export { LEVELS };