// Perso: "Git status" widget. Shows the branch, changed files and unpushed commits of the folder of the most
// recent Claude Code session, or of a folder set in the widget's gear (persoGitFolder). The host runs a read-only
// "git status" (Services/PersoGit.cs), every 30 s and when the folder changes.
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, FileDiff, FilePlus2, GitBranch, TriangleAlert } from "lucide-react";
import { useDeck } from "./DeckContext";
import { call, nativeAvailable } from "./bridge";
import { say } from "./persoWidgetSpecs";
import { locale } from "./i18n";
import type { Widget, WidgetConfig } from "./types";

interface GitStatus {
  ok: boolean; error?: "folder" | "git" | "repo";
  repo?: string; branch?: string | null; upstream?: boolean; ahead?: number; behind?: number;
  changed?: number; untracked?: number; conflicts?: number; subject?: string | null; when?: number | null;
}
/** "7 minutes ago" in the interface language. */
function ago(time: number) {
  const seconds = Math.round((time - Date.now()) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31_536_000], ["month", 2_592_000], ["week", 604_800], ["day", 86_400], ["hour", 3600], ["minute", 60]];
  const format = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  return format.format(0, "minute");
}
type WithGitFolder = WidgetConfig & { persoGitFolder?: unknown };
export const gitFolder = (config: WidgetConfig) => {
  const value = (config as WithGitFolder).persoGitFolder;
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

export function GitStatusWidget({ widget }: { widget: Widget }) {
  const { snapshot } = useDeck();
  const fixed = gitFolder(widget.config);
  const latest = useMemo(() => [...snapshot.claude.sessions]
    .sort((a, b) => Date.parse(b.updatedAt ?? b.startedAt ?? "0") - Date.parse(a.updatedAt ?? a.startedAt ?? "0"))[0]?.cwd, [snapshot.claude.sessions]);
  const folder = fixed ?? latest;
  const [status, setStatus] = useState<GitStatus | null>(null);
  useEffect(() => {
    if (!folder || !nativeAvailable()) { setStatus(null); return; }
    let alive = true;
    const load = () => void call<GitStatus>("perso.git", { folder }).then((s) => { if (alive) setStatus(s ?? null); }).catch(() => { if (alive) setStatus({ ok: false, error: "git" }); });
    load();
    const timer = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(timer); };
  }, [folder]);
  if (!folder) return <p className="muted perso-git-empty">{say("Kein Projekt: starte eine Claude-Code-Sitzung oder lege im Zahnrad einen Ordner fest.",
    "No project: start a Claude Code session or set a folder in the gear.", "Aucun projet : lance une session Claude Code ou choisis un dossier dans la roue dentée.")}</p>;
  if (!status) return <p className="muted perso-git-empty">…</p>;
  if (!status.ok) return <p className="muted perso-git-empty"><TriangleAlert size={16} />{" "}{
    status.error === "repo" ? say("Kein Git-Repository.", "Not a Git repository.", "Pas un dépôt Git.")
      : status.error === "folder" ? say("Ordner nicht gefunden.", "Folder not found.", "Dossier introuvable.")
        : say("Git nicht gefunden.", "Git not found.", "Git introuvable.")}<small>{folder}</small></p>;
  const clean = !status.changed && !status.untracked && !status.conflicts;
  return <div className="perso-git">
    <span className="perso-git-repo">{status.repo}</span>
    <strong className="perso-git-branch"><GitBranch size={16} />{status.branch ?? say("losgelöst", "detached", "détachée")}</strong>
    <div className="perso-git-counts">
      {clean ? <span className="perso-git-clean">{say("Alles committet", "All committed", "Tout est commité")}</span> : <>
        {!!status.changed && <span title={say("Geänderte Dateien", "Changed files", "Fichiers modifiés")}><FileDiff size={15} />{status.changed}</span>}
        {!!status.untracked && <span title={say("Neue Dateien", "New files", "Nouveaux fichiers")}><FilePlus2 size={15} />{status.untracked}</span>}
        {!!status.conflicts && <span className="perso-git-conflict" title={say("Konflikte", "Conflicts", "Conflits")}><TriangleAlert size={15} />{status.conflicts}</span>}
      </>}
      {status.upstream ? <>
        {!!status.ahead && <span title={say("Nicht gepusht", "Not pushed", "Non poussés")}><ArrowUp size={15} />{status.ahead}</span>}
        {!!status.behind && <span title={say("Zum Pullen", "To pull", "À récupérer")}><ArrowDown size={15} />{status.behind}</span>}
      </> : <span className="muted">{say("ohne Remote", "no remote", "sans remote")}</span>}
    </div>
    {status.subject && <small className="perso-git-last">{status.subject}{status.when ? ` · ${ago(status.when * 1000)}` : ""}</small>}
  </div>;
}

/** Folder field in the widget's gear dialog. */
export function GitFolderSetting({ draft, setDraft }: { draft: WidgetConfig; setDraft: (config: WidgetConfig) => void }) {
  return <label className="field">{say("Ordner (leer = Projekt der letzten Claude-Sitzung)", "Folder (empty = project of the latest Claude session)",
    "Dossier (vide = projet de la dernière session Claude)")}
    <input value={(draft as WithGitFolder).persoGitFolder as string ?? ""} placeholder="C:\\Dev\\MonProjet" maxLength={400}
      onChange={(e) => { const next: WithGitFolder = { ...draft }; if (e.target.value.trim()) next.persoGitFolder = e.target.value; else delete next.persoGitFolder; setDraft(next); }} />
  </label>;
}
