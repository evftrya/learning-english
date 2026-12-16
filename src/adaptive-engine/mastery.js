import { getAttemptsByLesson, getMasteryScore, updateMasteryScore, updateLessonProgress } from '../storage/repository.js';
export const PASSES_REQUIRED = { easy: 2, medium: 2, hard: 2 };
export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];
const TOTAL_REQUIRED = 6;
/**
 * Threshold dinamis:
 * - session >= 10 soal: 90% (boleh 1 salah dari 10)
 * - session < 10 soal: (N-1)/N (boleh 1 salah)
 *   - 8 soal -> 87.5% (7/8)
 *   - 6 soal -> 83.3% (5/6)
 *   - 5 soal -> 80% (4/5)
 *   - 4 soal -> 75% (3/4)
 */
export function getPassThreshold(sessionSize) {
  if (sessionSize >= 10) return 0.9;
  return (sessionSize - 1) / sessionSize;
}
export async function recordQuizResult(lessonId, difficulty, accuracy, sessionSize) {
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
  const threshold = sessionSize ? getPassThreshold(sessionSize) : 0.9;
  const passed = accuracy >= threshold;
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
  return { ...updated, passed, current_stage: getCurrentStage(passes), threshold };
}
export function getCurrentStage(passes) {
  for (const d of DIFFICULTY_ORDER) {
    if ((passes?.[d] || 0) < PASSES_REQUIRED[d]) return d;
  }
  return null;
}
export function getSessionNumber(passes, difficulty) {
  const done = passes?.[difficulty] || 0;
  return Math.min(done + 1, PASSES_REQUIRED[difficulty]);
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