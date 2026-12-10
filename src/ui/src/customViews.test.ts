import { describe, expect, it } from "vitest";
import { customViews, isFreeLayout } from "./customViewRules";
import { defaultProfile, validateProfile } from "./profile";

describe("free layout views (perso)", () => {
  it("keeps Start free and the other views fixed by default", () => {
    const profile = defaultProfile();
    expect(isFreeLayout(profile, "standard")).toBe(true);
    expect(isFreeLayout(profile, "gaming")).toBe(false);
    expect(customViews(profile)).toEqual([]);
  });
  it("uses only known views and ignores Start or junk", () => {
    const profile = defaultProfile();
    (profile.settings as { customViews?: unknown }).customViews = ["gaming", "standard", "nope", 3, "standby"];
    expect(customViews(profile)).toEqual(["gaming", "standby"]);
    expect(isFreeLayout(profile, "gaming")).toBe(true);
    expect(isFreeLayout(profile, "media")).toBe(false);
    (profile.settings as { customViews?: unknown }).customViews = "gaming";
    expect(customViews(profile)).toEqual([]);
  });
  it("survives profile validation", () => {
    const profile = defaultProfile();
    (profile.settings as { customViews?: unknown }).customViews = ["discord"];
    const checked = validateProfile(JSON.parse(JSON.stringify(profile)));
    expect(customViews(checked)).toEqual(["discord"]);
  });
});
