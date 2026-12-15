// Speicher, Wiederholungsplan (an SM-2 angelehnt) und Gamification
'use strict';

const DAY = 864e5;
const STORE_KEY = 'darija.v1';
const RATINGS = [
  { r: 1, label: 'Nochmal', key: '1', cls: 'r1' },
  { r: 2, label: 'Schwer',  key: '2', cls: 'r2' },
  { r: 3, label: 'Gut',     key: '3', cls: 'r3' },
  { r: 4, label: 'Leicht',  key: '4', cls: 'r4' },
];

function dayStart(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
function dayKey(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultState() {
  return {
    cards: {},        // id -> Lernstand
    log: [],          // {t, id, r, ex, ms, sc?}
    xp: 0,
    custom: [],       // eigene Karten
    reels: [],        // Reels/Videos: {id, url, title, kind, t}; Lernstand liegt in cards
    achievements: {}, // id -> Zeitpunkt
    dialogs: {},      // Szenario -> {runs, best}
    settings: { newPerDay: 10, goal: 20, showArabic: true, speak: true, mix: 'mixed', rate: 0.85, voice: '' },
  };
}

let STATE = loadState();

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.cards) {
      const d = defaultState();
      const st = { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } };
      // früherer "Reel-Eingang" wird zu Reels
      if (st.inbox) {
        st.reels = st.reels.concat(st.inbox.filter(i => /^https?:/.test(i.url)).map(i => ({ id: i.id, url: i.url, title: i.title || '', kind: '', t: i.t })));
        delete st.inbox;
      }
      return st;
    }
  } catch (e) { console.warn(e); }
  return defaultState();
}
function saveState() { localStorage.setItem(STORE_KEY, JSON.stringify(STATE)); }

function allCards() { return BASE_CARDS.concat(STATE.custom.map(c => ({ ...c, s: c.s || 'mine', custom: true, ...(c.reel && !c.lat ? sceneNames(c) : {}) }))); }
function reelAsCard(r) { return { id: r.id, reelItem: true, s: 'mine', e: '🎬', lat: reelTitle(r), de: 'Reel', ar: '' }; }
function cardById(id) {
  const r = STATE.reels.find(x => x.id === id);
  return r ? reelAsCard(r) : allCards().find(c => c.id === id);
}
function dueReels(now = Date.now()) { return STATE.reels.filter(r => { const st = STATE.cards[r.id]; return st && st.n && st.due <= now && !reelCards(r.id).length; }); } // nur ohne Text, sonst zählen die Sätze

// ---------- Wiederholungsplan ----------
function newCardState() { return { reps: 0, ease: 2.5, ivl: 0, due: 0, lapses: 0, n: 0, sum: 0, recent: [], last: 0, first: Date.now() }; }

function schedule(id, r, now = Date.now()) {
  const st = STATE.cards[id] || (STATE.cards[id] = newCardState());
  st.n++; st.sum += r; st.recent = st.recent.concat(r).slice(-6); st.last = now;
  if (r === 1) {
    st.lapses++; st.reps = 0; st.ease = Math.max(1.3, st.ease - 0.2); st.ivl = 0;
    st.due = now + 10 * 60e3; // in 10 Minuten wieder fällig
  } else {
    if (r === 2) { st.ease = Math.max(1.3, st.ease - 0.15); st.ivl = st.reps === 0 ? 1 : Math.max(1, st.ivl * 1.2); }
    if (r === 3) st.ivl = st.reps === 0 ? 1 : st.reps === 1 ? 3 : st.ivl * st.ease;
    if (r === 4) { st.ivl = st.reps === 0 ? 4 : st.reps === 1 ? 6 : st.ivl * st.ease * 1.3; st.ease += 0.15; }
    if (st.ivl > 3) st.ivl *= 0.95 + Math.random() * 0.1;
    st.ivl = Math.min(st.ivl, 365);
    st.reps++;
    st.due = dayStart(now) + Math.round(st.ivl) * DAY;
  }
  return st;
}

// Wie "schwach" ist eine Karte? Je schlechter die letzten Bewertungen, desto höher.
function weakness(id) {
  const st = STATE.cards[id];
  if (!st || !st.n) return 1;
  const rec = st.recent.length ? st.recent : [3];
  // jüngere Bewertungen zählen mehr
  let w = 0, ws = 0;
  rec.forEach((r, i) => { const f = i + 1; w += r * f; ws += f; });
  const avg = w / ws;
  return Math.pow(4.6 - avg, 2) + st.lapses * 0.4 + (st.ease < 2 ? 1 : 0);
}

function cardStatus(id) {
  const st = STATE.cards[id];
  if (!st || !st.n) return 'neu';
  if (st.reps === 0 || st.ivl < 3) return 'lernend';
  if (st.ivl < 21) return 'jung';
  return 'gemeistert';
}

function dueCards(now = Date.now()) {
  return allCards().filter(c => { const st = STATE.cards[c.id]; return st && st.n && st.due <= now; });
}
function newIntroducedToday() {
  const t0 = dayStart();
  return allCards().filter(c => { const st = STATE.cards[c.id]; return st && st.first >= t0; }).length;
}

function weightedPick(items, weightFn, n) {
  const pool = items.map(it => ({ it, w: Math.max(0.05, weightFn(it)) }));
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, p) => a + p.w, 0);
    let x = Math.random() * total, i = 0;
    for (; i < pool.length - 1; i++) { x -= pool[i].w; if (x <= 0) break; }
    out.push(pool.splice(i, 1)[0].it);
  }
  return out;
}

// Sitzung zusammenstellen
function buildSession(mode, opts = {}) {
  const cards = allCards();
  const max = opts.max || 15;
  if (mode === 'daily') {
    const now = Date.now();
    let due = dueCards(now);
    // überfällige und schwache zuerst, aber mit Zufall gemischt
    due = weightedPick(due, c => weakness(c.id) + (now - STATE.cards[c.id].due) / DAY * 0.3, Math.min(due.length, max));
    const newLeft = Math.max(0, STATE.settings.newPerDay - newIntroducedToday());
    // eigene neue Karten (z. B. aus Reels) zuerst, sonst kämen sie erst nach allen Grundkarten
    const unseen = cards.filter(c => !STATE.cards[c.id]?.n);
    const fresh = unseen.filter(c => c.custom).concat(unseen.filter(c => !c.custom)).slice(0, Math.min(newLeft, Math.max(3, max - due.length)));
    // neue Karten gleichmäßig einstreuen
    const out = [], k = Math.max(1, Math.ceil(due.length / (fresh.length + 1)));
    let di = 0;
    fresh.forEach(c => { out.push(...due.slice(di, di + k)); di += k; out.push(c); });
    out.push(...due.slice(di));
    out.push(...dueReels(now).slice(0, 2).map(reelAsCard));
    if (!out.length) return weightedPick(cards.filter(c => STATE.cards[c.id]?.n), c => weakness(c.id), Math.min(10, max));
    return out;
  }
  if (mode === 'weak') {
    const seen = cards.filter(c => STATE.cards[c.id]?.n);
    return weightedPick(seen, c => Math.pow(weakness(c.id), 1.5), Math.min(seen.length, max));
  }
  if (mode === 'scenario') {
    const list = cards.filter(c => c.s === opts.s);
    const seen = list.filter(c => STATE.cards[c.id]?.n), fresh = list.filter(c => !STATE.cards[c.id]?.n);
    return fresh.slice(0, 5).concat(weightedPick(seen, c => weakness(c.id), Math.min(seen.length, max - Math.min(5, fresh.length))));
  }
  if (mode === 'speak' || mode === 'listen') {
    const seen = cards.filter(c => STATE.cards[c.id]?.n);
    const base = seen.length >= 5 ? seen : cards.slice(0, 15);
    return weightedPick(base, c => weakness(c.id), Math.min(base.length, 10));
  }
  if (mode === 'reels') {
    const list = opts.ids ? STATE.reels.filter(r => opts.ids.includes(r.id)) : STATE.reels.filter(reelIsDue).concat(STATE.reels.filter(reelIsNew)).slice(0, 3);
    return (list.length ? list : weightedPick(STATE.reels, r => weakness(reelQueue(r)[0].id), 2)).flatMap(reelQueue);
  }
  if (mode === 'ids') return opts.ids.map(cardById).filter(Boolean);
  return [];
}

// ---------- Gamification ----------
const XP_BY_RATING = { 1: 2, 2: 5, 3: 8, 4: 10 };
function levelThreshold(L) { return 50 * L * (L - 1); }
function levelInfo(xp = STATE.xp) {
  let L = 1; while (levelThreshold(L + 1) <= xp) L++;
  const a = levelThreshold(L), b = levelThreshold(L + 1);
  return { level: L, into: xp - a, need: b - a, pct: (xp - a) / (b - a) };
}
const LEVEL_NAMES = ['Tourist', 'Zuhörer', 'Teetrinker', 'Souk-Besucher', 'Feilscher', 'Taxi-Profi', 'Medina-Kenner', 'Halb-Marokkaner', 'Darija-Sprecher', 'Weiser vom Atlas'];
function levelName(L) { return LEVEL_NAMES[Math.min(L - 1, LEVEL_NAMES.length - 1)]; }

function studyDays() { return new Set(STATE.log.map(l => dayKey(l.t))); }
function streak() {
  const days = studyDays();
  let d = Date.now(), n = 0;
  if (!days.has(dayKey(d))) d -= DAY; // heute noch nicht gelernt: Serie zählt bis gestern
  while (days.has(dayKey(d))) { n++; d -= DAY; }
  return n;
}
function bestStreak() {
  const keys = [...studyDays()].sort();
  let best = 0, cur = 0, prev = null;
  keys.forEach(k => {
    const t = new Date(k + 'T12:00').getTime();
    cur = prev !== null && Math.round((t - prev) / DAY) === 1 ? cur + 1 : 1;
    best = Math.max(best, cur); prev = t;
  });
  return best;
}
function todayCount() { const t0 = dayStart(); return STATE.log.filter(l => l.t >= t0).length; }

const ACHIEVEMENTS = [
  { id: 'first', icon: '🌱', name: 'Erste Schritte', desc: 'Erste Übung gemacht', test: () => STATE.log.length >= 1 },
  { id: 'r100', icon: '💯', name: 'Hundert', desc: '100 Übungen', test: () => STATE.log.length >= 100 },
  { id: 'r1000', icon: '🏆', name: 'Tausend', desc: '1000 Übungen', test: () => STATE.log.length >= 1000 },
  { id: 'st3', icon: '🔥', name: 'Am Ball', desc: '3 Tage in Folge', test: () => bestStreak() >= 3 },
  { id: 'st7', icon: '📅', name: 'Eine Woche', desc: '7 Tage in Folge', test: () => bestStreak() >= 7 },
  { id: 'st30', icon: '🌙', name: 'Ein Monat', desc: '30 Tage in Folge', test: () => bestStreak() >= 30 },
  { id: 'c25', icon: '📚', name: 'Wortsammler', desc: '25 Karten gelernt', test: () => allCards().filter(c => STATE.cards[c.id]?.n).length >= 25 },
  { id: 'all', icon: '🗺️', name: 'Alles gesehen', desc: 'Alle Grundkarten gelernt', test: () => BASE_CARDS.every(c => STATE.cards[c.id]?.n) },
  { id: 'm20', icon: '🎓', name: 'Gemeistert', desc: '20 Karten gemeistert', test: () => allCards().filter(c => cardStatus(c.id) === 'gemeistert').length >= 20 },
  { id: 'goal', icon: '🎯', name: 'Tagesziel', desc: 'Tagesziel erreicht', test: () => todayCount() >= STATE.settings.goal },
  { id: 'pron', icon: '🎙️', name: 'Gutes Ohr', desc: 'Aussprache mit 90 %+', test: () => STATE.log.some(l => l.sc >= 90) },
  { id: 'dlg', icon: '🎭', name: 'Schauspieler', desc: 'Eine Situation fehlerfrei gespielt', test: () => Object.values(STATE.dialogs).some(d => d.best === 100) },
  { id: 'dlgall', icon: '🇲🇦', name: 'Unterwegs in Marokko', desc: 'Alle Situationen gespielt', test: () => Object.keys(DIALOGS).every(k => STATE.dialogs[k]?.runs) },
  { id: 'own', icon: '⭐', name: 'Eigene Quelle', desc: 'Eigenes Reel oder eigene Karte gespeichert', test: () => STATE.custom.length + STATE.reels.length >= 1 },
  { id: 'lvl5', icon: '🧿', name: 'Level 5', desc: 'Level 5 erreicht', test: () => levelInfo().level >= 5 },
];
function checkAchievements() {
  const fresh = [];
  ACHIEVEMENTS.forEach(a => { if (!STATE.achievements[a.id] && a.test()) { STATE.achievements[a.id] = Date.now(); fresh.push(a); } });
  if (fresh.length) saveState();
  return fresh;
}

// Vorschau: wann käme die Karte bei Bewertung r wieder?
function previewDue(id, r) {
  const had = id in STATE.cards, backup = had ? JSON.stringify(STATE.cards[id]) : null;
  const due = schedule(id, r).due;
  if (had) STATE.cards[id] = JSON.parse(backup); else delete STATE.cards[id];
  return due;
}
function fmtWhen(due) {
  const d = due - Date.now();
  if (d < 3600e3) return `${Math.max(1, Math.round(d / 60e3))} Min`;
  const days = Math.round((due - dayStart()) / DAY);
  if (days <= 1) return 'morgen';
  if (days < 14) return `${days} Tage`;
  if (days < 60) return `${Math.round(days / 7)} Wo`;
  return `${Math.round(days / 30)} Mon`;
}

function recordReview(id, r, ex, ms, extra = {}) {
  schedule(id, r);
  STATE.log.push({ t: Date.now(), id, r, ex, ms: Math.round(ms), ...extra });
  saveState();
}
