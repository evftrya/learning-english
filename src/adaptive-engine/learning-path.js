import { applyPlacement } from './placement.js';
const DOMAINS = ['grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking'];
const LEVELS = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
function levelIndex(level) {
  return LEVELS.indexOf(level);
}
export function generateLearningPath(assessmentResult, manifest, opts = {}) {
  const unlockAll = opts.unlockAll === true;
  const { pre_assessed_lessons } = applyPlacement(assessmentResult, manifest);
  const preSet = new Set(pre_assessed_lessons);
  const tracks = {};
  for (const domain of DOMAINS) {
    const userLevel = assessmentResult.domain_levels?.[domain] || 'A1';
    const userIdx = levelIndex(userLevel);
    const lessons = manifest.lessons
      .filter(l => l.domain === domain)
      .filter(l => {
        if (unlockAll) return true;
        if (preSet.has(l.id)) return false;
        return levelIndex(l.level) >= userIdx;
      })
      .sort((a, b) => levelIndex(a.level) - levelIndex(b.level) || a.id.localeCompare(b.id));
    tracks[domain] = lessons.map(l => ({
      id: l.id, title: l.title, level: l.level, status: 'Not Started'
    }));
  }
  const prioritySet = new Set(assessmentResult.priority_domains || []);
  const orderedDomains = [
    ...DOMAINS.filter(d => prioritySet.has(d)),
    ...DOMAINS.filter(d => !prioritySet.has(d))
  ];
  const daily_plan = [];
  const maxPerTrack = 2;
  for (let i = 0; i < maxPerTrack; i++) {
    for (const domain of orderedDomains) {
      const lesson = tracks[domain]?.[i];
      if (lesson) daily_plan.push({ ...lesson, domain });
    }
  }
  return { tracks, daily_plan: daily_plan.slice(0, 5) };
}