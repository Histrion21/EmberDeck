# Changelog

All notable changes to EmberDeck are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/). Until 1.0.0, a minor version (0.x.0) may change
behaviour; a patch version (0.x.y) only fixes things.

## [Unreleased]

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

[Unreleased]: https://github.com/morty8170/EmberDeck/compare/v0.17.0...HEAD
[0.17.0]: https://github.com/morty8170/EmberDeck/releases/tag/v0.17.0
