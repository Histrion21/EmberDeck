// Interface language (German, English or French).
//
// German is the source language: texts are written in German in the code and translated through the English
// catalogs in ./locales. t() translates at render time; msg() only marks a text that is stored in data (presets,
// labels, tour chapters) so the catalog check finds it, and t() translates it where it is shown.
// Status texts from the host stay German on purpose (the interface compares them, e.g. "Verbunden"); they are
// translated where they are shown, through the host catalog and its patterns ("{0}" stands for a variable part).
import { en } from "./locales/en";
import { enHost } from "./locales/en-host";
import { fr } from "./locales/fr";
import { frHost } from "./locales/fr-host";

export type Language = "de" | "en" | "fr";
export const languages: readonly { id: Language; name: string }[] = [
  { id: "de", name: "Deutsch" },
  { id: "en", name: "English" },
  { id: "fr", name: "Français" },
];

let current: Language = "de";
export const language = (): Language => current;
export function setLanguage(next: Language) {
  current = next;
  if (typeof document !== "undefined") document.documentElement.lang = next;
}

// A language change remounts the interface (DeckContext); the settings section it was made in opens again.
let reopen: string | null = null;
export const reopenAfterLanguageChange = (settingsTab: string) => { reopen = settingsTab; };
export const takeReopen = () => { const tab = reopen; reopen = null; return tab; };

/** German for a German Windows (or setup choice), English for every other language. */
export function detectLanguage(hint?: string | null): Language {
  const tag = (hint || (typeof navigator !== "undefined" ? navigator.language : "") || "").toLowerCase();
  return tag.startsWith("de") ? "de" : tag.startsWith("fr") ? "fr" : "en";
}
export const isLanguage = (value: unknown): value is Language => value === "de" || value === "en" || value === "fr";

/** Locale for dates and numbers: German, or the Windows English variant (British English when Windows is not English). */
export function locale(): string {
  if (current === "de") return "de-DE";
  if (current === "fr") return "fr-FR";
  const tag = typeof navigator !== "undefined" ? navigator.language : "";
  return /^en(-|$)/i.test(tag) ? tag : "en-GB";
}

type Vars = Record<string, unknown>;
const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all)) : text;

/** Host texts with a variable part, compiled once per language: "Fehler: {0}" matches "Fehler: HTTP 401". */
type Catalog = Record<string, string>;
type Pattern = { match: RegExp; to: string; keys: string[] };
const patternCache = new Map<Catalog, Pattern[]>();
function compiled(host: Catalog) {
  let patterns = patternCache.get(host);
  if (patterns) return patterns;
  patterns = Object.entries(host).filter(([from]) => /\{\w+\}/.test(from)).map(([from, to]) => {
    const keys: string[] = [];
    const source = from.split(/(\{\w+\})/).map((part) => {
      const key = /^\{(\w+)\}$/.exec(part)?.[1];
      if (key) { keys.push(key); return "(.+?)"; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
    return { match: new RegExp(`^${source}$`, "s"), to, keys };
  });
  patternCache.set(host, patterns);
  return patterns;
}
function fromPattern(text: string, ui: Catalog, host: Catalog, fallback?: (part: string) => string | undefined): string | undefined {
  for (const p of compiled(host)) {
    const m = p.match.exec(text);
    if (!m) continue;
    const vars: Vars = {};
    p.keys.forEach((key, i) => { const part = m[i + 1]; vars[key] = ui[part] ?? host[part] ?? fallback?.(part) ?? part; });
    return fill(p.to, vars);
  }
  return undefined;
}
const english = (text: string) => en[text] ?? enHost[text] ?? fromPattern(text, en, enHost);
/** French, with English as fallback for texts that are not translated yet (new texts from an update). */
const french = (text: string) => fr[text] ?? frHost[text] ?? fromPattern(text, fr, frHost, english) ?? english(text);

/** Translates a German interface text; {name} placeholders are filled from vars in both languages. */
export function t(text: string, vars?: Vars): string {
  if (current === "de" || !text) return fill(text, vars);
  return fill((current === "fr" ? french(text) : english(text)) ?? text, vars);
}

/** Marks a German text stored in data; it is translated with t() where it is shown. */
export const msg = <T extends string>(text: T): T => text;

/** German labels in module data that translate on every read (modeLabels.gaming is always in the current language). */
export function labels<T extends Record<string, string>>(source: T): T {
  const out = {} as T;
  for (const key of Object.keys(source) as (keyof T)[]) Object.defineProperty(out, key, { enumerable: true, get: () => t(source[key]) });
  return out;
}

/** The same for chosen text fields of an object in module data (catalog entries, presets, tour chapters). */
export function localize<T extends object>(item: T, fields: readonly (keyof T)[]): T {
  for (const field of fields) {
    const value = item[field];
    if (typeof value === "string") Object.defineProperty(item, field, { enumerable: true, configurable: true, get: () => t(value) });
  }
  return item;
}
