# Bekannte Grenzen und behobene Fehler

## Offen

| Priorität | Befund | Auswirkung / nächster Nachweis |
| --- | --- | --- |
| Hoch | Nur ein aktiver Monitor; kein aktives USB-Touchgerät | Keine physische Touch-/OLED-/DPI-Abnahme möglich |
| Mittel | Claude Desktop liefert keine Statuszeilendaten | Accountlimits/Resetzeiten und Kontext werden über die separat angemeldete Original-CLI geliefert und wurden live geprüft; ohne CLI-Daten bleiben Werte nicht verfügbar bzw. veraltet |
| Mittel | Interaktive Claude-CLI-Freigaben noch nicht live abgenommen | Beobachtungs- und Sitzungsisolation getestet; tatsächlichen PermissionRequest-Rückweg gesondert prüfen |
| Mittel | Kein aktiver GSMTC-Medienplayer beim Systemtest | Mediensteuerung implementiert, echte Transportaktionen noch nicht abgenommen |
| Mittel | HA-Adresse, Token und Entitätsauswahl fehlen | Verbindungscode vorhanden, keine Haushaltsereignisse als geprüft ausgeben |
| Mittel | MCP-Form-/URL-Elicitation nicht vollständig unterstützt | Nur sichtbare Ablehnung/Abbruch; keine automatische Annahme |
| Mittel | Discord-RPC ohne freigegebene Anwendung nicht verfügbar | Kein behaupteter Voice-/Mute-/Teilnehmerstatus; Pop-out experimentell |
| Niedrig | Nur Deutsch und Englisch; die englischen Texte stammen von einer Übersetzung ohne Muttersprachler-Prüfung | Rückmeldungen zu Formulierungen willkommen; weitere Sprachen brauchen je einen Katalog neben `src/ui/src/locales/en.ts` |
| Niedrig | Update-Signaturschlüssel ohne Reserveschlüssel | Verlust oder Kompromittierung erfordert eine von Hand installierte Version mit neuem Schlüssel (docs/security/UPDATES.md) |
| Niedrig | Kein Code-Signing-Zertifikat | Persönliches Build ist unsigniert; SmartScreen warnt beim ersten Start des Setups. Signierpfad (`Build.ps1 -Sign`) vorbereitet, nicht geprüft |
| Mittel | Start-Raster fest 12 × 6 | Auf Hochformat-Bildschirmen wird das Dashboard skaliert statt neu angeordnet; die Einrichtung selbst passt sich an |
| Niedrig | Gebrandeter Setup nicht abbrechbar, während Dateien kopiert werden | Abbruch vor dem Start und Fehlerseite vorhanden; bei Fehler mitten im Update repariert ein erneuter Lauf die Installation (Benutzerdaten unberührt) |
| Niedrig | Installationsart wechseln (alle Benutzer ↔ nur ich) | Setup übernimmt die vorhandene Art; Wechsel nur nach Deinstallation |
| Niedrig | Ersteinrichtung „Design“ auf 800 × 480 | Vorschau sehr klein; Änderungen wirken trotzdem sofort im Hintergrund-Dashboard |
| Niedrig | „Layout anpassen“: Titelleiste des Hardware-Widgets liegt über den Beschriftungen CPU/GPU/RAM | Nur im Bearbeitungsmodus, rein optisch; sichtbar in `docs/media/edit-mode.webp` |
| Mittel | Musik-Insel auf Start-Seiten liegt oben in der Mitte über Widgets (z. B. Titel „Claude Code“ in der Vorlage KI & Entwicklung, Werte im Systemmonitor) | Gewollte Position seit 0.12; auf festen Seiten seit 0.17 behoben. Vorschlag: nur zeigen, wenn oben in der Mitte kein Widget liegt, oder als Element der Menüleiste |
| Niedrig | Netzwerk-Widget: Ping an 1.1.1.1 läuft alle 5 s, auch ohne Netzwerk-Widget | In `docs/PRIVACY.md` offengelegt; besser nur pingen, wenn ein Netzwerkwert angezeigt wird |

## Behoben

- 0.17.0: Home-Schalter kürzten Namen auch in breiten Widgets (feste Spalten mit `auto-fill`); jetzt teilen sich wenige Schalter die volle Breite.
- 0.17.0: Im Widget „AI Development“ lief bei kleinen Karten die Ausgabe der laufenden Sitzung über die Limit-Beschriftungen; der Aufgabenbereich schneidet jetzt ab.
- 0.17.0: Die Musik-Insel oben in der Mitte verdeckte auf Development und Discord Stream die Kartentitel (bei 1280 × 720 sichtbar); sie erscheint jetzt nur noch auf Start und Gaming.
- Die erforderliche Windows-Freigabe erfolgt mit der Installation von EmberDeckCpuSensor. Danach liest das Dashboard die CPU-Temperatur automatisch bei jedem Start.
- Die schmale Seitenleiste, `Übersicht · Lokal`, der unklare Auto-Hauptknopf und Seitenpfeile bei nur einer Seite wurden entfernt. Beschriftete Touchaktionen, Ansichtenwahl und `Layout anpassen` ersetzen sie. Manuelle Ansichtenwahl schaltet den automatischen Wechsel nachvollziehbar aus.
- Acht unterschiedliche Hintergründe, Akzentkopplung, große Auswahlvorschauen und gespeicherte Helligkeits-/Tönungs-/Abdunkelungswerte ergänzt.
- Glass-Material verwendet eine echte Rand-Displacement-Textur für Hintergrundbrechung, gemeinsame Navigationsflächen, gerichtete Reflexe und Druckfeedback. Kein pauschales Blur auf Messwerten.
- Lautstärkeregler haben 30-px-Griffe, dickere Spuren, 56-px-Schrittasten und größere Beschriftungen. Einstellungen, Mixer und zentrale Dialogaktionen wurden vergrößert. Die physische Touchabnahme bleibt offen.
- Sensorwarnungen werden im Host für konfigurierte Sensorwidgets aller Modi/Seiten geprüft, unabhängig vom sichtbaren Layout, mit Deduplizierung bis zur nächsten Unterschreitung.

- GridStack 14 verwendet `mode` statt der früheren `float`-Option.
- `alwaysShowResizeHandle` steuert sichtbare Griffe; `resizable.autoHide` allein wurde intern überschrieben.
- Kleine Fenster blendeten sichtbare Buttontexte aus. Explizite zugängliche Namen für Bearbeiten/Fertig ergänzen die Symbolansicht.
- Undo/Redo muss die interne GridStack-Engine synchronisieren, nicht nur React-Attribute.
- Der erste Codex-Text-Turn scheiterte am nicht verfügbaren konfigurierten Modell. Auswahl erfolgt jetzt aus dem tatsächlichen Anbieter-Modellkatalog.
- Eine Antwort einer alten Codex-Verbindung darf niemals über die neue Verbindung geschrieben werden. Prüfung erfolgt unter dem Schreib-Lock.
- Unklar fehlgeschlagene Freigabeantworten werden nicht wiederholt und bleiben als veraltete Hinweise nachvollziehbar.
- Home-Assistant-Token werden an den Server gebunden, damit Profil- oder Adressänderungen keinen gespeicherten Token an einen anderen Host übertragen.
- Home-Assistant-Heartbeat verwendet WebSocket-Ping/Pong statt den Empfangsvorgang periodisch abzubrechen.
- Programme mit Startargumenten benötigen ebenfalls eine Bestätigung. Dadurch umgeht ein Skriptaufruf als gewöhnlicher Programm-Shortcut die Makroprüfung nicht.
