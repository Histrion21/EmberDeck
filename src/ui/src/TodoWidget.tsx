// Perso: "To-do" widget. A small checklist kept in the widget's config (persoTodo), so it is saved with the profile
// and its backups. Enter adds an item; a tap checks it; the bin clears the checked ones.
import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { useDeck } from "./DeckContext";
import { modes, type Widget } from "./types";
import { say, todoItems, todoLimits, type TodoItem } from "./persoWidgetSpecs";

export function TodoWidget({ widget }: { widget: Widget }) {
  const { update } = useDeck();
  const [text, setText] = useState("");
  const items = todoItems(widget.config);
  const save = (next: TodoItem[]) => update((p) => {
    for (const mode of modes) for (const page of p.layouts[mode]) for (const w of page.widgets)
      if (w.id === widget.id) (w.config as { persoTodo?: TodoItem[] }).persoTodo = next;
  });
  const add = () => {
    const value = text.trim().slice(0, todoLimits.text);
    if (!value || items.length >= todoLimits.items) return;
    save([...items, { id: crypto.randomUUID(), text: value, done: false }]);
    setText("");
  };
  const done = items.filter((i) => i.done).length;
  return <div className="perso-todo">
    <ul>
      {items.map((item) => <li key={item.id} className={item.done ? "done" : ""}>
        <button className="perso-todo-check" role="checkbox" aria-checked={item.done} onClick={() => save(items.map((i) => i.id === item.id ? { ...i, done: !i.done } : i))}>
          <span className="perso-todo-box">{item.done && <Check size={14} />}</span><span className="perso-todo-text">{item.text}</span>
        </button>
        <button className="icon-button small" aria-label={say("Löschen", "Delete", "Supprimer")} onClick={() => save(items.filter((i) => i.id !== item.id))}><X size={14} /></button>
      </li>)}
      {!items.length && <li className="muted">{say("Noch nichts notiert.", "Nothing noted yet.", "Rien de noté pour l'instant.")}</li>}
    </ul>
    <form className="perso-todo-add" onSubmit={(e) => { e.preventDefault(); add(); }}>
      <input value={text} maxLength={todoLimits.text} placeholder={say("Neuer Punkt …", "New item …", "Nouvelle tâche …")}
        aria-label={say("Neuer Punkt", "New item", "Nouvelle tâche")} onChange={(e) => setText(e.target.value)} />
      <button type="submit" className="icon-button small" aria-label={say("Hinzufügen", "Add", "Ajouter")} disabled={!text.trim()}><Plus size={16} /></button>
      {done > 0 && <button type="button" className="icon-button small" aria-label={say("Erledigte löschen", "Clear checked", "Effacer les cochées")}
        title={say("Erledigte löschen", "Clear checked", "Effacer les cochées")} onClick={() => save(items.filter((i) => !i.done))}><Trash2 size={16} /></button>}
    </form>
  </div>;
}
