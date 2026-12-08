// PC actions as tiles: one action per widget, or the whole group. Actions that end the session ask first.
import { useState, type ComponentType } from "react";
import { Lock, LogOut, Moon, MonitorOff, Power, RotateCcw, Snowflake } from "lucide-react";
import { useDeck } from "./DeckContext";
import { Dialog } from "./dialogs";
import { DeckTile } from "./widgets";
import type { Widget } from "./types";
import type { PowerAction } from "./power";
import { localize, msg, t } from "./i18n";

export const powerActions = {
  lock: { title: msg("Sperren"), state: msg("Windows sperren"), icon: Lock, confirm: false },
  sleep: { title: msg("Energiesparen"), state: msg("PC schlafen legen"), icon: Moon, confirm: true },
  displayoff: { title: msg("Bildschirme aus"), state: msg("Bis zur nächsten Eingabe"), icon: MonitorOff, confirm: false },
  hibernate: { title: msg("Ruhezustand"), state: msg("Sitzung auf Festplatte"), icon: Snowflake, confirm: true },
  logoff: { title: msg("Abmelden"), state: msg("Windows-Sitzung beenden"), icon: LogOut, confirm: true },
  restart: { title: msg("Neu starten"), state: msg("PC neu starten"), icon: RotateCcw, confirm: true },
  shutdown: { title: msg("Herunterfahren"), state: msg("PC ausschalten"), icon: Power, confirm: true },
} as const satisfies Record<PowerAction, { title: string; state: string; icon: ComponentType; confirm: boolean }>;
for (const action of Object.values(powerActions)) localize(action, ["title", "state"]);
/** The group shows these six; hibernate only as a single tile (often switched off in Windows). */
const groupActions: PowerAction[] = ["lock", "sleep", "displayoff", "logoff", "restart", "shutdown"];

export function PowerWidget({ widget }: { widget: Widget }) {
  const { run } = useDeck();
  const [ask, setAsk] = useState<PowerAction | null>(null);
  const start = (action: PowerAction) => powerActions[action].confirm ? setAsk(action) : void run("power.action", { action });
  const single = widget.config.powerAction;
  const tile = (action: PowerAction, solo: boolean) => {
    const a = powerActions[action];
    return <DeckTile key={action} icon={a.icon} title={a.title} state={a.state} solo={solo} className={`power-${action}`} onClick={() => start(action)} />;
  };
  return <>
    {single ? tile(single, true) : <div className="tile-grid power-grid">{groupActions.map((a) => tile(a, false))}</div>}
    {ask && <Dialog title={`${powerActions[ask].title}?`} subtitle={t("Nicht gespeicherte Arbeit in anderen Programmen kann verloren gehen.")} onClose={() => setAsk(null)}>
      <div className="power-confirm">
        <button className="secondary-button" onClick={() => setAsk(null)}>{t("Abbrechen")}</button>
        <button className="primary-button danger" onClick={() => { const action = ask; setAsk(null); void run("power.action", { action }); }}>
          {powerActions[ask].title}
        </button>
      </div>
    </Dialog>}
  </>;
}
