import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function pickDistractors(pool, exclude, n) {
  const opts = pool.filter(x => x.toLowerCase() !== exclude.toLowerCase());
  return shuffle(opts).slice(0, n);
}
export function generate(lessonId, words) {
  const questions = [];
  const byPos = {};
  words.forEach(w => {
    if (!byPos[w.pos]) byPos[w.pos] = [];
    byPos[w.pos].push(w);
  });
  const seenPrompts = new Set();
  function add(q) {
    if (seenPrompts.has(q.prompt)) return false;
    seenPrompts.add(q.prompt);
    questions.push(q);
    return true;
  }
  // ===== EASY: 20 word->meaning + 20 meaning->word =====
  const shuffled = shuffle(words);
  for (const w of shuffled.slice(0, 20)) {
    const pool = (byPos[w.pos] || []).map(x => x.meaning_id);
    const d = pickDistractors(pool, w.meaning_id, 3);
    if (d.length < 3) continue;
    add({
      id: `e${questions.length + 1}`,
      type: 'multiple_choice', method: 'reading', difficulty: 'easy',
      prompt: `What does "${w.word}" mean?`,
      options: shuffle([w.meaning_id, ...d]),
      correct_answer: w.meaning_id,
      explanation: `"${w.word}" (${w.pos}) = ${w.meaning_id}. Example: ${w.example_en}`
    });
  }
  for (const w of shuffled.slice(20, 40)) {
    const pool = (byPos[w.pos] || []).map(x => x.word);
    const d = pickDistractors(pool, w.word, 3);
    if (d.length < 3) continue;
    add({
      id: `e${questions.length + 1}`,
      type: 'multiple_choice', method: 'reading', difficulty: 'easy',
      prompt: `Which word means "${w.meaning_id}"?`,
      options: shuffle([w.word, ...d]),
      correct_answer: w.word,
      explanation: `"${w.word}" (${w.pos}) = ${w.meaning_id}.`
    });
  }
  // ===== MEDIUM: 40 fill-in-blank from example =====
  for (const w of shuffle(words)) {
    if (questions.filter(q => q.difficulty === 'medium').length >= 40) break;
    if (!w.example_en) continue;
    const wordRegex = new RegExp(`\\b${escapeRegExp(w.word)}\\b`, 'i');
    if (!wordRegex.test(w.example_en)) continue;
    const blanked = w.example_en.replace(wordRegex, '___');
    const pool = (byPos[w.pos] || []).filter(x => x.word.toLowerCase() !== w.word.toLowerCase()).map(x => x.word);
    const d = pickDistractors(pool, w.word, 3);
    if (d.length < 3) continue;
    add({
      id: `m${questions.length + 1}`,
      type: 'multiple_choice', method: 'reading', difficulty: 'medium',
      prompt: `Fill in the blank: "${blanked}"`,
      options: shuffle([w.word, ...d]),
      correct_answer: w.word,
      explanation: `"${w.word}" (${w.meaning_id}) fits. Full sentence: ${w.example_en}`
    });
  }
  // ===== HARD: 40 correct-sentence =====
  for (const w of shuffle(words)) {
    if (questions.filter(q => q.difficulty === 'hard').length >= 40) break;
    if (!w.example_en) continue;
    const samePos = (byPos[w.pos] || []).filter(x => x.word.toLowerCase() !== w.word.toLowerCase());
    if (samePos.length < 3) continue;
    const wordRegex = new RegExp(`\\b${escapeRegExp(w.word)}\\b`, 'i');
    if (!wordRegex.test(w.example_en)) continue;
    const wrongs = shuffle(samePos).slice(0, 3).map(x => w.example_en.replace(wordRegex, x.word));
    // ensure no duplicate with correct answer
    if (wrongs.some(ws => ws === w.example_en)) continue;
    add({
      id: `h${questions.length + 1}`,
      type: 'multiple_choice', method: 'reading', difficulty: 'hard',
      prompt: `Which sentence uses "${w.word}" correctly?`,
      options: shuffle([w.example_en, ...wrongs]),
      correct_answer: w.example_en,
      explanation: `"${w.word}" (${w.pos}) = ${w.meaning_id}. The other options use different words.`
    });
  }
  // Group & trim to exact 40 per difficulty
  const grouped = { easy: [], medium: [], hard: [] };
  questions.forEach(q => grouped[q.difficulty].push(q));
  return {
    lesson_id: lessonId,
    questions: [
      ...grouped.easy.slice(0, 40),
      ...grouped.medium.slice(0, 40),
      ...grouped.hard.slice(0, 40)
    ]
  };
}
// CLI
const wordListPath = process.argv[2];
if (!wordListPath) {
  console.error('Usage: node scripts/generate-vocab.js <wordlist.json>');
  process.exit(1);
}
if (!existsSync(wordListPath)) {
  console.error('File not found: ' + wordListPath);
  process.exit(1);
}
const wordList = JSON.parse(readFileSync(wordListPath, 'utf8'));
const { lesson_id: lessonId, words } = wordList;
if (!lessonId || !Array.isArray(words)) {
  console.error('Word list must have { lesson_id, words: [...] }');
  process.exit(1);
}
const output = generate(lessonId, words);
const c = { easy: 0, medium: 0, hard: 0 };
output.questions.forEach(q => c[q.difficulty]++);
console.log(`Generated ${output.questions.length} questions for ${lessonId}`);
console.log(`  Easy: ${c.easy}  Medium: ${c.medium}  Hard: ${c.hard}`);
const manifest = JSON.parse(readFileSync(join(ROOT, 'public/content/curriculum_manifest.json'), 'utf8'));
const lesson = manifest.lessons.find(l => l.id === lessonId);
if (!lesson) { console.error('Lesson not found: ' + lessonId); process.exit(1); }
const outputPath = join(ROOT, 'public', lesson.path.replace('lesson.json', 'questions.json'));
writeFileSync(outputPath, JSON.stringify(output, null, 2));
console.log(`✅ Written to ${outputPath}`);