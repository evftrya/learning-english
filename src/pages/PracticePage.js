import { el, clear } from '../utils/dom.js';
import { loadManifest, getLessonById } from '../adaptive-engine/curriculum.js';
import { saveQuestionAttempt } from '../storage/repository.js';
import { recordQuizResult, getLessonMastery, PASSES_REQUIRED, DIFFICULTY_ORDER } from '../adaptive-engine/mastery.js';
import { selectQuestions } from '../adaptive-engine/question-selector.js';
import { analyzeWriting } from '../adaptive-engine/writing-analyzer.js';
import { renderQuestion, isCorrect } from '../components/QuestionRenderer.js';
import { speak, stop as stopSpeak } from '../utils/tts.js';
const SESSION_SIZE = 10;
export async function PracticePage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) { container.innerHTML = '<p>Lesson tidak ditemukan</p>'; return; }
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = meta.path.replace(/^\//, '').replace('lesson.json', 'questions.json');
  const res = await fetch(`${base}${cleanPath}`);
  if (!res.ok) { container.innerHTML = '<div class="card"><p>Soal tidak ditemukan</p></div>'; return; }
  const bank = await res.json();
  await showStageSelector(container, { id, lesson: meta, bank });
  async function showStageSelector(container, { id, lesson, bank }) {
    clear(container);
    const mastery = await getLessonMastery(id);
    const stage = mastery.current_stage;
    if (!stage) {
      container.appendChild(el('div', { class: 'card text-center' },
        el('div', { style: 'font-size:3rem;margin-bottom:8px' }, '🎉'),
        el('h2', { class: 'text-xl mb-2' }, 'Lesson ini sudah dikuasai!'),
        el('p', { class: 'muted mb-4' }, 'Anda bisa mengulang untuk pemeliharaan atau lanjut ke lesson berikutnya.'),
        el('a', { href: '#/path', class: 'btn btn-block mb-2' }, 'Kembali ke Path'),
        el('button', { class: 'btn btn-secondary btn-block', onclick: () => showStageSelector(container, { id, lesson, bank }) }, 'Lihat Stage')
      ));
      return;
    }
    const stageIdx = DIFFICULTY_ORDER.indexOf(stage);
    const stageColor = { easy: 'var(--success)', medium: 'var(--warning)', hard: 'var(--danger)' }[stage];
    const stageLabel = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }[stage];
    container.appendChild(el('div', { class: 'card' },
      el('a', { href: `#/lesson/${id}`, class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, '← Lesson'),
      el('h2', { class: 'card-title' }, `Stage: ${stageLabel}`),
      el('p', { class: 'muted text-sm mb-4' }, `Anda perlu ${PASSES_REQUIRED[stage]}x lolos (akurasi ≥ 90%) di stage ini sebelum lanjut.`),
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm' }, 'Progress:' ),
        el('span', { class: 'text-sm', style: `color:${stageColor};font-weight:600` }, `${mastery.mastery_pct}%`)
      ),
      el('div', { class: 'progress-bar mb-4' }, el('div', { style: `width:${mastery.mastery_pct}%;background:${stageColor}` })),
      ...DIFFICULTY_ORDER.map((d, i) => {
        const p = mastery.passes[d] || 0;
        const req = PASSES_REQUIRED[d];
        const done = p >= req;
        const current = d === stage;
        return el('div', { style: `display:flex;justify-content:space-between;padding:6px 0;${current ? 'font-weight:600' : 'opacity:0.7'}` },
          el('span', { style: `color:${done ? 'var(--success)' : current ? stageColor : 'var(--muted)'}` }, `${d.toUpperCase()}`),
          el('span', { style: `color:${done ? 'var(--success)' : 'var(--muted)'}` }, `${p}/${req} passes ${done ? '✓' : ''}`)
        );
      }),
      el('button', { class: 'btn btn-block mt-4', onclick: () => runQuiz({ id, lesson, bank, difficulty: stage, mastery }) },
        `Mulai ${stageLabel} Quiz`)
    ));
  }
  async function runQuiz({ id, lesson, bank, difficulty, mastery }) {
    clear(container);
    const sessionQuestions = await selectQuestions(bank, id, difficulty, SESSION_SIZE);
    if (sessionQuestions.length === 0) {
      container.innerHTML = '<div class="card"><p>Tidak ada soal untuk level ini.</p></div>';
      return;
    }
    const state = { idx: 0, results: [] };
    const label = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }[difficulty];
    const color = { easy: 'var(--success)', medium: 'var(--warning)', hard: 'var(--danger)' }[difficulty];
    container.appendChild(el('div', { class: 'card' },
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm', style: `color:${color};font-weight:600` }, `Stage: ${label}`),
        el('span', { class: 'text-sm muted', id: 'progress-label' }, `1/${sessionQuestions.length}`)
      ),
      el('div', { class: 'progress-bar' }, el('div', { id: 'progress-fill', style: 'width:0%' }))
    ));
    const longText = bank.passage_text || bank.transcript_text;
    if (longText) {
      const tlabel = bank.passage_text ? 'Reading Passage' : 'Transcript';
      const body = el('div', { style: 'white-space:pre-wrap;line-height:1.75;font-size:0.92rem;margin-top:8px' }, longText);
      body.classList.add('hidden');
      const toggle = el('button', { class: 'btn btn-secondary', style: 'width:auto;padding:6px 12px;font-size:0.85rem' }, `▼ Lihat ${tlabel}`);
      toggle.addEventListener('click', () => {
        body.classList.toggle('hidden');
        toggle.textContent = body.classList.contains('hidden') ? `▼ Lihat ${tlabel}` : `▲ Sembunyikan ${tlabel}`;
      });
      const actionRow = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, toggle);
      if (bank.transcript_text) {
        const playBtn = el('button', { class: 'btn', style: 'width:auto;padding:6px 12px;font-size:0.85rem' }, '🔊 Putar Audio');
        playBtn.addEventListener('click', () => {
          playBtn.textContent = '🔊 Memutar...';
          const u = speak(bank.transcript_text, { rate: 0.88 });
          if (u) {
            u.onend = () => playBtn.textContent = '🔊 Putar Ulang';
            u.onerror = () => playBtn.textContent = '🔊 Putar Ulang';
          } else playBtn.textContent = '🔊 Putar Audio';
        });
        actionRow.appendChild(playBtn);
        const stopBtn = el('button', { class: 'btn btn-secondary', style: 'width:auto;padding:6px 12px;font-size:0.85rem' }, '⏹ Stop');
        stopBtn.addEventListener('click', () => { stopSpeak(); playBtn.textContent = '🔊 Putar Audio'; });
        actionRow.appendChild(stopBtn);
      }
      container.appendChild(el('div', { class: 'card', style: 'background:var(--bg)' },
        el('div', { class: 'flex-between', style: 'margin-bottom:8px' }, actionRow,
          el('span', { class: 'text-sm muted' }, `${longText.split(/\s+/).length} kata`)),
        body
      ));
    }
    const questionContainer = el('div', {});
    container.appendChild(questionContainer);
    renderNext();
    function renderNext() {
      clear(questionContainer);
      if (state.idx >= sessionQuestions.length) return showResults();
      const q = sessionQuestions[state.idx];
      document.getElementById('progress-label').textContent = `${state.idx + 1}/${sessionQuestions.length}`;
      document.getElementById('progress-fill').style.width = `${(state.idx / sessionQuestions.length) * 100}%`;
      const card = renderQuestion(q, async (answer) => {
        if (q.self_assess) {
          await handleSelfAssess(q, answer);
        } else {
          const correct = isCorrect(q, answer);
          state.results.push({ question: q, answer, correct });
          await saveQuestionAttempt({ lesson_id: id, question_id: q.id, answer, is_correct: correct, method: q.method || 'reading', difficulty: q.difficulty });
          showAutoPopup(q, correct);
        }
      });
      questionContainer.appendChild(card);
    }
    function showAutoPopup(q, correct) {
      const isLast = state.idx + 1 >= sessionQuestions.length;
      const correctAnswer = Array.isArray(q.correct_answer) ? q.correct_answer[0] : q.correct_answer;
      const nextBtn = el('button', { class: 'btn btn-block' }, isLast ? 'Lihat Hasil' : 'Lanjut');
      const overlay = el('div', { class: 'modal-overlay' },
        el('div', { class: 'modal-card' },
          el('div', { class: 'modal-icon' }, correct ? '✅' : '❌'),
          el('h2', { class: 'modal-title' }, correct ? 'Benar!' : 'Salah'),
          !correct ? el('p', { class: 'modal-answer' }, `Jawaban benar: ${correctAnswer}`) : null,
          el('p', { class: 'modal-explanation' }, q.explanation || ''),
          nextBtn
        )
      );
      nextBtn.addEventListener('click', () => { overlay.remove(); state.idx++; renderNext(); });
      document.body.appendChild(overlay);
    }
    async function handleSelfAssess(q, answer) {
      if (q.type === 'speaking_prompt') { return handleSpeakingPopup(q, answer); }
      const analysis = analyzeWriting(answer, {
        type: q.writing_type || (q.type === 'speaking_prompt' ? 'speech' : 'general'),
        register: q.writing_register || 'formal',
        minWords: q.min_words || 20,
        maxWords: q.max_words || 200
      });
      const feedbackList = el('div', { style: 'margin-bottom:14px' },
        ...analysis.feedback.map(f => el('div', {
          style: `padding:8px 10px;margin-bottom:6px;border-radius:6px;font-size:0.85rem;line-height:1.5;background:${
            f.level === 'good' ? 'rgba(34,197,94,0.1)' : f.level === 'warning' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)'
          };border-left:3px solid ${
            f.level === 'good' ? 'var(--success)' : f.level === 'warning' ? 'var(--warning)' : 'var(--danger)'
          }`
        },
          el('span', { style: 'margin-right:6px' }, f.level === 'good' ? '✅' : f.level === 'warning' ? '⚠️' : '❌'),
          f.msg
        ))
      );
      const isLast = state.idx + 1 >= sessionQuestions.length;
      const overlay = el('div', { class: 'modal-overlay' });
      const saveBtn = el('button', { class: 'btn btn-block mb-2' }, isLast ? 'Simpan & Lihat Hasil' : 'Simpan & Lanjut');
      const retryBtn = el('button', { class: 'btn btn-secondary btn-block' }, 'Perbaiki Dulu');
      saveBtn.addEventListener('click', async () => {
        const isGood = analysis.counts.error === 0;
        state.results.push({ question: q, answer, correct: isGood, self_assessed: true });
        await saveQuestionAttempt({
          lesson_id: id, question_id: q.id, answer,
          is_correct: isGood, method: q.method || 'writing', difficulty: q.difficulty, self_assessed: true
        });
        overlay.remove();
        state.idx++;
        renderNext();
      });
      retryBtn.addEventListener('click', () => {
        overlay.remove();
        const submitBtn = questionContainer.querySelector('button.btn');
        if (submitBtn) submitBtn.disabled = false;
        const textarea = questionContainer.querySelector('textarea');
        if (textarea) textarea.focus();
      });
      overlay.appendChild(el('div', { class: 'modal-card' },
        el('div', { class: 'modal-icon' }, '📝'),
        el('h2', { class: 'modal-title' }, 'Feedback untuk Jawaban Anda'),
        el('div', { style: 'text-align:center;margin-bottom:14px' },
          el('span', { style: `font-weight:600;color:${analysis.verdict.color}` }, analysis.verdict.label)
        ),
        feedbackList,
        saveBtn, retryBtn
      ));
      document.body.appendChild(overlay);
    }
    function handleSpeakingPopup(q, answer) {
      const overlay = el('div', { class: 'modal-overlay' });
      const save = async (isGood) => {
        state.results.push({ question: q, answer, correct: isGood, self_assessed: true });
        await saveQuestionAttempt({ lesson_id: id, question_id: q.id, answer, is_correct: isGood, method: 'speaking', difficulty: q.difficulty, self_assessed: true });
        overlay.remove(); state.idx++; renderNext();
      };
      const passBtn = el('button', { class: 'btn btn-block mb-2' }, '✓ Sesuai rubric');
      const failBtn = el('button', { class: 'btn btn-secondary btn-block' }, '✗ Perlu latihan');
      passBtn.addEventListener('click', () => save(true));
      failBtn.addEventListener('click', () => save(false));
      overlay.appendChild(el('div', { class: 'modal-card' },
        el('div', { class: 'modal-icon' }, '🎤'),
        el('h2', { class: 'modal-title' }, 'Evaluasi Diri'),
        q.model_answer ? el('div', { style: 'margin-bottom:14px' },
          el('p', { class: 'text-sm muted mb-2', style: 'font-weight:600' }, 'Contoh jawaban:'),
          el('p', { style: 'background:var(--bg);padding:10px;border-radius:8px;font-style:italic;font-size:0.88rem;line-height:1.6' }, q.model_answer)
        ) : null,
        q.rubric && q.rubric.length ? el('div', { style: 'margin-bottom:14px' },
          el('p', { class: 'text-sm muted mb-2', style: 'font-weight:600' }, 'Checklist:'),
          el('ul', { style: 'padding-left:20px;font-size:0.88rem;line-height:1.7' }, ...q.rubric.map(r => el('li', {}, r)))
        ) : null,
        passBtn, failBtn
      ));
      document.body.appendChild(overlay);
    }

    async function showResults() {
      clear(questionContainer);
      stopSpeak();
      document.getElementById('progress-fill').style.width = '100%';
      const correct = state.results.filter(r => r.correct === true).length;
      const total = state.results.length;
      const accuracy = total ? Math.round((correct / total) * 100) : 0;
      const result = await recordQuizResult(id, difficulty, accuracy / 100);
      const updatedMastery = await getLessonMastery(id);
      const passed = accuracy >= 90;
      const nextStage = updatedMastery.current_stage;
      const isMastered = updatedMastery.status === 'Mastered';
      questionContainer.appendChild(el('div', { class: 'card text-center' },
        el('div', { style: 'font-size:3rem;margin-bottom:8px' }, passed ? '🎉' : accuracy >= 70 ? '👍' : '💪'),
        el('h2', { class: 'text-xl mb-2' }, `${correct}/${total} benar`),
        el('p', { class: 'muted mb-2' }, `Akurasi: ${accuracy}%`),
        el('p', { class: 'text-sm', style: `color:${passed ? 'var(--success)' : 'var(--warning)'};font-weight:600` },
          passed ? '✓ Lolos! (≥90%)' : '✗ Belum lolos (butuh ≥90%)'),
        el('p', { class: 'text-sm muted mt-4' }, `Progress: ${updatedMastery.mastery_pct}%`)
      ));
      const buttons = el('div', { class: 'card flex-col gap-2' });
      if (isMastered) {
        buttons.appendChild(el('p', { class: 'text-center mb-2', style: 'color:var(--success);font-weight:600' }, '🎓 Lesson dikuasai!'));
        buttons.appendChild(el('a', { href: '#/path', class: 'btn btn-block' }, 'Lanjut ke Lesson Berikutnya'));
      } else if (passed && nextStage && nextStage !== difficulty) {
        buttons.appendChild(el('button', { class: 'btn btn-block', onclick: () => showStageSelector(container, { id, lesson, bank }) }, `Lanjut ke Stage ${nextStage.toUpperCase()}`));
      } else {
        buttons.appendChild(el('button', { class: 'btn btn-block', onclick: () => showStageSelector(container, { id, lesson, bank }) }, 'Ulangi Stage Ini'));
      }
      buttons.appendChild(el('a', { href: '#/path', class: 'btn btn-secondary btn-block' }, 'Kembali ke Path'));
      questionContainer.appendChild(buttons);
    }
  }
}