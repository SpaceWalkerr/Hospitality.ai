"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Chevron } from "./Icons";

/** Key on the left, value on the right, dotted leader between. */
export function Leader({
  term,
  children,
  className = "",
  as: Tag = "div",
}: {
  term: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  as?: "div" | "li" | "p";
}) {
  return (
    <Tag className={`leader ${className}`}>
      <span className="min-w-0">{term}</span>
      <span className="dots" aria-hidden="true" />
      <span className="text-right">{children}</span>
    </Tag>
  );
}

/**
 * How heavily to set what the reader pays. The figure grows heavier and
 * wider with its share of the bill, so the page looks more expensive as it
 * gets more expensive. `share` is 0 to 1.
 */
export function weigh(share: number): React.CSSProperties {
  const t = Math.min(1, Math.max(0, share));
  return {
    fontWeight: Math.round(520 + 280 * t),
    fontStretch: `${Math.round(80 + 45 * t)}%`,
  };
}

/** A single ratio against a limit, as a ruled bar. */
export function Meter({
  value,
  max,
  tone = "good",
  leftLabel,
  rightLabel,
}: {
  value: number;
  max: number;
  tone?: "good" | "warn" | "bad";
  leftLabel?: string;
  rightLabel?: string;
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const fill = { good: "bg-viz-good", warn: "bg-viz-warn", bad: "bg-viz-bad" }[tone];
  return (
    <div>
      <div
        data-sheet="white"
        className="h-4 w-full border-[1.5px] border-ink p-[2px]"
        role="meter"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-label={leftLabel}
      >
        <div
          className={`h-full origin-left ${fill} transition-transform duration-500 ease-[var(--ease-out)]`}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      {(leftLabel || rightLabel) && (
        <div className="mt-2 flex items-center justify-between gap-3 text-xs">
          <span className="text-ink-2">{leftLabel}</span>
          <span className="figure text-ink-2">{rightLabel}</span>
        </div>
      )}
    </div>
  );
}

/** Lines of the form that have not been filled in yet. */
export function UnfilledLines({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  const widths = ["100%", "94%", "72%", "88%", "60%"];
  return (
    <div className={`space-y-1 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="unfilled h-6" style={{ width: widths[i % widths.length], animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  );
}

/** Progress readout for a multi-step server operation. */
export function StatusLine({
  status,
  waiting,
  className = "",
}: {
  status: { label: string; step: number; of: number } | null;
  /** Said until the server's first word, which can take a while on a weak signal. */
  waiting?: string;
  className?: string;
}) {
  if (!status && !waiting) return null;
  return (
    <div className={`flex items-center gap-2.5 ${className}`} role="status">
      <span className="feeding h-2.5 w-9" aria-hidden="true" />
      <span className="text-sm font-semibold text-ink-2">{status?.label ?? waiting}</span>
      {status && (
        <span className="tnum text-label text-ink-3">
          {status.step}/{status.of}
        </span>
      )}
    </div>
  );
}

/**
 * Prose that grows as tokens arrive, with a caret while the stream is open.
 * aria-live is polite and the region is marked busy while streaming, so a
 * screen reader reads the finished answer once rather than token by token.
 */
export function StreamingProse({
  text,
  streaming,
  className = "",
  size = "lg",
}: {
  text: string;
  streaming: boolean;
  className?: string;
  size?: "lg" | "sm";
}) {
  const paragraphs = text.split(/\n{2,}/).filter(Boolean);
  return (
    <div className={className} aria-live="polite" aria-busy={streaming}>
      {paragraphs.map((p, i) => (
        <p
          key={i}
          className={`${size === "lg" ? "text-lg" : "text-base"} ${i > 0 ? "mt-4" : ""} ${
            streaming && i === paragraphs.length - 1 ? "streaming-caret" : ""
          }`}
        >
          {p}
        </p>
      ))}
      {!paragraphs.length && streaming && <UnfilledLines lines={3} />}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div role="alert" className="border-[1.5px] border-stop p-3.5">
      <p className="text-sm font-semibold text-stop">{message}</p>
    </div>
  );
}

/**
 * Several details on one line, one open at a time, sharing the full width
 * below. Takes a third of the room three separate expanders would.
 */
export function Disclosures({
  items,
  className = "",
}: {
  items: { label: string; content: React.ReactNode }[];
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  // The last one opened stays rendered while the panel closes over it.
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.scrollHeight);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  return (
    <div className={className}>
      <div data-print="hide" className="flex flex-wrap gap-x-5 sm:gap-x-7">
        {items.map((item, i) => {
          const on = open === i;
          return (
            <button
              key={item.label}
              type="button"
              aria-expanded={on}
              aria-controls={`${id}-panel`}
              onClick={() => {
                setOpen(on ? null : i);
                setShown(i);
              }}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-ink underline decoration-rule-2 hover:decoration-ink"
            >
              {item.label}
              <Chevron className={`size-3.5 transition-transform duration-200 ${on ? "rotate-180" : ""}`} />
            </button>
          );
        })}
      </div>
      <div
        id={`${id}-panel`}
        className="overflow-hidden transition-[height,opacity] duration-[260ms] ease-[var(--ease-out)]"
        style={{ height: open === null ? 0 : height, opacity: open === null ? 0 : 1 }}
        inert={open === null}
      >
        <div ref={ref}>{items[shown]?.content}</div>
      </div>
    </div>
  );
}
