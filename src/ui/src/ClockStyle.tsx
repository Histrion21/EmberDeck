// Perso: own font, digit colour and weight for each clock widget (Clock and Small clock). Stored in the widget's
// config as persoClock; anything invalid is ignored. Without it the clock follows the global clock font
// (Settings → Appearance → Fonts) and the theme, as before.
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Check, LoaderCircle, Palette, RotateCcw, Type } from "lucide-react";
import { useDeck } from "./DeckContext";
import { ChoiceChips, Dialog } from "./dialogs";
import { clockStyle, say, type ClockStyle, type WithClockStyle } from "./persoWidgetSpecs";
import type { Widget, WidgetConfig } from "./types";

/** Wraps a clock: the official CSS reads --clock-font, perso.css reads the colour and weight. */
export function ClockStyleFrame({ widget, children }: { widget: Widget; children: ReactNode }) {
  const style = clockStyle(widget.config);
  const vars = {
    ...(style.font ? { "--clock-font": `"${style.font}", "Segoe UI Variable", "Segoe UI", sans-serif` } : {}),
    ...(style.color ? { "--perso-clock-color": style.color } : {}),
    ...(style.weight ? { "--perso-clock-weight": style.weight } : {}),
  } as CSSProperties;
  return <div className={`perso-clock ${style.color ? "has-color" : ""} ${style.weight ? "has-weight" : ""}`} style={vars}>{children}</div>;
}

/** Settings in the widget's gear dialog. */
export function ClockStyleSettings({ draft, setDraft }: { draft: WidgetConfig; setDraft: (config: WidgetConfig) => void }) {
  const { profile } = useDeck();
  const [picking, setPicking] = useState(false);
  const style = clockStyle(draft);
  const set = (patch: Partial<ClockStyle>) => {
    const next: Record<string, unknown> = { ...style, ...patch };
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    const config: WithClockStyle = { ...draft };
    if (Object.keys(next).length) config.persoClock = next; else delete config.persoClock;
    setDraft(config);
  };
  return <>
    <h3>{say("Stil der Uhr", "Clock style", "Style de l'horloge")}</h3>
    <div className="theme-actions">
      <button className="secondary-button" onClick={() => setPicking(true)}><Type size={18} />
        {say("Schrift:", "Font:", "Police :")}{" "}{style.font ?? say("wie alle Uhren", "like all clocks", "comme toutes les horloges")}</button>
      <label className="secondary-button" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Palette size={18} />{say("Ziffernfarbe", "Digit colour", "Couleur des chiffres")}
        <input type="color" value={style.color ?? "#fff5e8"} aria-label={say("Ziffernfarbe", "Digit colour", "Couleur des chiffres")}
          onChange={(e) => set({ color: e.target.value })} />
      </label>
      {style.color && <button className="secondary-button" onClick={() => set({ color: undefined })}><RotateCcw size={18} />
        {say("Farbe zurücksetzen", "Reset colour", "Couleur d'origine")}</button>}
    </div>
    <ChoiceChips label={say("Stärke", "Weight", "Graisse")} value={style.weight ?? 700} columns={4}
      options={[[300, say("Dünn", "Thin", "Fine")], [500, say("Normal", "Regular", "Normale")], [700, say("Fett", "Bold", "Grasse")], [900, say("Extrafett", "Black", "Très grasse")]] as const}
      onChange={(weight) => set({ weight: weight === 700 ? undefined : weight })} />
    {picking && <ClockFontPicker value={style.font} globalFont={profile.settings.clockFont}
      onPick={(font) => { set({ font }); setPicking(false); }} onClose={() => setPicking(false)} />}
  </>;
}

function ClockFontPicker({ value, globalFont, onPick, onClose }: { value?: string; globalFont?: string; onPick: (font: string | undefined) => void; onClose: () => void }) {
  const { run } = useDeck();
  const [fonts, setFonts] = useState<string[] | null>(null);
  const [search, setSearch] = useState("");
  useEffect(() => { void run<string[]>("fonts.list").then((list) => setFonts(Array.isArray(list) ? list : [])); }, [run]);
  const shown = useMemo(() => (fonts ?? []).filter((f) => f.toLowerCase().includes(search.toLowerCase())).slice(0, 200), [fonts, search]);
  return <Dialog title={say("Schrift dieser Uhr", "Font of this clock", "Police de cette horloge")}
    subtitle={say("Alle auf diesem PC installierten Schriften.", "All fonts installed on this PC.", "Toutes les polices installées sur ce PC.")} onClose={onClose}>
    <input value={search} placeholder={say("Schrift suchen …", "Search fonts …", "Chercher une police …")} onChange={(e) => setSearch(e.target.value)}
      aria-label={say("Schrift suchen", "Search fonts", "Chercher une police")} />
    <div className="font-list">
      <button className={!value ? "selected" : ""} onClick={() => onPick(undefined)}>
        {say("Wie alle Uhren", "Like all clocks", "Comme toutes les horloges")}{globalFont ? ` (${globalFont})` : ""}</button>
      {fonts === null ? <p className="muted"><LoaderCircle className="spin" size={15} />{" "}{say("Schriften werden gelesen …", "Reading fonts …", "Lecture des polices …")}</p>
        : shown.map((font) => <button key={font} className={value === font ? "selected" : ""} style={{ fontFamily: `"${font}"` }} onClick={() => onPick(font)}>
          {`12:34 · ${font}`}{value === font && <Check size={16} />}</button>)}
    </div>
  </Dialog>;
}
