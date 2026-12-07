"use client";

/* eslint-disable @next/next/no-img-element -- small static SVG icons from /public */
import { ChevronDown, Code2, Download, Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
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
    <input
      aria-label="Project name"
      value={v}
      placeholder="Project name"
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v.trim() !== value && onRename(v.trim())}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") { setV(value); (e.target as HTMLInputElement).blur(); }
      }}
      style={{ width: `${Math.min(Math.max((v || "Project name").length, 6), 32) + 1}ch` }}
      className="h-8 rounded-lg bg-transparent px-2 text-[13px] text-zinc-500 placeholder:text-zinc-400 transition hover:bg-zinc-100/80 focus:bg-white focus:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
    />
  );
}

export function TopBar({
  className, hasDoc, device, onDevice, projectName, onRename, onNew, onBranding, onCopyGmail, onCopyHtml, onDownload,
}: {
  className?: string;
  hasDoc: boolean;
  device: Device;
  onDevice: (d: Device) => void;
  projectName: string;
  onRename: (name: string) => void;
  onNew: () => void;
  onBranding: () => void;
  onCopyGmail: () => void;
  onCopyHtml: () => void;
  onDownload: () => void;
}) {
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
      <button
        onClick={onBranding}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-[13px] text-zinc-800 transition hover:border-zinc-300 hover:bg-white"
      >
        <img src="/brand/branding-icon.svg" alt="" width={16} height={16} className="h-4 w-4" />
        Branding
      </button>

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

      {/* right: Copy for Gmail | Export — one pill split in two, each half with its own gradient edge */}
      {hasDoc && (
        <div className="flex shrink-0 items-stretch">
          <button
            onClick={onCopyGmail}
            className="rounded-l-full bg-[linear-gradient(90deg,#F555EA_0%,#FFC8FC_50%,#F555EA_100%)] p-[2px] transition hover:brightness-[1.03] active:brightness-95"
          >
            <span className="flex h-[28px] items-center gap-1 rounded-l-full bg-[radial-gradient(ellipse_at_center,#FFF6FE_0%,#FFD3FC_100%)] pl-3.5 pr-3.5 text-[13px] text-zinc-900">
              Copy for
              <img src="/brand/gmail.svg" alt="" width={14} height={11} className="ml-0.5 h-[11px] w-[14px]" />
              Gmail
            </span>
          </button>
          <Popover align="right" width={220} trigger={(open) => (
            <button
              onClick={open}
              className="h-full rounded-r-full bg-[linear-gradient(90deg,#557DF5_0%,#C8E3FF_50%,#0D72C5_100%)] p-[2px] transition hover:brightness-[1.03] active:brightness-95"
            >
              <span className="flex h-[28px] items-center gap-1 rounded-r-full bg-[radial-gradient(ellipse_at_center,#F5FAFF_0%,#CDE4FF_100%)] pl-3 pr-2.5 text-[13px] text-zinc-900">
                Export <ChevronDown size={14} />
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
