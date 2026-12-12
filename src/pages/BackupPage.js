import { el } from '../utils/dom.js';
import { exportAllData, importAllData } from '../storage/export-import.js';

export async function BackupPage(container) {
  container.appendChild(el('div', { class: 'card' },
    el('h1', { class: 'text-xl mb-2' }, '💾 Backup & Restore'),
    el('p', { class: 'muted text-sm mb-4' }, 'Tanpa login, data hanya tersimpan di browser ini. Backup rutin agar tidak hilang.')
  ));

  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Export'),
    el('p', { class: 'muted text-sm mb-4' }, 'Unduh semua data (profil, progress, assessment) sebagai JSON.'),
    el('button', { class: 'btn btn-block', onclick: async () => {
      const data = await exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `adaptive-english-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } }, '⬇️ Download Backup')
  ));

  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Restore'),
    el('p', { class: 'muted text-sm mb-4' }, '⚠️ Restore akan menimpa semua data saat ini.'),
    el('input', { class: 'input mb-2', type: 'file', accept: 'application/json', id: 'restore-file' }),
    el('button', { class: 'btn btn-block', onclick: async () => {
      const file = document.getElementById('restore-file').files[0];
      if (!file) return alert('Pilih file dulu');
      if (!confirm('Yakin restore? Data saat ini akan tertimpa.')) return;
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        await importAllData(payload);
        alert('✅ Restore berhasil');
        location.reload();
      } catch (e) { alert('❌ Restore gagal: ' + e.message); }
    } }, '⬆️ Restore dari File')
  ));
}