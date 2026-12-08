import { describe, expect, it } from "vitest";
import { defaultProfile, validateProfile } from "../profile";
import type { Snapshot } from "../types";
import { firstRunProfile, needsSetup, nextStep, previousStep, setupSteps, showWhatsNew, stepsFor } from "./state";
import { chaptersFor } from "./tourChapters";

describe("onboarding state", () => {
  it("a profile from before 0.14 (no onboarding field) never starts the setup", () => {
    expect(needsSetup(defaultProfile())).toBe(false);
  });

  it("a fresh profile starts at the welcome step and resumes where it stopped", () => {
    const fresh = firstRunProfile();
    expect(needsSetup(fresh)).toBe(true);
    expect(fresh.settings.onboarding?.step).toBe("welcome");
    fresh.settings.onboarding!.step = "design";
    const reloaded = validateProfile(JSON.parse(JSON.stringify(fresh)));
    expect(needsSetup(reloaded)).toBe(true);
    expect(reloaded.settings.onboarding?.step).toBe("design");
  });

  it("skipped or finished setup stays closed", () => {
    for (const setup of ["done", "skipped"] as const) {
      const p = firstRunProfile();
      p.settings.onboarding = { ...p.settings.onboarding, setup };
      expect(needsSetup(p)).toBe(false);
    }
  });

  it("the quick path only asks for the display when there is a choice", () => {
    expect(stepsFor("quick", 1)).toEqual(["welcome", "summary"]);
    expect(stepsFor("quick", 2)).toEqual(["welcome", "display", "summary"]);
    expect(stepsFor("custom", 1)).toEqual(setupSteps.filter((s) => s !== "display"));
    expect(stepsFor("custom", 3)).toEqual([...setupSteps]);
    expect(nextStep("custom", 2, "interests")).toBe("preset");
    expect(previousStep("custom", 2, "interests")).toBe("display");
    expect(nextStep("custom", 2, "summary")).toBeNull();
  });

  it("drops unknown onboarding data instead of rejecting the profile (and then no setup opens)", () => {
    const p = firstRunProfile() as unknown as { settings: { onboarding: unknown } };
    p.settings.onboarding = { step: "nowhere" };
    const loaded = validateProfile(p);
    expect(loaded.settings.onboarding).toBeUndefined();
    expect(needsSetup(loaded)).toBe(false);
    p.settings.onboarding = { tour: { done: "basics" } };
    expect(validateProfile(p).settings.onboarding).toBeUndefined();
  });

  it("what's new appears once after an update, never on a first run", () => {
    const existing = defaultProfile();
    expect(showWhatsNew(existing, "0.14.0")).toBe(true);
    existing.settings.onboarding = { seenVersion: "0.14.0" };
    expect(showWhatsNew(existing, "0.14.0")).toBe(false);
    expect(showWhatsNew(firstRunProfile(), "0.14.0")).toBe(false);
    expect(showWhatsNew(existing, "")).toBe(false);
  });
});

describe("tour chapters", () => {
  const snapshot = (over: Partial<Snapshot> = {}) => ({ haStatus: "Nicht eingerichtet", codex: { status: "Nicht verbunden", sessions: [] }, claude: { status: "", sessions: [] }, monitors: [], sensors: [], oledActive: false, ...over }) as Snapshot;
  it("only explains what this setup uses", () => {
    const p = defaultProfile();
    const ids = chaptersFor(p, snapshot()).map((c) => c.id);
    expect(ids).toContain("basics");
    expect(ids).toContain("edit");
    expect(ids).not.toContain("smarthome");
    expect(ids).not.toContain("ai");
    const withHa = chaptersFor(p, snapshot({ haStatus: "Verbunden" })).map((c) => c.id);
    expect(withHa).toContain("smarthome");
    p.settings.onboarding = { interests: ["ai"] };
    expect(chaptersFor(p, snapshot()).map((c) => c.id)).toContain("ai");
  });
  it("finished chapters are not offered again", () => {
    const p = defaultProfile();
    p.settings.onboarding = { tour: { done: ["basics"] } };
    expect(chaptersFor(p, snapshot(), { pendingOnly: true }).map((c) => c.id)).not.toContain("basics");
    expect(chaptersFor(p, snapshot()).map((c) => c.id)).toContain("basics");
  });
});
