"use client";

/* eslint-disable @next/next/no-img-element -- small static SVG icons from /public */
import { ChevronDown, Code2, Download, Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MenuItem, Popover, cx } from "../ui";
import type { Device } from "./Canvas";

/** Editable project name: looks like quiet text until hovered or focused. */
function ProjectName({ value, onRename }: { value: string; onRename: (v: string) => void }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setV(value);
  }
  return (
    // The input sits in one grid cell with an invisible copy of its text, so the box is exactly
    // as wide as the text (up to 320px) instead of being estimated from a character count.
    <span className="relative inline-grid min-w-[60px] max-w-[320px] text-[13px]">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-2">
        {v || "Project name"}
      </span>
      <input
        aria-label="Project name"
        size={1} // no built-in width: the invisible copy beside it sets the width
        value={v}
        placeholder="Project name"
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v.trim() !== value && onRename(v.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") { setV(value); (e.target as HTMLInputElement).blur(); }
        }}
        className="col-start-1 row-start-1 h-8 w-full min-w-0 truncate rounded-lg bg-transparent px-2 text-[13px] text-zinc-500 placeholder:text-zinc-400 transition hover:bg-zinc-100/80 focus:bg-white focus:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
      />
    </span>
  );
}

export function TopBar({
  className, hasDoc, device, onDevice, darkAvailable, dark, onDark, projectName, onRename, onNew, onBranding, onCopyGmail, onCopyHtml, onDownload, saveHint,
}: {
  className?: string;
  hasDoc: boolean;
  device: Device;
  onDevice: (d: Device) => void;
  /** Show the light/dark preview switch: only when the brand has dark mode colours. */
  darkAvailable: boolean;
  dark: boolean;
  onDark: (dark: boolean) => void;
  projectName: string;
  onRename: (name: string) => void;
  onNew: () => void;
  onBranding: () => void;
  /** Resolves true once the email is on the clipboard. */
  onCopyGmail: () => Promise<boolean>;
  onCopyHtml: () => void;
  onDownload: () => void;
  /** Shown next to the name when the email couldn't be saved to the account ("Not saved yet"). */
  saveHint?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [copiedKey, setCopiedKey] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = async () => {
    if (!(await onCopyGmail())) return;
    setCopiedKey((k) => k + 1); // replays the tick animation on repeat clicks
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header
      style={{ fontFamily: "var(--font-poppins), var(--font-inter), system-ui, sans-serif" }}
      className={cx(
        "z-40 flex h-12 shrink-0 items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white px-3 shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_-12px_rgba(0,0,0,.12)]",
        className,
      )}
    >
      {/* left: logo · project name · branding */}
      <button onClick={onNew} aria-label="Emolu: start a new email" className="flex shrink-0 items-center rounded-lg px-1 transition hover:opacity-80">
        <img src="/brand/emolu-logo.svg" alt="Emolu" width={93} height={38} className="h-[38px] w-auto" />
      </button>
      <span className="h-5 w-px shrink-0 bg-zinc-200" aria-hidden="true" />
      {hasDoc && <ProjectName value={projectName} onRename={onRename} />}
      {/* Branding, with the light/dark preview switch joined on when the brand has dark mode colours. */}
      <div className="flex h-8 shrink-0 items-stretch rounded-lg border border-zinc-200 bg-zinc-50 transition hover:border-zinc-300">
        <button
          onClick={onBranding}
          className={cx("flex items-center gap-1.5 px-2.5 text-[13px] text-zinc-800 transition hover:bg-white", darkAvailable ? "rounded-l-[7px]" : "rounded-[7px]")}
        >
          <img src="/brand/branding-icon.svg" alt="" width={16} height={16} className="h-4 w-4" />
          Branding
        </button>
        {darkAvailable && hasDoc && (
          <div className="flex items-center gap-0.5 border-l border-zinc-200 px-0.5" role="group" aria-label="Preview mode">
            {([[false, <Sun key="l" size={13} />, "Light mode preview"], [true, <Moon key="d" size={13} />, "Dark mode preview"]] as const).map(([isDark, icon, label]) => (
              <button
                key={label}
                onClick={() => onDark(isDark)}
                aria-pressed={dark === isDark}
                aria-label={label}
                title={label}
                className={cx(
                  "flex h-6 w-7 items-center justify-center rounded-md transition",
                  dark === isDark ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.1)]" : "text-zinc-500 hover:text-zinc-800",
                )}
              >
                {icon}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* centre: device toggle */}
      {hasDoc && (
        <div className="absolute left-1/2 hidden -translate-x-1/2 md:block">
          <div className="flex rounded-lg bg-zinc-100 p-0.5">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                onClick={() => onDevice(d)}
                aria-pressed={device === d}
                className={cx(
                  "flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] transition",
                  device === d ? "bg-white font-medium text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "font-medium text-zinc-500 hover:text-zinc-800",
                )}
              >
                {d === "desktop" ? <Monitor size={13} /> : <Smartphone size={13} />} {d === "desktop" ? "Desktop" : "Mobile"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Floats just under the bar, so it never crowds the controls. */}
      {hasDoc && saveHint && <span role="status" className="absolute right-3 top-full mt-2 rounded-lg bg-amber-50 px-2.5 py-1 text-[12px] font-medium text-amber-700 shadow-sm ring-1 ring-amber-200">{saveHint}</span>}
      <a href="/projects" className="flex h-8 shrink-0 items-center rounded-lg px-2.5 text-[13px] text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900">Projects</a>

      {/* right: Copy for Gmail | Export — one pill split in two, each half with its own gradient edge */}
      {hasDoc && (
        <div className="flex shrink-0 items-stretch">
          {/* Real borders painted with the gradient (see .pill-copy / .pill-export): 2px outside, 1px + 1px at the seam. */}
          <button
            onClick={copy}
            aria-live="polite"
            className="pill-press pill-copy rounded-l-full"
          >
            <span className="grid h-[28px] place-items-center pl-3.5 pr-3.5 text-[13px] text-zinc-900">
              {/* Both labels share one grid cell so the button keeps its width while they swap. */}
              <span className={cx("col-start-1 row-start-1 flex items-center gap-1 transition duration-200", copied ? "scale-90 opacity-0" : "opacity-100")}>
                Copy for
                <img src="/brand/gmail.svg" alt="" width={14} height={11} className="ml-0.5 h-[11px] w-[14px]" />
                Gmail
              </span>
              <span className={cx("col-start-1 row-start-1 flex items-center gap-1.5 font-medium text-[#B0119F] transition duration-200", copied ? "opacity-100" : "pointer-events-none scale-90 opacity-0")}>
                {copied && (
                  <svg key={copiedKey} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="tick-pop">
                    <circle cx="8" cy="8" r="8" fill="#F555EA" />
                    <path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="tick-draw" />
                  </svg>
                )}
                Copied
              </span>
            </span>
          </button>
          <Popover align="right" width={220} trigger={(open, isOpen) => (
            <button
              onClick={open}
              aria-expanded={isOpen}
              className="pill-press pill-export h-full rounded-r-full"
            >
              <span className="flex h-[28px] items-center gap-1 pl-3 pr-2.5 text-[13px] text-zinc-900">
                Export <ChevronDown size={14} className={cx("transition-transform duration-200 ease-out", isOpen && "rotate-180")} />
              </span>
            </button>
          )}>
            {(close) => (
              <>
                <MenuItem icon={<Code2 size={15} />} onClick={() => { close(); onCopyHtml(); }}>Copy HTML</MenuItem>
                <MenuItem icon={<Download size={15} />} onClick={() => { close(); onDownload(); }}>Download .html</MenuItem>
              </>
            )}
          </Popover>
        </div>
      )}
    </header>
  );
}
