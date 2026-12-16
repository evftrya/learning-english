import { getDB } from '../storage/db.js';
/**
 * Reset learning progress saja (keep profile & assessment).
 */
export async function resetProgress() {
  const db = await getDB();
  const stores = ['lesson_progress', 'mastery_scores', 'question_attempts', 'spaced_repetition_queue'];
  for (const name of stores) {
    const tx = db.transaction(name, 'readwrite');
    await tx.store.clear();
    await tx.done;
  }
  // Clear localStorage practice recent keys
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('practice_recent_')) keysToRemove.push(k);
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
}
/**
 * Reset assessment + semua progress (keep profile).
 */
export async function resetAssessment() {
  const db = await getDB();
  const stores = ['assessment_results', 'lesson_progress', 'mastery_scores', 'question_attempts', 'spaced_repetition_queue'];
  for (const name of stores) {
    const tx = db.transaction(name, 'readwrite');
    await tx.store.clear();
    await tx.done;
  }
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('practice_recent_')) keysToRemove.push(k);
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
}
/**
 * Factory reset: hapus SEMUA data (IndexedDB + localStorage + Service Worker).
 * Setelah ini, aplikasi akan reload dan mulai fresh dari onboarding.
 */
export async function factoryReset() {
  // 1. Close & delete IndexedDB
  try {
    const db = await getDB();
    db.close();
  } catch {}
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase('adaptive-english');
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
  // 2. Clear localStorage
  try { localStorage.clear(); } catch {}
  // 3. Clear sessionStorage
  try { sessionStorage.clear(); } catch {}
  // 4. Clear Cache API (kalau ada)
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch {}
  // 5. Unregister Service Worker
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
  } catch {}
  // 6. Redirect & reload
  window.location.hash = '#/onboarding';
  window.location.reload();
}
/**
 * Hitung total data yang akan dihapus (untuk konfirmasi).
 */
export async function getDataStats() {
  const db = await getDB();
  const [assessments, progress, attempts, mastery] = await Promise.all([
    db.count('assessment_results'),
    db.count('lesson_progress'),
    db.count('question_attempts'),
    db.count('mastery_scores')
  ]);
  return { assessments, progress, attempts, mastery };
}