# Troubleshooting

Start with **Settings → Help & info → Check connections**. It
shows the state of Home Assistant, weather, sensors, FPS, audio, Codex, Claude Code, Discord and the network, with a
direct way to the fix for several of them.

- [Windows protected your PC (SmartScreen)](#windows-protected-your-pc-smartscreen)
- [EmberDeck does not start](#emberdeck-does-not-start)
- [The second screen is not used or not found](#the-second-screen-is-not-used-or-not-found)
- [Touching the panel controls the wrong screen](#touching-the-panel-controls-the-wrong-screen)
- [Everything is too small or too large](#everything-is-too-small-or-too-large)
- [A widget shows no data](#a-widget-shows-no-data)
- [CPU temperature or FPS are missing](#cpu-temperature-or-fps-are-missing)
- [Home Assistant is not reachable](#home-assistant-is-not-reachable)
- [A token, key or secret is rejected](#a-token-key-or-secret-is-rejected)
- [The screen stays black (OLED protection)](#the-screen-stays-black-oled-protection)
- [The taskbar disappeared from the panel](#the-taskbar-disappeared-from-the-panel)
- [Updating does not work](#updating-does-not-work)
- [Restore my dashboards or start over](#restore-my-dashboards-or-start-over)
- [Reporting a problem](#reporting-a-problem)

## Windows protected your PC (SmartScreen)

EmberDeck's setup is not code-signed yet. Code-signing certificates cost money every year, and Windows SmartScreen
warns about every program that is new and unsigned, whether it is safe or not.

1. Make sure the file comes from this repository's **Releases** page.
2. Compare its checksum with `SHA256SUMS.txt` from the same release:
   `Get-FileHash -Algorithm SHA256 .\EmberDeck-Setup-<version>.exe`
3. In the SmartScreen window choose **More info** → **Run anyway**.

Please do not turn SmartScreen or your antivirus off.

**Smart App Control** (Windows 11) blocks unsigned programs completely and offers no *Run anyway*. EmberDeck cannot
be installed while it is on. Windows only lets you turn Smart App Control back on by resetting or reinstalling
Windows, so do not switch it off just for EmberDeck. A signed build may follow later.

## EmberDeck does not start

- **WebView2 is missing:** run the setup again; it offers to install the Microsoft Edge WebView2 Runtime (or
  [download it from Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/)).
- **Nothing happens at sign-in:** autostart only opens EmberDeck when the chosen panel is connected, and waits up to
  30 seconds for Windows to find it. Connect the panel and start EmberDeck from the Start menu.
- **It is already running:** EmberDeck runs once per data folder. Look for its window on the panel, or use your
  show/hide hotkey if you set one.
- **Still nothing:** open `%LOCALAPPDATA%\EmberDeck\emberdeck.log`. It contains only error types and areas, no
  personal content, and helps when you [report a problem](#reporting-a-problem).

## The second screen is not used or not found

- In Windows **Settings → System → Display**, the panel must be set to **Extend these displays**, not *Duplicate*.
- In EmberDeck open **Settings → Windows & monitor** and choose the screen. In the first-run setup, select the
  screen on the map and choose **Show on this screen**.
- If the panel is unplugged while EmberDeck runs, EmberDeck minimises and returns when the panel is back.
- USB panels sometimes need their own driver or a separate power supply; check the panel's manual.

## Touching the panel controls the wrong screen

Windows sometimes assigns a touch panel to the main monitor. Choose **Help & info → Assign touch to the screen** and follow Windows' instructions: touch the screen that shows the text, and press
<kbd>Enter</kbd> on the other screens. The same tool is in Windows **Control Panel → Tablet PC Settings → Setup**.

## Everything is too small or too large

- **Settings → Appearance → Display size** scales the whole interface from 100 % to 175 %, like
  Windows scaling. Text already grows with the resolution; small wide panels such as 1540 × 720 look best at 100 %.
- **Font size** in the same place changes only the text.
- Portrait panels get their own arrangement of the Home pages. If the panel is rotated in Windows later, or EmberDeck
  picks the wrong orientation, set it under **Settings → Pages & profiles → Orientation** (**Ausrichtung**).

## A widget shows no data

- The widget says what is missing; tap it or check **Check connections**.
- **Weather:** a location is needed (**Settings → Weather**) and an internet connection.
- **Media:** only players that report to Windows appear (most music apps and browsers do). Start playback once.
- **Home switches, calendar:** need [Home Assistant](integrations.md#home-assistant).
- **Discord, AI widgets:** need their [integration](integrations.md).
- **Sensors:** **Settings → Sensor status** shows the last reading and explains missing values. Some boards and
  graphics drivers simply do not report certain values; EmberDeck then shows them as unavailable.

## CPU temperature or FPS are missing

**Settings → Sensor status** and **Help & info** tell you which of these applies:

| Reason | Fix |
| --- | --- |
| The processor is neither Intel nor AMD from Zen on (older AMD processors are not read) | None at the moment |
| The PawnIO driver is missing | Run the setup again (for all users) and tick the PawnIO option, or install PawnIO from its official page |
| EmberDeck is installed just for you, so there is no service | Reinstall for all users (uninstall first; your data stays) |
| FPS are missing and **Enable** is offered (installation just for you) | Choose **Enable** and sign in to Windows again |
| FPS are missing although a game runs (the game was not detected) | Add its process name in **Settings → Automatic modes** |

## Home Assistant is not reachable

- Open the same address in a browser on this PC. If that fails, the address, port or network is the problem.
- Use the address including the port, for example `http://homeassistant.local:8123`. If `.local` names do not work in
  your network, use the IP address.
- Public `http://` addresses are refused for safety; use `https://` or your local address.
- After changing the address, paste the token again (tokens are bound to the address on purpose).
- If you use a reverse proxy, it must allow WebSocket connections.

## A token, key or secret is rejected

- **Home Assistant:** the token may have been deleted or belong to another user. Create a new long-lived token and
  save it again.
- **Discord:** check the Client ID and reset the Client Secret in the Developer Portal; the application must belong to
  the account that is signed in to Discord on this PC.
- **SteamGridDB:** create a new key on the SteamGridDB website and save it under **Settings → Integrations**.
- **Codex / Claude Code:** EmberDeck uses the sign-in of the official CLI tools. Sign in again there
  (`claude auth login`, or the Codex sign-in).

Never post a token or key in an issue. Masked values like `abcd…` are enough.

## The screen stays black (OLED protection)

Double-tap (or double-click) the black screen, or press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd>. If
EmberDeck has stopped, the black screen closes by itself after five seconds.

## The taskbar disappeared from the panel

That is intended: while the panel is a secondary screen, EmberDeck hides the Windows taskbar on it. Turn it off in
**Settings → Windows & monitor**. Turning it off and uninstalling EmberDeck restore your previous Windows setting.

## Updating does not work

**Settings → Help & info → Updates** shows what happened.

| Message | What to do |
| --- | --- |
| GitHub is limiting requests right now | Wait a while and tap **Check now** again. |
| Update check failed | Check the internet connection. Firewalls must allow `api.github.com`, `github.com` and `objects.githubusercontent.com`. |
| The update signature is invalid / the installer checksum does not match | Nothing was installed. Download the new setup from the [releases](../../../releases/latest) yourself, check it against `SHA256SUMS.txt` and report the problem through a [private security report](../SECURITY.md). |
| Update cancelled: the Windows confirmation was declined | An installation for all users needs administrator rights once. Tap **Update now** again and confirm. |
| This copy does not update itself | Test copies with their own data folder (`--data-dir`) are updated by hand from the release page. |

- Close EmberDeck if the setup cannot close it, then run the setup again.
- The installation type cannot be switched during an update (for all users ↔ just for me). Uninstall first (keep the
  data), then install the other type.
- An update can only be cancelled until it starts replacing files. If an update fails while copying files, simply run the setup again; it repairs the installation. Your data is never
  touched by an update.

## Restore my dashboards or start over

- **Settings → Pages & profiles:** restore one of the daily backups from the last 14 days, or switch to another
  profile.
- **Help & info → Reset**: reset the design, the home dashboard or everything. EmberDeck saves the
  current state as a profile first.
- **Help & info → Run setup again** runs the setup again without losing anything.
- If EmberDeck reports that the profile cannot be read, it offers the latest backups or a fresh start and leaves the
  damaged file untouched.

## Reporting a problem

1. **Help & info → Save diagnostic report**. It contains only states and counts: no
   credentials, contents, paths or names. Have a look before you share it.
2. [Open a bug report](../../../issues/new/choose) and attach the report. Do not include tokens, addresses, personal
   names or screenshots with private content.
3. Security problems go [through a private report](../SECURITY.md), not an issue.
