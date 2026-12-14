@echo off
rem Startet die Darija-App mit einem kleinen lokalen Webserver (noetig fuer Mikrofon/Spracherkennung)
cd /d "%~dp0"
start "" http://localhost:8765/
py -m http.server 8765
