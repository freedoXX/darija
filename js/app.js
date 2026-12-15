// Oberfläche, Übungen, Situationen
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
const main = () => $('#main');

function toast(msg, ms = 2800) {
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}
function confetti(n = 80) {
  const colors = ['#e76f51', '#2a9d8f', '#e9c46a', '#1f4fd1', '#c8553d', '#6a994e'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4200);
  }
}
function floatXP(text) {
  const f = document.createElement('div');
  f.className = 'float-xp'; f.textContent = text;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1300);
}

let keyHandler = null;
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select')) return;
  if (keyHandler) keyHandler(e);
});

// ---------- Navigation ----------
let currentView = 'home';
function showView(v, ...args) {
  currentView = v; keyHandler = null;
  Speech.stop();
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  const views = { home: viewHome, scenes: viewScenes, reels: viewReels, words: viewWords, stats: viewStats, settings: viewSettings, session: () => { }, dialog: () => { } };
  (views[v] || viewHome)(...args);
  updateTopbar();
  window.scrollTo(0, 0);
}
function updateTopbar() {
  const li = levelInfo();
  $('#topStreak').textContent = streak();
  $('#topLevel').textContent = li.level;
  $('#topXp').style.width = (li.pct * 100).toFixed(1) + '%';
}

// ---------- Darstellung einer Karte ----------
function darijaHTML(card, big = false) {
  return `<div class="darija ${big ? 'big' : ''}">
    ${card.lat !== card.ar ? `<div class="lat">${esc(card.lat)}</div>` : ''}
    ${(STATE.settings.showArabic || card.lat === card.ar) && card.ar ? `<div class="ar" dir="rtl" lang="ar">${esc(card.ar)}</div>` : ''}
  </div>`;
}
function audioBtn(text, label = '🔊') {
  if (!text) return '';
  return `<button class="icon-btn say" data-say="${esc(text)}" title="Anhören (Leertaste)">${label}</button>`;
}
function cardFace(card) {
  return `<div class="face">
    <div class="face-emoji">${card.e || '💬'}</div>
    <div class="face-body">
      <div class="face-row">${darijaHTML(card, true)}${audioBtn(card.ar)}</div>
      <div class="de">${esc(card.de)}</div>
      ${REAL_WORDS[card.id] ? `<button class="real-word" data-file="${REAL_WORDS[card.id].f}">🗣️ Echter Sprecher: ${esc(REAL_WORDS[card.id].w)}</button>` : ''}
      ${card.note ? `<div class="note">💡 ${esc(card.note)}</div>` : ''}
      ${card.src ? `<a class="src" href="${esc(card.src)}" target="_blank" rel="noopener">▶ Quelle öffnen (Reel / Video)</a>` : ''}
    </div>
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) { e.preventDefault(); Speech.speak(b.dataset.say); }
  const w = e.target.closest('[data-file]');
  if (w) Speech.playFile(w.dataset.file);
});

// Verständliche Meldung, wenn die Spracherkennung kein Ergebnis liefert (Code hilft bei der Fehlersuche)
function micError(err) {
  return ({
    'not-allowed': 'Mikrofon-Zugriff wurde verweigert.',
    'service-not-allowed': 'Die Spracherkennung ist auf diesem Gerät gesperrt.',
    'network': 'Die Spracherkennung braucht Internet.',
    'no-sr': 'Dieser Browser hat keine Spracherkennung – vergleiche selbst mit deiner Aufnahme.',
    'audio-capture': 'Das Mikrofon ist gerade von etwas anderem belegt.',
    'no-speech': 'Ich habe nichts gehört. Sprich direkt nach dem Antippen.',
  })[err] || `Kein Ergebnis von der Spracherkennung (Code: ${esc(err || 'unbekannt')}).`;
}
// Eigene Aufnahme neben dem Vorbild abspielen; ohne Aufnahme (Android) kann man sie hier extra machen.
function compareRow(audio, ar) {
  return `<div class="center compare">${audio ? `<button class="btn" data-play="${esc(audio)}">▶ Meine Aufnahme</button>` : '<button class="btn" data-selfrec>⏺ Mich aufnehmen</button>'}${audioBtn(ar, '🔊 Vorbild')}</div>`;
}
let selfRec = null;
document.addEventListener('click', async e => {
  const p = e.target.closest('[data-play]');
  if (p) { Speech.stop(); Speech.cur = new Audio(p.dataset.play); Speech.cur.play(); return; }
  const b = e.target.closest('[data-selfrec]');
  if (!b || b.disabled) return;
  if (selfRec) { selfRec(); return; }
  Speech.stop(); b.disabled = true;
  const rec = await Speech.startRecorder();
  b.disabled = false;
  if (!rec) { toast('Aufnahme nicht möglich – ist das Mikrofon erlaubt?'); return; }
  b.textContent = '⏹ Stopp'; b.classList.add('rec-on');
  await new Promise(res => { selfRec = res; setTimeout(res, 6000); });
  selfRec = null;
  const url = await rec.stop();
  b.classList.remove('rec-on'); b.removeAttribute('data-selfrec');
  b.dataset.play = url; b.textContent = '▶ Meine Aufnahme';
});

function scenarioMastery(sid) {
  const list = allCards().filter(c => c.s === sid);
  if (!list.length) return 0;
  const val = { neu: 0, lernend: 0.25, jung: 0.6, gemeistert: 1 };
  return list.reduce((a, c) => a + val[cardStatus(c.id)], 0) / list.length;
}
function goalRing(done, goal) {
  const p = Math.min(1, done / goal), r = 38, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 100 100" class="goal-ring" role="img" aria-label="Tagesziel ${done} von ${goal}">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="10"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="${p >= 1 ? '#7ee081' : '#ffd166'}" stroke-width="10" stroke-linecap="round"
      stroke-dasharray="${c * p} ${c}" transform="rotate(-90 50 50)"/>
    <text x="50" y="49" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${done}</text>
    <text x="50" y="66" text-anchor="middle" font-size="10" fill="#fff">von ${goal}</text>
  </svg>`;
}
function greetingByTime() {
  const h = new Date().getHours();
  if (h < 11) return 'Sba7 l-khir! ☀️';
  if (h < 17) return 'Salam! 👋';
  return 'Msa l-khir! 🌙';
}

// ---------- Startseite ----------
function viewHome() {
  const due = dueCards().length;
  const newLeft = Math.max(0, Math.min(STATE.settings.newPerDay - newIntroducedToday(), allCards().filter(c => !STATE.cards[c.id]?.n).length));
  const li = levelInfo(), today = todayCount(), goal = STATE.settings.goal;
  const seen = allCards().filter(c => STATE.cards[c.id]?.n).length;
  main().innerHTML = `
    <section class="hero">
      <div class="hero-left">
        <div class="greeting">${greetingByTime()}</div>
        <div class="level-name">Level ${li.level} · ${levelName(li.level)}</div>
        <div class="xpbar"><div style="width:${(li.pct * 100).toFixed(1)}%"></div></div>
        <div class="hero-sub">${li.into} / ${li.need} XP bis Level ${li.level + 1} · 🔥 ${streak()} Tage Serie</div>
      </div>
      <div class="hero-ring" title="Tagesziel">${goalRing(today, goal)}<div class="ring-label">Tagesziel</div></div>
    </section>
    ${installBanner()}

    <section class="actions">
      <button class="big primary" data-act="daily">
        <b>▶ Tägliche Lektion</b><span>${due} fällig · ${newLeft} neu</span></button>
      <button class="big" data-act="weak" ${seen < 3 ? 'disabled' : ''}>
        <b>🎯 Schwächen trainieren</b><span>Schlecht bewertete Karten kommen öfter</span></button>
      <button class="big" data-act="speak">
        <b>🎙️ Aussprache</b><span>Sprich nach – das Mikro prüft mit</span></button>
      <button class="big" data-act="listen">
        <b>👂 Hörverstehen</b><span>Hören und verstehen</span></button>
      <button class="big" id="homeReels">
        <b>🎬 Reels</b><span>${STATE.reels.length ? `${STATE.reels.length} gespeichert · ${STATE.reels.filter(reelIsDue).length} fällig` : 'Deine Videos aus Instagram & YouTube'}</span></button>
    </section>

    <div class="section-head"><h2>Alltagssituationen</h2><button class="link" data-goto="scenes">alle ansehen →</button></div>
    <section class="scen-grid">${SCENARIOS.filter(s => DIALOGS[s.id]).map(scenarioTile).join('')}</section>`;

  $$('[data-act]').forEach(b => b.onclick = () => startSession(b.dataset.act));
  $('#homeReels').onclick = () => showView('reels');
  const ib = $('#installBtn');
  if (ib) ib.onclick = async () => {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    if (outcome === 'accepted') toast('📲 App wird installiert – du findest sie gleich auf dem Startbildschirm.');
    viewHome();
  };
  wireScenarioTiles();
  $$('[data-goto]').forEach(b => b.onclick = () => showView(b.dataset.goto));
}

function scenarioTile(s) {
  const m = scenarioMastery(s.id), n = allCards().filter(c => c.s === s.id).length;
  const runs = STATE.dialogs[s.id];
  return `<article class="scen">
    <div class="scen-pic">${sceneSVG(s.scene)}</div>
    <div class="scen-body">
      <h3>${s.icon} ${esc(s.name)}</h3>
      <div class="mini-bar" title="Beherrschung ${Math.round(m * 100)} %"><div style="width:${m * 100}%"></div></div>
      <div class="muted small">${n} Sätze · ${Math.round(m * 100)} % beherrscht${runs ? ` · beste Szene ${runs.best} %` : ''}</div>
      <div class="scen-btns">
        <button class="btn" data-scen="${s.id}">Wörter üben</button>
        ${DIALOGS[s.id] ? `<button class="btn primary" data-dialog="${s.id}">▶ Szene spielen</button>` : ''}
      </div>
    </div>
  </article>`;
}
function wireScenarioTiles() {
  $$('[data-scen]').forEach(b => b.onclick = () => startSession('scenario', { s: b.dataset.scen }));
  $$('[data-dialog]').forEach(b => b.onclick = () => startDialog(b.dataset.dialog));
}

function viewScenes() {
  const list = SCENARIOS.filter(s => s.id !== 'mine' || STATE.custom.length);
  main().innerHTML = `<h1>Situationen & Themen</h1>
    <p class="muted">„Szene spielen“ stellt eine Alltagssituation nach: Jemand spricht dich an, du wählst (oder sprichst!) die passende Antwort.</p>
    <section class="scen-grid">${list.map(scenarioTile).join('')}</section>`;
  wireScenarioTiles();
}

// ---------- Lernsitzung ----------
let S = null;

function startSession(mode, opts = {}) {
  if (mode === 'speak' && !Speech.canRecognize()) toast('Dein Browser hat keine Spracherkennung – du kannst dich aber aufnehmen und selbst vergleichen. Am besten Chrome oder Edge nutzen.', 5000);
  const q = buildSession(mode, opts);
  if (!q.length) { toast('Keine Karten verfügbar.'); return; }
  S = { mode, opts, queue: q, i: 0, results: [], combo: 0, maxCombo: 0, xp: 0, repeats: {}, start: Date.now(), lastEx: null, noSpeak: false };
  showView('session');
  main().innerHTML = `<div class="session">
    <div class="sess-top">
      <button class="icon-btn" id="quit" title="Beenden">✕</button>
      <div class="progress"><div id="prog"></div></div>
      <div class="combo" id="combo"></div>
    </div>
    <div id="ex" class="ex"></div>
    <div id="reveal"></div>
  </div>`;
  $('#quit').onclick = () => S.results.length ? finishSession() : showView('home');
  nextEx();
}

function pickExercise(card) {
  if (card.reelItem) return 'reel';
  if (card.scene) return 'recall';
  const st = STATE.cards[card.id];
  const hasAr = !!card.ar;
  const canSay = hasAr && Speech.canSay(card.ar);
  const speakOk = hasAr && STATE.settings.speak && !S.noSpeak;
  if (S.mode === 'speak' && speakOk) return 'speak';
  if (S.mode === 'listen' && canSay) return 'listen';
  if (!st || !st.n) return 'intro';
  if (S.mode === 'reels') return 'recall'; // Reels immer: Übersetzung -> überlegen -> Darija
  // Hauptübung: Situation + Deutsch -> selbst überlegen/sagen -> Lösung. Andere Formen nur als Abwechslung.
  if (STATE.settings.mix === 'recall' || card.custom && !card.ar) return 'recall';
  let pool = ['recall', 'recall', 'recall', 'mc_dar'];
  if (card.e) pool.push('picture');
  if (canSay) pool.push('listen');
  if (st.reps >= 2 && !hasArabic(card.lat)) pool.push('type');
  const last = st.recent[st.recent.length - 1];
  if (last === 1) pool = ['recall', 'mc_dar']; // nach "Nochmal": wieder erinnern oder wiedererkennen
  if (S.lastEx !== 'recall' && Math.random() < 0.5) return 'recall';
  const filtered = pool.filter(p => p !== S.lastEx || p === 'recall');
  return shuffle(filtered.length ? filtered : pool)[0];
}

function nextEx() {
  if (S.i >= S.queue.length) return finishSession();
  const card = S.queue[S.i];
  const ex = pickExercise(card);
  S.lastEx = ex;
  $('#prog').style.width = (S.i / S.queue.length * 100) + '%';
  $('#combo').innerHTML = S.combo >= 2 ? `🔥 ${S.combo}er-Serie` : '';
  $('#reveal').innerHTML = '';
  const t0 = performance.now();
  const ctx = { card, ex, t0, revealed: false };
  ({ intro: exRecall, recall: exRecall, mc_de: exMC, mc_dar: exMC, picture: exMC, listen: exMC, type: exType, speak: exSpeak, reel: exReel })[ex](ctx);
}

const EX_LABEL = { intro: 'Neu', recall: 'Situation', mc_de: 'Übersetzen', mc_dar: 'Verstehen', picture: 'Bild-Quiz', listen: 'Hören', type: 'Schreiben', speak: 'Aussprache', dialog: 'Szene', reel: 'Reel' };

function distractors(card, n = 3, extra = () => true) {
  const all = allCards().filter(c => !c.scene && c.id !== card.id && c.de !== card.de && c.lat !== card.lat && extra(c));
  const same = shuffle(all.filter(c => c.s === card.s)), other = shuffle(all.filter(c => c.s !== card.s));
  return same.slice(0, 2).concat(other, same.slice(2)).slice(0, n);
}

// Erst Situation + Deutsch, dann selbst überlegen / laut sagen, erst danach die Lösung mit Ton.
function exRecall(ctx) {
  const { card } = ctx;
  const isNew = ctx.ex === 'intro';
  const sc = SCENARIOS.find(s => s.id === card.s) || {};
  const reel = card.reel && STATE.reels.find(r => r.id === card.reel);
  const micOk = card.ar && STATE.settings.speak && !S.noSpeak;
  $('#ex').innerHTML = `<div class="ex-tag ${isNew ? 'new' : ''}">${isNew ? '✨ Neuer Satz' : '🎬 ' + esc(reel ? reelTitle(reel) : sc.name || 'Situation')}</div>
    ${segmentHTML(card) || `<div class="ex-scene">${sceneSVG(sc.scene, 'small')}</div>`}
    <div class="prompt">
      <div class="q-label">${card.scene ? 'Lies die Übersetzung im Bild. Wie sagst du das auf Darija?' : isNew ? 'Wie könnte man das auf Darija sagen? Rate ruhig!' : 'Wie sagst du das auf Darija?'}</div>
      ${card.scene ? '' : `<div class="q-emoji">${card.e || ''}</div>
      <div class="q-main">${esc(card.de)}</div>`}
    </div>
    <div id="sol"></div>
    <div id="micRes"></div>
    <div class="recall-btns" id="recallBtns">
      ${micOk ? `<button class="btn" id="recMic">🎙️ Laut sagen</button>` : ''}
      <button class="btn primary" id="showSol">${card.reel ? 'Darija zeigen' : 'Lösung zeigen'} <span class="kbd light">Leertaste</span></button>
    </div>`;
  const playOriginal = wireSegment(card);
  const reveal = () => {
    if (ctx.solShown) return;
    ctx.solShown = true;
    ctx.ms = performance.now() - ctx.t0;
    $('#recallBtns').classList.add('hidden');
    if (playOriginal) $('#segAgain').classList.remove('hidden');
    $('#sol').innerHTML = card.scene ? '' : `<div class="solution">${cardFace(card)}
      ${micOk ? `<div class="center"><button class="btn" id="againMic">🎙️ ${ctx.bestScore != null ? 'Nochmal' : 'Jetzt'} nachsprechen</button></div>` : ''}</div>`;
    if (playOriginal) playOriginal(); else Speech.auto(card.ar);
    const am = $('#againMic');
    if (am) am.onclick = () => recallMic(ctx, true);
    rateRecall(ctx);
  };
  ctx.reveal = reveal;
  $('#showSol').onclick = reveal;
  const rm = $('#recMic');
  if (rm) rm.onclick = () => recallMic(ctx, false);
  keyHandler = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } };
}

function rateRecall(ctx) {
  const s = ctx.bestScore;
  const suggest = s == null ? null : s >= 90 ? 4 : s >= 70 ? 3 : s >= 45 ? 2 : 1;
  showRating(ctx, {
    ms: ctx.ms, suggest, sc: s, noFace: true,
    title: ctx.ex === 'intro' ? 'Wusstest du es schon?' : 'Wie gut wusstest du es?',
    msg: s != null ? `Deine Aussprache: ${s} %` : '',
  });
}

// Mikro in der Situations-Übung: vor der Lösung = Antwortversuch, danach = Nachsprechen.
async function recallMic(ctx, afterSolution) {
  const { card } = ctx;
  const btn = afterSolution ? $('#againMic') : $('#recMic');
  if (!btn || btn.disabled) return;
  Speech.stop();
  btn.disabled = true; const label = btn.textContent; btn.textContent = '🎙️ Ich höre zu …'; btn.classList.add('rec-on');
  const res = await Speech.listen();
  btn.disabled = false; btn.textContent = label; btn.classList.remove('rec-on');
  const out = $('#micRes');
  let html = '';
  if (res.alternatives.length) {
    const p = pronunciationScore(card.ar, res.alternatives);
    ctx.bestScore = Math.max(ctx.bestScore || 0, p.score);
    html = `<div class="mic-result"><div class="score-ring" style="--p:${p.score}"><span>${p.score}</span></div>
      <div><div class="verdict">${p.score >= 90 ? 'Hervorragend! 🌟' : p.score >= 70 ? 'Gut verständlich 👍' : p.score >= 45 ? 'Fast!' : 'Noch nicht ganz'}</div>
      <div class="muted small">Erkannt: <span dir="rtl" lang="ar" class="ar-inline">${esc(p.text)}</span></div></div></div>`;
  } else {
    html = `<div class="mic-result"><div class="verdict small">${micError(res.error)}</div></div>`;
  }
  if (res.alternatives.length || ctx.solShown) html += compareRow(res.audio, card.ar);
  out.innerHTML = html;
  // Ohne Ergebnis die Lösung nicht verraten: nochmal versuchen oder selbst aufdecken
  if (ctx.solShown) rateRecall(ctx); else if (res.alternatives.length) ctx.reveal();
}

function exMC(ctx) {
  const { card, ex } = ctx;
  const extra = ex === 'picture' ? (c => c.e && c.e !== card.e) : (() => true);
  const opts = shuffle([card, ...distractors(card, 3, extra)]);
  const darOpts = ex === 'mc_de' || ex === 'picture';
  let prompt = '';
  if (ex === 'mc_de') prompt = `<div class="q-label">Wie sagt man auf Darija?</div><div class="q-emoji">${card.e || ''}</div><div class="q-main">${esc(card.de)}</div>`;
  if (ex === 'mc_dar') prompt = `<div class="q-label">Was bedeutet das?</div><div class="q-row">${darijaHTML(card, true)}${audioBtn(card.ar)}</div>`;
  if (ex === 'picture') prompt = `<div class="q-label">Welcher Satz passt zum Bild?</div><div class="q-emoji huge">${card.e}</div><div class="muted small">Thema: ${esc((SCENARIOS.find(s => s.id === card.s) || {}).name || '')}</div>`;
  if (ex === 'listen') prompt = `<div class="q-label">Hör zu – was bedeutet das?</div><button class="listen-big say" data-say="${esc(card.ar)}">🔊</button><div class="muted small">Leertaste = nochmal anhören</div>`;
  $('#ex').innerHTML = `<div class="ex-tag">${EX_LABEL[ex]}</div><div class="prompt">${prompt}</div>
    <div class="options ${darOpts ? 'dar' : ''}">${opts.map((o, i) => `<button class="opt" data-id="${o.id}"><span class="kbd">${i + 1}</span>${darOpts ? darijaHTML(o) : `<span>${esc(o.de)}</span>`}</button>`).join('')}</div>`;
  if (ex === 'listen' || (ex === 'mc_dar' && card.ar)) setTimeout(() => Speech.auto(card.ar), 250);
  const choose = btn => {
    if (ctx.revealed) return;
    const ok = btn.dataset.id === card.id;
    $$('.opt').forEach(b => { b.disabled = true; if (b.dataset.id === card.id) b.classList.add('correct'); });
    if (!ok) btn.classList.add('wrong');
    const ms = performance.now() - ctx.t0;
    const st = STATE.cards[card.id];
    showRating(ctx, { ok, ms, suggest: ok ? (ms < 5000 && st && st.reps >= 2 ? 4 : 3) : 1 });
  };
  $$('.opt').forEach(b => b.onclick = () => choose(b));
  keyHandler = e => {
    if (e.key === ' ') { e.preventDefault(); if (card.ar) Speech.speak(card.ar); return; }
    if (!ctx.revealed && /^[1-4]$/.test(e.key)) { const b = $$('.opt')[+e.key - 1]; if (b) choose(b); }
  };
}

function exType(ctx) {
  const { card } = ctx;
  $('#ex').innerHTML = `<div class="ex-tag">${EX_LABEL.type}</div>
    <div class="prompt"><div class="q-label">Schreib es auf Darija (Umschrift)</div><div class="q-emoji">${card.e || ''}</div><div class="q-main">${esc(card.de)}</div></div>
    <form id="typeForm" class="type-form" autocomplete="off">
      <input id="typeIn" placeholder="z. B. 3afak, chokran …" spellcheck="false" autocapitalize="off">
      <button class="btn primary">Prüfen</button>
      <button type="button" class="btn ghost" id="hint">Tipp</button>
    </form>
    <div class="muted small center">3 = ع · 7 = ح · 9 = ق · ch = sch · gh = Rachen-r · kh = ch wie „Bach“</div>
    <div id="hintOut" class="center hint"></div>`;
  let hints = 0;
  $('#hint').onclick = () => {
    hints++;
    const words = card.lat.split(' ');
    $('#hintOut').textContent = words.map(w => w.slice(0, Math.min(w.length, hints + 0)) + '…').join(' ');
  };
  const inp = $('#typeIn'); setTimeout(() => inp.focus(), 50);
  $('#typeForm').onsubmit = e => {
    e.preventDefault();
    if (ctx.revealed) return;
    const val = inp.value.trim();
    const sim = similarity(normLatin(val), normLatin(card.lat));
    const ok = sim >= 0.8;
    inp.disabled = true;
    inp.classList.add(ok ? 'ok' : 'bad');
    const ms = performance.now() - ctx.t0;
    let suggest = sim >= 0.92 ? (hints ? 3 : 4) : sim >= 0.8 ? 3 : sim >= 0.6 ? 2 : 1;
    if (hints >= 2) suggest = Math.min(suggest, 2);
    showRating(ctx, { ok, ms, suggest, msg: ok ? `Richtig! (${Math.round(sim * 100)} % Übereinstimmung)` : `Deine Antwort: „${esc(val) || '–'}“ (${Math.round(sim * 100)} %)` });
    if (card.ar) Speech.auto(card.ar);
  };
}

function exSpeak(ctx) {
  const { card } = ctx;
  $('#ex').innerHTML = `<div class="ex-tag">${EX_LABEL.speak}</div>
    <div class="prompt"><div class="q-label">Sprich diesen Satz</div><div class="q-emoji">${card.e || ''}</div><div class="q-main">${esc(card.de)}</div>
      <div class="q-row">${darijaHTML(card, true)}${audioBtn(card.ar)}</div></div>
    <div class="center mic-row">
      <button class="mic" id="mic" title="Aufnehmen"><span>🎙️</span></button>
    </div>
    <div class="center muted small">Erst anhören (🔊), dann aufs Mikro tippen und sprechen.</div>
    <div id="micRes"></div>
    <div class="center"><button class="link" id="noMic">Kann gerade nicht sprechen</button></div>`;
  $('#mic').onclick = () => runMic(ctx, $('#micRes'), true);
  $('#noMic').onclick = () => { S.noSpeak = true; showRating(ctx, { suggest: null, msg: 'Ohne Sprechen – bewerte, wie gut du den Satz kanntest.' }); };
  keyHandler = e => { if (e.key === ' ') { e.preventDefault(); Speech.speak(card.ar); } };
}

async function runMic(ctx, out, rateAfter) {
  const { card } = ctx;
  const mic = $('#mic') || $('#tryMic');
  if (mic.classList.contains('rec')) return;
  Speech.stop();
  mic.classList.add('rec');
  out.innerHTML = `<div class="center listening">Ich höre zu … <span class="dots"><i></i><i></i><i></i></span></div>`;
  const res = await Speech.listen();
  mic.classList.remove('rec');
  ctx.bestScore = ctx.bestScore || 0;
  let html = '', suggest = null, sc = null;
  if (res.alternatives.length) {
    const p = pronunciationScore(card.ar, res.alternatives);
    sc = p.score; ctx.bestScore = Math.max(ctx.bestScore, sc);
    const verdict = sc >= 90 ? 'Hervorragend! 🌟' : sc >= 70 ? 'Gut verständlich 👍' : sc >= 45 ? 'Fast – nochmal? 🙂' : 'Das wurde nicht erkannt 🤔';
    suggest = ctx.bestScore >= 90 ? 4 : ctx.bestScore >= 70 ? 3 : ctx.bestScore >= 45 ? 2 : 1;
    html = `<div class="mic-result">
      <div class="score-ring" style="--p:${sc}"><span>${sc}</span></div>
      <div><div class="verdict">${verdict}</div>
      <div class="muted small">Erkannt: <span dir="rtl" lang="ar" class="ar-inline">${esc(p.text)}</span></div>
      <div class="muted small">Ziel: <span dir="rtl" lang="ar" class="ar-inline">${esc(card.ar)}</span></div></div></div>`;
  } else {
    const why = micError(res.error);
    html = `<div class="mic-result"><div class="verdict small">${why}</div></div>`;
  }
  html += compareRow(res.audio, card.ar);
  html += `<div class="center muted small">Tippe nochmal aufs Mikro für einen weiteren Versuch.</div>`;
  out.innerHTML = html;
  if (rateAfter) showRating(ctx, { suggest, sc: ctx.bestScore || null, msg: sc != null ? `Bester Versuch: ${ctx.bestScore} %` : 'Bewerte selbst, wie gut es geklappt hat.', keepEx: true });
  else if (sc != null) ctx.introScore = ctx.bestScore;
}

function showRating(ctx, info) {
  const { card } = ctx;
  ctx.revealed = true;
  ctx.info = info;
  const ok = info.ok;
  const verdict = info.msg || (ok === true ? 'Richtig! ✓' : ok === false ? 'Nicht ganz – so ist es richtig:' : '');
  const showFace = !info.noFace;
  $('#reveal').innerHTML = `<div class="answer ${ok === true ? 'good' : ok === false ? 'bad' : ''}">
    ${verdict ? `<div class="verdict">${verdict}</div>` : ''}
    ${showFace ? cardFace(card) : ''}
    <div class="rate-q">${info.title || 'Wie gut hast du die Aufgabe gemeistert?'}</div>
    <div class="rate-row">${RATINGS.map(R => `<button class="rate ${R.cls} ${info.suggest === R.r ? 'suggested' : ''}" data-r="${R.r}">
      <b>${R.label}</b><small>${fmtWhen(previewDue(card.id, R.r))}</small><span class="kbd">${R.key}</span></button>`).join('')}</div>
    ${info.suggest ? `<div class="muted small center">Vorschlag markiert – du entscheidest.</div>` : ''}
  </div>`;
  $$('.rate').forEach(b => b.onclick = () => rate(ctx, +b.dataset.r));
  if ($('#segVid')) $('.rate-row').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); // Bild sichtbar lassen
  else if (ctx.ex !== 'speak') $(info.noFace ? '#sol' : '#reveal').scrollIntoView({ behavior: 'smooth', block: 'start' });
  const prev = keyHandler;
  keyHandler = e => {
    if (/^[1-4]$/.test(e.key)) rate(ctx, +e.key);
    else if (e.key === ' ') { e.preventDefault(); if ($('#segAgain')) $('#segAgain').click(); else if (card.ar) Speech.speak(card.ar); }
    else if (prev && ctx.ex === 'speak') prev(e);
  };
}

function rate(ctx, r) {
  if (ctx.rateOverride) return ctx.rateOverride(r);
  if (ctx.rated) return;
  ctx.rated = true;
  const { card, ex } = ctx;
  const ms = ctx.info?.ms || performance.now() - ctx.t0;
  const sc = ctx.bestScore;
  const lvlBefore = levelInfo().level;
  recordReview(card.id, r, ex, ms, sc ? { sc } : {});
  const gained = XP_BY_RATING[r] + (r >= 3 ? Math.min(5, S.combo) : 0);
  S.combo = r >= 3 ? S.combo + 1 : 0;
  S.maxCombo = Math.max(S.maxCombo, S.combo);
  STATE.xp += gained; S.xp += gained; saveState();
  S.results.push({ id: card.id, r, ex });
  floatXP(`+${gained} XP`);
  if (r === 1 && (S.repeats[card.id] || 0) < 2) {
    S.repeats[card.id] = (S.repeats[card.id] || 0) + 1;
    S.queue.splice(Math.min(S.queue.length, S.i + 4), 0, card);
  }
  const lvl = levelInfo().level;
  if (lvl > lvlBefore) { toast(`🎉 Level ${lvl} erreicht: <b>${levelName(lvl)}</b>`); confetti(60); }
  checkAchievements().forEach(a => toast(`${a.icon} Erfolg freigeschaltet: <b>${a.name}</b>`, 4000));
  updateTopbar();
  S.i++;
  nextEx();
}

function finishSession() {
  keyHandler = null;
  const res = S.results;
  const good = res.filter(x => x.r >= 3).length;
  const acc = res.length ? Math.round(good / res.length * 100) : 0;
  const mins = Math.max(1, Math.round((Date.now() - S.start) / 60000));
  const hard = [...new Set(res.filter(x => x.r <= 2).map(x => x.id))].map(cardById).filter(Boolean);
  const dist = [1, 2, 3, 4].map(r => res.filter(x => x.r === r).length);
  if (res.length) confetti(acc >= 80 ? 120 : 50);
  main().innerHTML = `<div class="finish">
    <div class="finish-emoji">${acc >= 80 ? '🏆' : acc >= 50 ? '💪' : '🌱'}</div>
    <h1>${acc >= 80 ? 'Mzyan bzzaf!' : acc >= 50 ? 'Gut gemacht!' : 'Dranbleiben – wakha?'}</h1>
    <div class="kpis">
      <div class="kpi"><b>${res.length}</b><span>Aufgaben</span></div>
      <div class="kpi"><b>${acc} %</b><span>Gut / Leicht</span></div>
      <div class="kpi"><b>+${S.xp}</b><span>XP</span></div>
      <div class="kpi"><b>${S.maxCombo}</b><span>beste Serie</span></div>
      <div class="kpi"><b>${mins}</b><span>Minuten</span></div>
    </div>
    <div class="dist">${RATINGS.map((R, i) => `<div class="dist-item"><span class="dot ${R.cls}"></span>${R.label}: <b>${dist[i]}</b></div>`).join('')}</div>
    ${hard.length ? `<h3>Das kommt bald wieder:</h3><ul class="hard-list">${hard.map(c => `<li>${c.e || ''} <b>${esc(c.lat)}</b> – ${esc(c.de)} ${audioBtn(c.ar)}</li>`).join('')}</ul>` : ''}
    <div class="finish-btns">
      <button class="btn primary" id="again">Weiter lernen</button>
      <button class="btn" id="home">Zur Übersicht</button>
    </div>
  </div>`;
  const mode = S.mode, opts = S.opts;
  $('#again').onclick = () => startSession(mode === 'ids' ? 'weak' : mode, opts);
  $('#home').onclick = () => showView('home');
  updateTopbar();
}

// ---------- Szenen (Dialoge) ----------
let D = null;
function startDialog(sid) {
  D = { sid, d: DIALOGS[sid], i: 0, correct: 0, showDe: false };
  showView('dialog');
  renderDialogStep();
}
function npcLine(step) { return typeof step.npc === 'string' ? cardById(step.npc) : step.npc; }

function renderDialogStep() {
  const { d } = D;
  if (D.i >= d.steps.length) return finishDialog();
  const step = d.steps[D.i];
  const reply = cardById(step.reply);
  const npc = step.npc ? npcLine(step) : null;
  const opts = shuffle([reply, ...distractors(reply, 2)]);
  const ctx = { card: reply, ex: 'dialog', t0: performance.now(), revealed: false };
  const micOk = STATE.settings.speak && Speech.canRecognize() && !!reply.ar;
  main().innerHTML = `<div class="dlg">
    <div class="sess-top">
      <button class="icon-btn" id="quit" title="Beenden">✕</button>
      <div class="progress"><div style="width:${D.i / d.steps.length * 100}%"></div></div>
      <div class="combo">${D.i + 1}/${d.steps.length}</div>
    </div>
    <h2 class="dlg-title">${esc(d.title)}</h2>
    <div class="stage">
      ${sceneSVG(d.scene)}
      ${npc ? `<div class="bubble npc"><div class="who">${esc(d.npcName)}</div>${darijaHTML(npc)}<div class="de ${D.showDe ? '' : 'hidden'}">${esc(npc.de)}</div>
        <div class="bubble-btns">${audioBtn(npc.ar)}<button class="icon-btn" id="tr" title="Übersetzung">DE</button></div></div>` : ''}
      ${step.sit ? `<div class="sit">🎬 ${esc(step.sit)}</div>` : ''}
      <div class="bubble me hidden" id="meBubble"></div>
    </div>
    <div class="say-box"><div class="q-label">Du möchtest sagen:</div><div class="q-main">„${esc(reply.de)}“</div></div>
    <div class="recall-btns" id="dlgBtns">
      ${micOk ? `<button class="btn" id="sayIt">🎙️ Laut sagen</button>` : ''}
      <button class="btn primary" id="showSol">Lösung zeigen <span class="kbd light">Leertaste</span></button>
    </div>
    <div class="center" id="hintRow"><button class="link" id="hintOpts">Ich komm nicht drauf – Auswahl zeigen</button></div>
    <div class="options dar hidden" id="dlgOpts">${opts.map((o, i) => `<button class="opt" data-id="${o.id}"><span class="kbd">${i + 1}</span>${darijaHTML(o)}</button>`).join('')}</div>
    <div id="micRes"></div>
    <div id="reveal"></div>
  </div>`;
  if (npc && npc.ar) setTimeout(() => Speech.auto(npc.ar), 350);
  $('#quit').onclick = () => showView('home');
  const tr = $('#tr');
  if (tr) tr.onclick = () => { D.showDe = !D.showDe; $('.bubble.npc .de').classList.toggle('hidden', !D.showDe); };

  // Lösung aufdecken: Sprechblase "Du", Ton, Bewertung
  const reveal = info => {
    if (ctx.revealed) return;
    $('#dlgBtns').classList.add('hidden'); $('#hintRow').classList.add('hidden');
    const me = $('#meBubble');
    me.innerHTML = `<div class="who">Du</div>${darijaHTML(reply)}`;
    me.classList.remove('hidden');
    Speech.auto(reply.ar);
    showRating(ctx, { ms: performance.now() - ctx.t0, ...info });
  };
  $('#showSol').onclick = () => reveal({ suggest: null });
  $('#hintOpts').onclick = () => { ctx.usedHint = true; $('#dlgOpts').classList.remove('hidden'); $('#hintRow').classList.add('hidden'); };
  const choose = btn => {
    if (ctx.revealed) return;
    const ok = btn.dataset.id === reply.id;
    $$('.opt').forEach(b => { b.disabled = true; if (b.dataset.id === reply.id) b.classList.add('correct'); });
    if (!ok) btn.classList.add('wrong');
    reveal({ ok, suggest: ok ? 2 : 1, msg: ok ? 'Richtig – mit Hilfe der Auswahl.' : 'Nicht ganz – so wäre es richtig:' });
  };
  $$('.opt').forEach(b => b.onclick = () => choose(b));
  const say = $('#sayIt');
  if (say) say.onclick = async () => {
    say.disabled = true; say.textContent = '🎙️ Ich höre zu …'; say.classList.add('rec-on');
    const res = await Speech.listen();
    say.disabled = false; say.textContent = '🎙️ Laut sagen'; say.classList.remove('rec-on');
    if (!res.alternatives.length) {
      $('#micRes').innerHTML = `<div class="center muted small">${micError(res.error)} Nochmal sprechen oder „Lösung zeigen“.</div>`;
      return;
    }
    const p = pronunciationScore(reply.ar, res.alternatives);
    ctx.bestScore = p.score; ctx.ex = 'speak';
    $('#micRes').innerHTML = `<div class="mic-result"><div class="score-ring" style="--p:${p.score}"><span>${p.score}</span></div>
      <div class="muted small">Erkannt: <span dir="rtl" lang="ar" class="ar-inline">${esc(p.text)}</span></div></div>
      ${compareRow(res.audio, reply.ar)}`;
    const sg = p.score >= 90 ? 4 : p.score >= 70 ? 3 : p.score >= 45 ? 2 : 1;
    reveal({ suggest: ctx.usedHint ? Math.min(sg, 2) : sg, msg: `Deine Aussprache: ${p.score} %` });
  };
  keyHandler = e => {
    if (ctx.revealed) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal({ suggest: null }); }
    else if (/^[1-3]$/.test(e.key) && !$('#dlgOpts').classList.contains('hidden')) { const b = $$('.opt')[+e.key - 1]; if (b) choose(b); }
  };

  // Bewertung -> nächster Schritt
  ctx.rateOverride = r => {
    if (ctx.rated) return; ctx.rated = true;
    if (r >= 3) D.correct++;
    recordReview(reply.id, r, ctx.ex, ctx.info.ms, ctx.bestScore ? { sc: ctx.bestScore } : {});
    const gained = XP_BY_RATING[r]; STATE.xp += gained; saveState(); floatXP(`+${gained} XP`);
    checkAchievements().forEach(a => toast(`${a.icon} Erfolg freigeschaltet: <b>${a.name}</b>`, 4000));
    updateTopbar();
    setTimeout(() => { D.i++; renderDialogStep(); }, 250);
  };
}

function finishDialog() {
  const pct = Math.round(D.correct / D.d.steps.length * 100);
  const rec = STATE.dialogs[D.sid] || { runs: 0, best: 0 };
  rec.runs++; rec.best = Math.max(rec.best, pct); rec.last = Date.now();
  STATE.dialogs[D.sid] = rec; saveState();
  checkAchievements().forEach(a => toast(`${a.icon} Erfolg freigeschaltet: <b>${a.name}</b>`, 4000));
  if (pct === 100) confetti(120);
  main().innerHTML = `<div class="finish">
    <div class="finish-emoji">${pct === 100 ? '🎭' : '👏'}</div>
    <h1>${esc(D.d.title)}: ${pct} %</h1>
    <p class="muted">${D.correct} von ${D.d.steps.length} Antworten wusstest du gut oder leicht. Bestwert: ${rec.best} % · gespielt: ${rec.runs}×</p>
    <div class="finish-btns">
      <button class="btn primary" id="again">Nochmal spielen</button>
      <button class="btn" id="words">Wörter dieser Szene üben</button>
      <button class="btn" id="home">Zur Übersicht</button>
    </div></div>`;
  const sid = D.sid;
  $('#again').onclick = () => startDialog(sid);
  $('#words').onclick = () => startSession('ids', { ids: DIALOGS[sid].steps.map(s => s.reply) });
  $('#home').onclick = () => showView('home');
  updateTopbar();
}

// ---------- Wörterliste & eigene Karten ----------
let wordFilter = { q: '', s: 'all' };
function viewWords() {
  const scen = SCENARIOS.filter(s => s.id !== 'mine' || STATE.custom.length);
  main().innerHTML = `<h1>Wörter & Sätze</h1>
    <details class="panel" id="addPanel" >
      <summary>⭐ Einzelne eigene Karte hinzufügen</summary>
      <p class="muted small">Für Reels und Videos gibt es den eigenen Bereich 🎬 Reels – dort reicht der Link.</p>
      <form id="addForm" class="add-form">
        <label>Darija (Umschrift)*<input name="lat" required placeholder="z. B. fin ghadi?"></label>
        <label>Deutsch*<input name="de" required placeholder="z. B. Wohin gehst du?"></label>
        <label>Arabische Schrift (für Vorlesen & Aussprache-Check)<input name="ar" dir="rtl" placeholder="فين غادي؟"></label>
        <label>Bild (Emoji)<input name="e" maxlength="4" placeholder="🚶"></label>
        <label class="wide">Quelle (Link zum Reel / Video)<input name="src" type="url" placeholder="https://www.instagram.com/reel/…"></label>
        <label class="wide">Notiz<input name="note" placeholder="Wer sagt das wann?"></label>
        <button class="btn primary">Karte speichern</button>
      </form>
      <details class="sub"><summary>Viele auf einmal einfügen</summary>
        <p class="muted small">Eine Karte pro Zeile: <code>Umschrift ; Deutsch ; Arabisch ; Link</code> (Arabisch und Link optional)</p>
        <textarea id="bulk" rows="5" placeholder="safi ; Genug / fertig ; صافي&#10;daba ; jetzt ; دابا ; https://youtu.be/…"></textarea>
        <button class="btn" id="bulkBtn">Importieren</button>
      </details>
    </details>
    <div class="filters">
      <input id="wq" placeholder="Suchen (Deutsch oder Darija) …" value="${esc(wordFilter.q)}">
      <select id="ws"><option value="all">Alle Themen</option>${scen.map(s => `<option value="${s.id}" ${wordFilter.s === s.id ? 'selected' : ''}>${s.icon} ${esc(s.name)}</option>`).join('')}
        <option value="weak" ${wordFilter.s === 'weak' ? 'selected' : ''}>🎯 Nur schwache</option></select>
      <button class="btn primary" id="practiceSel">Auswahl üben</button>
    </div>
    <div id="wordList" class="word-list"></div>`;
  const render = () => {
    const q = wordFilter.q.toLowerCase();
    let list = allCards().filter(c => !c.scene && (wordFilter.s === 'all' || c.s === wordFilter.s || (wordFilter.s === 'weak' && STATE.cards[c.id]?.n && weakness(c.id) > 2)))
      .filter(c => !q || (c.de + ' ' + c.lat + ' ' + (c.ar || '')).toLowerCase().includes(q));
    if (wordFilter.s === 'weak') list.sort((a, b) => weakness(b.id) - weakness(a.id));
    $('#wordList').innerHTML = list.length ? list.map(c => {
      const st = STATE.cards[c.id], status = cardStatus(c.id);
      const avg = st && st.n ? (st.sum / st.n).toFixed(1) : '–';
      return `<div class="word">
        <div class="w-emoji">${c.e || '💬'}</div>
        <div class="w-main">${darijaHTML(c)}<div class="de">${esc(c.de)}</div></div>
        <div class="w-meta"><span class="badge ${status}">${status}</span>
          <span class="muted small" title="Ø Bewertung (1 = Nochmal … 4 = Leicht)">Ø ${avg}${st && st.n ? ` · ${st.n}×` : ''}</span>
          ${st && st.n ? `<span class="muted small">fällig: ${st.due <= Date.now() ? 'jetzt' : fmtWhen(st.due)}</span>` : ''}</div>
        <div class="w-btns">${audioBtn(c.ar)}${c.src ? `<a class="icon-btn" href="${esc(c.src)}" target="_blank" rel="noopener" title="Quelle">▶</a>` : ''}${c.custom ? `<button class="icon-btn" data-del="${c.id}" title="Löschen">🗑️</button>` : ''}</div>
      </div>`;
    }).join('') : '<p class="muted">Nichts gefunden.</p>';
    $$('[data-del]').forEach(b => b.onclick = () => {
      if (!confirm('Diese eigene Karte löschen?')) return;
      STATE.custom = STATE.custom.filter(c => c.id !== b.dataset.del); delete STATE.cards[b.dataset.del]; saveState(); render();
    });
    return list;
  };
  let current = render();
  $('#wq').oninput = e => { wordFilter.q = e.target.value; current = render(); };
  $('#ws').onchange = e => { wordFilter.s = e.target.value; current = render(); };
  $('#practiceSel').onclick = () => {
    if (!current.length) return;
    const pick = wordFilter.s === 'weak' ? current.slice(0, 15) : weightedPick(current, c => weakness(c.id), Math.min(15, current.length));
    startSession('ids', { ids: pick.map(c => c.id) });
  };
  $('#addForm').onsubmit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    addCustom(f); e.target.reset(); toast('⭐ Karte gespeichert'); viewWords();
  };
  $('#bulkBtn').onclick = () => {
    const lines = $('#bulk').value.split('\n').map(l => l.trim()).filter(Boolean);
    let n = 0;
    lines.forEach(l => {
      const [lat, de, ar, src] = l.split(/[;|\t]/).map(x => (x || '').trim());
      if (lat && de) { addCustom({ lat, de, ar, src }); n++; }
    });
    toast(`${n} Karten importiert`); viewWords();
  };
}
function addCustom(f) {
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  STATE.custom.push({ id, s: 'mine', lat: f.lat, de: f.de, ar: f.ar || '', e: f.e || '', src: f.src || '', note: f.note || '', reel: f.reel || '' });
  saveState(); checkAchievements();
  return id;
}

// ---------- Einstellungen ----------
function viewSettings() {
  const s = STATE.settings;
  main().innerHTML = `<h1>Einstellungen & Hilfe</h1>
    <section class="panel">
      <h3>Lernen</h3>
      <label class="row">Neue Sätze pro Tag <input type="number" id="sNew" min="0" max="50" value="${s.newPerDay}"></label>
      <label class="row">Tagesziel (Aufgaben) <input type="number" id="sGoal" min="5" max="200" value="${s.goal}"></label>
      <label class="row">Arabische Schrift anzeigen <input type="checkbox" id="sAr" ${s.showArabic ? 'checked' : ''}></label>
      <label class="row">Sprech-Übungen (Mikrofon) <input type="checkbox" id="sSpeak" ${s.speak ? 'checked' : ''}></label>
      <label class="row">Übungsart <select id="sMix">
        <option value="mixed" ${s.mix !== 'recall' ? 'selected' : ''}>Situation → überlegen → Lösung, mit etwas Abwechslung (Quiz, Hören, Schreiben)</option>
        <option value="recall" ${s.mix === 'recall' ? 'selected' : ''}>Nur Situation → überlegen → Lösung</option></select></label>
    </section>
    <section class="panel">
      <h3>Stimme & Mikrofon</h3>
      <label class="row">Browser-Stimme (nur für eigene Karten) <select id="sVoice">${Speech.voices.length ? Speech.voices.map(v => `<option ${Speech.voice() === v ? 'selected' : ''}>${esc(v.name)}</option>`).join('') : '<option>keine arabische Stimme gefunden</option>'}</select></label>
      <label class="row">Sprechtempo <input type="range" id="sRate" min="0.5" max="1.2" step="0.05" value="${s.rate}"></label>
      <div class="row-btns"><button class="btn" id="testVoice">🔊 Stimme testen</button><button class="btn" id="testMic">🎙️ Mikro testen</button></div>
      <p class="muted small">Einige Wörter sprechen echte Marokkaner, die übrigen Sätze eine Computerstimme (sie trifft Laute wie 3 nicht immer) – das funktioniert auf jedem Gerät, auch offline.
      Die Browser-Stimme wird nur für eigene Karten ohne Aufnahme benutzt; auf Android muss dafür eine arabische Stimme installiert sein (Einstellungen → Sprachausgabe).
      Die Aussprache-Prüfung nutzt die Spracherkennung des Browsers (Chrome/Edge, Internet nötig) mit marokkanischem Arabisch (ar-MA).
      Sie ist eine Hilfe, kein Urteil: Darija wird oft in der Schreibweise des Hocharabischen erkannt.</p>
      <div id="micTest"></div>
    </section>
    <section class="panel">
      <h3>Daten</h3>
      <p class="muted small">Dein Fortschritt wird nur hier im Browser gespeichert. Exportiere ihn ab und zu als Sicherung.</p>
      <div class="row-btns"><button class="btn" id="exp">⬇ Sicherung exportieren</button>
        <label class="btn">⬆ Sicherung importieren<input type="file" id="imp" accept=".json" hidden></label>
        <button class="btn danger" id="reset">Alles zurücksetzen</button></div>
    </section>
    <section class="panel help">
      <h3>So funktioniert’s</h3>
      <p><b>Selbstbewertung:</b> Nach jeder Aufgabe bewertest du dich: <span class="dot r1"></span>Nochmal · <span class="dot r2"></span>Schwer · <span class="dot r3"></span>Gut · <span class="dot r4"></span>Leicht.
      Die App schlägt eine Bewertung vor, du entscheidest. „Nochmal“ kommt in 10 Minuten und noch in derselben Lektion wieder, „Leicht“ erst nach Tagen oder Wochen.
      „Schwächen trainieren“ wählt Karten umso öfter, je schlechter du sie zuletzt bewertet hast.</p>
      <p><b>Umschrift:</b> 3 = ع (gepresster Kehllaut) · 7 = ح (gehauchtes h) · 9 = ق (tiefes k) · kh = ch wie in „Bach“ · gh = Zäpfchen-r · ch = sch.</p>
      <p><b>Tastatur:</b> 1–4 wählt Antworten bzw. Bewertungen, Leertaste spielt den Satz nochmal ab.</p>
      <p><b>Reels & YouTube:</b> Teile ein Video an „Darija“ oder füge den Link unter 🎬 Reels ein. Mehr ist nicht nötig. Wenn du den Text aus dem Video ergänzt, werden daraus zusätzlich Lernkarten.</p>
      <details><summary>Nachweise der Sprecheraufnahmen</summary><p class="small">Wikimedia Commons / Lingua Libre. Umgewandelt in MP3 von Commons, sonst unverändert.</p>
      <ul class="small">${REAL_CREDITS.map(c => `<li><a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.w)}</a> – ${esc(c.by)}, <a href="${c.lic === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by-sa/4.0/'}" target="_blank" rel="noopener">${esc(c.lic)}</a></li>`).join('')}</ul></details>
    </section>`;
  const upd = () => {
    s.newPerDay = +$('#sNew').value; s.goal = +$('#sGoal').value; s.showArabic = $('#sAr').checked;
    s.speak = $('#sSpeak').checked; s.rate = +$('#sRate').value; s.mix = $('#sMix').value;
    if (Speech.voices.length) s.voice = $('#sVoice').value;
    saveState();
  };
  $$('input, select', main()).forEach(i => { if (i.id !== 'imp') i.onchange = upd; });
  $('#testVoice').onclick = () => Speech.speak('السلام عليكم');
  $('#testMic').onclick = async () => {
    $('#micTest').innerHTML = '<p>Sag zum Beispiel „salam 3alikom“ …</p>';
    const r = await Speech.listen();
    $('#micTest').innerHTML = `<p>${r.alternatives.length ? 'Erkannt: <span dir="rtl" class="ar-inline">' + esc(r.alternatives[0]) + '</span>' : micError(r.error)}</p>${r.audio ? '<audio controls src="' + r.audio + '"></audio>' : ''}`;
  };
  $('#exp').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(STATE)], { type: 'application/json' }));
    a.download = `darija-sicherung-${dayKey()}.json`; a.click();
  };
  $('#imp').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data.cards) throw new Error('Format');
      localStorage.setItem(STORE_KEY, JSON.stringify(data)); STATE = loadState();
      toast('Sicherung geladen'); showView('home');
    } catch (err) { toast('Diese Datei ist keine gültige Sicherung.'); }
  };
  $('#reset').onclick = () => {
    if (!confirm('Wirklich den gesamten Fortschritt löschen? Das kann nicht rückgängig gemacht werden.')) return;
    indexedDB.deleteDatabase('darija-videos'); VideoStore.urls = {}; // auch eigene Videodateien
    STATE = defaultState(); saveState(); showView('home');
  };
}

// ---------- Teilen aus Instagram / YouTube (Android) ----------
// ---------- Installation als App ----------
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  if (currentView === 'home') viewHome();
});
window.addEventListener('appinstalled', () => { installPrompt = null; if (currentView === 'home') viewHome(); });
function isInstalled() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
function installBanner() {
  if (isInstalled() || location.hostname === 'localhost' && !installPrompt) return '';
  if (installPrompt) return `<section class="install-banner"><span>📲 Hol dir Darija Dyali als App aufs Handy – mit Icon, Vollbild und Teilen aus Instagram.</span>
    <button class="btn primary" id="installBtn">Installieren</button></section>`;
  if (!/Android|iPhone|iPad/i.test(navigator.userAgent)) return '';
  return `<section class="install-banner"><span>📲 <b>Als App installieren:</b> Öffne diese Seite direkt in <b>Chrome</b> (nicht aus einer anderen App heraus), tippe oben rechts auf <b>⋮</b> und dann auf <b>„Zum Startbildschirm hinzufügen“</b> → <b>„Installieren“</b>.</span></section>`;
}
function shortUrl(u) {
  try { const x = new URL(u); return x.hostname.replace('www.', '') + x.pathname.replace(/\/$/, ''); } catch (e) { return u; }
}
function handleShare() {
  const p = new URLSearchParams(location.search);
  const raw = [p.get('url'), p.get('text'), p.get('title')].filter(Boolean).join(' ');
  if (!raw) return false;
  history.replaceState(null, '', location.pathname);
  const url = cleanReelUrl(raw);
  const title = raw.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!url) { toast('In dem geteilten Inhalt war kein Link.'); return false; }
  const { reel, isNew } = addReel(url, title);
  showView('reels');
  viewReel(reel.id);
  toast(isNew ? '🎬 Reel gespeichert – fertig.' : 'Dieses Reel hast du schon.');
  return true;
}

// ---------- Start ----------
window.addEventListener('DOMContentLoaded', () => {
  Speech.init();
  $$('#nav button').forEach(b => b.onclick = () => showView(b.dataset.view));
  $('#brand').onclick = () => showView('home');
  if (!handleShare()) showView('home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
  // Stimmen laden asynchron – Einstellungen ggf. neu zeichnen
  setTimeout(() => { if (currentView === 'settings') viewSettings(); }, 800);
});
