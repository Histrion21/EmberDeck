import { afterEach, describe, expect, it } from "vitest";
import { setLanguage } from "./i18n";
import { defaultProfile, newWidget, validateProfile, widgetCatalog } from "./profile";
import { clockStyle, todoItems, trackClaudeDay } from "./persoWidgetSpecs";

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
  it("cleans to-do items", () => {
    const items = todoItems({ persoTodo: [{ id: "a", text: "x".repeat(300), done: false }, { id: 3 }, "junk", { id: "b", text: "ok", done: true }] } as never);
    expect(items.map((i) => [i.id, i.text.length, i.done])).toEqual([["a", 200, false], ["b", 2, true]]);
    expect(todoItems({} as never)).toEqual([]);
  });
  it("counts Claude's working time, ignoring long gaps and a new day", () => {
    const t0 = new Date(2026, 11, 10, 14, 0, 0).getTime();
    let day = trackClaudeDay(null, t0, [{ id: "s1", project: "EmberDeck" }]);
    day = trackClaudeDay(day, t0 + 2000, [{ id: "s1", project: "EmberDeck" }]);
    day = trackClaudeDay(day, t0 + 4000, []);
    day = trackClaudeDay(day, t0 + 60_000, [{ id: "s2", project: "Autre" }]);
    day = trackClaudeDay(day, t0 + 120_000, [{ id: "s2", project: "Autre" }]);
    expect(day.workedMs).toBe(2000); // 0→2 s working; the stop and the 60 s gap do not count
    expect(Object.keys(day.sessions)).toEqual(["s1", "s2"]);
    const tomorrow = trackClaudeDay(day, new Date(2026, 11, 11, 9, 0, 0).getTime(), [{ id: "s3", project: "X" }]);
    expect([tomorrow.workedMs, Object.keys(tomorrow.sessions)]).toEqual([0, ["s3"]]);
  });
});

import { persoVramSensor } from "./persoVram";
describe("perso VRAM row", () => {
  const s = (id: string, name: string, value: number, unit = "MB") => ({ id, name, group: "RTX", kind: "SmallData", unit, value });
  it("reads used / total of the GPU's own adapter", () => {
    const row = persoVramSensor([s("/gpu-nvidia/0/smalldata/1", "GPU Memory Used", 4096), s("/gpu-nvidia/0/smalldata/2", "GPU Memory Total", 16384),
      s("/gpu-amd/1/smalldata/1", "D3D Dedicated Memory Used", 100)], "/gpu-nvidia/0/load/0");
    expect(row?.value).toBe(25);
  });
  it("is absent without memory values", () => expect(persoVramSensor([], "/gpu-nvidia/0/load/0")).toBeUndefined());
});
