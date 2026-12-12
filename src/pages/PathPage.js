import { el } from '../utils/dom.js';
import { getLatestAssessment, getAllLessonProgress, getProfile } from '../storage/repository.js';
import { loadManifest } from '../adaptive-engine/curriculum.js';
import { generateLearningPath } from '../adaptive-engine/learning-path.js';

export async function PathPage(container) {
  const [assessment, progressList, profile, manifest] = await Promise.all([
    getLatestAssessment(), getAllLessonProgress(), getProfile(), loadManifest()
  ]);

  if (!assessment) {
    window.location.hash = '#/assessment';
    return;
  }

  const progressMap = Object.fromEntries(progressList.map(p => [p.lesson_id, p]));
  const path = generateLearningPath(assessment, manifest);

  // Header
  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between' },
      el('div', {},
        el('p', { class: 'muted text-sm' }, `Halo, ${profile?.name || 'Learner'}`),
        el('h1', { class: 'text-xl' }, `Level ${assessment.overall_level}`)
      ),
      el('div', { style: 'text-align:right' },
        el('p', { class: 'text-sm muted' }, `Target ${profile?.daily_target || 30} mnt/hari`)
      )
    )
  ));

  // Domain summary
  const focusSet = new Set(assessment.priority_domains || []);
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, 'Level per Domain'),
    el('div', { class: 'domain-grid' },
      ...Object.entries(assessment.domain_levels).map(([d, lvl]) =>
        el('div', { class: 'domain-card' + (focusSet.has(d) ? ' focus' : '') },
          el('div', { class: 'dom-name' }, d),
          el('div', { class: 'dom-level' }, lvl),
          focusSet.has(d) ? el('div', { class: 'text-sm', style: 'color:var(--warning)' }, 'Fokus') : null
        )
      )
    )
  ));

  // Daily plan
  if (path.daily_plan.length) {
    container.appendChild(el('div', { class: 'card' },
      el('h3', { class: 'card-title' }, '📅 Rencana Hari Ini'),
      ...path.daily_plan.map(l => renderLessonCard(l, progressMap[l.id], true))
    ));
  }

  // Tracks
  const tracks = Object.keys(path.tracks);
  const tabs = el('div', { class: 'tabs' },
    ...tracks.map((t, i) => el('button', { class: 'tab' + (i === 0 ? ' active' : ''), dataset: { track: t } }, t))
  );
  const trackContent = el('div', {});

  function renderTrack(trackName) {
    trackContent.innerHTML = '';
    const lessons = path.tracks[trackName] || [];
    if (!lessons.length) {
      trackContent.appendChild(el('div', { class: 'empty-state' }, el('div', { class: 'icon' }, '📭'), 'Belum ada lesson di track ini.'));
      return;
    }
    for (const l of lessons) trackContent.appendChild(renderLessonCard(l, progressMap[l.id]));
  }

  tabs.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    tabs.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    renderTrack(t.dataset.track);
  }));

  container.appendChild(el('div', { class: 'card' }, tabs, trackContent));
  renderTrack(tracks[0]);
}

function renderLessonCard(lesson, progress, showDomain = false) {
  const status = progress?.status || lesson.status || 'Not Started';
  const statusClass = 'status-' + status.toLowerCase().replace(/ /g, '-');
  return el('div', { class: 'lesson-card', onclick: () => { window.location.hash = `#/lesson/${lesson.id}`; } },
    el('div', { class: 'info' },
      el('div', { class: 'title' }, lesson.title),
      el('div', { class: 'meta' },
        `${lesson.level}${showDomain ? ' · ' + lesson.domain : ''} · ${status}`
      )
    ),
    el('span', { class: `status-pill ${statusClass}` }, status)
  );
}