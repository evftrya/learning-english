import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const MAP = {
  'public/content/pre-a1/listening/basic-commands/questions.json': [
    'Stand up.',
    'Sit down.',
    'Open the door.',
    'Close the book.',
    'Come here. Go there. Sit down. Stand up.',
    'Listen!'
  ],
  'public/content/a1/listening/simple-instructions/questions.json': [
    'Turn left at the bank.',
    'Go straight.',
    'The bank is on the left.',
    'Stop at the traffic light.',
    'Wait here for 5 minutes.',
    'Turn right at the bank.'
  ],
  'public/content/a2/listening/short-dialogues/questions.json': [
    'Can I help you? Yes, I am looking for a jacket.',
    'Can I help you? Yes, I am looking for a jacket.',
    'What time is the meeting? It is at 2 PM in Room A.',
    'What time is the meeting? It is at 2 PM in Room A.',
    'Are you ready to order? Not yet, could you give us five more minutes?',
    'Are you ready to order? Not yet, could you give us five more minutes?'
  ],
  'public/content/c1/listening/academic-lectures/questions.json': [
    'Today I will argue that X is more important than Y.',
    'In other words, the evidence is clear.',
    'This is not to say that X is wrong, but rather that it needs consideration.',
    'To illustrate this point, consider the following example.',
    'Studies A and B found X. However, study C found the opposite.',
    'This finding has important implications for policy.'
  ],
  'public/content/c2/listening/complex-discussions/questions.json': [
    'The evidence is compelling. It could be argued otherwise.',
    'To some extent, the proposal has merit.',
    'While that view is not without merit, I would caution against overreliance.',
    'On that note, let us move to the next question.',
    'I would argue that policy has failed. I am not convinced the evidence bears that out.',
    'That is an interesting proposition, but it rests on a questionable premise.'
  ]
};
let ok = 0, fail = 0;
for (const [relPath, audioTexts] of Object.entries(MAP)) {
  const fullPath = join(ROOT, relPath);
  if (!existsSync(fullPath)) {
    console.log('MISSING:', relPath);
    fail++;
    continue;
  }
  try {
    const data = JSON.parse(readFileSync(fullPath, 'utf8'));
    data.questions.forEach((q, i) => {
      if (audioTexts[i]) q.audio_text = audioTexts[i];
    });
    writeFileSync(fullPath, JSON.stringify(data, null, 2));
    console.log('OK:', relPath, '(' + audioTexts.length + ' audio_text added)');
    ok++;
  } catch (e) {
    console.log('FAIL:', relPath, e.message);
    fail++;
  }
}
console.log('\nDone. ' + ok + ' ok, ' + fail + ' fail.');