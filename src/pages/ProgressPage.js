import { el } from '../utils/dom.js';
import { getAllLessonProgress, getLatestAssessment } from '../storage/repository.js';
export async function ProgressPage(container) {
  const [progressList, assessment] = await Promise.all([
    getAllLessonProgress(),
    getLatestAssessment()
  ]);
  const mastered = progressList.filter(p => p.status === 'Mastered').length;
  const inProgress = progressList.filter(p => p.status === 'In Progress').length;
  container.appendChild(el('div', { class: 'card' },
    el('h1', { class: 'text-xl mb-4' }, 'Progress'),
    el('div', { class: 'domain-grid' },
      el('div', { class: 'domain-card' },
        el('div', { class: 'dom-level' }, mastered),
        el('div', { class: 'dom-name' }, 'Mastered')
      ),
      el('div', { class: 'domain-card' },
        el('div', { class: 'dom-level' }, inProgress),
        el('div', { class: 'dom-name' }, 'In Progress')
      ),
      el('div', { class: 'domain-card' },
        el('div', { class: 'dom-level' }, assessment?.overall_level || '-'),
        el('div', { class: 'dom-name' }, 'Overall')
      )
    )
  ));
  if (progressList.length) {
    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, 'Lesson Progress'),
      ...progressList.map(p => el('div', {
        class: 'flex-between',
        style: 'padding:8px 0;border-bottom:1px solid var(--surface-2)'
      },
        el('span', { class: 'text-sm' }, p.lesson_id),
        el('span', {
          class: 'status-pill status-' + p.status.toLowerCase().replace(/ /g, '-')
        }, p.status)
      ))
    ));
  } else {
    container.appendChild(el('div', { class: 'empty-state' },
      el('div', { class: 'icon' }, '📚'),
      'Belum ada progress. Mulai lesson pertama!'
    ));
  }
}