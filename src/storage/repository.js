import { getDB } from './db.js';

const uuid = () => crypto.randomUUID();

// Profile
export async function getProfile() {
  const db = await getDB();
  return (await db.get('profile', 'local')) || null;
}
export async function saveProfile(data) {
  const db = await getDB();
  const profile = { id: 'local', ...data, updated_at: Date.now() };
  await db.put('profile', profile);
  return profile;
}

// Assessment
export async function saveAssessmentResult(result) {
  const db = await getDB();
  const entry = { id: uuid(), timestamp: Date.now(), ...result };
  await db.put('assessment_results', entry);
  return entry;
}
export async function getLatestAssessment() {
  const db = await getDB();
  const all = await db.getAllFromIndex('assessment_results', 'timestamp');
  return all.length ? all[all.length - 1] : null;
}

// Lesson progress
export async function getLessonProgress(lessonId) {
  const db = await getDB();
  return db.get('lesson_progress', lessonId);
}
export async function getAllLessonProgress() {
  const db = await getDB();
  return db.getAll('lesson_progress');
}
export async function updateLessonProgress(lessonId, updates) {
  const db = await getDB();
  const existing = (await db.get('lesson_progress', lessonId)) || {
    lesson_id: lessonId, status: 'Not Started', attempts: 0, accuracy: 0
  };
  const merged = { ...existing, ...updates, updated_at: Date.now() };
  await db.put('lesson_progress', merged);
  return merged;
}

// Question attempts
export async function saveQuestionAttempt(attempt) {
  const db = await getDB();
  const entry = { id: uuid(), ts: Date.now(), ...attempt };
  await db.put('question_attempts', entry);
  return entry;
}
export async function getAttemptsByLesson(lessonId) {
  const db = await getDB();
  return db.getAllFromIndex('question_attempts', 'lesson_id', lessonId);
}

// Mastery
export async function getMasteryScore(lessonId) {
  const db = await getDB();
  return db.get('mastery_scores', lessonId);
}
export async function updateMasteryScore(lessonId, updates) {
  const db = await getDB();
  const existing = (await db.get('mastery_scores', lessonId)) || { lesson_id: lessonId };
  const merged = { ...existing, ...updates, updated_at: Date.now() };
  await db.put('mastery_scores', merged);
  return merged;
}

// Settings
export async function getSetting(name) {
  const db = await getDB();
  const s = await db.get('settings', name);
  return s ? s.value : null;
}
export async function setSetting(name, value) {
  const db = await getDB();
  await db.put('settings', { name, value });
}// ===== Added: getAllMasteryScores (for ProgressPage) =====
export async function getAllMasteryScores() {
  const db = await getDB();
  return db.getAll('mastery_scores');
}