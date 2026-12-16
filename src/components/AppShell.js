import { el, clear } from '../utils/dom.js';
export function AppShell(root) {
  clear(root);
  const header = el('header', { class: 'app-header' },
    el('div', { class: 'flex-between', style: 'gap:12px;width:100%' },
      el('div', { class: 'flex-between' },
        el('a', { href: '#/', class: 'logo' }, '🎯 Adaptive English'),
        el('span', { class: 'level-badge hidden', id: 'level-badge' }, '—')
      ),
      el('div', { class: 'header-actions' },
        el('span', { id: 'online-dot', class: 'badge-online', title: 'Online' }, '●'),
        el('a', { href: '#/admin', class: 'btn-ghost btn', style: 'width:auto;padding:6px 8px;font-size:0.85rem', title: 'Admin' }, '🔐'),
        el('a', { href: '#/backup', class: 'btn-ghost btn', style: 'width:auto;padding:6px 8px;font-size:0.85rem', title: 'Backup' }, '💾'),
        el('a', { href: '#/settings', class: 'btn-ghost btn', style: 'width:auto;padding:6px 8px;font-size:0.85rem', title: 'Settings' }, '⚙️')
      )
    )
  );
  const main = el('main', { class: 'app-main', id: 'app-main' });
  const nav = el('nav', { class: 'bottom-nav' },
    el('a', { href: '#/path', 'data-nav': '/path' }, el('span', {}, '🏠'), el('span', {}, 'Home')),
    el('a', { href: '#/path', 'data-nav': '/path' }, el('span', {}, '📚'), el('span', {}, 'Path')),
    el('a', { href: '#/progress', 'data-nav': '/progress' }, el('span', {}, '📊'), el('span', {}, 'Progress')),
    el('a', { href: '#/settings', 'data-nav': '/settings' }, el('span', {}, '👤'), el('span', {}, 'Profil'))
  );
  root.appendChild(el('div', { class: 'app-shell' }, header, main, nav));
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
  function setOnline(isOnline) {
    const dot = document.getElementById('online-dot');
    if (!dot) return;
    dot.className = isOnline ? 'badge-online' : 'badge-offline';
    dot.title = isOnline ? 'Online' : 'Offline';
    dot.textContent = '●';
  }
  return {
    updateNav(path, assessment, profile) {
      const badge = document.getElementById('level-badge');
      if (badge) {
        if (assessment?.overall_level) {
          badge.textContent = assessment.overall_level;
          badge.classList.remove('hidden');
        } else badge.classList.add('hidden');
      }
      document.querySelectorAll('[data-nav]').forEach(a => {
        a.classList.toggle('active', path.startsWith(a.dataset.nav));
      });
    }
  };
}