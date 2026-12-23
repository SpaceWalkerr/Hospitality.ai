"use client";

import { useId, useRef } from "react";
import { PenRing, TickBox } from "./Marks";
import { Chevron } from "./Icons";

/**
 * Options printed in a row; the chosen one is circled in ballpoint. Two
 * semantic flavours:
 *   as="tabs"  switches a panel (role=tablist/tab, aria-controls)
 *   as="radio" picks a value (role=radiogroup/radio)
 * Both use a roving tabindex with arrow-key movement, so the group is a
 * single Tab stop, as the ARIA patterns expect.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  as = "radio",
  size = "md",
  idPrefix,
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly (readonly [T, React.ReactNode])[];
  label: string;
  as?: "tabs" | "radio";
  size?: "sm" | "md";
  idPrefix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const auto = useId();
  const prefix = idPrefix ?? auto;
  const tabs = as === "tabs";

  const move = (dir: 1 | -1) => {
    const i = options.findIndex(([id]) => id === value);
    const next = options[(i + dir + options.length) % options.length][0];
    onChange(next);
    ref.current?.querySelector<HTMLElement>(`[data-id="${next}"]`)?.focus();
  };

  return (
    <div
      ref={ref}
      role={tabs ? "tablist" : "radiogroup"}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          move(-1);
        }
      }}
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 px-1.5 sm:gap-x-5 sm:px-2 ${className}`}
    >
      {options.map(([id, text]) => {
        const on = id === value;
        return (
          <button
            key={id}
            data-id={id}
            id={`${prefix}-tab-${id}`}
            type="button"
            role={tabs ? "tab" : "radio"}
            aria-selected={tabs ? on : undefined}
            aria-checked={tabs ? undefined : on}
            aria-controls={tabs ? `${prefix}-panel-${id}` : undefined}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(id)}
            className={`relative px-1.5 whitespace-nowrap transition-colors duration-150 ${
              size === "sm" ? "min-h-10 text-sm pointer-coarse:min-h-11" : "min-h-11 text-base"
            } ${on ? "font-bold text-ink" : "font-medium text-ink-2 hover:text-ink"}`}
          >
            {/* The bold width is reserved up front, so choosing never shifts
                the row. */}
            <span className="grid">
              <span className="col-start-1 row-start-1">{text}</span>
              <span className="invisible col-start-1 row-start-1 font-bold" aria-hidden="true">
                {text}
              </span>
            </span>
            <PenRing />
          </button>
        );
      })}
    </div>
  );
}

/** Tab panel paired with a Segmented as="tabs". */
export function TabPanel({
  id,
  prefix,
  children,
  className = "",
}: {
  id: string;
  prefix: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="tabpanel" id={`${prefix}-panel-${id}`} aria-labelledby={`${prefix}-tab-${id}`} className={className}>
      {children}
    </div>
  );
}

/** A tick-box filter. aria-pressed carries the state; the pen tick shows it. */
export function Chip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 pr-1 text-sm whitespace-nowrap ${
        active ? "font-bold text-ink" : "font-medium text-ink-2 hover:text-ink"
      }`}
    >
      <TickBox on={active} />
      {children}
      {count != null && <span className="tnum text-label font-medium text-ink-3">({count})</span>}
    </button>
  );
}

/** A native select drawn as a form box. */
export function Select({
  className = "",
  bare = false,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  /** Drop the field's own border, for use inside a printed box. */
  bare?: boolean;
}) {
  return (
    <div className={`select ${className}`}>
      <select className={bare ? "field-bare" : "field"} {...rest}>
        {children}
      </select>
      <Chevron className="size-4 text-ink" />
    </div>
  );
}
