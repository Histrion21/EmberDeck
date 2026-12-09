// Short release notes shown in Hilfe & Info and once after an update. Keep in step with CHANGELOG.md
// (this is the in-app summary, written for people, not the full list). Every entry in German and English;
// `items` returns the list in the interface language.
import { language } from "../i18n";

export interface Release { version: string; de: string[]; en: string[]; readonly items: string[] }
const release = (version: string, de: string[], en: string[]): Release =>
  ({ version, de, en, get items() { return language() === "en" ? this.en : this.de; } });

export const releases: Release[] = [
  release("0.20.0", [
    "Suche in den Einstellungen und in der Widget-Bibliothek, auch bei Tippfehlern; eigene Anleitungsseiten für Discord, Home Assistant und SteamGridDB.",
    "Theme-Editor für eigene Farben von Karten, Fenstern, Partikeln und Farbton; eigene Akzentfarben merken; PC-Steuerung mit frei wählbaren Kacheln; Power-Aktionen in der Leiste.",
    "Updates ohne Setup-Fenster, und EmberDeck startet danach wieder ohne Adminrechte (Discord verbindet sich wieder). Der automatische Ansichtswechsel ist jetzt standardmäßig aus.",
  ], [
    "Search in the settings and the widget library, also with typos; guide pages for Discord, Home Assistant and SteamGridDB.",
    "Theme editor for your own colours of cards, windows, particles and tint; keep your own accent colours; PC controls with your choice of tiles; PC actions in the menu bar.",
    "Updates without a setup window, and EmberDeck comes back without administrator rights (Discord connects again). The automatic view switch is now off by default.",
  ]),
  release("0.19.0", [
    "Hochformat: Auf hohen Bildschirmen bekommen die Start-Seiten eine eigene Anordnung, die du unabhängig vom Querformat anpassen kannst. Die Ausrichtung wählst du in der Einrichtung oder unter Einstellungen → Seiten & Profile.",
    "CPU-Temperatur jetzt auch bei AMD Ryzen, und neben einer integrierten Grafik zeigt EmberDeck die richtige Grafikkarte.",
    "Das Setup lässt sich während der Installation abbrechen; der Ping zur Netzwerkmessung läuft nur noch, solange er angezeigt wird.",
  ], [
    "Portrait: on tall screens the Home pages get their own arrangement, which you can adjust independently of landscape. Choose the orientation in the setup or under Settings → Pages & profiles.",
    "CPU temperature now also on AMD Ryzen, and next to integrated graphics EmberDeck shows the right graphics card.",
    "The setup can be cancelled while it installs; the network ping only runs while it is on screen.",
  ]),
  release("0.18.0", [
    "Neue Schritt-für-Schritt-Anleitungen für Home Assistant und Discord, ganz freiwillig zum Aufklappen: in der Einrichtung, unter Einstellungen → Home Assistant und Einstellungen → Integrationen.",
    "Widgets ohne Verbindung (Home-Schalter, Kalender, Discord) führen mit einem Tipp direkt zur passenden Einstellung samt Anleitung.",
    "In der Einrichtung lässt sich die eigene Discord-Anwendung jetzt gleich auf der Discord-Karte eintragen.",
  ], [
    "New step-by-step guides for Home Assistant and Discord, entirely optional to unfold: in the setup, under Settings → Home Assistant and Settings → Integrations.",
    "Widgets without their connection (Home switches, Calendar, Discord) take you straight to the matching setting and its guide with one tap.",
    "In the setup, you can now enter your own Discord application right on the Discord card.",
  ]),
  release("0.17.0", [
    "EmberDeck spricht jetzt auch Englisch: Die Sprache wählst du in der Einrichtung oder unter Einstellungen → Darstellung.",
    "Updates kommen automatisch über GitHub: nach einem kurzen Countdown, nur mit gültiger Signatur; umschaltbar unter Hilfe & Info.",
    "Erste öffentliche Vorschau: Anleitungen, Bilder und Downloads gibt es jetzt auf GitHub, dort kannst du auch Fehler und Ideen melden.",
    "Die kleine Musik-Insel oben verdeckt auf den Seiten Development und Discord Stream keine Kartentitel mehr.",
  ], [
    "EmberDeck now speaks English: choose the language in the setup or under Settings → Appearance.",
    "Updates arrive automatically through GitHub: after a short countdown, only with a valid signature; switchable in Help & info.",
    "First public preview: guides, pictures and downloads are now on GitHub, where you can also report bugs and ideas.",
    "The small music island at the top no longer covers card titles on the Development and Discord Stream pages.",
  ]),
  release("0.16.1", [
    "Setup installiert auf Wunsch den Treiber für die CPU-Temperatur (PawnIO) gleich mit, geprüft von der offiziellen Quelle.",
    "Einrichtung und Hilfe & Info sagen klar, warum die CPU-Temperatur fehlt und wie sie kommt.",
  ], [
    "Setup can install the CPU temperature driver (PawnIO) along the way, verified from the official source.",
    "Setup and Help & info say clearly why the CPU temperature is missing and how to get it.",
  ]),
  release("0.16.0", [
    "FPS ohne Windows-Einstellungen: Bei der Installation für alle Benutzer misst der EmberDeck-Dienst sie direkt, ohne Neuanmeldung.",
    "Hilfe & Info und die Einrichtung zeigen, ob FPS bereit sind, und helfen beim Freischalten.",
  ], [
    "FPS without Windows settings: with the installation for all users, the EmberDeck service measures them directly, without signing in again.",
    "Help & info and the setup show whether FPS are ready and help to enable them.",
  ]),
  release("0.15.1", [
    "Spiele werden jetzt zuverlässig erkannt, auch mit Anti-Cheat oder über einen anderen Launcher gestartet, und bleiben erkannt, solange sie laufen.",
    "FPS für jedes erkannte Spiel; dazu Spiele von Ubisoft, Battle.net, EA, Xbox und unbekannte Vollbildspiele.",
  ], [
    "Games are now detected reliably, also with anti-cheat or started from another launcher, and stay detected while they run.",
    "FPS for every detected game; plus games from Ubisoft, Battle.net, EA, Xbox and unknown fullscreen games.",
  ]),
  release("0.15.0", [
    "Sicherheit: importierte Shortcuts und Widget-Aktionen fragen vor dem Ausführen nach; Netzwerkpfade werden nicht mehr geöffnet, ohne dass du sie siehst.",
    "Home Assistant: Token jederzeit löschen, Hinweis bei unverschlüsselten http-Adressen.",
    "Claude-Aufgaben im Hintergrund laden keine Hooks oder Server aus fremden Projektordnern mehr.",
    "Setup prüft seine Installationsdateien vor dem Start; „für alle Benutzer“ nur noch unter „Programme“.",
  ], [
    "Security: imported shortcuts and widget actions ask before they run; network paths are no longer opened without you seeing them.",
    "Home Assistant: delete the token at any time, warning for unencrypted http addresses.",
    "Claude tasks in the background no longer load hooks or servers from other project folders.",
    "Setup checks its installation files before it starts; “for all users” only under “Program Files”.",
  ]),
  release("0.14.0", [
    "Ersteinrichtung: Bildschirm, Interessen, Dashboard, Design und Verbindungen in wenigen Schritten, mit Live-Vorschau.",
    "Zehn Dashboard-Vorlagen von Gaming bis Smart Home; fehlt eine Verbindung, springt ein passendes Widget ein.",
    "Kurze Tour über die echte Oberfläche, jederzeit pausier- und wiederholbar.",
    "Hilfe & Info: Verbindungen prüfen, Diagnosebericht speichern, Design oder Dashboard zurücksetzen (mit Sicherung).",
    "Neuer Installer: auch ohne Adminrechte für dich allein, Ordner wählbar, startet direkt in die Einrichtung.",
  ], [
    "First-run setup: display, interests, dashboard, design and connections in a few steps, with a live preview.",
    "Ten dashboard templates from gaming to smart home; if a connection is missing, a suitable widget steps in.",
    "Short tour over the real interface, can be paused and repeated at any time.",
    "Help & info: check connections, save a diagnostic report, reset the design or dashboard (with a backup).",
    "New installer: also without admin rights just for you, folder of your choice, starts straight into the setup.",
  ]),
  release("0.13.0", [
    "Hintergründe bewegen sich wieder flüssig, Fenster blenden weich ein.",
    "Seiten zum Wischen mit kleinen Punkten; volle Seite legt automatisch eine neue an.",
    "Buntes Live-Spektrum in der Medienansicht, größere Audio-Insel.",
  ], [
    "Backgrounds move smoothly again, windows fade in softly.",
    "Swipeable pages with small dots; a full page automatically creates a new one.",
    "Colourful live spectrum in the media view, larger audio island.",
  ]),
];
export const releaseFor = (version: string) => releases.find((r) => r.version === version);
