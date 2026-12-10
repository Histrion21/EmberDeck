// Perso: which views use a free layout instead of their fixed page (see customViews.tsx). Pure logic, no UI.
import { modes, type Mode, type Profile } from "./types";

/** Views that can switch between the fixed page and a free layout (Start always has a free layout). */
export const customizableModes = modes.filter((m): m is Exclude<Mode, "standard"> => m !== "standard");

export type WithCustomViews = { customViews?: unknown };
/** The views with a free layout, ignoring anything unknown in the profile. */
export function customViews(profile: Profile): Mode[] {
  const value = (profile.settings as WithCustomViews).customViews;
  return Array.isArray(value) ? customizableModes.filter((m) => value.includes(m)) : [];
}
/** True when the view shows its own widget grid instead of the fixed page. */
export const isFreeLayout = (profile: Profile, mode: Mode) => mode === "standard" || customViews(profile).includes(mode);
