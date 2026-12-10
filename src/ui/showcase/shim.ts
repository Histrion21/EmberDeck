// Bridge shim for the showcase. Injected as an init script (DevTools) into the REAL EmberDeck host, which runs with
// its own empty --data-dir. The page keeps talking to the host for its profile and backups only (allowlist below);
// every event the host pushes (sensors, media, audio devices, monitors, notifications, agent accounts …) is dropped and
// replaced by the invented demo bundle, and every other command is answered here, so nothing done in the showcase page
// can change the volume, open an overlay, start a program, call Home Assistant or start an AI task. (The host process
// itself still runs its own background services; see docs/development.md.)
// Runs inside the page: the function must stay self-contained (no imports, no outer variables).
import type { DemoBundle } from "./demo-data";

export function installShim(demo: DemoBundle) {
  type Msg = { id?: string; event?: string; data?: unknown; result?: unknown; error?: string };
  const w = window as unknown as Record<string, any>;
  const real = w.chrome?.webview;
  if (!real || w.__showcase) return;
  const forward = new Set(["init", "profile.save", "profile.preserve", "profiles.list", "profiles.create", "profiles.switch",
    "profiles.rename", "profiles.delete", "backups.list", "backups.read", "fonts.list"]);
  const listeners: ((event: { data: unknown }) => void)[] = [];
  const pendingInit = new Set<string>();
  const state = { version: "", gaming: false, fresh: false, playing: true, media: true, volume: 0.62, mute: false, mic: false, oled: false, spectrum: 0, dropped: 0, calls: [] as string[] };
  w.__showcase = state;
  const emit = (data: unknown) => listeners.slice().forEach((fn) => { try { fn({ data }); } catch (e) { console.error(e); } });
  const t0 = Date.now();
  const snapshot = () => {
    const base = structuredClone(state.gaming ? demo.gamingSnapshot : demo.snapshot) as any;
    const t = (Date.now() - t0) / 1000;
    base.time = new Date().toISOString();
    base.sensors = base.sensors.map((s: any, i: number) => {
      const a = demo.wobble[s.id] ?? 0;
      return { ...s, value: Math.round((s.value + a * (Math.sin(t / 3.1 + i) * .6 + Math.sin(t / 1.3 + i * 2) * .4)) * 10) / 10 };
    });
    base.oledActive = state.oled;
    // A fresh copy: neither Home Assistant nor Discord set up yet (shows the setup guides).
    if (state.fresh) { base.haStatus = "Nicht eingerichtet"; base.haControls = []; base.discord = { ready: false }; }
    if (!state.media) base.media = { available: false };
    else if (base.media) { base.media.playing = state.playing; base.media.position = 96 + (state.playing ? t : 0); base.media.positionAt = Date.now(); }
    const out = base.audio.devices.find((d: any) => d.id === "demo-speakers"); out.volume = state.volume; out.mute = state.mute;
    base.audio.devices.find((d: any) => d.id === "demo-mic").mute = state.mic;
    if (base.fps) base.fps.value = Math.round(144 + Math.sin(t) * 6);
    base.network.downBytes = Math.round(3_150_000 + Math.sin(t / 2) * 900_000);
    // An installed copy that is up to date (the showcase never asks GitHub).
    base.update = { status: "current", current: state.version, canInstall: true, checkedAt: new Date(t0 - 20 * 60_000).toISOString() };
    // Invented Windows protection state (the host's real check never reaches the page).
    base.security = structuredClone(demo.security);
    base.security.checkedAt = new Date(t0 + 30_000).toISOString();
    base.security.components.forEach((c: any) => { if (c.lastBlocked === "") c.lastBlocked = new Date(t0 - 9 * 60_000).toISOString(); });
    return base;
  };
  real.addEventListener("message", (e: MessageEvent) => {
    const m = e.data as Msg;
    // Every event the host pushes carries live data of this PC (snapshot, monitors, notifications, …): drop them all.
    if (m?.event) { state.dropped++; return; }
    if (m?.id && pendingInit.has(m.id)) {
      pendingInit.delete(m.id);
      const r = (m.result ?? {}) as any;
      w.__showcaseRealInit = { snapshot: r.snapshot, app: r.app, notifications: r.notifications };
      state.version = r.version ?? r.app?.version ?? "";
      emit({ ...m, result: { ...r, snapshot: snapshot(), notifications: structuredClone(demo.notifications), requests: [],
        app: r.app && { ...r.app, isolated: false, portable: false, perUser: false, cpuSensorService: true, touch: true, dataDir: "%LOCALAPPDATA%\\EmberDeck" } } });
      return;
    }
    emit(m);
  });
  const answer = (method: string, args: any): unknown => {
    switch (method) {
      case "weather.read": return demo.weather;
      case "weather.search": return [{ id: 1, name: "Sampletown", admin1: "Demo", country: "Demo", latitude: 50, longitude: 10 }];
      case "games.library": return demo.library;
      case "games.cover": return demo.covers[args?.id] ?? null;
      case "games.hero": return demo.heroes[args?.id] ?? null;
      case "ha.events": return demo.calendar;
      case "windows.list": return demo.windows;
      case "media.apps": return [{ id: "demo-player", name: "Demo-Player", icon: null, running: true }];
      case "media.control": if (args?.action === "play" || args?.action === "pause" || args?.action === "toggle") state.playing = !state.playing; return true;
      case "audio.set":
        if (args?.deviceId === "demo-mic" && typeof args.mute === "boolean") state.mic = args.mute;
        else { if (typeof args?.volume === "number") state.volume = args.volume; if (typeof args?.mute === "boolean") state.mute = args.mute; }
        return true;
      case "oled.toggle": state.oled = !state.oled; return true;
      case "audio.spectrum": state.spectrum = args?.enabled ? Date.now() : 0; return true;
      case "settings.read": return { autostartEnabled: true, autostartAvailable: true, integrations: { games: { steamGridDb: false }, discord: { configured: !state.fresh, consoleFallback: false } } };
      case "discord.action": return args?.action === "servers" ? { guilds: [{ id: "3001", name: "Demo server" }] } : args?.action === "channels" ? { channels: [{ id: "2001", name: "Game night", type: 2 }, { id: "2002", name: "Lounge", type: 2 }] } : true;
      case "discord.windows": return [];
      case "display.brightness": return 70;
      case "wallpaper.list": return { available: false, items: [] };
      case "diagnostics.export": return { saved: null };
      // Never asks GitHub: the demo shows an up-to-date copy.
      case "update.check": case "update.install": case "update.page": return null;
      // The demo protection state; Windows Security is never opened.
      case "security.check": return snapshot().security;
      case "security.open": return { opened: true };
      case "project.pick": case "file.pick": case "icon.pick": case "icon.fromFile": case "background.pick": case "background.pickFolder": return null;
      default: return true;
    }
  };
  const fake = {
    addEventListener: (_type: string, fn: (event: { data: unknown }) => void) => { listeners.push(fn); },
    removeEventListener: (_type: string, fn: (event: { data: unknown }) => void) => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
    postMessage: (request: { id: string; method: string; args?: unknown }) => {
      state.calls.push(request.method);
      if (forward.has(request.method)) { if (request.method === "init") pendingInit.add(request.id); real.postMessage(request); return; }
      const result = answer(request.method, request.args);
      setTimeout(() => emit({ id: request.id, result }), 15);
    },
  };
  try { Object.defineProperty(w.chrome, "webview", { value: fake, configurable: true, writable: true }); }
  catch { w.chrome = { ...w.chrome, webview: fake }; }
  if (w.chrome.webview !== fake) throw new Error("showcase shim could not replace chrome.webview");
  setInterval(() => emit({ event: "snapshot", data: snapshot() }), 2000);
  setInterval(() => emit({ event: "notifications", data: structuredClone(demo.notifications) }), 15000);
  // Live spectrum while a visualizer asks for it (24 bands, 0..1): a calm, music-like shape.
  setInterval(() => {
    if (!state.spectrum || !state.playing || Date.now() - state.spectrum > 9000) return;
    const t = (Date.now() - t0) / 1000;
    emit({ event: "spectrum", data: Array.from({ length: 24 }, (_, i) => Math.max(0, Math.min(1, (.75 - i * .022) * (.55 + .45 * Math.abs(Math.sin(t * (2.2 + i * .13) + i)))))) });
  }, 50);
  /** Switches the demo between desktop use and a running game (Gaming view, FPS). */
  w.__showcaseSetGaming = (on: boolean) => { state.gaming = on; emit({ event: "snapshot", data: snapshot() }); };
  /** Pauses or resumes the demo track. */
  w.__showcaseSetPlaying = (on: boolean) => { state.playing = on; emit({ event: "snapshot", data: snapshot() }); };
  /** Removes or restores the media session (no session: no music island). */
  w.__showcaseSetMedia = (on: boolean) => { state.media = on; emit({ event: "snapshot", data: snapshot() }); };
  /** Shows a copy without Home Assistant and Discord, or the fully connected demo again. */
  w.__showcaseSetFresh = (on: boolean) => { state.fresh = on; emit({ event: "snapshot", data: snapshot() }); };
}
