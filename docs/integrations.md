# Optional integrations

EmberDeck works without any of these. Each integration can be set up and removed at any time, and widgets that need
a missing integration say so instead of showing invented values. During the first-run setup, presets replace such
widgets with a fitting alternative.

**Settings → Help & info → Check connections** shows the
state of each integration, with a direct way to the fix for Home Assistant, weather, Discord and FPS.

**Guides in the app:** Home Assistant and Discord have an optional step-by-step guide in EmberDeck that stays folded
until you open it (**Guide: connect Home Assistant**, **Guide: connect Discord**). You find it in the first-run setup
(step **Connections**), under **Settings → Home Assistant**, under **Settings → Integrations** and in the settings of
the **Home switches** widget. Widgets without their connection lead there with **Set up** or **Guide and setup**.
**Full guide in the browser** opens this page, or its [German version](integrations.de.md) when the interface is
German.

- [Home Assistant](#home-assistant)
- [Weather](#weather)
- [Discord](#discord)
- [AI coding agents: Codex and Claude Code](#ai-coding-agents-codex-and-claude-code)
- [Games and FPS](#games-and-fps)
- [Hardware sensors](#hardware-sensors)

## Home Assistant

**What you get:** switch lights, plugs, fans, scenes and scripts with the **Home switches** widget, see your next
appointments in the **Calendar** widget and Standby view, and receive household notifications on the panel.
EmberDeck connects only to your own Home Assistant in your network; it never changes your automations.

**You need:** the address of your Home Assistant (for example `http://homeassistant.local:8123`) and a
*long-lived access token*.

1. In Home Assistant, open your user profile → **Security** → **Long-lived access tokens** → **Create token**. Give it
   a name such as "EmberDeck" and copy the token.
2. In EmberDeck open **Settings → Home Assistant**, switch on **Connect Home Assistant**, enter the address, paste
   the token and choose **Save connection**. In the first-run setup, the address, the token and **Connect** are
   enough. **Send test notification** checks the way back.
3. Add a **Home switches** widget and pick its entities in the widget's settings.

**Security:**

- The token is encrypted with Windows DPAPI for your Windows account and bound to the address. If you change the
  address later, the token is not sent to the new one.
- `https://` addresses are preferred. Plain `http://` works only for local network addresses (EmberDeck warns you);
  public `http://` addresses are refused.
- **Delete token and disconnect** removes the token from your PC. To revoke it
  completely, also delete it in Home Assistant.

**Notifications from Home Assistant:** let an automation fire the event `emberdeck_notification`:

```yaml
actions:
  - event: emberdeck_notification
    event_data:
      tag: washer            # same tag = replaces the previous notification
      title: Washing machine finished
      message: The programme is done.
      priority: normal       # or "high"
```

Send `tag` with `clear: true` to remove that notification again. EmberDeck can also report every state change of
entities you list in **Settings → Home Assistant** (one entity ID per line).

**Common problems:** wrong address or port, a token from another user or one that was deleted, Home Assistant only
reachable through a VPN or reverse proxy. See [troubleshooting](troubleshooting.md#home-assistant-is-not-reachable).

## Weather

**What you get:** current conditions, the next hours and the coming days in the **Weather** widget and the Standby
view. Data from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), free for non-commercial use; no account or key.

**Set up:** **Settings → Weather**, search for your place and choose Celsius or Fahrenheit. Until a place is set,
EmberDeck makes no weather requests. Only the chosen place or its coordinates are sent to Open-Meteo.

## Discord

**What you get:** the **Discord Stream** view and **Discord** widget show the voice channel you are in, who is talking,
mute and deafen state, quick join for favourite channels and the call time.

Discord only lets applications that it has approved, or their own developers, use its local interface. That is why
you create your own (free) Discord application once:

1. Sign in to the [Discord Developer Portal](https://discord.com/developers/applications) **with the same account
   you use in the Discord desktop app**, and choose **New Application**.
2. Under **OAuth2**, copy the **Client ID** and reset/copy the **Client Secret**.
3. In EmberDeck open **Settings → Integrations → Discord application**, paste both and choose
   **Connect Discord**. In the first-run setup, the fields appear when you open the guide on the Discord card.
4. Keep the Discord desktop app running; EmberDeck connects to it on your PC within a few seconds, without a
   restart.

**Guide and setup** on the Discord widget opens a guide page with these steps, the fields and the live status.

> [!NOTE]
> Using your own application for your own account is a common way to reach Discord's local interface, but Discord
> officially reserves it for approved applications and may suspend an application. The Developer Portal then shows the
> reason and how to appeal. EmberDeck only asks Discord for one access token for your application and then talks to the
> Discord app on your PC; it sends no messages and uses no bot.

**Security:** the Client ID and secret are stored in the Windows Credential Manager. EmberDeck talks to Discord only
through Discord's local connection on your PC (it checks that it belongs to your Windows account) and to
`discord.com` to get its access token. It never uses a personal Discord token, and nothing is sent to other services.
**Remove** deletes the stored application; you can also delete the application in the Developer Portal.

**Limits:** without an application, EmberDeck can open Discord but shows no voice state. (If the game launcher
*Console* is installed and has its own Discord application stored in Windows, EmberDeck uses that one until you enter
yours.) Screen sharing ("Go Live")
cannot be controlled through Discord's interface.

## AI coding agents: Codex and Claude Code

**What you get:** the **Development** view, the **AI Development** and **Usage limits** widgets and
the **AI Center**: current tasks, approvals for commands and file changes on the panel, and the 5-hour
and weekly usage windows with their reset times. Useful if you work with these tools; everyone else can ignore them.

**You need:** the official command-line tools, installed and signed in with your own account:

- **Codex:** install the Codex CLI and sign in with your ChatGPT account. EmberDeck uses the CLI's local app server.
  API-key sign-in is not used for new tasks.
- **Claude Code:** install Claude Code and sign in (`claude auth login`). The Claude desktop app and the CLI do not
  share their sign-in, so sign in the CLI even if the desktop app is already signed in.

EmberDeck stores no AI credentials and does not set up paid API connections. It starts the unchanged original
programs.

**Claude Code status (optional):** in the **AI Center** under Claude, **Connect local Claude** shows the status and messages of Claude sessions you run in a terminal or the desktop app. It adds
EmberDeck's hooks and, if you have none yet, a status line to `%USERPROFILE%\.claude\settings.json`. Your previous
file is backed up and your own settings, hooks and plug-ins stay. **Remove connection**
removes only EmberDeck's entries; do this before uninstalling if you want a clean Claude Code configuration.

**Approvals:** when a task started from EmberDeck wants to run a command or change files, the panel shows exactly what
will happen, and a large **Approval waiting** button stays visible until you decide. If the
connection is lost, the request is declined, never approved automatically.

**Usage refresh:** to keep the Claude usage display current, EmberDeck sends a minimal request (".", small model, no
tools) through your Claude Code CLI every 15 minutes while the dashboard is open.

**Limits:** Claude desktop does not provide usage data itself; the values come from the CLI. Approvals of sessions
you started outside EmberDeck are shown but answered in the original session.

## Games and FPS

**What you get:** the **Gaming** view and **Games** widget with your installed games, the running game,
FPS with 1 % and 0.1 % lows and frame time.

- **Library:** installed Steam and Epic Games titles appear automatically and can be started with a tap.
- **Running games** are also detected from Ubisoft Connect, the Windows games list (Battle.net, EA app, Xbox and
  others), typical game folders and unknown full-screen programs, also with anti-cheat. Browsers, video players and
  Wallpaper Engine are left out. You can add process names in **Settings → Automatic modes**.
- **FPS** come from Windows graphics events. With the installation **for all users**, the EmberDeck service measures
  them for every account. With **just for me**, unlock FPS once (**Enable** in the setup, Help & info or the
  Gaming view); it takes effect after you sign in to Windows again.
- **Artwork:** Steam games use Steam's public images. With an optional free [SteamGridDB](https://www.steamgriddb.com/)
  API key (**Settings → Integrations**, or the guide page **Guide: game covers from SteamGridDB**) EmberDeck fetches
  covers and wide artwork for more games: sign in on steamgriddb.com with Steam, create a key under
  **Profile → Preferences → API** and paste it. The key is stored in the Windows Credential Manager; SteamGridDB only
  learns the names of games that lack a cover.

## Hardware sensors

EmberDeck reads load and temperatures through Windows and [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor).

- **CPU package temperature** works on **Intel processors** and on **AMD processors from Zen** (Ryzen, Threadripper,
  EPYC; family 17h and later) with the installation for all users: the EmberDeck service reads it through the PawnIO
  driver, on AMD from the same temperature register that Linux (`k10temp`) and LibreHardwareMonitor use. On the first
  Ryzen 1000/2000 X models and Threadripper 1000/2000 the known offset is removed, so the value is the die temperature.
  AMD support is new and not yet tried on a real AMD processor; please report wrong values. If the driver is missing, the setup downloads the official signed version (2.2.0)
  and checks it; this is pre-selected and can be unticked under **Optionen**. The driver stays installed when you remove
  EmberDeck because other hardware tools use it too.
- On older AMD processors (before Zen) and with the installation just for me, the CPU temperature is shown as unavailable, with the
  reason in **Settings → Sensor status**.
- GPU load, temperature and memory depend on the graphics driver (AMD, NVIDIA and Intel are read without
  administrator rights). Values that are not available stay empty. If the PC has an integrated GPU next to a graphics
  card, the hardware widgets show the graphics card (the adapter with the most video memory); any other adapter can be
  picked in the widget's settings.
- **FPS** come from the graphics events of Windows (DXGI, Direct3D 9 and the kernel graphics driver, the same events
  PresentMon reads), so they work the same with AMD, NVIDIA and Intel graphics.
