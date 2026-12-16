import { el } from '../utils/dom.js';
import { getProfile, saveProfile, getLatestAssessment } from '../storage/repository.js';
import { resetProgress, resetAssessment, factoryReset, getDataStats } from '../utils/reset.js';
export async function SettingsPage(container) {
  const [profile, assessment, stats] = await Promise.all([
    getProfile(), getLatestAssessment(), getDataStats()
  ]);
  container.appendChild(el('div', { class: 'card' },
    el('h1', { class: 'text-xl mb-4' }, '⚙️ Profil & Settings')
  ));
  // === Profile section ===
  const nameInput = el('input', { class: 'input', value: profile?.name || '' });
  const targetSelect = el('select', { class: 'select' },
    ...[15, 30, 45, 60].map(m => el('option', { value: m }, `${m} menit`))
  );
  targetSelect.value = String(profile?.daily_target || 30);
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, '👤 Profil'),
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Nama'),
      nameInput
    ),
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label' }, 'Target harian (menit)'),
      targetSelect
    ),
    el('button', { class: 'btn btn-block', onclick: async () => {
      const target = parseInt(targetSelect.value);
      await saveProfile({ ...profile, name: nameInput.value, daily_target: target });
      alert('Tersimpan!');
    } }, 'Simpan')
  ));
  // === Assessment result ===
  if (assessment) {
    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, '📊 Hasil Assessment'),
      el('p', { class: 'mb-2' }, `Overall: ${assessment.overall_level}`),
      el('div', { class: 'domain-grid' },
        ...Object.entries(assessment.domain_levels || {}).map(([d, l]) =>
          el('div', { class: 'domain-card' },
            el('div', { class: 'dom-name' }, d),
            el('div', { class: 'dom-level' }, l)
          )
        )
      ),
      el('button', { class: 'btn btn-secondary btn-block mt-4', onclick: async () => {
        if (!confirm('Ulangi assessment? Learning path akan digenerate ulang.')) return;
        window.location.hash = '#/assessment';
      } }, 'Ulangi Assessment')
    ));
  }
  // === Data section ===
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, '💾 Data'),
    el('a', { href: '#/backup', class: 'btn btn-secondary btn-block' }, 'Backup & Restore'),
    el('p', { class: 'text-sm muted mt-4 mb-2' }, 'Statistik saat ini:'),
    el('div', { class: 'domain-grid' },
      statCard('Assessments', stats.assessments),
      statCard('Progress', stats.progress),
      statCard('Attempts', stats.attempts),
      statCard('Mastery', stats.mastery)
    )
  ));
  // === Reset section ===
  const resetCard = el('div', { class: 'card', style: 'border-left:3px solid var(--danger)' });
  resetCard.appendChild(el('h3', { class: 'card-title', style: 'color:var(--danger)' }, '⚠️ Reset & Hapus Data'));
  resetCard.appendChild(el('p', { class: 'text-sm muted mb-4' }, 'Hati-hati! Aksi ini tidak bisa di-undo. Backup dulu sebelum reset.'));
  // Reset progress
  resetCard.appendChild(el('div', { style: 'margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid var(--surface-2)' },
    el('div', { style: 'font-weight:600;margin-bottom:4px' }, '🔄 Reset Progress Belajar'),
    el('p', { class: 'text-sm muted mb-2' }, 'Hapus semua progress lesson, mastery, dan attempts. Profil + hasil assessment TETAP.'),
    el('button', { class: 'btn btn-secondary btn-block', onclick: async () => {
      if (!confirm('Yakin reset progress? Semua lesson progress, mastery, dan attempts akan dihapus.')) return;
      if (!confirm('Konfirmasi terakhir: reset progress?')) return;
      await resetProgress();
      alert('✅ Progress direset. Reload halaman...');
      window.location.reload();
    } }, 'Reset Progress')
  ));
  // Reset assessment
  resetCard.appendChild(el('div', { style: 'margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid var(--surface-2)' },
    el('div', { style: 'font-weight:600;margin-bottom:4px' }, '📊 Reset Assessment + Progress'),
    el('p', { class: 'text-sm muted mb-2' }, 'Hapus hasil assessment DAN semua progress. Anda harus ikut assessment lagi dari awal. Profil TETAP.'),
    el('button', { class: 'btn btn-secondary btn-block', onclick: async () => {
      if (!confirm('Yakin reset assessment + progress? Anda akan diminta ulangi diagnostic assessment.')) return;
      if (!confirm('Konfirmasi terakhir: semua hasil assessment & progress akan dihapus.')) return;
      await resetAssessment();
      alert('✅ Assessment + progress direset. Mengarahkan ke assessment...');
      window.location.hash = '#/assessment';
      window.location.reload();
    } }, 'Reset Assessment')
  ));
  // Factory reset
  resetCard.appendChild(el('div', {},
    el('div', { style: 'font-weight:600;color:var(--danger);margin-bottom:4px' }, '💣 Factory Reset (SEMUA DATA)'),
    el('p', { class: 'text-sm muted mb-2' }, 'Hapus SEGALANYA: profile, assessment, progress, settings, cache, service worker. Aplikasi akan reload dan mulai dari nol seperti instalasi baru.'),
    el('button', { class: 'btn btn-block', style: 'background:var(--danger)', onclick: async () => {
      if (!confirm('⚠️ FACTORY RESET ⚠️\n\nSemua data akan hilang PERMANEN:\n• Profil\n• Hasil assessment\n• Semua progress & mastery\n• Settings\n• Cache browser\n\nLanjutkan?')) return;
      const confirmText = prompt('Ketik "RESET" untuk konfirmasi:');
      if (confirmText !== 'RESET') {
        alert('Dibatalkan. Tidak ada yang dihapus.');
        return;
      }
      await factoryReset();
    } }, '💣 Factory Reset')
  ));
  container.appendChild(resetCard);
  // === App info ===
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'ℹ️ Tentang Aplikasi'),
    el('p', { class: 'text-sm muted' }, 'Adaptive English Learning Platform v0.2.0'),
    el('p', { class: 'text-sm muted' }, 'Static PWA. Data hanya di browser ini (tidak ada server).'),
    el('p', { class: 'text-sm muted' }, 'Backup rutin agar data tidak hilang!'),
    el('a', { href: '#/backup', class: 'btn btn-secondary btn-block mt-4' }, '💾 Backup Sekarang')
  ));
}
function statCard(label, value) {
  return el('div', { class: 'domain-card' },
    el('div', { class: 'dom-level' }, String(value ?? 0)),
    el('div', { class: 'dom-name' }, label)
  );
}