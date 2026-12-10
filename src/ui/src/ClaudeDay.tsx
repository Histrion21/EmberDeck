// Perso: "Claude today" widget. EmberDeck has no history of Claude's working time, so the app counts it itself:
// every 5 s it adds the time since the last check while a Claude Code session is working.
// Kept in localStorage per day; only counts while EmberDeck runs.
import { useEffect, useRef, useState } from "react";
import { Bot } from "lucide-react";
import { useDeck } from "./DeckContext";
import { say, trackClaudeDay, dayKey, type ClaudeDay } from "./persoWidgetSpecs";

const storageKey = "emberdeck-perso-claudeday";
const changed = "emberdeck:perso-claudeday";
const working = ["running", "starting"];

function read(): ClaudeDay | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as ClaudeDay | null;
    return value && typeof value.day === "string" && typeof value.workedMs === "number" && value.sessions && typeof value.sessions === "object" ? value : null;
  } catch { return null; }
}

/** Called once in App: every 5 s, counts the time while a Claude Code session is working. */
export function useClaudeDayTracker() {
  const { snapshot } = useDeck();
  const sessions = useRef(snapshot.claude.sessions);
  sessions.current = snapshot.claude.sessions;
  useEffect(() => {
    const tick = () => {
      const active = sessions.current.filter((s) => working.includes(s.status))
        .map((s) => ({ id: s.id, project: s.cwd.split(/[\\/]/).filter(Boolean).at(-1) ?? "" }));
      const previous = read();
      if (!active.length && previous?.lastAt === null && previous.day === dayKey(new Date())) return;
      const next = trackClaudeDay(previous, Date.now(), active);
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* storage full or blocked: nothing to show */ }
      window.dispatchEvent(new Event(changed));
    };
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, []);
}

const duration = (ms: number) => {
  const minutes = Math.floor(ms / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
};

export function ClaudeDayWidget({ onOpen }: { onOpen?: () => void }) {
  const { snapshot } = useDeck();
  const [day, setDay] = useState(read);
  useEffect(() => {
    const refresh = () => setDay(read());
    window.addEventListener(changed, refresh);
    const timer = setInterval(refresh, 60_000);
    return () => { window.removeEventListener(changed, refresh); clearInterval(timer); };
  }, []);
  const today = day?.day === dayKey(new Date()) ? day : null;
  const sessions = today ? Object.keys(today.sessions).length : 0;
  const projects = today ? [...new Set(Object.values(today.sessions).filter(Boolean))] : [];
  const busy = snapshot.claude.sessions.some((s) => working.includes(s.status));
  return <button className="perso-claudeday" onClick={onOpen} aria-label={say("Claude öffnen", "Open Claude", "Ouvrir Claude")}>
    <span className="perso-claudeday-state"><Bot size={16} />{busy ? say("Arbeitet", "Working", "Au travail") : say("Bereit", "Ready", "Prêt")}</span>
    <strong>{duration(today?.workedMs ?? 0)}</strong>
    <small>{say("heute gearbeitet", "worked today", "de travail aujourd'hui")}</small>
    <small>{sessions} {sessions > 1 ? "sessions" : "session"} · {projects.length} {projects.length > 1 ? say("Projekte", "projects", "projets") : say("Projekt", "project", "projet")}</small>
    {projects.length > 0 && <small className="perso-claudeday-projects">{projects.join(", ")}</small>}
  </button>;
}
