# Content Style Guide v0.1

## 1. Bahasa & Register
- **Penjelasan**: Bahasa Indonesia, register profesional tapi hangat.
- **Istilah grammar** tetap Inggris (`present perfect`), penjelasan Indonesia.
- **Instruksi soal**: Indonesia (rekomendasi untuk audiens profesional).
- **Konten target**: contoh kalimat English, konteks kerja/akademik.

## 2. Template Lesson
Wajib: `title`, `learning_objectives` (3–5, terukur), `prerequisites`, `content_blocks` (explanation, example, common_mistake, note), `learning_methods` (visual + reading wajib).

## 3. Template Soal
Setiap soal WAJIB punya `explanation` (min 5 karakter, idealnya 1–3 kalimat). Field: `id`, `type`, `prompt`, `options`/`correct_answer`, `explanation`, `difficulty`, `method`.

Aturan distractor: 3 pengecoh yang masuk akal, satu benar. Untuk error_correction, sediakan kalimat salah + kunci perbaikan.

## 4. Vocabulary
Field: word, POS, IPA, meaning_id, definition_en, example_en, cefr, topic.

## 5. Penamaan ID
Format: `{level}-{domain}-{topic}-{subtopic}-{n}` — lowercase, dash-separated. Contoh: `b1-grammar-tenses-present-perfect-01`.

## 6. Konvensi File
`public/content/{level}/{domain}/{topic-id}/lesson.json` & `questions.json`.

## 7. Definition of Done (lesson)
- [ ] ID unik, format valid
- [ ] 3–5 learning objectives terukur
- [ ] Prerequisites valid (ada di manifest)
- [ ] ≥ 1 block `explanation`, ≥ 1 `example`, ≥ 1 `common_mistake`
- [ ] Methods visual + reading tersedia
- [ ] assessment_ref menunjuk file yang ada
- [ ] questions.json ≥ 6 soal, semua ada explanation
- [ ] Mastery config terisi
- [ ] is_pre_assessable diset eksplisit