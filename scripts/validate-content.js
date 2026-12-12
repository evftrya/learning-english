import { readFileSync, readdirSync, statSync } from 'fs';
import { join, dirname, basename } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contentDir = join(__dirname, '..', 'public', 'content');
let errors = [];

function walk(dir, files = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (f.endsWith('.json') && f !== 'curriculum_manifest.json') files.push(p);
  }
  return files;
}

const allFiles = walk(contentDir);
const lessonIds = new Set();
const questionBanks = new Map();

// First pass: gather ids
for (const f of allFiles) {
  try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { errors.push(`${f}: invalid JSON — ${e.message}`); }
}
for (const f of allFiles) {
  const data = JSON.parse(readFileSync(f, 'utf8'));
  if (basename(f) === 'lesson.json') {
    if (!data.id) errors.push(`${f}: missing id`);
    if (lessonIds.has(data.id)) errors.push(`${f}: duplicate lesson id ${data.id}`);
    lessonIds.add(data.id);
    if (!data.assessment_ref) errors.push(`${f}: missing assessment_ref`);
    if (!data.learning_objectives || !data.learning_objectives.length) errors.push(`${f}: no objectives`);
  }
  if (basename(f) === 'questions.json') {
    for (const q of data.questions || []) {
      if (!q.explanation || q.explanation.length < 5) errors.push(`${f}: question ${q.id} missing explanation`);
    }
    questionBanks.set(data.lesson_id, data);
  }
}

// Second pass: prerequisite integrity
for (const f of allFiles) {
  if (basename(f) !== 'lesson.json') continue;
  const lesson = JSON.parse(readFileSync(f, 'utf8'));
  for (const pre of lesson.prerequisites || []) {
    if (!lessonIds.has(pre)) errors.push(`${f}: prerequisite ${pre} not found`);
  }
  if (lesson.assessment_ref) {
    const qp = join(contentDir, lesson.assessment_ref.replace('/content/', ''));
    try { statSync(qp); } catch { errors.push(`${f}: assessment_ref ${lesson.assessment_ref} missing`); }
  }
}

if (errors.length) {
  console.error(`❌ ${errors.length} error(s):`);
  errors.forEach(e => console.error('  •', e));
  process.exit(1);
}
console.log(`✅ Validated ${allFiles.length} file(s), ${lessonIds.size} lesson(s)`);