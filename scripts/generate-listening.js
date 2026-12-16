import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ALL_PLACES = ['bank','hospital','market','school','library','museum','pharmacy','church','bridge','park','station','cinema','restaurant','hotel','bookshop','post office','bakery','supermarket','café','traffic light','parking lot','bus stop','airport','mosque','zoo'];
const ALL_DIRECTIONS = ['left','right','straight','past','around','forward','back'];
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pickWrong(arr, exclude, n) {
  const pool = arr.filter(x => x.toLowerCase() !== String(exclude).toLowerCase());
  return shuffle(pool).slice(0, n);
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function generateForScenario(sc, idx) {
  const { audio, direction: d, place: p } = sc;
  const wd = pickWrong(ALL_DIRECTIONS, d, 3);
  const wp = pickWrong(ALL_PLACES, p, 3);
  const dCap = capitalize(d);
  const pCap = capitalize(p);
  const questions = [];
  // ===== EASY (2 per scenario) =====
  questions.push({
    id: `e_${idx}_1`, difficulty: 'easy', type: 'multiple_choice', method: 'auditory',
    prompt: `Which direction do you turn at the ${p}?`,
    options: shuffle([d, ...wd]),
    correct_answer: d,
    audio_text: audio,
    explanation: `Audio: "${audio}". You turn ${d} at the ${p}.`
  });
  questions.push({
    id: `e_${idx}_2`, difficulty: 'easy', type: 'multiple_choice', method: 'auditory',
    prompt: `At which place do you turn ${d}?`,
    options: shuffle([p, ...wp]),
    correct_answer: p,
    audio_text: audio,
    explanation: `Audio: "${audio}". The place is "${p}".`
  });
  // ===== MEDIUM (2 per scenario) =====
  questions.push({
    id: `m_${idx}_1`, difficulty: 'medium', type: 'multiple_choice', method: 'auditory',
    prompt: `Complete the sentence: "Turn ___ at the ___."`,
    options: shuffle([
      `${d} / ${p}`,
      `${wd[0]} / ${p}`,
      `${d} / ${wp[0]}`,
      `${wd[1]} / ${wp[1]}`
    ]),
    correct_answer: `${d} / ${p}`,
    audio_text: audio,
    explanation: `Audio: "${audio}". Both direction AND place must match.`
  });
  questions.push({
    id: `m_${idx}_2`, difficulty: 'medium', type: 'multiple_choice', method: 'auditory',
    prompt: `Which sentence is correct?`,
    options: shuffle([
      `Turn ${d} at the ${p}.`,
      `Turn ${wd[0]} at the ${p}.`,
      `Turn ${d} at the ${wp[0]}.`,
      `Go straight past the ${p}.`
    ]),
    correct_answer: `Turn ${d} at the ${p}.`,
    audio_text: audio,
    explanation: `Audio: "${audio}". Only one sentence matches both direction and place.`
  });
  // ===== HARD (2 per scenario) =====
  questions.push({
    id: `h_${idx}_1`, difficulty: 'hard', type: 'multiple_choice', method: 'auditory',
    prompt: `You heard a direction and a place. Which pair is correct?`,
    options: shuffle([
      `${d} / ${p}`,
      `${wd[0]} / ${p}`,
      `${d} / ${wp[0]}`,
      `${wd[1]} / ${wp[1]}`
    ]),
    correct_answer: `${d} / ${p}`,
    audio_text: audio,
    explanation: `Audio: "${audio}". The pair is: ${d} at the ${p}.`
  });
  questions.push({
    id: `h_${idx}_2`, difficulty: 'hard', type: 'multiple_choice', method: 'auditory',
    prompt: `Which is a paraphrase of the instruction?`,
    options: shuffle([
      `When you reach the ${p}, go ${d}.`,
      `When you reach the ${p}, go ${wd[0]}.`,
      `When you reach the ${wp[0]}, go ${d}.`,
      `Continue ${wd[1]} until the ${p}.`
    ]),
    correct_answer: `When you reach the ${p}, go ${d}.`,
    audio_text: audio,
    explanation: `Audio: "${audio}". Paraphrase: "When you reach the ${p}, go ${d}."`
  });
  return questions;
}
// CLI
const wordListPath = process.argv[2];
if (!wordListPath) {
  console.error('Usage: node scripts/generate-listening.js <wordlist.json>');
  process.exit(1);
}
if (!existsSync(wordListPath)) {
  console.error('File not found: ' + wordListPath);
  process.exit(1);
}
const wordList = JSON.parse(readFileSync(wordListPath, 'utf8'));
const { lesson_id: lessonId, scenarios } = wordList;
if (!lessonId || !Array.isArray(scenarios)) {
  console.error('Word list must have { lesson_id, scenarios: [...] }');
  process.exit(1);
}
let allQuestions = [];
scenarios.forEach((sc, idx) => {
  const qs = generateForScenario(sc, idx);
  allQuestions = allQuestions.concat(qs);
});
// Group & dedupe prompts
const seen = new Set();
const deduped = allQuestions.filter(q => {
  const key = q.prompt + '|' + q.correct_answer;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
const grouped = { easy: [], medium: [], hard: [] };
deduped.forEach(q => grouped[q.difficulty].push(q));
const output = {
  lesson_id: lessonId,
  questions: [
    ...grouped.easy.slice(0, 40),
    ...grouped.medium.slice(0, 40),
    ...grouped.hard.slice(0, 40)
  ]
};
const counts = { easy: 0, medium: 0, hard: 0 };
output.questions.forEach(q => counts[q.difficulty]++);
console.log(`Generated ${output.questions.length} questions for ${lessonId}`);
console.log(`  Easy: ${counts.easy}  Medium: ${counts.medium}  Hard: ${counts.hard}`);
const manifest = JSON.parse(readFileSync(join(ROOT, 'public/content/curriculum_manifest.json'), 'utf8'));
const lesson = manifest.lessons.find(l => l.id === lessonId);
if (!lesson) { console.error('Lesson not found: ' + lessonId); process.exit(1); }
const outputPath = join(ROOT, 'public', lesson.path.replace('lesson.json', 'questions.json'));
writeFileSync(outputPath, JSON.stringify(output, null, 2));
console.log(`✅ Written to ${outputPath}`);