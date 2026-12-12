import { el } from '../utils/dom.js';

export function renderQuestion(question, onAnswer) {
  const wrap = el('div', { class: 'card' });
  wrap.appendChild(el('div', { class: 'text-sm muted mb-2' },
    `${question.type.replace(/_/g, ' ')} · ${question.difficulty}`));
  wrap.appendChild(el('p', { class: 'text-lg mb-4' }, question.prompt));

  let selected = null;

  if (question.type === 'multiple_choice' || question.type === 'error_correction') {
    const list = el('div', { class: 'choice-list' });
    for (const opt of question.options || []) {
      const btn = el('button', { class: 'choice', type: 'button' }, opt);
      btn.addEventListener('click', () => {
        selected = opt;
        list.querySelectorAll('.choice').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      list.appendChild(btn);
    }
    wrap.appendChild(list);
  } else if (question.type === 'fill_in_blank' || question.type === 'dictation') {
    const input = el('input', { class: 'input', type: 'text', placeholder: 'Ketik jawaban…' });
    input.addEventListener('input', () => selected = input.value.trim());
    wrap.appendChild(input);
  } else if (question.type === 'sentence_arrangement') {
    const words = question.options || (question.correct_answer || '').split(' ');
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    const answerBox = el('div', { class: 'input', style: 'min-height:50px;margin-bottom:8px;color:var(--muted)' }, 'Klik kata di bawah…');
    const pool = el('div', { class: 'flex-col gap-2', style: 'flex-direction:row;flex-wrap:wrap' });
    let current = [];
    for (const w of shuffled) {
      const chip = el('button', { class: 'choice', style: 'padding:8px 12px;width:auto', type: 'button' }, w);
      chip.addEventListener('click', () => {
        current.push(w);
        answerBox.textContent = current.join(' ');
        chip.disabled = true;
        chip.style.opacity = 0.3;
        selected = current.join(' ');
      });
      pool.appendChild(chip);
    }
    wrap.appendChild(answerBox);
    wrap.appendChild(pool);
  } else {
    const input = el('textarea', { class: 'input', rows: 4, placeholder: 'Tulis jawaban…' });
    input.addEventListener('input', () => selected = input.value.trim());
    wrap.appendChild(input);
  }

  const submitBtn = el('button', { class: 'btn mt-4' }, 'Jawab');
  submitBtn.addEventListener('click', () => {
    if (selected == null || selected === '') return;
    submitBtn.disabled = true;
    onAnswer(selected);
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