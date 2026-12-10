import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setLanguage } from "./i18n";
import {
  appControlMessages, blockedParts, componentText, isAppControlMessage, securityHint, securitySettingsEvent, showGuide, signatureText, summaryText, visibleParts,
} from "./security";
import type { SecurityComponent, SecurityReport } from "./types";

const part = (over: Partial<SecurityComponent> = {}): SecurityComponent => ({ id: "restart", state: "ok", evidence: "probe", cause: null, lastBlocked: null, detail: null, ...over });
const report = (over: Partial<SecurityReport> = {}): SecurityReport => ({
  checkedAt: "2026-12-10T10:00:00Z",
  windows: { build: 26100, revision: 8200, version: "24H2" },
  smartAppControl: { state: "off", source: "defender", reenable: "direct" },
  smartScreen: "on",
  signature: { state: "notSigned", publisher: null },
  components: [part(), part({ id: "cpuSensor" })],
  summary: "ok",
  reenableHint: false,
  ...over,
});

afterEach(() => setLanguage("de"));

describe("Sicherheit & Kompatibilität", () => {
  it("knows the exact texts the host sends for a blocked start", () => {
    const host = readFileSync(join(__dirname, "../../EmberDeck/Services/AppControl.cs"), "utf8");
    for (const text of appControlMessages) expect(host).toContain(`"${text}"`);
    expect(isAppControlMessage(appControlMessages[0])).toBe(true);
    expect(isAppControlMessage("Spiel nicht gefunden.")).toBe(false);
  });

  it("opens the settings through the same event as the guides", () => {
    // Read as text: IntegrationGuide needs a browser window to load.
    expect(readFileSync(join(__dirname, "IntegrationGuide.tsx"), "utf8")).toContain(`openSettingsEvent = "${securitySettingsEvent}"`);
  });

  it("says confirmed only with proof and suspected otherwise", () => {
    expect(componentText(part({ state: "blocked", cause: "smartAppControl" }))).toMatch(/^Bestätigt: die Intelligente App-Steuerung blockiert es\./);
    expect(componentText(part({ state: "suspected", evidence: "event", lastBlocked: "2026-12-10T09:00:00Z" }))).toMatch(/^Vermutet:/);
    expect(componentText(part({ state: "blocked", id: "programs", evidence: "launch", detail: "tool.exe", cause: "appLocker" }))).toContain("„tool.exe“ wurde nicht gestartet.");
    expect(componentText(part({ lastBlocked: "2026-12-10T09:00:00Z" }))).toContain("Zuletzt blockiert");
  });

  it("does not warn about Smart App Control alone and drops signature hints once signed", () => {
    // Smart App Control on, unsigned, nothing blocked: a calm note with the guide, no warning.
    const unsigned = report({ smartAppControl: { state: "on", source: "defender", reenable: "direct" }, summary: "attention" });
    expect(summaryText(unsigned)[0]).toBe("Alles läuft, Windows prüft EmberDeck genauer");
    expect(showGuide(unsigned)).toBe(true);
    expect(blockedParts(unsigned)).toHaveLength(0);
    // The same PC with a signed EmberDeck: nothing to explain any more.
    const signed = report({ smartAppControl: { state: "on", source: "defender", reenable: "direct" }, signature: { state: "trusted", publisher: "Example" } });
    expect(showGuide(signed)).toBe(false);
    expect(signatureText(signed)).toContain("Example");
    // Off and unsigned, nothing blocked: no guide either.
    expect(showGuide(report())).toBe(false);
  });

  it("counts proven blocks for the tile and the summary", () => {
    const blocked = report({ summary: "blocked", components: [part({ state: "blocked", cause: "smartAppControl" }), part({ id: "cpuSensor", state: "blocked", evidence: "service" })] });
    expect(summaryText(blocked)[0]).toBe("Windows blockiert 2 EmberDeck-Teile");
    expect(securityHint(blocked)).toBe("2 Teile blockiert");
    expect(securityHint(report())).toBe("Windows-Schutz, blockierte Teile, Signatur");
    expect(securityHint(undefined)).toBe("Windows-Schutz, blockierte Teile, Signatur");
  });

  it("hides a service that is not installed", () => {
    expect(visibleParts(report({ components: [part(), part({ id: "cpuSensor", state: "absent", evidence: "none" })] })).map((c) => c.id)).toEqual(["restart"]);
  });

  it("speaks English with the English names of the Windows settings", () => {
    setLanguage("en");
    expect(summaryText(report())[0]).toBe("No problems with Windows protection");
    expect(componentText(part({ state: "blocked", cause: "smartAppControl" }))).toMatch(/^Confirmed: Smart App Control blocks it\./);
  });
});
