"use client";

import { inr } from "@/lib/format";

/**
 * The room-rent picture, in one bar.
 *
 * Room rent against the policy's daily cap is the single most consequential
 * number in an Indian hospital admission, and it is almost never presented
 * visually. What runs past the limit is drawn beyond a printed limit line, in
 * a different colour and hatched, so the excess reads as excess in print, in
 * forced colours and to anyone who cannot tell the two hues apart.
 */
export function CapMeter({
  rate,
  cap,
  label,
}: {
  rate: number;
  cap: number;
  label: string;
}) {
  const ceiling = Math.max(rate, cap) * 1.08;
  const ratePct = (rate / ceiling) * 100;
  const capPct = (cap / ceiling) * 100;
  const over = rate > cap;
  const withinPct = over ? capPct : ratePct;

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-bold">{label}</span>
        <span className="figure text-base">
          {inr(rate)}
          <span className="font-medium text-ink-2">/day</span>
        </span>
      </div>
      <div className="relative">
        <div data-sheet="white" className="relative h-5 w-full overflow-hidden border-[1.5px] border-ink">
          <div
            className="absolute inset-y-0 left-0 w-full origin-left bg-viz-good transition-transform duration-500 ease-[var(--ease-out)]"
            style={{ transform: `scaleX(${withinPct / 100})` }}
          />
          {over && (
            <div
              className="absolute inset-y-0 bg-viz-bad"
              style={{
                left: `calc(${capPct}% + 1.5px)`,
                right: `${100 - ratePct}%`,
                backgroundImage:
                  "repeating-linear-gradient(115deg, rgb(255 255 255 / .36) 0 3px, transparent 3px 7px)",
              }}
            />
          )}
        </div>
        <div
          className="absolute -top-[5px] -bottom-[5px] w-[3px] bg-ink"
          style={{ left: `calc(${capPct}% - 1.5px)` }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span className={`font-bold ${over ? "text-stop" : "text-good"}`}>
          {over ? `${inr(rate - cap)}/day over your limit` : `${inr(cap - rate)}/day of headroom`}
        </span>
        <span className="tnum font-medium text-ink-2">Limit {inr(cap)}</span>
      </div>
    </div>
  );
}
