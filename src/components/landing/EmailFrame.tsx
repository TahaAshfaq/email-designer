"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A real rendered email, scaled down to fit its container. The iframe renders at email width
 * (640px) and is scaled with CSS; its height follows the email. `maxHeight` crops it with a fade.
 */
export function EmailFrame({ src, title, maxHeight, className = "", eager = false }: {
  src: string;
  title: string;
  maxHeight?: number;
  className?: string;
  eager?: boolean;
}) {
  const RENDER_W = 640;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(900);
  const [loaded, setLoaded] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / RENDER_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onLoad = () => {
    const d = frame.current?.contentDocument;
    if (d) setHeight(d.documentElement.scrollHeight);
    setLoaded(src);
  };
  // A cached email can finish loading before React attaches onLoad: catch that case.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const d = frame.current?.contentDocument;
      if (d && d.readyState === "complete" && d.location.href !== "about:blank" && d.body?.childElementCount) onLoad();
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const shown = height * scale;
  const cropped = maxHeight !== undefined && shown > maxHeight;
  return (
    <div ref={box} className={`relative w-full overflow-hidden ${className}`} style={{ height: cropped ? maxHeight : shown }}>
      {loaded !== src && <div className="skeleton absolute inset-0" aria-hidden />}
      <iframe
        ref={frame}
        src={src}
        title={title}
        onLoad={onLoad}
        loading={eager ? "eager" : "lazy"}
        scrolling="no"
        tabIndex={-1}
        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-300"
        style={{ width: RENDER_W, height, transform: `scale(${scale})`, opacity: loaded === src ? 1 : 0 }}
      />
      {cropped && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" aria-hidden />}
    </div>
  );
}
