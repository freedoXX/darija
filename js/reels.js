// Reels & Videos: Ein Reel ist eine eigene Übung. Nur der Link ist nötig, Sätze sind freiwillig.
'use strict';

const REEL_KINDS = {
  story: { icon: '🎭', name: 'Alltagsgeschichte', tip: 'Schau die Szene an und achte erst nur auf den Ton. Worum geht es? Dann nochmal mit Text: Sprich die Sätze der Personen nach.' },
  words: { icon: '📝', name: 'Vokabelliste', tip: 'Halte nach jedem Wort kurz an: Übersetzung verdecken, selbst überlegen, dann laut nachsprechen.' },
  qa: { icon: '👩‍🏫', name: 'Lehrer fragt', tip: 'Halte nach jeder Frage an und antworte laut, bevor im Video die Antwort kommt.' },
};
const reelKind = r => REEL_KINDS[r.kind] || REEL_KINDS.story;
const reelTitle = r => r.title || `${reelKind(r).name} vom ${fmtDate(r.t)}`;
const reelCards = id => allCards().filter(c => c.reel === id);
const hasArabic = s => /[ء-ي]/.test(s || '');

// Nur http(s); Tracking-Anhängsel entfernen, damit dasselbe Reel nicht doppelt gespeichert wird
function cleanReelUrl(raw) {
  const m = (raw || '').match(/https?:\/\/\S+/);
  if (!m) return '';
  try {
    const u = new URL(m[0]);
    if (/(^|\.)instagram\.com$/.test(u.hostname)) u.search = '';
    ['igsh', 'igshid', 'si', 'feature', 'utm_source', 'utm_medium'].forEach(k => u.searchParams.delete(k));
    u.hash = '';
    return u.href;
  } catch (e) { return ''; }
}
// Adresse zum Einbetten in der App, falls möglich
function reelEmbed(url) {
  try {
    const u = new URL(url);
    let m;
    if (/(^|\.)instagram\.com$/.test(u.hostname) && (m = u.pathname.match(/\/(reels?|p|tv)\/([\w-]+)/)) && !/\/share\//.test(u.pathname)) return `https://www.instagram.com/${m[1] === 'p' ? 'p' : 'reel'}/${m[2]}/embed/`;
    if (u.hostname === 'youtu.be') m = u.pathname.match(/^\/([\w-]{11})/);
    else if (/(^|\.)youtube\.com$/.test(u.hostname)) m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/) || ('v=' + u.searchParams.get('v')).match(/^v=([\w-]{11})$/);
    else return '';
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : '';
  } catch (e) { return ''; }
}

function addReel(url, title = '', kind = '') {
  const known = STATE.reels.find(r => r.url === url);
  if (known) return { reel: known, isNew: false };
  const reel = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), url, title, kind, t: Date.now() };
  STATE.reels.unshift(reel); saveState(); checkAchievements();
  return { reel, isNew: true };
}

// "Darija ; Übersetzung" pro Zeile – oder ohne Trennzeichen abwechselnd: Darija, darunter Übersetzung
function parseReelText(text) {
  const lines = text.split('\n').map(l => l.replace(/^\s*(\d+[.)]|[-•*])\s+/, '').trim()).filter(Boolean);
  const split = l => l.split(/\s*[;|\t=→]\s*|\s+[–—-]\s+/).map(x => x.trim()).filter(Boolean);
  let rows = lines.map(split);
  if (!rows.some(r => r.length > 1)) {
    rows = [];
    for (let i = 0; i + 1 < lines.length; i += 2) rows.push([lines[i], lines[i + 1]]);
  }
  return rows.map(f => {
    const ar = f.find(hasArabic) || '', rest = f.filter(x => x !== ar);
    return rest.length > 1 ? { lat: rest[0], de: rest[1], ar } : { lat: ar, de: rest[0] || '', ar };
  }).filter(p => p.lat && p.de);
}
function saveReelLines(reel, pairs) {
  const old = reelCards(reel.id), keep = new Set();
  pairs.forEach(p => {
    const same = STATE.custom.find(c => c.reel === reel.id && c.lat === p.lat && !keep.has(c.id));
    if (same) { same.de = p.de; same.ar = p.ar; keep.add(same.id); } // Lernstand behalten
    else keep.add(addCustom({ ...p, src: reel.url, reel: reel.id }));
  });
  removeCards(old.filter(c => !keep.has(c.id)).map(c => c.id));
}
function removeCards(ids) {
  STATE.custom = STATE.custom.filter(c => !ids.includes(c.id));
  ids.forEach(id => delete STATE.cards[id]);
  saveState();
}

// Ein Reel mit Sätzen wird Satz für Satz geübt, eins ohne Text als Ganzes
function reelQueue(r) { const c = reelCards(r.id); return c.length ? c : [reelAsCard(r)]; }
const reelIsNew = r => reelQueue(r).every(c => !STATE.cards[c.id]?.n);
const reelIsDue = r => reelQueue(r).some(c => { const st = STATE.cards[c.id]; return st?.n && st.due <= Date.now(); });

// ---------- Eigene Videodateien (bleiben nur auf diesem Gerät, in IndexedDB) ----------
const VideoStore = {
  urls: {},
  run(mode, fn) {
    return new Promise((res, rej) => {
      const o = indexedDB.open('darija-videos', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('v');
      o.onerror = () => rej(o.error);
      o.onsuccess = () => {
        const tx = o.result.transaction('v', mode), q = fn(tx.objectStore('v'));
        tx.oncomplete = () => { o.result.close(); res(q.result); };
        tx.onerror = tx.onabort = () => { o.result.close(); rej(tx.error); };
      };
    });
  },
  async put(id, file) { await this.run('readwrite', s => s.put(file, id)); this.forget(id); },
  async del(id) { await this.run('readwrite', s => s.delete(id)); this.forget(id); },
  forget(id) { if (this.urls[id]) URL.revokeObjectURL(this.urls[id]); delete this.urls[id]; },
  async url(id) {
    if (!this.urls[id]) { const b = await this.run('readonly', s => s.get(id)); if (b) this.urls[id] = URL.createObjectURL(b); }
    return this.urls[id] || '';
  },
};
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function parseTime(t) {
  const m = (t || '').trim().match(/^(?:(\d+):)?(\d{1,4})$/);
  return m ? (+m[1] || 0) * 60 + +m[2] : null;
}

// Spielt a..b ab und hält dann an. Wer selbst hinter das Ende spult, darf dort weiterschauen.
function limitVideo(v, range) {
  let last = 0;
  v.addEventListener('timeupdate', () => {
    const [a, b] = range(), t = v.currentTime;
    if (b && !v.paused && last < b && t >= b && t - last < 1.5) { v.pause(); v.currentTime = a || 0; }
    last = v.currentTime;
  });
}
// Abschnitt eines Satzes im Video: [Anfang, Ende] oder null
function cardSegment(card) {
  const r = card.reel && STATE.reels.find(x => x.id === card.reel);
  if (!r || !r.video || !card.v || card.v[0] == null) return null;
  const a = card.v[0];
  const next = reelCards(r.id).map(c => c.v && c.v[0]).filter(t => t != null && t > a).sort((x, y) => x - y)[0];
  let b = card.v[1] > a ? card.v[1] : next || a + 5;
  if (r.to > a) b = Math.min(b, r.to);
  return { reel: r, a, b };
}
const COVERS = { unten: 'unten', mitte: 'in der Mitte', oben: 'oben', ganz: 'ganzes Bild', aus: 'nicht verdecken' };
function segmentHTML(card) {
  const g = cardSegment(card);
  return g ? `<div class="seg"><video id="segVid" playsinline preload="auto"></video><div class="cover ${esc(g.reel.cover || 'unten')}" id="segCover"></div></div>` : '';
}
// Standbild zeigen; liefert Funktion, die aufdeckt und den Originalton abspielt
function wireSegment(card) {
  const g = cardSegment(card), v = $('#segVid');
  if (!g || !v) return null;
  limitVideo(v, () => [g.a, g.b]);
  VideoStore.url(g.reel.id).catch(() => '').then(u => {
    if (u) v.src = u; else $('.seg').innerHTML = '<p class="muted small center">Das Video liegt nicht auf diesem Gerät.</p>';
  });
  v.onloadedmetadata = () => { v.currentTime = g.a; };
  const play = () => { Speech.stop(); v.currentTime = g.a; return v.play(); };
  return () => {
    $('#segCover').classList.add('hidden');
    v.onclick = () => play().catch(() => { });
    if (!v.isConnected) { Speech.auto(card.ar); return; }
    play().catch(() => Speech.auto(card.ar));
  };
}

// ---------- Übersicht ----------
function viewReels() {
  const list = STATE.reels, due = list.filter(reelIsDue).length, fresh = list.filter(reelIsNew).length;
  main().innerHTML = `<h1>Reels & Videos</h1>
    <form id="reelForm" class="panel reel-form">
      <label>Link aus Instagram oder YouTube<input name="url" inputmode="url" required placeholder="https://www.instagram.com/reel/…"></label>
      <div class="chips">${Object.entries(REEL_KINDS).map(([k, v], i) => `<label class="chip"><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${v.icon} ${v.name}</span></label>`).join('')}</div>
      <button class="btn primary">Speichern</button>
      <p class="muted small">Mehr brauchst du nicht. Sätze aus dem Video kannst du später ergänzen.</p>
    </form>
    ${list.length ? `<div class="section-head"><p class="muted">${list.length} gespeichert · ${due} fällig · ${fresh} neu</p><div class="row-btns"><button class="btn primary" id="reelsGo">▶ Reels üben</button><button class="btn" id="reelsCopy">Links kopieren</button></div></div>` : ''}
    <div class="word-list">${list.map(r => {
      const n = reelCards(r.id).length;
      return `<div class="word reel-row" data-open="${r.id}" role="button" tabindex="0"><div class="w-emoji">${reelKind(r).icon}</div>
        <div class="w-main"><b>${esc(reelTitle(r))}</b><div class="muted small">${n ? n + (n === 1 ? ' Satz' : ' Sätze') : 'noch ohne Text'} ${r.video ? ' · 📱 Video' : ''} · ${reelIsDue(r) ? '<b>fällig</b>' : reelIsNew(r) ? 'neu' : 'gelernt'}</div></div><span class="muted">›</span></div>`;
    }).join('') || '<p class="muted">Noch keine Reels. Tippe in Instagram auf Teilen → „Darija“, oder füge oben einen Link ein.</p>'}</div>`;
  $('#reelForm').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), url = cleanReelUrl(f.get('url'));
    if (!url) { toast('Das ist kein gültiger Link. Er muss mit https:// beginnen.'); return; }
    const { reel, isNew } = addReel(url, '', f.get('kind'));
    toast(isNew ? '🎬 Reel gespeichert' : 'Dieses Reel hast du schon.');
    viewReel(reel.id);
  };
  $$('[data-open]').forEach(b => {
    b.onclick = () => viewReel(b.dataset.open);
    b.onkeydown = e => { if (e.key === 'Enter') viewReel(b.dataset.open); };
  });
  if (!list.length) return;
  $('#reelsGo').onclick = () => startSession('reels');
  $('#reelsCopy').onclick = async () => {
    const txt = list.map(r => r.url + (r.title ? ' – ' + r.title : '')).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Links kopiert'); } catch (e) { prompt('Zum Kopieren:', txt); }
  };
}

function reelPlayerHTML(r) {
  if (r.video) return '<div class="reel-player" id="reelFrame"><video id="reelVid" controls playsinline preload="metadata"></video></div>';
  const can = reelEmbed(r.url);
  return `<div class="reel-player"><div class="recall-btns">
    ${can ? '<button class="btn" id="reelHere">▶ Hier ansehen</button>' : ''}
    <a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">↗ ${/youtu/.test(r.url) ? 'In YouTube' : /instagram/.test(r.url) ? 'In Instagram' : 'Im Browser'} öffnen</a></div><div id="reelFrame"></div></div>`;
}
function wireReelPlayer(r) {
  const v = $('#reelVid');
  if (v) {
    limitVideo(v, () => [r.from, r.to]);
    v.onloadedmetadata = () => { if (r.from) v.currentTime = r.from; };
    VideoStore.url(r.id).catch(() => '').then(u => {
      if (u) v.src = u;
      else $('#reelFrame').innerHTML = `<p class="muted">Das Video liegt nicht auf diesem Gerät. <a href="${esc(r.url)}" target="_blank" rel="noopener">Original öffnen</a></p>`;
    });
  }
  const b = $('#reelHere');
  if (b) b.onclick = () => {
    Speech.stop(); b.classList.add('hidden');
    $('#reelFrame').innerHTML = `<iframe class="${/youtube/.test(reelEmbed(r.url)) && !/shorts/.test(r.url) ? 'wide' : ''}" src="${esc(reelEmbed(r.url) + (/youtu/.test(r.url) ? `?playsinline=1&rel=0${r.from ? `&start=${Math.floor(r.from)}` : ''}${r.to ? `&end=${Math.ceil(r.to)}` : ''}` : ''))}" title="Video" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  };
}

// ---------- Ein Reel ----------
function viewReel(id) {
  const r = STATE.reels.find(x => x.id === id);
  if (!r) return showView('reels');
  const cards = reelCards(id);
  main().innerHTML = `<button class="link" id="reelBack">← Alle Reels</button>
    <section class="panel">
      <label class="reel-title">Titel<input id="reelTitle" value="${esc(r.title)}" placeholder="${esc(reelTitle(r))}"></label>
      <div class="chips">${Object.entries(REEL_KINDS).map(([k, v]) => `<label class="chip"><input type="radio" name="kind" value="${k}" ${reelKind(r) === v ? 'checked' : ''}><span>${v.icon} ${v.name}</span></label>`).join('')}</div>
      ${reelPlayerHTML(r)}
      <div class="recall-btns"><button class="btn primary" id="reelTrain">▶ Reel üben</button>
</div>
      ${cards.length ? '<p class="muted small center">Übersetzung sehen → überlegen → drücken → Darija</p>' : '<p class="muted small center">Mit Text (unten) übst du Satz für Satz: Übersetzung sehen → überlegen → drücken → Darija.</p>'}
    </section>
    ${trimHTML(r)}
    <section class="panel">
      <h3>Text aus dem Video (freiwillig)</h3>
      <p class="muted small">Pro Zeile: <code>Darija ; Übersetzung</code>. Oder abwechselnd eine Zeile Darija, darunter die Übersetzung. Deutsch, Englisch und Französisch gehen alle. Arabische Schrift kannst du dahinter ergänzen.</p>
      <textarea id="reelText" rows="8" placeholder="fin ghadi? ; Where are you going?&#10;ghadi l-souk ; I'm going to the market">${esc(cards.map(c => [c.lat, c.de, c.ar !== c.lat && c.ar].filter(Boolean).join(' ; ')).join('\n'))}</textarea>
      <div id="reelPreview" class="muted small"></div>
      <button class="btn primary" id="reelSave">Text speichern</button>
    </section>
    ${segmentsHTML(r, cards)}
    <button class="btn danger" id="reelDel">Reel löschen</button>`;
  window.scrollTo(0, 0);
  wireReelPlayer(r);
  $('#reelBack').onclick = () => showView('reels');
  $('#reelTitle').onchange = e => { r.title = e.target.value.trim(); saveState(); };
  $$('[name=kind]').forEach(i => i.onchange = () => { r.kind = i.value; saveState(); });
  $('#reelTrain').onclick = () => startSession('reels', { ids: [id] });
  wireTrim(r); wireSegments(r, cards);
  const preview = () => {
    const p = parseReelText($('#reelText').value);
    $('#reelPreview').innerHTML = p.length ? `Erkannt: <b>${p.length}</b><ul>${p.map(x => `<li><b>${esc(x.lat)}</b> → ${esc(x.de)}</li>`).join('')}</ul>` : $('#reelText').value.trim() ? 'Noch kein Paar aus Darija und Übersetzung erkannt.' : '';
    return p;
  };
  $('#reelText').oninput = preview;
  $('#reelSave').onclick = () => {
    const p = preview(), gone = cards.length - p.length;
    if (!p.length && $('#reelText').value.trim()) { toast('Ich erkenne noch keine Paare aus Darija und Übersetzung.'); return; }
    if (gone > 0 && !confirm(`${gone} Karte(n) aus diesem Reel werden samt Lernstand entfernt. Fortfahren?`)) return;
    saveReelLines(r, p); toast(`${p.length} Sätze gespeichert – sie kommen jetzt auch in der täglichen Lektion.`); viewReel(id);
  };
  $('#reelDel').onclick = async () => {
    if (!confirm(`Dieses Reel${cards.length ? ` und seine ${cards.length} Karten` : ''} samt Lernstand löschen?`)) return;
    removeCards([id, ...cards.map(c => c.id)]);
    STATE.reels = STATE.reels.filter(x => x.id !== id); saveState();
    if (r.video) await VideoStore.del(id).catch(e => console.warn(e));
    showView('reels');
  };
}

// ---------- Zuschneiden ----------
function trimHTML(r) {
  const yt = /youtube/.test(reelEmbed(r.url)), can = r.video || yt;
  const range = `${fmtTime(r.from || 0)} bis ${r.to ? fmtTime(r.to) : 'Ende'}`;
  return `<section class="panel"><h3>✂️ Zuschneiden, z. B. Werbung am Ende</h3>
    ${r.video ? `<p class="muted small">Spiel das Video bis zur richtigen Stelle, halte an und drück den Knopf.</p>
      <div class="row-btns"><button class="btn" id="cutFrom">⇤ Beginnt hier</button><button class="btn" id="cutTo">✂️ Endet hier</button><button class="link" id="cutReset">Zurücksetzen</button></div>
      <p>Gezeigt wird: <b>${range}</b></p>` : yt ? `<div class="row-btns"><label>Von <input id="ytFrom" size="5" placeholder="0:00" value="${r.from ? fmtTime(r.from) : ''}"></label><label>Bis <input id="ytTo" size="5" placeholder="Ende" value="${r.to ? fmtTime(r.to) : ''}"></label><button class="btn" id="ytCut">Übernehmen</button></div>` : ''}
    ${can ? '' : '<p class="muted small">Über den Link spielt Instagram das Video selbst ab, dort kann die App nichts abschneiden. Mit einer Videodatei vom Handy geht es, zum Beispiel einer Bildschirmaufnahme.</p>'}
    <div class="row-btns"><label class="btn">📱 ${r.video ? 'Anderes Video wählen' : 'Videodatei vom Handy wählen'}<input type="file" id="vidFile" accept="video/*" hidden></label>
      ${r.video ? '<button class="btn" id="vidDel">Videodatei entfernen</button>' : ''}</div>
    <p class="muted small">Die Datei bleibt nur auf diesem Gerät. Sie ist nicht in der Sicherung enthalten.</p></section>`;
}
function wireTrim(r) {
  const v = $('#reelVid'), on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  const done = msg => { saveState(); toast(msg); viewReel(r.id); };
  on('#cutFrom', () => { if (r.to && v.currentTime >= r.to) return toast('Der Anfang muss vor dem Ende liegen.'); r.from = v.currentTime; done('Anfang gesetzt'); });
  on('#cutTo', () => { if (v.currentTime <= (r.from || 0)) return toast('Spiel das Video erst bis zu der Stelle, an der es enden soll.'); r.to = v.currentTime; done('✂️ Ende gesetzt'); });
  on('#cutReset', () => { delete r.from; delete r.to; done('Das ganze Video wird gezeigt'); });
  on('#ytCut', () => {
    const a = parseTime($('#ytFrom').value), b = parseTime($('#ytTo').value);
    if (($('#ytFrom').value.trim() && a == null) || ($('#ytTo').value.trim() && b == null)) return toast('Bitte Zeiten wie 0:45 eingeben.');
    if (b != null && b <= (a || 0)) return toast('Das Ende muss nach dem Anfang liegen.');
    r.from = a || 0; r.to = b || 0; done('✂️ Zugeschnitten');
  });
  on('#vidDel', async () => {
    if (!confirm('Videodatei aus der App entfernen? Text und Lernstand bleiben.')) return;
    await VideoStore.del(r.id).catch(e => console.warn(e));
    r.video = false; delete r.from; delete r.to; reelCardsRaw(r.id).forEach(c => delete c.v); done('Videodatei entfernt');
  });
  $('#vidFile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      await VideoStore.put(r.id, file);
      if (navigator.storage?.persist) navigator.storage.persist();
      r.video = true; delete r.from; delete r.to; reelCardsRaw(r.id).forEach(c => delete c.v); done('📱 Video gespeichert');
    } catch (err) { console.warn(err); toast('Das Video konnte nicht gespeichert werden. Ist noch genug Speicher frei?'); }
  };
}

// ---------- Originalton: Sätzen eine Stelle im Video geben ----------
const reelCardsRaw = id => STATE.custom.filter(c => c.reel === id); // Originale, nicht Kopien wie reelCards
function segmentsHTML(r, cards) {
  if (!r.video || !cards.length) return '';
  return `<section class="panel"><h3>🔊 Originalton pro Satz (freiwillig)</h3>
    <p class="muted small">Spiel das Video oben ab und drück beim passenden Satz „Beginnt jetzt“. Er endet, wo der nächste beginnt. Beim Üben siehst du dann das Standbild und hörst zur Lösung das Original.</p>
    <label class="row">Eingeblendeten Text im Bild verdecken <select id="segCoverSel">${Object.entries(COVERS).map(([k, n]) => `<option value="${k}" ${(r.cover || 'unten') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    ${cards.map(c => `<div class="seg-row"><div><b>${esc(c.lat)}</b><div class="muted small" data-segt="${c.id}">${segmentText(c)}</div></div>
      <button class="btn" data-sega="${c.id}">Beginnt jetzt</button><button class="btn" data-segb="${c.id}">Endet jetzt</button></div>`).join('')}</section>`;
}
const segmentText = c => (c.v && c.v[0] != null ? `ab ${fmtTime(c.v[0])}${c.v[1] ? ' bis ' + fmtTime(c.v[1]) : ''}` : 'noch keine Stelle');
function wireSegments(r) {
  const sel = $('#segCoverSel'); if (!sel) return;
  sel.onchange = () => { r.cover = sel.value; saveState(); };
  const set = (id, k) => {
    const c = STATE.custom.find(x => x.id === id), t = $('#reelVid').currentTime;
    if (k === 1 && !(c.v && c.v[0] != null && t > c.v[0])) return toast('Setz zuerst den Beginn.');
    c.v = k ? [c.v[0], t] : [t, null];
    saveState(); $(`[data-segt="${id}"]`).textContent = segmentText(c);
  };
  $$('[data-sega]').forEach(b => b.onclick = () => set(b.dataset.sega, 0));
  $$('[data-segb]').forEach(b => b.onclick = () => set(b.dataset.segb, 1));
}

// ---------- Übung für Reels ohne Text: ansehen und bewerten ----------
function exReel(ctx) {
  const r = STATE.reels.find(x => x.id === ctx.card.id), k = reelKind(r);
  $('#ex').innerHTML = `<div class="ex-tag">🎬 ${esc(k.name)}</div>
    <div class="prompt"><div class="q-emoji">${k.icon}</div><div class="q-main">${esc(reelTitle(r))}</div><p class="muted">${k.tip}</p></div>
    ${reelPlayerHTML(r)}<div id="sol"></div>
    <div class="recall-btns" id="recallBtns"><button class="btn primary" id="showSol">Angesehen – bewerten</button></div>`;
  wireReelPlayer(r);
  $('#showSol').onclick = () => {
    $('#recallBtns').classList.add('hidden');
    showRating(ctx, { ms: performance.now() - ctx.t0, suggest: null, noFace: true, title: r.kind === 'qa' ? 'Wie gut konntest du antworten?' : r.kind === 'words' ? 'Wie viele Wörter wusstest du?' : 'Wie gut hast du das Gespräch verstanden?' });
  };
}
