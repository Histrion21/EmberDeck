import { describe, expect, it } from "vitest";
import { defaultProfile } from "./profile";
import { detectMode } from "./modes";
import type { Snapshot } from "./types";

const base = { sensors: [], oledActive: false, monitors: [], haStatus: "", codex: { status: "", sessions: [] }, claude: { status: "", sessions: [] } } as unknown as Snapshot;
const live = { ...base, media: { available: true, playing: true }, discord: { ready: true, voice: { id: "1", name: "Lounge" } }, activity: { foreground: "explorer", idleSeconds: 0, processes: [] } } as Snapshot;

describe("customisable automatic modes", () => {
  it("keeps the previous fixed priority without rules", () => {
    expect(detectMode(live, defaultProfile().settings)).toBe("discord");
  });
  it("respects a custom order and disabled modes", () => {
    const settings = { ...defaultProfile().settings, modeRules: { order: ["media" as const, "discord" as const] } };
    expect(detectMode(live, settings)).toBe("media");
    expect(detectMode(live, { ...settings, modeRules: { ...settings.modeRules, disabled: ["media" as const] } })).toBe("discord");
  });
  it("uses the chosen fallback and per-mode triggers", () => {
    const settings = { ...defaultProfile().settings, modeRules: { discordVoice: false, disabled: ["media" as const], fallback: "media" as const } };
    expect(detectMode(live, settings)).toBe("media");
    const dev = { ...live, media: undefined, discord: undefined, activity: { foreground: "WindowsTerminal.exe", idleSeconds: 0, processes: [] } } as Snapshot;
    expect(detectMode(dev, defaultProfile().settings)).toBe("standard");
    expect(detectMode(dev, { ...defaultProfile().settings, modeRules: { developmentApps: ["windowsterminal"] } })).toBe("development");
  });
});
