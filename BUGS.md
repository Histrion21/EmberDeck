# Known limitations and fixed bugs

## Open

| Priority | Finding | Effect / what is still missing |
| --- | --- | --- |
| Medium | OLED protection across two monitors and different scaling (DPI) only tried on one setup | Touch works on a real panel; other panels, scaling factors and monitor combinations are not checked yet |
| Medium | Claude Desktop does not provide status line data | Account limits, reset times and context come from the separately signed-in Claude Code CLI; without its data the values stay unavailable or old |
| Medium | Interactive Claude Code CLI approvals not yet tried live | Observation and session isolation are tested; the actual way back of a permission request still needs a live check |
| Medium | Media transport actions not tried with every player | Media control uses Windows media sessions; players that do not report their controls cannot be controlled |
| Medium | Home Assistant not tried against a real installation in the published tests | The connection code is there and tested with fixtures; no smart home events are claimed as verified |
| Medium | MCP form/URL elicitation not fully supported | Only a visible decline or cancel; never accepted automatically |
| Medium | Discord voice features need your own Discord application | Without it, no voice, mute or participant status is shown; the pop-out is experimental. Discord officially reserves its local interface for approved applications and may suspend an own application (the Developer Portal shows why) |
| Low | Discord stream notification (someone starts "Go Live") not built | Checked: whether Discord reports stream starts over the local interface needs a live test; watching cannot be started from outside Discord, a stream window could only be moved and sized once opened, and only all of Discord can be muted |
| Low | Theme editor colours, the mixer app choice and the in-app update screen tried in the browser preview and the showcase | The update screen and the non-elevated restart after an update need a real update from 0.20.0 to a later version to be seen end to end |
| Medium | On Home pages the music island sits at the top centre, over widgets (for example the "Claude Code" title in the AI & development template, values in the system monitor) | On fixed views it was moved in 0.17; idea: only show it when no widget is at the top centre, or as part of the menu bar |
| Low | Portrait layout tried in the browser preview and the showcase at 600 × 1024 and 480 × 800, not yet on a physical portrait panel | The automatic arrangement uses half or full width; fixed views (Gaming, Media …) keep their own responsive layout |
| Low | AMD CPU temperature (Zen) implemented after Linux k10temp and LibreHardwareMonitor, but not yet tried on a real AMD processor | The reference PC has an Intel CPU; please report wrong or missing values. Older AMD processors (before Zen) get no CPU temperature |
| Low | Only German and English; the English texts were translated without a native speaker's review | Feedback on wording is welcome; another language needs a catalog next to `src/ui/src/locales/en.ts` |
| Low | No backup key for update signatures | Losing or leaking the key means one manually installed version with a new key (docs/security/UPDATES.md) |
| High | No code-signing certificate | The setup is unsigned; SmartScreen warns the first time. With Windows 11 Smart App Control on, Windows blocks unsigned EmberDeck files completely (error 4551): the setup and updates, and it can also start blocking an installed EmberDeck (restart, autostart, the CPU-temperature service at boot, the uninstaller). A window that is already open keeps working. **Settings → Security & compatibility** and the setup show what Windows blocks. The signing path (`Build.ps1 -Sign` or `EMBERDECK_SIGN=1`, all EXE and DLL files, Certum timestamp, signature check) is prepared and off; only its readiness check is tried (docs/security/CODE_SIGNING.md) |
| Medium | Security & compatibility: some states only tried on one PC | Checked on Windows 11 26300 with Smart App Control off (real) and with simulated states in tests. A real block with Smart App Control on was seen before the feature existed, not with it. On this build the direct link to the Smart App Control page lands on the Windows Security start page while it is off, so EmberDeck then opens App & browser control. Smart App Control in evaluation mode, another antivirus (no Defender status) and App Control/AppLocker policies are only simulated |
| Low | An update or repair cannot be cancelled once it replaces files | Inno Setup does not restore replaced files, so the setup only offers **Cancel** until then (a new installation until all files are copied). If an update fails halfway, running the setup again repairs it (user data untouched) |
| Low | Switching the installation type (all users ↔ just me) | The setup keeps the existing type; switching needs an uninstall first |

## Fixed

- Unreleased: A window that opened while OLED protection was on (for example a Windows error message) appeared above
  the black screen and stayed there; the black screen now moves back in front within half a second.
- Unreleased: OLED protection failed with "An Application Control policy has blocked this file" when Smart App
  Control refused the second `EmberDeck.exe` it started; the black screen now runs inside EmberDeck itself, and the app
  no longer starts any of its own files.
- Unreleased: After an automatic update EmberDeck came back with administrator rights and the Discord connection was
  refused until a manual restart; the updater no longer starts the installer elevated.
- Unreleased: OLED protection could leave a screen black with no visible way back (for example after removing the
  widget); the black screen explains how to end it and the deck always offers **End OLED protection**.
- Unreleased: Dragging a widget into a place without room only reported "Invalid widget position or size"; the layout
  springs back and the widget is marked red with a reason.
- Unreleased: The mixer widget showed a half strip at its edge and listed background tools; it shows whole strips and
  only the apps people adjust (adjustable on the widget).
- Unreleased: Small Discord widgets had no way to the setup; accent dots were oval; album covers took up to 15 s.

- Unreleased: Home pages get their own portrait grid (6 × 12) instead of being scaled; selectable in the setup.
- Unreleased: The setup can be cancelled while installing (a new installation until all files are copied, with roll
  back) and ends on its own page.
- Unreleased: The setup step "Design" at 800 × 480 shows a large preview (title above the choices).
- Unreleased: In "Customise layout" the title bar no longer covers the labels of the hardware, PC controls and
  shortcuts widgets.
- Unreleased: The ping to `1.1.1.1` only runs while a ping is shown.
- Unreleased: CPU temperature on AMD Ryzen through the EmberDeck service; the graphics card is preferred over an
  integrated GPU.
- 0.17.0: In short cards, PC actions, notifications and shortcuts no longer cut off their content; the recommended
  setup template shows its full name.
- 0.17.0: Home switches shortened names even in wide widgets; a few switches now share the full width.
- 0.17.0: In small "AI Development" widgets the output of the running session ran over the limit labels.
- 0.17.0: The music island covered card titles in the Development and Discord Stream views; it now appears only on
  Home and Gaming.
- The CPU temperature needs a Windows permission that the EmberDeck service (installation for all users) provides;
  the dashboard then reads it on every start.
- The narrow side bar, an unclear automatic main button and page arrows with only one page were removed; labelled
  touch actions, the view picker and "Customise layout" replace them. Picking a view by hand pauses the automatic
  switch visibly.
- Volume sliders have larger handles, thicker tracks, larger step buttons and labels; settings, mixer and dialog
  actions were enlarged.
- Sensor warnings are checked in the host for every configured sensor widget, whichever page is visible, without
  repeating until the value drops again.
- Undo and redo keep the layout engine in sync, not only the interface.
- Codex picks a model the provider actually offers instead of a configured one that is unavailable.
- An answer from an old Codex connection is never written to a new connection; approvals that failed unclearly are
  not repeated.
- Home Assistant tokens are bound to their server, so changing the address never sends a stored token elsewhere.
- Programs with start arguments also ask for confirmation, so a script cannot slip through as an ordinary shortcut.
