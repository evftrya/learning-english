export function applyPlacement(assessmentResult, manifest) {
  const pre_assessed_lessons = [];
  const remaining_lessons = [];

  for (const lesson of manifest.lessons) {
    const userLevel = assessmentResult.domain_levels?.[lesson.domain];
    if (!userLevel) { remaining_lessons.push(lesson.id); continue; }

    const userIdx = levelIndex(userLevel);
    const lessonIdx = levelIndex(lesson.level);

    if (lessonIdx < userIdx && lesson.is_pre_assessable === true) {
      pre_assessed_lessons.push(lesson.id);
    } else {
      remaining_lessons.push(lesson.id);
    }
  }
  return { pre_assessed_lessons, remaining_lessons };
}

function levelIndex(level) {
  return ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(level);
}