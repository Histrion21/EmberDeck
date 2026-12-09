# Home Assistant, Discord und SteamGridDB verbinden

[English](integrations.md) · Deutsch

Beide Verbindungen sind **freiwillig**. EmberDeck funktioniert ohne sie; Widgets, die eine fehlende Verbindung
brauchen, sagen das, statt Werte zu erfinden. Diese Seite beschreibt Home Assistant, Discord und SteamGridDB. Wetter,
Codex und Claude Code, Spiele und Sensoren stehen in der [englischen Anleitung](integrations.md).

**In der App:** Dieselbe Anleitung gibt es aufklappbar unter **Anleitung: Home Assistant verbinden** bzw.
**Anleitung: Discord verbinden**: in der Ersteinrichtung (Schritt *Verbindungen*), unter **Einstellungen → Home
Assistant**, unter **Einstellungen → Integrationen** und in den Einstellungen der Widgets **Home-Schalter**. Widgets
ohne Verbindung haben einen großen Knopf **Anleitung und Einrichtung**; er öffnet eine eigene Anleitungsseite mit den
Schritten, den Feldern an der richtigen Stelle und dem Live-Status.
**Einstellungen → Hilfe & Info → Verbindungen prüfen** zeigt den Stand jeder Verbindung.

- [Home Assistant](#home-assistant)
- [Discord](#discord)

## Home Assistant

**Was du bekommst:** Lichter, Steckdosen, Ventilatoren, Szenen und Skripte im Widget **Home-Schalter** schalten,
die nächsten Termine im Widget **Kalender** und in der Standby-Ansicht sehen und Meldungen aus dem Haushalt auf dem
Panel bekommen. EmberDeck verbindet sich nur mit deinem eigenen Home Assistant in deinem Netzwerk und ändert nie
deine Automationen.

**Du brauchst:** die Adresse deines Home Assistant (zum Beispiel `http://homeassistant.local:8123`) und einen
*langlebigen Zugangstoken* (Long-lived access token). Das dauert etwa zwei Minuten.

1. Home Assistant im Browser öffnen, unten links auf deinen Namen tippen (Profil) und oben den Reiter
   **Sicherheit** wählen.
2. Ganz unten bei den langlebigen Zugangstoken **Token erstellen** wählen, einen Namen wie „EmberDeck“ vergeben und
   den Token kopieren. Home Assistant zeigt ihn nur dieses eine Mal.
3. In EmberDeck unter **Einstellungen → Home Assistant** den Schalter **Home Assistant verbinden** einschalten, die
   Adresse eintragen, den Token einfügen und **Verbindung speichern** wählen. In der Ersteinrichtung genügen Adresse,
   Token und **Verbinden**. **Testmeldung senden** prüft den Rückweg.
4. Ein Widget **Home-Schalter** hinzufügen und im Bearbeiten-Modus über das Zahnrad Lichter, Schalter oder Szenen
   wählen. Termine zeigt das Widget **Kalender**, sobald in Home Assistant ein Kalender eingerichtet ist.

**Sicherheit:**

- Der Token wird mit Windows DPAPI für dein Windows-Konto verschlüsselt und an die Adresse gebunden. Änderst du die
  Adresse später, wird er nicht an die neue gesendet.
- `https://` ist vorzuziehen. Einfaches `http://` funktioniert nur für Adressen im lokalen Netzwerk (EmberDeck weist
  darauf hin); öffentliche `http://`-Adressen werden abgelehnt.
- **Token löschen und trennen** entfernt den Token von deinem PC. Um ihn ganz zu widerrufen, lösche ihn zusätzlich in
  Home Assistant.

**Meldungen aus Home Assistant:** Lass eine Automation das Ereignis `emberdeck_notification` auslösen:

```yaml
actions:
  - event: emberdeck_notification
    event_data:
      tag: waschmaschine     # gleicher Tag = ersetzt die vorige Meldung
      title: Waschmaschine fertig
      message: Das Programm ist durch.
      priority: normal       # oder "high"
```

Mit `tag` und `clear: true` verschwindet die Meldung wieder. EmberDeck kann außerdem jede Zustandsänderung von
Entitäten melden, die du unter **Einstellungen → Home Assistant** einträgst (eine Entitäts-ID pro Zeile).

**Häufige Probleme:** falsche Adresse oder falscher Port, ein Token eines anderen Benutzers oder ein gelöschter Token,
Home Assistant nur über VPN oder Reverse Proxy erreichbar. Siehe [Fehlerbehebung](troubleshooting.md#home-assistant-is-not-reachable)
(Englisch).

## Discord

**Was du bekommst:** Die Ansicht **Discord Stream** und das Widget **Discord** zeigen deinen Sprachkanal, wer gerade
spricht, ob Mikrofon oder Ton stumm sind, Schnellbeitritt zu Lieblingskanälen und die Gesprächsdauer.

Discord lässt nur Anwendungen, die es freigegeben hat, oder deren eigene Entwickler an seine lokale Schnittstelle.
Deshalb legst du einmal eine eigene, kostenlose Discord-Anwendung an. Das dauert etwa drei Minuten.

1. Im [Discord Developer Portal](https://discord.com/developers/applications) **mit demselben Konto anmelden, das in
   deiner Discord-App angemeldet ist**, und **New Application** wählen. Der Name ist frei, zum Beispiel „EmberDeck“.
2. Links **OAuth2** öffnen. Die **Client ID** kopieren, bei **Client Secret** auf **Reset Secret** tippen und den
   neuen Schlüssel kopieren.
3. In EmberDeck unter **Einstellungen → Integrationen → Discord-Anwendung** beide Werte einfügen und
   **Discord verbinden** wählen. In der Ersteinrichtung erscheinen die Felder, wenn du die Anleitung aufklappst.
4. Die Discord-App auf diesem PC geöffnet lassen. EmberDeck verbindet sich dann innerhalb weniger Sekunden von
   selbst, ohne Neustart.

**Anleitung und Einrichtung** im Discord-Widget öffnet eine eigene Anleitungsseite mit diesen Schritten, den Feldern
und dem Live-Status.

> [!NOTE]
> Die eigene Anwendung für das eigene Konto ist ein üblicher Weg zur lokalen Schnittstelle. Offiziell behält Discord
> sie aber freigegebenen Anwendungen vor und kann eine Anwendung sperren. Im Developer Portal stehen dann der Grund und
> der Weg zum Einspruch. EmberDeck fragt bei Discord nur einen Zugang für deine Anwendung ab und spricht danach mit der
> Discord-App auf deinem PC; es verschickt keine Nachrichten und nutzt keinen Bot.

**Sicherheit:** Client-ID und Secret liegen in der Windows-Anmeldeinformationsverwaltung. EmberDeck spricht mit
Discord nur über die lokale Verbindung auf deinem PC (und prüft, dass sie zu deinem Windows-Konto gehört) und mit
`discord.com`, um den Zugang abzurufen. Dein persönlicher Discord-Zugang wird nie verwendet, und nichts geht an
andere Dienste. **Entfernen** löscht die gespeicherte Anwendung; im Developer Portal kannst du sie ebenfalls löschen.

**Grenzen:** Ohne Anwendung kann EmberDeck Discord öffnen, zeigt aber keinen Sprachkanal. (Ist der Spiele-Launcher
*Console* installiert und hat er eine eigene Discord-Anwendung in Windows gespeichert, nutzt EmberDeck diese, bis du
deine einträgst.) Bildschirmübertragung („Go Live“) lässt sich über die Discord-Schnittstelle nicht steuern.

**Häufige Probleme:** Die Anwendung gehört zu einem anderen Discord-Konto als dem, das in der App angemeldet ist, oder
das Client Secret wurde inzwischen neu erstellt. Dann im Developer Portal ein neues Secret erzeugen und erneut
eintragen. Bis Version 0.19.0 konnte EmberDeck nach einem automatischen Update mit Adminrechten neu starten; dann
lehnt die lokale Verbindung ab. EmberDeck einmal schließen und normal starten (ab 0.20.0 behoben).

## SteamGridDB (Spielcover)

**Was du bekommst:** Cover und breite Bilder für Spiele, die im Steam-Ordner kein eigenes Bild haben, zum Beispiel
Epic-Games-Titel. Optional; Steam-Spiele haben ihre Bilder auch ohne.

1. Auf [steamgriddb.com](https://www.steamgriddb.com/) mit deinem Steam-Konto anmelden.
2. Unter **Profil → Preferences → API** einen Schlüssel erstellen und kopieren.
3. In EmberDeck unter **Einstellungen → Integrationen** (oder über **Anleitung: Spielcover von SteamGridDB**) einfügen
   und **Schlüssel speichern** wählen.

Fehlende Cover erscheinen danach nach und nach von selbst. Der Schlüssel liegt nur in der
Windows-Anmeldeinformationsverwaltung; SteamGridDB erfährt nur die Namen der Spiele, für die ein Cover fehlt.
