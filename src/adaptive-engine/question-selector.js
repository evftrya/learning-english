import { getAttemptsByLesson } from '../storage/repository.js';
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/**
 * Session size = 20 jika pool cukup (>=40 untuk 2 sesi non-overlap).
 * Fallback ke floor(pool/2) supaya sesi 1 & 2 tetap beda.
 * Kalau pool sangat kecil (< 6), session = pool.
 */
export function getSessionSize(poolSize) {
  if (poolSize >= 40) return 20;
  if (poolSize >= 6) return Math.floor(poolSize / 2);
  return poolSize;
}
export async function selectQuestions(bank, lessonId, difficulty, countOverride) {
  const all = (bank.questions || []).filter(q => q.difficulty === difficulty);
  if (all.length === 0) return [];
  const count = countOverride || getSessionSize(all.length);
  const attempts = await getAttemptsByLesson(lessonId);
  const byQ = {};
  attempts.forEach(a => {
    if (!byQ[a.question_id]) byQ[a.question_id] = [];
    byQ[a.question_id].push(a);
  });
  const recentKey = `practice_recent_${lessonId}_${difficulty}`;
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem(recentKey) || '[]'); } catch {}
  const scored = all.map(q => {
    const qa = byQ[q.id] || [];
    let score = 5;
    if (qa.length > 0) {
      const correct = qa.filter(a => a.is_correct).length;
      const rate = correct / qa.length;
      const recentAttempts = qa.slice(-3);
      const recentWrong = recentAttempts.filter(a => !a.is_correct).length;
      if (recentWrong > 0) score = 15 + recentWrong * 2;
      else if (rate < 0.5) score = 12;
      else if (rate < 0.8) score = 8;
      else score = 2;
    }
    return { q, score };
  });
  scored.sort((a, b) => b.score - a.score);
  // Exclude recent -> sesi 2 per difficulty pakai soal yang berbeda
  const excluded = scored.filter(s => !recent.includes(s.q.id));
  const pool = excluded.length >= count ? excluded : scored;
  const picked = shuffle(pool).slice(0, count).map(s => s.q);
  // Simpan recent (batasi 40 = size 2 session)
  const newRecent = [...new Set([...picked.map(q => q.id), ...recent])].slice(0, 40);
  try { localStorage.setItem(recentKey, JSON.stringify(newRecent)); } catch {}
  return picked;
}
export function pickCountForStage(total) {
  return Math.min(20, total);
}