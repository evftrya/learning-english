import { readFileSync, writeFileSync } from 'fs';
const mainPath = 'public/content/b1/grammar/present-perfect-vs-past-simple/questions.json';
const easyPath = 'scripts/new-easy-b1-grammar.json';
const data = JSON.parse(readFileSync(mainPath, 'utf8'));
const nonEasy = data.questions.filter(q => q.difficulty !== 'easy');
const newEasy = JSON.parse(readFileSync(easyPath, 'utf8'));
const merged = {
  lesson_id: data.lesson_id,
  questions: [...newEasy, ...nonEasy]
};
writeFileSync(mainPath, JSON.stringify(merged, null, 2));
console.log(`OK Replaced easy. Total: ${merged.questions.length} (easy: ${newEasy.length}, medium+hard: ${nonEasy.length})`);