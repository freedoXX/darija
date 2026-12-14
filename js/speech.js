// Sprachausgabe, Spracherkennung und Aufnahme
'use strict';

const Speech = {
  voices: [],
  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => { this.voices = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)); };
    load();
    speechSynthesis.onvoiceschanged = load;
  },
  voice() {
    const want = STATE.settings.voice;
    return this.voices.find(v => v.name === want)
      || this.voices.find(v => /ar[-_]MA/i.test(v.lang))
      || this.voices.find(v => /natural|online/i.test(v.name))
      || this.voices[0];
  },
  cur: null,
  clean(text) { return (text || '').replace(/…/g, ' ').trim(); },
  audioFor(text) { return typeof AUDIO_MAP !== 'undefined' ? AUDIO_MAP[this.clean(text)] : null; },
  canSynth() { return 'speechSynthesis' in window && this.voices.length > 0; },
  // Gibt es für diesen Text Ton? (fertige Aufnahme oder Browser-Stimme)
  canSay(text) { return !!text && (!!this.audioFor(text) || this.canSynth()); },
  canSpeak() { return true; },
  stop() {
    if (this.cur) { this.cur.pause(); this.cur = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
  speak(text, rate) {
    this.stop();
    const r = rate || STATE.settings.rate;
    const file = this.audioFor(text);
    if (file) {
      const a = new Audio(file);
      a.playbackRate = Math.min(1.5, Math.max(0.5, r / 0.85)); // Dateien sind schon leicht verlangsamt
      this.cur = a;
      a.play().catch(e => console.warn('Audio', e));
      return;
    }
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(this.clean(text));
    const v = this.voice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'ar-MA';
    u.rate = r;
    if (!v) u.onerror = () => toast('Für eigene Karten ohne Aufnahme fehlt eine arabische Stimme auf diesem Gerät.');
    speechSynthesis.speak(u);
  },
  auto(text) { if (this.canSay(text)) this.speak(text); }, // automatisches Abspielen ohne Hinweis
  canRecognize() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); },

  // Nimmt gleichzeitig auf (zum Selbst-Anhören) und erkennt Sprache.
  async listen({ onState } = {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let stream = null, rec = null, chunks = [];
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => chunks.push(e.data);
      rec.start();
    } catch (e) { console.warn('Keine Aufnahme möglich', e); }

    const audioDone = () => new Promise(res => {
      if (!rec) return res(null);
      rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))); };
      if (rec.state !== 'inactive') rec.stop(); else res(null);
    });

    if (!SR) {
      onState && onState('recording');
      await new Promise(r => setTimeout(r, 3500));
      return { alternatives: [], audio: await audioDone(), error: 'no-sr' };
    }
    return new Promise(resolve => {
      const r = new SR();
      r.lang = 'ar-MA'; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
      let alts = [], err = null;
      r.onresult = e => { alts = Array.from(e.results[0]).map(a => a.transcript); };
      r.onerror = e => { err = e.error; };
      r.onend = async () => resolve({ alternatives: alts, audio: await audioDone(), error: err });
      onState && onState('recording');
      try { r.start(); } catch (e) { err = 'start'; audioDone().then(a => resolve({ alternatives: [], audio: a, error: err })); }
      setTimeout(() => { try { r.stop(); } catch (e) { } }, 7000);
    });
  },
};

// ---------- Vergleich ----------
function normArabic(s) {
  return (s || '')
    .replace(/[ً-ٰٟـ]/g, '')     // Vokalzeichen, Tatweel
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
    .replace(/[ڭگ]/g, 'ك').replace(/ق/g, 'ك')          // g/q-Laute großzügig behandeln
    .replace(/ظ/g, 'ض').replace(/ث/g, 'ت').replace(/ذ/g, 'د')
    .replace(/[^ء-ي ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function normLatin(s) {
  return (s || '').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/…|\.\.\./g, '')
    .replace(/sh/g, 'ch').replace(/sch/g, 'ch').replace(/q/g, '9').replace(/ou/g, 'u').replace(/oo/g, 'u')
    .replace(/ee/g, 'i').replace(/y/g, 'i').replace(/w/g, 'u').replace(/e/g, '').replace(/o/g, 'u')
    .replace(/(.)\1+/g, '$1')                                // Doppelbuchstaben
    .replace(/[^a-z0-9]/g, '');
}
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function similarity(a, b) {
  if (!a && !b) return 1;
  return Math.max(0, 1 - levenshtein(a, b) / Math.max(a.length, b.length));
}
function pronunciationScore(target, alternatives) {
  const t = normArabic(target).replace(/ /g, '');
  let best = { score: 0, text: '' };
  alternatives.forEach(alt => {
    const s = similarity(t, normArabic(alt).replace(/ /g, ''));
    if (s > best.score) best = { score: s, text: alt };
  });
  return { score: Math.round(best.score * 100), text: best.text };
}
