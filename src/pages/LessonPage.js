import { el } from '../utils/dom.js';
import { loadManifest, getLessonById, fetchLesson } from '../adaptive-engine/curriculum.js';
import { updateLessonProgress, getLessonProgress } from '../storage/repository.js';

export async function LessonPage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) {
    container.innerHTML = '<div class="card"><p>Lesson tidak ditemukan.</p></div>';
    return;
  }

  const lesson = await fetchLesson(meta.path);
  const progress = await getLessonProgress(id);
  if (!progress || progress.status === 'Not Started') {
    await updateLessonProgress(id, { status: 'In Progress', domain: lesson.domain, level: lesson.level });
  }

  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between mb-2' },
      el('a', { href: '#/path', class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, '← Kembali'),
      el('span', { class: 'status-pill status-in-progress' }, lesson.level)
    ),
    el('h1', { class: 'text-xl mb-2' }, lesson.title),
    el('p', { class: 'muted text-sm' }, `${lesson.domain} · ${lesson.estimated_minutes || 15} menit`)
  ));

  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, '🎯 Learning Objectives'),
    el('ul', { style: 'padding-left:20px' },
      ...(lesson.learning_objectives || []).map(o => el('li', {}, o))
    )
  ));

  // Render content blocks
  for (const block of lesson.content_blocks || []) {
    container.appendChild(renderBlock(block));
  }

  container.appendChild(el('div', { class: 'card text-center' },
    el('p', { class: 'muted mb-4' }, 'Siap latihan?'),
    el('a', { href: `#/practice/${id}`, class: 'btn btn-block' }, 'Mulai Latihan →')
  ));
}

function renderBlock(block) {
  switch (block.type) {
    case 'explanation':
      return el('div', { class: 'card' },
        block.title ? el('h3', { class: 'card-title' }, block.title) : null,
        el('p', {}, block.text || block.content || '')
      );
    case 'example':
      return el('div', { class: 'card' },
        el('h3', { class: 'card-title' }, block.title || 'Contoh'),
        el('ul', { style: 'padding-left:20px' },
          ...(block.items || [block.text || block.content || '']).map(i => el('li', {}, i))
        )
      );
    case 'common_mistake':
      return el('div', { class: 'card', style: 'border-left:3px solid var(--warning)' },
        el('h3', { class: 'card-title' }, '⚠️ ' + (block.title || 'Common Mistake')),
        el('p', {}, block.text || block.content || '')
      );
    case 'note':
      return el('div', { class: 'card', style: 'border-left:3px solid var(--primary)' },
        el('p', { class: 'text-sm' }, '💡 ' + (block.text || block.content || ''))
      );
    case 'table':
      return el('div', { class: 'card' },
        el('table', { style: 'width:100%;border-collapse:collapse;font-size:0.9rem' },
          el('thead', {}, el('tr', {},
            ...(block.headers || []).map(h => el('th', { style: 'text-align:left;padding:8px;border-bottom:1px solid var(--surface-2)' }, h))
          )),
          el('tbody', {},
            ...(block.rows || []).map(row => el('tr', {},
              ...row.map(cell => el('td', { style: 'padding:8px;border-bottom:1px solid var(--surface-2)' }, cell))
            ))
          )
        )
      );
    default:
      return el('div', {});
  }
}