// French catalog (perso). Missing texts are allowed (they show in English, for example right after an update), so
// this test only lists them; wrong {placeholders} fail, because they would break the text on screen.
import { afterEach, describe, expect, it } from "vitest";
import { setLanguage, t } from "./i18n";
import { en } from "./locales/en";
import { enHost } from "./locales/en-host";
import { fr } from "./locales/fr";
import { frHost } from "./locales/fr-host";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

afterEach(() => setLanguage("de"));

describe("French catalog", () => {
  it("keeps the {placeholders} of every text", () => {
    const wrong = [...Object.entries(fr), ...Object.entries(frHost)].filter(([de, french]) => placeholders(de) !== placeholders(french));
    expect(wrong).toEqual([]);
  });
  it("has no empty entries", () => {
    expect(Object.entries({ ...fr, ...frHost }).filter(([, french]) => !french.trim())).toEqual([]);
  });
  it("lists texts still missing in French (shown in English)", () => {
    const missing = [...Object.keys(en).filter((k) => !(k in fr)), ...Object.keys(enHost).filter((k) => !(k in frHost))];
    const stale = [...Object.keys(fr).filter((k) => !(k in en)), ...Object.keys(frHost).filter((k) => !(k in enHost))];
    if (missing.length) console.warn(`Français : ${missing.length} texte(s) à traduire :\n${missing.join("\n")}`);
    if (stale.length) console.warn(`Français : ${stale.length} texte(s) plus utilisé(s) :\n${stale.join("\n")}`);
    expect(true).toBe(true);
  });
});

describe("t() in French", () => {
  it("translates, falls back to English and fills host patterns", () => {
    setLanguage("fr");
    expect(t("Speichern")).toBe("Enregistrer");
    expect(t("Seite {v}", { v: 2 })).toBe("Page 2");
    expect(t("Nicht eingerichtet")).toBe("Non configuré");
    expect(t("Spotify ist nicht installiert.")).toBe("Spotify n'est pas installé.");
    expect(t("Mein Lieblingsspiel")).toBe("Mein Lieblingsspiel");
  });
});
