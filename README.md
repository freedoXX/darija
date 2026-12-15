# Darija Dyali – Marokkanisch lernen

## Online / Handy
https://freedoxx.github.io/darija/ – auf dem Handy in Chrome öffnen → Menü ⋮ → „Zum Startbildschirm hinzufügen“ / „App installieren“.
Danach erscheint „Darija“ im Teilen-Menü von Instagram und YouTube (Android).

## Lokal starten
Doppelklick auf `start.bat` → öffnet http://localhost:8765 (braucht Python, ist installiert).
Am besten in **Microsoft Edge** öffnen: Dort gibt es marokkanische Stimmen (ar-MA) und Spracherkennung.
Die Spracherkennung braucht Internet. Der lokale Server ist nötig, damit der Browser das Mikrofon freigibt.

## Was drin ist
- ~110 Alltagssätze in 10 Themen (Begrüßung, Café, Souk, Taxi, Restaurant, Weg, Zahlen, Smalltalk, Notfall)
- 7 gezeichnete Szenen zum Durchspielen (Antwort anklicken oder ins Mikro sprechen)
- Übungen: Neu kennenlernen, Übersetzen, Verstehen, Bild-Quiz, Hören, Schreiben, Aussprache
- Nach jeder Aufgabe: Selbstbewertung Nochmal / Schwer / Gut / Leicht → bestimmt, wann die Karte wiederkommt
- Statistik: Serie, Level, Kalender, Bewertungen pro Tag, Vorschau, Aussprache-Verlauf, schwierigste Sätze, Erfolge
- Bereich „Reels“: Link genügt; Sätze aus dem Video optional, Werbung abschneidbar (YouTube oder eigene Videodatei)
- Einzelne eigene Karten auf der Seite „Wörter“, auch als Liste importierbar
- Einige Wörter von echten Sprechern (Wikimedia Commons / Lingua Libre, CC0 und CC BY-SA 4.0, Nachweise unter Einstellungen)

Fortschritt liegt im Browser (localStorage). Sicherung unter Einstellungen → exportieren.

## Ton
Alle arabischen Texte aus `js/data.js` haben fertige Aufnahmen in `audio/` (Stimme ar-MA-JamalNeural).
Nach neuen Sätzen: `py tools/make_audio.py` ausführen (braucht `py -m pip install --user edge-tts`), dann committen.

## Dateien
- `js/data.js` – alle Sätze und Szenen-Dialoge (hier neue Inhalte ergänzen)
- `js/srs.js` – Wiederholungsplan, XP, Erfolge
- `js/speech.js` – Vorlesen, Spracherkennung, Ausspracheprüfung
- `js/app.js` – Oberfläche und Übungen · `js/stats.js` – Statistik · `js/scenes.js` – Bilder
