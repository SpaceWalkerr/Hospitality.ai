"use client";

import { AppShell } from "@/components/AppShell";
import { ButtonLink } from "@/components/ui";

/**
 * A leaf missing from the book: the stub is still sewn in, its number still
 * on it, and the rest has been torn away.
 */

/** The torn edge, in percent, from top to bottom. Uneven, as tears are. */
const TEAR = [82, 90, 79, 93, 85, 97, 88, 80, 95, 84, 91, 77, 88, 96, 83, 92, 81, 89, 98, 86, 79, 90, 84, 94, 82];
const TORN = `polygon(0 0, ${TEAR.map((x, i) => `${x}% ${((i / (TEAR.length - 1)) * 100).toFixed(1)}%`).join(", ")}, 0 100%)`;

export default function NotFound() {
  return (
    <AppShell sheet="white">
      <div className="flex flex-1">
        <div className="w-[104px] shrink-0 [filter:drop-shadow(0_6px_14px_rgb(15_17_70/0.35))] sm:w-[240px]" aria-hidden="true">
          <div data-sheet="pink" className="flex h-full min-h-[420px] justify-end pt-16 pr-8 sm:pr-16 lg:pt-24" style={{ clipPath: TORN }}>
            <span className="figure text-[34px] leading-none font-[760] text-stop [font-stretch:80%] sm:text-[60px]">
              404
            </span>
          </div>
        </div>
        <div className="min-w-0 px-5 pt-16 pb-24 sm:px-12 lg:px-20 lg:pt-24">
          <h1 className="max-w-[12ch] text-4xl">This page isn’t here</h1>
          <p className="mt-5 max-w-[44ch] text-lg text-ink-2">
            The link may be old, or the address mistyped. Your session is safe,
            and nothing has been lost.
          </p>
          <div className="mt-9">
            <ButtonLink href="/" size="lg">
              Back to the start
            </ButtonLink>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
