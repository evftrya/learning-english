import { el, clear } from '../utils/dom.js';
import { saveAssessmentResult, getLatestAssessment } from '../storage/repository.js';
import { classifyAssessment } from '../adaptive-engine/cefr-classifier.js';

//asjkdh

// Simple built-in assessment bank (per domain, 6 questions each)
const ASSESSMENT_BANK = {
  grammar: [
    { id: 'ag1', prompt: 'She ___ to work every day.', options: ['go', 'goes', 'going', 'gone'], correct_answer: 'goes', difficulty: 'easy' },
    { id: 'ag2', prompt: 'I ___ here since 2020.', options: ['live', 'lived', 'have lived', 'am living'], correct_answer: 'have lived', difficulty: 'medium' },
    { id: 'ag3', prompt: 'If I ___ rich, I would travel the world.', options: ['am', 'was', 'were', 'be'], correct_answer: 'were', difficulty: 'medium' },
    { id: 'ag4', prompt: 'By next year, she ___ her degree.', options: ['finishes', 'will finish', 'will have finished', 'finished'], correct_answer: 'will have finished', difficulty: 'hard' },
    { id: 'ag5', prompt: 'The report ___ by the manager yesterday.', options: ['wrote', 'was written', 'has written', 'is writing'], correct_answer: 'was written', difficulty: 'medium' },
    { id: 'ag6', prompt: 'He suggested that she ___ earlier.', options: ['arrives', 'arrived', 'arrive', 'arriving'], correct_answer: 'arrive', difficulty: 'hard' }
  ],
  vocabulary: [
    { id: 'av1', prompt: 'Choose the synonym of "important":', options: ['trivial', 'significant', 'minor', 'casual'], correct_answer: 'significant', difficulty: 'easy' },
    { id: 'av2', prompt: 'The meeting was ___ due to the storm.', options: ['cancelled', 'celebrated', 'confirmed', 'combined'], correct_answer: 'cancelled', difficulty: 'easy' },
    { id: 'av3', prompt: 'She gave a ___ explanation that everyone understood.', options: ['vague', 'clear', 'complex', 'brief'], correct_answer: 'clear', difficulty: 'medium' },
    { id: 'av4', prompt: 'Choose the antonym of "abundant":', options: ['plentiful', 'scarce', 'ample', 'rich'], correct_answer: 'scarce', difficulty: 'medium' },
    { id: 'av5', prompt: 'The evidence was ___ — no one could deny it.', options: ['dubious', 'compelling', 'fragile', 'irrelevant'], correct_answer: 'compelling', difficulty: 'hard' },
    { id: 'av6', prompt: 'He tends to ___ his achievements.', options: ['exaggerate', 'minimize', 'ignore', 'forget'], correct_answer: 'exaggerate', difficulty: 'medium' }
  ],
  reading: [
    { id: 'ar1', prompt: 'Read: "The company reported a 20% increase in revenue." What happened to revenue?', options: ['Decreased', 'Increased', 'Stayed same', 'Unknown'], correct_answer: 'Increased', difficulty: 'easy' },
    { id: 'ar2', prompt: 'Read: "Despite the rain, the event proceeded as planned." Did the event happen?', options: ['Yes', 'No', 'Postponed', 'Cancelled'], correct_answer: 'Yes', difficulty: 'easy' },
    { id: 'ar3', prompt: 'Read: "The author argues that remote work improves productivity." What is the author\'s view?', options: ['Against remote work', 'Neutral', 'Supports remote work', 'Unclear'], correct_answer: 'Supports remote work', difficulty: 'medium' },
    { id: 'ar4', prompt: 'Read: "The policy was met with skepticism, though some welcomed it." How is the reaction described?', options: ['Uniform', 'Mixed', 'Positive', 'Negative'], correct_answer: 'Mixed', difficulty: 'medium' },
    { id: 'ar5', prompt: 'Read: "While the initial results were promising, subsequent trials failed to replicate them." What does this imply?', options: ['Results confirmed', 'Results questionable', 'No trials done', 'Results improved'], correct_answer: 'Results questionable', difficulty: 'hard' },
    { id: 'ar6', prompt: 'Read: "The proposal, albeit controversial, was ultimately approved." What happened?', options: ['Rejected', 'Postponed', 'Approved', 'Withdrawn'], correct_answer: 'Approved', difficulty: 'medium' }
  ],
  listening: [
    { id: 'al1', prompt: '(Transcript) "Turn left at the bank, then right at the lights." Where do you turn at the bank?', options: ['Left', 'Right', 'Straight', 'Back'], correct_answer: 'Left', difficulty: 'easy' },
    { id: 'al2', prompt: '(Transcript) "The meeting has been moved to 3 PM." When is the meeting now?', options: ['1 PM', '2 PM', '3 PM', '4 PM'], correct_answer: '3 PM', difficulty: 'easy' },
    { id: 'al3', prompt: '(Transcript) "I\'d rather stay in tonight, if you don\'t mind." What does the speaker want?', options: ['Go out', 'Stay in', 'Eat out', 'Work late'], correct_answer: 'Stay in', difficulty: 'medium' },
    { id: 'al4', prompt: '(Transcript) "Could you speak up? The line is breaking up." What is the problem?', options: ['Too loud', 'Bad connection', 'Wrong number', 'Language barrier'], correct_answer: 'Bad connection', difficulty: 'medium' },
    { id: 'al5', prompt: '(Transcript) "The deadline has been extended by a week." What happened to the deadline?', options: ['Moved earlier', 'Cancelled', 'Extended', 'Unchanged'], correct_answer: 'Extended', difficulty: 'medium' },
    { id: 'al6', prompt: '(Transcript) "She\'s been under the weather lately." How is she?', options: ['Happy', 'Sick', 'Angry', 'Tired'], correct_answer: 'Sick', difficulty: 'hard' }
  ]
};

export async function AssessmentPage(container) {
  const existing = await getLatestAssessment();
  if (existing) {
    container.appendChild(el('div', { class: 'card' },
      el('h2', { class: 'card-title' }, 'Assessment sudah selesai'),
      el('p', { class: 'muted mb-4' }, `Hasil terakhir: ${existing.overall_level}`),
      el('a', { href: '#/path', class: 'btn btn-block mb-2' }, 'Ke Learning Path'),
      el('button', { class: 'btn btn-secondary btn-block', onclick: startAssessment }, 'Ulangi Assessment')
    ));
    return;
  }
  startAssessment();

  function startAssessment() {
    clear(container);
    container.appendChild(el('div', { class: 'card' },
      el('h2', { class: 'card-title' }, 'Diagnostic Assessment'),
      el('p', { class: 'muted mb-4' }, 'Anda akan menjawab soal Grammar, Vocabulary, Reading, Listening. Setiap jawaban menentukan level per domain. Estimasi 10–15 menit.'),
      el('p', { class: 'text-sm muted mb-4' }, 'Tidak ada feedback selama asesmen (agar tidak bias).'),
      el('button', { class: 'btn', onclick: () => runAssessment(container) }, 'Mulai →')
    ));
  }
}

async function runAssessment(container) {
  const domains = Object.keys(ASSESSMENT_BANK);
  const sessionId = crypto.randomUUID();
  const answers = {};

  for (const domain of domains) {
    answers[domain] = { correct: 0, total: 0 };
  }

  const state = { domainIdx: 0, qIdx: 0 };
  renderQuestion();

  function renderQuestion() {
    clear(container);
    const domain = domains[state.domainIdx];
    const q = ASSESSMENT_BANK[domain][state.qIdx];
    const totalQ = domains.reduce((s, d) => s + ASSESSMENT_BANK[d].length, 0);
    const done = domains.slice(0, state.domainIdx).reduce((s, d) => s + ASSESSMENT_BANK[d].length, 0) + state.qIdx;

    container.appendChild(el('div', { class: 'card' },
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm muted' }, `${domain.toUpperCase()} · Soal ${state.qIdx + 1}/${ASSESSMENT_BANK[domain].length}`),
        el('span', { class: 'text-sm muted' }, `${done + 1}/${totalQ}`)
      ),
      el('div', { class: 'progress-bar mb-4' }, el('div', { style: `width:${(done / totalQ) * 100}%` })),
      el('p', { class: 'text-lg mb-4' }, q.prompt),
      el('div', { class: 'choice-list' },
        ...q.options.map(opt => {
          const btn = el('button', { class: 'choice', type: 'button' }, opt);
          btn.addEventListener('click', () => {
            if (answers[domain]._answered) return;
            answers[domain]._answered = true;
            const isCorrect = String(opt).toLowerCase().trim() === String(q.correct_answer).toLowerCase().trim();
            if (isCorrect) answers[domain].correct++;
            answers[domain].total++;
            btn.classList.add(isCorrect ? 'correct' : 'incorrect');
            if (!isCorrect) {
              [...btn.parentElement.children].forEach(b => {
                if (b.textContent === q.correct_answer) b.classList.add('correct');
              });
            }
            setTimeout(next, 500);
          });
          return btn;
        })
      )
    ));
  }

  function next() {
    const domain = domains[state.domainIdx];
    answers[domain]._answered = false;
    if (state.qIdx + 1 < ASSESSMENT_BANK[domain].length) {
      state.qIdx++;
      renderQuestion();
    } else if (state.domainIdx + 1 < domains.length) {
      state.domainIdx++;
      state.qIdx = 0;
      renderQuestion();
    } else {
      finish();
    }
  }

  async function finish() {
    const domainScores = {};
    for (const d of domains) {
      const a = answers[d];
      domainScores[d] = a.total ? Math.round((a.correct / a.total) * 100) : 0;
    }
    const result = classifyAssessment(domainScores);
    await saveAssessmentResult({
      session_id: sessionId,
      domain_scores: domainScores,
      ...result
    });
    showResult(result, domainScores);
  }

  function showResult(result, scores) {
    clear(container);
    const domainCards = el('div', { class: 'domain-grid mb-4' },
      ...Object.entries(result.domain_levels).map(([d, lvl]) =>
        el('div', { class: 'domain-card' },
          el('div', { class: 'dom-name' }, d),
          el('div', { class: 'dom-level' }, lvl),
          el('div', { class: 'text-sm muted' }, `${scores[d] || 0}%`)
        )
      )
    );

    container.appendChild(el('div', { class: 'card text-center' },
      el('p', { class: 'muted' }, 'Level keseluruhan Anda'),
      el('h1', { class: 'text-xl', style: 'font-size:2.5rem;margin:8px 0' }, result.overall_level),
      el('p', { class: 'text-sm muted mb-4' }, `Fokus: ${result.priority_domains.join(', ')}`)
    ));

    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, 'Level per Domain'),
      domainCards,
      el('p', { class: 'text-sm muted mt-4' }, 'Learning path akan digenerate per domain dari level masing-masing.')
    ));

    container.appendChild(el('a', { href: '#/path', class: 'btn btn-block' }, 'Mulai Belajar →'));
  }
}