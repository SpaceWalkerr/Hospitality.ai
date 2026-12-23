"use client";

import { useId } from "react";
import { weigh } from "@/components/ui";
import { inr } from "@/lib/format";

/**
 * A room rate on a ruler, with the policy's own limit printed on it. The
 * figure is set heavier as the room gets dearer.
 */
export function RoomRange({
  label = "Room, per day",
  value,
  onChange,
  cap,
  min,
  max,
  step = 100,
  outcome,
}: {
  label?: string;
  value: number;
  onChange: (rate: number) => void;
  cap: number;
  min: number;
  max: number;
  step?: number;
  /** What this rate leads to, read out along with the rate. */
  outcome?: string;
}) {
  const id = useId();
  const at = (v: number) => (v - min) / (max - min);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-lg font-bold">
          {label}
        </label>
        <output htmlFor={id} className="figure text-3xl" style={weigh(at(value))}>
          {inr(value)}
        </output>
      </div>
      <div className="relative mt-3 pb-9">
        <input
          id={id}
          type="range"
          className="range relative z-[1] block w-full"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={`${inr(value)} a day, ${
            value > cap ? `${inr(value - cap)} over the limit` : "within the limit"
          }${outcome ? `. ${outcome}` : ""}`}
        />
        {/* The thumb is 30px wide, so its centre runs from 15px in. */}
        <div className="absolute inset-x-[15px] top-0 bottom-0" aria-hidden="true">
          <div
            className="absolute top-[4px] h-[46px] w-[3px] -translate-x-1/2 bg-stop forced-color-adjust-none forced-colors:bg-[CanvasText]"
            style={{ left: `${at(cap) * 100}%` }}
          />
          <span
            className="absolute bottom-0 -translate-x-1/2 text-sm font-bold whitespace-nowrap text-stop"
            style={{ left: `${at(cap) * 100}%` }}
          >
            Limit {inr(cap)}
          </span>
        </div>
      </div>
    </div>
  );
}
