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
function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
function generate(lessonId, scenarios) {
  const allAnswers = scenarios.map(s => s.a);
  const questions = [];
  scenarios.forEach((sc, idx) => {
    const pool = allAnswers.filter(a => a !== sc.a);
    const pick3 = () => shuffle([...pool]).slice(0, 3);
    // 2 EASY
    questions.push({
      id: `e${idx}_0`, difficulty: 'easy', type: 'multiple_choice', method: 'auditory',
      prompt: sc.q,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
    questions.push({
      id: `e${idx}_1`, difficulty: 'easy', type: 'multiple_choice', method: 'auditory',
      prompt: `Quick check: ${sc.q}`,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
    // 2 MEDIUM
    questions.push({
      id: `m${idx}_0`, difficulty: 'medium', type: 'multiple_choice', method: 'auditory',
      prompt: `Based on the audio, ${lower(sc.q)}`,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
    questions.push({
      id: `m${idx}_1`, difficulty: 'medium', type: 'multiple_choice', method: 'auditory',
      prompt: `After listening, ${lower(sc.q)}`,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
    // 2 HARD
    questions.push({
      id: `h${idx}_0`, difficulty: 'hard', type: 'multiple_choice', method: 'auditory',
      prompt: `According to the recording, ${lower(sc.q)}`,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
    questions.push({
      id: `h${idx}_1`, difficulty: 'hard', type: 'multiple_choice', method: 'auditory',
      prompt: `From what you heard: ${lower(sc.q)}`,
      options: shuffle([sc.a, ...pick3()]),
      correct_answer: sc.a,
      audio_text: sc.audio,
      explanation: sc.x || `Audio: "${sc.audio}". Answer: "${sc.a}".`
    });
  });
  return { lesson_id: lessonId, questions };
}
const bankPath = process.argv[2];
if (!bankPath) { console.error('Usage: node scripts/generate-listening-universal.js <bank.json>'); process.exit(1); }
if (!existsSync(bankPath)) { console.error('Not found: ' + bankPath); process.exit(1); }
const bank = JSON.parse(readFileSync(bankPath, 'utf8'));
const { lesson_id: lessonId, scenarios, transcript_text } = bank;
if (!lessonId || !Array.isArray(scenarios)) { console.error('Bank must have { lesson_id, scenarios: [...] }'); process.exit(1); }
const output = generate(lessonId, scenarios);
if (transcript_text) output.transcript_text = transcript_text;
const counts = { easy: 0, medium: 0, hard: 0 };
output.questions.forEach(q => counts[q.difficulty]++);
console.log(`Generated ${output.questions.length} for ${lessonId} — easy:${counts.easy} med:${counts.medium} hard:${counts.hard}`);
const manifest = JSON.parse(readFileSync(join(ROOT, 'public/content/curriculum_manifest.json'), 'utf8'));
const lesson = manifest.lessons.find(l => l.id === lessonId);
if (!lesson) { console.error('Lesson not found: ' + lessonId); process.exit(1); }
const outPath = join(ROOT, 'public', lesson.path.replace('lesson.json', 'questions.json'));
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`OK -> ${outPath}`);