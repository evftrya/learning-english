import { el, clear } from '../utils/dom.js';
import { loadManifest, getLessonById } from '../adaptive-engine/curriculum.js';
import { saveQuestionAttempt } from '../storage/repository.js';
import { evaluateLessonMastery } from '../adaptive-engine/mastery.js';
import { renderQuestion, isCorrect } from '../components/QuestionRenderer.js';
import { speak, stop as stopSpeak } from '../utils/tts.js';
const SESSION_SIZE = 10;
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pickQuestions(bank, lessonId) {
  const all = bank.questions || [];
  const target = Math.min(SESSION_SIZE, all.length);
  const recentKey = `practice_recent_${lessonId}`;
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem(recentKey) || '[]'); } catch {}
  let candidates = all.filter(q => !recent.includes(q.id));
  if (candidates.length < target) candidates = all;
  const picked = shuffle(candidates).slice(0, target);
  try { localStorage.setItem(recentKey, JSON.stringify(picked.map(q => q.id))); } catch {}
  return picked;
}
export async function PracticePage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) { container.innerHTML = '<p>Lesson tidak ditemukan</p>'; return; }
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = meta.path.replace(/^\//, '').replace('lesson.json', 'questions.json');
  const res = await fetch(`${base}${cleanPath}`);
  if (!res.ok) { container.innerHTML = '<div class="card"><p>Soal tidak ditemukan</p></div>'; return; }
  const bank = await res.json();
  const sessionQuestions = pickQuestions(bank, id);
  const state = { idx: 0, results: [] };
  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between mb-2' },
      el('a', { href: `#/lesson/${id}`, class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, 'Lesson'),
      el('span', { class: 'text-sm muted', id: 'progress-label' }, `Soal 1/${sessionQuestions.length}`)
    ),
    el('div', { class: 'progress-bar' }, el('div', { id: 'progress-fill', style: 'width:0%' }))
  ));
  const longText = bank.passage_text || bank.transcript_text;
  if (longText) {
    const label = bank.passage_text ? 'Reading Passage' : 'Transcript';
    const body = el('div', { style: 'white-space:pre-wrap;line-height:1.75;font-size:0.92rem;margin-top:8px' }, longText);
    body.classList.add('hidden');
    const toggle = el('button', { class: 'btn btn-secondary', style: 'width:auto;padding:6px 12px;font-size:0.85rem' }, `▼ Lihat ${label}`);
    toggle.addEventListener('click', () => {
      body.classList.toggle('hidden');
      toggle.textContent = body.classList.contains('hidden') ? `▼ Lihat ${label}` : `▲ Sembunyikan ${label}`;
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
        } else {
          playBtn.textContent = '🔊 Putar Audio';
        }
      });
      actionRow.appendChild(playBtn);
      const stopBtn = el('button', { class: 'btn btn-secondary', style: 'width:auto;padding:6px 12px;font-size:0.85rem' }, '⏹ Stop');
      stopBtn.addEventListener('click', () => {
        stopSpeak();
        playBtn.textContent = '🔊 Putar Audio';
      });
      actionRow.appendChild(stopBtn);
    }
    container.appendChild(el('div', { class: 'card', style: 'background:var(--bg)' },
      el('div', { class: 'flex-between', style: 'margin-bottom:8px' },
        actionRow,
        el('span', { class: 'text-sm muted' }, `${longText.split(/\s+/).length} kata`)
      ),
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
    document.getElementById('progress-label').textContent = `Soal ${state.idx + 1}/${sessionQuestions.length}`;
    document.getElementById('progress-fill').style.width = `${(state.idx / sessionQuestions.length) * 100}%`;
    const card = renderQuestion(q, async (answer) => {
      if (q.self_assess) {
        showSelfAssessPopup(q, answer);
      } else {
        const correct = isCorrect(q, answer);
        state.results.push({ question: q, answer, correct });
        await saveQuestionAttempt({ lesson_id: id, question_id: q.id, answer, is_correct: correct, method: q.method || 'reading' });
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
  function showSelfAssessPopup(q, answer) {
    const modelAnswer = q.model_answer || q.correct_answer || '';
    const rubricList = q.rubric || [];
    const overlay = el('div', { class: 'modal-overlay' });
    const rate = async (isGood) => {
      state.results.push({ question: q, answer, correct: isGood, self_assessed: true });
      await saveQuestionAttempt({ lesson_id: id, question_id: q.id, answer, is_correct: isGood, method: q.method || 'writing', self_assessed: true });
      overlay.remove();
      state.idx++;
      renderNext();
    };
    const passBtn = el('button', { class: 'btn btn-block mb-2' }, '✓ Sesuai kriteria');
    const failBtn = el('button', { class: 'btn btn-secondary btn-block' }, '✗ Perlu latihan lagi');
    passBtn.addEventListener('click', () => rate(true));
    failBtn.addEventListener('click', () => rate(false));
    overlay.appendChild(el('div', { class: 'modal-card' },
      el('div', { class: 'modal-icon' }, q.type === 'speaking_prompt' ? '🎤' : '📝'),
      el('h2', { class: 'modal-title' }, 'Evaluasi Diri'),
      modelAnswer ? el('div', { style: 'margin-bottom:14px' },
        el('p', { class: 'text-sm muted mb-2', style: 'font-weight:600' }, 'Contoh jawaban:'),
        el('p', { style: 'background:var(--bg);padding:10px;border-radius:8px;font-style:italic;font-size:0.88rem;line-height:1.6' }, modelAnswer)
      ) : null,
      rubricList.length ? el('div', { style: 'margin-bottom:14px' },
        el('p', { class: 'text-sm muted mb-2', style: 'font-weight:600' }, 'Checklist:'),
        el('ul', { style: 'padding-left:20px;font-size:0.88rem;line-height:1.7' },
          ...rubricList.map(r => el('li', {}, r))
        )
      ) : null,
      el('p', { class: 'text-sm muted mb-4', style: 'text-align:center' }, 'Bandingkan jawaban/rekaman Anda dengan kriteria di atas.'),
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
    const mastery = await evaluateLessonMastery(id);
    questionContainer.appendChild(el('div', { class: 'card text-center' },
      el('div', { style: 'font-size:3rem;margin-bottom:8px' }, accuracy >= 85 ? '🎉' : accuracy >= 60 ? '👍' : '💪'),
      el('h2', { class: 'text-xl mb-2' }, `${correct}/${total} benar`),
      el('p', { class: 'muted' }, `Akurasi: ${accuracy}%`),
      el('p', { class: 'text-sm mt-4', style: `color:${mastery.status === 'Mastered' ? 'var(--success)' : 'var(--warning)'}` }, `Status: ${mastery.status}`)
    ));
    questionContainer.appendChild(el('div', { class: 'card' },
      el('div', { class: 'flex-col gap-2' },
        el('a', { href: '#/path', class: 'btn btn-secondary btn-block' }, 'Kembali ke Path'),
        el('a', { href: `#/practice/${id}`, class: 'btn btn-block' }, 'Ulangi dengan Soal Berbeda')
      )
    ));
  }
}