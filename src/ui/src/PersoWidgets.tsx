// Perso: the one place where the widgets of this fork are drawn (widgets.tsx sends every kind it does not know here)
// and get their icon and their extra gear settings. A new perso widget needs: its spec in persoWidgetSpecs.ts, then
// a line in each map below. The official files stay untouched.
import type { ComponentType } from "react";
import { Bot, Clock3, GitBranch, ListChecks, ListTodo } from "lucide-react";
import type { Widget, WidgetConfig } from "./types";
import type { PersoWidgetKind } from "./persoWidgetSpecs";
import { ClockWidget } from "./widgets";
import { ClockStyleFrame } from "./ClockStyle";
import { RecentTasksWidget } from "./RecentTasksWidget";
import { TodoWidget } from "./TodoWidget";
import { ClaudeDayWidget } from "./ClaudeDay";
import { GitFolderSetting, GitStatusWidget } from "./GitStatusWidget";
import "./perso.css";
import { t } from "./i18n";
import { videoMemory } from "./persoVram";

export const persoWidgetIcons: Record<PersoWidgetKind, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  recenttasks: ListChecks,
  miniclock: Clock3,
  todo: ListTodo,
  claudeday: Bot,
  gitstatus: GitBranch,
};

export function PersoWidgetContent({ widget, onOpen }: { widget: Widget; onOpen?: () => void }) {
  switch (widget.kind as PersoWidgetKind) {
    case "recenttasks": return <RecentTasksWidget onOpen={onOpen} />;
    case "miniclock": return <ClockStyleFrame widget={widget}><ClockWidget widget={widget} /></ClockStyleFrame>;
    case "todo": return <TodoWidget widget={widget} />;
    case "claudeday": return <ClaudeDayWidget onOpen={onOpen} />;
    case "gitstatus": return <GitStatusWidget widget={widget} />;
    default: return null;
  }
}

/** Extra settings of perso widgets in the gear dialog (the clocks have theirs next to the official clock options). */
export function PersoWidgetSettings({ kind, draft, setDraft }: { kind: string; draft: WidgetConfig; setDraft: (config: WidgetConfig) => void }) {
  if (kind === "gitstatus") return <GitFolderSetting draft={draft} setDraft={setDraft} />;
  return null;
}

/** "7.2 / 16 Go" under the VRAM bar of the hardware widget (same look as the RAM detail). */
export function PersoVramDetail({sensors, gpuId}: {sensors: import("./types").Sensor[]; gpuId: string}) {
  const memory = videoMemory(sensors, gpuId);
  if (!memory) return null;
  const used = memory.used / 1024, total = Math.round(memory.total / 1024);
  return <span className="sensor-detail ram" title={`${used.toFixed(1)} / ${total} ${t("GB")}`}>{used.toFixed(1)}<span className="ram-total"> / {total}</span> {t("GB")}</span>;
}
