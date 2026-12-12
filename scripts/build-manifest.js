import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contentDir = join(__dirname, '..', 'public', 'content');

function walk(dir, files = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (f === 'lesson.json') files.push(p);
  }
  return files;
}

const lessons = [];
for (const file of walk(contentDir)) {
  const lesson = JSON.parse(readFileSync(file, 'utf8'));
  lessons.push({
    id: lesson.id,
    level: lesson.level,
    domain: lesson.domain,
    topic: lesson.topic,
    title: lesson.title,
    prerequisites: lesson.prerequisites || [],
    is_pre_assessable: lesson.is_pre_assessable,
    path: file.replace(contentDir, '/content').replace(/\\/g, '/')
  });
}

// prerequisite_for
const prerequisite_for = {};
for (const l of lessons) {
  for (const pre of l.prerequisites) {
    prerequisite_for[pre] = prerequisite_for[pre] || [];
    prerequisite_for[pre].push(l.id);
  }
}

// Cycle check
const graph = Object.fromEntries(lessons.map(l => [l.id, l.prerequisites]));
function hasCycle() {
  const state = {};
  function dfs(node) {
    if (state[node] === 1) return true;
    if (state[node] === 2) return false;
    state[node] = 1;
    for (const n of graph[node] || []) if (dfs(n)) return true;
    state[node] = 2;
    return false;
  }
  return Object.keys(graph).some(n => dfs(n));
}
if (hasCycle()) { console.error('❌ Prerequisite cycle detected'); process.exit(1); }

const manifest = {
  version: new Date().toISOString().slice(0, 10),
  lessons,
  prerequisite_for,
  levels: [...new Set(lessons.map(l => l.level))],
  pre_a1_lessons: lessons.filter(l => l.level === 'Pre-A1').map(l => l.id)
};

writeFileSync(join(contentDir, 'curriculum_manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`✅ Manifest built: ${lessons.length} lessons`);