import { el } from '../utils/dom.js';
import { saveProfile } from '../storage/repository.js';

export async function OnboardingPage(container) {
  let name = '';
  let target = 30;

  container.appendChild(el('div', { class: 'card text-center' },
    el('div', { style: 'font-size:3rem;margin-bottom:12px' }, '🎯'),
    el('h1', { class: 'text-xl mb-2' }, 'Selamat datang!'),
    el('p', { class: 'muted mb-4' }, 'Kami akan mengukur level Anda terlebih dahulu melalui diagnostic assessment singkat. Tidak ada pilihan level manual — semua otomatis.')
  ));

  const form = el('div', { class: 'card' },
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Nama (opsional)'),
      el('input', { class: 'input', type: 'text', placeholder: 'Mis. Andi', oninput: e => name = e.target.value })
    ),
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Target harian'),
      el('div', { class: 'choice-list', id: 'target-list' },
        ...[15, 30, 45, 60].map(min => {
          const btn = el('button', {
            class: 'choice' + (min === 30 ? ' selected' : ''), type: 'button', dataset: { minutes: min }
          }, `${min} menit / hari`);
          btn.addEventListener('click', () => {
            document.querySelectorAll('#target-list .choice').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            target = min;
          });
          return btn;
        })
      )
    ),
    el('p', { class: 'muted text-sm mb-4' }, 'Selanjutnya: diagnostic assessment (±10–15 menit) yang mengukur Grammar, Vocabulary, Reading, Listening.'),
    el('button', { class: 'btn', onclick: async () => {
      await saveProfile({ name, daily_target: target });
      window.location.hash = '#/assessment';
    } }, 'Mulai Diagnostic Assessment →')
  );

  container.appendChild(form);
}