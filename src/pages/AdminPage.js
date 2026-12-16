import { el, clear } from '../utils/dom.js';
import { getLatestAssessment, saveAssessmentResult } from '../storage/repository.js';
import { verifyPassword, isAdmin, setAdmin, isUnlockAll, setUnlockAll } from '../utils/admin.js';
const LEVELS = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const DOMAINS = ['grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking'];
export async function AdminPage(container) {
  const admin = await isAdmin();
  if (!admin) return renderLogin(container);
  return renderPanel(container);
}
function renderLogin(container) {
  clear(container);
  const input = el('input', { class: 'input', type: 'password', placeholder: 'Password admin...', autocomplete: 'off' });
  const errBox = el('p', { class: 'text-sm', style: 'color:var(--danger);margin-top:8px;min-height:20px' });
  const submit = el('button', { class: 'btn btn-block mt-4' }, '🔓 Unlock Admin');
  submit.addEventListener('click', async () => {
    const ok = await verifyPassword(input.value);
    if (ok) {
      await setAdmin(true);
      renderPanel(container);
    } else {
      errBox.textContent = '❌ Password salah';
      input.value = '';
      input.focus();
    }
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') submit.click(); });
  container.appendChild(el('div', { class: 'card' },
    el('h2', { class: 'card-title' }, '🔐 Admin Login'),
    el('p', { class: 'muted text-sm mb-4' }, 'Masukkan password untuk mengakses panel kontrol admin.'),
    input, errBox, submit,
    el('a', { href: '#/path', class: 'btn btn-secondary btn-block mt-4' }, '← Kembali')
  ));
  setTimeout(() => input.focus(), 100);
}
async function renderPanel(container) {
  clear(container);
  const assessment = await getLatestAssessment();
  const unlockAllCurrent = await isUnlockAll();
  const state = {
    overall: assessment?.overall_level || 'B1',
    domains: {
      grammar: assessment?.domain_levels?.grammar || 'B1',
      vocabulary: assessment?.domain_levels?.vocabulary || 'B1',
      reading: assessment?.domain_levels?.reading || 'B1',
      listening: assessment?.domain_levels?.listening || 'B1',
      writing: assessment?.domain_levels?.writing || 'B1',
      speaking: assessment?.domain_levels?.speaking || 'B1'
    },
    unlockAll: unlockAllCurrent
  };
  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between mb-2' },
      el('h2', { class: 'card-title', style: 'margin:0' }, '🔐 Admin Panel'),
      el('span', { class: 'status-pill status-mastered' }, 'ACTIVE')
    ),
    el('p', { class: 'muted text-sm' }, 'Ubah level & buka semua lesson sesuai keinginan.')
  ));
  // Overall level
  const overallSelect = el('select', { class: 'select' },
    ...LEVELS.map(l => el('option', { value: l }, l))
  );
  overallSelect.value = state.overall;
  overallSelect.addEventListener('change', () => { state.overall = overallSelect.value; });
  // Domain levels
  const domainSelects = {};
  const domainBlocks = DOMAINS.map(d => {
    const sel = el('select', { class: 'select' },
      ...LEVELS.map(l => el('option', { value: l }, l))
    );
    sel.value = state.domains[d];
    sel.addEventListener('change', () => { state.domains[d] = sel.value; });
    domainSelects[d] = sel;
    return el('div', { class: 'form-group' },
      el('label', { class: 'form-label', style: 'text-transform:capitalize' }, d),
      sel
    );
  });
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, '🎚️ Override Level'),
    el('div', { class: 'form-group' },
      el('label', { class: 'form-label', style: 'font-weight:600;color:var(--primary)' }, 'OVERALL LEVEL'),
      overallSelect
    ),
    el('div', { style: 'height:1px;background:var(--surface-2);margin:16px 0' }),
    el('p', { class: 'text-sm muted mb-2' }, 'Level per domain:'),
    ...domainBlocks
  ));
  // Unlock all toggle
  const unlockCheck = el('input', { type: 'checkbox', style: 'width:22px;height:22px;cursor:pointer;flex-shrink:0' });
  unlockCheck.checked = state.unlockAll;
  unlockCheck.addEventListener('change', () => { state.unlockAll = unlockCheck.checked; });
  container.appendChild(el('div', { class: 'card' },
    el('label', { style: 'display:flex;align-items:center;gap:12px;cursor:pointer' },
      unlockCheck,
      el('div', { style: 'min-width:0' },
        el('div', { style: 'font-weight:600' }, '🔓 Unlock All Lessons'),
        el('div', { class: 'text-sm muted' }, 'Tampilkan SEMUA lesson tanpa filter level di semua track. Kalau dimatikan, filter level tetap berlaku sesuai level di atas.')
      )
    )
  ));
  // Save button
  const saveBtn = el('button', { class: 'btn btn-block' }, '💾 Simpan & Terapkan');
  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = '⏳ Menyimpan...';
    await saveAssessmentResult({
      session_id: 'admin-override-' + Date.now(),
      domain_scores: {},
      overall_level: state.overall,
      domain_levels: { ...state.domains },
      priority_domains: [],
      confidence_score: 1,
      is_admin_override: true
    });
    await setUnlockAll(state.unlockAll);
    saveBtn.textContent = '✅ Tersimpan — redirect ke Path...';
    setTimeout(() => { window.location.hash = '#/path'; }, 700);
  });
  // Logout button
  const logoutBtn = el('button', { class: 'btn btn-secondary btn-block mt-4' }, '🚪 Logout Admin');
  logoutBtn.addEventListener('click', async () => {
    if (!confirm('Logout admin? Perubahan level tetap tersimpan, tapi panel admin tidak bisa diakses tanpa password lagi.')) return;
    await setAdmin(false);
    await setUnlockAll(false);
    window.location.hash = '#/path';
  });
  container.appendChild(el('div', { class: 'card' }, saveBtn, logoutBtn));
  container.appendChild(el('a', { href: '#/path', class: 'btn btn-secondary btn-block' }, '← Kembali ke Path'));
}