// Short release notes shown in Hilfe & Info and once after an update. Keep in step with CHANGELOG.md
// (this is the in-app summary, written for people, not the full list). Every entry in German and English;
// `items` returns the list in the interface language.
import { language } from "../i18n";

// `details` (from 0.20.0 on) is the full list for Hilfe & Info, grouped like the changelog: new, changed, fixed.
export interface ReleaseDetails { added?: string[]; changed?: string[]; fixed?: string[] }
export interface Release { version: string; de: string[]; en: string[]; details?: { de: ReleaseDetails; en: ReleaseDetails };
  readonly items: string[]; readonly sections: ReleaseDetails | undefined }
const release = (version: string, de: string[], en: string[], details?: { de: ReleaseDetails; en: ReleaseDetails }): Release =>
  ({ version, de, en, details, get items() { return language() === "de" ? this.de : this.en; },
    get sections() { return this.details && (language() === "de" ? this.details.de : this.details.en); } });

export const releases: Release[] = [
  release("0.22.1", [
    "Der OLED-Schutz bleibt vorne: Fenster, die später aufgehen, etwa eine Windows-Fehlermeldung, verdecken den schwarzen Bildschirm nicht mehr.",
  ], [
    "OLED protection stays in front: windows that open later, such as a Windows error message, no longer cover the black screen.",
  ], {
    de: {
      fixed: [
        "Ein Fenster, das bei aktivem OLED-Schutz aufging, etwa eine Windows-Fehlermeldung („git.exe – Application Error“) oder der Dialog eines anderen Programms, lag über dem schwarzen Bildschirm und blieb dort. Jetzt kommt der schwarze Bildschirm innerhalb einer halben Sekunde wieder nach vorne, ohne den Fokus zu nehmen.",
      ],
    },
    en: {
      fixed: [
        "A window that opened while OLED protection was on, such as a Windows error message (“git.exe - Application Error”) or another program's dialog, appeared above the black screen and stayed there. The black screen now moves back in front within half a second, without taking the focus.",
      ],
    },
  }),
  release("0.22.0", [
    "Neu unter Einstellungen → Sicherheit & Kompatibilität: EmberDeck zeigt, ob Windows einzelne Teile blockiert, etwa durch die Intelligente App-Steuerung, und ob das bestätigt oder nur vermutet ist.",
    "Mit einer Anleitung und einer Taste, die direkt die richtige Seite der Windows-Sicherheit öffnet. EmberDeck selbst ändert nie eine Windows-Sicherheitseinstellung.",
    "Das Setup erklärt eine eingeschaltete Intelligente App-Steuerung vor der Installation; installieren kannst du trotzdem.",
  ], [
    "New under Settings → Security & compatibility: EmberDeck shows whether Windows blocks any of its parts, for example through Smart App Control, and whether that is confirmed or only suspected.",
    "With a guide and a button that opens the right page in Windows Security. EmberDeck itself never changes a Windows security setting.",
    "The setup explains Smart App Control before installing if it is on; you can install anyway.",
  ], {
    de: {
      added: [
        "Einstellungen → Sicherheit & Kompatibilität zeigt, welche EmberDeck-Teile Windows wirklich blockiert (EmberDeck starten, CPU-Sensordienst, Deinstallation und nach einem echten Versuch Update-Installer, Bibliotheken oder Programme aus Kacheln) und ob das bestätigt oder nur vermutet ist. Dazu der Zustand von Intelligenter App-Steuerung und SmartScreen, die Code-Signatur, eine Anleitung, „Windows-Sicherheit öffnen“, „Erneut prüfen“ und ein Diagnosebericht.",
        "Ein nachweislich blockierter Teil bekommt einen Eintrag in der Mitteilungszentrale (Quelle „Windows“, ohne Pop-up), der von selbst verschwindet, wenn der Teil wieder geht. Ein blockierter Programmstart oder ein blockiertes Update bietet „Details“; „Hilfe & Info“ zeigt den Windows-Schutz bei den Verbindungen.",
        "Das Setup prüft die Intelligente App-Steuerung: Ist sie ein, zeigt „Installieren“ zuerst einen kurzen Hinweis, dazu eine eigene Anleitung; „Trotzdem installieren“ fragt einmal nach und installiert dann.",
        "Neue Anleitung „Windows-Sicherheit und EmberDeck“ (Deutsch und Englisch).",
      ],
      changed: [
        "Das Release kann alle Programmdateien, den Dienst, Installer, Deinstaller und Setup mit einem Code-Signing-Zertifikat signieren und prüft jede Signatur. Das bleibt aus, bis ein Zertifikat da ist.",
      ],
    },
    en: {
      added: [
        "Settings → Security & compatibility shows which EmberDeck parts Windows actually blocks (starting EmberDeck, the CPU sensor service, uninstalling, and after a real attempt the update installer, libraries or programs from tiles) and whether that is confirmed or only suspected. Also the state of Smart App Control and SmartScreen, the code signature, a guide, “Open Windows Security”, “Check again” and a diagnostic report.",
        "A part proven blocked gets one notice in the notification centre (source “Windows”, no pop-up) that disappears by itself when the part works again. A blocked program start or update offers “Details”; Help & info lists Windows protection among the connections.",
        "The setup checks Smart App Control: if it is on, Install first shows a short note with a separate guide; Install anyway asks once and then installs.",
        "New guide “Windows security and EmberDeck” (English and German).",
      ],
      changed: [
        "The release can sign every program file, the service, installer, uninstaller and setup with a code-signing certificate and checks each signature. It stays off until a certificate exists.",
      ],
    },
  }),
  release("0.21.1", [
    "Der OLED-Schutz funktioniert wieder, auch wenn die Intelligente App-Steuerung von Windows eingeschaltet ist: Der schwarze Bildschirm läuft jetzt in EmberDeck selbst statt in einem zweiten Programm.",
    "Blockiert Windows einen Programmstart (zum Beispiel über eine Starter-Kachel oder beim Update), sagt EmberDeck das jetzt verständlich statt mit der rohen Windows-Meldung.",
  ], [
    "OLED protection works again when Windows Smart App Control is on: the black screen now runs inside EmberDeck itself instead of in a second program.",
    "When Windows blocks a program from starting (for example from a shortcut tile or during an update), EmberDeck now says so in plain words instead of Windows' raw message.",
  ], {
    de: {
      changed: [
        "Blockiert Windows einen Programmstart (Intelligente App-Steuerung, App Control for Business oder AppLocker), erklären Dashboard, Update und Setup das in verständlichen Worten statt mit der rohen Windows-Meldung.",
      ],
      fixed: [
        "Der OLED-Schutz startet kein zweites EmberDeck mehr. Bei eingeschalteter Intelligenter App-Steuerung konnte Windows diesen zweiten Start verweigern („Eine Anwendungssteuerungsrichtlinie hat diese Datei blockiert“), und der Monitor blieb hell. Klicken, Esc, der Notfall-Hotkey und die Sicherheitsabschaltung nach fünf Sekunden funktionieren wie bisher.",
        "Der Hinweis auf dem schwarzen Bildschirm nennt jetzt den gewählten Notfall-Hotkey, und ein schon belegter Hotkey wird gemeldet, statt dass der Schutz still nicht startet.",
      ],
    },
    en: {
      changed: [
        "When Windows blocks a program from starting (Smart App Control, App Control for Business or AppLocker), the dashboard, the update and the setup now explain it in plain words instead of showing Windows' raw message.",
      ],
      fixed: [
        "OLED protection no longer starts a second copy of EmberDeck. With Smart App Control on, Windows could refuse that second start (“An Application Control policy has blocked this file”) and the monitor stayed lit. Click, Esc, the emergency hotkey and the five-second safety stop work as before.",
        "The hint on the black screen now names the emergency hotkey you chose, and a hotkey that is already taken is reported instead of the protection silently not starting.",
      ],
    },
  }),
  release("0.21.0", [
    "Sperren, Energiesparen, Neu starten und Herunterfahren fragen jetzt überall vorher nach, auch in der Menüleiste; ein versehentlicher Doppeltipp kann nichts mehr auslösen.",
    "EmberDeck läuft im Infobereich neben der Uhr statt in der Taskleiste. Ein Klick auf das Symbol zeigt oder versteckt das Deck.",
    "Der große Mixer zeigt nur die Apps, die du im Mixer-Widget ausgewählt hast; die Hardwarewerte sind in jeder Widgetgröße groß und werden nicht mehr abgeschnitten.",
  ], [
    "Lock, sleep, restart and shut down now ask first everywhere, also in the menu bar; an accidental double tap can no longer trigger anything.",
    "EmberDeck runs in the notification area next to the clock instead of the taskbar. Clicking its icon shows or hides the deck.",
    "The large mixer shows only the apps chosen in the mixer widget; the hardware values are large in every widget size and no longer cut off.",
  ], {
    de: {
      added: [
        "EmberDeck läuft im Infobereich neben der Uhr (eventuell unter „Ausgeblendete Symbole“) statt mit einer Schaltfläche in der Taskleiste. Ein Klick auf das Symbol zeigt oder versteckt das Deck, das Menü des Symbols bietet „EmberDeck anzeigen“ und „EmberDeck beenden“.",
        "Wer die Taskleisten-Schaltfläche behalten möchte: Einstellungen → Windows & Monitor → „Auch in der Taskleiste anzeigen“.",
        "EmberDeck erneut starten (Startmenü, Desktop) holt ein verstecktes Deck zurück, statt nichts zu tun.",
        "Im großen Mixer zeigt „Alle Apps zeigen“ bei Bedarf auch die ausgeblendeten Apps.",
      ],
      changed: [
        "Sperren, Energiesparen, Ruhezustand, Abmelden, Neu starten und Herunterfahren fragen immer vorher nach: in der Menüleiste, im Widget „PC-Aktionen“, in der PC-Steuerung und bei Bausteinen aus dem Widget-Baukasten. Nur „Bildschirme aus“ läuft sofort (jede Eingabe weckt sie).",
        "Die Bestätigung lässt sich erst nach einem kurzen Moment drücken, und „Abbrechen“ ist vorausgewählt. So kann ein doppelter Tipp auf die Schaltfläche nichts mehr auslösen. Der globale Hotkey zum Sperren bleibt sofort (wie Win+L).",
        "Hardware-Widget: Werte, Temperatur und Speicher richten sich nach dem Platz jeder einzelnen CPU-, GPU- und RAM-Karte und sind dadurch in jeder Widgetgröße groß. Die Temperatur darf in eine zweite Zeile umbrechen, statt abgeschnitten zu werden. Auch die Listenansicht mit eigenen Sensoren hat größere Werte.",
        "Neuigkeiten in Hilfe & Info sind ausführlicher: neben der Kurzfassung alle Änderungen, sortiert nach Neu, Geändert und Behoben.",
        "Die festen Ansichten (Gaming, Medien, Entwicklung, Discord Stream, Standby) nutzen die etwas größere Schrift aus 0.20 jetzt ebenfalls durchgehend.",
      ],
      fixed: [
        "Die Rückfrage vor Herunterfahren, Neustart und Co. ist gegen schnelle Doppeltipps abgesichert: Ein zweiter Tipp kann sie weder bestätigen noch unbemerkt wieder schließen.",
        "Das Mixer-Widget zeigte bei „+2“ im großen Mixer alle Apps, auch die im Widget abgewählten.",
        "Das Discord-Logo für Server ohne eigenes Logo saß in der Kanalliste nicht in der Mitte.",
      ],
    },
    en: {
      added: [
        "EmberDeck runs in the notification area next to the clock (perhaps under “Show hidden icons”) instead of with a taskbar button. Clicking the icon shows or hides the deck; its menu offers “Show EmberDeck” and “Quit EmberDeck”.",
        "To keep the taskbar button: Settings → Windows & monitor → “Also show in the taskbar”.",
        "Starting EmberDeck again (Start menu, desktop) brings a hidden deck back instead of doing nothing.",
        "In the large mixer, “Show all apps” shows the hidden apps as well when you need them.",
      ],
      changed: [
        "Lock, sleep, hibernate, sign out, restart and shut down always ask first: in the menu bar, in the PC actions widget, in the PC controls and in blocks from the widget builder. Only “Screens off” runs at once (any input wakes them).",
        "The confirm button only works after a short moment and Cancel is preselected, so a double tap on the button can no longer trigger anything. The global lock hotkey stays immediate (like Win+L).",
        "Hardware widget: values, temperature and memory follow the space of each CPU, GPU and RAM card, so they are large in every widget size. The temperature may wrap onto a second line instead of being cut off. The list layout with your own sensors has larger values too.",
        "What's new in Help & info is more detailed: besides the summary, every change, sorted into new, changed and fixed.",
        "The fixed views (Gaming, Media, Development, Discord Stream, Standby) now use the slightly larger text from 0.20 throughout as well.",
      ],
      fixed: [
        "The question before shutting down, restarting and the like is protected against quick double taps: a second tap can neither confirm it nor close it again unseen.",
        "With “+2” on the mixer widget, the large mixer showed every app, including those deselected in the widget.",
        "The Discord logo for servers without their own logo was off-centre in the channel list.",
      ],
    },
  }),
  release("0.20.0", [
    "Suche in den Einstellungen und in der Widget-Bibliothek, auch bei Tippfehlern; eigene Anleitungsseiten für Discord, Home Assistant und SteamGridDB.",
    "Theme-Editor für eigene Farben von Karten, Fenstern, Partikeln und Farbton; eigene Akzentfarben merken; PC-Steuerung mit frei wählbaren Kacheln; Power-Aktionen in der Leiste.",
    "Updates ohne Setup-Fenster, und EmberDeck startet danach wieder ohne Adminrechte (Discord verbindet sich wieder). Der automatische Ansichtswechsel ist jetzt standardmäßig aus.",
  ], [
    "Search in the settings and the widget library, also with typos; guide pages for Discord, Home Assistant and SteamGridDB.",
    "Theme editor for your own colours of cards, windows, particles and tint; keep your own accent colours; PC controls with your choice of tiles; PC actions in the menu bar.",
    "Updates without a setup window, and EmberDeck comes back without administrator rights (Discord connects again). The automatic view switch is now off by default.",
  ], {
    de: {
      added: [
        "Suche in den Einstellungen: findet jede Einstellung, auch mit Tippfehlern, ohne Umlaute und mit anderen Wörtern auf Deutsch und Englisch. Ein Treffer öffnet den Bereich und hebt die Einstellung hervor.",
        "Widget-Bibliothek alphabetisch und mit Suchfeld, das auch die Beschreibungen durchsucht.",
        "Eigene Anleitungsseiten für Discord, Home Assistant und SteamGridDB mit nummerierten Schritten, den Eingabefeldern direkt beim passenden Schritt und dem Live-Status.",
        "Theme-Editor (Einstellungen → Themes → Eigenes Theme): eigene Farben für Karten, Fenster und Menüleiste, Partikel und den Farbton der ganzen Oberfläche, über jedem Theme.",
        "„Farbe merken“ legt eine mit dem Farbrad gewählte Akzentfarbe zu den Farbpunkten.",
        "PC-Steuerung mit frei wählbaren Kacheln (Lautstärke, OLED-Schutz, Mikro stumm, Nicht stören, Sperren, Energiesparen, Neu starten, Herunterfahren); die Kacheln füllen die Karte.",
        "Sperren, Energiesparen, Neu starten und Herunterfahren lassen sich einzeln in die Menüleiste legen.",
        "Mixer-Widget zeigt standardmäßig nur, was man regelt (Ausgabe, Spiel, Sprachchat, Musik, Browser, was gerade spielt, Mikrofon); das Zahnrad blendet einzelne Apps ein oder aus, „+N“ öffnet den großen Mixer, das Mausrad ändert die Lautstärke.",
        "Update-Bildschirm in der App statt eines Setup-Fensters.",
        "Passende Symbole in Fenstern: die spielende App bei Medien, das Serverlogo bei Discord.",
      ],
      changed: [
        "Der automatische Ansichtswechsel ist standardmäßig aus und wird in der Einrichtung erklärt; für bestehende Profile wurde er einmalig ausgeschaltet.",
        "Etwas größere Schrift überall; Temperatur- und Speicherwerte im Hardware-Widget deutlich größer.",
        "„Anleitung und Einrichtung“ in Widgets ohne Verbindung ist eine große, hervorgehobene Schaltfläche.",
        "Der Musik-Visualizer nutzt die Farben des Albumcovers.",
        "Die Monitorhelligkeit folgt dem Regler live.",
        "Albumcover (vor allem Spotify) erscheinen etwa eine Sekunde nach dem Titelwechsel statt nach bis zu 15 Sekunden.",
        "Widget-Einstellungen: die eigenen Optionen des Widgets zuerst; Entfernen, Duplizieren und Übernehmen bleiben unten sichtbar.",
      ],
      fixed: [
        "Nach einem automatischen Update startete EmberDeck mit Adminrechten neu, und Discord verweigerte die Verbindung, bis EmberDeck von Hand neu gestartet wurde.",
        "Versehentlich eingeschalteter OLED-Schutz konnte einen Bildschirm ohne sichtbaren Rückweg schwarz lassen. Jetzt erklärt der schwarze Bildschirm den Ausweg, das Deck zeigt „OLED-Schutz beenden“, und Entfernen des Widgets beendet ihn.",
        "Ein Widget an eine Stelle ohne Platz zu ziehen meldete nur einen Fehler; jetzt springt das Layout zurück, das Widget wird rot markiert und eine Meldung sagt warum.",
        "Das Mixer-Widget zeigte am Rand einen halb abgeschnittenen Regler.",
        "In kleinen Discord-Widgets fehlte der Weg zur Einrichtung.",
        "Die Akzentfarbpunkte waren in den Einstellungen oval.",
      ],
    },
    en: {
      added: [
        "Search in the settings: finds every setting, also with typos, without umlauts and with other words in German and English. A hit opens its section and highlights the setting.",
        "Widget library in alphabetical order with a search field that also searches the descriptions.",
        "Guide pages for Discord, Home Assistant and SteamGridDB with numbered steps, the fields right at the step where they are needed and the live status.",
        "Theme editor (Settings → Themes → Own theme): your own colours for cards, windows and the menu bar, the particles and the tint of the whole interface, on top of any theme.",
        "“Keep this colour” adds an accent colour picked with the colour wheel to the colour dots.",
        "PC controls with your choice of tiles (volume, OLED protection, mute mic, do not disturb, lock, sleep, restart, shut down); the tiles fill the card.",
        "Lock, sleep, restart and shut down can be added to the menu bar one by one.",
        "The mixer widget shows only what you adjust by default (output, game, voice chat, music, browsers, whatever is playing, microphone); the gear shows or hides single apps, “+N” opens the large mixer, the mouse wheel changes the volume.",
        "Update screen in the app instead of a setup window.",
        "Fitting symbols in windows: the playing app for media, the server logo for Discord.",
      ],
      changed: [
        "The automatic view switch is off by default and explained in the setup; it was switched off once for existing profiles.",
        "Slightly larger text everywhere; the temperature and memory values in the hardware widget are much larger.",
        "“Guide and setup” in widgets without their connection is a large, highlighted button.",
        "The music visualizer uses the colours of the album cover.",
        "Monitor brightness follows the slider live.",
        "Album covers (Spotify in particular) appear about a second after a track change instead of after up to 15 seconds.",
        "Widget settings: the widget's own options first; Remove, Duplicate and Apply stay visible at the bottom.",
      ],
      fixed: [
        "After an automatic update EmberDeck restarted with administrator rights, and Discord refused the connection until EmberDeck was restarted by hand.",
        "OLED protection switched on by accident could leave a screen black with no visible way back. Now the black screen explains the way out, the deck shows “End OLED protection”, and removing the widget ends it.",
        "Dragging a widget to a place without room only reported an error; now the layout goes back, the widget is marked red and a message says why.",
        "The mixer widget showed a strip cut in half at its edge.",
        "In small Discord widgets the way to the setup was missing.",
        "Accent colour dots were oval in the settings.",
      ],
    },
  }),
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
