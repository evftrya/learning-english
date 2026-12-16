import { el } from '../utils/dom.js';
import { getAllLessonProgress, getLatestAssessment, getAllMasteryScores } from '../storage/repository.js';
import { loadManifest } from '../adaptive-engine/curriculum.js';
const ALL_DOMAINS = ['grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking'];
export async function ProgressPage(container) {
  const [progressList, assessment, masteryList, manifest] = await Promise.all([
    getAllLessonProgress(),
    getLatestAssessment(),
    getAllMasteryScores(),
    loadManifest()
  ]);
  const masteryMap = Object.fromEntries((masteryList || []).map(m => [m.lesson_id, m]));
  const mastered = progressList.filter(p => p.status === 'Mastered').length;
  const inProgress = progressList.filter(p => p.status === 'In Progress').length;
  container.appendChild(el('div', { class: 'card' },
    el('h1', { class: 'text-xl mb-4' }, '📊 Progress'),
    el('div', { class: 'domain-grid' },
      el('div', { class: 'domain-card' }, el('div', { class: 'dom-level' }, mastered), el('div', { class: 'dom-name' }, 'Mastered')),
      el('div', { class: 'domain-card' }, el('div', { class: 'dom-level' }, inProgress), el('div', { class: 'dom-name' }, 'In Progress')),
      el('div', { class: 'domain-card' }, el('div', { class: 'dom-level' }, assessment?.overall_level || '—'), el('div', { class: 'dom-name' }, 'Overall'))
    )
  ));
  // Domain progress: per domain, average mastery_pct across all lessons in domain
  const domainProgress = {};
  for (const domain of ALL_DOMAINS) {
    const lessonsInDomain = manifest.lessons.filter(l => l.domain === domain);
    if (lessonsInDomain.length === 0) {
      domainProgress[domain] = { avg: 0, mastered: 0, total: 0 };
      continue;
    }
    let sum = 0;
    let masteredCount = 0;
    for (const l of lessonsInDomain) {
      const m = masteryMap[l.id];
      sum += m?.mastery_pct || 0;
      if (m?.status === 'Mastered') masteredCount++;
    }
    domainProgress[domain] = {
      avg: Math.round(sum / lessonsInDomain.length),
      mastered: masteredCount,
      total: lessonsInDomain.length
    };
  }
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Progress per Domain'),
    ...ALL_DOMAINS.map(d => {
      const p = domainProgress[d];
      return el('div', { style: 'margin-bottom:16px' },
        el('div', { class: 'flex-between mb-2' },
          el('span', { style: 'font-weight:600;text-transform:capitalize' }, d),
          el('span', { class: 'text-sm muted' }, `${p.avg}% · ${p.mastered}/${p.total} mastered`)
        ),
        el('div', { class: 'progress-bar' },
          el('div', { style: `width:${p.avg}%;background:${p.avg >= 80 ? 'var(--success)' : p.avg >= 40 ? 'var(--warning)' : 'var(--primary)'}` })
        )
      );
    })
  ));
  if (progressList.length) {
    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, 'Lesson Detail'),
      ...progressList.map(p => {
        const m = masteryMap[p.lesson_id];
        const pct = m?.mastery_pct || 0;
        const statusClass = 'status-' + (p.status || 'Not Started').toLowerCase().replace(/ /g, '-');
        return el('div', { style: 'padding:8px 0;border-bottom:1px solid var(--surface-2)' },
          el('div', { class: 'flex-between mb-1' },
            el('span', { class: 'text-sm' }, p.lesson_id),
            el('span', { class: `status-pill ${statusClass}` }, p.status || 'Not Started')
          ),
          el('div', { class: 'progress-bar' }, el('div', { style: `width:${pct}%` })),
          el('div', { class: 'text-sm muted', style: 'margin-top:4px' }, `${pct}% mastery`)
        );
      })
    ));
  } else {
    container.appendChild(el('div', { class: 'empty-state' },
      el('div', { class: 'icon' }, '📚'), 'Belum ada progress. Mulai lesson pertama!'));
  }
}