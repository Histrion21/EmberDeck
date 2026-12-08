// First-run setup state. The setup only opens for a profile that started as a first run (it carries
// `onboarding.step`); profiles from before 0.14 have no onboarding field and are never sent through it.
import { defaultProfile } from "../profile";
import { setupSteps, type Profile, type SetupStep } from "../types";
import type { Language } from "../i18n";

export { setupSteps };

/** Default profile for a PC without a saved profile: same defaults, plus the setup at its first step. */
export function firstRunProfile(language: Language = "de"): Profile {
  const profile = defaultProfile();
  profile.settings.language = language;
  profile.settings.onboarding = { step: "welcome" };
  return profile;
}

export const needsSetup = (profile: Profile) => {
  const o = profile.settings.onboarding;
  return !!o && !o.setup && o.step !== undefined;
};

/** Steps of a path. The display step only appears when there is more than one monitor to choose from. */
export function stepsFor(path: "quick" | "custom", monitors: number): SetupStep[] {
  const steps: SetupStep[] = path === "quick" ? ["welcome", "display", "summary"] : [...setupSteps];
  return monitors > 1 ? steps : steps.filter((s) => s !== "display");
}
export function nextStep(path: "quick" | "custom", monitors: number, step: SetupStep): SetupStep | null {
  const steps = stepsFor(path, monitors);
  const index = steps.indexOf(step);
  return index >= 0 && index < steps.length - 1 ? steps[index + 1] : null;
}
export function previousStep(path: "quick" | "custom", monitors: number, step: SetupStep): SetupStep | null {
  const steps = stepsFor(path, monitors);
  const index = steps.indexOf(step);
  return index > 0 ? steps[index - 1] : null;
}

/** "What's new" once per version after an update; not on a first run (that one shows the setup). */
export function showWhatsNew(profile: Profile, version: string): boolean {
  if (!version) return false;
  const o = profile.settings.onboarding;
  if (o?.step !== undefined && !o.setup) return false;
  return o?.seenVersion !== version;
}

export { validOnboarding } from "./validate";
