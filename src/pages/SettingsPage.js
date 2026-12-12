import { el } from '../utils/dom.js';
import { getProfile, saveProfile, getLatestAssessment } from '../storage/repository.js';

export async function SettingsPage(container) {
  const [profile, assessment] = await Promise.all([getProfile(), getLatestAssessment()]);

  container.appendChild(el('div', { class: 'card' },
    el('h1', { class: 'text-xl mb-4' }, '⚙️ Profil & Settings')
  ));

  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Nama'),
      el('input', { class: 'input', value: profile?.name || '', id: 'name-input' })
    ),
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Target harian (menit)'),
      el('select', { class: 'select', id: 'target-select' },
        ...[15, 30, 45, 60].map(m => el('option', { value: m, selected: (profile?.daily_target || 30) === m ? 'selected' : null }, `${m} menit`))
      )
    ),
    el('button', { class: 'btn btn-block', onclick: async () => {
      const name = document.getElementById('name-input').value;
      const target = parseInt(document.getElementById('target-select').value);
      await saveProfile({ ...profile, name, daily_target: target });
      alert('Tersimpan!');
    } }, 'Simpan')
  ));

  if (assessment) {
    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, 'Hasil Assessment'),
      el('p', { class: 'mb-2' }, `Overall: ${assessment.overall_level}`),
      el('div', { class: 'domain-grid' },
        ...Object.entries(assessment.domain_levels || {}).map(([d, l]) =>
          el('div', { class: 'domain-card' }, el('div', { class: 'dom-name' }, d), el('div', { class: 'dom-level' }, l))
        )
      ),
      el('button', { class: 'btn btn-secondary btn-block mt-4', onclick: async () => {
        if (!confirm('Ulangi assessment? Learning path akan digenerate ulang.')) return;
        window.location.hash = '#/assessment';
      } }, 'Ulangi Assessment')
    ));
  }

  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Data'),
    el('a', { href: '#/backup', class: 'btn btn-secondary btn-block' }, '💾 Backup & Restore')
  ));
}