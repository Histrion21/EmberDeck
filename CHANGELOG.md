# Changelog

All notable changes to EmberDeck are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/). Until 1.0.0, a minor version (0.x.0) may change
behaviour; a patch version (0.x.y) only fixes things.

## [Unreleased]

## [0.19.0] - 2026-12-09

### Added

- **Portrait layout for Home pages.** On a portrait screen the Home pages get their own 6 × 12 grid instead of the
  landscape grid squeezed into the width. The arrangement is made automatically from the landscape layout (top row
  first, half or full width); **Customise layout** in portrait changes only the portrait arrangement and never the
  landscape one. Choose **Automatic**, **Landscape** or **Portrait** in the first-run setup (steps **Screen**,
  **Design** and **Summary**) or under **Settings → Pages & profiles**, where **Rearrange portrait** starts the
  automatic arrangement again.
- **CPU temperature on AMD Ryzen.** The EmberDeck service now also reads the CPU temperature of AMD processors from
  Zen (Ryzen, Threadripper and EPYC of family 17h and later) through the same signed PawnIO driver and the same
  temperature register that Linux and LibreHardwareMonitor use. The setup offers the driver on these PCs as well.
- **Cancelling the installation.** The installer shows **Cancel** while it installs. A new installation can be
  cancelled until all files are copied; everything copied so far is removed again. An update or repair can be
  cancelled until it starts replacing files, so the installed version always stays complete. A cancelled
  installation ends on its own page with **Install again** and **Close**.

### Changed

- The network latency check (a ping to your router and to `1.1.1.1`) now only runs while a ping is on screen: the
  **Network** widget, the ping tile of the Gaming view or a built widget with a ping value. Without one, EmberDeck
  sends no pings.
- On PCs with an integrated Radeon or Intel GPU next to a graphics card, the hardware widgets now show the graphics
  card (the adapter with the most video memory) instead of the first adapter Windows lists.
- First-run setup on small panels (800 × 480, 1024 × 600): in the **Dashboard** and **Design** steps the title moves
  above the choices, so the live preview is about two and a half times as large.

### Fixed

- **Customise layout**: the title bar of the hardware widget no longer covers the CPU, GPU and RAM labels; the same
  applies to **PC controls** and **Shortcuts**.
- The installer's error page named the wrong reason for some Inno Setup exit codes (a cancelled installation was
  reported as "Windows must restart").

## [0.18.0] - 2026-12-09

### Added

- Optional step-by-step guides for Home Assistant and Discord inside the app, in English and German. They stay
  folded until you open them: in the first-run setup (step **Connections**), under **Settings → Home Assistant**,
  under **Settings → Integrations** and in the settings of the **Home switches** widget. **Full guide in the
  browser** opens the online guide in the interface language; the Discord guide also opens the Discord Developer
  Portal.
- In the first-run setup, the Discord card explains that voice features need your own free Discord application and
  takes its Client ID and secret right there, once you open the guide.
- A German guide for Home Assistant and Discord: [docs/integrations.de.md](docs/integrations.de.md).

### Changed

- The **Home switches** and **Calendar** widgets without Home Assistant, and the **Discord** widget without a
  connection, now lead straight to the matching settings and their guide (**Set up**, **Guide and setup**).
- The EmberDeck service (CPU temperature, FPS) uses the current Windows service library (10.0.16).

### Fixed

- The **Discord** widget shows its connection message in English when the interface is English.

## [0.17.0] - 2026-12-08

The first version published on GitHub.

### Added

- **English interface.** EmberDeck now speaks English and German. The first screen of the setup asks for the language
  (preselected from the installer or the Windows language); **Settings → Appearance → Sprache · Language** switches it
  at any time. Dates, numbers and key names follow the language. The installer is bilingual as well.
- **Automatic updates from GitHub.** EmberDeck checks for a new stable release about every 12 hours and, by default,
  installs it by itself: a card counts down 60 seconds (**Later** makes it wait 6 hours), never while a game runs.
  It only runs the release's silent installer if `SHA256SUMS.txt` carries a valid signature from the release key built
  into the app and the installer matches its checksum; the installer closes EmberDeck, updates it in place and starts
  it again. **Manual** only shows **Update available**, **Off** stops the automatic check; the installer and
  **Settings → Help & info → Updates** offer the choice. An installation for all users asks Windows for permission.
  Releases now include `SHA256SUMS.txt.sig`.
- Public documentation in English with a German README: getting started, user guide, integrations, troubleshooting,
  FAQ, screenshot gallery and development guide.
- Screenshots and short clips of the real application with invented demonstration data, reproducible with
  `scripts/showcase/Update-Showcase.ps1`.
- Release tooling: `scripts/release/Prepare-Release.ps1` (version, tests, security gate, installer, checksums, release
  notes) and `scripts/release/Publish-Release.ps1` (draft release on GitHub, only after explicit approval).
- Issue forms for bugs, ideas and integration problems, a code of conduct and a documentation link check.

### Changed

- A test copy started with `--data-dir` (tests, showcase pictures, trying things out) no longer sends the small
  Claude Code request that refreshes the usage display.
- Releases no longer include a portable ZIP: the setup's **Just for me** installs without administrator rights, and
  only installed copies update themselves.
- Third-party notices are now in English, with the Inno Setup licence terms stated correctly; the installation now
  also contains the MIT licence text of the bundled TraceEvent, diagnostics client and Mono.Posix packages.
- The privacy overview lists every automatic connection, including the network widget's latency check (a ping to
  `1.1.1.1` every 5 seconds), and the read-only use of the *Console* game launcher's library if it is installed.

### Fixed

- The small music island at the top no longer covers card titles in the Development and Discord Stream views.
- In small AI Development widgets, the output of the current task no longer runs over the usage limit labels.
- Home switches use the full width of their widget, so names are no longer cut short when there is room; scenes
  are labelled "Start" instead of "Start scene" to leave room for their name.
- Tile titles (for example "Do not disturb") wrap onto a second line instead of being cut off.
- In a short PC actions widget, the tiles show icon and name only instead of cutting both off.
- The Notifications widget no longer hides the newest message under its title when the card is short.
- The Shortcuts widget shows only as many tiles as fit with their full name; the rest are under **All**.
- The recommended dashboard template in the setup shows its name in full, with the **Recommended** badge above it.

## Before 0.17.0

Highlights of the private development versions, in short.

- **0.16** FPS for every account through the EmberDeck service; optional download of the PawnIO driver for the Intel
  CPU temperature during setup.
- **0.15** Security audit and hardening, release checks with SBOM, game detection with anti-cheat and other launchers.
- **0.14** Branded installer (all users or just me), first-run setup, ten dashboard templates, guided tour,
  Help & info.
- **0.8 to 0.13** Themes with light and dark variants, own backgrounds and Wallpaper Engine, widget builder, global
  hotkeys, PC actions, profiles and daily backups, media view with live spectrum, swipeable pages.
- **0.1 to 0.7** Touch dashboard with fixed views for Gaming, Media, Development, Discord Stream and Standby, Codex
  and Claude Code integration with approvals, Home Assistant, OLED protection, automatic views.

[Unreleased]: https://github.com/morty8170/EmberDeck/compare/v0.19.0...HEAD
[0.19.0]: https://github.com/morty8170/EmberDeck/releases/tag/v0.19.0
[0.18.0]: https://github.com/morty8170/EmberDeck/releases/tag/v0.18.0
[0.17.0]: https://github.com/morty8170/EmberDeck/releases/tag/v0.17.0
