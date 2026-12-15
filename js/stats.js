// Statistikseite – handgebaute SVG-Diagramme mit Hover-Tooltips
'use strict';

const C = {
  r1: '#dc3c3d', r2: '#fbb315', r3: '#257de0', r4: '#008a17',
  seq: ['#eef4fc', '#b6d5f8', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'],
  status: { neu: '#e7e7e7', lernend: '#84b9f3', jung: '#338ced', gemeistert: '#1757ac' },
  grid: '#e7e7e7', axis: '#c2c2c2', ink2: '#666666', bar: '#257de0', line: '#257de0',
};

function topRounded(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x} ${y + h} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h} Z`;
}
function rightRounded(x, y, w, h, r = 4) {
  if (w <= 0) return '';
  r = Math.min(r, h / 2, w);
  return `M${x} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x} ${y + h} Z`;
}
function niceMax(v) { if (v <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 2) / 2 * p; }
const fmtDate = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const wd = t => new Date(t).toLocaleDateString('de-DE', { weekday: 'short' });

function legend(items) {
  return `<div class="legend">${items.map(([label, color]) => `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`;
}

// Gestapelte Balken: Übungen pro Tag (30 Tage) nach Bewertung
function chartDaily() {
  const days = 30, t0 = dayStart() - (days - 1) * DAY;
  const rows = Array.from({ length: days }, (_, i) => ({ t: t0 + i * DAY, c: [0, 0, 0, 0] }));
  STATE.log.forEach(l => { const i = Math.floor((dayStart(l.t) - t0) / DAY); if (i >= 0 && i < days) rows[i].c[l.r - 1]++; });
  const W = 640, H = 200, pl = 30, pb = 22, pt = 8, iw = W - pl - 6, ih = H - pb - pt;
  const max = niceMax(Math.max(1, ...rows.map(r => r.c.reduce((a, b) => a + b, 0))));
  const bw = iw / days;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Übungen pro Tag">`;
  [0, 0.5, 1].forEach(f => { const y = pt + ih - f * ih; s += `<line x1="${pl}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="${f ? C.grid : C.axis}"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" class="tick">${Math.round(max * f)}</text>`; });
  rows.forEach((r, i) => {
    const x = pl + i * bw + 1, w = bw - 2;
    let y = pt + ih;
    const tot = r.c.reduce((a, b) => a + b, 0);
    const top = r.c.map((v, k) => v ? k : -1).filter(k => k >= 0).pop();
    r.c.forEach((v, k) => {
      if (!v) return;
      const h = v / max * ih;
      y -= h;
      const hh = Math.max(0, h - (k === top ? 0 : 2)); // 2px Fuge zwischen Segmenten
      s += k === top ? `<path d="${topRounded(x, y, w, hh)}" fill="${C['r' + (k + 1)]}"/>` : `<rect x="${x}" y="${y + 2}" width="${w}" height="${hh}" fill="${C['r' + (k + 1)]}"/>`;
    });
    const tip = `<b>${wd(r.t)}, ${fmtDate(r.t)}</b><br>${tot} Aufgaben<br>${RATINGS.map((R, k) => `${R.label}: ${r.c[k]}`).join(' · ')}`;
    s += `<rect x="${pl + i * bw}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(tip)}"/>`;
    if (i % 5 === 4 || i === days - 1) s += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle" class="tick">${i === days - 1 ? 'heute' : fmtDate(r.t)}</text>`;
  });
  return s + '</svg>' + legend(RATINGS.map(R => [R.label, C[R.cls]]));
}

// Aktivitäts-Kalender (20 Wochen)
function chartHeatmap() {
  const weeks = 20, cell = 14, gap = 3;
  const counts = {};
  STATE.log.forEach(l => { const k = dayKey(l.t); counts[k] = (counts[k] || 0) + 1; });
  const today = new Date(dayStart());
  const dow = (today.getDay() + 6) % 7; // Montag = 0
  const start = dayStart() - (dow + (weeks - 1) * 7) * DAY;
  const max = Math.max(1, ...Object.values(counts));
  const W = 30 + weeks * (cell + gap), H = 7 * (cell + gap) + 20;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart heat" role="img" aria-label="Lernkalender">`;
  ['Mo', '', 'Mi', '', 'Fr', '', 'So'].forEach((d, i) => d && (s += `<text x="0" y="${20 + i * (cell + gap) + 11}" class="tick">${d}</text>`));
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const t = start + (w * 7 + d) * DAY;
    if (t > dayStart()) continue;
    const m = new Date(t).getMonth();
    if (d === 0 && m !== lastMonth) { s += `<text x="${30 + w * (cell + gap)}" y="10" class="tick">${new Date(t).toLocaleDateString('de-DE', { month: 'short' })}</text>`; lastMonth = m; }
    const n = counts[dayKey(t)] || 0;
    const step = n ? 1 + Math.min(4, Math.floor(Math.sqrt(n / max) * 4.999)) : 0; // Wurzel-Skala: ein Rekordtag überstrahlt nicht alles
    s += `<rect x="${30 + w * (cell + gap)}" y="${20 + d * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="${C.seq[step]}" ${!n ? 'stroke="#e2e2e2"' : ''} data-tip="<b>${wd(t)}, ${fmtDate(t)}</b><br>${n} Aufgaben"/>`;
  }
  s += '</svg>';
  return s + `<div class="legend">weniger ${C.seq.slice(0, 6).map(c => `<i class="sq" style="background:${c}"></i>`).join('')} mehr</div>`;
}

// Vorschau: fällige Karten in den nächsten 14 Tagen
function chartForecast() {
  const days = 14, t0 = dayStart();
  const cnt = Array(days).fill(0);
  Object.values(STATE.cards).forEach(st => {
    if (!st.n) return;
    const i = Math.max(0, Math.floor((dayStart(st.due) - t0) / DAY));
    if (i < days) cnt[i]++;
  });
  const W = 640, H = 170, pl = 30, pb = 22, pt = 14, iw = W - pl - 6, ih = H - pb - pt;
  const max = niceMax(Math.max(1, ...cnt)), bw = iw / days;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Fällige Karten">`;
  [0, 0.5, 1].forEach(f => { const y = pt + ih - f * ih; s += `<line x1="${pl}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="${f ? C.grid : C.axis}"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" class="tick">${Math.round(max * f)}</text>`; });
  cnt.forEach((v, i) => {
    const h = v / max * ih, x = pl + i * bw + 3, w = bw - 6, t = t0 + i * DAY;
    s += `<path d="${topRounded(x, pt + ih - h, w, h)}" fill="${C.bar}"/>`;
    if (v && (v === Math.max(...cnt) || i === 0)) s += `<text x="${x + w / 2}" y="${pt + ih - h - 4}" text-anchor="middle" class="tick strong">${v}</text>`;
    s += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle" class="tick">${i === 0 ? 'heute' : i === 1 ? 'morgen' : wd(t)}</text>`;
    s += `<rect x="${pl + i * bw}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="<b>${i === 0 ? 'Heute (inkl. überfällig)' : wd(t) + ', ' + fmtDate(t)}</b><br>${v} Karten fällig"/>`;
  });
  return s + '</svg>';
}

// Horizontale Balken (eine Reihe)
function hbars(rows, { fmt = v => v + ' %', max = 100, color = C.bar } = {}) {
  const rowH = 26, W = 420, lw = 160, H = rows.length * rowH + 4, iw = W - lw - 46;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">`;
  rows.forEach((r, i) => {
    const y = i * rowH + 4, w = Math.max(0, r.v / max * iw);
    s += `<text x="${lw - 8}" y="${y + 15}" text-anchor="end" class="lbl">${esc(r.label)}</text>`;
    s += `<rect x="${lw}" y="${y + 3}" width="${iw}" height="16" rx="4" fill="#f1f1f1"/>`;
    if (w > 0) s += `<path d="${rightRounded(lw, y + 3, w, 16)}" fill="${r.color || color}"/>`;
    s += `<text x="${lw + w + 6}" y="${y + 15}" class="tick strong">${r.na ? '–' : fmt(r.v)}</text>`;
    s += `<rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent" data-tip="${esc(r.tip || `<b>${r.label}</b><br>${fmt(r.v)}`)}"/>`;
  });
  return s + '</svg>';
}

// Kartenstatus als segmentierter Balken
function chartStatus() {
  const order = ['neu', 'lernend', 'jung', 'gemeistert'];
  const cnt = Object.fromEntries(order.map(k => [k, 0]));
  allCards().forEach(c => cnt[cardStatus(c.id)]++);
  const total = allCards().length, W = 640, H = 34;
  let x = 0, s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Kartenstatus">`;
  order.forEach(k => {
    const w = cnt[k] / total * W;
    if (w <= 0) return;
    s += `<rect x="${x}" y="2" width="${Math.max(0, w - 2)}" height="30" rx="4" fill="${C.status[k]}" data-tip="<b>${k}</b><br>${cnt[k]} von ${total} Karten"/>`;
    if (w > 46) s += `<text x="${x + w / 2}" y="22" text-anchor="middle" class="seg-lbl" fill="${k === 'neu' || k === 'lernend' ? '#191919' : '#fff'}" pointer-events="none">${cnt[k]}</text>`;
    x += w;
  });
  return s + '</svg>' + legend(order.map(k => [`${k} (${cnt[k]})`, C.status[k]])) +
    `<p class="muted small">lernend: Abstand unter 3 Tagen · jung: unter 3 Wochen · gemeistert: 3 Wochen und mehr</p>`;
}

// Aussprache-Verlauf
function chartPron() {
  const pts = STATE.log.filter(l => l.sc).slice(-40);
  if (pts.length < 2) return `<p class="muted">Noch zu wenige Sprech-Übungen. Probier „🎙️ Aussprache“ auf der Startseite.</p>`;
  const W = 640, H = 180, pl = 30, pr = 10, pt = 10, pb = 22, iw = W - pl - pr, ih = H - pt - pb;
  const X = i => pl + (pts.length === 1 ? iw / 2 : i / (pts.length - 1) * iw), Y = v => pt + ih - v / 100 * ih;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Aussprache-Werte">`;
  [0, 50, 100].forEach(v => s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? C.grid : C.axis}"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" class="tick">${v}</text>`);
  // gleitender Durchschnitt (5)
  const avg = pts.map((_, i) => { const w = pts.slice(Math.max(0, i - 4), i + 1); return w.reduce((a, p) => a + p.sc, 0) / w.length; });
  s += `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.sc)}`).join(' ')}" fill="none" stroke="#b6d5f8" stroke-width="2"/>`;
  s += `<path d="${avg.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ')}" fill="none" stroke="${C.line}" stroke-width="2.5" stroke-linejoin="round"/>`;
  pts.forEach((p, i) => {
    const c = cardById(p.id);
    s += `<circle cx="${X(i)}" cy="${Y(p.sc)}" r="4" fill="${C.line}" stroke="#fff" stroke-width="2"/>`;
    s += `<circle cx="${X(i)}" cy="${Y(p.sc)}" r="12" fill="transparent" data-tip="<b>${esc(c ? c.lat : p.id)}</b><br>${p.sc} % · ${fmtDate(p.t)}"/>`;
  });
  s += `<text x="${W - pr}" y="${Y(avg[avg.length - 1]) - 8}" text-anchor="end" class="tick strong">Ø ${Math.round(avg[avg.length - 1])}</text>`;
  return s + '</svg>' + legend([['Einzelversuch', '#b6d5f8'], ['Gleitender Ø (5)', C.line]]);
}

function viewStats() {
  const log = STATE.log;
  const t7 = Date.now() - 7 * DAY;
  const last7 = log.filter(l => l.t >= t7);
  const acc7 = last7.length ? Math.round(last7.filter(l => l.r >= 3).length / last7.length * 100) : null;
  const learned = allCards().filter(c => STATE.cards[c.id]?.n).length;
  const mastered = allCards().filter(c => cardStatus(c.id) === 'gemeistert').length;
  const pron = log.filter(l => l.sc);
  const pronAvg = pron.length ? Math.round(pron.slice(-20).reduce((a, l) => a + l.sc, 0) / Math.min(20, pron.length)) : null;
  const minutes = Math.round(log.reduce((a, l) => a + Math.min(l.ms || 0, 120000), 0) / 60000);
  const li = levelInfo();

  if (!log.length) {
    main().innerHTML = `<h1>Statistik</h1><div class="panel empty"><div class="finish-emoji">📊</div><p>Noch keine Daten – starte deine erste Lektion, dann füllt sich diese Seite.</p><button class="btn primary" id="go">▶ Tägliche Lektion</button></div>`;
    $('#go').onclick = () => startSession('daily');
    return;
  }

  // Trefferquote je Übungstyp
  const exRows = Object.keys(EX_LABEL).filter(k => k !== 'intro').map(k => {
    const l = log.filter(x => x.ex === k);
    return { label: EX_LABEL[k], v: l.length ? Math.round(l.filter(x => x.r >= 3).length / l.length * 100) : 0, na: !l.length, tip: `<b>${EX_LABEL[k]}</b><br>${l.length} Aufgaben, davon ${l.filter(x => x.r >= 3).length} mit Gut/Leicht` };
  }).filter(r => !r.na);

  const scRows = SCENARIOS.filter(s => allCards().some(c => c.s === s.id)).map(s => ({ label: `${s.icon} ${s.name}`, v: Math.round(scenarioMastery(s.id) * 100) }));

  // Schwierigste Karten
  const hard = allCards().filter(c => STATE.cards[c.id]?.n).sort((a, b) => weakness(b.id) - weakness(a.id)).slice(0, 10);

  main().innerHTML = `<h1>Statistik</h1>
    <section class="kpis wide">
      <div class="kpi"><b>🔥 ${streak()}</b><span>Tage Serie (Rekord ${bestStreak()})</span></div>
      <div class="kpi"><b>${li.level}</b><span>Level · ${STATE.xp} XP</span></div>
      <div class="kpi"><b>${learned}</b><span>von ${allCards().length} Sätzen gesehen</span></div>
      <div class="kpi"><b>${mastered}</b><span>gemeistert</span></div>
      <div class="kpi"><b>${acc7 == null ? '–' : acc7 + ' %'}</b><span>Gut/Leicht (7 Tage)</span></div>
      <div class="kpi"><b>${pronAvg == null ? '–' : pronAvg + ' %'}</b><span>Ø Aussprache (letzte 20)</span></div>
      <div class="kpi"><b>${log.length}</b><span>Aufgaben gesamt</span></div>
      <div class="kpi"><b>${minutes}</b><span>Minuten gelernt</span></div>
    </section>

    <div class="grid2">
      <section class="panel"><h3>Lernkalender</h3>${chartHeatmap()}</section>
      <section class="panel"><h3>Kartenstatus</h3>${chartStatus()}</section>
    </div>
    <section class="panel"><h3>Aufgaben pro Tag & deine Bewertungen (30 Tage)</h3>${chartDaily()}</section>
    <div class="grid2">
      <section class="panel"><h3>Fällig in den nächsten 14 Tagen</h3>${chartForecast()}</section>
      <section class="panel"><h3>Aussprache-Verlauf</h3>${chartPron()}</section>
    </div>
    <div class="grid2">
      <section class="panel"><h3>Beherrschung je Situation</h3>${hbars(scRows)}</section>
      <section class="panel"><h3>Gut/Leicht-Quote je Übungstyp</h3>${exRows.length ? hbars(exRows) : '<p class="muted">Noch keine Daten.</p>'}</section>
    </div>
    <section class="panel">
      <div class="section-head"><h3>Deine schwierigsten Sätze</h3><button class="btn primary" id="trainHard">🎯 Genau diese üben</button></div>
      <table class="tbl"><thead><tr><th></th><th>Darija</th><th>Deutsch</th><th>Ø Bewertung</th><th>Nochmal</th><th>Letzte Bewertungen</th><th></th></tr></thead>
      <tbody>${hard.map(c => { const st = STATE.cards[c.id]; return `<tr><td>${c.e || ''}</td><td><b>${esc(c.lat)}</b></td><td>${esc(c.de)}</td><td class="num">${(st.sum / st.n).toFixed(1)}</td><td class="num">${st.lapses}</td>
        <td>${st.recent.map(r => `<span class="dot ${'r' + r}" title="${RATINGS[r - 1].label}"></span>`).join('')}</td><td>${audioBtn(c.ar)}</td></tr>`; }).join('')}</tbody></table>
    </section>
    <section class="panel"><h3>Erfolge (${Object.keys(STATE.achievements).length}/${ACHIEVEMENTS.length})</h3>
      <div class="achievements">${ACHIEVEMENTS.map(a => `<div class="ach ${STATE.achievements[a.id] ? 'got' : ''}" title="${esc(a.desc)}"><div class="ach-icon">${a.icon}</div><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div>`).join('')}</div>
    </section>`;
  $('#trainHard').onclick = () => startSession('ids', { ids: hard.map(c => c.id) });
}

// Tooltip
(function () {
  let tip;
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-tip]');
    if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
    if (!el) { tip.style.opacity = 0; return; }
    tip.innerHTML = el.getAttribute('data-tip');
    tip.style.opacity = 1;
  });
  document.addEventListener('mousemove', e => {
    if (!tip || tip.style.opacity === '0') return;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 10, e.clientX + 14);
    tip.style.left = x + 'px'; tip.style.top = (e.clientY + 16) + 'px';
  });
})();
