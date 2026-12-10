// Perso: views with a free layout. Officially only Start is a grid; Gaming, Media, Discord, Development and Standby
// are fixed pages (ModePages.tsx). The profile already keeps a grid of pages for every view (layouts[mode]), so a
// view listed in settings.customViews simply shows and edits its own grid like Start.
// Texts are written here in all three languages (say()) so the official catalogs stay untouched.
import { useDeck } from "./DeckContext";
import { Toggle } from "./dialogs";
import { language } from "./i18n";
import { modeLabels, type Mode } from "./types";
import { customizableModes, customViews, type WithCustomViews } from "./customViewRules";
export { isFreeLayout } from "./customViewRules";

const say = (de: string, en: string, fr: string) => {
  const current = language();
  return current === "fr" ? fr : current === "en" ? en : de;
};

export function CustomViewSettings() {
  const { profile, update } = useDeck();
  const active = customViews(profile);
  const set = (mode: Mode, on: boolean) => update((p) => {
    const next = customViews(p).filter((m) => m !== mode);
    if (on) next.push(mode);
    (p.settings as WithCustomViews).customViews = next;
  });
  return <>
    <h3>{say("Freie Anordnung", "Free layout", "Disposition libre")}</h3>
    <p className="muted">{say(
      "Eingeschaltet zeigt die Ansicht deine eigenen Widgets statt der festen Seite. „Layout anpassen“ in dieser Ansicht ordnet dann ihre Widgets wie auf Start; die Einstellungen weiter unten gelten nur für die feste Seite.",
      "When on, the view shows your own widgets instead of the fixed page. “Customise layout” in that view then arranges its widgets like on Home; the settings further down only apply to the fixed page.",
      "Activée, la vue affiche tes propres widgets au lieu de la page fixe. « Personnaliser la disposition » dans cette vue organise alors ses widgets comme sur l'Accueil ; les réglages plus bas ne concernent que la page fixe.",
    )}</p>
    {customizableModes.map((mode) => <Toggle key={mode} label={modeLabels[mode]}
      detail={active.includes(mode)
        ? say("Eigene Widgets, frei anordnen", "Own widgets, free layout", "Tes widgets, disposition libre")
        : say("Feste Seite", "Fixed page", "Page fixe")}
      checked={active.includes(mode)} onChange={(on) => set(mode, on)} />)}
    <div className="section-divider" />
  </>;
}
