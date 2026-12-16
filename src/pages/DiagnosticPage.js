import { el, clear } from '../utils/dom.js';
import { loadManifest, getLessonById } from '../adaptive-engine/curriculum.js';
import { saveQuestionAttempt, getMasteryScore, updateMasteryScore } from '../storage/repository.js';
import { getLessonMastery } from '../adaptive-engine/mastery.js';
import { renderQuestion, isCorrect } from '../components/QuestionRenderer.js';
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export async function DiagnosticPage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) { container.innerHTML = '<div class="card"><p>Lesson tidak ditemukan.</p></div>'; return; }
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = meta.path.replace(/^\//, '').replace('lesson.json', 'questions.json');
  const res = await fetch(`${base}${cleanPath}`);
  if (!res.ok) { container.innerHTML = '<div class="card"><p>Soal tidak ditemukan.</p></div>'; return; }
  const bank = await res.json();
  const mastery = await getLessonMastery(id);
  if (mastery.diagnostic?.done) { showAlreadyDone(container, id, mastery); return; }
  showIntro();
  function showIntro() {
    clear(container);
    container.appendChild(el('div', { class: 'card' },
      el('a', { href: `#/lesson/${id}`, class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, '← Lesson'),
      el('h2', { class: 'card-title' }, '🔍 Diagnostic Assessment'),
      el('p', { class: 'muted mb-4' }, 'Anda akan mengerjakan 30 soal campuran (Easy + Medium + Hard) untuk mengukur kekuatan dan kelemahan Anda pada lesson ini.'),
      el('p', { class: 'text-sm muted mb-4' }, 'Hasilnya menentukan materi mana yang difokuskan dan soal mana yang sering muncul di Practice.'),
      el('button', { class: 'btn btn-block', onclick: () => runDiagnostic() }, 'Mulai Diagnostic (30 soal)')
    ));
  }
  async function runDiagnostic() {
    const byDiff = { easy: [], medium: [], hard: [] };
    (bank.questions || []).forEach(q => { if (byDiff[q.difficulty]) byDiff[q.difficulty].push(q); });
    const selected = [
      ...shuffle(byDiff.easy).slice(0, 10),
      ...shuffle(byDiff.medium).slice(0, 10),
      ...shuffle(byDiff.hard).slice(0, 10)
    ];
    selected.sort(() => Math.random() - 0.5);
    if (!selected.length) { container.innerHTML = '<div class="card"><p>Tidak ada soal.</p></div>'; return; }
    const state = { idx: 0, results: [] };
    clear(container);
    container.appendChild(el('div', { class: 'card' },
      el('div', { class: 'flex-between mb-2' },
        el('span', { class: 'text-sm', style: 'color:var(--primary);font-weight:600' }, '🔍 Diagnostic Mode'),
        el('span', { class: 'text-sm muted', id: 'progress-label' }, `1/${selected.length}`)
      ),
      el('div', { class: 'progress-bar mb-2' }, el('div', { id: 'progress-fill', style: 'width:0%' })),
      el('p', { class: 'text-sm muted' }, 'Tidak ada feedback per soal — untuk hasil akurat.')
    ));
    const questionContainer = el('div', {});
    container.appendChild(questionContainer);
    renderNext();
    function renderNext() {
      clear(questionContainer);
      if (state.idx >= selected.length) return finishDiagnostic();
      const q = selected[state.idx];
      document.getElementById('progress-label').textContent = `${state.idx + 1}/${selected.length}`;
      document.getElementById('progress-fill').style.width = `${(state.idx / selected.length) * 100}%`;
      const card = renderQuestion(q, async (answer) => {
        const correct = isCorrect(q, answer);
        state.results.push({ question: q, answer, correct });
        await saveQuestionAttempt({
          lesson_id: id, question_id: q.id, answer,
          is_correct: correct, method: q.method || 'reading',
          difficulty: q.difficulty, is_diagnostic: true
        });
        state.idx++;
        renderNext();
      });
      questionContainer.appendChild(card);
    }
    async function finishDiagnostic() {
      const byDiff = { easy: { correct: 0, total: 0 }, medium: { correct: 0, total: 0 }, hard: { correct: 0, total: 0 } };
      const wrongQuestions = [];
      state.results.forEach(r => {
        const d = r.question.difficulty;
        if (byDiff[d]) { byDiff[d].total++; if (r.correct) byDiff[d].correct++; }
        if (!r.correct) wrongQuestions.push(r.question.id);
      });
      const total = state.results.length;
      const correct = state.results.filter(r => r.correct).length;
      const accuracy = total ? correct / total : 0;
      const diagnostic = { done: true, date: Date.now(), correct, total, accuracy, by_difficulty: byDiff, wrong_questions: wrongQuestions };
      const current = (await getMasteryScore(id)) || { lesson_id: id };
      await updateMasteryScore(id, { ...current, diagnostic, passes: current.passes || { easy: 0, medium: 0, hard: 0 } });
      showResult(diagnostic);
    }
    function showResult(diag) {
      clear(container);
      const accPct = Math.round(diag.accuracy * 100);
      container.appendChild(el('div', { class: 'card text-center' },
        el('div', { style: 'font-size:3rem;margin-bottom:8px' }, accPct >= 85 ? '🎉' : accPct >= 60 ? '👍' : '💪'),
        el('h2', { class: 'text-xl mb-2' }, `${diag.correct}/${diag.total} benar`),
        el('p', { class: 'muted' }, `Akurasi: ${accPct}%`)
      ));
      const breakdown = el('div', { class: 'card' },
        el('h3', { class: 'card-title' }, '📊 Analisis per Difficulty')
      );
      ['easy', 'medium', 'hard'].forEach(d => {
        const b = diag.by_difficulty[d] || { correct: 0, total: 0 };
        const pct = b.total ? Math.round((b.correct / b.total) * 100) : 0;
        const weak = b.total > 0 && pct < 70;
        breakdown.appendChild(el('div', { style: 'padding:8px 0' },
          el('div', { class: 'flex-between mb-1' },
            el('span', { style: `text-transform:capitalize;font-weight:600;${weak ? 'color:var(--danger)' : ''}` }, d),
            el('span', { class: 'text-sm', style: `color:${weak ? 'var(--danger)' : 'var(--success)'}` }, `${b.correct}/${b.total} (${pct}%)`)
          ),
          el('div', { class: 'progress-bar' },
            el('div', { style: `width:${pct}%;background:${weak ? 'var(--danger)' : 'var(--success)'}` })
          )
        ));
      });
      container.appendChild(breakdown);
      const weakDiffs = Object.entries(diag.by_difficulty)
        .filter(([d, b]) => b.total > 0 && (b.correct / b.total) < 0.7)
        .map(([d]) => d);
      if (weakDiffs.length > 0) {
        container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--danger);background:rgba(239,68,68,0.06)' },
          el('h3', { class: 'card-title', style: 'color:var(--danger)' }, '🎯 Fokus Belajar Anda'),
          el('p', { class: 'text-sm mb-2' }, `Anda lemah di: ${weakDiffs.join(', ')}`),
          el('p', { class: 'text-sm muted' }, 'Materi akan difokuskan ke area ini. Practice akan sering menampilkan soal dari level tersebut sampai Anda kuat.')
        ));
      } else {
        container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--success)' },
          el('p', {}, '✅ Anda kuat di semua level! Materi lengkap akan ditampilkan.')
        ));
      }
      container.appendChild(el('a', { href: `#/lesson/${id}`, class: 'btn btn-block' }, '📖 Baca Materi Sekarang'));
      container.appendChild(el('a', { href: '#/path', class: 'btn btn-secondary btn-block' }, 'Kembali ke Path'));
    }
  }
  function showAlreadyDone(container, id, mastery) {
    clear(container);
    const diag = mastery.diagnostic;
    container.appendChild(el('div', { class: 'card text-center' },
      el('div', { style: 'font-size:3rem;margin-bottom:8px' }, '✅'),
      el('h2', { class: 'card-title' }, 'Diagnostic sudah selesai'),
      el('p', { class: 'muted' }, `Skor: ${diag.correct}/${diag.total} (${Math.round(diag.accuracy * 100)}%)`),
      el('p', { class: 'text-sm muted', style: 'margin-top:8px' }, `Tanggal: ${new Date(diag.date).toLocaleDateString('id-ID')}`)
    ));
    container.appendChild(el('a', { href: `#/lesson/${id}`, class: 'btn btn-block' }, 'Lanjut ke Materi'));
    container.appendChild(el('button', { class: 'btn btn-secondary btn-block', onclick: async () => {
      if (!confirm('Ulangi diagnostic? Hasil sebelumnya akan ditimpa.')) return;
      const current = (await getMasteryScore(id)) || { lesson_id: id };
      await updateMasteryScore(id, { ...current, diagnostic: null });
      clear(container);
      showIntro();
    } }, 'Ulangi Diagnostic'));
  }
}