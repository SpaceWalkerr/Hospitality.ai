"use client";

import { STAGES, STAGE_META } from "@/lib/journey";
import type { JourneyStage } from "@/lib/types";
import { PenTick } from "./ui";

/**
 * The stubs along the top of the pad, one per stage of the stay.
 *
 * The one you are on is cut from the same paper as the leaf below and runs
 * into it. A stage you have moved past carries a pen tick.
 */
export function StageSpine({
  stage,
  visited,
  onSelect,
}: {
  stage: JourneyStage;
  visited: JourneyStage[];
  onSelect: (s: JourneyStage) => void;
}) {
  const at = STAGES.indexOf(stage);

  return (
    <nav aria-label="Stages of the stay">
      <ol className="flex items-end">
        {STAGES.map((s, i) => {
          const on = s === stage;
          const past = i < at || (visited.includes(s) && !on);
          return (
            <li key={s} className="relative min-w-0 flex-1">
              {i > 0 && !on && STAGES[i - 1] !== stage && (
                <span className="perf-v absolute inset-y-1 -left-1 z-[1]" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={() => onSelect(s)}
                aria-current={on ? "step" : undefined}
                className={`flex w-full flex-col items-start gap-0.5 rounded-t-[4px] px-2.5 text-left sm:px-4 ${
                  on ? "leaf pt-3.5 pb-3 sm:pt-4 sm:pb-4" : "pt-2 pb-2.5 text-ink-2 hover:text-ink sm:pb-3"
                }`}
              >
                <span className="flex items-center gap-1">
                  <span className="figure text-xl leading-none font-[750] text-stop [font-stretch:80%] sm:text-2xl">
                    {i + 1}
                  </span>
                  {past && <PenTick on className="-my-1 size-5 text-pen" />}
                  {past && <span className="sr-only">(seen)</span>}
                </span>
                <span
                  className={`max-w-full text-[13px] leading-tight [font-stretch:80%] sm:text-lg sm:[font-stretch:100%] ${
                    on ? "font-extrabold text-ink" : "font-semibold"
                  }`}
                >
                  {STAGE_META[s].label}
                </span>
                <span className="text-sm leading-tight max-sm:hidden">{STAGE_META[s].caption}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
