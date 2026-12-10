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
  todo: {
    name: () => say("Merkzettel", "To-do", "Pense-bête"),
    description: () => say(
      "Eine kleine Liste zum Abhaken, im Profil gespeichert.",
      "A small checklist, saved in the profile.",
      "Une petite liste à cocher, gardée dans le profil.",
    ),
  },
  claudeday: {
    name: () => say("Claude heute", "Claude today", "Activité Claude"),
    description: () => say(
      "Wie lange Claude Code heute gearbeitet hat, in wie vielen Sitzungen und Projekten.",
      "How long Claude Code worked today, in how many sessions and projects.",
      "Le temps de travail de Claude Code aujourd'hui, en sessions et en projets.",
    ),
  },
  gitstatus: {
    name: () => say("Git-Status", "Git status", "État Git"),
    description: () => say(
      "Branch, geänderte Dateien und nicht gepushte Commits des aktuellen Projekts.",
      "Branch, changed files and unpushed commits of the current project.",
      "Branche, fichiers modifiés et commits non poussés du projet en cours.",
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
  todo: { name: "", description: "", minW: 2, minH: 2, w: 2, h: 3 },
  claudeday: { name: "", description: "", minW: 2, minH: 2, w: 2, h: 2 },
  gitstatus: { name: "", description: "", minW: 2, minH: 2, w: 2, h: 2 },
};
/** Widget kinds added in this fork (types.ts adds them to WidgetKind). */
export type PersoWidgetKind = keyof typeof persoWidgetSpecs;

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

// Perso: to-do widget items, kept in the widget's config as persoTodo.
export interface TodoItem { id: string; text: string; done: boolean }
export const todoLimits = { items: 50, text: 200 };
export function todoItems(config: WidgetConfig): TodoItem[] {
  const value = (config as { persoTodo?: unknown }).persoTodo;
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is TodoItem => !!x && typeof x === "object" && typeof x.id === "string" && typeof x.text === "string" && typeof x.done === "boolean")
    .slice(0, todoLimits.items).map((x) => ({ id: x.id, text: x.text.slice(0, todoLimits.text), done: x.done }));
}

// Perso: Claude activity of the day, counted while EmberDeck runs (localStorage, see ClaudeDay.tsx).
export interface ClaudeDay { day: string; workedMs: number; sessions: Record<string, string>; lastAt: number | null }
export const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
/** Adds one observation: time since the last one counts when Claude was working (gaps over 30 s are not counted). */
export function trackClaudeDay(previous: ClaudeDay | null, now: number, working: { id: string; project: string }[]): ClaudeDay {
  const day = dayKey(new Date(now));
  const state: ClaudeDay = previous && previous.day === day ? { ...previous, sessions: { ...previous.sessions } } : { day, workedMs: 0, sessions: {}, lastAt: null };
  if (working.length && state.lastAt !== null) {
    const gap = now - state.lastAt;
    if (gap > 0 && gap <= 30_000) state.workedMs += gap;
  }
  for (const session of working) state.sessions[session.id] = session.project;
  state.lastAt = working.length ? now : null;
  return state;
}
