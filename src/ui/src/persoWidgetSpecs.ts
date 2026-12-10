// Perso: catalog entries (size and texts) of the widgets added in this fork. Pure data, no UI, so profile.ts can
// import it. Texts are written here in all three languages so the official catalogs stay untouched.
import { language } from "./i18n";
import { validColor, validFont } from "./themes";
import type { WidgetConfig } from "./types";

export const say = (de: string, en: string, fr: string) => {
  const current = language();
  return current === "fr" ? fr : current === "en" ? en : de;
};

const texts = {
  miniclock: {
    name: () => say("Kleine Uhr", "Small clock", "Petite horloge"),
    description: () => say(
      "Uhrzeit und Datum auf kleinem Raum.",
      "Time and date in a small space.",
      "L'heure et la date dans un petit espace.",
    ),
  },
  recenttasks: {
    name: () => say("Letzte Aufgaben", "Recent tasks", "Tâches récentes"),
    description: () => say(
      "Die letzten Sitzungen von Claude Code und Codex; ein Tipp öffnet das KI-Center.",
      "The latest Claude Code and Codex sessions; a tap opens the AI center.",
      "Les dernières sessions Claude Code et Codex ; un appui ouvre le centre IA.",
    ),
  },
};

export const persoWidgetSpecs = {
  recenttasks: { name: "", description: "", minW: 3, minH: 2, w: 4, h: 6 },
  miniclock: { name: "", description: "", minW: 2, minH: 1, w: 2, h: 1 },
};

/** Perso size limits for official widgets: the clock fits in one row (time only, the date hides when too small). */
const officialMinimums: Record<string, { minW?: number; minH?: number }> = { clock: { minH: 1 } };

/** Call after the official catalog was localized: the texts follow the current language on every read. */
export function localizePersoWidgets(catalog: Record<keyof typeof texts, { name: string; description: string }> & Record<string, { minW: number; minH: number }>) {
  for (const [kind, limits] of Object.entries(officialMinimums)) if (catalog[kind]) Object.assign(catalog[kind], limits);
  for (const [kind, entry] of Object.entries(texts) as [keyof typeof texts, (typeof texts)[keyof typeof texts]][]) {
    Object.defineProperty(catalog[kind], "name", { enumerable: true, configurable: true, get: entry.name });
    Object.defineProperty(catalog[kind], "description", { enumerable: true, configurable: true, get: entry.description });
  }
}

// Perso: own style of each clock widget (UI in ClockStyle.tsx).
export interface ClockStyle { font?: string; color?: string; weight?: number }
const weights = [300, 500, 700, 900] as const;
export type WithClockStyle = WidgetConfig & { persoClock?: unknown };

/** The valid part of a widget's clock style. */
export function clockStyle(config: WidgetConfig): ClockStyle {
  const value = (config as WithClockStyle).persoClock;
  if (!value || typeof value !== "object") return {};
  const { font, color, weight } = value as Record<string, unknown>;
  return {
    ...(typeof font === "string" && validFont(font) ? { font } : {}),
    ...(validColor(color) ? { color: color as string } : {}),
    ...(typeof weight === "number" && (weights as readonly number[]).includes(weight) ? { weight } : {}),
  };
}
