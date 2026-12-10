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
