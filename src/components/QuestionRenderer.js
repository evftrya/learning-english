import { el } from '../utils/dom.js';
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function renderQuestion(question, onAnswer) {
  const wrap = el('div', { class: 'card' });
  wrap.appendChild(el('div', { class: 'text-sm muted mb-2' },
    `${question.type.replace(/_/g, ' ')} - ${question.difficulty}`));
  wrap.appendChild(el('p', { class: 'text-lg mb-4' }, question.prompt));
  let getAnswer = () => null;
  if (question.type === 'multiple_choice' || question.type === 'error_correction') {
    let selected = null;
    const list = el('div', { class: 'choice-list' });
    for (const opt of shuffle(question.options || [])) {
      const btn = el('button', { class: 'choice', type: 'button' }, opt);
      btn.addEventListener('click', () => {
        selected = opt;
        list.querySelectorAll('.choice').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      list.appendChild(btn);
    }
    wrap.appendChild(list);
    getAnswer = () => selected;
  } else if (question.type === 'fill_in_blank' || question.type === 'dictation') {
    let value = '';
    const input = el('input', { class: 'input', type: 'text', placeholder: 'Ketik jawaban...' });
    input.addEventListener('input', () => value = input.value.trim());
    wrap.appendChild(input);
    getAnswer = () => value;
  } else if (question.type === 'sentence_arrangement') {
    const words = [...(question.options || (question.correct_answer || '').split(' '))];
    const shuffled = words.map((w, i) => ({ w, i })).sort(() => Math.random() - 0.5);
    const selected = [];
    const used = new Set();
    const box = el('div', { class: 'arrange-box' });
    function paintBox() {
      if (selected.length === 0) box.innerHTML = '<span class="placeholder">Klik kata di bawah untuk menyusun...</span>';
      else box.textContent = selected.map(s => s.w).join(' ');
    }
    paintBox();
    const pool = el('div', { class: 'arrange-pool' });
    shuffled.forEach((item, poolIdx) => {
      const chip = el('button', { class: 'word-chip', type: 'button' }, item.w);
      chip.addEventListener('click', () => {
        if (used.has(poolIdx)) {
          used.delete(poolIdx);
          const idx = selected.findIndex(s => s.poolIdx === poolIdx);
          if (idx >= 0) selected.splice(idx, 1);
          chip.classList.remove('used');
        } else {
          used.add(poolIdx);
          selected.push({ w: item.w, poolIdx });
          chip.classList.add('used');
        }
        paintBox();
      });
      pool.appendChild(chip);
    });
    wrap.appendChild(box);
    wrap.appendChild(pool);
    getAnswer = () => selected.length ? selected.map(s => s.w).join(' ') : null;
  } else {
    let value = '';
    const input = el('textarea', { class: 'input', rows: 4, placeholder: 'Tulis jawaban...' });
    input.addEventListener('input', () => value = input.value.trim());
    wrap.appendChild(input);
    getAnswer = () => value;
  }
  const submitBtn = el('button', { class: 'btn mt-4' }, 'Jawab');
  submitBtn.addEventListener('click', () => {
    const ans = getAnswer();
    if (ans == null || ans === '') return;
    submitBtn.disabled = true;
    onAnswer(ans);
  });
  wrap.appendChild(submitBtn);
  return wrap;
}
export function isCorrect(question, answer) {
  const correct = question.correct_answer;
  if (Array.isArray(correct)) {
    return correct.some(c => String(c).toLowerCase().trim() === String(answer).toLowerCase().trim());
  }
  return String(correct).toLowerCase().trim() === String(answer).toLowerCase().trim();
}