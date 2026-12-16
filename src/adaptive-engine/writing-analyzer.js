const COMMON_ERRORS = [
  { re: /\bI\s+am\s+agree\b/i, msg: "'I am agree' -> 'I agree'" },
  { re: /\bI\s+have\s+\d+\s+years?\s+old\b/i, msg: "'I have X years old' -> 'I am X years old'" },
  { re: /\bmore\s+better\b/i, msg: "'more better' -> 'better'" },
  { re: /\bcan\s+to\b/i, msg: "'can to' -> 'can'" },
  { re: /\bshould\s+to\b/i, msg: "'should to' -> 'should'" },
  { re: /\bdiscuss\s+about\b/i, msg: "'discuss about' -> 'discuss'" },
  { re: /\bdespite\s+of\b/i, msg: "'despite of' -> 'despite' (no 'of')" },
  { re: /\bvery\s+much\s+like\b/i, msg: "'very much like' -> 'like ... very much'" },
  { re: /\bwant\s+to\s+be\b/i, msg: "Use 'want to become' for profession" }
];
const CLOSING_RE = /\b(Best regards|Sincerely|Regards|Warm regards|Yours faithfully|Yours sincerely|Cheers|Thanks|Thank you)\b/i;
const SALUTATION_RE = /^\s*(Dear|Hi|Hello|Good\s+(morning|afternoon|evening))/im;
const THESIS_RE = /\b(I believe|In my (opinion|view)|This essay (will )?(argues?|argue)|The purpose of this essay|should|must|ought to|I would argue)\b/i;
export function analyzeWriting(text, opts = {}) {
  const feedback = [];
  const raw = (text || '').trim();
  if (!raw) return [{ level: 'error', msg: 'Teks kosong.' }];
  const words = raw.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const paragraphs = raw.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const sentences = raw.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  const minWords = opts.minWords || 30;
  if (wordCount < minWords) {
    feedback.push({ level: 'error', msg: `Terlalu pendek: ${wordCount} kata (target minimal ${minWords}).` });
  } else if (opts.maxWords && wordCount > opts.maxWords) {
    feedback.push({ level: 'warning', msg: `Terlalu panjang: ${wordCount} kata (target maksimal ${opts.maxWords}).` });
  } else {
    feedback.push({ level: 'good', msg: `Panjang sesuai (${wordCount} kata).` });
  }
  if (opts.type === 'email') {
    if (SALUTATION_RE.test(raw)) feedback.push({ level: 'good', msg: 'Ada salam pembuka.' });
    else feedback.push({ level: 'error', msg: 'Tidak ada salam pembuka (Dear/Hi/Hello).' });
    if (CLOSING_RE.test(raw)) feedback.push({ level: 'good', msg: 'Ada penutup email.' });
    else feedback.push({ level: 'error', msg: 'Tidak ada penutup (Best regards/Sincerely).' });
  }
  if (opts.type === 'essay') {
    if (paragraphs.length < 3) {
      feedback.push({ level: 'warning', msg: `Hanya ${paragraphs.length} paragraf. Essay argumentatif perlu minimal 3 (intro, body, conclusion).` });
    } else {
      feedback.push({ level: 'good', msg: `Struktur paragraf baik (${paragraphs.length} paragraf).` });
    }
    const firstPara = paragraphs[0] || '';
    if (THESIS_RE.test(firstPara)) feedback.push({ level: 'good', msg: 'Intro tampak memiliki thesis statement.' });
    else feedback.push({ level: 'warning', msg: 'Intro belum tampak memiliki thesis statement yang jelas.' });
  }
  if (opts.register === 'formal') {
    const contractions = raw.match(/\b\w+'[a-z]+\b/g) || [];
    if (contractions.length > 0) {
      const list = contractions.slice(0, 3).join(', ');
      feedback.push({ level: 'error', msg: `Ada ${contractions.length} kontraksi (${list}). Untuk formal, hindari: I'm -> I am, don't -> do not.` });
    } else {
      feedback.push({ level: 'good', msg: 'Tidak ada kontraksi — register formal terjaga.' });
    }
  }
  COMMON_ERRORS.forEach(e => {
    if (e.re.test(raw)) feedback.push({ level: 'error', msg: 'Kesalahan umum: ' + e.msg });
  });
  if (sentences.length >= 3) {
    const lens = sentences.map(s => s.split(/\s+/).filter(Boolean).length);
    const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
    const hasVariety = lens.some(l => Math.abs(l - avg) > 6);
    if (hasVariety) feedback.push({ level: 'good', msg: 'Variasi panjang kalimat bagus.' });
    else if (sentences.length >= 5) feedback.push({ level: 'warning', msg: 'Kalimat terlalu seragam. Coba variasikan panjangnya.' });
  }
  const errorCount = feedback.filter(f => f.level === 'error').length;
  const warningCount = feedback.filter(f => f.level === 'warning').length;
  const goodCount = feedback.filter(f => f.level === 'good').length;
  let verdict;
  if (errorCount === 0 && warningCount <= 1) verdict = { label: 'Bagus', color: 'var(--success)' };
  else if (errorCount <= 1) verdict = { label: 'Perlu sedikit perbaikan', color: 'var(--warning)' };
  else verdict = { label: 'Perlu perbaikan', color: 'var(--danger)' };
  return { feedback, verdict, counts: { good: goodCount, warning: warningCount, error: errorCount } };
}