// Perso: the "Recent tasks" list of the fixed Development page as a widget, so it can sit on any free layout.
// Reuses the styles of the fixed page (dev-session-list, dev-agent, dev-new).
import { useMemo } from "react";
import { Bot } from "lucide-react";
import { useDeck } from "./DeckContext";
import { t } from "./i18n";
import "./perso.css";
import { AgentBadge } from "./widgets";

export function RecentTasksWidget({ onOpen }: { onOpen?: () => void }) {
  const { snapshot } = useDeck();
  const sessions = useMemo(() => [
    ...snapshot.codex.sessions.filter((s) => s.owned).map((s) => ({ ...s, agent: "Codex" as const })),
    ...snapshot.claude.sessions.map((s) => ({ ...s, agent: "Claude Code" as const })),
  ].sort((a, b) => Date.parse(b.updatedAt ?? b.startedAt ?? "0") - Date.parse(a.updatedAt ?? a.startedAt ?? "0")).slice(0, 8),
  [snapshot.codex.sessions, snapshot.claude.sessions]);
  return <div className="recent-tasks-widget" style={{ display: "flex", flexDirection: "column", gap: 10, height: "100%", minHeight: 0 }}>
    {sessions.length ? <div className="dev-session-list">{sessions.map((s) => <button key={`${s.agent}:${s.id}`} onClick={onOpen}>
      <span className={`dev-agent ${s.agent === "Codex" ? "codex" : "claude"}`}>{s.agent === "Codex" ? "Codex" : "Claude"}</span>
      <span className="dev-session-text"><strong>{s.title || t("Ohne Titel")}</strong><small>{s.cwd.split(/[\\/]/).filter(Boolean).at(-1) ?? ""}</small></span>
      <AgentBadge session={s} />
    </button>)}</div> : <p className="muted">{t("Noch keine Aufgaben. Im KI-Center eine neue starten.")}</p>}
    <button className="secondary-button dev-new" onClick={onOpen}><Bot size={18} />{t("KI-Center öffnen")}</button>
  </div>;
}
