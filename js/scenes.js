// Illustrierte Alltagsszenen als SVG (400 x 240)
'use strict';

function svgPerson(x, y, o = {}) {
  const skin = o.skin || '#c98b5e', robe = o.robe || '#2a6f97', hair = o.hair || '#2b1d14';
  let s = `<g class="person ${o.cls || ''}">`;
  // Körper / Djellaba
  s += `<path d="M${x - 30} ${y} Q${x - 26} ${y - 52} ${x - 18} ${y - 66} Q${x} ${y - 74} ${x + 18} ${y - 66} Q${x + 26} ${y - 52} ${x + 30} ${y} Z" fill="${robe}"/>`;
  s += `<path d="M${x} ${y - 68} L${x} ${y - 4}" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="3 4"/>`;
  if (o.coat) s += `<path d="M${x - 30} ${y} Q${x - 26} ${y - 52} ${x - 18} ${y - 66} L${x - 6} ${y - 66} L${x - 4} ${y} Z M${x + 30} ${y} Q${x + 26} ${y - 52} ${x + 18} ${y - 66} L${x + 6} ${y - 66} L${x + 4} ${y} Z" fill="#f4f4f4"/>`;
  if (o.hijab) s += `<circle cx="${x}" cy="${y - 88}" r="23" fill="${o.hijab}"/><path d="M${x - 22} ${y - 82} Q${x} ${y - 56} ${x + 22} ${y - 82} L${x + 18} ${y - 64} L${x - 18} ${y - 64} Z" fill="${o.hijab}"/>`;
  // Kopf
  s += `<circle cx="${x}" cy="${y - 88}" r="17" fill="${skin}"/>`;
  if (!o.hijab) s += `<path d="M${x - 17} ${y - 90} Q${x - 16} ${y - 108} ${x} ${y - 106} Q${x + 16} ${y - 108} ${x + 17} ${y - 90} Q${x + 10} ${y - 100} ${x} ${y - 99} Q${x - 10} ${y - 100} ${x - 17} ${y - 90} Z" fill="${hair}"/>`;
  if (o.beard) s += `<path d="M${x - 15} ${y - 86} Q${x} ${y - 62} ${x + 15} ${y - 86} Q${x} ${y - 74} ${x - 15} ${y - 86} Z" fill="${hair}"/>`;
  s += `<circle cx="${x - 6}" cy="${y - 90}" r="2" fill="#1d1d1d"/><circle cx="${x + 6}" cy="${y - 90}" r="2" fill="#1d1d1d"/>`;
  s += `<path d="M${x - 6} ${y - 81} Q${x} ${y - 76} ${x + 6} ${y - 81}" stroke="#5a2d1a" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  if (o.hat === 'fez') s += `<path d="M${x - 11} ${y - 103} L${x - 9} ${y - 118} L${x + 9} ${y - 118} L${x + 11} ${y - 103} Z" fill="#b3261e"/><path d="M${x + 2} ${y - 118} q6 4 5 14" stroke="#1d1d1d" stroke-width="1.5" fill="none"/>`;
  if (o.hat === 'chef') s += `<rect x="${x - 13}" y="${y - 112}" width="26" height="10" fill="#fff"/><circle cx="${x - 8}" cy="${y - 116}" r="8" fill="#fff"/><circle cx="${x + 8}" cy="${y - 116}" r="8" fill="#fff"/><circle cx="${x}" cy="${y - 121}" r="9" fill="#fff"/>`;
  if (o.hat === 'cap') s += `<path d="M${x - 17} ${y - 96} Q${x} ${y - 116} ${x + 17} ${y - 96} Z" fill="#264653"/><rect x="${x}" y="${y - 98}" width="22" height="4" rx="2" fill="#264653"/>`;
  if (o.label) s += `<rect x="${x - 18}" y="${y + 4}" width="36" height="16" rx="8" fill="rgba(0,0,0,.55)"/><text x="${x}" y="${y + 16}" text-anchor="middle" font-size="10" fill="#fff" font-family="system-ui">${o.label}</text>`;
  return s + '</g>';
}

function zelligeStrip(y, h) {
  let s = `<rect x="0" y="${y}" width="400" height="${h}" fill="#1f5f8b"/>`;
  for (let i = 0; i < 400; i += 20) {
    s += `<path d="M${i + 10} ${y + 2} L${i + 18} ${y + h / 2} L${i + 10} ${y + h - 2} L${i + 2} ${y + h / 2} Z" fill="${i % 40 ? '#f2c14e' : '#2a9d8f'}"/>`;
    s += `<circle cx="${i + 10}" cy="${y + h / 2}" r="2.5" fill="#fff"/>`;
  }
  return s;
}

function archWindow(x, y, w, h, fill) {
  return `<path d="M${x} ${y + h} L${x} ${y + w / 2} Q${x} ${y} ${x + w / 2} ${y - w * 0.2} Q${x + w} ${y} ${x + w} ${y + w / 2} L${x + w} ${y + h} Z" fill="${fill}"/>`;
}

const SCENES = {
  cafe() {
    let s = `<rect width="400" height="240" fill="#f3e3c3"/>`;
    s += archWindow(150, 30, 100, 110, '#8ecae6') + `<circle cx="200" cy="80" r="18" fill="#ffd166"/>`;
    s += archWindow(150, 30, 100, 110, 'none').replace('fill="none"', 'fill="none" stroke="#b5651d" stroke-width="6"');
    s += zelligeStrip(150, 24);
    s += `<rect x="0" y="174" width="400" height="66" fill="#d9a066"/>`;
    s += svgPerson(80, 200, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(320, 200, { hat: 'fez', robe: '#fdfcdc', skin: '#b07850', label: 'Kellner' });
    // Tisch mit Teekanne und Gläsern
    s += `<rect x="150" y="170" width="100" height="10" rx="4" fill="#7f4f24"/><rect x="195" y="180" width="10" height="45" fill="#7f4f24"/>`;
    s += `<path d="M178 168 Q176 146 192 144 Q208 146 206 168 Z" fill="#c0c0c0"/><path d="M206 156 Q220 150 222 140" stroke="#c0c0c0" stroke-width="4" fill="none"/><circle cx="192" cy="141" r="4" fill="#a0a0a0"/>`;
    s += `<rect x="222" y="152" width="10" height="16" rx="2" fill="#7fb069" opacity=".85"/><rect x="236" y="152" width="10" height="16" rx="2" fill="#7fb069" opacity=".85"/>`;
    s += `<rect x="300" y="122" width="44" height="5" rx="2" fill="#c0c0c0"/>`;
    return s;
  },
  souk() {
    let s = `<rect width="400" height="240" fill="#f6d7a7"/>`;
    for (let i = 0; i < 400; i += 40) s += `<rect x="${i}" y="0" width="20" height="50" fill="#e76f51"/><rect x="${i + 20}" y="0" width="20" height="50" fill="#fff3e0"/>`;
    s += `<path d="M0 50 ${Array.from({ length: 21 }, (_, i) => `Q${i * 20 + 10} 62 ${i * 20 + 20} 50`).join(' ')} L400 50 Z" fill="#e76f51"/>`;
    // Laternen
    [[60, '#f4a261'], [130, '#2a9d8f'], [270, '#e9c46a'], [340, '#e76f51']].forEach(([x, c]) => {
      s += `<line x1="${x}" y1="50" x2="${x}" y2="70" stroke="#6b4226" stroke-width="2"/><path d="M${x - 10} 70 L${x + 10} 70 L${x + 6} 95 L${x - 6} 95 Z" fill="${c}"/><circle cx="${x}" cy="82" r="4" fill="#fff8b0"/>`;
    });
    // Stand mit Gewürzpyramiden
    s += `<rect x="130" y="150" width="140" height="70" fill="#8d5524"/>`;
    [['#d62828', 150], ['#f77f00', 185], ['#fcbf49', 220], ['#6a994e', 255]].forEach(([c, x]) => {
      s += `<path d="M${x - 15} 150 L${x} 118 L${x + 15} 150 Z" fill="${c}"/>`;
    });
    s += svgPerson(70, 215, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(325, 215, { robe: '#a3b18a', beard: true, hat: 'cap', label: 'Händler' });
    return s;
  },
  taxi() {
    let s = `<rect width="400" height="240" fill="#a8dadc"/><circle cx="340" cy="40" r="22" fill="#ffd166"/>`;
    s += `<rect x="0" y="120" width="400" height="60" fill="#e9c46a"/>`;
    for (let i = 10; i < 400; i += 70) s += `<rect x="${i}" y="70" width="50" height="50" fill="#f4a261"/><rect x="${i + 18}" y="88" width="14" height="32" rx="7" fill="#264653"/>`;
    s += `<rect x="0" y="180" width="400" height="60" fill="#555"/>`;
    for (let i = 0; i < 400; i += 50) s += `<rect x="${i}" y="208" width="28" height="4" fill="#fff"/>`;
    // Palme
    s += `<rect x="40" y="70" width="8" height="110" fill="#8d5524"/>` + ['M44 70 q-30 -10 -40 10', 'M44 70 q30 -12 40 8', 'M44 70 q-12 -28 -32 -30', 'M44 70 q12 -28 32 -30'].map(d => `<path d="${d}" stroke="#2d6a4f" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('');
    // Petit Taxi (rot, wie in Casablanca)
    s += `<path d="M140 200 L140 165 Q145 150 165 148 L190 125 L290 125 L315 148 Q338 152 340 168 L340 200 Z" fill="#d62828"/>`;
    s += `<path d="M198 131 L240 131 L240 150 L180 150 Z" fill="#cfe8ef"/><path d="M246 131 L286 131 L304 150 L246 150 Z" fill="#cfe8ef"/>`;
    s += `<rect x="225" y="114" width="30" height="11" rx="3" fill="#fff"/><text x="240" y="123" font-size="8" text-anchor="middle" fill="#d62828" font-family="system-ui" font-weight="bold">TAXI</text>`;
    s += `<circle cx="180" cy="202" r="16" fill="#222"/><circle cx="180" cy="202" r="6" fill="#999"/><circle cx="300" cy="202" r="16" fill="#222"/><circle cx="300" cy="202" r="6" fill="#999"/>`;
    // Fahrer im Fenster
    s += `<circle cx="272" cy="141" r="8" fill="#b07850"/><path d="M264 139 Q272 128 280 139 Z" fill="#2b1d14"/>`;
    s += `<rect x="232" y="217" width="76" height="16" rx="8" fill="rgba(0,0,0,.55)"/><text x="270" y="229" text-anchor="middle" font-size="10" fill="#fff" font-family="system-ui">Fahrer</text>`;
    s += svgPerson(95, 215, { label: 'Du', robe: '#6d597a' });
    return s;
  },
  restaurant() {
    let s = `<rect width="400" height="240" fill="#5c2a3a"/>`;
    for (let i = 0; i < 400; i += 50) s += `<path d="M${i} 0 L${i + 25} 30 L${i + 50} 0" fill="#7a3b4f"/>`;
    [[90, '#ffd166'], [200, '#f4a261'], [310, '#ffd166']].forEach(([x, c]) => {
      s += `<line x1="${x}" y1="0" x2="${x}" y2="40" stroke="#c9a227" stroke-width="2"/><path d="M${x - 14} 40 L${x + 14} 40 L${x + 8} 72 L${x - 8} 72 Z" fill="#c9a227"/><circle cx="${x}" cy="56" r="7" fill="${c}" opacity=".9"/>`;
    });
    s += zelligeStrip(150, 20);
    s += `<rect x="0" y="170" width="400" height="70" fill="#3d1f2a"/>`;
    // Tisch mit Tajine
    s += `<ellipse cx="200" cy="178" rx="70" ry="12" fill="#8d5524"/><rect x="194" y="182" width="12" height="45" fill="#8d5524"/>`;
    s += `<ellipse cx="200" cy="168" rx="40" ry="7" fill="#c1440e"/><path d="M168 167 Q200 100 232 167 Z" fill="#e76f51"/><circle cx="200" cy="118" r="6" fill="#c1440e"/>`;
    s += `<path d="M190 110 q-6 -10 2 -18 M206 108 q6 -10 -2 -20" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none"/>`;
    s += svgPerson(70, 210, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(330, 210, { hat: 'chef', robe: '#fdfcdc', coat: true, skin: '#a0673f', beard: true, label: 'Koch' });
    return s;
  },
  street() {
    let s = `<rect width="400" height="240" fill="#bde0fe"/>`;
    // Minarett
    s += `<rect x="300" y="20" width="44" height="150" fill="#d4a373"/><rect x="310" y="2" width="24" height="20" fill="#d4a373"/><circle cx="322" cy="-2" r="5" fill="#c9a227"/>`;
    for (let y = 40; y < 160; y += 36) s += archWindow(314, y, 16, 20, '#7f5539');
    s += `<rect x="296" y="26" width="52" height="5" fill="#2a9d8f"/>`;
    // Häuser
    s += `<rect x="0" y="80" width="120" height="100" fill="#e9c46a"/><rect x="120" y="100" width="100" height="80" fill="#f4a261"/>`;
    s += archWindow(30, 115, 24, 30, '#264653') + archWindow(70, 115, 24, 30, '#264653') + archWindow(150, 130, 40, 50, '#1f5f8b');
    s += `<rect x="0" y="180" width="400" height="60" fill="#ddb892"/>`;
    // Wegweiser
    s += `<rect x="250" y="110" width="6" height="80" fill="#6b4226"/>`;
    s += `<path d="M226 112 L282 112 L292 121 L282 130 L226 130 Z" fill="#2a9d8f"/><text x="256" y="125" font-size="9" text-anchor="middle" fill="#fff" font-family="system-ui">Médina</text>`;
    s += `<path d="M280 136 L224 136 L214 145 L224 154 L280 154 Z" fill="#e76f51"/><text x="250" y="149" font-size="9" text-anchor="middle" fill="#fff" font-family="system-ui">Hammam</text>`;
    s += svgPerson(80, 220, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(190, 220, { robe: '#8d99ae', hair: '#555', beard: true, label: 'Passant' });
    return s;
  },
  greet() {
    let s = `<rect width="400" height="240" fill="#fdf0d5"/>`;
    s += archWindow(20, 40, 90, 140, '#f6bd60') + archWindow(290, 40, 90, 140, '#f6bd60');
    s += archWindow(32, 58, 66, 122, '#84a59d') + archWindow(302, 58, 66, 122, '#84a59d');
    s += `<rect x="0" y="180" width="400" height="60" fill="#e5989b"/>`;
    for (let i = 0; i < 400; i += 30) s += `<rect x="${i}" y="180" width="15" height="15" fill="#b5838d" opacity=".5"/><rect x="${i + 15}" y="195" width="15" height="15" fill="#b5838d" opacity=".5"/>`;
    // Brunnen
    s += `<ellipse cx="200" cy="186" rx="50" ry="10" fill="#1f5f8b"/><rect x="150" y="170" width="100" height="16" fill="#2a9d8f"/><ellipse cx="200" cy="170" rx="50" ry="9" fill="#8ecae6"/>`;
    s += `<rect x="196" y="140" width="8" height="30" fill="#2a9d8f"/><path d="M200 138 q-14 6 -18 26 M200 138 q14 6 18 26" stroke="#8ecae6" stroke-width="3" fill="none"/>`;
    // Pflanzen
    s += `<path d="M135 180 q-5 -30 -20 -40 M135 180 q0 -35 5 -45 M135 180 q8 -25 22 -32" stroke="#2d6a4f" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="125" y="175" width="20" height="18" fill="#bc6c25"/>`;
    s += svgPerson(80, 215, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(320, 215, { hijab: '#e76f51', robe: '#2a9d8f', skin: '#d4a07a', label: 'Amina' });
    return s;
  },
  pharmacy() {
    let s = `<rect width="400" height="240" fill="#edf6f9"/>`;
    s += `<rect x="150" y="14" width="100" height="40" rx="6" fill="#fff" stroke="#2d6a4f" stroke-width="2"/><rect x="190" y="20" width="20" height="28" fill="#2d6a4f"/><rect x="182" y="27" width="36" height="14" fill="#2d6a4f"/>`;
    for (let y = 70; y < 160; y += 30) {
      s += `<rect x="20" y="${y + 22}" width="360" height="5" fill="#b08968"/>`;
      for (let x = 30; x < 370; x += 26) s += `<rect x="${x}" y="${y + 6}" width="16" height="16" rx="3" fill="${['#ffafcc', '#a2d2ff', '#cdb4db', '#bde0fe', '#caffbf'][(x + y) % 5]}"/>`;
    }
    s += `<rect x="0" y="175" width="400" height="65" fill="#83c5be"/>`;
    s += `<rect x="200" y="160" width="190" height="40" fill="#fff" stroke="#2d6a4f" stroke-width="2"/>`;
    s += svgPerson(80, 220, { label: 'Du', robe: '#6d597a' });
    s += svgPerson(300, 205, { hijab: '#264653', coat: true, robe: '#e0e0e0', skin: '#c68b59', label: 'Apothekerin' });
    return s;
  },
};

function sceneSVG(name, cls = '') {
  const f = SCENES[name] || SCENES.greet;
  return `<svg class="scene ${cls}" viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Szene">${f()}</svg>`;
}
