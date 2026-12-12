import { getAttemptsByLesson, getMasteryScore, updateMasteryScore, updateLessonProgress } from '../storage/repository.js';
import config from '../../config/mastery-config.json' with { type: 'json' };

export async function evaluateLessonMastery(lessonId) {
  const attempts = await getAttemptsByLesson(lessonId);
  if (!attempts.length) return { status: 'Not Started', accuracy: 0 };

  const correct = attempts.filter(a => a.is_correct).length;
  const accuracy = correct / attempts.length;
  const threshold = config.default.initial_mastery_threshold;

  let status = 'In Progress';
  if (accuracy >= threshold) {
    // Check consistency: 3 correct in a row
    const last3 = attempts.slice(-3);
    const allCorrect = last3.length >= 3 && last3.every(a => a.is_correct);
    status = allCorrect ? 'Mastered' : 'In Progress';
  } else if (accuracy < config.default.remedial_threshold) {
    status = 'Needs Review';
  }

  await updateMasteryScore(lessonId, { status, accuracy, total_attempts: attempts.length });
  await updateLessonProgress(lessonId, { status, accuracy });
  return { status, accuracy };
}