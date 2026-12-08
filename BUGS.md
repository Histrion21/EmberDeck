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
| Medium | Discord voice features need your own Discord application | Without it, no voice, mute or participant status is shown; the pop-out is experimental |
| Medium | Home pages use a fixed 12 × 6 grid | On portrait screens the dashboard is scaled instead of rearranged; the setup itself adapts |
| Medium | On Home pages the music island sits at the top centre, over widgets (for example the "Claude Code" title in the AI & development template, values in the system monitor) | On fixed views it was moved in 0.17; idea: only show it when no widget is at the top centre, or as part of the menu bar |
| Low | Only German and English; the English texts were translated without a native speaker's review | Feedback on wording is welcome; another language needs a catalog next to `src/ui/src/locales/en.ts` |
| Low | No backup key for update signatures | Losing or leaking the key means one manually installed version with a new key (docs/security/UPDATES.md) |
| Low | No code-signing certificate | The setup is unsigned; SmartScreen warns the first time. The signing path (`Build.ps1 -Sign`) is prepared but not tried |
| Low | The branded setup cannot be cancelled while it copies files | Cancelling before the start and an error page exist; if an update fails halfway, running the setup again repairs it (user data untouched) |
| Low | Switching the installation type (all users ↔ just me) | The setup keeps the existing type; switching needs an uninstall first |
| Low | Setup step "Design" at 800 × 480 | The preview is very small; changes still show immediately in the dashboard behind it |
| Low | "Customise layout": the title bar of the hardware widget covers the CPU/GPU/RAM labels | Only in edit mode, purely visual; visible in `docs/media/edit-mode.webp` |
| Low | Network widget: the ping to 1.1.1.1 runs every 5 s, even without a network widget | Disclosed in `docs/PRIVACY.md`; better to ping only when a network value is shown |

## Fixed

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
