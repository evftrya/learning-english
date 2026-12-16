import { getAttemptsByLesson, getMasteryScore, updateMasteryScore, updateLessonProgress } from '../storage/repository.js';
export const PASSES_REQUIRED = { easy: 2, medium: 2, hard: 2 };
export const PASS_THRESHOLD = 0.90;
export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];
const TOTAL_REQUIRED = 6;
export async function recordQuizResult(lessonId, difficulty, accuracy) {
  const current = (await getMasteryScore(lessonId)) || {
    lesson_id: lessonId,
    passes: { easy: 0, medium: 0, hard: 0 },
    status: 'Not Started',
    accuracy: 0,
    total_attempts: 0
  };
  const passes = {
    easy: current.passes?.easy || 0,
    medium: current.passes?.medium || 0,
    hard: current.passes?.hard || 0
  };
  const passed = accuracy >= PASS_THRESHOLD;
  if (passed) {
    passes[difficulty] = Math.min(passes[difficulty] + 1, PASSES_REQUIRED[difficulty]);
  }
  const totalPasses = passes.easy + passes.medium + passes.hard;
  const mastery_pct = Math.round((totalPasses / TOTAL_REQUIRED) * 100);
  let status = 'In Progress';
  if (totalPasses === 0) status = 'Not Started';
  else if (totalPasses >= TOTAL_REQUIRED) status = 'Mastered';
  const updated = {
    lesson_id: lessonId,
    passes,
    status,
    accuracy,
    mastery_pct,
    total_attempts: (current.total_attempts || 0) + 1,
    last_difficulty: difficulty,
    last_passed: passed,
    updated_at: Date.now()
  };
  await updateMasteryScore(lessonId, updated);
  await updateLessonProgress(lessonId, { status, accuracy });
  return { ...updated, passed, current_stage: getCurrentStage(passes) };
}
export function getCurrentStage(passes) {
  for (const d of DIFFICULTY_ORDER) {
    if ((passes?.[d] || 0) < PASSES_REQUIRED[d]) return d;
  }
  return null; // all done
}
export async function getLessonMastery(lessonId) {
  const m = await getMasteryScore(lessonId);
  if (!m) {
    return {
      lesson_id: lessonId,
      passes: { easy: 0, medium: 0, hard: 0 },
      mastery_pct: 0,
      status: 'Not Started',
      current_stage: 'easy'
    };
  }
  const passes = {
    easy: m.passes?.easy || 0,
    medium: m.passes?.medium || 0,
    hard: m.passes?.hard || 0
  };
  const totalPasses = passes.easy + passes.medium + passes.hard;
  return {
    ...m,
    passes,
    mastery_pct: Math.round((totalPasses / TOTAL_REQUIRED) * 100),
    current_stage: getCurrentStage(passes)
  };
}
export async function evaluateLessonMastery(lessonId) {
  return getLessonMastery(lessonId);
}