import { afterEach, describe, expect, it } from "vitest";
import { setLanguage } from "./i18n";
import { defaultProfile, newWidget, validateProfile, widgetCatalog } from "./profile";
import { clockStyle } from "./persoWidgetSpecs";

describe("perso widgets", () => {
  afterEach(() => setLanguage("de"));
  it("names Recent tasks in the current language", () => {
    setLanguage("fr");
    expect(widgetCatalog.recenttasks.name).toBe("Tâches récentes");
    setLanguage("en");
    expect(widgetCatalog.recenttasks.name).toBe("Recent tasks");
  });
  it("offers a small clock, 2 by 1 by default", () => {
    setLanguage("fr");
    expect(widgetCatalog.miniclock.name).toBe("Petite horloge");
    const widget = newWidget("miniclock");
    expect([widget.w, widget.h]).toEqual([2, 1]);
  });
  it("keeps a Recent tasks widget through profile validation", () => {
    const profile = defaultProfile();
    profile.layouts.development[0].widgets = [newWidget("recenttasks", 8, 0)];
    const checked = validateProfile(JSON.parse(JSON.stringify(profile)));
    expect(checked.layouts.development[0].widgets.some((w) => w.kind === "recenttasks")).toBe(true);
  });
  it("keeps a valid clock style and drops the rest", () => {
    const profile = defaultProfile();
    const clock = newWidget("miniclock", 0, 0);
    (clock.config as Record<string, unknown>).persoClock = { font: "Bahnschrift", color: "#ff8800", weight: 300 };
    profile.layouts.development[0].widgets = [clock];
    const checked = validateProfile(JSON.parse(JSON.stringify(profile)));
    expect(clockStyle(checked.layouts.development[0].widgets[0].config)).toEqual({ font: "Bahnschrift", color: "#ff8800", weight: 300 });
    expect(clockStyle({ persoClock: { font: "x\"; }", color: "red", weight: 650 } } as never)).toEqual({});
  });
});
