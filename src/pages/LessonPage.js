import { el } from '../utils/dom.js';
import { loadManifest, getLessonById, fetchLesson } from '../adaptive-engine/curriculum.js';
import { updateLessonProgress, getLessonProgress } from '../storage/repository.js';
import { getLessonMastery } from '../adaptive-engine/mastery.js';
import { speak, stop as stopSpeak } from '../utils/tts.js';
export async function LessonPage(container, { id }) {
  const manifest = await loadManifest();
  const meta = getLessonById(manifest, id);
  if (!meta) { container.innerHTML = '<div class="card"><p>Lesson tidak ditemukan.</p></div>'; return; }
  const lesson = await fetchLesson(meta.path);
  const mastery = await getLessonMastery(id);
  const progress = await getLessonProgress(id);
  if (!progress || progress.status === 'Not Started') {
    await updateLessonProgress(id, { status: 'In Progress', domain: lesson.domain, level: lesson.level });
  }
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = meta.path.replace(/^\//, '').replace('lesson.json', 'questions.json');
  let bank = null;
  try {
    const qres = await fetch(`${base}${cleanPath}`);
    if (qres.ok) bank = await qres.json();
  } catch {}
  const diag = mastery.diagnostic;
  const hasDiag = !!diag?.done;
  const hasProgress = (mastery.passes?.easy || 0) > 0 || (mastery.passes?.medium || 0) > 0 || (mastery.passes?.hard || 0) > 0;
  // Header
  container.appendChild(el('div', { class: 'card' },
    el('div', { class: 'flex-between mb-2' },
      el('a', { href: '#/path', class: 'btn-ghost btn', style: 'width:auto;padding:4px 8px;font-size:0.85rem' }, '← Kembali'),
      el('span', { class: 'status-pill status-in-progress' }, lesson.level)
    ),
    el('h1', { class: 'text-xl mb-2' }, lesson.title),
    el('p', { class: 'muted text-sm' }, `${lesson.domain} - ${lesson.estimated_minutes || 15} menit`)
  ));
  // Diagnostic gate
  if (!hasDiag && !hasProgress) {
    container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--warning);background:rgba(245,158,11,0.08)' },
      el('h3', { class: 'card-title' }, '🔍 Diagnostic Dulu, Yuk!'),
      el('p', { class: 'text-sm mb-4' }, 'Kerjakan 30 soal campuran untuk mendeteksi kelemahan Anda. Setelah itu materi akan dipersonalisasi sesuai kelemahan tersebut.'),
      el('a', { href: `#/diagnostic/${id}`, class: 'btn btn-block' }, 'Mulai Diagnostic (30 soal)')
    ));
    container.appendChild(el('p', { class: 'text-sm muted', style: 'text-align:center;margin:12px 0' }, '↓ Preview materi (akan dipersonalisasi setelah diagnostic)'));
  } else if (!hasDiag && hasProgress) {
    container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--primary);background:rgba(59,130,246,0.06);padding:10px 14px' },
      el('p', { class: 'text-sm', style: 'margin:0' },
        '💡 Belum diagnostic. ',
        el('a', { href: `#/diagnostic/${id}`, style: 'font-weight:600' }, 'Kerjakan sekarang'),
        ' untuk personalisasi materi.'
      )
    ));
  } else if (hasDiag) {
    const accPct = Math.round(diag.accuracy * 100);
    const weakDiffs = Object.entries(diag.by_difficulty || {})
      .filter(([d, b]) => b.total > 0 && (b.correct / b.total) < 0.7)
      .map(([d]) => d);
    container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--primary);background:rgba(59,130,246,0.06)' },
      el('div', { class: 'flex-between mb-2' },
        el('h3', { class: 'card-title', style: 'margin:0' }, '📊 Hasil Diagnostic'),
        el('span', { class: 'text-sm', style: 'color:var(--primary);font-weight:600' }, `${diag.correct}/${diag.total} (${accPct}%)`)
      ),
      weakDiffs.length > 0
        ? el('p', { class: 'text-sm' }, `🎯 Fokus Anda: ${weakDiffs.join(', ')}`)
        : el('p', { class: 'text-sm', style: 'color:var(--success)' }, '✅ Kuat di semua level')
    ));
  }
  // Learning objectives
  container.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'card-title' }, '🎯 Learning Objectives'),
    el('ul', { style: 'padding-left:20px' },
      ...(lesson.learning_objectives || []).map(o => el('li', {}, o))
    )
  ));
  // Content blocks
  const weakDiffs = hasDiag ? Object.entries(diag.by_difficulty || {})
    .filter(([d, b]) => b.total > 0 && (b.correct / b.total) < 0.7)
    .map(([d]) => d) : [];
  for (const block of lesson.content_blocks || []) {
    container.appendChild(renderBlock(block, weakDiffs));
  }
  // Listening transcript + TTS (if bank has transcript_text)
  if (bank?.transcript_text) {
    const body = el('div', {
      style: 'white-space:pre-wrap;line-height:1.75;font-size:0.92rem;margin-top:8px;max-height:350px;overflow-y:auto;padding:12px;background:var(--surface);border-radius:8px'
    }, bank.transcript_text);
    const playBtn = el('button', { class: 'btn', style: 'width:auto;padding:10px 16px;font-size:0.9rem' }, '🔊 Putar Audio');
    playBtn.addEventListener('click', () => {
      playBtn.textContent = '🔊 Memutar...';
      const u = speak(bank.transcript_text, { rate: 0.88 });
      if (u) {
        u.onend = () => playBtn.textContent = '🔊 Putar Ulang';
        u.onerror = () => playBtn.textContent = '🔊 Putar Ulang';
      } else {
        playBtn.textContent = '🔊 Putar Audio';
      }
    });
    const stopBtn = el('button', { class: 'btn btn-secondary', style: 'width:auto;padding:10px 16px;font-size:0.9rem' }, '⏹ Stop');
    stopBtn.addEventListener('click', () => { stopSpeak(); playBtn.textContent = '🔊 Putar Audio'; });
    container.appendChild(el('div', { class: 'card', style: 'background:var(--bg)' },
      el('h3', { class: 'card-title' }, '🎧 Transcript & Audio'),
      el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px' }, playBtn, stopBtn),
      body
    ));
  }
  if (meta.domain === 'listening' && bank && !bank.transcript_text) {
    container.appendChild(el('div', { class: 'card', style: 'border-left:3px solid var(--primary)' },
      el('p', { class: 'text-sm' }, '🔊 Audio listening tersedia saat Practice — klik tombol 🔊 Putar Soal di setiap soal.')
    ));
  }
  // Practice button
  container.appendChild(el('div', { class: 'card text-center' },
    el('p', { class: 'muted mb-4' }, hasDiag
      ? 'Siap latihan? Practice akan fokus ke soal yang Anda lemah.'
      : 'Mulai practice sekarang atau diagnostic dulu untuk personalisasi.'),
    el('a', { href: `#/practice/${id}`, class: 'btn btn-block' },
      hasDiag ? '🎯 Mulai Practice (6 Sesi)' : '🎯 Mulai Practice')
  ));
  return () => { stopSpeak(); };
}
function renderBlock(block, weakDiffs = []) {
  const para = (text) => String(text || '').split(/\n\n+/).map(p => el('p', { style: 'margin-bottom:10px;line-height:1.7' }, p.trim())).filter(p => p.textContent);
  const pre = (text) => el('pre', {
    style: 'white-space:pre;overflow-x:auto;font-family:monospace;font-size:0.72rem;line-height:1.4;background:var(--bg);padding:12px;border-radius:8px;margin-top:8px;-webkit-overflow-scrolling:touch'
  }, text || '');
  const text = ((block.title || '') + ' ' + (block.text || '')).toLowerCase();
  const isWeak = weakDiffs.length > 0 && weakDiffs.some(d => text.includes(d.toLowerCase()));
  const focusBadge = isWeak ? '🎯 ' : '';
  switch (block.type) {
    case 'explanation':
      return el('div', { class: 'card', style: isWeak ? 'border-left:3px solid var(--warning)' : '' },
        block.title ? el('h3', { class: 'card-title' }, focusBadge + block.title) : null,
        ...para(block.text || block.content || '')
      );
    case 'example':
      return el('div', { class: 'card' },
        el('h3', { class: 'card-title' }, block.title || 'Contoh'),
        el('ul', { style: 'padding-left:20px;line-height:1.8' },
          ...(block.items || [block.text || block.content || '']).flatMap(i => String(i).includes('\n') ? String(i).split('\n').filter(Boolean) : [i]).map(i => el('li', { style: 'margin-bottom:6px' }, i))
        )
      );
    case 'common_mistake':
      return el('div', { class: 'card', style: 'border-left:3px solid var(--warning);background:rgba(245,158,11,0.04)' },
        el('h3', { class: 'card-title' }, '⚠️ ' + (block.title || 'Kesalahan Umum')),
        ...para(block.text || block.content || '')
      );
    case 'note':
      return el('div', { class: 'card', style: 'border-left:3px solid var(--primary);background:rgba(59,130,246,0.04)' },
        ...para('💡 ' + (block.text || block.content || ''))
      );
    case 'diagram':
      return el('div', { class: 'card' },
        block.title ? el('h3', { class: 'card-title' }, block.title) : null,
        pre(block.text || block.content || '')
      );
    case 'table':
      return el('div', { class: 'card' },
        block.title ? el('h3', { class: 'card-title' }, block.title) : null,
        el('div', { style: 'overflow-x:auto;-webkit-overflow-scrolling:touch' },
          el('table', { style: 'width:100%;border-collapse:collapse;font-size:0.85rem;min-width:400px' },
            el('thead', {}, el('tr', {},
              ...(block.headers || []).map(h => el('th', { style: 'text-align:left;padding:8px;border-bottom:2px solid var(--primary);white-space:nowrap;font-weight:600' }, h))
            )),
            el('tbody', {},
              ...(block.rows || []).map(row => el('tr', {},
                ...row.map(cell => el('td', { style: 'padding:8px;border-bottom:1px solid var(--surface-2);vertical-align:top;line-height:1.5' }, cell))
              ))
            )
          )
        )
      );
    default:
      return el('div', {});
  }
}