"use client";

import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cx } from "../ui";

export type Device = "desktop" | "mobile";

/**
 * Double-buffered preview: the next render loads in a hidden iframe and is swapped in
 * once ready, so edits never flash a blank frame. Iframes grow to their content height;
 * the canvas itself scrolls.
 */
export function Canvas({
  inset,
  html,
  device,
  selectedId,
  onSelect,
  onEdit,
  onSet,
  onRemove,
  onRerender,
  onShown,
  onKey,
  switching = null,
  busy,
}: {
  inset: { top: number; left: number; right: number; bottom: number };
  html: string | null;
  device: Device;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onEdit: (path: string, value: string) => void;
  onSet: (items: { path: string; value: unknown }[]) => void;
  onRemove: (path: string) => void;
  onRerender: () => void;
  /** Editor shortcuts pressed while the preview has focus. */
  onKey?: (k: { key: string; mod: boolean; shift: boolean }) => void;
  /** Called once a new render is on screen with its fonts loaded. */
  onShown?: () => void;
  /** Light/dark switch in progress: covers the email with a loader until onShown. */
  switching?: "light" | "dark" | null;
  busy: boolean;
}) {
  const frameA = useRef<HTMLIFrameElement>(null);
  const frameB = useRef<HTMLIFrameElement>(null);
  const frames = [frameA, frameB];
  const [active, setActive] = useState(0);
  const [heights, setHeights] = useState([800, 800]);
  const pending = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onSelect, onEdit, onSet, onRemove, onRerender, onShown, onKey });
  useEffect(() => {
    handlers.current = { onSelect, onEdit, onSet, onRemove, onRerender, onShown, onKey };
  });
  // Keep the last mode so the loader's label doesn't change while it fades out.
  const [shownMode, setShownMode] = useState<"light" | "dark">("light");
  if (switching && switching !== shownMode) setShownMode(switching);

  // Load new html into the inactive frame.
  useEffect(() => {
    if (html === null) return;
    const next = 1 - active;
    pending.current = next;
    (next === 0 ? frameA : frameB).current?.setAttribute("srcdoc", html);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { aed?: string; key?: string; mod?: boolean; shift?: boolean; id?: string | null; path?: string; value?: string; h?: number; top?: number; items?: { path: string; value: unknown }[] };
      if (!d || typeof d.aed !== "string") return;
      const idx = frames.findIndex((f) => f.current?.contentWindow === e.source);
      if (idx < 0) return;
      if (d.aed === "height" && typeof d.h === "number") {
        setHeights((hs) => (hs[idx] === d.h ? hs : hs.map((h, i) => (i === idx ? d.h! : h))));
        return;
      }
      // Shortcuts count from either frame: after a re-render, focus often stays in the
      // frame that was just swapped out, and the key would otherwise be lost.
      if (d.aed === "key" && d.key) { handlers.current.onKey?.({ key: d.key, mod: !!d.mod, shift: !!d.shift }); return; }
      if (idx !== active) return;
      if (d.aed === "select") handlers.current.onSelect(d.id ?? null);
      else if (d.aed === "edit" && d.path) handlers.current.onEdit(d.path, d.value ?? "");
      else if (d.aed === "set" && Array.isArray(d.items)) handlers.current.onSet(d.items);
      else if (d.aed === "remove" && d.path) handlers.current.onRemove(d.path);
      else if (d.aed === "rerender") handlers.current.onRerender();
      else if (d.aed === "scrollTo" && typeof d.top === "number" && scroller.current) {
        const frameTop = frames[active]!.current?.offsetTop ?? 0;
        // The frame sits inset.top below the scroll top, so this lands the section just under the nav bar.
        scroller.current.scrollTo({ top: Math.max(0, frameTop + d.top - 16), behavior: "smooth" });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Keep the iframe's selection overlay in sync with the editor.
  useEffect(() => {
    frames[active]!.current?.contentWindow?.postMessage({ aed: "select", id: selectedId, scroll: true }, "*");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, active]);

  const onLoad = (i: number) => {
    if (pending.current !== i) return;
    pending.current = null;
    setActive(i);
    const frame = frames[i]!.current;
    frame?.contentWindow?.postMessage({ aed: "select", id: selectedId }, "*");
    const fonts = frame?.contentDocument?.fonts;
    (fonts ? fonts.ready : Promise.resolve()).then(() => handlers.current.onShown?.(), () => handlers.current.onShown?.());
  };

  const width = device === "desktop" ? 680 : 390;

  return (
    <div
      ref={scroller}
      data-canvas-bg
      // Clicking the empty canvas around the email clears the selection.
      onMouseDown={(e) => { if ((e.target as HTMLElement).hasAttribute("data-canvas-bg")) handlers.current.onSelect(null); }}
      className="scrollbar-thin relative h-full overflow-auto"
    >
      <div data-canvas-bg className="flex min-h-full justify-center" style={{ paddingTop: inset.top, paddingLeft: inset.left, paddingRight: inset.right, paddingBottom: inset.bottom }}>
        <div
          className={cx(
            "relative shrink-0 overflow-hidden bg-white transition-[width] duration-300 ease-out",
            device === "mobile"
              ? "rounded-[34px] border-[10px] border-zinc-900 shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]"
              : "rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.06),0_20px_50px_-20px_rgba(0,0,0,.25)] ring-1 ring-zinc-900/5",
          )}
          style={{ width: width + (device === "mobile" ? 20 : 0) }}
        >
          {device === "desktop" && (
            <div className="flex h-9 items-center gap-1.5 border-b border-zinc-100 bg-zinc-50/80 px-3.5">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
            </div>
          )}
          {html === null && <div className="h-[720px]" />}
          {[0, 1].map((i) => (
            <iframe
              key={i}
              ref={frames[i]}
              title={i === active ? "Email preview" : "Email preview (loading)"}
              onLoad={() => onLoad(i)}
              sandbox="allow-scripts allow-same-origin"
              className={cx("block w-full border-0", i === active ? "relative" : "pointer-events-none absolute left-0 top-0 opacity-0")}
              style={{ height: heights[i], display: html === null ? "none" : undefined }}
            />
          ))}
          <div
            aria-hidden={!switching}
            data-testid="mode-switch"
            className={cx(
              "absolute inset-0 z-10 transition-[opacity,backdrop-filter] duration-300",
              switching ? "opacity-100 backdrop-blur-md" : "pointer-events-none opacity-0 backdrop-blur-0",
              shownMode === "dark" ? "bg-zinc-950/55" : "bg-white/60",
            )}
          >
            <div className="sticky flex justify-center" style={{ top: inset.top + 160 }}>
              <div className={cx("mode-pop flex items-center gap-3 rounded-full py-2 pl-2 pr-4 shadow-xl ring-1", shownMode === "dark" ? "bg-zinc-900 text-zinc-100 ring-white/10" : "bg-white text-zinc-800 ring-zinc-900/5")}>
                <span className="relative grid h-9 w-9 place-items-center">
                  <span className={cx("mode-ring absolute inset-0 rounded-full", shownMode === "dark" ? "mode-ring-dark" : "")} />
                  {shownMode === "dark" ? <Moon key="m" className="mode-icon h-4 w-4 text-indigo-300" /> : <Sun key="s" className="mode-icon h-4 w-4 text-amber-500" />}
                </span>
                <span className="text-[13px] font-medium">{shownMode === "dark" ? "Switching to dark mode" : "Switching to light mode"}</span>
              </div>
            </div>
          </div>
          {busy && (
            <div className="pointer-events-none absolute inset-0 bg-white/40 backdrop-blur-[1px] transition-opacity">
              <div className="glow absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-400 via-fuchsia-400 to-brand-400" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
