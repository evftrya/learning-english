import { el, clear } from '../utils/dom.js';
import { loadManifest, getLessonById } from '../adaptive-engine/curriculum.js';
import { saveQuestionAttempt } from '../storage/repository.js';
import { evaluateLessonMastery } from '../adaptive-engine/mastery.js';
import { renderQuestion, isCorrect } from '../components/QuestionRenderer.js';
export async function PracticePage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) { container.innerHTML = '<p>Lesson tidak ditemukan</p>'; return; }
  // FIX: strip leading slash agar tidak jadi protocol-relative URL (//content/...)
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = meta.path
    .replace(/^\//, '')
    .replace('lesson.json', 'questions.json');
  const res = await fetch(`${base}${cleanPath}`);
  if (!res.ok) {
    container.innerHTML = '<div class="card"><p>Soal tidak ditemukan.</p><p class="text-sm muted">' + cleanPath + '</p></div>';
    return;
  }
  const bank = await res.json();
  const state = { idx: 0, results: [] };
  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between mb-2' },
      el('a', { href: `#/lesson/${id}`, class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, 'Lesson'),
      el('span', { class: 'text-sm muted', id: 'progress-label' }, `Soal 1/${bank.questions.length}`)
    ),
    el('div', { class: 'progress-bar' }, el('div', { id: 'progress-fill', style: 'width:0%' }))
  ));
  const questionContainer = el('div', {});
  container.appendChild(questionContainer);
  renderNext();
  function renderNext() {
    clear(questionContainer);
    if (state.idx >= bank.questions.length) return showResults();
    const q = bank.questions[state.idx];
    document.getElementById('progress-label').textContent = `Soal ${state.idx + 1}/${bank.questions.length}`;
    document.getElementById('progress-fill').style.width = `${(state.idx / bank.questions.length) * 100}%`;
    const card = renderQuestion(q, async (answer) => {
      const correct = isCorrect(q, answer);
      state.results.push({ question: q, answer, correct });
      await saveQuestionAttempt({ lesson_id: id, question_id: q.id, answer, is_correct: correct, method: q.method || 'reading' });
      showFeedback(q, answer, correct);
    });
    questionContainer.appendChild(card);
  }
  function showFeedback(q, answer, correct) {
    const fb = el('div', { class: 'card', style: `border-left:3px solid ${correct ? 'var(--success)' : 'var(--danger)'}` },
      el('p', { class: 'mb-2' }, correct ? 'Benar!' : `Salah. Jawaban: ${Array.isArray(q.correct_answer) ? q.correct_answer[0] : q.correct_answer}`),
      el('p', { class: 'text-sm muted' }, 'Penjelasan: ' + (q.explanation || ''))
    );
    questionContainer.appendChild(fb);
    const next = el('button', { class: 'btn btn-block mt-4' }, state.idx + 1 < bank.questions.length ? 'Lanjut' : 'Lihat Hasil');
    next.addEventListener('click', () => { state.idx++; renderNext(); });
    questionContainer.appendChild(next);
  }
  async function showResults() {
    clear(questionContainer);
    document.getElementById('progress-fill').style.width = '100%';
    const correct = state.results.filter(r => r.correct).length;
    const total = state.results.length;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;
    const mastery = await evaluateLessonMastery(id);
    questionContainer.appendChild(el('div', { class: 'card text-center' },
      el('h2', { class: 'text-xl mb-2' }, `${correct}/${total} benar`),
      el('p', { class: 'muted' }, `Akurasi: ${accuracy}%`),
      el('p', { class: 'text-sm mt-4', style: `color:${mastery.status === 'Mastered' ? 'var(--success)' : 'var(--warning)'}` }, `Status: ${mastery.status}`)
    ));
    questionContainer.appendChild(el('div', { class: 'card' },
      el('div', { class: 'flex-col gap-2' },
        el('a', { href: '#/path', class: 'btn btn-secondary btn-block' }, 'Kembali ke Path'),
        el('a', { href: `#/practice/${id}`, class: 'btn btn-block' }, 'Ulangi Latihan')
      )
    ));
  }
}