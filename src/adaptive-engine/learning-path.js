import { applyPlacement } from './placement.js';

const DOMAINS = ['grammar', 'vocabulary', 'reading', 'listening'];

export function generateLearningPath(assessmentResult, manifest) {
  const { pre_assessed_lessons } = applyPlacement(assessmentResult, manifest);
  const preSet = new Set(pre_assessed_lessons);
  const tracks = {};

  for (const domain of DOMAINS) {
    const userLevel = assessmentResult.domain_levels?.[domain] || 'A1';
    const userIdx = levelIndex(userLevel);
    const lessons = manifest.lessons
      .filter(l => l.domain === domain)
      .filter(l => levelIndex(l.level) >= userIdx || !preSet.has(l.id))
      .filter(l => !preSet.has(l.id))
      .sort((a, b) => levelIndex(a.level) - levelIndex(b.level) || a.id.localeCompare(b.id));
    tracks[domain] = lessons.map(l => ({
      id: l.id, title: l.title, level: l.level,
      status: preSet.has(l.id) ? 'Pre-assessed' : 'Not Started'
    }));
  }

  // Interleaved daily plan: pick first from each track
  const daily_plan = [];
  const maxPerTrack = 2;
  for (let i = 0; i < maxPerTrack; i++) {
    for (const domain of DOMAINS) {
      const lesson = tracks[domain]?.[i];
      if (lesson) daily_plan.push({ ...lesson, domain });
    }
  }

  return { tracks, daily_plan: daily_plan.slice(0, 5) };
}

function levelIndex(level) {
  return ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(level);
}