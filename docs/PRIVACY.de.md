# Datenschutz und Datenflüsse

English version: [PRIVACY.md](PRIVACY.md).

Diese Seite beschreibt technisch, was EmberDeck speichert und wohin es Verbindungen aufbaut. Sie ist keine rechtliche
Datenschutzerklärung.

## Grundsätze

- EmberDeck läuft lokal unter Windows. Es gibt keinen EmberDeck-Server, kein Konto, keine Telemetrie, keine
  Absturzberichte an Dritte und keine Werbung.
- Verbindungen nach außen entstehen durch Funktionen, die du einrichtest, durch Programme, die bereits installiert und
  angemeldet sind (Claude Code, Codex, Steam-Cover), durch die Latenzmessung des Netzwerks und durch die
  abschaltbare Update-Prüfung (Tabelle unten).
- Zugangsdaten liegen nie im Profil oder in Exporten und erscheinen nicht in Logs oder Diagnoseberichten.

## Was lokal gespeichert wird

Standardordner `%LOCALAPPDATA%\EmberDeck` (Testkopien: eigener Ordner über `--data-dir`).

| Datei / Ordner | Inhalt | Schutz |
| --- | --- | --- |
| `profile.json`, `backups\`, `profiles\` | Layouts, Darstellung, Shortcuts (Pfade, Argumente), Widget-Einstellungen, Sicherungen | Benutzerprofil (NTFS-Rechte des Kontos) |
| `home-assistant.json` | Adresse, gewählte Entitäten, Zustandsregeln | Benutzerprofil |
| `ha-token.bin` | Home-Assistant-Token, an die Adresse gebunden | Windows DPAPI (nur dieses Konto auf diesem PC) |
| Windows-Anmeldeinformationsverwaltung `EmberDeck/discord-id`, `discord-secret`, `discord-rpc-token`, `steamgriddb-key` | Discord-Anwendung und -Zugang, SteamGridDB-Schlüssel | Windows Credential Manager |
| `notifications.json` | Mitteilungsverlauf (Titel, Text, Quelle) | Benutzerprofil |
| `pending-requests.json` | Offene Freigaben von Codex/Claude mit der **genauen Aktion** (Befehle, Dateipfade), damit du weißt, was du freigibst; nach einem Neustart nur noch als veraltet sichtbar | Benutzerprofil, Klartext |
| `emberdeck.log` | Fehlertyp, Bereich, Zeit; keine Prompts, Befehle oder Zugangsdaten | Benutzerprofil |
| `updates\` | Installer, Prüfsummenliste und Signatur eines von dir gestarteten Updates; das nächste Update ersetzt sie | Benutzerprofil |
| `backgrounds\`, `backgrounds.json` | Kopien gewählter Hintergrundbilder/-videos, Pfad des Diashow-Ordners | Benutzerprofil |
| `artwork\`, `discord-icons\`, `media-last.json` | Spielcover, Discord-Symbole, zuletzt gespielte Medienquelle (Cache) | Benutzerprofil |
| `claude-bridge\`, `claude-hooks\`, `claude-limits-mcp.json` | Hook-Skripte und kurzlebige Plugin-Ordner für Claude Code | Benutzerprofil |
| `webview\` | Cache und Speicher der eingebetteten Oberfläche (WebView2) | Benutzerprofil |
| `taskbar-previous.txt` | Vorheriger Windows-Wert „Taskleiste auf allen Bildschirmen“ | Benutzerprofil |

Ist der Spiele-Launcher „Console“ installiert (Ordner `%LOCALAPPDATA%\io.local.consolelauncher`), liest EmberDeck
dessen Spielebibliothek und Artwork-Cache nur lesend und kann dessen in der Windows-Anmeldeinformationsverwaltung
hinterlegte Discord-Anwendung mitbenutzen, solange keine eigene eingetragen ist.

Agent-Sitzungen (Titel = Anfang der Aufgabe, Projektordner, gekürzte Ausgabe) liegen nur im Arbeitsspeicher.
Eine im Terminal gestartete Claude-Aufgabe wird kurz als `prompt-<id>.txt` abgelegt und vom Startskript sofort gelöscht.

Zusätzlich schreibt EmberDeck nur mit deiner Zustimmung außerhalb des Datenordners:

- `%USERPROFILE%\.claude\settings.json`: Hooks und Statuszeile für die Claude-Anzeige (KI-Center → Claude →
  „Lokales Claude anbinden“), vorher wird eine Sicherung `settings.json.emberdeck-<Zeit>.bak` angelegt. Abschalten entfernt nur EmberDecks Einträge.
- Windows-Autostart (`HKCU\…\Run`), wenn du ihn einschaltest.
- Installation für alle Benutzer: EmberDeck-Dienst (`EmberDeck CPU-Sensor`, LocalSystem). Er liest die CPU-Temperatur und
  zählt, solange EmberDeck danach fragt, die Bilder pro Sekunde laufender Programme (Grafik-Ereignisse von Windows). Er gibt
  nur Prozessnummern und Bildzahlen über eine lokale Verbindung an angemeldete Benutzer weiter; nichts verlässt den PC.

## Verbindungen nach außen

| Ziel | Wann | Was wird übertragen |
| --- | --- | --- |
| Deine Home-Assistant-Instanz (eingetragene Adresse) | Home Assistant verbunden | Token, Abfragen von Zuständen und Ereignissen, Umschalten von Entitäten. Bei `http://` unverschlüsselt im lokalen Netz (die Oberfläche weist darauf hin) |
| `1.1.1.1` (Cloudflare, ICMP-Ping) und dein Router | alle 5 Sekunden, nur solange ein Ping angezeigt wird (Netzwerk-Widget, Ping-Kachel der Gaming-Ansicht oder ein gebautes Widget mit Ping-Wert); sonst nie | ein Ping ohne Inhalt; misst Latenz und Paketverlust |
| `api.open-meteo.com`, `geocoding-api.open-meteo.com` | Wetter-Widget | gewählter Ort bzw. Koordinaten |
| `discord.com` (OAuth) und Discord Desktop (lokale Pipe) | Discord eingerichtet | Client-ID und -Secret für den Zugang; Steuerbefehle nur lokal an Discord. Außerdem fragt EmberDeck die Discord-App nach deiner Serverliste, nur um auf dem PC zu sehen, ob du schon auf dem EmberDeck-Community-Server bist; im Profil bleibt nur, dass die Einladung erledigt ist |
| `cdn.discordapp.com` | Discord-Symbole | Abruf öffentlicher Bilder |
| `www.steamgriddb.com` | Spielebibliothek, nur mit eigenem Schlüssel | Spiel-IDs, SteamGridDB-Schlüssel; Abruf von Covern |
| `cdn.cloudflare.steamstatic.com` | Spielebibliothek (Steam-Spiele) | Steam-App-IDs; Abruf öffentlicher Cover |
| Anthropic über die installierte Claude-CLI | Claude angemeldet und Dashboard offen | alle 15 Minuten eine minimale Anfrage („.“, Modell Haiku, ohne Werkzeuge), nur um die Kontingent-Anzeige zu aktualisieren; selbst gestartete Aufgaben mit deinem Text |
| Codex (lokaler App-Server der installierten CLI) | Codex verbunden | wie bei der normalen Codex-Nutzung |
| `api.github.com` | etwa alle 12 Stunden, solange EmberDeck läuft, und bei „Jetzt suchen“ ([Update-Prüfung](#update-prüfung)) | Abfrage des neuesten Releases von `morty8170/EmberDeck`; die Anfrage nennt die EmberDeck-Version (`User-Agent: EmberDeck/<Version>`) und, wie jede Verbindung, deine IP-Adresse |
| `github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com` | wenn eine neue Version installiert wird: im Update-Modus „Automatisch“ (Standard) von selbst, sonst nur auf „Jetzt aktualisieren“ | Download von Silent-Installer, `SHA256SUMS.txt` und `SHA256SUMS.txt.sig` des Releases |
| `go.microsoft.com` | nur im Setup, wenn WebView2 fehlt und du „Jetzt installieren“ wählst | Download des Microsoft-Installers |
| `github.com` (Release von `namazso/PawnIO.Setup`) | nur im Setup „Für alle Benutzer“ auf PCs mit Intel- oder AMD-Ryzen-Prozessor, wenn der Treiber für die CPU-Temperatur fehlt (vorausgewählt, abwählbar unter „Optionen“) | Download des offiziellen PawnIO-Installers (Version 2.2.0, Prüfsumme und Signatur geprüft) |

## Update-Prüfung

EmberDeck fragt kurz nach dem Start und danach etwa alle 12 Stunden bei GitHub nach dem neuesten stabilen Release. Die
Anfrage geht an `api.github.com` und enthält keine Profildaten, keine Nutzungsdaten und keine Kennung; GitHub sieht deine
IP-Adresse und die EmberDeck-Version. Testkopien mit eigenem Datenordner prüfen nur auf „Jetzt suchen“.
Jetzt„Jetzt aktualisieren“ wählst. EmberDeck installiert es nur, wenn die
Prüfsummenliste eine gültige Signatur des in der App hinterlegten EmberDeck-Release-Schlüssels trägt und der Installer
zu seiner Prüfsumme passt.

## Export, Diagnose, Löschen

- Profilexport: Layouts, Darstellung, Shortcuts. Ohne Token und ohne Home-Assistant-Verbindung.
- Diagnosebericht (Hilfe & Info, Sicherheit & Kompatibilität): nur Zustände und Anzahlen, keine Zugangsdaten, Inhalte,
  Pfade oder Namen. Er enthält den Zustand des Windows-Schutzes (Intelligente App-Steuerung, SmartScreen, Code-Signatur,
  welche EmberDeck-Teile wann blockiert sind), ohne Programm- oder Ordnernamen.
- Prüfung „Sicherheit & Kompatibilität“: liest lokal den Zustand der Intelligenten App-Steuerung (Status von Microsoft
  Defender), die Ereignisprotokolle von Code Integrity und Dienstverwaltung für EmberDeck-eigene Dateien und startet die
  eigenen Programmdateien probeweise angehalten. Keine Verbindung, keine Adminrechte; ändert keine Windows-Einstellung.
- Home-Assistant-Token löschen: Einstellungen → Home Assistant → „Token löschen und trennen“.
- Deinstallation: fragt, ob auch Einstellungen, Dashboards und Zugangsdaten gelöscht werden sollen. Mit „Ja“ werden der
  Datenordner, die Windows-Anmeldeinformationen von EmberDeck und die Claude-Hooks entfernt. Ohne „Ja“ (und bei stiller
  Deinstallation) bleibt alles für eine spätere Neuinstallation erhalten.
