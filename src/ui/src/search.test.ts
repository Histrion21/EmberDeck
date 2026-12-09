import { describe, expect, it } from "vitest";
import { fold, searchItems, searchScore } from "./search";

describe("forgiving search", () => {
  it("folds case, umlauts and accents", () => {
    expect(fold("Lautstärke · Größe")).toBe("lautstaerke groesse");
    expect(searchScore("lautstarke", "Lautstärke")).toBeGreaterThan(0);
    expect(searchScore("LAUTSTAERKE", "Lautstärke")).toBeGreaterThan(0);
  });
  it("accepts small typos", () => {
    expect(searchScore("discrod", "Discord")).toBeGreaterThan(0);
    expect(searchScore("helligkiet", "Monitorhelligkeit Helligkeit")).toBeGreaterThan(0);
    expect(searchScore("xyzq", "Discord")).toBe(0);
  });
  it("finds things by other words in German and English", () => {
    expect(searchScore("ton", "Audiomixer Programme, Ausgabe und Mikrofone Lautstärke")).toBeGreaterThan(0);
    expect(searchScore("theme", "Farben Akzentfarbe")).toBeGreaterThan(0);
    expect(searchScore("shutdown", "PC-Aktionen Herunterfahren")).toBeGreaterThan(0);
  });
  it("needs every word and ranks exact matches first", () => {
    const items = ["Netzwerk", "Hardware", "Netzwerk Ping"];
    // Both words must match; "ping" also finds "Netzwerk" as a synonym, but the exact word ranks first.
    expect(searchItems(items, "netz ping", (x) => x)).toEqual(["Netzwerk Ping", "Netzwerk"]);
    expect(searchItems(items, "hardware ping", (x) => x)).toEqual([]);
    expect(searchItems(items, "", (x) => x)).toEqual(items);
    expect(searchItems(["Uhr & Datum", "Medien"], "uhr", (x) => x)[0]).toBe("Uhr & Datum");
  });
});
