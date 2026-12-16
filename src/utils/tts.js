let currentUtterance = null;
export function isSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
export function speak(text, opts = {}) {
  if (!isSupported()) {
    alert('Browser Anda tidak mendukung Text-to-Speech. Gunakan Chrome, Edge, Safari, atau Firefox terbaru.');
    return null;
  }
  stop();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = opts.lang || 'en-US';
  u.rate = typeof opts.rate === 'number' ? opts.rate : 0.95;
  u.pitch = typeof opts.pitch === 'number' ? opts.pitch : 1;
  u.volume = typeof opts.volume === 'number' ? opts.volume : 1;
  currentUtterance = u;
  window.speechSynthesis.speak(u);
  return u;
}
export function stop() {
  if (isSupported()) {
    window.speechSynthesis.cancel();
    currentUtterance = null;
  }
}
export function pause() {
  if (isSupported() && window.speechSynthesis.speaking) window.speechSynthesis.pause();
}
export function resume() {
  if (isSupported() && window.speechSynthesis.paused) window.speechSynthesis.resume();
}