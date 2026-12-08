import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { GridStack, type GridStackNode } from "gridstack";
import { GripHorizontal, Settings2 } from "lucide-react";
import "gridstack/dist/gridstack.min.css";
import { widgetCatalog } from "./profile";
import type { Page, Widget } from "./types";
import { GlassSurface } from "./GlassSurface";
import { useActionRunner } from "./CustomWidget";
import { WidgetContent, WidgetIcon } from "./widgets";
import { t } from "./i18n";

export function WidgetGrid({
  page,
  editing,
  gap,
  columns,
  onLayout,
  onConfigure,
  onOpenWidget,
}: {
  page: Page;
  editing: boolean;
  gap: number;
  columns: 6 | 12;
  onLayout: (widgets: Widget[]) => void;
  onConfigure: (id: string) => void;
  onOpenWidget: (widget: Widget) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<GridStack | null>(null);
  const layoutCallback = useRef(onLayout);
  layoutCallback.current = onLayout;
  const pageRef = useRef(page);
  pageRef.current = page;
  const syncing = useRef(false);
  const structure = page.widgets.map((x) => x.id).join(",");
  const scale = 12 / columns;
  useLayoutEffect(() => {
    if (!root.current) return;
    const instance = GridStack.init(
      {
        column: columns,
        maxRow: 6,
        minRow: 6,
        margin: gap / 2,
        cellHeight: root.current.clientHeight / 6,
        // Free placement: "top" gravity pulls every widget back up, so a shrunken
        // widget could never be moved into the free space below it.
        mode: "float",
        animate: false,
        handle: ".widget-drag-handle",
        draggable: { scroll: false },
        resizable: { handles: "se" },
        alwaysShowResizeHandle: true,
        disableDrag: !editing,
        disableResize: !editing,
      },
      root.current,
    );
    if (!instance) return;
    grid.current = instance;
    instance.on("change", () => {
      if (syncing.current) return;
      const positions = new Map(
        instance.engine.nodes.map((node: GridStackNode) => [node.id, node]),
      );
      const updated = pageRef.current.widgets.map((widget) => {
        const node = positions.get(widget.id);
        return node
          ? {
              ...widget,
              x: (node.x ?? 0) * scale,
              y: node.y ?? 0,
              w: (node.w ?? widget.w / scale) * scale,
              h: node.h ?? widget.h,
            }
          : widget;
      });
      layoutCallback.current(updated);
    });
    const observer = new ResizeObserver(() => {
      if (root.current) instance.cellHeight(root.current.clientHeight / 6);
    });
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      instance.destroy(false);
      grid.current = null;
    };
    // Widget identities and raster changes require fresh drag/resize bindings.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id, structure, columns, gap]);
  useLayoutEffect(() => {
    grid.current?.enableMove(editing);
    grid.current?.enableResize(editing);
  }, [editing, structure]);
  // Touch in edit mode: GridStack waits for a 300 ms motionless press before a touch drag starts
  // (meant for scrollable pages) and drops the gesture when the finger moves earlier, so a natural
  // drag on the panel did nothing. The deck never scrolls, so header and resize grip start at once:
  // their touches are taken before GridStack's delayed handler and replayed as mouse events.
  useEffect(() => {
    const el = root.current;
    if (!el || !editing) return;
    let active = false;
    const send = (type: string, point: Touch, target: EventTarget) =>
      target.dispatchEvent(new MouseEvent(type, {
        bubbles: true, cancelable: true, view: window, button: 0, buttons: type === "mouseup" ? 0 : 1,
        clientX: point.clientX, clientY: point.clientY, screenX: point.screenX, screenY: point.screenY,
      }));
    const start = (event: TouchEvent) => {
      const target = event.target as Element | null;
      if (event.touches.length !== 1 || !target?.closest(".widget-drag-handle, .ui-resizable-handle") || target.closest("button")) return;
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
      active = true;
      send("mousedown", event.touches[0], target);
    };
    const move = (event: TouchEvent) => {
      if (!active) return;
      if (event.cancelable) event.preventDefault();
      send("mousemove", event.touches[0], document);
    };
    const end = (event: TouchEvent) => {
      if (!active) return;
      active = false;
      send("mouseup", event.changedTouches[0], document);
    };
    el.addEventListener("touchstart", start, { capture: true, passive: false });
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start, { capture: true });
      document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", end);
      document.removeEventListener("touchcancel", end);
    };
  }, [editing, structure]);
  useLayoutEffect(() => {
    const instance = grid.current;
    if (!instance) return;
    const nodes = new Map(instance.engine.nodes.map((n) => [n.id, n]));
    if (
      page.widgets.every((w) => {
        const n = nodes.get(w.id);
        return (
          n &&
          n.x === w.x / scale &&
          n.y === w.y &&
          n.w === w.w / scale &&
          n.h === w.h
        );
      })
    )
      return;
    syncing.current = true;
    try {
      instance.load(
        page.widgets.map((w) => ({
          id: w.id,
          x: w.x / scale,
          y: w.y,
          w: w.w / scale,
          h: w.h,
        })),
        false,
      );
    } finally {
      syncing.current = false;
    }
  }, [page.widgets, scale]);
  // Long press on a card runs its configured action (widget setting "Lang drücken auf die Karte").
  const { execute, dialog } = useActionRunner();
  const hold = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null);
  const cancelHold = () => { if (hold.current) window.clearTimeout(hold.current.timer); };
  return (
    <div
      ref={root}
      className={`grid-stack ${editing ? "editing" : ""}`}
      data-testid="widget-grid"
      onPointerDown={(event) => {
        cancelHold();
        if (editing) return;
        const id = (event.target as Element).closest?.(".grid-stack-item")?.getAttribute("gs-id");
        const action = page.widgets.find((w) => w.id === id)?.config.longPress;
        if (!action) { hold.current = null; return; }
        const state = { x: event.clientX, y: event.clientY, fired: false, timer: 0 };
        state.timer = window.setTimeout(() => { state.fired = true; navigator.vibrate?.(15); execute(action); }, 600);
        hold.current = state;
      }}
      onPointerMove={(event) => { const h = hold.current; if (h && Math.hypot(event.clientX - h.x, event.clientY - h.y) > 12) cancelHold(); }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onClickCapture={(event) => { if (hold.current?.fired) { event.stopPropagation(); event.preventDefault(); hold.current = null; } }}
      onContextMenu={(event) => { if (hold.current) event.preventDefault(); }}
    >
      {dialog}
      {page.widgets.map((widget) => {
        const spec = widgetCatalog[widget.kind];
        const label = widget.config.title || (widget.kind === "agents"
          ? (widget.config.agent === "claude" ? "Claude Code" : "Codex") : spec.name);
        return (
          <div
            className="grid-stack-item"
            key={widget.id}
            gs-id={widget.id}
            gs-x={widget.x / scale}
            gs-y={widget.y}
            gs-w={widget.w / scale}
            gs-h={widget.h}
            gs-min-w={Math.ceil(spec.minW / scale)}
            gs-min-h={spec.minH}
            gs-max-w={columns}
            gs-max-h={6}
            data-widget-kind={widget.kind}
          >
            <GlassSurface className={`grid-stack-item-content widget ${widget.config.hideTitle ? "no-title" : ""}`} role="article" aria-label={label}
              data-card={widget.config.cardStyle} style={widget.config.accent ? { "--accent": widget.config.accent } as CSSProperties : undefined}>
              <header className="widget-drag-handle" onContextMenu={event => event.preventDefault()}>
                {!editing && ["media", "mixer", "discord", "agents", "notifications", "limits"].includes(widget.kind) ? (
                  <button className="widget-heading widget-open" aria-label={widget.kind === "discord" ? t("Discord-Fenster öffnen") : t("{name} öffnen", { name: label })} onClick={() => onOpenWidget(widget)}>
                    <WidgetIcon kind={widget.kind}/>{label}
                  </button>
                ) : <span className="widget-heading"><WidgetIcon kind={widget.kind}/>{widget.config.title || spec.name}</span>}
                {editing ? (
                  <>
                    <GripHorizontal size={17} className="drag-grip" />
                    <button
                      className="icon-button small"
                      aria-label={t("{name} konfigurieren", { name: spec.name })}
                      data-tour="widget-config"
                      onClick={() => onConfigure(widget.id)}
                    >
                      <Settings2 size={17} />
                    </button>
                  </>
                ) : (
                  <span className="widget-indicator" />
                )}
              </header>
              <div className="widget-body">
                <WidgetContent widget={widget} onOpen={()=>onOpenWidget(widget)} />
              </div>
            </GlassSurface>
          </div>
        );
      })}
    </div>
  );
}
