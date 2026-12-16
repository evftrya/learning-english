import { el, clear } from '../utils/dom.js';
import { saveAssessmentResult, getLatestAssessment } from '../storage/repository.js';
import { classifyAssessment } from '../adaptive-engine/cefr-classifier.js';
import { speak, stop as stopSpeak, isSupported as ttsSupported } from '../utils/tts.js';
const ASSESSMENT_BANK = {
  grammar: [
    { id: 'ag1', prompt: 'She ___ to work every day.', options: ['go', 'goes', 'going', 'gone'], correct_answer: 'goes' },
    { id: 'ag2', prompt: 'I ___ here since 2020.', options: ['live', 'lived', 'have lived', 'am living'], correct_answer: 'have lived' },
    { id: 'ag3', prompt: 'If I ___ rich, I would travel.', options: ['am', 'was', 'were', 'be'], correct_answer: 'were' },
    { id: 'ag4', prompt: 'By next year, she ___ her degree.', options: ['finishes', 'will finish', 'will have finished', 'finished'], correct_answer: 'will have finished' },
    { id: 'ag5', prompt: 'The report ___ by the manager.', options: ['wrote', 'was written', 'has written', 'is writing'], correct_answer: 'was written' },
    { id: 'ag6', prompt: 'He suggested that she ___ earlier.', options: ['arrives', 'arrived', 'arrive', 'arriving'], correct_answer: 'arrive' }
  ],
  vocabulary: [
    { id: 'av1', prompt: 'Synonym of "important":', options: ['trivial', 'significant', 'minor', 'casual'], correct_answer: 'significant' },
    { id: 'av2', prompt: 'The meeting was ___ due to the storm.', options: ['cancelled', 'celebrated', 'confirmed', 'combined'], correct_answer: 'cancelled' },
    { id: 'av3', prompt: 'She gave a ___ explanation.', options: ['vague', 'clear', 'complex', 'brief'], correct_answer: 'clear' },
    { id: 'av4', prompt: 'Antonym of "abundant":', options: ['plentiful', 'scarce', 'ample', 'rich'], correct_answer: 'scarce' },
    { id: 'av5', prompt: 'The evidence was ___ — undeniable.', options: ['dubious', 'compelling', 'fragile', 'irrelevant'], correct_answer: 'compelling' },
    { id: 'av6', prompt: 'He tends to ___ his achievements.', options: ['exaggerate', 'minimize', 'ignore', 'forget'], correct_answer: 'exaggerate' }
  ],
  reading: [
    { id: 'ar1', prompt: '"The company reported a 20% increase in revenue." What happened?', options: ['Decreased', 'Increased', 'Stayed same', 'Unknown'], correct_answer: 'Increased' },
    { id: 'ar2', prompt: '"Despite the rain, the event proceeded." Did it happen?', options: ['Yes', 'No', 'Postponed', 'Cancelled'], correct_answer: 'Yes' },
    { id: 'ar3', prompt: '"The author argues remote work improves productivity." View?', options: ['Against', 'Neutral', 'Supports', 'Unclear'], correct_answer: 'Supports' },
    { id: 'ar4', prompt: '"The policy was met with skepticism, though some welcomed it." Reaction?', options: ['Uniform', 'Mixed', 'Positive', 'Negative'], correct_answer: 'Mixed' },
    { id: 'ar5', prompt: '"Initial results were promising, but subsequent trials failed to replicate." Implies?', options: ['Confirmed', 'Questionable', 'No trials', 'Improved'], correct_answer: 'Questionable' },
    { id: 'ar6', prompt: '"The proposal, albeit controversial, was ultimately approved." What happened?', options: ['Rejected', 'Postponed', 'Approved', 'Withdrawn'], correct_answer: 'Approved' }
  ],
  listening: [
    { id: 'al1', audio_text: 'Turn left at the bank, then right at the lights.', prompt: 'Where do you turn at the bank?', options: ['Left', 'Right', 'Straight', 'Back'], correct_answer: 'Left' },
    { id: 'al2', audio_text: 'The meeting has been moved to three PM.', prompt: 'When is the meeting now?', options: ['1 PM', '2 PM', '3 PM', '4 PM'], correct_answer: '3 PM' },
    { id: 'al3', audio_text: 'I would rather stay in tonight, if you do not mind.', prompt: 'What does the speaker want?', options: ['Go out', 'Stay in', 'Eat out', 'Work late'], correct_answer: 'Stay in' },
    { id: 'al4', audio_text: 'Could you speak up? The line is breaking up.', prompt: 'What is the problem?', options: ['Too loud', 'Bad connection', 'Wrong number', 'Language barrier'], correct_answer: 'Bad connection' },
    { id: 'al5', audio_text: 'The deadline has been extended by a week.', prompt: 'What happened to the deadline?', options: ['Moved earlier', 'Cancelled', 'Extended', 'Unchanged'], correct_answer: 'Extended' },
    { id: 'al6', audio_text: 'She has been under the weather lately.', prompt: 'How is she?', options: ['Happy', 'Sick', 'Angry', 'Tired'], correct_answer: 'Sick' }
  ]
};
const SELF_ASSESS = {
  writing: [
    { id: 'w1', prompt: 'Saya bisa menulis email formal dalam bahasa Inggris dengan struktur yang benar (salutation, body, closing).' },
    { id: 'w2', prompt: 'Saya bisa menulis essay argumentatif dengan thesis statement, counterargument, dan rebuttal.' },
    { id: 'w3', prompt: 'Saya bisa menulis laporan atau ringkasan singkat dalam bahasa Inggris dengan tata bahasa yang akurat.' }
  ],
  speaking: [
    { id: 's1', prompt: 'Saya bisa memperkenalkan diri dalam bahasa Inggris dengan lancar selama 30 detik.' },
    { id: 's2', prompt: 'Saya bisa berdiskusi topik sehari-hari dengan penutur asli tanpa banyak jeda yang mengganggu.' },
    { id: 's3', prompt: 'Saya bisa menyampaikan presentasi atau argumen dalam bahasa Inggris dengan struktur yang jelas.' }
  ]
};
const SCALE_LABELS = { 1: 'Sangat tidak bisa', 2: 'Kurang bisa', 3: 'Cukup', 4: 'Bisa', 5: 'Sangat bisa' };
export async function AssessmentPage(container) {
  const existing = await getLatestAssessment();
  if (existing) {
    container.appendChild(el('div', { class: 'card' },
      el('h2', { class: 'card-title' }, 'Assessment sudah selesai'),
      el('p', { class: 'muted mb-4' }, `Hasil terakhir: ${existing.overall_level}`),
      el('a', { href: '#/path', class: 'btn btn-block mb-2' }, 'Ke Learning Path'),
      el('button', { class: 'btn btn-secondary btn-block', onclick: () => { clear(container); intro(container); } }, 'Ulangi Assessment')
    ));
    return;
  }
  intro(container);
}
function intro(container) {
  clear(container);
  container.appendChild(el('div', { class: 'card' },
    el('h2', { class: 'card-title' }, 'Diagnostic Assessment'),
    el('p', { class: 'muted mb-4' }, 'Anda akan menjawab soal Grammar, Vocabulary, Reading, Listening, lalu self-assessment singkat untuk Writing & Speaking.'),
    el('p', { class: 'text-sm muted mb-4' }, ttsSupported()
      ? 'Bagian Listening menggunakan Text-to-Speech browser. Pastikan suara perangkat menyala.'
      : 'Browser Anda tidak mendukung TTS. Bagian Listening akan tampil sebagai teks.'),
    el('button', { class: 'btn', onclick: () => runAssessment(container) }, 'Mulai')
  ));
}
async function runAssessment(container) {
  const domains = Object.keys(ASSESSMENT_BANK);
  const sessionId = crypto.randomUUID();
  const answers = {};
  for (const d of domains) answers[d] = { correct: 0, total: 0 };
  const state = { domainIdx: 0, qIdx: 0 };
  renderQuestion();
  function renderQuestion() {
    clear(container);
    stopSpeak();
    const domain = domains[state.domainIdx];
    const q = ASSESSMENT_BANK[domain][state.qIdx];
    const totalQ = domains.reduce((s, d) => s + ASSESSMENT_BANK[d].length, 0);
    const done = domains.slice(0, state.domainIdx).reduce((s, d) => s + ASSESSMENT_BANK[d].length, 0) + state.qIdx;
    const head = el('div', { class: 'card' },
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm muted' }, `${domain.toUpperCase()} - Soal ${state.qIdx + 1}/${ASSESSMENT_BANK[domain].length}`),
        el('span', { class: 'text-sm muted' }, `${done + 1}/${totalQ}`)
      ),
      el('div', { class: 'progress-bar mb-4' }, el('div', { style: `width:${(done / totalQ) * 100}%` }))
    );
    if (domain === 'listening' && q.audio_text) {
      const playBtn = el('button', { class: 'btn btn-secondary', type: 'button', style: 'width:auto;padding:10px 16px;margin-bottom:12px' }, '🔊 Putar Audio');
      playBtn.addEventListener('click', () => {
        playBtn.textContent = '🔊 Memutar...';
        const u = speak(q.audio_text, { rate: 0.9 });
        if (u) {
          u.onend = () => playBtn.textContent = '🔊 Putar Ulang';
          u.onerror = () => playBtn.textContent = '🔊 Putar Ulang';
        } else playBtn.textContent = '🔊 Putar Audio';
      });
      head.appendChild(playBtn);
      head.appendChild(el('p', { class: 'text-sm muted mb-2' }, 'Audio diputar otomatis setelah klik.'));
    }
    head.appendChild(el('p', { class: 'text-lg mb-4' }, q.prompt));
    const choiceList = el('div', { class: 'choice-list' });
    q.options.forEach(opt => {
      const btn = el('button', { class: 'choice', type: 'button' }, opt);
      btn.addEventListener('click', () => {
        if (answers[domain]._answered) return;
        answers[domain]._answered = true;
        const ok = String(opt).toLowerCase().trim() === String(q.correct_answer).toLowerCase().trim();
        if (ok) answers[domain].correct++;
        answers[domain].total++;
        btn.classList.add(ok ? 'correct' : 'incorrect');
        if (!ok) [...btn.parentElement.children].forEach(b => { if (b.textContent === q.correct_answer) b.classList.add('correct'); });
        setTimeout(next, 500);
      });
      choiceList.appendChild(btn);
    });
    head.appendChild(choiceList);
    container.appendChild(head);
  }
  function next() {
    const domain = domains[state.domainIdx];
    answers[domain]._answered = false;
    if (state.qIdx + 1 < ASSESSMENT_BANK[domain].length) { state.qIdx++; renderQuestion(); }
    else if (state.domainIdx + 1 < domains.length) { state.domainIdx++; state.qIdx = 0; renderQuestion(); }
    else startSelfAssessment();
  }
  function startSelfAssessment() {
    clear(container);
    container.appendChild(el('div', { class: 'card' },
      el('h2', { class: 'card-title' }, '📝 Self-Assessment: Writing & Speaking'),
      el('p', { class: 'muted mb-4' }, 'Writing dan Speaking tidak bisa dinilai otomatis. Jawab 6 pertanyaan singkat berikut untuk mengukur level awal Anda di kedua domain ini.'),
      el('p', { class: 'text-sm muted mb-4' }, 'Jujur ya — hasil ini menentukan posisi awal learning path Anda.'),
      el('button', { class: 'btn', onclick: () => renderSelfRate(0) }, 'Mulai Self-Assessment →')
    ));
  }
  const selfRatings = { writing: [], speaking: [] };
  function renderSelfRate(idx) {
    clear(container);
    const all = [
      ...SELF_ASSESS.writing.map(q => ({ ...q, domain: 'writing' })),
      ...SELF_ASSESS.speaking.map(q => ({ ...q, domain: 'speaking' }))
    ];
    if (idx >= all.length) return finishAll();
    const q = all[idx];
    const isWriting = q.domain === 'writing';
    const card = el('div', { class: 'card' },
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm muted' }, `${isWriting ? 'WRITING' : 'SPEAKING'} - ${idx + 1}/${all.length}`),
        el('span', { class: 'text-sm muted' }, `${Math.round(((idx) / all.length) * 100)}%`)
      ),
      el('div', { class: 'progress-bar mb-4' }, el('div', { style: `width:${(idx / all.length) * 100}%` })),
      el('p', { class: 'text-lg mb-2' }, q.prompt),
      el('p', { class: 'text-sm muted mb-4' }, 'Seberapa yakin Anda?')
    );
    const scaleWrap = el('div', { style: 'display:flex;gap:8px;margin-bottom:12px' });
    [1, 2, 3, 4, 5].forEach(n => {
      const btn = el('button', { class: 'choice', type: 'button', style: 'flex:1;text-align:center;padding:14px 4px;font-weight:600;font-size:1.1rem' }, String(n));
      btn.addEventListener('click', () => {
        selfRatings[q.domain].push(n);
        renderSelfRate(idx + 1);
      });
      scaleWrap.appendChild(btn);
    });
    card.appendChild(scaleWrap);
    card.appendChild(el('div', { style: 'display:flex;justify-content:space-between;font-size:0.7rem;color:var(--muted)' },
      el('span', {}, '1 = sangat tidak bisa'),
      el('span', {}, '5 = sangat bisa')
    ));
    container.appendChild(card);
  }
  function finishAll() {
    const avg = arr => arr.reduce((s, x) => s + x, 0) / arr.length;
    const writingAvg = avg(selfRatings.writing);
    const speakingAvg = avg(selfRatings.speaking);
    // Konversi 1-5 ke 0-100
    const writingScore = Math.round(((writingAvg - 1) / 4) * 100);
    const speakingScore = Math.round(((speakingAvg - 1) / 4) * 100);
    finish(writingScore, speakingScore);
  }
  async function finish(writingScore, speakingScore) {
    stopSpeak();
    const domainScores = {};
    for (const d of domains) {
      const a = answers[d];
      domainScores[d] = a.total ? Math.round((a.correct / a.total) * 100) : 0;
    }
    domainScores.writing = writingScore;
    domainScores.speaking = speakingScore;
    const result = classifyAssessment(domainScores);
    await saveAssessmentResult({ session_id: sessionId, domain_scores: domainScores, ...result });
    showResult(container, result, domainScores);
  }
}
function showResult(container, result, scores) {
  clear(container);
  container.appendChild(el('div', { class: 'card text-center' },
    el('p', { class: 'muted' }, 'Level keseluruhan'),
    el('h1', { style: 'font-size:2.5rem;margin:8px 0' }, result.overall_level),
    el('p', { class: 'text-sm muted' }, `Fokus: ${result.priority_domains.join(', ')}`)
  ));
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Level per Domain'),
    el('div', { class: 'domain-grid' },
      ...Object.entries(result.domain_levels).map(([d, lvl]) => {
        const selfAssessed = d === 'writing' || d === 'speaking';
        return el('div', { class: 'domain-card' },
          el('div', { class: 'dom-name' }, d),
          el('div', { class: 'dom-level' }, lvl),
          el('div', { class: 'text-sm muted' }, `${scores[d] || 0}%`),
          selfAssessed ? el('div', { class: 'text-sm', style: 'font-size:0.6rem;color:var(--warning);margin-top:2px' }, 'self-assess') : null
        );
      })
    )
  ));
  container.appendChild(el('a', { href: '#/path', class: 'btn btn-block' }, 'Mulai Belajar'));
}