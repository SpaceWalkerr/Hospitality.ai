"use client";

import { useMemo } from "react";
import { CitationChip } from "@/components/Citation";
import { ButtonLink, Stamp } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { citeEnd, endedOn } from "@/lib/policyPeriod";
import { useStore } from "@/lib/store";
import type { Citation, PolicyKind } from "@/lib/types";

/**
 * The day the policy ended and the line that says so, once that day has gone
 * by. Without a line to point at, the date is only what the model read.
 */
export function useEnded(): { day: string; proof: Citation | null } | null {
  const { session } = useStore();
  const { validFrom = null, validTo = null } = session.policy ?? {};
  const text = session.source?.text ?? "";
  const day = endedOn(validTo);
  return useMemo(
    () => (day ? { day, proof: citeEnd(text, day, validFrom) } : null),
    [day, text, validFrom],
  );
}

/** Who can say whether the cover carried on. */
const ASK: Record<PolicyKind, string> = {
  private: "your insurer",
  topup: "your insurer",
  employer: "your HR team",
  government: "the scheme’s help desk",
};

/**
 * Under the title of every screen that relies on a policy which has run out.
 *
 * It says what the document says and what to do about it. Whether the cover
 * was renewed, or a stay that began in time is still paid for, isn't in the
 * document, so those are put as questions to ask and never as answers.
 */
export function ExpiredNotice({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { session } = useStore();
  const ended = useEnded();
  if (!ended || !session.policy) return null;
  const { day, proof } = ended;

  return (
    <section
      role="alert"
      aria-labelledby="cover-ended"
      className={`leaf flex flex-col items-start gap-x-12 gap-y-5 border-[3px] px-5 py-6 shadow-[var(--lift)] sm:px-8 sm:py-7 md:flex-row-reverse md:items-center md:justify-between ${proof ? "border-stop" : "border-watch"} ${className}`}
    >
      <span aria-hidden="true" className="shrink-0">
        <Stamp
          double
          land
          tone={proof ? "stop" : "watch"}
          tilt={-5}
          className={proof ? "text-[clamp(28px,4.8vw,68px)]" : "text-[clamp(20px,2.6vw,36px)]"}
        >
          {proof ? "Expired" : "Check the date"}
        </Stamp>
      </span>
      <div className="min-w-0">
        <h2 id="cover-ended" className="text-[clamp(25px,2.7vw,36px)] leading-[1.06]">
          This cover {proof ? "ended" : "may have ended"} on{" "}
          <span className="whitespace-nowrap">{formatDate(day, "long")}</span>.
        </h2>
        <p className="mt-3 max-w-[62ch] text-base">
          {!proof && "We couldn’t confirm that date in your document, so check it there first. "}
          {children} If it was renewed, read the new policy instead, because its limits may be
          different. If you’re not sure, ask {ASK[session.policy.kind]} before you rely on this.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-4">
          <ButtonLink href="/#start">Read my renewed policy</ButtonLink>
          {proof && <CitationChip citation={proof} />}
        </div>
      </div>
    </section>
  );
}
