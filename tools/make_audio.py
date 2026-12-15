"""Erzeugt Audiodateien (marokkanische Stimme) für alle arabischen Texte in js/data.js.

Aufruf (im Projektordner):  py tools/make_audio.py
Bereits vorhandene Dateien werden übersprungen – nach neuen Sätzen einfach erneut ausführen.
Benötigt: py -m pip install --user edge-tts
"""
import asyncio, hashlib, json, re, sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
VOICE = 'ar-MA-JamalNeural'
RATE = '-10%'

def clean(t):
    return t.replace('…', ' ').strip()

# Die Stimme liest diese Wörter sonst hocharabisch (langes A bzw. zusätzliche Vokale).
# Nur für das Vorlesen: Schreibweise mit Vokalzeichen, wie es auf Darija klingt.
SPOKEN = {'عافاك': 'عْفَاك', 'بغيتي': 'بْغِيتِي', 'بغيت': 'بْغِيت'}

def spoken(t):
    t = clean(t)
    for a, b in SPOKEN.items():
        t = re.sub(rf'(?<!\w){a}(?!\w)', b, t)
    return t

def key(t):
    return hashlib.sha1(clean(t).encode('utf-8')).hexdigest()[:12]

async def main():
    src = (ROOT / 'js' / 'data.js').read_text(encoding='utf-8')
    texts = sorted({s for s in re.findall(r"'([^'\n]*[؀-ۿ][^'\n]*)'", src)})
    out = ROOT / 'audio'
    out.mkdir(exist_ok=True)
    sem = asyncio.Semaphore(4)
    mapping, made = {}, 0

    async def one(t):
        nonlocal made
        f = out / f'{key(spoken(t))}.mp3'
        mapping[clean(t)] = f'audio/{f.name}'
        if f.exists() and f.stat().st_size > 0:
            return
        async with sem:
            for attempt in range(3):
                try:
                    await edge_tts.Communicate(spoken(t), VOICE, rate=RATE).save(str(f))
                    made += 1
                    return
                except Exception as e:
                    print('Fehler, neuer Versuch:', t, e, file=sys.stderr)
                    await asyncio.sleep(2)

    await asyncio.gather(*(one(t) for t in texts))
    used = {v.split('/')[1] for v in mapping.values()}
    for old in out.glob('*.mp3'):
        if old.name not in used:
            old.unlink()
    js = '// Automatisch erzeugt von tools/make_audio.py – nicht von Hand ändern\n'
    js += 'const AUDIO_MAP = ' + json.dumps(dict(sorted(mapping.items())), ensure_ascii=False, indent=0) + ';\n'
    (ROOT / 'js' / 'audio-map.js').write_text(js, encoding='utf-8')
    print(f'{len(texts)} Texte, {made} neu erzeugt')

asyncio.run(main())
