import { getDB } from './db.js';

const STORES = ['profile', 'assessment_results', 'lesson_progress', 'question_attempts', 'mastery_scores', 'spaced_repetition_queue', 'settings'];

export async function exportAllData() {
  const db = await getDB();
  const data = {};
  for (const store of STORES) data[store] = await db.getAll(store);
  return {
    version: '0.1.0',
    exported_at: new Date().toISOString(),
    data
  };
}

export async function importAllData(payload) {
  if (!payload || !payload.data || !payload.version) throw new Error('Format backup tidak valid');
  const db = await getDB();
  for (const store of STORES) {
    const tx = db.transaction(store, 'readwrite');
    await tx.store.clear();
    for (const item of payload.data[store] || []) await tx.store.put(item);
    await tx.done;
  }
}