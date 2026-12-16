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
 * Dynamic session size: biar 2 sesi per difficulty pakai soal berbeda.
 * pool 6 -> 3, pool 12 -> 6, pool 16 -> 8, pool 20 -> 10, max 15
 */
export function getSessionSize(poolSize) {
  return Math.max(3, Math.min(15, Math.floor(poolSize / 2)));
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
  // Exclude recent so 2nd session per difficulty pakai soal berbeda
  const excluded = scored.filter(s => !recent.includes(s.q.id));
  const pool = excluded.length >= count ? excluded : scored;
  const picked = shuffle(pool).slice(0, count).map(s => s.q);
  // Save as recent (batasi 20 biar tidak terus membengkak)
  const newRecent = [...new Set([...picked.map(q => q.id), ...recent])].slice(0, 20);
  try { localStorage.setItem(recentKey, JSON.stringify(newRecent)); } catch {}
  return picked;
}
export function pickCountForStage(total) {
  return Math.min(10, total);
}