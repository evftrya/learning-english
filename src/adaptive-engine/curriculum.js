let cachedManifest = null;

export async function loadManifest() {
  if (cachedManifest) return cachedManifest;
  const base = import.meta.env.BASE_URL || '/';
  const res = await fetch(`${base}content/curriculum_manifest.json`);
  if (!res.ok) throw new Error('Gagal memuat manifest');
  cachedManifest = await res.json();
  return cachedManifest;
}

export function getLessonById(manifest, id) {
  return manifest.lessons.find(l => l.id === id);
}

export async function fetchLesson(path) {
  const base = import.meta.env.BASE_URL || '/';
  const res = await fetch(`${base}${path.replace(/^\//, '')}`);
  if (!res.ok) throw new Error(`Lesson tidak ditemukan: ${path}`);
  return res.json();
}