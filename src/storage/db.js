import { openDB } from 'idb';

const DB_NAME = 'adaptive-english';
const DB_VERSION = 1;

export async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('assessment_results')) {
        const s = db.createObjectStore('assessment_results', { keyPath: 'id' });
        s.createIndex('timestamp', 'timestamp');
      }
      if (!db.objectStoreNames.contains('lesson_progress')) {
        const s = db.createObjectStore('lesson_progress', { keyPath: 'lesson_id' });
        s.createIndex('status', 'status');
        s.createIndex('domain', 'domain');
        s.createIndex('level', 'level');
      }
      if (!db.objectStoreNames.contains('question_attempts')) {
        const s = db.createObjectStore('question_attempts', { keyPath: 'id' });
        s.createIndex('lesson_id', 'lesson_id');
        s.createIndex('question_id', 'question_id');
        s.createIndex('ts', 'ts');
      }
      if (!db.objectStoreNames.contains('mastery_scores')) {
        const s = db.createObjectStore('mastery_scores', { keyPath: 'lesson_id' });
        s.createIndex('status', 'status');
      }
      if (!db.objectStoreNames.contains('spaced_repetition_queue')) {
        const s = db.createObjectStore('spaced_repetition_queue', { keyPath: 'id' });
        s.createIndex('due_date', 'due_date');
      }
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'name' });
      if (!db.objectStoreNames.contains('content_cache_meta')) db.createObjectStore('content_cache_meta', { keyPath: 'content_version' });
    }
  });
}